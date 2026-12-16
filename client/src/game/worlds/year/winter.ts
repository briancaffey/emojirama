import { at, blend, chime, clamp01, door, grain, keep, loopPts, paint, polar, puffTree, ramp, ringOf, SceneBuilder, says, stand, step, Surf, TAU, tweak, type LegendFn, type SceneData } from '../art';

// Winter: a frozen lake with a single snowflake cut into the ice, forty tiles
// across. Hot springs on one shore; a bell on the other.
const W = 68, H = 64, CX = 34, CY = 30, R = 17;

/** Six-fold symmetry: fold any point into one half-arm, then ask whether it is on the pattern. */
function flake(dx: number, dy: number): number {
  const r = Math.hypot(dx, dy);
  if (r > 15.6) return 0;
  const s = TAU / 6;
  let a = Math.atan2(dy, dx) + TAU / 12;
  a = Math.abs((((a % s) + s) % s) - s / 2);
  const u = Math.cos(a) * r, v = Math.sin(a) * r;
  if (v < 0.62) return 1;
  for (const [at0, len] of [[4, 3.2], [7.4, 4.2], [11, 2.8]]) {
    // side branches leave the arm at 60°
    const p = u - at0, along = p * 0.5 + v * 0.866, off = Math.abs(-p * 0.866 + v * 0.5);
    if (along > 0 && along < len && off < 0.55) return 0.8;
  }
  if (Math.abs(r - 2.6) < 0.5) return 0.7;
  return 0;
}

