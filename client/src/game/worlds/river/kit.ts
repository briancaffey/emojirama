import { blend, clamp01, SceneBuilder, says, stand, step, Surf, type EntDef, type G } from '../art';
import type { TalkFn } from '../../types';

/**
 * WHAT THE RIVER CARRIES
 *
 * Every so often the last ice gives up one drop, and somebody carries it down
 * to the sea. Nobody has ever said it has to arrive full. The game is four
 * mouthfuls of water and everyone you could give one to; it never tells you
 * what they are worth.
 */
export const FULL = 4;
export const left = (g: G) => FULL - g.num('given');
export const GIFTS = ['fawn', 'eagle', 'newt', 'root'] as const;
export const gave = (g: G, who: string) => g.flag('gave_' + who);
export const FRIEND: Record<string, string> = { fawn: '🦌', eagle: '🦅', newt: '🦎' };

export function give(g: G, who: string, n = 1) {
  g.set('gave_' + who);
  g.setNum('given', g.num('given') + n);
  const p = g.where();
  g.ripple(p.x, p.y, 0.7);
  g.burst(p.x, p.y, ['💧', '✨', '🌱'], 16, { up: 1, speed: 3.6 });
  [0, 2, 4, 7].forEach((d, i) => g.note(d, 'bell', i * 0.1));
  if (FRIEND[who]) g.follow(FRIEND[who]);
}
export const holding = (g: G) => ['Your hands are empty, and still a bit wet.', 'One mouthful left.', 'Half of it left.', 'A little gone.', 'All of it, so far.'][left(g)];

export const someone = (b: SceneBuilder, x: number, y: number, e: string, name: string, talk: string[] | TalkFn, d: Partial<EntDef> = {}) =>
  stand(b, x, y, e, { name, talk: Array.isArray(talk) ? says(...talk) : talk, ...d });

/** Everything slopes to the sea, so the camera looks that way too. */
export const DOWNHILL = Math.PI + Math.PI / 6;

/**
 * Ash until you have passed. `lush` is what each tile would rather be; the
 * colour it wears until then is worked out from it.
 */
export const ash = (hex: number) => blend(blend(hex, 0x8d8a96, 0.78), 0x5f5c6c, 0.18);
export function waking(lush: (x: number, y: number) => number, wet: (x: number, y: number) => boolean) {
  return (x: number, y: number) => (wet(x, y) ? { color: 0x4fb8d8, surf: Surf.Water } : { color: lush(x, y), surf: Surf.Meadow });
}
/** Flowers that were only waiting. */
export function sow(b: SceneBuilder, kinds: string[], density: number, ok: (x: number, y: number) => boolean = () => true) {
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const t = b.get(x, y);
    if (!t?.walk || t.surf === Surf.Veil || b.r(x, y, 61) > density || !ok(x, y) || b.ents.some((e) => e.x === x && e.y === y)) continue;
    b.put({ e: kinds[Math.floor(b.r(x, y, 62) * kinds.length)], x, y, ghost: true, bloom: true, size: 0.5 + b.r(x, y, 63) * 0.35, sway: 1.5 });
  }
}
export { clamp01, step };
