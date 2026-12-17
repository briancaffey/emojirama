import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WAVE_GLSL } from './pieces';

import { Surf, SURFACE_GLSL } from './surfaces';
export { Surf };

const DEPTH = 9;

const VERT = /* glsl */ `
attribute vec3 iPos;   // x, top height, z
attribute vec3 iCol;
attribute vec2 iK;     // surface kind, press
#ifdef GLYPHS
attribute vec4 iG;     // writing: top slot + 1, side run start + 1, run length, glow (negative: painted in its own colours)
varying vec4 vG;
#endif
#ifdef EMBED
attribute vec4 iE;     // something inside: its corner in the emoji atlas, size, how still it is
attribute vec3 iF;     // and where its middle is
varying vec4 vE;
varying vec3 vF;
#endif
varying vec2 vPos;
varying float vLit;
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

uniform vec3 uPlayer;
uniform float uDark;

varying float vHide;

/** How much a column stands between the camera and the player, 0..1. Those are drawn see-through, in a pass of their own. */
float inTheWay() {
  vec2 c = cameraPosition.xz - uPlayer.xz, rel = iPos.xz - uPlayer.xz;
  float far = max(length(c), 0.01), along = dot(rel, c) / far, side = abs(rel.x * c.y - rel.y * c.x) / far;
  float sight = uPlayer.y + 0.35 + max(along - 0.5, 0.0) * (cameraPosition.y - uPlayer.y) / far * 0.8;
  return smoothstep(0.1, 0.6, iPos.y - max(sight, uPlayer.y + 0.6)) * smoothstep(3.6 + along * 0.3, 1.5 + along * 0.22, side) * smoothstep(0.35, 1.0, along) * smoothstep(far + 7.0, far + 4.0, along);
}

void main() {
  float t = waveT(iPos.xz);
  vec3 w = position * vec3(iS, 1.0, iS) + iPos;
  w.y -= iK.y;
#ifdef EMBED
  vE = iE;
  vF = w - iF;
#endif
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
  vPos = iPos.xz;
  vLit = uDark > 0.01 ? lampAt(w.xz) : 1.0;
#ifdef GLYPHS
  vG = iG;
#endif
  vHide = inTheWay();
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
#ifdef SHEER
  if (vHide < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#else
  if (vHide >= 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
#endif
}
`;

