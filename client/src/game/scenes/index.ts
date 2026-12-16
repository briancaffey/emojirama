import type { SceneData } from '../types';
import { hamlet } from './hamlet';
import { woods } from './woods';
import { castle } from './castle';
import { caverns } from './caverns';
import { cove } from './cove';
import { width } from './width';
import { bazaar } from './bazaar';
import { wilds } from './wilds';
import { moon } from './moon';

const BUILDERS: Record<string, () => SceneData> = { hamlet, woods, castle, caverns, cove, width, bazaar, wilds, moon };
const cache = new Map<string, SceneData>();

export const SCENE_IDS = Object.keys(BUILDERS);

export function getScene(id: string): SceneData {
  let s = cache.get(id);
  if (!s) {
    s = (BUILDERS[id] ?? BUILDERS.hamlet)();
    cache.set(id, s);
  }
  return s;
}
