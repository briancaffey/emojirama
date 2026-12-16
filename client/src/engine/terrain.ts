import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { WAVE_GLSL } from './pieces';

/** Tile surface behaviours understood by the column shader. */
export const enum Surf {
  Ground = 0,
  Water = 1,
  Lava = 2,
  Glow = 3,
  Star = 4,
  /** Solid ground with slow bands of light drifting across it. */
  Shimmer = 5,
}

const DEPTH = 9;

const VERT = /* glsl */ `
attribute vec3 iPos;   // x, top height, z
attribute vec3 iCol;
attribute vec2 iK;     // surface kind, press
attribute float iS;    // width: 1 for a tile, less for a post or a trunk
uniform float uTime;
${WAVE_GLSL}
varying vec3 vCol;
varying vec3 vN;
varying vec3 vLocal;
varying vec3 vWorld;
varying float vKind;
varying float vHaze;
varying float vRip;

void main() {
  float t = waveT(iPos.xz);
  vec3 w = position * vec3(iS, 1.0, iS) + iPos;
  w.y -= iK.y;
  if (iK.x > 0.5 && iK.x < 1.5) {
    w.y += sin(uTime * 1.6 + iPos.x * 0.9 + iPos.z * 0.7) * 0.035 + sin(uTime * 1.1 - iPos.x * 0.5 + iPos.z * 1.3) * 0.025;
  }
  if (iK.x > 3.5 && iK.x < 4.5) {
    w.y += sin(uTime * 0.7 + iPos.x * 1.7 + iPos.z * 2.3) * 0.05;
  }
  float sink = (1.0 - waveRise(t)) * uDrop;
  vRip = ripple(iPos.xz);
  w.y += vRip - sink - curveDrop(iPos.xz);
  vHaze = max(hazeAt(iPos.xz), smoothstep(0.5, 6.5, sink));
  vCol = iCol;
  vN = normal;
  vLocal = position;
  vWorld = w;
  vKind = iK.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform vec3 uFog;
uniform vec3 uFog2;
uniform float uResY;
// mist is a vertical gradient in screen space, so everything dissolves into the painted sky behind it
vec3 fogCol() { return mix(uFog2, uFog, smoothstep(0.0, 0.92, gl_FragCoord.y / uResY)); }
varying float vRip;
uniform vec3 uLightDir;
uniform float uAmbient;
uniform float uTime;
uniform float uFadeTop;
uniform float uFadeDepth;
varying vec3 vCol;
varying vec3 vN;
varying vec3 vLocal;
varying vec3 vWorld;
varying float vKind;
varying float vHaze;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec3 n = normalize(vN);
  float top = smoothstep(0.5, 0.9, n.y);
  float diff = max(dot(n, uLightDir), 0.0);
  float light = uAmbient + (1.0 - uAmbient) * diff * 1.25;
  // a faint skylight on the shadowed sides keeps them colourful instead of muddy
  light += (1.0 - top) * 0.08 * (n.x * 0.5 + 0.5);
  vec3 col = vCol;

  // sides: slightly deeper, more saturated tone of the top colour
  col = mix(col * vec3(0.82, 0.78, 0.86), col, top);

  // top: a soft bevel highlight near the rim so every tile reads as a separate block
  float edge = max(abs(vLocal.x), abs(vLocal.z)) / 0.5;
  col *= 1.0 + top * (0.07 * smoothstep(0.72, 0.98, edge) - 0.035 * (1.0 - smoothstep(0.0, 0.9, edge)));

  if (vKind > 0.5 && vKind < 1.5) {
    // water: drifting light bands and sparkles
    float wv = sin(vWorld.x * 2.3 + uTime * 1.3) * sin(vWorld.z * 2.1 - uTime * 1.1);
    col += top * vec3(0.10, 0.14, 0.16) * smoothstep(0.55, 1.0, wv);
    float sp = hash(floor(vWorld.xz * 6.0) + floor(uTime * 2.5));
    col += top * vec3(0.5) * step(0.992, sp);
    light = mix(light, 1.0, 0.35);
  } else if (vKind > 1.5 && vKind < 2.5) {
    // lava: slow pulsing emissive
    float p = 0.5 + 0.5 * sin(uTime * 2.0 + vWorld.x * 1.7 + vWorld.z * 1.3);
    col = mix(col, vec3(1.0, 0.86, 0.25), top * p * 0.55);
    light = mix(light, 1.25, 0.8);
  } else if (vKind > 2.5 && vKind < 3.5) {
    float p = 0.5 + 0.5 * sin(uTime * 1.5 + vWorld.x * 0.8 - vWorld.z * 0.6);
    col += top * col * p * 0.45;
    light = mix(light, 1.15, 0.6);
  } else if (vKind > 4.5) {
    float bnd = sin(vWorld.x * 0.42 + vWorld.z * 0.3 - uTime * 0.75) * 0.5 + 0.5;
    col = mix(col, col * 1.22 + 0.07, top * smoothstep(0.62, 1.0, bnd));
  } else if (vKind > 3.5) {
    float sp = hash(floor(vWorld.xz * 5.0));
    float tw = 0.5 + 0.5 * sin(uTime * 2.0 + sp * 40.0);
    col += top * vec3(0.9, 0.85, 1.0) * step(0.965, sp) * tw;
    col += (1.0 - top) * vec3(0.25, 0.1, 0.45) * smoothstep(0.0, -1.5, vLocal.y) * 0.6;
    light = mix(light, 1.0, 0.7);
  }

  col *= light;
  col += top * max(vRip, 0.0) * (0.35 * vCol + 0.12);
  // a touch of extra saturation: painted wood, not pastel
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = max(mix(vec3(luma), col, 1.22), 0.0);
  // columns dissolve into the backdrop as they descend
  float fade = smoothstep(-2.6, -7.5, vLocal.y);
  col = mix(col, fogCol(), max(fade, vHaze));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

export interface ColumnData {
  x: number;
  z: number;
  h: number;
  color: number;
  surf: Surf;
  width?: number;
}

/** The board: one instanced rounded column per tile. */
export class TerrainRenderer {
  readonly group = new THREE.Group();
  readonly uniforms: Record<string, THREE.IUniform>;
  private mesh: THREE.Mesh | null = null;
  private iK: THREE.InstancedBufferAttribute | null = null;
  private iP: THREE.InstancedBufferAttribute | null = null;
  private iC: THREE.InstancedBufferAttribute | null = null;
  private index = new Map<number, number>();
  private presses = new Map<number, { v: number; vel: number; target: number }>();
  private material: THREE.ShaderMaterial;
  private box: THREE.BufferGeometry;

  constructor(detail = 2) {
    const box = new RoundedBoxGeometry(1.006, DEPTH, 1.006, detail, 0.075);
    box.translate(0, -DEPTH / 2, 0);
    this.box = box;
    this.uniforms = {
      uTime: { value: 0 },
      uFog: { value: new THREE.Color(0x8fd8ff) },
      uFog2: { value: new THREE.Color(0x8fd8ff) },
      uResY: { value: 1000 },
      uClock: { value: 0 },
      uRip: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
      uLightDir: { value: new THREE.Vector3(-0.5, 0.78, 0.38).normalize() },
      uAmbient: { value: 0.62 },
      uFadeTop: { value: -0.6 },
      uFadeDepth: { value: 5.5 },
      uWave: { value: 1e6 },
      uOrigin: { value: new THREE.Vector2() },
      uDrop: { value: 9 },
      uFocus: { value: new THREE.Vector3() },
      uHorizon: { value: new THREE.Vector4(1e5, 0, 1e5, 1e6) },
    };
    this.material = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG });
  }

  /** Columns drawn right now. */
  get count() {
    return this.index.size;
  }

  private key(x: number, z: number) {
    return (x + 1048576) * 2097152 + (z + 1048576);
  }

  setColumns(cols: ColumnData[]) {
    if (this.mesh) {
      this.group.remove(this.mesh);
      this.mesh.geometry.dispose();
    }
    this.index.clear();
    this.presses.clear();
    const n = cols.length;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), k = new Float32Array(n * 2), wide = new Float32Array(n);
    const c = new THREE.Color();
    cols.forEach((t, i) => {
      pos[i * 3] = t.x;
      pos[i * 3 + 1] = t.h;
      pos[i * 3 + 2] = t.z;
      c.set(t.color);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      k[i * 2] = t.surf;
      wide[i] = t.width ?? 1;
      this.index.set(this.key(t.x, t.z), i);
    });
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', this.box.getAttribute('position'));
    geo.setAttribute('normal', this.box.getAttribute('normal'));
    geo.setIndex(this.box.getIndex());
    this.iP = new THREE.InstancedBufferAttribute(pos, 3);
    this.iP.setUsage(THREE.DynamicDrawUsage);
    this.iC = new THREE.InstancedBufferAttribute(col, 3);
    geo.setAttribute('iS', new THREE.InstancedBufferAttribute(wide, 1));
    geo.setAttribute('iPos', this.iP);
    geo.setAttribute('iCol', this.iC);
    this.iK = new THREE.InstancedBufferAttribute(k, 2);
    this.iK.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iK', this.iK);
    geo.instanceCount = n;
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
  }

  /** Change one live column: its height, and optionally colour / surface. */
  patch(x: number, z: number, h: number, color?: number, surf?: Surf) {
    const i = this.index.get(this.key(x, z));
    if (i === undefined || !this.iP || !this.iC || !this.iK) return;
    (this.iP.array as Float32Array)[i * 3 + 1] = h;
    this.iP.needsUpdate = true;
    if (color !== undefined) {
      const c = new THREE.Color(color);
      (this.iC.array as Float32Array).set([c.r, c.g, c.b], i * 3);
      this.iC.needsUpdate = true;
    }
    if (surf !== undefined) {
      (this.iK.array as Float32Array)[i * 2] = surf;
      this.iK.needsUpdate = true;
    }
  }

  /** Push a column down like a key; it springs back on its own. */
  press(x: number, z: number, amount = 0.14) {
    const i = this.index.get(this.key(x, z));
    if (i === undefined) return;
    const p = this.presses.get(i) ?? { v: 0, vel: 0, target: 0 };
    p.vel += amount * 38;
    this.presses.set(i, p);
  }

  /** Hold a column at an offset (e.g. while something heavy stands on it). */
  hold(x: number, z: number, target: number) {
    const i = this.index.get(this.key(x, z));
    if (i === undefined) return;
    const p = this.presses.get(i) ?? { v: 0, vel: 0, target: 0 };
    p.target = target;
    this.presses.set(i, p);
  }

  update(dt: number, time: number) {
    this.uniforms.uTime.value = time;
    if (!this.iK || this.presses.size === 0) return;
    const arr = this.iK.array as Float32Array;
    for (const [i, p] of this.presses) {
      // damped spring toward target
      const k = 320, d = 17;
      p.vel += (-(p.v - p.target) * k - p.vel * d) * dt;
      p.v += p.vel * dt;
      arr[i * 2 + 1] = p.v;
      if (p.target === 0 && Math.abs(p.v) < 0.0008 && Math.abs(p.vel) < 0.01) {
        arr[i * 2 + 1] = 0;
        this.presses.delete(i);
      }
    }
    this.iK.needsUpdate = true;
  }
}
