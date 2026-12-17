import { emo, EMOJI_FONT } from '../engine/emoji';
import type { WorldDef } from '../game/worlds';
import { getScene } from '../game/scenes';
import { sfx } from '../engine/audio';
import type { Game } from '../game/game';

/**
 * The map draws only what you have seen, turned the way you are looking.
 * Dotted ground is where you have walked; tap it to be there. Anything beyond
 * the ragged edge is yours to find out about.
 */
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const x = document.createElement(tag);
  if (cls) x.className = cls;
  if (text) x.textContent = text;
  return x;
};
const rgb = (hex: number, k: number) => `rgb(${Math.min(255, ((hex >> 16) & 255) * k) | 0},${Math.min(255, ((hex >> 8) & 255) * k) | 0},${Math.min(255, (hex & 255) * k) | 0})`;

export function renderMap(body: HTMLElement, g: Game, close: () => void) {
  const d = g.data, m = g.map;
  body.append(el('div', 'page-title', d.name));
  const wrap = el('div', 'atlas');
  const left = el('div', 'atlas-place'), right = el('div', 'atlas-world');
  const note = el('div', 'atlas-note');
  const canvas = el('canvas');
  left.append(canvas, note);
  wrap.append(left, right);
  body.append(wrap);
  if (g.def.scenes.length > 1) drawChart(right, g, close);
  else wrap.classList.add('alone');

  const p = g.player.pos!;
  const running = !!d.run && p.y < d.run.to;
  note.textContent = !m ? 'This place has no edge, so the map only shows what is around you.' : running ? 'No stopping now. Look where you’re going.' : 'Tap anywhere you’ve walked to be there.';

  // ---- the place itself
  const yaw = g.rig.yaw, c = Math.cos(yaw), s = Math.sin(yaw);
  const R = 26;
  const cells: { x: number; y: number; h: number; color: number; depth: number; edge: boolean; trod: boolean }[] = [];
  const seen = (x: number, y: number) => (m ? m.hasSeen(x, y) : Math.hypot(x - p.x, y - p.y) < R);
  const [x0, y0, x1, y1] = m ? [0, 0, d.w - 1, d.h - 1] : [p.x - R, p.y - R, p.x + R, p.y + R];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!seen(x, y)) continue;
    const t = g.tile(x, y);
    if (!t) continue;
    cells.push({ x, y, h: t.post ? t.post.base : t.h, color: t.post ? t.post.color : t.color, depth: x * s + y * c, edge: !seen(x + 1, y) || !seen(x - 1, y) || !seen(x, y + 1) || !seen(x, y - 1), trod: !!m?.hasTrod(x, y) });
  }
  cells.sort((a, b) => a.depth - b.depth);
  const px = (x: number, y: number) => x * c - y * s, py = (x: number, y: number, h: number) => (x * s + y * c) * 0.62 - h * 0.62;
  let sx0 = 1e9, sx1 = -1e9, sy0 = 1e9, sy1 = -1e9;
  for (const k of cells) {
    const a = px(k.x, k.y), b = py(k.x, k.y, k.h);
    sx0 = Math.min(sx0, a); sx1 = Math.max(sx1, a); sy0 = Math.min(sy0, b); sy1 = Math.max(sy1, b);
  }
  let hit: { a: number; b: number; x: number; y: number }[] = [];
  let pin: [number, number] | null = null;
  const draw = () => {
    const W = left.clientWidth, H = left.clientHeight, dpr = Math.min(2, devicePixelRatio);
    if (!W || !H) return;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const q = canvas.getContext('2d')!;
    q.scale(dpr, dpr);
    const k = Math.min(26, (W - 44) / Math.max(8, sx1 - sx0 + 2), (H - 70) / Math.max(6, sy1 - sy0 + 3));
    const ox = W / 2 - ((sx0 + sx1) / 2) * k, oy = (H - 24) / 2 - ((sy0 + sy1) / 2) * k;
    const X = (x: number, y: number) => ox + px(x, y) * k, Y = (x: number, y: number, h: number) => oy + py(x, y, h) * k;
    hit = [];
    const corners: [number, number][] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    for (const t of cells) {
      const pts = corners.map(([i, j]) => [X(t.x + i, t.y + j), Y(t.x + i, t.y + j, t.h)]);
      q.globalAlpha = t.edge ? 0.42 : 1;
      const drop = Math.max(2, k * 0.8);
      // the block's side, then its top
      q.fillStyle = rgb(t.color, 0.66);
      q.beginPath();
      const lo = pts.reduce((a, b) => (b[0] < a[0] ? b : a)), hi = pts.reduce((a, b) => (b[0] > a[0] ? b : a)), bot = pts.reduce((a, b) => (b[1] > a[1] ? b : a));
      q.moveTo(lo[0], lo[1]); q.lineTo(bot[0], bot[1]); q.lineTo(hi[0], hi[1]); q.lineTo(hi[0], hi[1] + drop); q.lineTo(bot[0], bot[1] + drop); q.lineTo(lo[0], lo[1] + drop);
      q.fill();
      q.fillStyle = q.strokeStyle = rgb(t.color, t.trod ? 1.1 : 0.92);
      q.beginPath();
      pts.forEach(([a, b], i) => (i ? q.lineTo(a, b) : q.moveTo(a, b)));
      q.closePath();
      q.fill();
      q.lineWidth = 0.6;
      q.stroke();
      if (t.trod) {
        const a = X(t.x, t.y), b = Y(t.x, t.y, t.h);
        hit.push({ a, b, x: t.x, y: t.y });
        q.fillStyle = '#fff';
        q.globalAlpha = 0.75;
        q.beginPath();
        q.arc(a, b, Math.max(0.8, k * 0.11), 0, 7);
        q.fill();
      }
    }
    q.globalAlpha = 1;
    q.textAlign = 'center';
    q.textBaseline = 'middle';
    const label = (e: string, x: number, y: number, size: number) => {
      const a = X(x, y), b = Y(x, y, g.tile(x, y)?.h ?? 0) - size * 0.55;
      q.font = `${size}px ${EMOJI_FONT}`;
      q.shadowColor = '#140a2a99';
      q.shadowBlur = 5;
      q.fillText(e, a, b);
      q.shadowBlur = 0;
    };
    // doors you have seen, and people you have stood beside
    for (const e of g.markers()) label(e.e, e.x, e.y, e.door ? Math.max(17, k * 1.5) : Math.max(13, k * 1.15));
    const a = X(p.x, p.y), b = Y(p.x, p.y, g.tile(p.x, p.y)?.h ?? 0);
    q.strokeStyle = '#fff';
    q.lineWidth = 3;
    q.beginPath();
    q.ellipse(a, b, Math.max(8, k * 0.8), Math.max(5, k * 0.5), 0, 0, 7);
    q.stroke();
    label(g.save.avatar, p.x, p.y, Math.max(22, k * 1.7));
    if (pin) {
      label('📍', pin[0], pin[1], 26);
    }
  };
  let go: HTMLButtonElement | null = null;
  canvas.addEventListener('click', (ev) => {
    if (!m || running) return;
    const r = canvas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
    let best = null as (typeof hit)[0] | null, bd = 34;
    for (const t of hit) {
      const dd = Math.hypot(t.a - x, t.b - y);
      if (dd < bd && g.tile(t.x, t.y)?.walk && !g.entAt(t.x, t.y)) { bd = dd; best = t; }
    }
    go?.remove();
    go = null;
    pin = best ? [best.x, best.y] : null;
    sfx.select();
    draw();
    if (!best) return;
    go = el('button', 'btn primary atlas-go', 'Go here');
    go.style.left = Math.min(r.width - 70, Math.max(70, best.a)) + 'px';
    go.style.top = Math.min(r.height - 40, best.b + 12) + 'px';
    go.addEventListener('click', () => {
      close();
      g.hop(best!.x, best!.y);
    });
    left.append(go);
  });
  requestAnimationFrame(draw);
}

