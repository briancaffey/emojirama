/**
 * Languages.
 *
 * Everything a player reads is a `Text`: either a plain string, which is
 * English (the language the code is written in), or the same thing written
 * out in several languages, `{ zh: '灯', en: 'lamp' }`. New worlds write their
 * lines both ways, side by side. Older ones need no changes at all: a line is
 * looked up by its own English words in i18n/<language>/, and where there is no
 * entry the English is shown. `{name}` in an entry stands for any run of text ({n} and {all} for a number), so
 * '{n} places to explore' covers all of them.
 *
 * Two languages can be on screen at once: the main one, and a second one
 * underneath it. Left on "auto", each world speaks its own language first.
 *
 * To add a language: add it to LANGS, and a catalogue to CATALOGUES.
 */
import { zhUI } from './zh/ui';

export type Lang = 'en' | 'zh';
export type Words = Partial<Record<Lang, string>>;
export type Text = string | Words;

export interface LangInfo {
  id: Lang;
  /** In itself. */
  name: string;
  /** For the lang attribute, and for choosing a voice to read it aloud. */
  tag: string;
  voice: string;
}
export const LANGS: LangInfo[] = [
  { id: 'en', name: 'English', tag: 'en', voice: 'en-US' },
  { id: 'zh', name: '中文', tag: 'zh-Hans', voice: 'zh-CN' },
];
export const langInfo = (l: Lang) => LANGS.find((x) => x.id === l)!;

type Catalogue = Record<string, string>;
/** English → the other language. The interface first, then (one day) a file per world. */
const CATALOGUES: Partial<Record<Lang, Catalogue[]>> = { zh: [zhUI] };

// ------------------------------------------------------------ which languages are showing

export type LangChoice = 'auto' | Lang;
const now = { main: 'auto' as LangChoice, second: 'auto' as LangChoice | 'off', tongue: 'en' as Lang };
const heard = new Set<() => void>();
/** Told when either language changes. */
export const onLanguage = (fn: () => void) => void heard.add(fn);
const shout = (change: () => void) => {
  const was = mainLang() + secondLang();
  change();
  if (was === mainLang() + secondLang()) return;
  document.documentElement.lang = langInfo(mainLang()).tag;
  for (const fn of heard) fn();
};
export const setLanguages = (main: LangChoice, second: LangChoice | 'off') => shout(() => Object.assign(now, { main, second }));
/** The language of the world being played. */
export const setTongue = (t: Lang = 'en') => shout(() => (now.tongue = t));

export const mainLang = (): Lang => (now.main === 'auto' ? now.tongue : now.main);
export function secondLang(): Lang | null {
  const m = mainLang();
  if (now.second === 'off') return null;
  if (now.second !== 'auto') return now.second === m ? null : now.second;
  // the world's own language if you've chosen to read it in another; English under anything that isn't
  return m !== now.tongue ? now.tongue : m !== 'en' ? 'en' : null;
}

// ------------------------------------------------------------ looking things up

const patterns = new Map<Lang, { re: RegExp; names: string[]; to: string }[]>();
const cache = new Map<string, string | null>();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** English that was asked for in another language and isn't written yet. For whoever translates next. */
export const missing = new Set<string>();

function lookup(en: string, lang: Lang): string | null {
  const id = lang + en;
  const had = cache.get(id);
  if (had !== undefined) return had;
  let out: string | null = null;
  for (const c of CATALOGUES[lang] ?? []) if (c[en] !== undefined) out = c[en];
  if (out === null) {
    let ps = patterns.get(lang);
    if (!ps) {
      ps = (CATALOGUES[lang] ?? []).flatMap((c) => Object.entries(c)).filter(([k]) => k.includes('{')).map(([k, to]) => ({ re: new RegExp('^' + k.split(/(\{\w+\})/).map((p) => (/^\{(n|all)\}$/.test(p) ? '(\\d+)' : /^\{\w+\}$/.test(p) ? '([\\s\\S]+?)' : esc(p))).join('') + '$'), names: [...k.matchAll(/\{(\w+)\}/g)].map((m) => m[1]), to }));
      patterns.set(lang, ps);
    }
    for (const p of ps) {
      const m = p.re.exec(en);
      if (!m) continue;
      // the pieces may be things we know how to say, too
      out = p.to.replace(/\{(\w+)\}/g, (_, n) => { const v = m[p.names.indexOf(n) + 1] ?? ''; return lookup(v, lang) ?? v; });
      break;
    }
  }
  if (out === null && /[a-z]{3}/.test(en)) missing.add(en);
  if (cache.size > 4000) cache.clear();
  cache.set(id, out);
  return out;
}

/** A text in one language, or null if nobody has written it. */
export function inLang(t: Text, lang: Lang): string | null {
  if (typeof t !== 'string') return t[lang] ?? (t.en !== undefined && lang !== 'en' ? lookup(t.en, lang) : null);
  return lang === 'en' ? t : lookup(t, lang);
}
/** What to show: the main line and the language it ended up in, and the line under it. */
export function both(t: Text): { main: string; lang: Lang; second: string | null; under: Lang | null } {
  const m = mainLang(), u = secondLang();
  let lang = m, main = inLang(t, m);
  if (main === null) {
    lang = typeof t === 'string' || t.en !== undefined ? 'en' : (Object.keys(t)[0] as Lang);
    main = typeof t === 'string' ? t : t[lang] ?? '';
  }
  const second = u && u !== lang ? inLang(t, u) : null;
  return { main, lang, second: second === main ? null : second, under: second === null ? null : u };
}
/** Just the main line, for places with room for one. */
export const tr = (t: Text) => both(t).main;

/** Build a text out of others: words`${verb} · ${name}`. */
export function words(parts: TemplateStringsArray, ...vals: (Text | number)[]): Words {
  const out: Words = {};
  for (const { id } of LANGS) {
    if (id !== 'en' && !vals.some((v) => typeof v !== 'number' && inLang(v, id) !== null)) continue;
    out[id] = parts.reduce((s, p, i) => {
      const v = vals[i - 1];
      return s + (typeof v === 'number' ? v : inLang(v, id) ?? inLang(v, 'en') ?? tr(v)) + p;
    });
  }
  return out;
}
/** Is there anything here to read? */
export const blank = (t?: Text) => !t || (typeof t !== 'string' && !Object.values(t).some(Boolean));
