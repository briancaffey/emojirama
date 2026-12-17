import type { PackId } from '../engine/emoji';
import { defaultZones, type Zones } from '../engine/zones';
import type { StoredMap } from './explore';
import { worldById } from './worlds';
import type { LangChoice } from '../i18n';

export interface Save {
  v: 1;
  /** Which world this save belongs to; absent in saves from before there was more than one. */
  world?: string;
  name: string;
  avatar: string;
  scene: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  inv: Record<string, number>;
  flags: Record<string, true>;
  /** Keys of world items already picked up, as "scene/key". */
  taken: Record<string, true>;
  lexicon: string[];
  steps: number;
  coins: number;
  /** Everything you have ever held, for the album. */
  seen: Record<string, true>;
  nums: Record<string, number>;
  pet?: string;
  /** What has been explored of each scene. */
  maps?: Record<string, StoredMap>;
}

export interface Settings {
  pack: PackId;
  style: string;
  /** lively = quick skips with the odd flourish; the other two are the original single animations. */
  move: 'lively' | 'tunnel' | 'hop';
  /** How speech appears: typed out, or flashed one big word at a time. */
  talk: 'type' | 'flash';
  /** Words per minute for flashed speech. */
  wpm: number;
  /** Let the camera drift, lean and pull back on its own. */
  autoCam: boolean;
  /** The how-to-play overlay has been seen (or skipped). */
  tutorial: boolean;
  v: number;
  hand: 'right' | 'left';
  volume: number;
  /** Background music level, 0 = off. */
  music: number;
  camSpeed: number;
  /** Where on a touch screen each thing is done. */
  zones: Zones;
  /** Whether to draw those areas: never, as they're used, or always. */
  showZones: 'off' | 'touch' | 'on';
  /** flow = a held swipe keeps walking; step = one swipe, one step. */
  steer: 'flow' | 'step';
  /** What your own piece is made of. */
  finish: string;
  /** Read first, and underneath. `auto` follows the world. */
  lang: LangChoice;
  lang2: LangChoice | 'off';
  /** Write the sounds over Chinese. */
  pinyin: boolean;
  /** What the camera does when you arrive. */
  openings: 'full' | 'brief' | 'off';
}

export const DEFAULT_SETTINGS: Settings = { pack: 'native', style: 'chunky', move: 'lively', talk: 'type', wpm: 330, autoCam: true, tutorial: false, hand: 'right', volume: 0.6, music: 0.4, camSpeed: 1, v: 3, lang: 'auto', lang2: 'auto', pinyin: true, openings: 'full', zones: defaultZones(), showZones: 'touch', steer: 'flow', finish: 'plain' };

export function newSave(avatar = '🙂', name = 'Wanderer', world = 'home'): Save {
  return { v: 1, world, name, avatar, scene: worldById(world).start, x: -1, y: -1, hp: 5, maxHp: 5, inv: {}, flags: {}, taken: {}, lexicon: [], steps: 0, coins: 0, seen: {}, nums: {} };
}

/** Older saves predate coins and the album. */
export function migrate(s: Save): Save {
  s.coins ??= 0;
  s.nums ??= {};
  if (!s.seen) {
    s.seen = {};
    for (const k of Object.keys(s.inv)) s.seen[k] = true;
  }
  return s;
}

const SAVE_KEY = 'emojirama.save.v1';
/** The original world keeps its original key, so nobody's progress moves. */
export const saveKey = (world = 'home') => (world === 'home' ? SAVE_KEY : `${SAVE_KEY}.${world}`);
const WORLD_KEY = 'emojirama.world';
export const lastWorld = () => localStorage.getItem(WORLD_KEY) ?? 'home';
const SETTINGS_KEY = 'emojirama.settings.v1';
const TOKEN_KEY = 'emojirama.token';

export function loadLocalSave(world = lastWorld()): Save | null {
  try {
    const s = JSON.parse(localStorage.getItem(saveKey(world)) ?? 'null');
    return s && s.v === 1 ? migrate(s) : null;
  } catch {
    return null;
  }
}
export function storeLocalSave(s: Save) {
  try {
    localStorage.setItem(saveKey(s.world), JSON.stringify(s));
    localStorage.setItem(WORLD_KEY, s.world ?? 'home');
  } catch {
    /* private mode */
  }
}
export function clearLocalSave(world = 'home') {
  localStorage.removeItem(saveKey(world));
}

export function loadSettings(): Settings {
  try {
    const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    // when a default changes, settings saved before it take the new one once
    if (!(stored.v >= 2)) delete stored.move;
    if (!(stored.v >= 3)) delete stored.style;
    delete stored.cruise;
    return { ...DEFAULT_SETTINGS, ...stored, zones: { ...defaultZones(stored.hand), ...stored.zones }, v: 3 };
  } catch {
    return { ...DEFAULT_SETTINGS, zones: defaultZones() };
  }
}
export function storeSettings(s: Settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
