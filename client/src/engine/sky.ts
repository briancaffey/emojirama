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
  };
  constructor() {
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: /* glsl */ `
uniform vec3 uTop, uBottom;
uniform float uStars, uYaw, uTime;
uniform vec2 uRes;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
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
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
  }
}
