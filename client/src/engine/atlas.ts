import * as THREE from 'three';
import { drawInk, isInk } from './ink';
import { EMOJI_FONT, PackId, packManifest, packUrl, emojiKey } from './emoji';

/** The glyph used for "nothing there" — the Joiner. Drawn as a faint dashed ghost. */
export const GHOST = '‍';

/**
 * A texture atlas of emoji, built on demand.
 *
 * Every emoji is normalised into its cell: scaled to a common box, centred,
 * and stood on a common baseline, so pieces from any pack sit on their tile
 * the same way. A second, half-resolution atlas stores a dilated + blurred
 * silhouette ("halo") that the piece shader uses for sticker borders,
 * acrylic shells and glows.
 */
export class EmojiAtlas {
  readonly size: number;
  readonly height: number;
  readonly cell: number;
  readonly cols: number;
  readonly rows: number;
  readonly texture: THREE.CanvasTexture;
  readonly haloTexture: THREE.CanvasTexture;
  pack: PackId = 'native';

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private halo: HTMLCanvasElement;
  private hctx: CanvasRenderingContext2D;
  private scratch: HTMLCanvasElement;
  private sctx: CanvasRenderingContext2D;
  private cellCanvas: HTMLCanvasElement;
  private cctx: CanvasRenderingContext2D;
  private haloCell: HTMLCanvasElement;
  private hcctx: CanvasRenderingContext2D;

  private slots = new Map<string, number>();
  private available: Set<string> = new Set();
  private images = new Map<string, Promise<HTMLImageElement | null>>();
  private pending = 0;
  private waiters: (() => void)[] = [];
  private dirty = false;
  private lastUpload = 0;
  private generation = 0;

  constructor(opts: { size?: number; cell?: number } = {}) {
    const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
    // room for ~480 different emoji at once: the big showcase scenes use a few hundred
    this.size = opts.size ?? 4096;
    this.height = opts.size ?? (coarse ? 2048 : 4096);
    this.cell = opts.cell ?? (coarse ? 128 : 186);
    this.cols = Math.floor(this.size / this.cell);
    this.rows = Math.floor(this.height / this.cell);

    const mk = (w: number, h: number, read = false): [HTMLCanvasElement, CanvasRenderingContext2D] => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return [c, c.getContext('2d', { willReadFrequently: read })!];
    };
    [this.canvas, this.ctx] = mk(this.size, this.height);
    [this.halo, this.hctx] = mk(this.size / 2, this.height / 2);
    [this.scratch, this.sctx] = mk(this.cell * 2, this.cell, true);
    [this.cellCanvas, this.cctx] = mk(this.cell, this.cell);
    [this.haloCell, this.hcctx] = mk(this.cell, this.cell);

