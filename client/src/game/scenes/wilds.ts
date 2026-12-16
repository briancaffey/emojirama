import { SceneBuilder, LegendFn, tweak } from '../builder';
import { Surf } from '../../engine/terrain';
import { hash2 } from '../../engine/noise';
import type { EntDef, G, SceneData } from '../types';
import { itemName } from '../items';
import { chest, coin, lines } from './common';

// THE ELLIPSIS … — everything past the Far Gate. It has no map because it has
// no end: every tile is computed from its coordinates. Biomes drift on slow
// noise; valleys fill with water; and on a loose lattice the land grows
// *structures* — stepped pyramids, spiral towers, mazes, shrines, camps —
// so the wilderness is half weather and half architecture.

const SEED = 9173;
const CELL = 22;
const SEA = -1.3;

type Biome = 'meadow' | 'forest' | 'dunes' | 'snow' | 'marsh' | 'candy' | 'chequer' | 'autumn' | 'lavender';
interface BiomeDef {
  name: string;
  cols: [number, number];
  strict?: boolean;
  trees: string[];
  treeP: number;
  sprigs: string[];
  sprigP: number;
  forage: string[];
  critters: [string, number, number?][]; // emoji, size, hurt
  stone: [number, number];
}
const B: Record<Biome, BiomeDef> = {
  meadow: { name: 'The Comma Meadows', cols: [0x6fdc3f, 0x58cf3a], trees: ['🌳', '🌳', '🌲'], treeP: 0.05, sprigs: ['🌼', '🌷', '🌸', '🍀', '🌿', '🌱'], sprigP: 0.2, forage: ['🌰', '🫛', '🍇', '🪱', '🌼', '🍯'], critters: [['🐇', 0.6], ['🦌', 1], ['🦔', 0.55], ['🐝', 0.45, 1]], stone: [0xd8def6, 0xb9c2e8] },
  forest: { name: 'Parenthesis Wood', cols: [0x2fa560, 0x23924f], trees: ['🌲', '🌳', '🌲', '🌳', '🎋'], treeP: 0.3, sprigs: ['🍄', '🌿', '🍂', '🪨'], sprigP: 0.14, forage: ['🍄', '🪵', '🌰', '🍇', '🍯'], critters: [['🦊', 0.75], ['🦉', 0.7], ['🐿️', 0.5], ['🐗', 0.9, 1]], stone: [0x9db08a, 0x7f9670] },
  dunes: { name: 'The Dash Dunes', cols: [0xffd84f, 0xffc12e], trees: ['🌵', '🌵', '🌴'], treeP: 0.035, sprigs: ['🪨', '🦴', '🌾'], sprigP: 0.05, forage: ['🌶️', '🦴', '🏺', '🪨'], critters: [['🐪', 1.1], ['🦎', 0.5], ['🦂', 0.5, 1]], stone: [0xf4a259, 0xe07a3f] },
  snow: { name: 'The Asterisk Drifts', cols: [0xf6fcff, 0xdcf1ff], trees: ['🌲', '🌲', '⛄'], treeP: 0.08, sprigs: ['❄️', '🪨'], sprigP: 0.06, forage: ['❄️', '🧊', '🔔', '🪵'], critters: [['🐧', 0.7], ['🦭', 0.9], ['🐺', 0.9, 1]], stone: [0xa8ecff, 0x7ad4f5] },
  marsh: { name: 'Tilde Marsh', cols: [0x3fbf8f, 0x2fa87c], trees: ['🌳', '🎋', '🌾'], treeP: 0.07, sprigs: ['🪷', '🌿', '🌾', '🍄'], sprigP: 0.22, forage: ['🪱', '🍄', '🫛', '🍋'], critters: [['🐸', 0.55], ['🦆', 0.65], ['🐊', 1, 1]], stone: [0x86c5a4, 0x5fa888] },
  candy: { name: 'The Confection', cols: [0xff9ecb, 0xfff0f6], strict: true, trees: ['🍭', '🍭', '🧁', '🍦'], treeP: 0.07, sprigs: ['🍬', '🍡', '🍥'], sprigP: 0.08, forage: ['🍬', '🍫', '🍮', '🍬'], critters: [['🦄', 1], ['🐝', 0.45, 1]], stone: [0xff5d8f, 0xffd166] },
  chequer: { name: 'The Chequerlands', cols: [0x3a2f6b, 0xfff4d6], strict: true, trees: ['♞', '♜', '♝', '♛'], treeP: 0.03, sprigs: [], sprigP: 0, forage: ['♟️', '♟️', '🔔'], critters: [['🐈‍⬛', 0.7]], stone: [0xe8394d, 0xfff4d6] },
  autumn: { name: 'Semicolon Hollow', cols: [0xff9f43, 0xf47c2a], trees: ['🍁', '🌳', '🍂', '🌰'], treeP: 0.16, sprigs: ['🍂', '🍁', '🍄', '🌾'], sprigP: 0.25, forage: ['🌰', '🍄', '🪵', '🍯', '🫛'], critters: [['🦃', 0.8], ['🐿️', 0.5], ['🦔', 0.55]], stone: [0xb5651d, 0x8f4d14] },
  lavender: { name: 'The Italic Fields', cols: [0xb79cff, 0x9f7ff5], trees: ['🪻', '🌳', '🪻'], treeP: 0.09, sprigs: ['🪻', '🌸', '🦋', '🌿'], sprigP: 0.3, forage: ['🍋', '🍯', '🍇', '🌼'], critters: [['🐑', 0.85], ['🦋', 0.5], ['🐝', 0.45, 1]], stone: [0xfff1c9, 0xe9d8ff] },
};

