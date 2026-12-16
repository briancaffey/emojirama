import { Surf } from '../../engine/terrain';
import type { EntDef, G, ShopStock } from '../types';
import { tweak } from '../builder';
import { LegendFn, SceneBuilder } from '../builder';

/** Vivid, saturated ground colours. Tuned to look like painted wooden blocks. */
export const C = {
  grass: 0x66d43c,
  grassDark: 0x35b84a,
  moss: 0x2fa560,
  path: 0xffd166,
  sand: 0xffd84f,
  sandWet: 0xf2c765,
  water: 0x1fb2ff,
  sea: 0x12a0f5,
  deep: 0x0b7fe0,
  wood: 0xd9924a,
  stone: 0xaeb8d0,
  rock: 0x8f98b8,
  field: 0xffbf3d,
  floor: 0xf0dfc0,
  floorAlt: 0xe6cfa6,
  wall: 0x9aa2c4,
  carpet: 0xe8394d,
  cave: 0x7a5bb5,
  caveDark: 0x5a4496,
  caveWall: 0x43346f,
  lava: 0xff5a1f,
  ice: 0xa8ecff,
  crystal: 0x3ee6d0,
  void: 0x2a1f66,
  voidGlow: 0x7a4dff,
  snow: 0xf2fbff,
};

export type Mk = (x: number, y: number, b: SceneBuilder) => EntDef | EntDef[] | null;

/** Compose a ground function with something standing on it. */
export const on = (g: LegendFn, mk?: Mk): LegendFn => (b, x, y) => {
  g(b, x, y);
  if (!mk) return;
  const r = mk(x, y, b);
  if (!r) return;
  for (const d of Array.isArray(r) ? r : [r]) b.put(d);
};

export const pick = <T>(list: T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))];

export const tree = (kinds: string[], big = 1): Mk => (x, y, b) => ({
  e: pick(kinds, b.r(x, y, 3)),
  x,
  y,
  size: (1.4 + b.r(x, y, 4) * 0.45) * big,
  sway: 1,
});

/** Tiny walk-through decoration scattered by chance. */
export const sprigs = (kinds: string[], chance: number): Mk => (x, y, b) =>
  b.r(x, y, 9) < chance ? { e: pick(kinds, b.r(x, y, 10)), x, y, size: 0.4 + b.r(x, y, 12) * 0.14, ghost: true, sway: 1.6 } : null;

export const thing = (e: string, extra: Partial<EntDef> = {}): Mk => (x, y) => ({ e, x, y, ...extra });
export const item = (e: string, extra: Partial<EntDef> = {}): Mk => (x, y) => ({ e, x, y, item: true, size: 0.72, ...extra });

export const water = (color = C.water, level = -0.45): LegendFn => (b, x, y) =>
  b.ground(x, y, level, b.shade(color, x, y, 0.03), false, Surf.Water);

export const sign = (text: string | ((g: G) => string), e = '🪧'): Mk => (x, y) => ({
  e,
  x,
  y,
  size: 0.85,
  name: 'Signpost',
  talk: async (g, say) => {
    await say(typeof text === 'string' ? text : text(g));
  },
});

/** Speak a list of lines in order. */
export async function lines(say: (t: string) => Promise<void>, ...ls: string[]) {
  for (const l of ls) await say(l);
}

// ------------------------------------------------------------ structure & systems

/** Flat ground at a fixed height: the crafted counterpart to noisy hills. */
export const flat = (color: number, h = 0, walk = true, amt = 0.025): LegendFn => (b, x, y) => b.ground(x, y, h, b.shade(color, x, y, amt), walk);
/** Two-colour tiling. `n` is the size of each square. */
export const checker = (a: number, c: number, h = 0, n = 1): LegendFn => (b, x, y) =>
  b.ground(x, y, h, tweak((Math.floor(x / n) + Math.floor(y / n)) & 1 ? a : c, (b.r(x, y, 5) - 0.5) * 0.02));
