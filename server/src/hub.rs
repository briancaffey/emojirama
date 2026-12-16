//! Real-time presence: who is in which scene, and where.
//!
//! Every WebSocket connection gets its own id, so two tabs of the same player
//! see each other. All fan-out goes through [`Hub`], which is the seam to
//! replace with per-scene rooms or a pub/sub backend when the game outgrows
//! a single process.

use std::collections::HashMap;

use axum::{
    extract::{
        Query, State,
        ws::{Message, Utf8Bytes, WebSocket, WebSocketUpgrade},
    },
    response::{IntoResponse, Response},
};
use dashmap::DashMap;
use futures_util::{SinkExt, StreamExt};
use serde::{Deserialize, Serialize};
use tokio::sync::mpsc;
use uuid::Uuid;

use crate::{
    AppState,
    api::{self, clean_name},
    store::Player,
};

const MAX_SCENE_BYTES: usize = 64;
const MAX_EMOJI_BYTES: usize = 32;
const MAX_FRAME_BYTES: usize = 4096;

#[derive(Deserialize)]
#[serde(tag = "t", rename_all = "lowercase")]
enum ClientMsg {
    State { scene: String, x: i32, y: i32, emoji: String, name: Option<String> },
    Emote { emoji: String },
}

#[derive(Serialize)]
#[serde(tag = "t", rename_all = "lowercase")]
enum ServerMsg<'a> {
    Hello { id: Uuid, conn: Uuid },
    Peers { scene: &'a str, peers: Vec<PeerInfo> },
    Peer { id: Uuid, name: &'a str, scene: &'a str, x: i32, y: i32, emoji: &'a str },
    Leave { id: Uuid },
    Emote { id: Uuid, emoji: &'a str },
}

#[derive(Serialize)]
struct PeerInfo {
    id: Uuid,
    name: String,
    x: i32,
    y: i32,
    emoji: String,
}

impl ServerMsg<'_> {
    /// Serialized once, then shared by reference count across recipients.
    fn frame(&self) -> Message {
        let text = serde_json::to_string(self).expect("server messages always serialize");
        Message::Text(Utf8Bytes::from(text))
    }
}

struct Peer {
    name: String,
    /// `None` until the first `state` message.
    scene: Option<String>,
    x: i32,
    y: i32,
    emoji: String,
    tx: mpsc::UnboundedSender<Message>,
}

#[derive(Default)]
pub struct Hub {
    peers: DashMap<Uuid, Peer>,
}

impl Hub {
    /// Number of open WebSocket connections.
    pub fn online(&self) -> usize {
        self.peers.len()
    }

    fn join(&self, conn: Uuid, name: String, tx: mpsc::UnboundedSender<Message>) {
        let peer = Peer { name, scene: None, x: 0, y: 0, emoji: String::new(), tx };
        self.peers.insert(conn, peer);
    }

    fn leave(&self, conn: Uuid) {
        if let Some((_, peer)) = self.peers.remove(&conn)
            && let Some(scene) = peer.scene
        {
            self.broadcast(&scene, conn, &ServerMsg::Leave { id: conn });
        }
    }

    fn handle(&self, conn: Uuid, msg: ClientMsg) {
        match msg {
            ClientMsg::State { scene, x, y, emoji, name } => {
                if scene.is_empty()
                    || scene.len() > MAX_SCENE_BYTES
                    || emoji.len() > MAX_EMOJI_BYTES
                {
                    return;
                }
                // Update under the entry lock, then release it before fanning out.
                let (name, old_scene, tx) = {
                    let Some(mut peer) = self.peers.get_mut(&conn) else { return };
                    if let Some(name) = name.as_deref().and_then(clean_name) {
                        peer.name = name;
                    }
                    let old_scene = peer.scene.replace(scene.clone());
                    (peer.x, peer.y) = (x, y);
                    peer.emoji = emoji.clone();
                    (peer.name.clone(), old_scene, peer.tx.clone())
                };

                let arrived = old_scene.as_deref() != Some(scene.as_str());
                if arrived && let Some(old) = &old_scene {
                    self.broadcast(old, conn, &ServerMsg::Leave { id: conn });
                }
                let update =
                    ServerMsg::Peer { id: conn, name: &name, scene: &scene, x, y, emoji: &emoji };
                let peers = self.broadcast(&scene, conn, &update);
                if arrived {
                    let _ = tx.send(ServerMsg::Peers { scene: &scene, peers }.frame());
                }
            }
            ClientMsg::Emote { emoji } => {
                if emoji.is_empty() || emoji.len() > MAX_EMOJI_BYTES {
                    return;
                }
                let scene = self.peers.get(&conn).and_then(|p| p.scene.clone());
                if let Some(scene) = scene {
                    self.broadcast(&scene, conn, &ServerMsg::Emote { id: conn, emoji: &emoji });
                }
            }
        }
    }

    /// Sends `msg` to everyone in `scene` except `from`, returning who received it.
    fn broadcast(&self, scene: &str, from: Uuid, msg: &ServerMsg) -> Vec<PeerInfo> {
        let frame = msg.frame();
        let mut reached = Vec::new();
        for entry in self.peers.iter() {
            let (id, peer) = (*entry.key(), entry.value());
            if id == from || peer.scene.as_deref() != Some(scene) {
                continue;
            }
            let _ = peer.tx.send(frame.clone());
            reached.push(PeerInfo {
                id,
                name: peer.name.clone(),
                x: peer.x,
                y: peer.y,
                emoji: peer.emoji.clone(),
            });
        }
        reached
    }
}

/// `GET /ws?token=...` — authenticates, then upgrades to a presence socket.
pub async fn ws_handler(
    State(state): State<AppState>,
    Query(query): Query<HashMap<String, String>>,
    ws: WebSocketUpgrade,
) -> Response {
    let token = query.get("token").map(String::as_str).unwrap_or_default();
    match api::authenticate(&state, token).await {
        Ok(player) => ws
            .max_message_size(MAX_FRAME_BYTES)
            .on_upgrade(move |socket| serve(socket, state, player)),
        Err(e) => e.into_response(),
    }
}

async fn serve(socket: WebSocket, state: AppState, player: Player) {
    let conn = Uuid::new_v4();
    let (mut sink, mut stream) = socket.split();
    let (tx, mut rx) = mpsc::unbounded_channel::<Message>();

    let _ = tx.send(ServerMsg::Hello { id: player.id, conn }.frame());
    state.hub.join(conn, player.name, tx);

    // Writer: drains the mailbox until the hub drops this peer or the socket dies.
    let writer = tokio::spawn(async move {
        while let Some(msg) = rx.recv().await {
            if sink.send(msg).await.is_err() {
                break;
            }
        }
        let _ = sink.close().await;
    });

    // Reader: runs in this task; malformed or oversized messages are ignored.
    while let Some(Ok(msg)) = stream.next().await {
        match msg {
            Message::Text(text) => {
                if let Ok(msg) = serde_json::from_str::<ClientMsg>(&text) {
                    state.hub.handle(conn, msg);
                }
            }
            Message::Close(_) => break,
            _ => {}
        }
    }

    state.hub.leave(conn);
    let _ = writer.await;
}
