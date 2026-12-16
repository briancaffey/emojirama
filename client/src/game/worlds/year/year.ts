import { apart, at, blend, clamp01, door, grain, keep, paint, polar, puffTree, ringOf, SceneBuilder, says, stand, step, Surf, tweak, wheel, type LegendFn, type SceneData } from '../art';

// The hub: a mountain with the year wrapped around it. Angle is the date, so
// walking round the mountain is walking through the months; the spiral path
// climbs out of all of them to a sunrise.
const S = 75, C = 37;
const R_MT = 13;
/** Season centres, as angles. Winter is at the top of the board, summer nearest you. */
const SPRING = 0, SUMMER = 0.25, AUTUMN = 0.5, WINTER = 0.75;
const GROUND = [0xf6faff, 0xdfeafa, 0xf7cfe0, 0xffb3cf, 0xc4e588, 0x72d27c, 0x35bd74, 0x93cb4c, 0xf5c24b, 0xf08a3c, 0xd9542f, 0xb9a7cf];
const SEA = [0x7f95e8, 0x9fb2f5, 0xf6bcd8, 0xffa8c8, 0x9fe0e6, 0x5cc8ee, 0x39a9ea, 0x5fb6e8, 0xffc98a, 0xff9a6a, 0xd96f78, 0x8a78c8];
/** 0 = the middle of January, clockwise from the top. */
const date = (a: number) => (a - WINTER + 1) % 1;

const MONTHS: [string, string, string][] = [
  ['🎍', 'January', 'Pine, bamboo, and a promise to do better.'],
  ['🫘', 'February', 'Throw the beans: bad luck out, good luck in.'],
  ['🎎', 'March', 'Two dolls, dressed for a very small wedding.'],
  ['🌸', 'April', 'It lasts one week. That is the whole point.'],
  ['🎏', 'May', 'The carp that climbs the waterfall becomes a dragon.'],
  ['☔', 'June', 'Plum rain. The frogs have been practising.'],
  ['🎋', 'July', 'Tie a wish to the bamboo. Two stars are meeting tonight.'],
  ['🎆', 'August', 'A flower for one second, for everyone at once.'],
  ['🌕', 'September', 'Everyone agreed to look up.'],
  ['🎃', 'October', 'The gods are all away. Behave anyway.'],
  ['🍁', 'November', 'The mountain puts on its good coat.'],
  ['🎄', 'December', 'Noodles at midnight, long as the year.'],
];

