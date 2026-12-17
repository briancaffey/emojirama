import { blend, grain, inlay, relief, SceneBuilder, says, stand as place, Surf, type EntDef, type G } from '../art';
import { ink, type InkOpts } from '../../../engine/ink';
import { inLang, type Text } from '../../../i18n';
import { pinyinOf } from '../../../i18n/zh/reading';
import type { Film, Frame } from '../../cinema';
import type { TalkFn, Tile } from '../../types';

/**
 * 万家灯火 · TEN THOUSAND LIGHTS
 *
 * New Year's Eve. Every year Grandma Chen writes the red banners for every door
 * in the lane. This year her hand shook, and the characters walked off the
 * paper. You have her brush: write a character where its ghost is, and it turns
 * into the thing it means.
 *
 * Five are missing from her own door: 万 家 灯 火, and one she hasn't
 * admitted to, 回, "come back".
 */
/** Stand something here. Two things that are never there at once may share a tile. */
export function stand(b: SceneBuilder, x: number, y: number, e: string, d: Partial<EntDef> = {}): EntDef {
  const tx = Math.round(x), ty = Math.round(y), others = d.when && !d.ghost ? b.ents.filter((o) => o.when && o.x === tx && o.y === ty) : [];
  const def = place(b, x, y, e, d);
  for (const o of others) if (!b.ents.includes(o)) b.ents.push(o);
  return def;
}
export const t = (zh: string, en: string): Text => ({ zh, en });

export const RED = 0xb5261c, GOLD = 0xf6bd3c, INK = 0x1c1614, PAPER = 0xd3281c, JADE = 0x4fb08a, BRICK = 0x9d9c9c, TILE = 0x6d7480, MARBLE = 0xf1ece0;

// ------------------------------------------------------------ the five

export const FIVE = ['万', '家', '灯', '火', '回'] as const;
export type Five = (typeof FIVE)[number];
export const FLAG: Record<Five, string> = { 万: 'wan', 家: 'jia', 灯: 'deng', 火: 'huo', 回: 'hui' };
export const caught = (g: G, c: Five) => g.flag(FLAG[c]);
export const four = (g: G) => FIVE.slice(0, 4).filter((c) => caught(g, c)).length;
export const brush = (g: G) => g.flag('brush');
export const done = (g: G) => g.flag('done');

export const gold = (c: string, o: InkOpts = {}) => ink(c, { color: GOLD, ...o });
export const red = (c: string, o: InkOpts = {}) => ink(c, { color: PAPER, ...o });
/** Black on red paper, the way it goes on a door. */
export const fu = (c: string) => ink(c, { plate: 'diamond', color: INK, paper: PAPER, edge: GOLD, face: 'kai' });
export const sign = (c: string, paper = 0x1f3a5c, color = GOLD) => ink(c, { plate: 'sign', color, paper, edge: GOLD, across: true });
export const banner = (c: string) => ink(c, { plate: 'scroll', color: INK, paper: PAPER, edge: GOLD, face: 'kai' });

/** One of the five has been found: it hangs in the air, says what it is, and goes into your sleeve. */
export async function take(g: G, c: Five, line: Text, at: [number, number]) {
  g.set(FLAG[c]);
  await g.play([
    { cam: { on: at, up: 1.4, yaw: 8, pitch: 16, dist: 9, lens: 40, blur: 0.7 }, for: 1.5, and: true },
    { wait: 0.7 },
    { do: (g) => { g.burst(at[0], at[1], [gold(c), gold(c), '✨', '🎊'], 26, { up: 1.4, speed: 4, gravity: 3, life: 2.2, size: 0.6 }); g.ripple(at[0], at[1], 0.9); [0, 2, 4, 7, 9].forEach((n, i) => g.note(n, i < 4 ? 'pluck' : 'bell', i * 0.11)); } },
    { title: { zh: c, en: c }, sub: line },
    { cam: { yaw: 70, pitch: 24, dist: 12 }, for: 2.8 },
  ]);
  g.refresh();
}

// ------------------------------------------------------------ writing things into being

export interface Spell {
  c: string;
  flag: string;
  x: number;
  y: number;
  name: Text;
  /** What the camera does, and what else happens, once it is written. */
  film?: Film;
  then?: (g: G) => void | Promise<void>;
  size?: number;
  when?: (g: G) => boolean;
}
const SPELLS = new Map<string, Spell[]>();

