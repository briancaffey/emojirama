/**
 * What ground can be made of. Each surface is one entry: a name for the Workshop
 * and a few lines of GLSL. The column shader is assembled from this list, so
 * adding a material is adding an entry (and a number in `Surf`).
 *
 * A snippet may read:  top (0 side .. 1 top), vWorld, vLocal, vPos (the column's own x,z), uTime, n, fogCol()
 * and may change:      col, light, emis (0..1: glows in the dark), keep (0..1: see-through, by stipple)
 *                      V (line of sight), R (the same, bent as it enters), P (vWorld)
 * Helpers:             hash(vec2), vnoise(vec2), fbm2(vec2), near(radius) -> 1 beside the player
 */
export const enum Surf {
  Ground = 0,
  Water = 1,
  Lava = 2,
  Glow = 3,
  Star = 4,
  /** Solid ground with slow bands of light drifting across it. */
  Shimmer = 5,
  Marble = 6,
  Sand = 7,
  Meadow = 8,
  Aurora = 9,
  Oil = 10,
  Ice = 11,
  Ember = 12,
  /** All but invisible until you are beside it, or a ripple passes over. */
  Veil = 13,
  /** Something that used to be here. */
  Memory = 14,
  Mosaic = 15,
  Mirror = 16,
  /** Resin. Made for putting things inside. */
  Amber = 17,
  /** All but empty: you see what is behind it. */
  Glass = 18,
  /** Glazed roof tiles, in ribs running down the slope. */
  Glaze = 19,
  Brick = 20,
  Jade = 21,
  Lacquer = 22,
}

export interface Surface {
  id: Surf;
  name: string;
  blurb: string;
  glsl: string;
  /** A colour that shows it off in the Workshop. */
  swatch: number;
}

