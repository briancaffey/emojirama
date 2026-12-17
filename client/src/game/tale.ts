import type { G } from './types';
import type { JournalEntry } from './story';

/** A world with a story to it: what you can do there, what you know so far, and where you might go next. */
export interface Tale {
  /** Something you carry that you can use anywhere: X, the button at the top, or a tap on yourself. */
  power?: {
    icon: string;
    name: string;
    /** One sentence for the tutorial. */
    lesson: string;
    /** Do you have it yet? */
    have: (g: G) => boolean;
    on?: (g: G) => boolean;
    /** The story flag it switches, if it is that sort of thing. Won't switch if that would drop you in the sea. */
    flag?: string;
    unsafe?: string;
    use: (g: G) => void;
  };
  /** What sort of game this is, for the How to play page. */
  about: string;
  journal: (g: G) => JournalEntry[];
  /** A nudge, never an answer. `at` adds a direction when it is in the same place. */
  hint: (g: G) => { rebus: string; text: string; at?: [string, number, number] };
}
