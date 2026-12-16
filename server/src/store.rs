//! Persistence behind a small trait: Postgres in production, in-memory for zero-setup dev.

use std::{collections::HashMap, sync::Mutex};

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use serde::Serialize;
use serde_json::Value;
use sqlx::{PgPool, Row, postgres::PgPoolOptions};
use uuid::Uuid;

pub type StoreError = Box<dyn std::error::Error + Send + Sync>;
pub type StoreResult<T> = Result<T, StoreError>;

#[derive(Clone, Debug, Serialize)]
pub struct Player {
    pub id: Uuid,
    pub name: String,
}

#[derive(Clone, Debug)]
pub struct Save {
    pub data: Value,
    pub updated_at: DateTime<Utc>,
}

#[async_trait]
pub trait Store: Send + Sync + 'static {
    /// Short label reported by the health endpoint.
    fn kind(&self) -> &'static str;
    /// Creates a player and returns it with its freshly minted token.
    async fn create_player(&self, name: &str) -> StoreResult<(String, Player)>;
    async fn player_by_token(&self, token: &str) -> StoreResult<Option<Player>>;
    async fn rename_player(&self, id: Uuid, name: &str) -> StoreResult<()>;
    async fn load_save(&self, player: Uuid) -> StoreResult<Option<Save>>;
    async fn put_save(&self, player: Uuid, data: &Value) -> StoreResult<()>;
}

/// An opaque 64-hex-char bearer token (two random UUIDs).
fn new_token() -> String {
    format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple())
}

// ---------------------------------------------------------------- memory

#[derive(Default)]
pub struct MemoryStore(Mutex<Memory>);

#[derive(Default)]
struct Memory {
    players: HashMap<Uuid, Player>,
    tokens: HashMap<String, Uuid>,
    saves: HashMap<Uuid, Save>,
}

impl MemoryStore {
    fn lock(&self) -> std::sync::MutexGuard<'_, Memory> {
        self.0.lock().unwrap_or_else(|e| e.into_inner())
    }
}

#[async_trait]
impl Store for MemoryStore {
    fn kind(&self) -> &'static str {
        "memory"
    }

    async fn create_player(&self, name: &str) -> StoreResult<(String, Player)> {
        let player = Player { id: Uuid::new_v4(), name: name.to_owned() };
        let token = new_token();
        let mut m = self.lock();
        m.tokens.insert(token.clone(), player.id);
        m.players.insert(player.id, player.clone());
        Ok((token, player))
    }

    async fn player_by_token(&self, token: &str) -> StoreResult<Option<Player>> {
        let m = self.lock();
        Ok(m.tokens.get(token).and_then(|id| m.players.get(id)).cloned())
    }

    async fn rename_player(&self, id: Uuid, name: &str) -> StoreResult<()> {
        if let Some(p) = self.lock().players.get_mut(&id) {
            p.name = name.to_owned();
        }
        Ok(())
    }

    async fn load_save(&self, player: Uuid) -> StoreResult<Option<Save>> {
        Ok(self.lock().saves.get(&player).cloned())
    }

    async fn put_save(&self, player: Uuid, data: &Value) -> StoreResult<()> {
        let save = Save { data: data.clone(), updated_at: Utc::now() };
        self.lock().saves.insert(player, save);
        Ok(())
    }
}

// -------------------------------------------------------------- postgres

pub struct PgStore(PgPool);

const SCHEMA: [&str; 2] = [
    "CREATE TABLE IF NOT EXISTS players (
        id uuid PRIMARY KEY,
        token text NOT NULL UNIQUE,
        name text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
    )",
    "CREATE TABLE IF NOT EXISTS saves (
        player_id uuid PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
        data jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
    )",
];

impl PgStore {
    /// Connects and ensures the schema exists.
    pub async fn connect(url: &str) -> StoreResult<Self> {
        let pool = PgPoolOptions::new().max_connections(16).connect(url).await?;
        for ddl in SCHEMA {
            sqlx::query(ddl).execute(&pool).await?;
        }
        Ok(Self(pool))
    }
}

#[async_trait]
impl Store for PgStore {
    fn kind(&self) -> &'static str {
        "postgres"
    }

    async fn create_player(&self, name: &str) -> StoreResult<(String, Player)> {
        let player = Player { id: Uuid::new_v4(), name: name.to_owned() };
        let token = new_token();
        sqlx::query("INSERT INTO players (id, token, name) VALUES ($1, $2, $3)")
            .bind(player.id)
            .bind(&token)
            .bind(&player.name)
            .execute(&self.0)
            .await?;
        Ok((token, player))
    }

    async fn player_by_token(&self, token: &str) -> StoreResult<Option<Player>> {
        let row = sqlx::query("SELECT id, name FROM players WHERE token = $1")
            .bind(token)
            .fetch_optional(&self.0)
            .await?;
        row.map(|r| Ok(Player { id: r.try_get("id")?, name: r.try_get("name")? }))
            .transpose()
    }

    async fn rename_player(&self, id: Uuid, name: &str) -> StoreResult<()> {
        sqlx::query("UPDATE players SET name = $2 WHERE id = $1")
            .bind(id)
            .bind(name)
            .execute(&self.0)
            .await?;
        Ok(())
    }

    async fn load_save(&self, player: Uuid) -> StoreResult<Option<Save>> {
        let row = sqlx::query("SELECT data, updated_at FROM saves WHERE player_id = $1")
            .bind(player)
            .fetch_optional(&self.0)
            .await?;
        row.map(|r| Ok(Save { data: r.try_get("data")?, updated_at: r.try_get("updated_at")? }))
            .transpose()
    }

    async fn put_save(&self, player: Uuid, data: &Value) -> StoreResult<()> {
        sqlx::query(
            "INSERT INTO saves (player_id, data, updated_at) VALUES ($1, $2, now())
             ON CONFLICT (player_id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()",
        )
        .bind(player)
        .bind(data)
        .execute(&self.0)
        .await?;
        Ok(())
    }
}
