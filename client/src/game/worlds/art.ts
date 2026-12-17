/**
 * The paintbox: colour ramps, polar geometry and emoji sculpture. Scenes are
 * written as short recipes over these, so a whole place is a few kilobytes of
 * source rather than megabytes of map.
 */
import { SceneBuilder, tweak, type LegendFn } from '../builder';
import type { EntDef, G, SceneData } from '../types';
import type { Voice } from '../../engine/audio';
import { Surf } from '../../engine/terrain';
import { keepsake } from './index';
import type { Text } from '../../i18n';

export const TAU = Math.PI * 2;

// ------------------------------------------------------------ colour

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const labCache = new Map<number, [number, number, number]>();
function oklab(hex: number): [number, number, number] {
  let v = labCache.get(hex);
  if (!v) {
    const r = toLin(((hex >> 16) & 255) / 255), g = toLin(((hex >> 8) & 255) / 255), b = toLin((hex & 255) / 255);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    v = [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
    labCache.set(hex, v);
  }
  return v;
}
/** Blend two colours the way eyes do (through OKLab), so gradients never go muddy in the middle. */
export function blend(a: number, b: number, t: number): number {
  const p = oklab(a), q = oklab(b);
  const L = p[0] + (q[0] - p[0]) * t, A = p[1] + (q[1] - p[1]) * t, B = p[2] + (q[2] - p[2]) * t;
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const ch = (c: number) => Math.round(Math.min(1, Math.max(0, toSrgb(Math.max(0, c)))) * 255);
  return (ch(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) << 16) | (ch(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) << 8) | ch(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
}
/** A colour somewhere along a list, t in 0..1. */
export function ramp(cols: number[], t: number): number {
  const u = Math.min(0.9999, Math.max(0, t)) * (cols.length - 1);
  const i = Math.floor(u);
  return blend(cols[i], cols[i + 1], u - i);
}
/** The same, but the list is a circle. */
export function wheel(cols: number[], t: number): number {
  const u = (((t % 1) + 1) % 1) * cols.length;
  const i = Math.floor(u);
  return blend(cols[i], cols[(i + 1) % cols.length], u - i);
}
/** Hand-mixed paint: no two blocks are exactly the same shade. */
export const grain = (b: SceneBuilder, x: number, y: number, hex: number, amt = 0.03) => tweak(hex, (b.r(x, y, 5) - 0.5) * amt);

// ------------------------------------------------------------ geometry

/** Distance, and angle in turns (0..1, clockwise on the board from east). */
export function polar(x: number, y: number, cx: number, cy: number) {
  const dx = x - cx, dy = y - cy;
  const a = Math.atan2(dy, dx) / TAU;
  return { r: Math.hypot(dx, dy), a: a < 0 ? a + 1 : a };
}
export const at = (cx: number, cy: number, r: number, a: number): [number, number] => [cx + Math.cos(a * TAU) * r, cy + Math.sin(a * TAU) * r];
/** Shortest distance between two angles, in turns. */
export const apart = (a: number, b: number) => {
  const d = Math.abs(a - b) % 1;
  return Math.min(d, 1 - d);
};
export const step = (v: number, q = 0.25) => Math.round(v / q) * q;
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** A closed loop of points for things that travel. */
export const loopPts = (cx: number, cy: number, r: number, n = 24, ry = r): [number, number][] =>
  Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * TAU) * r, cy + Math.sin((i / n) * TAU) * ry]);

/** Paint every tile of the grid. */
export function paint(b: SceneBuilder, fn: LegendFn) {
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) fn(b, x, y);
}

/** Stand a piece at an exact (fractional) spot. Solid unless told otherwise. */
export function stand(b: SceneBuilder, x: number, y: number, e: string, d: Partial<EntDef> = {}): EntDef {
  const tx = Math.round(x), ty = Math.round(y);
  const o = d.off ?? [0, 0, 0];
  const off: [number, number, number] = [x - tx + o[0], o[1], y - ty + o[2]];
  const def: EntDef = { e, x: tx, y: ty, ...d };
  if (Math.abs(off[0]) > 0.01 || off[1] || Math.abs(off[2]) > 0.01) def.off = off;
  else delete def.off;
  if (!def.ghost) b.clearAt(tx, ty);
  return b.put(def);
}
/** An emoji laid into the ground. */
export const inlay = (b: SceneBuilder, x: number, y: number, e: string, size = 0.9, spin = 0, d: Partial<EntDef> = {}) =>
  stand(b, x, y, e, { flat: true, ghost: true, size, spin, ...d });

/** Pieces evenly round a circle. */
export function ringOf(cx: number, cy: number, r: number, n: number, fn: (i: number, x: number, y: number, a: number) => void, from = 0) {
  for (let i = 0; i < n; i++) {
    const a = (from + i / n) % 1;
    const [x, y] = at(cx, cy, r, a);
    fn(i, x, y, a);
  }
}

// ------------------------------------------------------------ sculpture

export interface TreeOpts {
  trunk?: number;
  h?: number;
  r?: number;
  n?: number;
  size?: number;
  /** Deeper emoji lower down, lighter on top. */
  leaves: string[];
  flat?: number;
  fall?: string[];
  note?: number;
  voice?: Voice;
  extra?: (g: G, x: number, y: number) => void;
  name?: string;
}
/**
 * A tree made of other things: a block trunk with a cloud of emoji for a crown.
 * Touch it and the whole crown shivers and sheds.
 */
