import { blend, grain, inlay, keep, paint, puffTree, SceneBuilder, Surf, type G, type LegendFn, type SceneData } from '../art';
import { ink } from '../../../engine/ink';
import { caught, crowd, four, gold, hall, LATTICE, red, relief, sign, spell, stand, stroll, t, take, way, who } from './kit';
import { MAN } from './lane';

// 新城. Everything is lit and nobody has gone home. A robot shaped like 丁 would like to be a lamp.
const W = 50, H = 46;
const NEON = [0xff3d7a, 0x2fe0ff, 0xffb52e, 0x8a5cff, 0x3dffa0, 0xff6a3a];
const WORDS = ['未来已来', '火锅', '网吧', '二十四小时', '量子茶馆', '好吃', '机器人诊所', '云端', '麻将', '欢迎光临', '夜市', '梦想有限公司', '快递', '修手机', '星际旅行社', '豆浆油条'];

/** A tower of lit windows, perhaps with its name down the corner of it. */
function tower(b: SceneBuilder, x: number, y: number, w: number, d: number, h: number, salt: number) {
  const c = NEON[salt % NEON.length];
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const m = Math.min(i, j, w - 1 - i, d - 1 - j);
    b.clearAt(x + i, y + j);
    b.ground(x + i, y + j, h + m * 0.8, grain(b, x + i, y + j, blend(0x232848, 0x3b4478, b.r(salt, 1)), 0.03), false, (salt & 1) ? Surf.Lacquer : Surf.Ground);
    b.get(x + i, y + j)!.glyph = { side: [ink('▪', { color: 0xffe0a0 }), ink('▪', { color: 0x9fdcff }), ink('▪', { color: 0x46508a }), ' ', ink('▬', { color: 0xffc878 })], paint: true, glow: 1 };
  }
  const s = WORDS[salt % WORDS.length], T = b.get(x + w - 1, y + d - 1)!;
  if ([...s].length < h) { T.glyph = { side: [...s].map((ch) => ink(ch, { color: c, face: 'hei' })), read: true, paint: true, glow: 1.2 }; T.color = 0x12142c; }
  inlay(b, x + (w - 1) / 2, y + (d - 1) / 2, '🔴', 0.4, 0, { glow: 2 });
}
const city: LegendFn = (b, x, y) => {
  const u = ((x % 8) + 8) % 8, v = ((y % 8) + 8) % 8, k = Math.floor(x / 8) * 5 + Math.floor(y / 8) * 11;
  if (u > 5 || v > 5) return b.ground(x, y, 0, grain(b, x, y, (u === 6 && y & 1) || (v === 6 && x & 1) ? 0xffb860 : 0x23264a, 0.03), false, u === 6 || v === 6 ? Surf.Glow : Surf.Ground);
  const south = y > 40 ? 0.25 : 1;
  b.ground(x, y, (3 + b.r(k, 3) * 9) * south + (b.r(k, 4) < 0.5 ? Math.min(u, v, 5 - u, 5 - v) * 0.9 : 0), grain(b, x, y, blend(0x1d2142, 0x3a4276, b.r(k, 5)), 0.03), false);
  b.get(x, y)!.glyph = { side: [ink('▪', { color: 0xffe0a0 }), ink('▪', { color: 0x9fdcff }), ' ', ' ', ink('▪', { color: 0x46508a })], paint: true, glow: 1 };
};

