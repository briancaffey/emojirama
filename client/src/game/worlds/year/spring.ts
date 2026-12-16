import { at, blend, clamp01, door, garland, grain, inlay, keep, loopPts, paint, polar, puffTree, ramp, ringOf, scales, SceneBuilder, says, stand, step, Surf, TAU, tweak, type LegendFn, type SceneData } from '../art';

// Spring: a tunnel of a thousand gates winds uphill to a clearing which, seen
// from above, is one enormous blossom.
const W = 58, H = 72, CX = 29, CY = 26, R = 11.5;
const pathX = (y: number) => 29 + Math.sin(((64 - y) / 26) * TAU) * 6.5;
const rise = (y: number) => step(clamp01((66 - y) / 60) * 4, 0.25);

/** How far out the petal edge is at this angle, and where we are across the petal (0 = its middle). */
function petal(a: number): [number, number] {
  const p = (((a + 0.05) * 5) % 1) - 0.5;
  return [R * (1 - 0.95 * Math.pow(Math.abs(p) * 2, 2.6) * 0.5 - 0.17 * Math.max(0, 1 - Math.abs(p) * 8)), p];
}

export function spring(): SceneData {
  const b = new SceneBuilder('spring', W, H, 404);
  const pond = (x: number, y: number) => Math.hypot((x - 11) / 1.15, y - 42);
  const H0 = rise(CY);

  const land: LegendFn = (b, x, y) => {
    const { r, a } = polar(x, y, CX, CY);
    const [edge, p] = petal(a);
    if (r <= edge) {
      const t = r / edge;
      let col = ramp([0xf0467f, 0xff86ad, 0xffb7d0, 0xffdbe8, 0xfff4f8], t);
      if (Math.abs(p) < 0.035 && t < 0.8) col = blend(col, 0xff6a9a, 0.4);
      if (t > 0.9) col = blend(col, 0xff9fc0, 0.75);
      const stamen = Math.abs(p) < 0.09 && Math.abs(r - 5.6) < 0.6;
      return b.ground(x, y, H0 + 0.25, stamen ? 0xffd23f : grain(b, x, y, col, 0.015), true, t > 0.35 ? Surf.Shimmer : Surf.Ground);
    }
    if (r < R + 1.6) return b.ground(x, y, H0, grain(b, x, y, (x + y) & 1 ? 0xb7e27c : 0xa5d86c, 0.02));
    const q = pond(x, y);
    if (q < 7) {
      // fish-scale waves
      const d = scales(x, y, 6, 2);
      return b.ground(x, y, rise(42) - 0.6, blend(0x2f9fd8, 0xb4ecf4, Math.floor(d) & 1 ? 0.12 : 0.7), false, Surf.Water);
    }
    const onPath = y < 68 && y > CY && Math.abs(x - pathX(y)) < 2.1;
    const north = y <= CY && Math.abs(x - CX) < 2.2;
    if (onPath || north) return b.ground(x, y, rise(y), grain(b, x, y, (x + y) & 1 ? 0xf7e3d4 : 0xeed2c0, 0.015));
    const near = Math.min(Math.abs(x - pathX(Math.max(CY, Math.min(66, y)))), Math.abs(r - R) + 2);
    const hill = clamp01((near - 4) / 5) * b.n(x, y, 0.12, 11, 2) * 1.1;
    // moss to blush: the ground gets pinker the higher you climb, as if the petals had settled
    const col = ramp([0x57b96a, 0x8fd077, 0xc9e59a, 0xf6d5dc, 0xffc2d6], clamp01((66 - y) / 60) + b.n(x, y, 0.22, 9, 2) * 0.22);
    b.ground(x, y, rise(y) + step(q < 8.4 ? 0 : hill, 0.25), grain(b, x, y, tweak(col, (x + y) & 1 ? 0.012 : -0.012), 0.025));
  };
  b.beyond((b, x, y) => {
    land(b, x, y);
    if (b.r(x, y, 3) < 0.13) b.put({ e: b.r(x, y, 4) < 0.7 ? '🌸' : '🌳', x, y, size: 1.5 + b.r(x, y, 5) * 0.7, sway: 1, ghost: true });
  });
  paint(b, land);

  const free = (x: number, y: number) => {
    const { r } = polar(x, y, CX, CY);
    return r > R + 1.4 && pond(x, y) > 8.4 && Math.abs(x - pathX(Math.min(68, Math.max(CY, y)))) > 3.1 && !(y < CY && Math.abs(x - CX) < 3.4);
  };
  // small flowers, denser toward the trees
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (free(x, y) && b.r(x, y, 9) < 0.2) b.put({ e: ['🌷', '🌱', '🌸', '🌼', '🍀'][Math.floor(b.r(x, y, 10) * 5)], x, y, ghost: true, size: 0.5, sway: 1.6 });

  const tree = (x: number, y: number, i: number) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || !free(x, y)) return;
    const t = b.r(x, y, 13);
    puffTree(b, x, y, { leaves: t < 0.12 ? ['☁️', '🌸', '🌸'] : ['🌸'], trunk: 0x8a5044, h: 1.9 + b.r(x, y, 14) * 1.2, r: 1.5 + t * 0.5, n: 17, size: 1.4, name: 'Cherry Tree', fall: ['🌸'], note: i % 9 });
  };
  ringOf(CX, CY, R + 3.6, 15, (i, x, y) => tree(x, y, i));
  ringOf(CX, CY, R + 8, 17, (i, x, y) => tree(x, y, i + 3), 0.03);
  for (let y = 64, i = 0; y > CY + R + 5; y -= 4, i++) {
    tree(pathX(y) - 5, y, i);
    tree(pathX(y - 2) + 5, y - 2, i + 4);
    if (i & 1) { tree(pathX(y) + 11, y, i); tree(pathX(y) - 12, y - 1, i); }
  }

  // ---- the gates
  let n = 0;
  for (let y = 65; y > CY + R + 1; y -= 1.5, n++) {
    const x = pathX(y);
    stand(b, x, y, '⛩️', { ghost: true, size: 2.15 });
    if (n % 4 === 1) for (const s of [-2, 2]) stand(b, x + s, y, n % 8 === 1 ? '🏮' : '🦊', { ghost: n % 8 === 1, size: n % 8 === 1 ? 0.7 : 0.85, name: 'Stone Fox', sway: n % 8 === 1 ? 1.5 : 0 });
  }
  for (let y = CY - R - 1; y > 4; y -= 2) stand(b, CX, y, '⛩️', { ghost: true, size: 2.15 });

  // ---- the great blossom
  inlay(b, CX, CY, '🌸', 5.4, 0);
  ringOf(CX, CY, 8.2, 5, (i, x, y) => inlay(b, x, y, '🌸', 1.7, i / 5), 0.05);
  ringOf(CX, CY, R + 1, 40, (i, x, y) => stand(b, x, y, i % 2 ? '🌷' : '🌼', { ghost: true, size: 0.62, sway: 1.6 }));
  garland(b, CX - 15, CY + 2, CX - 4, CY - 12, ['🏮', '🌸', '🎐'], H0 + 4.4, 1);
  garland(b, CX + 4, CY - 12, CX + 15, CY + 2, ['🏮', '🌸', '🎐'], H0 + 4.4, 1);

  // ---- hanami picnics: bright cloths under the trees
  const picnic = (x: number, y: number, c1: number, c2: number, food: string[], who: [string, string, string]) => {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { b.clearAt(x + i, y + j); b.ground(x + i, y + j, b.get(x, y)!.h, (i + j) & 1 ? c1 : c2); }
    food.forEach((f, i) => stand(b, x + 1 + (i % 2), y + (i >> 1), f, { ghost: true, size: 0.6 }));
    stand(b, x, y + 1, who[0], { name: who[1], talk: says(who[2]) });
  };
  picnic(40, 44, 0x4f7fe0, 0xffffff, ['🍱', '🍡', '🍶', '🍙'], ['👵', 'Grandmother', 'Sit, sit. The flowers are only the excuse. The lunch is the festival.']);
  picnic(14, 55, 0xe94f6f, 0xffe6a8, ['🍣', '🍵', '🍓', '🍘'], ['🧑‍🎨', 'Painter', 'I have painted this tree every spring for forty years. It has never once held still.']);
  picnic(43, 58, 0x39b58a, 0xfff3c9, ['🥟', '🍶', '🍡', '🍑'], ['🐻', 'Bear', 'I woke up for this. Then back to bed till it’s warm.']);

  // ---- the pond
  for (let i = 0; i < 7; i++) stand(b, 11, 42, ['🐟', '🐠', '🐡'][i % 3], { ghost: true, size: 0.62, faces: 'left', orbit: { cx: 11, cy: 42, r: 2.2 + (i % 4) * 1.25, speed: (i & 1 ? 0.3 : -0.24), phase: i / 7, h: rise(42) - 0.75 } });
  for (const [x, y] of [[8, 39], [14, 45], [13, 38], [7, 45], [10, 42]]) stand(b, x, y, '🪷', { ghost: true, size: 0.85, bob: 0.6 });
  for (let i = 0; i < 4; i++) stand(b, 11, 42, i ? '🐥' : '🦆', { ghost: true, size: i ? 0.4 : 0.7, faces: 'left', track: { pts: loopPts(11, 42, 4.6, 20, 4.2), speed: 0.9, phase: -i * 0.035, sea: rise(42) - 0.55 } });
  for (let i = 0; i < 4; i++) stand(b, CX, CY, '🦋', { ghost: true, size: 0.5, bob: 3, orbit: { cx: CX, cy: CY, r: 5 + i * 1.7, speed: 0.35 - i * 0.12, phase: i / 4, h: H0 + 1.1 + i * 0.3, tilt: 0.5 } });

  keep(b, 24, 27, '🍡');
  keep(b, 49, 33, '🪺');
  keep(b, 5, 51, '💌');
  keep(b, CX, 6, '🎏', { size: 1.2 });
  b.spawn('start', 29, 66);
  for (let x = 26; x < 33; x++) for (const y of [66, 67, 68]) { b.clearAt(x, y); b.ground(x, y, 0, (x + y) & 1 ? 0xf7e3d4 : 0xeed2c0); }
  door(b, 29, 69, '🗻', 'year', 'spring', 'Back to the Mountain');
  b.ground(29, 69, 0, 0xf7e3d4);
  const [bx, by] = at(CX, CY, 3.6, 0.35);
  stand(b, bx, by, '🐇', { name: 'Petal Rabbit', wander: 4, size: 0.8, talk: says('If you stand right in the middle and look down, you’ll see what we’re all standing on.') });

  b.apron(3);
  for (const [x, y] of [[29, 68], [29, 69], [28, 68], [30, 68], [CX, 5], [CX, 6], [CX, 7]]) { const t = b.get(x, y); if (t) t.walk = true; }
  return b.finish({
    name: 'The Thousand Gates', tagline: 'spring · mind the petals', bg: 0xffe3ee, sky: [0xffe6f0, 0xf9a9c8], vignette: 'rgba(190,60,120,0.25)', ambient: 0.74, far: 4,
    cam: { dist: 5, pitch: -0.1 },
    weather: { n: 85, kind: 'fall', size: 0.32, wind: 0.9, speed: 0.9, e: () => '🌸' },
  });
}
