import { clamp01, grain, keep, loopPts, paint, ramp, SceneBuilder, stand, step, Surf, type G, type LegendFn, type SceneData } from '../art';
import { gave, GIFTS, holding, left, someone } from './kit';

// The Salt Sea: the end of it. Flat as a mirror, and you can see everyone who came with you.
const W = 80, H = 84, SHORE = 52;

export function saltsea(): SceneData {
  const b = new SceneBuilder('saltsea', W, H, 1313);
  const edge = (x: number) => SHORE + Math.sin(x * 0.18) * 2 + b.n(x, 0, 0.1, 2) * 3;
  const land: LegendFn = (b, x, y) => {
    const d = y - edge(x);
    if (d > 0) {
      const deep = clamp01(d / 20);
      return b.ground(x, y, d < 9 ? -0.25 : -0.5, grain(b, x, y, d < 1 ? 0xf6fbff : ramp([0xa8e0e0, 0x5fb8d0, 0x3a86c0, 0x2f5fa0], deep), 0.015), d < 9, Surf.Water);
    }
    if (y < 12 + b.n(x, y, 0.15, 3) * 3) return b.ground(x, y, 0.25, grain(b, x, y, ramp([0xd8b890, 0xb8b070, 0x9fb07a], 0.5 + b.n(x, y, 0.1, 4)), 0.04), true, Surf.Sand);
    b.ground(x, y, 0, grain(b, x, y, ramp([0xf7eef2, 0xfbe4d8, 0xe6e4f4], 0.5 + b.n(x, y, 0.05, 5)), 0.012), true, Surf.Mirror);
  };
  b.beyond(land);
  paint(b, land);
  // salt, in the hexagons it likes to make
  for (let y = 14; y < SHORE - 4; y++) for (let x = 2; x < W - 2; x++) if (b.r(x, y, 6) < 0.016) { const t = b.get(x, y)!; if (t.surf === Surf.Mirror) { b.ground(x, y, step(0.25 + b.r(x, y, 7) * 0.5), 0xffffff, true, Surf.Marble); } }
  keep(b, 66, 34, '🧂');
  for (const [x, y, e] of [[64, 33, '🪨'], [68, 35, '🪨'], [12, 28, '🦩'], [14, 30, '🦩'], [11, 31, '🦩'], [61, 18, '🦀'], [26, 16, '🛶']] as const) stand(b, x, y, e, { size: e === '🦩' ? 1.2 : 0.9, sway: 0.4 });

  // the ones who came before, who can't stop looking at it
  for (const [x, y, e, t] of [[24, 40, '🧍🏽‍♀️', 'I got mine here full. The sea said thank you. That was all. It was very polite.'], [52, 42, '🧍🏿', 'I gave mine to a cat, in the end. One cat. I’d do it again.'], [17, 46, '🧍🏻‍♂️', 'I’m still deciding. I’ve been here since before the harbour.']] as const)
    someone(b, x, y, e, 'Somebody who carried one', [t], { fx: 'ghost' });
  // and the ones who came with you
  someone(b, 35, 47, '🦌', 'The fawn', ['(She’s got taller. She walks into the shallows and looks back to see if you’re coming.)'], { when: (g) => gave(g, 'fawn') });
  someone(b, 45, 47, '🦅', 'The eagle', ['All three hatched. The small one bites.'], { when: (g) => gave(g, 'eagle'), size: 1.4 });
  someone(b, 33, 49, '🦎', 'The newt', ['Is this it? It’s SO BIG. Is it all one puddle?'], { when: (g) => gave(g, 'newt') });
  someone(b, 47, 49, '🌳', 'A very young tree', ['She sent me on ahead. I’m to tell her what it’s like.'], { when: (g) => gave(g, 'root'), size: 1.5 });

  someone(b, 40, 58, '🌊', 'The sea', async (g) => ending(g), { size: 2.6, sway: 1.4 });
  b.put({ e: '🐋', x: 40, y: 72, ghost: true, size: 3.4, faces: 'left', track: { pts: loopPts(40, 76, 18, 30, 7), speed: 1.2, sea: -1 } });
  for (let i = 0; i < 6; i++) b.put({ e: '🕊️', x: 40, y: 50, ghost: true, size: 0.7, faces: 'left', track: { pts: loopPts(40, 52, 14 + i * 3, 30, 9), speed: 2.2, phase: i / 6, sea: 5 + (i % 3) } });

  b.spawn('start', 40, 7);
  return b.finish({
    name: 'The Salt Sea', tagline: 'where it gets wide', bg: 0xffe0cc, vignette: 'rgba(255, 190, 160, 0.3)', ambient: 0.72,
    look: (g) => (g.flag('done') === true && left(g) === 0 ? { sky: [0x8fa4c8, 0xd8dcec], disc: [0.02, 0.45, 0.14, 0.4, 0xfff2d8] } : { sky: [0xffd0a8, 0xf2b8c8], disc: [0.02, 0.42, 0.16, 1, 0xfff6dc] }),
    weather: { n: 70, e: (_x, _y, i) => (raining.now ? '💧' : i % 6 === 0 ? '✨' : null), kind: 'fall', size: 0.18, speed: 2, wind: 0.4 },
    cam: { yaw: Math.PI, dist: 7, pitch: -0.2 }, far: 9, wild: 12,
    // whoever came with you has run on ahead to look
    onEnter: (g) => { g.follow(null); raining.now = g.flag('done') && left(g) === 0; if (!g.flag('at_sea')) { g.set('at_sea'); g.toast(holding(g), '💧'); } },
  });
}
const raining = { now: false };

