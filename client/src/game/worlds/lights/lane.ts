import { blend, garland, grain, keep, paint, puffTree, SceneBuilder, step, Surf, type G, type LegendFn, type SceneData } from '../art';
import { ink } from '../../../engine/ink';
import type { Film } from '../../cinema';
import type { Speaker } from '../../types';
import { arch, banner, brush, caught, crowd, done, FIVE, four, fu, gold, hall, inlay, INK, lanterns, LATTICE, MARBLE, red, RED, relief, reveal, sign, spell, stand, stroll, t, take, TILE, WALKERS, way, who } from './kit';

// 胡同. A lane of courtyards on the last night of the year. Seen from above, Grandma Chen's house is the character 回.
const W = 52, H = 46, PAVE = 0.25;
export const NANA: Speaker = { e: '👵🏻', name: t('陈奶奶', 'Grandma Chen') };
export const MAN: Speaker = { e: '👩🏻‍💻', name: t('小满', 'Xiaoman') };

/** Roofs, and the alleys between them, for as far as there is a city. */
const roofs: LegendFn = (b, x, y) => {
  const u = (((x + Math.floor(y / 14) * 3) % 9) + 9) % 9, v = ((y % 7) + 7) % 7;
  if (u > 6 || v > 4) return b.ground(x, y, 0, grain(b, x, y, 0x6b6c74, 0.05), false, Surf.Brick);
  const k = 1 - Math.abs(v - 2) / 2, snow = b.n(x, y, 0.2, 4) > 0.15 && k > 0.4;
  b.ground(x, y, 1.5 + k * 1.0, grain(b, x, y, snow ? 0xdfe6f2 : TILE, 0.05), false, snow ? Surf.Ground : Surf.Glaze);
  const T = b.get(x, y)!;
  T.post = { base: 1.2, color: grain(b, x, y, 0x84838a, 0.04), width: 0.975, surf: Surf.Brick };
  if (b.r(Math.floor(x / 3), y, 8) < 0.6) T.glyph = { side: LATTICE, paint: true, glow: 1 };
};

// ---- the dance: 火 calls a direction, and you go that way
const WAYS: [string, string, number, number][] = [['前', 'forward', 0, -1], ['后', 'back', 0, 1], ['左', 'left', -1, 0], ['右', 'right', 1, 0]];
const ORDER = [0, 1, 2, 3, 0, 2, 1, 3];
const dance = { on: false, i: 0, x: 0, y: 0 };
const call = () => WAYS[ORDER[dance.i % ORDER.length]];
function dancing(g: G, x: number, y: number) {
  const dx = x - dance.x, dy = y - dance.y;
  dance.x = x;
  dance.y = y;
  if (!dance.on || Math.abs(dx) + Math.abs(dy) !== 1) return;
  if (x < 31 || x > 41 || y < 8 || y > 19) {
    dance.on = false;
    g.toast(t('音乐停了。王阿姨还等着你。', 'The music stops. Auntie Wang will wait.'), '🪭');
    return g.refresh();
  }
  const [c, en, wx, wy] = call();
  if (dx !== wx || dy !== wy) return g.note(0, 'drum');
  g.note(dance.i + 1, 'pluck');
  g.note(0, 'drum', 0.12);
  g.burst(x, y, [gold(c), '✨'], 7, { up: 0.8, size: 0.45 });
  if (++dance.i >= ORDER.length) {
    dance.on = false;
    g.after(0.3, () => void take(g, '火', t('火，是跳着舞的人。', 'Fire. It was a person, dancing, all along.'), [36, 10]));
  } else {
    const [n, e] = call();
    void en;
    g.caption({ zh: `${n}！`, en: e }, 4);
  }
  g.refresh();
}

