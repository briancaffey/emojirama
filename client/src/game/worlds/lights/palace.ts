import { grain, keep, paint, puffTree, SceneBuilder, Surf, type LegendFn, type SceneData } from '../art';
import { ink } from '../../../engine/ink';
import type { Film } from '../../cinema';
import { brush, caught, crowd, gold, hall, inlay, LATTICE, MARBLE, pillar, red, RED, relief, reveal, sign, spell, stand, stroll, t, way, who } from './kit';

// 皇宫. Everything on one line, everything in pairs, and nobody home: 9,999 and a half rooms, looked after by cats.
const W = 47, H = 52, C = 23, YELLOW = 0xeba51e;

/** Golden roofs to the edge of the world. */
const roofs: LegendFn = (b, x, y) => {
  // a broad empty road to the south, so nothing stands between you and the gate
  if (y > 49 && y < 60) return b.ground(x, y, 0.1, grain(b, x, y, Math.abs(x - C) < 3 ? MARBLE : 0xb7a78c, 0.03), false, Surf.Brick);
  const u = (((x - C) % 14) + 21) % 14, v = ((y % 9) + 9) % 9;
  if (u < 2 || v > 5) return b.ground(x, y, 0, grain(b, x, y, 0xb7a78c, 0.04), false, Surf.Brick);
  const k = 1 - Math.abs(v - 2.5) / 2.5, end = u === 2 || u === 13;
  b.ground(x, y, 2.4 + Math.pow(k, 1.4) * 1.5 + (end ? 0.2 : 0), grain(b, x, y, YELLOW, 0.05), false, Surf.Glaze);
  b.get(x, y)!.post = { base: 2.1, color: grain(b, x, y, RED, 0.04), width: 0.975, surf: Surf.Lacquer };
  b.get(x, y)!.glyph = { side: LATTICE, paint: true, glow: 0.5 };
};
const up = { roof: YELLOW, wall: RED, wallSkin: Surf.Lacquer };

