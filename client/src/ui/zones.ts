import { PRESETS, ZONE_INFO, ZONE_ORDER, zoneRect, type Zone, type ZoneId, type Zones } from '../engine/zones';
import { sfx } from '../engine/audio';
import type { Game } from '../game/game';

/** The touch areas, drawn over the game; and the page where you push them about. */
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const x = document.createElement(tag);
  if (cls) x.className = cls;
  if (text) x.textContent = text;
  return x;
};
const IDS = [...ZONE_ORDER].reverse(); // big areas first, so the strips lie on top

const place = (box: HTMLElement, id: ZoneId, z: Zone) => {
  const r = zoneRect(id, z);
  box.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;--z:${ZONE_INFO[id].color}`;
};

/** Faint outlines in play: always, or only while one is being used. */
export class ZoneLayer {
  readonly root = el('div', 'zones');
  private boxes = new Map<ZoneId, HTMLElement>();
  private bead = el('i', 'zone-bead');
  private off = 0;

  constructor(private game: Game) {
    for (const id of IDS) {
      const b = el('div', 'zone ' + id);
      b.append(el('span', '', ZONE_INFO[id].name.split(',')[0]));
      this.boxes.set(id, b);
      this.root.append(b);
    }
    this.root.append(this.bead);
    addEventListener('resize', () => this.paint());
    game.input.onZone = (id, e) => this.touch(id, e);
    this.paint();
  }
  paint(force = false) {
    const s = this.game.settings;
    this.root.className = 'zones ' + (force ? 'on' : s.showZones);
    for (const id of IDS) {
      const b = this.boxes.get(id)!;
      place(b, id, s.zones[id]);
      b.classList.toggle('hidden', !s.zones[id].on);
    }
  }
  private touch(id: ZoneId | null, e: { x: number; y: number }) {
    clearTimeout(this.off);
    const zoom = !!id?.startsWith('zoom');
    this.bead.classList.toggle('show', zoom);
    if (zoom) this.bead.style.transform = `translate(${e.x}px, ${e.y}px)`;
    const clear = () => this.boxes.forEach((b, k) => b.classList.toggle('lit', k === id));
    if (id) clear();
    else this.off = window.setTimeout(clear, 260);
  }
}

/** Full-screen editor: drag an area to move it, pull a side to resize it, then try it for real. */
export function openZones(root: HTMLElement, game: Game, layer: ZoneLayer, done: () => void, setBlocking: (on: boolean) => void) {
  const page = el('div', 'zedit');
  const field = el('div', 'zedit-field'), tray = el('div', 'zedit-tray');
  const zones: Zones = structuredClone(game.settings.zones);
  const save = () => {
    game.applySettings({ zones: structuredClone(zones), hand: zones.walk.x + zones.walk.w / 2 > 0.5 ? 'left' : 'right' });
    layer.paint();
  };
  const boxes = new Map<ZoneId, HTMLElement>();
  const paint = () => {
    for (const id of IDS) {
      place(boxes.get(id)!, id, zones[id]);
      boxes.get(id)!.classList.toggle('hidden', !zones[id].on);
    }
    tray.querySelectorAll<HTMLElement>('[data-z]').forEach((b) => {
      const on = zones[b.dataset.z as ZoneId].on;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  };
  const snap = (v: number) => Math.round(v * 100) / 100;
  for (const id of IDS) {
    const b = el('div', 'zbox ' + id), info = ZONE_INFO[id];
    const tx = el('div', 'zbox-tx');
    tx.append(el('b', '', info.name), el('span', '', info.does));
    b.append(tx);
    const grips = ['l', 'r', 't', 'b'].map((side) => {
      const g = el('i', 'grip ' + side);
      g.dataset.side = side;
      b.append(g);
      return g;
    });
    void grips;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      const side = (e.target as HTMLElement).dataset.side ?? '';
      const z0 = { ...zones[id] }, sx = e.clientX, sy = e.clientY;
      b.classList.add('held');
      page.classList.add('moving');
      const thin = id === 'zoomB' ? [0.2, 0.04] : id === 'walk' || id === 'look' ? [0.15, 0.18] : [0.03, 0.2];
      const move = (m: PointerEvent) => {
        if (m.pointerId !== e.pointerId) return;
        const dx = (m.clientX - sx) / innerWidth, dy = (m.clientY - sy) / innerHeight;
        const z = zones[id];
        if (!side) {
          z.x = snap(Math.min(1 - z0.w, Math.max(0, z0.x + dx)));
          z.y = snap(Math.min(1 - z0.h, Math.max(0, z0.y + dy)));
        } else if (side === 'r') z.w = snap(Math.min(1 - z0.x, Math.max(thin[0], z0.w + dx)));
        else if (side === 'b') z.h = snap(Math.min(1 - z0.y, Math.max(thin[1], z0.h + dy)));
        else if (side === 'l') {
          const x = Math.min(z0.x + z0.w - thin[0], Math.max(0, z0.x + dx));
          z.w = snap(z0.x + z0.w - x);
          z.x = snap(x);
        } else {
          const y = Math.min(z0.y + z0.h - thin[1], Math.max(0, z0.y + dy));
          z.h = snap(z0.y + z0.h - y);
          z.y = snap(y);
        }
        paint();
      };
      const up = (m: PointerEvent) => {
        if (m.pointerId !== e.pointerId) return;
        b.removeEventListener('pointermove', move);
        b.removeEventListener('pointerup', up);
        b.removeEventListener('pointercancel', up);
        b.classList.remove('held');
        page.classList.remove('moving');
        save();
      };
      b.addEventListener('pointermove', move);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
    });
    boxes.set(id, b);
    field.append(b);
  }

  // ---- the tray
  const row = (label: string) => {
    const r = el('div', 'ztray-row'), o = el('div', 'ztray-opts');
    r.append(el('span', 'ztray-l', label), o);
    tray.append(r);
    return o;
  };
  tray.append(el('div', 'ztray-t', 'Touch areas'), el('p', '', 'Drag an area to move it. Pull a side to resize it.'));
  const a = row('Start from');
  for (const p of PRESETS) {
    const b = el('button', 'zchip', p.name);
    b.addEventListener('click', () => {
      Object.assign(zones, p.zones());
      sfx.select();
      paint();
      save();
    });
    a.append(b);
  }
  const t = row('Use');
  for (const id of ZONE_ORDER.slice().reverse()) {
    if (id === 'walk') continue;
    const b = el('button', 'zchip tog', ZONE_INFO[id].name);
    b.dataset.z = id;
    b.style.setProperty('--z', ZONE_INFO[id].color);
    b.addEventListener('click', () => {
      zones[id].on = !zones[id].on;
      sfx.select();
      paint();
      save();
    });
    t.append(b);
  }
  const show = row('Show in play');
  for (const [v, label] of [['off', 'Never'], ['touch', 'When used'], ['on', 'Always']] as const) {
    const b = el('button', 'zchip' + (game.settings.showZones === v ? ' active' : ''), label);
    b.addEventListener('click', () => {
      game.applySettings({ showZones: v });
      show.querySelectorAll('.zchip').forEach((c) => c.classList.toggle('active', c === b));
      sfx.select();
      layer.paint();
    });
    show.append(b);
  }
  const acts = el('div', 'ztray-acts');
  const tryIt = el('button', 'btn', 'Try it'), ok = el('button', 'btn primary', 'Done');
  acts.append(tryIt, ok);
  tray.append(acts);

  const back = el('button', 'btn primary zedit-back hidden', 'Back to the layout');
  const mode = (trying: boolean) => {
    page.classList.toggle('trying', trying);
    back.classList.toggle('hidden', !trying);
    setBlocking(!trying);
    layer.paint(trying);
    sfx.select();
  };
  tryIt.addEventListener('click', () => mode(true));
  back.addEventListener('click', () => mode(false));
  const re = () => paint();
  ok.addEventListener('click', () => {
    save();
    removeEventListener('resize', re);
    page.remove();
    back.remove();
    setBlocking(false);
    layer.paint();
    sfx.select();
    done();
  });
  addEventListener('resize', re);
  page.append(field, tray);
  root.append(page, back);
  setBlocking(true);
  paint();
}
