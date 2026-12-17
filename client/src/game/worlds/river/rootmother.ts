import { blend, clamp01, door, grain, keep, loopPts, paint, polar, ramp, SceneBuilder, stand, step, Surf, TAU, type LegendFn, type SceneData } from '../art';
import { ash, DOWNHILL, gave, give, holding, left, someone, sow } from './kit';

// The Rootmother: one tree, the size of a village, deciding whether to bother.
const W = 76, H = 88, CX = 38, CY = 48;

export function rootmother(): SceneData {
  const b = new SceneBuilder('rootmother', W, H, 9191);
  const lush = (x: number, y: number) => ramp([0x2f8f78, 0x3fb58a, 0x6a6ad8, 0xb06ad8, 0x2fa0a8], 0.5 + b.n(x, y, 0.09, 7) * 1.1);
  const wet = (x: number, y: number) => y > 60 && Math.abs(x - CX - Math.sin(y * 0.3) * 2) < 2.2;
  /** Seven roots run out from the trunk like fingers. */
  const root = (x: number, y: number) => {
    const { r, a } = polar(x, y, CX, CY), u = a * 7 + Math.sin(r * 0.28) * 0.35, f = Math.abs(u - Math.round(u)) * ((r * TAU) / 7);
    return r < 24 ? clamp01(1.5 - f) * clamp01((24 - r) / 8) : 0;
  };
  const land: LegendFn = (b, x, y) => {
    const { r } = polar(x, y, CX, CY);
    if (r < 6.2 + b.n(x, y, 0.4, 3) * 0.8) return b.ground(x, y, 5 + (6.2 - r) * 1.5 + b.r(x, y, 2), grain(b, x, y, 0x5a4652, 0.08), false);
    const rim = r - 31 + b.n(x, y, 0.12, 4) * 4, rt = root(x, y);
    const h = step(0.5 + b.n(x, y, 0.1, 1) * 0.6 + rt * 0.5 + (wet(x, y) ? -0.3 : 0));
    b.ground(x, y, h, grain(b, x, y, rt > 0.5 ? 0x6a5560 : ash(lush(x, y)), 0.04));
    if (rim > 0 && b.r(x, y, 5) < Math.min(0.2, 0.09 + rim * 0.02)) b.put({ e: ['🪾', '🌲', '🪾'][Math.floor(b.r(x, y, 6) * 3)], x, y, size: 2 + b.r(x, y, 7) * 1.5, fx: 'ink' });
    else if (rim <= 0 && rt < 0.3 && b.r(x, y, 8) < 0.035) b.put({ e: '🍄', x, y, size: 0.7, fx: 'spirit', glow: 2.4, ghost: true });
  };
  b.beyond(land);
  paint(b, land);

  // her face: two signs older than she is
  const face = (x: number, y: number, s: string) => { const t = b.get(x, y); if (t) t.glyph = { side: [s], glow: 1 }; };
  for (const [x, y] of [[35, 42], [36, 42], [40, 42], [41, 42], [35, 43], [41, 43]]) face(x, y, '𓁹');

  // the crown. It is bare until somebody gives her a reason
  const n = 150;
  for (let i = 0; i < n; i++) {
    const u = 1 - (1.25 * (i + 0.5)) / n, q = Math.sqrt(Math.max(0, 1 - u * u)), a = i * 0.381966 * TAU, R = 10.5;
    const x = CX + Math.cos(a) * q * R, y = CY + 3 + Math.sin(a) * q * R * 0.9, tx = Math.round(x), ty = Math.round(y);
    const live = ['🌸', '🍃', '🌿', '💮', '🌺'][i % 5], g0 = b.get(tx, ty)?.h ?? 0;
    b.put({ e: '🪾', x: tx, y: ty, ghost: true, size: 1.7 + b.r(i, 1, 3) * 0.8, sway: 0.8, off: [x - tx, 11.5 + u * 5.5 - g0, y - ty], group: 'crown', look: (g) => (gave(g, 'root') ? live : '🪾'), fx: (g) => (gave(g, 'root') ? 'spirit' : 'ink'), ...(i % 9 === 0 ? { glow: 5 } : {}) });
  }

  someone(b, CX, 40, '🧚🏿', 'The Rootmother', async (g, say, me) => {
    const root = { e: '🌳', name: 'The Rootmother' };
    if (gave(g, 'root')) return say(g.num('rootgave') > 1 ? 'Nine hundred years, and I’d forgotten what pink was. Go on, child. I can hear it getting further away.' : 'That will see me to the spring. After that, we’ll see. I generally do.');
    if (!g.flag('met_root')) {
      g.set('met_root');
      await g.say(root, 'I felt you come in. It’s been a while since anything in here was wet.');
      await g.say(root, 'I’ll be straight with you. I’m most of this valley. If I go, it goes. But I’ve had nine hundred years, and that’s plenty for anyone.');
    }
    if (left(g) === 0) {
      await g.say(root, 'Empty. And you came through here anyway, to tell me so?');
      await g.say(root, 'Put your hands on the bark. There. They’re still damp. That’s enough to be going on with.');
      g.set('gave_root');
      g.setNum('rootgave', 1);
      if (!g.has('🌱')) g.give('🌱');
      return;
    }
    const opts = [...(left(g) >= 2 ? ['Give her as much as she needs'] : []), 'Give her a mouthful', 'What did the others do?', 'Walk on'];
    const pick = opts[await g.choose(me, holding(g), opts)];
    if (pick === 'What did the others do?') {
      await g.say(root, 'Some gave, and were sorry. Some didn’t, and were sorry. One young man argued with me for a week and then went off and dug a well.');
      return g.say(root, 'I liked him.');
    }
    if (pick === 'Walk on') return g.say(root, 'Quite right. It isn’t your fault. Mind the roots.');
    const k = pick === 'Give her a mouthful' ? 1 : 2;
    give(g, 'root', k);
    g.setNum('rootgave', k);
    g.refresh();
    g.nudge('crown');
    await g.look(CX, CY, { dist: 40, up: 6, hold: 3.4 });
    g.unlook();
    await g.say(root, k > 1 ? 'Oh. Oh, that’s all the way down. I can feel my FEET.' : 'Ah. There. That’s the edge off.');
    if (!g.has('🌱')) g.give('🌱');
  }, { size: 1.3, fx: 'spirit', glow: 5 });

  // round the back there’s a gap in her, and it’s warm in there
  for (let y = 49; y <= 56; y++) for (const x of [CX + 1, CX + 2]) { b.clearAt(x, y); b.ground(x, y, 0.5, grain(b, x, y, 0x7a5a4a, 0.05), true, y < 52 ? Surf.Ember : Surf.Ground); }
  keep(b, CX + 1, 49, '🍯', { glow: 3 });
  someone(b, CX + 2, 49, '🐻', 'A bear, mostly asleep', ['…if it’s spring say so, and if it isn’t, don’t…', '…the flowers stopped opening, so I stopped getting up…'], { size: 1.1 });

  someone(b, 22, 30, '🧑🏻‍🌾', 'Someone digging', ['It’ll be a well. People keep telling me there’s nothing down there. People have been telling me that for three hundred years.', 'You can walk right round her, you know. Most people only look at the front.'], { fx: 'ghost' });
  for (let i = 0; i < 7; i++) b.put({ e: ['🦋', '🪰', '🦋'][i % 3], x: CX, y: CY, ghost: true, size: 0.55, fx: 'spirit', glow: 2.2, orbit: { cx: CX, cy: CY, r: 9 + i * 1.7, speed: 0.16 + i * 0.02, phase: i / 7, h: 2.5 + (i % 3), tilt: 1 } });
  b.put({ e: '🦉', x: CX, y: 34, ghost: true, size: 0.9, fx: 'spirit', track: { pts: loopPts(CX, CY, 20, 30), speed: 1.4, up: 5 } });
  b.glade(CX, 78, 1.8, (b, x, y) => b.ground(x, y, 0.25, 0x7a8f96));
  door(b, CX, 80, '🛶', 'rapids', 'start', 'The river, going fast', { landmark: true, size: 2, glow: 5 });
  sow(b, ['🌸', '🪻', '🌿', '🪷', '🌼'], 0.14, (x, y) => !wet(x, y) && root(x, y) < 0.4);

  b.spawn('start', CX, 12);
  return b.finish({
    name: 'The Rootmother', tagline: 'nine hundred years, and tired', bg: 0x1b1a40, vignette: 'rgba(8, 4, 34, 0.6)', ambient: 0.62,
    look: (g) => ({ sky: gave(g, 'root') ? [0x8a5ac0, 0x1a2a5a] : [0x4a4a78, 0x14142c], dark: gave(g, 'root') ? 0.5 : 0.72, lamp: 5.5, lampColor: 0x9fe8ff, stars: 0.8, aurora: gave(g, 'root') ? 0.9 : 0.15, tint: 0xe8e4ff }),
    weather: { n: 44, e: (_x, _y, i) => (i % 3 ? '✨' : '🌸'), kind: 'float', size: 0.16 },
    cam: { yaw: DOWNHILL, dist: 6, pitch: -0.06 }, far: 5,
    bloom: { r: 4, tile: (x, y) => { const t = b.get(x, y); if (!t?.walk || t.surf === Surf.Ember || root(x, y) > 0.5) return null; return wet(x, y) ? { color: 0x3fa8d0, surf: Surf.Water } : { color: blend(lush(x, y), 0x1a1a40, 0.12), surf: b.r(x, y, 9) < 0.1 ? Surf.Glow : Surf.Meadow }; } },
  });
}
