/**
 * What you have seen of a place, and where you have actually stood: two bits a
 * tile, a kilobyte or so per scene in the save. The map, jumping about on it,
 * and ground that stays in bloom behind you all come from this.
 */
export interface StoredMap {
  s: string;
  t: string;
}

const pack = (a: Uint8Array) => {
  let s = '';
  for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  return btoa(s);
};
const unpack = (s: string, n: number) => {
  const out = new Uint8Array(n);
  try {
    const b = atob(s);
    for (let i = 0; i < Math.min(n, b.length); i++) out[i] = b.charCodeAt(i);
  } catch {
    /* a damaged map is only a forgotten one */
  }
  return out;
};

export class Explorer {
  private seen: Uint8Array;
  private trod: Uint8Array;

  constructor(readonly w: number, readonly h: number, from?: StoredMap) {
    const n = Math.ceil((w * h) / 8);
    this.seen = from ? unpack(from.s, n) : new Uint8Array(n);
    this.trod = from ? unpack(from.t, n) : new Uint8Array(n);
  }
  private at(a: Uint8Array, x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    const i = y * this.w + x;
    return (a[i >> 3] & (1 << (i & 7))) !== 0;
  }
  private put(a: Uint8Array, x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    a[i >> 3] |= 1 << (i & 7);
  }
  hasSeen = (x: number, y: number) => this.at(this.seen, x, y);
  hasTrod = (x: number, y: number) => this.at(this.trod, x, y);

  /** Stand here. `shy` tiles are only noticed from right beside them. */
  mark(x: number, y: number, r: number, shy: (x: number, y: number) => boolean) {
    this.put(this.trod, x, y);
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        const d = i * i + j * j;
        if (d > r * r + 1 || (d > 5 && shy(x + i, y + j))) continue;
        this.put(this.seen, x + i, y + j);
      }
    }
  }
  /** The nearest place you have stood to a given tile. */
  nearestTrod(x: number, y: number, r: number, ok: (x: number, y: number) => boolean): [number, number] | null {
    let best: [number, number] | null = null, bd = r * r + 1;
    for (let j = -r; j <= r; j++) {
      for (let i = -r; i <= r; i++) {
        const d = i * i + j * j;
        if (d < bd && this.hasTrod(x + i, y + j) && ok(x + i, y + j)) {
          bd = d;
          best = [x + i, y + j];
        }
      }
    }
    return best;
  }
  store(): StoredMap {
    return { s: pack(this.seen), t: pack(this.trod) };
  }
}
