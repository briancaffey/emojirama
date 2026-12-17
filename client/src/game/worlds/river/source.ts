import { blend, door, grain, keep, loopPts, paint, ramp, SceneBuilder, stand, step, Surf, type LegendFn, type SceneData } from '../art';
import { ash, DOWNHILL, gave, give, left, someone, sow, waking } from './kit';

// The Source: the top of the world, where the last ice is. Downhill from here.
const W = 64, H = 104;
const mid = (y: number) => 32 + Math.sin(y * 0.085) * 7 + Math.sin(y * 0.21 + 1) * 2;
const fall = (y: number) => 12 - y * 0.115;

export function source(): SceneData {
  const b = new SceneBuilder('source', W, H, 6161);
  const half = (y: number) => 8 + Math.sin(y * 0.13 + 2) * 2.5 + (y > 78 ? (y - 78) * 0.45 : 0);
  const lush = (x: number, y: number) => ramp([0x9fd08a, 0x5fb56a, 0x3f9a74, 0xb7c86a], 0.5 + b.n(x, y, 0.1, 7) * 0.9);
  const wet = (x: number, y: number) => y > 14 && Math.abs(x - mid(y)) < 0.9 + y * 0.012;
  const land: LegendFn = (b, x, y) => {
    const d = Math.abs(x - mid(y)) - half(y) - b.n(x, y, 0.16, 3) * 2;
    const top = y < 6 ? (6 - y) * 1.1 : 0;
    const rise = Math.min(8, Math.max(0, d) * 1.15) + top;
    // crags: no two neighbours up there are ever within a step of each other
    const crag = rise > 4 ? ((x + y) & 1) * 1.5 + b.r(x, y, 12) * 0.4 : 0;
    const h = step(fall(y) + rise + crag + (rise ? b.n(x, y, 0.3, 8) * 0.8 : Math.max(-0.2, b.n(x, y, 0.14, 2) * 0.55)) - (wet(x, y) && !rise ? 0.25 : 0));
    const snow = Math.min(1, Math.max(0, (30 - y) / 12 + b.n(x, y, 0.2, 4) * 0.5 + rise * 0.04));
    const col = blend(rise > 0.5 ? ramp([0x6f6b82, 0x8c86a0, 0x57536c], 0.5 + b.n(x, y, 0.15, 5)) : ash(lush(x, y)), rise > 0.5 ? 0xe4ecfb : 0xf4f7ff, snow);
    b.ground(x, y, h, grain(b, x, y, col, 0.03), true, snow > 0.75 && !rise ? Surf.Ice : Surf.Ground);
  };
  b.beyond((b, x, y) => { land(b, x, y); if (y > 24 && b.r(x, y, 3) < 0.08) b.put({ e: '🪾', x, y, ghost: true, size: 1.2 }); });
  paint(b, land);

  // the ice, and whoever she is
  b.glade(32, 11, 5.5, (b, x, y) => b.ground(x, y, 10.75, grain(b, x, y, 0xd8f0ff, 0.03), true, Surf.Ice));
  for (const [x, y, h] of [[27, 8, 4], [29, 7, 5.5], [32, 6, 7], [35, 7, 5], [37, 9, 3.5], [26, 11, 2.4], [38, 12, 2]] as const) b.ground(x, y, 10.75 + h, 0xbfe9fb, false, Surf.Ice);
  someone(b, 32, 9, '👵🏻', 'The last of the ice', async (g, say) => {
    if (g.flag('rained')) return say('Back again? As weather, this time. Most people only manage it the once.');
    if (g.flag('drop')) return say(left(g) === 4 ? 'Go on. It’s all downhill. That’s the only instruction there is.' : 'You’ve started giving it away already. Interesting.');
  }, { fx: 'frost', size: 1.7, glow: 2 });

  // the fawn in the dry bed
  const [fx, fy] = [Math.round(mid(44)) + 3, 44];
  someone(b, fx, fy, '🦌', 'A fawn, lying down', async (g, say, me) => {
    if (!g.flag('drop')) return say('(It lifts its head, and puts it down again.)');
    const i = await g.choose(me, '(It’s lying where the stream used to be. It has been licking the stones.)', ['Give it a mouthful', 'Step around it']);
    if (i === 0) {
      give(g, 'fawn');
      await say('(It drinks, and looks at you, and stands up as if it had only been waiting to be asked.)');
    } else {
      g.set('passed_fawn');
      await say('(It watches you all the way down the hill.)');
    }
  }, { when: (g) => !gave(g, 'fawn'), fx: 'stone', size: 1.2 });
  for (const [dx, dy] of [[-1, 1], [1, -1], [2, 1]]) stand(b, fx + dx, fy + dy, '🪨', { size: 0.6, ghost: true });

  // up on the left there’s a shelf, and something shines
  const ly = 58, lx = Math.round(mid(ly) - half(ly) - 8), fl = fall(ly);
  b.glade(lx, ly, 2.2, (b, x, y) => b.ground(x, y, step(fl + 4.5), grain(b, x, y, 0xe4f2ff, 0.02), true, Surf.Ice));
  for (let x = Math.round(mid(ly) - half(ly)) + 3, i = 0; x > lx + 2; x--, i++) {
    const h = step(Math.min(fl + 4.5, (b.get(Math.round(mid(ly) - half(ly)) + 4, ly)?.h ?? fl) + 0.5 * (i + 1)));
    b.clearAt(x, ly);
    b.ground(x, ly, h, 0xcfe2ff, true, Surf.Veil);
  }
  keep(b, lx, ly, '🧊', { glow: 2 });
  keep(b, Math.round(mid(70)) - 5, 70, '🪈');

  someone(b, Math.round(mid(82)) + 2, 82, '🧓🏽', 'An old carrier', async (g, say, me) => {
    const i = await g.choose(me, 'That’s a drop you’ve got there. I carried one once.', ['Which way is better?', 'Did yours get to the sea?', 'Go on']);
    if (i === 0) return say('Over the ridge it’s all sky, and you can see what you’re leaving. Through the hollow it’s dark, and you can see who came before. They both go down.');
    if (i === 1) return say('Every drop of it. I was very careful. It’s the only thing I’ve ever done that I can’t stop thinking about.');
  });
  // the fork
  const y0 = 94, end = (x: number, y: number, e: string, to: string, name: string, col: number) => {
    b.glade(x, y, 2.6, (b, i, j) => b.ground(i, j, step(fall(y0)), grain(b, i, j, col, 0.03)));
    door(b, x, y + 1, e, to, 'start', name, { landmark: true, size: 2 });
  };
  const m = Math.round(mid(y0));
  end(m - 9, y0, '🕳️', 'hollow', 'Into the hollow', 0x4d4760);
  end(m + 9, y0, '🌬️', 'ridge', 'Over the ridge', 0xdfe6f2);
  stand(b, m, 92, '🪧', { name: 'A signpost', poke: (g) => g.toast('Both arms say “down”.', '🪧') });
  sow(b, ['🌼', '🌱', '🌷', '🌿', '🪻', '☘️'], 0.11, (x, y) => y > 22 && !wet(x, y));
  for (let i = 0; i < 3; i++) b.put({ e: '🐦‍⬛', x: 32, y: 40, ghost: true, size: 0.7, faces: 'left', track: { pts: loopPts(32, 40 + i * 16, 14, 24, 10), speed: 2.4, phase: i / 3, up: 5 } });

  b.spawn('start', 32, 14);
  return b.finish({
    name: 'The Source', tagline: 'downhill from here', bg: 0xcfd8ee, vignette: 'rgba(60, 60, 110, 0.35)', ambient: 0.66,
    look: { sky: [0xffd9c0, 0x9fb4dc], disc: [0.12, 0.6, 0.07, 0.9, 0xfff3d8], stars: 0.15 },
    weather: { n: 46, e: (_x, y, i) => (y < 30 ? '❄️' : i % 4 === 0 ? '🍂' : null), kind: 'fall', size: 0.2, speed: 0.6, wind: 0.9 },
    cam: { yaw: DOWNHILL, dist: 3.5, pitch: -0.08 }, far: 4,
    bloom: { r: 3.6, tile: (x, y) => (y < 20 || Math.abs(x - mid(y)) > half(y) + 2 ? null : waking(lush, wet)(x, y)) },
    onEnter: async (g) => {
      if (g.flag('drop')) return;
      const ice = { e: '👵🏻', name: 'The last of the ice' };
      await g.look(32, 34, { dist: 36, pitch: 0.5, hold: 2.6 });
      g.unlook();
      await g.say(ice, 'There. That’s the last of me that’s any use. Hold your hands like a cup.');
      g.set('drop');
      g.refresh();
      g.celebrate();
      await g.say(ice, 'Take it down to the sea. Wherever you walk it’ll follow you, and the ground will remember what it’s for.');
      await g.say(ice, 'Everybody you meet will be thirsty. I’m not going to tell you what to do about that.');
    },
  });
}
