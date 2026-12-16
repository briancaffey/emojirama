import type { G } from './types';

const pickW = <T>(table: [T, number][]): T => {
  let r = Math.random() * table.reduce((a, [, w]) => a + w, 0);
  for (const [v, w] of table) if ((r -= w) <= 0) return v;
  return table[0][0];
};

const BITES = ['The line goes tight…', 'Something nibbles. Then un-nibbles. Then —', 'A tug! A proper one!', 'The water says “bloop”, which is promising.'];

/** Face water, press Space. */
export async function goFish(g: G, scene: string) {
  if (!g.has('🎣')) {
    if (!g.flag('fish_tip')) {
      g.set('fish_tip');
      await g.say(null, 'Shapes move under the water. You’d need a rod. They sell them down at the Bazaar.');
    } else g.toast('No rod.', '🎣');
    return;
  }
  await g.say({ e: '🎣', name: '' }, BITES[Math.floor(Math.random() * BITES.length)]);
  const sea = scene === 'cove';
  const got = pickW<string>([
    ['🐟', sea ? 50 : 38], ['🥾', 9], ['🐚', sea ? 12 : 4], ['coins', 9], ['🦷', 3], ['💧', scene === 'wilds' ? 6 : 0], ['🪱', 5], ['⭐', scene === 'width' || scene === 'moon' ? 30 : 1], ['💎', 2], ['none', 14],
  ]);
  if (got === 'none') return void g.toast('It got away. It always was going to.', '💦');
  if (got === 'coins') {
    await g.say({ e: '🍾', name: '' }, 'A bottle! Inside: a note that says “finders keepers”, and some coins.');
    return g.earn(4 + Math.floor(Math.random() * 12));
  }
  g.give(got);
  g.setNum('fished', g.num('fished') + 1);
}

const FORTUNES = [
  'Say what you are carrying out loud. Faster.',
  'A person and one object is often a profession.',
  'What you cannot reach from the front, try from behind.',
  'Fish is half of at least three other things.',
  'A square of colour joins truly with fruit and fungus.',
  'The further you walk into the Ellipsis, the stranger the ground gets.',
  'A lone door in a field always leads home.',
  'Wishing wells are honest about one coin in three.',
  'Everything sells. Words sell best.',
  'Faces, plus weather, make feelings.',
  'Plant a sprout; walk a hundred steps; be surprised.',
  'Levers move columns. Columns are stairs if you squint.',
  'Your lucky emoji is the one you haven’t found yet.',
  'A bone makes a friend. A friend finds coins.',
  'You will come into a small amount of butter.',
];
export const fortune = () => FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