export function neon(): SceneData {
  const b = new SceneBuilder('neon', W, H, 2049);
  b.beyond(city);
  paint(b, city);
  const slab: LegendFn = (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, (x + y) & 1 ? 0x4a5080 : 0x454b78, 0.03), true);
  const road: LegendFn = (b, x, y) => b.ground(x, y, 0.15, grain(b, x, y, 0x2c3058, 0.03), true);
  b.rect(2, 4, 47, 42, slab);

  // ---- two streets and the crossing
  b.rect(2, 21, 47, 24, road);
  b.rect(22, 4, 25, 42, road);
  for (let x = 4; x < 47; x += 3) if (Math.abs(x - 23.5) > 4) b.ground(x, 22, 0.15, 0xffc04a, true, Surf.Glow);
  for (let i = 0; i < 4; i += 2) { for (const x of [20, 27]) b.ground(x, 21 + i, 0.15, 0xe8ecff, true); for (const y of [19, 26]) b.ground(22 + i, y, 0.15, 0xe8ecff, true); }
  for (let y = 21; y <= 24; y++) for (let x = 22; x <= 25; x++) b.ground(x, y, 0.2, NEON[(x + y) % 6], true, Surf.Glow);
  relief(b, ink('未', { color: 0x2fe0ff, face: 'hei' }), 23.5, 8, 0.15, 3.4, 'top', { glow: 1 });
  relief(b, ink('来', { color: 0xff3d7a, face: 'hei' }), 23.5, 11.7, 0.15, 3.4, 'top', { glow: 1 });

  // ---- tall things to the north, low things to the south, so you can always see where you are
  ([[3, 5, 5, 5, 8], [3, 12, 5, 6, 6], [15, 5, 5, 4, 9], [15, 13, 5, 5, 6], [28, 5, 5, 4, 10], [43, 5, 5, 6, 8], [43, 14, 5, 5, 6]] as const).forEach(([x, y, w, d, h], i) => tower(b, x, y, w, d, h, i));
  relief(b, ink('梦', { color: 0xff3d7a, face: 'hei' }), 17, 8, 5.4, 3.8, 'south', { glow: 1 });
  relief(b, ink('光', { color: 0x2fe0ff, face: 'hei' }), 30, 8, 6, 4, 'south', { glow: 1 });
  relief(b, ink('食', { color: 0xffb52e, face: 'hei' }), 5, 17, 3.2, 3.4, 'south', { glow: 1 });
  relief(b, ink('茶', { color: 0x3dffa0, face: 'hei' }), 17, 17, 3.4, 3.2, 'south', { glow: 1 });
  relief(b, ink('夜', { color: 0x8a5cff, face: 'hei' }), 45, 18, 3.4, 3.4, 'south', { glow: 1 });
  relief(b, ink('龙', { color: 0xff6a3a, face: 'hei' }), 7, 7, 4.6, 3.4, 'east', { glow: 1 });

  // ---- between the towers, a temple nobody would sell
  b.rect(9, 5, 13, 18, (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, 0x8a7a68, 0.05), true, Surf.Brick));
  hall(b, 9, 5, 5, 4, { wall: 0xa8301f, wallSkin: Surf.Lacquer, roof: 0x3e6f5a, h: 1.4, rise: 1.1, windows: LATTICE, ridge: ['🐲', '🐲'] });
  stand(b, 11, 10, '🪔', { size: 1.1, glow: 5, name: t('香炉', 'Incense'), poke: (g, p) => { g.note(0, 'bell'); g.burst(p.x, p.y, ['💨'], 8, { up: 1, speed: 0.8, gravity: -0.6 }); } });
  who(b, 10, 12, '🧓🏻', t('看庙的人', 'The temple keeper'), [t('开发商来了七回。第八回，他是来上香的。', 'The developers came seven times. The eighth time, one of them came to light incense.'), t('旁边的楼比我们高。没关系，影子借我们乘凉。', 'The towers are taller. That’s all right. We get the shade.')]);
  puffTree(b, 12, 14, { trunk: 0x5c4234, h: 2.2, r: 1.2, n: 12, size: 0.9, leaves: ['🍂', '🌳', '🌳'], fall: ['🍂'] });
  keep(b, 9, 11, red('人'));
  stand(b, 13, 11, '🐈', { size: 0.8, act: 'look', name: t('庙里的猫', 'Temple cat'), poke: (g, p) => { g.note(5, 'flute'); g.burst(p.x, p.y, ['💤'], 3); } });

  // ---- the lab
  b.rect(34, 5, 42, 18, (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, (x + y) & 1 ? 0xdfe6f8 : 0xcfd8f0, 0.02), true));
  b.rect(34, 4, 42, 4, (b, x, y) => { b.ground(x, y, 3, 0xbfe4ff, false, Surf.Glass); });
  relief(b, ink('心', { color: 0xff3d7a, face: 'hei' }), 38, 14, 0.25, 3, 'top', { glow: 0.8 });
  stand(b, 38, 5, sign('手工实验室', 0x10304a, 0x7ff0ff), { ghost: true, size: 3, off: [0, 2.6, 0], sway: 0, fx: 'lit' });
  stand(b, 39, 10, '🦾', { key: 'arm', size: 1.5, act: 'robot', name: t('机器手', 'The robot hand'), talk: async (_g, say) => {
    await say(t('它握着一支毛笔。纸上写满了同一个字：“稳”。', 'It’s holding a writing brush. The paper’s covered in one character, over and over: 稳, “steady”.'));
  } });
  stand(b, 39.6, 10.2, '🖌️', { ghost: true, size: 0.7, off: [0, 0.6, 0.3] });
  for (const [x, y, e] of [[35, 7, '🖥️'], [36, 7, '🖥️'], [35, 9, '🔬'], [41, 7, '🛰️'], [41, 12, '🧲'], [35, 13, '🔋'], [41, 15, '🧬']] as const) stand(b, x, y, e, { size: 1, name: t('实验室里的东西', 'Lab things'), poke: (g, p) => { g.note((x + y) % 9, 'pluck'); g.burst(p.x, p.y, ['⚡', '0️⃣', '1️⃣'], 6, { size: 0.35 }); } });
  who(b, 37, 10, MAN.e, MAN.name, async (g, say, me) => {
    if (g.flag('manman')) {
      if (four(g) < 4) return say(t('票我买好了，两张。你先把字找齐，我等你。', 'I’ve got the tickets. Two. Find the rest of the characters first. I’ll wait.'));
      await say(t('四个都齐了？走，车站。', 'All four? Come on. The station.'));
      return;
    }
    if (!g.flag('brush')) return say(t('稍等，我这个手……总是抓不稳。', 'One second, this hand… it won’t hold still.'));
    await say(t('你好。……等等。你手里那支笔。', 'Hi. …Hold on. That brush.'));
    await say(t('笔杆上有个牙印。我五岁咬的。', 'There’s a tooth mark on the handle. I was five.'));
    const i = await g.choose(me, t('奶奶……她还好吗？', 'Is Grandma… all right?'), [t('她让我说，什么都好', 'She told me to say everything’s fine'), t('她的手在抖', 'Her hand shakes')]);
    if (!i) {
      await say(t('那就是不好。她说“都好”，从来都是不好。', 'Then it isn’t. When she says “fine”, it never is.'));
      await say(t('是手吧？', 'It’s her hand, isn’t it?'));
    }
    await say(t('我知道。去年视频，她把手藏到桌子底下。我就开始做这个。', 'I know. Last year on video she kept it under the table. That’s when I started on this.'));
    await say(t('做了一年。能写字了，写得很稳。可是……稳得没有一个字像她。', 'A year. It can write now, and it’s perfectly steady. So steady that nothing it writes looks like hers.'));
    await say(t('我跟她说今年忙，不回了。她说：不用回来。', 'I told her I was too busy to come back this year. She said: no need to.'));
    const j = await g.choose(me, t('她真是这么想的吗？', 'Did she mean it?'), [t('她门上空着一个字', 'There’s a gap on her door'), t('你说忙，是真的吗？', 'Did you mean “busy”?')]);
    await say(j ? t('……不是。我怕回去，她看见我看见她的手。', '…No. I was afraid that if I went, she’d see me seeing her hand.') : t('哪个字？……她没说？她当然没说。', 'Which one? …She didn’t say? No. She wouldn’t.'));
    await say(t('还有一趟车。除夕的最后一趟。', 'There’s one more train. The last one tonight.'));
    g.set('manman');
    g.burst(37, 10, ['🎫', '✨'], 10, { up: 1 });
    await say(four(g) < 4 ? t('我去收拾东西。你把字找齐，咱们车站见。', 'I’ll pack. You find the rest, and I’ll see you at the station.') : t('走吧。街那头，一直往南。', 'Let’s go. Down the street, straight south.'));
  }, { key: 'manl', size: 1.1, landmark: true, act: 'nod', when: (g) => !g.flag('aboard'), mark: (g) => (g.flag('manman') ? null : '❗') });

  // ---- 丁
  const here = (g: G) => !caught(g, '灯');
  stand(b, 24, 19, ink('丁', { color: 0xc8d4f0, face: 'hei' }), { key: 'ding', size: 2, fx: 'neon', act: 'robot', landmark: true, glow: 2, name: t('小丁，机器人', 'Ding, a robot'), mark: (g) => (caught(g, '火') && here(g) ? '❗' : null), when: here, talk: async (g, say, me) => {
    await say(t('你好。我叫丁。我的形状就是我的名字。这样比较省事。', 'Hello. I am Ding. I am shaped like my name. It saves time.'));
    if (!caught(g, '火')) return say(t('我想当一盏灯。说明书上写：“另需：火。”没有附赠。', 'I would like to be a lamp. The manual says: “Fire not included.”'));
    await say(t('检测到：你的袖子里，有火。', 'Detecting: fire, up your sleeve.'));
    const i = await g.choose(me, t('可以分我一点吗？', 'May I have some?'), [t('给你', 'Here'), t('给了你，我还有吗？', 'If I give it to you, will I still have it?')]);
    if (i) await say(t('正在计算……火的特点：分给别人，自己不少。我查了三遍。别的东西都不是这样。', 'Calculating… A property of fire: you can give it away and still have all of it. I checked three times. Nothing else I know of does that.'));
    await say(t('等一下。还有一样东西也是。我的数据库里，把它归在“奶奶”那一类。', 'Wait. There is one other. My database files it under “grandmothers”.'));
    await take(g, '灯', t('丁，加上火。', '丁 with a little fire 火 beside it.'), [24, 19]);
  } });
  stand(b, 24, 19, '👀', { ghost: true, size: 0.75, off: [0, 1.05, 0.12], act: 'robot', when: here });
  who(b, 24, 19, ink('灯', { color: 0xffc84a, face: 'hei' }), t('小丁，一盏灯', 'Ding, a lamp'), [t('我亮了。大家经过的时候，脸都变好看了。', 'I am lit. When people walk past, their faces get better.'), t('电量：够。火：够。朋友：正在增加。', 'Battery: enough. Fire: enough. Friends: increasing.')], { size: 2, fx: 'lit', glow: 8, act: 'robot', when: (g) => caught(g, '灯') });

  // ---- south-west: a park, where the robots do tai chi
  b.rect(3, 27, 19, 41, (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, b.n(x, y, 0.2, 4) > 0 ? 0x2f7a6a : 0x2a6a66, 0.04), true, Surf.Meadow));
  b.glade(8, 37, 3, (b, x, y) => b.ground(x, y, 0.05, 0x2a4a7a, false, Surf.Mirror));
  for (let i = 0; i < 9; i++) stand(b, 8 + (i % 3) * 3, 28 + Math.floor(i / 3) * 2, i === 1 ? '👴🏻' : '🤖', { size: 1.1, act: 'taichi', name: i === 1 ? t('太极师傅', 'Tai chi master') : t('学太极的机器人', 'Robot, learning tai chi'), talk: async (_g, say) => { await say(i === 1 ? t('它们动作全对。就是太对了。我正教它们怎么错一点。', 'They’ve got every move exactly right. That’s the trouble. I’m teaching them to get it a bit wrong.') : t('正在学习：慢。进度：很慢。很好。', 'Learning: slowness. Progress: slow. Good.')); } });
  for (const [x, y] of [[4, 28], [18, 34], [13, 40], [4, 33]]) puffTree(b, x, y, { trunk: 0x3a3558, h: 2, r: 1.1, n: 11, size: 0.85, leaves: ['🌸', '🪻', '🌸'], fall: ['🌸'] });
  stand(b, 8, 37, '🪷', { ghost: true, size: 1.3, glow: 2 });
  who(b, 13, 37, '👩🏻‍🎤', t('直播的姑娘', 'Streamer'), [t('家人们！……其实现在只有一个人在看。妈，早点睡。', 'Hello, everyone! …There’s only one person watching, actually. Mum, go to bed.')], { act: 'laugh' });
  spell(b, { c: '雨', flag: 'yu', x: 16, y: 31, name: t('雨', 'Rain'), film: [{ cam: [{ on: [23, 23], yaw: 70, pitch: 9, dist: 18, lens: 46, blur: 0.5, up: 0.8 }, { yaw: 20, pitch: 22, dist: 26, lens: 34, blur: 0 }], for: 4.6, and: true }, { wait: 1.4 }, { caption: t('下雨了。整座城市，多了一座倒着的。', 'It rains, and the city has another one under it, upside down.'), for: 3.6 }] });
  keep(b, 19, 40, red('雨'), { when: (g) => g.flag('yu') });

  // ---- south-east: the night market
  b.rect(28, 27, 47, 41, (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, (x + y) & 1 ? 0x6a4468 : 0x5f3d60, 0.03), true));
  ([[29, 29, '火锅', '🍲', '🌶️', '👨🏻‍🍳', '辣度分三种：微辣、辣、你确定吗。', 'It comes in three strengths: mild, hot, and “Are you sure?”'], [35, 29, '奶茶', '🧋', '🫧', '👩🏼‍🍳', '半糖、少冰、加一点回家的心情。没有这个选项？我给你加。', 'Half sugar, less ice, and a little homesickness. Not on the menu? I’ll put it in.'], [29, 34, '烧烤', '🍢', '🔥', '🧑🏻‍🍳', '撸串的时候，没有人谈工作。这是法律。', 'Nobody talks about work over skewers. It’s the law.'], [35, 34, '抓娃娃', '🧸', '🎮', '🤖', '我让爪子松一点。这是程序规定的。……好吧，这次不松。', 'I am programmed to let go. …Fine. Not this time.']] as const).forEach(([x, y, name, a, c, cook, zh, en], i) => {
    for (let k = 0; k < 4; k++) { b.ground(x + k, y, 0.9, NEON[(i + k) % 6], false, k & 1 ? Surf.Ground : Surf.Glow); if (k < 3) stand(b, x + k + 0.2, y, k & 1 ? c : a, { ghost: true, size: 0.85 }); }
    who(b, x + 3, y - 1, cook, t(name, ['Hotpot', 'Bubble tea', 'Barbecue', 'Claw machine'][i]), [t(zh, en)], { act: 'cook' });
    stand(b, x + 1.4, y, sign(name, 0x160f33, NEON[i + 1]), { ghost: true, size: 1.7, off: [0, 1.6, -0.2], sway: 0.4, fx: 'lit', glow: 4 });
  });
  who(b, 33, 37, '🛵', t('外卖小哥', 'Delivery rider'), [t('最后一单。地址写的是“我妈家”。是我自己下的单。', 'Last order of the night. The address says “Mum’s”. I placed it myself.')], { size: 1.2, act: 'trot' });
  who(b, 31, 39, '👾', t('游戏厅的老怪物', 'An old arcade monster'), [t('一九八七年就在这儿了。大家都打过我。没关系，都是熟人。', 'I’ve been here since 1987. Everybody’s beaten me up. It’s fine. I know them all.')], { act: 'robot' });
  keep(b, 33, 41, red('电'));
  // a low roof you can only fly to
  tower(b, 41, 31, 6, 6, 3.4, 9);
  for (let y = 31; y <= 36; y++) for (let x = 41; x <= 46; x++) { const T = b.get(x, y)!; T.h = 3.4; T.walk = true; T.color = grain(b, x, y, 0x3f4a86, 0.04); }
  keep(b, 44, 32, red('月'));
  stand(b, 42, 33, '🔭', { size: 1.1, name: t('望远镜', 'A telescope'), poke: (g, p) => { g.note(8, 'bell'); g.burst(p.x, p.y, ['🌙', '⭐'], 8, { up: 1.5 }); } });
  who(b, 45, 35, '👩‍🚀', t('休假的宇航员', 'Astronaut on leave'), [t('从上面看，地球晚上是亮的。我就找最亮的那一小块，挥挥手。我妈说她看见了。', 'From up there the Earth is lit at night. I find the brightest little patch and wave. My mother says she saw me.')]);
  spell(b, { c: '飞', flag: 'fei', x: 39, y: 37, name: t('飞', 'Fly'), film: [], then: async (g) => {
    g.glide(43, 34, 7, 2);
    await g.play([{ cam: [{ on: 'player', yaw: 110, pitch: -4, dist: 12, lens: 54, blur: 0.4, up: 0.4 }, { yaw: 150, pitch: 12, dist: 30, lens: 40, up: 2, blur: 0 }], for: 5, and: true }, { wait: 2.2 }, { caption: t('每一扇亮着的窗，都有一个人还没睡。', 'Behind every lit window there’s somebody still up.'), for: 4 }]);
  } });
  stand(b, 39, 37, gold('飞'), { size: 1.3, fx: 'lit', glow: 3, name: t('飞', 'Fly'), when: (g) => g.flag('fei'), poke: (g) => g.glide(43, 34, 6, 1.6) });
  stand(b, 41, 36, gold('落'), { size: 1.2, fx: 'lit', glow: 3, name: t('落下来', 'Come down'), poke: (g) => g.glide(38, 38, 4, 1.3) });

  // ---- along the pavements
  ([['欢迎', 29, 18], ['好运', 33, 25], ['快乐', 12, 25], ['发财', 18, 19], ['加油', 41, 25], ['早安', 5, 25]] as const).forEach(([s, x, y], i) => {
    b.ground(x, y, 2.2, 0x1a1c3c, false);
    b.get(x, y)!.post = { base: 0.25, color: 0x454b78, width: 0.14 };
    stand(b, x, y, ink(s, { plate: 'sign', color: NEON[i], paper: 0x0e1028, edge: NEON[i], face: 'hei' }), { ghost: true, size: 2.1, off: [0, -0.35, 0], sway: 0, fx: 'lit', glow: 3.4 });
  });
  for (const [x, y, e] of [[10, 19, '🪴'], [14, 19, '🏧'], [30, 19, '🪴'], [32, 19, '🛴'], [34, 25, '🥤'], [38, 25, '🪴'], [45, 25, '🛴'], [8, 25, '📮'], [16, 25, '🪴'], [28, 15, '🗿'], [31, 13, '🛒'], [20, 10, '🪴'], [27, 8, '🪴'], [20, 6, '🛵'], [32, 10, '🪧'], [33, 16, '🪴'], [21, 30, '🪴'], [21, 36, '🪴'], [27, 33, '🛴'], [27, 39, '🪴']] as const) stand(b, x, y, e, { size: 1, name: t('街上的东西', 'On the pavement'), poke: (g, p) => { g.note((x + y) % 9, 'pluck'); g.burst(p.x, p.y, ['✨', '⚡'], 6); } });
  for (let y = 5; y < 20; y += 3) for (const x of [21, 26]) b.ground(x, y, 0.25, NEON[(x + y) % 6], true, Surf.Glow);
  for (let y = 28; y < 42; y += 3) for (const x of [21, 26]) b.ground(x, y, 0.25, NEON[(x + y) % 6], true, Surf.Glow);
  // two carp the size of buses, made of light
  for (const [i, e] of ['🐠', '🐟'].entries()) b.put({ e, x: 24, y: 22, ghost: true, size: 4.2, fx: 'holo', faces: 'left', act: 'swing', glow: 5, track: { pts: Array.from({ length: 28 }, (_, k): [number, number] => [24 + Math.cos(k * 0.2244) * 11, 21 + Math.sin(k * 0.4488) * 6]), speed: 1.5, phase: i / 2, up: 4.6 + i } });

  // ---- things that fly, things that run
  ['🚁', '🛸', '🛩️', '📦', '🛸', '🛰️'].forEach((e, i) => b.put({ e, x: 24, y: 22, ghost: true, size: 1.1, glow: i % 2 ? 2 : undefined, orbit: { cx: 24, cy: 20, r: 9 + i * 2.4, speed: 0.3 - i * 0.03, phase: i * 0.17, h: 6 + (i % 3), tilt: 0.6 } }));
  for (let i = 0; i < 7; i++) b.put({ e: i === 0 ? '🚅' : '🚃', x: 24, y: 10, ghost: true, size: 1.5, faces: 'left', track: { pts: [[-6, 20], [56, 20], [56, 3], [-6, 3]], speed: 8, phase: 1 - i * 0.0098, up: 4.4 } });
  crowd(b, [[3, 24], [46, 24], [46, 21.6], [3, 21.6]], ['🚗', '🚕', '🛵', '🚌', '🚙', '🚲', '🛺'], { speed: 3.2, act: 'swing', size: 1.25 });
  crowd(b, stroll([[4, 20], [19, 20], [28, 20], [46, 20]], 0.2), ['🚶🏻', '🤖', '🧑🏻‍💼', '👩🏻‍💼', '🦿', '🐕', '🧑🏻‍🚀', '💃🏻', '🦸🏻', '👨🏻‍💻'], { speed: 1.1 });
  crowd(b, stroll([[26.5, 40], [26.5, 28]], 0.4), ['👫🏻', '🧍🏻‍♀️', '🤖', '🧳', '👩🏻‍🎓'], { speed: 1 });
  who(b, 20, 25, '👮🏻‍♀️', t('交警', 'Traffic officer'), [t('红灯停，绿灯行，黄灯……想想家里人。', 'Red, stop. Green, go. Amber… think of your family.')], { act: 'wave' });
  who(b, 28, 25, '🧑🏻‍💼', t('加班的人', 'Working late'), [t('我在等电梯。等了三年了。', 'I’m waiting for the lift. Three years now.'), t('PPT 写完了。最后一页我写的是：“谢谢，我要回家了。”', 'Finished the slides. The last one says: “Thank you. I’m going home.”')]);

  // when it rains, the streets turn to glass
  for (let y = 4; y <= 41; y++) for (let x = 2; x <= 47; x++) { const T = b.get(x, y)!; if (T.walk && T.h < 0.3 && T.surf === Surf.Ground && !T.inside) b.lift(x, y, 'yu', T.h, { surf: Surf.Mirror, color: blend(T.color, 0x5a78c8, 0.35) }); }

  // ---- ways out
  way(b, 3, 23, '🚇', 'lane', 'neon', '胡同', t('坐地铁回胡同', 'The metro back to the lane'));
  b.rect(21, 42, 26, 42, (b, x, y) => b.ground(x, y, 0.25, 0xdfe6f8, x === 24, Surf.Marble));
  stand(b, 24, 42, '🚄', { size: 2.3, landmark: true, sway: 0, glow: 5, name: t('回家的火车', 'The train home'), mark: (g) => (four(g) === 4 && g.flag('manman') && !g.flag('aboard') ? '❗' : null), talk: async (g, say) => {
    if (g.flag('done')) return say(t('末班车开走了。没关系，你已经到家了。', 'The last train’s gone. Never mind. You’re home already.'));
    if (!g.flag('manman')) return say(t('末班车，开往所有人的家。还没到点。', 'The last train, calling at everybody’s home. It isn’t time yet.'));
    if (four(g) < 4) return say(t('小满在站台上跺脚取暖。“字找齐了吗？我不急。我一点都不急。”', 'Xiaoman’s on the platform, stamping her feet. “Got them all? I’m not in a hurry. Not at all in a hurry.”'));
    await say(t('“走吧。再不走，我又要想出一个忙的理由了。”', '“Come on. Before I think of another reason to be busy.”'));
    g.travel('train', 'start');
  } });
  stand(b, 24, 42, sign('新城站'), { ghost: true, size: 2.8, off: [0, 2.3, 0], sway: 0, fx: 'lit' });
  b.spawn('start', 6, 23);

  return b.finish({
    name: t('新城', 'The New City'), tagline: t('灯最多的地方', 'where most of the lights are'), bg: 0x141238, sky: [0x7a2f8c, 0x100e30], vignette: 'rgba(10, 0, 40, 0.6)', ambient: 0.66,
    look: (g) => ({ dark: 0.3, lamp: 6, lampColor: 0xffa8e0, tint: 0xe8e4ff, stars: 0.5, aurora: g.flag('yu') ? 0.3 : 0 }),
    weather: { n: 60, e: (_x, _y, i) => (i % 5 === 0 ? '✨' : RAIN.on ? '💧' : null), kind: 'fall', size: 0.18, speed: 2.4, wind: 0.2 },
    frames: [
      { box: [34, 5, 42, 18], frame: { yaw: 14, pitch: 42, dist: 18 } },
      { box: [9, 9, 13, 18], frame: { yaw: 8, pitch: 40, dist: 17, lens: 36 } },
      { box: [41, 31, 46, 36], frame: { yaw: 40, pitch: 22, dist: 26, lens: 40 } },
      { box: [20, 13, 27, 20], frame: { yaw: 0, pitch: 34, dist: 23, lens: 28 } },
    ],
    drones: () => SHOW,
    onEnter: (g) => void (RAIN.on = g.flag('yu')),
    onStep: (g) => void (RAIN.on = g.flag('yu')),
    opening: (_g, _s, first) => (first ? [
      { cut: { on: 'player', yaw: 64, pitch: 3, dist: 9, lens: 62, roll: 9, blur: 0.8, up: 1 } },
      { cam: [{ yaw: 20, pitch: -9, dist: 15, up: 3.4, roll: 4, blur: 0.3, lens: 60 }, { on: [23, 14], yaw: 4, pitch: 14, dist: 40, lens: 34, up: 5, roll: 0, blur: 0 }], for: 6, and: true },
      { wait: 1.6 },
      { caption: t('新城。这里的灯，从来不关。', 'The new city. Here they never turn the lights off.'), for: 3.8 },
      { cam: { on: 'player', yaw: 30, pitch: 42.4, dist: 23, lens: 30, up: 0 }, for: 3, and: true },
      { walk: [[10, 23]], pace: 0.28 },
    ] : [{ cut: { on: 'player', yaw: 80, pitch: 12, dist: 16, lens: 52, roll: 5, blur: 0.5, up: 0.8 } }, { cam: { yaw: 30, pitch: 42.4, dist: 23, lens: 30, roll: 0, blur: 0, up: 0 }, for: 2, and: true }, { walk: [[8, 23]], pace: 0.26 }]),
  });
}
const RAIN = { on: false };
const SHOW = { at: [24, -6, 15] as [number, number, number], size: 13, show: ['龙', '人', '福', '山', '灯', '春'], every: 6, colors: [0xff4a6a, 0x46e0ff, 0xffc23a, 0x9a7aff], n: 230 };
