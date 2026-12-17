import { CameraRig, mixPose, turn, type Pose } from '../engine/camera';
import type { Text } from '../i18n';
import type { G, MoveStyle, Speaker } from './types';

/**
 * CINEMA
 *
 * A film is a list of beats: move the camera, walk somebody somewhere, say a
 * line, do something to the world. It is plain data, so it can be written beside
 * the scene it belongs to, made by a function, or (one day) loaded from a file.
 *
 *   g.play([
 *     { cut: { on: [30, 20], dist: 40, pitch: 80, lens: 14 } },
 *     { cam: [{ pitch: 30, yaw: 90 }, { on: 'player', dist: 16 }], for: 5, ease: 'inOut', and: true },
 *     { walk: [[30, 24], [30, 20]] },
 *     { say: { zh: '到了。', en: 'Here we are.' }, who },
 *   ]);
 *
 * Every beat knows how to be skipped as well as how to be played, so skipping a
 * film always leaves the world as it would have been at the end of it. When the
 * film is over the camera goes back to following the player.
 */

/** Somewhere to look: the player, a person or thing by key or name, or a spot (x, y, height above the ground). */
export type Anchor = string | [number, number] | [number, number, number];

/** One framing. Angles are in degrees. Anything left out stays as it was in the frame before. */
export interface Frame {
  on?: Anchor;
  /** Look this far above it, or beside it (across, down the board). */
  up?: number;
  by?: [number, number];
  /** Where the camera stands: 0 is to the south looking north, 90 to the east. */
  yaw?: number;
  /** 90 is straight down; 10 is nearly lying on the ground. */
  pitch?: number;
  /** How much it takes in. 23 is ordinary. */
  dist?: number;
  /** Degrees of view. 30 is ordinary; 10 flattens, 60 exaggerates. */
  lens?: number;
  roll?: number;
  /** 0..1: how soft everything else goes. */
  blur?: number;
}
export type Ease = 'inOut' | 'in' | 'out' | 'line';

/** `and: true` starts a beat without waiting for it to finish before the next. */
export type Beat = { and?: boolean } & (
  | { cam: Frame | Frame[]; for: number; ease?: Ease }
  /** Straight to it, no travelling. */
  | { cut: Frame }
  | { walk: [number, number][]; who?: string; pace?: number; style?: MoveStyle; /** Carries this along: a raft, a bicycle. */ with?: string; /** Over anything, even water. */ over?: boolean }
  | { say: Text | Text[]; who?: Speaker | null }
  | { title: Text; sub?: Text }
  /** Words that come and go without stopping anything. */
  | { caption: Text; for?: number }
  | { fade: number; for?: number; color?: string }
  | { wait: number }
  | { do: (g: G) => void | Promise<void> }
  | { all: Beat[] }
);
export type Film = Beat[];

export interface PlayOpts {
  /** Any key or touch ends it: for openings you've seen before. */
  light?: boolean;
  /** Leave the camera where the film left it. */
  keep?: boolean;
  /** Seconds to go back to following. */
  back?: number;
  /** Without the black bars. */
  bare?: boolean;
}

/** What a director needs from the game. Small on purpose: a different engine could supply it. */
export interface Stage {
  rig: CameraRig;
  api: G;
  /** Where an anchor is right now. */
  find(a: Anchor): [number, number, number];
  walk(b: { walk: [number, number][]; who?: string; pace?: number; style?: MoveStyle; with?: string; over?: boolean }, hurry: () => boolean): Promise<void>;
  ui: { cinema(on: boolean, skip?: boolean): void; caption(t: Text | null, seconds?: number): void; fade(to: number, seconds: number, color?: string): void; hush(): void; unhush(): void };
}

const EASE: Record<Ease, (t: number) => number> = { inOut: (t) => t * t * t * (t * (t * 6 - 15) + 10), in: (t) => t * t, out: (t) => 1 - (1 - t) * (1 - t) * (1 - t), line: (t) => t };
const RAD = Math.PI / 180;

export class Director {
  private depth = 0;
  private light = false;
  private hurry = false;
  private shot: { from: Pose; frames: Frame[]; t: number; dur: number; ease: Ease; done: () => void } | null = null;
  /** The last frame asked for, with nothing left out. */
  private last: Frame = {};
  private waits: { left: number; done: () => void }[] = [];

