import { defaultZones, zoneAt, type ZoneId, type Zones } from './zones';

/**
 * Keyboard, mouse and touch, reduced to intents the game can poll.
 *
 * Walking, on any device, has the same three gears:
 *   tap     – one step                                  (tap a key · flick)
 *   hold    – keep walking, then break into a run       (hold a key · drag and hold)
 *   sprint  – run straight away                         (Shift + WASD · drag further)
 * plus "go there": click or tap any tile.
 */

type Dir = 'up' | 'down' | 'left' | 'right';
const DIRS: Record<Dir, [number, number]> = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };

const WASD: Record<string, Dir> = { KeyW: 'up', KeyA: 'left', KeyS: 'down', KeyD: 'right' };
const ARROWS: Record<string, Dir> = { ArrowUp: 'up', ArrowLeft: 'left', ArrowDown: 'down', ArrowRight: 'right' };
// IJKL move the piece; with Shift they move the camera instead. Arrows do the same.
const IJKL: Record<string, Dir> = { KeyI: 'up', KeyJ: 'left', KeyK: 'down', KeyL: 'right' };
const dirKey = (c: string): Dir | undefined => WASD[c] ?? ARROWS[c] ?? IJKL[c];

export type Action = 'interact' | 'menu' | 'map' | 'power' | 'rotL' | 'rotR' | 'home' | 'fullscreen' | 'hint' | 'any';

export interface MoveIntent {
  /** Screen-space step: x right, y up. */
  dir: [number, number];
  /** 0 = walking pace, 1 = flat-out run. */
  run: number;
  /** True while the player is holding (so the game may steer round obstacles). */
  flowing: boolean;
}

/** What the on-screen thumb stick should look like right now. */
export interface StickView {
  active: boolean;
  ox: number;
  oy: number;
  x: number;
  y: number;
  run: number;
}

const RUN_AFTER = 0.38; // seconds of holding before the walk starts turning into a run
const RUN_FULL = 1.05;
const DEAD = 14; // px a thumb must travel before it counts as a direction
const FAR = 78; // px of drag that means "run now"

export class Input {
  /** Direction keys currently held, oldest first. */
  private held: string[] = [];
  private shift = false;
  private queued: [number, number] | null = null;
  private holdT = 0;
  private listeners: ((a: Action) => void)[] = [];
  /** Thumb stick (touch), each axis in [-1, 1]. */
  private stick = { x: 0, y: 0, far: 0 };
  private stickHoldT = 0;
  /** The current touch has already produced a step (so lifting it is not also a flick). */
  private stickStepped = false;
  stickCam = { x: 0, y: 0 };
  /** Accumulated camera drag since last read (pixels). */
  private dragX = 0;
  private dragY = 0;
  private zoomAcc = 1;
  enabled = true;
  /** Where on a touch screen each thing is done. */
  zones: Zones = defaultZones();
  steer: 'flow' | 'step' = 'flow';
  /** A finger has gone down in (or left) one of the zones. */
  onZone: (id: ZoneId | null, e: { x: number; y: number }) => void = () => {};
  onStick: (s: StickView) => void = () => {};
  /** A click or tap on the world that was not a drag. */
  onTap: (x: number, y: number) => void = () => {};
  /** Fires on every fresh press of anything, before it is interpreted (used to skip dialogue). */
  onPress: (kind: 'key' | 'pointer', code: string) => void = () => {};

  constructor(private surface: HTMLElement) {
    addEventListener('keydown', this.onKeyDown);
    addEventListener('keyup', this.onKeyUp);
    addEventListener('blur', () => {
      this.held = [];
      this.shift = false;
    });
    this.bindPointer();
  }

