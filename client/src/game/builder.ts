import * as THREE from 'three';
import { fbm, hash2 } from '../engine/noise';
import { Surf } from '../engine/terrain';
import type { EntDef, GenCell, Inside, SceneData, Tile, Trigger } from './types';

const c = new THREE.Color();
const hsl = { h: 0, s: 0, l: 0 };

/** Shift a hex colour's lightness / saturation / hue. */
export function tweak(hex: number, dl = 0, ds = 0, dh = 0): number {
  c.setHex(hex, THREE.SRGBColorSpace).getHSL(hsl, THREE.SRGBColorSpace);
  c.setHSL((hsl.h + dh + 1) % 1, Math.min(1, Math.max(0, hsl.s + ds)), Math.min(1, Math.max(0, hsl.l + dl)), THREE.SRGBColorSpace);
  return c.getHex(THREE.SRGBColorSpace);
}

export function mix(a: number, b: number, t: number): number {
  const ca = new THREE.Color(a), cb = new THREE.Color(b);
  return ca.lerp(cb, t).getHex();
}

export type LegendFn = (b: SceneBuilder, x: number, y: number) => void;

/**
 * Scenes are authored as ASCII maps laid over procedural terrain. The builder
 * owns the grid, gives noise helpers, and wraps the playable area in an
 * "apron" that steps down into the mist so the world never ends at a wall.
 */
export class SceneBuilder {
  readonly tiles: (Tile | null)[];
  readonly ents: EntDef[] = [];
  readonly spawns: Record<string, [number, number]> = {};
  readonly triggers: Record<number, Trigger> = {};
  private auto = 0;
  private probing: { tile: Tile | null; ents: EntDef[] } | null = null;
  private beyondFn: LegendFn | null = null;

  constructor(readonly id: string, readonly w: number, readonly h: number, readonly seed: number) {
    this.tiles = new Array(w * h).fill(null);
  }

  inb(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  get(x: number, y: number): Tile | null {
    if (this.probing) return this.probing.tile;
    return this.inb(x, y) ? this.tiles[y * this.w + x] : null;
  }
  set(x: number, y: number, t: Tile | null) {
    if (this.probing) this.probing.tile = t;
    else if (this.inb(x, y)) this.tiles[y * this.w + x] = t;
  }

  /** Run a ground function for one cell without touching the grid (used for the endless surround). */
  probe(fn: LegendFn, x: number, y: number): GenCell {
    this.probing = { tile: null, ents: [] };
    fn(this, x, y);
    const p = this.probing;
    this.probing = null;
    return { tile: p.tile, ent: p.ents.length ? p.ents[p.ents.length - 1] : null };
  }

  /** What the world looks like past the authored map, forever. Never walkable. */
  beyond(fn: LegendFn) {
    this.beyondFn = fn;
  }

  // ---- structure: the crafted, deliberate shapes that sit on top of the noise

  rect(x0: number, y0: number, x1: number, y1: number, fn: LegendFn) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (this.inb(x, y)) { this.clearAt(x, y); fn(this, x, y); }
  }
  /** Set a tile's height (keeping its colour), optionally recolouring. */
  level(x: number, y: number, h: number, color?: number) {
    const t = this.get(x, y);
    if (!t) return;
    t.h = h;
    if (color !== undefined) t.color = color;
  }
  /** A flight of steps from (x,y) heading (dx,dy): n tiles, rising `rise` each. */
  stairs(x: number, y: number, dx: number, dy: number, n: number, h0: number, rise: number, color: number) {
    for (let i = 0; i < n; i++) {
      const tx = x + dx * i, ty = y + dy * i;
      this.clearAt(tx, ty);
      this.ground(tx, ty, h0 + rise * (i + 1), tweak(color, i & 1 ? 0.03 : -0.02));
    }
  }
  /** Put an emoji inside the ground: everything within r tiles that `ok` allows can see it. */
  embed(i: Inside, r: number, ok: (t: Tile, x: number, y: number) => boolean = () => true) {
    for (let y = Math.floor(i.y - r); y <= i.y + r; y++) for (let x = Math.floor(i.x - r); x <= i.x + r; x++) {
      const t = this.inb(x, y) && this.get(x, y);
      if (t && Math.hypot(x - i.x, y - i.y) <= r + 0.3 && ok(t, x, y)) t.inside = i;
    }
  }
  /** Make a tile respond to a flag: when it is set the column moves to `h`. */
  lift(x: number, y: number, flag: string, h: number, extra: { color?: number; walk?: boolean; surf?: Surf } = {}) {
    const t = this.get(x, y);
    if (t) t.lift = { flag, h, ...extra };
  }

  /** Smooth noise in [-1, 1]. */
  n(x: number, y: number, scale = 0.1, salt = 0, oct = 3) {
    return fbm(x * scale, y * scale, this.seed + salt, oct);
  }
  /** Per-tile random in [0, 1). */
  r(x: number, y: number, salt = 0) {
    return hash2(x, y, this.seed * 7 + salt);
  }