/** How this world's places join up. A place is a question mark until you've been next door to it, and nothing at all before that. */
function drawChart(box: HTMLElement, g: Game, close: () => void) {
  const w: WorldDef = g.def;
  const been = new Set(w.scenes.filter((s) => g.been(s)));
  const near = new Set(w.roads.filter(([a, b]) => been.has(a) !== been.has(b)).map(([a, b]) => (been.has(a) ? b : a)));
  box.append(el('div', 'atlas-h', w.name));
  const field = el('div', 'chart');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  for (const [a, b] of w.roads) {
    if (!been.has(a) && !been.has(b)) continue;
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    const [p, q] = [w.chart[a], w.chart[b]];
    for (const [k, v] of Object.entries({ x1: p[0], y1: p[1], x2: q[0], y2: q[1] })) l.setAttribute(k, String(v));
    if (!(been.has(a) && been.has(b))) l.setAttribute('class', 'dim');
    svg.append(l);
  }
  field.append(svg);
  for (const id of w.scenes) {
    const known = been.has(id);
    if (!known && !near.has(id)) continue;
    const [x, y, e] = w.chart[id];
    const here = id === g.data.id;
    const b = el('button', 'node' + (here ? ' here' : known ? '' : ' far'));
    b.style.left = x + '%';
    b.style.top = y + '%';
    b.append(known ? emo(e) : el('span', 'qm', '?'), el('span', 'node-name', known ? getScene(id).name : ''));
    b.disabled = !known || here || !!w.oneWay || !!g.data.run;
    if (!known) b.setAttribute('aria-label', 'Somewhere you haven’t been');
    b.addEventListener('click', () => {
      close();
      g.travel(id, 'start');
    });
    field.append(b);
  }
  box.append(field, el('div', 'atlas-note', w.oneWay ? 'This road only goes one way.' : been.size > 1 ? 'Tap a place you’ve been to go back to it.' : 'Somewhere else is joined to this.'));
}