export function lane(): SceneData {
  const b = new SceneBuilder('lane', W, H, 2027);
  b.beyond(roofs);
  paint(b, roofs);
  const pave: LegendFn = (b, x, y) => b.ground(x, y, PAVE, grain(b, x, y, (x + y) & 1 ? 0xbcaea2 : 0xb0a399, 0.03), true, Surf.Brick);
  const flag: LegendFn = (b, x, y) => b.ground(x, y, PAVE, grain(b, x, y, (x + y) & 1 ? 0xcfc6b8 : 0xc2b9ab, 0.02), true);

  // ---- the lane
  // swept snow along the foot of the walls
  const snowy: LegendFn = (b, x, y) => b.ground(x, y, PAVE + 0.12, grain(b, x, y, 0xeaf0fa, 0.03), true);
  b.rect(1, 22, 50, 24, pave);
  for (let x = 4; x < 49; x += 4) inlay(b, x, 23, ink(['恭', '贺', '新', '春', '万', '事', '如', '意', '岁', '岁', '平', '安'][((x - 4) / 4) % 12], { color: 0xc9482f, face: 'kai' }), 0.95, 0, { sway: 0 });
  for (let x = 6; x < 48; x += 7) lanterns(b, x, 20.6, x + 1, 25.4, 3.5);

  // ---- 回: the courtyard
  hall(b, 8, 4, 19, 4, { windows: LATTICE, ridge: ['🐉', '🐉'] });
  hall(b, 8, 8, 4, 9, { turn: true, windows: LATTICE });
  hall(b, 23, 8, 4, 9, { turn: true, windows: LATTICE });
  hall(b, 8, 17, 8, 4, { h: 1.2, rise: 0.8 });
  hall(b, 19, 17, 8, 4, { h: 1.2, rise: 0.8 });
  b.rect(12, 8, 22, 16, flag);
  b.rect(16, 17, 18, 21, flag);
  for (let y = 10; y <= 14; y++) for (let x = 15; x <= 19; x++) if (Math.max(Math.abs(x - 17), Math.abs(y - 12)) === 2) b.ground(x, y, 0.75, grain(b, x, y, 0x8f8f94, 0.03), false, Surf.Brick);
    else b.ground(x, y, 0.5, grain(b, x, y, 0x5d7a48, 0.05), false);
  puffTree(b, 17, 12, { trunk: 0x4c3630, h: 2.4, r: 1.7, n: 18, size: 0.95, leaves: ['🌸', '🌸', '🏵️', '🌺'], name: undefined, note: 3 });
  // at the end, the whole house is written in gold
  for (let y = 4; y <= 20; y++) for (let x = 8; x <= 26; x++) {
    const T = b.get(x, y)!, ring = x < 12 || x > 22 || y < 8 || y > 16, box = Math.max(Math.abs(x - 17), Math.abs(y - 12)) === 2;
    if (ring || box) b.lift(x, y, 'hui', T.h + (T.walk ? 0 : 0.4), { color: grain(b, x, y, 0xffc23a, 0.06), surf: Surf.Mosaic });
  }
  stand(b, 16, 17, banner('天涯共此时'), { size: 1.5, when: (g) => done(g), off: [-0.4, 0.2, 0.6], ghost: true, sway: 0 });
  stand(b, 15, 21, '🦁', { tall: true, size: 1.1, fx: 'stone', name: t('石狮子', 'Stone lion'), talk: async (_g, s) => { await s(t('石狮子闻了闻你，没说什么。它守门，不管闲事。', 'The stone lion smells you and says nothing. It does doors, not gossip.')); } });
  stand(b, 19, 21, '🦁', { tall: true, size: 1.1, fx: 'stone', name: t('另一只石狮子', 'The other stone lion'), talk: async (_g, s) => { await s(t('这只说：“它就是话少。”', 'This one says, “He’s just quiet.”')); } });
  stand(b, 17, 20, sign('陈宅'), { ghost: true, size: 2.2, off: [0, 2.2, 0], sway: 0, fx: 'lit' });
  stand(b, 14, 14, '🟥', { size: 0.9, flat: true, ghost: true, off: [0, 0.02, 0] });
  stand(b, 13, 15, '🖋️', { ghost: true, size: 0.6 });
  for (const [x, y, c] of [[13, 9, '🧧'], [21, 9, '🍊'], [21, 15, '🪴'], [12, 16, '🧹']] as const) stand(b, x, y, c, { size: 0.9, ghost: c === '🧧' });
  stand(b, 20, 15, '🐈', { size: 0.75, name: t('阿黄', 'A-Huang'), act: 'look', talk: async (_g, s) => { await s(t('喵。（它坐在一张红纸上，坚决不起来。）', 'Miao. (It is sitting on a sheet of red paper, and it is not going to move.)')); } });

  const five = (g: G) => FIVE.slice(0, 4).map((c) => (caught(g, c) ? c : '□')).join(' ');
  who(b, 14, 15, NANA.e, NANA.name, async (g, say) => {
    if (done(g)) return say(t('锅里还有饺子。不吃？不吃也得吃两个。', 'There are dumplings left. Not hungry? Have two anyway.'));
    if (!brush(g)) {
      await say(t('哎，来客人了。外头冷吧？', 'Oh, a visitor. Cold out there?'));
      await say(t('每年今天，这条胡同的春联都是我写的。今年……手不听话。笔一抖，字就从纸上跑了。', 'Every year on this day I write the banners for the whole lane. This year… my hand won’t mind me. The brush shook, and the characters ran off the paper.'));
      await say(t('跑得到处都是。别人家的倒好说，自己家门上那四个，我最舍不得。', 'They went everywhere. I can manage without most of them. It’s the four for my own door I can’t spare.'));
      await say(t('万、家、灯、火。', 'Ten thousand. Homes. Lamp. Fire. Put together: every light, in every house.'));
      const i = await g.choose(NANA, t('你会写字吗？', 'Can you write?'), [t('会一点', 'A little'), t('不会', 'Not at all')]);
      await say(i ? t('不会好。不会的人，手才不抖。', 'Good. People who can’t never worry about their hands.') : t('一点就够了。字认得你，比你认得字要紧。', 'A little is plenty. It matters more that the characters know you.'));
      await say(t('拿着我的笔。看见淡淡的字，就写它。写“桥”，就有桥；写“开”，门就开。', 'Take my brush. Where you see a faint one, write it. Write “bridge” and there’s a bridge. Write “open” and the door opens.'));
      g.set('brush');
      g.give('🖌️');
      g.toast(t('有了毛笔。按 X，或者点自己', 'You have the brush. Press X, or tap yourself'), '🖌️');
      await say(t('“火”跑得最近。你听，广场上王阿姨她们放着音乐呢。它最爱凑热闹。', 'Fire didn’t get far. Hear the music? Auntie Wang’s lot are dancing in the square. It never could resist a crowd.'));
      return;
    }
    const n = four(g);
    if (n === 4) {
      await say(t('万、家、灯、火。都回来了。', 'Ten thousand, homes, lamp, fire. All back.'));
      await say(t('……门上还空着一块。没事，空着就空着吧。', '…There’s still a gap on the door. Never mind. Let it be a gap.'));
      return say(t('她在新城，忙。我跟她说了，不用回来。', 'She’s in the new city. Busy. I told her, no need to come back.'));
    }
    await say({ zh: `门上还差几个：${five(g)}`, en: `The door so far: ${five(g)}` });
    if (!caught(g, '火')) return say(t('“火”在广场上跳舞，东边。', 'Fire’s in the square, dancing. Go east.'));
    if (!caught(g, '家')) return say(g.flag('roof') ? t('有了屋顶，底下还得有点什么。古时候的人，觉得得有头猪。', 'You’ve got the roof. Something has to live under it. In the old days they thought: a pig.') : t('“家”摔成两半了。屋顶飞去了宫里。最大的屋顶，都在那儿。', 'Home broke in two. The roof of it flew off to the palace. That’s where the big roofs are.'));
    if (!caught(g, '万')) return say(t('“万”嘛，肯定往最长的地方跑了。山里那道墙。', 'Ten Thousand will have gone wherever’s longest. That wall in the mountains.'));
    return say(t('“灯”去了新城，那儿亮。……要是碰见一个叫小满的姑娘，你就说，奶奶什么都好。', 'Lamp’s in the new city, where it’s bright. …If you meet a girl called Xiaoman, tell her that her grandma’s fine. Everything’s fine.'));
  }, { key: 'nana', size: 1.15, landmark: true, mark: (g) => (!brush(g) ? '❗' : null), when: (g) => !g.flag('aboard') || done(g) });
  // …and where she stands when the train comes in
  stand(b, 17, 16, NANA.e, { key: 'nana2', size: 1.15, when: (g) => g.flag('aboard') && !done(g) });
  stand(b, 18, 22, MAN.e, { key: 'man', size: 1.05, when: (g) => g.flag('aboard') && !done(g) });
  who(b, 16, 15, '👩🏻‍🍳', MAN.name, [t('我包的饺子全散了。奶奶说，这叫“片儿汤”。', 'All my dumplings fell apart. Grandma says that’s a kind of soup.'), t('那只机器手，她试了。写完第一个字，她说：“还行，就是太稳了，不像我。”', 'She tried the robot hand. Wrote one character with it and said, “Not bad. Too steady, though. Doesn’t look like mine.”'), t('明年我也回来。不是因为有空。', 'I’m coming back next year, too. Not because I’ll have time.')], { when: done });
  who(b, 20, 10, '🤖', t('小丁', 'Ding'), [t('我负责灯。我就是灯。', 'I am in charge of the lamp. I am the lamp.'), t('奶奶教我写“丁”。两笔。我练了四万遍。', 'Grandma taught me to write my name. Two strokes. I have practised forty thousand times.')], { when: done, glow: 4, act: 'robot' });
  for (const [i, e] of ['🥟', '🥟', '🍲', '🐟', '🥢', '🍶'].entries()) stand(b, 13 + (i % 3) * 0.9, 12 + Math.floor(i / 3) * 0.9, e, { ghost: true, size: 0.7, when: done });

  // what goes on the door
  FIVE.slice(0, 4).forEach((c, i) => stand(b, [15.6, 15.6, 18.4, 18.4][i], 20.9, fu(c), { ghost: true, size: 0.95, off: [0, 1.75 - (i % 2) * 0.85, 0.15], sway: 0, when: (g) => caught(g, c), glow: 2 }));
  stand(b, 17, 20.6, fu('回'), { ghost: true, size: 1.1, off: [0, 1.2, 0.2], sway: 0, when: (g) => caught(g, '回') && !g.num('door') });
  stand(b, 17, 20.6, fu('福'), { ghost: true, size: 1.1, off: [0, 1.2, 0.2], sway: 0, when: (g) => g.num('door') > 0, look: (g) => fu(['福', '安', '梦', '爱'][g.num('door') - 1] ?? '福') });

  // ---- an alley with a well at the end of it
  b.rect(27, 5, 28, 21, pave);
  b.ground(27, 4, 1.8, 0x8a8a90, false, Surf.Brick);
  b.ground(28, 4, 1.8, 0x8a8a90, false, Surf.Brick);
  stand(b, 28, 8, '🪣', { size: 0.8, name: t('井', 'The well'), talk: async (_g, s) => { await s(t('从上面看，井口是方的。里面装着一小块天。', 'From above, the mouth of the well is a square. There’s a small piece of sky in it.')); } });
  keep(b, 27, 5, red('口'));
  who(b, 27, 12, '👴🏻', t('遛鸟的大爷', 'Old man with a bird'), [t('它会说“吃了吗”。我教了三年。现在它见谁都问。', 'It can say “Have you eaten?” Took me three years. Now it asks everybody.'), t('鸟说：“吃了吗？”', 'The bird says, “Have you eaten?”')]);
  stand(b, 27, 12, '🐦', { ghost: true, size: 0.6, off: [0.55, 0.9, 0.1] });
  stand(b, 28, 16, '🚲', { size: 1.1, ghost: true, sway: 0 });

  // ---- the square, the drum tower, and the dancers
  b.rect(30, 7, 42, 21, (b, x, y) => b.ground(x, y, PAVE, grain(b, x, y, Math.max(Math.abs(x - 36), Math.abs(y - 14)) % 3 === 0 ? 0xd8785a : 0xe6cfae, 0.02), true));
  hall(b, 31, 2, 11, 5, { wall: RED, wallSkin: Surf.Lacquer, roof: 0x2f7d6a, h: 2.8, rise: 1.7, windows: [gold('鼓'), ' ', ink('囍', { color: 0xffc766 })], ridge: ['🐲', '🐲'] });
  stand(b, 36, 7, '🥁', { size: 1.3, name: t('大鼓', 'The great drum'), poke: (g, p) => { [0, 0.16, 0.32, 0.64].forEach((w) => g.note(0, 'drum', w)); g.ripple(p.x, p.y, 1.2); g.burst(p.x, p.y, [gold('咚')], 5, { up: 1.2, size: 0.6 }); } });
  for (const [i, [x, y]] of ([[31, 10], [31, 13], [31, 16], [41, 10], [41, 13], [41, 16], [33, 8], [39, 8]] as [number, number][]).entries()) stand(b, x, y, ['💃🏻', '👩🏻‍🦳', '💃🏼', '👵🏼', '🕺🏻', '💃🏻', '👩🏻‍🦱', '👩🏼‍🦰'][i], { act: 'dance', size: 1.1, name: t('跳舞的阿姨', 'A dancing auntie'), poke: (g, p) => { g.burst(p.x, p.y, ['🪭', '🎵'], 6, { up: 1 }); g.note(2 + i, 'pluck'); } });
  stand(b, 36, 9, ink('火', { color: 0xff5a1a, face: 'kai' }), { key: 'fire', size: 2, fx: 'ember', glow: 5, act: 'dance', name: t('一个会跳舞的字', 'A character, dancing'), when: (g) => !caught(g, '火'), talk: async (g, say) => { await say(g.flag('brush') ? t('它不理你。它在跟着拍子。也许你也该跟上。', 'It takes no notice. It’s keeping time. Perhaps you should, too.') : t('它跳得正高兴。', 'It’s having a lovely time.')); } });
  stand(b, 36, 9, gold('前'), { ghost: true, size: 1.5, off: [0, 2.1, 0], fx: 'lit', sway: 0, when: () => dance.on, look: () => gold(call()[0]) });
  who(b, 39, 10, '👩🏻‍🦰', t('王阿姨', 'Auntie Wang'), async (g, say, me) => {
    if (caught(g, '火')) return say(t('你有底子！明天晚上七点，还在这儿。', 'You’ve got rhythm! Seven tomorrow, same place.'));
    if (!brush(g)) return say(t('新来的？站后排，跟着扭就行。对了，陈奶奶在找人帮忙，西边那个院子。', 'New? Stand at the back and wiggle. Oh, and Grandma Chen’s after some help. The courtyard to the west.'));
    await say(t('你想叫它下来？它只跟跳得好的走。', 'You want that one? It only goes home with good dancers.'));
    const i = await g.choose(me, t('它喊哪边，你就往哪边走一步。行不行？', 'Whichever way it calls, you take one step. All right?'), [t('来！', 'Go on, then!'), t('再等等', 'In a minute')]);
    if (i) return;
    await say(t('前，是往大鼓那边。后、左、右，你都懂。', '前 qián is forward, towards the drum. 后 hòu, back. 左 zuǒ, left. 右 yòu, right.'));
    g.warp(36, 14);
    Object.assign(dance, { on: true, i: 0, x: 36, y: 14 });
    g.refresh();
    g.caption(t('前！', 'forward'), 5);
  }, { size: 1.1, landmark: true, act: 'dance', mark: (g) => (brush(g) && !caught(g, '火') ? '❗' : null) });
  b.rect(30, 20, 32, 21, pave);

  // a small shop of everything, east of the square
  hall(b, 44, 5, 6, 6, { wall: 0xb0492f, roof: 0x3f7f78, windows: LATTICE, ridge: ['🐓'] });
  b.rect(43, 11, 49, 21, pave);
  stand(b, 46, 11, sign('杂货铺'), { ghost: true, size: 2, off: [0, 1.6, 0.2], sway: 0, fx: 'lit' });
  who(b, 46, 13, '👲🏻', t('杂货铺老板', 'The man with everything'), [t('灯笼、对联、鞭炮、酱油。要什么都有，要零钱没有。', 'Lanterns, banners, crackers, soy sauce. I’ve got everything except change.'), t('你手里那支笔，我爷爷卖给她爷爷的。', 'That brush of yours. My grandfather sold it to her grandfather.')]);
  for (const [x, y, e] of [[44, 12, '🏮'], [45, 12, '🪭'], [47, 12, '🧨'], [48, 12, '🪁'], [49, 13, '🏺'], [49, 15, '🧵'], [49, 17, '🎏']] as const) stand(b, x, y, e, { size: 0.9, name: t('年货', 'New Year things'), poke: (g, p) => { g.burst(p.x, p.y, [e, '✨'], 7); g.note(x % 7, 'pluck'); } });
  keep(b, 49, 19, red('门'));
  who(b, 44, 17, '👴🏼', t('下棋的', 'Chess player'), [t('将军。', 'Check.'), t('他想了四十分钟了。我不催，我带了瓜子。', 'He’s been thinking for forty minutes. I’m in no hurry. I brought sunflower seeds.')], { act: 'nod' });
  who(b, 47, 17, '👨🏻‍🦳', t('也是下棋的', 'Also a chess player'), [t('别说话。', 'Shh.')], { act: 'look' });
  for (const [x, y, c, k] of [[45, 17, '帅', 1], [46, 17, '将', 0], [45, 16, '炮', 1], [46, 16, '马', 0]] as const) { b.level(x, y, 0.75); b.get(x, y)!.walk = false; stand(b, x, y, ink(c, { plate: 'seal', color: k ? 0xb5261c : INK, paper: 0xf2dcae }), { flat: true, ghost: true, size: 0.95, sway: 0 }); }

  for (let x = 2; x < 50; x++) if (b.n(x, 3, 0.3, 6) > 0.02 && b.get(x, 22)?.walk && (x < 16 || x > 18)) b.rect(x, 22, x, 22, snowy);
  // ---- food, south of the lane
  b.rect(5, 25, 25, 36, pave);
  hall(b, 4, 37, 23, 3, { h: 0.9, rise: 0.7, windows: LATTICE, wall: 0xa8402c, roof: 0x5c6f74 });
  hall(b, 1, 26, 4, 10, { turn: true, h: 1, rise: 0.8, windows: LATTICE });
  const FOOD: [number, number, string, string[], string, string, string][] = [
    [7, 28, '👨🏻‍🍳', ['🥟', '🥟', '🥢'], '饺子', '今天的饺子里有一个包了硬币。谁吃到，谁有福，也谁看牙。', 'One of tonight’s dumplings has a coin in it. Whoever gets it has good luck, and then a dentist.'],
    [13, 28, '👩🏻‍🍳', ['🍜', '🌶️', '🥬'], '拉面', '面越拉越长，人越活越久。科学。', 'The longer the noodle, the longer the life. That’s science.'],
    [19, 28, '🧑🏼‍🍳', ['🦆', '🥞', '🥒'], '烤鸭', '鸭子排队比人还整齐。', 'The ducks queue better than the people do.'],
    [7, 33, '👵🏼', ['🍡', '🍓', '🍡'], '糖葫芦', '外头甜，里头酸。跟我老伴儿一样。', 'Sweet outside, sour in the middle. Same as my husband.'],
    [13, 33, '👨🏼‍🍳', ['🫓', '🥚', '🥣'], '煎饼', '加几个蛋？……两个？今天过年，我给你加三个。', 'How many eggs? …Two? It’s New Year. Have three.'],
    [19, 33, '🧑🏻‍🍳', ['🧋', '🍵', '🥮'], '茶', '左边是一千年的喝法，右边是去年的喝法。都行。', 'On the left, how we’ve had it for a thousand years. On the right, how we’ve had it since last year. Both fine.'],
  ];
  FOOD.forEach(([x, y, cook, eats, name, zh, en], i) => {
    for (let k = 0; k < 4; k++) { b.ground(x + k, y, 0.85, grain(b, x + k, y, k & 1 ? 0xc93a28 : 0xf0e0c0, 0.02), false, Surf.Ground); if (k < 3) stand(b, x + k + 0.2, y, eats[k], { ghost: true, size: 0.8, sway: 0.4 }); }
    who(b, x + 3, y - 1, cook, t(name, ['Dumplings', 'Pulled noodles', 'Roast duck', 'Candied hawthorn', 'Egg pancakes', 'Tea'][i]), [t(zh, en)], { act: 'cook' });
    stand(b, x + 1.4, y, sign(name, 0x7a1a12), { ghost: true, size: 1.5, off: [0, 1.5, -0.2], sway: 0.5, fx: 'lit', glow: 3.4 });
    stand(b, x + 0.3, y - 1, '💨', { ghost: true, size: 0.5, off: [0, 1.5, 0], sway: 3, bob: 1 });
  });
  garland(b, 5, 30.5, 25, 30.5, ['🏮', '🎐', '🏮', '🌶️'], 3.2, 0.6, 1.6, 0.6);
  for (const [x, y, e, zh, en] of [[10, 31, '👧🏻', '我数到三，它就炸。三！……二？', 'It goes off when I get to three. Three! …Two?'], [16, 31, '🧒🏻', '我爸说我属羊，所以今年归我管。', 'Dad says I’m a Goat, so this year I’m in charge.'], [24, 30, '👨🏻‍🎤', '来一段儿？刚学的，还没学完。', 'A tune? I’m learning it. I haven’t finished learning it.'], [24, 35, '👷🏻', '楼是我盖的。晚上站这儿一看，灯全亮了，数都数不过来。', 'I built that tower over there. At night I stand here and look at it, all lit up. More windows than I can count.']] as const) who(b, x, y, e, t('街坊', 'A neighbour'), [t(zh, en)], { act: 'laugh' });
  stand(b, 11, 31, '🧨', { size: 0.9, name: t('鞭炮', 'Firecrackers'), poke: (g, p) => { for (let i = 0; i < 9; i++) g.after(i * 0.09, () => { g.burst(p.x, p.y, ['💥', '🧧', '🔴'], 5, { up: 0.4 + i * 0.1, speed: 3, size: 0.4 }); g.note(i % 3, 'drum'); }); g.after(1, () => g.firework(p.x, p.y)); } });
  // the year changes hands
  who(b, 22, 26, '🐴', t('马', 'The Horse'), [t('跑了一整年。你来吧。', 'I’ve run the whole year. Your turn.'), t('交接单在这儿：三百六十五天，用过的。', 'Here’s the handover: three hundred and sixty-five days, used.')], { size: 1.2, fx: 'lacquer' });
  who(b, 24, 26, '🐐', t('羊', 'The Goat'), [t('我不跑。我打算慢慢走。', 'I’m not going to run. I thought I’d walk.'), t('明年要慢一点。我说了算。', 'Next year will be slower. I’ve decided.')], { size: 1.2, fx: 'gold' });

  // ---- down to the bus, past the frozen lake
  b.rect(27, 25, 30, 43, pave);
  arch(b, 27, 27, 3, '岁岁平安', '瑞雪兆丰年', '春风来故里');
  const ice: LegendFn = (b, x, y) => {
    const d = Math.hypot((x - 39.5) / 8.6, (y - 34.5) / 7);
    if (d < 1) return b.ground(x, y, 0, grain(b, x, y, blend(0xf4fbff, 0xb4d8f0, d), 0.03), true, Surf.Ice);
    b.ground(x, y, PAVE, grain(b, x, y, d < 1.12 ? 0xb9b2ac : 0xe8eef6, 0.03), true);
  };
  b.rect(31, 26, 49, 42, ice);
  hall(b, 34, 25, 15, 1, { h: 0.5, rise: 0.1 });
  for (const [x, y] of [[32, 27], [48, 28], [48, 41], [32, 41], [40, 42]]) puffTree(b, x, y, { trunk: 0x5a4436, h: 2, r: 1.1, n: 9, size: 0.9, leaves: ['❄️', '🌾'], fall: ['❄️'] });
  crowd(b, Array.from({ length: 20 }, (_, i): [number, number] => [39.5 + Math.cos((i / 20) * 6.283) * 5.8, 34.5 + Math.sin((i / 20) * 6.283) * 4.4]), ['⛸️', '🧒🏻', '👩🏻', '🛷', '👨🏻', '🐕'], { speed: 2.2, act: 'swing' });
  // a pavilion on the ice, red on white
  for (const [x, y] of [[38, 33], [41, 33], [38, 36], [41, 36]] as const) { b.ground(x, y, 2.2, RED, false, Surf.Lacquer); b.get(x, y)!.post = { base: 0.25, color: MARBLE, width: 0.4 }; }
  wideFloor(b, 39, 33, 40, 36);
  wideFloor(b, 38, 34, 41, 35);
  stand(b, 39.5, 34.5, '🛖', { ghost: true, size: 4.2, off: [0, 1.9, 0], sway: 0, fx: 'lacquer' });
  who(b, 40, 34, '👨🏼‍🦳', t('冬泳的大爷', 'Winter swimmer'), [t('不冷！', 'Not cold!'), t('……有一点。', '…Bit cold.')], { act: 'trot' });
  stand(b, 45, 31, '🕳️', { size: 1, ghost: true, flat: true });
  spell(b, { c: '风', flag: 'feng', x: 33, y: 33, name: t('风', 'Wind'), film: [{ cam: [{ on: 'kite', yaw: 60, pitch: -2, dist: 15, lens: 46, blur: 0.4, up: 0 }], for: 2.6 }, { caption: t('风来了，雪就让开了。', 'The wind arrives, and the snow makes room.'), for: 3 }, { cam: { on: [45, 38], yaw: 10, pitch: 34, dist: 15, lens: 30, blur: 0 }, for: 1.8 }] });
  ['🪁', '🎏', '🦅', '🐉', '🪁'].forEach((e, i) => b.put({ key: i ? undefined : 'kite', e, x: 39, y: 34, ghost: true, size: 1.6, act: 'swing', when: (g) => g.flag('feng'), track: { pts: Array.from({ length: 16 }, (_, k): [number, number] => [38 + Math.cos(k / 2.546) * (7 + i), 32 + Math.sin(k / 2.546) * (5 + i)]), speed: 1.6, phase: i / 5, up: 5 + i * 0.7 } }));
  keep(b, 45, 38, red('伞'), { when: (g) => g.flag('feng') });
  inlay(b, 45, 38, '❄️', 1.6, 0, { when: (g) => !g.flag('feng') });
  who(b, 31, 37, '🐧', t('走错了的企鹅', 'A lost penguin'), [t('我以为这是南极。……饺子倒是不错。', 'I thought this was the Antarctic. …The dumplings are good, though.')]);

  // ---- the ways out
  way(b, 2, 23, gold('宫'), 'palace', 'start', '皇宫', t('去皇宫', 'To the palace'), { fx: 'gold' });
  way(b, 28, 42, '🚌', 'cliffs', 'start', '山里', t('进山的车', 'The bus to the mountains'));
  way(b, 49, 23, '🚇', 'neon', 'start', '新城', t('去新城的地铁', 'The metro to the new city'));
  b.spawn('start', 9, 23);
  b.spawn('palace', 4, 23);
  b.spawn('cliffs', 28, 40);
  b.spawn('neon', 47, 23);
  b.spawn('home', 17, 23);

  crowd(b, stroll([[6, 23], [24, 23], [46, 23]], 0.9), WALKERS, { speed: 1 });
  crowd(b, [[6, 26], [11, 26.2], [18, 26], [25, 27.5], [25, 31], [18, 30.4], [11, 30.2], [6, 31], [6, 35], [17, 35.2], [12, 35.3], [5.4, 30]], ['🚶🏻‍♂️', '🧑🏻‍🎄', '👩🏻‍🦳', '👫🏻', '🛵'], { speed: 0.8 });
  crowd(b, stroll([[28.5, 40], [28.5, 29]], 0.6), ['🧳', '👨🏻', '👵🏻', '🐕‍🦺'], { speed: 0.9 });
  relief(b, gold('春', { face: 'kai' }), 36, 14, 0, 5, 'top', { glow: 0.2 });

  return b.finish({
    name: t('胡同', 'The Lane'), tagline: t('除夕，家家都亮着灯', 'New Year’s Eve, and every window lit'), bg: 0x3a3f78, sky: [0xf2956a, 0x2b2f6b], vignette: 'rgba(30, 10, 40, 0.5)', ambient: 0.66,
    look: (g) => (g.flag('hui') && !done(g) ? { dark: 0.3, lamp: 7, lampColor: 0xffc070, tint: 0xffe2c8, stars: 1, sky: [0x8a3f6a, 0x14123e] } : done(g) ? { dark: 0.22, lamp: 7, lampColor: 0xffc070, tint: 0xffe2c8, stars: 1, sky: [0xb85a6a, 0x181848], disc: [0.12, 0.8, 0.05, 0.9, 0xfff2d0] } : { dark: 0.34, lamp: 6.5, lampColor: 0xffb868, tint: 0xf4dcd8, stars: 0.5 }),
    weather: { n: 46, e: (_x, _y, i) => (i % 9 === 0 ? '🧧' : '❄️'), kind: 'fall', size: 0.22, speed: 0.7, wind: 0.4 },
    frames: [
      { box: [31, 8, 41, 19], frame: { yaw: 0, pitch: 36, dist: 19, lens: 22 }, when: () => dance.on },
      { box: [27, 5, 28, 19], frame: { yaw: 4, pitch: 50, dist: 15, lens: 40 } },
      { box: [12, 8, 22, 16], frame: { yaw: 10, pitch: 60, dist: 19 } },
      { box: [32, 28, 47, 41], frame: { yaw: 24, pitch: 34, dist: 25, lens: 26 } },
    ],
    onStep: dancing,
    drones: (g) => (g.flag('hui') ? SHOW : null),
    pulse: { every: 5, fn: (g) => { if (g.flag('hui') || g.rand() < 0.25) g.firework(10 + g.rand() * 32, 2 + g.rand() * 8); } },
    opening: (g, spawn, first) => {
      dance.on = false;
      if (g.flag('aboard') && !done(g)) return [];
      if (!first || spawn !== 'start') return reveal({ on: 'player', yaw: 80, pitch: 18, dist: 17, lens: 44, blur: 0.5, up: 0.6 }, [], [], 2);
      return OPENING;
    },
    onEnter: async (g) => {
      if (g.flag('aboard') && !done(g)) await home(g);
    },
  });
}
const wideFloor = (b: SceneBuilder, x0: number, y0: number, x1: number, y1: number) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) b.ground(x, y, step(0.25), grain(b, x, y, MARBLE, 0.02), true, Surf.Marble); };
const SHOW = { at: [17, -4, 13] as [number, number, number], size: 15, show: ['福', '家', '灯', '回', '龙', '春'], every: 7, colors: [0xffc23a, 0xff5a3a, 0x7ad0ff, 0xffffff], n: 230 };

