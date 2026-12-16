# Emojirama server

A single-binary axum + tokio backend: one-click guest login, save-game storage,
and real-time presence over WebSocket.

## Run

```sh
cargo run                      # in-memory store, http://localhost:8787
cargo test

docker build -t emojirama-server .
docker run --rm -p 8787:8787 emojirama-server
```

| Env var        | Default | Meaning                                                              |
| -------------- | ------- | -------------------------------------------------------------------- |
| `PORT`         | `8787`  | Listens on `0.0.0.0:$PORT`.                                          |
| `DATABASE_URL` | unset   | Postgres URL. Tables are created at startup. Unset = in-memory store (lost on restart). |

## Layout

| File           | Role                                                        |
| -------------- | ----------------------------------------------------------- |
| `src/main.rs`  | Env, store selection, listener, graceful shutdown.          |
| `src/lib.rs`   | `AppState` and the router (`app()`), CORS, body limit.      |
| `src/api.rs`   | HTTP handlers and auth.                                     |
| `src/store.rs` | `Store` trait with `MemoryStore` and `PgStore`.             |
| `src/hub.rs`   | WebSocket presence hub.                                     |
| `tests/api.rs` | Integration tests against the in-memory store.              |

## HTTP API

All bodies are JSON. CORS is fully permissive. Errors are `{"error": "..."}`.

### `GET /api/health`
`{"ok":true,"store":"memory"|"postgres","online":<open ws connections>}`

### `POST /api/login`
Body `{"name"?: string, "token"?: string}` (an empty body is fine).

Returns `{"token": string, "player": {"id": uuid, "name": string}}`.

- With a valid `token`: returns that player, renaming it first if `name` is given.
- Otherwise (no token, or an unknown one): creates a new player with a fresh
  64-hex-char token. Name defaults to `"Wanderer"`.
- Names are trimmed and cut to 32 characters.

There are no passwords: the token is the credential, so keep it in `localStorage`.

### `GET /api/save`
Header `Authorization: Bearer <token>`.

Returns `{"save": <any JSON> | null, "updated_at": <RFC 3339 UTC string> | null}`.
`401 {"error":"unauthorized"}` on a missing or unknown token.

### `PUT /api/save`
Header `Authorization: Bearer <token>`, body `{"save": <any JSON>}`, at most 1 MiB
(`413` beyond that). Returns `{"ok":true}`. Replaces the previous save.

## WebSocket presence

`GET /ws?token=<token>` — `401` if the token is invalid. Messages are JSON text
frames tagged with `t`. Each connection has its own id, which is the `id` in
every peer-related message, so two tabs of one player see each other.

Client → server:

| Message | Notes |
| ------- | ----- |
| `{"t":"state","scene":string,"x":int,"y":int,"emoji":string,"name"?:string}` | Send on every move and on scene change. |
| `{"t":"emote","emoji":string}` | Ignored until a `state` has been sent. |

Server → client:

| Message | When |
| ------- | ---- |
| `{"t":"hello","id":<player id>,"conn":<connection id>}` | On connect. |
| `{"t":"peers","scene","peers":[{"id","name","x","y","emoji"}]}` | To you, after your scene changes (including your first `state`): everyone else there. |
| `{"t":"peer","id","name","scene","x","y","emoji"}` | To the others in a scene when someone arrives or moves. |
| `{"t":"leave","id"}` | To the old scene when someone changes scene or disconnects. |
| `{"t":"emote","id","emoji"}` | To the others in the scene. |

You never receive your own `peer`, `leave` or `emote`.

Limits: `scene` 1–64 bytes, `emoji` at most 32 bytes, `name` cut to 32 characters,
`x`/`y` 32-bit signed integers, frames at most 4 KiB. A message that breaks a limit
or does not parse is ignored; the socket stays open. A `name` sent over the socket
changes the name peers see for that connection only; it is not saved.
