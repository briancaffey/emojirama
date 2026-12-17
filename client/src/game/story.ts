import type { Text } from '../i18n';
import type { G, Say } from './types';

/**
 * THE GREAT UNJOINING
 *
 * Emoji are a language, and some of its words are literally two smaller
 * words held together by an invisible character: the Zero Width Joiner.
 * 🧑 + 🌾 = 🧑‍🌾. 🐦 + 🔥 = 🐦‍🔥. 🏴 + ☠️ = 🏴‍☠️.
 *
 * In Emojirama the Joiner has gone quiet, and the joined words have fallen
 * apart. You carry a clumsy visible Link and put them back together — the
 * true joins out in the world, and the punning ones (sun·flower, rain·bow)
 * in your bag — until you can open the way to the Width Between and find
 * the Joiner itself.
 */

export interface JournalEntry {
  title: Text;
  text: Text;
  done: boolean;
}

export function journal(g: G): JournalEntry[] {
  const out: JournalEntry[] = [];
  const add = (title: string, text: string, done: boolean) => out.push({ title, text, done });

  if (!g.flag('met_nona')) {
    add('Somebody’s waving', 'An old woman by the cottage is trying to get your attention.', false);
    return out;
  }
  add('A sunflower for Nona', g.flag('nona_flower') ? 'sun · flower. Nona was delighted.' : 'Nona says a ☀️ by the pond and a 🌼 in the square make something together. Join them in your bag.', g.flag('nona_flower'));
  add('The person near the wheat', g.flag('farmer') ? 'Barley is a farmer again.' : 'South of the cottage, someone stands beside a field, sure they used to be more than this.', g.flag('farmer'));
  if (g.flag('farmer')) add('Wings for the woods', g.flag('elf_pass') ? 'Elowen let you into the deep woods.' : 'The elf in the Whispering Woods only admits those who carry wings. Barley’s 🧈 and a 🪰… say it out loud.', g.flag('elf_pass'));
  if (g.flag('heard_key') || g.flag('elf_pass')) add('The monkey has the key', g.flag('gate_open') ? 'The castle gate stands open.' : g.has('🔑') ? 'You have the key. Show it to the guard.' : 'The castle key was stolen by a monkey. Mon·key. Of course. What does a monkey want?', g.flag('gate_open'));
  if (g.flag('gate_open')) add('A person in a nice chair', g.flag('king') ? 'Long live King Rex.' : g.has('👑') ? 'Bring the crown back to the throne room.' : g.flag('king_quest') ? 'The Ogre of the Glimmer Caverns has the crown. The royal pickaxe will clear the rockfall south-east of the Hamlet.' : 'Somebody in the throne room needs to talk.', g.flag('king'));
  if (g.flag('boulder_gone')) add('What ogres want', g.flag('ogre_fed') ? 'Grumbold traded the crown for popcorn.' : 'The ogre is hungry for something that goes pop. 🌽 from Barley, heat from the caverns.', g.flag('ogre_fed'));
  if (g.flag('elf_pass')) add('The bird who forgot', g.flag('phoenix') ? 'bird + fire. She remembered.' : 'In the deep woods, a small grey bird sits in the ashes. She says she used to burn.', g.flag('phoenix'));
  if (g.flag('met_captain')) add('A flag with nothing on it', g.flag('pirate') ? 'The Jolly Roger flies again.' : 'The captain’s flag is plain black. ❌ marks the spot, somewhere on the beach.', g.flag('pirate'));
  if (g.flag('pirate')) add('The mermaid’s three words', g.flag('mermaid') ? 'Marina gave you a drop that never dries.' : 'The captain will row you to the islet. Someone there likes riddles.', g.flag('mermaid'));
  if (g.flag('king') || g.flag('mermaid') || g.flag('phoenix')) add('Rain · Bow', g.flag('rainbow_placed') ? 'The arch is whole.' : 'The old arch north-west of the Hamlet is missing its word. ☁️ + 💧, and then a 🎀.', g.flag('rainbow_placed'));
  add('Down the hill', g.flag('seen_bazaar') ? 'The Ampersand Bazaar: buy, sell, plant, fish, and mend a few half-people.' : 'South of the Hamlet a stair leads down the hill. You can hear haggling.', g.flag('seen_bazaar'));
  if (g.flag('seen_bazaar')) add('And so on…', g.flag('seen_wilds') ? `The Ellipsis goes on forever. Words rejoined so far: ${g.words()}. Kinds of thing held: ${g.seen()}.` : 'The Bazaar’s far gate opens on somewhere that doesn’t stop.', false);
  if (g.flag('rainbow_placed')) add('The Width Between', g.flag('ending') ? 'You met the Joiner. Emojirama holds together.' : 'Step through the arch.', g.flag('ending'));
  return out;
}