export function puffTree(b: SceneBuilder, x: number, y: number, o: TreeOpts) {
  const under = b.get(x, y), base = under?.h ?? 0, soil = under?.color ?? 0x8fd077;
  const h = o.h ?? 2.2, r = o.r ?? 1.35, n = Math.round((o.n ?? 15) * 1.25), size = (o.size ?? 1.3) * 1.12;
  b.clearAt(x, y);
  b.ground(x, y, base + h, grain(b, x, y, o.trunk ?? 0x7a4a38, 0.08), false);
  b.get(x, y)!.post = { base, color: soil, width: 0.3 + r * 0.06 };
  const group = `tree:${x},${y}`;
  const fall = o.fall ?? o.leaves;
  const spin = b.r(x, y, 41);
  for (let i = 0; i < n; i++) {
    // points spread evenly over a squashed dome (the underside is never seen, so it isn't planted)
    const u = 1 - (1.55 * (i + 0.5)) / n, q = Math.sqrt(1 - u * u), a = (i * 0.381966 + spin) * TAU;
    const wob = 0.85 + b.r(x * 7 + i, y, 42) * 0.3;
    const off: [number, number, number] = [Math.cos(a) * q * r * wob, u * r * (o.flat ?? 0.62) + r * 0.35 - 0.55, Math.sin(a) * q * r * wob];
    const e = o.leaves[Math.min(o.leaves.length - 1, Math.floor(((1 - u) / 1.56) * o.leaves.length * 0.999))];
    const def: EntDef = { e, x, y, off, ghost: i > 0, size: size * (0.85 + b.r(x + i, y * 3, 43) * 0.35), sway: 0.9, group, tall: true };
    if (i === 0) {
      def.name = o.name;
      def.poke = (g) => {
        g.nudge(group);
        g.burst(x, y, fall, 16, { up: 0.4, speed: 2.6, gravity: 2.4, life: 2.4, size: 0.42 });
        g.note(o.note ?? ((x + y) % 7) + 2, o.voice ?? 'bell');
        o.extra?.(g, x, y);
      };
    }
    b.put(def);
  }
}

/** Seigaiha, "blue sea waves": which band of which overlapping fan a tile falls on (0 at the heart of a fan). */
export function scales(x: number, y: number, w = 8, lap = 3): number {
  // fans nearer the viewer lie on top, so look for the frontmost one that covers this tile
  for (let k = Math.floor(y / lap) + 2; k >= Math.floor(y / lap); k--) {
    const cy = k * lap, cx = Math.round((x - (k & 1 ? w / 2 : 0)) / w) * w + (k & 1 ? w / 2 : 0);
    const d = Math.hypot(x - cx, y - cy);
    if (y <= cy && d <= w / 2 + 0.35) return d;
  }
  return w / 2;
}

/** A drooping string of things between two points in the air. */
export function garland(b: SceneBuilder, x0: number, y0: number, x1: number, y1: number, things: string[], h = 3, sag = 0.9, every = 0.9, size = 0.6) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.max(2, Math.round(len / every));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    const tx = Math.round(x), ty = Math.round(y);
    const ground = b.get(tx, ty)?.h ?? 0;
    b.put({ e: things[i % things.length], x: tx, y: ty, ghost: true, size, sway: 2, off: [x - tx, h - ground - Math.sin(t * Math.PI) * sag, y - ty] });
  }
}

// ------------------------------------------------------------ things that answer

/** Something that rings when touched. */
export const chime = (deg: number, voice: Voice = 'bell', bits: string[] = ['🎵', '✨'], more?: (g: G, e: { x: number; y: number }) => void): EntDef['poke'] => (g, p) => {
  g.note(deg, voice);
  g.burst(p.x, p.y, bits, 8, { up: 0.9, size: 0.36 });
  g.ripple(p.x, p.y, 0.22);
  more?.(g, p);
};

/** Hide one of the world's keepsakes here. */
export function keep(b: SceneBuilder, x: number, y: number, e: string, d: Partial<EntDef> = {}) {
  const t = b.get(x, y);
  if (t) t.walk = true;
  b.clearAt(x, y);
  b.put({ key: 'keep:' + e, e, x, y, item: true, size: 0.85, name: keepsake(e)?.name ?? '', mark: () => '✨', ...d });
}

/** A gate, door or opening you walk into. */
export function door(b: SceneBuilder, x: number, y: number, e: string, to: string, spawn: string, name: Text, d: Partial<EntDef> = {}) {
  b.clearAt(x, y);
  b.put({ e, x, y, size: 1.9, name, portal: { to, spawn }, tall: true, ...d });
}

/** Someone with a line or two. The line changes each time. */
export const says = (...ls: Text[]): EntDef['talk'] => {
  let i = 0;
  return async (_g, say) => {
    await say(ls[i++ % ls.length]);
  };
};

export const sea = (hex: number, h = -0.5): LegendFn => (b, x, y) => b.ground(x, y, h, grain(b, x, y, hex, 0.04), false, Surf.Water);

/** Writing that stands off a wall, or up out of the ground: one character (or emoji), `size` tiles across. */
export function relief(b: SceneBuilder, e: string, x: number, y: number, h: number, size: number, face: 'south' | 'east' | 'top', o: { glow?: number; until?: string } = {}) {
  const i = { e, x: x + (face === 'east' ? 0.5 : 0), y: y + (face === 'south' ? 0.5 : 0), h, size, face, ...o };
  const r = Math.ceil(size / 2);
  for (let k = -r; k <= r; k++) for (let j = face === 'top' ? -r : 0; j <= (face === 'top' ? r : 0); j++) {
    const t = b.get(Math.round(x + (face === 'east' ? 0 : k)), Math.round(y + (face === 'east' ? k : j)));
    if (t) t.inside = i;
  }
}

export { SceneBuilder, tweak, Surf };
export type { LegendFn, EntDef, G, SceneData };