/** A faint character on the ground, waiting for ink. */
export function spell(b: SceneBuilder, s: Spell) {
  SPELLS.set(b.id, [...(SPELLS.get(b.id) ?? []), s]);
  const open = (g: G) => !g.flag(s.flag) && (s.when?.(g) ?? true);
  stand(b, s.x, s.y, gold(s.c, { face: 'kai' }), {
    key: 'spell:' + s.flag, name: s.name, size: s.size ?? 1.25, fx: 'ghost', glow: 2.4, when: open, mark: (g) => (brush(g) ? '🖌️' : null),
    poke: (g) => void write(g, s),
  });
}
let writing = false;
async function write(g: G, s: Spell) {
  if (writing || g.flag(s.flag)) return;
  if (!brush(g)) {
    g.toast(t('一个淡淡的字。得有支笔才行。', 'A faint character. You’d need a brush.'), '👻');
    return;
  }
  writing = true;
  const { x, y } = s;
  await g.play([
    { cam: { on: [x, y], up: 1, pitch: 22, dist: 10, lens: 42, blur: 0.65 }, for: 0.9 },
    { do: (g) => {
      g.set(s.flag);
      g.refresh();
      [0, 4, 7].forEach((n, i) => g.note(n, 'pluck', i * 0.09));
      g.burst(x, y, [ink(s.c, { color: INK, face: 'kai' }), gold(s.c, { face: 'kai' }), '✨'], 22, { up: 1, speed: 3.4, gravity: 2.4, life: 2, size: 0.55 });
      g.ripple(x, y, 1.1);
    } },
    { title: { zh: s.c, en: s.c }, sub: { zh: pinyinOf(s.c)[0][1] ?? '', en: inLang(s.name, 'en') ?? '' } },
    ...(s.film ?? [{ cam: { dist: 24, pitch: 38, lens: 30, blur: 0 }, for: 1.8 }]),
  ]);
  writing = false;
  await s.then?.(g);
  g.refresh();
}
/** The brush: writes the nearest waiting character, or just flicks ink about. */
export function useBrush(g: G) {
  const p = g.where();
  const s = (SPELLS.get(p.scene) ?? []).find((s) => !g.flag(s.flag) && (s.when?.(g) ?? true) && Math.hypot(s.x - p.x, s.y - p.y) < 3.2);
  if (s) return void write(g, s);
  g.burst(p.x, p.y, ['点', '横', '竖', '撇', '捺'].map((c) => ink(c, { color: INK, face: 'kai' })), 6, { up: 1, size: 0.42, speed: 2 });
  g.note(Math.floor(g.rand() * 8), 'pluck');
}

// ------------------------------------------------------------ buildings

export interface Hall {
  wall?: number;
  roof?: number;
  /** Height of the walls, and of the roof above them. */
  h?: number;
  rise?: number;
  skin?: Surf;
  wallSkin?: Surf;
  windows?: string[];
  glow?: number;
  /** Beasts along the ridge. */
  ridge?: string[];
  /** Which way the ridge runs. */
  turn?: boolean;
}
export const LATTICE = ['田', '囍', ' ', '田', ' '].map((c) => (c === ' ' ? c : ink(c, { color: 0xffc766 })));
/** A building with a swept roof: shallow at the eaves, steep at the ridge, and turned up at the corners. */
export function hall(b: SceneBuilder, x: number, y: number, w: number, d: number, o: Hall = {}) {
  const base = b.get(x, y)?.h ?? 0, h = o.h ?? 1.5, rise = o.rise ?? 0.5 + Math.min(w, d) * 0.2, wall = o.wall ?? BRICK, roof = o.roof ?? TILE;
  const half = Math.max(0.5, ((o.turn ? w : d) - 1) / 2);
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const X = x + i, Y = y + j, over = o.turn ? Math.min(i, w - 1 - i) : Math.min(j, d - 1 - j), along = o.turn ? Math.min(j, d - 1 - j) : Math.min(i, w - 1 - i);
    const k = Math.min(1, over / half), end = along === 0;
    b.clearAt(X, Y);
    b.ground(X, Y, base + h + 0.3 + rise * Math.pow(k, 1.45) + (end ? 0.16 + (over === 0 ? 0.22 : 0) : 0), grain(b, X, Y, k > 0.98 ? blend(roof, 0xffffff, 0.12) : roof, 0.04), false, o.skin ?? Surf.Glaze);
    const T = b.get(X, Y)!;
    T.post = { base: base + h, color: grain(b, X, Y, wall, 0.03), width: 0.975, surf: o.wallSkin ?? Surf.Brick };
    if (o.windows) T.glyph = { side: o.windows, paint: true, glow: o.glow ?? 0.9 };
  }
  (o.ridge ?? []).forEach((e, i, all) => {
    const u = all.length === 1 ? 0.5 : i / (all.length - 1);
    stand(b, o.turn ? x + half : x + u * (w - 1), o.turn ? y + u * (d - 1) : y + half, e, { size: 0.8, ghost: true, fx: 'gold', sway: 0, bob: 0 });
  });
}
/** A pillar you can read, a character to every block of it. */
export function pillar(b: SceneBuilder, x: number, y: number, text: string, color = RED, o: { ink?: number; glow?: number; surf?: Surf; face?: 'kai' | 'song' | 'hei' } = {}) {
  const base = b.get(x, y)?.h ?? 0, n = [...text].length;
  b.clearAt(x, y);
  b.ground(x, y, base + n + 0.12, color, false, o.surf ?? Surf.Lacquer);
  b.get(x, y)!.glyph = { side: [...text].map((c) => ink(c, { color: o.ink ?? 0xffd468, face: o.face ?? 'kai' })), read: true, paint: true, glow: o.glow ?? 0.8 };
}
/** A memorial arch: two readable pillars, and a board between them. */
export function arch(b: SceneBuilder, x: number, y: number, span: number, board: string, left: string, right: string, d: Partial<EntDef> = {}) {
  pillar(b, x, y, right);
  pillar(b, x + span, y, left);
  stand(b, x + span / 2, y, sign(board), { ghost: true, size: span * 1.15, off: [0, [...left].length + 0.1, 0], sway: 0, bob: 0, glow: 3, fx: 'lit', ...d });
}
/** Lanterns on a string. */
export function lanterns(b: SceneBuilder, x0: number, y0: number, x1: number, y1: number, h = 3.2, things = ['🏮'], every = 1.7) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / every));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    stand(b, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, things[i % things.length], { ghost: true, size: 0.75, sway: 2, glow: i % 2 ? 2.6 : undefined, off: [0, h - Math.sin(u * Math.PI) * 0.8 - (b.get(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u))?.h ?? 0), 0] });
  }
}

