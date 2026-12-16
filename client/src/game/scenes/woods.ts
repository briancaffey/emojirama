import { SceneBuilder, LegendFn } from '../builder';
import type { SceneData } from '../types';
import { owlTalk } from '../story';
import { C, tree, sprigs, lines, coin, chest, lever } from './common';
import { tweak } from '../builder';
import { Surf } from '../../engine/terrain';

// Whispering Woods — outer woods to the east, a wall of old trees, and the
// deep woods beyond, where the elf only admits things with wings.
const PAD = 8;
const IW = 34, IH = 26;
const TREES = ['🌲', '🌲', '🌳', '🌲', '🌳'];
const SPRIGS = ['🍄', '🌿', '🌱', '☘️', '🍂', '🌿'];

export function woods(): SceneData {
  const W = IW + PAD * 2, H = IH + PAD * 2;
  const b = new SceneBuilder('woods', W, H, 4411);
  const X = (x: number) => x + PAD, Y = (y: number) => y + PAD;
  const P = (pts: [number, number][]) => pts.map(([x, y]) => [X(x), Y(y)] as [number, number]);

  const floor: LegendFn = (b, x, y) => b.ground(x, y, b.hills(x, y, 0.7), b.shade(C.moss, x, y, 0.07));
  // paths are laid in stepping stones: every few tiles a paler slab
  const path: LegendFn = (b, x, y) => b.ground(x, y, b.hills(x, y, 0.7), (x * 3 + y * 2) % 5 === 0 ? tweak(0xd9a550, 0.1, -0.08) : b.shade(0xd9a550, x, y, 0.04));
  const glade: LegendFn = (b, x, y) => {
    b.ground(x, y, b.hills(x, y, 0.7), b.shade(0x58cf52, x, y, 0.06));
    const s = sprigs(SPRIGS, 0.3)(x, y, b);
    if (s) b.put(s as any);
  };
  const ash: LegendFn = (b, x, y) => b.ground(x, y, b.hills(x, y, 0.7), b.shade(0x8a8496, x, y, 0.05));

  // ---- past the map the wood gets older and odder, depending on the weather of the noise
  const deepwood: LegendFn = (b, x, y) => {
    const far = Math.max(0, -x, -y, x - W, y - H) / 12;
    const kind = b.n(x, y, 0.05, 300, 2), odd = b.n(x, y, 0.07, 700, 2);
    const h = Math.round((b.n(x, y, 0.085, 11) * 1.7 * (0.7 + far * 0.9) + far * 0.6) * 4) / 4;
    const r = b.r(x, y, 1);
    if (odd > 0.5) return b.ground(x, y, h - 0.6, b.shade(0x1d8fd0, x, y, 0.04), false, Surf.Water); // black-water ponds
    if (odd < -0.52) {
      // a clearing that glows for no reason anyone will admit to
      b.ground(x, y, h, b.shade(0x4ff0c0, x, y, 0.05), false, Surf.Glow);
      if (r < 0.14) b.put({ e: r < 0.07 ? '✨' : '🧚', x, y, size: 0.45, ghost: true, bob: 1.4 });
      return;
    }
    if (kind > 0.3) {
      // the toadstool groves
      b.ground(x, y, h, b.shade(0x7b4fd0, x, y, 0.07), false);
      if (r < 0.5) b.put({ e: '🍄', x, y, size: 1.1 + b.r(x, y, 4) * 1.1, sway: 0.6 });
      else if (r < 0.6) b.put({ e: '🐌', x, y, size: 0.4, ghost: true });
    } else if (kind < -0.3) {
      b.ground(x, y, h, b.shade(0x8fd43a, x, y, 0.07), false);
      if (r < 0.72) b.put(tree(['🎋', '🎋', '🎍', '🌴'], 1.1)(x, y, b) as any);
    } else {
      b.ground(x, y, h, b.shade(far > 0.4 ? 0x147a5a : 0x1f8f58, x, y, 0.07), false);
      if (r < 0.78) b.put(tree(['🌲', '🌲', '🌲', '🌳'], 1.1 + far * 0.25)(x, y, b) as any);
      else if (r < 0.83) b.put({ e: ['🍄', '🪨', '🍂', '🌿'][Math.floor(b.r(x, y, 8) * 4)], x, y, size: 0.45, ghost: true });
    }
  };
  b.beyond(deepwood);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const lx = x - PAD, ly = y - PAD;
      const inside = lx > 0 && ly > 0 && lx < IW - 1 && ly < IH - 1;
      if (!inside && (lx < -2 || ly < -2 || lx > IW + 1 || ly > IH + 1)) {
        deepwood(b, x, y);
        continue;
      }
      floor(b, x, y);
      const density = !inside ? 0.8 : lx < 14 ? 0.3 : 0.22;
      const wall = lx >= 14 && lx <= 16;
      if (wall || b.r(x, y, 1) < density + b.n(x, y, 0.2, 5) * 0.15) b.put(tree(TREES, wall ? 1.15 : 1)(x, y, b) as any);
      else {
        const s = sprigs(SPRIGS, 0.24)(x, y, b);
        if (s) b.put(s as any);
      }
    }
  }

  // the road in, and the single-file gap through the old trees
  b.carve(P([[37, 12], [28, 12], [28, 8], [20, 8], [20, 11], [17, 11]]), path);
  b.carve(P([[17, 11], [13, 11]]), path);
  b.carve(P([[13, 11], [8, 11], [8, 17], [4, 17], [4, 20]]), path);
  b.carve(P([[8, 11], [8, 4], [5, 4]]), path);
  b.carve(P([[8, 13], [6, 13]]), path);
  b.carve(P([[20, 11], [22, 11], [22, 14]]), path);
  b.carve(P([[28, 12], [28, 17], [25, 17]]), path);
  b.glade(X(25), Y(7), 2, glade);
  b.glade(X(22), Y(15), 1.5, glade);
  b.glade(X(25), Y(18), 2, glade);
  b.glade(X(27), Y(4), 2.2, glade);
  b.carve(P([[27, 6], [27, 8]]), path);
  b.glade(X(4), Y(3), 2, glade);
  b.glade(X(4), Y(13), 3, glade);
  b.glade(X(4), Y(21), 2.4, ash);
  b.glade(X(10), Y(21), 1.6, glade);
  b.carve(P([[5, 21], [10, 21]]), path);
  // seal the wall either side of the gap
  for (let x = 13; x <= 17; x++) for (const y of [10, 12]) if (!b.solidAt(X(x), Y(y)) && x >= 14 && x <= 16) b.put(tree(TREES, 1.15)(X(x), Y(y), b) as any);

  // the fairy ring glows underfoot
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
    const t = b.get(X(4) + x, Y(13) + y);
    if (t) { t.color = tweak(0x4ff0c0, (x + y) & 1 ? 0.04 : -0.03); t.surf = Surf.Glow; }
  }

  // ---- the Crow's Rest: a stone table you can see from the road, climbed only from the far side
  {
    const fx = X(31), fy = Y(24);
    b.carve(P([[25, 20], [25, 24], [31, 24]]), path);
    const hb = b.get(fx, fy)!.h;
    b.rect(X(30), Y(19), X(32), Y(21), (b, x, y) => b.ground(x, y, hb + 2, (x + y) & 1 ? 0xaeb8e6 : 0xcfd6f7));
    b.stairs(X(32), Y(24), 0, -1, 3, hb, 0.5, 0xaeb8e6); // (32,24) (32,23) (32,22)
    b.put(chest(['🪵', '🍄', '🦴'], 20, { key: 'crows-rest' })(X(31), Y(20), b) as any);
    b.put({ e: '🐦‍⬛', x: X(30), y: Y(19), size: 0.7, name: 'A Crow', talk: async (_g, say) => say('“Caw.” (bird + black. A true join, and it knows it. It will not be taking questions.)') });
    // nothing but trees on the road side, so the only way is round
    for (const [x, y] of [[29, 19], [29, 20], [29, 21], [30, 18], [31, 18], [32, 18], [30, 22], [31, 22], [31, 23]]) {
      b.clearAt(X(x), Y(y));
      b.put(tree(TREES, 1.1)(X(x), Y(y), b) as any);
    }
  }

  // ---- the Honey Ledge, deep woods: a lever wakes two toadstool steps
  {
    const hb = b.get(X(11), Y(20))!.h;
    b.rect(X(11), Y(16), X(12), Y(17), (b, x, y) => b.ground(x, y, hb + 1.5, (x + y) & 1 ? 0xffc93c : 0xf2a51e));
    for (const [i, y] of [[0, 19], [1, 18]]) {
      b.clearAt(X(11), Y(y));
      b.ground(X(11), Y(y), hb, i ? 0xff5d73 : 0xe8394d);
      b.lift(X(11), Y(y), 'woods_ledge', hb + 0.5 * (i + 1));
    }
    for (const [x, y] of [[10, 16], [10, 17], [13, 16], [13, 17], [11, 15], [12, 15], [12, 18], [10, 18], [12, 19], [10, 19]]) {
      b.clearAt(X(x), Y(y));
      b.put(tree(['🌳', '🌲'], 1.15)(X(x), Y(y), b) as any);
    }
    b.put({ e: '🍯', x: X(11), y: Y(16), item: true, endless: true, size: 0.8, name: 'Honey Tree' });
    b.put(chest(['🌰', '🍇', '🥠'], 15, { key: 'honey-ledge' })(X(12), Y(16), b) as any);
    b.put({ e: '🐝', x: X(12), y: Y(17), size: 0.4, ghost: true, bob: 2 });
    b.carve(P([[8, 13], [10, 13]]), path);
    b.clearAt(X(11), Y(13));
    b.put(lever('woods_ledge', 'Knotted Root', 'Somewhere south, two toadstools stand up.')(X(11), Y(13), b) as any);
  }

  // ---- things that grow back
  const forage = (e: string, name: string, x: number, y: number, size = 0.7) => {
    b.clearAt(X(x), Y(y));
    b.put({ e, x: X(x), y: Y(y), item: true, endless: true, size, name });
  };
  forage('🍄', 'Mushroom Patch', 24, 6);
  forage('🌰', 'Chestnut Tree', 28, 5);
  forage('🪵', 'Woodpile', 23, 15);
  forage('🍇', 'Bramble', 5, 2);
  for (const [x, y, n] of [[26, 9, 1], [21, 16, 1], [27, 19, 2], [6, 15, 1], [5, 23, 1], [9, 22, 1], [26, 2, 1]] as const) {
    b.clearAt(X(x), Y(y));
    b.put(coin(n)(X(x), Y(y), b) as any);
  }

  // ---- new neighbours
  b.clearAt(X(29), Y(15));
  b.put({
    e: '🦡', x: X(29), y: Y(15), name: 'Brock', size: 0.8,
    talk: async (g, say) => {
      if (g.has('🍯')) return say('That’s HONEY. Keep it away from me. If we touch I become a honey·badger and I stop caring about ANYTHING.');
      await say('Badger. Just badger. There’s a first half that goes with me, and it’s sticky, and it’s up a ledge in the deep woods, and that is where it can stay.');
    },
  });
  b.clearAt(X(9), Y(16));
  b.put({
    e: '🐌', x: X(9), y: Y(16), name: 'Post', size: 0.6,
    mark: (g) => (g.flag('snail_mail') ? null : '❗'),
    talk: async (g, say) => {
      if (g.flag('snail_mail')) return say('Snail·mail. People laugh. But has a snail ever lost a letter? No. We simply haven’t arrived yet.');
      g.set('snail_mail');
      await say('Delivery for… “whoever is passing.” That’s you. It was posted four years ago, so it may have gone a bit philosophical.');
      g.give('🥠');
    },
  });
  b.put({ e: '🦝', x: X(21), y: Y(15), size: 0.7, wander: 2 });

  // ---- outer woods
  b.put({ e: '🦉', x: X(25), y: Y(6), name: 'Professor Hoo', size: 0.9, talk: owlTalk });
  b.put({ e: '⚽', x: X(22), y: Y(15), item: true, size: 0.7, name: 'Ball' });
  b.put({ e: '🍎', x: X(24), y: Y(18), item: true, size: 0.7, name: 'Apple' });
  b.put({ e: '🍎', x: X(26), y: Y(19), item: true, size: 0.7, name: 'Apple' });
  b.put({ e: '🦊', x: X(26), y: Y(17), size: 0.8, wander: 2, name: 'Fox', talk: async (_g, say) => say('The fox looks at you as if you’re the one who’s out of place. (You are.)') });
  b.put({ e: '🦌', x: X(27), y: Y(4), size: 1.1, wander: 2 });
  b.put({ e: '🐿️', x: X(26), y: Y(3), size: 0.6, wander: 2 });
  b.put({ e: '🪧', x: X(19), y: Y(10), size: 0.85, name: 'Signpost', talk: async (_g, say) => say('DEEP WOODS. Winged things only. — E.') });

  // ---- the elf
  const elfTalk = async (g: any, say: any) => {
    if (g.flag('elf_pass')) return say('Go softly in there. The fairies are jumpy, and there’s a bird who’s had a hard time.');
    if (g.has('🦋')) {
      await say('Is that… a butterfly? You’re carrying WINGS? Oh, let it go, let it go —');
      g.take('🦋');
      g.set('elf_pass');
      g.celebrate();
      await lines(say,
        'There. Look at it. butter · fly. Silliest word in the forest, and the prettiest.',
        'You may pass. Anyone who mends a word that foolish is welcome in the deep woods.');
      return;
    }
    await lines(say,
      'Stop there, flat-foot. I’m Elowen. Beyond me are the deep woods, and the deep woods are for things with wings.',
      'Bring me wings — any wings — and we’ll talk. I hear Barley’s butter is good this year. I hear the flies think so too.');
  };
  b.put({ key: 'elf-gate', e: '🧝', x: X(14), y: Y(11), name: 'Elowen', when: (g) => !g.flag('elf_pass'), mark: (g) => (g.has('🦋') ? '❗' : null), talk: elfTalk });
  b.clearAt(X(18), Y(10));
  b.put({ key: 'elf-aside', e: '🧝', x: X(18), y: Y(10), name: 'Elowen', when: (g) => g.flag('elf_pass'), talk: elfTalk });
  b.put({ key: 'butterfly', e: '🦋', x: X(12), y: Y(10), size: 0.6, ghost: true, bob: 1.6, when: (g) => g.flag('elf_pass') });

  // ---- deep woods
  b.put({
    e: '🐒', x: X(4), y: Y(3), name: 'A Monkey', size: 0.95,
    mark: (g) => (g.has('🍌') && !g.flag('monkey') ? '❗' : null),
    talk: async (g, say) => {
      if (g.flag('monkey')) return say('Ook. (It is very busy with the banana. You no longer exist.)');
      if (g.has('🍌')) {
        g.take('🍌');
        g.set('monkey');
        g.celebrate();
        await say('The monkey’s eyes go wide. The key hits the grass before you’ve even finished holding out the banana.');
        g.give('🔑');
        return;
      }
      await say('Ook. (It dangles a heavy gold key from one toe and looks, pointedly, at your bag. Mon·key. Of course it has the key.)');
    },
  });
  // fairy ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.put({ e: '🍄', x: X(4) + Math.round(Math.cos(a) * 2), y: Y(13) + Math.round(Math.sin(a) * 2), size: 0.55, ghost: true });
  }
  b.clearAt(X(4), Y(13));
  b.put({
    e: '🧚', x: X(4), y: Y(13), name: 'Tansy', size: 0.85, bob: 0.8,
    talk: async (g, say) => {
      if (!g.flag('met_fairy')) {
        g.set('met_fairy');
        await lines(say,
          'A walker! In the ring! Don’t worry, it only steals a little of your time.',
          'You look frayed. Hold still.');
        g.heal(99);
      }
      if (g.flag('phoenix') && !g.flag('fairy_star')) {
        g.set('fairy_star');
        await say('You gave the bird her fire back. The whole wood felt it. Here — this fell out of the sky when she went up.');
        g.give('⭐');
        return;
      }
      await say(g.flag('phoenix') ? 'Come back whenever you’re frayed. The ring keeps you whole.' : 'South of here, in the ashes, there’s a little grey bird. She says she used to burn. I believe her.');
      if (g.flag('met_fairy')) g.heal(99);
    },
  });
  b.put({ e: '🪵', x: X(3), y: Y(22), size: 0.8 });
  b.put({ e: '🪵', x: X(6), y: Y(20), size: 0.7, ghost: true });
  b.put({
    e: '🐦', x: X(4), y: Y(21), name: 'A Grey Bird', size: 0.8,
    look: (g) => (g.flag('phoenix') ? '🐦‍🔥' : '🐦'),
    mark: (g) => (g.has('🔥') && !g.flag('phoenix') ? '❗' : null),
    talk: async (g, say) => {
      if (g.flag('phoenix')) return say('I can see the whole board from up there. It’s so small. It’s so GOOD.');
      if (g.has('🔥')) {
        await say('Is that… warm? Is that for me? Oh. Oh, I remember this. Stand back —');
        g.take('🔥');
        g.set('phoenix');
        g.learn('phoenix');
        g.celebrate();
        g.refresh();
        await g.say({ e: '🐦‍🔥', name: 'The Phoenix' }, 'BIRD. FIRE. Bird AND fire! That’s all I ever was — two small things, holding on!');
        await g.say({ e: '🐦‍🔥', name: 'The Phoenix' }, 'I went straight up just now. Couldn’t help it. I came back down with this caught in my feathers.');
        g.give('☁️');
        g.give('🪶');
        return;
      }
      await lines(say,
        'Cheep.',
        '…I used to burn, you know. I’d go up in flames and come back new. Now I’m just a bird, sitting in somebody’s ashes. I think they might be mine.');
    },
  });
  b.put({ e: '🌲', x: X(10), y: Y(21), item: true, size: 0.7, name: 'Pine Sprig' });
  b.put({ e: '🕷️', x: X(8), y: Y(8), size: 0.6, wander: 2, hurt: 1, name: 'Spider' });
  b.put({ e: '🕷️', x: X(6), y: Y(17), size: 0.6, wander: 2, hurt: 1, name: 'Spider' });
  b.put({ e: '🦔', x: X(10), y: Y(14), size: 0.6, wander: 2 });

  b.spawn('start', X(32), Y(12));
  b.spawn('fromHamlet', X(32), Y(12));
  b.trigger(X(33), Y(12), { portal: { to: 'hamlet', spawn: 'fromWoods' } });
  b.apron(PAD);
  return b.finish({ name: 'Whispering Woods', tagline: 'the trees are talking about you', bg: 0x0f6a5c, vignette: 'rgba(0,30,40,0.6)', ambient: 0.56 });
}
