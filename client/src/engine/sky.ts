import * as THREE from 'three';

/** The painted backdrop: a vertical gradient, with stars that fade in at night. */
export class Sky {
  readonly mesh: THREE.Mesh;
  readonly uniforms = {
    uTop: { value: new THREE.Color(0x8fd8ff) },
    uBottom: { value: new THREE.Color(0x8fd8ff) },
    uStars: { value: 0 },
    uRes: { value: new THREE.Vector2(1000, 1000) },
    uYaw: { value: 0 },
    uTime: { value: 0 },
    /** Curtains of northern light, 0..1. */
    uAurora: { value: 0 },
    /** A great disc in the sky: bearing (radians), height up the screen, radius, brightness. */
    uDisc: { value: new THREE.Vector4(0, 0.8, 0.1, 0) },
    uDiscCol: { value: new THREE.Color(0xfff2cf) },
  };
  constructor() {
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: /* glsl */ `
uniform vec3 uTop, uBottom;
uniform float uStars, uYaw, uTime, uAurora;
uniform vec4 uDisc;
uniform vec3 uDiscCol;
uniform vec2 uRes;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nz(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec3 col = mix(uBottom, uTop, smoothstep(0.0, 0.92, gl_FragCoord.y / uRes.y));
  if (uStars > 0.0) {
    vec2 p = gl_FragCoord.xy / uRes.y * 26.0;
    p.x += uYaw * 14.0;
    for (int k = 0; k < 2; k++) {
      vec2 c = floor(p), f = fract(p) - 0.5;
      float r = h(c + float(k) * 17.0);
      vec2 o = (vec2(h(c + 3.1), h(c + 7.7)) - 0.5) * 0.7;
      float d = length(f - o);
      float tw = 0.6 + 0.4 * sin(uTime * (0.8 + r * 2.0) + r * 50.0);
      col += vec3(1.0, 0.95, 0.86) * step(0.66, r) * smoothstep(0.07 + r * 0.05, 0.0, d) * tw * uStars * (k == 0 ? 1.0 : 0.55);
      p = p * 1.9 + 11.0;
    }
  }
  vec2 uv = gl_FragCoord.xy / uRes.y;
  if (uAurora > 0.0) {
    float x = uv.x * 1.6 + uYaw * 1.4;
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float wave = nz(vec2(x * 1.3 + fk * 7.0, uTime * 0.07 + fk)) * 0.34 + 0.5 + fk * 0.1;
      float rays = 0.55 + 0.45 * nz(vec2(x * 16.0 + fk * 3.0, uTime * 0.35));
      float body = smoothstep(wave - 0.03, wave + 0.02, uv.y) * exp(-(uv.y - wave) * 4.6);
      vec3 hue = mix(vec3(0.15, 0.95, 0.62), vec3(0.62, 0.3, 1.0), clamp((uv.y - wave) * 2.6 + fk * 0.14, 0.0, 1.0));
      col += hue * max(body, 0.0) * rays * uAurora * 0.5;
    }
  }
  if (uDisc.w > 0.0) {
    float off = mod(uDisc.x - uYaw + 3.14159, 6.28318) - 3.14159;
    vec2 d = uv - vec2(0.5 * uRes.x / uRes.y - off * 1.9, uDisc.y);
    float r = length(d);
    float face = 1.0 - smoothstep(uDisc.z - 0.003, uDisc.z + 0.003, r);
    float seas = smoothstep(0.42, 0.7, nz(d / uDisc.z * 1.7 + 4.0)) * 0.16;
    col = mix(col, uDiscCol * (1.0 - seas), face * uDisc.w);
    col += uDiscCol * exp(-max(0.0, r - uDisc.z) * 7.0) * 0.34 * uDisc.w * (1.0 - face);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
  }
}
