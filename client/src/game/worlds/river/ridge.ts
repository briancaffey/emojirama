import { blend, door, grain, keep, loopPts, paint, ramp, SceneBuilder, stand, step, Surf, type LegendFn, type SceneData } from '../art';
import { ash, DOWNHILL, gave, give, someone, sow } from './kit';

// The Ridge: what's left of a mountain chain, standing in cloud. The wind does the walking.
const W = 76, H = 104;
type Mesa = [number, number, number, number]; // x, y, radius, height
const M: Record<string, Mesa> = { a: [38, 11, 6.5, 6], b: [21, 30, 6.5, 5], c: [56, 33, 6, 5.25], d: [39, 50, 7.5, 3.5], e: [63, 60, 3.6, 4], f: [24, 71, 5.5, 2], g: [42, 89, 8, 0.5] };

export function ridge(): SceneData {
  const b = new SceneBuilder('ridge', W, H, 7171);
  const lush = (x: number, y: number) => ramp([0xf2a8b8, 0xf7cf8a, 0x9fd08a, 0x62b98a], 0.5 + b.n(x, y, 0.13, 7));
  const land: LegendFn = (b, x, y) => {
    for (const [mx, my, r, h] of Object.values(M)) {
      const d = Math.hypot(x - mx, y - my) + b.n(x, y, 0.3, 2) * 1.4;
      if (d < r) return b.ground(x, y, step(h + Math.max(0, b.n(x, y, 0.2, 3)) * 0.6), grain(b, x, y, ash(lush(x, y)), 0.04));
    }
    // the tops of clouds; far too soft to stand on
    const c = b.n(x, y, 0.07, 5);
    b.ground(x, y, step(-7 + c * 2.4), grain(b, x, y, ramp([0xb9c6ea, 0xe6e4f6, 0xfff4ee], 0.5 + c * 0.9), 0.015), false, Surf.Shimmer);
  };
  b.beyond(land);
  paint(b, land);

  /** A place where the wind comes up. Step in and it takes you across. */
  const wind = (x: number, y: number, tx: number, ty: number, high = 4) => {
    const t = b.get(x, y)!;
    b.clearAt(x, y);
    b.ground(x, y, t.h, 0xdff2ff, true, Surf.Aurora);
    t.walk = true;
    b.get(x, y)!.glyph = { top: '🌀', paint: true, glow: 0.8 };
    b.clearAt(tx, ty);
    b.trigger(x, y, { run: (g) => { g.ripple(x, y, 0.4); g.burst(x, y, ['🍃', '💨'], 8, { up: 0.5, gravity: -2, speed: 2 }); g.after(0.02, () => g.glide(tx, ty, high)); } });
    for (let i = 0; i < 4; i++) b.put({ e: i & 1 ? '🍃' : '✨', x, y, ghost: true, size: 0.35, orbit: { cx: x, cy: y, r: 0.7, speed: 2.5, phase: i / 4, h: 1.2 + i * 0.7 + (b.get(x, y)?.h ?? 0), tilt: 0.3 } });
  };
  wind(34, 15, 23, 26);
  wind(42, 15, 54, 29);
  wind(26, 32, 51, 33, 5);
  wind(51, 35, 26, 30, 5);
  wind(23, 35, 35, 46);
  wind(54, 37, 43, 46);
  wind(35, 54, 26, 67);
  wind(27, 74, 38, 84);
  wind(61, 62, 28, 69, 6);
  // the one that isn’t on the way to anything
  for (const [x, y] of [[46, 52], [47, 52], [48, 52], [48, 53], [49, 53], [50, 53], [50, 54], [51, 54], [52, 54], [52, 55], [53, 55], [54, 55], [54, 56], [55, 56], [56, 56], [56, 57], [57, 57], [58, 57], [58, 58], [59, 58], [60, 58], [60, 59]]) if (!b.get(x, y)!.walk) b.ground(x, y, 3.75, 0xdfe8ff, true, Surf.Veil);
  keep(b, 64, 60, '🥚', { glow: 3 });
  stand(b, 65, 58, '🪺', { size: 1 });
  keep(b, 58, 31, '🧭');

  someone(b, 19, 28, '🦅', 'An eagle, sitting very still', async (g, say, me) => {
    if (gave(g, 'eagle')) return;
    await say('I haven’t moved in eleven days. If I go for water they’ll be cold. If I don’t they’ll dry.');
    const i = await g.choose(me, 'I’m not asking. I’d like that understood.', ['Give her a mouthful', 'Say you’re sorry, and go']);
    if (i === 0) {
      give(g, 'eagle');
      await say('…');
      await say('When you get there I’ll come and tell you whether they hatched. You’ll want to know. People do.');
    } else await say('So am I.');
  }, { when: (g) => !gave(g, 'eagle'), size: 1.6 });
  b.put({ e: '🪺', x: 19, y: 28, when: (g) => gave(g, 'eagle'), size: 1.4, name: 'Three eggs, still warm' });
  someone(b, 40, 48, '🧑🏾‍🦯', 'Someone flying a kite', ['Don’t tell me what it looks like. I’ve got it on a string, I know exactly what it’s doing.', 'There’s an updraught over to the side that everybody misses. It’s very quiet. It goes nowhere useful. I go there all the time.', 'You’re carrying something. You’re walking like a person with soup.']);
  b.put({ e: '🪁', x: 40, y: 48, ghost: true, size: 1.6, sway: 3, orbit: { cx: 43, cy: 51, r: 2.4, speed: 0.5, h: 9, tilt: 1 } });
  someone(b, 41, 13, '🐐', 'A goat', ['(It has eaten the sign that said where the winds go.)']);
  for (const [k, n] of [['a', 3], ['b', 4], ['c', 4], ['d', 5], ['f', 3], ['g', 6]] as const) for (let i = 0; i < n; i++) {
    const [mx, my, r] = M[k], a = b.r(i, mx, 9) * 6.28, x = Math.round(mx + Math.cos(a) * (r - 2)), y = Math.round(my + Math.sin(a) * (r - 2));
    if (b.get(x, y)?.walk && !b.solidAt(x, y) && !b.get(x, y)!.glyph) stand(b, x, y, '🪾', { size: 1.5 + b.r(i, my, 8) * 0.6, ghost: true, sway: 0.7 });
  }
  b.glade(45, 93, 1.6, (b, x, y) => b.ground(x, y, 0.5, grain(b, x, y, 0x5f7a6a, 0.04)));
  door(b, 45, 94, '🌳', 'rootmother', 'start', 'Down, into the trees', { landmark: true, size: 2 });
  sow(b, ['🌸', '🌺', '🌼', '🌿', '🍀'], 0.2, (x, y) => !b.get(x, y)!.glyph);
  for (let i = 0; i < 5; i++) b.put({ e: ['🕊️', '🐦', '🦢'][i % 3], x: 38, y: 50, ghost: true, size: 0.8, faces: 'left', track: { pts: loopPts(38, 22 + i * 14, 20 - i, 28, 12), speed: 2.6 + i * 0.2, phase: i / 5, sea: 8 - i * 0.8 } });

  b.spawn('start', 38, 9);
  return b.finish({
    name: 'The Ridge', tagline: 'the wind does the walking', bg: 0xe9dff2, vignette: 'rgba(120, 90, 150, 0.3)', ambient: 0.68,
    look: { sky: [0xffc9b4, 0xb8c4ee], disc: [0.1, 0.55, 0.1, 1, 0xfff0d0] },
    weather: { n: 40, e: (_x, _y, i) => (i % 3 ? '🍃' : '☁️'), kind: 'fall', size: 0.24, speed: 0.3, wind: 3.4 },
    cam: { yaw: DOWNHILL, dist: 6, pitch: -0.12 }, far: 7,
    bloom: { r: 3.2, tile: (x, y) => { const t = b.get(x, y); return !t?.walk || t.surf === Surf.Veil || t.glyph ? null : { color: blend(lush(x, y), 0xffffff, 0.06), surf: Surf.Meadow }; } },
  });
}
