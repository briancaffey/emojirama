//! JSON HTTP handlers: health, guest login, save games.

use axum::{
    Json,
    extract::State,
    http::{HeaderMap, StatusCode, header::AUTHORIZATION},
    response::{IntoResponse, Response},
};
use chrono::SecondsFormat;
use serde::Deserialize;
use serde_json::{Value, json};

use crate::{
    AppState,
    store::{Player, StoreError},
};

pub const DEFAULT_NAME: &str = "Wanderer";
pub const MAX_NAME_CHARS: usize = 32;

pub enum ApiError {
    Unauthorized,
    Internal(StoreError),
}

impl From<StoreError> for ApiError {
    fn from(e: StoreError) -> Self {
        Self::Internal(e)
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let (status, msg) = match self {
            Self::Unauthorized => (StatusCode::UNAUTHORIZED, "unauthorized"),
            Self::Internal(e) => {
                tracing::error!(error = %e, "store failure");
                (StatusCode::INTERNAL_SERVER_ERROR, "internal")
            }
        };
        (status, Json(json!({ "error": msg }))).into_response()
    }
}

type ApiResult = Result<Json<Value>, ApiError>;

/// Trims a display name and caps it at `MAX_NAME_CHARS`; `None` if nothing is left.
pub fn clean_name(raw: &str) -> Option<String> {
    let name: String = raw.trim().chars().take(MAX_NAME_CHARS).collect();
    (!name.is_empty()).then_some(name)
}

/// Resolves a token to its player, or `Unauthorized`.
pub async fn authenticate(state: &AppState, token: &str) -> Result<Player, ApiError> {
    if token.is_empty() {
        return Err(ApiError::Unauthorized);
    }
    state.store.player_by_token(token).await?.ok_or(ApiError::Unauthorized)
}

async fn bearer(state: &AppState, headers: &HeaderMap) -> Result<Player, ApiError> {
    let token = headers
        .get(AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .ok_or(ApiError::Unauthorized)?;
    authenticate(state, token.trim()).await
}

pub async fn health(State(state): State<AppState>) -> Json<Value> {
    Json(json!({ "ok": true, "store": state.store.kind(), "online": state.hub.online() }))
}

#[derive(Default, Deserialize)]
pub struct LoginReq {
    name: Option<String>,
    token: Option<String>,
}

pub async fn login(State(state): State<AppState>, body: Option<Json<LoginReq>>) -> ApiResult {
    let Json(req) = body.unwrap_or_default();
    let name = req.name.as_deref().and_then(clean_name);

    let existing = match req.token.as_deref() {
        Some(token) if !token.is_empty() => {
            state.store.player_by_token(token).await?.map(|p| (token.to_owned(), p))
        }
        _ => None,
    };

    let (token, player) = match existing {
        Some((token, mut player)) => {
            if let Some(name) = name.filter(|n| *n != player.name) {
                state.store.rename_player(player.id, &name).await?;
                player.name = name;
            }
            (token, player)
        }
        None => state.store.create_player(name.as_deref().unwrap_or(DEFAULT_NAME)).await?,
    };
    Ok(Json(json!({ "token": token, "player": player })))
}

pub async fn get_save(State(state): State<AppState>, headers: HeaderMap) -> ApiResult {
    let player = bearer(&state, &headers).await?;
    let save = state.store.load_save(player.id).await?;
    let (data, updated_at) = match save {
        Some(s) => (s.data, Some(s.updated_at.to_rfc3339_opts(SecondsFormat::Millis, true))),
        None => (Value::Null, None),
    };
    Ok(Json(json!({ "save": data, "updated_at": updated_at })))
}

#[derive(Deserialize)]
pub struct PutSaveReq {
    save: Value,
}

pub async fn put_save(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<PutSaveReq>,
) -> ApiResult {
    let player = bearer(&state, &headers).await?;
    state.store.put_save(player.id, &req.save).await?;
    Ok(Json(json!({ "ok": true })))
}
