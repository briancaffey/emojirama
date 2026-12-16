/** Keyboard, mouse and touch, reduced to intents the game can poll. */

type Dir = 'up' | 'down' | 'left' | 'right';
const DIRS: Record<Dir, [number, number]> = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };

const MOVE_KEYS: Record<string, Dir> = {
  KeyW: 'up', KeyA: 'left', KeyS: 'down', KeyD: 'right',
  ArrowUp: 'up', ArrowLeft: 'left', ArrowDown: 'down', ArrowRight: 'right',
};
// IJKL move the piece; with Shift they move the camera instead.
const IJKL: Record<string, Dir> = { KeyI: 'up', KeyJ: 'left', KeyK: 'down', KeyL: 'right' };

export type Action = 'interact' | 'menu' | 'rotL' | 'rotR' | 'home' | 'fullscreen' | 'hint' | 'any';

export class Input {
  /** Directions currently held, oldest first. */
  private held: string[] = [];
  private shift = false;
  private queued: Dir | null = null;
  private listeners: ((a: Action) => void)[] = [];
  /** Virtual sticks (mobile), each in [-1, 1]. */
  stickMove = { x: 0, y: 0 };
  stickCam = { x: 0, y: 0 };
  /** Accumulated camera drag since last read (pixels). */
  private dragX = 0;
  private dragY = 0;
  private zoomAcc = 1;
  enabled = true;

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
    if (MOVE_KEYS[c] || IJKL[c]) {
      e.preventDefault();
      if (!this.held.includes(c)) {
        this.held.push(c);
        const d = this.dirOf(c);
        if (d) this.queued = d;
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
      case 'Escape': case 'Tab': case 'KeyB': case 'KeyM':
        e.preventDefault();
        this.emit('menu');
        break;
      case 'KeyQ': this.emit('rotL'); break;
      case 'KeyE': this.emit('rotR'); break;
      case 'KeyR': this.emit('home'); break;
      case 'KeyG': this.emit('fullscreen'); break;
      case 'KeyH': this.emit('hint'); break;
      case 'ShiftLeft': case 'ShiftRight': break;
      default: this.emit('any');
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.shift = e.shiftKey;
    this.held = this.held.filter((c) => c !== e.code);
  };

  private dirOf(code: string): Dir | null {
    if (MOVE_KEYS[code]) return this.shift && code.startsWith('Arrow') ? null : MOVE_KEYS[code];
    if (IJKL[code]) return this.shift ? null : IJKL[code];
    return null;
  }

  /** The screen-space direction the player wants to step, or null. Consumes tap-queued input. */
  move(): [number, number] | null {
    if (!this.enabled) {
      this.queued = null;
      return null;
    }
    // most recently pressed held key wins
    for (let i = this.held.length - 1; i >= 0; i--) {
      const d = this.dirOf(this.held[i]);
      if (d) {
        this.queued = null;
        return DIRS[d];
      }
    }
    const { x, y } = this.stickMove;
    if (Math.hypot(x, y) > 0.35) {
      this.queued = null;
      return Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)];
    }
    if (this.queued) {
      const d = this.queued;
      this.queued = null;
      return DIRS[d];
    }
    return null;
  }

  /** Continuous camera intent: x = yaw, y = pitch, each in [-1, 1]. */
  cam(): { x: number; y: number } {
    let x = this.stickCam.x, y = this.stickCam.y;
    if (this.shift) {
      for (const c of this.held) {
        const d = IJKL[c] ?? (c.startsWith('Arrow') ? MOVE_KEYS[c] : undefined);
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
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      pinch = 0;
    });
    el.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      if (pts.size === 1) {
        this.dragX += e.clientX - p.x;
        this.dragY += e.clientY - p.y;
      }
      p.x = e.clientX;
      p.y = e.clientY;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0 && d > 0) this.zoomAcc *= pinch / d;
        pinch = d;
      }
    });
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      pinch = 0;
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
