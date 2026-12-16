import { at, blend, chime, clamp01, door, garland, grain, inlay, keep, loopPts, paint, polar, ramp, ringOf, SceneBuilder, says, stand, step, Surf, TAU, tweak, type SceneData } from '../art';
import type { Voice } from '../../../engine/audio';

// A hall with a keyboard for an aisle and a dance floor that plays whatever
// you walk. It is impossible to play a wrong note in here.
const W = 57, H = 62, CX = 28, CY = 25, R = 10.5;
const DISC = [0xfff1a8, 0xffc857, 0xff8a5c, 0xf2588a, 0xb94fd0, 0x6a55e0, 0x3f7cf0, 0x35b6e6];

export function concert(): SceneData {
  const b = new SceneBuilder('concert', W, H, 88);
  paint(b, (b, x, y) => {
    const { r, a } = polar(x, y, CX, CY);
    // the dance floor
    if (r < R) {
      const ring = Math.floor(r / 1.5), wedge = Math.floor(a * 16);
      const col = ramp(DISC, r / R);
      return b.ground(x, y, 0, grain(b, x, y, (ring + wedge) & 1 ? tweak(col, 0.05) : tweak(col, -0.08), 0.01), true, Surf.Glow);
    }
    if (r < R + 1.2) return b.ground(x, y, 0.25, 0xf2c14e);
    // the keyboard aisle: real octaves, sharps raised
    if (y >= CY + R && y < 58 && Math.abs(x - CX) <= 3.2) {
      const k = (((57 - y) % 12) + 12) % 12;
      const black = [1, 3, 6, 8, 10].includes(k) && x - CX >= -1;
      return b.ground(x, y, black ? 0.25 : 0, black ? 0x1f1b33 : grain(b, x, y, 0xfffaf0, 0.01));
    }
    // the orchestra's steps, rising behind
    if (y < CY && r < R + 11) {
      const t = Math.floor((r - R - 1.2) / 2.4);
      return b.ground(x, y, 0.5 + t * 0.5, grain(b, x, y, t & 1 ? 0xa8633c : 0xbb7547, 0.03));
    }
    if (y < CY - 4 && r < R + 13.5) {
      // velvet, hanging in folds
      const f = Math.sin(a * 150) * 0.5 + 0.5;
      return b.ground(x, y, 7.5 + f * 0.5, ramp([0x7c1030, 0xc41f46, 0xe83a5f], f), false);
    }
    // the house: rows of red plush, curved around the floor
    if (y >= CY && r < R + 18 && y < 58) {
      const t = Math.floor((r - R - 1.2) / 2), row = t & 1;
      const aisle = [0.12, 0.25, 0.38].some((q) => Math.abs(a - q) * r * TAU < 1.6);
      return b.ground(x, y, 0.25 + step(Math.max(0, t) * 0.25, 0.25), grain(b, x, y, aisle ? 0xe6b95c : row ? 0x9c1f48 : 0x7a1a44, 0.02));
    }
  });
  inlay(b, CX, CY, '🎵', 3);
  ringOf(CX, CY, 6, 8, (i, x, y, a) => inlay(b, x, y, ['🎶', '⭐', '💿', '❤️'][i % 4], 1.4, i / 8));

  // ---- the orchestra
  const SECTION: [string, Voice, string, string[]][] = [
    ['🎻', 'string', 'Strings', ['🧑‍🎤', '🦗', '🧑‍🎤']], ['🎹', 'pluck', 'Piano', ['🐙']], ['🎷', 'horn', 'Winds', ['🐨']], ['🎺', 'horn', 'Brass', ['🐘']], ['🥁', 'drum', 'Drums', ['🦍']], ['🎸', 'pluck', 'Guitars', ['🧑‍🎤']], ['🪕', 'pluck', 'Banjo', ['🐸']], ['🪗', 'horn', 'Accordion', ['🦊']], ['🪈', 'flute', 'Flutes', ['🐦']], ['🔔', 'bell', 'Bells', ['🐑']],
  ];
  for (let t = 0; t < 4; t++) {
    const r = R + 2.4 + t * 2.4, n = 9 + t * 2;
    for (let i = 0; i < n; i++) {
      const a = 0.535 + (i / (n - 1)) * 0.43;
      if (Math.abs(a - 0.75) * r * TAU < 1.4) continue; // the conductor's path
      const s = SECTION[(t * 3 + Math.floor((i / n) * 4)) % SECTION.length];
      const [x, y] = at(CX, CY, r, a);
      stand(b, x, y, s[0], { size: 1.1, name: s[2], sway: 1.2, poke: (g, p) => {
        // a short phrase, different for each chair
        [0, 2, 4, 2].forEach((d, k) => g.note(((i * 2 + t) % 7) + d, s[1], k * 0.17));
        g.burst(p.x, p.y, ['🎵', '🎶', s[0]], 10, { up: 1, gravity: 2.5, life: 1.8 });
        g.ripple(p.x, p.y, 0.22);
      } });
    }
  }
  stand(b, CX, CY - R - 3, '🧑‍🏫', { size: 1.2, name: 'The Conductor', talk: async (g, say) => {
    await say('Ah. You. From the beginning, please.');
    const song = [0, 2, 4, 5, 4, 2, 4, 7, 5, 4, 2, 0, 2, 4, 2, 0];
    song.forEach((d, i) => { g.note(d, 'string', i * 0.26); if (i % 4 === 0) { g.note(d - 5, 'horn', i * 0.26); g.note(0, 'drum', i * 0.26); g.after(i * 0.26, () => g.ripple(CX, CY, 0.4)); } g.after(i * 0.26, () => g.burst(CX + (g.rand() - 0.5) * 12, CY - R - 4, ['🎵', '🎶'], 4, { up: 1, gravity: 2 })); });
  } });

  // ---- the audience
  const CROWD = ['🐻', '🐼', '🦁', '🐯', '🐨', '🐮', '🐷', '🐵', '🐰', '🐹', '🐭', '🐱', '🐶', '🐺', '🦝', '🐴', '🐔', '🐧', '🦆', '🦔'];
  for (let t = 1; t < 8; t += 2) {
    const r = R + 2.2 + t * 2, n = Math.floor((r * Math.PI) / 2.3);
    for (let i = 1; i < n; i++) {
      const a = (i / n) * 0.5;
      if ([0.12, 0.25, 0.38].some((q) => Math.abs(a - q) * r * TAU < (q === 0.25 ? 4.6 : 2.1))) continue;
      const [x, y] = at(CX, CY, r, a);
      const tx = Math.round(x), ty = Math.round(y);
      if (!b.get(tx, ty) || ty > 56) continue;
      const e = b.r(tx, ty, 4) < 0.3 ? '💺' : CROWD[Math.floor(b.r(tx, ty, 5) * CROWD.length)];
      stand(b, x, y, e, { size: 0.95, name: e === '💺' ? 'An Empty Seat' : 'Audience', poke: chime((i + t) % 8, 'drum', e === '💺' ? ['✨'] : ['👏', '💐', '👏']) });
    }
  }

  garland(b, CX - 20, CY - 8, CX, CY - 4, ['💡', '✨'], 9, 1.4, 1.2, 0.6);
  garland(b, CX, CY - 4, CX + 20, CY - 8, ['💡', '✨'], 9, 1.4, 1.2, 0.6);
  ['🎭', '🎪', '🎭'].forEach((e, i) => stand(b, CX + (i - 1) * 9, CY - R - 9.6, e, { ghost: true, size: 2.2, off: [0, 3, 1.6] }));
  for (let i = 0; i < 10; i++) stand(b, CX, CY, ['🎵', '🎶', '🎵', '🕊️', '🎶'][i % 5], { ghost: true, size: 0.6, bob: 3, orbit: { cx: CX, cy: CY, r: 5 + (i % 3) * 2.5, speed: 0.25, phase: i / 10, h: 2.6 + (i % 4) * 0.7, tilt: 0.6 } });
  ['💃', '🕺'].forEach((e, i) => stand(b, CX, CY, e, { ghost: true, size: 1.1, bob: 1.5, orbit: { cx: CX, cy: CY, r: 3.2, speed: 0.5, phase: i * 0.5, h: 0 } }));

  keep(b, CX - 8, CY, '🩰');
  keep(b, CX, Math.round(CY - R - 7), '🎼');
  keep(b, ...(at(CX, CY, R + 14.5, 0.12).map(Math.round) as [number, number]), '🎩');
  keep(b, ...(at(CX, CY, R + 14.5, 0.38).map(Math.round) as [number, number]), '🎟️');
  b.spawn('start', CX, 55);
  door(b, CX, 57, '🌙', 'observatory', 'concert', 'Back to the Clock', { bob: 0.6 });
  const VOICES: Voice[] = ['bell', 'pluck', 'flute', 'string'];
  return b.finish({
    name: 'The Floor Is a Piano', tagline: 'there are no wrong notes', bg: 0x3a1440, sky: [0x55205c, 0x16061f], stars: 0.3, vignette: 'rgba(30,2,30,0.55)', ambient: 0.74, tint: 0xfff0ea, far: 4,
    cam: { dist: 6, pitch: -0.1 },
    onStep: (g, x, y) => {
      const { r, a } = polar(x, y, CX, CY);
      if (r < R) {
        g.note(Math.floor(r) + 1, VOICES[Math.floor(a * 4) % 4]);
        g.ripple(x, y, 0.16);
        if (g.rand() < 0.4) g.burst(x, y, ['🎵', '🎶'], 1, { up: 0.6, gravity: 1.5, speed: 2 });
      } else if (y >= CY + R && Math.abs(x - CX) <= 3) {
        g.note(57 - y - 7, 'pluck');
      }
    },
    weather: { n: 24, kind: 'rise', size: 0.22, wind: 0.2, speed: 0.6, e: (_x, _y, i) => ['🎵', '✨', '🎶'][i % 3] },
  });
}
