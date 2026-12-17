import { blend, clamp01, grain, keep, paint, puffTree, SceneBuilder, step, Surf, type G, type LegendFn, type SceneData } from '../art';
import { ink } from '../../../engine/ink';
import { arch, caught, crowd, gold, hall, LATTICE, lanterns, PAPER, red, RED, relief, sign, spell, stand, stroll, t, take, way, who } from './kit';

// 山里. A river between hills like the ones in paintings, with the paint still wet; and along the top, a very long wall.
const W = 52, H = 54;
const mid = (y: number) => 25 + Math.sin(y * 0.15) * 3.2;
const inRiver = (x: number, y: number) => Math.abs(x - mid(y)) < 2.6;

/** Karst: sheer towers with trees on their heads, fading into ink as they go back. */
const land: LegendFn = (b, x, y) => {
  if (inRiver(x, y)) return b.ground(x, y, -0.35, grain(b, x, y, blend(0x3fb3a0, 0x2a8c9c, clamp01(Math.abs(x - mid(y)) / 2.6)), 0.03), false, Surf.Water);
  const cell = 7, gx = Math.floor(x / cell), gy = Math.floor(y / cell);
  let h = 0, top = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = (gx + i + 0.2 + b.r(gx + i, gy + j, 1) * 0.6) * cell, cy = (gy + j + 0.2 + b.r(gx + i, gy + j, 2) * 0.6) * cell;
    const r = 2 + b.r(gx + i, gy + j, 3) * 1.8, d = Math.hypot(x - cx, y - cy) / r;
    if (d < 1) { const hh = (3.5 + b.r(gx + i, gy + j, 4) * 6) * Math.sqrt(1 - d * d * 0.8); if (hh > h) { h = hh; top = d; } }
  }
  // lower towards whoever is looking, so the place is a bowl and not a pit
  h *= y > 44 ? 0.3 : (x > 31 && y > 21 && y < 34) ? 0.42 : y > 10 && y < 24 && x > 37 ? 0.2 : 1;
  // and nothing between the river and its banks, so you can see it all the way down
  if (y > 13 && y < 51 && Math.abs(x - mid(y)) < 5.5) h = 0;
  const far = clamp01((Math.hypot(x - 26, y - 27) - 26) / 24);
  if (h > 1) b.ground(x, y, step(h, 0.25), grain(b, x, y, blend(blend(0x4f9a4c, 0x8cc070, top), 0xa8c4cc, far), 0.07), false);
  else b.ground(x, y, 0.25, grain(b, x, y, blend(0x8dbb6a, 0xa8c4cc, far), 0.06), false, Surf.Meadow);
  if (h > 1) b.get(x, y)!.post = { base: step(h, 0.25) - 0.5, color: grain(b, x, y, blend(0xa59f96, 0xb4c6ce, far), 0.06), width: 0.975, surf: Surf.Marble };
};

