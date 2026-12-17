import { emo } from '../engine/emoji';
import { RECIPES } from '../game/items';
import { SCENE_IDS, getScene } from '../game/scenes';
import { keepsake, worldOf } from '../game/worlds';
import { sfx } from '../engine/audio';
import type { Game } from '../game/game';

/**
 * The dictionary: every emoji, what it is called, what it is made of, what it
 * makes, what it goes with, and which of the places you have been it turns up
 * in. Any of them can be given words of your own.
 */

interface Entry {
  e: string;
  name: string;
  shelf: string;
  n: number;
}
interface Shelf {
  id: string;
  title: string;
  icon: string;
  list: Entry[];
}

/** Ideas that cut across the shelves. What an emoji is *about*, rather than what it is. */
const IDEAS: Record<string, string> = {
  sea: '🌊🐚🐠🐟🐡🦈🐙🦑🐬🐳🐋🦀🦞🦐🦪🪸🪼⚓⛵🚢🏝️🏖️🧜🔱🏴‍☠️🧂💧🐢🦭🐧🫧🎣',
  night: '🌙🌕🌑🌚🌛🌠🌌🌃⭐🌟✨🦉🦇🔦🕯️🛏️😴💤🐺🌉🔭🧛👻',
  light: '☀️🌞💡🔦🕯️🪔🏮🔥⭐🌟✨⚡🌅🌈🎆🎇💎🪩',
  fire: '🔥🌋🐉🧨🎆🕯️🪔🏕️🚒🧯☀️🌶️🐦‍🔥❤️‍🔥🧑‍🚒',
  ice: '❄️☃️⛄🧊🏔️🐧🐻‍❄️⛸️🎿⛷️🏂🛷🧣🧤🍧🍦🥶',
  love: '❤️💛💚💙💜💔❤️‍🔥❤️‍🩹💌💘💝💍🌹💐😍🥰💋💑💒🫶🕊️',
  death: '💀☠️⚰️⚱️🪦👻🥀🕯️🦴🐦‍⬛🖤🧟🪽😇',
  memory: '📷🎞️🖼️📼📜🕰️⏳💌🧸🪞🗝️📔🎼🕯️📻🧠🐘',
  time: '⌛⏳⌚⏰⏱️🕰️🕛🕐📅🌅🌇🦖🗿🏺🌳🐢',
  journey: '🧭🗺️🎒🥾👣⛺🏕️⛰️🛤️🛣️🚂⛵🐫🪧🌄🌉🚪🧳',
  magic: '🪄🔮🧙🧚🧞🦄✨⭐🌙🃏🧪⚗️🐉🗝️👑🪬🧿',
  music: '🎵🎶🎼🎹🎸🎺🎻🥁🎷🪗🪕🪘🪈🪇🎤🎧📻🔔🐦🦗💃',
  growing: '🌱🌿☘️🍀🌳🌲🌴🌵🌷🌹🌻🌼🌾🍄🪴🌰🫘💧☀️🧑‍🌾🐝🪱',
  kingdom: '👑🏰🤴👸💂⚔️🛡️🐎🃏🏹🗡️💎📜🦁',
  secrets: '🗝️🔐🔒🕵️🤫🤐🕳️🎭🚪📜🧩🔍👁️🦊',
  weather: '☀️⛅☁️🌧️⛈️🌩️❄️🌨️🌪️🌫️🌬️🌈☔☂️⚡🌡️',
  sleep: '😴💤🛏️🌙🧸🐑🛌⭐🥱🦉🐨',
  baking: '🍞🥐🥖🥨🥯🧁🎂🍰🍪🥧🧇🥞🌾🥚🧈🥛🍯🧑‍🍳',
  wisdom: '🦉📚📖🧠🧙🧓🐢🐘🪷🧘🌳🔭',
  luck: '🍀🐞🧧🎰🎲🪙🐈‍⬛🪬🧿🌠🥠🎋',
  flight: '🪽🪶🕊️🦅🦇🦋🐝🚀✈️🛸🎈🪁🪂🐉🛩️🚁',
  home: '🏠🏡🚪🪟🛋️🛏️🪴🍲☕🧣🐈🐕🕯️🧺🫖',
  work: '🧑‍🌾🧑‍🍳🧑‍🚒🧑‍🚀🧑‍🎨🧑‍🔧🧑‍🔬🧑‍🏫👷🔨🪚🧰💼💻',
  sport: '⚽🏀🏈⚾🎾🏐🏉🎱🏓🏸🥅⛳🏹🥊🛹⛸️🎿🏆🥇',
  water: '💧💦🌊🚰🚿🛁🌧️🏞️⛲🧊🐟🚣🏊🫗☔',
  happy: '😀😃😄😁😊🙂🥰😍🤗🥳😺☀️🎉',
  sad: '😢😭😞😔🥺☹️🙁😿💔🥀🌧️',
  angry: '😠😡🤬👿💢😤🌋',
  car: '🚗🚙🏎️🚕🚓🛻🚘',
  phone: '📱☎️📞📲🤳',
  money: '💰💵💴💶💷🪙💳💸🤑🏦',
  cold: '❄️⛄☃️🧊🥶🧣🧤🏔️',
  hot: '🥵🔥☀️🌶️♨️🏜️🌋',
  tree: '🌳🌲🌴🎄🎋🍎🪵🌰',
  laugh: '😂🤣😆😹😄',
  tired: '😴🥱😪😫💤',
  thinking: '🤔🧠💭🧐💡',
  drink: '☕🍵🥤🧃🍺🍷🥛🧋🫖🍹💧',
  river: '🏞️🛶🌊💧🐟🌉🦦🦫',
  strange: '👽🛸👾🤖🌀🕳️🫥🗿🦑🍄🪩🧿🫨',
  small: '🐜🐞🐝🐛🐌🪲🦠🌱🫘🪙🧷🐁🐥🪺',
  old: '🏛️🏺🗿📜🦖🦕🦣🕰️🧓🪨🦴⚱️🐢🗝️',
};