  /** Rolling height, quantised to quarter steps so tiles read as distinct levels. */
  hills(x: number, y: number, amp = 1, base = 0) {
    return Math.round((this.n(x, y, 0.085, 11) * 1.7 * amp + base) * 4) / 4;
  }

  /** A base colour with gentle noise drift plus a faint checker, so the grid stays legible. */
  shade(hex: number, x: number, y: number, amt = 0.05) {
    const drift = this.n(x, y, 0.16, 23, 2) * amt;
    const checker = (x + y) & 1 ? 0.014 : -0.014;
    const grain = (this.r(x, y, 5) - 0.5) * 0.018;
    return tweak(hex, drift + checker + grain);
  }

  ground(x: number, y: number, h: number, color: number, walk = true, surf: Surf = Surf.Ground) {
    this.set(x, y, { h, color, surf, walk });
  }

  put(def: EntDef): EntDef {
    if (this.probing) {
      if (!def.key) def.key = `${def.e}@${def.x},${def.y}`;
      this.probing.ents.push(def);
      return def;
    }
    if (!def.key) def.key = `${def.e}@${def.x},${def.y}#${this.auto++}`;
    this.ents.push(def);
    return def;
  }

  /** Remove any decorations sitting on a tile (used when stamping features over scattered nature). */
  clearAt(x: number, y: number) {
    if (this.probing) {
      this.probing.ents.length = 0;
      return;
    }
    for (let i = this.ents.length - 1; i >= 0; i--) if (this.ents[i].x === x && this.ents[i].y === y && !this.ents[i].orbit && !this.ents[i].track) this.ents.splice(i, 1);
  }
  solidAt(x: number, y: number) {
    return this.ents.some((e) => e.x === x && e.y === y && !e.ghost);
  }

  spawn(name: string, x: number, y: number) {
    this.spawns[name] = [x, y];
  }
  trigger(x: number, y: number, t: Trigger) {
    this.triggers[y * this.w + x] = t;
  }

  ascii(rows: string[], ox: number, oy: number, legend: Record<string, LegendFn>) {
    rows.forEach((row, j) => {
      [...row].forEach((ch, i) => {
        const fn = legend[ch];
        if (fn) {
          this.clearAt(ox + i, oy + j);
          fn(this, ox + i, oy + j);
        } else if (ch !== '?') {
          console.warn(`[${this.id}] no legend for '${ch}' at ${i},${j}`);
        }
      });
    });
  }

  /** Walk a 4-connected line through the points, clearing decorations and laying ground. */
  carve(pts: [number, number][], ground: LegendFn, width = 1) {
    const stamp = (x: number, y: number) => {
      for (let j = 0; j < width; j++) {
        for (let i = 0; i < width; i++) {
          this.clearAt(x + i, y + j);
          ground(this, x + i, y + j);
        }
      }
    };
    let [x, y] = pts[0];
    stamp(x, y);
    for (const [tx, ty] of pts.slice(1)) {
      while (x !== tx) {
        x += Math.sign(tx - x);
        stamp(x, y);
      }
      while (y !== ty) {
        y += Math.sign(ty - y);
        stamp(x, y);
      }
    }
  }

  /** Clear a roughly circular clearing. */
  glade(cx: number, cy: number, r: number, ground: LegendFn) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        if (Math.hypot(x - cx, y - cy) <= r + 0.3 && this.inb(x, y)) {
          this.clearAt(x, y);
          ground(this, x, y);
        }
      }
    }
  }

  /**
   * Close off the outer `pad` tiles (raggedly) so the playable area ends in
   * trees / sea / rock rather than at a line. The land itself carries on
   * forever via `beyond()`; the curved horizon hides where.
   */
  apron(pad: number, _depth = 0) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const t = this.get(x, y);
        if (!t) continue;
        const d = Math.min(x, y, this.w - 1 - x, this.h - 1 - y);
        const wob = this.n(x, y, 0.22, 77, 2) * 1.6;
        if ((pad - 1 - d + wob) / (pad - 1) > 0) t.walk = false;
      }
    }
  }

  finish(meta: Pick<SceneData, 'name' | 'tagline' | 'bg' | 'vignette'> & Partial<SceneData>): SceneData {
    // drop decorations that ended up on missing or drowned tiles
    const ents = this.ents.filter((e) => this.get(e.x, e.y) !== null);
    return {
      id: this.id,
      w: this.w,
      h: this.h,
      tiles: this.tiles,
      ents,
      spawns: this.spawns,
      triggers: this.triggers,
      ambient: 0.62,
      gen: this.beyondFn ? ((fn) => (x: number, y: number) => this.probe(fn, x, y))(this.beyondFn) : undefined,
      ...meta,
    } as SceneData;
  }
}
