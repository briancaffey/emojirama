import { apart, at, blend, chime, clamp01, door, grain, keep, paint, polar, puffTree, ramp, SceneBuilder, says, stand, step, Surf, TAU, tweak, type SceneData } from '../art';

// Every colour at once: a rainbow you can climb, built as an amphitheatre. Each
// arc is planted with the emoji that are that colour, light to dark.
const W = 81, H = 52, CX = 40, CY = 42, R0 = 8, BAND = 4;

const BANDS: { c: [number, number, number]; e: string[]; leaf: string }[] = [
  { c: [0xff9ec8, 0xf776b0, 0xe658a0], leaf: '🌸', e: ['🦩', '🌸', '🐷', '🌷', '🧠', '🩷', '🍑', '👛', '🌺', '🐽', '🍧', '💗', '🦄', '👅', '🩰', '💮', '🍭', '💝'] },
  { c: [0xb98cf7, 0x9a66ee, 0x7a48d8], leaf: '💜', e: ['🍇', '🔮', '👾', '🍆', '☂️', '🪻', '💜', '🟣', '👿', '🧿', '🪁', '😈', '🎆', '🫐', '🦑', '☮️', '🧙', '🟪', '👚', '🪀'] },
  { c: [0x7cc4ff, 0x4b96f5, 0x2f6ae0], leaf: '💙', e: ['🐳', '💙', '🦋', '🫐', '💎', '👖', '🐟', '🧊', '🌀', '🔵', '🐋', '🥶', '📘', '🚙', '💧', '🦕', '🧢', '🌊', '🔷', '🐬', '🩵', '👕', '🥏'] },
  { c: [0x9be36a, 0x52c95a, 0x239a58], leaf: '🍀', e: ['🐸', '🥝', '🌲', '🥦', '🐢', '💚', '🍀', '🥒', '🐊', '🍐', '🌵', '🦖', '🍏', '🐉', '🥬', '🟢', '🫛', '🦎', '🥑', '🐛', '🌿', '🍈', '🧩', '🪲', '🐍'] },
  { c: [0xfff08a, 0xffd93b, 0xf7bd1e], leaf: '⭐', e: ['🍋', '🌻', '🐤', '⭐', '🍌', '💛', '🌕', '🧀', '🐝', '🌽', '🚕', '🏆', '🍯', '🌟', '🐥', '🔑', '🎷', '🟡', '🍍', '⚡', '🧈', '🌼', '👑', '🥇', '🌙', '🦁', '🔔'] },
  { c: [0xffb45c, 0xff9233, 0xf2741c], leaf: '🧡', e: ['🍊', '🦊', '🥕', '🧡', '🎃', '🏀', '🐅', '🦧', '🍑', '🟠', '🔥', '🦐', '🥧', '🐡', '🍁', '🧶', '🔶', '🐠', '🦺', '🍤', '🏵️', '📙', '🐈', '🥭', '🌅', '🪔', '🧱', '🦒', '🍂'] },
  { c: [0xff6f6f, 0xf0434f, 0xc9283f], leaf: '❤️', e: ['🍎', '❤️', '🍓', '🌹', '🦞', '🚒', '🍒', '🥊', '🧨', '🔴', '🎈', '🍄', '🌶️', '🐞', '🥀', '🏮', '👠', '🦀', '🍉', '☎️', '🎒', '🪭', '📕', '🚗', '⛑️', '🍅', '🧧', '🛑', '🐙', '🎯', '👹'] },
];

