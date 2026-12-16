# Emojirama 🌈

Three little worlds, made entirely of emoji. Every tile is a small column;
every emoji is a game piece standing on one.

![Choosing a world](screenshots/v3-home.png)

- **Emojirama**, the original. Someone has *unjoined* all the compound words.
  Collect the halves and join them back together. Nine places and a story.
- **A Year Around the Mountain**. One mountain with the whole year wrapped
  around it: blossom, a summer night festival, terraced rice fields in
  autumn, a frozen lake, and a teahouse.
- **The Small Hours**. Fall asleep and wander through a clock made of planets,
  a rainbow you can climb, a floor that is a piano, a reef wound like a shell,
  and a cake four storeys high.

The last two have nothing to solve. Touch anything and something happens, and
24 keepsakes are hidden in each. Every world has its own save.

![A Year Around the Mountain](screenshots/v3-year.png)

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

## Play it

**https://briancaffey.github.io/emojirama/** is the campaign: single player,
no server, progress saved in the browser. Close the tab and you are exactly
where you left off next time. It is installable (Add to Home Screen on a
phone, the install button in a desktop browser's address bar) and works
offline once it has loaded.

### Two ways to build it

| | Campaign (static) | With the server |
|---|---|---|
| Build | `VITE_STATIC=1 npm run build` in `client/` | `docker compose up --build` |
| Needs | any static host | Rust server + Postgres |
| Saves | browser `localStorage` | browser, mirrored to the server |
| Other players | no | live presence in each scene |

The same client does both. Without `VITE_STATIC` it looks for the server and
quietly carries on without it if there is none. All URLs are relative, so the
build runs from a domain root or a sub-path. `.github/workflows/pages.yml`
builds the campaign and deploys it to GitHub Pages on every push to `main`.

## Controls

Walking has the same four gears on every device, plus "go there".

| | Keyboard and mouse | Touch |
|---|---|---|
| Step | tap `WASD`, `IJKL` or arrows | swipe on the walking half, the way the tiles run |
| Walk, then run | hold a direction | swipe and keep your thumb down |
| Sprint | `Shift` + `WASD` | swipe further |
| Cruise (hands-free) | double-tap a direction; tap another to steer; `Space` stops | flick twice the same way; flick to steer; tap stops |
| Go there | click a tile, person or thing | tap a tile, person, thing or (with a rod) water |
| Camera | `Shift`+`IJKL`, drag, `Q`/`E` quarter-turn, wheel to zoom, `R` to reset | drag on the other half, pinch to zoom |
| Talk / use | walk into things, or `Space` / `Enter` / `F` | walk into it or tap it |
| In a conversation | any key moves it on, `Esc` skips the rest | tap anywhere, or the skip button |
| Think (a hint) | `H`: pictures first, press again for words | 💭 at the top |
| Fish | face water and press `Space` (needs a 🎣) | tap the water |
| Backpack: worlds, settings, stats | `Tab` / `Esc` | 🎒 button |
| Fullscreen | `G` | Settings, where the browser allows it |

Movement is camera-relative. Touch has no on-screen controls at all. Going
to a tapped tile finds its own way round obstacles and picks up loose items
and coins it passes, but never starts a conversation unless you tapped the
person. Holding a direction into a lone obstacle slips round it. A tutorial covering all of this appears on first play and can be
reopened from Settings. In the bag, tap two things and press **Join**.

Settings: emoji pack, piece style, step animation (Lively mixes quick skips
with the odd flip, twirl or cartwheel), speech (typed, or one big word at a
time for speed-reading), sound-effect and music levels (the music is
generated, calm, and in a different key in each scene), lively or steady camera, and which half of the
screen walks.

### Updating the installed app

**Settings → Get the latest version → Update now** fetches the newest build
and reloads. It checks for a connection first, replaces only the cached
program, and never touches saves or settings.

**Stats** in the backpack shows frame rate, draw calls, texture memory, save
and file sizes, and what every scene is made of, measured live.

## What's in the original world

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
  src/game/scenes/      one file per scene of the original world, and the index of all of them
  src/game/worlds/      the list of worlds, the painting toolkit (art.ts), and a folder per new world
  src/ui/               HUD, dialogue, menu, touch controls
  src/lab.ts            Piece Lab: nine ways to turn an emoji into a game piece
  public/emoji/<pack>/  downloaded emoji packs
server/                 Rust (axum + tokio + sqlx): login, saves, WebSocket presence
scripts/fetch-emoji.mjs scans the source for every emoji used and downloads each pack
screenshots/            reference shots of every scene, style and pack
```

Rendering is three draw calls for a whole scene (terrain, opaque piece layers,
clear-coat piece layers), about 1 ms a frame on an M1.

### How worlds are stored

A scene is a recipe, not a map file: a short TypeScript function that paints
ground from formulas (rings, spirals, waves, gradients) and places pieces on
it. The same recipe always grows the same place. All 21 scenes hold about
50,000 columns and 11,000 pieces; written out as JSON they would be 2.7 MB,
and as recipes they are part of a program that downloads in about 260 KB. The
emoji are drawn by the device, so they cost nothing to ship.

### Adding things

- **A world:** describe it in `client/src/game/worlds/index.ts` (name, colours,
  poster, scenes, keepsakes), write its scenes in a folder beside it with the
  helpers in `art.ts`, and register them in `scenes/index.ts`. The home screen,
  saves, menu and stats pick it up from there.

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
