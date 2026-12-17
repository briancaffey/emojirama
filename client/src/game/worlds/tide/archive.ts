import { blend, door, grain, keep, paint, polar, SceneBuilder, stand, Surf, type LegendFn, type SceneData } from '../art';
import { SCRIPTS } from '../../../engine/glyphs';
import { echo, ended, light, person, veiled, line } from './kit';

// The Archive: everything that was ever written down on Vesper, kept in the
// dark by someone who has noticed that a page is missing.
const W = 52, H = 60, CX = 26, CY = 26;
/** The inscription, in order: the sea, the sun going down, the eye that saw, the house that shut its doors. */
const ORDER = ['𓈖', '𓇳', '𓁹', '𓉐'];
const RING = ['𓈖', '𓆣', '𓁹', '𓃭', '𓇳', '𓅓', '𓉐', '𓋹'];

export function archive(): SceneData {
  const b = new SceneBuilder('archive', W, H, 3030);
  const hiero = SCRIPTS.hiero.chars, cunei = SCRIPTS.cunei.chars;
  const pit: LegendFn = (b, x, y) => b.ground(x, y, -3.5 - b.r(x, y, 2) * 1.5, grain(b, x, y, 0x2a2238, 0.05), false);
  b.beyond((b, x, y) => {
    // shelves going back further than the building does
    b.ground(x, y, x % 3 === 0 && y % 7 ? 4 + b.r(x, y, 1) * 2 : 0, grain(b, x, y, 0x3a3048, 0.04), false);
    if (x % 3 === 0 && y % 7) b.get(x, y)!.glyph = { side: hiero, glow: 0.25 };
  });
  paint(b, pit);
  const floor: LegendFn = (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, (x >> 1) + (y >> 1) & 1 ? 0x57496a : 0x4d4060, 0.04), true, Surf.Marble);
  b.rect(6, 16, 45, 54, floor);
  // the nave, paler, leading in
  b.rect(24, 34, 28, 54, (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, x === 24 || x === 28 ? 0xa48a5c : 0x8d7f9a, 0.04), true, x === 24 || x === 28 ? Surf.Mosaic : Surf.Marble));
  // shelves: cliffs of writing, with an aisle through them here and there
  for (const x of [8, 11, 14, 17, 20, 32, 35, 38, 41, 44]) for (let y = 18; y <= 51; y++) {
    if ([24, 25, 33, 34, 43, 44].includes(y) || Math.hypot(x - CX, y - CY) < 9.5) continue;
    b.ground(x, y, 2.6 + b.r(x, y >> 2, 5) * 2.2, grain(b, x, y, blend(0x7a5a48, 0x4f4468, b.r(x, 1, 2)), 0.05), false);
    b.get(x, y)!.glyph = { side: x < CX ? hiero : cunei, glow: 0.75 };
  }
  // the reading room
  b.glade(CX, CY, 8.4, (b, x, y) => {
    const { r } = polar(x, y, CX, CY);
    b.ground(x, y, r < 2.2 ? 0.5 : 0.25, grain(b, x, y, r > 7.4 ? 0xa48a5c : r < 2.2 ? 0xcbb88e : 0x6d5f86, 0.03), true, r > 7.4 ? Surf.Mosaic : Surf.Marble);
  });
  const signs: Record<string, string> = {};
  RING.forEach((s, i) => {
    const a = (i / 8) * Math.PI * 2 + 0.39, x = Math.round(CX + Math.cos(a) * 5), y = Math.round(CY + Math.sin(a) * 5);
    b.ground(x, y, 0.5, 0xd9b870, true, Surf.Ground);
    b.get(x, y)!.glyph = { top: s, glow: 0.8 };
    signs[`${x},${y}`] = s;
  });
  stand(b, CX, CY, '🔮', { size: 1.2, glow: 4.5, name: 'Reading lamp', fx: 'spirit', poke: (g, p) => { g.note(2, 'bell'); g.ripple(p.x, p.y, 0.4); g.toast('Four signs light up in your mind, and go out again in the wrong order.'); } });

  // where the floor fell in, the year of the missing page
  b.rect(6, 4, 45, 15, pit);
  b.glade(CX, 7, 3.4, (b, x, y) => b.ground(x, y, 0.5, grain(b, x, y, 0xcbb88e, 0.04), true, Surf.Mosaic));
  for (const [x, y] of [[23, 5], [29, 5], [23, 9], [29, 9]]) { b.ground(x, y, 4.5, 0xc8bda8, false, Surf.Marble); b.get(x, y)!.glyph = { side: ORDER, glow: 1 }; }
  for (let y = 10; y <= 17; y++) for (const x of [25, 26, 27]) if (!b.get(x, y)!.walk) b.lift(x, y, 'vault', 0.25, { color: 0xe0c27a, walk: true, surf: Surf.Glow });
  keep(b, CX, 6, '📜', { glow: 2.5 });

  // a corner nobody has dusted
  b.glade(9, 8, 2.3, (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, 0x6d5f86, 0.04), true, Surf.Marble));
  veiled(b, line(12, 16, 9, 9), 0.25);
  keep(b, 8, 7, '🖋️', { glow: 2.6 });
  stand(b, 10, 7, '🗄️', { size: 1.1 });

  person(b, 29, 45, '🧑🏾‍🏫', 'Vey, archivist', async (g, say) => {
    if (ended(g)) return say(g.flag('snuffed') ? 'I had a theory about a missing page. It’s the strangest thing. It’s all here.' : 'The page came back. It was in its place, as if it had only been out on loan.');
    if (g.has('📜')) return say('Thirty-two names. Thirty-two. And the town only ever sanded down thirty-one. Somebody on that list was never mourned, because somebody on that list was never lost.');
    if (!g.flag('met_vey')) {
      g.set('met_vey');
      await say('Oh good, someone who reads. Everything that has ever happened on Vesper is in this room, except one page.');
      await say('The ledger goes ten fifty-nine, midnight. The page numbers don’t skip. The story does.');
    }
    await say('The vault’s across the gap. The floor remembers how to get there, if you walk it the way it was told:');
    await say('First the SEA. Then the SUN, going down. Then the EYE that saw it. Then the HOUSE that shut its door.');
  });
  echo(b, 22, 30, '🧑🏾‍🎓', 'Vey, much younger', ['They asked me to take out one page. I’m writing the story on the floor instead. Nobody ever reads a floor.', 'Sea. Sun. Eye. House. If I can remember that, I can remember the rest.']);
  echo(b, 31, 22, '🤵', 'The Mayor', ['It isn’t lying. It’s leaving out.', 'I’ve lost my pen. It doesn’t matter. I shan’t be signing anything else.']);
  for (const [x, y] of [[24, 50], [28, 50], [24, 38], [28, 38]]) { b.ground(x, y, 1, 0x7a6a90, false); stand(b, x, y, '🕯️', { size: 0.8, glow: 4 }); }
  for (const [x, y, e] of [[10, 34, '📚'], [42, 25, '📚'], [16, 43, '📖'], [36, 34, '📕'], [40, 44, '🗺️'], [13, 25, '🪑']] as const) stand(b, x, y, e, { size: 0.9, poke: (g, p) => { g.burst(p.x, p.y, ['📄', '📃'], 8); g.note(3, 'pluck'); } });
  b.put({ e: '🦋', x: CX, y: CY, ghost: true, size: 0.6, fx: 'spirit', glow: 2, orbit: { cx: CX, cy: CY, r: 6.5, speed: 0.4, h: 2.2, tilt: 0.6 } });

  door(b, CX, 55, '🚪', 'vesper', 'fromArchive', 'Out, to the square', { size: 1.6, landmark: true });
  b.ground(CX, 55, 0.25, 0x8d7f9a);
  b.spawn('start', CX, 53);
  return b.finish({
    name: 'The Archive', tagline: 'everything, less one page', bg: 0x1a1430, vignette: 'rgba(8, 4, 24, 0.65)', ambient: 0.6,
    look: light({ sky: [0x2c2148, 0x0c0818], dark: 0.86, lamp: 4.6, tint: 0xe8def4 }, { dark: 0.9, lamp: 7.5, lampColor: 0xffb060 }, { sky: [0x5c4a70, 0x1c1430], dark: 0.45, lamp: 7 }),
    weather: { n: 26, e: () => '✨', kind: 'float', size: 0.12 },
    cam: { dist: -2, pitch: 0.06 },
    onStep: (g, x, y) => {
      const s = signs[`${x},${y}`];
      if (!s || g.flag('vault')) return;
      const n = g.num('signs');
      if (!ORDER.includes(s)) return g.note(-2, 'pluck');
      if (s === ORDER[n]) {
        g.setNum('signs', n + 1);
        for (let i = 0; i <= n; i++) g.note(i * 2, 'bell', i * 0.08);
        g.ripple(x, y, 0.25 + n * 0.12);
        g.burst(x, y, [s === '𓈖' ? '🌊' : s === '𓇳' ? '🌇' : s === '𓁹' ? '👁️' : '🏠', '✨'], 12);
        if (n === 3) {
          g.set('vault');
          g.celebrate();
          void (async () => { await g.look(CX, 12, { dist: 20, hold: 2 }); g.unlook(); })();
        }
      } else if (n && s !== ORDER[n - 1]) {
        g.setNum('signs', s === ORDER[0] ? 1 : 0);
        g.note(-4, 'pluck');
        g.toast('The floor forgets. Start again, from the sea.', '🌊');
      } else if (!n) g.note(-2, 'pluck');
    },
  });
}
