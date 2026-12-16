import { SceneBuilder, LegendFn } from '../builder';
import type { SceneData } from '../types';
import { owlTalk } from '../story';
import { C, on, tree, sprigs, thing, item, water, sign, lines, coin, chest, lever, plot } from './common';
import { tweak } from '../builder';

// Hello Hamlet — the hub. Every other realm is a walk from here.
const MAP = [
  'TTTTTTTTTTTTT^^^^C^^^^TTTTTTT~~~TT',
  'TT.....TTT...^^..:G.^^...TT.~~~~.T',
  'T..A....T........:.........~~~~~.T',
  'T.......T...h....:....h....~~~~~.T',
  'T...........:::::::::::....S~~~..T',
  'TT....O.....:....:....:......~~..T',
  'T.....T...h.:.B..:....:.h....~~.TT',
  'T..p........:....:....:.......~~.T',
  'T...........:..:::::..:.......~~.T',
  'TT.....H....:..:.w.:..:..k....~~TT',
  'T......:N...:..:...:..:........~~T',
  'T......:....:..:::::..:.......T~~T',
  ':::::::::::::::::::::::::::::::==:',
  'T1.....:.......:......:.....2..~~T',
  'T......:..K....:......:....T...~~T',
  'TT..fffff.ggg..:..a.T.:.......~~.T',
  'T...fffWf.F....:......:......~~..T',
  'T...fffff...D..:..e.n.:...^^.~~..T',
  'T...fffff......:......:..^^^^.~~.T',
  'T..c...y.......::::::::..^V^^.~~.T',
  'T.......T..........:.....^R^^..~~T',
  'TT..X.......T...s..:......:^...~~T',
  'T.......r..........:......:3...~~T',
  'T..T..........T....::::::::....~~T',
  'TT......T....TT....:4.....T....~~T',
  'TTTTTTTTTTTTTTTTTTT:TTTTTTTTTT~~~T',
];

const PAD = 8;
const TREES = ['🌳', '🌳', '🌳', '🌲'];
const SPRIGS = ['🌱', '🌿', '🌷', '🌸', '🍀', '🌿'];

