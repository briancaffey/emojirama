import { blend, door, grain, keep, paint, ramp, SceneBuilder, stand, step, Surf, type LegendFn, type SceneData } from '../art';
import { sow } from './kit';

// The Rapids: the river has got its feet under it. You steer; it does the rest.
const W = 40, H = 232, END = 212;
const mid = (y: number) => 20 + Math.sin(y * 0.06) * 5 + Math.sin(y * 0.023 + 1) * 4;
/** Whole shelves drop away at once: waterfalls. */
const bed = (y: number) => 14 - Math.floor(y / 19) * 1.25;

export function rapids(): SceneData {
  const b = new SceneBuilder('rapids', W, H, 1212);
  const half = (y: number) => 3.6 + Math.sin(y * 0.11) * 0.9 + (y > END ? (y - END) * 0.5 : 0);
  const hue = (y: number) => y / H;
  const land: LegendFn = (b, x, y) => {
    const d = Math.abs(x - mid(y)) - half(y), h = bed(y);
    if (d < 0) {
      const lip = Math.floor((y + 1) / 19) !== Math.floor(y / 19);
      const still = y > END;
      return b.ground(x, y, h, grain(b, x, y, lip ? 0xe8fbff : ramp([0x3fb0d8, 0x2f90d0, 0x3fc0c0], 0.5 + b.n(x, y, 0.2, 2)), 0.03), true, still ? Surf.Mirror : Surf.Water);
    }
    const strata = ramp([0xd87a52, 0xe8a86a, 0xb85a5a, 0x8a4f78, 0xe0926a], (((x * 0.02 + y * 0.013 + b.n(x, y, 0.05, 3) * 0.3) % 1) + 1) % 1);
    const t = step(h + 1 + Math.min(7, d * 1.25) * (0.75 + b.n(x, y, 0.2, 4) * 0.5), 0.5);
    b.ground(x, y, t, grain(b, x, y, blend(strata, 0x5a3f78, hue(y) * 0.4), 0.05), false);
    if (d > 2 && b.r(x, y, 5) < 0.12) b.put({ e: ['🌵', '🌲', '🪨', '🌳'][Math.floor(b.r(x, y, 6) * 4)], x, y, ghost: true, size: 1 + b.r(x, y, 7) * 0.7 });
  };
  b.beyond(land);
  paint(b, land);

  // rocks, never two in a row across the whole river; and light on the water to show the good line
  let line = 0;
  for (let y = 12; y < END - 4; y += 1) {
    const m = mid(y), hw = half(y) - 0.8;
    line = Math.sin(y * 0.17) * hw * 0.85;
    const lx = Math.round(m + line);
    if (y % 3 === 0) b.put({ key: `glint${y}`, e: '💠', x: lx, y, coin: 1, size: 0.62, bob: 1, glow: 1.6 });
    if (y % 5 === 2 && y > 18) for (const s of [0, 1]) {
      const rx = Math.round(m + (b.r(y, s, 8) * 2 - 1) * hw);
      if (Math.abs(rx - lx) < 2 || !b.get(rx, y)?.walk || b.solidAt(rx, y)) continue;
      stand(b, rx, y, b.r(y, s, 9) < 0.75 ? '🪨' : '🪵', { size: 1 + b.r(y, s, 10) * 0.3 });
    }
  }
  const ky = 121;
  keep(b, Math.round(mid(ky) - Math.sin(ky * 0.17) * half(ky) * 0.5), ky, '🛶');
  for (let i = 0; i < 12; i++) { const y = 20 + i * 16; b.put({ e: i % 3 ? '🐟' : '🦋', x: Math.round(mid(y)), y, ghost: true, size: 0.6, fx: 'spirit', faces: 'left', track: { pts: [[mid(y) - 2, y], [mid(y + 8), y + 8], [mid(y) + 2, y + 2]], speed: 2.4, up: i % 3 ? 0.4 : 2 } }); }
  const ex = Math.round(mid(H - 6));
  b.glade(ex, H - 6, 2.5, (b, x, y) => b.ground(x, y, bed(y), 0xf0e2cc, true, Surf.Sand));
  door(b, ex, H - 5, '🌅', 'saltsea', 'start', 'Where it gets wide', { landmark: true, size: 2 });
  sow(b, ['🪷'], 0.12, (_x, y) => y > END + 2);

  b.spawn('start', Math.round(mid(5)), 5);
  return b.finish({
    name: 'The Rapids', tagline: 'you steer; it does the rest', bg: 0xffc9a0, vignette: 'rgba(120, 40, 60, 0.35)', ambient: 0.64,
    look: { sky: [0xffd2a0, 0xd87a8a], disc: [0.02, 0.5, 0.12, 1, 0xfff0c0] },
    weather: { n: 50, e: (_x, _y, i) => (i % 4 ? '💧' : '✨'), kind: 'rise', size: 0.16, speed: 2.2, wind: 0 },
    cam: { yaw: Math.PI, lock: true, dist: 1.5, pitch: -0.2 }, far: 8,
    run: { to: END, pace: 0.2 },
    onEnter: (g) => { if (!g.flag('ran')) { g.set('ran'); g.toast('Left and right to steer. Lean toward the lights.', '🛶'); } },
    onStep: (g, x, y) => { if (y % 19 === 18 && y < END) { g.ripple(x, y, 0.35); g.burst(x, y, ['💦', '💧'], 10, { up: 0.4, speed: 3 }); } },
  });
}
