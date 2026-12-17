/**
 * Written characters as pieces.
 *
 * `ink('福', …)` returns a string that can be used anywhere an emoji can: as a
 * piece, in a burst, in the weather, inside a column, on a wall, as somebody's
 * portrait. The atlas recognises it and draws the writing (on paper, on a
 * signboard, or just the strokes) with whatever Chinese faces the device has.
 */
export type Face = 'kai' | 'song' | 'hei';
/** What it is written on. `bare` is the strokes alone. */
export type Plate = 'bare' | 'diamond' | 'sign' | 'seal' | 'scroll' | 'lantern';
export interface InkOpts {
  color?: number;
  face?: Face;
  plate?: Plate;
  /** The colour of what it is written on, and of its edge. */
  paper?: number;
  edge?: number;
  /** Run the writing across instead of down. */
  across?: boolean;
}
const MARK = '字';
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

export const ink = (text: string, o: InkOpts = {}): string => [MARK, text, hex(o.color ?? 0xd9281e), o.face ?? 'song', o.plate ?? 'bare', hex(o.paper ?? 0xc8201a), hex(o.edge ?? 0xf4c64e), o.across ? 1 : 0].join('|');
export const isInk = (e: string) => e.startsWith(MARK + '|');
/** The writing itself. */
export const inkText = (e: string) => (isInk(e) ? e.split('|')[1] : e);

const FACES: Record<Face, string> = {
  kai: '900 {}px "Kaiti SC","STKaiti","KaiTi","BiauKai","Noto Serif SC","Noto Serif CJK SC",serif',
  song: '900 {}px "Songti SC","STSong","Noto Serif SC","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif',
  hei: '800 {}px "PingFang SC","Heiti SC","Microsoft YaHei","Noto Sans SC","Noto Sans CJK SC",sans-serif',
};

/** Draw it centred on (cx, cy), filling a box S across. */
export function drawInk(c: CanvasRenderingContext2D, e: string, cx: number, cy: number, S: number) {
  const [, text, color, face, plate, paper, edge, across] = e.split('|');
  const chars = [...text], n = chars.length, wide = across === '1' && n > 1;
  c.save();
  c.translate(cx, cy);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const box = (w: number, h: number, r: number) => { c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, r); };
  const B = S * 0.82;
  let size = B * 0.98, pitch = 0;
  if (plate === 'diamond') {
    c.save();
    c.rotate(Math.PI / 4);
    c.fillStyle = paper; box(B * 0.76, B * 0.76, B * 0.03); c.fill();
    c.strokeStyle = edge; c.lineWidth = B * 0.025; box(B * 0.66, B * 0.66, 0); c.stroke();
    c.restore();
    size = B * 0.52;
  } else if (plate === 'seal') {
    c.fillStyle = paper; box(B, B, B * 0.1); c.fill();
    c.strokeStyle = color; c.lineWidth = B * 0.035; box(B * 0.86, B * 0.86, B * 0.06); c.stroke();
    size = B * 0.68;
  } else if (plate === 'sign' || plate === 'scroll') {
    const long = B, short = Math.max(B * 0.3, (B * 0.92) / Math.max(1, n));
    pitch = (long * 0.9) / n;
    size = Math.min(pitch * 0.96, short * 0.82);
    const [w, h] = wide ? [long, short] : [short, long];
    c.fillStyle = paper; box(w, h, plate === 'sign' ? short * 0.16 : 1); c.fill();
    c.strokeStyle = edge; c.lineWidth = Math.max(2, short * (plate === 'sign' ? 0.07 : 0.045)); box(w - c.lineWidth * 1.6, h - c.lineWidth * 1.6, plate === 'sign' ? short * 0.1 : 0); c.stroke();
  } else if (plate === 'lantern') {
    c.fillStyle = '#5c120c'; box(B * 0.4, B * 0.98, B * 0.04); c.fill();
    const g = c.createRadialGradient(0, -B * 0.06, 0, 0, 0, B * 0.5);
    g.addColorStop(0, '#ff8a4a'); g.addColorStop(0.55, paper); g.addColorStop(1, '#8e120e');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, B * 0.48, B * 0.39, 0, 0, 7); c.fill();
    c.fillStyle = edge; box(B * 0.42, B * 0.07, 2); c.translate(0, -B * 0.4); box(B * 0.42, B * 0.08, 2); c.fill(); c.translate(0, B * 0.8); box(B * 0.42, B * 0.08, 2); c.fill(); c.translate(0, -B * 0.4);
    size = B * 0.46;
  }
  if (!pitch) { pitch = B / n; if (n > 1) size = pitch * 0.98; }
  c.fillStyle = color;
  chars.forEach((ch, i) => {
    c.font = FACES[face as Face].replace('{}', String(Math.max(6, Math.round(size))));
    // centre by ink: each face sits differently on its line
    const m = c.measureText(ch), at = (i - (n - 1) / 2) * pitch;
    const x = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    // keep small marks small (一, 丁) by only centring, never stretching
    c.fillText(ch, (wide ? at : 0) + x, (wide ? 0 : at) + y);
  });
  c.restore();
}
