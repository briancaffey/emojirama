import { SceneBuilder, LegendFn, tweak } from '../builder';
import { Surf } from '../../engine/terrain';
import type { EntDef, SceneData } from '../types';
import { chest, coin, item, keeper, lines, sign } from './common';

// The Moon — reached by rocket from the Bazaar. Cratered, quiet, and (it turns
// out) partly cheese. Craters are real bowls you walk down into.
const W = 30, H = 24, PAD = 7;
const CRATERS: [number, number, number][] = [[8, 7, 4], [21, 15, 5], [22, 4, 2], [5, 18, 3]];

export function moon(): SceneData {
  const FW = W + PAD * 2, FH = H + PAD * 2;
  const b = new SceneBuilder('moon', FW, FH, 1969);
  const X = (x: number) => x + PAD, Y = (y: number) => y + PAD;

  const regolith: LegendFn = (b, x, y) => {
    // far craters come from a lattice so the surround is pocked forever
    const cx = Math.round(x / 13) * 13 + Math.floor(b.r(Math.round(x / 13), Math.round(y / 13), 1) * 5) - 2;
    const cy = Math.round(y / 13) * 13 + Math.floor(b.r(Math.round(x / 13), Math.round(y / 13), 2) * 5) - 2;
    const cr = 2 + Math.floor(b.r(Math.round(x / 13), Math.round(y / 13), 3) * 3);
    const d = Math.hypot(x - cx, y - cy);
    let h = Math.round(b.n(x, y, 0.07, 3, 2) * 3) / 4;
    if (d < cr) h -= Math.round((cr - d) * 1.2) * 0.5;
    else if (d < cr + 1) h += 0.5;
    b.ground(x, y, h, tweak((x + y) & 1 ? 0xe4e1f0 : 0xd3cfe6, b.n(x, y, 0.2, 9, 1) * 0.05 - (d < cr ? 0.08 : 0)));
    const r = b.r(x, y, 7);
    if (r < 0.012) b.put({ e: ['🪨', '🪨', '🛰️', '☄️'][Math.floor(b.r(x, y, 8) * 4)], x, y, size: 0.9 + b.r(x, y, 9), bob: r < 0.006 ? 0.6 : 0 });
  };
  b.beyond(regolith);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) regolith(b, x, y);

  // the landing field: flat, with authored craters you can walk down into, half a step at a time
  for (let ly = 0; ly < H; ly++) for (let lx = 0; lx < W; lx++) {
    const x = X(lx), y = Y(ly);
    b.clearAt(x, y);
    let h = 0, dark = 0;
    for (const [cx, cy, cr] of CRATERS) {
      const d = Math.max(Math.abs(lx - cx), Math.abs(ly - cy));
      if (d <= cr) { h = -(cr - d + 1) * 0.5; dark = 0.03 * (cr - d + 1); }
      else if (d === cr + 1) h = Math.max(h, 0.25);
    }
    b.ground(x, y, h, tweak((lx + ly) & 1 ? 0xf1eefb : 0xdcd8ee, -dark + (b.r(x, y, 5) - 0.5) * 0.02));
  }
  const put = (lx: number, ly: number, d: EntDef | EntDef[] | null) => { if (d) for (const e of Array.isArray(d) ? d : [d]) b.put({ ...e, x: X(lx), y: Y(ly) }); };

  // the big crater holds the Sea of Tranquillity: a pool you can fish stars out of
  for (let ly = 14; ly <= 16; ly++) for (let lx = 20; lx <= 22; lx++) b.ground(X(lx), Y(ly), -3.2, tweak(0x3b2fb5, (b.r(lx, ly, 5) - 0.5) * 0.04), false, Surf.Water);
  put(18, 15, sign('SEA OF TRANQUILLITY. Fishing permitted. The catch is mostly stars.')(0, 0, b) as EntDef);

  b.spawn('start', X(14), Y(11));
  put(15, 10, { e: '🚀', x: 0, y: 0, size: 2.2, name: 'Rocket Home', bob: 0.15, portal: { to: 'bazaar', spawn: 'fromMoon' } });
  put(13, 9, { e: '🚩', x: 0, y: 0, size: 1.2, sway: 1.5 });
  put(2, 2, { e: '🌍', x: 0, y: 0, size: 2.6, bob: 0.5, name: 'Home', talk: async (_g, say) => { await say('There it is. Every word you ever joined, small enough to cover with your thumb.'); } });

  put(8, 7, chest(['🌙', '⭐'], 30, { key: 'crater' })(0, 0, b) as EntDef);
  put(22, 4, item('🌙', { name: 'Moon Slice' })(0, 0, b) as EntDef);
  put(5, 18, item('⭐', { name: 'Star', endless: true })(0, 0, b) as EntDef);
  for (const [lx, ly] of [[3, 10], [26, 9], [12, 20], [17, 3]] as const) put(lx, ly, item('🧀', { name: 'Moon Cheese', endless: true, size: 0.9 })(0, 0, b) as EntDef);
  for (const [lx, ly, n] of [[10, 14, 2], [27, 20, 5], [1, 22, 3], [16, 17, 1]] as const) put(lx, ly, coin(n)(0, 0, b) as EntDef);

  put(11, 15, {
    e: '🐄', x: 0, y: 0, name: 'Clementine', size: 1.15,
    talk: async (g, say) => {
      await lines(say, 'Moo. (I jumped over it. Nobody mentions that you then have to LAND on something.)', 'Tell Clover I said moo.');
      if (!g.flag('moon_cow')) { g.set('moon_cow'); g.give('🥛'); }
    },
  });
  put(25, 13, {
    e: '🐇', x: 0, y: 0, name: 'The Moon Rabbit', size: 0.8,
    talk: async (g, say) => {
      await say('Pound, pound, pound. Rice cakes. Have one; I’ve been making them for four thousand years and nobody visits.');
      g.give('🍘');
    },
  });
  put(6, 12, keeper('👽', 'Zwj', 'Greetings. I am Zwj. On my world we pronounce the gaps and leave the words silent. I trade.', {
    sells: [['🌙', 30], ['⭐', 20], ['💫', 6], ['🌫️', 6], ['🔔', 12]], buys: true, blurb: '🌙 + 🎂 … ⭐ + 🔫 … ⭐ + 👁️ …',
  })(0, 0, b) as EntDef);
  put(7, 11, { e: '🛸', x: 0, y: 0, size: 1.8, bob: 0.6 });
  put(19, 8, { e: '🧑‍🚀', x: 0, y: 0, name: 'Commander Caret', talk: async (_g, say) => { await say('Low gravity, high spirits. Rocket’s right there whenever you want down. ^'); } });

  b.apron(PAD);
  return b.finish({ name: 'The Moon', tagline: 'one small step · one giant leap · no hyphen', bg: 0x141a4a, vignette: 'rgba(8,6,40,0.6)', ambient: 0.72 });
}
