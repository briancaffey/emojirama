import type { JournalEntry } from '../../story';
import type { G } from '../../types';
import type { Tale } from '../../tale';
import { ended, known, LAMP, lit, MEMORIES, ready } from './kit';

type Hint = ReturnType<Tale['hint']>;

export const tide: Tale = {
  about: 'Nobody here will tell you what happened. Light the lantern and you can see the missing hour; put it out and you’re back in tonight. Some ways are only open in one of them. Go anywhere, in any order, and end it whenever you think you understand.',
  power: {
    icon: '🏮',
    name: 'Your lantern',
    lesson: 'Light it, and the missing hour comes back for as far as it shines. Put it out, and it’s tonight again.',
    have: (g) => g.flag('arrived') && !g.flag('relit') && !g.flag('snuffed'),
    on: lit,
    flag: LAMP,
    unsafe: 'Not here. What you’re standing on is only there in one of them.',
    use: (g) => {
      const p = g.where(), on = lit(g);
      g.ripple(p.x, p.y, on ? 0.55 : 0.3);
      g.burst(p.x, p.y, on ? ['✨', '🔥'] : ['💨'], on ? 10 : 5, { up: 0.9 });
      for (const [i, d] of (on ? [0, 2, 4] : [2, -1]).entries()) g.note(d, 'bell', i * 0.07);
    },
  },
  journal: (g) => {
    if (!g.flag('arrived')) return [];
    const out: JournalEntry[] = [];
    const add = (title: string, text: string, done: boolean) => out.push({ title, text, done });
    add('The clock', g.has('⌚') ? 'It stopped at eleven, thirty years ago, and nobody has mentioned it since.' : 'The clock in the square steps over an hour. What’s in it?', g.has('⌚'));
    add('A light that isn’t', g.has('📓') ? 'The keeper’s log ends: “11.00. Child in the water. Taking the lamp.”' : 'The lighthouse has been dark for years, and the middle of the causeway is gone. It wasn’t always.', g.has('📓'));
    if (g.flag('met_vey')) add('The missing page', g.has('📜') ? 'Thirty-two people were aboard the Halcyon.' : 'Sea, sun, eye, house. The floor of the Archive is listening.', g.has('📜'));
    if (g.flag('seen_drowned')) add('The Halcyon', g.has('🪆') ? 'There was a child aboard, with a doll. You know that doll.' : 'She’s lying where she went down. Someone left something in the bow.', g.has('🪆'));
    if (g.flag('met_ines')) add('The gardener', g.flag('ines') ? 'Ines kept the light. She left it to pull a child out of the sea. The child was you.' : g.has('🧤') ? 'One glove. Who loses one glove?' : 'She knew the lantern. She didn’t want to.', g.flag('ines'));
    if (g.flag('marks')) add('A door with heights on it', '“Found, 11.40.” Then six years. Then, “sent to the mainland, where nobody will ask”.', true);
    if (g.flag('stone')) add('The stone', 'Thirty-one names, cut and then sanded off. Thirty-one. Not thirty-two.', g.has('📜'));
    if (known(g) >= 2) add('What it’s for', ended(g) ? (g.flag('snuffed') ? 'It’s quiet. You’re not sure what this page was about.' : g.flag('shared') ? 'You read them all out. The light goes round.' : 'The hour belongs to them again.') : ready(g) ? 'A list to read. A bell to ring. A flame to read by. And someone who shouldn’t have to stand there alone.' : 'The lamp at the top of the light is waiting. You could end this tonight, or go on finding out.', ended(g));
    return out;
  },
  hint: (g): Hint => {
    if (ended(g)) return { rebus: '🌅', text: 'It’s done. You can stay as long as you like. “Start again” is in Settings, if you’d choose differently.' };
    const here = g.where().scene, on = lit(g);
    if (!g.flag('met_tobias') && here === 'vesper') return { rebus: '🧔 💬', text: 'The ferryman looks as if he’d like to be asked something.', at: ['vesper', 41, 66] };
    if (here === 'drowned' && !g.has('🪆')) return { rebus: '🚢 🪆', text: 'The ship’s hull is open on the near side.', at: ['drowned', 46, 19] };
    if (here === 'archive' && !g.has('📜')) return g.flag('vault') ? { rebus: '📜', text: 'The way to the vault is up.', at: ['archive', 26, 6] } : { rebus: '🌊 🌇 👁️ 🏠', text: 'Walk the four signs in the order Vey told them: sea, sun, eye, house.', at: ['archive', 26, 26] };
    if (here === 'glasshouse' && !g.has('🧤')) return { rebus: on ? '🏮 🚪' : '🏮 🧱', text: 'A bricked-up door was a door once. A broken pane was whole once. Change the light and look at the walls again.' };
    if (here === 'light' && !g.has('📓')) return { rebus: '🏮 📓', text: 'Climb with the lantern lit. The keeper left her log on the stairs.' };
    if (here === 'light' && known(g) < MEMORIES.length) return { rebus: '🪔 ❓', text: 'The lamp will wait. There is more to know down below.' };
    if (here !== 'vesper') return { rebus: '🚪', text: 'You’ve seen what matters here. Probably. Back to the harbour.' };
    if (!g.has('⌚')) return { rebus: '🏮 🕚', text: 'Light the lantern by the clock, and look around its foot.', at: ['vesper', 41, 38] };
    const next: [string, string, string, [string, number, number]][] = [
      ['🧤', '🥀 👵', 'Somebody on the hill is trying to grow roses.', ['vesper', 22, 29]],
      ['📜', '🏛️', 'The Archive has a page missing. Ask about it.', ['vesper', 55, 44]],
      ['🪆', '🏮 🌊 🪜', 'South-west, on a rock: steps going down into the sea. The tide was out, that night.', ['vesper', 13, 65]],
      ['📓', '🏮 🗼', 'The causeway to the light has a gap in it. It didn’t, then.', ['vesper', 39, 14]],
    ];
    for (const [item, rebus, text, at] of next) if (!g.has(item)) return { rebus, text, at };
    if (!g.flag('ines')) return { rebus: '🪆 → 👵', text: 'Show the gardener what you found in the ship.', at: ['vesper', 22, 29] };
    if (!g.has('🛎️')) return { rebus: '🛎️ 👀', text: 'There’s a bell on a rock to the south-east, and the water in front of it shimmers oddly.', at: ['vesper', 60, 60] };
    return { rebus: '🪔 ❗', text: 'The lamp, at the top of the light. You know enough now.', at: ['vesper', 39, 8] };
  },
};
