import { at, grain, SceneBuilder, says, stand, Surf, type EntDef, type G } from '../art';
import type { Look, TalkFn } from '../../types';

/**
 * THE DROWNED HOUR
 *
 * Thirty years ago the keeper of the light saw a child in the water, took the
 * flame out of the great lamp to see by, and went in after it. She saved the
 * child. The ship that was following the light did not see the rocks. The
 * town could not bear that hour, and asked the sea to take it away.
 *
 * The sea took exactly what it was offered. The lantern you have carried all
 * your life is that flame; where it shines, the hour is still there.
 */
export const LAMP = 'lamp';
export const lit = (g: G) => g.flag(LAMP);
export const unlit = (g: G) => !g.flag(LAMP);
export const ended = (g: G) => g.flag('relit') || g.flag('snuffed') || g.flag('shared');
export const MEMORIES = ['⌚', '🧤', '📜', '🪆', '📓'];
export const SECRETS = ['🛎️', '🖋️', '🪙'];
export const known = (g: G) => MEMORIES.filter((m) => g.has(m)).length;
/** You have everything you need to say all of it out loud. */
export const ready = (g: G) => g.has('📜') && g.has('🪆') && g.has('🛎️') && g.flag('ines');

/** Weather can't ask about the story, so the light tells it. */
export const air = { storm: false };
export const light = (now: Look, then: Look, after?: Look) => (g: G): Look => {
  const t = lit(g);
  air.storm = t && !ended(g);
  return ended(g) && !g.flag('snuffed') && after ? after : t ? { ...now, ...then } : now;
};

/** Someone from the missing hour: only there by lantern-light. */
export const echo = (b: SceneBuilder, x: number, y: number, e: string, name: string, talk: string[] | TalkFn, d: Partial<EntDef> = {}) =>
  stand(b, x, y, e, { name, fx: 'memory', glow: 2.2, when: (g) => lit(g) && !g.flag('snuffed'), talk: Array.isArray(talk) ? says(...talk) : talk, ...d });
/** Someone who is here now, and can't see what the lantern sees. */
export const person = (b: SceneBuilder, x: number, y: number, e: string, name: string, talk: string[] | TalkFn, d: Partial<EntDef> = {}) =>
  stand(b, x, y, e, { name, talk: Array.isArray(talk) ? says(...talk) : talk, ...d });

/** A house of blocks: lit windows, and a roof set in a little from the walls. */
export function house(b: SceneBuilder, x: number, y: number, w: number, d: number, h: number, wall: number, roof: number, glow = 0.8, windows = ['🟨', '🟧', ' ', ' ', ' ']) {
  const base = b.get(x, y)?.h ?? 0;
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const tx = x + i, ty = y + j, mid = Math.min(i, w - 1 - i, j, d - 1 - j);
    b.clearAt(tx, ty);
    b.ground(tx, ty, base + h + 0.5 + mid * 0.6, grain(b, tx, ty, roof, 0.05), false);
    const t = b.get(tx, ty)!;
    t.post = { base: base + h, color: grain(b, tx, ty, wall, 0.03), width: 0.9 };
    t.glyph = { side: windows, paint: true, glow };
  }
}
/** Tiles from one spot to another, stepping only along the grid. */
export function line(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const out: [number, number][] = [[x0, y0]], n = Math.abs(x1 - x0) + Math.abs(y1 - y0);
  let x = x0, y = y0;
  for (let i = 0; i < n; i++) {
    const tx = Math.abs(x1 - x) * Math.abs(y1 - y0), ty = Math.abs(y1 - y) * Math.abs(x1 - x0);
    if (x !== x1 && (tx >= ty || y === y1)) x += Math.sign(x1 - x);
    else y += Math.sign(y1 - y);
    out.push([x, y]);
  }
  return out;
}
/** Ground that is only there in the missing hour. Leaves alone whatever you could already stand on. */
export function remembered(b: SceneBuilder, pts: [number, number][], h: number, color = 0xffc98a) {
  for (const [x, y] of pts) if (!b.get(x, y)?.walk) b.lift(x, y, LAMP, h, { color, walk: true, surf: Surf.Memory });
}
/** A way that is always there, if you happen to notice it. */
export function veiled(b: SceneBuilder, pts: [number, number][], h: number) {
  for (const [x, y] of pts) if (!b.get(x, y)?.walk) b.ground(x, y, h, 0xb9c8ff, true, Surf.Veil);
}
export const lampPost = (b: SceneBuilder, x: number, y: number, r = 5) => stand(b, x, y, '🏮', { size: 0.8, glow: r, name: 'Lamp', sway: 0.6, poke: (g, p) => { g.note(4, 'bell'); g.burst(p.x, p.y, ['✨'], 5); } });
export { at };
