import * as THREE from 'three';

/**
 * A lens that can't keep everything sharp. The picture is drawn to a texture
 * along with how far away everything is, then blurred by how far that is from
 * what the camera is looking at. Only used while there is some blur to show:
 * otherwise the world is drawn straight to the screen and this costs nothing.
 */
const FRAG = /* glsl */ `
uniform sampler2D tPic;
uniform sampler2D tDepth;
uniform vec2 uPx;
uniform float uFocus;
uniform float uAmt;
uniform float uMax;
varying vec2 vUv;
const float N = 0.5, F = 600.0;
float far(vec2 uv) { float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * N * F / (F + N - z * (F - N)); }
float soft(float d) { return clamp((abs(d - uFocus) / uFocus - 0.05) * 2.6, 0.0, 1.0) * uAmt; }
void main() {
  float d0 = far(vUv), c0 = soft(d0), w = 1.0;
  vec3 col = texture2D(tPic, vUv).rgb;
  float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831;
  for (int i = 1; i <= TAPS; i++) {
    float r = sqrt(float(i) / float(TAPS)), a = float(i) * 2.39996 + a0;
    vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uMax * uAmt * uPx;
    float d = far(uv), c = soft(d);
    // something in front and out of focus spreads over its neighbours; something behind can't spread over what's in front
    if (d > d0) c = min(c, c0);
    float k = smoothstep(r - 0.18, r + 0.02, c / max(uAmt, 1e-3));
    vec3 s = texture2D(tPic, uv).rgb;
    // points of light bloom into discs
    k *= 1.0 + 2.5 * smoothstep(0.75, 1.1, max(s.r, max(s.g, s.b)));
    col += s * k; w += k;
  }
  gl_FragColor = vec4(col / w, 1.0);
  #include <colorspace_fragment>
}`;

export class Lens {
  private rt: THREE.WebGLRenderTarget | null = null;
  private mat: THREE.ShaderMaterial;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(private r: THREE.WebGLRenderer, taps = 30) {
    this.mat = new THREE.ShaderMaterial({
      defines: { TAPS: taps },
      uniforms: { tPic: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() }, uFocus: { value: 20 }, uAmt: { value: 0 }, uMax: { value: 16 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: FRAG,
      depthTest: false,
      depthWrite: false,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    m.frustumCulled = false;
    this.scene.add(m);
  }

  render(world: THREE.Scene, cam: THREE.Camera, focus: number, blur: number) {
    if (blur < 0.015) return this.r.render(world, cam);
    const s = this.r.getDrawingBufferSize(new THREE.Vector2());
    if (!this.rt || this.rt.width !== s.x || this.rt.height !== s.y) {
      this.rt?.dispose();
      this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(s.x, s.y) });
    }
    const u = this.mat.uniforms;
    u.tPic.value = this.rt.texture;
    u.tDepth.value = this.rt.depthTexture;
    u.uPx.value.set(1 / s.x, 1 / s.y);
    u.uFocus.value = focus;
    u.uAmt.value = Math.min(1, blur);
    u.uMax.value = s.y * 0.016;
    this.r.setRenderTarget(this.rt);
    this.r.render(world, cam);
    this.r.setRenderTarget(null);
    this.r.render(this.scene, this.cam);
  }
}
