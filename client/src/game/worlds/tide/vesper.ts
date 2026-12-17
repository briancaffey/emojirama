import { blend, clamp01, door, grain, inlay, keep, loopPts, paint, polar, ramp, SceneBuilder, stand, step, Surf, TAU, type LegendFn, type SceneData } from '../art';
import { air, echo, ended, house, known, lampPost, light, line, lit, person, remembered, unlit, veiled } from './kit';

// Vesper: a harbour town on an island you can walk round in a minute, with a
// lighthouse it doesn't like to talk about.
const W = 80, H = 88, CX = 39, CY = 44;

export function vesper(): SceneData {
  const b = new SceneBuilder('vesper', W, H, 1105);
  const hump = (x: number, y: number) => 3.6 * Math.exp(-((x - 21) ** 2 + (y - 31) ** 2) / 90);
  const isles: [number, number, number][] = [[39, 8, 4.6], [13, 65, 2.7], [69, 66, 2.9]];
  const land: LegendFn = (b, x, y) => {
    const { r, a } = polar(x, y, CX, CY);
    let d = 22.5 + Math.sin(a * TAU * 3 + 1) * 1.8 + b.n(x, y, 0.12, 1) * 3 - r;
    for (const [ix, iy, ir] of isles) d = Math.max(d, ir - Math.hypot(x - ix, y - iy) + b.n(x, y, 0.4, 2) * 0.5);
    if (d < 0) {
      // you can wade until you can't
      const deep = clamp01(-d / 12);
      return b.ground(x, y, d > -2.6 ? -0.35 : -0.6, grain(b, x, y, ramp([0x4f9ab0, 0x2a6a90, 0x1d4a78, 0x173763], deep), 0.02), d > -2.6, Surf.Water);
    }
    const h = step(Math.min(1.25, 0.05 + d * 0.15) + hump(x, y) * clamp01(d / 5));
    const sand = clamp01((4 - d) / 2.5), heath = clamp01(hump(x, y) / 2.2);
    const turf = blend(ramp([0x3f7d68, 0x4d8f6a, 0x6b9f6c], 0.5 + b.n(x, y, 0.12, 9)), ramp([0x7d6aa0, 0x9a78b0, 0x6f6a9c], 0.5 + b.n(x, y, 0.3, 4)), heath);
    b.ground(x, y, h, grain(b, x, y, blend(turf, 0xcdb38c, sand), 0.03), true, sand > 0.5 ? Surf.Sand : Surf.Meadow);
    if (sand < 0.2 && b.r(x, y, 3) < 0.07) b.put({ e: heath > 0.5 ? '🪻' : ['🌾', '🌿', '🍃'][Math.floor(b.r(x, y, 4) * 3)], x, y, ghost: true, size: 0.55, sway: 1.4 });
  };
  b.beyond(land);
  paint(b, land);

  const cob: LegendFn = (b, x, y) => { const t = b.get(x, y); if (t) b.ground(x, y, Math.max(0.25, t.h), grain(b, x, y, (x * 2 + y) % 3 ? 0x8f8a99 : 0x7c7890, 0.05)); };
  const plank: LegendFn = (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, y & 1 ? 0x8a6850 : 0x7a5a46, 0.05));
  // streets
  b.carve([[38, 64], [38, 48]], cob, 3);
  b.carve([[43, 44], [54, 44]], cob, 2);
  b.carve([[34, 43], [26, 43], [26, 36], [23, 36], [23, 33]], cob, 2);
  b.carve([[39, 39], [39, 22]], cob, 1);
  // the square, with a compass let into it
  b.glade(39, 43.5, 6, (b, x, y) => {
    const { r, a } = polar(x, y, 39, 43.5);
    const star = Math.cos(a * TAU * 4) * 2.4 + 2.6 > r * 1.05;
    b.ground(x, y, 1.25, grain(b, x, y, star ? 0xe0b65c : r > 5.2 ? 0x5e5a78 : 0xb9b2c4, 0.03), true, star ? Surf.Mosaic : Surf.Ground);
  });
  // the quay
  b.carve([[37, 64], [37, 76]], plank, 4);
  for (const [x, y] of [[36, 67], [41, 70], [36, 73], [41, 76]]) { b.ground(x, y, 0.75, 0x5d4436, false); lampPost(b, x, y, 6); }
  for (const [x, y] of [[34, 48], [44, 48], [34, 39], [44, 39], [52, 42], [27, 41]]) lampPost(b, x, y, 5.5);

  // the clock that has never struck eleven
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    b.ground(38 + i, 34 + j, 6.5, 0xa79fb5, false, Surf.Marble);
    b.get(38 + i, 34 + j)!.glyph = { side: ['☉', '☽', '♄', '♆', ' ', ' '], glow: 0.35 };
  }
  stand(b, 39, 36, '🕛', { size: 2.5, off: [0, 0.1, 0], tall: true, name: 'The town clock', look: (g) => (lit(g) ? '🕚' : '🕛'), poke: (g, p) => { g.note(lit(g) ? -3 : -5, 'bell'); g.ripple(p.x, p.y, 0.4); g.toast(lit(g) ? 'Eleven, exactly. It can’t get any further.' : 'It goes from ten fifty-nine to midnight. You can hear it step over something.'); } });
  keep(b, 41, 38, '⌚', { when: lit, fx: 'memory', glow: 2 });

  // houses that lean in to listen
  const walls = [0xd8c9b4, 0xc9a98a, 0xb7bcc9, 0xd9b7a0, 0xa9b8b0], roofs = [0x8c3f46, 0x4a5578, 0x6d4a5c, 0x9a5638];
  const plots: [number, number, number, number, number][] = [[30, 47, 3, 3, 2.5], [30, 52, 3, 4, 3], [33, 57, 3, 3, 2], [43, 50, 4, 3, 2.75], [43, 55, 3, 4, 2.25], [47, 47, 3, 2, 2], [46, 38, 4, 3, 3], [31, 37, 2, 3, 2.75], [46, 33, 3, 3, 2.25], [33, 31, 3, 3, 2]];
  plots.forEach(([x, y, w, d, h], i) => house(b, x, y, w, d, h, walls[i % 5], roofs[i % 4]));

  // gardens, gone a little wild
  for (const [x, y, e, s] of [[28, 50, '🌳', 1.7], [37, 60, '🌲', 1.5], [48, 51, '🌳', 1.8], [50, 35, '🌲', 1.7], [51, 48, '🌲', 1.4], [29, 34, '🌳', 1.6], [43, 27, '🌲', 1.5], [35, 27, '🌲', 1.8], [26, 48, '🌲', 1.5], [48, 57, '🌲', 1.6], [42, 60, '🪵', 0.9], [47, 43, '🪴', 0.9], [29, 57, '🛶', 1.2], [34, 35, '🪴', 0.9], [51, 40, '🛢️', 0.9]] as const) if (b.get(x, y)?.walk && !b.solidAt(x, y)) stand(b, x, y, e, { size: s, sway: 0.6 });

  // the archive, the glasshouse, and the light
  for (let y = 38; y <= 49; y++) for (let x = 56; x <= 61; x++) {
    b.clearAt(x, y);
    b.ground(x, y, 4.75 - Math.abs(y - 43.5) * 0.12, grain(b, x, y, 0xc8bda8, 0.03), false, Surf.Marble);
    b.get(x, y)!.glyph = { side: ['𓁹', '𓂀', '𓆣', '𓇳', '𓈖', '𓉐', '𓊝', '𓋹', '𓃭', '𓅓'], glow: 0.45 };
  }
  for (const y of [43, 44, 45]) b.ground(55, y, 1.25, 0xb9b2c4);
  door(b, 55, 44, '🏛️', 'archive', 'start', 'The Archive', { size: 1.7, landmark: true });
  for (let y = 25; y <= 28; y++) for (let x = 19; x <= 24; x++) { const t = b.get(x, y)!; b.clearAt(x, y); b.ground(x, y, t.h + (y === 25 ? 2.8 : 2.1), 0xbfe3e0, false, Surf.Ice); }
  door(b, 22, 29, '🪴', 'glasshouse', 'start', 'The glasshouse', { landmark: true });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { b.clearAt(38 + i, 5 + j); b.ground(38 + i, 5 + j, i === 1 && j === 1 ? 10.5 : 9.5, 0xf0e9e0, false); }
  stand(b, 39, 6, '🗼', { size: 0.01, ghost: true, when: () => false });
  stand(b, 39, 7, '💡', { size: 2.2, off: [0, 0.2, -1], tall: true, name: 'The light', look: (g) => (g.flag('relit') || g.flag('shared') ? '🌟' : '🪔'), fx: (g) => (g.flag('relit') || g.flag('shared') ? 'gold' : 'stone') });
  stand(b, 39, 8, '🚪', { size: 1.5, name: 'The lighthouse', portal: { to: 'light', spawn: 'start' }, landmark: true });
  for (const y of [11, 12, 13, 14, 20, 21, 22]) b.ground(39, y, 0, grain(b, 39, y, 0x8c8794, 0.05));
  remembered(b, line(39, 13, 39, 23), 0);

  // the steps that go down
  stand(b, 13, 65, '🪜', { size: 1.5, name: 'Steps, going down', portal: { to: 'drowned', spawn: 'start' }, landmark: true });
  remembered(b, line(24, 58, 14, 64), 0);
  // and somewhere else, across the water
  veiled(b, line(59, 60, 67, 65), 0);
  keep(b, 70, 66, '🛎️', { glow: 3.2 });
  stand(b, 68, 68, '🪨', { size: 0.8 });

  // ---- here and now
  person(b, 41, 66, '🧔', 'Tobias, ferryman', async (g, say) => {
    if (g.flag('snuffed')) return say('Good quiet night. You looking for a crossing? Funny, I’d swear I’d brought you over once already.');
    if (ended(g)) return say('I had a sister on the Halcyon. Thirty years I’ve been rowing people over this water and I never knew why I always went slow.');
    if (!g.flag('met_tobias')) {
      g.set('met_tobias');
      await say('Mind the step. That’s Vesper. Nice place. Goes to bed early.');
      await say('You’ll hear the clock do a funny thing near midnight. Skips a bit. Everyone’s used to it.');
      return say('That’s an old lantern you’ve got. Where’d you come by it?');
    }
    const i = await g.choose({ e: '🧔', name: 'Tobias, ferryman' }, 'Something on your mind?', ['What’s in the missing hour?', 'Why is the lighthouse dark?', 'Nothing']);
    if (i === 0) return say('If I knew that it wouldn’t be missing. Try lighting that thing in the square. I’ve seen the cat look at people who aren’t there.');
    if (i === 1) return say('Nobody keeps it. Causeway’s down, middle of it anyway. Was a woman had the job once. Grows roses now. Badly.');
    return say('Right you are.');
  });
  person(b, 35, 45, '🧹', 'Marguerite', ['You’ll want to be indoors by eleven. Not that there is one.', 'There’s a stone by the north street with nothing carved on it. We put flowers there. I couldn’t tell you who for.', 'My mother used to set one place too many at supper. She’d look at it and say, well, somebody’ll be late.'], { when: (g) => unlit(g) && !ended(g) });
  person(b, 33, 66, '👦', 'A boy, fishing', ['I can see a bell out there. South-east, on the little rock. There’s no way over, though.', 'Well. There’s no way over you can SEE.'], { when: (g) => !ended(g), size: 0.85 });
  person(b, 37, 47, '🐈‍⬛', 'Cat', async (g, say) => say(lit(g) ? '(She is washing, next to somebody’s feet. They bend down to stroke her. Thirty years too late, she purrs.)' : '(She is staring very hard at an empty piece of pavement.)'), { size: 0.75 });
  person(b, 42, 30, '🪦', 'A stone', async (g, say) => {
    if (g.flag('snuffed')) return say('Smooth. Somebody has left flowers.');
    if (ended(g)) return say('Thirty-one names, freshly cut. The flowers are for all of them now.');
    await say(lit(g) ? 'In this light you can see where names were cut, and then filled, and then sanded flat. Thirty-one of them.' : 'A handsome stone with nothing on it. Somebody has left flowers.');
    if (lit(g)) g.set('stone');
  }, { size: 1.3 });
  for (const [x, y, e] of [[41, 30, '💐'], [43, 31, '🌹'], [41, 31, '🕯️']] as const) stand(b, x, y, e, { ghost: true, size: 0.6, ...(e === '🕯️' ? { glow: 2 } : {}) });

  // ---- eleven o’clock, thirty years ago
  echo(b, 38, 72, '👩🏻', 'Somebody’s wife', ['There. No, there. You see her lamps? That’s the Halcyon. That’s him home.', 'Why’s she standing in so close? She can see the light as well as we can.'], {});
  echo(b, 40, 73, '👴🏽', 'Harbourmaster', ['Where’s the light.', 'WHERE is the LIGHT?'], {});
  echo(b, 39, 69, '👧🏼', 'A girl in her nightdress', ['Tobias says I can ring the bell when Papa’s ship comes in.', 'I can’t find the bell. Somebody’s tied a cloth round it.'], { size: 0.8 });
  echo(b, 42, 45, '🤵', 'The Mayor', async (_g, say) => {
    await say('This is later. I think it’s later. It keeps being this hour.');
    await say('We can’t live with it. Look at them. So I’ve written a letter. To the sea.');
    await say('We ask it to take the hour. Only the hour. A thing like that can’t have much in it.');
  });
  echo(b, 36, 41, '🧍', 'Someone with their back to you', ['…thirty-one…', '…and she left it. She took the flame out of the lamp and she LEFT it…'], {});
  echo(b, 39, 24, '🏃‍♀️', 'Someone running', ['Out of the way. Out of the WAY. There’s a child in the water.'], { faces: 'left' });

  // ---- afterwards
  for (const [x, y, e, t] of [[38, 69, '👩🏽', 'I remembered his laugh. I was buttering bread and I remembered all of it.'], [35, 45, '👩🏼', 'So that’s who the extra place was for.'], [42, 47, '👴🏽', 'I said the light was out. I said it out loud and everyone looked at me, and then it was midnight. Thirty years, I thought I was mad.']] as const)
    person(b, x, y, e, 'Someone from the town', [t], { when: (g) => ended(g) && !g.flag('snuffed') });

  stand(b, 43, 73, '⛵', { size: 1.9, name: 'The ferry', bob: 0.6, landmark: true, poke: (g, p) => { g.note(1, 'bell'); g.ripple(p.x, p.y, 0.3); } });
  b.put({ e: '⛵', x: 12, y: 40, ghost: true, size: 1.2, faces: 'left', track: { pts: loopPts(CX, CY, 33, 40), speed: 0.8, sea: -0.5 } });
  for (let i = 0; i < 4; i++) b.put({ e: '🐟', x: 39, y: 80, ghost: true, size: 0.55, faces: 'left', fx: 'spirit', track: { pts: loopPts(CX, CY, 28 + i, 40), speed: 1.1 + i * 0.2, phase: i / 4, sea: -0.5 } });
  inlay(b, 39, 49.5, '⚓', 1.1);
  for (const [x, y, e] of [[31, 70, '🌊'], [47, 72, '🌊'], [55, 69, '🌊']] as const) stand(b, x, y, e, { ghost: true, size: 0.7, sway: 1 });

  b.spawn('start', 38, 74);
  b.spawn('fromArchive', 53, 44);
  b.spawn('fromGlasshouse', 23, 32);
  b.spawn('fromDrowned', 13, 63);
  b.spawn('fromLight', 39, 10);
  return b.finish({
    name: 'Vesper', tagline: 'a harbour that goes to bed early', bg: 0x24386b, vignette: 'rgba(8, 12, 44, 0.55)', ambient: 0.6,
    look: light(
      { sky: [0xe39a86, 0x27406f], dark: 0.36, lamp: 4.2, stars: 0.5, tint: 0xe8def4, disc: [0.62, 0.78, 0.07, 0.8, 0xffe7c4] },
      { sky: [0x3a4468, 0x0d1633], dark: 0.82, lamp: 7, stars: 0.1, tint: 0xd8d4f0, disc: [0.62, 0.78, 0.07, 0.12, 0xb8c8ff], lampColor: 0xffb060 },
      { sky: [0xffd6a0, 0x7fb6d6], dark: 0.05, lamp: 4, stars: 0, disc: [0.2, 0.45, 0.1, 1, 0xfff0c8] },
    ),
    weather: { n: 80, e: (_x, _y, i) => (air.storm ? (i % 5 ? '💧' : '🌫️') : i % 11 === 0 ? '✨' : null), kind: 'fall', size: 0.2, speed: 5, wind: 2 },
    cam: { dist: 3, pitch: -0.05 }, far: 4,
    onEnter: async (g) => {
      if (g.flag('snuffed') && !g.flag('seen_dark')) {
        g.set('seen_dark');
        await g.look(39, 43, { dist: 30, hold: 2.4 });
        await g.say(null, 'The clock goes from ten fifty-nine to midnight. Somewhere, someone sets out one place too many.');
        await g.say(null, 'You had something in your hand a moment ago. You look at it. It’s only a hand.');
        g.unlook();
        return g.title('The Drowned Hour', 'It sleeps. So does she.');
      }
      if (ended(g) && !g.flag('snuffed') && !g.flag('seen_light')) {
        g.set('seen_light');
        await g.look(39, 8, { dist: 34, up: 4, hold: 2.6 });
        g.firework(39, 12);
        await g.say(null, 'The light goes round. It crosses the quay, and the square, and the stone, and every window in Vesper, and nobody looks away.');
        await g.say(null, g.flag('shared') ? 'They read the names together, all thirty-one. Then a woman you have never met reads a thirty-second, and it’s yours.' : 'For the first time in thirty years the clock strikes eleven. It takes a long time. They let it.');
        g.unlook();
        return g.title('The Drowned Hour', g.flag('shared') ? 'A flame isn’t smaller for being shared.' : 'Sixty minutes, returned.');
      }
      if (g.flag('arrived')) return;
      g.set('arrived');
      await g.look(39, 10, { dist: 38, up: 3, hold: 2.8 });
      await g.look(39, 37, { dist: 24, up: 3, hold: 1.8 });
      g.unlook();
      await g.say(null, 'You have carried a lantern for as long as you can remember. You don’t know who gave it to you.');
      await g.say(null, 'Tonight, for the first time, it’s pulling. Light it and see.');
    },
    onStep: (g) => { if (known(g) >= 3 && !g.flag('think_ines')) { g.set('think_ines'); g.toast('You keep thinking about the woman in the glasshouse.', '🥀'); } },
  });
}