/** Paving with a border pattern: rings of alternating colour around (cx, cy). */
export const rings = (cx: number, cy: number, cols: number[], h = 0): LegendFn => (b, x, y) =>
  b.ground(x, y, h, tweak(cols[Math.max(Math.abs(x - cx), Math.abs(y - cy)) % cols.length], (b.r(x, y, 5) - 0.5) * 0.02));

/** A loose coin (or a little pile). */
export const coin = (n = 1, extra: Partial<EntDef> = {}): Mk => (x, y) => ({ e: n >= 5 ? '💰' : '📀', x, y, size: n >= 5 ? 0.7 : 0.5, coin: n, name: n > 1 ? `${n} coins` : 'Coin', bob: 1, ...extra });

/** A chest that opens once. */
export const chest = (loot: string[], coins = 0, extra: Partial<EntDef> = {}): Mk => (x, y) => {
  const flag = `chest:${extra.key ?? `${x},${y}`}`;
  return {
    e: '🧰', x, y, size: 0.95, name: 'Chest',
    look: (g) => (g.flag(flag + ':' + g.where().scene) ? '📭' : '🧰'),
    mark: (g) => (g.flag(flag + ':' + g.where().scene) ? null : '✨'),
    talk: async (g, say) => {
      const f = flag + ':' + g.where().scene;
      if (g.flag(f)) return say('Empty. You were thorough.');
      g.set(f);
      g.celebrate();
      for (const it of loot) g.give(it);
      if (coins) g.earn(coins);
    },
    ...extra,
  };
};

/** A lever: flips a flag, and with it any lift tiles that listen for it. */
export const lever = (flag: string, name = 'Lever', line = 'Something heavy moves.'): Mk => (x, y) => ({
  e: '🕹️', x, y, size: 0.8, name,
  mark: (g) => (g.flag(flag) ? null : '❓'),
  talk: async (g) => {
    g.set(flag, !g.flag(flag));
    g.refresh();
    g.toast(line, '⚙️');
  },
});

/** A crate to shove around. */
export const crate: Mk = (x, y) => ({ e: '📦', x, y, size: 0.95, push: true, name: 'Crate' });

const CROPS = ['🥕', '🍅', '🌽', '🍈', '🥕', '🍅', '🎃', '🍇'];
const GROW = 70;
/** A garden plot: plant a 🌱, walk a while, harvest something. */
export const plot = (id: string): Mk => (x, y) => {
  const k = 'plot:' + id;
  const age = (g: G) => (g.num(k) ? g.steps() - g.num(k) : -1);
  return {
    e: '🟤', x, y, size: 0.6, name: 'Garden Plot', key: k,
    look: (g) => (age(g) < 0 ? '🟤' : age(g) < GROW / 2 ? '🌱' : age(g) < GROW ? '🌿' : CROPS[g.num(k + ':c') % CROPS.length]),
    mark: (g) => (age(g) >= GROW ? '✨' : null),
    talk: async (g, say) => {
      const a = age(g);
      if (a < 0) {
        if (!g.has('🌱')) return say('A patch of turned earth. It would like a 🌱 sprout. The Bazaar sells them.');
        g.take('🌱');
        g.setNum(k, g.steps());
        g.setNum(k + ':c', Math.floor(g.rand() * 1000));
        g.refresh();
        return void g.toast('Planted. Go for a walk.', '🌱');
      }
      if (a < GROW) return say(a < GROW / 2 ? 'A sprout. It’s thinking about it.' : 'Nearly. Plants can’t be hurried, only walked past.');
      g.give(CROPS[g.num(k + ':c') % CROPS.length]);
      if (g.rand() < 0.35) g.give('🌱');
      g.setNum(k, 0);
      g.refresh();
    },
  };
};

/** A stallkeeper who buys and sells. */
export const keeper = (e: string, name: string, greet: string | ((g: G) => string), stock: ShopStock | ((g: G) => ShopStock), extra: Partial<EntDef> = {}): Mk => (x, y) => ({
  e, x, y, name,
  talk: async (g, say, me) => {
    await say(typeof greet === 'string' ? greet : greet(g));
    await g.shop(me, typeof stock === 'function' ? stock(g) : stock);
  },
  ...extra,
});
