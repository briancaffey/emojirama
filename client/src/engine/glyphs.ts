import * as THREE from 'three';
import { EMOJI_FONT } from './emoji';
import { drawInk, isInk } from './ink';

/**
 * Writing for walls. A small second atlas of characters from any script the
 * device can draw (hieroglyphs, runes, cuneiform, stars…), which the column
 * shader carves into, inlays on, or paints across the faces of blocks.
 */
const GRID = 16, CELL = 96;
const FONTS = '"Noto Sans Egyptian Hieroglyphs","Segoe UI Historic","Noto Sans Runic","Noto Sans Cuneiform","Noto Sans Symbols 2","Apple Symbols","Segoe UI Symbol"';

export class GlyphAtlas {
  readonly texture: THREE.CanvasTexture;
  private canvas = document.createElement('canvas');
  private ctx: CanvasRenderingContext2D;
  private slots = new Map<string, number>();

  constructor() {
    this.canvas.width = this.canvas.height = GRID * CELL;
    this.ctx = this.canvas.getContext('2d')!;
    const t = (this.texture = new THREE.CanvasTexture(this.canvas));
    t.premultiplyAlpha = true;
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 4;
  }

  reset() {
    this.slots.clear();
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.texture.needsUpdate = true;
  }

  /** Lay out a run of characters side by side and return where it starts. The same run is only drawn once. */
  run(chars: string[]): number {
    const id = chars.join('\n');
    let at = this.slots.get(id);
    if (at !== undefined) return at;
    at = [...this.slots.keys()].reduce((n, k) => n + k.split('\n').length, 0);
    if (at + chars.length > GRID * GRID) return 0;
    this.slots.set(id, at);
    chars.forEach((c, i) => this.draw(c, at! + i));
    this.texture.needsUpdate = true;
    return at;
  }

  private draw(ch: string, slot: number) {
    const c = this.ctx, x = (slot % GRID) * CELL, y = Math.floor(slot / GRID) * CELL;
    c.save();
    c.beginPath();
    c.rect(x + 1, y + 1, CELL - 2, CELL - 2);
    c.clip();
    if (isInk(ch)) {
      drawInk(c, ch, x + CELL / 2, y + CELL / 2, CELL * 1.08);
      c.restore();
      return;
    }
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    const pic = /\p{Extended_Pictographic}/u.test(ch);
    c.font = `${CELL * 0.62}px ${pic ? EMOJI_FONT : FONTS + ',sans-serif'}`;
    // centre by ink, not by metrics: these fonts agree about nothing
    const m = c.measureText(ch);
    const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const k = Math.min(1.5, (CELL * 0.78) / Math.max(1, w), (CELL * 0.78) / Math.max(1, h));
    c.translate(x + CELL / 2, y + CELL / 2);
    c.scale(k, k);
    c.fillText(ch, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    c.restore();
  }
}

/** Runs of writing to dress a wall with. Curated so that every sign is something you could point at. */
export const SCRIPTS: Record<string, { name: string; chars: string[] }> = {
  hiero: { name: 'Hieroglyphs', chars: ['𓀀', '𓁹', '𓂀', '𓃭', '𓃻', '𓄿', '𓅓', '𓅃', '𓆑', '𓆣', '𓆛', '𓇋', '𓇳', '𓇼', '𓈖', '𓉐', '𓊝', '𓋹', '𓌳', '𓍯', '𓎛', '𓏏', '𓂋', '𓆸'] },
  runes: { name: 'Runes', chars: ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ', 'ᛇ', 'ᛈ', 'ᛉ', 'ᛊ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ', 'ᛚ', 'ᛜ', 'ᛞ', 'ᛟ'] },
  cunei: { name: 'Cuneiform', chars: ['𒀀', '𒀭', '𒁀', '𒂗', '𒃲', '𒄑', '𒅆', '𒆠', '𒇽', '𒈗', '𒉌', '𒊕', '𒋛', '𒌋', '𒌓', '𒍪'] },
  linear: { name: 'Linear B', chars: ['𐀀', '𐀁', '𐀂', '𐀃', '𐀄', '𐀅', '𐀆', '𐀇', '𐀈', '𐀉', '𐀊', '𐀋', '𐀍', '𐀎', '𐀏', '𐀐'] },
  stars: { name: 'Planets', chars: ['☉', '☽', '☿', '♀', '♁', '♂', '♃', '♄', '♅', '♆', '☊', '☌'] },
};
