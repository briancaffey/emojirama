import { blend, clamp01, door, grain, keep, paint, ramp, SceneBuilder, stand, step, Surf, type LegendFn, type SceneData } from '../art';
import { DOWNHILL, gave, give, someone, sow } from './kit';

// The Hollow: under the mountain, lit by what you're carrying. Everyone who ever
// came this way left something on the wall.
const W = 64, H = 108;
const ROOMS: [number, number, number][] = [[32, 8, 5], [24, 22, 6], [38, 37, 8], [26, 56, 9.5], [42, 74, 6.5], [31, 92, 8]];
const mid = (y: number) => { for (let i = 1; i < ROOMS.length; i++) if (y <= ROOMS[i][1]) { const [ax, ay] = ROOMS[i - 1], [bx, by] = ROOMS[i], t = clamp01((y - ay) / (by - ay)); return ax + (bx - ax) * t * t * (3 - 2 * t); } return ROOMS[ROOMS.length - 1][0]; };

export function hollow(): SceneData {
  const b = new SceneBuilder('hollow', W, H, 8181);
  const fall = (y: number) => 6 - y * 0.055;
  const open = (x: number, y: number) => {
    let d = 2.6 - Math.abs(x - mid(y));
    if (y < 4 || y > 99) d = -3;
    for (const [rx, ry, r] of ROOMS) d = Math.max(d, r - Math.hypot(x - rx, y - ry));
    return d + b.n(x, y, 0.25, 2) * 1.5;
  };
  const glowing = (x: number, y: number) => ramp([0x2fd6c0, 0x4f8fe8, 0x9a6cf0, 0x37c98a], 0.5 + b.n(x, y, 0.12, 7));
  const land: LegendFn = (b, x, y) => {
    const d = open(x, y);
    if (d > 0) return b.ground(x, y, step(fall(y) + Math.max(0, b.n(x, y, 0.2, 3)) * 0.5), grain(b, x, y, ramp([0x4a4360, 0x5f5674, 0x3d3a56], 0.5 + b.n(x, y, 0.15, 4)), 0.05));
    b.ground(x, y, step(fall(y) + 1.6 + Math.min(5, -d * 0.9) + b.r(x, y, 5) * 1.2), grain(b, x, y, blend(0x3b3350, 0x221c38, clamp01(-d / 5)), 0.06), false);
    if (d > -1.3 && b.r(x, y, 6) < 0.3) {
      // cave paintings: the carriers, what they carried, and who asked
      b.get(x, y)!.glyph = { side: ['🦬', '🖐️', '🦌', '💧', '🚶', '🐎', '🌊', '🖐🏿', '🦣', '🚶🏽‍♀️', ' '], paint: true, glow: 0.14 };
    }
  };
  b.beyond(land);
  paint(b, land);

  // the lake, and a way across it if you think to look
  const [lx, ly] = [26, 56];
  for (let y = ly - 7; y <= ly + 7; y++) for (let x = lx - 9; x <= lx + 4; x++) if (Math.hypot((x - lx + 3) * 0.8, y - ly) < 5.4) { b.clearAt(x, y); b.ground(x, y, step(fall(ly)) - 0.5, grain(b, x, y, 0x1d5a78, 0.04), false, Surf.Water); }
  b.glade(21, 55, 1.4, (b, x, y) => b.ground(x, y, step(fall(ly)), grain(b, x, y, 0x6d6488, 0.04)));
  for (const [x, y] of [[30, 55], [29, 55], [28, 55], [27, 55], [26, 55], [25, 55], [24, 55], [23, 55]]) if (!b.get(x, y)!.walk) b.ground(x, y, step(fall(ly)), 0xbfd6ff, true, Surf.Veil);
  keep(b, 21, 55, '🖐️', { glow: 2.6 });

  someone(b, 41, 39, '🦎', 'A pale thing in a puddle', async (g, say, me) => {
    if (gave(g, 'newt')) return;
    await say('Hello. I can’t see you. I can smell you, though. You smell of outside.');
    await say('This was a lake when I was small. It’s been getting more and more like a puddle. I’m trying to be sensible about it.');
    const i = await g.choose(me, 'Is that water? You don’t have to say. I’d only get excited.', ['Pour some in', 'Say it isn’t']);
    if (i === 0) {
      give(g, 'newt');
      await say('OH.');
      await say('Oh, it goes all the way up to my NECK. Can I come? I’ve never been anywhere. I’ll be very quiet.');
    } else {
      g.set('lied');
      await say('No. Well. It was a nice smell.');
    }
  }, { when: (g) => !gave(g, 'newt'), fx: 'spirit', glow: 2.4 });
  for (const [x, y] of [[40, 40], [42, 40], [41, 40], [42, 39]]) { const t = b.get(x, y)!; b.clearAt(x, y); b.ground(x, y, t.h - 0.1, 0x3f8fa8, true, Surf.Mirror); }

  // the sleeper
  for (const [x, y, h] of [[44, 70, 3.2], [45, 70, 4.1], [46, 70, 3.9], [47, 71, 3], [45, 71, 3.4], [46, 71, 3.2]] as const) b.ground(x, y, fall(72) + h, grain(b, x, y, 0x6f6a80, 0.05), false, Surf.Marble);
  someone(b, 44, 72, '🗿', 'A very large sleeper', async (_g, say) => { await say('…they all ask which way is right…'); await say('…it’s water… it’s never once gone the wrong way…'); }, { size: 2.2, fx: 'stone', glow: 2.5 });
  keep(b, 34, 90, '🦴', { glow: 1.6 });
  someone(b, 28, 90, '💀', 'A carrier', ['I kept mine. Right to the end. Here it is, look.  …It was here.', 'You’ll see my name on the wall if you go back. Don’t go back.'], { fx: 'ghost', glow: 2 });

  for (let i = 0; i < 46; i++) {
    const y = 6 + b.r(i, 1, 21) * 90, x = mid(y) + (b.r(i, 2, 21) - 0.5) * 12, tx = Math.round(x), ty = Math.round(y);
    if (open(tx, ty) > 0) b.put({ e: i % 3 ? '✨' : '🪲', x: tx, y: ty, ghost: true, size: 0.35, bob: 3, fx: 'spirit', off: [0, 1.2 + b.r(i, 3, 21) * 2.4, 0], glow: i % 3 ? undefined : 2.4 });
  }
  for (let i = 0; i < 40; i++) { const y = Math.round(8 + b.r(i, 4, 22) * 88), x = Math.round(mid(y) + (b.r(i, 5, 22) < 0.5 ? -1 : 1) * 3); if (b.get(x, y)?.walk && !b.solidAt(x, y)) stand(b, x, y, '🍄', { size: 0.6 + b.r(i, 6, 22) * 0.6, ghost: true, fx: 'spirit', glow: i % 2 ? 2.6 : undefined }); }
  b.glade(31, 98, 1.8, (b, x, y) => b.ground(x, y, step(fall(98)), 0x6f8f7a));
  door(b, 31, 99, '🌳', 'rootmother', 'start', 'Out, into the trees', { landmark: true, size: 2, glow: 5 });
  sow(b, ['🍄', '🌱', '🪷', '🪻'], 0.12, (x, y) => b.get(x, y)!.surf === Surf.Ground);

  b.spawn('start', 32, 8);
  return b.finish({
    name: 'The Hollow', tagline: 'lit by what you’re carrying', bg: 0x14102a, vignette: 'rgba(4, 2, 16, 0.7)', ambient: 0.6,
    look: (g) => ({ sky: [0x241c48, 0x07050f], dark: 0.93, lamp: 4 + (4 - g.num('given')) * 0.5, lampColor: 0x8fe0ff, tint: 0xe4f0ff }),
    weather: { n: 22, e: () => '💧', kind: 'fall', size: 0.14, speed: 2.4, wind: 0 },
    cam: { yaw: DOWNHILL, dist: -1.5, pitch: 0.04 },
    bloom: { r: 3, tile: (x, y) => { const t = b.get(x, y); return t?.walk && t.surf === Surf.Ground ? { color: blend(glowing(x, y), 0x2a2450, 0.35), surf: b.r(x, y, 9) < 0.3 ? Surf.Aurora : Surf.Meadow } : null; } },
  });
}