  constructor(private stage: Stage) {}

  /** Is the camera (or the player) in somebody else's hands? */
  get rolling() {
    return this.depth > 0 || !!this.stage.rig.held;
  }
  get playing() {
    return this.depth > 0;
  }
  get skippable() {
    return this.depth > 0 && !this.hurry;
  }
  get brief() {
    return this.depth > 0 && this.light;
  }

  // ---- playing

  async play(film: Film, o: PlayOpts = {}): Promise<void> {
    const outer = this.depth === 0;
    if (outer) {
      this.hurry = false;
      this.light = !!o.light;
      this.last = {};
    }
    this.depth++;
    if (!o.bare && !o.light) this.stage.ui.cinema(true, true);
    const loose: Promise<void>[] = [];
    try {
      for (const b of film) {
        const p = this.beat(b);
        if (b.and) loose.push(p);
        else await p;
      }
      await Promise.all(loose);
    } finally {
      this.depth--;
      if (outer) {
        if (!o.keep) this.release(this.hurry ? 0.5 : o.back ?? 1.4);
        this.stage.ui.caption(null);
        if (this.hurry) this.stage.ui.unhush();
        this.stage.ui.cinema(false);
        this.hurry = false;
      }
    }
  }

  /** Jump to the end. Everything that was going to happen still happens. */
  skip() {
    if (!this.skippable) return;
    this.hurry = true;
    for (const w of this.waits.splice(0)) w.done();
    if (this.shot) this.finish();
    this.stage.ui.hush();
  }

  private async beat(b: Beat): Promise<void> {
    const { ui, api } = this.stage;
    if ('cam' in b) return this.move(Array.isArray(b.cam) ? b.cam : [b.cam], b.for, b.ease);
    if ('cut' in b) return this.move([b.cut], 0);
    if ('walk' in b) return this.stage.walk(b, () => this.hurry);
    if ('say' in b) {
      for (const t of Array.isArray(b.say) ? b.say : [b.say]) if (!this.hurry) await api.say(b.who ?? null, t);
      return;
    }
    if ('title' in b) return api.title(b.title, b.sub ?? '');
    if ('caption' in b) {
      if (this.hurry) return;
      ui.caption(b.caption, b.for ?? 3);
      return this.wait(b.for ?? 3);
    }
    if ('fade' in b) {
      ui.fade(b.fade, this.hurry ? 0 : b.for ?? 0.6, b.color);
      return this.wait(b.for ?? 0.6);
    }
    if ('wait' in b) return this.wait(b.wait);
    if ('do' in b) return void (await b.do(api));
    await Promise.all(b.all.map((x) => this.beat(x)));
  }

  private wait(seconds: number): Promise<void> {
    return this.hurry ? Promise.resolve() : new Promise((done) => this.waits.push({ left: seconds, done }));
  }

  // ---- the camera

  /** Travel through these framings. Resolves when it gets there. */
  move(frames: Frame[], seconds: number, ease: Ease = 'inOut'): Promise<void> {
    if (this.shot) this.finish();
    const from = this.stage.rig.pose();
    // a frame says only what changes, so fill in the rest from the one before
    const full: Frame[] = [];
    let was: Frame = this.stage.rig.held || Object.keys(this.last).length ? this.last : {};
    for (const f of frames) {
      was = { ...was, ...f };
      if (f.on !== undefined && f.by === undefined) delete was.by;
      full.push(was);
    }
    this.last = was;
    return new Promise((done) => {
      this.shot = { from, frames: full, t: 0, dur: this.hurry ? 0 : seconds, ease, done };
      if (!this.shot.dur) this.finish();
    });
  }
  private finish() {
    const s = this.shot!;
    this.shot = null;
    this.stage.rig.held = this.pose(s.frames[s.frames.length - 1], s.from);
    s.done();
  }
  release(seconds = 1.2) {
    if (this.shot) this.finish();
    this.last = {};
    this.stage.rig.release(seconds);
  }