  on(fn: (a: Action) => void) {
    this.listeners.push(fn);
  }
  private emit(a: Action) {
    for (const f of this.listeners) f(a);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    this.shift = e.shiftKey;
    const c = e.code;
    if (!e.repeat) this.onPress('key', c);
    if (dirKey(c)) {
      e.preventDefault();
      if (!this.held.includes(c) && !e.repeat) {
        this.held.push(c);
        const d = this.dirOf(c);
        if (d && this.enabled) this.queued = DIRS[d];
      }
      this.emit('any');
      return;
    }
    if (e.repeat) return;
    switch (c) {
      case 'Space': case 'Enter': case 'KeyF':
        e.preventDefault();
        this.emit('interact');
        break;
      case 'Escape': case 'Tab': case 'KeyB':
        e.preventDefault();
        this.emit('menu');
        break;
      case 'KeyM': this.emit('map'); break;
      case 'KeyX': this.emit('power'); break;
      case 'KeyQ': this.emit('rotL'); break;
      case 'KeyE': this.emit('rotR'); break;
      case 'KeyR': this.emit('home'); break;
      case 'KeyG': this.emit('fullscreen'); break;
      case 'KeyH': this.emit('hint'); break;
      case 'ShiftLeft': case 'ShiftRight': break;
      default: this.emit('any');
    }
  };

  /** Forget keys that are down right now (they were for something else, like closing a conversation). */
  release() {
    this.held = [];
    this.queued = null;
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.shift = e.shiftKey;
    this.held = this.held.filter((c) => c !== e.code);
  };

  /** Shift turns IJKL and the arrows into camera keys; Shift + WASD is a sprint. */
  private dirOf(code: string): Dir | null {
    if (WASD[code]) return WASD[code];
    const d = ARROWS[code] ?? IJKL[code];
    return d && !this.shift ? d : null;
  }

  /** Call once a frame. */
  tick(dt: number) {
    const keyHeld = this.held.some((c) => this.dirOf(c));
    this.holdT = keyHeld ? this.holdT + dt : 0;
    const stickOn = Math.hypot(this.stick.x, this.stick.y) > 0.01;
    this.stickHoldT = stickOn ? this.stickHoldT + dt : 0;
  }

  private ramp(t: number) {
    return Math.max(0, Math.min(1, (t - RUN_AFTER) / (RUN_FULL - RUN_AFTER)));
  }

  /** What the player wants to do this instant, or null. Consumes tap-queued steps. */
  move(): MoveIntent | null {
    if (!this.enabled) {
      this.queued = null;
      return null;
    }
    // most recently pressed held key wins
    for (let i = this.held.length - 1; i >= 0; i--) {
      const d = this.dirOf(this.held[i]);
      if (d) {
        this.queued = null;
        const sprint = this.shift && !!WASD[this.held[i]];
        return { dir: DIRS[d], run: sprint ? 1 : this.ramp(this.holdT), flowing: this.holdT > 0.2 };
      }
    }
    const { x, y, far } = this.stick;
    if (Math.hypot(x, y) > 0.01 && this.steer === 'step' && this.stickStepped) return null;
    if (Math.hypot(x, y) > 0.01) {
      this.queued = null;
      this.stickStepped = true;
      // the raw swipe direction: the game snaps it to whichever way the tiles run on screen
      const dir: [number, number] = [x, y];
      return { dir, run: Math.max(far, this.ramp(this.stickHoldT)), flowing: this.stickHoldT > 0.2 };
    }
    if (this.queued) {
      const d = this.queued;
      this.queued = null;
      return { dir: d, run: 0, flowing: false };
    }
    return null;
  }

  /** True if the player is steering by hand right now (as opposed to following a tapped path). */
  manual(): boolean {
    return this.held.some((c) => this.dirOf(c)) || Math.hypot(this.stick.x, this.stick.y) > 0.01 || this.queued !== null;
  }

  /** Continuous camera intent: x = yaw, y = pitch, each in [-1, 1]. */
  cam(): { x: number; y: number } {
    let x = this.stickCam.x, y = this.stickCam.y;
    if (this.shift) {
      for (const c of this.held) {
        const d = IJKL[c] ?? ARROWS[c];
        if (!d) continue;
        x += DIRS[d][0];
        y += DIRS[d][1];
      }
    }
    return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
  }

  takeDrag(): { x: number; y: number; zoom: number } {
    const r = { x: this.dragX, y: this.dragY, zoom: this.zoomAcc };
    this.dragX = this.dragY = 0;
    this.zoomAcc = 1;
    return r;
  }

