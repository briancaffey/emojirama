import { at, blend, clamp01, grain, inlay, loopPts, paint, polar, ramp, ringOf, SceneBuilder, says, stand, step, Surf, TAU, type LegendFn, type SceneData } from '../art';
import { SURFACES } from '../../../engine/surfaces';
import { FINISHES } from '../../../engine/finishes';
import { SCRIPTS } from '../../../engine/glyphs';
import { bench, setBench } from '../../bench';

// The Workshop: every material the engine knows, laid out to be walked on. It is
// built from the same lists the shaders are, so anything added there turns up here.
const N = 60, C = 30;
const PILLARS: [number, number][] = Array.from({ length: 8 }, (_, i) => at(C, C, 5.6, (i + 0.5) / 8).map(Math.round) as [number, number]);

/** Put whatever is on the bench on the bench. Called again each time it changes. */
export function dressBench(d: SceneData) {
  const t = (x: number, y: number) => d.tiles[y * d.w + x]!;
  const held = { e: bench.inside, x: C, y: C, h: 1.5, size: 2 };
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
    const r = Math.max(Math.abs(i), Math.abs(j)), q = t(C + i, C + j);
    q.surf = bench.surf;
    q.color = bench.color;
    // with something in it, the block stands up tall so you can see in from the side
    q.h = (r === 2 ? 0.5 : r === 1 ? 1 : 1.5) + (bench.inside && r < 2 ? 1.6 : 0);
    q.inside = bench.inside && r < 2 ? held : undefined;
    if (bench.surf === Surf.Veil || bench.surf === Surf.Memory) q.surf = r ? bench.surf : Surf.Glow;
  }
  const chars = SCRIPTS[bench.script]?.chars;
  PILLARS.forEach(([x, y], i) => {
    t(x, y).glyph = chars ? { side: Array.from({ length: 6 }, (_, k) => chars[(i * 3 + k) % chars.length]), glow: 0.9 } : undefined;
  });
  const e = d.ents.find((x) => x.key === 'bench');
  if (e) Object.assign(e, { e: bench.e, fx: bench.finish, size: bench.size });
}