// ------------------------------------------------------------ people

export const who = (b: SceneBuilder, x: number, y: number, e: string, name: Text, talk: Text[] | TalkFn, d: Partial<EntDef> = {}) =>
  stand(b, x, y, e, { name, act: 'nod', talk: Array.isArray(talk) ? says(...talk) : talk, ...d });

/** People walking round a route. They stop for you. */
export function crowd(b: SceneBuilder, pts: [number, number][], people: string[], o: { speed?: number; act?: string; size?: number; from?: number } = {}) {
  people.forEach((e, i) => b.put({ e, x: Math.round(pts[0][0]), y: Math.round(pts[0][1]), ghost: true, size: o.size ?? 0.95, act: o.act ?? 'walk', track: { pts, speed: (o.speed ?? 0.9) * (0.88 + b.r(i, pts.length, 91) * 0.24), phase: (o.from ?? 0) + i / people.length } }));
}
/** There and back again, keeping to one side each way. */
export function stroll(pts: [number, number][], side = 0.3): [number, number][] {
  const out: [number, number][] = [], back: [number, number][] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    const nx = (-(c[1] - a[1]) / l) * side, ny = ((c[0] - a[0]) / l) * side;
    out.push([p[0] + nx, p[1] + ny]);
    back.unshift([p[0] - nx, p[1] - ny]);
  });
  return [...out, ...back];
}
export const WALKERS = ['🚶🏻', '🚶🏻‍♀️', '🧍🏻', '🧍🏻‍♀️', '🏃🏻', '👩‍❤️‍👨', '🚶🏼‍♂️', '🏃🏻‍♀️', '🧑🏻‍🦯', '👩🏻‍🦽', '👭🏻', '🧑🏻‍🍼'];

export const wide = (b: SceneBuilder, x0: number, y0: number, x1: number, y1: number, fn: (x: number, y: number, t: Tile) => void) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const T = b.get(x, y); if (T) fn(x, y, T); }
};
/** The way to somewhere else: a gate you walk into, with its name above it. */
export function way(b: SceneBuilder, x: number, y: number, e: string, to: string, spawn: string, board: string, name: Text, d: Partial<EntDef> = {}) {
  b.clearAt(x, y);
  b.put({ e, x, y, size: 2.1, name, portal: { to, spawn }, tall: true, landmark: true, glow: 3, sway: 0, ...d });
  stand(b, x, y, sign(board), { ghost: true, size: 2.1, off: [0, 2.1, 0], sway: 0, fx: 'lit' });
}

/** An ordinary way for a place to open here: start on something, then find the player. */
export const reveal = (from: Frame, via: Frame[], walk: [number, number][], seconds = 5.5): Film => [
  { cut: from },
  { cam: [...via, { on: 'player', up: 0, by: undefined, yaw: 30, pitch: 42.4, dist: 23, lens: 30, roll: 0, blur: 0 }], for: seconds, and: true },
  { wait: seconds * 0.42 },
  { walk, pace: 0.26 },
];
export { inlay, relief };