const FRAG = /* glsl */ `
uniform vec3 uFog;
uniform vec3 uFog2;
uniform float uResY;
// mist is a vertical gradient in screen space, so everything dissolves into the painted sky behind it
vec3 fogCol() { return mix(uFog2, uFog, smoothstep(0.0, 0.92, gl_FragCoord.y / uResY)); }
varying float vRip;
varying float vHide;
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

varying vec2 vPos;
varying float vLit;
uniform float uDark;
uniform float uCamYaw;
uniform vec3 uLampCol;
uniform vec3 uPlayer;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm2(vec2 p) { return vnoise(p) * 0.62 + vnoise(p * 2.07 + 5.2) * 0.38; }
float near(float r) { return 1.0 - smoothstep(r * 0.35, r, distance(vPos, uPlayer.xz)); }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

#ifdef GLYPHS
varying vec4 vG;
uniform sampler2D uGlyphs;
vec4 sign_(float slot, vec2 uv, vec2 dx, vec2 dy) {
  vec2 cell = vec2(mod(slot, 16.0), floor(slot / 16.0));
  // gradients from the unbroken coordinate, so the seams between signs don't show
  return textureGrad(uGlyphs, vec2((cell.x + uv.x) / 16.0, 1.0 - (cell.y + 1.0 - uv.y) / 16.0), dx, dy);
}
void writing(inout vec3 col, inout float emis, vec3 n, float top) {
  float slot = -1.0;
  vec2 uv = vec2(0.0);
  vec2 cu = (top > 0.5 ? vLocal.xz : vec2(abs(n.z) > abs(n.x) ? vLocal.x : vLocal.z, vLocal.y)) / 16.0, gx = dFdx(cu), gy = dFdy(cu);
  if (top > 0.5) {
    if (vG.x > 0.5) { slot = vG.x - 1.0; uv = vec2(vLocal.x, -vLocal.z) + 0.5; }
  } else if (vG.y > 0.5 && vLocal.y > -7.0) {
    if (max(abs(n.x), abs(n.z)) < 0.94) return; // not on the rounded corners
    float face = abs(n.z) > abs(n.x) ? 0.0 : 1.0;
    // windows keep to the storeys of the building, whatever its roof is doing
    float down = vG.w < 0.0 && vG.z > 0.0 ? 40.3 - vWorld.y : -vLocal.y, row = floor(down);
    uv = vec2(face < 0.5 ? vLocal.x * sign(n.z) + 0.5 : 0.5 - vLocal.z * sign(n.x), 1.0 - fract(down));
    if (vG.z < 0.0) {
      // written to be read: top to bottom, once, on the faces it can be read from
      if (row > -vG.z - 0.5 || n.x < -0.5 || n.z < -0.5) return;
      slot = vG.y - 1.0 + row;
    } else slot = vG.y - 1.0 + floor(hash(vPos + vec2(row * 3.7, face * 11.3)) * vG.z);
  }
  if (slot < 0.0) return;
  uv = clamp(uv, 0.02, 0.98);
  vec4 tx = sign_(slot, uv, gx, gy);
  if (vG.w < 0.0) { col = mix(col, tx.rgb / max(tx.a, 1e-3), tx.a * 0.94); emis = max(emis, tx.a * -vG.w); return; }
  // carved: dark where the light can't reach, bright on the far lip
  float a = tx.a, b = sign_(slot, clamp(uv + vec2(0.035, -0.035), 0.02, 0.98), gx, gy).a;
  col = mix(col, col * 0.5, a);
  col += (b - a) * 0.16 * (b > a ? 1.0 : 0.35);
  float lit = vG.w * (0.22 + 0.16 * sin(uTime * 1.1 + vPos.x * 1.3 + vPos.y * 0.7) + 1.1 * near(7.0) + max(vRip, 0.0) * 4.0);
  col += uLampCol * a * lit;
  emis = max(emis, a * min(1.0, lit));
}
#endif

#ifdef EMBED
varying vec4 vE;
varying vec3 vF;
uniform sampler2D uAtlas;
uniform vec2 uCell;
#ifdef RELIEF
/**
 * A character standing off a wall (or up out of the floor), as big as you like:
 * it runs across as many columns as it needs. The eye's ray is followed through
 * the few centimetres in front of the wall, and the first stroke it meets is
 * what is seen: its face if it got there first, its side if it didn't.
 */
void relief(inout vec3 col, inout float emis, vec3 n, float top) {
  float face = floor(-vE.w), glow = fract(-vE.w) * 1.25;
  vec3 V = normalize(vWorld - cameraPosition);
  vec2 p, v; float into;
  if (face < 1.5) { if (n.z < 0.8) return; p = vec2(vF.x, vF.y); v = V.xy; into = -V.z; }
  else if (face < 2.5) { if (n.x < 0.8) return; p = vec2(-vF.z, vF.y); v = vec2(-V.z, V.y); into = -V.x; }
  else { if (top < 0.5) return; p = vec2(vF.x, -vF.z); v = vec2(V.x, -V.z); into = -V.y; }
  if (max(abs(p.x), abs(p.y)) > vE.z * 0.5) return;
  float thick = min(0.22, vE.z * 0.035);
  vec2 lean = v / max(into, 0.3) * thick;
  float px = distance(vWorld, cameraPosition) * 0.536 / uResY / vE.z;
  vec2 gx = vec2(px, 0.0) * uCell, gy = vec2(0.0, px) * uCell;
  #define AT(q) textureGrad(uAtlas, vE.xy + clamp((q) / vE.z + vec2(0.5, 0.49), 0.02, 0.98) * uCell, gx, gy)
  // its shadow on the wall
  col *= 1.0 - 0.42 * AT(p + vec2(-0.6, 0.8) * thick).a * (1.0 - glow);
  if (glow > 0.01) {
    vec2 wide = uCell * 0.05;
    vec4 hz = textureGrad(uAtlas, vE.xy + clamp(p / vE.z + vec2(0.5, 0.49), 0.06, 0.94) * uCell, vec2(wide.x, 0.0), vec2(0.0, wide.y));
    col += hz.rgb * glow * 0.55; emis = max(emis, hz.a * glow * 0.8);
  }
  for (int i = 0; i < 7; i++) {
    float k = 1.0 - float(i) / 6.0;
    vec4 tx = AT(p - lean * k);
    if (tx.a < 0.5) continue;
    vec3 c = tx.rgb / tx.a;
    if (i == 0) {
      // the face: a worked edge, and a slow light passing over
      float lo = AT(p - lean + vec2(0.5, -0.7) * thick * 0.5).a, hi = AT(p - lean + vec2(-0.5, 0.7) * thick * 0.5).a;
      c *= 1.0 + (1.0 - hi) * 0.5 - (1.0 - lo) * 0.3;
      c += c * pow(max(0.0, sin((p.x + p.y) * 0.5 + uCamYaw * 3.0 + uTime * 0.5)), 18.0) * 0.5;
      col = mix(c, c * 1.25 + 0.12, glow);
    } else col = c * mix(0.5, 0.9, glow) * (0.75 + 0.25 * k);
    emis = max(emis, glow);
    return;
  }
}
#endif
/**
 * An emoji inside a column. Nothing is blended or sorted: from where the eye's
 * ray enters, work out where it meets a picture standing in there, and paint that
 * point of the picture here, dimmed by how much of the stuff is in the way. Several
 * columns can share one picture, so it can be much bigger than a tile.
 */
void inside(inout vec3 col, inout float keep, inout float emis, vec3 R, vec3 body, float murk) {
  float sy = sin(uCamYaw), cy = cos(uCamYaw), bobt = vE.w * uTime;
  vec3 N = vec3(sy * 0.88, 0.475, cy * 0.88), X = vec3(cy, 0.0, -sy), Y = cross(N, X);
  vec3 p = vF;
  p.y -= vE.w * 0.07 * sin(bobt * 1.3 + vE.x * 40.0);
  float t = -dot(p, N) / min(dot(R, N), -0.05);
  if (t < 0.0) return;
  vec3 q = p + R * t;
  float tw = vE.w * 0.09 * sin(bobt * 0.9 + vE.y * 30.0);
  vec2 uv = vec2(dot(q, X), dot(q, Y)) / vE.z;
  uv = vec2(uv.x * cos(tw) - uv.y * sin(tw), uv.x * sin(tw) + uv.y * cos(tw)) + vec2(0.5, 0.49);
  if (min(uv.x, uv.y) < 0.03 || max(uv.x, uv.y) > 0.97) return;
  float px = (distance(vWorld, cameraPosition) + t) * 0.536 / uResY / vE.z;
  vec4 tx = textureGrad(uAtlas, vE.xy + uv * uCell, vec2(px, 0.0) * uCell, vec2(0.0, px) * uCell);
  float a = smoothstep(0.25, 0.75, tx.a), clear = exp(-t * murk);
  vec3 pic = tx.rgb / max(tx.a, 1e-3);
  pic = mix(body * (0.35 + dot(pic, vec3(0.3, 0.5, 0.2))), pic, 0.45 + 0.5 * clear);
  a *= 0.35 + 0.65 * clear;
  col = mix(col, pic, a);
  keep = max(keep, a);
  emis = max(emis, a * 0.55);
}
#endif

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

  int kind = int(vKind + 0.5);
  float keep = 1.0, emis = 0.0;
#ifdef LOOK_IN
  vec3 V = normalize(vWorld - cameraPosition), body = col, flatN = top > 0.5 ? vec3(0.0, 1.0, 0.0) : abs(n.x) > abs(n.z) ? vec3(sign(n.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(n.z));
  // bent on the way in, though less than it should be: it has to stay readable
  vec3 R = normalize(mix(V, refract(V, normalize(mix(flatN, n, 0.3)), 0.75), 0.45));
#endif
  ${SURFACE_GLSL}
#ifdef EMBED
#ifdef RELIEF
  if (vE.w < 0.0) relief(col, emis, n, top); else
#endif
  if (vE.z > 0.0) inside(col, keep, emis, R, body, kind == ${Surf.Glass} ? 0.02 : kind == ${Surf.Amber} ? 0.2 : 0.28);
#endif
#ifdef GLYPHS
  writing(col, emis, n, top);
#endif
  col *= light;
  // in the dark, only what a lamp reaches (or what glows) is seen
  float seen = max(min(vLit, 1.15), emis);
  col *= mix(1.0, 0.09 + 0.97 * seen, uDark);
  col += uLampCol * vCol * min(vLit, 1.0) * uDark * 0.2;
  col += top * max(vRip, 0.0) * (0.35 * vCol + 0.12);
  // a touch of extra saturation: painted wood, not pastel
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = max(mix(vec3(luma), col, 1.22), 0.0);
  // columns dissolve into the backdrop as they descend
  float fade = smoothstep(-2.6, -7.5, vLocal.y);
  col = mix(col, fogCol(), max(fade, vHaze));
#ifdef SEE_THROUGH
  if (keep < 0.995 && ign(gl_FragCoord.xy) > keep) discard;
#endif
#ifdef SHEER
  // the top keeps its shape; the sides let you look through
  gl_FragColor = vec4(col, 1.0 - vHide * mix(0.78, 0.7, top) * (1.0 - 0.45 * smoothstep(0.86, 0.99, edge) * top));
#else
  gl_FragColor = vec4(col, 1.0);
#endif
  #include <colorspace_fragment>
}
`;

