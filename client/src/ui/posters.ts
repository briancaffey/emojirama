import { emo } from '../engine/emoji';
import type { WorldDef } from '../game/worlds';
import { loadLocalSave, type Save } from '../game/state';
import { RECIPES } from '../game/items';

const h = (tag: string, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** A world's poster, composed from its `poster` list: [emoji, x%, y%, size, tilt]. */
export function poster(w: WorldDef): HTMLElement {
  const p = h('span', 'poster');
  const [c1, c2, c3] = w.card;
  p.style.cssText = `--c1:${c1};--c2:${c2};--c3:${c3}`;
  w.poster.forEach(([e, x, y, s, r = 0], i) => {
    const b = emo(e, 'bit');
    b.style.cssText = `--x:${x}%;--y:${y}%;--s:${s};--r:${r}deg;--n:${i}`;
    p.append(b);
  });
  const tx = h('span', 'poster-tx');
  tx.append(h('div', 'poster-name', w.name), h('div', 'poster-tag', w.tagline));
  p.append(tx);
  return p;
}

export const begun = (s: Save | null) => !!s && (s.steps > 0 || Object.keys(s.taken).length > 0);

export const places = (w: WorldDef) => (w.scenes.length === 1 ? 'One room, and everything in it' : w.oneWay ? 'One way down, and a fork in it' : `${w.scenes.length} places to explore`);

/** "7 of 24 found", or null if this world has not been started. */
export function progress(w: WorldDef, s: Save | null = loadLocalSave(w.id)): string | null {
  if (!s || !begun(s)) return null;
  if (!w.keepsakes.length && w.stroll) return null;
  if (w.stroll) return `${w.keepsakes.filter((k) => s.inv[k.e]).length} of ${w.keepsakes.length} keepsakes found`;
  return `${s.lexicon.length} of ${RECIPES.length} words rejoined`;
}
