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
import { year } from '../worlds/year/year';
import { spring } from '../worlds/year/spring';
import { summer } from '../worlds/year/summer';
import { autumn } from '../worlds/year/autumn';
import { winter } from '../worlds/year/winter';
import { teahouse } from '../worlds/year/teahouse';
import { bedroom } from '../worlds/hours/bedroom';
import { observatory } from '../worlds/hours/observatory';
import { spectrum } from '../worlds/hours/spectrum';
import { concert } from '../worlds/hours/concert';
import { deep } from '../worlds/hours/deep';
import { cake } from '../worlds/hours/cake';
import { workshop } from '../worlds/workshop/workshop';
import { vesper } from '../worlds/tide/vesper';
import { glasshouse } from '../worlds/tide/glasshouse';
import { archive } from '../worlds/tide/archive';
import { drowned } from '../worlds/tide/drowned';
import { lighthouse } from '../worlds/tide/light';
import { wood } from '../worlds/amber/wood';
import { kitchen } from '../worlds/amber/kitchen';
import { lane } from '../worlds/lights/lane';
import { palace } from '../worlds/lights/palace';
import { cliffs } from '../worlds/lights/cliffs';
import { neon } from '../worlds/lights/neon';
import { train } from '../worlds/lights/train';
import { source } from '../worlds/river/source';
import { ridge } from '../worlds/river/ridge';
import { hollow } from '../worlds/river/hollow';
import { rootmother } from '../worlds/river/rootmother';
import { rapids } from '../worlds/river/rapids';
import { saltsea } from '../worlds/river/saltsea';

const BUILDERS: Record<string, () => SceneData> = {
  hamlet, woods, castle, caverns, cove, width, bazaar, wilds, moon,
  year, spring, summer, autumn, winter, teahouse,
  bedroom, observatory, spectrum, concert, deep, cake,
  vesper, glasshouse, archive, drowned, light: lighthouse,
  source, ridge, hollow, rootmother, rapids, saltsea,
  wood, kitchen,
  lane, palace, cliffs, neon, train,
  workshop,
};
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