export function hamlet(): SceneData {
  const W = MAP[0].length + PAD * 2, H = MAP.length + PAD * 2;
  const b = new SceneBuilder('hamlet', W, H, 1207);
  const X = (x: number) => x + PAD, Y = (y: number) => y + PAD;

  const grass: LegendFn = (b, x, y) => b.ground(x, y, b.hills(x, y, 0.55), b.shade(C.grass, x, y, 0.06));
  const path: LegendFn = (b, x, y) => b.ground(x, y, b.hills(x, y, 0.55), b.shade(C.path, x, y, 0.03));
  const field: LegendFn = (b, x, y) => b.ground(x, y, b.hills(x, y, 0.55), b.shade(C.field, x, y, 0.03));
  const rock: LegendFn = (b, x, y) => b.ground(x, y, b.hills(x, y, 0.55) + 1.1 + Math.round(b.r(x, y, 2) * 3) / 4, b.shade(C.rock, x, y, 0.05), false);
  const meadow = on(grass, sprigs(SPRIGS, 0.2));

  // 1. the whole board starts as woodland; the map is stamped over the middle
  const wildwood: LegendFn = (b, x, y) => {
    // out past the map the land rolls higher and the trees change with the weather of the noise
    const far = Math.max(0, Math.max(-x, -y, x - W, y - H)) / 14;
    const kind = b.n(x, y, 0.045, 400, 2);
    const h = Math.round((b.n(x, y, 0.085, 11) * (0.95 + far * 1.2) + far * 0.5) * 4) / 4;
    if (x >= X(29) && x <= X(32) && (y < PAD || y >= H - PAD)) return water()(b, x, y);
    if (far > 0 && b.n(x, y, 0.06, 900, 2) > 0.5) return b.ground(x, y, -0.45, b.shade(C.water, x, y, 0.03), false, 1);
    b.ground(x, y, h, b.shade(kind > 0.25 ? 0x2f9e6b : kind < -0.3 ? 0x7fcf3a : C.grassDark, x, y, 0.07));
    const r = b.r(x, y, 1);
    if (r < 0.6) b.put(tree(kind > 0.25 ? ['🌲', '🌲', '🌳'] : kind < -0.3 ? ['🌳', '🌴', '🌳', '🎋'] : TREES)(x, y, b) as any);
    else if (r < 0.66) b.put({ e: ['🌸', '🌷', '🍄', '🪨', '🌼'][Math.floor(b.r(x, y, 8) * 5)], x, y, size: 0.45, ghost: true });
  };
  b.beyond(wildwood);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) wildwood(b, x, y);
  // the river runs off both edges of the board

  // the roads run on a little way before the trees close in
  for (let i = 1; i <= 4; i++) {
    for (const x of [X(0) - i, X(33) + i]) { b.clearAt(x, Y(12)); path(b, x, Y(12)); }
  }

  const L: Record<string, LegendFn> = {
    '.': meadow,
    ':': path,
    'f': on(field, sprigs(['🌾'], 0.75)),
    '~': water(),
    '=': (b, x, y) => b.ground(x, y, 0, b.shade(C.wood, x, y, 0.03)),
    '^': rock,
    'T': on(grass, tree(TREES)),
    'h': on(grass, thing('🏠', { size: 1.9 })),
    'w': on(path, thing('⛲', { size: 1.5, name: 'Fountain', talk: async (_g, say) => say('The fountain burbles. A coin at the bottom reads: “zero width, infinite reach.”') })),

    // ---- things to pick up
    'g': on(field, plot('h')),
    '4': on(grass, sign('↓ Ampersand Bazaar. Down the hill. Everything’s for sale & then some.')),
    'S': on(grass, item('☀️', { name: 'Sunbeam' })),
    'B': on(grass, item('🌼', { name: 'Blossom' })),
    'W': on(field, item('🌾', { name: 'Wheat', when: (g) => !g.flag('farmer') })),
    'y': on(grass, item('🪰', { name: 'Fly', endless: true })),
    'a': on(grass, item('🍎', { name: 'Apple' })),
    'e': on(grass, item('🥚', { name: 'Egg' })),
    's': on(grass, item('🌱', { name: 'Sprout', size: 0.8 })),
    'p': on(grass, item('🌲', { name: 'Pine Sprig', size: 0.7 })),
    'X': on(field, item('🌽', { name: 'Corn', endless: true, when: (g) => g.flag('farmer') })),

    // ---- neighbours
    'H': on(grass, thing('🏡', { size: 2 })),
    'N': on(path, thing('👵', {
      name: 'Nona',
      mark: (g) => (!g.flag('met_nona') || (g.has('🌻') && !g.flag('nona_flower')) ? '❗' : null),
      talk: async (g, say) => {
        if (!g.flag('met_nona')) {
          await lines(say,
            'Oh! You’re all in one piece. Good. Not everything is, these days.',
            'Something has come loose in Emojirama. The Joiner — the invisible little thing that holds words together — has gone quiet.',
            'Poor Barley next door woke up as just a person, standing near some wheat. And my cat’s gone the colour of milk.',
            'Here. Take this 🔗. It’s a clumsy, visible sort of joiner, but it works. Open your bag, pick two things, and join them.');
          g.give('🔗');
          g.set('met_nona');
          await say('Try it. There’s a ☀️ sunbeam up by the pond and a 🌼 blossom in the square. Bring me what they make together.');
          return;
        }
        if (!g.flag('nona_flower')) {
          if (g.has('🌻')) {
            g.take('🌻');
            g.set('nona_flower');
            await lines(say,
              'A sunflower! sun · flower. You see? The words remember what they were. They only need holding.',
              'Take this banana for the road. Somebody with a tail will want it more than you do. And a cup of tea — never go adventuring without one.');
            g.give('🍌');
            g.give('☕');
            await say('Now go and see about Barley, south of here. Bring him closer to his wheat, if you take my meaning.');
          } else {
            await say(g.has('☀️') && g.has('🌼') ? 'You’ve got both! Open your bag — tap the ☀️, tap the 🌼, and join them.' : 'A ☀️ by the pond, a 🌼 in the square. Put them together in your bag.');
          }
          return;
        }
        if (g.flag('ending')) return say('You found it, didn’t you. The space between. I can feel everything sitting closer together. Tea?');
        if (!g.flag('farmer')) return say('Barley’s by the wheat field, just south. He’s not himself. Well — he’s only half of himself.');
        await say('Pictures are words, dear. When you’re stuck, say what you’re carrying out loud. 🧈… 🪰… you’ll hear it.');
      },
    })),
    'K': on(grass, thing('🐈', {
      name: 'Ink',
      size: 0.8,
      look: (g) => (g.flag('cat') ? '🐈‍⬛' : '🐈'),
      talk: async (g, say) => {
        if (g.flag('cat')) return say('Ink purrs like a small engine. Black as midnight, the way a 🐈‍⬛ should be.');
        if (g.has('⬛')) {
          g.take('⬛');
          g.set('cat');
          g.learn('blackcat');
          g.celebrate();
          g.refresh();
          await say('You hold out the Square of Night. Ink steps into it like a coat. cat + black. Joined.');
          g.addHeart();
          return;
        }
        await say('“Mrow?” Ink has gone pale and plain. Nona says she used to be black as midnight. Something dark came off her.');
      },
    })),
    'D': on(grass, thing('🐕', {
      name: 'Biscuit',
      size: 0.85,
      look: (g) => (g.flag('dog') ? '🐕‍🦺' : '🐕'),
      talk: async (g, say) => {
        if (g.flag('dog')) return say('Biscuit stands very straight. He is On Duty. He will accept one (1) pat.');
        if (g.has('🦺')) {
          g.take('🦺');
          g.set('dog');
          g.learn('servicedog');
          g.celebrate();
          g.refresh();
          await say('Biscuit wriggles into the vest and immediately looks twice as responsible. dog + vest. Joined.');
          g.addHeart();
          return;
        }
        await say('Biscuit wags, then sighs. He has the look of a dog who once had a JOB. Something bright orange is missing.');
      },
    })),
    'k': on(grass, thing('🧒', {
      name: 'Pip',
      size: 0.85,
      talk: async (g, say) => {
        if (!g.flag('met_pip')) {
          g.set('met_pip');
          await say('Know what I worked out? Emojis are WORDS. Like, ☀️ and 🌼 is “sunflower.” You just say the pictures.');
        }
        await say(g.flag('gate_open') ? 'You got into the castle?! Is the King really just a guy now?' : 'The castle guard lost his key and he thinks nobody knows. EVERYBODY knows. A monkey took it into the woods.');
        g.set('heard_key');
      },
    })),
    'O': on(grass, thing('🦉', { name: 'Professor Hoo', size: 0.9, talk: owlTalk })),
    'c': on(grass, thing('🐄', {
      name: 'Clover',
      size: 1.15,
      talk: async (g, say) => {
        if (g.flag('farmer') && !g.flag('cream')) {
          g.set('cream');
          await say('Moo. (Now that Barley’s back to milking, Clover has cream to spare.)');
          g.give('🥛');
          return;
        }
        await say(g.flag('farmer') ? 'Moo.' : 'Moo? (She seems to be waiting for someone who knows what they’re doing.)');
      },
    })),
    'n': on(grass, thing('🐔', { size: 0.7, wander: 3, name: 'Hen', talk: async (_g, say) => say('Bawk.') })),
    'r': on(grass, thing('🐇', { size: 0.65, wander: 5 })),
    'F': on(grass, thing('🧑', {
      name: 'Barley',
      look: (g) => (g.flag('farmer') ? '🧑‍🌾' : '🧑'),
      mark: (g) => (g.flag('met_nona') && !g.flag('farmer') ? '❓' : null),
      talk: async (g, say) => {
        if (!g.flag('farmer')) {
          if (g.has('🌾')) {
            await say('Is that… wheat? May I? I feel very strongly that I should be holding that.');
            g.take('🌾');
            g.set('farmer');
            g.learn('farmer');
            g.celebrate();
            g.refresh();
            await g.say({ e: '🧑‍🌾', name: 'Barley' }, 'BARLEY! I’m Barley! I’m a FARMER! 🧑 and 🌾, held together. That’s all it ever was!');
            await g.say({ e: '🧑‍🌾', name: 'Barley' }, 'Here — butter, churned this morning by someone who was apparently me. And the corn’s ripe in the south patch. Take what you like.');
            g.give('🧈');
            return;
          }
          await lines(say,
            'I think I used to be somebody.',
            'I stand here. There is wheat over there. I feel these two facts are related, but I can’t get them to… touch.');
          return;
        }
        await say(g.flag('elf_pass') ? 'Corn’s in the south patch whenever you need it. Mind the heat. It goes off.' : 'Butter and a fly. Sounds like rubbish, doesn’t it? Say it faster.');
      },
    })),

    // ---- ways out
    'C': on(path, thing('🏰', {
      size: 3,
      name: 'Castle Keeply',
      talk: async (g, say) => {
        if (g.flag('gate_open')) return g.travel('castle', 'start');
        await say('The great doors are shut tight. The guard is staring very hard at nothing.');
      },
    })),
    'G': on(grass, thing('💂', {
      name: 'Sergeant Brisk',
      mark: (g) => (g.has('🔑') && !g.flag('gate_open') ? '❗' : null),
      talk: async (g, say) => {
        if (g.flag('gate_open')) return say('Gate’s open. Wipe your feet. His Majesty isn’t quite himself, so be kind.');
        if (g.has('🔑')) {
          g.set('gate_open');
          g.celebrate();
          await say('The key! Is that… banana on it? No. Don’t tell me. In you go, and not a word to the King.');
          return;
        }
        g.set('heard_key');
        await lines(say,
          'HALT. Castle Keeply is closed to visitors.',
          '…Because I’ve lost the key. A monkey took it. Into the woods, west. Yes, a monkey. It’s been a difficult week.');
      },
    })),
    'A': on(grass, thing('⛩️', {
        size: 2.2,
        name: 'The Old Arch',
        mark: (g) => (g.has('🌈') && !g.flag('rainbow_placed') ? '❗' : null),
        talk: async (g, say) => {
          if (g.flag('rainbow_placed')) return say('RAIN · BOW, whole again. Past the arch the air goes thin and bright.');
          if (g.has('🌈')) {
            g.take('🌈');
            g.set('rainbow_placed');
            g.celebrate();
            g.refresh();
            await lines(say,
              'You lift the rainbow to the arch. It leaps out of your hands and into the gap between the two carved words.',
              'For a moment you can see it: the space between RAIN and BOW. It has no width at all. And it is open.');
            return;
          }
          await say('An old stone arch. Carved across it: “RAIN   BOW”. Between the two words there’s a gap, and the gap hums.');
        },
    })),
    'R': on(path, thing('🪨', {
      size: 1.3,
      name: 'Rockfall',
      when: (g) => !g.flag('boulder_gone'),
      talk: async (g, say) => {
        if (g.has('⛏️')) {
          g.set('boulder_gone');
          g.celebrate();
          await say('You swing the royal pickaxe. pick · axe. The boulder comes apart like a word nobody was using.');
          return;
        }
        await say('A boulder has rolled across the cave mouth. You’d need something made for breaking rock.');
      },
    })),
    'V': on(path, thing('🕳️', { size: 1.3, name: 'Glimmer Caverns', portal: { to: 'caverns', spawn: 'start' } })),
    '1': on(grass, sign('← Whispering Woods. Mind the elf. She’s particular.')),
    '2': on(grass, sign('Saltwhistle Cove → Over the bridge. Bring a hat.')),
    '3': on(grass, sign((g) => (g.flag('boulder_gone') ? '↑ Glimmer Caverns. Now open, no thanks to the council.' : '↑ Glimmer Caverns. CLOSED: rockfall.'))),
  };
  b.ascii(MAP, PAD, PAD, L);
  // garden plots need their own keys
  b.ents.filter((e) => e.key === 'plot:h').forEach((e, i) => Object.assign(e, plot('h' + i)(e.x, e.y, b)));

  // ---- the square: flat, and paved in rings around the fountain
  for (let y = Y(8); y <= Y(11); y++) for (let x = X(15); x <= X(19); x++) {
    const ring = Math.max(Math.abs(x - X(17)), Math.abs(y - Y(9)));
    b.level(x, y, 0, tweak([0xfff1c9, 0xff9f6b, 0x5cd6c8][ring % 3], (b.r(x, y, 5) - 0.5) * 0.02));
  }
  // roads get a paler setting-stone every few tiles so they read as laid, not poured
  for (let y = Y(0); y <= Y(25); y++) for (let x = X(0); x <= X(33); x++) {
    if (MAP[y - PAD][x - PAD] === ':' && (x * 3 + y * 2) % 5 === 0) b.get(x, y)!.color = tweak(C.path, 0.07, -0.1);
  }

  // ---- the lookout: you can see the chest from the road, but the only way up is round the back
  {
    const cx = X(10), cy = Y(21), base = 0.25;
    b.rect(cx - 1, cy - 1, cx + 1, cy + 1, (b, x, y) => b.ground(x, y, base + 2, (x + y) & 1 ? 0xb9c2e8 : 0xd8def6));
    b.put(chest(['🥠', '🥠', '🌱'], 12, { key: 'lookout' })(cx - 1, cy - 1, b) as any);
    b.put({ e: '🔭', x: cx + 1, y: cy - 1, size: 0.9, name: 'Telescope', talk: async (_g, say) => { await lines(say, 'Through the telescope: lanterns and awnings at the bottom of the south hill. A market!', 'And past it… a gate, and beyond the gate the land just keeps going, like a sentence that won’t stop…'); } });
    // three columns sleep in the ground until the lever wakes them into a stair
    for (let i = 0; i < 3; i++) {
      const x = cx + 4 - i, y = cy;
      b.clearAt(x, y);
      b.ground(x, y, base, tweak(0xb9c2e8, i & 1 ? 0.04 : 0));
      b.lift(x, y, 'hamlet_stair', base + 0.5 * (i + 1));
    }
    b.clearAt(cx + 5, cy);
    b.ground(cx + 5, cy, base, b.shade(C.grass, cx + 5, cy));
    b.clearAt(X(13), Y(23));
    b.put(lever('hamlet_stair', 'Mossy Lever', 'Stone grinds, somewhere just north of here.')(X(13), Y(23), b) as any);
  }
  for (const [x, y, n] of [[5, 5, 1], [24, 3, 1], [29, 14, 2], [2, 18, 1], [16, 21, 1], [23, 15, 1], [12, 2, 3]] as const) if (!b.solidAt(X(x), Y(y))) b.put(coin(n)(X(x), Y(y), b) as any);

  // ---- south: the hill steps down toward the Bazaar
  for (let i = 1; i <= 6; i++) {
    const x = X(19), y = Y(25) + i;
    b.clearAt(x, y);
    b.ground(x, y, b.get(X(19), Y(25))!.h - i * 0.5, i & 1 ? 0xffe08a : 0xf5c561, true);
  }
  b.trigger(X(19), Y(25) + 3, { portal: { to: 'bazaar', spawn: 'fromHamlet' } });
  b.spawn('fromBazaar', X(19), Y(24));

  // what the rainbow leaves behind
  b.put({ key: 'rainbow', e: '🌈', x: X(2), y: Y(2), size: 1.5, ghost: true, bob: 0.6, when: (g) => g.flag('rainbow_placed') });
  b.put({ key: 'width-door', e: '🌀', x: X(4), y: Y(2), size: 1.3, name: 'The Width Between', bob: 0.5, when: (g) => g.flag('rainbow_placed'), portal: { to: 'width', spawn: 'start' } });

  b.spawn('start', X(9), Y(11));
  b.spawn('fromWoods', X(1), Y(12));
  b.spawn('fromCove', X(32), Y(12));
  b.spawn('fromCastle', X(17), Y(1));
  b.spawn('fromCave', X(26), Y(21));
  b.spawn('fromWidth', X(4), Y(3));
  b.trigger(X(0), Y(12), { portal: { to: 'woods', spawn: 'fromHamlet' } });
  b.trigger(X(33), Y(12), { portal: { to: 'cove', spawn: 'fromHamlet' } });

  b.apron(PAD);
  for (let i = 1; i <= 3; i++) b.get(X(19), Y(25) + i)!.walk = true;
  return b.finish({ name: 'Hello Hamlet', tagline: 'where everybody knows your glyph', bg: 0x7fd4ff, vignette: 'rgba(20,80,160,0.35)' });
}