/** Thousands of these are drawn at once: share the corners, and leave off the underside nobody sees. */
function lighten(box: THREE.BufferGeometry): THREE.BufferGeometry {
  const src = box.index ? box.toNonIndexed() : box, p = src.getAttribute('position'), n = src.getAttribute('normal');
  const pos: number[] = [], nor: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    if ([0, 1, 2].every((k) => p.getY(i + k) < -DEPTH + 0.2)) continue;
    for (let k = 0; k < 3; k++) {
      pos.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k));
      nor.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k));
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return mergeVertices(out, 1e-4);
}

export interface ColumnData {
  x: number;
  z: number;
  h: number;
  color: number;
  surf: Surf;
  width?: number;
  /** Writing: slot on top, a run of slots for the sides, and how brightly it answers to you (negative: painted, not carved). */
  glyph?: { top?: number; side?: [number, number]; /** Once, top to bottom, instead of scattered. */ read?: boolean; glow: number };
  /** An emoji inside the column: its corner in the atlas, how big, where its middle is, and whether it stirs. */
  inside?: { uv: [number, number]; size: number; at: [number, number, number]; stir: number };
  // (`stir` below zero means it stands off the surface instead: -1 the south face, -2 the east, -3 the top, less up to .8 for how much it glows)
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
  private sheer: THREE.ShaderMaterial;
  private pane: THREE.Mesh | null = null;
  private box: THREE.BufferGeometry;

