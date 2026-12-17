import { Surf, SURFACES } from '../engine/surfaces';

/** What is set out on the Workshop's bench right now. The scene and the Lab page both read it. */
export interface Bench {
  e: string;
  finish: string;
  surf: number;
  color: number;
  script: string;
  size: number;
  /** Something sealed inside the block, or nothing. */
  inside: string;
}
const KEY = 'emojirama.bench.v1';
const start: Bench = { e: '🦊', finish: 'gold', surf: Surf.Marble, color: SURFACES[Surf.Marble].swatch, script: 'hiero', size: 2, inside: '' };
export const bench: Bench = (() => {
  try {
    return { ...start, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { ...start };
  }
})();
export function setBench(patch: Partial<Bench>) {
  Object.assign(bench, patch);
  try {
    localStorage.setItem(KEY, JSON.stringify(bench));
  } catch {
    /* private mode */
  }
}