export function cliffs(): SceneData {
  const b = new SceneBuilder('cliffs', W, H, 88);
  b.beyond(land);
  paint(b, land);
  const grass: LegendFn = (b, x, y) => { if (!inRiver(x, y)) b.ground(x, y, 0.25, grain(b, x, y, b.n(x, y, 0.22, 5) > 0 ? 0x93c46c : 0x84b65f, 0.05), true, Surf.Meadow); };
  const path: LegendFn = (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, 0xe2d2ac, 0.04), true);
  b.glade(37, 41, 9, grass);
  b.glade(31, 46, 5, grass);
  b.glade(14, 26, 7.5, grass);
  b.glade(13, 39, 8, grass);
  b.glade(19, 33, 4, grass);
  b.glade(35, 18, 6, grass);

  // ---- where the bus stops
  b.carve([[31, 50], [31, 40], [29, 34]], path, 2);
  arch(b, 30, 48, 3, '山水之间', '云深不知处', '山静似太古');
  way(b, 31, 51, '🚌', 'lane', 'cliffs', '胡同', t('回胡同的车', 'The bus back to the lane'));
  b.spawn('start', 31, 49);

  // ---- bamboo, and those who eat it
  for (let i = 0; i < 46; i++) {
    const a = b.r(i, 1, 21) * 6.283, r = 3.6 + b.r(i, 2, 21) * 4.6, x = Math.round(38 + Math.cos(a) * r), y = Math.round(40 + Math.sin(a) * r * 0.9);
    if (x < 33 || !b.get(x, y)?.walk || (Math.abs(y - 41) < 1 && x < 38) || Math.hypot(x - 38, y - 43) < 1.5 || b.solidAt(x, y)) continue;
    const base = 0.25, h = 2.2 + b.r(i, 3, 21) * 2;
    b.ground(x, y, base + h, grain(b, x, y, 0x6fae3e, 0.1), false);
    b.get(x, y)!.post = { base, color: 0x84b65f, width: 0.16 };
    for (let k = 0; k < 3; k++) stand(b, x + (b.r(i, k, 31) - 0.5) * 0.8, y + (b.r(i, k, 32) - 0.5) * 0.8, '🌿', { ghost: true, size: 0.75, sway: 1.6, off: [0, -0.2 - k * 0.65, 0], tall: true });
  }
  const PANDA: [number, number, string, string, string][] = [
    [37, 39, '🐼', '我今天的安排：吃。下午也是。', 'My plans for today: eat. Same again this afternoon.'],
    [40, 41, '🐼', '我不胖。我是“国宝”，国宝都是这个尺寸。', 'I’m not fat. I’m a national treasure. This is the size they come in.'],
    [38, 43, '🐼', '……（它睡着了。睡得很有水平。）', '… (It is asleep. It’s extremely good at it.)'],
  ];
  PANDA.forEach(([x, y, e, zh, en], i) => who(b, x, y, e, t(['圆圆', '滚滚', '团团'][i], ['Yuanyuan', 'Gungun', 'Tuantuan'][i]), [t(zh, en)], { size: 1.35, act: i === 2 ? 'pulse' : 'cook' }));
  who(b, 39, 38, '👩🏻‍🌾', t('饲养员', 'The keeper'), [t('一天四十公斤竹子，十个小时吃，十个小时睡。我问它：还招人吗？', 'Forty kilos of bamboo a day. Ten hours eating, ten asleep. I asked if they were hiring.')]);
  keep(b, 43, 42, red('木'));
  stand(b, 36, 43, '🎍', { size: 1.1, name: t('竹笋', 'Bamboo shoots'), poke: (g, p) => { g.note(5, 'flute'); g.burst(p.x, p.y, ['🌱', '🍃'], 8); } });

  // ---- 桥
  const BY = 33;
  for (const y of [BY, BY + 1]) {
    for (let x = 20; x <= 31; x++) if (!inRiver(x, y) && !b.get(x, y)?.walk) b.ground(x, y, 0.25, 0x93c46c, true, Surf.Meadow);
    const wet = Array.from({ length: 12 }, (_, i) => 20 + i).filter((x) => inRiver(x, y));
    // up from one bank and down to the other, never more than a step at a time
    wet.forEach((x, i) => b.lift(x, y, 'qiao', Math.min(1.5, 0.25 + 0.5 * Math.min(i + 1, wet.length - i)), { color: x & 1 ? 0xb5301f : 0xc7402c, walk: true, surf: Surf.Lacquer }));
  }
  spell(b, { c: '桥', flag: 'qiao', x: 30, y: 33, name: t('桥', 'Bridge'), film: [
    { cam: [{ on: [26, 34], yaw: 96, pitch: 7, dist: 15, lens: 48, blur: 0.4, up: 0.6 }, { yaw: 40, pitch: 24, dist: 20, lens: 34, blur: 0 }], for: 4.2 },
  ] });
  who(b, 32, 36, '👴🏻', t('钓鱼的老人', 'Old man, fishing'), [
    t('原来这儿有座桥。有一年水大，桥走了。', 'There used to be a bridge. One year the water was high, and it left.'),
    t('我不钓鱼。我就是喜欢拿着竿子，没人问我坐这儿干嘛。', 'I’m not fishing. But if you hold a rod, nobody asks what you’re sitting there for.')]);
  stand(b, 30.4, 37, '🎣', { ghost: true, size: 1 });

  // ---- the village, and the other half of 家
  b.carve([[20, 33], [17, 33], [17, 27], [14, 27], [14, 18]], path, 1);
  hall(b, 7, 20, 5, 4, { wall: 0xeee6d6, wallSkin: Surf.Ground, roof: 0x4a4f58, windows: LATTICE, ridge: ['🐓'] });
  hall(b, 17, 20, 5, 4, { wall: 0xeee6d6, wallSkin: Surf.Ground, roof: 0x4a4f58, windows: LATTICE });
  hall(b, 7, 28, 4, 4, { wall: 0xeee6d6, wallSkin: Surf.Ground, roof: 0x4a4f58, windows: LATTICE, turn: true });
  relief(b, ink('家和万事兴'[0], { color: PAPER, face: 'kai' }), 19, 23, 1.1, 1.3, 'south', { glow: 0.2, until: 'never' });
  lanterns(b, 12, 23, 17, 24, 2.6);
  for (const [x, y, e] of [[13, 24, '🐔'], [12, 26, '🐤'], [18, 26, '🦆'], [11, 25, '🌽'], [18, 30, '🎃'], [12, 31, '🐃'], [20, 29, '🧺']] as const) stand(b, x, y, e, { size: e === '🐃' ? 1.4 : 0.9, act: 'nod', name: t('村里的', 'One of the village'), poke: (g, p) => { g.note((x + y) % 8, 'pluck'); g.burst(p.x, p.y, ['💨', '🌾'], 5); } });
  stand(b, 15, 25, '🐖', { key: 'pig', size: 1.4, act: 'nod', landmark: true, name: t('豕，也就是猪', 'A pig. In old writing, 豕'), mark: (g) => (g.flag('roof') && !caught(g, '家') ? '❗' : null), when: (g) => !caught(g, '家'), talk: async (g, say, me) => {
    if (!g.flag('roof')) {
      await say(t('我是“家”的下半截。是，我是头猪。你有意见？', 'I’m the bottom half of “home”. Yes, I’m a pig. Problem?'));
      return say(t('屋顶自己飞走了，说要见见世面。去宫里找找。我在这儿淋雨。', 'The roof flew off to see the world. Try the palace. I’ll be here, getting rained on.'));
    }
    await say(t('……你把它带回来了。', '…You brought it back.'));
    const i = await g.choose(me, t('它在上面，说什么了没有？', 'Did it say anything? Up there?'), [t('说那些房子都不缺屋顶', 'That none of those houses needed a roof'), t('说它想你', 'That it missed you')]);
    await say(i ? t('它才不会说这种话。……真的？', 'It would never say that. …Really?') : t('那当然。屋顶多的是，底下有谁在等，才算家。', 'Of course they didn’t. Roofs are easy. It’s who’s under it.'));
    await take(g, '家', t('屋顶底下有一头猪。有吃，有住，有人等。', 'A pig under a roof. Food, shelter, and somebody in.'), [15, 25]);
  } });
  who(b, 10, 25, '👵🏼', t('村里的奶奶', 'A village grandmother'), [t('我孙子在城里，视频的时候总说“网不好”。我知道，是他忙。', 'My grandson’s in the city. On video he always says, “Bad signal.” I know. He’s busy.'), t('我也说“网不好”。省得他看见我擦眼睛。', 'I say “bad signal” as well. So he doesn’t see me wipe my eyes.')]);
  who(b, 16, 30, '👦🏻', t('放牛的孩子', 'Boy with a buffalo'), [t('老师让写“我的理想”。我写：当熊猫。', 'We had to write about what we want to be. I put: panda.')]);

  // ---- terraces, each a step down from the last, holding a bit of sky
  for (let y = 33; y <= 49; y++) for (let x = 3; x <= 21; x++) {
    if (inRiver(x, y) || !b.get(x, y)) continue;
    const d = Math.hypot((x - 3) * 0.9, (y - 48) * 1.05) + b.n(x, y, 0.12, 9) * 0.9, ring = Math.floor(d / 2.6);
    if (ring > 7 || ring < 1) continue;
    const edge = d / 2.6 - ring > 0.62;
    b.clearAt(x, y);
    b.ground(x, y, 0.25 + (7 - ring) * 0.4, edge ? grain(b, x, y, 0x8a9c4a, 0.05) : grain(b, x, y, [0x8fd0d8, 0xf0c27a, 0xb8dfe0, 0xe8a88a][ring % 4], 0.03), true, edge ? Surf.Meadow : Surf.Mirror);
    if (!edge && b.r(x, y, 7) < 0.22) stand(b, x, y, '🌾', { ghost: true, size: 0.6 });
  }
  who(b, 13, 41, '🧑🏻‍🌾', t('种水田的人', 'Rice farmer'), [t('一千三百年，一层一层往上修。谁也没见过全部，谁都修了自己那层。', 'Thirteen hundred years, one step at a time. Nobody ever saw all of it. Everybody did their own step.')]);
  keep(b, 8, 44, red('鱼'));
  stand(b, 11, 38, '🐸', { size: 0.8, name: t('青蛙', 'A frog'), poke: (g, p) => { g.note(1, 'horn'); g.note(1, 'horn', 0.3); g.ripple(p.x, p.y, 0.4); } });

  // ---- the long wall
  const wy = (x: number) => Math.round(10 + Math.sin(x * 0.22) * 2.4);
  const wh = (x: number) => step(2.5 + Math.sin(x * 0.31) * 0.7, 0.25);
  const stone: (h: number, walk: boolean) => LegendFn = (h, walk) => (b, x, y) => b.ground(x, y, h, grain(b, x, y, walk ? 0xc9b998 : 0xb09f80, 0.05), walk, Surf.Brick);
  for (let x = 3; x <= 46; x++) {
    const y = wy(x), y1 = wy(x - 1), lo = Math.min(y, y1), hi = Math.max(y, y1);
    for (let k = lo; k <= hi + 1; k++) b.rect(x, k, x, k, stone(wh(x), true));
    for (const k of [lo - 1, hi + 2]) if (!b.get(x, k)?.walk || b.get(x, k)!.h < 1) b.rect(x, k, x, k, stone(wh(x) + (x & 1 ? 0.3 : 0.65), false));
  }
  // up to it from the village, and down again on the far side
  for (let i = 0, y = 19; y > wy(14) + 1; y--, i++) b.rect(13, y, 15, y, stone(Math.min(wh(14), 0.5 + i * 0.5), true));
  for (let i = 0, y = 17; y > wy(38) + 1; y--, i++) b.rect(37, y, 38, y, stone(Math.min(wh(38), 0.5 + i * 0.5), true));
  for (const x of [8, 22, 33]) { const y = wy(x); b.rect(x - 1, y - 3, x + 1, y - 2, stone(wh(x) + 2, false)); stand(b, x, y - 2, '🚩', { ghost: true, size: 1.2, sway: 1.4 }); relief(b, red('长城'[x % 2]), x, y - 2, wh(x) + 1, 1.3, 'south', { glow: 0.2 }); }
  who(b, 20, wy(20), '🥵', t('爬长城的人', 'Wall climber'), [t('不到长城非好汉。到了，也没人告诉我怎么下去。', 'They say you’re no hero till you’ve climbed the Wall. They don’t say how you get down.')]);
  who(b, 30, wy(30) + 1, '💂🏻', t('烽火台的兵', 'Beacon-keeper'), [t('以前，点一堆火，是说：有敌人。现在一万个人举着手机，是说：我到了，你看。', 'It used to be: light a fire, it means “enemy”. Now ten thousand people hold up a phone, and it means “I got here. Look.”')]);
  crowd(b, stroll(Array.from({ length: 14 }, (_, i): [number, number] => [6 + i * 2.6, wy(Math.round(6 + i * 2.6)) + 0.5]), 0.25), ['🎒', '🧗🏻', '👩🏻', '🧓🏻', '👨🏼'], { speed: 0.8 });
  stand(b, 44, wy(44), gold('万'), { size: 2, fx: 'gold', glow: 5, act: 'swing', landmark: true, name: t('跑得最远的字', 'The one that ran the furthest'), mark: (g) => (caught(g, '万') ? null : '❗'), when: (g) => !caught(g, '万'), talk: async (g, say) => {
    if (!g.flag('brush')) return say(t('它喘着气，在数台阶。', 'It’s out of breath, and counting the steps.'));
    await say(t('它在数：九千九百九十八，九千九百九十九……', 'It’s counting. Nine thousand, nine hundred and ninety-eight. Nine thousand, nine hundred and ninety-nine…'));
    await say(t('你往前走了一步。', 'You take one more step.'));
    await take(g, '万', t('一万。意思是：数不过来，所以别数了，看吧。', 'Ten thousand. It means: too many to count, so stop counting and look.'), [44, wy(44)]);
  } });

  // ---- pagoda, springs, and a step made of cloud
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) {
    const m = Math.min(i, j, 6 - i, 6 - j), x = 39 + i, y = 16 + j, corner = (i === m || i === 6 - m) && (j === m || j === 6 - m);
    b.rect(x, y, x, y, (b) => b.ground(x, y, 0.25 + [1.7, 3.8, 5.9, 8.2][m] + (corner && m < 3 ? 0.25 : 0), grain(b, x, y, 0x2f8f74, 0.05), false, Surf.Glaze));
    b.get(x, y)!.post = { base: 0.25 + [1.3, 3.4, 5.5, 7.4][m], color: grain(b, x, y, RED, 0.03), width: 0.975, surf: Surf.Lacquer };
    b.get(x, y)!.glyph = { side: LATTICE, paint: true, glow: 1 };
  }
  stand(b, 42, 19, '🔔', { ghost: true, size: 1, fx: 'gold', sway: 0.5 });
  stand(b, 38, 21, '🔔', { size: 1.3, fx: 'gold', name: t('大钟', 'The great bell'), poke: (g, p) => { g.note(0, 'horn'); g.note(0, 'bell'); g.note(4, 'bell', 0.5); g.ripple(p.x, p.y, 1.6); } });
  who(b, 35, 20, '🧘🏻', t('打坐的人', 'Someone sitting still'), [t('……', '…'), t('我在想午饭。这也是一种修行。', 'I was thinking about lunch. That’s also a practice.')], { act: 'pulse' });
  b.glade(33, 22, 1.6, (b, x, y) => b.ground(x, y, 0, grain(b, x, y, 0x7fd0c8, 0.03), false, Surf.Water));
  for (const [x, y] of [[33, 22], [34, 21]]) who(b, x, y, '🐒', t('泡温泉的猴子', 'Monkey in a hot spring'), [t('水温四十二度。别出声，别发朋友圈。', 'Forty-two degrees. No talking, and don’t post it.')], { size: 1, act: 'pulse' });
  for (let i = 0; i < 5; i++) stand(b, 32.5 + i * 0.5, 21.6 + (i % 2), '♨️', { ghost: true, size: 0.4, off: [0, 1 + i * 0.2, 0], bob: 1.4 });
  const sky: [number, number][] = [[36, 23], [37, 24], [37, 25], [38, 25], [39, 25], [40, 25], [41, 26], [41, 25]];
  for (const [i, [x, y]] of sky.entries()) { b.rect(x, y, x, y, (b, x, y) => b.ground(x, y, 0, 0x84b65f, false, Surf.Meadow)); b.lift(x, y, 'yun', step(0.5 + i * 0.35, 0.25), { color: i & 1 ? 0xffffff : 0xe6f2ff, walk: true, surf: Surf.Veil }); }
  spell(b, { c: '云', flag: 'yun', x: 35, y: 23, name: t('云', 'Cloud'), film: [{ cam: [{ on: [39, 25], yaw: 70, pitch: 10, dist: 15, lens: 44, blur: 0.5, up: 1 }, { yaw: 34, pitch: 34, dist: 18, lens: 30, blur: 0 }], for: 3.6 }] });
  keep(b, 41, 25, red('云'), { when: (g) => g.flag('yun') });
  keep(b, 34, 15, red('山'));
  keep(b, 20, 30, red('石'));

  // writing on the cliffs, as big as the cliffs
  ([['山', 46, 33, 3.4], ['水', 4, 30, 3]] as const).forEach(([c, x, y, s]) => { b.rect(x - 2, y - 2, x + 2, y, (b, x, y) => { b.ground(x, y, 5 + b.r(x, y, 4), grain(b, x, y, 0x7aa86a, 0.06), false); b.get(x, y)!.post = { base: 4.8, color: grain(b, x, y, 0xb4aca0, 0.05), width: 0.975, surf: Surf.Marble }; }); relief(b, red(c, { face: 'kai' }), x, y, 2.6, s, 'south'); });
  for (const [x, y] of [[18, 37], [33, 33], [28, 46], [11, 33], [36, 47], [33, 17]]) if (b.get(x, y)?.walk) puffTree(b, x, y, { trunk: 0x5c4234, h: 2, r: 1.15, n: 11, size: 0.9, leaves: ['🌸', '🌸', '🌲'], fall: ['🌸'] });

  // ---- 竹筏
  const dock: [number, number] = [29, 18], out: [number, number] = [Math.round(mid(43)) + 1, 43];
  b.carve([[33, 18], [29, 18]], (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, 0x9a6b42, 0.06), true), 1);
  b.rect(dock[0] - 1, 18, dock[0] - 1, 18, (b, x, y) => b.ground(x, y, -0.35, 0x3fb3a0, false, Surf.Water));
  stand(b, dock[0] - 1, 18, '🛶', { key: 'raft', size: 2, ghost: true, bob: 0.6 });
  who(b, 31, 17, '👨🏻‍🌾', t('撑筏子的', 'The raftsman'), async (g, say, me) => {
    await say(t('坐筏子吗？不要钱。水自己会走，我就是陪着。', 'Want a ride? It’s free. The water does the work. I’m company.'));
    if (await g.choose(me, t('上来？', 'Coming?'), [t('走！', 'Let’s go!'), t('下次', 'Another time')])) return;
    const run: [number, number][] = [];
    for (let y = 18; y <= 43; y++) run.push([Math.round(mid(y)), y]);
    const bridge = g.flag('qiao');
    await g.play([
      { fade: 1, for: 0.5 },
      { do: (g) => g.warp(dock[0], dock[1]) },
      { cut: { on: 'player', yaw: 150, pitch: 5, dist: 10, lens: 50, blur: 0.7, up: 0.7 } },
      { fade: 0, for: 0.9, and: true },
      { cam: [{ yaw: 128, pitch: 5, dist: 12, up: 1.2, blur: 0.4 }, { yaw: 88, pitch: 10, dist: 14, up: 1 }, { yaw: 46, pitch: 16, dist: 16, up: 0.8, blur: 0.4 }, { yaw: 30, pitch: 40, dist: 24, lens: 30, up: 0, blur: 0 }], for: 15.5, ease: 'line', and: true },
      { all: [
        { walk: run, with: 'raft', over: true, pace: 0.56 },
        { wait: 1.5 },
      ], and: true },
      { wait: 2 },
      { caption: t('水不急。', 'The water is in no hurry.'), for: 3 },
      { do: (g) => { if (bridge) g.set('qiao', false); g.refresh(); } },
      { wait: 0.8 },
      { caption: t('山先来看你，然后你再看山。', 'First the mountains look at you. Then you look at the mountains.'), for: 4 },
      { wait: 1 },
      ...(bridge ? [{ caption: t('桥低下头，让你过去。', 'The bridge bows its head to let you by.'), for: 2.6 }, { do: (g: G) => { g.after(2.5, () => { g.set('qiao'); g.refresh(); }); } }] : []),
      { caption: t('有些地方，非得坐下来才到得了。', 'Some places you can only get to by sitting down.'), for: 3.6 },
    ], { back: 1.6 });
    if (bridge) g.set('qiao');
    g.warp(Math.round(mid(43)) + 4, 43);
  }, { landmark: true });
  b.rect(out[0] + 1, 42, out[0] + 5, 43, path);
  for (const y of [22, 28, 38, 46]) stand(b, Math.round(mid(y)), y, '🐟', { ghost: true, size: 0.7, bob: 1 });
  crowd(b, Array.from({ length: 24 }, (_, i): [number, number] => { const y = i < 12 ? 5 + i * 4 : 5 + (23 - i) * 4; return [mid(y) + (i < 12 ? 1 : -1), y]; }), ['🛶', '🦆', '🦢', '🛶'], { speed: 1.4, act: 'swing', size: 1.2 });
  b.put({ e: '🦅', x: 25, y: 20, ghost: true, size: 1.6, act: 'flap', orbit: { cx: 26, cy: 24, r: 12, speed: 0.22, h: 8, tilt: 1 } });
  b.put({ e: '🎈', x: 25, y: 20, ghost: true, size: 1.8, orbit: { cx: 24, cy: 30, r: 16, speed: 0.06, phase: 0.4, h: 7 } });
  ['🪽', '🕊️', '🕊️'].forEach((e, i) => i && b.put({ e, x: 25, y: 20, ghost: true, size: 0.9, act: 'flap', orbit: { cx: 22, cy: 28, r: 9 + i, speed: 0.3, phase: i * 0.06, h: 5 + i * 0.3 } }));
  stand(b, 33, 44, sign('熊猫谷', 0x2f5d2a), { ghost: true, size: 2, off: [0, 1.4, 0], sway: 0.4 });

  return b.finish({
    name: t('山里', 'The Mountains'), tagline: t('一幅还没干的画', 'a painting that hasn’t dried'), bg: 0xbcd8d4, sky: [0xfff0d8, 0x8fc0c4], vignette: 'rgba(40, 90, 90, 0.35)', ambient: 0.74, far: 2,
    look: { tint: 0xfffaf0, disc: [0.3, 0.7, 0.07, 0.8, 0xfff2cc] },
    weather: { n: 24, e: (_x, _y, i) => (i % 3 ? '🌸' : '🍃'), kind: 'fall', size: 0.24, speed: 0.5, wind: 0.8 },
    frames: [
      { box: [2, 5, 47, 14], frame: { yaw: 18, pitch: 26, dist: 27, lens: 36 } },
      { box: [33, 33, 46, 47], frame: { pitch: 48, dist: 18 } },
      { box: [35, 22, 42, 27], frame: { yaw: 40, pitch: 34, dist: 18 } },
    ],
    opening: (_g, _s, first) => (first ? [
      { cut: { on: [25, 24], yaw: 20, pitch: 10, dist: 42, lens: 12, blur: 0.5, up: 6 } },
      { cam: [{ on: [24, 20], yaw: -10, pitch: 16, dist: 34, lens: 26, up: 4, blur: 0.2 }, { on: [27, 36], yaw: -40, pitch: 12, dist: 20, lens: 46, up: 1.6, blur: 0.5 }, { on: 'player', yaw: 30, pitch: 42.4, dist: 23, lens: 30, up: 0, blur: 0 }], for: 8.5, and: true },
      { wait: 2.2 },
      { caption: t('江作青罗带，山如碧玉簪。', 'The river is a green silk sash. The hills are hairpins of jade. (Han Yu, about the year 820)'), for: 5 },
      { walk: [[31, 46]], pace: 0.32 },
    ] : [{ cut: { on: 'player', yaw: 80, pitch: 14, dist: 18, lens: 44, blur: 0.5, up: 0.6 } }, { cam: { yaw: 30, pitch: 42.4, dist: 23, lens: 30, blur: 0, up: 0 }, for: 2, and: true }, { walk: [[31, 47]], pace: 0.28 }]),
  });
}