export function winter(): SceneData {
  const b = new SceneBuilder('winter', W, H, 1224);
  const springs: [number, number, number][] = [[11, 47, 4.2], [18, 53, 3], [8, 38, 2.6]];
  const land: LegendFn = (b, x, y) => {
    const { r, a } = polar(x, y, CX, CY);
    const edge = R + Math.sin(a * TAU * 3) * 1.3 + Math.sin(a * TAU * 5 + 1) * 0.7;
    if (r < edge) {
      const f = flake(x - CX, y - CY);
      const ice = ramp([0x8fd3f5, 0x6fb2ee, 0x5a8fe0, 0x5c74d0], r / R);
      const col = f ? blend(ice, 0xffffff, 0.55 + f * 0.4) : tweak(ice, b.n(x, y, 0.35, 4, 2) * 0.04);
      return b.ground(x, y, f ? 0.125 : 0, grain(b, x, y, col, 0.012), true, f ? Surf.Glow : Surf.Shimmer);
    }
    for (const [sx, sy, sr] of springs) {
      const q = Math.hypot(x - sx, y - sy);
      if (q < sr) return b.ground(x, y, -0.1, grain(b, x, y, ramp([0x7ff0e0, 0x4fcfd0, 0x3fa8c8], q / sr), 0.02), false, Surf.Water);
      if (q < sr + 1.1) return b.ground(x, y, 0.5, grain(b, x, y, 0x8c93b5, 0.07));
    }
    const bank = clamp01((r - edge) / 9);
    const h = 0.25 + step(bank * (1.5 + b.n(x, y, 0.1, 7, 2) * 2.1), 0.25);
    const col = ramp([0xffffff, 0xe9f1ff, 0xcfdcfb, 0xb3c0f0], 0.35 + b.n(x, y, 0.12, 9, 2) * 0.6 + bank * 0.15);
    b.ground(x, y, Math.max(0.25, h), grain(b, x, y, col, 0.015));
  };
  b.beyond((b, x, y) => {
    land(b, x, y);
    if (b.r(x, y, 3) < 0.15) b.put({ e: b.r(x, y, 4) < 0.8 ? '🌲' : '🎄', x, y, ghost: true, size: 1.5 + b.r(x, y, 5) * 0.8 });
  });
  paint(b, land);

  const dry = (x: number, y: number) => polar(x, y, CX, CY).r > R + 3 && springs.every(([sx, sy, sr]) => Math.hypot(x - sx, y - sy) > sr + 2) && Math.hypot(x - 34, y - 58) > 4 && Math.hypot(x - 56, y - 16) > 5;
  // a ring of snow-trees, then forest
  ringOf(CX, CY, R + 4.4, 19, (i, x, y) => { x = Math.round(x); y = Math.round(y); if (dry(x, y)) puffTree(b, x, y, { leaves: ['☁️', '❄️', '☁️'], trunk: 0x7d86b0, n: 13, size: 1.2, name: 'Snow Tree', fall: ['❄️'], note: i % 9 }); }, 0.02);
  const spots: [number, number][] = [];
  for (let i = 0; i < 1500 && spots.length < 120; i++) {
    const x = 1 + Math.floor(b.r(i, 1, 30) * (W - 2)), y = 1 + Math.floor(b.r(i, 2, 30) * (H - 2));
    if (!dry(x, y) || polar(x, y, CX, CY).r < R + 6.5 || spots.some(([a, c]) => Math.hypot(a - x, c - y) < 2.3) || b.get(x, y)!.walk === false) continue;
    spots.push([x, y]);
    stand(b, x, y, i % 9 === 0 ? '🎄' : '🌲', { size: 1.4 + b.r(x, y, 33) * 0.8, sway: 0.6 });
  }

  // ---- skaters trace the rim; candles mark the points of the flake
  const RIM = loopPts(CX, CY, R - 2.2, 40);
  ['⛷️', '🐧', '🐧', '🐧', '🏂', '🦭'].forEach((e, i) => stand(b, CX, CY, e, { ghost: true, size: i === 0 || i === 4 ? 1 : 0.75, track: { pts: RIM, speed: i < 4 ? 2.4 : 3.1, phase: i < 4 ? -i * 0.018 : 0.45 + i * 0.1 } }));
  ringOf(CX, CY, 15.6, 6, (i, x, y) => stand(b, x, y, '🕯️', { size: 0.95, name: 'Ice Lantern', poke: chime(i * 2, 'bell', ['✨', '❄️'], (g) => g.ripple(CX, CY, 0.5)) }), 1 / 12 - 1 / 12);
  ringOf(CX, CY, 7.4, 6, (i, x, y) => stand(b, x, y, '💎', { size: 0.6, ghost: true, bob: 1 }), 1 / 12);
  stand(b, CX, CY, '❄️', { size: 2.4, name: 'The First Flake', bob: 0.6, poke: (g) => {
    [0, 2, 4, 5, 7, 9].forEach((d, i) => g.note(d, 'bell', i * 0.13));
    for (let i = 0; i < 4; i++) g.after(i * 0.35, () => g.ripple(CX, CY, 0.55));
    g.burst(CX, CY, ['❄️', '✨'], 34, { up: 1.5, speed: 6, gravity: 2, life: 2.6 });
  } });

  // ---- hot springs
  for (const [sx, sy, sr] of springs) {
    stand(b, sx, sy, '♨️', { ghost: true, size: 0.9, off: [0, 0.6, 0], bob: 2 });
    ringOf(sx, sy, sr + 0.6, Math.round(sr * 2.4), (i, x, y) => i % 2 === 0 && stand(b, x, y, '🪨', { ghost: true, size: 0.6 }), 0.1);
  }
  [[10, 46], [12, 48], [13, 46], [18, 53], [8, 38]].forEach(([x, y], i) => stand(b, x, y, ['🐒', '🐵', '🙈', '🦦', '🦫'][i], { ghost: i > 2, size: 0.85, off: [0, -0.15, 0] }));
  stand(b, 16, 47, '🐒', { name: 'Elder Monkey', talk: says('The trick is to keep your shoulders under.', 'We tried leaving once. Terrible. It’s all cold out there.') });
  keep(b, 14, 42, '🍊');

  // ---- snowmen, one for every size of family
  [[46, 52, 1.3], [48, 53, 1.1], [50, 52.5, 0.9], [51.4, 53, 0.7], [52.5, 52.6, 0.5]].forEach(([x, y, s], i) => stand(b, x, y, i & 1 ? '☃️' : '⛄', { size: s, name: 'Snowman', poke: chime(8 - i * 2, 'pluck', ['❄️', '🥕']) }));
  keep(b, 49, 55, '🧣');
  stand(b, 44, 56, '🧒', { name: 'Child in Boots', talk: says('That’s me, that’s Mum, that’s Dad, that’s the dog. The dog’s the round one.') });

  // ---- the bell
  for (let y = 12; y <= 20; y++) for (let x = 52; x <= 60; x++) { const d = Math.max(Math.abs(x - 56), Math.abs(y - 16)); if (d <= 4) { b.clearAt(x, y); b.ground(x, y, Math.max(0, 4 - d) * 0.5 + 0.5, d === 4 ? 0xd8452f : (x + y) & 1 ? 0xf2d7b0 : 0xe6c597); } }
  stand(b, 56, 15, '🛕', { size: 2.3 });
  let rung = 0;
  stand(b, 54, 17, '🪵', { size: 0.9, name: 'Ring the Bell', mark: () => '🔔', poke: (g) => {
    g.note(-7, 'horn'); g.note(0, 'bell', 0.02); g.note(-7, 'bell', 0.05);
    g.ripple(56, 16, 0.8);
    g.toast(`${108 - (++rung % 108)} to go before morning.`, '🔔');
    g.burst(56, 16, ['❄️', '✨'], 16, { up: 2, speed: 4, gravity: 3 });
  } });
  for (const [x, y] of [[53, 13], [59, 13], [53, 19], [59, 19]]) stand(b, x, y, '🏮', { size: 0.8, sway: 1 });
  keep(b, 58, 17, '🔔');
  const [kx, ky] = at(CX, CY, 12.5, 0.62);
  keep(b, Math.round(kx), Math.round(ky), '⛸️');
  stand(b, 40, 50, '🦊', { name: 'White Fox', wander: 2, talk: says('From up high it’s a snowflake. From down here it’s just a nice walk. Both are true.') });
  stand(b, 22, 40, '🐻‍❄️', { name: 'Polar Bear', wander: 2, size: 1.2, talk: says('I’m a long way from home, but I do love what they’ve done with the place.') });

  b.spawn('start', 34, 56);
  for (let y = 46; y <= 58; y++) for (let x = 33; x <= 35; x++) { if (polar(x, y, CX, CY).r < R + 2) continue; b.clearAt(x, y); b.ground(x, y, y > 50 ? 0.5 : 0.25, (x + y) & 1 ? 0xf2e2c8 : 0xe4cfb0); }
  door(b, 34, 58, '🗻', 'year', 'winter', 'Back to the Mountain');
  b.apron(3);
  return b.finish({
    name: 'The Quiet Lake', tagline: 'winter · one hundred and eight bells', bg: 0x4a5db8, sky: [0x5f78d8, 0x1d2260], stars: 1, vignette: 'rgba(14,16,70,0.5)', ambient: 0.74, tint: 0xf0f3ff, far: 4,
    cam: { dist: 7, pitch: -0.08 },
    weather: { n: 80, kind: 'fall', size: 0.24, wind: 0.35, speed: 0.6, e: () => '❄️' },
  });
}
