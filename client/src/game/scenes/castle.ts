import { SceneBuilder, LegendFn } from '../builder';
import type { SceneData } from '../types';
import { C, on, thing, item, lines, coin, chest, crate } from './common';
import { tweak } from '../builder';
import { Surf } from '../../engine/terrain';

// Castle Keeply — a dollhouse cross-section. Low walls so you can see in.
const MAP = [
  '###################################',
  '#b..b$C.#T.......T#o..n.c#,,,,,,,,#',
  '#..W....#..rrrrr..#....$.#,,,,,,,,#',
  '#.......#..rrQrr..#..t...#,,,,,,,,#',
  '#B.w....d..rrrrr..d......#,,,,,,,,#',
  '#...s..p#..rrrrr..#...k..#,,,,,,,,#',
  '####d####..rrrrr..####d####,,,,,,,#',
  '#$......#$.rrrrr..#.....$#,,,,,,,,#',
  '#..P.K..d..rrrrr..d..a...d,,,,,,,,#',
  '#....m..#..rrrrr..#.....x#,,,,,,,,#',
  '#.....^.#..rrrrr.$#..y...#,,,,,,,,#',
  '#########..rrrrr..#################',
  '#$.....##..rrrrr..#',
  '#.M..V.##G.rrrrr.G#',
  '#.....$##..rrrrr..#',
  '############D######',
];
const GW = 35;

