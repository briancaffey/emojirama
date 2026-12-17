import type { Tale } from '../tale';
import { tide } from './tide/tale';
import { river } from './river/tale';
import { amber } from './amber/tale';
import { lights } from './lights/tale';

/** Worlds with a story, or at least something to say for themselves. */
export const TALES: Record<string, Tale> = {
  tide,
  river,
  amber,
  lights,
  workshop: {
    about: 'Touch a pedestal, a signpost or a brush and it goes on the bench in the middle. The Lab page has everything in one place.',
    journal: () => [],
    hint: () => ({ rebus: '👆 🦊 ✨', text: 'Touch any pedestal to try its material on the bench. Touch the bench to try the next one.' }),
  },
};