/** The main thread, as picture-riddles (for thinking) and plain words (for owls). */
const STEPS: [string, string, string][] = [
  ['met_nona', '👵 ❗', 'Somebody by the cottage is waving at you. Walk into her to say hello.'],
  ['nona_flower', '☀️ + 🌼 = ❓ → 👵', 'Sun. Flower. Two small words, one tall yellow one. Open your bag and introduce them.'],
  ['farmer', '🌾 → 🧑', 'A person. Some wheat. Bring one to the other and see who they turn out to be.'],
  ['elf_pass', '🧈 + 🪰 = ❓ → 🧝', 'Butter. Fly. I shall say no more. …Butterfly. I said more.'],
  ['gate_open', '🍌 → 🐒 → 🔑 → 💂', 'A mon·key always has a key. It’s right there in the name. They trade for fruit.'],
  ['king_quest', '🏰 → 🪑 ❓', 'The castle is open. I’d go and see who’s sitting on the throne, if anyone is.'],
  ['boulder_gone', '⛏️ → 🪨', 'A pick·axe is two tools pretending to be one. Try it on the rockfall south-east of the Hamlet.'],
  ['ogre_fed', '🌽 + 🔥 = ❓ → 👹', 'Corn, plus heat, goes POP. Ogres find this very moving.'],
  ['king', '👑 → 🧑 🪑', 'A crown belongs on a head. Preferably a royal one.'],
  ['phoenix', '🔥 → 🐦', 'There’s a bird in the deep woods who is missing her fire. The caverns have embers to spare.'],
  ['pirate', '⛏️ → ❌ → 🏴', 'East, past the bridge: a captain with an empty flag. ❌ marks the spot. Bring something to dig with.'],
  ['mermaid', '⛵ → 🧜 ❓❓❓', 'The mermaid’s riddles are only compound words. Say the pictures out loud.'],
  ['rainbow_placed', '☁️ + 💧 = ❓ + 🎀 = ❓ → ⛩️', 'Cloud and drop make rain. Rain and bow make… well. Take it to the old arch.'],
  ['ending', '⛩️ → 🌀', 'Through the arch, my dear. I’d come, but owls get lost in abstract spaces.'],
];
const AFTER: [string, string][] = [
  ['⬇️ 🏮 📀', 'South of the Hamlet the hill steps down to the Ampersand Bazaar. Things are bought, sold and half-finished there.'],
  ['🧑 + ❓ = 🧑‍🎨 🧑‍🔧 🧑‍🚀', 'Half the Bazaar is people missing their one thing. A palette. A wrench. A rocket.'],
  ['🚪 … … …', 'Past the Bazaar’s far gate is the Ellipsis. It doesn’t end. Bring snacks.'],
  ['🎣 → 💧 → 🐟 + ❓', 'A rod, some water, and half the fish-words are yours.'],
  ['📒 ❓❓❓ → 🎁', 'The Cataloguer pays for every new kind of thing you’ve ever held.'],
];

/** What to try next: a rebus first, then (if you think again) the words. */
/** Thoughts for the side scenes: [flag that retires the thought, rebus, words]. */
const SIDE: Record<string, [string, string, string][]> = {
  bazaar: [
    ['dog_friend', '🐕 ❤️ 🦴', 'That stray dog keeps looking at the general store. Bones are six coins.'],
    ['baz_stones', '📦 ➡️ 🟥', 'A crate, and one red tile by the water. Things want to be on top of other things.'],
    ['baz_garden', '🕹️ ⬆️ 🌿', 'There is a lever in the west corner, and a garden up on a roof with no stairs. Yet.'],
    ['artist', '🧑 ➕ 🎨', 'Five people here are only half of something. Hand each the right object and they become the other half.'],
    ['rocket_built', '🔧 ➡️ 🚀', 'A mechanic could build nearly anything. Even something that goes straight up.'],
    ['', '🎣 🌊 ␣', 'Buy a rod, face any water, press Space. Sell what bites.'],
    ['', '📒 💰', 'The Cataloguer pays for every new kind of thing you have ever held.'],
    ['', '… ⬇️', 'The Far Gate at the bottom of the bowl opens on a place with no other side.'],
  ],
  wilds: [
    ['', '🚪 🏠', 'Lost? Any lone door standing out here opens back onto the Bazaar.'],
    ['', '🏛️ ❓', 'Stone circles ask riddles. The answers are always something you could carry.'],
    ['', '🍄 ⭕ ✨', 'Step into a ring of mushrooms and see where you come out.'],
    ['', '🗼 👀', 'Towers and pyramids always have one way up. Walk around them first.'],
    ['', '👣 … 👣', 'The ground changes every few hundred steps. Each country grows its own things.'],
  ],
  moon: [
    ['moon_cow', '🐄 ⤴️ 🌙', 'That cow got here somehow. Ask her.'],
    ['', '🧀 👽', 'The cheese is real and the alien will pay for it.'],
    ['', '🎣 ⭐', 'They say the Sea of Tranquillity has stars in it. A rod would settle that.'],
    ['', '🚀 🏠', 'The rocket goes home whenever you do.'],
  ],
};

export function hintFor(g: G): { rebus: string; text: string } {
  // Off the main road the thought is about where you are standing, not the quest back home.
  const here = SIDE[g.where().scene];
  if (here) {
    const open = here.filter(([done]) => !done || !g.flag(done));
    const [, rebus, text] = open[Math.floor(g.steps() / 30) % open.length];
    return { rebus, text };
  }
  for (const [flag, rebus, text] of STEPS) if (!g.flag(flag)) return { rebus, text };
  const [rebus, text] = AFTER[Math.floor(g.steps() / 40) % AFTER.length];
  return { rebus, text };
}

/** Professor Hoo turns up everywhere and always knows roughly what you should do next. */
export async function owlTalk(g: G, say: Say) {
  if (!g.flag('met_owl')) {
    g.set('met_owl');
    await say('Hoo! Professor Hoo. I study words. Whoooo are you? No — don’t tell me, I’ll only want to spell it.');
    await say('A tip, free of charge: when you’re stuck, press H and have a think. Think twice if once isn’t enough.');
  }
  if (!g.flag('met_nona')) return say('I’d start with Nona. She’s the one waving.');
  await say(hintFor(g).text);
}
