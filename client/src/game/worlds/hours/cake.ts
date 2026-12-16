import { at, blend, chime, clamp01, door, grain, inlay, keep, loopPts, paint, polar, puffTree, ramp, ringOf, SceneBuilder, says, stand, step, Surf, TAU, tweak, type SceneData } from '../art';

// A cake four storeys high, on a gingham cloth, with a train round it.
const S = 69, C = 34;
const TIERS: [number, number][] = [[16, 2], [11.5, 4], [7.5, 6], [4, 8]]; // radius, height of the top
const ICING = [[0xffd3e2, 0xff9fc0], [0xfff1c9, 0xffd98a], [0xcdeeff, 0x93cdf7], [0xffffff, 0xffe3ee]];

export function cake(): SceneData {
  const b = new SceneBuilder('cake', S, S, 31);
  // four wafer staircases, one a quarter-turn from the next, so you see every side on the way up
  const stair = (x: number, y: number): number | null => {
    for (let t = 0; t < 4; t++) {
      const [R, top] = TIERS[t], base = t ? TIERS[t - 1][1] : 0;
      const q = (0.25 + t * 0.25) % 1;
      const dx = Math.round(Math.cos(q * TAU)), dy = Math.round(Math.sin(q * TAU));
      const along = (x - C) * dx + (y - C) * dy, across = Math.abs((x - C) * dy - (y - C) * dx);
      if (across > 1.1) continue;
      const edge = Math.floor(R);
      // four half-steps up, ending level with the tier's top
      const i = edge + 1 + 2 - along;
      if (i >= 0 && i <= 3) return base + (i + 1) * 0.5;
    }
    return null;
  };
  paint(b, (b, x, y) => {
    const { r, a } = polar(x, y, C, C);
    if (Math.max(Math.abs(x - C), Math.abs(y - C)) > 30 || r > 32) return;
    const s = stair(x, y);
    if (s !== null) return b.ground(x, y, s, grain(b, x, y, (x + y) & 1 ? 0xe0a35a : 0xd18f46, 0.03));
    for (let t = 3; t >= 0; t--) {
      const [R, top] = TIERS[t];
      if (r >= R + 0.3) continue;
      const rim = r > R - 0.8;
      const [c1, c2] = ICING[t];
      // piped edge, then a spiral of two creams
      const swirl = (Math.floor(a * 12 + r * 0.55) & 1) === 0;
      return b.ground(x, y, top + (rim && Math.floor(a * Math.round(R * 3.2)) & 1 ? 0.25 : 0), grain(b, x, y, rim ? 0xffffff : swirl ? c1 : c2, 0.012));
    }
    if (r < 18.6) return b.ground(x, y, 0.25, grain(b, x, y, r > 17.6 ? 0xf4c95d : 0xfdfdff, 0.01)); // the plate
    if (r > 19.2 && r < 21.2) return b.ground(x, y, 0.06, grain(b, x, y, Math.floor(a * 96) & 1 ? 0x9a6a48 : 0xd9b98a, 0.02)); // the railway
    // gingham
    const gx = Math.floor(x / 2) & 1, gy = Math.floor(y / 2) & 1;
    b.ground(x, y, 0, grain(b, x, y, gx && gy ? 0xe8455f : gx || gy ? 0xf6a0ac : 0xfff6ee, 0.012));
  });

  // ---- decorating
  const free = (x: number, y: number) => stair(Math.round(x), Math.round(y)) === null && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => stair(Math.round(x) + i, Math.round(y) + j) === null);
  const trim = (r: number, n: number, es: string[], size: number, note = 0, from = 0) => ringOf(C, C, r, n, (i, x, y) => free(x, y) && stand(b, x, y, es[i % es.length], { size, name: 'Decoration', poke: chime(note + (i % 7), 'pluck', [es[i % es.length], '✨']) }), from);
  trim(14.4, 30, ['🍓', '🧁', '🍓', '🍬'], 0.95, 0, 0.01);
  trim(9.9, 20, ['🍋', '🍩', '🍊', '🍪'], 0.9, 2, 0.02);
  trim(6.2, 13, ['🫐', '🍭', '🍇'], 0.85, 4, 0.03);

  // ---- eight candles; light them all
  ringOf(C, C, 2.9, 8, (i, x, y) => {
    if (!free(x, y)) return;
    stand(b, x, y, '🕯️', { size: 1, name: 'Candle', mark: (g) => (g.flag(`candle${i}`) ? '🔥' : null), poke: (g, p) => {
      const on = !g.flag(`candle${i}`);
      g.set(`candle${i}`, on);
      g.note(on ? i + 3 : i, 'bell');
      g.burst(p.x, p.y, on ? ['✨', '🔥'] : ['💨'], 7, { up: 1 });
      const lit = Array.from({ length: 8 }, (_, k) => g.flag(`candle${k}`)).filter(Boolean).length;
      if (on && lit >= candles && !g.flag('wish')) {
        g.set('wish');
        g.toast('All lit. Make a wish.', '🎂');
        for (let k = 0; k < 8; k++) g.after(0.3 + k * 0.4, () => g.firework(C + (g.rand() - 0.5) * 18, C - 3 - g.rand() * 8, [['🍬', '✨'], ['🍓', '💖'], ['🎉', '⭐'], ['🧁', '💛']][k % 4]));
        [0, 0, 1, 0, 3, 2].forEach((d, k) => g.note(d + 3, 'pluck', 0.4 + [0, 0.25, 0.5, 1, 1.5, 2][k]));
        g.refresh();
      }
    } });
  }, 0.0625);
  const candles = b.ents.filter((e) => e.name === 'Candle').length;
  b.ground(C, C, 8, 0xffffff);
  keep(b, C, C, '🍒', { size: 1.5 });
  keep(b, C + 1, C - 1, '🕯️', { when: (g) => g.flag('wish') || !!g.has('🕯️') });

  // ---- the train, and the table
  const RAIL = loopPts(C, C, 20.2, 64);
  ['🚂', '🚃', '🚃', '🚃', '🚃', '🚋'].forEach((e, i) => stand(b, C, C, e, { ghost: true, size: 1.25, faces: 'left', sway: 0.25, bob: 0.25, track: { pts: RAIL, speed: 3, phase: -i * 0.0125 } }));
  ['🍒', '🍫', '🍪', '🍬'].forEach((e, i) => stand(b, C, C, e, { ghost: true, size: 0.6, off: [0, 0.85, 0], track: { pts: RAIL, speed: 3, phase: -(i + 1) * 0.0125, up: 0.85 } }));
  const COURSES: [number, string[], number, string][] = [
    [0.06, ['🍩', '🍩', '🍪', '🍩', '🥯'], 0x9fd6ff, 'Doughnuts'], [0.19, ['🍉', '🍍', '🥝', '🍑', '🍓'], 0xffe28a, 'Fruit'], [0.31, ['🍣', '🍤', '🍙', '🥟', '🥢'], 0xc9f0c0, 'Supper'], [0.44, ['🧇', '🥞', '🍯', '🥐', '🧈'], 0xffc9a0, 'Breakfast'],
    [0.56, ['🍨', '🍦', '🍧', '🍮', '🍡'], 0xe0ccff, 'Ices'], [0.69, ['🍕', '🌮', '🍔', '🍟', '🌭'], 0xffb3a8, 'Midnight Feast'], [0.81, ['🧀', '🍇', '🥖', '🫒', '🍷'], 0xfff0b8, 'Cheese'], [0.94, ['🍿', '🍫', '🥨', '🥜', '🥤'], 0xbfe8e0, 'Film Night'],
  ];
  for (const [a, es, col, name] of COURSES) {
    const [px, py] = at(C, C, 26.4, a);
    for (let y = Math.floor(py - 3); y <= py + 3; y++) for (let x = Math.floor(px - 3); x <= px + 3; x++) { const d = Math.hypot(x - px, y - py); if (d < 2.9 && b.get(x, y)) { b.clearAt(x, y); b.ground(x, y, 0.25, d > 2 ? col : 0xffffff); } }
    stand(b, px, py, es[0], { size: 1.7, name, poke: chime(Math.round(a * 8), 'pluck', es) });
    ringOf(px, py, 2, 4, (i, x, y) => stand(b, x, y, es[i + 1], { size: 0.9, ghost: true }), 0.125);
  }
  for (let i = 0; i < 8; i++) {
    const [x, y] = at(C, C, 26.6, i / 8);
    if (i === 2) continue;
    puffTree(b, Math.round(x), Math.round(y), { leaves: i & 1 ? ['🍭', '🍬'] : ['🍬', '🍭', '🩷'], trunk: 0xffffff, h: 2.4, r: 1.25, n: 13, size: 1.15, name: 'Sweet Tree', fall: ['🍬', '🍭', '🍫'], note: i, voice: 'pluck' });
  }
  ([['☕', 0.125], ['🫖', 0.375], ['🥛', 0.625], ['🍼', 0.875]] as const).forEach(([e, a], i) => stand(b, ...at(C, C, 23.4, a), e, { size: 1.6, name: 'Pot', poke: chime(i, 'horn', ['💨', '💛']) }));
  stand(b, ...at(C, C, 23.4, 0.29), '🐭', { name: 'Table Mouse', size: 0.9, talk: says('I live here. Well, under here. Well, off here.', 'Go right up. There’s a wafer on every side; they go round like the hands of a clock.') });
  stand(b, ...at(C, C, 13, 0.4), '🧑‍🍳', { name: 'The Baker', talk: says('Four tiers. It was going to be three, but then I had some icing left.', 'If you light all the candles you have to wish. Those are the rules, I didn’t make them. I made the cake.') });
  for (let i = 0; i < 8; i++) stand(b, C, C, '🎈', { ghost: true, size: 1, bob: 3, orbit: { cx: C, cy: C, r: 9 + (i % 3) * 3, speed: 0.06, phase: i / 8, h: 10 + (i % 3) } });

  keep(b, ...(at(C, C, 29.2, 0.625).map(Math.round) as [number, number]), '🥄');
  keep(b, ...(at(C, C, 9, 0.12).map(Math.round) as [number, number]), '🎁');
  b.spawn('start', C, C + 24);
  door(b, C, C + 28, '🌙', 'observatory', 'cake', 'Back to the Clock', { bob: 0.6 });
  return b.finish({
    name: 'A Reasonable Slice', tagline: 'four storeys · one cherry', bg: 0xffd9ec, sky: [0xffe6f2, 0xd9a6f0], vignette: 'rgba(190,70,150,0.22)', ambient: 0.78, far: 5,
    cam: { dist: 7, pitch: -0.1 },
    weather: { n: 34, kind: 'fall', size: 0.2, wind: 0.2, speed: 0.6, e: (_x, _y, i) => ['🍬', '✨', '🤍', '💛'][i % 4] },
  });
}