async function ending(g: G) {
  const sea = { e: '🌊', name: 'The sea' };
  if (!g.flag('done')) {
    const n = left(g), given = GIFTS.filter((x) => gave(g, x)).length;
    const i = await g.choose(sea, n === 0 ? 'You’ve nothing in your hands.' : 'You’ve brought something.', [n === 0 ? 'Show your hands anyway' : 'Open your hands', 'Not yet']);
    if (i) return;
    g.set('done');
    if (n === 4) {
      await g.say(sea, 'All of it. Every drop. You must have been very careful.');
      await g.say(sea, 'Thank you. I’ll put it with the rest.');
      await g.look(40, 64, { dist: 40, hold: 3 });
      await g.say(null, 'It goes in without a sound. You look for the place where it went, and there isn’t one.');
      await g.say(null, 'Behind you the river runs all the way down from the mountain, clear and cold, past everyone who asked.');
      g.unlook();
      g.title('What the River Carries', 'It arrived.');
    } else if (n === 0) {
      await g.say(sea, 'Ah. One of those.');
      await g.say(sea, 'Do you know, in all this time they’ve been bringing me water, and I’ve never once been thirsty?');
      raining.now = true;
      g.refresh();
      for (let k = 0; k < 8; k++) g.after(k * 0.35, () => g.ripple(34 + Math.random() * 12, 46 + Math.random() * 10, 0.3));
      await g.look(40, 44, { dist: 42, hold: 3.4 });
      await g.say(null, 'It starts to rain. Not much. It’s coming from inland: from a puddle, and a nest, and nine hundred years of leaves, all breathing out.');
      await g.say(null, 'You stand there with your hands open and they fill up.');
      g.unlook();
      g.title('What the River Carries', 'More than you were given.');
    } else {
      await g.say(sea, n === 1 ? 'Hardly a mouthful. It’s come a long way round, hasn’t it?' : 'Some of it. Good. I was hoping you’d stop on the way.');
      await g.look(40, 60, { dist: 40, hold: 3 });
      await g.say(null, `It goes in. Behind you there’s a river, and ${given === 1 ? 'somebody is drinking from it' : 'they’re drinking from it, all the ones you stopped for'}.`);
      await g.say(null, 'You think about the ones you didn’t. You’ll probably always think about them. That’s part of what it carries.');
      g.unlook();
      g.title('What the River Carries', 'Enough, both ways.');
    }
    return;
  }
  const i = await g.choose(sea, 'It all goes up again, you know. It comes down on the mountain, and somebody holds out their hands.', ['Go back up, as rain', 'Stay a while']);
  if (i) return;
  // once more from the top: the choices are open again, and the valley is still in flower
  for (const k of [...GIFTS.map((x) => 'gave_' + x), 'drop', 'done', 'met_root', 'passed_fawn', 'lied', 'at_sea', 'ran']) g.set(k, false);
  g.setNum('given', 0);
  g.setNum('rootgave', 0);
  g.set('rained');
  raining.now = false;
  g.follow(null);
  g.travel('source', 'start');
}
