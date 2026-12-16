import { SceneBuilder, LegendFn, tweak } from '../builder';
import { Surf } from '../../engine/terrain';
import type { EntDef, G, SceneData } from '../types';
import { owlTalk } from '../story';
import { ITEMS, RECIPES, itemName } from '../items';
import { chest, coin, crate, item, keeper, lever, lines, plot, sign } from './common';

// The Ampersand Bazaar — down the hill from the Hamlet. A market built in a
// bowl of rice-terrace hills: three terraces step down to a paved floor, a
// canal, and the Far Gate. Everything here is for sale, & then some.
const W = 40, H = 36, PAD = 7;

const TERRA = [0xff9f6b, 0xffb38a];
const SAFFRON = [0xf9c74f, 0xf7b02e];
const MINT = [0x7fe0b0, 0x5fd09a];
const SAND = [0xf8dfa8, 0xf1cd8c];
const MARBLE = [0xfff7e8, 0xf1e6d2];
const RUGS: [number, number][] = [[0xe8394d, 0xffd166], [0x7a5cff, 0xb9a8ff], [0x1fb2ff, 0xbfe9ff], [0xff5d8f, 0xffc2d6], [0x2ec4b6, 0xcbf3f0], [0xff8c42, 0xffe0b5]];

/** Height of the terrace a row belongs to. */
const terrace = (y: number) => (y <= 4 ? 3 : y <= 10 ? 2 : y <= 16 ? 1 : 0);
const band = (y: number) => (y <= 4 ? TERRA : y <= 10 ? SAFFRON : y <= 16 ? MINT : SAND);

/** Things the noticeboard asks for, forever. */
const ORDERS: [string, number, number][] = [
  ['🍄', 3, 16], ['🐟', 2, 18], ['🪵', 4, 14], ['🌰', 3, 15], ['🐚', 3, 18], ['🍇', 3, 15], ['🥕', 2, 20], ['🍋', 2, 14], ['🍯', 1, 12], ['🪨', 5, 10],
  ['🍅', 2, 20], ['🫛', 3, 15], ['🍬', 3, 18], ['🌶️', 2, 16], ['❄️', 2, 18], ['🪱', 3, 10], ['♟️', 1, 12], ['🎃', 1, 26], ['🦴', 2, 12], ['🔔', 1, 14],
];
const TIERS: [number, (g: G) => void, string][] = [
  [8, (g) => g.earn(15), 'Eight kinds! A modest page. Fifteen coins for it.'],
  [16, (g) => g.earn(30), 'Sixteen kinds. You’re collecting on purpose now. Thirty coins.'],
  [26, (g) => g.addHeart(), 'Twenty-six! That deserves more than money. Hold still.'],
  [38, (g) => g.earn(70), 'Thirty-eight kinds of thing. My pencil is shaking. Seventy coins.'],
  [52, (g) => g.give('🌙'), 'Fifty-two. I’ve been saving this. It fell on the roof one night.'],
  [70, (g) => g.addHeart(), 'Seventy! You have held more of the world than I have filed.'],
  [90, (g) => g.earn(250), 'Ninety. NINETY. The album is nearly a dictionary. Take the till.'],
];

