import type { JournalEntry } from '../../story';
import type { Tale } from '../../tale';
import { clock, let_, loose, MOMENTS } from './kit';

const WHAT: Record<string, [string, string]> = {
  kite: ['The kite', 'Up, and still going.'], dog: ['Biscuit', 'He caught it.'], cake: ['The candles', 'Out, at last.'], rain: ['The bad week', 'One umbrella. It stopped.'],
  song: ['The song', 'A bird knew the rest.'], tea: ['A Tuesday', 'About as long as a cup of tea.'], wave: ['The one with no tag', 'He waved.'],
};
export const amber: Tale = {
  about: 'It’s four o’clock, and has been for a long time. Read the paper tags. Hold your hands to a thing and it will happen, once, and be over; or leave it as it is. Then go and sit with Ida.',
  power: {
    icon: '🤲',
    name: 'Warm hands',
    lesson: 'Hold them out, and the warmth goes across the ground in a ring. It shows you paths you’d otherwise miss.',
    have: () => true,
    use: (g) => {
      const p = g.where();
      g.ripple(p.x, p.y, 0.6);
      g.after(0.45, () => g.ripple(p.x, p.y, 0.45));
      g.burst(p.x, p.y, ['✨'], 6, { up: 1 });
      g.note(4, 'bell');
      g.note(0, 'bell', 0.2);
    },
  },
  journal: (g) => {
    const out: JournalEntry[] = [{ title: 'The time', text: clock(g), done: g.flag('done') }];
    for (const m of MOMENTS) if (let_(g, m.id)) out.push({ title: WHAT[m.id][0], text: WHAT[m.id][1], done: true });
    if (g.flag('met_him')) out.push({ title: 'Inside', text: 'He isn’t stuck. He’s finished. She can keep one.', done: g.flag('done') });
    return out;
  },
  hint: (g) => {
    if (g.where().scene === 'kitchen') return g.flag('met_him') ? { rebus: '🍂 👵', text: 'Back out, and tell her.' } : { rebus: '👴 ☕', text: 'He’s by the table. He doesn’t get many visitors.' };
    if (g.flag('done')) return { rebus: '🌱 🌙', text: 'Nothing to do. Have a walk. It’s evening.' };
    if (!g.flag('met_ida')) return { rebus: '👵 🫖', text: 'Over the stream, and straight on. There’s somebody at a table.', at: ['wood', 32, 38] };
    if (!g.flag('met_him')) return { rebus: '🕯️ 🕳️', text: 'There’s a light on at the back of the big one.', at: ['wood', 32, 18] };
    if (!let_(g, 'wave')) return { rebus: '🤲 👀', text: 'One of them hasn’t got a tag. Hold your hands out near the dark ground, and watch where the ring goes.', at: ['wood', 19, 21] };
    const m = MOMENTS.find((x) => !let_(g, x.id));
    return m && loose(g) < 3 ? { rebus: '🏷️', text: 'There’s another tag you haven’t answered.', at: ['wood', m.x, m.y + 3] } : { rebus: '👵 🤲', text: 'Ida’s still sitting there. So is he, in a way.', at: ['wood', 32, 38] };
  },
};
