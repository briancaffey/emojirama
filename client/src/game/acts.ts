/**
 * Things people do with themselves. An act is a small pose in time, laid over
 * whatever else a piece is doing: `act: 'dance'` on anyone, and they dance.
 */
export interface Posture {
  lean: number;
  up: number;
  yaw: number;
  squash: number;
  flip: number;
}
const { sin, cos, abs, max, PI } = Math;
/** t in seconds; p is 0..2π, different for everyone. */
export const ACTS: Record<string, (t: number, p: number) => Partial<Posture>> = {
  walk: (t, p) => ({ lean: sin(t * 7 + p) * 0.09, up: abs(sin(t * 7 + p)) * 0.08 }),
  trot: (t, p) => ({ lean: sin(t * 12 + p) * 0.12, up: abs(sin(t * 12 + p)) * 0.12 }),
  /** In step with everyone else, because they've been practising. */
  dance: (t) => { const b = t * 3.4, k = Math.floor(b / PI) % 8; return { lean: sin(b) * 0.2, up: abs(sin(b)) * 0.2, yaw: k === 7 ? ((b % PI) / PI) * PI * 2 : 0, squash: 1 - 0.06 * abs(cos(b)) }; },
  taichi: (t, p) => ({ lean: sin(t * 0.7 + p * 0.1) * 0.22, up: 0.04 + sin(t * 0.7) * 0.04, yaw: sin(t * 0.35 + p * 0.1) * 0.7 }),
  nod: (t, p) => ({ flip: max(0, sin(t * 2.2 + p)) * 0.16 }),
  cook: (t, p) => ({ lean: sin(t * 9 + p) * 0.06, up: abs(sin(t * 4.5 + p)) * 0.05, flip: sin(t * 4.5 + p) * 0.08 }),
  laugh: (t, p) => ({ up: abs(sin(t * 9 + p)) * 0.07 * max(0, sin(t * 0.9 + p)), lean: sin(t * 9 + p) * 0.06 * max(0, sin(t * 0.9 + p)) }),
  wave: (t, p) => ({ lean: sin(t * 6 + p) * 0.2 }),
  look: (t, p) => ({ yaw: sin(t * 0.8 + p) > 0.55 ? 0.8 : sin(t * 0.8 + p) < -0.6 ? -0.8 : 0 }),
  flap: (t, p) => ({ squash: 1 + sin(t * 14 + p) * 0.13 }),
  pulse: (t, p) => ({ squash: 1 + sin(t * 2 + p) * 0.06 }),
  swing: (t, p) => ({ lean: sin(t * 1.5 + p) * 0.12 }),
  spin: (t, p) => ({ yaw: t * 1.6 + p }),
  robot: (t, p) => { const q = Math.round(sin(t * 1.4 + p) * 2) / 2; return { lean: q * 0.14, yaw: q * 0.5 }; },
};