const RIDDLES: [string, string, string, string][] = [
  ['⭐ + 🐟', 'Starfish', 'Fish and chips', 'A wish'],
  ['🌙 + 💡', 'Moonlight', 'A night light', 'Lamp o’clock'],
  ['🔑 + 🕳️', 'Keyhole', 'A lost key', 'Golf'],
  ['🚪 + 🔔', 'Doorbell', 'Ding dong ditch', 'A loud door'],
  ['🧈 + ☕', 'Buttercup', 'A greasy tea', 'Breakfast'],
  ['🐱 + 🐟', 'Catfish', 'Dinner', 'A good day'],
  ['❄️ + ⚽', 'Snowball', 'A cold game', 'Winter sports'],
  ['👁️ + ⚽', 'Eyeball', 'Watch the ball', 'A staring contest'],
  ['🥚 + 🐚', 'Eggshell', 'A beach omelette', 'Two shells'],
  ['🎂 + 🚶', 'Cakewalk', 'A birthday hike', 'Dessert run'],
  ['🌧️ + 🧥', 'Raincoat', 'A wet jacket', 'Laundry day'],
  ['🐶 + 🏠', 'Doghouse', 'A good boy at home', 'Pet hotel'],
  ['🦷 + 🧚', 'Tooth fairy', 'A dentist', 'A biting pixie'],
  ['🕐 + 🔧', 'Clockwork', 'Overtime', 'A broken watch'],
  ['🐎 + 👟', 'Horseshoe', 'A fast pony', 'Trotters'],
  ['👂 + 💍', 'Earring', 'A loud proposal', 'Jewellery'],
];
const VERSES = ['“…and then, and then, and then…”', '“Here ends nothing.”', '“You are here. So is here.”', '“Turn back? There is no back, only more.”', '“A sentence that trails off is still going somewhere…”', '“Mind the gap between the dots.”'];
const TRADE_POOL: [string, number][] = [['🥠', 4], ['🌱', 6], ['🦴', 7], ['🍵', 7], ['🏺', 18], ['🔔', 14], ['🍫', 10], ['🧺', 9], ['🍘', 5], ['⚙️', 14], ['🎂', 17], ['👓', 11], ['🛹', 13], ['🎨', 28], ['🔧', 28], ['🎤', 28], ['🔬', 28], ['⛓️', 10], ['🍮', 9], ['🟫', 7], ['🟩', 7], ['🟦', 7]];
const LOOT = ['🏺', '🔔', '🍯', '🦷', '🥠', '🍫', '💎', '🌰', '⚙️', '🦴', '🍮', '🧊', '⭐'];
const MAZE = ['###########', '#.....#...#', '#.###.#.#.#', '#.#...#.#.#', '#.#.###.#.#', '#.#..C..#.#', '#.#####.#.#', '#.....#.#.#', '#####.#.#.#', '#.......#.#', '#########.#'];

