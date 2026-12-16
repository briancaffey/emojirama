import { at, blend, chime, clamp01, door, grain, keep, loopPts, paint, polar, puffTree, ramp, ringOf, SceneBuilder, says, stand, step, Surf, TAU, tweak, type SceneData } from '../art';

// Under the dream: a reef wound like a shell. The path spirals inward and
// downward, getting bluer, to where the oldest octopus keeps the light on.
const S = 69, C = 34, R = 24, PITCH = 5, FALL = 1.9;

export function deep(): SceneData {
  const b = new SceneBuilder('deep', S, S, 20000);
  const WATER = [0xffc9a0, 0xff9fa8, 0xd67fc8, 0x8f72e0, 0x5266d8, 0x2f48a8, 0x1d2f78];
  // how far along the spiral a tile is: whole turns, then across the path
  const coil = (x: number, y: number) => {
    const { r, a } = polar(x, y, C, C);
    const u = (R - r) / PITCH, k = Math.floor(u + a);
    return { r, a, k, w: u + a - k, deep: k - a };
  };
  paint(b, (b, x, y) => {
    const { r, w, deep } = coil(x, y);
    if (r > R + 7) return;
    if (r > R - 0.2) {
      const h = step(0.25 + b.n(x, y, 0.16, 3, 2) * 0.7, 0.25);
      return b.ground(x, y, Math.max(0, h), grain(b, x, y, blend(0xffe2b0, 0xffbf9a, (b.n(x, y, 0.2, 6, 2) + 1) / 2), 0.03));
    }
    const core = r < 4.6;
    const d = core ? 4.45 : Math.max(0, deep);
    const h = step(-d * FALL, 0.125);
    const t = clamp01(d / 4.4);
    if (core) return b.ground(x, y, step(-3.75 * FALL, 0.125), grain(b, x, y, Math.floor(r) & 1 ? 0x57e0d8 : 0x2f9fc8, 0.02), true, Surf.Glow);
    const reef = w < 0.2 || w > 0.9;
    let col = ramp(WATER, t);
    if (reef) col = blend(col, 0xff7fa8, 0.35);
    b.ground(x, y, reef && w < 0.2 ? h + 0.25 : h, grain(b, x, y, tweak(col, (x + y) & 1 ? 0.015 : -0.015), 0.02), true, t > 0.3 ? Surf.Shimmer : Surf.Ground);
  });

  // ---- coral hedges follow the outer edge of the path, all the way down
  const CORAL = ['🪸', '🌺', '🪸', '🌿', '🪼', '🪸', '🐚', '🌿', '🍄', '🪸', '💮', '🪴'];
  for (let i = 0; i < 112; i++) {
    const turn = 0.25 + i * 0.0335; // evenly along the coil
    const a = (1 - (turn % 1)) % 1, r = R - (turn + 0.06) * PITCH + 0.35;
    if (r < 5.4) break;
    const [x, y] = at(C, C, r, a);
    const e = CORAL[i % CORAL.length];
    if (i % 9 === 4) { puffTree(b, Math.round(x), Math.round(y), { leaves: ['🪸'], trunk: 0xf27fa0, h: 1.1, r: 0.95, n: 10, size: 1.1, name: 'Coral', fall: ['🫧', '🫧', '🐠'], note: 9 - (i % 9), voice: 'bell' }); continue; }
    stand(b, x, y, e, { size: 0.8 + b.r(i, 2, 3) * 0.45, sway: 1.8, name: 'Reef', poke: chime(i % 9, 'bell', ['🫧', '🫧', e]) });
  }
  // kelp forest on the rim, with a way in
  ringOf(C, C, R + 3.4, 44, (i, x, y, a) => {
    if (Math.abs(a - 0.25) < 0.05 || (i % 7 === 3)) return;
    const n = 3 + (i % 3), tx = Math.round(x), ty = Math.round(y);
    for (let k = 0; k < n; k++) b.put({ e: '🌿', x: tx, y: ty, off: [x - tx, k * 0.62, y - ty], ghost: k > 0, size: 1.1 - k * 0.08, sway: 2.5 + k, tall: true });
  }, 0.011);

  // ---- everyone who lives here
  const school = (e: string, n: number, cx: number, cy: number, r: number, speed: number, h: number, size: number) => {
    for (let i = 0; i < n; i++) stand(b, cx, cy, e, { ghost: true, size, faces: 'left', bob: 2.5, orbit: { cx, cy, r: r + ((i * 7) % 5) * 0.42, speed, phase: (i / n) * 0.2, h: h + ((i * 3) % 5) * 0.35, tilt: 0.7 } });
  };
  school('🐟', 22, C, C, 17, 0.16, 2.2, 0.6);
  school('🐠', 16, C, C, 12, -0.2, 0.4, 0.62);
  school('🐡', 5, C, C, 8, 0.14, -2.6, 0.75);
  school('🐬', 4, C, C, 22, 0.25, 5, 1.3);
  stand(b, C, C, '🐋', { ghost: true, size: 4.6, faces: 'left', orbit: { cx: C, cy: C, r: 15, speed: 0.07, phase: 0.6, h: 7.5, tilt: 1 } });
  stand(b, C, C, '🐳', { ghost: true, size: 2, faces: 'left', orbit: { cx: C, cy: C, r: 13.4, speed: 0.07, phase: 0.53, h: 7, tilt: 1 } });
  stand(b, C, C, '🦈', { ghost: true, size: 1.6, faces: 'left', orbit: { cx: C, cy: C, r: 27, speed: -0.12, h: 3.2 } });
  // a chandelier of jellyfish over the middle
  for (let t = 0; t < 3; t++) ringOf(C, C, 2 + t * 1.7, 5 + t * 4, (i, x, y, a) => stand(b, C, C, '🪼', { ghost: true, size: 0.8 + t * 0.12, bob: 4, orbit: { cx: C, cy: C, r: 2 + t * 1.7, speed: t & 1 ? -0.09 : 0.09, phase: a, h: -5 + t * 1.5 } }));
  stand(b, C, C, '🐙', { size: 2, name: 'The Oldest Octopus', talk: async (g, say) => {
    await say('Eight arms, three hearts, and one very good chair. Come in, come in.');
    await say('Everything that’s ever been dropped in the sea ends up here eventually. Spoons, mostly.');
    g.ripple(C, C, 0.8);
    [0, 3, 5, 7, 10].forEach((d, i) => g.note(d - 5, 'string', i * 0.2));
    g.burst(C, C, ['🫧', '💙', '🫧'], 30, { up: 1.5, speed: 5, gravity: -1.5, life: 3 });
  } });
  ringOf(C, C, 3.4, 8, (i, x, y) => stand(b, x, y, i & 1 ? '🕯️' : '🐚', { ghost: true, size: 0.7 }), 0.06);

  const spot = (turn: number, across: number): [number, number] => { const a = (1 - (turn % 1)) % 1; return at(C, C, R - (turn + across) * PITCH, a).map(Math.round) as [number, number]; };
  const who = (turn: number, e: string, name: string, line: string, size = 1) => stand(b, ...spot(turn, 0.75), e, { size, name, talk: says(line) });
  who(0.9, '🧜‍♀️', 'Mermaid', 'It’s shells all the way down. One shell, actually. You’re walking on it.');
  who(1.6, '🦀', 'Crab', 'I know a shortcut. It’s sideways.');
  who(2.2, '🦞', 'Lobster', 'Nobody tells you this, but we don’t get old. We just get bigger and more opinionated.');
  who(3.05, '🐢', 'Sea Turtle', 'No hurry. I mean that as advice, not a description.');
  stand(b, ...at(C, C, R + 2.2, 0.56), '🚢', { size: 2.6, name: 'Somebody’s Ship', poke: chime(-3, 'horn', ['🫧', '🪙', '🐠']) });
  stand(b, ...at(C, C, R + 2.2, 0.9), '🗿', { size: 1.8, name: 'A Very Old Face', poke: chime(-5, 'horn', ['🫧']) });
  stand(b, ...at(C, C, R + 2, 0.72), '🏛️', { size: 2.4, name: 'Downtown Atlantis', poke: chime(2, 'flute', ['🫧', '✨']) });

  keep(b, ...spot(0.55, 0.6), '🍾');
  keep(b, ...(at(C, C, R + 1.5, 0.53).map(Math.round) as [number, number]), '⚓');
  keep(b, ...spot(2.55, 0.6), '🪞');
  keep(b, ...(at(C, C, R + 1.5, 0.69).map(Math.round) as [number, number]), '🔱');
  keep(b, C + 2, C + 2, '🦪');
  b.spawn('start', ...(at(C, C, R + 2.4, 0.25).map(Math.round) as [number, number]));
  door(b, C, C + R + 5, '🌙', 'observatory', 'deep', 'Back to the Clock', { bob: 0.6 });
  return b.finish({
    name: 'The Deep End', tagline: 'down, and round, and down', bg: 0x2b6fc0, sky: [0x49a6e0, 0x0c1650], vignette: 'rgba(4,18,70,0.5)', ambient: 0.74, tint: 0xe2efff, far: 5,
    cam: { dist: 6, pitch: -0.06 },
    weather: { n: 55, kind: 'rise', size: 0.28, wind: 0.15, speed: 0.8, e: () => '🫧' },
  });
}