export function spectrum(): SceneData {
  const b = new SceneBuilder('spectrum', W, H, 7);
  const aisle = (a: number, r: number) => [0.5, 0.583, 0.667, 0.75, 0.833, 0.917, 0].some((q) => apart(a, q) * r * TAU < 0.95);
  paint(b, (b, x, y) => {
    const { r, a } = polar(x, y, CX, CY);
    const stage = r < R0;
    if (y > CY + 6 || (!stage && y > CY + 1)) return;
    if (r > R0 + BAND * 7 + 1.5) return;
    if (stage) {
      // white light, before it is split
      const c = r < 1.3 ? 0xffffff : blend(0xffffff, 0xd9d6f5, r / R0);
      return b.ground(x, y, 0, grain(b, x, y, tweak(c, Math.floor(r) & 1 ? -0.03 : 0), 0.008), true, Surf.Shimmer);
    }
    const u = (r - R0) / BAND, i = Math.min(6, Math.floor(u)), k = u - i;
    if (r > R0 + BAND * 7) return b.ground(x, y, 7.5, 0xffffff, false, Surf.Shimmer);
    const [l, m, d] = BANDS[i].c;
    // each band also fades along its length, so no two steps you take are on the same colour
    const along = clamp01((a - 0.5) * 2);
    let col = ramp([l, m, d], clamp01(0.15 + 0.7 * along + (k - 0.5) * 0.25));
    const way = aisle(a, r);
    if (way) col = blend(col, 0xffffff, 0.5);
    b.ground(x, y, (i + 1) * 1 - (k < 0.5 ? 0.5 : 0), grain(b, x, y, tweak(col, (x + y) & 1 ? 0.012 : -0.012), 0.015));
  });

  BANDS.forEach((band, i) => {
    for (const [row, off] of [[1.05, 0], [3, 0.5]] as const) {
      const r = R0 + i * BAND + row;
      const n = Math.floor((r * Math.PI) / 2.05);
      for (let j = 0; j < n; j++) {
        const a = 0.5 + ((j + 0.5 + off * 0.5) / n) * 0.5;
        if (aisle(a, r) || a > 0.995) continue;
        const [x, y] = at(CX, CY, r, a);
        const e = band.e[(j * 2 + (row > 2 ? 1 : 0)) % band.e.length];
        stand(b, x, y, e, {
          size: row > 2 ? 1.25 : 0.95, sway: 0.5,
          poke: (g, p) => { g.note(i * 2 + (j % 3), 'bell'); g.burst(p.x, p.y, [e, band.leaf, '✨'], 10, { up: 0.8 }); g.ripple(CX, CY, 0.18); },
        });
      }
    }
  });
  // one tree for each colour along the rim of the light
  BANDS.forEach((band, i) => {
    const [x, y] = at(CX, CY, 6.2, 0.545 + i * 0.068);
    puffTree(b, Math.round(x), Math.round(y), { leaves: [band.leaf], trunk: 0xf4f1ff, h: 1.5 + Math.sin((i / 6) * Math.PI) * 0.8, r: 1, n: 11, size: 0.95, note: i, name: 'A Tree of One Colour', fall: [band.leaf] });
  });
  // the prism itself
  stand(b, CX, CY, '💎', { size: 1.9, bob: 1.5, name: 'The Prism', mark: () => '✨', poke: (g) => {
    BANDS.forEach((band, i) => {
      g.note(i * 2, 'bell', i * 0.12);
      g.after(i * 0.12, () => { for (let k = 0; k < 4; k++) { const [x, y] = at(CX, CY, R0 + i * BAND + 2, 0.56 + k * 0.127); g.burst(Math.round(x), Math.round(y), [band.leaf], 7, { up: 1, speed: 3.6, gravity: 4 }); } });
    });
    g.ripple(CX, CY, 0.9);
  } });
  for (let i = 0; i < 8; i++) { const [x, y] = at(CX, CY, R0 + 30, 0.52 + i * 0.066); stand(b, x, y, i & 1 ? '☁️' : '⛅', { ghost: true, size: 2.2, bob: 1 }); }
  for (let i = 0; i < 6; i++) stand(b, CX, CY, ['🦋', '🐝', '🦜', '🕊️', '🐞', '🦚'][i], { ghost: true, size: 0.6, faces: 'left', orbit: { cx: CX, cy: CY - 8, r: 7 + i * 2, speed: 0.2 * (i & 1 ? 1 : -1), phase: i / 6, h: 4.5 + i * 0.6, tilt: -2.5 } });

  stand(b, CX + 3, CY + 2, '🧑‍🎨', { name: 'Someone With a Brush', talk: says('I tried to sort them. Took me nine hundred nights. Where would YOU put the fox?', 'Nothing here is painted, you know. I just asked everyone to stand next to the people they looked like.') });
  stand(b, CX - 3, CY + 2, '🦓', { name: 'Zebra', talk: says('I’m not allowed up. “It’s a rainbow,” they said. I said I’m ALL of the colours, AND none. They’re checking.') });
  keep(b, ...(at(CX, CY, R0 + 6 * BAND + 3, 0.52).map(Math.round) as [number, number]), '🧶');
  keep(b, ...(at(CX, CY, R0 + 1 * BAND + 2, 0.71).map(Math.round) as [number, number]), '🪀');
  keep(b, ...(at(CX, CY, R0 + 2, 0.96).map(Math.round) as [number, number]), '🎀');
  keep(b, ...(at(CX, CY, R0 + 6 * BAND + 3, 0.79).map(Math.round) as [number, number]), '🖍️');
  keep(b, ...(at(CX, CY, R0 + 4 * BAND + 2, 0.96).map(Math.round) as [number, number]), '🪩');
  b.spawn('start', CX, CY + 3);
  door(b, CX, CY + 6, '🌙', 'observatory', 'spectrum', 'Back to the Clock', { bob: 0.6 });
  b.ground(CX, CY + 6, 0, 0xffffff);
  return b.finish({
    name: 'Every Colour at Once', tagline: 'sorted, with love, by hand', bg: 0xcfd8ff, sky: [0xeaf0ff, 0xc3b2f5], vignette: 'rgba(110,90,200,0.2)', ambient: 0.8, far: 6,
    cam: { dist: 8, pitch: -0.12 },
    weather: { n: 30, kind: 'float', size: 0.17, wind: 0.2, e: () => '✨' },
  });
}
