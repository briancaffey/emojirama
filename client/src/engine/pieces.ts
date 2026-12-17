import * as THREE from 'three';
import { EmojiAtlas, BASELINE } from './atlas';
import { FINISH_GLSL } from './finishes';

/**
 * Piece renderer: every emoji on the board is one instance of a small stack
 * of camera-facing layers. A "style" is just a recipe of layers — emoji-cut
 * slabs, dilated-silhouette slabs, discs, clear shells, a base, a shadow —
 * so the whole board (thousands of pieces) renders in two draw calls.
 */

// What a layer is cut out with.
export const enum Mask {
  Emoji = 0, // the emoji's own alpha
  Halo = 1, // the dilated silhouette
  Base = 2, // solid geometry (pedestal), lit by its normal
  Shadow = 3, // soft dark blob on the tile
  Disc = 4, // a circle
  Block = 5, // a rounded rectangle
  Glow = 6, // soft falloff of the halo
}

interface Layer {
  mask: Mask;
  z: number; // depth in piece-heights; + is toward the camera
  color?: number; // hex; for Emoji mask this is a tint target
  mix?: number; // Emoji: how far to tint toward color (0 = pure emoji)
  shade?: number; // brightness multiplier
  alpha?: number; // clear pass opacity
  rim?: number; // clear pass: extra opacity along the silhouette edge
  spec?: number; // clear pass: moving specular streak strength
  clear?: boolean; // render in the transparent pass
}

export interface PieceStyle {
  id: string;
  name: string;
  blurb: string;
  layers: Layer[];
  base?: { radius: number; height: number; color: number; clear?: boolean };
  shadow: number; // opacity of the blob shadow (0 = none)
  tilt: number; // lean-back, so pieces read well from above
}

function slab(mask: Mask, z0: number, z1: number, n: number, props: Partial<Layer>): Layer[] {
  const out: Layer[] = [];
  for (let i = 0; i < n; i++) out.push({ mask, z: z0 + ((z1 - z0) * i) / Math.max(1, n - 1), ...props });
  return out;
}