  private bindPointer() {
    const el = this.surface;
    interface Pt { x: number; y: number; sx: number; sy: number; t0: number; moved: number; role: 'walk' | 'look' | 'zoom'; zone: ZoneId | null }
    const pts = new Map<number, Pt>();
    let walkId = -1;
    let origin = { x: 0, y: 0 };
    let pinch = 0;

    const setStick = (p: Pt | null) => {
      if (!p) {
        this.stick.x = this.stick.y = this.stick.far = 0;
        this.onStick({ active: false, ox: 0, oy: 0, x: 0, y: 0, run: 0 });
        return;
      }
      let dx = p.x - origin.x, dy = p.y - origin.y;
      let m = Math.hypot(dx, dy);
      // the stick's centre trails a thumb that wanders off, so it never runs out of travel
      if (m > FAR + 26) {
        const k = (m - FAR - 26) / m;
        origin.x += dx * k;
        origin.y += dy * k;
        dx = p.x - origin.x;
        dy = p.y - origin.y;
        m = Math.hypot(dx, dy);
      }
      if (m < DEAD) this.stick.x = this.stick.y = this.stick.far = 0;
      else {
        this.stick.x = dx / m;
        this.stick.y = -dy / m;
        this.stick.far = Math.max(0, Math.min(1, (m - 46) / (FAR - 46)));
      }
      this.onStick({ active: true, ox: origin.x, oy: origin.y, x: dx, y: dy, run: this.stick.far });
    };

    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      this.onPress('pointer', e.pointerType);
      const touch = e.pointerType !== 'mouse';
      const zone = touch ? zoneAt(this.zones, e.clientX, e.clientY) : null;
      const role: Pt['role'] = zone && zone.startsWith('zoom') ? 'zoom' : zone === 'walk' && walkId < 0 && this.enabled ? 'walk' : 'look';
      if (zone) this.onZone(zone, { x: e.clientX, y: e.clientY });
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: performance.now(), moved: 0, role, zone });
      if (role === 'walk') {
        walkId = e.pointerId;
        this.stickStepped = false;
        origin = { x: e.clientX, y: e.clientY };
        setStick(pts.get(e.pointerId)!);
      }
      pinch = 0;
    });
    el.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.moved += Math.hypot(dx, dy);
      p.x = e.clientX;
      p.y = e.clientY;
      if (p.role === 'walk') return setStick(p);
      if (p.role === 'zoom') {
        // slide up (or right, along the bottom) to come closer
        this.zoomAcc *= Math.exp((p.zone === 'zoomB' ? -dx : dy) * 0.0046);
        return this.onZone(p.zone, { x: p.x, y: p.y });
      }
      const looks = [...pts.values()].filter((q) => q.role === 'look');
      if (looks.length === 1 && (p.zone === 'look' || p.zone === null && e.pointerType === 'mouse' || walkId < 0)) {
        this.dragX += dx;
        this.dragY += dy;
      } else if (looks.length === 2) {
        const [a, b] = looks;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0 && d > 0) this.zoomAcc *= pinch / d;
        pinch = d;
      }
    });
    const up = (e: PointerEvent) => {
      const p = pts.get(e.pointerId);
      pts.delete(e.pointerId);
      pinch = 0;
      if (!p) return;
      if (p.zone) this.onZone(null, { x: p.x, y: p.y });
      const now = performance.now();
      const age = now - p.t0;
      const dx = p.x - p.sx, dy = p.y - p.sy;
      const dist = Math.hypot(dx, dy);
      if (p.role === 'walk') {
        walkId = -1;
        setStick(null);
        if (e.type === 'pointercancel') return;
        if (dist >= DEAD && age < 300) {
          // a flick: one step
          if (!this.stickStepped) this.queued = [dx / dist, -dy / dist];
        } else if (dist < DEAD && age < 320) this.onTap(p.x, p.y);
        return;
      }
      if (e.type !== 'pointercancel' && p.moved < 9 && age < 320 && e.button === 0) {
        // a stray tap while a thumb is walking isn't "go there"
        if (walkId < 0 || Math.hypot(this.stick.x, this.stick.y) < 0.01) this.onTap(p.x, p.y);
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) this.zoomAcc *= Math.exp(e.deltaY * 0.0015);
      else this.dragX -= e.deltaX * 0.6;
    }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