type FType = 'none' | 'gate' | 'zig' | 'circle' | 'camp' | 'door' | 'well' | 'post' | 'maze' | 'tower' | 'ring' | 'hermit' | 'dig';
interface Feat { type: FType; fx: number; fy: number; r: number; h: number; s: number; biome: Biome }
const WEIGHTS: [FType, number][] = [['none', 16], ['zig', 9], ['circle', 9], ['camp', 11], ['door', 9], ['well', 5], ['post', 8], ['maze', 6], ['tower', 8], ['ring', 6], ['hermit', 7], ['dig', 6]];
const RADIUS: Record<FType, number> = { none: 0, gate: 5, zig: 7, circle: 4, camp: 3, door: 2, well: 2, post: 1, maze: 5, tower: 3, ring: 2, hermit: 2, dig: 1 };

export function wilds(): SceneData {
  const b = new SceneBuilder('wilds', 1, 1, SEED);
  const rnd = (x: number, y: number, salt: number) => hash2(x, y, SEED * 3 + salt);
  const q = (v: number, step = 0.5) => Math.round(v / step) * step;

  const elev = (x: number, y: number) => b.n(x, y, 0.03, 7, 3) * 3.3 + b.n(x, y, 0.008, 8, 1) * 1.6 + 0.35;
  const biomeAt = (x: number, y: number): Biome => {
    const t = b.n(x, y, 0.011, 101, 2), w = b.n(x, y, 0.011, 202, 2), odd = b.n(x, y, 0.017, 303, 2);
    if (odd > 0.4) return 'candy';
    if (odd < -0.42) return 'chequer';
    if (t < -0.28) return 'snow';
    if (t > 0.3) return w < 0 ? 'dunes' : 'lavender';
    if (w > 0.32) return 'marsh';
    if (w > 0.1) return 'forest';
    if (w < -0.25) return 'autumn';
    return 'meadow';
  };

  const feats = new Map<number, Feat>();
  const featOf = (cx: number, cy: number): Feat => {
    const k = (cx + 50000) * 100003 + (cy + 50000);
    let f = feats.get(k);
    if (f) return f;
    let type: FType = 'none';
    if (cx === 0 && cy === 0) type = 'gate';
    else {
      let r = rnd(cx, cy, 1) * WEIGHTS.reduce((a, [, w]) => a + w, 0);
      for (const [t, w] of WEIGHTS) if ((r -= w) <= 0) { type = t; break; }
    }
    const fx = type === 'gate' ? 11 : cx * CELL + 9 + Math.floor(rnd(cx, cy, 2) * 4);
    const fy = type === 'gate' ? 11 : cy * CELL + 9 + Math.floor(rnd(cx, cy, 3) * 4);
    const e = elev(fx, fy);
    if (e < SEA + 0.4 && type !== 'gate') type = 'none'; // drowned: nothing grows here
    f = { type, fx, fy, r: RADIUS[type], h: type === 'gate' ? 0 : Math.max(-0.5, q(e)), s: rnd(cx, cy, 4), biome: biomeAt(fx, fy) };
    if (feats.size > 4000) feats.clear();
    feats.set(k, f);
    return f;
  };
  const cellOf = (v: number) => Math.floor((v + (v < 0 ? 0 : 0)) / CELL);
  const nearFeat = (x: number, y: number): Feat => featOf(cellOf(x), cellOf(y));

  const trader = (f: Feat): EntDef['talk'] => async (g, say, me) => {
    const stock: [string, number][] = [];
    for (let i = 0; stock.length < 5 && i < 12; i++) {
      const p = TRADE_POOL[Math.floor(hash2(f.fx + i * 7, f.fy, 77) * TRADE_POOL.length)];
      if (!stock.some((s) => s[0] === p[0])) stock.push(p);
    }
    await say(['Long way from anywhere, friend. Lucky for you I’m from nowhere.', 'Buying? Selling? Lost? I do all three.', 'Everything I carry I found within a day’s walk. Most of it legally.'][Math.floor(f.s * 3)]);
    await g.shop(me, { sells: stock, buys: true, blurb: 'Caravans carry different things. No two the same.' });
  };

  /** Stamp a structure. Returns true if this tile is fully handled. */
  const stamp = (f: Feat, x: number, y: number): boolean => {
    const dx = x - f.fx, dy = y - f.fy, d = Math.max(Math.abs(dx), Math.abs(dy));
    if (d > f.r) return false;
    const bd = B[f.biome];
    const st = (i: number) => tweak(bd.stone[i & 1], (rnd(x, y, 9) - 0.5) * 0.03);
    const paved = (h = f.h) => b.ground(x, y, h, st(dx + dy + 100));
    const key = `${f.fx},${f.fy}`;
    switch (f.type) {
      case 'gate': {
        const ring = d;
        b.ground(x, y, 0, tweak([0xfff7e8, 0xc9b6ff, 0xffd166, 0x2ec4b6, 0xfff7e8, 0xb39cf5][ring], (rnd(x, y, 9) - 0.5) * 0.02));
        if (dx === 0 && dy === -3) b.put({ e: '🚪', x, y, size: 1.5, name: 'Door to the Bazaar', portal: { to: 'bazaar', spawn: 'fromWilds' } });
        else if (Math.abs(dx) === 2 && dy === -3) b.put({ e: '🏛️', x, y, size: 2 });
        else if (dx === 3 && dy === 1) b.put({ e: '🪧', x, y, size: 0.85, name: 'Signpost', talk: async (_g, say) => lines(say, 'THE ELLIPSIS …', 'No edges. No map. Things lie about; structures grow; caravans wander. A lone door in a field always leads back here.', 'Press H to think. Bring back what you find — the Bazaar buys everything.') });
        else if (dx === -3 && dy === 2) b.put(coin(3)(x, y, b) as EntDef);
        return true;
      }
      case 'zig': {
        const tier = d <= 1 ? 3 : d <= 3 ? 2 : d <= 5 ? 1 : 0;
        const side = Math.floor(f.s * 4);
        const [ax, ay] = [[0, 1], [1, 0], [0, -1], [-1, 0]][side];
        const along = dx * ax + dy * ay, across = dx * ay - dy * ax;
        if (across === 0 && along >= 2) b.ground(x, y, f.h + Math.min(3, (8 - along) * 0.5), tweak(0xfff7e8, along & 1 ? -0.04 : 0));
        else b.ground(x, y, f.h + tier, st(tier));
        if (d === 0) b.put(chest([LOOT[Math.floor(f.s * 97) % LOOT.length], LOOT[Math.floor(f.s * 331) % LOOT.length], '🥠'], 12 + Math.floor(f.s * 20), { key: 'zig' + key })(x, y, b) as EntDef);
        else if (d === 1 && Math.abs(dx) === 1 && Math.abs(dy) === 1) b.put({ e: '🏮', x, y, size: 0.8, bob: 0.2 });
        else if (tier === 0 && d === 7 && (Math.abs(dx) === 7 && Math.abs(dy) === 7)) b.put({ e: '🗿', x, y, size: 1.3 });
        return true;
      }
      case 'circle': {
        if (d > 4) return false;
        const rr = Math.round(Math.hypot(dx, dy));
        if (rr > 4) return false;
        b.ground(x, y, f.h, rr === 4 ? st(1) : rr % 2 ? st(0) : tweak(bd.cols[0], 0.05));
        if (rr === 3 && (dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) b.put({ e: '🗿', x, y, size: 1.2 });
        else if (d === 0) {
          const R = RIDDLES[Math.floor(f.s * RIDDLES.length)];
          const flag = 'shrine' + key;
          b.put({
            e: '⛩️', x, y, size: 1.5, name: 'Word Shrine', mark: (g) => (g.flag(flag) ? null : '❓'),
            talk: async (g, say) => {
              if (g.flag(flag)) return say(`Carved under the arch, in your handwriting somehow: “${R[1]}.”`);
              const order = [1, 2, 3].sort((a, c) => hash2(f.fx + a, f.fy, 5) - hash2(f.fx + c, f.fy, 5));
              const a = await g.choose(null, `The shrine hums a picture at you:  ${R[0]}  — what word is it?`, order.map((i) => R[i]));
              if (order[a] !== 1) { g.hurt(1); return say('The shrine goes “bzzt”. Say the pictures out loud, one after the other.'); }
              g.set(flag);
              g.celebrate();
              await say(`“${R[1]}.” The stones lean in, pleased.`);
              g.earn(10 + Math.floor(f.s * 12));
            },
          });
        }
        return true;
      }
      case 'camp': {
        if (Math.hypot(dx, dy) > 3.3) return false;
        b.ground(x, y, f.h, tweak(d <= 1 ? 0xe8394d : (dx + dy) & 1 ? 0xffd166 : 0xfff1c9, (rnd(x, y, 9) - 0.5) * 0.03));
        if (dx === 0 && dy === -1) b.put({ e: '⛺', x, y, size: 1.9 });
        else if (dx === 1 && dy === 1) b.put({ e: '🔥', x, y, size: 0.8, name: 'Campfire', hurt: 1, bob: 0.2 });
        else if (dx === -2 && dy === 0) b.put({ e: '🐫', x, y, size: 1.2, sway: 0.5 });
        else if (dx === 0 && dy === 0) b.put({ e: ['🧙', '👳', '🧝', '🤠'][Math.floor(f.s * 4)], x, y, name: 'Caravan Trader', talk: trader(f), mark: () => '📀' });
        return true;
      }
      case 'door': {
        b.ground(x, y, f.h, tweak([0xfff7e8, 0xc9b6ff, 0xffd166][d], 0));
        if (d === 0) b.put({ e: '🚪', x, y, size: 1.5, name: 'A Door, Just Standing There', portal: { to: 'bazaar', spawn: 'fromWilds' } });
        return true;
      }
      case 'well': {
        b.ground(x, y, f.h, d === 2 ? st(1) : st(0));
        if (d === 0) b.put({
          e: '⛲', x, y, size: 1.4, name: 'A Far Well',
          talk: async (g, say) => {
            if (!g.pay(1)) return say('It wants a coin. It’s a well; it has few other interests.');
            const r = g.rand();
            if (r < 0.3) { g.heal(2); return say('Plink. The water rises to meet you. +2 ❤️'); }
            if (r < 0.55) return void g.give(LOOT[Math.floor(g.rand() * LOOT.length)]);
            if (r < 0.65) return g.earn(8);
            await say('Plink. …………plonk. It was deeper than it looked.');
          },
        });
        return true;
      }
      case 'post': {
        if (d > 0) return false;
        b.ground(x, y, q(elev(x, y)), st(0));
        b.put({
          e: '🪧', x, y, size: 0.85, name: 'Signpost',
          talk: async (_g, say) => {
            const n = Math.round(Math.hypot(x, y));
            const dir = (Math.abs(x) > Math.abs(y) ? (x > 0 ? 'west' : 'east') : y > 0 ? 'north' : 'south');
            await lines(say, `FAR GATE: ${n} tiles ${dir}. More or less. The sign-writer was guessing.`, VERSES[Math.floor(f.s * VERSES.length)]);
          },
        });
        return true;
      }
      case 'maze': {
        const mx = f.s > 0.5 ? 10 - (dx + 5) : dx + 5, my = dy + 5;
        const ch = MAZE[my][mx];
        b.ground(x, y, f.h, ch === '#' ? tweak(0x1f7a45, (rnd(x, y, 9) - 0.5) * 0.05) : st(mx + my));
        if (ch === '#') b.put({ e: '🌳', x, y, size: 1.05 });
        else if (ch === 'C') b.put(chest([LOOT[Math.floor(f.s * 53) % LOOT.length], '🌱', '🥠'], 18, { key: 'maze' + key })(x, y, b) as EntDef);
        return true;
      }
      case 'tower': {
        // a mesa with a spiral stair wound round it; the chest is visible long before the way up is
        if (d <= 1) {
          b.ground(x, y, f.h + 2.5, st(dx + dy + 10));
          if (d === 0) b.put(chest([LOOT[Math.floor(f.s * 71) % LOOT.length], LOOT[Math.floor(f.s * 191) % LOOT.length]], 15 + Math.floor(f.s * 15), { key: 'tower' + key })(x, y, b) as EntDef);
          return true;
        }
        if (d === 2) {
          // walk the ring clockwise from the top-left corner
          const i = dy === -2 ? dx + 2 : dx === 2 ? 4 + dy + 2 : dy === 2 ? 8 + (2 - dx) : 12 + (2 - dy);
          const start = Math.floor(f.s * 16);
          const k = (i - start + 16) % 16;
          b.ground(x, y, f.h + Math.min(2.5, k * 0.5), tweak(0xfff7e8, k & 1 ? -0.05 : 0));
          return true;
        }
        b.ground(x, y, f.h, tweak(bd.cols[(x + y) & 1], 0.02));
        return true;
      }
      case 'ring': {
        const rr = Math.round(Math.hypot(dx, dy));
        if (rr > 2) return false;
        b.ground(x, y, f.h, tweak(rr === 2 ? 0x7a4dff : 0xb79cff, (rnd(x, y, 9) - 0.5) * 0.04), true, Surf.Glow);
        if (rr === 2) b.put({ e: '🍄', x, y, size: 0.5, ghost: true, bob: 0.4 });
        else if (d === 0) b.put({
          e: '🌀', x, y, size: 1.1, name: 'Fairy Ring', bob: 0.5,
          talk: async (g, say) => {
            const a = await g.choose(null, 'The mushrooms are arranged like a full stop. Step in?', ['Step in', 'Step back']);
            if (a !== 0) return;
            const ang = f.s * Math.PI * 2;
            const cx = cellOf(f.fx) + Math.round(Math.cos(ang) * 7), cy = cellOf(f.fy) + Math.round(Math.sin(ang) * 7);
            const t = featOf(cx, cy);
            // land beside wherever that is, on the first dry open tile
            for (let r = t.r + 1; r < t.r + 12; r++) for (const [ox, oy] of [[r, 0], [0, r], [-r, 0], [0, -r]]) {
              const c = gen(t.fx + ox, t.fy + oy);
              if (c.tile?.walk && !c.ent) { await say('The world goes round once, quickly.'); return g.warp(t.fx + ox, t.fy + oy); }
            }
            await say('The ring fizzes and thinks better of it.');
          },
        });
        return true;
      }
      case 'hermit': {
        if (Math.hypot(dx, dy) > 2.4) return false;
        b.ground(x, y, f.h, tweak(d <= 1 ? bd.stone[0] : bd.cols[0], 0.03));
        if (dx === 0 && dy === -1) b.put({ e: '🛖', x, y, size: 1.8 });
        else if (dx === 1 && dy === 1) b.put({ e: '🪴', x, y, size: 0.8 });
        else if (d === 0) {
          const want = bd.forage[Math.floor(f.s * bd.forage.length)];
          const gives = ['🔔', '🏺', '🍯', '⚙️', '🧊', '💎', '⭐', '🦷'][Math.floor(f.s * 80) % 8];
          const n = gives === '💎' || gives === '⭐' ? 5 : 3;
          b.put({
            e: ['🧓', '👴', '🧙', '🥷'][Math.floor(f.s * 40) % 4], x, y, name: 'Hermit', mark: (g) => (g.has(want, n) ? '❗' : null),
            talk: async (g, say) => {
              if (!g.has(want, n)) return say(`I came out here to be left alone, and now I’m out of ${want}. Bring me ${n} and I’ll give you a ${gives} ${itemName(gives)}. Then leave me alone.`);
              g.take(want, n);
              g.give(gives);
              await say('Fair’s fair. Now, as discussed: alone.');
            },
          });
        }
        return true;
      }
      case 'dig': {
        if (d > 0) return false;
        b.ground(x, y, q(elev(x, y)), tweak(0xc98f4e, 0));
        b.put({
          e: '❌', x, y, size: 0.7, name: 'X Marks It',
          talk: async (g, say) => {
            if (!g.has('⛏️')) return say('An ❌ scratched in the ground. You’d need something to dig with. (Kings have pickaxes, apparently.)');
            const flag = 'dug' + key;
            if (g.flag(flag)) return say('A hole, already yours.');
            g.set(flag);
            g.celebrate();
            g.give(LOOT[Math.floor(f.s * 61) % LOOT.length]);
            g.earn(14 + Math.floor(f.s * 22));
          },
        });
        return true;
      }
    }
    return false;
  };

  const cell: LegendFn = (b, x, y) => {
    const f = nearFeat(x, y);
    const dist = Math.hypot(x - 11, y - 11);
    if (f.type !== 'none' && stamp(f, x, y)) return;

    const biome = biomeAt(x, y);
    const bd = B[biome];
    let e = elev(x, y);
    if (biome === 'dunes') e += Math.sin((x + y * 0.6) * 0.55 + b.n(x, y, 0.05, 61, 1) * 3) * 0.55;
    // structures level the land around themselves, and the land eases back to wild
    if (f.type !== 'none') {
      const fd = Math.hypot(x - f.fx, y - f.fy);
      const k = Math.min(1, Math.max(0, (fd - f.r - 1) / 4));
      e = f.h + (e - f.h) * k * k;
      if (k < 1 && e < SEA + 0.35) e = SEA + 0.35;
    }
    let h = biome === 'chequer' ? q(elev(Math.floor(x / 4) * 4 + 2, Math.floor(y / 4) * 4 + 2), 0.5) : q(e, biome === 'dunes' ? 0.25 : 0.5);
    if (biome === 'chequer' && f.type !== 'none' && Math.hypot(x - f.fx, y - f.fy) < f.r + 5) h = q(e, 0.5);

    if (e < SEA) return b.ground(x, y, SEA - 0.4, b.shade(biome === 'snow' ? 0x7ad4f5 : biome === 'candy' ? 0xff7ab8 : biome === 'marsh' ? 0x2a9d8f : 0x18b6e8, x, y, 0.03), biome === 'snow', biome === 'snow' ? Surf.Glow : Surf.Water);
    const shore = e < SEA + 0.45;
    const drift = dist > 160 ? Math.min(0.5, (dist - 160) * 0.0007) : 0;
    let col: number;
    if (shore && !bd.strict) col = b.shade(biome === 'snow' ? 0xe6f6ff : 0xffe08a, x, y, 0.03);
    else if (bd.strict) col = tweak(bd.cols[((biome === 'chequer' ? Math.floor(x / 2) + Math.floor(y / 2) : x + y) & 1)], (rnd(x, y, 9) - 0.5) * 0.025);
    else col = b.shade(bd.cols[b.n(x, y, 0.12, 55, 1) > 0 ? 0 : 1], x, y, 0.05);
    if (drift) col = tweak(col, 0, 0, drift * Math.sin(dist * 0.01));
    b.ground(x, y, h, col);

    if (f.type !== 'none' && Math.hypot(x - f.fx, y - f.fy) < f.r + 2.5) return; // keep a clear apron round structures
    const r = rnd(x, y, 20);
    if (shore) {
      if (r < 0.03) b.put({ e: ['🐚', '🪨', '🦀'][Math.floor(rnd(x, y, 21) * 3)], x, y, size: 0.4, ghost: true });
      else if (r < 0.04) b.put({ e: '🐚', x, y, size: 0.65, item: true, name: 'Shell' });
      return;
    }
    let acc = bd.treeP;
    if (r < acc) return void b.put({ e: bd.trees[Math.floor(rnd(x, y, 22) * bd.trees.length)], x, y, size: 1.25 + rnd(x, y, 23) * 0.6, sway: 1 });
    if (r < (acc += 0.007)) { const it = bd.forage[Math.floor(rnd(x, y, 24) * bd.forage.length)]; return void b.put({ e: it, x, y, size: 0.68, item: true, name: itemName(it) }); }
    if (r < (acc += 0.003)) return void b.put(coin(rnd(x, y, 25) < 0.15 ? 5 : 1 + Math.floor(rnd(x, y, 26) * 2))(x, y, b) as EntDef);
    if (r < (acc += 0.004) && bd.critters.length) { const c = bd.critters[Math.floor(rnd(x, y, 27) * bd.critters.length)]; return void b.put({ e: c[0], x, y, size: c[1], wander: 4, hurt: c[2], name: c[2] ? undefined : undefined }); }
    if (dist > 90 && r < (acc += 0.0012)) return void b.put({ e: '⭐', x, y, size: 0.6, item: true, name: 'Fallen Star' });
    if (dist > 220 && r < (acc += 0.004)) return void b.put({ e: ['🗿', '🧦', '🕰️', '🎹', '🛁', '☎️', '🪑', '🧲'][Math.floor(rnd(x, y, 28) * 8)], x, y, size: 1.1 + rnd(x, y, 29) });
    if (bd.sprigs.length && r > 1 - bd.sprigP) b.put({ e: bd.sprigs[Math.floor(rnd(x, y, 30) * bd.sprigs.length)], x, y, size: 0.4 + rnd(x, y, 31) * 0.14, ghost: true, sway: 1.6 });
  };

  const gen = (x: number, y: number) => b.probe(cell, x, y);

  let lastBiome = '';
  let far = 0;
  return {
    id: 'wilds', name: 'The Ellipsis', tagline: '… and so on, forever …', bg: 0xa8e6ff, vignette: 'rgba(60,90,170,0.3)', ambient: 0.64,
    w: 0, h: 0, tiles: [], ents: [], spawns: { start: [11, 11] }, triggers: {}, infinite: true, gen,
    onStep: (g: G, x: number, y: number) => {
      g.set('seen_wilds');
      const nm = B[biomeAt(x, y)].name;
      if (nm !== lastBiome) { if (lastBiome) g.toast(nm, '🧭'); lastBiome = nm; }
      const d = Math.floor(Math.hypot(x, y) / 100);
      if (d > far) { far = d; g.toast(`${d * 100} tiles from the gate. The dots go on.`, '…'); if (d > g.num('farthest')) { g.setNum('farthest', d); g.earn(d * 5); } }
    },
  };
}
