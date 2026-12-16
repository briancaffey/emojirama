//! End-to-end tests against the in-memory store.

use std::{sync::Arc, time::Duration};

use axum::{
    Router,
    body::Body,
    http::{Request, StatusCode, header},
};
use emojirama_server::{AppState, app, store::MemoryStore};
use futures_util::{SinkExt, StreamExt};
use http_body_util::BodyExt;
use serde_json::{Value, json};
use tokio_tungstenite::{connect_async, tungstenite::Message};
use tower::ServiceExt;

fn test_app() -> Router {
    app(AppState::new(Arc::new(MemoryStore::default())))
}

async fn call(
    app: &Router,
    method: &str,
    uri: &str,
    token: Option<&str>,
    body: Option<Value>,
) -> (StatusCode, Value) {
    let mut req = Request::builder().method(method).uri(uri);
    if let Some(token) = token {
        req = req.header(header::AUTHORIZATION, format!("Bearer {token}"));
    }
    let body = match body {
        Some(v) => {
            req = req.header(header::CONTENT_TYPE, "application/json");
            Body::from(v.to_string())
        }
        None => Body::empty(),
    };
    let res = app.clone().oneshot(req.body(body).unwrap()).await.unwrap();
    let status = res.status();
    let bytes = res.into_body().collect().await.unwrap().to_bytes();
    (status, serde_json::from_slice(&bytes).unwrap_or(Value::Null))
}

async fn login(app: &Router, body: Value) -> (String, Value) {
    let (status, res) = call(app, "POST", "/api/login", None, Some(body)).await;
    assert_eq!(status, StatusCode::OK);
    (res["token"].as_str().unwrap().to_owned(), res["player"].clone())
}

#[tokio::test]
async fn health_reports_memory_store() {
    let (status, body) = call(&test_app(), "GET", "/api/health", None, None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body, json!({ "ok": true, "store": "memory", "online": 0 }));
}

#[tokio::test]
async fn login_then_save_roundtrip() {
    let app = test_app();
    let (token, player) = login(&app, json!({})).await;
    assert_eq!(player["name"], "Wanderer");
    assert_eq!(token.len(), 64);

    let (status, body) = call(&app, "GET", "/api/save", Some(&token), None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body, json!({ "save": null, "updated_at": null }));

    let save = json!({ "scene": "meadow", "inventory": ["🍄", "🗝️"], "hp": 7 });
    let (status, body) =
        call(&app, "PUT", "/api/save", Some(&token), Some(json!({ "save": save }))).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body, json!({ "ok": true }));

    let (_, body) = call(&app, "GET", "/api/save", Some(&token), None).await;
    assert_eq!(body["save"], save);
    assert!(body["updated_at"].as_str().unwrap().ends_with('Z'));
}

#[tokio::test]
async fn login_with_token_returns_same_player_and_renames() {
    let app = test_app();
    let (token, player) = login(&app, json!({ "name": "  Ada  " })).await;
    assert_eq!(player["name"], "Ada");

    let (token2, same) = login(&app, json!({ "token": token })).await;
    assert_eq!((&token2, &same), (&token, &player));

    let (_, renamed) = login(&app, json!({ "token": token, "name": "Grace" })).await;
    assert_eq!(renamed, json!({ "id": player["id"], "name": "Grace" }));

    // An unknown token quietly yields a brand new player.
    let (token3, fresh) = login(&app, json!({ "token": "nope" })).await;
    assert_ne!(token3, token);
    assert_ne!(fresh["id"], player["id"]);
}

#[tokio::test]
async fn save_requires_valid_token() {
    let app = test_app();
    let unauthorized = json!({ "error": "unauthorized" });
    let put = Some(json!({ "save": 1 }));

    for token in [None, Some("bogus")] {
        let (status, body) = call(&app, "GET", "/api/save", token, None).await;
        assert_eq!((status, &body), (StatusCode::UNAUTHORIZED, &unauthorized));
        let (status, body) = call(&app, "PUT", "/api/save", token, put.clone()).await;
        assert_eq!((status, &body), (StatusCode::UNAUTHORIZED, &unauthorized));
    }
}

#[tokio::test]
async fn oversized_save_is_rejected() {
    let app = test_app();
    let (token, _) = login(&app, json!({})).await;
    let big = json!({ "save": "x".repeat(1024 * 1024 + 1) });
    let (status, _) = call(&app, "PUT", "/api/save", Some(&token), Some(big)).await;
    assert_eq!(status, StatusCode::PAYLOAD_TOO_LARGE);
}