export const STYLES: PieceStyle[] = [
  {
    id: 'acrylic',
    name: 'Acrylic Standee',
    blurb: 'The emoji sealed inside a clear plastic cut-out, standing on a clear puck. Edges catch the light as the camera turns.',
    layers: [
      { mask: Mask.Halo, z: -0.065, clear: true, color: 0xeaf6ff, alpha: 0.1, rim: 0.36 },
      { mask: Mask.Emoji, z: 0 },
      { mask: Mask.Halo, z: 0.065, clear: true, color: 0xffffff, alpha: 0.04, rim: 0.42, spec: 0.45 },
    ],
    base: { radius: 0.3, height: 0.07, color: 0xf2fbff, clear: true },
    shadow: 0.26,
    tilt: 0.1,
  },
  {
    id: 'sticker',
    name: 'Sticker Chip',
    blurb: 'A die-cut sticker mounted on thick white card. Bold white border, chunky edge. Reads from any distance.',
    layers: [
      ...slab(Mask.Halo, -0.05, 0.04, 8, { color: 0xffffff, shade: 0.74 }),
      { mask: Mask.Halo, z: 0.05, color: 0xffffff, shade: 1 },
      { mask: Mask.Emoji, z: 0.052 },
    ],
    shadow: 0.34,
    tilt: 0.1,
  },
  {
    id: 'chunky',
    name: 'Die-cut Token',
    blurb: 'The emoji itself extruded into a solid slab, like a wooden puzzle piece painted on the front.',
    layers: [
      ...slab(Mask.Emoji, -0.07, 0.06, 10, { color: 0x1a1030, mix: 0.25, shade: 0.52 }),
      { mask: Mask.Emoji, z: 0.07 },
    ],
    shadow: 0.34,
    tilt: 0.1,
  },
  {
    id: 'pawn',
    name: 'Board Pawn',
    blurb: 'A sticker chip slotted into a round base, like a classic board-game standee. The base makes the grid feel physical.',
    layers: [
      ...slab(Mask.Halo, -0.03, 0.02, 5, { color: 0xffffff, shade: 0.76 }),
      { mask: Mask.Halo, z: 0.03, color: 0xffffff, shade: 1 },
      { mask: Mask.Emoji, z: 0.032 },
    ],
    base: { radius: 0.33, height: 0.11, color: 0xfff1cf },
    shadow: 0.3,
    tilt: 0.06,
  },
  {
    id: 'halo',
    name: 'Light Boundary',
    blurb: 'A flat emoji wrapped in a soft rim of light. No thickness at all — pure and digital, but it glows off the board.',
    layers: [
      { mask: Mask.Glow, z: -0.01, clear: true, color: 0xfff6c8, alpha: 0.95 },
      { mask: Mask.Emoji, z: 0 },
    ],
    shadow: 0.22,
    tilt: 0.1,
  },
  {
    id: 'medallion',
    name: 'Medallion',
    blurb: 'Each emoji printed on a thick round game token with a gold edge, standing on its rim like a coin mid-spin.',
    layers: [
      ...slab(Mask.Disc, -0.06, 0.05, 9, { color: 0xe0a528, shade: 0.8 }),
      { mask: Mask.Disc, z: 0.06, color: 0xfff6dc, shade: 1 },
      { mask: Mask.Emoji, z: 0.062 },
    ],
    shadow: 0.34,
    tilt: 0.1,
  },
  {
    id: 'resin',
    name: 'Resin Block',
    blurb: 'The emoji suspended in a clear rounded block — a specimen in resin, or a very fancy ice cube.',
    layers: [
      ...slab(Mask.Block, -0.16, -0.03, 5, { clear: true, color: 0xdff3ff, alpha: 0.07, rim: 0.2 }),
      { mask: Mask.Emoji, z: 0 },
      ...slab(Mask.Block, 0.03, 0.16, 5, { clear: true, color: 0xffffff, alpha: 0.035, rim: 0.2 }),
      { mask: Mask.Block, z: 0.165, clear: true, color: 0xffffff, alpha: 0.02, rim: 0.3, spec: 0.55 },
    ],
    shadow: 0.3,
    tilt: 0.06,
  },
  {
    id: 'pin',
    name: 'Enamel Pin',
    blurb: 'A thin gold-plated outline around every emoji, like a collector’s pin. Fancy, a little precious.',
    layers: [
      ...slab(Mask.Halo, -0.03, 0.02, 5, { color: 0xc98a12, shade: 0.85 }),
      { mask: Mask.Halo, z: 0.03, color: 0xffd257, shade: 1 },
      { mask: Mask.Emoji, z: 0.032 },
    ],
    shadow: 0.34,
    tilt: 0.1,
  },
  {
    id: 'flat',
    name: 'Paper Standee',
    blurb: 'Just the emoji, upright, with a soft shadow. The lightest touch — closest to the original text grid.',
    layers: [{ mask: Mask.Emoji, z: 0 }],
    shadow: 0.36,
    tilt: 0.1,
  },
];

export const styleById = (id: string) => STYLES.find((s) => s.id === id) ?? STYLES[0];

/** World-space size of a size-1 piece's quad (the glyph fills ~70% of it). */
export const PIECE_SCALE = 1.28;

/** Shared GLSL: the "rise" wave used by scene transitions (terrain uses it too). */
export const WAVE_GLSL = /* glsl */ `
uniform float uWave;
uniform vec2 uOrigin;
uniform float uDrop;
float waveT(vec2 xz) { return clamp((uWave - distance(xz, uOrigin)) / 5.0, 0.0, 1.0); }
float waveRise(float t) { float u = t - 1.0; return 1.0 + 1.7 * u * u * u + 0.7 * u * u; }
// The world is a little planet: past a radius around the camera's focus it
// curves away and dissolves into mist, so the board never has an edge.
uniform vec3 uFocus;
uniform vec4 uHorizon; // curve start, curve strength, haze start, haze end
float curveDrop(vec2 xz) { float e = max(0.0, distance(xz, uFocus.xz) - uHorizon.x); return e * e * uHorizon.y; }
float hazeAt(vec2 xz) { return smoothstep(uHorizon.z, uHorizon.w, distance(xz, uFocus.xz)); }
// Ripples: rings that lift the whole board as they travel outward. x, z, start time, strength.
uniform vec4 uRip[6];
uniform float uClock;
float ripple(vec2 xz) {
  float s = 0.0;
  for (int i = 0; i < 6; i++) {
    if (uRip[i].w == 0.0) continue;
    float age = uClock - uRip[i].z;
    if (age < 0.0 || age > 4.0) continue;
    float e = distance(xz, uRip[i].xy) - age * 8.5;
    s += uRip[i].w * exp(-e * e * 0.28) * exp(-age * 0.95);
  }
  return s;
}
// Lanterns: x, z, radius, strength. The first is the player's own.
uniform vec4 uLamps[8];
float lampAt(vec2 xz) {
  float s = 0.0;
  for (int i = 0; i < 8; i++) {
    if (uLamps[i].w == 0.0) continue;
    float d = distance(xz, uLamps[i].xy) / uLamps[i].z;
    s += uLamps[i].w * (1.0 - smoothstep(0.15, 1.0, d));
  }
  return s;
}
`;

