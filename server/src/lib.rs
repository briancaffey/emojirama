//! Emojirama backend: guest login, save storage, and real-time presence.

pub mod api;
pub mod hub;
pub mod store;

use std::sync::Arc;

use axum::{
    Router,
    extract::DefaultBodyLimit,
    routing::{get, post},
};
use tower_http::{cors::CorsLayer, trace::TraceLayer};

/// Shared application state; cheap to clone.
#[derive(Clone)]
pub struct AppState {
    pub store: Arc<dyn store::Store>,
    pub hub: Arc<hub::Hub>,
}

impl AppState {
    pub fn new(store: Arc<dyn store::Store>) -> Self {
        Self { store, hub: Arc::default() }
    }
}

/// Largest accepted request body (save games).
const MAX_BODY_BYTES: usize = 1024 * 1024;

pub fn app(state: AppState) -> Router {
    Router::new()
        .route("/api/health", get(api::health))
        .route("/api/login", post(api::login))
        .route("/api/save", get(api::get_save).put(api::put_save))
        .route("/ws", get(hub::ws_handler))
        .layer(DefaultBodyLimit::max(MAX_BODY_BYTES))
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http())
        .with_state(state)
}