const JOBS: Record<string, string> = { '⚕️': 'health worker', '⚖️': 'judge', '✈️': 'pilot', '🌾': 'farmer', '🍳': 'cook', '🍼': 'feeding a baby', '🎄': 'Mx Claus', '🎓': 'graduate', '🎤': 'singer', '🎨': 'artist', '🏫': 'teacher', '🏭': 'factory worker', '💻': 'technologist', '💼': 'office worker', '🔧': 'mechanic', '🔬': 'scientist', '🚀': 'astronaut', '🚒': 'firefighter', '🦯': 'with a cane', '🦼': 'in a powered chair', '🦽': 'in a wheelchair', '🦰': 'with red hair', '🦱': 'with curly hair', '🦲': 'with no hair', '🦳': 'with white hair' };
const KNOWN: Record<string, string> = { '⛓️‍💥': 'broken chain', '❤️‍🔥': 'heart on fire', '❤️‍🩹': 'mending heart', '🍄‍🟫': 'brown mushroom', '🍋‍🟩': 'lime', '🏳️‍🌈': 'rainbow flag', '🏳️‍⚧️': 'transgender flag', '🏴‍☠️': 'pirate flag', '🐈‍⬛': 'black cat', '🐕‍🦺': 'service dog', '🐦‍⬛': 'black bird', '🐦‍🔥': 'phoenix', '🐻‍❄️': 'polar bear', '👁️‍🗨️': 'eye in a speech bubble', '😮‍💨': 'sighing face', '😵‍💫': 'face with spiral eyes', '😶‍🌫️': 'face in clouds' };

const WORDS_KEY = 'emojirama.words.v1';
let mine: Record<string, string[]> = {};
try {
  mine = JSON.parse(localStorage.getItem(WORDS_KEY) ?? '{}');
} catch {
  mine = {};
}
const storeMine = () => {
  try {
    localStorage.setItem(WORDS_KEY, JSON.stringify(mine));
  } catch {
    /* private mode */
  }
};

const bare = (e: string) => e.replace(/️/g, '');
const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const split = (s: string) => [...seg.segment(s)].map((x) => x.segment);

let shelves: Shelf[] = [];
const all = new Map<string, Entry>();
const ideasOf = new Map<string, string[]>();
let loading: Promise<void> | null = null;

