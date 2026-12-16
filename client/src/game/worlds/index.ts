/**
 * Worlds are separate games that share one engine. Each has its own scenes,
 * its own save, and its own things to find. This file is only the catalogue;
 * the scenes themselves are small recipes in the folders beside it.
 *
 * To add a world: describe it here, write its scenes, register them in
 * ../scenes/index.ts. That's all.
 */
export interface Keepsake {
  e: string;
  name: string;
  line: string;
}

export interface WorldDef {
  id: string;
  name: string;
  tagline: string;
  blurb: string;
  /** Three emoji for its card. */
  icons: [string, string, string];
  /** Card colours, top to bottom. */
  card: [string, string, string];
  accent: string;
  /** The picture on its card: [emoji, x%, y%, size in % of the card's width, tilt]. */
  poster: [string, number, number, number, number?][];
  start: string;
  scenes: string[];
  /** A place to wander: no hearts, coins, recipes or quests. */
  stroll: boolean;
  keepsakes: Keepsake[];
}

const k = (e: string, name: string, line: string): Keepsake => ({ e, name, line });

export const WORLDS: WorldDef[] = [
  {
    id: 'home',
    name: 'Emojirama',
    tagline: 'the world that came apart',
    blurb: 'The original. Find the halves of broken words, join them, and put nine places back together.',
    icons: ['🧙', '🔗', '🌻'],
    card: ['#8fe0ff', '#7ad86a', '#2fa560'],
    accent: '#f0447c',
    poster: [['☀️', 78, 13, 26], ['☁️', 22, 15, 24], ['☁️', 60, 25, 15], ['🏰', 66, 41, 40], ['🌳', 17, 45, 33], ['🧙', 40, 55, 34], ['🌻', 84, 61, 25, 8], ['🍄', 13, 66, 17, -8], ['🔗', 62, 64, 14, 20]],
    start: 'hamlet',
    scenes: ['hamlet', 'woods', 'castle', 'caverns', 'cove', 'width', 'bazaar', 'wilds', 'moon'],
    stroll: false,
    keepsakes: [],
  },
  {
    id: 'year',
    name: 'A Year Around the Mountain',
    tagline: 'walk through every season',
    blurb: 'One mountain, with the whole year wrapped around it. Through each gate, a season to get lost in.',
    icons: ['🗻', '⛩️', '🌸'],
    card: ['#ffd9e6', '#f79ab8', '#5f78c4'],
    accent: '#dd3f78',
    poster: [['🌕', 76, 16, 24], ['🌸', 15, 12, 20, -12], ['🌸', 36, 22, 12, 20], ['❄️', 52, 9, 11], ['🗻', 50, 42, 82], ['🍁', 88, 40, 19, 18], ['🌸', 10, 44, 24, 8], ['⛩️', 50, 60, 34], ['🍁', 80, 65, 15, -20], ['🌻', 19, 66, 19, -6]],
    start: 'year',
    scenes: ['year', 'spring', 'summer', 'autumn', 'winter', 'teahouse'],
    stroll: true,
    keepsakes: [
      k('🌅', 'First Sunrise', 'It waited at the top for you.'),
      k('🪁', 'Runaway Kite', 'It has been round the mountain twice.'),
      k('🪶', 'Crane Feather', 'Still warm from the sky.'),
      k('🧧', 'New Year Envelope', 'Empty, except for luck.'),
      k('🍡', 'Three-Colour Dango', 'Pink for blossom, white for snow, green for what comes after.'),
      k('🪺', 'A Nest', 'Somebody is expected.'),
      k('💌', 'Unsent Letter', 'The petals read it first.'),
      k('🎏', 'Paper Carp', 'It believes it is swimming.'),
      k('🎐', 'Wind Chime', 'The sound of being slightly cooler.'),
      k('🍧', 'Shaved Ice', 'Eat fast. Or slowly, and drink it.'),
      k('🐚', 'Spiral Shell', 'The sea, saved for later.'),
      k('🪭', 'Folding Fan', 'A small wind you can keep in a sleeve.'),
      k('🍠', 'Roast Sweet Potato', 'Two hands, one evening.'),
      k('🌰', 'Chestnut', 'Polished by nobody.'),
      k('🎑', 'Moon Viewing', 'Grass, dumplings, and nothing else to do.'),
      k('🍄', 'Lucky Mushroom', 'It was here before the rain.'),
      k('🧣', 'Red Scarf', 'Someone’s snowman is cold now.'),
      k('🍊', 'Winter Orange', 'A little sun for the table.'),
      k('🔔', 'Midnight Bell', 'It rings one hundred and eight times, and then it is tomorrow.'),
      k('⛸️', 'Left Skate', 'The right one is still going.'),
      k('🍵', 'A Bowl of Tea', 'Turn it twice. Sip. Say nothing.'),
      k('🎴', 'Flower Card', 'August. The moon was always the best card.'),
      k('🧵', 'Red Thread', 'The other end is tied to somebody.'),
      k('📿', 'Worry Beads', 'Worn smooth by waiting.'),
    ],
  },
  {
    id: 'hours',
    name: 'The Small Hours',
    tagline: 'a dream in six rooms',
    blurb: 'Fall asleep and wander: a clock made of planets, every colour at once, a floor that plays itself.',
    icons: ['🌙', '🪐', '🎹'],
    card: ['#2b1f6b', '#6b3fa8', '#ff9ec4'],
    accent: '#7a55f0',
    poster: [['⭐', 16, 11, 9, 12], ['✨', 60, 8, 12], ['🌙', 77, 18, 30], ['🪐', 31, 27, 40, -8], ['🎈', 88, 40, 15, 8], ['🐋', 64, 45, 40, -6], ['🎹', 24, 58, 27, -10], ['🎂', 78, 64, 25, 5], ['🌈', 49, 63, 22]],
    start: 'bedroom',
    scenes: ['bedroom', 'observatory', 'spectrum', 'concert', 'deep', 'cake'],
    stroll: true,
    keepsakes: [
      k('🧸', 'Old Bear', 'He was never asleep either.'),
      k('🗝️', 'Key to Nothing', 'It fits the door you dreamed last week.'),
      k('🔭', 'Brass Telescope', 'Look in the wrong end to see yourself, from there.'),
      k('☄️', 'Pocket Comet', 'Back again in seventy-six years.'),
      k('⏳', 'Borrowed Hour', 'Please return it by morning.'),
      k('🧿', 'Blue Eye', 'It keeps watch, so you needn’t.'),
      k('🖍️', 'The Last Crayon', 'Nobody has named this colour.'),
      k('🧶', 'Ball of Red', 'Where the red begins.'),
      k('🪀', 'Yo-yo', 'It goes away in order to come back.'),
      k('🎀', 'Pink Ribbon', 'Tied round the end of the rainbow so it doesn’t fray.'),
      k('🪩', 'Mirror Ball', 'All of them, a little at a time.'),
      k('🎟️', 'Ticket', 'Admit one. Any one.'),
      k('🎼', 'Blank Score', 'You have been writing it with your feet.'),
      k('🩰', 'Dancing Shoes', 'They remember the steps.'),
      k('🎩', 'Conductor’s Hat', 'There is a rabbit in it, taking a bow.'),
      k('🦪', 'Shy Oyster', 'Ask it about the pearl. Gently.'),
      k('⚓', 'Anchor', 'Let go of by something that can fly.'),
      k('🔱', 'Trident', 'Mostly used for olives.'),
      k('🍾', 'Message in a Bottle', 'It says: wish you were here. You are.'),
      k('🪞', 'Mermaid’s Mirror', 'It shows you with better hair.'),
      k('🍒', 'The Cherry', 'On top. Obviously.'),
      k('🥄', 'Silver Spoon', 'For digging, if need be.'),
      k('🎁', 'Yesterday’s Present', 'It’s still yours.'),
      k('🕯️', 'Wish Candle', 'Blow it out and wake up, or don’t.'),
    ],
  },
];

const byScene = new Map<string, WorldDef>();
for (const w of WORLDS) for (const s of w.scenes) byScene.set(s, w);

export const worldById = (id = 'home') => WORLDS.find((w) => w.id === id) ?? WORLDS[0];
export const worldOf = (scene: string) => byScene.get(scene) ?? WORLDS[0];
export const keepsake = (e: string) => {
  for (const w of WORLDS) for (const x of w.keepsakes) if (x.e === e) return x;
  return undefined;
};