export function workshop(): SceneData {
  const b = new SceneBuilder('workshop', N, N, 4242);
  const n = SURFACES.length;
  const night = [0x2a1d52, 0x3b2868, 0x57357f];
  const land: LegendFn = (b, x, y) => {
    const { r, a } = polar(x, y, C, C);
    const rim = 24.5 + Math.sin(a * TAU * 5) * 1.2 + b.n(x, y, 0.2, 3) * 1.5;
    if (r > rim) {
      // the floor ends and the sky it stands in begins; you can wade a little way out
      const out = r - rim;
      return b.ground(x, y, -0.25 - (out > 3 ? 0.5 : 0), ramp([0x4a3486, 0x2c1f63, 0x1c1446], clamp01(out / 9)), out < 3, Surf.Star);
    }
    if (r >= 15.4) {
      // the sample book: one wedge for each surface
      const u = a * n, i = Math.floor(u) % n, s = SURFACES[i], f = u - Math.floor(u);
      const gap = Math.min(f, 1 - f) * ((r * TAU) / n);
      if (gap < 0.6 || r < 16.2) return b.ground(x, y, 0, grain(b, x, y, 0xd9c4ae, 0.03));
      const h = step(0.25 + Math.max(0, b.n(x, y, 0.16, 8)) * 1.1 + clamp01((r - 18) / 5) * 0.5);
      return b.ground(x, y, h, grain(b, x, y, s.swatch, 0.03), true, s.id);
    }
    const ringy = Math.abs(r - 11) < 1.7;
    b.ground(x, y, r < 4.2 ? 0.25 : 0, grain(b, x, y, ringy ? 0xc9a98e : ((x + y) & 1 ? 0xe9d8c4 : 0xe2cdb6), 0.03));
  };
  b.beyond((b, x, y) => {
    land(b, x, y);
    if (b.r(x, y, 3) > 0.975) b.put({ e: ['✨', '💠', '🔹'][Math.floor(b.r(x, y, 4) * 3)], x, y, ghost: true, size: 0.5, bob: 2, fx: 'spirit' });
  });
  paint(b, land);

  for (const [x, y] of PILLARS) b.ground(x, y, 4.2, 0x4b3560, false);
  stand(b, C, C, bench.e, {
    key: 'bench', size: 2, tall: true, name: 'The bench',
    poke: (g, p) => {
      const i = FINISHES.findIndex((f) => f.id === bench.finish);
      setBench({ finish: FINISHES[(i + 1) % FINISHES.length].id });
      g.rebench();
      g.note(i % 9, 'pluck');
      g.toast(FINISHES[(i + 1) % FINISHES.length].name);
      void p;
    },
  });

  // one pedestal for each finish
  const models = ['🦊', '🏆', '👻', '🗿', '🌲', '🤖', '🍁', '🐧', '🦜', '🎸', '🌻', '🕰️', '🐋'];
  ringOf(C, C, 11, FINISHES.length, (i, x, y, a) => {
    const f = FINISHES[i], px = Math.round(x), py = Math.round(y);
    b.ground(px, py, 0.75, 0x5d4478, false);
    stand(b, px, py, models[i % models.length], {
      fx: f.id, size: 1.5, name: f.name,
      poke: (g, p) => {
        setBench({ finish: f.id });
        g.rebench();
        g.toast(`${f.name}. ${f.blurb}`);
        g.note(i, 'bell');
        g.ripple(p.x, p.y, 0.25);
      },
    });
    void a;
  });
  // things that stopped, and things that didn't notice
  for (const [id, e, stir] of [[Surf.Amber, '🪰', 0], [Surf.Ice, '🐟', 0], [Surf.Glass, '🌹', 0], [Surf.Water, '🐠', 1]] as const) {
    const i = SURFACES.findIndex((s) => s.id === id), [x, y] = at(C, C, 20.5, (i + 0.5) / n).map(Math.round);
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { b.clearAt(x + u, y + v); b.ground(x + u, y + v, id === Surf.Water ? 0.5 : 2.5, grain(b, x + u, y + v, SURFACES[i].swatch, 0.02), id === Surf.Water, id); }
    b.embed({ e, x, y, h: id === Surf.Water ? -0.4 : 1.2, size: 1.7, stir }, 1.5);
  }
  // and one marker for each surface
  for (const [i, s] of SURFACES.entries()) {
    const [x, y] = at(C, C, 15, (i + 0.5) / n).map(Math.round);
    b.ground(x, y, 0.5, s.swatch, false, s.id === Surf.Veil ? Surf.Glow : s.id);
    stand(b, x, y, '🪧', {
      size: 0.9, name: s.name,
      poke: (g, p) => {
        setBench({ surf: s.id, color: s.swatch });
        g.rebench();
        g.toast(`${s.name}. ${s.blurb}`);
        g.note(i, 'pluck');
        g.ripple(p.x, p.y, 0.25);
      },
    });
  }
  // a wall for each kind of writing, out where the floor starts to give way
  Object.entries(SCRIPTS).forEach(([id, s], i, all) => {
    const a = (i + 0.5) / all.length;
    for (let k = -1; k <= 1; k++) {
      const [x, y] = at(C, C, 22, a + k * 0.0075).map(Math.round);
      b.clearAt(x, y);
      b.ground(x, y, 5.5 - Math.abs(k) * 0.9, blend(0xe8d2a8, 0x9a7cc0, i / all.length), false, Surf.Marble);
      b.get(x, y)!.glyph = { side: Array.from({ length: 8 }, (_, j) => s.chars[(j + (k + 1) * 8) % s.chars.length]), glow: 0.7 };
    }
    const [mx, my] = at(C, C, 19.6, a).map(Math.round);
    stand(b, mx, my, '🖌️', { size: 0.8, name: s.name, poke: (g, p) => { setBench({ script: id }); g.rebench(); g.toast(`${s.name}, round the bench.`); g.burst(p.x, p.y, ['✨'], 6); } });
  });

  // past the edge, if you happen to look: a few stones that are hardly there
  const path: [number, number][] = [[4, 24], [3, 24], [3, 25], [2, 25], [2, 26], [2, 27]];
  for (const [x, y] of path) b.ground(x, y, 0, 0xcdbcff, true, Surf.Veil);
  for (let j = 28; j < 32; j++) for (let i = 1; i < 5; i++) b.ground(i, j, 0.25, 0xffe2b8, true, Surf.Aurora);
  stand(b, 3, 30, '🧑‍🎨', { name: 'Whoever made this', fx: 'paint', talk: says('Oh! You weren’t meant to see the back.', 'Everything here is a block with a picture standing on it. I still think that’s wonderful.', 'Nothing’s finished. That’s what the bench is for.') });

  for (let i = 0; i < 5; i++) b.put({ e: ['🪐', '🌙', '⭐', '☄️', '🛸'][i], x: C, y: C, ghost: true, size: 1.1, fx: ['holo', 'gold', 'neon', 'ember', 'prism'][i], orbit: { cx: C, cy: C, r: 13 + i * 2.4, speed: 0.07 + i * 0.012, phase: i / 5, h: 6 + i * 0.5, tilt: 1 } });
  b.put({ e: '🧹', x: C, y: C + 8, ghost: true, size: 0.8, faces: 'left', track: { pts: loopPts(C, C, 8, 20), speed: 1.2 } });
  for (const q of [1, 3, 5, 7]) inlay(b, ...at(C, C, 8, q / 8), '🔸', 0.9);
  b.spawn('start', C, C + 7);
  const d = b.finish({
    name: 'The Workshop', tagline: 'where the pieces are made', bg: night[1], sky: [0x7a4a94, 0x1a1140], vignette: 'rgba(20, 8, 50, 0.5)', ambient: 0.72, stars: 0.9,
    look: { disc: [0.3, 0.72, 0.09, 0.8, 0xffd9a8], aurora: 0.35 }, cam: { dist: 1.5 },
  });
  dressBench(d);
  return d;
}