const VERT = /* glsl */ `
attribute float aMask;
attribute vec4 aCol;
attribute vec4 aFx;
attribute vec3 iPos;
attribute vec4 iUv;
attribute vec4 iA; // size, squash, lean, yaw offset
attribute vec4 iB; // flash, alpha, y offset, bare (no base/shadow)
attribute vec2 iC; // flip: a somersault about the piece's middle; finish: what it is made of
uniform float uYaw;
uniform float uTilt;
uniform float uLift;
uniform float uFadeTop;
uniform float uFadeDepth;
uniform vec3 uPlayer;
uniform vec2 uCamDir;
varying float vFade;
varying float vOcc;
varying float vRip;
${WAVE_GLSL}
varying vec2 vUv;
varying vec2 vQuad;
varying float vMask;
varying vec4 vCol;
varying vec4 vFx;
varying vec2 vB;
varying float vBare;
varying vec3 vN;
varying float vLit;
varying vec3 vFin; // finish, seed, atlas cell width

void main() {
  float t = waveT(iPos.xz);
  float size = iA.x * ${PIECE_SCALE.toFixed(3)} * smoothstep(0.55, 0.98, t);
  float bs = min(size, 1.7);
  vec3 w;
  if (iB.w > 1.5) {
    // lying flat: an inlay on the tile
    float q = iA.z, cq = cos(q), sq = sin(q);
    vec2 p = vec2(position.x, position.y - 0.49) * size;
    p = vec2(cq * p.x - sq * p.y, sq * p.x + cq * p.y);
    float cy = cos(iA.w), sy = sin(iA.w);
    float keepIt = (aMask > 1.5 && aMask < 3.5) ? 0.0 : 1.0;
    w = iPos + vec3(cy * p.x - sy * p.y, 0.018 + iB.z + max(0.0, position.z) * 0.25, -sy * p.x - cy * p.y) * vec3(keepIt, 1.0, keepIt);
  } else if (aMask > 1.5 && aMask < 3.5) {
    w = iPos + position * bs * (1.0 - min(iB.w, 1.0));
  } else {
    vec2 q = vec2(position.x, position.y - ${(1 - BASELINE).toFixed(3)});
    q.x *= 1.0 + (1.0 - iA.y) * 0.5;
    q.y *= iA.y;
    float cl = cos(iA.z), sl = sin(iA.z);
    q = vec2(cl * q.x - sl * q.y, sl * q.x + cl * q.y);
    // everything is cut from the same board: big pieces are no thicker than small ones
    vec3 l = vec3(q * size, position.z * min(size, 1.45));
    if (iC.x != 0.0) {
      float mid = size * 0.42;
      float cf = cos(iC.x), sf = sin(iC.x);
      float ly = l.y - mid;
      l = vec3(l.x, mid + cf * ly - sf * l.z, sf * ly + cf * l.z);
    }
    l.y += uLift * bs + iB.z;
    l.z -= l.y * uTilt;
    float yaw = uYaw + iA.w;
    float cy = cos(yaw), sy = sin(yaw);
    w = iPos + vec3(cy * l.x + sy * l.z, l.y, -sy * l.x + cy * l.z);
  }
  float sink = (1.0 - waveRise(t)) * uDrop;
  float rp = ripple(iPos.xz);
  vRip = rp;
  w.y += rp - sink - curveDrop(iPos.xz);
  vFade = max(hazeAt(iPos.xz), smoothstep(0.5, 5.5, sink));
  // pieces standing between the camera and the player go see-through
  vec2 rel = iPos.xz - uPlayer.xz;
  float ahead = dot(rel, uCamDir);
  float side = abs(rel.x * uCamDir.y - rel.y * uCamDir.x);
  vOcc = smoothstep(0.4, 1.2, ahead) * (1.0 - smoothstep(2.2, 2.2 + iA.x * 2.4, ahead)) * (1.0 - smoothstep(0.5, 0.9 + iA.x * 0.35, side)) * step(1.25, iA.x) * step(iB.w, 1.5);
  vUv = iUv.xy + uv * iUv.zw;
  vQuad = uv;
  vMask = aMask;
  vCol = aCol;
  vFx = aFx;
  vB = iB.xy;
  vBare = iB.w;
  vN = normal;
  vLit = lampAt(iPos.xz);
  vFin = vec3(iC.y, fract(dot(floor(iPos.xz + 0.5), vec2(0.7548, 0.5698))), iUv.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`;

