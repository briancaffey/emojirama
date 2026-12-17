import type { JournalEntry } from '../../story';
import type { Tale } from '../../tale';
import { brush, caught, done, FIVE, four, t, useBrush } from './kit';

export const lights: Tale = {
  about: t('除夕夜。陈奶奶的字从纸上跑了。拿着她的笔，看见淡淡的字就写下来，写什么就有什么。把“万家灯火”四个字找回来。', 'New Year’s Eve. Grandma Chen’s characters have run off the paper. Take her brush, and where you see a faint character, write it: it becomes the thing it means. Bring back the four from her own door: 万家灯火.'),
  power: {
    icon: '🖌️',
    name: t('毛笔', 'The brush'),
    lesson: t('走近淡淡的字，写它。写什么，就有什么。', 'Go up to a faint character and write it. Whatever it says, there will be one.'),
    have: brush,
    use: useBrush,
  },
  journal: (g) => {
    const out: JournalEntry[] = [];
    const add = (title: ReturnType<typeof t>, text: ReturnType<typeof t>, ok: boolean) => out.push({ title, text, done: ok });
    if (!brush(g)) add(t('胡同里', 'In the lane'), t('西边的院子里，有位奶奶在写字。', 'In the courtyard to the west, somebody’s grandma is writing.'), false);
    else {
      const left = FIVE.slice(0, 4).filter((c) => !caught(g, c)).join(' ');
      add(t('门上的四个字', 'Four for the door'), left ? t(`还差：${left}`, `Still missing: ${left}`) : t('万家灯火，齐了。', '万家灯火. All of them.'), !left);
    }
    if (caught(g, '火')) add(t('火', 'Fire'), t('一个人，张开手臂跳舞。', 'A person 人, arms out, dancing.'), true);
    if (g.flag('roof') && !caught(g, '家')) add(t('宀', 'A roof'), t('一个屋顶，底下还空着。', 'A roof, with nobody under it yet.'), false);
    if (caught(g, '家')) add(t('家', 'Home'), t('屋顶底下有一头猪。有吃有住，就是家。', 'A roof 宀 with a pig 豕 under it. Somewhere to live and something to eat.'), true);
    if (caught(g, '万')) add(t('万', 'Ten thousand'), t('意思是：数不过来。', 'It means: too many to count.'), true);
    if (caught(g, '灯')) add(t('灯', 'Lamp'), t('丁加上火。火分给别人，自己一点也不少。', '丁 with fire 火 beside it. You can give fire away and still have all of it.'), true);
    if (g.flag('manman')) add(t('小满', 'Xiaoman'), done(g) ? t('到家了。', 'Home.') : t('她说不用回来，她说她忙。两个人都信了。', 'One said don’t bother, one said too busy. They both believed it.'), done(g));
    if (done(g)) add(t('回', 'Come back'), t('一个大口，一个小口。从天上看，是一个院子。', 'A big square with a small one inside. From the sky, a courtyard.'), true);
    return out;
  },
  hint: (g) => {
    const s = g.where().scene;
    if (s === 'train') return { rebus: '🚄 👩🏻‍💻', text: t('跟车上的人聊聊。小满在前头。', 'Talk to people. Xiaoman’s up at the front.') };
    if (done(g)) return { rebus: '🎆 🥟', text: t('没什么要做的了。到处走走吧。', 'Nothing left to do. Go for a walk.') };
    if (!brush(g)) return { rebus: '👵🏻 🖌️', text: t('院子里有位奶奶，好像需要帮忙。', 'There’s an old lady in the courtyard who could use a hand.'), at: ['lane', 14, 15] };
    if (!caught(g, '火')) return { rebus: '🔥 💃🏻', text: t('“火”在广场上跳舞。', 'Fire is dancing in the square.'), at: ['lane', 39, 11] };
    if (!g.flag('roof')) return { rebus: '👑 ⬆️', text: t('屋顶在宫里最大的那座殿上。得先有台阶。', 'The roof is on top of the biggest hall in the palace. You’ll want some steps.'), at: ['palace', 23, 24] };
    if (!caught(g, '家')) return { rebus: '🏠 🐷', text: t('屋顶有了。山里过了河，有一头猪。', 'You have the roof. Across the river in the mountains, there’s a pig.'), at: ['cliffs', 15, 27] };
    if (!caught(g, '万')) return { rebus: '🧱 🐉', text: t('沿着长城一直走，走到头。', 'Follow the Great Wall, all the way to the end.'), at: ['cliffs', 44, 8] };
    if (!caught(g, '灯')) return { rebus: '🤖 🔥', text: t('新城里有个机器人，长得像“丁”。它缺一点火。', 'There’s a robot in the new city shaped like 丁. It’s short of a fire.'), at: ['neon', 24, 20] };
    if (!g.flag('manman')) return { rebus: '👩🏻‍💻 🦾', text: t('跟小满说说奶奶。', 'Tell Xiaoman about her grandma.'), at: ['neon', 37, 11] };
    return { rebus: '🚄 🏮', text: t(`${four(g)}个字都有了。回家的车在等。`, 'You have all four. The train home is waiting.'), at: ['neon', 24, 41] };
  },
};