// ------------------------------------------------------------- presence

type Ws = tokio_tungstenite::WebSocketStream<
    tokio_tungstenite::MaybeTlsStream<tokio::net::TcpStream>,
>;

async fn recv(ws: &mut Ws) -> Value {
    let msg = tokio::time::timeout(Duration::from_secs(5), ws.next())
        .await
        .expect("timed out waiting for a frame")
        .expect("socket closed")
        .unwrap();
    serde_json::from_str(msg.to_text().unwrap()).unwrap()
}

async fn send(ws: &mut Ws, v: Value) {
    ws.send(Message::text(v.to_string())).await.unwrap();
}

#[tokio::test]
async fn presence_flow() {
    let app = test_app();
    let (token_a, player_a) = login(&app, json!({ "name": "Ada" })).await;
    let (token_b, _) = login(&app, json!({ "name": "Bo" })).await;

    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let server = app.clone();
    tokio::spawn(async move { axum::serve(listener, server).await.unwrap() });

    assert!(connect_async(format!("ws://{addr}/ws?token=bogus")).await.is_err());

    let (mut a, _) = connect_async(format!("ws://{addr}/ws?token={token_a}")).await.unwrap();
    let hello_a = recv(&mut a).await;
    assert_eq!((&hello_a["t"], &hello_a["id"]), (&json!("hello"), &player_a["id"]));
    let conn_a = hello_a["conn"].clone();

    send(&mut a, json!({ "t": "state", "scene": "meadow", "x": 1, "y": 2, "emoji": "🦊" })).await;
    assert_eq!(recv(&mut a).await, json!({ "t": "peers", "scene": "meadow", "peers": [] }));

    let (mut b, _) = connect_async(format!("ws://{addr}/ws?token={token_b}")).await.unwrap();
    let conn_b = recv(&mut b).await["conn"].clone();
    assert_ne!(conn_a, conn_b);

    send(&mut b, json!({ "t": "state", "scene": "meadow", "x": 5, "y": 6, "emoji": "🐸" })).await;
    assert_eq!(
        recv(&mut b).await,
        json!({ "t": "peers", "scene": "meadow", "peers": [
            { "id": conn_a, "name": "Ada", "x": 1, "y": 2, "emoji": "🦊" }
        ]})
    );
    assert_eq!(
        recv(&mut a).await,
        json!({ "t": "peer", "id": conn_b, "name": "Bo", "scene": "meadow",
                "x": 5, "y": 6, "emoji": "🐸" })
    );

    let (_, health) = call(&app, "GET", "/api/health", None, None).await;
    assert_eq!(health["online"], 2);

    // Moving within a scene sends `peer` to others and nothing back to the mover.
    send(&mut a, json!({ "t": "state", "scene": "meadow", "x": 2, "y": 2, "emoji": "🦊" })).await;
    let moved = recv(&mut b).await;
    assert_eq!((&moved["t"], &moved["x"]), (&json!("peer"), &json!(2)));

    // Oversized and malformed messages are dropped without closing the socket.
    send(&mut a, json!({ "t": "emote", "emoji": "x".repeat(33) })).await;
    send(&mut a, json!({ "t": "wat" })).await;
    send(&mut a, json!({ "t": "emote", "emoji": "🎉" })).await;
    assert_eq!(recv(&mut b).await, json!({ "t": "emote", "id": conn_a, "emoji": "🎉" }));

    // Changing scene tells the old scene and lists the (empty) new one.
    send(&mut b, json!({ "t": "state", "scene": "cave", "x": 0, "y": 0, "emoji": "🐸" })).await;
    assert_eq!(recv(&mut a).await, json!({ "t": "leave", "id": conn_b }));
    assert_eq!(recv(&mut b).await, json!({ "t": "peers", "scene": "cave", "peers": [] }));

    // Disconnecting tells whoever shares the scene.
    send(&mut a, json!({ "t": "state", "scene": "cave", "x": 9, "y": 9, "emoji": "🦊" })).await;
    assert_eq!(recv(&mut b).await["t"], "peer");
    drop(a);
    assert_eq!(recv(&mut b).await, json!({ "t": "leave", "id": conn_a }));
}