export function castle(): SceneData {
  const PAD = 7;
  const W = GW + PAD * 2, H = MAP.length + PAD * 2;
  const b = new SceneBuilder('castle', W, H, 9001);
  const X = (x: number) => x + PAD, Y = (y: number) => y + PAD;

  // every room has its own floor: you can tell where you are by what you're standing on
  const ROOMS: [number, number, number, number, number, number][] = [
    [1, 1, 7, 5, 0xe0a050, 0xc98636], // library: warm boards
    [9, 1, 17, 14, 0xfff1c9, 0x8a5cf0], // great hall: cream & royal purple
    [19, 1, 24, 5, 0xff9f6b, 0xfff1c9], // kitchen: terracotta
    [1, 7, 7, 10, 0xff9ec4, 0xfff1c9], // Octavia's room: rose
    [19, 7, 25, 10, 0x7f9cf5, 0xc7d3ff], // armoury: steel blue
    [1, 12, 6, 14, 0x2bd4c0, 0x3a2a8c], // the room behind the mirror
  ];
  const floor: LegendFn = (b, x, y) => {
    const lx = x - PAD, ly = y - PAD;
    const rm = ROOMS.find((r) => lx >= r[0] && ly >= r[1] && lx <= r[2] && ly <= r[3]);
    const alt = rm === ROOMS[0] ? ly & 1 : (lx + ly) & 1;
    b.ground(x, y, 0, tweak(rm ? (alt ? rm[4] : rm[5]) : alt ? C.floor : C.floorAlt, (b.r(x, y, 5) - 0.5) * 0.02));
  };
  // the carpet has a gold border and a darker runner down the middle
  const carpet: LegendFn = (b, x, y) => {
    const lx = x - PAD;
    b.ground(x, y, 0.05, lx === 11 || lx === 15 ? 0xffc93c : b.shade(lx === 13 ? 0xc81e45 : C.carpet, x, y, 0.02));
  };
  const lawn: LegendFn = (b, x, y) => b.ground(x, y, 0, tweak((x + y) & 1 ? 0x5fd13e : 0x49bd3c, (b.r(x, y, 5) - 0.5) * 0.03));

  // ---- the rest of Keeply: ramparts, halls, towers and courts, on a mason's grid, forever
  const ROOFS = [0xe04b5a, 0x4a7df0, 0xf2b632];
  const city: LegendFn = (b, x, y) => {
    const dist = Math.max(0, X(0) - x, Y(0) - y, x - X(GW - 1), y - Y(15));
    const cap = 0.45 + dist * 0.24; // stay low near the rooms so nothing hides them
    const N = 6;
    const cx = Math.floor(x / N), cy = Math.floor(y / N), ux = ((x % N) + N) % N, uy = ((y % N) + N) % N;
    if (ux === 0 || uy === 0) return b.ground(x, y, 0.8 + ((x + y) & 1 ? 0.22 : 0), b.shade(C.wall, x, y, 0.03), false);
    const kind = b.r(cx, cy, 41);
    const ring = Math.max(Math.abs(ux - 3), Math.abs(uy - 3));
    const roof = ROOFS[Math.floor(b.r(cx, cy, 42) * 3)];
    if (kind < 0.28) {
      b.ground(x, y, 0.1, (x + y) & 1 ? 0x5fd13e : 0x49bd3c, false);
      if (ring === 0) b.put({ e: b.r(cx, cy, 44) < 0.5 ? '⛲' : '🗿', x, y, size: 1.3 });
      else if (ring === 2 && b.r(x, y, 2) < 0.45) b.put({ e: '🌳', x, y, size: 1.15, sway: 1 });
      else if (b.r(x, y, 3) < 0.3) b.put({ e: ['🌷', '🌹', '🌼', '🌸'][Math.floor(b.r(x, y, 4) * 4)], x, y, size: 0.42, ghost: true });
    } else if (kind < 0.68) {
      // a long hall with a pitched roof
      const ridge = 1 - Math.abs(uy - 3) / 3;
      b.ground(x, y, Math.min(cap + 0.3, 0.9 + ridge * 1.5), tweak(roof, ux & 1 ? 0.035 : -0.03), false);
      if (ring === 0 && b.r(cx, cy, 45) < 0.4) b.put({ e: '🕊️', x, y, size: 0.5, ghost: true, bob: 0.6 });
    } else {
      // a tower: crenellated stone collar, coloured cap, a flag on top
      const top = Math.min(cap + 0.9, 2 + (2 - ring) * 0.9 + b.r(cx, cy, 43) * 1.3);
      if (ring === 2) b.ground(x, y, top + ((ux + uy) & 1 ? 0.25 : 0), b.shade(0xb4bce0, x, y, 0.03), false);
      else b.ground(x, y, top, tweak(roof, ring ? -0.02 : 0.06), false);
      if (ring === 0) b.put({ e: '🚩', x, y, size: 1, sway: 2 });
    }
  };
  b.beyond(city);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) city(b, x, y);
  const wall: LegendFn = (b, x, y) => b.ground(x, y, 0.7 + ((x * 7 + y * 3) % 3 === 0 ? 0.15 : 0), b.shade(C.wall, x, y, 0.03), false);

  const L: Record<string, LegendFn> = {
    ' ': () => {},
    '#': wall,
    '.': floor,
    'd': floor,
    'r': carpet,
    'b': on(floor, thing('📚', { size: 1.1, name: 'Bookshelf', talk: async (_g, say) => say('“A Field Guide to Sequences.” “Grammar for Glyphs.” “ZWJ: The Character Nobody Thanked.”') })),
    'T': on(floor, thing('🕯️', { size: 1.1 })),
    'G': on(floor, thing('💂', { name: 'Guard', talk: async (_g, say) => say('…') })),
    'o': on(floor, thing('🍳', {
      size: 0.9, name: 'Spare Pan',
      talk: async (g, say) => {
        if (!g.flag('cook')) return say('A frying pan, hanging up. The cook is watching you look at it.');
        if (g.has('🍳')) return say('One pan is plenty. Two is a percussion section.');
        await say('Roux nods. “Go on. I’ve got the one I’m joined to. That one’s only a pan.”');
        g.give('🍳');
      },
    })),
    'n': on(floor, item('🍵', { name: 'Pot of Tea', endless: true })),
    't': on(floor, thing('🍽️', { size: 0.9 })),
    'y': on(floor, thing('🛡️', { size: 1.1 })),
    'x': on(floor, thing('⚔️', { size: 1.1 })),
    'm': on(floor, thing('🪞', {
      size: 1.2, name: 'Mirror',
      talk: async (g, say, me) => {
        await say('You look at yourself. One glyph, nothing joined on. For now.');
        if ((await g.choose(me, 'The glass ripples, like a word about to change its mind.', ['Step closer', 'Step away'])) === 0) {
          g.set('mirror_room');
          g.warp(X(3), Y(13));
          g.toast('.rorrim eht dniheb moor ehT', '🪞');
        }
      },
    })),
    'M': on(floor, thing('🪞', { size: 1.2, name: 'rorriM', talk: async (g, say) => { await say('.won roF .no denioj gnihton ,hpylg enO'); g.warp(X(5), Y(10)); } })),
    'V': on(floor, chest(['💫', '🗨️'], 30, { key: 'mirror-vault' })),
    'C': on(floor, chest(['🔬', '🥠'], 10, { key: 'mezzanine' })),
    '$': on(floor, coin(1)),
    'K': on(floor, crate),
    '^': (b, x, y) => b.ground(x, y, 0, 0xffc93c),
    ',': lawn,
    'B': on(floor, item('📖', { name: 'Borrowed Book', endless: true })),
    'w': on(floor, thing('🐛', { name: 'A Worm', size: 0.5, talk: async (g, say) => say(g.has('🤓') ? 'Is that — that’s ME. With the book on. book · worm. I look insufferable. I love it.' : 'I’m a book·worm. Well. I’m the worm. I haven’t got the book half on me. It’s a whole library and I’m still only half a word.') })),
    'p': on(floor, thing('🪧', { size: 0.8, name: 'Notice', talk: async (g, say) => say(g.flag('castle_lib') ? 'MEZZANINE STAIRS: DOWN FOR READERS. Mind the luggage.' : 'MEZZANINE STAIRS: retracted for dusting. Counterweight is kept in Her Highness’s room. (It looks like luggage. Push it onto the gold tile.)') })),
    's': on(floor, item('⬛', { name: 'Square of Night' })),
    'c': on(floor, item('🎂', { name: 'Cake', when: (g) => g.flag('cook') })),
    'D': on(floor, thing('🚪', { size: 1.4, name: 'Hello Hamlet', portal: { to: 'hamlet', spawn: 'fromCastle' } })),

    'Q': on(carpet, thing('🧑', {
      name: 'Rex',
      size: 1.15,
      look: (g) => (g.flag('king') ? '🤴' : '🧑'),
      mark: (g) => (!g.flag('king_quest') || (g.has('👑') && !g.flag('king')) ? '❗' : null),
      talk: async (g, say) => {
        if (g.flag('king')) return say('Every word in my kingdom is welcome to lean on me. That’s what the hat is for.');
        if (g.has('👑')) {
          await say('Is that — don’t tell me — put it on me. Gently. It’s been a long week of being nobody.');
          g.take('👑');
          g.set('king');
          g.learn('king');
          g.celebrate();
          g.refresh();
          await g.say({ e: '🤴', name: 'King Rex' }, 'KING. I am the KING. Rex! Of Keeply! I have opinions about taxes again!');
          await g.say({ e: '🤴', name: 'King Rex' }, 'You have done the crown a service. Go and see my daughter. She has something of hers she’s been saving for a mender.');
          return;
        }
        if (!g.flag('king_quest')) {
          await lines(say,
            'Hello. I’m told I’m the king. I don’t feel it. I feel like a person in a very nice chair.',
            'There was a crown. Then there was a crash, and an ogre, and no crown. I believe those events are connected.',
            'He lives in the Glimmer Caverns, south-east of the Hamlet, behind a rockfall. Take the royal pickaxe. I certainly shan’t be using it.');
          g.give('⛏️');
          g.set('king_quest');
          return;
        }
        await say('The Glimmer Caverns. An ogre. My hat. I’d go myself but I’m not currently anybody.');
      },
    })),
    'W': on(floor, thing('🧙', {
      name: 'Marginalia',
      talk: async (g, say) => {
        if (!g.flag('met_wizard')) {
          g.set('met_wizard');
          await lines(say,
            'Ah, a mender. I can tell by the link. Sit. No — stand, you haven’t got knees.',
            'Listen. Some words here are jokes: sun·flower, pop·corn. Two pictures and a wink. You can join those in your bag.',
            'But some are true joins. A farmer is a person and wheat with something invisible between them, holding. A black cat is a cat and a square of night. Those you must mend out in the world.',
            'That invisible something is the Joiner. It has no width. It asks for nothing. I suspect that’s rather the problem.');
          return;
        }
        await say(g.flag('ending') ? 'You met it. You actually met it. What’s it like? No — don’t describe it. It would only make it wider.' : 'When you’ve mended enough, look for the place where a word has a gap in it. That’s the door.');
      },
    })),
    'P': on(floor, thing('👸', {
      name: 'Princess Octavia',
      mark: (g) => (g.flag('king') && !g.flag('bow') ? '❗' : null),
      talk: async (g, say) => {
        if (g.flag('bow')) return say('Rain and bow. I’ve always thought it the best word we have. Go and finish it.');
        if (g.flag('king')) {
          g.set('bow');
          await lines(say,
            'Father’s shouting about taxes. I’ve never been so happy to hear it.',
            'This was my mother’s. She said it was half of the oldest word in Emojirama, and to give it to whoever was mending them.');
          g.give('🎀');
          return;
        }
        await say('Father doesn’t know who he is. He asked me this morning whether he was the butler. Please — if you can find what’s missing…');
      },
    })),
    'k': on(floor, thing('🧑‍🍳', {
      name: 'Roux',
      talk: async (g, say) => {
        if (!g.flag('cook')) {
          g.set('cook');
          g.refresh();
          await say('Nobody’s eating! A king who thinks he’s the butler doesn’t order pudding. Take that cake before it goes sad. Cup · cake, if you’ve a cup about you.');
          return;
        }
        await say('I’m still a cook, look — person, frying pan, joined tight. I checked. I check every morning now.');
      },
    })),
    'a': on(floor, thing('🤺', { name: 'Dame Parry', talk: async (g, say) => say(g.flag('king_quest') ? 'The ogre? Grumbold. He’s not wicked. He’s hungry, and he likes things that go POP.' : 'En garde! …Sorry. Habit.') })),
  };
  b.ascii(MAP, PAD, PAD, L);

  // ---- throne dais: the top of the carpet is a step up
  for (let y = Y(1); y <= Y(4); y++) for (let x = X(11); x <= X(15); x++) b.level(x, y, 0.5);
  for (let x = X(11); x <= X(15); x++) b.level(x, Y(1), 0.5, x & 1 ? 0xffc93c : 0xc81e45);

  // ---- library mezzanine: you can see the chest from the door; the stairs are asleep in the floor
  for (let y = Y(1); y <= Y(2); y++) for (let x = X(4); x <= X(7); x++) b.level(x, y, 1.5, (x + y) & 1 ? 0x9a6a2c : 0xb57f38);
  b.level(X(7), Y(3), 0, 0xffd98a);
  b.level(X(7), Y(4), 0, 0xffd98a);
  b.lift(X(7), Y(4), 'castle_lib', 0.5);
  b.lift(X(7), Y(3), 'castle_lib', 1);
  b.trigger(X(6), Y(10), { plate: 'castle_lib' });

  // ---- the walled garden, east of the armoury
  const gx = (x: number) => X(26 + x);
  for (let x = 0; x <= 6; x++) b.level(gx(x), Y(8), 0, x & 1 ? 0xfff1c9 : 0xffd98a); // path from the door
  for (let y = 4; y <= 8; y++) b.level(gx(6), Y(y), 0, y & 1 ? 0xfff1c9 : 0xffd98a);
  // gazebo terrace, one step up, then another
  for (let y = 1; y <= 3; y++) for (let x = 5; x <= 7; x++) b.level(gx(x), Y(y), 1, (x + y) & 1 ? 0xff9ec4 : 0xfff1c9);
  b.level(gx(6), Y(4), 0.5, 0xffc93c);
  // a sunk lily pond
  for (let y = 3; y <= 5; y++) for (let x = 1; x <= 3; x++) { b.clearAt(gx(x), Y(y)); b.ground(gx(x), Y(y), -0.35, b.shade(C.water, gx(x), Y(y), 0.03), false, Surf.Water); }
  b.put({ e: '🪷', x: gx(1), y: Y(5), size: 0.5, ghost: true, bob: 0.4 });
  b.put({ e: '🦢', x: gx(2), y: Y(4), size: 0.8, ghost: true, bob: 0.5 });
  for (const [x, y] of [[0, 1], [3, 1], [0, 7], [0, 10], [4, 10], [7, 10], [3, 7]]) b.put({ e: '🌳', x: gx(x), y: Y(y), size: 1.05, sway: 1 });
  for (let x = 1; x <= 7; x++) if (x !== 4) b.put({ e: ['🌷', '🌹', '🌻', '🌸'][x % 4], x: gx(x), y: Y(10), size: 0.5, ghost: true, sway: 1.5 });
  for (const [x, y] of [[4, 2], [1, 9], [7, 6]]) b.put({ e: ['🌹', '🌷', '🌸'][(x + y) % 3], x: gx(x), y: Y(y), size: 0.5, ghost: true, sway: 1.5 });
  b.put({ e: '🕰️', x: gx(4), y: Y(5), size: 0.9, name: 'Sundial', talk: async (_g, say) => say('The sundial reads: NOW. It has never once been wrong.') });
  b.put({ e: '🐇', x: gx(2), y: Y(7), size: 0.6, wander: 2 });
  b.put(coin(1)(gx(1), Y(1), b) as any);
  b.put(coin(2)(gx(5), Y(9), b) as any);
  b.put({ e: '🌱', x: gx(7), y: Y(9), item: true, size: 0.7, name: 'Sprout' });
  b.put({ e: '🎻', x: gx(5), y: Y(1), size: 0.9, name: 'Violin', talk: async (_g, say) => say('Somebody left it mid-note. The note is still hanging there, if you listen.') });
  b.put({
    e: '🦚', x: gx(7), y: Y(1), name: 'Lord Plume', size: 1.1,
    mark: (g) => (g.flag('plume_pea') ? null : '❗'),
    talk: async (g, say) => {
      if (!g.flag('plume_pea')) {
        g.set('plume_pea');
        await lines(say,
          'Lord Plume. Of the garden. Pea·cock — yes, I am aware the first half is a vegetable.',
          'It falls off sometimes. Here. Take it. Join it to a nut and nobody will ever know it was mine.');
        g.give('🫛');
        return;
      }
      await say(g.flag('king') ? 'His Majesty has a hat again, I hear. I have always had a hat. It is attached to the other end.' : 'A king who thinks he’s the butler. I think I’m a peacock, and look how well that’s going.');
    },
  });
  b.spawn('start', X(12), Y(14));
  return b.finish({ name: 'Castle Keeply', tagline: 'a person in a very nice chair', bg: 0x4a2f5e, vignette: 'rgba(30,10,40,0.6)', ambient: 0.66 });
}
