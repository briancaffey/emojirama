import { SceneBuilder, LegendFn } from '../builder';
import { Surf } from '../../engine/terrain';
import type { EntDef, SceneData } from '../types';
import { tweak } from '../builder';
import { owlTalk } from '../story';
import { C, tree, sprigs, lines, pick, coin, chest, lever, checker } from './common';

// Saltwhistle Cove — grass, then sand, then a lot of sea, and one small islet.
const PAD = 8;
const IW = 36, IH = 26;

export function cove(): SceneData {
  const W = IW + PAD * 2, H = IH + PAD * 2;
  const b = new SceneBuilder('cove', W, H, 3303);
  const X = (x: number) => x + PAD, Y = (y: number) => y + PAD;
  const P = (pts: [number, number][]) => pts.map(([x, y]) => [X(x), Y(y)] as [number, number]);

  const grass: LegendFn = (b, x, y) => b.ground(x, y, b.hills(x, y, 0.5, 0.3), b.shade(C.grass, x, y, 0.06));
  const sand: LegendFn = (b, x, y) => b.ground(x, y, Math.max(0, b.hills(x, y, 0.35, 0.1)), b.shade(C.sand, x, y, 0.04));
  const path: LegendFn = (b, x, y) => b.ground(x, y, b.get(x, y)?.h ?? 0, b.shade(C.path, x, y, 0.03));
  const plank: LegendFn = (b, x, y) => b.ground(x, y, 0.05, b.shade(C.wood, x, y, 0.03));
  const sea: LegendFn = (b, x, y) => {
    const deep = Math.min(1, Math.max(0, (x - PAD - 19) / 10));
    b.ground(x, y, -0.4 - deep * 0.25, b.shade(deep > 0.5 ? C.deep : C.sea, x, y, 0.03), false, Surf.Water);
  };

  // One rule for the whole coast, inside the map and out to forever: jungle, then dunes, then sea.
  const coast: LegendFn = (b, x, y) => {
    const lx = x - PAD, ly = y - PAD;
    const out = !b.inb(x, y);
    // a wobbly shoreline
    const shore = 19 + b.n(x, y, 0.09, 2) * 3 + Math.sin(ly * 0.35) * 1.5;
    const dune = 6 + b.n(x, y, 0.12, 4) * 2.5;
    if (lx > shore) {
      const off = lx - shore;
      // far out: sandbars and the odd palm islet break the horizon
      if (out && off > 5 && b.n(x, y, 0.11, 55, 2) > 0.58) {
        b.ground(x, y, 0.05 + Math.round(b.r(x, y, 20) * 2) / 4, b.shade(C.sand, x, y, 0.04), false);
        if (b.r(x, y, 21) < 0.22) b.put(tree(['🌴'])(x, y, b) as any);
        else if (b.r(x, y, 21) > 0.93) b.put({ e: pick(['🦀', '🐚', '🏝️', '🦩'], b.r(x, y, 22)), x, y, size: 0.6, ghost: true });
        return;
      }
      sea(b, x, y);
      if (off > 4 && (out || lx > 33)) {
        const r = b.r(x, y, 23);
        if (r < 0.006) b.put({ e: pick(['🐋', '🐬', '⛵', '🛟', '🐳', '🦈', '🚤', '🪼'], b.r(x, y, 24)), x, y, size: 0.9 + b.r(x, y, 25) * 0.9, ghost: true, bob: 0.9 });
        else if (r < 0.011) b.put({ e: '🪨', x, y, size: 0.8 + b.r(x, y, 25), ghost: true });
      }
    } else if (lx > dune) {
      sand(b, x, y);
      const r = b.r(x, y, 1);
      const inside = !out && ly > 0 && ly < IH - 1;
      if (!inside ? r < 0.5 : r < 0.045) b.put(tree(['🌴'])(x, y, b) as any);
      else if (r > 0.9) b.put({ e: pick(['🐚', '🐚', '⭐', '🪸', '🪨'], b.r(x, y, 6)), x, y, size: 0.36, ghost: true });
    } else {
      // the jungle thickens and climbs as it runs inland
      const inland = Math.max(0, dune - lx);
      const hh = Math.round((b.n(x, y, 0.085, 11) * (0.85 + Math.min(1.6, inland * 0.06)) + 0.3 + Math.min(1.5, inland * 0.05)) * 4) / 4;
      const deepJ = b.n(x, y, 0.05, 300, 2);
      if (out) b.ground(x, y, hh, b.shade(deepJ > 0.2 ? 0x24b072 : deepJ < -0.25 ? 0x8fdc3c : C.grassDark, x, y, 0.07));
      else grass(b, x, y);
      const inside = !out && lx > 0 && ly > 0 && ly < IH - 1;
      if (b.r(x, y, 1) < (inside ? 0.14 : 0.7)) b.put(tree(deepJ > 0.2 ? ['🌴', '🌳', '🎋', '🌴'] : ['🌴', '🌳', '🌴'])(x, y, b) as any);
      else {
        const sp = sprigs(['🌿', '🌺', '🌱', '🌸', '🦜'], 0.22)(x, y, b);
        if (sp) b.put(sp as any);
      }
    }
  };
  b.beyond(coast);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) coast(b, x, y);

  /** Something that grows back as you walk. */
  const regrow = (e: string, name: string, every: number, x: number, y: number, empty: string): EntDef => {
    const k = `regrow:cove:${x},${y}`;
    const ready = (g: { num(k: string): number; steps(): number }) => !g.num(k) || g.steps() - g.num(k) >= every;
    return {
      e, x, y, name, size: 0.75, bob: 1, key: k,
      mark: (g) => (ready(g) ? '✨' : null),
      talk: async (g, say) => {
        if (!ready(g)) return say(empty);
        g.give(e);
        g.setNum(k, g.steps());
      },
    };
  };
  const toSand: LegendFn = (b, x, y) => { b.clearAt(x, y); sand(b, x, y); };

  // the islet
  b.glade(X(30), Y(11), 3.2, sand);
  b.glade(X(31), Y(9), 1.6, sand);

  // road from the Hamlet down to the dock
  b.carve(P([[-4, 12], [8, 12]]), path);
  b.carve(P([[8, 12], [16, 12]]), (b, x, y) => { if (b.get(x, y)?.surf === Surf.Water) sand(b, x, y); else b.clearAt(x, y); });
  b.carve(P([[17, 12], [23, 12]]), plank);
  b.glade(X(12), Y(20), 1.8, sand);
  b.glade(X(10), Y(6), 1.8, sand);
  b.carve(P([[12, 12], [12, 20]]), (b, x, y) => { if (b.get(x, y)?.surf === Surf.Water) sand(b, x, y); else b.clearAt(x, y); });
  b.carve(P([[10, 12], [10, 6]]), (b, x, y) => { if (b.get(x, y)?.surf === Surf.Water) sand(b, x, y); else b.clearAt(x, y); });

  // ---- Lantern Head: sandstone terraces climbing to the lighthouse. The stair is round the back.
  {
    const st = 0xffc27a, st2 = 0xf7a35c;
    b.carve(P([[10, 6], [10, 2]]), toSand, 2);
    for (const [x, y] of [[10, 2], [10, 3], [11, 3], [10, 1], [11, 1]]) { toSand(b, X(x), Y(y)); b.level(X(x), Y(y), 0.25); }
    b.stairs(X(11), Y(2), 1, 0, 4, 0.25, 0.5, st);
    // the head itself: a stepped mound, each ring half a step lower, so it reads as built
    for (let y = 0; y <= 5; y++) for (let x = 13; x <= 20; x++) {
      const dx = Math.max(15 - x, x - 18, 0), dy = Math.max(1 - y, y - 3, 0);
      const ring = Math.max(dx, dy);
      if (ring > 2 || (y === 2 && x < 15)) continue;
      b.clearAt(X(x), Y(y));
      if (ring === 0) checker(st, 0xfff0c9, 2.25)(b, X(x), Y(y));
      else b.ground(X(x), Y(y), 2.25 - ring * 0.75, tweak(ring === 1 ? st2 : 0xe58a4a, (b.r(X(x), Y(y), 5) - 0.5) * 0.03), false);
    }
    b.put({ e: '🗼', x: X(18), y: Y(1), size: 2.6, name: 'Lantern Head Light', talk: async (g, say) => {
      await lines(say, 'light · house. From the gallery you can see the whole cove: the dock, the islet, the long blue nothing.',
        g.flag('cove_stones') ? 'South, the old causeway stands clear of the water, all the way to the wreck.' : 'South, off the beach: a wreck on a sandbar. And a line of dark squares under the water, leading to it…');
    } });
    b.put(lever('cove_stones', 'Tide Lever', 'Down the coast, the sea lets go of something.')(X(16), Y(3), b) as EntDef);
    b.put({
      e: '🍾', x: X(15), y: Y(1), size: 0.7, name: 'Message in a Bottle', key: 'bottle',
      when: (g) => !g.flag('cove_bottle'),
      talk: async (g, say) => {
        g.set('cove_bottle');
        await say('The note inside reads: “IF FOUND, PLEASE JOIN.” Wrapped in it: some coins, and half a joke about a seahorse.');
        g.earn(8);
      },
    });
    b.put(coin(2)(X(17), Y(3), b) as EntDef);
  }

  // ---- the wreck of the Run-On Sentence: in plain sight from the beach, out of reach until the tide lever
  {
    b.carve(P([[13, 20], [17, 20]]), toSand);
    for (let x = 18; x <= 21; x++) {
      b.clearAt(X(x), Y(20));
      b.set(X(x), Y(20), { h: -0.4, color: 0x2a6fd6, surf: Surf.Water, walk: false });
      b.lift(X(x), Y(20), 'cove_stones', 0.05, { color: x & 1 ? 0xc9b48f : 0xb39c78, walk: true, surf: Surf.Ground });
    }
    b.rect(X(22), Y(19), X(25), Y(21), (b, x, y) => b.ground(x, y, 0.1, b.shade(C.sandWet, x, y, 0.04)));
    b.put({ e: '⚓', x: X(25), y: Y(19), size: 1.2, name: 'Anchor', talk: async (_g, say) => say('An anchor. On it, scratched: “RUN-ON SENTENCE — she never knew when to stop”.') });
    b.put({ e: '🛶', x: X(25), y: Y(21), size: 1.5 });
    b.put(chest(['🎤', '🏺'], 18, { key: 'wreck', name: 'Sea Chest' })(X(24), Y(20), b) as EntDef);
    b.put({ e: '🏺', x: X(23), y: Y(19), item: true, size: 0.7, name: 'Old Pot' });
    b.put({ e: '🦭', x: X(23), y: Y(21), size: 0.9, name: 'Seal', talk: async (_g, say) => say('The seal claps. sea · l. It’s most of a word and it knows it.') });
  }

  // ---- things that grow back
  toSand(b, X(8), Y(5));
  b.put(regrow('🍋', 'Lemon Tree', 45, X(8), Y(5), 'Green ones only. Give it a walk’s worth of sun.'));
  toSand(b, X(16), Y(16));
  b.put(regrow('🐚', 'Shell Bed', 35, X(16), Y(16), 'Just wet sand. The tide will bring more.'));
  toSand(b, X(14), Y(18));
  b.put({ e: '🏺', x: X(14), y: Y(18), item: true, size: 0.7, name: 'Half-Buried Pot' });
  toSand(b, X(15), Y(13));
  b.put({ e: '🦜', x: X(15), y: Y(13), size: 0.8, name: 'Polly', talk: async (g, say) => {
    await say(g.has('🧨') ? 'RAWK! FIRE·CRACKER! Polly retires. Polly has seen everything.' : 'Polly wants a cracker. RAWK. Polly wants a FIRE·cracker. Polly has ambitions.');
  } });
  for (const [x, y, n] of [[4, 14, 1], [9, 16, 1], [14, 10, 1], [13, 22, 2], [20, 12, 1], [7, 9, 1], [11, 19, 1]] as const) {
    if (!b.solidAt(X(x), Y(y)) && b.get(X(x), Y(y))?.walk) b.put(coin(n)(X(x), Y(y), b) as EntDef);
  }

  // ---- beach life
  b.put({ e: '🦉', x: X(5), y: Y(10), name: 'Professor Hoo', size: 0.9, talk: owlTalk });
  b.clearAt(X(5), Y(10));
  b.put({ e: '🦉', x: X(5), y: Y(10), name: 'Professor Hoo', size: 0.9, talk: owlTalk });
  b.put({ e: '⛱️', x: X(10), y: Y(5), size: 1.5 });
  b.put({ e: '🦺', x: X(11), y: Y(6), item: true, size: 0.7, name: 'Safety Vest' });
  b.put({ e: '🍈', x: X(9), y: Y(7), item: true, size: 0.7, name: 'Melon' });
  b.put({ e: '🦀', x: X(14), y: Y(8), size: 0.65, wander: 3, hurt: 1, name: 'Crab' });
  b.put({ e: '🦀', x: X(13), y: Y(17), size: 0.65, wander: 3, hurt: 1, name: 'Crab' });
  b.put({ e: '🐢', x: X(15), y: Y(15), size: 0.7, wander: 2 });
  b.put({ e: '🏖️', x: X(15), y: Y(21), size: 1.2 });

  // ---- ❌ marks the spot
  b.put({
    key: 'xspot', e: '❌', x: X(12), y: Y(21), size: 0.75, name: 'An X in the Sand',
    when: (g) => !g.flag('dug'),
    mark: (g) => (g.has('⛏️') && g.flag('met_captain') ? '❗' : null),
    talk: async (g, say) => {
      if (g.has('⛏️')) {
        g.set('dug');
        g.celebrate();
        await say('You dig where the ❌ is. Under a foot of sand: a grinning skull and two crossed bones, perfectly flag-shaped.');
        g.give('☠️');
        return;
      }
      await say('A big ❌ scratched in the sand. It marks the spot. You’d need something to dig with.');
    },
  });

  // ---- the captain, the flag, the boat
  b.put({ e: '🏴', x: X(16), y: Y(11), size: 1.3, name: 'The Flag', look: (g) => (g.flag('pirate') ? '🏴‍☠️' : '🏴'), talk: async (g, say) => say(g.flag('pirate') ? 'The Jolly Roger snaps in the wind. flag + skull. Joined.' : 'A plain black flag. It looks embarrassed.') });
  b.put({
    e: '🧔', x: X(18), y: Y(11), name: 'Captain Marrow',
    mark: (g) => (!g.flag('met_captain') || (g.has('☠️') && !g.flag('pirate')) ? '❗' : null),
    talk: async (g, say) => {
      if (g.flag('pirate')) return say(g.flag('mermaid') ? 'Arr. She likes ye. She doesn’t like anybody.' : 'Hop aboard the boat at the end of the dock. I’ll row ye out to the islet. There’s a lady there who knows about water.');
      if (g.has('☠️')) {
        g.take('☠️');
        g.set('pirate');
        g.learn('pirateflag');
        g.celebrate();
        g.refresh();
        await lines(say,
          'ARRR! That’s it! Flag AND skull! A proper pirate flag — and I’m a proper pirate again, not a man with a beard and a boat!',
          'Ye’ve done me a turn. Hop in the boat, end of the dock. I’ll row ye to the islet.');
        return;
      }
      g.set('met_captain');
      await lines(say,
        'Ahoy. I’m a… I want to say… sailor? I’ve a boat. I’ve a flag. The flag’s got nothing on it and I can’t remember what I’m for.',
        'I buried something once, for safe keeping. ❌ marks the spot, south along the sand. If ye’ve aught to dig with.');
    },
  });
  b.put({
    key: 'boat', e: '⛵', x: X(24), y: Y(12), size: 1.6, name: 'The Marrowbone', bob: 0.5,
    talk: async (g, say) => {
      if (g.flag('pirate')) return g.travel('cove', 'islet');
      await say('A tidy little boat. Captain Marrow won’t sail her under a blank flag.');
    },
  });
  b.set(X(24), Y(12), { h: -0.3, color: C.sea, surf: Surf.Water, walk: false });

  // ---- the islet
  b.set(X(27), Y(11), { h: -0.3, color: C.sea, surf: Surf.Water, walk: false });
  b.put({ key: 'boat-back', e: '⛵', x: X(27), y: Y(11), size: 1.6, name: 'Back to the Dock', bob: 0.5, portal: { to: 'cove', spawn: 'dock' } });
  b.put({ e: '🌴', x: X(31), y: Y(13), size: 1.7, sway: 1 });
  b.put({ e: '🐚', x: X(29), y: Y(13), item: true, size: 0.7, name: 'Shell' });
  b.put({ key: 'spring', e: '💧', x: X(32), y: Y(11), item: true, endless: true, size: 0.7, name: 'The Spring', when: (g) => g.flag('mermaid') });
  b.put({
    e: '🧜', x: X(31), y: Y(9), name: 'Marina', size: 1.1,
    mark: (g) => (!g.flag('mermaid') ? '❗' : null),
    talk: async (g, say, me) => {
      if (g.flag('mermaid')) return say('Take as many drops as you need. The spring doesn’t run dry. Neither do I.');
      if (!g.flag('met_mermaid')) {
        g.set('met_mermaid');
        await lines(say,
          'A mender, on my islet. The sea told me about you. It tells me everything; it can’t keep a secret, it’s all surface.',
          'I’ll give you a drop that never dries. But I only give to people who can hear words inside pictures. Three riddles.');
      }
      const ask = async (q: string, opts: string[], right: number) => {
        for (;;) {
          const a = await g.choose(me, q, opts);
          if (a === right) return;
          await say('No. Don’t think. Just say the pictures out loud, one after the other.');
        }
      };
      await ask('⭐ + 🐟 — what am I?', ['A wish', 'A starfish', 'Sushi'], 1);
      await ask('🌊 + 🐴 — what am I?', ['A seahorse', 'A wet pony', 'A wave rider'], 0);
      await ask('🍯 + 🌙 — what am I?', ['A midnight snack', 'A sticky night', 'A honeymoon'], 2);
      g.set('mermaid');
      g.celebrate();
      g.refresh();
      await say('Starfish. Seahorse. Honeymoon. You hear them. The spring behind me is yours — take a drop, and find it a cloud.');
    },
  });

  b.spawn('start', X(1), Y(12));
  b.spawn('fromHamlet', X(1), Y(12));
  b.spawn('dock', X(22), Y(12));
  b.spawn('islet', X(28), Y(11));
  b.trigger(X(0), Y(12), { portal: { to: 'hamlet', spawn: 'fromCove' } });
  b.apron(PAD, 3.2);
  return b.finish({ name: 'Saltwhistle Cove', tagline: 'the sea can’t keep a secret', bg: 0x5fdcec, vignette: 'rgba(0,90,150,0.35)', ambient: 0.66 });
}