function load(): Promise<void> {
  return (loading ??= import('../data/book').then(({ SHELVES, JOINED, SIGNS }) => {
    let n = 0;
    const add = (shelf: string, e: string, name: string): Entry => {
      const x = { e, name, shelf, n: n++ };
      all.set(bare(e), x);
      return x;
    };
    const read = (line: string): [string, string] => [line.slice(0, line.indexOf(' ')), line.slice(line.indexOf(' ') + 1)];
    for (const block of SHELVES.split('\n\n')) {
      const [head, ...rows] = block.split('\n');
      const [id, title, icon] = head.split('|');
      shelves.push({ id, title, icon, list: rows.map((r) => add(id, ...read(r))) });
    }
    const nameOf = (e: string) => all.get(bare(e))?.name ?? '';
    const joined = JOINED.split(' ').map((e) => {
      const [a, b] = e.split('‍');
      const sex = b.startsWith('♂') ? 'man, ' : b.startsWith('♀') ? 'woman, ' : '';
      const who = a === '👨' ? 'man' : a === '👩' ? 'woman' : 'person';
      return add('joined', e, KNOWN[e] ?? (sex ? sex + nameOf(a) : JOBS[b] ? (JOBS[b].startsWith('with') || JOBS[b].startsWith('in ') ? `${who} ${JOBS[b]}` : who === 'person' ? JOBS[b] : `${who}, ${JOBS[b]}`) : `${nameOf(a)} and ${nameOf(b) || 'direction'}`));
    });
    shelves.push({ id: 'joined', title: 'Joined words', icon: '🧑‍🌾', list: joined });
    // flags are pairs of letters, and the device already knows every country's name
    const names = new Intl.DisplayNames(undefined, { type: 'region' });
    const flags: Entry[] = [];
    const A = 0x1f1e6;
    for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) {
      const code = String.fromCharCode(65 + i, 65 + j);
      const nm = names.of(code);
      if (nm && nm !== code && !/unknown|pseudo|outlying oceania/i.test(nm) && !['QO', 'XA', 'XB', 'ZZ', 'EZ', 'BU', 'CS', 'DD', 'FX', 'NT', 'SU', 'TP', 'YD', 'YU', 'ZR', 'AN', 'UK', 'DY', 'HV', 'NH', 'RH', 'VD'].includes(code)) flags.push(add('flags', String.fromCodePoint(A + i, A + j), nm));
    }
    shelves.push({ id: 'flags', title: 'Flags', icon: '🏳️', list: flags });
    for (const block of SIGNS.split('\n\n')) {
      const [title, ...rows] = block.split('\n');
      const list = rows.map((r) => add('sign:' + title, ...read(r))).filter((x) => drawable(x.e));
      if (list.length) shelves.push({ id: 'sign:' + title, title, icon: list[0].e, list });
    }
    for (const [idea, s] of Object.entries(IDEAS)) for (const e of split(s)) ideasOf.set(bare(e), [...(ideasOf.get(bare(e)) ?? []), idea]);
  }));
}

/** Can this device draw it, or would it be an empty box? Compared against a character nobody has. */
let blank = '';
const probe = document.createElement('canvas');
probe.width = probe.height = 24;
function drawable(e: string): boolean {
  const c = probe.getContext('2d', { willReadFrequently: true })!;
  const ink = (s: string) => {
    c.clearRect(0, 0, 24, 24);
    c.font = '16px "Noto Sans Egyptian Hieroglyphs","Segoe UI Historic",sans-serif';
    c.fillText(s, 2, 18);
    let h = 0;
    const d = c.getImageData(0, 0, 24, 24).data;
    for (let i = 3; i < d.length; i += 4) h = (h * 31 + d[i]) | 0;
    return String(h);
  };
  blank ||= ink('\u{10FFFE}');
  return ink(e) !== blank;
}

// ---- where things turn up
let where: Map<string, Set<string>> | null = null;
function livesIn(e: string): Set<string> {
  if (!where) {
    where = new Map();
    for (const id of SCENE_IDS) {
      const d = getScene(id);
      for (const x of d.ents) {
        const k = bare(x.e);
        if (!where.has(k)) where.set(k, new Set());
        where.get(k)!.add(id);
      }
    }
  }
  return where.get(bare(e)) ?? new Set();
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const x = document.createElement(tag);
  if (cls) x.className = cls;
  if (text) x.textContent = text;
  return x;
};

let shelf = 'animals';
let query = '';
let open: string | null = null;

