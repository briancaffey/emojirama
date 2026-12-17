import { blend, clamp01, door, grain, keep, loopPts, paint, polar, ramp, SceneBuilder, stand, step, Surf, TAU, type G, type LegendFn, type SceneData } from '../art';
import { air, echo, ended, known, LAMP, light, lit, person, ready } from './kit';
import type { Speaker } from '../../types';

// The lighthouse: one long stair wound round a rock, and the camera winds with
// you. At the top, the lamp that was left.
const N = 52, C = 26, TURNS = 2.2, RISE = 4;
/** How far up the stair a tile is, in turns; -1 if it isn't on it. */
function turn(x: number, y: number): number {
  const { r, a } = polar(x, y, C, C), u = (a + 0.75) % 1;
  for (let k = 0; k < 3; k++) {
    const t = k + u;
    if (t <= TURNS && Math.abs(r - (16 - 4 * t)) < 1.55) return t;
  }
  return -1;
}

export function lighthouse(): SceneData {
  const b = new SceneBuilder('light', N, N, 5050);
  const top = step(TURNS * RISE);
  const rock: LegendFn = (b, x, y) => {
    const { r } = polar(x, y, C, C), t = turn(x, y);
    if (r < 5.6) return b.ground(x, y, top, grain(b, x, y, r < 1.6 ? 0xe0b65c : r > 4.6 ? 0x8a8296 : (x + y) & 1 ? 0xd6cfdc : 0xc4bccf, 0.03), true, r < 1.6 ? Surf.Mosaic : Surf.Marble);
    if (t >= 0) {
      b.ground(x, y, step(t * RISE), grain(b, x, y, ramp([0x7d7688, 0xa59cb0, 0xd0c4cc], t / TURNS), 0.05), true, Surf.Marble);
      return;
    }
    const foot = Math.hypot(x - 22, y - 45);
    if (foot < 4.6 || (r > 14 && r < 17.8 && y > 38 && x < 30)) return b.ground(x, y, 0, grain(b, x, y, 0x8c8794, 0.06));
    if (r < 17) {
      // the rock between one turn of the stair and the next
      const u = (polar(x, y, C, C).a + 0.75) % 1, below = Math.max(0, (16 - r) / 4 - 0.35);
      return b.ground(x, y, step(Math.max(0.25, Math.floor(below - u + 0.999) * RISE + u * RISE - 2)), grain(b, x, y, blend(0x4f4a62, 0x6a6480, b.r(x, y, 2)), 0.06), false);
    }
    b.ground(x, y, r < 19 && b.r(x, y, 3) < 0.3 ? 0.25 : -0.6, grain(b, x, y, r < 19 && b.r(x, y, 3) < 0.3 ? 0x5d586e : ramp([0x3a7a98, 0x1d4a78, 0x142f5a], clamp01((r - 17) / 14)), 0.03), false, r < 19 && b.r(x, y, 3) < 0.3 ? Surf.Ground : Surf.Water);
  };
  b.beyond(rock);
  paint(b, rock);

  // lamps up the stair, and what people scratched into the wall
  for (let i = 1; i < 11; i++) {
    const t = i * 0.2, a = t + 0.25, r = 16 - 4 * t - 1;
    stand(b, Math.round(C + Math.cos(a * TAU) * r), Math.round(C + Math.sin(a * TAU) * r), '🕯️', { size: 0.65, ghost: true, glow: 3.4, when: (g) => lit(g) || ended(g), fx: 'memory' });
  }
  const spot = (t: number, off = 0): [number, number] => { const a = t + 0.25, r = 16 - 4 * t + off; return [Math.round(C + Math.cos(a * TAU) * r), Math.round(C + Math.sin(a * TAU) * r)]; };
  keep(b, ...spot(1.05, 0.6), '📓', { when: lit, fx: 'memory', glow: 2 });
  echo(b, ...spot(1.45, -0.5), '👩‍🦱', 'Ines, on the stairs', ['Let me by. Please. I need the flame, I can’t see it without the flame.', 'The ship’s an hour off. I’ve got the glass on her. There’s an hour. There’s a whole hour.']);
  person(b, ...spot(0.5, 0.7), '🪺', 'A gull’s nest', ['Two eggs. Somebody finds this a perfectly good lighthouse.'], { size: 0.8 });

  person(b, C, C, '🪔', 'The great lamp', (g, say, me) => choice(g, say, me), { size: 2, glow: 3, look: (g) => (g.flag('relit') || g.flag('shared') ? '🌟' : '🪔'), fx: (g) => (g.flag('relit') || g.flag('shared') ? 'gold' : 'stone') });
  stand(b, C, C, '🌟', { key: 'beam', ghost: true, size: 0.1, glow: 16, when: (g) => g.flag('relit') || g.flag('shared') });
  person(b, C + 3, C + 1, '👵', 'Ines', ['Two hundred and eight stairs. I used to do them twice a night.', 'I didn’t come to tell you what to do. I came so you wouldn’t have to do it by yourself.'], { when: (g) => g.flag('ines') && !ended(g) });
  for (let i = 0; i < 3; i++) b.put({ e: '🕊️', x: C, y: C, ghost: true, size: 0.7, faces: 'left', track: { pts: loopPts(C, C, 19 + i * 2, 30), speed: 2, phase: i / 3, up: 6 + i } });
  for (let i = 0; i < 5; i++) b.put({ e: '🌊', x: C, y: C + 20, ghost: true, size: 1, sway: 1, track: { pts: loopPts(C, C, 21 + i * 0.8, 30), speed: 0.4, phase: i / 5, sea: -0.6 } });

  door(b, 22, 48, '🚪', 'vesper', 'fromLight', 'Out, to the causeway', { size: 1.5, landmark: true });
  b.spawn('start', 22, 45);
  return b.finish({
    name: 'The Light', tagline: 'two hundred and eight stairs', bg: 0x1c2a58, vignette: 'rgba(6, 10, 40, 0.55)', ambient: 0.6,
    look: light(
      { sky: [0xb07a96, 0x1a2c5c], dark: 0.4, lamp: 5, stars: 1, tint: 0xe6e0f6, disc: [0.5, 0.8, 0.08, 0.9, 0xffe7c4] },
      { sky: [0x343e68, 0x0a1230], dark: 0.8, lamp: 7.5, stars: 0.15, lampColor: 0xffb060, disc: [0.5, 0.8, 0.08, 0.1] },
      { sky: [0xffd6a0, 0x6fa8d0], dark: 0.05, stars: 0, disc: [0.5, 0.5, 0.11, 1, 0xfff0c8] },
    ),
    weather: { n: 80, e: (_x, _y, i) => (air.storm ? (i % 5 ? '💧' : '🌫️') : null), kind: 'fall', size: 0.2, speed: 5, wind: 3 },
    camAt: (x, y) => {
      const { r } = polar(x, y, C, C), t = r < 5.6 ? TURNS : Math.max(0, turn(x, y));
      return { yaw: -t * TAU - Math.PI / 6, dist: r < 5.6 ? 3 : 1, pitch: r < 5.6 ? -0.12 : -0.04 };
    },
  });
}

