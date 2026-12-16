import { blend, chime, clamp01, door, grain, keep, loopPts, paint, puffTree, ramp, SceneBuilder, says, stand, step, Surf, tweak, type LegendFn, type SceneData } from '../art';

// Autumn: rice terraces. The land is nothing but contour lines, each one a
// shade further from gold toward plum, with the harvest moon resting on top.
const W = 64, H = 62;
const PEAKS: [number, number, number, number][] = [[22, 17, 19, 6.4], [46, 30, 13, 4], [12, 43, 11, 3], [38, 50, 9, 1.6]];
const raw = (b: SceneBuilder, x: number, y: number) => {
  let h = 0;
  for (const [px, py, r, top] of PEAKS) h = Math.max(h, top * Math.pow(clamp01(1 - Math.hypot(x - px, (y - py) * 1.1) / r), 0.85));
  return h + b.n(x, y, 0.09, 3, 2) * 0.55 + 0.4;
};
const level = (b: SceneBuilder, x: number, y: number) => Math.max(0, step(raw(b, x, y), 0.5));

export function autumn(): SceneData {
  const b = new SceneBuilder('autumn', W, H, 1031);
  const GOLD = [0x5c9a5a, 0xb7b84a, 0xf0c544, 0xf5a637, 0xec7a30, 0xd24a34, 0xa83250, 0x7a2f63];
  const land: LegendFn = (b, x, y) => {
    const h = level(b, x, y);
    const lip = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => level(b, x + dx, y + dy) < h);
    const t = clamp01(h / 6.6);
    let col = ramp(GOLD, t + b.n(x, y, 0.3, 8, 1) * 0.05);
    // every third step is a flooded paddy, holding a piece of the evening
    const paddy = !lip && h > 0 && Math.round(h * 2) % 3 === 0 && raw(b, x, y) - h > -0.16;
    if (paddy) return b.ground(x, y, h, blend(0xffd9a0, 0x8fb4e8, 0.25 + t * 0.6), true, Surf.Shimmer);
    if (lip) col = blend(col, 0xfff0c0, 0.42);
    b.ground(x, y, h, grain(b, x, y, col, 0.03));
  };
  b.beyond((b, x, y) => {
    land(b, x, y);
    if (b.r(x, y, 3) < 0.12) b.put({ e: ['🍁', '🌳', '🍂'][Math.floor(b.r(x, y, 4) * 3)], x, y, ghost: true, size: 1.5 + b.r(x, y, 5) * 0.6, sway: 1 });
  });
  paint(b, land);

  const START: [number, number] = [34, 57];
  const hold = (x: number, y: number) => Math.hypot(x - START[0], y - START[1]) < 3;
  // rice along the lip of every step, so each contour is drawn twice
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const t = b.get(x, y)!;
    if (t.surf === Surf.Shimmer || hold(x, y)) {
      if (t.surf === Surf.Shimmer && b.r(x, y, 20) < 0.07) stand(b, x, y, '🦆', { ghost: true, size: 0.5 });
      continue;
    }
    const lip = [[1, 0], [0, 1]].some(([dx, dy]) => (b.get(x + dx, y + dy)?.h ?? 9) < t.h);
    if (lip && b.r(x, y, 9) < 0.6) stand(b, x, y, '🌾', { ghost: true, size: 0.72, sway: 2 });
    else if (b.r(x, y, 9) > 0.93) stand(b, x, y, ['🍂', '🍁', '🌾', '🍃'][Math.floor(b.r(x, y, 10) * 4)], { ghost: true, size: 0.5 });
  }
  // maples, spaced like someone thought about it
  const spots: [number, number][] = [];
  for (let i = 0; i < 900 && spots.length < 46; i++) {
    const x = 3 + Math.floor(b.r(i, 1, 30) * (W - 6)), y = 3 + Math.floor(b.r(i, 2, 30) * (H - 6));
    if (hold(x, y) || Math.hypot(x - 22, y - 17) < 4 || spots.some(([a, c]) => Math.hypot(a - x, c - y) < 5.4)) continue;
    if (b.get(x, y)!.surf === Surf.Shimmer) continue;
    spots.push([x, y]);
    const t = clamp01(b.get(x, y)!.h / 6);
    puffTree(b, x, y, { leaves: t < 0.2 ? ['🍂'] : t < 0.55 ? ['🍂', '🍁', '🍁'] : ['🍁'], trunk: 0x5e3a34, h: 1.7 + b.r(x, y, 31), r: 1.45, n: 15, size: 1.35, name: 'Maple', fall: ['🍁', '🍂'], note: i % 9, voice: 'string' });
  }

  // ---- the top: a flat place, some dumplings, and the moon
  for (let y = 14; y <= 20; y++) for (let x = 19; x <= 25; x++) if (Math.hypot(x - 22, y - 17) < 3.4) { b.clearAt(x, y); b.ground(x, y, 6.5, (x + y) & 1 ? 0xf4d9b0 : 0xe9c595); }
  stand(b, 22, 12, '🌕', { ghost: true, size: 7.5, off: [0, 1.2, -1], bob: 0.2 });
  for (let i = 0; i < 6; i++) stand(b, 22, 12, i % 2 ? '☁️' : '🐦‍⬛', { ghost: true, size: i % 2 ? 1.7 : 0.5, faces: i % 2 ? undefined : 'left', orbit: { cx: 22, cy: 12, r: 4 + i, speed: i % 2 ? 0.05 : 0.2, phase: i / 6, h: 9 + (i % 3) * 0.9 } });
  stand(b, 20, 16, '🐇', { name: 'Moon Rabbit’s Cousin', talk: says('He’s up there, you know. Pounding rice. Wave. He can’t see you, but wave.') });
  stand(b, 24, 16, '🐰', { name: 'Small Rabbit', size: 0.75, talk: says('If you poke a maple it drops everything it’s holding. I’ve done all of them. Twice.') });
  for (const [x, y] of [[21, 19], [23, 19]]) stand(b, x, y, '🍡', { ghost: true, size: 0.6 });
  keep(b, 22, 16, '🎑', { size: 1.1 });

  // ---- deer, a scarecrow, a fire with something in it
  for (const [x, y] of [[30, 40], [40, 38], [17, 46], [50, 22], [28, 29], [10, 30]] as const) stand(b, x, y, '🦌', { wander: 3, name: 'Deer', size: 1.1, poke: chime((x + y) % 7, 'flute', ['🍘', '💛'], (g) => g.toast('It bows. You bow. It bows again.', '🦌')) });
  stand(b, 31, 52, '🧑‍🌾', { name: 'Rice Farmer', talk: says('Four hundred steps. My great-great-grandmother made the first one, and then she thought: well, I’ve started.', 'Straight up is fine. The steps don’t mind.') });
  stand(b, 44, 44, '🔥', { size: 0.95, name: 'Leaf Fire', poke: chime(1, 'drum', ['🍂', '✨', '🔥']) });
  ['🪵', '🍂', '🪵', '🐿️', '🪵', '🦔'].forEach((e, i) => stand(b, 44 + Math.cos(i * 1.047) * 2, 44 + Math.sin(i * 1.047) * 2, e, { size: 0.75, ghost: e === '🍂' }));
  keep(b, 45, 45, '🍠');
  keep(b, 54, 34, '🌰');
  keep(b, 6, 44, '🍄');
  for (let i = 0; i < 7; i++) stand(b, 40, 12, '🪿', { ghost: true, size: 0.7, faces: 'left', track: { pts: loopPts(34, 30, 22, 30, 16), speed: 2.2, phase: -Math.abs(i - 3) * 0.008 + (i - 3) * 0.002, up: 0, sea: 9.5 + Math.abs(i - 3) * 0.25 } });

  b.spawn('start', ...START);
  door(b, START[0], START[1] + 2, '🗻', 'year', 'autumn', 'Back to the Mountain');
  b.apron(3);
  for (const [x, y] of [[34, 57], [34, 58], [34, 59]]) b.ground(x, y, b.get(34, 57)!.h, 0xf4d9b0);
  return b.finish({
    name: 'The Golden Steps', tagline: 'autumn · climb toward the moon', bg: 0xffcf9e, sky: [0xffd9a8, 0xd9667a], vignette: 'rgba(120,30,50,0.32)', ambient: 0.7, tint: 0xfff2e4, far: 4,
    cam: { dist: 6, pitch: -0.15 },
    weather: { n: 60, kind: 'fall', size: 0.34, wind: 1.1, speed: 0.95, e: (_x, _y, i) => ['🍁', '🍂', '🍁', '🍃'][i % 4] },
  });
}