const FRAG_COMMON = /* glsl */ `
uniform sampler2D uAtlas;
uniform sampler2D uHalo;
uniform float uYaw;
uniform vec3 uTint;
uniform vec3 uFog;
uniform vec3 uFog2;
uniform float uResY;
// mist is a vertical gradient in screen space, so everything dissolves into the painted sky behind it
vec3 fogCol() { return mix(uFog2, uFog, smoothstep(0.0, 0.92, gl_FragCoord.y / uResY)); }
varying float vRip;
varying float vFade;
varying float vOcc;
varying vec2 vUv;
varying vec2 vQuad;
varying float vMask;
varying vec4 vCol;
varying vec4 vFx;
varying vec2 vB;
varying float vBare;
varying vec3 vN;
varying float vLit;
varying vec3 vFin;
uniform float uDark;
uniform float uClock;
uniform vec3 uLampCol;
#define uTime uClock
float hashf(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noisef(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hashf(i), hashf(i + vec2(1.0, 0.0)), f.x), mix(hashf(i + vec2(0.0, 1.0)), hashf(i + vec2(1.0, 1.0)), f.x), f.y);
}

float sharp(float a, float edge) {
  return clamp((a - edge) / max(fwidth(a), 1e-4) + 0.5, 0.0, 1.0);
}
float discD(vec2 q) { return length(q - vec2(0.5, 0.5)) - 0.44; }
float blockD(vec2 q) {
  vec2 d = abs(q - vec2(0.5, 0.5)) - vec2(0.34, 0.37);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.07;
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

const FRAG_OPAQUE = /* glsl */ `
${FRAG_COMMON}
void main() {
  float a, emis = 0.0, keep = vB.y * (1.0 - vOcc * 0.78);
  vec3 col;
  int fin = int(vFin.x + 0.5);
  if (vMask < 0.5) {
    vec4 tex = texture2D(uAtlas, vUv, -0.8);
    a = sharp(tex.a, 0.4);
    col = tex.rgb / max(tex.a, 1e-3);
#ifdef FINISHES
    if (fin > 0) {
      float d = vFin.z * 0.022, vSeed = vFin.y;
      vec2 q = vQuad;
      float in4 = min(min(texture2D(uAtlas, vUv + vec2(d, 0.0)).a, texture2D(uAtlas, vUv - vec2(d, 0.0)).a), min(texture2D(uAtlas, vUv + vec2(0.0, d)).a, texture2D(uAtlas, vUv - vec2(0.0, d)).a));
      float edge = 1.0 - smoothstep(0.25, 0.95, in4);
      float lum = pow(max(dot(col, vec3(0.2126, 0.7152, 0.0722)), 0.0), 0.6);
      ${FINISH_GLSL}
    }
#endif
    col = mix(col, vCol.rgb, vCol.a) * vFx.x;
  } else if (vMask < 1.5) {
    a = sharp(texture2D(uHalo, vUv).a, 0.86);
    col = vCol.rgb * vFx.x;
  } else if (vMask < 2.5) {
    a = 1.0;
    col = vCol.rgb * (0.7 + 0.3 * vN.y);
  } else if (vMask < 4.5) {
    float d = discD(vQuad);
    a = sharp(-d, 0.0);
    col = vCol.rgb * vFx.x * (d > -0.05 ? 0.82 : 1.0);
  } else {
    a = sharp(-blockD(vQuad), 0.0);
    col = vCol.rgb * vFx.x;
  }
  if (a < 0.02) discard;
  if (keep < 0.999 && ign(gl_FragCoord.xy) > keep) discard;
  col = mix(col, vec3(1.0), vB.x * 0.75);
  col *= uTint * (1.0 + max(vRip, 0.0) * 0.5);
  col *= mix(1.0, 0.07 + 0.98 * max(min(vLit, 1.1), emis), uDark);
  col += uLampCol * min(vLit, 1.0) * uDark * 0.035;
  col = mix(col, fogCol(), vFade);
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}
`;

const FRAG_CLEAR = /* glsl */ `
${FRAG_COMMON}
void main() {
  float a = 0.0;
  vec3 col = vCol.rgb;
  float streak = exp(-pow((fract((vQuad.x * 0.8 + vQuad.y) * 0.75 + uYaw * 0.45) - 0.5) * 6.0, 2.0));
  if (vMask < 1.5) {
    float h = texture2D(uHalo, vUv).a;
    float body = smoothstep(0.34, 0.42, h);
    float rim = body * (1.0 - smoothstep(0.48, 0.72, h));
    a = (body * vFx.y + rim * vFx.z + body * streak * vFx.w) * (1.0 - vBare);
  } else if (vMask < 2.5) {
    a = 0.22 + 0.3 * (1.0 - vN.y) ;
    col = vCol.rgb;
  } else if (vMask < 3.5) {
    float r = length(vQuad - 0.5);
    a = vFx.y * smoothstep(0.5, 0.12, r);
    col = vec3(0.02, 0.01, 0.08);
  } else if (vMask < 5.5) {
    float d = blockD(vQuad);
    float body = 1.0 - smoothstep(-0.006, 0.006, d);
    float rim = body * smoothstep(-0.045, -0.01, d);
    a = body * vFx.y + rim * vFx.z + body * streak * vFx.w;
  } else {
    float h = texture2D(uHalo, vUv).a;
    a = clamp(h * h * 1.15, 0.0, 1.0) * vFx.y;
  }
  a *= vB.y * (1.0 - vFade) * (1.0 - vOcc * 0.8);
  a *= mix(1.0, min(1.0, 0.12 + vLit), uDark);
  if (int(vFin.x + 0.5) > 0 && vMask > 0.5 && vMask < 1.5) a *= 0.35;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}
