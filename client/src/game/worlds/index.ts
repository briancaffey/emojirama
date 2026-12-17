/**
 * Worlds are separate games that share one engine. Each has its own scenes,
 * its own save, and its own things to find. This file is only the catalogue;
 * the scenes themselves are small recipes in the folders beside it.
 *
 * To add a world: describe it here, write its scenes, register them in
 * ../scenes/index.ts. That's all.
 */
import { ink } from '../../engine/ink';
import type { Lang, Text } from '../../i18n';

export interface Keepsake {
  e: string;
  name: Text;
  line: Text;
}

export interface WorldDef {
  id: string;
  name: Text;
  tagline: Text;
  blurb: Text;
  /** The language it was written in, if that isn't English. */
  tongue?: Lang;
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
  /** Its map: where each place sits (x%, y%) and the emoji that stands for it. */
  chart: Record<string, [number, number, string]>;
  /** Which places are joined. */
  roads: [string, string][];
  /** There is no going back. */
  oneWay?: boolean;
}

/** A keepsake that is a written character. */
const c = (ch: string, en: string, zh: string, line: string): Keepsake => k(ink(ch, { color: 0xd3281c }), { zh: ch, en }, { zh, en: line });
const gold = (ch: string) => ink(ch, { color: 0xf6bd3c, face: 'kai' });
const k = (e: string, name: Text, line: Text): Keepsake => ({ e, name, line });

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
    chart: { hamlet: [46, 48, '🏡'], woods: [18, 40, '🌲'], castle: [50, 14, '🏰'], caverns: [78, 62, '⛏️'], cove: [84, 36, '🏝️'], width: [22, 14, '🌀'], bazaar: [42, 76, '🏮'], wilds: [66, 90, '🧭'], moon: [14, 74, '🌙'] },
    roads: [['hamlet', 'woods'], ['hamlet', 'castle'], ['hamlet', 'caverns'], ['hamlet', 'cove'], ['hamlet', 'width'], ['hamlet', 'bazaar'], ['bazaar', 'wilds'], ['bazaar', 'moon']],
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
    chart: { year: [50, 50, '🗻'], spring: [80, 24, '🌸'], summer: [82, 74, '🌻'], autumn: [20, 76, '🍁'], winter: [18, 26, '❄️'], teahouse: [50, 90, '🍵'] },
    roads: [['year', 'spring'], ['year', 'summer'], ['year', 'autumn'], ['year', 'winter'], ['year', 'teahouse']],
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
    chart: { bedroom: [50, 50, '🛏️'], observatory: [26, 16, '🔭'], spectrum: [80, 28, '🌈'], concert: [84, 74, '🎹'], deep: [42, 88, '🐋'], cake: [14, 62, '🎂'] },
    roads: [['bedroom', 'observatory'], ['bedroom', 'spectrum'], ['bedroom', 'concert'], ['bedroom', 'deep'], ['bedroom', 'cake']],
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
  {
    id: 'tide',
    name: 'The Drowned Hour',
    tagline: 'a mystery by lantern-light',
    blurb: 'On this island the clocks go from eleven straight to midnight, and nobody will say why. Your lantern remembers.',
    icons: ['🏮', '🌊', '🕚'],
    card: ['#17264f', '#2f5d7c', '#e08a4e'],
    accent: '#d9702c',
    poster: [['🌕', 24, 15, 22], ['☁️', 70, 12, 20], ['🗼', 72, 36, 46], ['🕚', 22, 43, 22, -8], ['🌊', 22, 64, 34], ['🌊', 80, 66, 30], ['🏮', 50, 55, 28, 6], ['🐟', 44, 72, 12, 12]],
    start: 'vesper',
    scenes: ['vesper', 'glasshouse', 'archive', 'drowned', 'light'],
    stroll: true,
    chart: { vesper: [50, 54, '⚓'], glasshouse: [16, 34, '🥀'], archive: [84, 50, '🏛️'], drowned: [24, 84, '🫧'], light: [56, 14, '🗼'] },
    roads: [['vesper', 'glasshouse'], ['vesper', 'archive'], ['vesper', 'drowned'], ['vesper', 'light']],
    keepsakes: [
      k('⌚', 'Stopped Watch', 'Eleven exactly. It’s still ticking.'),
      k('🧤', 'One Glove', 'Stiff with salt. The other one went into the sea.'),
      k('📜', 'Passenger List', 'Thirty-two names. Someone has drawn a line under the last.'),
      k('🪆', 'Nesting Doll', 'The smallest one is missing.'),
      k('📓', 'Keeper’s Log', 'The last entry is at eleven. The ink has run.'),
      k('🛎️', 'Harbour Bell', 'Wrapped in cloth, so it couldn’t be rung.'),
      k('🖋️', 'The Mayor’s Pen', 'It signed one thing, and has been dry ever since.'),
      k('🪙', 'The Toll', 'What the sea was paid. It never spent it.'),
    ],
  },
  {
    id: 'river',
    name: 'What the River Carries',
    tagline: 'a journey in one direction',
    blurb: 'Carry the last of the ice down to the sea. The land wakes behind you, and everything you meet is thirsty.',
    icons: ['💧', '🏔️', '🌊'],
    card: ['#f7d9c4', '#6fb7b0', '#1e4f7a'],
    accent: '#12908f',
    poster: [['☀️', 78, 14, 18], ['🏔️', 36, 26, 62], ['🦅', 70, 32, 16, -10], ['🌳', 82, 50, 34], ['💧', 48, 52, 24], ['🦌', 20, 60, 22, -4], ['🌸', 64, 66, 13, 14], ['🪨', 38, 72, 14]],
    start: 'source',
    scenes: ['source', 'ridge', 'hollow', 'rootmother', 'rapids', 'saltsea'],
    stroll: true,
    oneWay: true,
    chart: { source: [50, 8, '🏔️'], ridge: [78, 28, '🌬️'], hollow: [22, 28, '🕳️'], rootmother: [50, 50, '🌳'], rapids: [50, 71, '🛶'], saltsea: [50, 92, '🌅'] },
    roads: [['source', 'ridge'], ['source', 'hollow'], ['ridge', 'rootmother'], ['hollow', 'rootmother'], ['rootmother', 'rapids'], ['rapids', 'saltsea']],
    keepsakes: [
      k('🧊', 'Old Ice', 'Ten thousand winters, and it fits in a pocket.'),
      k('🪈', 'Reed Flute', 'It only knows songs about water.'),
      k('🧭', 'Wind Compass', 'It points at whatever you’re walking away from.'),
      k('🥚', 'Warm Stone', 'You’re fairly sure it’s a stone.'),
      k('🦴', 'Carrier’s Bone', 'Somebody else got this far.'),
      k('🖐️', 'A Handprint', 'It lifted off the wall and came with you. It’s about your size.'),
      k('🌱', 'Her Seedling', 'In nine hundred years it will have opinions.'),
      k('🍯', 'Dark Honey', 'From flowers that stopped opening.'),
      k('🛶', 'Half a Canoe', 'The front half. It was in a hurry.'),
      k('🧂', 'A Pinch of Salt', 'The sea, with the water taken out.'),
    ],
  },
  {
    id: 'amber',
    name: 'Five Past Four',
    tagline: 'a wood that stopped the clock',
    blurb: 'Someone couldn’t bear for an afternoon to end, so it didn’t. Everything she kept is here, in amber. Your hands are warm.',
    icons: ['🕓', '🍂', '🤲'],
    card: ['#ffe2a0', '#e89a3c', '#8a4a1c'],
    accent: '#c4701a',
    poster: [['☀️', 76, 14, 22], ['🍂', 16, 16, 14, -18], ['🌳', 24, 38, 40], ['🌳', 80, 42, 34], ['🕓', 52, 32, 24, 6], ['🪁', 46, 12, 15, 12], ['👵', 40, 60, 24], ['🫖', 62, 63, 17], ['🐕', 82, 67, 17], ['🍁', 14, 68, 13, 20]],
    start: 'wood',
    scenes: ['wood', 'kitchen'],
    stroll: true,
    chart: { wood: [50, 62, '🍂'], kitchen: [50, 26, '🕯️'] },
    roads: [['wood', 'kitchen']],
    keepsakes: [
      k('🧦', 'Odd Sock', 'The other one is still on.'),
      k('📻', 'Kitchen Radio', 'It’s holding one note. It’s a good one.'),
      k('🗓️', 'Calendar', 'Every page says Tuesday.'),
      k('🎫', 'Two Tickets', 'They never went. They had a better time not going.'),
      k('🪡', 'A Darning Needle', 'Halfway through a stitch.'),
      k('🫖', 'The Good Teapot', 'For visitors. He counts you as one.'),
    ],
  },
  {
    id: 'lights',
    tongue: 'zh',
    name: { zh: '万家灯火', en: 'Ten Thousand Lights' },
    tagline: { zh: '除夕夜，字都跑了', en: 'the night the writing ran away' },
    blurb: { zh: '除夕夜，陈奶奶手一抖，春联上的字全跑了。拿着她的笔，写什么就有什么。', en: 'On New Year’s Eve, Grandma Chen’s hand shook and the characters ran off the page. Take her brush: whatever you write becomes real.' },
    icons: ['🏮', '🖌️', '🐉'],
    card: ['#ffb35c', '#c8321f', '#3a0d2e'],
    accent: '#c8321f',
    poster: [[gold('家'), 50, 30, 62], ['🏮', 14, 14, 19, -6], ['🏮', 86, 18, 15, 6], ['🐉', 78, 46, 34], ['👵🏻', 34, 60, 26], ['🖌️', 56, 62, 18, 18], ['🐼', 80, 68, 17], ['🥟', 14, 66, 15, -8], ['🎆', 16, 40, 18]],
    start: 'lane',
    scenes: ['lane', 'palace', 'cliffs', 'neon', 'train'],
    stroll: true,
    chart: { palace: [22, 26, gold('宫')], lane: [50, 52, '🏮'], cliffs: [26, 78, '⛰️'], neon: [80, 34, '🌃'], train: [72, 70, '🚄'] },
    roads: [['lane', 'palace'], ['lane', 'cliffs'], ['lane', 'neon'], ['neon', 'train'], ['train', 'lane']],
    keepsakes: [
      c('门', 'Door', '两扇，一左一右。开着。', 'Two leaves, left and right. Open.'),
      c('口', 'Mouth', '井口，路口，一张等着吃饺子的嘴。', 'The mouth of a well, of a lane, or of somebody waiting for dumplings.'),
      c('伞', 'Umbrella', '一把伞下面，站得下好几个人。', 'Room for several people under there.'),
      c('日', 'Sun', '中间那一横，是看久了留在眼睛里的。', 'The stroke in the middle is what stays in your eye from looking.'),
      c('石', 'Stone', '悬崖底下，掉了一块。', 'Something has fallen off a cliff.'),
      c('龟', 'Tortoise', '写得慢，活得也久。', 'Takes a long time to write. Takes a long time generally.'),
      c('山', 'Mountain', '三座峰。中间那座站得直。', 'Three peaks. The middle one is standing up straight.'),
      c('木', 'Tree', '两棵是林，三棵是森。', 'Two of them 林 make a wood. Three 森 make a forest.'),
      c('云', 'Cloud', '有“云”，也就快有“雨”了。', 'Where there’s cloud 云, rain 雨 isn’t far off.'),
      c('鱼', 'Fish', '年年有余：“鱼”和“余”，听起来一样。', 'Every year may there be fish: it sounds the same as “more than enough”.'),
      c('电', 'Electricity', '一道闪电，拖着尾巴。', 'A bolt of lightning, trailing its tail.'),
      c('月', 'Moon', '楼顶上的月亮，看着比别处近。', 'From a rooftop it looks nearer.'),
      c('雨', 'Rain', '窗户外面，四滴。', 'Four drops, outside a window.'),
      c('人', 'Person', '一撇一捺，互相靠着。', 'Two strokes, leaning on each other.'),
    ],
  },
  {
    id: 'workshop',
    name: 'The Workshop',
    tagline: 'where the pieces are made',
    blurb: 'Every material, every kind of writing, and an empty bench. Make anything out of anything, then walk round it.',
    icons: ['🧪', '🦊', '✨'],
    card: ['#33204f', '#8a4fa0', '#ffc48a'],
    accent: '#a04fc0',
    poster: [['✨', 20, 14, 14], ['💎', 74, 18, 24, 10], ['🦊', 48, 44, 46], ['🎨', 18, 48, 24, -10], ['🔨', 84, 52, 22, 14], ['🗿', 22, 68, 18], ['🧪', 76, 70, 16, 12]],
    start: 'workshop',
    scenes: ['workshop'],
    stroll: true,
    chart: { workshop: [50, 50, '🧪'] },
    roads: [],
    keepsakes: [],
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
