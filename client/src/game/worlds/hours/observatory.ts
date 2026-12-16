import { apart, at, blend, chime, clamp01, door, grain, inlay, keep, paint, polar, ramp, ringOf, SceneBuilder, says, stand, step, Surf, TAU, tweak, type SceneData } from '../art';

// The hub of the dream: an astronomical clock the size of a park, hanging in
// nothing. The planets really go round; the hour that glows is your own.
const S = 73, C = 36;
const ORBITS: [string, number, number, number, string][] = [
  ['🟤', 4.4, 0.5, 0.55, 'Mercury'], ['🟡', 5.9, 0.36, 0.75, 'Venus'], ['🌍', 7.6, 0.27, 1, 'Earth'], ['🔴', 9.2, 0.21, 0.7, 'Mars'], ['🟠', 11, 0.12, 1.6, 'Jupiter'], ['🪐', 13, 0.085, 1.9, 'Saturn'], ['🔵', 14.8, 0.06, 1.1, 'Neptune'],
];
const HOURS = ['🕛', '🕐', '🕑', '🕒', '🕓', '🕔', '🕕', '🕖', '🕗', '🕘', '🕙', '🕚'];
const HALVES = ['🕧', '🕜', '🕝', '🕞', '🕟', '🕠', '🕡', '🕢', '🕣', '🕤', '🕥', '🕦'];
const SIGNS: [string, string, string][] = [
  ['♈', '🐏', 'The Ram goes first. The Ram always goes first.'], ['♉', '🐂', 'The Bull has found a nice spot and will not be moved.'], ['♊', '👯', 'The Twins disagree about this.'], ['♋', '🦀', 'The Crab took the side door.'],
  ['♌', '🦁', 'The Lion noticed you noticing.'], ['♍', '👩‍🌾', 'The Maiden has alphabetised the stars.'], ['♎', '⚖️', 'The Scales: on the one hand. On the other hand.'], ['♏', '🦂', 'The Scorpion is a softie. Tell no one.'],
  ['♐', '🏹', 'The Archer is already somewhere else.'], ['♑', '🐐', 'The Goat got up there somehow.'], ['♒', '🏺', 'The Water-Carrier spilled it. That’s the Milky Way.'], ['♓', '🐟', 'The Fishes are swimming both ways at once.'],
];
const PHASES = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
const NORTH = 0.75;

