import type { PieceRenderer } from '../engine/pieces';
import { STROKES } from '../data/strokes';
import { finishIndex } from '../engine/finishes';
import { ink } from '../engine/ink';

/** A drone show: lights over a city, flying from one written character to the next. They always face whoever is watching. */
export interface DroneShow {
  at: [number, number, number];
  size: number;
  /** Characters, from data/strokes.ts. */
  show: string[];
  /** Seconds on each. */
  every: number;
  colors: number[];
  n?: number;
}

const dots = new Map<string, [number, number][]>();
/** Evenly spread points over the strokes of a character, -0.5..0.5 each way. */
function points(ch: string, n: number): [number, number][] {
  const id = ch + n, had = dots.get(id);
  if (had) return had;
  const rows = STROKES[ch] ?? STROKES['福'], on: [number, number][] = [], W = rows[0].length * 4;
  rows.forEach((r, y) => { const bits = parseInt(r, 16); for (let x = 0; x < W; x++) if ((bits >> (W - 1 - x)) & 1) on.push([x / W - 0.5, 0.5 - y / rows.length]); });
  const out = Array.from({ length: n }, (_, i) => on[Math.floor((i / n) * on.length)]);
  dots.set(id, out);
  return out;
}

export class Drones {
  private t = 0;
  constructor(readonly s: DroneShow) {}
  draw(P: PieceRenderer, dt: number, yaw: number) {
    const s = this.s, n = s.n ?? 130;
    this.t += dt;
    const i = Math.floor(this.t / s.every), f = this.t / s.every - i;
    const a = points(s.show[(i + s.show.length - 1) % s.show.length], n), b = points(s.show[i % s.show.length], n);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), c0 = s.colors[(i + s.colors.length - 1) % s.colors.length], c1 = s.colors[i % s.colors.length];
    for (let k = 0; k < n; k++) {
      // each sets off when the one beside it does, and swings out on the way
      const j = (k * 7) % n, go = Math.min(1, Math.max(0, f * 4.2 - (k / n) * 0.9)), e = go * go * (3 - 2 * go), arc = Math.sin(e * Math.PI);
      const u = (a[j][0] + (b[k][0] - a[j][0]) * e) * s.size, v = (a[j][1] + (b[k][1] - a[j][1]) * e) * s.size + Math.sin(this.t * 1.3 + k) * 0.05, w = arc * (2 + (k % 5)) * 0.8;
      P.add(DOT(e < 0.5 ? c0 : c1), s.at[0] + cy * u + sy * w, s.at[2] + v, s.at[1] - sy * u + cy * w, 0.55 + arc * 0.15, 1, 0, 0, 0, 1, 0, 1, 0, LIT);
    }
  }
}
const LIT = finishIndex('lit');
const DOT = (c: number) => ink('●', { color: c, face: 'hei' });