  private pose(f: Frame, base: Pose): Pose {
    const r = this.stage.rig, rest = r.rest();
    const at = f.on === undefined ? [base.x, base.z, base.y] : this.stage.find(f.on);
    return {
      x: at[0] + (f.by?.[0] ?? 0), z: at[1] + (f.by?.[1] ?? 0), y: at[2] + (f.up ?? 0),
      yaw: f.yaw === undefined ? base.yaw : f.yaw * RAD,
      pitch: f.pitch === undefined ? rest.pitch : f.pitch * RAD,
      dist: f.dist ?? rest.dist, fov: f.lens ?? CameraRig.LENS, roll: (f.roll ?? 0) * RAD, blur: f.blur ?? 0,
    };
  }

  update(dt: number) {
    for (let i = this.waits.length - 1; i >= 0; i--) if ((this.waits[i].left -= dt) <= 0) this.waits.splice(i, 1)[0].done();
    const s = this.shot;
    if (!s) {
      // hold the last framing, which may be of something that moves
      if (this.stage.rig.held && this.last.on !== undefined) this.stage.rig.held = this.pose(this.last, this.stage.rig.held);
      return;
    }
    s.t += dt / s.dur;
    if (s.t >= 1) return this.finish();
    const pts: Pose[] = [s.from];
    for (const f of s.frames) {
      const p = this.pose(f, pts[pts.length - 1]);
      // a bearing written out in full (say 400) is a full turn and then some; otherwise go the short way round
      const b = pts[pts.length - 1].yaw;
      if (f.yaw === undefined || Math.abs(f.yaw) <= 360) p.yaw = b + turn(b, p.yaw);
      pts.push(p);
    }
    const u = EASE[s.ease](s.t) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u));
    this.stage.rig.held = pts.length === 2 ? mixPose(pts[0], pts[1], u) : spline(pts, i, u - i);
  }
}

/** A smooth curve through every pose, so a move with stops along the way never has corners. */
function spline(p: Pose[], i: number, t: number): Pose {
  const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
  const o = {} as Pose;
  for (const n of Object.keys(b) as (keyof Pose)[]) o[n] = 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
  o.dist = Math.max(4, o.dist);
  o.blur = Math.min(1, Math.max(0, o.blur));
  return o;
}

// ------------------------------------------------------------ openings

/**
 * Every place has a way of introducing itself. Scenes can write their own
 * (`SceneData.opening`); this makes one for any that haven't: the camera comes in
 * from somewhere else while you walk the first few steps by yourself. `steps` is
 * where you are going; `seed` picks which of several it is.
 */
export function opening(steps: [number, number][], seed: number, first: boolean): Film {
  const side = seed & 1 ? 1 : -1, home = 30;
  const end: Frame = { on: 'player', up: 0 };
  if (!first) return [{ cut: { ...end, yaw: home + side * 38, pitch: 30, dist: 30, blur: 0.35 } }, { cam: { yaw: home, pitch: 42, dist: 23, blur: 0 }, for: 1.5, and: true, ease: 'out' }, { walk: steps.slice(0, 2), pace: 0.2 }];
  const ways: [Frame, Frame[]][] = [
    // down out of the sky
    [{ pitch: 84, dist: 46, yaw: home + side * 100, lens: 18 }, [{ pitch: 60, dist: 34, yaw: home + side * 40 }]],
    // up off the ground
    [{ pitch: 9, dist: 12, yaw: home + side * 70, up: 1.2, lens: 48, blur: 0.6 }, [{ pitch: 20, dist: 17, yaw: home + side * 34, up: 0.6, blur: 0.4 }]],
    // all the way round
    [{ pitch: 26, dist: 40, yaw: home + side * 170, lens: 26, blur: 0.3 }, [{ pitch: 34, dist: 31, yaw: home + side * 80 }]],
    // from a long way off, through a long lens
    [{ pitch: 22, dist: 34, yaw: home - side * 50, lens: 9, up: 2, blur: 0.5 }, [{ pitch: 32, dist: 27, yaw: home - side * 18, lens: 16, up: 1 }]],
  ];
  const [a, mid] = ways[(seed >> 1) % ways.length];
  return [{ cut: { ...end, ...a } }, { cam: [...mid, { ...end, up: 0, yaw: home, pitch: 42.4, dist: 23, lens: 30, blur: 0 }], for: 4, and: true }, { wait: 1.5 }, { walk: steps, pace: 0.1 }];
}