  constructor(detail = 2) {
    const box = new RoundedBoxGeometry(1.006, DEPTH, 1.006, detail, 0.075);
    box.translate(0, -DEPTH / 2, 0);
    this.box = lighten(box);
    this.uniforms = {
      uTime: { value: 0 },
      uDark: { value: 0 },
      uLamps: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
      uLampCol: { value: new THREE.Color(1, 0.72, 0.38) },
      uPlayer: { value: new THREE.Vector3(1e5, 0, 1e5) },
      uCamYaw: { value: 0 },
      uGlyphs: { value: null },
      uAtlas: { value: null },
      uCell: { value: new THREE.Vector2(1, 1) },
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
    this.material = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG, defines: {} });
    // near columns are drawn first and write their depth, so only the nearest surface shows: one pane of glass, not a stack of them
    this.sheer = new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG, defines: { SHEER: '1' }, transparent: true });
  }

  /** This scene has ground that may turn see-through later (it changes with a flag). */
  keepThrough = false;
  /** This scene has something inside its ground, somewhere. */
  keepEmbed = false;
  /** …or standing off it. */
  keepRelief = false;

  /** Columns drawn right now. */
  get count() {
    return this.index.size;
  }

  private key(x: number, z: number) {
    return (x + 1048576) * 2097152 + (z + 1048576);
  }

  /** Materials this scene uses, or may come to use. Filled in ahead of time so nothing recompiles mid-walk. */
  readonly kinds = new Set<Surf>();
  private compile(glyphs = !!this.material.defines!.GLYPHS, through = !!this.material.defines!.SEE_THROUGH, embed = !!this.material.defines!.EMBED) {
    const want: Record<string, string> = {};
    if (glyphs) want.GLYPHS = '1';
    if (through || this.kinds.has(Surf.Glass)) want.SEE_THROUGH = '1';
    if (embed) want.EMBED = '1';
    if (embed && this.keepRelief) want.RELIEF = '1';
    if (embed || this.kinds.has(Surf.Amber) || this.kinds.has(Surf.Glass)) want.LOOK_IN = '1';
    for (const k of [...this.kinds].sort((a, b) => a - b)) if (k) want['SURF_' + k] = '1';
    if (Object.keys(want).join() === Object.keys(this.material.defines!).join()) return;
    this.material.defines = want;
    this.material.needsUpdate = true;
    this.sheer.defines = { ...want, SHEER: '1' };
    this.sheer.needsUpdate = true;
  }

  /** Which way the camera is from here. Near columns are drawn first, so what they hide costs nothing. */
  front: [number, number] = [0, 1];

  setColumns(cols: ColumnData[]) {
    const [fx, fz] = this.front;
    cols.sort((a, b) => (b.x - a.x) * fx + (b.z - a.z) * fz);
    if (this.mesh) {
      this.group.remove(this.mesh, this.pane!);
      this.mesh.geometry.dispose();
    }
    this.index.clear();
    this.presses.clear();
    const n = cols.length;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), k = new Float32Array(n * 2), wide = new Float32Array(n);
    const c = new THREE.Color();
    // two features cost something on every pixel, so the shader only carries them where a scene uses them
    const glyphs = cols.some((t) => t.glyph), through = this.keepThrough || cols.some((t) => t.surf === Surf.Veil || t.surf === Surf.Memory);
    for (const t of cols) this.kinds.add(t.surf);
    const embed = this.keepEmbed || cols.some((t) => t.inside);
    this.compile(glyphs, through, embed);
    const em = embed ? new Float32Array(n * 4) : null, ef = embed ? new Float32Array(n * 3) : null;
    const gl = glyphs ? new Float32Array(n * 4) : null;
    cols.forEach((t, i) => {
      if (gl && t.glyph) gl.set([t.glyph.top !== undefined ? t.glyph.top + 1 : 0, t.glyph.side ? t.glyph.side[0] + 1 : 0, (t.glyph.side?.[1] ?? 0) * (t.glyph.read ? -1 : 1), t.glyph.glow], i * 4);
      if (em && ef && t.inside) {
        em.set([...t.inside.uv, t.inside.size, t.inside.stir], i * 4);
        ef.set(t.inside.at, i * 3);
      }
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
    if (gl) geo.setAttribute('iG', new THREE.InstancedBufferAttribute(gl, 4));
    if (em && ef) {
      geo.setAttribute('iE', new THREE.InstancedBufferAttribute(em, 4));
      geo.setAttribute('iF', new THREE.InstancedBufferAttribute(ef, 3));
    }
    geo.setAttribute('iCol', this.iC);
    this.iK = new THREE.InstancedBufferAttribute(k, 2);
    this.iK.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iK', this.iK);
    geo.instanceCount = n;
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.pane = new THREE.Mesh(geo, this.sheer);
    this.pane.frustumCulled = false;
    this.pane.renderOrder = 1.5;
    this.group.add(this.mesh, this.pane);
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
      if (!this.kinds.has(surf)) {
        this.kinds.add(surf);
        this.compile();
      }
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