/** Straight down on the house that spells 回, then under the lanterns and in behind you. */
const OPENING: Film = [
  { cut: { on: [17, 12], yaw: 0, pitch: 89, dist: 50, lens: 14, up: 0 } },
  { cam: { dist: 34, yaw: 14 }, for: 6, ease: 'out', and: true },
  { wait: 1.6 },
  { caption: t('除夕。再忙的人，今晚也想着一个地方。', 'New Year’s Eve. However busy they are, everybody is thinking of one place tonight.'), for: 4.2 },
  { cam: [{ on: [17, 23], yaw: 62, pitch: 12, dist: 19, lens: 48, blur: 0.6, up: 1.6 }, { on: 'player', yaw: 74, pitch: 10, dist: 11, up: 1, lens: 50, blur: 0.75 }], for: 5 },
  { caption: t('这条胡同里，每家门上都该有红红的春联。', 'On every door in this lane there should be something written in red.'), for: 4, and: true },
  { walk: [[14, 23]], pace: 0.34, and: true },
  { wait: 2.4 },
  { cam: { on: 'player', yaw: 30, pitch: 42.4, dist: 23, lens: 30, blur: 0, up: 0 }, for: 2.6 },
];

/** The fifth character. */
async function home(g: G) {
  await g.play([
    { cut: { on: [17, 20], yaw: 18, pitch: 11, dist: 15, lens: 46, blur: 0.5, up: 1.2 } },
    { fade: 1, for: 0 }, { fade: 0, for: 1.6 },
    { cam: { pitch: 16, dist: 13 }, for: 5, and: true },
    { all: [{ walk: [[17, 18]], pace: 0.4 }, { walk: [[18, 20], [18, 18]], who: 'man', pace: 0.42 }] },
    { wait: 0.8 },
    { cam: { on: 'nana2', yaw: -24, pitch: 12, dist: 9, up: 0.7, blur: 0.8 }, for: 1.4 },
    { wait: 1.1 },
    { say: t('……', '…'), who: NANA },
    { say: t('吃饭了没有？', 'Have you eaten?'), who: NANA },
    { cam: { on: 'man', yaw: -6, pitch: 15, dist: 9, up: 0.5 }, for: 1.2, and: true },
    { say: t('没吃。', 'No.'), who: MAN },
    { say: t('你说不用回来，我就当真了。', 'You said there was no need to come back. I believed you.'), who: MAN },
    { cam: { on: 'nana2', yaw: -10, up: 0.6 }, for: 1.2, and: true },
    { say: t('你说你忙，我也当真了。', 'You said you were busy. I believed you, too.'), who: NANA },
    { say: t('门上还空着一个字。我没跟人说过。我怕说出来，像是在催你。', 'There’s still one character missing from the door. I never told anybody. I was afraid it would sound like asking.'), who: NANA },
    { cam: { on: 'player', yaw: 24, pitch: 26, dist: 14, blur: 0.4 }, for: 1.4, and: true },
    { say: t('我的手抖，你的手稳，这位的手暖。一起写吧。', 'My hand shakes. Yours is steady. And this one’s is warm. Let’s all write it.'), who: NANA },
  ]);
  g.set('hui');
  g.refresh();
  await g.play([
    { do: (g) => { g.ripple(17, 12, 2); [0, 2, 4, 5, 7, 9, 11].forEach((n, i) => g.note(n, i & 1 ? 'bell' : 'pluck', i * 0.14)); } },
    { cam: [{ on: [17, 13], yaw: 14, pitch: 48, dist: 24, lens: 30, blur: 0, up: 0 }, { on: [17, 12], yaw: 0, pitch: 89, dist: 33, lens: 18 }], for: 6, and: true },
    { wait: 3.4 },
    { title: { zh: '回', en: '回' }, sub: t('回家。从天上看，这个院子一直就是这个字。', 'Come back. From the sky, that is what this house has always said.') },
    { do: (g) => { for (let i = 0; i < 9; i++) g.after(i * 0.4, () => g.firework(6 + g.rand() * 24, 2 + g.rand() * 22)); } },
    { wait: 4.6 },
    { cam: [{ pitch: 60, dist: 46, yaw: 20, lens: 24 }, { on: [22, 6], yaw: 16, pitch: 13, dist: 44, up: 7, lens: 40 }], for: 6.5, and: true },
    { wait: 3 },
    { caption: t('一盏，两盏，一万盏。', 'One lamp, two lamps, ten thousand.'), for: 4 },
    { caption: t('每一盏底下，都有人在等人，或者等到了。', 'Under every one of them somebody is waiting for someone, or has just stopped having to.'), for: 5 },
  ], { back: 2.4 });
  const i = await g.choose(NANA, t('还有一张红纸。你来写，写什么都行。写了，就一直贴在门上。', 'There’s one sheet of red paper left. You write it. Anything you like. Whatever it is, it stays on the door.'), [t('福', 'fú · good fortune'), t('安', 'ān · peace: a woman safe under a roof'), t('梦', 'mèng · a dream: evening, under the trees'), t('爱', 'ài · love')]);
  g.setNum('door', i + 1);
  g.set('done');
  g.refresh();
  await g.say(NANA, t('好字。歪歪扭扭的，一看就是真人写的。', 'Good. All crooked. You can tell a person wrote it.'));
  await g.say(MAN, t('饺子！水开了！', 'Dumplings! The water’s boiling!'));
  g.celebrate();
  g.title(t('万家灯火', 'Ten Thousand Lights'), t('新年快乐', 'Happy New Year'));
}
