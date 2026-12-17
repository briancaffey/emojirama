import type { G } from '../../types';

/**
 * FIVE PAST FOUR
 *
 * A wood that keeps hold of whatever you can't bear to lose. Somebody asked it
 * to keep an afternoon, and it has been four o'clock ever since. You can read
 * the tags, and your hands are warm: hold them to a thing and it happens, once,
 * and is over. Or leave it as it is. Both are kind.
 */
export interface Moment {
  id: string;
  e: string;
  x: number;
  y: number;
  /** In her handwriting. */
  tag: string;
  /** What happens when it is let happen. */
  then: string[];
  notes: number[];
  bits: string[];
}

export const MOMENTS: Moment[] = [
  { id: 'kite', e: '🪁', x: 47, y: 44, tag: '“The first day. I ran the wrong way and it flew anyway.”', then: ['It comes loose with a crack like a knuckle, and goes straight up.', 'A long way off somebody laughs, the way you laugh when you’re nineteen and it isn’t even that funny.'], notes: [0, 2, 4, 7, 9], bits: ['🪁', '☁️', '✨'] },
  { id: 'dog', e: '🐕', x: 17, y: 44, tag: '“Biscuit, about to catch it.”', then: ['He’s been about to catch it for nineteen years.', 'He catches it.', 'He brings it to you, because you’re the one who’s here.'], notes: [4, 4, 7, 4, 9], bits: ['🎾', '🌿', '✨'] },
  { id: 'cake', e: '🎂', x: 51, y: 30, tag: '“His forty-first. They were the kind that don’t blow out.”', then: ['The candles go out.', 'The smoke goes up in a thin line, and wobbles, and then it’s only air. Somebody claps.'], notes: [7, 5, 4, 2, 0], bits: ['🕯️', '🎉', '💨'] },
  { id: 'rain', e: '☔', x: 13, y: 29, tag: '“The bad week. I don’t know why I kept this one.”', then: ['It rains, very hard, for about a minute.', 'Two people who weren’t speaking get under the same umbrella, because there’s only one.', 'Then it stops. That was all it ever needed to do.'], notes: [2, 1, 0, 1, 4], bits: ['💧', '💧', '🌧️'] },
  { id: 'song', e: '🎻', x: 46, y: 15, tag: '“He only ever learned the first half.”', then: ['The first half of something, played quite badly, with a lot of feeling.', 'It stops where it always stopped.', 'And then a bird in the next tree does the rest.'], notes: [0, 4, 2, 5, 4, 7, 9, 11], bits: ['🎵', '🎶', '🐦'] },
  { id: 'tea', e: '☕', x: 42, y: 37, tag: '“A Tuesday. Nothing happened.”', then: ['Steam. A chair creaks. Somebody turns a page, and breathes in as if to say something, and doesn’t.', 'That’s all. It takes about as long as it takes to drink a cup of tea.', 'You’d have liked it to go on longer.'], notes: [0, 4, 7], bits: ['♨️', '✨'] },
  { id: 'wave', e: '👋', x: 10, y: 11, tag: 'There’s nothing written on this one.', then: ['A man in a doorway, with his coat on. He’s only going to the shop.', 'He looks back and waves. She’s hunting for her keys, and says “Mm, see you,” and doesn’t look up.', 'He waves anyway. He isn’t sad about it. He’s thinking about the gate.'], notes: [7, 4, 0], bits: ['🍂', '✨'] },
];
export const let_ = (g: G, id: string) => g.flag('let_' + id);
export const loose = (g: G) => MOMENTS.filter((m) => let_(g, m.id)).length;

/** What the clock says. It moves when something is let go of. */
export function clock(g: G): string {
  if (g.flag('done')) return 'Five past four, and getting on.';
  const s = loose(g) * 40;
  return s === 0 ? 'Four o’clock. Exactly.' : `Four o’clock and ${s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} minute${s >= 120 ? 's' : ''}${s % 60 ? ` ${s % 60}` : ''}`}.`;
}
