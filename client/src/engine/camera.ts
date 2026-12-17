import * as THREE from 'three';

const damp = (cur: number, goal: number, k: number, dt: number) => cur + (goal - cur) * (1 - Math.exp(-k * dt));

/**
 * Orbit-follow camera. Everything is a goal value chased by exponential
 * smoothing, so input never moves the view directly — it only nudges goals.
 */
export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400);
  static readonly HOME_YAW = Math.PI / 6;
  static readonly HOME_PITCH = 0.74;
  static readonly HOME_DIST = 23;

  yaw = CameraRig.HOME_YAW;
  pitch = CameraRig.HOME_PITCH;
  dist = CameraRig.HOME_DIST;
  goalYaw = this.yaw;
  goalPitch = this.pitch;
  goalDist = this.dist;
  readonly target = new THREE.Vector3();
  readonly goal = new THREE.Vector3();
  /** Seconds the camera trails what it follows. */
  static readonly LAG = 0.26;
  private vel = new THREE.Vector3();
  /** The yaw pieces face. Chases the camera on an under-damped spring so they swivel with a little weight. */
  pieceYaw = this.yaw;
  private pieceVel = 0;
  private shakeAmt = 0;
  private aspectBoost = 1;
  /** Offsets the game adds for mood (running, idling, scene framing). They never change what the player set. */
  readonly auto = { yaw: 0, pitch: 0, dist: 0 };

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
    const turns = Math.round((this.goalYaw - CameraRig.HOME_YAW) / (Math.PI * 2));
    this.goalYaw = CameraRig.HOME_YAW + turns * Math.PI * 2;
    this.goalPitch = CameraRig.HOME_PITCH;
    this.goalDist = CameraRig.HOME_DIST;
  }

  shake(amount: number) {
    this.shakeAmt = Math.max(this.shakeAmt, amount);
  }

  /** Turn to face a bearing by the shortest way round. */
  face(yaw: number) {
    const t = Math.PI * 2;
    this.goalYaw = yaw + Math.round((this.goalYaw - yaw) / t) * t;
  }

  snap() {
    this.target.copy(this.goal);
    this.vel.set(0, 0, 0);
    this.yaw = this.goalYaw + this.auto.yaw;
    this.pitch = this.goalPitch + this.auto.pitch;
    this.dist = this.goalDist + this.auto.dist;
    this.pieceYaw = this.yaw;
    this.pieceVel = 0;
  }

  /**
   * Convert a screen-space intent (x right, y up) into a grid step, relative
   * to where the camera is looking. Returns [dx, dy] on the grid.
   */
  gridDir(ix: number, iy: number): [number, number] {
    // the ground is seen at a tilt, so a tile's depth looks shorter than its width: undo that
    iy /= Math.max(0.35, Math.sin(this.pitch));
    const s = Math.sin(this.goalYaw), c = Math.cos(this.goalYaw);
    const wx = -s * iy + c * ix;
    const wz = -c * iy - s * ix;
    return Math.abs(wx) > Math.abs(wz) ? [Math.sign(wx), 0] : [0, Math.sign(wz)];
  }

  update(dt: number) {
    this.yaw = damp(this.yaw, this.goalYaw + this.auto.yaw, 9, dt);
    this.pitch = damp(this.pitch, THREE.MathUtils.clamp(this.goalPitch + this.auto.pitch, 0.2, 1.45), 9, dt);
    this.dist = damp(this.dist, Math.max(7, this.goalDist + this.auto.dist), 7, dt);
    // critically damped: it has momentum, so a corner is always a curve
    for (const a of ['x', 'y', 'z'] as const) {
      const w = 2 / (a === 'y' ? CameraRig.LAG * 1.5 : CameraRig.LAG), x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
      const d = this.target[a] - this.goal[a], t = (this.vel[a] + w * d) * dt;
      this.vel[a] = (this.vel[a] - w * t) * e;
      this.target[a] = this.goal[a] + (d + t) * e;
    }

    const k = 110, d = 12;
    this.pieceVel += ((this.yaw - this.pieceYaw) * k - this.pieceVel * d) * dt;
    this.pieceYaw += this.pieceVel * dt;

    const dist = this.dist * this.aspectBoost;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const cam = this.camera;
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
    cam.lookAt(this.target);
  }
}
