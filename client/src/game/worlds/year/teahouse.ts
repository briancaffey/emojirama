import { blend, chime, door, garland, grain, inlay, keep, ramp, SceneBuilder, says, stand, Surf, tweak, type SceneData } from '../art';

// Indoors: straw mats, paper walls, a staircase of dolls, and a garden made of
// raked sand where every ripple belongs to a stone.
const W = 42, H = 34;

export function teahouse(): SceneData {
  const b = new SceneBuilder('teahouse', W, H, 1587);
  const put = (x: number, y: number, h: number, c: number, walk = true, s = Surf.Ground) => b.ground(x, y, h, c, walk, s);

  for (let y = 2; y < 30; y++) for (let x = 2; x < 40; x++) {
    const garden = x >= 22 && x <= 36 && y >= 8 && y <= 24;
    const porch = !garden && x >= 20 && x <= 38 && y >= 6 && y <= 26;
    if (garden) continue;
    if (porch) { put(x, y, 0.25, grain(b, x, y, (y >= 8 && y <= 24 ? y : x) & 1 ? 0xb07a4c : 0xc08a58, 0.03)); continue; }
    // tatami: two-by-one mats turned in fours, with dark cloth edges
    const bx = Math.floor(x / 4), by = Math.floor(y / 4), turn = (bx + by) & 1;
    const u = turn ? y % 4 : x % 4, v = turn ? x % 4 : y % 4;
    const edge = u === 0 || u === 2;
    put(x, y, 0.25, grain(b, x, y, edge ? (v & 1 ? 0xb9c47c : 0xb2bd75) : v & 1 ? 0xd3d894 : 0xcbd08a, 0.015));
  }
  // paper walls on the two far sides: cream panels in dark frames
  for (let x = 1; x < 41; x++) put(x, 1, x % 3 === 0 ? 4.6 : 4.4, x % 3 === 0 ? 0x5e3b2c : 0xfff4dc, false, x % 3 === 0 ? Surf.Ground : Surf.Shimmer);
  for (let y = 1; y < 31; y++) if (y < 13 || y > 15) put(1, y, y % 3 === 0 ? 4.6 : 4.4, y % 3 === 0 ? 0x5e3b2c : 0xfff4dc, false, y % 3 === 0 ? Surf.Ground : Surf.Shimmer);
  for (let x = 1; x < 41; x++) put(x, 30, 0.5, 0x6b4432, false);
  for (let y = 1; y < 31; y++) put(40, y, 0.5, 0x6b4432, false);

  // ---- the sand garden
  const STONES: [number, number, number][] = [[26, 12, 1.6], [32, 17, 2.1], [26, 21, 1.1], [34, 10, 0.8]];
  for (let y = 8; y <= 24; y++) for (let x = 22; x <= 36; x++) {
    let d = 99;
    for (const [sx, sy, r] of STONES) d = Math.min(d, Math.hypot(x - sx, y - sy) - r);
    if (d < 0.2) { put(x, y, 0.25, grain(b, x, y, 0x5f9a4a, 0.06)); continue; }
    const groove = d < 4.2 ? Math.floor(d) & 1 : y & 1;
    put(x, y, groove ? 0 : 0.125, grain(b, x, y, groove ? 0xd8cdb6 : 0xf6efdf, 0.01));
  }
  STONES.forEach(([x, y, r], i) => {
    stand(b, x, y, '🪨', { size: 0.9 + r * 0.6, name: 'Stone', poke: (g) => { g.ripple(x, y, 0.5); g.note(i * 2, 'flute'); g.toast(['It has been thinking about this for a while.', 'You may go round it either way.', 'From any spot, one stone is always hidden.', 'Small, but very sure.'][i], '🪨'); } });
    if (r > 1) for (const [dx, dy] of [[-1, 0], [0, 1], [1, 1]]) stand(b, x + dx, y + dy, i & 1 ? '🌿' : '🎋', { ghost: true, size: 0.7, sway: 1 });
  });
  stand(b, 30, 23, '🧹', { size: 0.9, name: 'Rake', talk: says('Every morning, someone draws the sea. Every evening, the wind and the cat.') });

  // ---- the doll staircase
  const TIERS: string[][] = [['🤴', '👸'], ['👩', '👩', '👩'], ['🥁', '🪘', '🪈', '🎤', '🥁'], ['🍶', '🍱', '🍡', '🍱', '🍶'], ['🌸', '🏮', '🫖', '🪭', '🏮', '🍊']];
  TIERS.forEach((row, t) => {
    const y = 3 + t, h = 3 - t * 0.55;
    for (let x = 6; x <= 16; x++) { b.clearAt(x, y); put(x, y, h, grain(b, x, y, x === 6 || x === 16 ? 0xf2c14e : tweak(0xd92f45, -t * 0.012), 0.02), false); }
    row.forEach((e, i) => {
      const x = 11 + (i - (row.length - 1) / 2) * (9 / Math.max(2, row.length));
      stand(b, x, y, e, { size: t === 0 ? 1.15 : 0.85, tall: true, name: 'Festival Doll', poke: chime(i * 2 + (4 - t), t === 2 ? 'drum' : 'pluck', [e, '🌸']) });
    });
  });
  for (const x of [5, 17]) stand(b, x, 6, '🏮', { size: 1.2, sway: 0.6 });

  // ---- low tables and what's on them
  const table = (x: number, y: number, things: string[], cushions: number) => {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { b.clearAt(x + i, y + j); put(x + i, y + j, 0.75, (i + j) & 1 ? 0x7a4a34 : 0x86543b, false); }
    things.forEach((e, i) => stand(b, x + (i % 3), y + Math.floor(i / 3), e, { ghost: i > 0, size: 0.68, tall: true, name: 'Tea Table' }));
    for (const [cx, cy] of [[x - 1, y], [x + 3, y + 1], [x + 1, y + 2], [x + 1, y - 1]]) { const t = b.get(cx, cy); if (t) t.color = cushions; }
  };
  table(6, 13, ['🫖', '🍵', '🍡', '🍘', '🍵', '🍰'], 0xc23b5a);
  table(12, 20, ['🍶', '🍣', '🍙', '🥢', '🍱', '🍵'], 0x3b5ac2);
  table(5, 23, ['🍵', '🫖', '🍪', '🪷', '🍵', '🍊'], 0x3b9a7a);
  stand(b, 10, 14, '👩‍🦳', { name: 'Tea Master', talk: says('Sit. Warm the bowl. Warm the hands. There: that’s most of it.', 'Once, this hour, this bowl, you. Never again exactly. Isn’t it good?') });
  stand(b, 14, 18, '🐈', { wander: 3, name: 'House Cat', size: 0.85, poke: chime(3, 'string', ['💛', '🐾'], (g) => g.toast('It allows this.', '🐈')) });
  stand(b, 18, 24, '🧘', { name: 'A Quiet Guest', talk: says('…', '……', 'Sorry. Yes. Hello.') });
  stand(b, 37, 16, '🐈‍⬛', { name: 'Garden Cat', size: 0.8, talk: says('(It looks at the raked sand. It looks at you. It looks at the raked sand.)') });

  // ---- along the walls
  [['🖼️', 20], ['👘', 23], ['🪭', 26], ['👘', 29], ['🖼️', 32], ['🎏', 35], ['👘', 38]].forEach(([e, x], i) => stand(b, x as number, 3, e as string, { size: 1.5, name: 'Hanging', poke: chime(i, 'pluck', [e as string]) }));
  for (let y = 18; y < 29; y += 3) stand(b, 2, y, ['🏺', '🎍', '🪆', '🏯'][((y - 18) / 3) % 4], { size: 1.1 });
  garland(b, 3, 10, 19, 10, ['🏮', '🎐'], 4.6, 0.6, 1.6, 0.7);
  garland(b, 3, 26, 19, 26, ['🏮', '🎐'], 4.2, 0.6, 1.6, 0.7);
  // the year, set into the porch
  inlay(b, 29, 28, '🌸', 1.6); inlay(b, 25, 28, '🍁', 1.4); inlay(b, 33, 28, '❄️', 1.4); inlay(b, 21, 28, '🌻', 1.4); inlay(b, 37, 28, '🌕', 1.4);

  keep(b, 9, 11, '🍵', { size: 0.8 });
  keep(b, 35, 22, '🎴');
  keep(b, 38, 5, '🧵');
  keep(b, 17, 28, '📿');
  b.spawn('start', 3, 14);
  for (const y of [13, 14, 15]) put(1, y, 0.25, 0xc08a58, true);
  door(b, 1, 14, '🚪', 'year', 'teahouse', 'Outside', { size: 1.7 });
  return b.finish({
    name: 'The Tea House', tagline: 'shoes off, please', bg: 0x6b3f3a, sky: [0x8a5548, 0x2e1a2a], vignette: 'rgba(40,14,14,0.5)', ambient: 0.8, tint: 0xfff4e6,
    cam: { dist: -2, pitch: 0.04 },
    weather: { n: 14, kind: 'float', size: 0.14, wind: 0.1, e: () => '✨' },
  });
}
