import type { JournalEntry } from '../../story';
import type { Tale } from '../../tale';
import { gave, GIFTS, holding, left } from './kit';

export const river: Tale = {
  about: 'It only goes one way. Carry the water down to the sea; the river follows where you walk. Anyone you meet may ask for some, and you’ll never be told if you chose right. At the end, you can go round again.',
  power: {
    icon: '💧',
    name: 'The drop',
    lesson: 'Let it fall and catch it: the ring it makes shows you ground you’d otherwise miss.',
    have: (g) => g.flag('drop'),
    on: (g) => left(g) > 0,
    use: (g) => {
      const p = g.where();
      g.ripple(p.x, p.y, 0.6);
      g.after(0.5, () => g.ripple(p.x, p.y, 0.45));
      g.after(1, () => g.ripple(p.x, p.y, 0.35));
      g.burst(p.x, p.y, ['💧', '✨'], 7, { up: 1.2 });
      g.note(7, 'bell');
      g.note(4, 'bell', 0.18);
    },
  },
  journal: (g) => {
    if (!g.flag('drop')) return [];
    const out: JournalEntry[] = [{ title: 'The drop', text: holding(g), done: g.flag('done') }];
    const story: Record<string, [string, string]> = {
      fawn: ['The fawn', 'She drank, and got up, and came with you.'],
      eagle: ['The eagle', 'Eleven days without moving. She’ll tell you if they hatch.'],
      newt: ['The newt', 'He’s never been anywhere. He’s being very quiet.'],
      root: ['The Rootmother', g.num('rootgave') > 1 ? 'She can feel her feet.' : 'It took the edge off.'],
    };
    for (const k of GIFTS) if (gave(g, k)) out.push({ title: story[k][0], text: story[k][1], done: true });
    if (g.flag('passed_fawn') && !gave(g, 'fawn')) out.push({ title: 'The fawn', text: 'It watched you all the way down the hill.', done: true });
    if (g.flag('lied') && !gave(g, 'newt')) out.push({ title: 'The pale thing', text: 'It was a nice smell.', done: true });
    if (g.flag('done')) out.push({ title: 'The sea', text: left(g) === 0 ? 'It rained.' : left(g) === 4 ? 'It was very polite.' : 'Enough, both ways.', done: true });
    return out;
  },
  hint: (g) => {
    const at = g.where().scene;
    if (at === 'saltsea') return g.flag('done') ? { rebus: '🌧️ 🏔️', text: 'Ask the sea again, if you’d like to go round once more.' } : { rebus: '🌊', text: 'Walk out to meet it.', at: ['saltsea', 40, 58] };
    if (at === 'rapids') return { rebus: '💠 💠 💠', text: 'Follow the lights. They know where the rocks aren’t.' };
    if (at === 'ridge') return { rebus: '🌀 💨', text: 'Step where the leaves are going round and the wind will carry you. One way off the biggest rock isn’t marked: let the drop fall and watch.' };
    if (at === 'hollow') return { rebus: '💧 👀', text: 'Downhill. Let the drop fall beside the lake, and watch the water.' };
    if (at === 'rootmother') return gave(g, 'root') || g.flag('met_root') ? { rebus: '🛶', text: 'Past her and down. Or round the back first; there’s a light on.', at: ['rootmother', 38, 80] } : { rebus: '🌳 💬', text: 'She knows you’re here. It would be polite.', at: ['rootmother', 38, 40] };
    return { rebus: '⬇️ 💧', text: 'Downhill. At the bottom you’ll have to choose: the dark way or the windy one. Something on the left-hand cliff caught the light.', at: ['source', 32, 94] };
  },
};