export function bazaar(): SceneData {
  const FW = W + PAD * 2, FH = H + PAD * 2;
  const b = new SceneBuilder('bazaar', FW, FH, 4242);
  const X = (x: number) => x + PAD, Y = (y: number) => y + PAD;
  const two = (c: number[], x: number, y: number) => tweak(c[(x + y) & 1], (b.r(x, y, 5) - 0.5) * 0.025);

  // ---- the bowl: terraced hills that climb away on every side, forever
  const bowl: LegendFn = (b, x, y) => {
    const lx = x - PAD, ly = y - PAD;
    const d = Math.max(0, -lx, -ly, lx - (W - 1), ly - (H - 1));
    if (ly >= 26 && ly <= 28 && d < 30) return b.ground(x, y, -0.45, b.shade(0x18b6e8, x, y, 0.03), false, Surf.Water);
    const wob = Math.round(b.n(x, y, 0.09, 5, 2) * 2);
    const step = Math.max(0, Math.floor((d + wob) / 2));
    const h = terrace(Math.max(0, Math.min(H - 1, ly))) + Math.min(step, 12) * 0.5;
    // each terrace is its own crop: rice-green, tea-green, mustard, lavender
    const crops = [0x9be564, 0x57c84d, 0xf2c14e, 0xb79cff, 0x3fbf8f, 0xff9f6b];
    b.ground(x, y, h, tweak(crops[(step + Math.floor(b.n(x, y, 0.03, 9, 1) * 2 + 2)) % crops.length], (b.r(x, y, 5) - 0.5) * 0.04 + ((x + y) & 1 ? 0.012 : -0.012)), false);
    const r = b.r(x, y, 1);
    if (r < 0.16) b.put({ e: ['🌴', '🌳', '🌴', '🎋', '🌲'][Math.floor(b.r(x, y, 2) * 5)], x, y, size: 1.3 + b.r(x, y, 3) * 0.5, sway: 1 });
    else if (r < 0.19) b.put({ e: '🏮', x, y, size: 0.8, bob: 0.3 });
    else if (r < 0.205) b.put({ e: ['⛺', '🛖', '🎪'][Math.floor(b.r(x, y, 4) * 3)], x, y, size: 1.7 });
    else if (r < 0.4) b.put({ e: ['🌾', '🌱', '🌿', '🌷'][Math.floor(b.r(x, y, 6) * 4)], x, y, size: 0.42, ghost: true, sway: 1.5 });
  };
  b.beyond(bowl);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) bowl(b, x, y);

  // ---- the market itself
  for (let ly = 0; ly < H; ly++) {
    for (let lx = 0; lx < W; lx++) {
      const x = X(lx), y = Y(ly);
      b.clearAt(x, y);
      if (ly >= 26 && ly <= 28) b.ground(x, y, -0.45, b.shade(0x18b6e8, x, y, 0.03), false, Surf.Water);
      else b.ground(x, y, terrace(ly), two(band(ly), x, y));
    }
  }
  // grand stairs between terraces, four tiles wide, marble
  for (const [row, h] of [[4, 2.5], [10, 1.5], [16, 0.5]] as const) {
    for (let lx = 18; lx <= 21; lx++) b.ground(X(lx), Y(row), h, MARBLE[lx & 1]);
    for (const lx of [17, 22]) b.put({ e: '🏮', x: X(lx), y: Y(row), size: 0.9, bob: 0.25 });
  }
  // a marble runner down the middle ties the terraces together
  for (let ly = 0; ly < 26; ly++) for (const lx of [19, 20]) if (![4, 10, 16].includes(ly)) b.get(X(lx), Y(ly))!.color = tweak(MARBLE[(lx + ly) & 1], 0);
  // the plaza: rings of tile around the well
  for (let ly = 18; ly <= 24; ly++) for (let lx = 17; lx <= 23; lx++) {
    const ring = Math.max(Math.abs(lx - 20), Math.abs(ly - 21));
    b.get(X(lx), Y(ly))!.color = tweak([0xfff1c9, 0xff7a59, 0x2ec4b6, 0xffbf3d][ring % 4], (b.r(lx, ly, 5) - 0.5) * 0.02);
  }
  // bridge, jetty, far court
  for (const lx of [19, 20]) for (let ly = 26; ly <= 28; ly++) b.ground(X(lx), Y(ly), 0, tweak(0xd9924a, ly & 1 ? 0.03 : -0.02));
  for (const ly of [27, 28]) b.ground(X(10), Y(ly), 0, tweak(0xd9924a, ly & 1 ? 0.03 : -0.02));
  for (let ly = 29; ly < H; ly++) for (let lx = 0; lx < W; lx++) b.get(X(lx), Y(ly))!.color = two([0xc9b6ff, 0xb39cf5], lx, ly);
  for (let ly = 29; ly < H + 4; ly++) for (const lx of [19, 20]) { b.clearAt(X(lx), Y(ly)); b.ground(X(lx), Y(ly), 0, MARBLE[(lx + ly) & 1]); }

  const rug = (lx: number, ly: number, w: number, hgt: number, i: number) => {
    for (let j = 0; j < hgt; j++) for (let k = 0; k < w; k++) b.get(X(lx + k), Y(ly + j))!.color = RUGS[i % RUGS.length][(j + k) & 1];
  };
  const put = (lx: number, ly: number, def: Omit<EntDef, "x" | "y"> | EntDef | EntDef[] | null) => {
    if (!def) return;
    for (const d of Array.isArray(def) ? def : [def]) b.put({ ...(d as EntDef), x: X(lx), y: Y(ly) });
  };
  const stall = (lx: number, ly: number, i: number, tent: string, k: ReturnType<typeof keeper>) => {
    rug(lx - 1, ly - 1, 3, 3, i);
    put(lx, ly - 1, { e: tent, size: 1.9 });
    put(lx - 1, ly - 1, { e: '🏮', size: 0.7, bob: 0.25 });
    put(lx, ly, k(0, 0, b) as EntDef);
  };

  // ---- top terrace: arrival
  b.spawn('start', X(20), Y(2));
  b.spawn('fromHamlet', X(20), Y(2));
  b.spawn('fromWilds', X(20), Y(32));
  b.spawn('fromMoon', X(34), Y(23));
  for (let i = 1; i <= 5; i++) { b.clearAt(X(20), Y(0) - i); b.ground(X(20), Y(0) - i, 3 + i * 0.5, MARBLE[i & 1]); }
  b.trigger(X(20), Y(0) - 2, { portal: { to: 'hamlet', spawn: 'fromBazaar' } });
  for (let lx = 18; lx <= 21; lx++) b.trigger(X(lx), Y(4), { run: (g) => g.set('seen_bazaar') });
  put(17, 2, sign('AMPERSAND BAZAAR ↓  Buy & sell & plant & fish & mend. ↑ Hello Hamlet, up the hill.')(0, 0, b) as EntDef);
  put(24, 2, { e: '🦉', name: 'Professor Hoo', size: 0.9, talk: owlTalk });
  put(33, 1, coin(2)(0, 0, b) as EntDef);
  put(4, 2, coin(1)(0, 0, b) as EntDef);
  put(12, 1, { e: '🎏', size: 1.4, sway: 2 });
  put(28, 1, { e: '🎏', size: 1.4, sway: 2 });

  // ---- the roof garden: plainly visible across a one-tile gap from the top terrace
  for (let ly = 6; ly <= 9; ly++) for (let lx = 1; lx <= 5; lx++) b.ground(X(lx), Y(ly), 3, two([0x57c84d, 0x74d660], lx, ly));
  b.ground(X(3), Y(5), 2, 0xd8def6);
  b.lift(X(3), Y(5), 'baz_garden', 3);
  put(1, 6, chest(['🏺', '🍯', '🥠'], 25, { key: 'roofgarden' })(0, 0, b) as EntDef);
  put(5, 6, item('🍋', { endless: true, name: 'Lemon Tree', size: 1.1 })(0, 0, b) as EntDef);
  put(2, 8, plot('r0')(0, 0, b) as EntDef);
  put(4, 8, plot('r1')(0, 0, b) as EntDef);
  put(3, 9, { e: '🪷', size: 0.6, ghost: true });
  put(2, 22, lever('baz_garden', 'Brass Lever', 'High above, a slab of stone slides out between two gardens.')(0, 0, b) as EntDef);

  // ---- terrace two: toys, faces, a stray
  stall(10, 7, 0, '🎪', keeper('🤹', 'Ditto’s Toys', (g) => (g.flag('met_ditto') ? 'Back again! Same as last time? Ha. Ditto.' : (g.set('met_ditto'), 'Toys! Each one is half of something. I don’t know what. I only sell the halves.')), {
    sells: [['⚽', 9], ['🐶', 10], ['🏠', 14], ['🐍', 9], ['👀', 9], ['🔫', 12], ['🛼', 12], ['🛹', 12], ['👓', 10]], buys: true, blurb: 'Say each toy out loud next to something else you’re carrying.',
  }));
  stall(29, 7, 1, '⛺', keeper('🎭', 'Madame Tilde', 'Faces, darling. And weather. Put the two together and you get a FEELING. Those are true joins — the real thing.', {
    sells: [['😶', 5], ['😮', 5], ['😵', 5], ['🌫️', 7], ['💨', 7], ['💫', 7], ['🗨️', 7], ['💥', 9], ['⛓️', 9]], buys: true, blurb: 'A face + a weather = a feeling. True joins fetch the best prices.',
  }));
  put(25, 8, {
    e: '🐕', name: 'Ampersand', size: 0.8, wander: 2, when: (g) => !g.flag('dog_friend'),
    mark: (g) => (g.has('🦴') ? '❗' : null),
    talk: async (g, say) => {
      if (!g.has('🦴')) return say('A scruffy market dog with a tail like an “&”. He sniffs your pockets, finds no bone, and forgives you.');
      g.take('🦴');
      g.set('dog_friend');
      g.celebrate();
      await say('He takes the bone, thinks about it for one (1) second, and decides you’re his person now. You & Ampersand.');
      g.follow('🐕');
    },
  });
  put(34, 9, coin(1)(0, 0, b) as EntDef);
  put(14, 9, coin(1)(0, 0, b) as EntDef);

  // ---- terrace one: bakery, the Cataloguer, the noticeboard
  stall(9, 13, 2, '🛖', keeper('🐻', 'Bun the Baker', 'Fresh! Mostly. A cake is half of four different things, did you know? I only found out last week.', {
    sells: [['🎂', 15], ['🍘', 4], ['🍵', 6], ['🍫', 9], ['🍮', 8], ['🍬', 5], ['🥠', 3]], buys: true,
  }));
  rug(29, 12, 3, 3, 3);
  put(31, 12, { e: '📚', size: 1.1 });
  put(30, 13, {
    e: '🐧', name: 'The Cataloguer',
    mark: (g) => (TIERS[g.num('cat_tier')] && g.seen() >= TIERS[g.num('cat_tier')][0] ? '❗' : null),
    talk: async (g, say) => {
      const t = TIERS[g.num('cat_tier')];
      if (!g.flag('met_cat')) {
        g.set('met_cat');
        await lines(say, 'I am cataloguing every kind of thing there is. I have a pencil and a great deal of optimism.', 'Your album (it’s in your bag) lists every kind of thing you’ve ever held. Fill pages; I pay.');
      }
      if (!t) return say('You have out-catalogued the Cataloguer. I am going to have a little lie down.');
      if (g.seen() < t[0]) return say(`You’ve held ${g.seen()} kinds of thing. Come back at ${t[0]}. Forage, fish, buy, grow, join — it all counts.`);
      g.setNum('cat_tier', g.num('cat_tier') + 1);
      g.celebrate();
      await say(t[2]);
      t[1](g);
    },
  });
  put(24, 12, {
    e: '📋', name: 'Wanted Board', size: 1.1,
    mark: (g) => { const o = ORDERS[(g.num('orders') * 7 + 3) % ORDERS.length]; return g.has(o[0], o[1]) ? '❗' : null; },
    talk: async (g, say) => {
      const n = g.num('orders');
      const [it, qty, base] = ORDERS[(n * 7 + 3) % ORDERS.length];
      const pay = base + Math.min(40, n * 2);
      if (!g.has(it, qty)) return say(`WANTED: ${qty} × ${it} ${itemName(it)}. Pays ${pay} 📀. (You have ${g.count(it)}.) — pinned over ${n} older notices.`);
      const a = await g.choose(null, `Hand over ${qty} × ${it} for ${pay} 📀?`, ['Deal', 'Not yet']);
      if (a !== 0) return;
      g.take(it, qty);
      g.setNum('orders', n + 1);
      g.earn(pay);
      g.toast('A new notice goes up.', '📋');
    },
  });
  put(4, 14, coin(2)(0, 0, b) as EntDef);
  put(36, 12, { e: '🪴', size: 1 });
  put(15, 12, { e: '⛲', size: 1.3, name: 'Drinking Fountain', talk: async (g, say) => { g.heal(1); await say('Cold, and faintly of mint. +1 ❤️'); } });

  // ---- the floor: general store, the half-people, the well
  stall(6, 19, 4, '🏪', keeper('🧔', 'Mr. Etcetera', 'Sundries, oddments, & so on, & so forth. I buy anything with a price and several things without.', {
    sells: [['🎣', 30], ['🌱', 5], ['🦴', 6], ['🧺', 8], ['🥤', 5], ['🍳', 12], ['📖', 9], ['🥠', 3], ['🍇', 4]], buys: true, blurb: 'Rod: face water, press Space. Sprouts: plant them in any 🟤 plot.',
  }));
  for (const [i, lx] of [7, 8, 9, 10].entries()) put(lx, 24, plot('b' + i)(0, 0, b) as EntDef);
  put(11, 24, sign('Public plots. Plant a 🌱, go for a walk, come back.')(0, 0, b) as EntDef);

  put(20, 21, {
    e: '⛲', name: 'The Well, Actually', size: 1.5,
    talk: async (g, say) => {
      const a = await g.choose(null, 'A wishing well. A sign: “ONE COIN. RESULTS VARY. — the well, actually”', ['Toss a coin', 'Keep it']);
      if (a !== 0) return;
      if (!g.pay(1)) return say('You pat your pockets. The well waits, politely.');
      const r = g.rand();
      if (r < 0.2) { g.heal(2); return say('The water glows. You feel more put-together. +2 ❤️'); }
      if (r < 0.34) return void g.give(['🐚', '🪨', '🍬', '🌰', '🪱', '🥾'][Math.floor(g.rand() * 6)]);
      if (r < 0.4) { await say('Something comes back UP.'); return g.earn(6); }
      await say(['Plink. …Well, actually, that’s all that happens.', 'The well says: “well, well, well.”', 'A voice from below: “thanks!”', 'Plink. You feel exactly the same, but poorer.'][Math.floor(g.rand() * 4)]);
    },
  });

  /** A stallkeeper who has come apart from their one object. */
  const half = (lx: number, ly: number, id: string, thing: string, whole: string, name: string, lost: string, found: string, after: (g: G, say: (t: string) => Promise<void>, me: { e: string; name: string }) => Promise<void> | void) =>
    put(lx, ly, {
      e: '🧑', name,
      look: (g) => (g.flag(id) ? whole : '🧑'),
      mark: (g) => (!g.flag(id) ? (g.has(thing) ? '❗' : '❓') : null),
      talk: async (g, say, me) => {
        if (g.flag(id)) return after(g, say, { e: whole, name });
        if (!g.has(thing)) return say(lost);
        g.take(thing);
        g.set(id);
        g.learn(id);
        g.celebrate();
        g.refresh();
        await g.say({ e: whole, name }, found);
        void me;
      },
    });

  rug(11, 22, 3, 3, 5);
  half(12, 23, 'artist', '🎨', '🧑‍🎨', 'Hue', 'I look at things and want to… do something to them. With colours. I had a flat thing with blobs on it.', 'MY PALETTE. Oh, I’m Hue! I’m an ARTIST! Everything is so… paintable!', async (g, say, me) => {
    await say('Squares of pure colour, and a brush. A square joins truly with the right fruit — I’ve seen it happen.');
    await g.shop(me, { sells: [['🟩', 6], ['🟦', 6], ['🟫', 6], ['🖌️', 8]], buys: true, blurb: '🍋 + 🟩 … 🍄 + 🟫 … 🟦 + 🍇 …' });
  });
  rug(32, 18, 3, 3, 2);
  put(34, 18, { e: '🛠️', size: 1 });
  half(33, 19, 'mechanic', '🔧', '🧑‍🔧', 'Torque', 'Everything here is slightly loose and I can’t stand it. I need a… a twisty thing. A tightener.', 'A WRENCH. I’m Torque! Mechanic! Stand back, I’m going to tighten the whole Bazaar.', async (g, say, me) => {
    if (g.flag('rocket_built')) {
      await say('She’s built. Works, too — I make my own works. Want some?');
      return g.shop(me, { sells: [['⚙️', 12]], buys: true });
    }
    const a = await g.choose(me, 'I could build a rocket. A real one. 180 coins for parts — I’ve done the sums twice. (Or I just sell you works.)', ['Build it (180 📀)', 'Just browsing', 'Not now']);
    if (a === 1) return g.shop(me, { sells: [['⚙️', 12]], buys: true });
    if (a !== 0) return;
    if (!g.pay(180)) return say(`You’ve got ${g.coins()}. The Wanted Board pays, words sell well, and the Ellipsis is full of things nobody’s picked up.`);
    g.set('rocket_built');
    g.celebrate();
    await say('Done! One rocket. It’s only half of something, mind. Somebody round here is missing it terribly.');
    g.give('🚀');
  });
  for (let ly = 23; ly <= 24; ly++) for (let lx = 26; lx <= 28; lx++) b.ground(X(lx), Y(ly), 0.5, tweak(0x7a5cff, (lx + ly) & 1 ? 0.08 : 0));
  half(27, 23, 'singer', '🎤', '🧑‍🎤', 'Octave', 'I keep opening my mouth on this stage and nothing BIG comes out. I’m missing something to hold.', 'TESTING. ONE TWO. Oh, that’s the stuff. I’m Octave! This one’s for you!', async (g, say) => {
    if (!g.flag('singer_heart')) {
      g.set('singer_heart');
      await say('🎶 “Two little words that were never apart / till somebody dropped the thing in the heart…” 🎶');
      return g.addHeart();
    }
    await say(['🎶 “Butter… fly… butter… FLY!” 🎶 (It’s the hit.)', '🎶 “You’re the zero in my width…” 🎶', '🎶 “Dot dot dot, and then you walked some more…” 🎶'][Math.floor(g.rand() * 3)]);
  });
  put(26, 22, { e: '🎵', size: 0.5, ghost: true, bob: 2, when: (g) => g.flag('singer') });
  rug(13, 18, 3, 3, 1);
  put(15, 18, { e: '⚗️', size: 0.9 });
  half(14, 19, 'scientist', '🔬', '🧑‍🔬', 'Dr. Hyphen', 'I have a hypothesis that I used to have hypotheses. I’d need to look at something very closely to be sure.', 'Magnification! I’m Dr. Hyphen. I study what holds words together — and how to get them apart again.', async (g, say, me) => {
    const joined = RECIPES.filter((r) => !r.world && g.has(r.out)).slice(0, 4);
    if (!joined.length) return say('Bring me a joined word and I’ll un-join it for you — you get both halves back. For science. (And 3 coins.)');
    const a = await g.choose(me, 'I can split a word back into its halves. 3 coins. Which?', [...joined.map((r) => `${r.out}  →  ${r.a} + ${r.b}`), 'None']);
    const r = joined[a];
    if (!r) return;
    if (!g.pay(3)) return say('Science is expensive. Three coins.');
    g.take(r.out);
    g.give(r.a);
    g.give(r.b);
    await say(`${ITEMS[r.out]?.name ?? r.out}: hyphenated. There you go.`);
  });
  for (let ly = 22; ly <= 24; ly++) for (let lx = 35; lx <= 37; lx++) b.get(X(lx), Y(ly))!.color = (lx + ly) & 1 ? 0x3a3f5c : 0xffd166;
  half(35, 23, 'astronaut', '🚀', '🧑‍🚀', 'Commander Caret', 'I stand on this painted square every night and look up. I don’t know why. It feels like waiting for a bus.', 'A ROCKET. I’m Commander Caret! Astronaut! I knew that square was a launchpad!', async (g, say, me) => {
    const a = await g.choose(me, 'Seat’s free. The Moon’s only up. Coming?', ['To the Moon', 'Not yet']);
    if (a === 0) g.travel('moon', 'start');
    else await say('She’ll keep. ^');
  });
  put(37, 22, { e: '🚀', size: 2.2, bob: 0.15, when: (g) => g.flag('astronaut') });

  // ---- the crate, the plate, and the island in the canal
  for (let ly = 26; ly <= 28; ly++) for (let lx = 32; lx <= 35; lx++) b.ground(X(lx), Y(ly), 0.25, two([0x57c84d, 0x74d660], lx, ly));
  put(35, 26, { e: '🌴', size: 1.7, sway: 1 });
  put(34, 27, chest(['🎨', '🥠'], 20, { key: 'island' })(0, 0, b) as EntDef);
  put(33, 28, item('🍇', { endless: true, name: 'Berry Bush', size: 0.8 })(0, 0, b) as EntDef);
  for (const [lx, ly] of [[29, 26], [29, 27], [30, 27], [31, 27]] as const) b.lift(X(lx), Y(ly), 'baz_stones', 0, { color: 0xd8def6, walk: true, surf: Surf.Ground });
  b.get(X(30), Y(25))!.color = 0xe8394d;
  b.trigger(X(30), Y(25), { plate: 'baz_stones', latch: true });
  put(24, 22, crate(0, 0, b) as EntDef);
  put(31, 24, sign('The red tile wants something heavy on it. — Torque (I tightened this sign)')(0, 0, b) as EntDef);

  // ---- the far court and the gate to the Ellipsis
  put(18, 33, { e: '🏛️', size: 2 });
  put(21, 33, { e: '🏛️', size: 2 });
  put(22, 31, {
    e: '💁', name: 'Dot',
    talk: async (g, say) => {
      await lines(say,
        'Past this gate is the Ellipsis. Dot dot dot. It doesn’t stop — I’ve checked as far as I can be bothered.',
        'It’s different everywhere: meadows, dunes, snow, a bit that’s entirely sweets. Stuff just lies about out there. Chests on things. Traders. Odd doors.',
        'A lone door in a field always comes back here. And the further you go, the stranger it gets. Take a snack.');
      if (!g.flag('dot_gift')) { g.set('dot_gift'); g.give('🍎'); }
    },
  });
  put(17, 31, sign('THE FAR GATE →  …  Here be everything else.')(0, 0, b) as EntDef);
  put(11, 30, { e: '🧓', name: 'Old Semicolon', talk: async (g, say) => { await say(g.has('🎣') ? 'Stand on the jetty; face the water; press Space; wait. A fish is half of jellyfish, blowfish AND fish cake. Economical animal.' : 'I’d be fishing, only I pause a lot; it’s in the name. Etcetera sells rods, up on the floor.'); } });
  put(5, 31, coin(3)(0, 0, b) as EntDef);
  put(36, 32, coin(2)(0, 0, b) as EntDef);
  put(30, 31, { e: '🦆', size: 0.7, wander: 3 });
  for (const lx of [19, 20]) b.trigger(X(lx), Y(H) + 2, { portal: { to: 'wilds', spawn: 'start' } });

  b.apron(PAD);
  for (let i = 0; i <= 3; i++) for (const lx of [19, 20]) b.get(X(lx), Y(H) + i)!.walk = true;
  for (let i = 1; i <= 3; i++) b.get(X(20), Y(0) - i)!.walk = true;
  return b.finish({ name: 'Ampersand Bazaar', tagline: 'everything, & then some', bg: 0xffc7a8, vignette: 'rgba(170,60,90,0.3)', ambient: 0.66 });
}