export const SURFACES: Surface[] = [
  { id: Surf.Ground, name: 'Painted wood', blurb: 'Plain, matt, slightly bevelled. What most of the world is made of.', swatch: 0x8fd077, glsl: '' },
  { id: Surf.Water, name: 'Water', blurb: 'Rises and falls, with bands of light and the odd sparkle.', swatch: 0x2aa8f0, glsl: /* glsl */ `
    if (top > 0.01) {
    float w1 = vnoise(vWorld.xz * vec2(0.55, 0.8) + vec2(uTime * 0.28, -uTime * 0.2)), w2 = vnoise(vWorld.xz * vec2(0.9, 0.6) - vec2(uTime * 0.22, uTime * 0.26) + 5.0);
    float wv = 1.0 - smoothstep(0.0, 0.11, abs(w1 - w2));
    col *= 0.95 + 0.12 * w1;
    col += top * (col * 0.28 + vec3(0.03, 0.05, 0.06)) * wv;
    float sp = hash(floor(vWorld.xz * 6.0) + floor(uTime * 2.5));
    col += top * vec3(0.5) * step(0.992, sp);
    }
    light = mix(light, 1.0, 0.35);` },
  { id: Surf.Lava, name: 'Lava', blurb: 'A slow pulse of heat.', swatch: 0xff5a1f, glsl: /* glsl */ `
    float p = 0.5 + 0.5 * sin(uTime * 2.0 + vWorld.x * 1.7 + vWorld.z * 1.3);
    col = mix(col, vec3(1.0, 0.86, 0.25), top * p * 0.55);
    light = mix(light, 1.25, 0.8); emis = 0.9;` },
  { id: Surf.Glow, name: 'Glow', blurb: 'Lit from inside.', swatch: 0x57e0d8, glsl: /* glsl */ `
    float p = 0.5 + 0.5 * sin(uTime * 1.5 + vWorld.x * 0.8 - vWorld.z * 0.6);
    col += top * col * p * 0.45;
    light = mix(light, 1.15, 0.6); emis = 0.8;` },
  { id: Surf.Star, name: 'Night', blurb: 'A piece of sky, set like a paving stone.', swatch: 0x2b2470, glsl: /* glsl */ `
    float sp = hash(floor(vWorld.xz * 5.0));
    float tw = 0.5 + 0.5 * sin(uTime * 2.0 + sp * 40.0);
    col += top * vec3(0.9, 0.85, 1.0) * step(0.965, sp) * tw;
    col += (1.0 - top) * vec3(0.25, 0.1, 0.45) * smoothstep(0.0, -1.5, vLocal.y) * 0.6;
    light = mix(light, 1.0, 0.7); emis = 0.4;` },
  { id: Surf.Shimmer, name: 'Shimmer', blurb: 'Slow bands of light, as if under water.', swatch: 0x8f72e0, glsl: /* glsl */ `
    float bnd = sin(vWorld.x * 0.42 + vWorld.z * 0.3 - uTime * 0.75) * 0.5 + 0.5;
    col = mix(col, col * 1.22 + 0.07, top * smoothstep(0.62, 1.0, bnd));` },
  { id: Surf.Marble, name: 'Marble', blurb: 'Veins that run from block to block, and down the sides.', swatch: 0xf3efe8, glsl: /* glsl */ `
    vec2 q = vWorld.xz + vec2(vWorld.y * 0.7, -vWorld.y * 0.4);
    float warp = fbm2(q * 0.55) * 5.5;
    float v1 = abs(sin(q.x * 0.75 + q.y * 0.45 + warp)), v2 = abs(sin(q.x * 1.7 - q.y * 1.1 + warp * 1.7));
    col = mix(col * vec3(0.62, 0.64, 0.74), col, smoothstep(0.0, 0.16, v1));
    col = mix(col * vec3(0.86, 0.84, 0.88), col, smoothstep(0.0, 0.1, v2));
    col += top * 0.05 * smoothstep(0.3, 0.9, fbm2(q * 0.3 + 9.0));` },
  { id: Surf.Sand, name: 'Wind-blown sand', blurb: 'Ripples that creep, and gusts you can see coming.', swatch: 0xf2c987, glsl: /* glsl */ `
    float w = vnoise(vWorld.xz * 0.5) * 3.0;
    float rp = sin(vWorld.z * 7.0 + vWorld.x * 2.4 + w * 2.2 - uTime * 0.25);
    col *= 1.0 + top * 0.07 * rp;
    float gust = smoothstep(0.62, 0.95, vnoise(vec2(vWorld.x * 0.22 - uTime * 0.7, vWorld.z * 0.7)));
    col = mix(col, col * 1.14 + 0.05, top * gust * step(0.35, hash(floor(vWorld.xz * 9.0 - vec2(uTime * 3.0, 0.0)))));` },
  { id: Surf.Meadow, name: 'Meadow', blurb: 'Grass with the wind going over it.', swatch: 0x6cc05a, glsl: /* glsl */ `
    float wnd = vnoise(vec2(vWorld.x * 0.28 - uTime * 0.55, vWorld.z * 0.36 - uTime * 0.2));
    float bl = hash(floor(vWorld.xz * vec2(9.0, 5.0)));
    col *= 1.0 + top * (bl - 0.5) * 0.13;
    col = mix(col, col * vec3(1.2, 1.24, 1.02) + 0.03, top * smoothstep(0.5, 0.86, wnd));
    col = mix(col, vec3(0.34, 0.22, 0.16), (1.0 - top) * smoothstep(-0.16, -0.34, vLocal.y + bl * 0.08) * 0.65);` },
  { id: Surf.Aurora, name: 'Aurora', blurb: 'Curtains of colour moving under glass.', swatch: 0x2fd6a0, glsl: /* glsl */ `
    float f = fbm2(vWorld.xz * 0.16 + vec2(uTime * 0.05, -uTime * 0.03)) * 2.2 + vWorld.x * 0.05;
    vec3 au = 0.55 + 0.45 * cos(6.2831 * (f + vec3(0.0, 0.33, 0.62)));
    float cur = smoothstep(0.35, 0.8, vnoise(vec2(vWorld.x * 0.5 + f * 2.0, vWorld.z * 0.12 + uTime * 0.12)));
    col = mix(col, au, 0.35 + 0.4 * cur);
    light = mix(light, 1.12, 0.6); emis = 0.75;` },
  { id: Surf.Oil, name: 'Oil on water', blurb: 'Black, until the light catches it.', swatch: 0x14121f, glsl: /* glsl */ `
    float f = fbm2(vWorld.xz * 0.5 + vec2(uTime * 0.06, uTime * 0.04)) * 3.0;
    vec3 ir = 0.5 + 0.5 * cos(6.2831 * (f + vec3(0.0, 0.33, 0.67)));
    float ring = smoothstep(0.25, 0.75, sin(f * 9.0) * 0.5 + 0.5);
    col = mix(col, col * 0.6 + ir * 0.34, ring * (0.35 + 0.65 * top));` },
  { id: Surf.Ice, name: 'Ice', blurb: 'Cracked a long way down.', swatch: 0xbfe9fb, glsl: /* glsl */ `
    float c1 = abs(vnoise(vWorld.xz * 0.9 + vWorld.y * 0.5) - 0.5), c2 = abs(vnoise(vWorld.xz * 2.1 + 7.0) - 0.5);
    float cr = (1.0 - smoothstep(0.0, 0.035, c1)) * 0.75 + (1.0 - smoothstep(0.0, 0.03, c2)) * 0.35;
    float deepv = fbm2(vWorld.xz * 0.35 + 3.0);
    col = mix(col * vec3(0.66, 0.85, 1.0), col, smoothstep(0.25, 0.8, deepv));
    col = mix(col, vec3(1.0), cr * (0.35 + 0.4 * top));
    col += top * 0.5 * step(0.994, hash(floor(vWorld.xz * 7.0) + floor(uTime * 1.2)));
    light = mix(light, 1.06, 0.35);` },
  { id: Surf.Ember, name: 'Ember', blurb: 'A dark crust with the fire still in it.', swatch: 0x3a1c1c, glsl: /* glsl */ `
    float c = abs(fbm2(vWorld.xz * 0.85 + vWorld.y * 0.6) - 0.5);
    float heat = (1.0 - smoothstep(0.0, 0.075, c)) * (0.55 + 0.45 * sin(uTime * 1.3 + vWorld.x * 0.7 + vWorld.z * 0.5));
    col = mix(col, vec3(1.0, 0.42, 0.1), heat);
    col += vec3(0.6, 0.4, 0.1) * heat * heat;
    light = mix(light, 1.2, heat); emis = heat;` },
  { id: Surf.Veil, name: 'Veil', blurb: 'Hardly there. Come closer.', swatch: 0xcdbcff, glsl: /* glsl */ `
    float nr = near(5.5);
    float gl = 0.5 + 0.5 * sin(uTime * 0.9 + vPos.x * 1.9 + vPos.y * 2.7);
    float rimv = smoothstep(0.78, 0.98, max(abs(vLocal.x), abs(vLocal.z)) / 0.5);
    keep = clamp(0.035 + 0.1 * gl * rimv + nr * 0.95 + max(vRip, 0.0) * 3.2, 0.0, 1.0);
    keep *= mix(smoothstep(-3.2, -0.2, vLocal.y), 1.0, top);
    col = mix(col, vec3(1.0), top * rimv * 0.4);
    light = mix(light, 1.15, 0.6); emis = 0.7;` },
  { id: Surf.Memory, name: 'Memory', blurb: 'Something that used to be here, as the lantern sees it.', swatch: 0xffc98a, glsl: /* glsl */ `
    float rimv = smoothstep(0.7, 0.97, max(abs(vLocal.x), abs(vLocal.z)) / 0.5);
    float fl = 0.5 + 0.5 * sin(uTime * 1.7 + vPos.x * 1.3 - vPos.y * 0.9 + vnoise(vWorld.xz * 2.0 + uTime * 0.4) * 4.0);
    keep = mix(0.75 * smoothstep(-2.6, -0.1, vLocal.y), 0.86 + 0.14 * fl, top);
    col = mix(col, col * 1.25 + vec3(0.16, 0.08, 0.0), 0.35 + 0.4 * rimv);
    light = mix(light, 1.15, 0.7); emis = 0.85;` },
  { id: Surf.Mosaic, name: 'Gold mosaic', blurb: 'A thousand chips, none of them level.', swatch: 0xe2b14a, glsl: /* glsl */ `
    vec2 q = top > 0.5 ? vWorld.xz * 5.0 : vec2((vWorld.x + vWorld.z) * 5.0, vWorld.y * 5.0);
    vec2 id = floor(q), fr = abs(fract(q) - 0.5);
    float gr = smoothstep(0.5, 0.42, max(fr.x, fr.y)), h1 = hash(id);
    col *= 0.82 + 0.36 * h1;
    float gx = sin(h1 * 40.0 + uCamYaw * 5.0 + uTime * 0.5 + vWorld.x * 0.15);
    col += vec3(1.0, 0.86, 0.5) * smoothstep(0.86, 1.0, gx) * 0.65;
    col *= mix(0.62, 1.0, gr);` },
  { id: Surf.Mirror, name: 'Standing water', blurb: 'A skin of rain. It holds the sky.', swatch: 0x9fb6d8, glsl: /* glsl */ `
    float wob = vnoise(vWorld.xz * 1.3 + uTime * 0.16) - 0.5;
    vec3 sky = mix(uFog2, uFog, clamp(gl_FragCoord.y / uResY + wob * 0.16, 0.0, 1.0));
    col = mix(col, sky * 1.06, top * 0.72);
    vec2 dc = floor(vWorld.xz * 0.7), dp = fract(vWorld.xz * 0.7) - 0.5;
    float dt = fract(uTime * 0.35 + hash(dc)), rr = length(dp) - dt * 0.5;
    col += top * vec3(0.3) * (1.0 - smoothstep(0.0, 0.03, abs(rr))) * (1.0 - dt) * step(0.6, hash(dc + floor(uTime * 0.35 + hash(dc))));
    light = mix(light, 1.0, 0.75 * top);` },
  { id: Surf.Amber, name: 'Amber', blurb: 'Honey that stopped. Things get caught in it.', swatch: 0xd98e26, glsl: /* glsl */ `
    // look a little way in, and a long way in
    vec3 p1 = vWorld + R * 0.45, p2 = vWorld + R * 1.7;
    float c1 = fbm2(p1.xz * 0.9 + p1.y * vec2(0.8, 0.5)), c2 = fbm2(p2.xz * 0.5 - p2.y * vec2(0.4, 0.7) + 4.0);
    float deepa = clamp(smoothstep(0.3, 0.75, c2) * 0.75 + smoothstep(-0.2, -4.5, vLocal.y) * 0.55 * (1.0 - top), 0.0, 1.0);
    vec3 body = col;
    col = mix(body * vec3(1.05, 1.0, 0.8), body * vec3(0.5, 0.27, 0.13), deepa);
    col += body * vec3(0.45, 0.36, 0.14) * smoothstep(0.5, 0.78, c1) * (1.0 - deepa * 0.6);
    // light collects where it is thin
    col += body * vec3(0.5, 0.42, 0.22) * smoothstep(0.7, 1.0, edge) * 0.5;
    vec2 bq = vec2(p1.x + p1.y * 0.7, p1.z - p1.y * 0.4) * 2.6, bc = floor(bq);
    float bh = hash(bc), br = length(fract(bq) - 0.3 - 0.4 * vec2(hash(bc + 3.1), hash(bc + 7.7)));
    col += body * 0.75 * step(0.8, bh) * (smoothstep(0.1, 0.07, br) - 0.75 * smoothstep(0.075, 0.045, br));
    float fr = pow(1.0 - abs(dot(V, n)), 3.0);
    col += (fogCol() * 0.5 + 0.35) * fr * 0.55;
    light = mix(light, 1.0, 0.45); emis = 0.42;` },
  { id: Surf.Glass, name: 'Glass', blurb: 'All but empty. Whatever is behind it is still there.', swatch: 0xd8f2ff, glsl: /* glsl */ `
    float rimg = smoothstep(0.8, 0.98, max(max(abs(vLocal.x), abs(vLocal.z)) / 0.5 * top, (1.0 - top) * max(1.0 + vLocal.y * 2.5, min(abs(vLocal.x), abs(vLocal.z)) * 2.0)));
    float fr = pow(1.0 - abs(dot(V, n)), 3.0), gl = smoothstep(0.93, 1.0, sin((vWorld.x - vWorld.z) * 0.9 + vWorld.y * 1.6 + uCamYaw * 3.0));
    col = mix(col, fogCol() + 0.2, 0.25 + 0.5 * fr) + (rimg * 0.4 + gl * 0.35);
    keep = clamp(0.2 + rimg * 0.55 + fr * 0.4 + gl * 0.3, 0.0, 1.0) * mix(smoothstep(-5.0, -1.0, vLocal.y), 1.0, top);
    light = mix(light, 1.1, 0.7); emis = 0.3;` },
  { id: Surf.Glaze, name: 'Glazed tile', blurb: 'Roof tiles, rib by rib, still wet-looking.', swatch: 0xe8a820, glsl: /* glsl */ `
    float rx = fract(vWorld.x * 3.0 + 0.5) - 0.5, rib = sqrt(max(0.0, 1.0 - rx * rx * 5.2));
    float row = fract(vWorld.z * 2.0 + rib * 0.22), lipt = smoothstep(0.86, 0.98, row);
    vec3 g0 = col;
    col = mix(col, g0 * (0.5 + 0.62 * rib) * (1.0 - lipt * 0.35), top);
    col += top * (vec3(0.5) * pow(rib, 14.0) * (0.45 + 0.55 * sin(vWorld.z * 1.1 + uCamYaw * 3.0)) * (1.0 - lipt));
    // the round ends of the tiles, along the eaves
    vec2 eq = vec2(fract((vWorld.x + vWorld.z) * 3.0) - 0.5, (vLocal.y + 0.2) * 3.0);
    float disc = smoothstep(0.44, 0.38, length(eq));
    col = mix(col, g0 * (0.62 + 0.6 * disc), (1.0 - top) * step(-0.4, vLocal.y));` },
  { id: Surf.Brick, name: 'Grey brick', blurb: 'Hutong walls. A hundred winters, and bicycle handlebars.', swatch: 0x9a9a98, glsl: /* glsl */ `
    float bv = top > 0.5 ? vWorld.z * 4.0 : vLocal.y * 4.5, bu = top > 0.5 ? vWorld.x * 2.0 : (abs(n.z) > abs(n.x) ? vWorld.x : vWorld.z) * 2.2;
    float bl = floor(bv); bu += mod(bl, 2.0) * 0.5;
    vec2 bf = abs(vec2(fract(bu), fract(bv)) - 0.5);
    float mort = max(smoothstep(0.45, 0.48, bf.x), smoothstep(0.4, 0.46, bf.y));
    col *= 0.88 + 0.22 * hash(vec2(floor(bu), bl));
    col = mix(col, col * 0.72, mort * 0.8);` },
  { id: Surf.Jade, name: 'Jade', blurb: 'Cool, and lit a little way in.', swatch: 0x5fbf95, glsl: /* glsl */ `
    float jv = fbm2(vWorld.xz * 0.7 + vWorld.y * 0.5), jw = abs(fbm2(vWorld.xz * 1.6 - vWorld.y + 3.0) - 0.5);
    col = mix(col * vec3(0.6, 0.82, 0.78), col * 1.12 + 0.05, smoothstep(0.25, 0.8, jv));
    col = mix(col, vec3(0.93, 1.0, 0.95), (1.0 - smoothstep(0.0, 0.06, jw)) * 0.32);
    col += vec3(0.1, 0.16, 0.12) * smoothstep(0.7, 1.0, edge) * top;
    light = mix(light, 1.06, 0.4); emis = 0.12;` },
  { id: Surf.Lacquer, name: 'Lacquer', blurb: 'Forty coats, rubbed back between each.', swatch: 0xb3221c, glsl: /* glsl */ `
    vec3 lv = normalize(vWorld - cameraPosition);
    float fl = pow(1.0 - abs(dot(lv, n)), 2.5), sh = smoothstep(0.82, 1.0, sin((vWorld.x + vWorld.z) * 0.8 + vWorld.y * 1.3 + uCamYaw * 4.0));
    col = col * (0.94 + 0.1 * vnoise(vWorld.xz * 3.0 + vWorld.y * 2.0)) + fogCol() * fl * 0.28 + vec3(0.2, 0.1, 0.06) * sh * (0.4 + 0.6 * top);` },
];

/** Each material sits behind its own switch, so a scene only pays for the ones it uses. */
export const SURFACE_GLSL = SURFACES.filter((s) => s.glsl).map((s) => `\n#ifdef SURF_${s.id}\n  if (kind == ${s.id}) {${s.glsl}\n  }\n#endif`).join('');