export function palace(): SceneData {
  const b = new SceneBuilder('palace', W, H, 1420);
  b.beyond(roofs);
  paint(b, roofs);
  const court: LegendFn = (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, Math.abs(x - C) < 2 ? MARBLE : (x + y) & 1 ? 0xcab795 : 0xbfab89, 0.025), true, Math.abs(x - C) < 2 ? Surf.Marble : Surf.Brick);
  b.rect(7, 6, 39, 49, court);

  // ---- the walls, and the gate in them
  hall(b, 4, 6, 3, 38, { ...up, turn: true, h: 1.7 });
  hall(b, 40, 6, 3, 38, { ...up, turn: true, h: 1.7 });
  hall(b, 6, 3, 35, 3, { ...up, h: 2, windows: LATTICE });
  hall(b, 4, 40, 18, 4, { ...up, h: 1.5, rise: 1.2, windows: LATTICE, ridge: ['🦅', '🦅'] });
  hall(b, 25, 40, 18, 4, { ...up, h: 1.5, rise: 1.2, windows: LATTICE, ridge: ['🦅', '🦅'] });
  stand(b, C, 43.4, sign('午门', 0x1c3f7a), { ghost: true, size: 2.9, off: [0, 3, 0], sway: 0, fx: 'lit', glow: 4 });
  for (const s of [-1, 1]) {
    b.rect(C + s * 6, 46, C + s * 6, 46, (b, x, y) => b.ground(x, y, 1, MARBLE, false, Surf.Marble));
    stand(b, C + s * 6, 46, '🦁', { size: 1.7, fx: 'gold', name: t('金狮子', 'Golden lion'), poke: (g, p) => { g.note(s < 0 ? 0 : 2, 'horn'); g.burst(p.x, p.y, ['✨'], 8, { up: 1.4 }); } });
  }
  relief(b, gold('宫'), C - 11, 43, 1.1, 1.7, 'south', { glow: 0.35 });
  relief(b, gold('殿'), C + 11, 43, 1.1, 1.7, 'south', { glow: 0.35 });

  // ---- the stream of golden water, and three bridges
  for (let x = 7; x <= 39; x++) {
    const y = 33 + Math.round(Math.cos((x - C) * 0.2) * 1.4);
    for (let j = 0; j < 3; j++) b.ground(x, y + j, -0.2, grain(b, x, y + j, 0x2f9c93, 0.04), false, Surf.Water);
  }
  for (const [cx, w] of [[C, 1], [C - 9, 0], [C + 9, 0]]) for (let x = cx - w; x <= cx + w; x++) for (let y = 31; y <= 38; y++) if (!b.get(x, y)!.walk || Math.abs(y - 34.5) < 3) b.ground(x, y, 0.25 + Math.round(Math.max(0, 1 - ((y - 34.5) / 3.5) ** 2) * 3) * 0.25, grain(b, x, y, MARBLE, 0.02), true, Surf.Marble);
  for (const x of [10, 19, 28, 36]) stand(b, x, 34, '🐠', { ghost: true, size: 0.6, bob: 1 });
  for (const x of [12, 34]) stand(b, x, 33, '🪷', { ghost: true, size: 0.9 });

  // ---- three terraces, and the biggest hall there is
  [[11, 9, 35, 25, 0.75], [13, 9, 33, 23, 1.25], [15, 9, 31, 21, 1.75]].forEach(([x0, y0, x1, y1, h]) => b.rect(x0, y0, x1, y1, (b, x, y) => b.ground(x, y, h, grain(b, x, y, MARBLE, 0.015), x > x0 && x < x1, Surf.Marble)));
  for (let i = 0; i < 6; i++) for (let x = C - 3; x <= C + 3; x++) b.ground(x, 26 - i, 0.5 + i * 0.25, grain(b, x, 26 - i, Math.abs(x - C) < 2 ? 0xe6d3a4 : MARBLE, 0.02), true, Surf.Marble);
  relief(b, gold('龙', { face: 'kai' }), C, 23, 1.2, 3.4, 'top', { glow: 0.25 });
  hall(b, 14, 9, 19, 9, { ...up, h: 2.6, rise: 2.7, windows: [gold('福'), gold('寿'), ' '], glow: 1 });
  for (const x of [15, 18, 28, 31]) { b.ground(x, 18, 4.2, RED, false, Surf.Lacquer); b.get(x, 18)!.post = { base: 1.75, color: MARBLE, width: 0.42, surf: Surf.Marble }; }
  stand(b, C, 18, sign('太和殿', 0x143a78), { ghost: true, size: 4, off: [0, 2.7, 0], sway: 0, fx: 'lit', glow: 4 });
  for (const s of [-1, 1]) {
    stand(b, C + s * 5, 20, '🐢', { size: 1.1, fx: 'gold', name: t('铜龟', 'Bronze tortoise'), poke: (g, p) => { g.note(1, 'horn'); g.burst(p.x, p.y, ['💨'], 8, { up: 1, speed: 1 }); } });
    stand(b, C + s * 7, 20, '🏺', { size: 1.2, fx: 'porcelain', name: t('青花瓶', 'Blue-and-white vase'), poke: (g, p) => { g.note(s + 4, 'bell'); g.ripple(p.x, p.y, 0.3); } });
  }

  // ---- 上 and 下
  const top = 13;
  for (let x = 15; x <= 31; x++) { const T = b.get(x, top)!; T.walk = true; T.surf = Surf.Mosaic; }
  const ROOFTOP: Film = [
    { cam: [{ on: 'player', yaw: 60, pitch: 18, dist: 18, lens: 38, up: 0.5 }, { yaw: 30, pitch: 22, dist: 58, lens: 26, up: 2 }], for: 5.5, and: true },
    { wait: 1.8 },
    { caption: t('九千九百九十九间半。一间也没人管它叫“家”。', 'Nine thousand, nine hundred and ninety-nine and a half rooms. Nobody ever called one of them home.'), for: 5 },
  ];
  spell(b, { c: '上', flag: 'shang', x: C, y: 19, name: t('上', 'Up'), film: [], then: async (g) => {
    g.glide(C, top, 5, 1.6);
    await g.play([{ cam: { on: 'player', yaw: 24, pitch: 8, dist: 14, lens: 52, blur: 0.4 }, for: 1.7 }, ...ROOFTOP]);
  } });
  stand(b, C, 19, gold('上'), { size: 1.3, fx: 'gold', glow: 3, name: t('上', 'Up'), when: (g) => g.flag('shang'), poke: (g) => g.glide(C, top, 5, 1.5) });
  spell(b, { c: '下', flag: 'xia', x: 17, y: top, name: t('下', 'Down'), film: [], then: (g) => g.glide(C, 21, 4, 1.4) });
  stand(b, 17, top, gold('下'), { size: 1.3, fx: 'gold', glow: 3, name: t('下', 'Down'), when: (g) => g.flag('xia'), poke: (g) => g.glide(C, 21, 4, 1.4) });
  stand(b, 28, top, gold('宀'), { size: 1.9, fx: 'gold', glow: 5, act: 'swing', name: t('一个屋顶', 'A roof'), when: (g) => !g.flag('roof'), talk: async (g, say) => {
    await say(t('“家”的上半截。它在最大的屋顶上，站了一整天。', 'The top half of “home”. It’s been standing on the biggest roof it could find, all day.'));
    await say(t('底下那么多房间。它一间一间地看过了，没有一间缺屋顶。', 'All those rooms down there. It’s looked at every one, and not one of them needs a roof.'));
    g.set('roof');
    g.burst(28, top, [gold('宀'), '✨'], 16, { up: 1.2 });
    [0, 4, 7].forEach((n, i) => g.note(n, 'bell', i * 0.12));
    await say(t('它跟你走了。得给它找点什么，住在底下。', 'It comes with you. Now find something to live under it.'));
  }, mark: (g) => (g.flag('roof') ? null : '❗') });
  who(b, 30, top, '🐈‍⬛', t('夜班主任', 'Head of the night shift'), [
    t('白天是人的，晚上是我的。一共三百只猫，一只管三十三间，剩下半间我管。', 'Days are for people. Nights are mine. Three hundred cats, thirty-three rooms each. I do the half.'),
    t('上来看看就好，别住。在这儿住过的人，都想出去。', 'Come up and look, by all means. Don’t stay. Everyone who ever lived here wanted to be somewhere else.')], { act: 'look' });

  // ---- the dragon
  spell(b, { c: '龙', flag: 'long', x: C, y: 40, size: 1.5, name: t('龙', 'Dragon'), film: [
    { cam: [{ on: 'dragon', yaw: 100, pitch: 6, dist: 15, lens: 46, blur: 0.35, up: 0 }, { on: 'dragon', yaw: 190, pitch: 14, dist: 24, up: 0 }, { on: 'dragon', yaw: 300, pitch: -4, dist: 17, up: 1 }], for: 8, and: true },
    { wait: 1.5 },
    { caption: t('它在梁上、柱上、袍子上、台阶上，画了六百年。今天下来活动活动。', 'Six hundred years painted on beams, pillars, robes and stairs. Today it stretches its legs.'), for: 5.5 },
  ] });
  const loop = Array.from({ length: 40 }, (_, i): [number, number] => { const a = (i / 40) * Math.PI * 2; return [C + Math.sin(a) * 13, 24 + Math.sin(a * 2) * 9]; });
  '龙龍竜龙龍竜龙龍竜龙龍竜龙龍'.split('').forEach((c, i) => b.put({ key: i ? undefined : 'dragon', e: i ? ink(c, { color: 0xffc53a, face: 'kai' }) : '🐲', x: C, y: 24, ghost: true, size: i ? 1.5 - i * 0.07 : 2.6, fx: 'gold', faces: 'left', glow: i % 3 ? undefined : 4.5, act: 'swing', when: (g) => g.flag('long'), track: { pts: loop, speed: 4.5, phase: 1 - i * 0.0125, up: 5.4 + Math.sin(i * 0.7) * 0.5 } }));

  // ---- west: a garden for two
  b.rect(10, 8, 10, 27, (b, x, y) => { b.ground(x, y, 1.7, YELLOW, false, Surf.Glaze); b.get(x, y)!.post = { base: 1.45, color: RED, width: 0.975, surf: Surf.Lacquer }; });
  b.rect(7, 8, 9, 27, (b, x, y) => b.ground(x, y, 0.25, grain(b, x, y, b.n(x, y, 0.4, 3) > 0 ? 0x86a862 : 0x9cb872, 0.05), true, Surf.Meadow));
  for (const [x, y] of [[7, 10], [9, 15], [7, 21]]) puffTree(b, x, y, { trunk: 0x5c4234, h: 1.9, r: 1, n: 9, size: 0.85, leaves: ['🌲', '🌸', '🌸'], fall: ['🌸'] });
  for (const [x, y, h] of [[9, 9, 1.3], [8, 8, 2], [9, 8, 2.6], [7, 8, 1.4], [7, 25, 1]]) b.ground(x, y, h, grain(b, x, y, 0x9aa2a0, 0.08), false, Surf.Marble);
  who(b, 8, 13, '👸🏻', t('穿汉服的游客', 'Visitor in a rented robe'), [t('我租到五点。当公主要趁早。', 'I’ve got the costume till five. You have to be a princess early.')]);
  who(b, 8, 17, '🤳🏻', t('她的摄影师', 'Her photographer'), [t('下巴收一点。再收一点。好，现在没有下巴了。', 'Chin down. A bit more. Good. Now you have no chin.')]);
  keep(b, 7, 12, red('龟'));
  stand(b, 8, 23, '🦢', { size: 1.1, name: t('仙鹤', 'A crane'), poke: (g, p) => { g.note(6, 'flute'); g.burst(p.x, p.y, ['🪶'], 6); } });

  // ---- east: shut, until you write 开
  b.rect(36, 8, 36, 27, (b, x, y) => { b.ground(x, y, 1.7, YELLOW, false, Surf.Glaze); b.get(x, y)!.post = { base: 1.45, color: RED, width: 0.975, surf: Surf.Lacquer }; });
  b.rect(37, 27, 39, 27, (b, x, y) => b.ground(x, y, x === 38 ? 2.1 : 1.7, x === 38 ? 0x8e1a12 : YELLOW, false, x === 38 ? Surf.Lacquer : Surf.Glaze));
  b.lift(38, 27, 'kai', 0.25, { color: MARBLE, walk: true, surf: Surf.Marble });
  spell(b, { c: '开', flag: 'kai', x: 38, y: 29, name: t('开', 'Open'), film: [{ cam: [{ on: [38, 27], yaw: 8, pitch: 22, dist: 12, lens: 40, blur: 0.5 }, { on: [38, 17], yaw: 14, pitch: 32, dist: 18, blur: 0 }], for: 3.4 }] });
  who(b, 38, 21, '👩🏻‍🔧', t('修钟表的师傅', 'The clock restorer'), [
    t('这只钟，两百年没走了。我修了三年。昨天，它响了一声。', 'This clock hadn’t gone for two hundred years. I’ve been at it for three. Yesterday it ticked.'),
    t('就一声。我哭了一下午。', 'Once. I cried all afternoon.'),
    t('手艺嘛，就是前一个人松开手的时候，你正好接着。', 'That’s all a craft is. Somebody lets go, and you happen to have your hands out.')], { act: 'cook' });
  for (const [x, y, e] of [[37, 19, '🕰️'], [39, 18, '⏳'], [37, 16, '⏰'], [39, 14, '🧭'], [37, 12, '🪭'], [39, 23, '⚙️']] as const) stand(b, x, y, e, { size: 1.05, fx: e === '⚙️' ? 'gold' : undefined, name: t('修了一半的宝贝', 'A treasure, half mended'), poke: (g, p) => { [0, 0.25, 0.5].forEach((w, i) => g.note(i + (x % 3) * 2, 'bell', w)); g.burst(p.x, p.y, ['⚙️', '✨'], 6); } });
  keep(b, 38, 10, red('日'));

  // ---- visitors
  who(b, 19, 29, '👮🏻', t('保安', 'Guard'), [t('请不要喂猫。它们是正式员工。', 'Please don’t feed the cats. They’re staff.'), t('闭馆了？早闭了。可今天过年，谁忍心赶人。', 'Closed? Hours ago. But it’s New Year’s Eve. Who’s going to throw anyone out?')]);
  who(b, 28, 29, '🧑🏻‍🎨', t('画屋檐的人', 'Painting the eaves'), [t('一个屋檐九条龙，画到第八条，第一条就褪色了。', 'Nine dragons to an eave. By the time you’ve done the eighth, the first wants doing again.')]);
  for (const [x, y, e] of [[14, 27, '🐈'], [33, 28, '🐈‍⬛'], [26, 46, '🐈'], [12, 38, '🐈']] as const) who(b, x, y, e, t('值班的猫', 'A cat, on duty'), [t('喵。（第四千零八间，一切正常。）', 'Miao. (Room four thousand and eight: all well.)'), t('喵。（它的意思是：你挡住我巡逻了。）', 'Miao. (This means: you are standing in my patrol.)')], { size: 0.85, act: 'look', wander: 2 });
  crowd(b, stroll([[C, 48], [C, 40], [C, 29], [16, 28], [13, 29]], 0.5), ['🧑🏻‍🏫', '👵🏻', '👨🏻', '👧🏻', '🧓🏻', '👩🏼', '📸'], { speed: 0.8 });
  who(b, 15, 38, '🚩', t('导游的小旗子', 'A tour guide’s flag'), [t('旗子在，导游不在。大家都跟着旗子站着。', 'The flag is here. The guide isn’t. Everyone’s standing by the flag.')]);
  for (const [x, y] of [[9, 36], [37, 36], [9, 31], [37, 31], [18, 27], [28, 27]]) { b.ground(x, y, 1, MARBLE, false, Surf.Marble); b.get(x, y)!.post = { base: 0.4, color: 0xcab795, width: 0.5, surf: Surf.Marble }; stand(b, x, y, '🏮', { ghost: true, size: 0.9, glow: 4 }); }
  pillar(b, 20, 45, '天长地久');
  pillar(b, 26, 45, '海纳百川');
  for (let y = 45; y < 50; y += 2) for (const s of [-1, 1]) inlay(b, C + s * 2, y, '🔸', 0.7);
  way(b, C, 50, '🏮', 'lane', 'palace', '胡同', t('回胡同', 'Back to the lane'));
  b.ground(C, 50, 0.25, MARBLE, true, Surf.Marble);
  b.spawn('start', C, 48);

  return b.finish({
    name: t('皇宫', 'The Palace'), tagline: t('九千九百九十九间半', 'nine thousand, nine hundred and ninety-nine and a half rooms'), bg: 0x274a78, sky: [0xf6b26a, 0x1d3466], vignette: 'rgba(60, 10, 10, 0.5)', ambient: 0.68,
    look: { dark: 0.16, lamp: 6, lampColor: 0xffc070, tint: 0xfff0dc, stars: 0.4, disc: [0.5, 0.75, 0.07, 1, 0xfff0c8] },
    weather: { n: 26, e: (_x, _y, i) => (i % 3 ? '✨' : '❄️'), kind: 'fall', size: 0.16, speed: 0.4, wind: 0.3 },
    frames: [
      { box: [15, 12, 31, 14], frame: { yaw: 24, pitch: 24, dist: 30, lens: 34 } },
      { box: [20, 19, 26, 50], frame: { yaw: 0, pitch: 34, dist: 26, lens: 20 } },
      { box: [37, 8, 39, 27], frame: { yaw: 12, pitch: 48, dist: 16 } },
      { box: [7, 8, 9, 27], frame: { yaw: 16, pitch: 48, dist: 16 } },
    ],
    opening: (g, _s, first) => (first ? [
      // dead centre, flat as a painting, all the way up the middle of the empire
      { cut: { on: [C, 47], yaw: 0, pitch: 7, dist: 12, lens: 9, up: 1.6 } },
      { cam: [{ on: [C, 30], pitch: 12, dist: 20, lens: 12, up: 2.5 }, { on: [C, 14], pitch: 24, dist: 42, lens: 18, up: 3 }], for: 6.5, and: true },
      { wait: 2 },
      { caption: brush(g) && caught(g, '火') ? t('家的屋顶，飞到这儿来了。', 'This is where the roof of “home” flew off to.') : t('门后面是门，门后面还是门。', 'Behind the gate there’s a gate. Behind that, a gate.'), for: 4 },
      { cam: { on: 'player', yaw: 0, pitch: 34, dist: 26, lens: 20, up: 0 }, for: 2.6, and: true },
      { walk: [[C, 45]], pace: 0.3 },
    ] : reveal({ on: 'player', yaw: 0, pitch: 12, dist: 16, lens: 12, up: 1.5 }, [], [[C, 46]], 2.4)),
  });
}
