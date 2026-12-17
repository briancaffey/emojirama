import { emo } from '../engine/emoji';
import { FINISHES } from '../engine/finishes';
import { SCRIPTS } from '../engine/glyphs';
import { STYLES } from '../engine/pieces';
import { Surf, SURFACES } from '../engine/surfaces';
import { sfx } from '../engine/audio';
import { bench, setBench } from '../game/bench';
import type { Game } from '../game/game';

/**
 * The Lab: every material there is, on a bench you can walk round. Open it in
 * the Workshop and the page becomes a side sheet, so you see each change made.
 */
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const x = document.createElement(tag);
  if (cls) x.className = cls;
  if (text) x.textContent = text;
  return x;
};
const FAVES = ['🦊', '🌳', '🏛️', '🐋', '🌸', '🗿', '👑', '🦉', '🐉', '🎈', '💎', '🕯️'];

export function renderLab(body: HTMLElement, g: Game, hooks: { book: () => void; close: () => void }, rerender: () => void) {
  const there = g.data.id === 'workshop';
  body.append(el('div', 'page-title', 'Lab'));
  body.append(el('div', 'page-sub', there ? 'Change something and watch the bench.' : 'Anything in these worlds can be made of anything else. Set something out here, then go and look at it.'));
  if (!there) {
    const b = el('button', 'btn primary', 'Go to the Workshop');
    b.addEventListener('click', () => {
      hooks.close();
      g.enterWorld('workshop');
    });
    body.append(b);
  }
  const apply = (patch: Parameters<typeof setBench>[0]) => {
    setBench(patch);
    g.rebench();
    sfx.select();
    rerender();
  };
  const group = (title: string, note = '') => {
    const s = el('div', 'set-group');
    s.append(el('div', 'set-label', title));
    if (note) s.append(el('div', 'set-note', note));
    const o = el('div', 'opts');
    s.append(o);
    body.append(s);
    return { s, o };
  };
  const chip = (box: HTMLElement, label: string, on: boolean, fn: () => void, swatch?: number) => {
    const b = el('button', 'opt chip' + (on ? ' active' : ''));
    if (swatch !== undefined) {
      const i = el('i', 'swatch');
      i.style.background = '#' + swatch.toString(16).padStart(6, '0');
      b.append(i);
    }
    b.append(el('span', 'opt-label', label));
    b.addEventListener('click', fn);
    box.append(b);
  };

  const a = group('On the bench');
  for (const e of FAVES.includes(bench.e) ? FAVES : [bench.e, ...FAVES]) {
    const b = el('button', 'glyph' + (bench.e === e ? ' active' : ''));
    b.append(emo(e));
    b.addEventListener('click', () => apply({ e }));
    a.o.append(b);
  }
  const more = el('button', 'opt chip', 'Any other, from the dictionary');
  more.addEventListener('click', hooks.book);
  a.o.append(more);

  const fin = FINISHES.find((f) => f.id === bench.finish) ?? FINISHES[0];
  const f = group('Made of', fin.blurb);
  for (const x of FINISHES) chip(f.o, x.name, x.id === bench.finish, () => apply({ finish: x.id }));
  const wear = el('button', 'btn', g.settings.finish === bench.finish ? 'You’re wearing this' : 'Wear it yourself, everywhere');
  wear.disabled = g.settings.finish === bench.finish;
  wear.style.marginTop = '12px';
  wear.addEventListener('click', () => {
    g.applySettings({ finish: bench.finish });
    sfx.join();
    rerender();
  });
  f.s.append(wear);

  const surf = SURFACES.find((s) => s.id === bench.surf) ?? SURFACES[0];
  const s = group('Standing on', surf.blurb);
  for (const x of SURFACES) chip(s.o, x.name, x.id === bench.surf, () => apply({ surf: x.id, color: x.swatch }), x.swatch);

  const seal = group('Sealed inside', 'Best in amber, glass, ice or water, where you can see in.');
  for (const [e, name] of [['', 'Nothing'], ['🪰', 'A fly'], ['🌹', 'A rose'], ['🐟', 'A fish'], ['🗝️', 'A key'], ['💌', 'A letter'], ['🦋', 'A butterfly'], ['🦕', 'A dinosaur']])
    chip(seal.o, name, e === bench.inside, () => apply(e && ![Surf.Amber, Surf.Glass, Surf.Ice, Surf.Water].includes(bench.surf) ? { inside: e, surf: Surf.Amber, color: SURFACES.find((x) => x.id === Surf.Amber)!.swatch } : { inside: e }));

  const w = group('Written on the walls');
  for (const [id, x] of [['', { name: 'Nothing' }] as const, ...Object.entries(SCRIPTS)]) chip(w.o, x.name, id === bench.script, () => apply({ script: id }));

  const st = group('Piece style', 'How every piece stands, in every world.');
  for (const x of STYLES) chip(st.o, x.name, x.id === g.settings.style, () => {
    g.applySettings({ style: x.id });
    sfx.select();
    rerender();
  });
}
