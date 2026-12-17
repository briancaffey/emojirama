import { grain, paint, SceneBuilder, Surf, type LegendFn, type SceneData } from '../art';
import { ink } from '../../../engine/ink';
import type { Text } from '../../../i18n';
import { gold, relief, stand, sign, t, who } from './kit';
import { MAN } from './lane';

// 回家的车. One carriage, side on, with a whole country going past the window.
const W = 44, H = 26, Y0 = 15, Y1 = 18, X0 = 6, X1 = 37;

export function train(): SceneData {
  const b = new SceneBuilder('train', W, H, 1230);
  const night: LegendFn = (b, x, y) => {
    if (y > Y1 + 1) return b.ground(x, y, -3, grain(b, x, y, 0x1a1c3c, 0.03), false);
    const far = Y0 - y;
    b.ground(x, y, far < 4 ? -0.6 : -0.6 + Math.min(3.4, (far - 4) * 0.28) + b.n(x, y, 0.14, 2) * 0.8, grain(b, x, y, far < 4 ? 0x2a3058 : 0x2c3a66, 0.04), false, far === 2 ? Surf.Glow : Surf.Ground);
  };
  b.beyond(night);
  paint(b, night);

  // ---- the carriage, with the near side taken off
  b.rect(X0 - 1, Y0 - 1, X1 + 1, Y1 + 1, (b, x, y) => {
    const end = x < X0 || x > X1;
    if (y < Y0) return b.ground(x, y, end || x % 6 === 0 ? 3.1 : 1.05, grain(b, x, y, end || x % 6 === 0 ? 0xf2f4fa : 0xe4e9f4, 0.01), false);
    if (y > Y1) return b.ground(x, y, 0.1, 0xd8322a, false, Surf.Lacquer);
    b.ground(x, y, end ? 3.1 : 0.25, end ? 0xf2f4fa : grain(b, x, y, y === Y1 ? 0x7d88b0 : 0x8b96be, 0.02), !end);
  });
  for (let x = X0 + 2; x < X1 - 1; x += 3) { b.ground(x, Y0, 0.7, grain(b, x, Y0, 0x2c5aa8, 0.04), false); b.ground(x + 1, Y0, 1.15, 0x24498c, false); }
  for (const x of [9, 21, 33]) stand(b, x, Y0, sign(x === 21 ? '下一站：家' : '复兴号', 0x0d1a3a, x === 21 ? 0xffc84a : 0x8fd8ff), { ghost: true, size: 2.2, off: [0, 2.7, -0.5], sway: 0, fx: 'lit', glow: 5 });
  for (let x = 8; x < 37; x += 5) stand(b, x, Y0, '🏮', { ghost: true, size: 0.6, off: [0.5, 2.5, 0.8], sway: 2, glow: 3.6 });

  [...'回家过年'].forEach((c, i) => relief(b, gold(c, { face: 'kai' }), 12 + i * 6.5, Y1 + 1, -1.5, 2.5, 'south', { glow: 0.5 }));

  // ---- everyone's going somewhere
  const PEOPLE: [number, string, string, string, Text[]][] = [
    [8, '👷🏻', '盖楼的人', 'A builder', [t('一年没回了。给闺女买了个会唱歌的兔子。它一路都在唱。', 'I haven’t been home for a year. I bought my girl a rabbit that sings. It hasn’t stopped.')]],
    [11, '👩🏻‍🎓', '学生', 'A student', [t('我妈问我想吃什么，我说随便。我其实列了一张单子。', 'Mum asked what I’d like to eat and I said anything. I’ve actually made a list.')]],
    [14, '🧓🏻', '第一次坐高铁的爷爷', 'A grandfather, first time on a fast train', [t('我年轻那会儿，这段路走三天。现在一壶茶没喝完，就到了。', 'When I was young this took three days. Now it’s less than a pot of tea.'), t('太快了。我还没想好见了面说什么。', 'It’s too quick. I haven’t worked out what to say.')]],
    [17, '👩🏻‍🍼', '抱孩子的妈妈', 'A mother', [t('他还不会说话。可是一听见“外婆”，就笑。', 'He can’t talk yet. But when he hears “grandma”, he laughs.')]],
    [20, '🧑🏻‍🍳', '厨师', 'A chef', [t('我给别人做了一年的团圆饭。今天，我坐着吃。', 'I’ve cooked family dinners all year, for other families. Tonight I’m sitting down.')]],
    [23, '🤖', '回厂检修的机器人', 'A robot, going in for repairs', [t('目的地：出厂的地方。我不确定这算不算“家”。旁边的人说：算。', 'Destination: where I was made. I was not sure that counts as “home”. The person next to me said it does.')]],
    [26, '👨🏻‍🦳', '带着一只鸡的人', 'A man with a chicken', [t('它有票。', 'She has a ticket.')]],
  ];
  for (const [x, e, zh, en, lines] of PEOPLE) who(b, x, Y0, e, t(zh, en), lines, { act: x % 2 ? 'nod' : 'look', size: 1.05, off: [0, 0.05, 0] });
  stand(b, 27, Y0, '🐔', { ghost: true, size: 0.7, act: 'nod', off: [-0.2, 0, 0.2] });
  who(b, 30, 17, '👩🏻‍✈️', t('乘务员', 'Attendant'), [t('瓜子饮料方便面，腿收一下，谢谢。……过年好。', 'Seeds, drinks, noodles, mind your legs, thank you. …Happy New Year.')], { act: 'trot' });

  who(b, 34, Y0 + 1, MAN.e, MAN.name, async (g, say, me) => {
    await say(t('你看外面。一片黑，然后突然有一盏灯。', 'Look out there. All dark, and then, suddenly, a lamp.'));
    await say(t('小时候我问奶奶，那是谁家？她说：不知道是谁家，反正是家。', 'When I was little I asked Grandma whose house it was. She said: I don’t know whose, but it’s somebody’s home.'));
    const i = await g.choose(me, t('见了她，我第一句说什么？', 'What do I say, when I see her?'), [t('我回来了', '“I’m back.”'), t('我饿了', '“I’m hungry.”'), t('什么都不用说', 'You don’t have to say anything')]);
    await say([t('三个字。我练了一路，怎么这么难。', 'Two words. I’ve practised all the way here. Why is it so hard?'), t('哈哈，对。她等这句话，比等“我爱你”还久。', 'Ha. Yes. She’d rather hear that than “I love you”. It’s the same thing.'), t('嗯。她肯定先开口。她会问我吃了没有。', 'No. She’ll speak first. She’ll ask me if I’ve eaten.')][i]);
    g.set('aboard');
    await g.play([
      { cam: [{ on: [30, 12], yaw: -20, pitch: 5, dist: 12, lens: 46, blur: 0.6, up: 1.4 }, { on: [24, 8], yaw: 0, pitch: 7, dist: 24, lens: 30, up: 3, blur: 0.15 }], for: 9, and: true },
      { wait: 1.2 },
      { caption: t('一盏灯，就是一个家。', 'One lamp, one home.'), for: 3 },
      { wait: 0.4 },
      { caption: t('一列车的人，往一万盏灯里去。', 'A whole train of people, on their way to ten thousand lamps.'), for: 3.8 },
      { fade: 1, for: 1.2 },
    ], { keep: true });
    g.travel('lane', 'home');
  }, { landmark: true, size: 1.15, mark: () => '❗' });

  // ---- the country, going by: the nearer, the faster
  const pass = (e: string, y: number, speed: number, phase: number, size: number, up = 0, glow?: number) => b.put({ e, x: 22, y, ghost: true, size, glow, sway: 0, track: { pts: [[46, y], [-3, y], [-3, y - 0.02], [46, y - 0.02]], speed, phase, sea: (b.get(22, y)?.h ?? 0) + up } });
  for (let i = 0; i < 22; i++) pass(['🌲', '🌳', '🎄', '🌲'][i % 4], 12, 16, i / 22 + b.r(i, 1) * 0.02, 1.2 + b.r(i, 2) * 0.5);
  for (let i = 0; i < 16; i++) pass(['🏠', '🏡', '🏘️', '🛖'][i % 4], 9, 9, i / 16 + b.r(i, 3) * 0.03, 1.5, 0.2, i % 2 ? 3 : undefined);
  for (let i = 0; i < 18; i++) pass(ink('▪', { color: 0xffd27a }), 7, 6, i / 18 + b.r(i, 4) * 0.04, 0.35, 0.6 + b.r(i, 5) * 1.5, 1.5);
  for (let i = 0; i < 9; i++) pass(['🏔️', '🌉', '🗼', '🏢', '⛰️', '🎡', '🏙️', '🏔️', '🏯'][i === 8 ? 0 : i], 4, 3.2, i / 9, 3.4, 0.3);
  for (let i = 0; i < 6; i++) pass(gold(['平', '安', '到', '家', '囍', '年'][i]), 2, 1.8, i / 6, 2.4, 6, undefined);
  b.spawn('start', 8, 17);

  return b.finish({
    name: t('回家的车', 'The Train Home'), tagline: t('一年里，人最多的一晚', 'the night everybody travels'), bg: 0x10122e, sky: [0x3a3a7a, 0x0c0e28], vignette: 'rgba(0, 0, 20, 0.55)', ambient: 0.68,
    look: { dark: 0.22, lamp: 7, lampColor: 0xffd8a0, tint: 0xf4f0ff, stars: 1, disc: [0.04, 0.82, 0.05, 1, 0xfff6dc] },
    cam: { yaw: 0, pitch: -0.5, dist: -7, lock: true },
    weather: { n: 16, e: () => '❄️', kind: 'fall', size: 0.16, speed: 1, wind: -3 },
    pulse: { every: 6, fn: (g) => { if (g.rand() < 0.7) g.firework(g.where().x - 8 + g.rand() * 16, 2 + g.rand() * 4); } },
    opening: () => [
      { cut: { on: [10, 12], yaw: -62, pitch: 8, dist: 20, lens: 50, blur: 0.6, up: 1 } },
      { cam: [{ on: [12, 14], yaw: -26, pitch: 9, dist: 17, lens: 42, up: 1.2 }, { on: 'player', yaw: 0, pitch: 13.7, dist: 16, lens: 30, up: 0, blur: 0 }], for: 5.5, and: true },
      { wait: 1.4 },
      { caption: t('除夕的最后一趟车。', 'The last train on New Year’s Eve.'), for: 3, and: true },
      { walk: [[12, 17]], pace: 0.3 },
    ],
  });
}