    const tex = (c: HTMLCanvasElement) => {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.premultiplyAlpha = true;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = 4;
      return t;
    };
    this.texture = tex(this.canvas);
    this.haloTexture = tex(this.halo);
    this.haloTexture.colorSpace = THREE.NoColorSpace;
  }

  get capacity() {
    return this.cols * this.rows;
  }
  /** How many different emoji are drawn right now. */
  get used() {
    return this.slots.size;
  }

  /** UV rect [u0, v0, uSize, vSize] for an emoji; allocates and draws it if new. */
  rect(e: string, out: number[] | Float32Array = [0, 0, 0, 0], at = 0): number[] | Float32Array {
    let i = this.slots.get(e);
    if (i === undefined) {
      i = this.slots.size;
      if (i >= this.capacity) i = this.capacity - 1; // atlas full: reuse the last slot rather than crash
      this.slots.set(e, i);
      this.draw(e, i);
    }
    const s = this.cell / this.size, t = this.cell / this.height;
    out[at] = (i % this.cols) * s;
    out[at + 1] = 1 - (Math.floor(i / this.cols) + 1) * t;
    out[at + 2] = s;
    out[at + 3] = t;
    return out;
  }

  /** Forget everything (called between scenes so the atlas never fills up). */
  reset() {
    this.generation++;
    this.slots.clear();
    this.ctx.clearRect(0, 0, this.size, this.height);
    this.hctx.clearRect(0, 0, this.size / 2, this.height / 2);
    this.dirty = true;
  }

  async setPack(pack: PackId) {
    this.available = await packManifest(pack);
    this.pack = pack;
    this.generation++;
    for (const [e, i] of this.slots) this.draw(e, i);
    await this.whenIdle();
  }

  /** Resolves once every queued image has been drawn (or after a timeout). */
  whenIdle(timeout = 4000): Promise<void> {
    if (this.pending === 0) return Promise.resolve();
    return new Promise((res) => {
      const t = setTimeout(res, timeout);
      this.waiters.push(() => {
        clearTimeout(t);
        res();
      });
    });
  }

  /** Call once per frame; uploads the canvases to the GPU when they changed. */
  flush(now = performance.now()) {
    if (!this.dirty) return;
    if (this.pending > 0 && now - this.lastUpload < 250) return;
    this.dirty = false;
    this.lastUpload = now;
    this.texture.needsUpdate = true;
    this.haloTexture.needsUpdate = true;
  }

  private loadImage(url: string): Promise<HTMLImageElement | null> {
    let p = this.images.get(url);
    if (!p) {
      p = new Promise((res) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => res(img);
        img.onerror = () => res(null);
        img.src = url;
      });
      this.images.set(url, p);
    }
    return p;
  }

  private draw(e: string, slot: number) {
    const S = this.cell;
    const s = this.sctx;
    if (e === GHOST) {
      s.clearRect(0, 0, S * 2, S);
      drawGhost(s, S);
      this.commit(slot, false);
      return;
    }
    // Always draw the system glyph first so there is never a hole…
    // The scratch canvas is two cells wide because Safari misplaces emoji that carry a
    // variation selector (⛩️ 🏛️ ☀️ 🕹️ …) by half their width. commit() crops to the ink,
    // so it doesn't matter where the glyph lands as long as all of it lands somewhere.
    s.clearRect(0, 0, S * 2, S);
    if (isInk(e)) {
      drawInk(s, e, S, S / 2, S);
      this.commit(slot, true);
      return;
    }
    s.font = `${Math.floor(S * 0.78)}px ${EMOJI_FONT}`;
    s.textAlign = 'center';
    s.textBaseline = 'middle';
    s.fillStyle = '#fff';
    s.fillText(e, S, S / 2 + S * 0.04);
    this.commit(slot, true);

    // …then swap in the pack image when it arrives.
    if (this.pack !== 'native' && this.available.has(emojiKey(e))) {
      const gen = this.generation;
      this.pending++;
      this.loadImage(packUrl(this.pack, e)).then((img) => {
        this.pending--;
        if (img && gen === this.generation && this.slots.get(e) === slot) {
          s.clearRect(0, 0, S * 2, S);
          try {
            s.drawImage(img, 0, 0, S, S);
            this.commit(slot, true);
          } catch {
            /* tainted or undecodable: keep the native glyph */
          }
        }
        if (this.pending === 0) {
          const w = this.waiters;
          this.waiters = [];
          w.forEach((f) => f());
        }
      });
    }
  }

  /** Normalise the scratch canvas into the slot, and build its halo. */
  private commit(slot: number, normalise: boolean) {
    const S = this.cell;
    const c = this.cctx;
    c.clearRect(0, 0, S, S);
    if (normalise) {
      const W = S * 2;
      const data = this.sctx.getImageData(0, 0, W, S).data;
      let x0 = W, y0 = S, x1 = -1, y1 = -1;
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < W; x++) {
          if (data[(y * W + x) * 4 + 3] > 12) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (x1 < 0) return; // glyph missing entirely
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      const box = S * BOX;
      const k = Math.min(box / bw, box / bh, 1.5);
      const dw = bw * k, dh = bh * k;
      const dx = (S - dw) / 2;
      const dy = S * BASELINE - dh;
      c.imageSmoothingQuality = 'high';
      c.drawImage(this.scratch, x0, y0, bw, bh, dx, dy, dw, dh);
    } else {
      c.drawImage(this.scratch, 0, 0);
    }

    const px = (slot % this.cols) * S, py = Math.floor(slot / this.cols) * S;
    this.ctx.clearRect(px, py, S, S);
    this.ctx.drawImage(this.cellCanvas, px, py);

    // Halo: soft blurred glow underneath, solid dilated core on top.
    const h = this.hcctx;
    h.clearRect(0, 0, S, S);
    h.save();
    h.shadowColor = '#fff';
    h.shadowBlur = S * 0.07;
    for (let i = 0; i < 3; i++) h.drawImage(this.cellCanvas, 0, 0);
    h.restore();
    const r = S * 0.042;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      h.drawImage(this.cellCanvas, Math.cos(a) * r, Math.sin(a) * r);
    }
    const hs = S / 2;
    this.hctx.clearRect(px / 2, py / 2, hs, hs);
    this.hctx.drawImage(this.haloCell, px / 2, py / 2, hs, hs);
    this.dirty = true;
  }
}

/** Fraction of the cell the normalised glyph may occupy. */
export const BOX = 0.7;
/** Where the glyph's feet sit, as a fraction of the cell from the top. */
export const BASELINE = 0.86;

function drawGhost(s: CanvasRenderingContext2D, S: number) {
  // A pawn-shaped dashed outline with nothing inside: the shape of an absence.
  s.save();
  s.strokeStyle = 'rgba(255,255,255,0.95)';
  s.lineWidth = S * 0.022;
  s.setLineDash([S * 0.05, S * 0.045]);
  s.lineCap = 'round';
  const cx = S / 2;
  s.beginPath();
  s.arc(cx, S * 0.36, S * 0.17, 0, Math.PI * 2);
  s.stroke();
  s.beginPath();
  s.moveTo(cx - S * 0.25, S * BASELINE);
  s.quadraticCurveTo(cx - S * 0.24, S * 0.56, cx, S * 0.56);
  s.quadraticCurveTo(cx + S * 0.24, S * 0.56, cx + S * 0.25, S * BASELINE);
  s.closePath();
  s.stroke();
  s.fillStyle = 'rgba(255,255,255,0.05)';
  s.fill();
  s.restore();
}
