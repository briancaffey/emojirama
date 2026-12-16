# Emojirama 🌈

A small, tactile world of joined-up words. Every tile is a little column; every
emoji is a game piece standing on one. Someone has *unjoined* all the compound
words — you walk around, collect the halves, and join them back together.

![Hamlet](screenshots/03-hamlet.png)

## Run it

**Everything (game + Rust server + Postgres), one command:**

```bash
docker compose up --build
```

Then open <http://localhost:8080>. The Piece Lab is at <http://localhost:8080/lab.html>.

**Development (hot reload):**

```bash
cd client && npm install && npm run dev      # http://localhost:5173
cd server && cargo run                       # optional, :8787 — cloud saves + other players
```

The game works with no server at all — it saves to the browser and shows an
orange dot instead of a green one. With `DATABASE_URL` unset the server keeps
saves in memory; set it to a Postgres URL to persist.

## Controls

| | Keyboard | Touch |
|---|---|---|
| Walk | `WASD`, arrows, or `IJKL` | walk stick |
| Camera | `Shift`+`IJKL`, drag, `Q`/`E` quarter-turn, wheel to zoom, `R` to reset | camera stick, pinch |
| Talk / use | walk into things, or `Space` / `Enter` / `F` | action button |
| Bag, words, journal, settings | `Tab` / `Esc` | 🎒 button |
| Think (a hint) | `H`: pictures first, press again for words | 💭 button |
| Fish | face water and press `Space` (needs a 🎣) | action button |
| Fullscreen | `G` | ⛶ button |

Movement is camera-relative. In the bag, tap two things and press **Join**.
Settings let you switch emoji pack, piece style, move animation and which
thumb walks.

## What's in the world

Nine scenes. Six tell the story and are joined by paths, doors, a cave, a
boat and a rainbow: Hyphen Hamlet, the Whisperwoods, Castle Capital, the
Glimmer Caverns, Saltwhistle Cove and the Width Between. Three are for
wandering:

- **Ampersand Bazaar**: down the stair at the south end of the Hamlet. A
  terraced market with shops, a wanted board, a Cataloguer who pays for
  every new kind of thing you have held, a dog to befriend, and five
  half-people who become artist, singer, mechanic, scientist and astronaut
  when you hand them the right object.
- **The Ellipsis**: through the Far Gate at the bottom of the Bazaar. It has
  no edge. Nine countries, each with its own forage, plus pyramids, towers,
  hedge mazes, riddle shrines, caravans, fairy rings and doors home, all
  generated as you walk.
- **The Moon**: by rocket, once the mechanic has built one.

Other things to find: coins and chests, levers that raise stairs and
stepping stones, crates and pressure plates, garden plots, fishing, a pet
that follows you and digs up coins, and an album of everything you've held.
Chests on ledges can only be opened from their own level, so look for the
way up. Nothing outside a scene is a wall you can see: the ground curves
away into haze instead of ending.

The journal tab always tells you what to try next, the owl gives hints, and
`H` thinks one for you.

## Layout

```
client/                 Vite + TypeScript + three.js (no framework)
  src/engine/           ecs, terrain (instanced columns), pieces (instanced layered quads),
                        emoji atlas, camera rig, input, audio, noise
  src/game/             game loop & systems, items & recipes, save state, net, story
  src/game/scenes/      one file per scene — maps, characters and dialogue live together
  src/ui/               HUD, dialogue, menu, touch controls
  src/lab.ts            Piece Lab: nine ways to turn an emoji into a game piece
  public/emoji/<pack>/  downloaded emoji packs
server/                 Rust (axum + tokio + sqlx): login, saves, WebSocket presence
scripts/fetch-emoji.mjs scans the source for every emoji used and downloads each pack
screenshots/            reference shots of every scene, style and pack
```

Rendering is three draw calls for a whole scene (terrain, opaque piece layers,
clear-coat piece layers), about 1 ms a frame on an M1.

### Adding things

- **A scene:** copy a file in `client/src/game/scenes/`, register it in `index.ts`.
- **A character:** `b.put({ e: '🦉', x, y, name, talk: async (g, say) => { … } })`.
- **A word to join:** add a line to `RECIPES` in `client/src/game/items.ts`.
- **A piece style:** add a recipe of layers to `STYLES` in `client/src/engine/pieces.ts`;
  it appears in the Piece Lab and in Settings automatically.
- After adding new emoji, run `npm run emoji` in `client/` to fetch them for every pack.

## Emoji packs

| Pack | Source | Licence |
|---|---|---|
| System | whatever the device draws (Apple on Mac/iOS) | not redistributed |
| Fluent | Microsoft Fluent Emoji | MIT |
| Twemoji | jdecked/twemoji | CC-BY 4.0 (graphics) |
| Noto | Google Noto Emoji | Apache 2.0 |
| OpenMoji | openmoji.org | CC-BY-SA 4.0 |

Apple's artwork is only ever drawn from the system font on the player's own
device; it is not bundled. A handful of glyphs missing from Fluent fall back
to the system font.

## Server API

`GET /api/health` · `POST /api/login {name?, token?}` → `{token, player}` ·
`GET`/`PUT /api/save` (Bearer token) · `WS /ws?token=` for presence.
See [server/README.md](server/README.md).
