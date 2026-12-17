/**
 * What an emoji can be made of. Each finish is a name and a few lines of GLSL
 * run on every pixel of the piece; the piece shader is assembled from this list.
 *
 * A snippet may read:  lum (brightness), q (0..1 across the piece, y up), vSeed (differs per piece), uTime, uYaw, edge (1 at the silhouette)
 * and may change:      col, keep (0..1: see-through, by stipple), emis (0..1: glows in the dark)
 */
export interface Finish {
  id: string;
  name: string;
  blurb: string;
  glsl: string;
}

export const FINISHES: Finish[] = [
  { id: 'plain', name: 'As it comes', blurb: 'Just the emoji.', glsl: '' },
  { id: 'gold', name: 'Gilded', blurb: 'Cast in gold, and recently polished.', glsl: /* glsl */ `
    float sh = lum + 0.16 * sin((q.x + q.y) * 7.0 + uYaw * 6.0 + uTime * 0.6);
    vec3 g1 = mix(vec3(0.20, 0.07, 0.01), vec3(0.72, 0.38, 0.05), smoothstep(0.0, 0.42, sh));
    col = mix(g1, vec3(1.0, 0.86, 0.42), smoothstep(0.35, 0.95, sh));
    col += vec3(1.0, 0.95, 0.75) * pow(max(0.0, sin((q.x * 0.8 + q.y) * 3.0 + uYaw * 4.0 + uTime * 0.8)), 24.0) * 0.8;` },
  { id: 'ghost', name: 'Ghost', blurb: 'Still here, mostly.', glsl: /* glsl */ `
    col = mix(vec3(lum), col, 0.28) * vec3(0.72, 0.9, 1.1) + vec3(0.1, 0.14, 0.22);
    col += edge * vec3(0.3, 0.45, 0.6);
    keep *= 0.5 + 0.16 * sin(uTime * 1.6 + vSeed * 6.0 + q.y * 5.0);
    keep *= smoothstep(0.1, 0.46, q.y);
    emis = 0.8;` },
  { id: 'stone', name: 'Stone', blurb: 'Carved, then left out in the rain for a few centuries.', glsl: /* glsl */ `
    float gr = hashf(floor(q * 70.0) + vSeed);
    float cr = abs(noisef(q * 6.0 + vSeed * 9.0) - 0.5);
    col = vec3(pow(lum, 0.8)) * vec3(0.72, 0.71, 0.68) * 0.85 + 0.07;
    col *= 0.86 + 0.2 * gr;
    col *= 0.6 + 0.4 * smoothstep(0.0, 0.03, cr);
    col = mix(col, vec3(0.36, 0.46, 0.28), smoothstep(0.55, 0.8, noisef(q * 4.0 + vSeed * 3.0)) * 0.5 * (1.0 - q.y));` },
  { id: 'ink', name: 'Silhouette', blurb: 'A shape against the light.', glsl: /* glsl */ `
    col = vec3(0.035, 0.02, 0.07) + col * 0.05;
    col += edge * vec3(0.95, 0.72, 0.5) * (0.5 + 0.5 * q.y);` },
  { id: 'holo', name: 'Hologram', blurb: 'Projected from somewhere under the floor.', glsl: /* glsl */ `
    float ln = 0.72 + 0.28 * sin(gl_FragCoord.y * 1.6 + uTime * 9.0);
    vec3 hu = 0.6 + 0.4 * cos(6.2831 * (q.y * 0.8 + uTime * 0.12 + vSeed + vec3(0.0, 0.33, 0.67)));
    col = (lum * 1.1 + 0.12) * hu * ln + edge * hu * 0.6;
    keep *= step(0.02, fract(q.y * 1.5 - uTime * 0.5 + vSeed)) * 0.88;
    emis = 0.9;` },
  { id: 'ember', name: 'Burning', blurb: 'Going, at the edges.', glsl: /* glsl */ `
    float b = noisef(q * 7.0 + vec2(vSeed * 9.0, -uTime * 0.7)) * 0.65 + noisef(q * 15.0 - vec2(0.0, uTime * 1.3)) * 0.35;
    float lv = b + (1.0 - edge) * 0.42 - q.y * 0.22;
    col = mix(col * 0.55, col, smoothstep(0.45, 0.8, lv));
    col = mix(vec3(1.0, 0.45, 0.08), col, smoothstep(0.3, 0.46, lv));
    col += vec3(1.0, 0.8, 0.3) * (1.0 - smoothstep(0.0, 0.07, abs(lv - 0.31)));
    keep *= smoothstep(0.2, 0.27, lv); emis = 0.5;` },
  { id: 'frost', name: 'Frosted', blurb: 'Left out overnight.', glsl: /* glsl */ `
    float fr = noisef(q * 11.0 + vSeed * 7.0) * 0.6 + noisef(q * 27.0) * 0.4;
    float am = clamp(0.28 + edge * 0.75 + (fr - 0.5) * 1.1, 0.0, 1.0);
    col = mix(col * vec3(0.8, 0.93, 1.08), vec3(0.9, 0.97, 1.0), am * 0.8);
    col += step(0.975, hashf(floor(q * 44.0) + floor(uTime * 1.5 + vSeed * 3.0))) * 0.5;` },
  { id: 'prism', name: 'Prism', blurb: 'Every colour, taking turns.', glsl: /* glsl */ `
    vec3 hu = 0.5 + 0.5 * cos(6.2831 * (lum * 0.6 + q.x * 0.5 + q.y * 0.3 - uTime * 0.14 + vSeed + vec3(0.0, 0.33, 0.67)));
    col = mix(col, hu * (0.45 + lum * 0.75), 0.72);` },
  { id: 'neon', name: 'Neon', blurb: 'An outline, buzzing faintly.', glsl: /* glsl */ `
    vec3 hu = 0.55 + 0.45 * cos(6.2831 * (vSeed * 1.7 + vec3(0.0, 0.33, 0.67)));
    float ln = max(edge, smoothstep(0.1, 0.42, fwidth(lum) * 2.6));
    float bz = 0.88 + 0.12 * step(0.1, fract(uTime * 1.3 + vSeed * 5.0));
    col = vec3(0.04, 0.03, 0.09) + (hu + 0.25) * ln * bz * 1.15;
    keep *= 0.55 + 0.45 * ln; emis = 0.95;` },
  { id: 'paint', name: 'Watercolour', blurb: 'Soft washes, and a hard edge where the water dried.', glsl: /* glsl */ `
    float w = noisef(q * 5.0 + vSeed * 5.0);
    vec3 ps = floor(col * 4.0 + 0.5 + (w - 0.5)) / 4.0;
    col = mix(ps, vec3(1.0, 0.98, 0.94), 0.2 + w * 0.24);
    col *= 1.0 - edge * 0.34;
    col *= 0.96 + 0.08 * hashf(floor(q * 90.0));` },
  { id: 'memory', name: 'Remembered', blurb: 'The way the lantern sees it.', glsl: /* glsl */ `
    float fk = noisef(vec2(q.y * 9.0 - uTime * 0.8, vSeed * 9.0 + q.x * 2.0));
    col = mix(vec3(lum), col, 0.3) * vec3(1.18, 0.9, 0.58) + vec3(0.14, 0.07, 0.0);
    col += edge * vec3(0.8, 0.5, 0.2) * 0.8;
    keep *= 0.74 + 0.26 * fk; emis = 0.85;` },
  { id: 'spirit', name: 'Spirit', blurb: 'Lit from inside, like something at the bottom of the sea.', glsl: /* glsl */ `
    float vn = smoothstep(0.1, 0.0, abs(noisef(q * 5.0 + vSeed * 8.0 + vec2(0.0, -uTime * 0.15)) - 0.5));
    vec3 g = mix(vec3(0.06, 0.16, 0.42), vec3(0.25, 0.95, 0.9), lum);
    g = mix(g, vec3(0.75, 0.45, 1.0), smoothstep(0.35, 0.8, q.y) * 0.45);
    col = g * (0.7 + 0.3 * sin(uTime * 1.2 + vSeed * 6.0)) + vn * vec3(0.5, 0.9, 1.0) * 0.6 + edge * vec3(0.3, 0.8, 0.9) * 0.6;
    emis = 0.95;` },
  { id: 'lit', name: 'Lit', blurb: 'Makes its own light.', glsl: /* glsl */ `
    col = col * 1.12 + 0.03; emis = 1.1;` },
  { id: 'jade', name: 'Jade', blurb: 'Carved, then worn smooth in somebody’s pocket.', glsl: /* glsl */ `
    float jn = noisef(q * 5.0 + vSeed * 7.0) * 0.65 + noisef(q * 12.0) * 0.35;
    col = mix(vec3(0.05, 0.26, 0.18), vec3(0.6, 0.93, 0.76), smoothstep(0.05, 0.95, lum * 0.75 + jn * 0.3));
    col += edge * vec3(0.16, 0.3, 0.22) + vec3(0.8, 1.0, 0.9) * pow(max(0.0, sin((q.x + q.y) * 3.2 + uYaw * 4.0)), 20.0) * 0.4;` },
  { id: 'porcelain', name: 'Blue and white', blurb: 'Cobalt on white, under the glaze.', glsl: /* glsl */ `
    float pl = smoothstep(0.25, 0.85, lum);
    col = mix(vec3(0.03, 0.1, 0.42), vec3(0.93, 0.95, 0.97), floor(pl * 4.0 + 0.5) / 4.0);
    col = mix(col, vec3(0.06, 0.16, 0.5), edge * 0.85);
    col += vec3(1.0) * pow(max(0.0, sin((q.x * 0.7 + q.y) * 3.4 + uYaw * 4.0 + 0.6)), 30.0) * 0.5;` },
  { id: 'lacquer', name: 'Red lacquer', blurb: 'Forty coats.', glsl: /* glsl */ `
    col = mix(vec3(0.16, 0.005, 0.01), vec3(0.86, 0.09, 0.05), smoothstep(0.05, 0.9, lum));
    col = mix(col, vec3(1.0, 0.76, 0.28), smoothstep(0.8, 1.0, lum) * 0.8 + edge * 0.55);
    col += vec3(1.0, 0.8, 0.7) * pow(max(0.0, sin((q.x + q.y) * 3.0 + uYaw * 4.0 + 1.0)), 26.0) * 0.5;` },
];

const index = new Map(FINISHES.map((f, i) => [f.id, i]));
export type FinishId = string;
export const finishIndex = (id?: string) => (id ? index.get(id) ?? 0 : 0);
export const FINISH_GLSL = FINISHES.map((f, i) => (f.glsl ? `\n#ifdef FIN_${i}\n  if (fin == ${i}) {${f.glsl}\n  }\n#endif` : '')).join('');
