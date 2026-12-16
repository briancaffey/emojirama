import { SceneBuilder, LegendFn } from '../builder';
import { Surf } from '../../engine/terrain';
import { GHOST } from '../../engine/atlas';
import { sfx } from '../../engine/audio';
import type { EntDef, SceneData } from '../types';
import { tweak } from '../builder';
import { C, lines, pick, coin, chest, lever } from './common';

// The Width Between — the space inside a joined word. No ground but what you stand on.
export function width(): SceneData {
  const W = 40, H = 30;
  const b = new SceneBuilder('width', W, H, 2001);
  const star: LegendFn = (b, x, y) =>
    b.ground(x, y, Math.round(Math.sin(x * 0.7) * Math.cos(y * 0.6) * 2) / 4, b.shade((x + y) % 3 === 0 ? C.voidGlow : C.void, x, y, 0.08), true, Surf.Star);

  // a winding ribbon of stepping stones
  const pts: [number, number][] = [[5, 24], [5, 19], [11, 19], [11, 13], [17, 13], [17, 20], [24, 20], [24, 12], [30, 12], [30, 7]];
  b.carve(pts, star, 2);
  b.glade(5, 25, 2, star);
  b.glade(31, 6, 3.6, star);
  // side platforms, each holding half of something
  b.carve([[11, 13], [11, 8]], star);
  b.glade(11, 7, 1.5, star);
  b.carve([[24, 20], [29, 20]], star);
  b.glade(30, 20, 1.5, star);
  b.carve([[17, 20], [17, 25]], star);
  b.glade(17, 26, 1.5, star);

  // ---- the Ascender: star-stairs climbing out of the ribbon to a high landing
  const glow = (x: number, y: number, h: number, hex: number) => b.set(x, y, { h, color: tweak(hex, (b.r(x, y, 5) - 0.5) * 0.05), surf: Surf.Star, walk: true });
  for (const [x, y] of [[24, 12], [25, 12], [24, 13], [25, 13]]) b.level(x, y, 0);
  for (let i = 0; i < 6; i++) glow(24, 11 - i, 0.5 * (i + 1), i & 1 ? 0xb48cff : 0xff8ad8);
  for (let y = 3; y <= 5; y++) for (let x = 23; x <= 25; x++) glow(x, y, 3, (x + y) & 1 ? 0xffd86b : 0xff8ad8);
  b.put(lever('width_stones', 'The Caret', 'Below, a row of sunken stars shrugs upward.')(23, 3, b) as EntDef);
  b.put({
    e: '⭐', x: 25, y: 3, size: 0.8, name: 'Star Well', bob: 1, key: 'starwell',
    mark: (g) => (!g.num('starwell') || g.steps() - g.num('starwell') >= 150 ? '✨' : null),
    talk: async (g, say) => {
      if (g.num('starwell') && g.steps() - g.num('starwell') < 150) return say('The well is dark. A new star is condensing at the bottom, in no hurry at all.');
      g.give('⭐');
      g.setNum('starwell', g.steps());
    },
  });
  b.put({ e: '🔭', x: 24, y: 3, size: 0.9, name: 'An Ascender', talk: async (g, say) => say(g.flag('width_stones') ? 'From up here the footnote is easy to read now: a straight line of stars, east of the ribbon.' : 'From up here you can see it: east of the ribbon, a little island like a footnote — and a row of stars sunk just too deep to stand on.') });

  // ---- the Footnote: an islet in plain sight, joined to the ribbon only when the Caret is pulled
  for (const [x, y] of [[30, 13], [31, 13], [30, 12], [31, 12]]) b.level(x, y, 0);
  for (let x = 32; x <= 34; x++) {
    b.set(x, 13, { h: -2.5, color: 0x3a2a8a, surf: Surf.Star, walk: false });
    b.lift(x, 13, 'width_stones', 0, { color: x & 1 ? 0xffd86b : 0xb48cff, walk: true });
  }
  for (let y = 12; y <= 14; y++) for (let x = 35; x <= 37; x++) glow(x, y, 0, (x + y) & 1 ? 0x57e0ff : 0x7a4dff);
  b.put(chest(['🗨️', '🌫️', '💫'], 20, { key: 'footnote', name: 'Footnote' })(37, 12, b) as EntDef);
  const regrow = (e: string, name: string, every: number, x: number, y: number, empty: string): EntDef => {
    const k = `regrow:width:${x},${y}`;
    const ready = (g: { num(k: string): number; steps(): number }) => !g.num(k) || g.steps() - g.num(k) >= every;
    return { e, x, y, name, size: 0.75, bob: 1.2, key: k, mark: (g) => (ready(g) ? '✨' : null), talk: async (g, say) => { if (!ready(g)) return say(empty); g.give(e); g.setNum(k, g.steps()); } };
  };
  b.put(regrow('🗨️', 'Unsaid Thing', 40, 37, 14, 'Nothing to say yet. Give it time; somebody will leave something unsaid.'));
  b.put(regrow('💫', 'Loose Orbit', 40, 36, 14, 'The orbit is empty. It’ll catch something.'));
  b.put(regrow('🌫️', 'Vagueness', 40, 12, 6, 'It’s gone clear. Vagueness always comes back, though. Sort of.'));

  b.put({ e: '➖', x: 12, y: 20, size: 0.9, name: 'The Hyphen', talk: async (g, say) => {
    if (!g.flag('met_hyphen')) {
      g.set('met_hyphen');
      await lines(say, 'Oh, hello. I’m a hyphen. I hold words together too — merry-go-round, mother-in-law — but everyone can SEE me doing it.', 'The Joiner thinks that’s vulgar. “Zero width,” it says, like it’s a personality.');
    }
    await say(g.flag('ending') ? 'You thanked it? Hm. Nobody thanks me. I’m in “thank-you” half the time and STILL nobody thanks me.' : 'It’s up at the far end, sulking invisibly. Follow the ribbon. Mind the gaps — they’re the whole point of this place.');
  } });
  for (const [x, y, n] of [[5, 21, 1], [8, 19, 1], [11, 16, 1], [15, 13, 1], [17, 17, 2], [21, 20, 1], [24, 16, 1], [28, 12, 1], [30, 9, 2]] as const) {
    if (!b.solidAt(x, y) && b.get(x, y)?.walk) b.put(coin(n)(x, y, b) as EntDef);
  }

  // ---- the void itself: sparse drifting star-tiles and fragments of language, stranger the further out
  const adrift: LegendFn = (b, x, y) => {
    const far = Math.hypot(x - W / 2, y - H / 2) / 30;
    const clump = b.n(x, y, 0.08, 500, 2);
    if (b.r(x, y, 40) > 0.05 + Math.max(0, clump) * 0.22) return;
    const hue = b.n(x, y, 0.02, 600, 1) * 0.12 * Math.min(2, far);
    const h = Math.round((b.n(x, y, 0.05, 700, 2) * (1.5 + far * 2) - 1 + (b.r(x, y, 41) - 0.5) * 2) * 4) / 4;
    b.ground(x, y, h, tweak(b.r(x, y, 42) < 0.3 ? C.voidGlow : C.void, (b.r(x, y, 43) - 0.3) * 0.12, 0, hue), false, Surf.Star);
    const r = b.r(x, y, 44);
    if (r < 0.3) b.put({ e: pick(far > 1.2 ? ['❔', '‼️', '〰️', '➰', '🔣', '✳️', '🔠', '♾️', '⁉️', '🆗'] : ['✨', '➕', '➖', '🔤', '✳️', '❔', '💬', '🟰'], b.r(x, y, 45)), x, y, size: 0.45 + b.r(x, y, 46) * (0.3 + Math.min(1, far) * 0.6), ghost: true, bob: 1.6 });
  };
  b.beyond(adrift);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (b.get(x, y)) continue;
    let near = false;
    for (let j = -1; j <= 1 && !near; j++) for (let i = -1; i <= 1; i++) if (b.get(x + i, y + j)?.walk) near = true;
    if (!near) adrift(b, x, y);
  }

  // loose fragments of language drifting around
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const t = b.get(x, y);
      if (t && t.walk && !t.lift && b.r(x, y, 3) < 0.07 && !b.solidAt(x, y) && !b.ents.some((e) => e.x === x && e.y === y)) b.put({ e: pick(['✨', '💫', '➕', '🟰', '💬', '🔤', '✨'], b.r(x, y, 4)), x, y, size: 0.4, ghost: true, bob: 1.5 });
    }
  }

  b.put({ e: '🌀', x: 4, y: 26, size: 1.3, name: 'Hello Hamlet', bob: 0.5, portal: { to: 'hamlet', spawn: 'fromWidth' } });
  b.put({ e: '❤️', x: 11, y: 7, item: true, size: 0.75, name: 'Loose Heart' });
  b.put({ e: '🩹', x: 30, y: 20, item: true, size: 0.75, name: 'Bandage' });
  b.put({ e: '👁️', x: 17, y: 26, item: true, size: 0.75, name: 'Eye' });

  b.put({
    e: GHOST, x: 32, y: 5, name: 'The Joiner', size: 1.3, bob: 0.4,
    mark: (g) => (g.flag('ending') ? null : '❓'),
    talk: async (g, say, me) => {
      if (g.flag('ending')) return say('I’m here. I’m always here. Between. Go and be joined to things.');
      await lines(say,
        '…',
        'You can see me. Nobody sees me. I have zero width. It’s rather my whole thing.',
        'I’m the Joiner. I stand between 🧑 and 🌾 and hold them close enough to be a farmer. Between 🐦 and 🔥. Between 🏴 and ☠️.',
        'I got tired. A thousand thousand words leaning on me, and nobody ever said thank you, because nobody knew there was a someone to thank.',
        'Then you came round joining things by hand. Clumsily! With a link people could SEE. And every word you mended looked my way a little.');
      const a = await g.choose(me, 'Nobody has ever stood where you’re standing. So. Say something.', ['Thank you.', 'Will you come back?', 'What’s it like, having no width?']);
      if (a === 0) await say('…Oh. That’s it. That’s the whole thing I wanted. It turns out it’s very small. It fits in here perfectly.');
      else if (a === 1) await say('I never left. I just stopped holding. I’ll hold again. It’s easier now I know somebody’s on the other side of it.');
      else await say('Imagine being the space in “sun flower” after someone closes it up. You’re not gone. You’re the reason it’s one word.');
      await lines(say,
        'Keep your link. Some words — sun·flower, rain·bow, pop·corn — were never mine anyway. Those are just jokes you all agreed on. I like those best.',
        'Go home. Everything’s leaning on me again. This time I don’t mind.');
      g.set('ending');
      g.celebrate();
      sfx.fanfare();
      g.addHeart();
      g.toast('The End — but the board stays open.', '🌈');
    },
  });

  b.spawn('start', 5, 24);
  return b.finish({ name: 'The Width Between', tagline: 'zero width · infinite reach', bg: 0x150a40, vignette: 'rgba(60,0,120,0.55)', ambient: 0.7 });
}
