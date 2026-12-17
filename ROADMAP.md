# Roadmap

Everything asked for, where it stands, and where it would go in the code.
Move lines between sections as things happen.

## Done

**Worlds**
- [x] Emojirama, A Year Around the Mountain, The Small Hours
- [x] The Drowned Hour: a mystery. A lantern shows the same places as they were on one night; some ways exist only in one of the two. Three endings, reachable in any order, at any time
- [x] What the River Carries: one direction only. Four mouthfuls of water, and everyone who could use one. Two routes, three endings, and a way round again
- [x] Five Past Four: a small one, about keeping and letting go. Moments sealed in amber; three endings
- [x] Ten Thousand Lights (万家灯火): a Chinese New Year's Eve in five small places, written in Chinese first. What you write becomes real
- [x] The Workshop: the lab, as a place you can walk around

**Ways of being in a world**
- [x] Edges that fade into haze, sea, cloud or dark instead of stopping
- [x] Ways you can only just see (the Veil material), shown by standing near or by a ripple
- [x] One-way worlds (`oneWay`), auto-run scenes with a fixed camera (`run`, `cam.lock`), a camera that follows a path (`camAt`)
- [x] Land that wakes up where you walk (`bloom`)
- [x] Wind that carries you (`g.glide`), short camera moments (`g.look`)

**Languages**
- [x] Two languages on screen at once, either one first; pinyin, and lines read aloud
- [x] Every world's text goes through one door (`i18n/`), so older stories can be translated without touching them

**Films**
- [x] Films as plain lists (`game/cinema.ts`): camera, lens, blur, walking, lines, skippable at any point
- [x] An opening for every place; mixed into play, and cameras that frame a spot while you walk it (`frames`)

**Controls**
- [x] Holding a direction runs: lean into it, waddle, rock back on stopping. Cruise is gone
- [x] A camera with momentum: zigzags come out as the diagonal they really are
- [x] Zoom by sliding on the left, right or bottom edge
- [x] Touch areas you can drag, resize, try out and show on screen
- [x] Ground that turns see-through when it would hide you

**How things look**
- [x] Die-cut pieces everywhere; the other styles stay in Settings and the Lab
- [x] Emoji inside columns, up to the size of a hill: amber, glass, ice, water (`b.embed`)

**Things to look things up in**
- [x] Map: what you've seen, how places join, tap to go back
- [x] Dictionary: every emoji plus hieroglyphs, runes and other old scripts; related ones; your own words
- [x] Lab: materials for ground and for emoji, writing on columns

## Next

- [ ] Translate the older worlds into Chinese: one catalogue file each in `i18n/zh/`
- [ ] Have a native speaker read the Chinese of Ten Thousand Lights, and the pinyin over it
- [ ] Play on a real iPhone and tune: thumb reach, edge zoom speed, heat, Safari's own edge gestures
- [ ] Music of your own: a folder of tracks and a line per scene in `MOODS` (`engine/audio.ts`); crossfade with the generated music
- [ ] Use your own words from the dictionary in the worlds (signs, names, search on the map)
- [ ] Save what you make on the bench, and put it into a world
- [ ] More Unicode in the older worlds, now that walls can be written on
- [ ] Things inside the ground in the older worlds: fish under the Cove, fossils in the Caverns
- [ ] Use the other piece styles to say something: one world in paper, one character in enamel
- [ ] A photo mode: hide everything, frame, save a picture
- [ ] Keepsakes from the story worlds that change something in another world

## Later: other kinds of games

Each of these is a new *rule set* over the same ground, pieces, shaders and
input. The seam to cut first is a small `Mode` interface (`start / step /
input / end`) so a scene can say "I'm a runner" or "I'm a board". The rapids
(`runStep` in `game/game.ts`) are the first one, still living inside the game
loop; moving it out is the right first job.

- [ ] Endless runner: the rapids, generated as you go, with speed, lanes and jumps
- [ ] Matching puzzle: a board of columns, pieces that fall and join into new words
- [ ] Sliding and pushing puzzles, on the same tiles
- [ ] Small games inside worlds: a stall in the Bazaar, a machine on the Moon
- [ ] Learning: a word a day, spelling with pictures, other languages in the dictionary
- [ ] Fixed, following and side-on cameras as named choices per scene
- [ ] Films recorded to video, with their own music
- [ ] Other homes for the game: iPhone, Apple TV, Switch. `cinema.ts`, `i18n/` and the scene recipes do not touch the browser much; input and drawing are the parts to wrap
- [ ] Several people in one world (the Rust server already shares positions)
- [ ] Making your own world in the browser and sharing it as a link

## Rules worth keeping

- Nothing recognisable from anybody else's game, film or book
- No wall you can't see a reason for; if it stops you, it should look like it would
- A scene is a recipe, not a file. A material is one entry in a list
- A scene pays only for the materials it uses. Old scenes must not get slower
- Old saves always open