export function observatory(): SceneData {
  const b = new SceneBuilder('observatory', S, S, 1609);
  const NIGHT = [0x8a5cf0, 0x5a3fc8, 0x3a2f9e, 0x2b2a82, 0x33409c];
  paint(b, (b, x, y) => {
    const { r, a } = polar(x, y, C, C);
    const bridge = Math.min(apart(a, 0), apart(a, 0.25), apart(a, 0.5), apart(a, 0.75)) * r * TAU;
    if (r > 25.5) {
      if (bridge < 1.6 && r < 32.5) return b.ground(x, y, 0, grain(b, x, y, (x + y) & 1 ? 0xf2d58a : 0xe0b860, 0.02));
      for (const q of [0, 0.25, 0.5, 0.75]) { const [px, py] = at(C, C, 32, q); if (Math.hypot(x - px, y - py) < 3.5) return b.ground(x, y, 0, grain(b, x, y, 0x6b4fd8, 0.03), true, Surf.Star); }
      return;
    }
    const orbit = ORBITS.findIndex(([, or], i) => i % 2 === 0 && Math.abs(r - or) < 0.46);
    const spoke = Math.abs(((a * 12 + 0.5) % 1) - 0.5) * (r * TAU / 12) < 0.55;
    let col = ramp(NIGHT, r / 25);
    let h = 0, s = Surf.Star;
    if (r < 3) { col = r < 1.6 ? 0xfff0a8 : 0xffc23f; h = 0.5; s = Surf.Glow; }
    else if (r < 15.8) { if (orbit >= 0) col = blend(col, [0xd9a27a, 0, 0x7fc4ff, 0, 0xffb066, 0, 0x8f9dff][orbit], 0.62); else if (spoke) col = tweak(col, 0.06); }
    else if (r < 18.4) { col = spoke ? 0xffe7a6 : blend(0xf6e3c0, 0xe2c48e, ((x + y) & 1) * 0.6); h = 0.25; s = Surf.Ground; } // the dial
    else if (r < 22.6) { const sign = Math.floor(a * 12 + 12) % 12; col = tweak(ramp([0xff8fb0, 0xffc46b, 0xb7e07a, 0x6fd3c8, 0x7fa8ff, 0xc79af8, 0xff8fb0], sign / 12), r < 19.3 || r > 21.7 ? -0.02 : -0.17); h = 0; s = Surf.Ground; }
    else { col = (x + y) & 1 ? 0x2a2878 : 0x353590; h = r > 24.6 ? 0.25 : 0; if (r > 24.6) col = 0xe9bf5c; }
    b.ground(x, y, h, grain(b, x, y, col, 0.02), true, s);
  });

  // ---- sun and planets
  stand(b, C, C, '☀️', { size: 2.6, bob: 1.6, name: 'The Sun', poke: (g) => {
    [0, 2, 4, 7, 9, 11, 14].forEach((d, i) => g.note(d, 'bell', i * 0.1));
    for (let i = 0; i < 3; i++) g.after(i * 0.5, () => g.ripple(C, C, 0.6));
    g.burst(C, C, ['✨', '🔥', '⭐'], 26, { up: 1.6, speed: 5, gravity: 1.5, life: 2 });
  } });
  ORBITS.forEach(([e, r, speed, size], i) => {
    stand(b, C, C, e, { ghost: true, size, bob: 0.8, orbit: { cx: C, cy: C, r, speed, phase: i * 0.381966, h: 0.7 + size * 0.25 } });
  });
  stand(b, C, C, '☄️', { ghost: true, size: 1, orbit: { cx: C + 6, cy: C - 5, r: 19, speed: 0.2, h: 5, tilt: 3 } });
  stand(b, C, C, '🛰️', { ghost: true, size: 0.7, orbit: { cx: C, cy: C, r: 20, speed: -0.13, h: 6, tilt: 1 } });
  for (let i = 0; i < 18; i++) inlay(b, ...at(C, C, 3.6 + (i % 5) * 2.7, i * 0.381966), ['⭐', '✨', '💫'][i % 3], 0.55, i * 0.13);

  // ---- the dial
  const now = () => new Date().getHours() % 12;
  ringOf(C, C, 17.2, 12, (i, x, y) => stand(b, x, y, HOURS[i], {
    size: 1.3, name: `${i || 12} o’clock`, mark: () => (now() === i ? '✨' : null),
    poke: (g, p) => {
      const n = i || 12;
      for (let k = 0; k < Math.min(n, 12); k++) g.note(k % 2 ? 4 : 7, 'bell', k * 0.16);
      g.ripple(C, C, 0.35);
      g.burst(p.x, p.y, [HOURS[i], '✨'], 8, { up: 1 });
      if (now() === i) g.toast('That’s the one you’re in. Hello from here.', HOURS[i]);
    },
  }), NORTH);
  ringOf(C, C, 17, 12, (i, x, y) => inlay(b, x, y, HALVES[i], 1.1), NORTH + 1 / 24);
  ringOf(C, C, 20.5, 12, (i, x, y, a) => {
    inlay(b, x, y, SIGNS[i][0], 1.9);
    const [ox, oy] = at(C, C, 22.2, a + 0.026);
    stand(b, ox, oy, SIGNS[i][1], { size: 1.05, name: 'Constellation', poke: (g, p) => { g.note(i, 'flute'); g.burst(p.x, p.y, ['⭐', SIGNS[i][0]], 12, { up: 1 }); g.toast(SIGNS[i][2], SIGNS[i][0]); } });
  }, 1 / 24);
  ringOf(C, C, 24, 24, (i, x, y) => i % 6 !== 0 && stand(b, x, y, PHASES[i % 8], { size: 0.8, ghost: true, bob: 0.8 }));

  // ---- doors at the four quarters
  const way = (a: number, e: string, to: string, name: string, beside: string[]) => {
    const [x, y] = at(C, C, 33, a).map(Math.round), [sx, sy] = at(C, C, 29.5, a).map(Math.round);
    b.ground(x, y, 0, 0xe9bf5c);
    door(b, x, y, e, to, 'start', name, { size: 2.2, bob: 0.4 });
    b.spawn(to, sx, sy);
    const px = -Math.sin(a * TAU), py = Math.cos(a * TAU);
    beside.forEach((q, i) => stand(b, x + px * (i ? -2 : 2), y + py * (i ? -2 : 2), q, { size: 1, ghost: true, bob: 1 }));
  };
  way(0.75, '🌈', 'spectrum', 'Every Colour at Once', ['☁️', '☁️']);
  way(0, '🎹', 'concert', 'The Floor Is a Piano', ['🎵', '🎶']);
  way(0.5, '🌊', 'deep', 'The Deep End', ['🫧', '🫧']);
  way(0.25, '🎂', 'cake', 'A Reasonable Slice', ['🍰', '🧁']);
  const [bx, by] = at(C, C, 23.4, 0.375).map(Math.round);
  door(b, bx, by, '🛏️', 'bedroom', 'awake', 'Wake Up a Little', { size: 1.5 });

  const [ox, oy] = at(C, C, 14, 0.4).map(Math.round);
  stand(b, ox, oy, '🦉', { name: 'The Night Keeper', talk: says('You’re up late. So is everyone worth knowing.', 'Four doors. Colour above, music to the right, water to the left, and pudding, as always, at the bottom.', 'The clock is right, by the way. It’s the only thing here that is.') });
  const [mx, my] = at(C, C, 12, 0.15).map(Math.round);
  stand(b, mx, my, '🧑‍🚀', { name: 'Sleepwalker', wander: 2, talk: says('One small step for— no, sorry, I’m just getting a glass of water.') });
  const kp = (a: number, r: number, e: string) => keep(b, ...(at(C, C, r, a).map(Math.round) as [number, number]), e);
  kp(0.9, 14, '🔭'); kp(0.58, 20.4, '☄️'); kp(0.2, 20.4, '⏳'); kp(0.12, 31.4 - 8, '🧿');

  b.spawn('start', ...(at(C, C, 12.2, 0.27).map(Math.round) as [number, number]));
  return b.finish({
    name: 'The Observatory', tagline: 'it is exactly now', bg: 0x2f2384, sky: [0x3d2f9a, 0x0c0930], stars: 1.2, vignette: 'rgba(8,4,40,0.5)', ambient: 0.78, far: 5,
    cam: { dist: 7, pitch: -0.04 },
    weather: { n: 40, kind: 'float', size: 0.2, wind: 0.05, e: (_x, _y, i) => ['✨', '⭐', '💫'][i % 3] },
  });
}
