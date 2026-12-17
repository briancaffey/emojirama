import { PINYIN } from './pinyin';

const LONGEST = Math.max(1, ...Object.keys(PINYIN).map((k) => k.length));
/** Cut a line into words, each with how it sounds (null for anything that isn't Chinese). Longest match wins. */
export function pinyinOf(text: string): [string, string | null][] {
  const out: [string, string | null][] = [];
  for (let i = 0; i < text.length; ) {
    let n = Math.min(LONGEST, text.length - i);
    while (n > 1 && PINYIN[text.slice(i, i + n)] === undefined) n--;
    const w = text.slice(i, i + n);
    out.push([w, PINYIN[w] ?? null]);
    i += n;
  }
  return out;
}
