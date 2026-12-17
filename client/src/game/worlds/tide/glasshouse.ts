import { door, grain, keep, paint, ramp, SceneBuilder, stand, Surf, type LegendFn, type SceneData } from '../art';
import { echo, ended, known, LAMP, light, lit, person, unlit } from './kit';

// The glasshouse: one long room, seen twice. Where a wall has fallen since, the
// way is open now; where a door has been bricked up since, it was open then.
const W = 46, H = 72, X0 = 15, X1 = 29, Y0 = 10, Y1 = 62;

export function glasshouse(): SceneData {
  const b = new SceneBuilder('glasshouse', W, H, 2210);
  const heath: LegendFn = (b, x, y) => {
    b.ground(x, y, 0.25 + Math.round(b.n(x, y, 0.12, 2) * 3) * 0.25, grain(b, x, y, ramp([0x5b4f86, 0x7d6aa0, 0x4c6a78], 0.5 + b.n(x, y, 0.1, 5)), 0.03), false, Surf.Meadow);
    if (b.r(x, y, 7) < 0.12) b.put({ e: '🪻', x, y, ghost: true, size: 0.6, sway: 1.2 });
  };
  b.beyond(heath);
  paint(b, heath);
  // tiled floor, cracked, with a channel of still water down the middle
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
    const bed = x < X0 + 3 || x > X1 - 3, cx = Math.abs(x - 22);
    b.clearAt(x, y);
    b.ground(x, y, bed ? 0.5 : 0.25, grain(b, x, y, bed ? 0x4a3a3c : cx === 3 ? 0x8fb0a8 : (x + y) & 1 ? 0xcfd6cc : 0xb7c4be, 0.04), true, bed ? Surf.Ground : Surf.Marble);
    if (cx === 0 && y % 12 > 2 && y % 12 < 10) b.ground(x, y, 0.1, 0x9fc6c8, true, Surf.Mirror);
  }
  // iron and glass
  const glass = (x: number, y: number, h: number) => { b.clearAt(x, y); b.ground(x, y, h, grain(b, x, y, 0xbfe3e0, 0.03), false, Surf.Ice); };
  for (let y = Y0; y <= Y1; y++) for (const x of [X0 - 1, X1 + 1]) glass(x, y, y % 4 === 0 ? 3.6 : y % 4 === 2 ? 2.2 : 1.6);
  for (let x = X0 - 1; x <= X1 + 1; x++) { glass(x, Y0 - 1, 4.5 - Math.abs(x - 22) * 0.18); if (Math.abs(x - 22) > 1) glass(x, Y1 + 1, 0.9); }
  const cross = (y: number) => { for (let x = X0; x <= X1; x++) glass(x, y, 1.9 + (Math.abs(x - 22) < 5 ? 0.5 : 0)); };
  /** A doorway that was open then and is bricked up now. */
  const was = (x: number, y: number) => { for (const i of [0, 1]) { b.ground(x + i, y, 1.7, grain(b, x + i, y, 0x8a5a4c, 0.08), false); b.lift(x + i, y, LAMP, 0.25, { color: 0xffc98a, walk: true, surf: Surf.Memory }); } };
  /** A pane that was whole then and is broken now. */
  const broke = (x: number, y: number) => { for (const i of [0, 1]) { b.ground(x + i, y, 0.25, 0x9fb5b0); b.lift(x + i, y, LAMP, 2.2, { color: 0xffdcb0, walk: false, surf: Surf.Memory }); if (i) b.put({ e: '💎', x: x + i, y, ghost: true, size: 0.3, when: unlit }); } };
  cross(49); was(18, 49);
  cross(37); broke(25, 37);
  cross(25); was(17, 25);

  // the beds
  const then = ['🌺', '🌹', '🌿', '🌴', '🪷', '🌸', '🌻', '🌳'], now = ['🥀', '🪾', '🍂', '🥀', '🍂', '🥀'];
  for (let y = Y0 + 1; y < Y1; y++) for (const x of [X0, X0 + 1, X0 + 2, X1 - 2, X1 - 1, X1]) {
    if (y === 49 || y === 37 || y === 25 || b.r(x, y, 1) > 0.5) continue;
    if ((y > 46 && y < 52 && x < 20) || (y > 34 && y < 40 && x > 24) || (y > 22 && y < 28 && x < 20)) continue;
    if (x === X1 && y > 29 && y < 34) continue;
    const n = now[Math.floor(b.r(x, y, 2) * now.length)], t = then[Math.floor(b.r(x, y, 3) * then.length)];
    b.put({ e: n, x, y, size: 0.8 + b.r(x, y, 4) * 0.7, ghost: x !== X0 && x !== X1, sway: 0.8, look: (g) => (lit(g) && !g.flag('snuffed') ? t : n), fx: (g) => (lit(g) ? 'plain' : 'stone'), poke: (g, p) => { g.note((x + y) % 7, lit(g) ? 'bell' : 'pluck'); g.burst(p.x, p.y, lit(g) ? [t, '✨'] : ['🍂'], 7); } });
  }
  for (const [x, y] of [[19, 56], [25, 56], [19, 43], [25, 43], [19, 31], [25, 31], [19, 18], [25, 18]]) stand(b, x, y, '🕯️', { size: 0.7, glow: 3.6, when: lit, fx: 'memory' });

  keep(b, 22, 13, '🧤', { when: lit, fx: 'memory', glow: 2.5 });
  stand(b, 22, 12, '🪑', { size: 1.1 });
  echo(b, 24, 16, '👩‍🦱', 'Ines, keeper of the light', ['The moonflowers open at eleven. I come up to see them and I’m back at the lamp by quarter past. Every night for nine years. It has never mattered.', 'Did you hear that? Down by the water. That sounded like a child.']);

  // a pane is out on the far side, and there’s a garden nobody has mentioned
  for (const y of [31, 32]) { b.ground(X1 + 1, y, 0.5, 0x7d8f88); }
  for (let y = 27; y <= 37; y++) for (let x = X1 + 2; x <= X1 + 8; x++) if (Math.hypot(x - 34.5, (y - 32) * 0.9) < 4.4) { b.clearAt(x, y); b.ground(x, y, 0.5, grain(b, x, y, 0x5d9a72, 0.05), true, Surf.Meadow); }
  for (const [x, y] of [[33, 29], [37, 31], [36, 35], [34, 34]]) stand(b, x, y, '🌼', { ghost: true, size: 0.6, sway: 1 });
  person(b, 35, 32, '🚪', 'A door, leaning on a tree', async (g, say) => {
    g.set('marks');
    await say('There are pencil marks up the edge of it. A height, and a date. A height, and a date.');
    await say('It’s the same hand each time, for six years. The first one says “found, 11.40”. The last says “sent to the mainland, where nobody will ask”.');
  }, { size: 1.5 });

  person(b, 22, 56, '👵', 'The gardener', async (g, say, me) => {
    if (g.flag('snuffed')) return say('I slept. Isn’t that funny? I slept right through. Have a rose, they’re doing well this year.');
    if (ended(g)) return say(g.flag('shared') ? 'You kept a bit of it lit. Good. I’d hate to think I carried you all that way to leave you in the dark.' : 'They know what I did, now. Both halves. I’d rather be hated for all of it than liked for none.');
    if (g.flag('ines')) return say('The lamp’s at the top. It was only ever waiting for somebody to bring it back. What you do there is yours to choose, love. I chose once already.');
    if (!g.flag('met_ines')) {
      g.set('met_ines');
      await say('Mind the glass. I keep meaning to see to it. Nothing takes, in here. I water them and they look at me.');
      return say('Where did you get that?  …No. Put it away, please. It’s late.');
    }
    if (known(g) < 3) return say(['Ask me something I can answer.', 'You’ve got somebody’s chin. I can’t think whose.'][g.steps() % 2]);
    const can = g.has('🪆');
    const i = await g.choose(me, 'You’ve been in all the places I don’t go.', ['You were the keeper.', can ? 'Show her the nesting doll' : 'Say nothing', 'Not yet']);
    if (i === 0) {
      await say('I was. There were two things in the water that night, and I could only see to one of them.');
      return say(can ? 'One was a ship. You’re holding the other, I think. May I see?' : 'One was a ship. I won’t tell you what the other was. You’d only feel you had to thank me.');
    }
    if (i === 1 && can) {
      await say('Oh.');
      await say('There was a little one that went inside. You had it in your fist. You wouldn’t let go of it even to be dried.');
      await say('You can’t see a child in black water without a light. So I took the light. I thought: ten minutes. The ship’s an hour off. It wasn’t an hour off.');
      await say('Thirty-one. I’ve never been able to make it come out to a number I could live with. But it would have been thirty-two.');
      g.set('ines');
      g.ripple(22, 56, 0.6);
      return say('When they asked the sea to take the hour, I gave you the flame and put you on the morning boat. I thought somebody should have it.');
    }
    if (i === 1) return say('That’s all right. It’s a good room for that.');
  });

  door(b, 22, Y1 + 1, '🚪', 'vesper', 'fromGlasshouse', 'Out, to the hill', { size: 1.5, landmark: true });
  for (const x of [21, 23]) b.ground(x, Y1 + 1, 0.25, 0xb7c4be);
  b.spawn('start', 22, Y1 - 1);
  return b.finish({
    name: 'The Glasshouse', tagline: 'nothing takes, in here', bg: 0x2a3560, vignette: 'rgba(10, 14, 40, 0.5)', ambient: 0.62,
    look: light(
      { sky: [0x9a86b4, 0x2b3a66], dark: 0.3, lamp: 4.5, stars: 0.7, tint: 0xe4e6f4 },
      { sky: [0x3d3a66, 0x120f2e], dark: 0.68, lamp: 7, stars: 0.2, tint: 0xfff0dc, lampColor: 0xffb868 },
      { sky: [0xffdcb0, 0x8fb8c8], dark: 0, stars: 0 },
    ),
    weather: { n: 34, e: (_x, _y, i) => (i % 3 ? '✨' : '🫧'), kind: 'float', size: 0.16 },
    cam: { dist: -1, pitch: 0.04 },
  });
}
