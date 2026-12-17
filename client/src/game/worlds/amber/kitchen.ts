import { blend, clamp01, door, grain, keep, paint, SceneBuilder, says, stand, step, Surf, type LegendFn, type SceneData } from '../art';
import { let_ } from './kit';

// Inside the amber: a kitchen, remembered by someone who never thought she'd have to.
const N = 30, C = 15;

export function kitchen(): SceneData {
  const b = new SceneBuilder('kitchen', N, N, 1605);
  const shelf = ['🍞', '🔑', '📰', '🧹', '🪴', '🥄', '👓', '🧤', '📮', '🥚', '🎣', '🧵', '🍋', '📎', '🕯️', '🐈'];
  const land: LegendFn = (b, x, y) => {
    const d = Math.max(Math.abs(x - C) * 0.95, Math.abs(y - C)) + b.n(x, y, 0.3, 2) * 0.5;
    if (d < 7) return b.ground(x, y, 0, (x + y) & 1 ? grain(b, x, y, 0xf3d9a4, 0.02) : grain(b, x, y, 0xb8733a, 0.03), true, Surf.Ground);
    b.ground(x, y, step(1.5 + clamp01((d - 7) / 3) * 3.5 + b.r(x, y, 3) * 0.6), grain(b, x, y, blend(0xdf9630, 0x8a4a14, clamp01((d - 8) / 7)), 0.03), false, Surf.Amber);
  };
  b.beyond(land);
  paint(b, land);
  // everything that was on the side at the time
  let k = 0;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, x = Math.round(C + Math.cos(a) * 10), y = Math.round(C + Math.sin(a) * 10);
    const top = b.get(x, y)!.h;
    b.embed({ e: shelf[k++ % shelf.length], x, y, h: top - 1.2, size: 1.7 }, 1.5, (t) => t.surf === Surf.Amber && !t.inside);
  }
  // the window, with the afternoon in it
  for (let x = C - 3; x <= C + 3; x++) { b.clearAt(x, 7); b.ground(x, 7, 3.25, 0xfff2cc, false, Surf.Glass); for (let y = 3; y < 7; y++) { b.clearAt(x, y); b.ground(x, y, 0.5, grain(b, x, y, 0xffe08a, 0.03), false, Surf.Glow); } }
  stand(b, C - 2, 5, '🌳', { size: 2.4 });
  stand(b, C + 2, 5, '🪁', { size: 1.2, off: [0, 1.6, 0], ghost: true });

  for (let y = C - 1; y <= C; y++) for (let x = C - 1; x <= C + 1; x++) { b.clearAt(x, y); b.ground(x, y, 0.75, grain(b, x, y, 0x9a5c2c, 0.03), false); }
  stand(b, C - 1, C, '☕', { size: 0.7, name: 'Hers', talk: says('Two sugars. She’d tell you one.') });
  stand(b, C + 1, C - 1, '☕', { size: 0.7, name: 'His', talk: says('Half drunk.') });
  stand(b, C, C - 1, '📰', { size: 0.8, ghost: true });
  keep(b, C + 5, C + 4, '🫖', { glow: 1.6 });
  stand(b, C - 5, C - 4, '🕓', { size: 1.4, name: 'The kitchen clock', talk: says('It’s about to tick. You can feel it being about to.') });
  stand(b, C + 2, C - 2, '👴', {
    name: 'Him', size: 1.2, fx: 'memory', glow: 3, landmark: true, mark: (g) => (g.flag('met_him') ? null : '❗'),
    talk: async (g, say, me) => {
      if (g.flag('met_him')) return say('Go on. She’ll be wondering where you’ve got to. She won’t say so.');
      await say('Hello. Mind the step. Is it still Tuesday?');
      await say('She’ll have told you I’m stuck. I’m not stuck, love. I’m finished. It’s a different thing. A song’s not stuck when it’s finished.');
      if (let_(g, 'wave')) await say('You saw the door, did you? I never minded. You don’t wave to be seen. You wave because you’re fond of somebody.');
      const i = await g.choose(me, 'She’s kept every bit of me, and there’s no room in there for her.', ['What should I tell her?', 'She misses you']);
      if (i) await say('I should hope so. I was very good company.');
      await say('Tell her she can keep one. Everybody gets to keep one. It’s keeping all of them that stops the clocks.');
      g.set('met_him');
      await say('And tell her I was going to say— no. Never mind. She’ll hear it in a minute.');
    },
  });
  door(b, C, C + 7, '🍂', 'wood', 'crack', 'Back out', { size: 1.4, glow: 3, landmark: true });
  b.get(C, C + 7)!.walk = true;
  b.get(C, C + 7)!.h = 0;
  for (let i = 0; i < 12; i++) b.put({ e: '✨', x: C - 5 + Math.floor(b.r(i, 1, 9) * 11), y: C - 5 + Math.floor(b.r(i, 2, 9) * 11), ghost: true, size: 0.22, bob: 0, off: [0, 0.8 + b.r(i, 3, 9) * 2, 0] });
  b.spawn('start', C, C + 5);
  return b.finish({
    name: 'Inside', tagline: 'a Tuesday', bg: 0xd98e3a, sky: [0xffcf7a, 0x7a3c10], vignette: 'rgba(90, 36, 0, 0.55)', ambient: 0.66,
    look: { dark: 0.35, lamp: 6, lampColor: 0xffd08a, tint: 0xffe6bc }, cam: { dist: -3, pitch: 0.02 },
  });
}
