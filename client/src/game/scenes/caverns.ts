import { SceneBuilder, LegendFn } from '../builder';
import { Surf } from '../../engine/terrain';
import type { EntDef, SceneData } from '../types';
import { tweak } from '../builder';
import { C, lines, pick, coin, chest, lever, rings } from './common';

// Glimmer Caverns — solid rock, with rooms and tunnels carved out of it.
const PAD = 5;
const IW = 34, IH = 24;

export function caverns(): SceneData {
  const W = IW + PAD * 2, H = IH + PAD * 2;
  const b = new SceneBuilder('caverns', W, H, 7707);
  const X = (x: number) => x + PAD, Y = (y: number) => y + PAD;
  const P = (pts: [number, number][]) => pts.map(([x, y]) => [X(x), Y(y)] as [number, number]);

  const rock: LegendFn = (b, x, y) =>
    b.ground(x, y, 0.9 + Math.round((b.n(x, y, 0.3, 3) * 0.5 + 0.5) * 3) / 4, b.shade(C.caveWall, x, y, 0.06), false);
  const floor: LegendFn = (b, x, y) => {
    b.ground(x, y, Math.round(b.n(x, y, 0.12, 8) * 2) / 4, b.shade(C.cave, x, y, 0.06));
    if (b.r(x, y, 9) < 0.09) b.put({ e: pick(['🪨', '🍄', '🦴', '🕸️'], b.r(x, y, 10)), x, y, size: 0.4, ghost: true });
  };
  const crystal: LegendFn = (b, x, y) => b.ground(x, y, Math.round(b.n(x, y, 0.12, 8) * 2) / 4, b.shade(C.crystal, x, y, 0.08), true, Surf.Glow);
  const ice: LegendFn = (b, x, y) => b.ground(x, y, Math.round(b.n(x, y, 0.12, 8) * 2) / 4, b.shade(C.ice, x, y, 0.04), true, Surf.Glow);
  const lava: LegendFn = (b, x, y) => b.ground(x, y, -0.35, b.shade(C.lava, x, y, 0.05), false, Surf.Lava);
  const plank: LegendFn = (b, x, y) => b.ground(x, y, 0, b.shade(C.wood, x, y, 0.03));

  // The mountain itself: rock forever, shot through with crystal veins, lava seams,
  // pockets of glowing fungus, and (further out) organ-pipe rows of stalagmites.
  const massif: LegendFn = (b, x, y) => {
    const far = Math.max(0, Math.max(-x, -y, x - W + 1, y - H + 1));
    const vein = Math.abs(b.n(x, y, 0.07, 41, 2));
    const seam = Math.abs(b.n(x, y, 0.05, 97, 2));
    const fung = b.n(x, y, 0.09, 150, 2);
    let h = 0.9 + Math.round((b.n(x, y, 0.3, 3) * 0.5 + 0.5) * 3) / 4;
    if (far > 0) {
      h += Math.min(1.6, far * 0.09);
      // stalagmite towers on a staggered lattice, tallest in the middle of each cluster
      const lx = ((x % 6) + 6) % 6, ly = (((y + (Math.floor(x / 6) & 1) * 2) % 5) + 5) % 5;
      if (lx < 2 && ly < 2 && b.r(Math.floor(x / 6), Math.floor(y / 5), 60) < 0.7) h += 1 + (lx + ly === 0 ? 1.25 : 0.5) + Math.round(b.r(x, y, 61) * 2) / 2;
    }
    if (seam < 0.035 && far > 1) return b.ground(x, y, -0.35, b.shade(C.lava, x, y, 0.05), false, Surf.Lava);
    if (vein < (far > 0 ? 0.03 : 0.016)) return b.ground(x, y, h + (far > 0 ? 0.25 : 0), b.shade(vein < 0.012 ? 0x8cfff0 : C.crystal, x, y, 0.08), false, Surf.Glow);
    if (fung > 0.5) {
      b.ground(x, y, h - 0.5, b.shade(0x3bd18f, x, y, 0.08), false, Surf.Glow);
      if (b.r(x, y, 62) < 0.3) b.put({ e: pick(['🍄', '🍄', '🪸', '🌿'], b.r(x, y, 63)), x, y, size: 0.6 + b.r(x, y, 64) * 0.9, ghost: true, sway: 1 });
      return;
    }
    b.ground(x, y, h, b.shade(tweak(C.caveWall, 0, 0.04, b.n(x, y, 0.03, 71, 1) * 0.04), x, y, 0.06), false);
    if (far > 0 && b.r(x, y, 65) < 0.025) b.put({ e: pick(['💎', '🪨', '🦇', '🕸️'], b.r(x, y, 66)), x, y, size: 0.5, ghost: true, bob: 0.6 });
  };
  b.beyond(massif);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) massif(b, x, y);
  void rock;

  /** Something that grows back as you walk. */
  const regrow = (e: string, name: string, every: number, x: number, y: number, empty: string): EntDef => {
    const k = `regrow:caverns:${x},${y}`;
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

  // tunnels
  b.carve(P([[3, 20], [10, 20], [10, 14], [16, 14], [20, 14]]), floor, 2);
  b.carve(P([[10, 14], [10, 5], [6, 5]]), floor, 2);
  b.carve(P([[20, 14], [20, 9]]), floor, 2);
  b.carve(P([[27, 9], [27, 5]]), floor, 2);
  // rooms
  b.glade(X(4), Y(20), 2, floor);
  b.glade(X(11), Y(14), 3, crystal);
  b.glade(X(6), Y(5), 3, ice);
  b.glade(X(28), Y(5), 3.4, floor);
  // the lava lake and the troll's bridge across its arm
  b.glade(X(23), Y(17), 3.6, lava);
  for (let y = 7; y <= 12; y++) for (let x = 22; x <= 25; x++) { b.clearAt(X(x), Y(y)); lava(b, X(x), Y(y)); }
  b.glade(X(20), Y(14), 1.6, floor);
  b.carve(P([[20, 9], [21, 9]]), floor, 2);
  b.carve(P([[22, 9], [25, 9]]), plank);
  b.carve(P([[26, 9], [27, 9]]), floor, 2);

  // ---- the frost shrine: a raised dais off the north tunnel, up two steps
  const stone = 0xb7a6ff, stoneDk = 0x8d78e6;
  for (const [x, y] of [[10, 9], [11, 9], [10, 10], [11, 10]]) b.level(X(x), Y(y), 0);
  b.stairs(X(12), Y(9), 1, 0, 2, 0, 0.5, stone);
  b.rect(X(14), Y(8), X(16), Y(10), rings(X(15), Y(9), [0xdff6ff, 0x7fd9ff], 1));
  b.put(regrow('❄️', 'Everfrost', 60, X(16), Y(8), 'A bare twig of frost. It’s growing a new flake, one arm at a time. Walk a while.'));
  b.put({ e: '🧊', x: X(16), y: Y(10), item: true, endless: true, size: 0.7, name: 'Ice Block' });
  b.put({ e: '⛄', x: X(15), y: Y(8), size: 0.9, name: 'Mr. Thaw', talk: async (g, say) => {
    await lines(say,
      'Snow. Man. Two words, one of me. I was joined by a child with mittens and nobody’s ever had to redo it.',
      g.flag('bear') ? 'You did the bear! I heard the “floomp” from here. Lovely work.' : 'The bear next door needs what I’m made of. Just one flake. I can spare it — I’m mostly flake.');
  } });

  // ---- down: a stair out of the crystal hall into the Chime Grotto
  for (const [x, y] of [[12, 16], [12, 17], [11, 17]]) b.level(X(x), Y(y), 0);
  b.stairs(X(12), Y(18), 0, 1, 2, 0, -0.5, stoneDk);
  b.rect(X(12), Y(20), X(17), Y(23), rings(X(15), Y(21), [0x3ee6d0, 0x2aa7ff, 0x9a6bff], -1.5));
  for (let y = 20; y <= 23; y++) for (let x = 12; x <= 17; x++) b.get(X(x), Y(y))!.surf = Surf.Glow;
  b.put(regrow('🔔', 'Bell Stalactite', 50, X(17), Y(20), 'The stalactite drips. In a while the drip will have hardened into another bell.'));
  b.put(regrow('⚙️', 'Clockwork Seam', 50, X(13), Y(23), 'The seam ticks. A new gear is working its way out of the rock.'));
  b.put(lever('cav_stones', 'Brass Lever', 'Far off, something hisses up out of the lava.')(X(17), Y(23), b) as EntDef);
  b.put({ e: '🛏️', x: X(13), y: Y(20), size: 1.1, name: 'A Bed', talk: async (_g, say) => say('A bed, carved from the living stone. It is occupied, in a sense, by the floor.') });
  b.put({ e: '🪨', x: X(14), y: Y(20), size: 0.9, name: 'Bedrock', talk: async (g, say) => {
    if (!g.flag('met_bedrock')) {
      g.set('met_bedrock');
      await lines(say, 'Shh. I’m bed·rock. I’m both halves already and I’m EXHAUSTED.', 'Everything up there is built on me. Nobody sends a card.');
    }
    await say(g.flag('cav_stones') ? 'You pulled it. Good. The toolbox on the lava has been taunting me for years.' : 'That lever in the corner lifts the old stepping stones in the lava lake. I’d do it myself but I’m load-bearing.');
  } });
  b.put({ e: '🦎', x: X(15), y: Y(22), size: 0.6, wander: 2, name: 'Newt', talk: async (_g, say) => say('The newt regards you. It is, it feels, perfectly new.') });

  // ---- the toolbox on the lava: stepping stones sleep under the surface until the lever wakes them
  b.level(X(20), Y(15), 0);
  for (const [x, y] of [[20, 16], [20, 17], [21, 17], [22, 17]]) {
    lava(b, X(x), Y(y));
    b.lift(X(x), Y(y), 'cav_stones', 0.1, { color: 0x6d5fa8, walk: true, surf: Surf.Ground });
  }
  b.ground(X(23), Y(17), 0.25, 0x6d5fa8);
  b.ground(X(23), Y(18), 0.1, 0x7c6dba);
  b.put(chest(['🔧', '🥠'], 15, { key: 'lava', name: 'Toolbox' })(X(23), Y(17), b) as EntDef);

  for (const [x, y, n] of [[7, 21, 1], [10, 11, 1], [17, 15, 1], [27, 7, 2], [4, 6, 1], [15, 21, 3], [26, 10, 1], [20, 12, 2]] as const) {
    if (!b.solidAt(X(x), Y(y)) && b.get(X(x), Y(y))?.walk) b.put(coin(n)(X(x), Y(y), b) as EntDef);
  }

  // ---- entrance
  b.put({ e: '🪜', x: X(3), y: Y(19), size: 1.3, name: 'Hello Hamlet', portal: { to: 'hamlet', spawn: 'fromCave' } });
  b.put({ e: '🔦', x: X(5), y: Y(22), size: 0.6, ghost: true });

  // ---- crystal hall
  b.put({ e: '💎', x: X(9), y: Y(12), item: true, size: 0.7, name: 'Gem' });
  b.put({ e: '💎', x: X(13), y: Y(16), item: true, size: 0.7, name: 'Gem' });
  b.put({ e: '🔮', x: X(13), y: Y(12), size: 0.5, ghost: true, bob: 1 });
  b.put({ e: '🦇', x: X(10), y: Y(17), size: 0.7, wander: 2, hurt: 1, name: 'Bat', bob: 1.4 });
  b.put({ e: '🦇', x: X(16), y: Y(14), size: 0.7, wander: 2, hurt: 1, name: 'Bat', bob: 1.4 });
  b.put({ e: '🦇', x: X(11), y: Y(9), size: 0.7, wander: 2, hurt: 1, name: 'Bat', bob: 1.4 });

  // ---- ice grotto
  b.put({ e: '🧊', x: X(8), y: Y(4), item: true, size: 0.7, name: 'Ice' });
  b.put({ e: '❄️', x: X(4), y: Y(3), item: true, size: 0.7, name: 'Snowflake' });
  b.put({
    e: '🐻', x: X(5), y: Y(6), name: 'A Shivering Bear', size: 1.2,
    look: (g) => (g.flag('bear') ? '🐻‍❄️' : '🐻'),
    talk: async (g, say) => {
      if (g.flag('bear')) return say('The polar bear sits in the ice like it’s a warm bath. She gives you a slow, enormous nod.');
      if (g.has('❄️')) {
        g.take('❄️');
        g.set('bear');
        g.learn('polarbear');
        g.celebrate();
        g.refresh();
        await say('You hold up the snowflake. The bear breathes in — and goes white from nose to tail. bear + snowflake. Joined.');
        g.addHeart();
        return;
      }
      await say('A brown bear, shivering in an ice cave, looking deeply confused about why she came here. She’s missing something cold.');
    },
  });

  // ---- lava shore
  b.put({ e: '🔥', x: X(21), y: Y(15), item: true, endless: true, size: 0.75, name: 'Ember' });
  b.put({ e: '🪧', x: X(19), y: Y(13), size: 0.8, name: 'Scratched Sign', talk: async (_g, say) => say('TROLL BRIDGE AHEAD. Toll: 1 shiny. No exceptions. No riddles either, I’m not that kind of troll.') });

  // ---- the troll toll
  b.put({
    key: 'troll', e: '🧌', x: X(22), y: Y(9), name: 'Tolliver', size: 1.15,
    when: (g) => !g.flag('toll'),
    mark: (g) => (g.has('💎') ? '❗' : null),
    talk: async (g, say) => {
      if (g.has('💎')) {
        g.take('💎');
        g.set('toll');
        g.celebrate();
        await say('Ooh. Shiny. Toll’s paid. I’ll be honest, I only took this job for the rhyme. Troll. Toll. Lovely.');
        return;
      }
      await say('Troll bridge. Troll toll. One shiny, please. There’s shinies in the blue room, back the way you came.');
    },
  });
  b.put({ key: 'troll-aside', e: '🧌', x: X(21), y: Y(10), name: 'Tolliver', size: 1.15, when: (g) => g.flag('toll'), talk: async (_g, say) => say('Troll. Toll. Stroll. Go on, have a stroll.') });

  // ---- the ogre's hall
  b.put({ e: '🍖', x: X(30), y: Y(4), size: 0.5, ghost: true });
  b.put({ e: '🦴', x: X(26), y: Y(3), size: 0.5, ghost: true });
  b.put({ e: '👑', x: X(29), y: Y(3), size: 0.8, name: 'The Crown', bob: 0.6, when: (g) => !g.flag('ogre_fed'), talk: async (_g, say) => say('Grumbold’s enormous hand closes over it. “MINE. Shiny hat.”') });
  b.put({
    e: '👹', x: X(28), y: Y(4), name: 'Grumbold', size: 1.5,
    mark: (g) => (g.has('🍿') && !g.flag('ogre_fed') ? '❗' : null),
    talk: async (g, say) => {
      if (g.flag('ogre_fed')) return say('Grumbold is asleep in a drift of popcorn, smiling. Best not.');
      if (g.has('🍿')) {
        g.take('🍿');
        g.set('ogre_fed');
        g.celebrate();
        g.refresh();
        await lines(say,
          '…Is that POP? Is that POP CORN? You joined it? For GRUMBOLD?',
          'Take hat. Take shiny hat. Hat does not go pop. Hat never went pop.');
        g.give('👑');
        return;
      }
      await lines(say,
        'GRUMBOLD HUNGRY. Not for hat. Hat is just nice. Grumbold hungry for the thing that goes POP.',
        'Yellow. Then HOT. Then POP. Grumbold cannot make it. Grumbold’s hands too big for joining.');
    },
  });

  b.spawn('start', X(4), Y(20));
  b.apron(PAD, 4.5);
  return b.finish({ name: 'Glimmer Caverns', tagline: 'troll · toll · stroll', bg: 0x1d1238, vignette: 'rgba(5,0,20,0.75)', ambient: 0.6 });
}