`;

interface Geo {
  pos: number[];
  nor: number[];
  uv: number[];
  mask: number[];
  col: number[];
  fx: number[];
  idx: number[];
}
const newGeo = (): Geo => ({ pos: [], nor: [], uv: [], mask: [], col: [], fx: [], idx: [] });
const tmpColor = new THREE.Color();

function pushVert(g: Geo, p: number[], n: number[], uv: number[], mask: number, col: number[], fx: number[]) {
  g.pos.push(...p);
  g.nor.push(...n);
  g.uv.push(...uv);
  g.mask.push(mask);
  g.col.push(...col);
  g.fx.push(...fx);
}

function pushLayer(g: Geo, l: Layer) {
  const c = tmpColor.set(l.color ?? 0xffffff);
  const col = [c.r, c.g, c.b, l.mask === Mask.Emoji ? (l.mix ?? 0) : 1];
  const fx = [l.shade ?? 1, l.alpha ?? 1, l.rim ?? 0, l.spec ?? 0];
  const b = g.pos.length / 3;
  const corners = [
    [-0.5, 0, 0, 0],
    [0.5, 0, 1, 0],
    [0.5, 1, 1, 1],
    [-0.5, 1, 0, 1],
  ];
  for (const [x, y, u, v] of corners) pushVert(g, [x, y, l.z], [0, 0, 1], [u, v], l.mask, col, fx);
  g.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
}

function pushShadow(g: Geo, opacity: number, radius: number) {
  const b = g.pos.length / 3;
  const r = radius;
  const corners = [
    [-r, -r, 0, 0],
    [r, -r, 1, 0],
    [r, r, 1, 1],
    [-r, r, 0, 1],
  ];
  for (const [x, z, u, v] of corners) pushVert(g, [x, 0.012, -z], [0, 1, 0], [u, v], Mask.Shadow, [0, 0, 0, 1], [1, opacity, 0, 0]);
  g.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
}

function pushBase(g: Geo, radius: number, height: number, color: number) {
  const c = tmpColor.set(color);
  const col = [c.r, c.g, c.b, 1];
  const fx = [1, 1, 0, 0];
  const N = 20;
  const y0 = 0.005, y1 = height;
  // side
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    const b = g.pos.length / 3;
    const p = [
      [Math.cos(a0), y0, Math.sin(a0)],
      [Math.cos(a1), y0, Math.sin(a1)],
      [Math.cos(a1), y1, Math.sin(a1)],
      [Math.cos(a0), y1, Math.sin(a0)],
    ];
    for (const [x, y, z] of p) pushVert(g, [x * radius, y, z * radius], [x * 0.6, 0.35, z * 0.6], [0, 0], Mask.Base, col, fx);
    g.idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  // top
  const centre = g.pos.length / 3;
  pushVert(g, [0, y1, 0], [0, 1, 0], [0, 0], Mask.Base, col, fx);
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    pushVert(g, [Math.cos(a) * radius, y1, Math.sin(a) * radius], [0, 1, 0], [0, 0], Mask.Base, col, fx);
  }
  for (let i = 0; i < N; i++) g.idx.push(centre, centre + i + 2, centre + i + 1);
}

export class PieceRenderer {
  readonly group = new THREE.Group();
  readonly capacity: number;
  count = 0;
  style: PieceStyle = STYLES[0];

  private iPos: THREE.InstancedBufferAttribute;
  private iUv: THREE.InstancedBufferAttribute;
  private iA: THREE.InstancedBufferAttribute;
  private iB: THREE.InstancedBufferAttribute;
  private iC: THREE.InstancedBufferAttribute;
  private opaque: THREE.Mesh | null = null;
  private clear: THREE.Mesh | null = null;
  readonly uniforms: Record<string, THREE.IUniform>;
  private opaqueMat: THREE.ShaderMaterial;
  private clearMat: THREE.ShaderMaterial;

  constructor(readonly atlas: EmojiAtlas, capacity = 7000) {
    this.capacity = capacity;
    const attr = (n: number) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    this.iPos = attr(3);
    this.iUv = attr(4);
    this.iA = attr(4);
    this.iB = attr(4);
    this.iC = attr(2);
    this.uniforms = {
      uAtlas: { value: atlas.texture },
      uHalo: { value: atlas.haloTexture },
      uYaw: { value: 0 },
      uDark: { value: 0 },
      uLamps: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
      uLampCol: { value: new THREE.Color(1, 0.72, 0.38) },
      uTilt: { value: 0.1 },
      uLift: { value: 0 },
      uWave: { value: 1e6 },
      uOrigin: { value: new THREE.Vector2() },
      uDrop: { value: 9 },
      uFog: { value: new THREE.Color(0x8fd8ff) },
      uFog2: { value: new THREE.Color(0x8fd8ff) },
      uResY: { value: 1000 },
      uTint: { value: new THREE.Color(1, 1, 1) },
      uClock: { value: 0 },
      uRip: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
      uFocus: { value: new THREE.Vector3() },
      uHorizon: { value: new THREE.Vector4(1e5, 0, 1e5, 1e6) },
      uFadeTop: { value: -0.6 },
      uFadeDepth: { value: 5.5 },
      uPlayer: { value: new THREE.Vector3(1e5, 0, 1e5) },
      uCamDir: { value: new THREE.Vector2(0, 1) },
    };
    this.opaqueMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG_OPAQUE,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
    });
    this.clearMat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG_CLEAR,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.setStyle(STYLES[0]);
  }

  /** Finishes the shader currently carries. Plain emoji shouldn't pay for gold. */
  private finishes = new Set<number>();
  /** Lean everything back when seen from overhead, so it lies facing the camera instead of showing its edge. */
  overhead(pitch: number) {
    const k = Math.min(1, Math.max(0, (pitch - 1.05) / 0.45));
    this.uniforms.uTilt.value = this.style.tilt + k * k * (3 - 2 * k) * 1.5;
  }
  useFinishes(ids: Iterable<number>, fresh = false) {
    const was = [...this.finishes].sort().join();
    if (fresh) this.finishes.clear();
    for (const i of ids) if (i > 0) this.finishes.add(i);
    if ([...this.finishes].sort().join() === was) return;
    this.opaqueMat.defines = this.finishes.size ? Object.fromEntries([['FINISHES', '1'], ...[...this.finishes].sort((a, b) => a - b).map((i) => ['FIN_' + i, '1'])]) : {};
    this.opaqueMat.needsUpdate = true;
  }

  setStyle(style: PieceStyle) {
    this.style = style;
    for (const m of [this.opaque, this.clear]) {
      if (m) {
        this.group.remove(m);
        m.geometry.dispose();
      }
    }
    const o = newGeo(), c = newGeo();
    if (style.shadow > 0) pushShadow(c, style.shadow, style.base ? style.base.radius * 1.5 : 0.36);
    if (style.base) pushBase(style.base.clear ? c : o, style.base.radius, style.base.height, style.base.color);
    for (const l of style.layers) pushLayer(l.clear ? c : o, l);
    this.uniforms.uTilt.value = style.tilt;
    this.uniforms.uLift.value = style.base ? style.base.height : 0.015;
    this.opaque = this.build(o, this.opaqueMat, 1);
    this.clear = this.build(c, this.clearMat, 2);
  }

  private build(g: Geo, mat: THREE.ShaderMaterial, order: number): THREE.Mesh | null {
    if (g.idx.length === 0) return null;
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
    geo.setAttribute('aMask', new THREE.Float32BufferAttribute(g.mask, 1));
    geo.setAttribute('aCol', new THREE.Float32BufferAttribute(g.col, 4));
    geo.setAttribute('aFx', new THREE.Float32BufferAttribute(g.fx, 4));
    geo.setIndex(g.idx);
    geo.setAttribute('iPos', this.iPos);
    geo.setAttribute('iUv', this.iUv);
    geo.setAttribute('iA', this.iA);
    geo.setAttribute('iB', this.iB);
    geo.setAttribute('iC', this.iC);
    geo.instanceCount = this.count;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    this.group.add(mesh);
    return mesh;
  }

  begin() {
    this.count = 0;
  }

  /** Queue one piece for this frame. (x, y, z) is the point its feet stand on. */
  add(
    emoji: string,
    x: number,
    y: number,
    z: number,
    size = 1,
    squash = 1,
    lean = 0,
    yawOff = 0,
    flash = 0,
    alpha = 1,
    yOff = 0,
    bare = 0,
    flip = 0,
    finish = 0,
  ) {
    const i = this.count;
    if (i >= this.capacity) return;
    this.count++;
    const p = this.iPos.array as Float32Array;
    p[i * 3] = x;
    p[i * 3 + 1] = y;
    p[i * 3 + 2] = z;
    this.atlas.rect(emoji, this.iUv.array as Float32Array, i * 4);
    const a = this.iA.array as Float32Array;
    a[i * 4] = size;
    a[i * 4 + 1] = squash;
    a[i * 4 + 2] = lean;
    a[i * 4 + 3] = yawOff;
    const b = this.iB.array as Float32Array;
    b[i * 4] = flash;
    b[i * 4 + 1] = alpha;
    b[i * 4 + 2] = yOff;
    b[i * 4 + 3] = bare;
    const c = this.iC.array as Float32Array;
    c[i * 2] = flip;
    c[i * 2 + 1] = finish;
    if (finish > 0 && !this.finishes.has(finish)) this.useFinishes([finish]);
  }

  end() {
    for (const a of [this.iPos, this.iUv, this.iA, this.iB, this.iC]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.count * a.itemSize);
      a.needsUpdate = true;
    }
    for (const m of [this.opaque, this.clear]) {
      if (m) (m.geometry as THREE.InstancedBufferGeometry).instanceCount = this.count;
    }
  }
}
