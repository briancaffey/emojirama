import * as THREE from 'three';

const damp = (cur: number, goal: number, k: number, dt: number) => cur + (goal - cur) * (1 - Math.exp(-k * dt));
const TAU = Math.PI * 2;
/** The short way round from one bearing to another. */
export const turn = (from: number, to: number) => {
  const d = (((to - from) % TAU) + TAU) % TAU;
  return d > Math.PI ? d - TAU : d;
};

/** Exactly where a camera is and how it sees. `dist` is how much it takes in, whatever the lens: a longer lens stands further back. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  dist: number;
  /** Degrees. 30 is home, 10 is flat as a painting, 60 leans over you. */
  fov: number;
  roll: number;
  /** 0 = all sharp; 1 = only what it is looking at. */
  blur: number;
}

/**
 * The camera. In play it follows: everything is a goal value chased by
 * exponential smoothing, so input never moves the view directly, it only nudges
 * goals. A film can take hold of it (`held`) and place it exactly; letting go
 * eases back to wherever following would have had it.
 */
export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.5, 600);
  static readonly HOME_YAW = Math.PI / 6;
  static readonly HOME_PITCH = 0.74;
  static readonly HOME_DIST = 23;
  static readonly LENS = 30;

  // what is on screen now
  yaw = CameraRig.HOME_YAW;
  pitch = CameraRig.HOME_PITCH;
  dist = CameraRig.HOME_DIST;
  fov = CameraRig.LENS;
  roll = 0;
  blur = 0;
  readonly target = new THREE.Vector3();

  // where the player has put it
  goalYaw = this.yaw;
  goalPitch = this.pitch;
  goalDist = this.dist;
  readonly goal = new THREE.Vector3();
  /** Offsets the game adds for mood (running, idling, the framing of a place). They never change what the player set. */
  readonly auto = { yaw: 0, pitch: 0, dist: 0, fov: 0, blur: 0 };
  /** The bearing that "up the screen" means for walking. Held steady while a key is down, so a camera that swings round mid-stride doesn't turn you with it. */
  steer = this.yaw;

  /** Set by a film: the camera is exactly here. */
  held: Pose | null = null;
  private letGo = { from: null as Pose | null, t: 0, dur: 1 };

  /** Seconds the camera trails what it follows. */
  static readonly LAG = 0.26;
  private free: Pose = { x: 0, y: 0, z: 0, yaw: this.yaw, pitch: this.pitch, dist: this.dist, fov: CameraRig.LENS, roll: 0, blur: 0 };
  private vel = new THREE.Vector3();
  /** The yaw pieces face. Chases the camera on an under-damped spring so they swivel with a little weight. */
  pieceYaw = this.yaw;
  private pieceVel = 0;
  private shakeAmt = 0;
  private aspectBoost = 1;

  resize(w: number, h: number) {
    this.camera.aspect = w / h;
    // in portrait, pull back so the board still has width
    this.aspectBoost = w < h ? Math.min(1.9, 1 + (h / w - 1) * 0.6) : 1;
    this.camera.updateProjectionMatrix();
  }

  rotate(dYaw: number, dPitch = 0) {
    this.goalYaw += dYaw;
    this.goalPitch = THREE.MathUtils.clamp(this.goalPitch + dPitch, 0.32, 1.35);
  }

  /** Quarter-turn, landing on a clean isometric angle. */
  step(dir: number) {
    const q = Math.PI / 2;
    const base = CameraRig.HOME_YAW;
    const idx = Math.round((this.goalYaw - base) / q) + dir;
    this.goalYaw = base + idx * q;
  }

  zoom(factor: number) {
    this.goalDist = THREE.MathUtils.clamp(this.goalDist * factor, 8, 38);
  }

  home() {
    const turns = Math.round((this.goalYaw - CameraRig.HOME_YAW) / TAU);
    this.goalYaw = CameraRig.HOME_YAW + turns * TAU;
    this.goalPitch = CameraRig.HOME_PITCH;
    this.goalDist = CameraRig.HOME_DIST;
  }

  shake(amount: number) {
    this.shakeAmt = Math.max(this.shakeAmt, amount);
  }

  /** Turn to face a bearing by the shortest way round. */
  face(yaw: number) {
    this.goalYaw += turn(this.goalYaw, yaw);
  }

  /** What is on screen now, as somewhere to start from. */
  pose(): Pose {
    return { x: this.target.x, y: this.target.y, z: this.target.z, yaw: this.yaw, pitch: this.pitch, dist: this.dist, fov: this.fov, roll: this.roll, blur: this.blur };
  }
  /** Where following would have it, once everything has settled. */
  rest(): Pose {
    return { x: this.goal.x, y: this.goal.y, z: this.goal.z, yaw: this.goalYaw + this.auto.yaw, pitch: this.goalPitch + this.auto.pitch, dist: this.goalDist + this.auto.dist, fov: CameraRig.LENS + this.auto.fov, roll: 0, blur: this.auto.blur };
  }
  release(seconds: number) {
    if (!this.held) return;
    this.letGo = { from: this.pose(), t: 0, dur: Math.max(0.01, seconds) };
    this.held = null;
  }

  snap() {
    Object.assign(this.free, this.rest());
    this.vel.set(0, 0, 0);
    this.letGo.from = null;
    if (!this.held) this.show(this.free);
    this.pieceYaw = this.yaw;
    this.pieceVel = 0;
  }
  private show(p: Pose) {
    this.target.set(p.x, p.y, p.z);
    this.yaw += turn(this.yaw, p.yaw);
    this.pitch = p.pitch;
    this.dist = p.dist;
    this.fov = p.fov;
    this.roll = p.roll;
    this.blur = p.blur;
  }

  /**
   * Convert a screen-space intent (x right, y up) into a grid step, relative
   * to where the camera is looking. Returns [dx, dy] on the grid.
   */
  gridDir(ix: number, iy: number): [number, number] {
    // the ground is seen at a tilt, so a tile's depth looks shorter than its width: undo that
    iy /= Math.max(0.35, Math.sin(this.pitch));
    const s = Math.sin(this.steer), c = Math.cos(this.steer);
    const wx = -s * iy + c * ix;
    const wz = -c * iy - s * ix;
    return Math.abs(wx) > Math.abs(wz) ? [Math.sign(wx), 0] : [0, Math.sign(wz)];
  }

  update(dt: number) {
    const f = this.free, a = this.auto;
    f.yaw = damp(f.yaw, this.goalYaw + a.yaw, 9, dt);
    f.pitch = damp(f.pitch, THREE.MathUtils.clamp(this.goalPitch + a.pitch, 0.12, 1.53), 9, dt);
    f.dist = damp(f.dist, Math.max(7, this.goalDist + a.dist), 7, dt);
    f.fov = damp(f.fov, CameraRig.LENS + a.fov, 5, dt);
    f.blur = damp(f.blur, a.blur, 4, dt);
    // critically damped: it has momentum, so a corner is always a curve
    for (const k of ['x', 'y', 'z'] as const) {
      const w = 2 / (k === 'y' ? CameraRig.LAG * 1.5 : CameraRig.LAG), x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
      const d = f[k] - this.goal[k], t = (this.vel[k] + w * d) * dt;
      this.vel[k] = (this.vel[k] - w * t) * e;
      f[k] = this.goal[k] + (d + t) * e;
    }
    if (this.held) this.show(this.held);
    else if (this.letGo.from) {
      const L = this.letGo, p = L.from!;
      L.t += dt / L.dur;
      const k = L.t >= 1 ? 1 : L.t * L.t * (3 - 2 * L.t);
      this.show({ ...mixPose(p, f, k), yaw: p.yaw + turn(p.yaw, f.yaw) * k });
      if (L.t >= 1) L.from = null;
    } else this.show(f);

    const k = 110, d = 12;
    this.pieceVel += ((this.yaw - this.pieceYaw) * k - this.pieceVel * d) * dt;
    this.pieceYaw += this.pieceVel * dt;

    const cam = this.camera;
    if (Math.abs(cam.fov - this.fov) > 0.001) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
    const dist = (this.dist * this.aspectBoost * Math.tan((CameraRig.LENS * Math.PI) / 360)) / Math.tan((this.fov * Math.PI) / 360);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    cam.position.set(
      this.target.x + Math.sin(this.yaw) * cp * dist,
      this.target.y + sp * dist,
      this.target.z + Math.cos(this.yaw) * cp * dist,
    );
    if (this.shakeAmt > 0.001) {
      cam.position.x += (Math.random() - 0.5) * this.shakeAmt;
      cam.position.y += (Math.random() - 0.5) * this.shakeAmt;
      this.shakeAmt *= Math.exp(-9 * dt);
    }
    // straight down has no "up" of its own: take it from the bearing
    cam.up.set(-Math.sin(this.yaw) * sp, cp, -Math.cos(this.yaw) * sp);
    cam.lookAt(this.target);
    if (this.roll) cam.rotateZ(this.roll);
  }
  /** How far the lens is from what it is looking at. */
  get reach() {
    return this.camera.position.distanceTo(this.target);
  }
}

/** Part of the way from one pose to another. */
export function mixPose(a: Pose, b: Pose, k: number): Pose {
  const o = {} as Pose;
  for (const n of ['x', 'y', 'z', 'yaw', 'pitch', 'dist', 'fov', 'roll', 'blur'] as const) o[n] = a[n] + (b[n] - a[n]) * k;
  return o;
}
