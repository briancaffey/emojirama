import { blend, clamp01, door, grain, keep, loopPts, paint, ramp, SceneBuilder, stand, step, Surf, type LegendFn, type SceneData } from '../art';
import { echo, ended, house, light, line, person, veiled } from './kit';

// The Drowned Quarter: where the sea keeps what it was given. It has been very careful with it.
const W = 72, H = 72;

export function drowned(): SceneData {
  const b = new SceneBuilder('drowned', W, H, 4040);
  const abyss = (x: number, y: number) => x * 0.8 - y * 0.6 - 25 + b.n(x, y, 0.1, 6) * 5; // > 0: over the edge
  const bed: LegendFn = (b, x, y) => {
    const d = abyss(x, y);
    if (d > 0) return b.ground(x, y, -2.5 - Math.min(5, d * 0.5), grain(b, x, y, ramp([0x1f4f7a, 0x12305a, 0x0a1a3a], clamp01(d / 10)), 0.03), false, Surf.Water);
    const h = step(0.5 + b.n(x, y, 0.07, 1) * 1.1 + b.n(x, y, 0.2, 2) * 0.3);
    b.ground(x, y, h, grain(b, x, y, ramp([0x2f7f8c, 0x3f9a94, 0x7fb59a, 0x4a7fa0], 0.5 + b.n(x, y, 0.09, 3) * 0.9), 0.03), true, Surf.Sand);
    const r = b.r(x, y, 4);
    if (r < 0.09) b.put({ e: ['🪸', '🌿', '🌾', '🐚', '🪸', '🌿'][Math.floor(b.r(x, y, 5) * 6)], x, y, ghost: true, size: 0.6 + b.r(x, y, 6) * 0.5, sway: 2, fx: b.r(x, y, 7) < 0.3 ? 'spirit' : 'plain' });
    else if (r > 0.988) b.put({ e: '🪨', x, y, size: 1.1, fx: 'stone' });
  };
  b.beyond(bed);
  paint(b, bed);

  // a street that came with the hour
  const way: LegendFn = (b, x, y) => { const t = b.get(x, y)!; if (t.h > -1) b.ground(x, y, t.h, grain(b, x, y, (x + y * 2) % 3 ? 0x8ea6b4 : 0x7a92a6, 0.05), true, Surf.Shimmer); };
  b.carve([[30, 64], [30, 48], [22, 48], [22, 34], [34, 34], [34, 28]], way, 2);
  const tones = [0x5f8aa0, 0x6f7fa8, 0x4f8f96];
  ([[25, 51, 3, 3, 2.25], [33, 50, 3, 4, 2.75], [33, 57, 4, 3, 2], [24, 58, 3, 3, 2.5], [17, 44, 3, 3, 2.25], [17, 37, 3, 4, 2.75], [26, 37, 4, 3, 2], [26, 42, 3, 3, 2.5]] as const).forEach(([x, y, w, d, h], i) => house(b, x, y, w, d, h, tones[i % 3], blend(tones[(i + 1) % 3], 0x203a60, 0.4), 0.95));

  // the Halcyon, lying on her side, and the way in where the rocks were
  const keel = (x: number, y: number) => { const u = (x - 35) / 15, v = (y - 20) / 6.2; return u * u + v * v * (1 + 0.5 * u); };
  for (let y = 12; y <= 28; y++) for (let x = 18; x <= 52; x++) {
    const k = keel(x, y);
    if (k > 1.02) continue;
    const rim = k > 0.74, gap = x > 32 && x < 37 && y > 22;
    b.clearAt(x, y);
    if (rim && !gap) {
      b.ground(x, y, 2.2 + clamp01(Math.abs(x - 35) / 15) * 2.4 + (b.r(x, y, 8) < 0.15 ? -0.9 : 0), grain(b, x, y, 0x5c4038, 0.08), false);
      if (y > 20) b.get(x, y)!.glyph = { side: ['🟡', ' ', ' ', ' ', ' '], paint: true, glow: 0.8 };
    } else b.ground(x, y, 0.5, grain(b, x, y, (x >> 1) & 1 ? 0x8a6450 : 0x7a5646, 0.05));
  }
  for (const x of [29, 41]) { b.ground(x, 20, 7.5, 0x4f362f, false); stand(b, x, 20, '🏳️', { size: 1.6, tall: true, ghost: true, sway: 2, fx: 'ghost' }); }
  keep(b, 46, 19, '🪆', { glow: 2.4 });
  stand(b, 47, 18, '🛏️', { size: 1, fx: 'frost' });
  echo(b, 33, 18, '👨🏻‍✈️', 'Captain of the Halcyon', ['Steady as she goes. I have the Vesper light fine on the port bow.', 'I have… there was a light. Wasn’t there? Mr Hale, where’s the light?']);
  echo(b, 37, 21, '🧔🏻', 'A man with a present', ['She’ll be on the quay in her nightdress, I bet you anything. She’s going to ring the bell.', 'It’s a very small present. It’s a whistle. Her mother will kill me.']);
  echo(b, 43, 21, '👩🏽', 'A woman, looking for someone', ['Have you seen my little one? So high. With a doll.', 'I only let go for a second. The deck went sideways and I only let go for a second.']);
  echo(b, 27, 19, '🧑🏿‍🎤', 'A singer', ['We’re all still here, you know. It isn’t so bad. It’s only that nobody’s sad about us, and you miss it.']);

  // who you’d have to talk to about getting it back
  person(b, 22, 31, '🐙', 'The Sea’s clerk', async (g, say, me) => {
    if (ended(g)) return say(g.flag('snuffed') ? 'The account is settled. We hold one hour, in good condition, in perpetuity.' : 'One hour, returned. Thirty-one persons, remembered. We are glad. It was extremely loud down here.');
    if (!g.flag('met_clerk')) {
      g.set('met_clerk');
      await say('Visitor. Alive, too. Please don’t touch the hour, it’s catalogued.');
    }
    const i = await g.choose(me, 'We are only the keeper. How may we help?', ['Why did you take it?', 'What did they pay you?', 'Can they have it back?', 'Goodbye']);
    if (i === 0) {
      await say('We were asked. In writing. “Take the hour.” We wrote back: with, or without, the people in it?');
      return say('They did not reply. We took that to be a reply.');
    }
    if (i === 1) return say('One coin. It’s past the edge, on the plinth. We never spent it. What would we buy?');
    if (i === 2) {
      await say('It was given. It can be taken back. It only needs the light it happened by.');
      return say('You are holding the light it happened by. We assumed you knew.');
    }
  }, { fx: 'spirit', glow: 4, size: 1.6 });

  // the toll, out over nothing
  b.glade(59, 14, 2.2, (b, x, y) => b.ground(x, y, 0, grain(b, x, y, 0xcbb88e, 0.04), true, Surf.Mosaic));
  veiled(b, line(50, 25, 57, 16), 0);
  for (const [x, y] of line(48, 26, 52, 24)) if (!b.get(x, y)!.walk) b.ground(x, y, 0, 0x7a92a6);
  keep(b, 59, 13, '🪙', { glow: 3 });
  for (const [x, y] of [[58, 12], [61, 15]]) { b.ground(x, y, 3, 0xc8bda8, false, Surf.Marble); b.get(x, y)!.glyph = { side: ['𓈖', '𓊝', '𓆛'], glow: 1 }; }

  b.put({ e: '🐋', x: 36, y: 30, ghost: true, size: 5, fx: 'spirit', glow: 5, faces: 'left', orbit: { cx: 36, cy: 34, r: 23, speed: 0.06, h: 6.5, tilt: 1.5 } });
  for (let i = 0; i < 16; i++) { const [cx, cy, r] = [[30, 50, 6], [36, 20, 9], [22, 38, 6], [50, 22, 7]][i % 4]; b.put({ e: ['🐟', '🐠', '🐡', '🪼'][i % 4], x: cx, y: cy, ghost: true, size: 0.6 + (i % 3) * 0.12, fx: 'spirit', faces: 'left', glow: i < 8 ? 1.6 : undefined, track: { pts: loopPts(cx, cy, r + (i >> 2), 22), speed: (i & 1 ? 1 : -1) * (0.9 + (i % 5) * 0.15), phase: i / 16, up: 1.2 + (i % 4) * 0.7 } }); }
  for (const [x, y] of [[29, 60], [32, 53], [21, 45], [24, 33], [36, 31]]) stand(b, x, y, '🪼', { size: 0.9, fx: 'spirit', glow: 4.5, bob: 2.5, off: [0, 1, 0], ghost: true });

  door(b, 30, 66, '🪜', 'vesper', 'fromDrowned', 'Steps, going up', { size: 1.6, landmark: true, glow: 4 });
  b.ground(30, 65, b.get(30, 64)!.h, 0x8ea6b4);
  b.get(30, 66)!.h = b.get(30, 65)!.h;
  b.spawn('start', 30, 63);
  return b.finish({
    name: 'The Drowned Quarter', tagline: 'the sea has been very careful with it', bg: 0x12406a, vignette: 'rgba(2, 16, 50, 0.6)', ambient: 0.62,
    look: light({ sky: [0x2f8fae, 0x071a3c], dark: 0.6, lamp: 5, tint: 0xcfe8ff, lampColor: 0x9fe6ff }, { dark: 0.72, lamp: 7.5, lampColor: 0xffb868 }, { sky: [0x7fd0d8, 0x1a5a8a], dark: 0.2, lamp: 6 }),
    weather: { n: 60, e: (_x, _y, i) => (i % 4 ? '🫧' : '✨'), kind: 'rise', size: 0.2, speed: 0.5 },
    cam: { dist: 2.5, pitch: -0.04 }, wild: 9, far: 2,
    onEnter: async (g) => {
      if (g.flag('seen_drowned')) return;
      g.set('seen_drowned');
      await g.look(36, 21, { dist: 30, up: 2, hold: 2.8 });
      g.unlook();
      await g.say(null, 'You expected to hold your breath. Nothing here seems to think you’re under water.');
    },
  });
}