function search(q: string): Entry[] {
  const ws = q.toLowerCase().split(/\s+/).filter(Boolean);
  const score = (x: Entry) => {
    let total = 0;
    const key = bare(x.e), tags = [...(mine[key] ?? []), ...(ideasOf.get(key) ?? [])];
    for (const w of ws) {
      const s = key === bare(w) ? 9 : (mine[key] ?? []).some((t) => t.toLowerCase().startsWith(w)) ? 8 : x.name.toLowerCase() === w ? 7 : x.name.toLowerCase().split(/[\s-]+/).some((p) => p.startsWith(w)) ? 5 : tags.some((t) => t.startsWith(w)) ? 4 : x.name.toLowerCase().includes(w) ? 2 : 0;
      if (!s) return 0;
      total += s;
    }
    return total;
  };
  return [...all.values()].map((x) => [x, score(x)] as const).filter(([, s]) => s).sort((a, b) => b[1] - a[1] || a[0].n - b[0].n).slice(0, 160).map(([x]) => x);
}

/** Emoji that go with this one: shared ideas count most, then shared words, then neighbours on the shelf. */
function related(x: Entry): Entry[] {
  const key = bare(x.e), ideas = new Set(ideasOf.get(key) ?? []);
  const words = new Set([...x.name.split(/[\s-]+/).filter((w) => w.length > 3), ...(mine[key] ?? [])]);
  return [...all.values()]
    .filter((y) => y !== x && (!y.shelf.startsWith('sign:') || x.shelf === y.shelf))
    .map((y) => {
      const k = bare(y.e);
      let s = 0;
      for (const i of ideasOf.get(k) ?? []) if (ideas.has(i)) s += 3;
      for (const w of [...y.name.split(/[\s-]+/), ...(mine[k] ?? [])]) if (words.has(w)) s += 4;
      if (y.shelf === x.shelf) s += 1.5 - Math.min(1.4, Math.abs(y.n - x.n) * 0.04);
      return [y, s] as const;
    })
    .filter(([, s]) => s > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(([y]) => y);
}

export interface BookHooks {
  bench: (e: string) => void;
}

export function renderBook(body: HTMLElement, game: Game, hooks: BookHooks, rerender: () => void) {
  body.append(el('div', 'page-title', 'Dictionary'));
  if (!shelves.length) {
    body.append(el('div', 'page-sub', 'Opening the book…'));
    load().then(rerender);
    return;
  }
  const count = [...all.values()].filter((x) => !x.shelf.startsWith('sign:')).length;
  body.append(el('div', 'page-sub', `${count.toLocaleString()} emoji, and some much older writing. Give any of them words of your own.`));

  const wrap = el('div', 'book' + (open ? ' reading' : ''));
  const left = el('div', 'book-list'), right = el('div', 'book-page');
  const find = el('input', 'find');
  find.type = 'search';
  find.placeholder = 'Search names, ideas, your own words';
  find.value = query;
  find.setAttribute('aria-label', 'Search the dictionary');
  const tabs = el('div', 'shelves'), grid = el('div', 'glyphs');
  const paintList = () => {
    tabs.replaceChildren(
      ...shelves.map((s) => {
        const b = el('button', 'shelf' + (!query && s.id === shelf ? ' active' : ''));
        b.append(emo(s.icon), el('span', '', s.title));
        b.addEventListener('click', () => {
          shelf = s.id;
          query = find.value = '';
          sfx.select();
          paintList();
        });
        return b;
      }),
    );
    const list = query ? search(query) : shelves.find((s) => s.id === shelf)!.list;
    grid.replaceChildren(
      ...list.map((x) => {
        const b = el('button', 'glyph' + (x.e === open ? ' active' : ''));
        b.title = x.name;
        b.setAttribute('aria-label', x.name);
        b.append(emo(x.e));
        if (mine[bare(x.e)]?.length) b.append(el('i'));
        b.addEventListener('click', () => show(x.e));
        return b;
      }),
    );
    if (!list.length) grid.append(el('div', 'empty', `Nothing is called “${query}” yet. Open an emoji and give it that word.`));
  };
  find.addEventListener('input', () => {
    query = find.value.trim();
    paintList();
  });
  const show = (e: string) => {
    open = e;
    sfx.select();
    wrap.classList.add('reading');
    grid.querySelectorAll('.glyph').forEach((g) => g.classList.toggle('active', g.querySelector('.emo')?.getAttribute('data-emo') === e));
    paintPage();
  };
  const chips = (title: string, list: Entry[]) => {
    if (!list.length) return;
    const row = el('div', 'kin');
    for (const x of list) {
      const b = el('button', 'glyph');
      b.title = x.name;
      b.setAttribute('aria-label', x.name);
      b.append(emo(x.e));
      b.addEventListener('click', () => show(x.e));
      row.append(b);
    }
    right.append(el('div', 'book-h', title), row);
  };
  const paintPage = () => {
    right.replaceChildren();
    const x = open ? all.get(bare(open)) : null;
    if (!x) {
      right.append(el('div', 'empty', 'Pick one to read about it.'));
      return;
    }
    const key = bare(x.e), sign = x.shelf.startsWith('sign:');
    const back = el('button', 'book-back', '← All');
    back.addEventListener('click', () => {
      open = null;
      wrap.classList.remove('reading');
      paintList();
      paintPage();
    });
    const head = el('div', 'book-head'), tx = el('div');
    head.append(emo(x.e, 'huge'), tx);
    tx.append(el('div', 'book-name', x.name), el('div', 'book-code', [...x.e].map((c) => 'U+' + c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')).join(' ')));
    const ks = keepsake(x.e);
    if (ks && game.save.inv[x.e]) tx.append(el('div', 'book-line', `${ks.name}. ${ks.line}`));
    right.append(back, head);
    const act = el('div', 'book-act');
    const put = el('button', 'btn', 'Put it on the bench');
    put.addEventListener('click', () => hooks.bench(x.e));
    act.append(put);
    if (!sign) {
      const be = el('button', 'btn', game.save.avatar === x.e ? 'This is you' : 'Be this');
      be.disabled = game.save.avatar === x.e;
      be.addEventListener('click', () => {
        game.setAvatar(x.e);
        sfx.join();
        paintPage();
      });
      act.append(be);
    }
    right.append(act);

    // words
    right.append(el('div', 'book-h', 'Words'));
    const tags = el('div', 'tags');
    for (const i of ideasOf.get(key) ?? []) {
      const b = el('button', 'tagx', i);
      b.addEventListener('click', () => {
        query = find.value = i;
        paintList();
        wrap.classList.remove('reading');
        grid.scrollTop = 0;
      });
      tags.append(b);
    }
    for (const w of mine[key] ?? []) {
      const b = el('button', 'tagx own', w);
      b.title = 'Yours. Tap to remove it';
      b.append(el('s', '', '✕'));
      b.addEventListener('click', () => {
        mine[key] = mine[key].filter((v) => v !== w);
        if (!mine[key].length) delete mine[key];
        storeMine();
        paintPage();
        paintList();
      });
      tags.append(b);
    }
    const form = el('form', 'tag-add'), inp = el('input');
    inp.placeholder = 'Add your own word';
    inp.maxLength = 28;
    inp.setAttribute('aria-label', `Add your own word to ${x.name}`);
    const ok = el('button', '', 'Add');
    form.append(inp, ok);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const w = inp.value.trim();
      if (!w || mine[key]?.includes(w)) return;
      (mine[key] ??= []).push(w);
      storeMine();
      sfx.pickup();
      paintPage();
      paintList();
      right.querySelector<HTMLInputElement>('.tag-add input')?.focus();
    });
    tags.append(form);
    right.append(tags);

    const get = (e: string) => all.get(bare(e));
    if (x.e.includes('‍')) chips('Joined from', x.e.split('‍').map(get).filter((y): y is Entry => !!y));
    const makes = new Set<Entry>();
    for (const y of shelves.find((s) => s.id === 'joined')!.list) if (y.e.split('‍').some((p) => bare(p) === key)) makes.add(y);
    for (const r of RECIPES) if ((bare(r.a) === key || bare(r.b) === key) && game.save.lexicon.includes(r.id)) { const y = get(r.out); if (y) makes.add(y); }
    chips('Makes', [...makes].slice(0, 24));
    chips('Goes with', related(x));

    const home = [...livesIn(x.e)];
    const known = home.filter((id) => new Set(game.beenAnywhere()).has(id));
    if (home.length) {
      right.append(el('div', 'book-h', 'Where you’ll find it'));
      const more = home.length - known.length;
      right.append(el('div', 'book-line', [known.map((id) => `${getScene(id).name} (${worldOf(id).name})`).join(', '), more ? `${known.length ? 'and ' : ''}${more} ${more === 1 ? 'place' : 'places'} you haven’t been` : ''].filter(Boolean).join(', ') + '.'));
    }
    right.scrollTop = 0;
  };
  paintList();
  paintPage();
  left.append(find, tabs, grid);
  wrap.append(left, right);
  body.append(wrap);
}

/** Open the book at a particular emoji. */
export const openAt = (e: string) => {
  open = e;
};