export function year(): SceneData {
  const b = new SceneBuilder('year', S, S, 365);

  const land: LegendFn = (b, x, y) => {
    const { r, a } = polar(x, y, C, C);
    const t = date(a) + b.n(x, y, 0.2, 3, 2) * 0.018;
    const season = wheel(GROUND, t);

    if (r < R_MT) {
      // the mountain: one long ribbon of path, wound round and round to the top
      const u = (R_MT - r) / 3, k = Math.floor(u + a), w = u + a - k;
      const top = r < 1.75;
      const h = top ? 8 : Math.max(0, step((k - a) * 2, 0.125));
      const up = clamp01(h / 8);
      const rock = blend(season, 0x6f84cf, clamp01(up * 1.7));
      const snow = up > 0.6 + b.n(x, y, 0.5, 8, 1) * 0.1;
      let col = snow ? blend(0xdfe9ff, 0xffffff, up) : rock;
      if (w > 0.28 && w < 0.95 && !top) col = tweak(col, snow ? -0.02 : 0.07);
      if (top) col = 0xffffff;
      return b.ground(x, y, h, grain(b, x, y, col, 0.02));
    }
    if (r > 28.2 + b.n(x, y, 0.16, 5, 2) * 1.6) {
      // a sea of cloud, coloured by the hour each season keeps
      const ring = Math.floor(r * 0.5) & 1 ? 0.02 : -0.02;
      b.ground(x, y, -0.7, tweak(wheel(SEA, date(a)), ring), false, Surf.Water);
      if (b.r(x, y, 7) < 0.075) b.put({ e: '☁️', x, y, ghost: true, size: 1.4 + b.r(x, y, 8) * 1.5, bob: 1.2 });
      return;
    }
    // the garden, ring by ring
    const spoke = Math.min(apart(a, SPRING), apart(a, SUMMER), apart(a, AUTUMN), apart(a, WINTER)) * r * 6.283;
    const road = r < 17.2 || spoke < 1.35;
    const ring = Math.floor(r);
    if (road) {
      const tile = (x + y) & 1 ? 0.5 : 0.62;
      return b.ground(x, y, 0, grain(b, x, y, blend(season, 0xfff6e2, tile), 0.015));
    }
    const h = step(clamp01((r - 17) / 2) * (0.35 + b.n(x, y, 0.13, 11, 2) * 0.75 + (ring & 2 ? 0.2 : 0)), 0.25);
    b.ground(x, y, Math.max(0, h), grain(b, x, y, tweak(season, ring & 1 ? 0.02 : -0.025), 0.02));
  };
  b.beyond(land);
  paint(b, land);

  // ---- what grows where: every ring is planted evenly, and the calendar decides with what
  const crown = (a: number): Parameters<typeof puffTree>[3] => {
    const t = date(a) * 12;
    if (t >= 1.6 && t < 4.2) return { leaves: ['🌸'], trunk: 0x8a5548, name: 'Cherry' };
    if (t >= 4.2 && t < 7.6) return { leaves: ['🍀', '☘️', '🍀'], trunk: 0x7a5a3a, n: 13, name: 'Camphor' };
    if (t >= 7.6 && t < 10.6) return { leaves: t < 8.6 ? ['🍂', '🍁', '🍂'] : ['🍁'], trunk: 0x6b4034, name: 'Maple' };
    return { leaves: ['☁️', '❄️', '☁️'], trunk: 0x8d96b8, n: 12, size: 1.2, name: 'Snow tree' };
  };
  const clear = (a: number, r: number, w: number) => [SPRING, SUMMER, AUTUMN, WINTER, 0.375, 0.1].every((s) => apart(a, s) * r * 6.283 > w);
  ringOf(C, C, 20, 26, (_i, x, y, a) => clear(a, 20, 2.9) && puffTree(b, Math.round(x), Math.round(y), crown(a)), 0.02);
  ringOf(C, C, 25, 34, (i, x, y, a) => clear(a, 25, 3) && puffTree(b, Math.round(x), Math.round(y), { ...crown(a), h: 2.6 + (i % 3) * 0.4 }));
  const bed = (a: number, i: number) => {
    const t = date(a) * 12;
    if (t >= 1.6 && t < 4.4) return ['🌷', '🌱', '🌼'][i % 3];
    if (t >= 4.4 && t < 7.6) return ['🌻', '🌺', '🌻'][i % 3];
    if (t >= 7.6 && t < 10.6) return ['🌾', '🌾', '🍄'][i % 3];
    return ['⛄', '🌲', '🌲'][i % 3];
  };
  ringOf(C, C, 22.5, 78, (i, x, y, a) => clear(a, 22.5, 2.2) && stand(b, x, y, bed(a, i), { ghost: true, size: 0.85, sway: 1.5 }));
  ringOf(C, C, 18, 60, (i, x, y, a) => clear(a, 18, 2.2) && i % 5 !== 0 && stand(b, x, y, bed(a, i + 1), { ghost: true, size: 0.7, sway: 1.5 }));

  // ---- the twelve months, standing in a circle
  ringOf(C, C, 17.1, 12, (i, x, y) => {
    const [e, name, line] = MONTHS[i];
    stand(b, x, y, e, {
      size: 1.25, name,
      poke: (g, p) => {
        g.note(i, 'bell');
        g.ripple(C, C, 0.4);
        g.toast(line, e);
        g.burst(p.x, p.y, [e], 12, { up: 1.2, speed: 3.4, gravity: 4, life: 1.8 });
        if (i === 7) g.firework(p.x, p.y - 2, ['🎇', '✨', '⭐']);
      },
    });
  }, 0.75 + 1 / 24);

  // ---- lights up the mountain path, and its summit
  for (let k = 0; k < 26; k++) {
    const turn = 0.35 + k * 0.145;
    const a = (1 - (turn % 1) + 1) % 1, u = turn + 0.02;
    const r = R_MT - u * 3 + 1.2;
    if (r < 2.6) break;
    const [x, y] = at(C, C, r, a);
    stand(b, x, y, k % 3 === 2 ? '🪨' : '🏮', { size: k % 3 === 2 ? 0.6 : 0.62, ghost: true, sway: 1.2 });
  }
  stand(b, C, C - 1, '⛩️', { size: 1.7, ghost: true });
  for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) b.ground(C + i, C + j, 8, 0xffffff);
  // tread a last step wherever the ribbon of path meets the summit
  for (let t = 0; t < 5; t++) b.ground(C + 2, C + 2 - t, 8 - Math.abs(t - 1) * 0.5, 0xffffff);
  keep(b, C, C, '🌅', { size: 1.1 });
  stand(b, C, C, '☀️', { ghost: true, size: 1.5, orbit: { cx: C, cy: C, r: 6.2, speed: 0.12, h: 11, tilt: 0.8 } });
  stand(b, C, C, '🌕', { ghost: true, size: 1.2, orbit: { cx: C, cy: C, r: 6.2, speed: 0.12, phase: 0.5, h: 11, tilt: 0.8 } });
  for (let i = 0; i < 9; i++) stand(b, C, C, '☁️', { ghost: true, size: 1.5 + (i % 3) * 0.5, orbit: { cx: C, cy: C, r: 8.6 + (i % 2) * 2.6, speed: -0.05, phase: i / 9, h: 4.6 + (i % 3) * 0.6 } });
  for (let i = 0; i < 5; i++) stand(b, C, C, '🕊️', { ghost: true, size: 0.55, faces: 'left', orbit: { cx: C, cy: C, r: 15 + i * 0.7, speed: 0.22, phase: i * 0.018, h: 6.5 + i * 0.25, tilt: 1 } });

  // ---- a gate into each season
  const gate = (a: number, e: string, to: string, name: string) => {
    const [x, y] = at(C, C, 26.4, a), [sx, sy] = at(C, C, 24, a);
    const gx = Math.round(x), gy = Math.round(y);
    b.ground(gx, gy, 0, 0xfff2d8);
    door(b, gx, gy, '⛩️', to, 'start', name, { size: 2.5 });
    stand(b, gx, gy, e, { ghost: true, size: 0.9, off: [0, 2.9, 0], bob: 1.4 });
    b.spawn(to, Math.round(sx), Math.round(sy));
  };
  gate(SPRING, '🌸', 'spring', 'The Thousand Gates · Spring');
  gate(SUMMER, '🎆', 'summer', 'Festival Night · Summer');
  gate(AUTUMN, '🍁', 'autumn', 'The Golden Steps · Autumn');
  gate(WINTER, '❄️', 'winter', 'The Quiet Lake · Winter');
  {
    const [x, y] = at(C, C, 21, 0.375).map(Math.round);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + Math.abs(j) < 4) { b.clearAt(x + i, y + j); b.ground(x + i, y + j, 0, (i + j) & 1 ? 0xe8d9a8 : 0xd9c690); }
    const [px, py] = at(C, C, 18, 0.375).map(Math.round);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { b.clearAt(px + i, py + j); b.ground(px + i, py + j, 0, (px + i + py + j) & 1 ? 0xe8d9a8 : 0xd9c690); }
    door(b, x, y, '🛖', 'teahouse', 'start', 'The Tea House', { size: 2.1 });
    stand(b, x + 2, y, '🏮', { size: 0.8 });
    stand(b, x, y + 2, '🎋', { size: 1.3 });
    b.spawn('teahouse', px, py);
  }

  // ---- company
  const who = (a: number, r: number, e: string, name: string, ...ls: string[]) => stand(b, ...(at(C, C, r, a).map(Math.round) as [number, number]), e, { name, talk: says(...ls), wander: 1 });
  who(0.07, 15.5, '🧓', 'Old Haru', 'Good morning. Or whichever one it is, where you came from.', 'Walk round the mountain with the sun on your left and you get younger. I keep meaning to.', 'The path up starts on the spring side, just past the cherry trees. It goes round and round. So did I.');
  who(0.3, 16, '🐸', 'Rain Frog', 'Ribbit. That’s the whole poem. People have been writing about it for three hundred years.');
  who(0.55, 15.6, '🦊', 'Inari', 'The gates go on much longer than they should. That’s how you know they’re working.');
  who(0.78, 15.6, '🐒', 'Snow Monkey', 'You are walking around a mountain. I am sitting in hot water. One of us has understood winter.');

  const kp = (a: number, r: number, e: string) => keep(b, ...(at(C, C, r, a).map(Math.round) as [number, number]), e);
  kp(0.17, 23.6, '🪁');
  kp(0.62, 23.6, '🪶');
  kp(0.83, 23.6, '🧧');
  b.spawn('start', ...(at(C, C, 18.6, 0.1).map(Math.round) as [number, number]));
  b.clearAt(...b.spawns.start);

  const SKY: [number, number][] = [[0xc3d0fb, 0x7c8fe0], [0xffe0ec, 0xf7a3c4], [0xa4e8ff, 0x3f9fe6], [0xffd09a, 0xe67a62]];
  return b.finish({
    name: 'A Year Around the Mountain', tagline: 'walk the months · climb out of them', bg: 0xffd9e8, vignette: 'rgba(120,50,110,0.28)', ambient: 0.72, far: 4,
    cam: { dist: 7, pitch: -0.17 },
    skyAt: (x, y) => {
      const t = date(polar(x, y, C, C).a);
      return [wheel(SKY.map((s) => s[0]), t), wheel(SKY.map((s) => s[1]), t)];
    },
    weather: {
      n: 60, kind: 'fall', size: 0.34, wind: 0.7, speed: 1.1,
      e: (x, y, i) => {
        const t = date(polar(x, y, C, C).a) * 12;
        return t > 1.6 && t < 4.4 ? '🌸' : t >= 4.4 && t < 7.4 ? (i % 3 ? null : '🍃') : t >= 7.4 && t < 10.6 ? ['🍁', '🍂'][i & 1] : '❄️';
      },
    },
  });
}
