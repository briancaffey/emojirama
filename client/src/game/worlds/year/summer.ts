import { blend, chime, clamp01, door, garland, grain, keep, loopPts, paint, puffTree, ramp, scales, SceneBuilder, says, stand, step, Surf, TAU, tweak, type G, type LegendFn, type SceneData } from '../art';

// Summer: the last night of the festival. A lantern street, a sunflower field
// laid out the way a sunflower lays out its seeds, and fireworks over the bay.
const W = 66, H = 58;
const shore = (x: number) => 21 + Math.sin(x * 0.17) * 1.8 + Math.sin(x * 0.07 + 1) * 1.6;
const FX = 15, FY = 45; // heart of the sunflower field

export function summer(): SceneData {
  const b = new SceneBuilder('summer', W, H, 715);
  const PIER = 40;

  const land: LegendFn = (b, x, y) => {
    const s = shore(x), d = y - s;
    const pier = (Math.abs(x - PIER) <= 1 && y >= 8 && d < 3) || Math.hypot(x - PIER, y - 7) < 3.6;
    if (pier) return b.ground(x, y, 0.25, grain(b, x, y, y & 1 ? 0xb9825a : 0xa8714c, 0.04));
    if (d < 0) {
      // seigaiha: overlapping blue fans, the oldest way of drawing the sea
      const band = Math.round(scales(x, y, 10, 4)) & 1;
      const deep = clamp01(-d / 22);
      const col = blend(band ? 0x3f6fd8 : 0x274aa8, band ? 0x2a3f9a : 0x18246e, deep);
      return b.ground(x, y, -0.55, grain(b, x, y, d > -1.2 ? 0xbfe6f5 : col, 0.02), false, Surf.Water);
    }
    if (d < 4.2) return b.ground(x, y, step(d * 0.05, 0.25), grain(b, x, y, ramp([0xb89f86, 0xe9cf9c, 0xf3dcaa], d / 4), 0.03));
    const f = Math.hypot(x - FX, y - FY);
    if (f < 12.5) return b.ground(x, y, 0.25, grain(b, x, y, ramp([0x6b4a2c, 0x7e6a2e, 0x5f8f3a, 0x3f8a4a], f / 12.5), 0.03));
    if (y >= 33 && y <= 37 && x > 25) {
      // the festival street: indigo and cream, like a cotton robe
      const m = (x + y) % 4 === 0 || (x - y + 100) % 4 === 0;
      return b.ground(x, y, 0.25, grain(b, x, y, m ? 0xf4e7cf : 0x3b4c9c, 0.015));
    }
    if (Math.abs(x - PIER) <= 1 && y < 34) return b.ground(x, y, 0.25, grain(b, x, y, 0xe6cfa6, 0.03));
    const h = y > 40 && x > 28 ? step(Math.max(0, b.n(x, y, 0.11, 3, 2) * 1.4 + 0.35), 0.25) : 0.25;
    b.ground(x, y, h, grain(b, x, y, ramp([0x2d7d6b, 0x2f8f63, 0x1f6b66, 0x2c5f7a], 0.5 + b.n(x, y, 0.1, 5, 2)), 0.035));
  };
  b.beyond((b, x, y) => {
    land(b, x, y);
    if (b.get(x, y)?.surf !== Surf.Water && b.r(x, y, 3) < 0.16) b.put({ e: ['🌳', '🌴', '🌿'][Math.floor(b.r(x, y, 4) * 3)], x, y, ghost: true, size: 1.5 + b.r(x, y, 5) * 0.6, sway: 1 });
  });
  paint(b, land);

  // ---- sunflowers, each turned 137.5° from the last
  for (let i = 4; i < 150; i++) {
    const r = Math.sqrt(i) * 0.98, a = i * 0.381966 * TAU;
    const x = FX + Math.cos(a) * r, y = FY + Math.sin(a) * r;
    if (Math.abs(y - FY) < 0.8 && x > FX) continue; // a way in
    stand(b, x, y, i < 20 ? '🌼' : i < 120 ? '🌻' : '🌺', { ghost: true, size: 0.5 + r * 0.06, sway: 1.6 });
  }
  keep(b, FX, FY, '🪭');

  // ---- the street
  const STALLS: [string, string, string, number, number][] = [
    ['🍉', '🍉', '👩‍🌾', 0xe8475f, 0xfff4e0], ['🍡', '🍡', '🧑‍🍳', 0xf08ab0, 0xffffff], ['🐙', '🍢', '👨‍🍳', 0xd8503a, 0xffe3b0], ['🍜', '🥢', '👩‍🍳', 0xf0a63c, 0xfff0d0], ['🎭', '👹', '🧓', 0x7d5bd0, 0xf3e8ff],
    ['🐠', '🫧', '👧', 0x3fa9e0, 0xe6f8ff], ['🍦', '🍨', '🧑', 0x5cc6a8, 0xf0fff8], ['🎯', '🧸', '👦', 0x3f6fd8, 0xffe9a8], ['🍙', '🍘', '👵', 0x4f9a5a, 0xf7ffe8], ['🎈', '🪀', '🤡', 0xf06a9a, 0xfff0a8],
  ];
  STALLS.forEach(([a, c, who, c1, c2], i) => {
    const up = i % 2 === 0, x = 29 + (i >> 1) * 7 , y = up ? 31 : 39;
    for (let k = 0; k < 4; k++) {
      b.clearAt(x + k, y);
      b.ground(x + k, y, 1.0, k & 1 ? c1 : c2, false);
      stand(b, x + k, y, k % 3 === 0 ? a : c, { size: 0.72, tall: true, name: 'Festival Stall', poke: chime(i + k, 'pluck', [a, c]) });
      garland(b, x + k, y, x + k, y, ['🏮'], 3.2, 0);
    }
    stand(b, x + 1, y + (up ? -1 : 1), who, { size: 0.95, name: 'Stallkeeper' });
  });
  for (let x = 27; x < 63; x += 6) {
    garland(b, x, 32, x + 6, 38, ['🏮', '🎐', '🏮'], 4, 0.8, 1.1, 0.6);
    garland(b, x + 6, 32, x, 38, ['🏮', '🏮', '🎏'], 4, 0.8, 1.1, 0.6);
  }
  // a wind-chime walk down to the water: walk past and it plays
  for (let y = 23; y < 31; y += 1) for (const s of [-2, 2]) stand(b, PIER + s, y, '🎐', { size: 0.85, sway: 2.5, name: 'Wind Chime', poke: chime((y * 2 + s) % 9, 'bell', ['🎵', '💠']) });

  // ---- the bay
  stand(b, 22, 9, '⛩️', { ghost: true, size: 5.4 });
  for (let i = 0; i < 9; i++) stand(b, 22, 9, '🏮', { ghost: true, size: 0.6, orbit: { cx: 22, cy: 9, r: 5.4, speed: 0.06, phase: i / 9, h: -0.5 } });
  const BAY = loopPts(44, 8, 15, 28, 6);
  ['⛵', '🚣', '🛶', '⛵'].forEach((e, i) => stand(b, 44, 8, e, { ghost: true, size: 1.2, faces: 'left', track: { pts: BAY, speed: 0.7, phase: i / 4, sea: -0.5 } }));
  for (let i = 0; i < 26; i++) { const x = Math.floor(b.r(i, 1, 6) * W), y = Math.floor(b.r(i, 2, 6) * 17); if (!b.get(x, y)?.walk) stand(b, x, y, i % 3 ? '🕯️' : '🏮', { ghost: true, size: 0.55, bob: 1.4 }); }
  const boom = (g: G, x: number, y: number) => g.firework(x, y, [['🌟', '✨', '💛'], ['💖', '🌸', '✨'], ['💠', '❄️', '💙'], ['🎇', '🧡', '⭐'], ['💚', '🍀', '✨']][Math.floor(g.rand() * 5)]);
  stand(b, PIER, 5, '🎆', { size: 1.5, name: 'Light the Big One', mark: () => '✨', poke: (g) => {
    g.ripple(PIER, 5, 0.7);
    for (let i = 0; i < 6; i++) g.after(i * 0.35, () => boom(g, PIER + (g.rand() - 0.5) * 20, 1 - g.rand() * 5));
  } });

  // ---- trees, shells, people
  for (const [x, y] of [[29, 47], [35, 51], [42, 45], [49, 50], [56, 46], [60, 52], [31, 54], [54, 54], [46, 55], [27, 41], [62, 41]]) puffTree(b, x, y, { leaves: ['🍀', '🌺', '🍀', '🍀'], trunk: 0x5a4238, n: 16, r: 1.6, name: 'Camphor', note: x % 8, voice: 'flute' });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = b.get(x, y)!, d = y - shore(x), r = b.r(x, y, 9);
    if (!t.walk || b.ents.some((e) => e.x === x && e.y === y)) continue;
    if (d < 4 && d > 0.5 && Math.abs(x - PIER) > 3 && r < 0.1) stand(b, x, y, ['🐚', '🪸', '🦀', '⭐'][Math.floor(r * 40)], { ghost: true, size: 0.5 });
    else if (y > 39 && Math.hypot(x - FX, y - FY) > 13 && r < 0.12) stand(b, x, y, ['🌿', '🌺', '🍀'][Math.floor(r * 25)], { ghost: true, size: 0.52, sway: 1.6 });
  }
  const person = (x: number, y: number, e: string, name: string, ...ls: string[]) => stand(b, x, y, e, { name, talk: says(...ls), wander: 2 });
  person(33, 35, '👘', 'A Robe, Walking', 'Nobody in here. I just love a festival.');
  person(47, 35, '🦝', 'Tanuki', 'Every lantern has a wish in it. I have read them all. Yours is nice.');
  person(57, 35, '👨‍👩‍👧', 'A Family', 'We came for the fireworks and stayed for the octopus balls.');
  person(52, 25, '🐢', 'Turtle', 'I carried a fisherman to the palace under the sea once. He would not stop saying “wow”.');
  stand(b, PIER + 2, 8, '🧑‍🤝‍🧑', { name: 'Two Friends', talk: says('Shh. This is the part where it’s quiet, just before.') });

  keep(b, 61, 34, '🍧');
  keep(b, 9, 25, '🐚');
  keep(b, 52, 48, '🎐');
  b.spawn('start', 28, 35);
  door(b, 26, 35, '🗻', 'year', 'summer', 'Back to the Mountain');
  b.apron(3);
  return b.finish({
    name: 'Festival Night', tagline: 'summer · stay up late', bg: 0x2a2f7a, sky: [0x3b3f96, 0x141644], stars: 0.9, vignette: 'rgba(8,6,40,0.55)', ambient: 0.66, far: 4,
    cam: { dist: 5, pitch: -0.17 },
    weather: { n: 46, kind: 'float', size: 0.2, wind: 0.15, e: () => '✨' },
    pulse: { every: 2.6, fn: (g) => { const p = g.where(); boom(g, p.x + (g.rand() - 0.5) * 22, Math.min(14, p.y - 8 - g.rand() * 8)); } },
  });
}
