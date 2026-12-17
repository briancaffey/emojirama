import { blend, clamp01, door, grain, keep, loopPts, paint, ramp, SceneBuilder, says, stand, step, Surf, type G, type LegendFn, type SceneData } from '../art';
import { clock, let_, loose, MOMENTS, type Moment } from './kit';

// The wood. The whole of it is one held breath: gold until you let something go, and then green from there outward.
const W = 64, H = 70, HX = 32, HY = 26;
const GOLD = [0xc98a34, 0xe0a548, 0xf0c474, 0xd8973c], GREEN = [0x4f9e58, 0x6cb860, 0x93cc6c, 0x5aa862];
const RESIN = 0xd98e26;
const IDA = { e: '👵', name: 'Ida' };
const stream = (x: number) => 54 + Math.sin(x * 0.17) * 2.2;

export function wood(): SceneData {
  const b = new SceneBuilder('wood', W, H, 1604);
  const near = (x: number, y: number) => MOMENTS.map((m) => ({ m, d: Math.hypot(m.x - x, m.y - y) })).sort((p, q) => p.d - q.d)[0];
  const wakes = (x: number, y: number) => { const n = near(x, y); return n.d < 9 + b.n(x, y, 0.2, 4) * 3 ? 'let_' + n.m.id : 'done'; };
  const green = (x: number, y: number) => grain(b, x, y, ramp(GREEN, 0.5 + b.n(x, y, 0.12, 6)), 0.05);
  const roll = (x: number, y: number) => step(0.25 + b.n(x, y, 0.07, 2) * 0.9);
  const land: LegendFn = (b, x, y) => {
    const d = Math.abs(y - stream(x));
    if (d < 1.7) return b.ground(x, y, -0.25, grain(b, x, y, 0xa8dcec, 0.03), true, Surf.Ice);
    b.ground(x, y, d < 2.8 ? 0 : roll(x, y), grain(b, x, y, ramp(GOLD, 0.5 + b.n(x, y, 0.11, 3)), 0.05));
    if (b.r(x, y, 8) < (Math.min(x, y, W - 1 - x, H - 1 - y) < 5 ? 0.4 : 0.07) && d > 3) {
      const f = wakes(x, y), gold = b.r(x, y, 9) < 0.5 ? '🍁' : '🍂';
      b.put(b.r(x, y, 10) < 0.75 ? { e: '🌳', x, y, size: 1.7 + b.r(x, y, 11) * 1.3, sway: 0.3, tall: true, fx: (g) => (g.flag(f) ? 'plain' : 'gold') } : { e: gold, x, y, ghost: true, size: 0.6, look: (g) => (g.flag(f) ? '🌱' : gold) });
    } else if (b.r(x, y, 12) < 0.06 && d > 2) {
      const f = wakes(x, y);
      b.put({ e: '🌾', x, y, ghost: true, size: 0.7, sway: 1, look: (g) => (g.flag(f) ? '🌼' : '🌾') });
    }
  };
  b.beyond(land);
  paint(b, land);

  // the paths she walks. They all come back to the same place.
  const path: LegendFn = (b, x, y) => { if (Math.abs(y - stream(x)) > 1.7) b.ground(x, y, Math.max(0, Math.min(0.5, roll(x, y))), grain(b, x, y, 0xf2dcae, 0.04), true, Surf.Sand); else b.clearAt(x, y); };
  b.carve([[32, 64], [32, 40]], path, 2);
  for (const pts of [[[33, 44], [47, 44], [47, 48]], [[32, 46], [17, 46], [17, 47]], [[34, 40], [42, 40], [51, 40], [51, 34]], [[30, 39], [22, 39], [13, 39], [13, 33]], [[51, 33], [56, 33], [56, 18], [46, 18]], [[13, 33], [20, 33], [20, 17], [44, 17]]] as [number, number][][]) b.carve(pts, path);
  b.glade(32, 38, 4.4, path);

  // him
  for (let y = HY - 8; y <= HY + 8; y++) for (let x = HX - 8; x <= HX + 8; x++) {
    const d = Math.hypot(x - HX, y - HY) + b.r(x, y, 14) * 0.7;
    if (d > 7.2) continue;
    const g0 = roll(x, y);
    b.clearAt(x, y);
    b.ground(x, y, step(7.4 - Math.pow(d / 7.2, 2.2) * 5.2), grain(b, x, y, RESIN, 0.03), false, Surf.Amber);
    b.lift(x, y, 'done', g0, { color: green(x, y), walk: true, surf: Surf.Meadow });
  }
  b.embed({ e: '👴', x: HX, y: HY, h: 4.1, size: 6.4, until: 'done' }, 8, (t) => t.surf === Surf.Amber);

  for (const m of MOMENTS) {
    moment(b, m, green);
    // and room to stand back and look at it
    for (let y = m.y + 3; y <= m.y + 9; y++) for (let x = m.x - 3; x <= m.x + 6; x++) if (!(x === m.x && y === m.y + 3)) for (const e of b.ents.filter((e) => e.x === x && e.y === y && e.e === '🌳')) b.ents.splice(b.ents.indexOf(e), 1);
  }

  // small things that were in the way at the time
  const bits = ['🐝', '🐞', '🌰', '🍂', '🪶', '🦋', '🐌', '🍀', '🔑', '🪙'];
  for (let i = 0, k = 0; i < 400 && k < 34; i++) {
    const x = 6 + Math.floor(b.r(i, 1, 31) * (W - 12)), y = 6 + Math.floor(b.r(i, 2, 31) * (H - 12)), t = b.get(x, y)!;
    if (!t.walk || t.surf !== Surf.Ground || Math.abs(x - 32) < 3 || b.ents.some((e) => e.x === x && e.y === y) || t.lift) continue;
    b.ground(x, y, t.h + 0.25, grain(b, x, y, RESIN, 0.04), true, Surf.Amber);
    b.get(x, y)!.inside = { e: bits[k++ % bits.length], x, y, h: t.h - 0.2, size: 0.85, until: wakes(x, y) };
  }
  // the stream stopped too, and everyone in it
  for (let i = 0; i < 9; i++) { const x = 5 + i * 7, y = Math.round(stream(x)); b.embed({ e: i % 3 === 1 ? '🐠' : '🐟', x, y, h: -0.75, size: 1.2, until: 'let_rain' }, 1.3, (t) => t.surf === Surf.Ice); }

  // everything else turns when its part of the wood does
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = b.get(x, y)!;
    if (t.lift) continue;
    if (t.surf === Surf.Ice) t.lift = { flag: 'let_rain', h: t.h, color: 0x3fb2dc, surf: Surf.Water };
    else if (t.surf === Surf.Amber) t.lift = { flag: t.inside!.until!, h: t.h - 0.25, color: green(x, y), surf: Surf.Meadow };
    else if (t.surf === Surf.Ground) t.lift = { flag: wakes(x, y), h: t.h, color: green(x, y), surf: Surf.Meadow };
  }

  // the way to the one without a tag: hardly a path at all
  for (const [x, y] of [[19, 22], [18, 22], [17, 22], [17, 21], [16, 21], [16, 20], [16, 19], [15, 19], [15, 18], [15, 17], [14, 17], [14, 16], [13, 16], [13, 15], [12, 15]]) { b.clearAt(x, y); b.ground(x, y, 0.5, 0xffe9c0, true, Surf.Veil); }
  for (let y = 5; y < 26; y++) for (let x = 5; x < 20; x++) {
    const t = b.get(x, y)!, d = Math.hypot(x - 10, y - 11);
    if (t.surf === Surf.Veil || d < 5.6) continue;
    if (d < 7.4 || (x > 11 && y > 13 && x < 19 && y < 22)) { b.clearAt(x, y); b.ground(x, y, -1.75, grain(b, x, y, 0x8a5a2c, 0.05), false, Surf.Shimmer); }
  }

  // posts with the time on them, in case anyone should forget
  for (const [x, y, h] of [[28, 48, 3], [37, 47, 3.5], [9, 37, 3], [55, 37, 4], [24, 15, 3.5], [39, 14, 3], [30, 58, 2.5], [35, 59, 3]]) { b.clearAt(x, y); b.ground(x, y, h, grain(b, x, y, 0x9a6a38, 0.03), false, Surf.Marble); b.get(x, y)!.glyph = { side: ['🕓'], paint: true, glow: 0.12 }; }

  // her
  stand(b, 34, 37, '🪑', { size: 1, name: 'An empty chair', talk: says('It’s still pulled out a little way, as if he’d just got up.') });
  stand(b, 33, 37, '🫖', { size: 0.8, name: 'A teapot', talk: async (g, say) => { await say(g.flag('done') ? 'It’s gone cold. About time.' : 'It’s hot. It’s been hot for nineteen years.'); } });
  stand(b, 32, 37, '👵', { name: 'Ida', size: 1.15, landmark: true, talk: async (g) => ida(g), mark: (g) => (!g.flag('met_ida') ? '❗' : g.flag('met_him') && !g.flag('done') ? '💭' : null) });
  stand(b, 35, 39, '👴', { name: 'Him', fx: 'memory', size: 1.15, when: (g) => g.flag('visiting'), ghost: true });

  // round the back, there is a way in
  for (const [x, y] of [[32, 18], [32, 19]]) { b.clearAt(x, y); b.ground(x, y, 0.25, 0xffd98a, true, Surf.Glow); }
  door(b, 32, 19, '🕯️', 'kitchen', 'start', 'A crack, with a light on inside', { size: 1, when: (g) => !g.flag('done'), landmark: true });
  b.spawn('crack', 32, 17);

  keep(b, 58, 49, '🧦');
  keep(b, 57, 16, '📻');
  keep(b, 24, 41, '🗓️');
  keep(b, 59, 40, '🎫');
  keep(b, 7, 40, '🪡');

  // what is loose, once it is loose
  b.put({ e: '🪁', x: 47, y: 44, ghost: true, size: 1.5, when: (g) => let_(g, 'kite'), orbit: { cx: 44, cy: 42, r: 7, speed: 0.35, h: 7, tilt: 1.6 } });
  for (let i = 0; i < 4; i++) b.put({ e: i % 2 ? '🐠' : '🐟', x: 30, y: 54, ghost: true, size: 0.6, faces: 'left', when: (g) => let_(g, 'rain'), track: { pts: [...Array(12)].map((_, k) => [4 + k * 5, stream(4 + k * 5)] as [number, number]).concat([...Array(12)].map((_, k) => [59 - k * 5, stream(59 - k * 5) + 0.8] as [number, number])), speed: 1.4 + i * 0.3, phase: i / 4, sea: -0.35 } });
  stand(b, 13, 25, '🌈', { size: 3, ghost: true, when: (g) => let_(g, 'rain') && !g.flag('done') });
  for (let i = 0; i < 3; i++) b.put({ e: '🐦', x: 46, y: 15, ghost: true, size: 0.6, faces: 'left', when: (g) => let_(g, 'song'), track: { pts: loopPts(44, 18, 6 + i * 2, 20), speed: 2.4, phase: i / 3, up: 3 + i * 0.6 } });
  stand(b, 49, 33, '🎈', { size: 1, ghost: true, bob: 2, off: [0, 1.6, 0], when: (g) => let_(g, 'cake') });
  for (let i = 0; i < 26; i++) { const x = 8 + Math.floor(b.r(i, 3, 41) * 48), y = 10 + Math.floor(b.r(i, 4, 41) * 50); b.put({ e: '✨', x, y, ghost: true, size: 0.4, bob: 4, off: [0, 0.8 + b.r(i, 5, 41) * 2, 0], when: (g) => g.flag('done') }); }
  stand(b, HX, HY, '🌱', { size: 1.2, name: 'Something that was waiting', when: (g) => g.flag('done'), talk: says('It must have been under there the whole time.') });

  b.spawn('start', 32, 63);
  return b.finish({
    name: 'The Wood', tagline: 'four o’clock', bg: 0xf7cf8a, vignette: 'rgba(120, 60, 10, 0.32)', ambient: 0.68,
    look: (g) => {
      if (g.flag('done')) return { sky: [0x232a66, 0xb56a86], stars: 0.9, tint: 0xd4cdf0, disc: [0.62, 0.74, 0.06, 0.9, 0xfff4dc], vignette: 'rgba(16, 10, 50, 0.45)' };
      const k = loose(g) / MOMENTS.length;
      return { sky: [ramp([0xffe2a4, 0xffc98c, 0xd891a8, 0x8a6cb8], k * 0.999), ramp([0xf2b466, 0xf49a58, 0xf2805c, 0xe8706a], k * 0.999)], tint: blend(0xfff0d2, 0xffd9cc, k), disc: [0.6, 0.66 - k * 0.34, 0.12, 0.9, 0xfff0c0] };
    },
    weather: { n: 40, e: (_x, _y, i) => (pouring.now ? '💧' : i % 2 ? null : i % 4 ? '🍂' : '✨'), kind: 'float', size: 0.22, speed: 0.3, wind: 0 },
    cam: { dist: 1.5 }, wild: 6,
    onEnter: async (g) => {
      pouring.now = false;
      g.set('visiting', false);
      if (g.flag('arrived')) return;
      g.set('arrived');
      await g.say(null, 'The leaves aren’t falling. They’re just up there, in the air, waiting to.');
      await g.say(null, 'It’s very quiet, and very warm, and everything has stopped in the middle of something.');
    },
  });
}
const pouring = { now: false };

