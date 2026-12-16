import { blend, chime, garland, grain, inlay, keep, loopPts, SceneBuilder, says, stand, Surf, tweak, type SceneData } from '../art';

// Where it starts: a small warm room, a patchwork rug, and a toy train that
// never quite gets put away.
const W = 24, H = 20;
export function bedroom(): SceneData {
  const b = new SceneBuilder('bedroom', W, H, 2359);
  for (let y = 2; y < 18; y++) for (let x = 2; x < 22; x++) {
    const plank = Math.floor((x + (y & 1) * 3) / 6) & 1;
    b.ground(x, y, 0, grain(b, x, y, plank ? 0xa8683f : 0x9a5c38, 0.04));
  }
  // night-blue wallpaper, striped
  for (let x = 1; x < 23; x++) b.ground(x, 1, 4.2 + (x % 2) * 0.1, x & 1 ? 0x35408f : 0x2c357c, false);
  for (let y = 1; y < 19; y++) b.ground(1, y, 4.2 + (y % 2) * 0.1, y & 1 ? 0x35408f : 0x2c357c, false);
  for (let x = 1; x < 23; x++) b.ground(x, 18, 0.3, 0x6d3f2a, false);
  for (let y = 1; y < 19; y++) b.ground(22, y, 0.3, 0x6d3f2a, false);

  // the rug: somebody's old clothes, all still remembered
  const CLOTH = [0xf2798f, 0xffd07a, 0x7fc8a9, 0x7aa8f0, 0xc79af0, 0xffa56b, 0xf7f0df];
  const SEW = ['⭐', '❤️', '🌙', '🍀', '🌸', '💙', '☁️', '🐟', '🌈'];
  for (let y = 7; y <= 14; y++) for (let x = 9; x <= 18; x++) {
    const px = Math.floor((x - 9) / 2), py = Math.floor((y - 7) / 2);
    const col = CLOTH[(px * 3 + py * 5) % CLOTH.length];
    b.ground(x, y, 0.06, tweak(col, (x + y) & 1 ? 0.025 : -0.02));
    if ((x - 9) % 2 === 0 && (y - 7) % 2 === 0 && (px + py) % 2 === 0) inlay(b, x + 0.5, y + 0.5, SEW[(px + py * 3) % SEW.length], 1.5, ((px * 7 + py * 3) % 5 - 2) * 0.03);
  }
  // the train
  const LOOP: [number, number][] = loopPts(13.5, 10.5, 6.4, 36, 5.2);
  ['🚂', '🚃', '🚃', '🚋'].forEach((e, i) => stand(b, 13, 10, e, { ghost: true, size: 0.8, faces: 'left', sway: 0.3, bob: 0.2, track: { pts: LOOP, speed: 1.7, phase: -i * 0.031 } }));

  // the bed
  for (let y = 3; y <= 6; y++) for (let x = 2; x <= 6; x++) b.ground(x, y, x === 2 ? 1.1 : 0.5, x === 2 ? 0x7a4630 : x < 4 ? 0xfdf8ee : (x + y) & 1 ? 0x5a6be0 : 0x7c8cf5, x > 2);
  stand(b, 3, 4, '🛌', { size: 1.7, name: 'Close Your Eyes', mark: () => '💤', portal: { to: 'observatory', spawn: 'start' } });
  stand(b, 5, 6, '🐈', { size: 0.8, name: 'Cat, Asleep', poke: chime(0, 'flute', ['💤'], (g) => g.toast('Prrrrr.', '🐈')) });

  // furniture and friends
  for (let x = 9; x <= 13; x++) b.ground(x, 2, 1.4, 0x7a4630, false);
  ['📕', '📗', '📘', '📙', '📚'].forEach((e, i) => stand(b, 9 + i, 2, e, { size: 0.85, tall: true, name: 'Bedtime Book', poke: (g, p) => { g.note(i + 1, 'pluck'); g.burst(p.x, p.y, ['📖', '✨', ['🐉', '🧚', '🧜‍♀️', '🦖', '👑'][i]], 9, { up: 0.9 }); g.toast(['Once upon a time,', 'there was a small room,', 'and in it, someone awake,', 'and outside it, everything else.', 'The end. (Again!)'][i], e); } }));
  stand(b, 16, 2, '🪟', { size: 2.1 });
  stand(b, 16, 2, '🌙', { ghost: true, size: 0.8, off: [0.1, 1, 0.3], bob: 0.5 });
  stand(b, 19, 2, '🕰️', { size: 1.5, name: 'Clock', talk: says('Tick. (It is later than that.)') });
  stand(b, 21, 2, '🪴', { size: 1.2, sway: 1 });
  stand(b, 2, 8, '🕯️', { size: 0.9, name: 'Night Light', poke: chime(4, 'bell', ['✨']) });
  stand(b, 2, 11, '🖼️', { size: 1.4 });
  stand(b, 2, 14, '🪑', { size: 1.1 });
  stand(b, 2, 16, '🎒', { size: 0.9 });
  ([['🪆', 11, 8], ['🦖', 16, 13], ['🤖', 11, 13], ['🦄', 16, 8], ['🐘', 14, 6]] as const).forEach(([e, x, y], i) => stand(b, x, y, e, { size: 0.85, name: 'Toy', poke: chime(i * 2, ['bell', 'horn', 'drum', 'bell', 'horn'][i] as any, [e, '✨']) }));
  stand(b, 19, 15, '🪀', { ghost: true, size: 0.5 }); stand(b, 8, 16, '🧩', { ghost: true, size: 0.5 }); stand(b, 20, 6, '⚽', { size: 0.7, push: true, name: 'Ball' });
  garland(b, 3, 3, 21, 3, ['⭐', '🌟', '🌙', '✨'], 4.6, 0.7, 1.1, 0.5);
  garland(b, 2, 4, 2, 17, ['⭐', '🌟', '💫'], 4.6, 0.7, 1.1, 0.5);

  keep(b, 13, 11, '🧸', { size: 1 });
  keep(b, 20, 16, '🗝️');
  b.spawn('start', 7, 6);
  b.spawn('awake', 7, 4);
  return b.finish({
    name: 'Your Room', tagline: 'the small hours · very nearly asleep', bg: 0x2a1c4f, sky: [0x3a2a6a, 0x140c2e], stars: 0.6, vignette: 'rgba(10,4,30,0.6)', ambient: 0.74, tint: 0xffeedd,
    cam: { dist: -3.5, pitch: 0.02 },
    weather: { n: 16, kind: 'float', size: 0.15, wind: 0.08, e: () => '✨' },
  });
}