async function choice(g: G, say: (t: string) => Promise<void>, me: Speaker) {
  if (g.flag('relit')) return say('Warm. It goes round, and comes back, and goes round.');
  if (g.flag('shared')) return say('One flame up here and one in your hand, and neither of them any smaller.');
  if (g.flag('snuffed')) return say('A big cold lamp. You can’t imagine anyone climbing all this way for it.');
  await say(known(g) === 0 ? 'The great lamp, cold. The wick is cut as if someone took the flame out of it in one piece. Your lantern strains toward it.' : 'The great lamp, cold. The flame in your lantern leans toward it the way a dog leans toward home.');
  const can = ready(g);
  const opts = ['Give the flame back', 'Blow the lantern out', ...(can ? ['Light the lamp from the lantern, and read the names'] : []), 'Not yet'];
  const i = await g.choose(me, known(g) < 3 ? 'You don’t know the whole of it. You could do this anyway.' : 'This is the hour. What do you do with it?', opts);
  if (i === opts.length - 1) return;
  const sure = await g.choose(null, i === 0 ? 'Everyone in Vesper will remember all of it: the ship, the dark, and who left the lamp. You won’t have the lantern any more.' : i === 1 ? 'The hour will stay at the bottom of the sea, and you’ll forget you ever saw it. So will she.' : 'It will hurt them. You’ll be standing there when it does.', ['Do it', 'Wait']);
  if (sure) return;
  g.ripple(C, C, 0.9);
  if (i === 1) {
    await g.say(null, 'You open the little door, and breathe out.');
    g.set(LAMP, false);
    g.set('snuffed');
    g.note(-5, 'bell');
  } else {
    if (i === 2) {
      await g.say(null, 'You hold the lantern to the wick. You take out the list. The wind is making it hard to see, so you read slowly.');
      await g.say(null, 'Down on the quay somebody has found the bell.');
    } else await g.say(null, 'You open the little door and tip the flame in. It goes like something that has been waiting by a window.');
    g.set(LAMP, true);
    g.set(i === 2 ? 'shared' : 'relit');
    g.celebrate();
    for (const [k, d] of [0, 2, 4, 7, 9].entries()) g.note(d, 'bell', k * 0.16);
  }
  g.refresh();
  await g.look(C, C, { dist: 34, up: 1, hold: 3.2 });
  g.unlook();
  g.travel('vesper', 'start');
}