function moment(b: SceneBuilder, m: Moment, green: (x: number, y: number) => number) {
  const flag = 'let_' + m.id, base = 0.25;
  for (let y = m.y - 3; y <= m.y + 3; y++) for (let x = m.x - 3; x <= m.x + 3; x++) {
    const d = Math.hypot(x - m.x, y - m.y);
    if (d > 3.4) continue;
    b.clearAt(x, y);
    if (d <= 2.3) {
      b.ground(x, y, step(3.4 - d * 0.35 + b.r(x, y, 15) * 0.3), grain(b, x, y, RESIN, 0.03), false, Surf.Amber);
      b.lift(x, y, flag, base, { color: green(x, y), walk: true, surf: Surf.Meadow });
    } else b.ground(x, y, base, grain(b, x, y, 0xf2dcae, 0.04), true, Surf.Sand);
  }
  b.embed({ e: m.e, x: m.x, y: m.y, h: 1.75, size: 2.5, until: flag }, 2.4, (t) => t.surf === Surf.Amber);
  stand(b, m.x, m.y + 3, '🏷️', {
    size: 0.8, name: m.id === 'wave' ? 'A blank tag' : 'A paper tag', when: (g) => !g.flag(flag), landmark: true,
    talk: async (g, say, me) => {
      await say(m.tag);
      const i = await g.choose(me, 'It’s warm, all the way through. Your hands are warmer.', ['Hold your hands to it', 'Leave it be']);
      if (i) return;
      await release(g, m);
    },
  });
  // where it was
  stand(b, m.x, m.y, '🌼', { size: 1, ghost: true, sway: 1.2, when: (g) => g.flag(flag) });
}

async function release(g: G, m: Moment) {
  await g.look(m.x, m.y, { dist: 15, hold: 0.5, up: 1 });
  g.set('let_' + m.id);
  g.ripple(m.x, m.y, 0.7);
  m.notes.forEach((n, i) => g.note(n, 'bell', 0.25 + i * (m.id === 'song' ? 0.3 : 0.16)));
  for (let k = 0; k < 3; k++) g.after(k * 0.35, () => g.burst(m.x, m.y, m.bits, 12, { up: 1.5, speed: 3, life: 2.4 }));
  if (m.id === 'rain') { pouring.now = true; g.after(9, () => { pouring.now = false; }); }
  await g.wait(1.6);
  for (const t of m.then) await g.say(null, t);
  if (m.id === 'dog') g.follow('🐕');
  g.unlook();
  g.toast(clock(g), '🕓');
}

async function ida(g: G) {
  const say = (t: string) => g.say(IDA, t);
  if (g.flag('done')) {
    await say(g.flag('kept') ? 'I look at it now and then. Not every day.' : 'I’d forgotten about evenings. They’re good, aren’t they?');
    const i = await g.choose(IDA, 'Biscuit wants his walk. Off you go, if you’re going.', ['Goodnight, Ida', 'Could I see it how it was?']);
    if (i === 0) return;
    await say('You can. I don’t think I need to come.');
    for (const m of MOMENTS) g.set('let_' + m.id, false);
    for (const f of ['done', 'kept', 'met_him', 'met_ida', 'stayed', 'visiting', 'told_wave', 'told_tea']) g.set(f, false);
    g.follow(null);
    return g.travel('wood', 'start');
  }
  const n = loose(g);
  if (!g.flag('met_ida')) {
    g.set('met_ida');
    await say('Shh. You’ll set it going.');
    await say('It’s four o’clock. It’s been four o’clock for nineteen years. I found that if you don’t move on, it doesn’t either.');
    await say('The sap in this wood will hold on to anything, if you ask it. I asked it for him. All of him. It took a while to get everything in.');
    await say('You can look. They’ve got tags on. But you’ve warm hands, haven’t you, I can tell from here. So mind what you touch.');
    return;
  }
  if (let_(g, 'wave') && !g.flag('told_wave')) {
    g.set('told_wave');
    await g.say(null, 'You tell her about the one with no tag. The coat, and the doorway.');
    await say('I was looking for my keys.');
    await say('…He waved?');
    await g.say(null, 'He waved.');
    await say('I never knew what was in that one. I just knew I couldn’t look.');
  } else if (let_(g, 'tea') && !g.flag('told_tea')) {
    g.set('told_tea');
    await say('That was the Tuesday, just now, wasn’t it. I heard the chair.');
    await say('I had a hundred of those and I only kept the one. Nobody tells you to keep the Tuesdays.');
  } else if (n === 0) await say('He’s in the middle of a sentence, up there. Nineteen years I’ve been wondering how it ends.');
  else if (n < 4) await say('The light’s moved. Only a little. I’d forgotten that it does that.');
  else await say('It’s nearly gone, isn’t it. I thought I’d mind more. I do mind. I thought it would be a different sort of minding.');

  const opts = ['Shall we? Together?', 'Leave it at four o’clock', 'Not yet'];
  if (g.flag('met_him')) opts.unshift('He says you can keep one');
  const i = await g.choose(IDA, 'There’s only the big one left that matters.', opts);
  const pick = opts[i];
  if (pick === 'Not yet') return;
  if (pick.startsWith('Leave')) {
    g.set('stayed');
    await say('Sit down, then. There’s tea.');
    await g.look(32, 32, { dist: 24, hold: 2.5, up: 2 });
    await g.say(null, 'You sit. The light comes through him and lands on the table in a long gold shape. It’s four o’clock, and it’s lovely.');
    await say('You can get up whenever you like, you know. That’s the difference between us.');
    g.unlook();
    g.title('Four O’Clock', 'Still.');
    return;
  }
  const one = pick.startsWith('He says');
  if (one) {
    await say('You’ve been in. …Is he all right?');
    await g.say(null, 'You tell her what he said. That he isn’t stuck, he’s finished, like a song is. That everybody gets to keep one. It’s keeping all of them that stops the clocks.');
    await say('That’s him. That’s exactly how he’d put it, the old goat.');
  }
  await g.say(null, 'Her hands are very cold. You put yours over them, and she puts hers on the amber.');
  await g.look(HX, HY + 4, { dist: 30, hold: 0.8, up: 2 });
  g.set('done');
  if (one) g.set('kept');
  if (!let_(g, 'dog')) g.follow('🐕');
  for (const m of MOMENTS) g.set('let_' + m.id);
  g.ripple(HX, HY, 1);
  for (let k = 0; k < 7; k++) g.after(k * 0.4, () => { g.burst(HX, HY, ['🍂', '✨', '🍁', '🌿'], 16, { up: 3, speed: 5, life: 3 }); g.note([0, 4, 7, 9, 11, 14, 16][k], 'bell'); });
  await g.wait(3.2);
  await g.say(null, 'All over the wood, the leaves remember what they were doing, and come down.');
  g.set('visiting');
  await g.look(34, 38, { dist: 14, hold: 1.2, up: 0.6 });
  await g.say({ e: '👴', name: 'Him' }, '—needs oiling.');
  await say('…The gate. Nineteen years. It was the GATE.');
  await g.say(null, 'She laughs until she has to hold on to the table. So does he. And then there’s only one of them laughing, and then it’s quiet, the ordinary kind.');
  g.set('visiting', false);
  g.burst(35, 39, ['✨', '🍂'], 14, { up: 1 });
  if (one) {
    await g.say(null, 'There’s a piece left in her palm, the size of a hazelnut. You hold it up to the last of the light. There’s nothing in it.');
    await say('Isn’t there?');
  } else await say('Look at that. It’s getting dark. I’ll need to find the lamp.');
  g.unlook();
  g.title('Five Past Four', one ? 'One, to keep.' : 'It went on.');
}
