import { both, inLang, langInfo, type Lang, type Text } from '../i18n';
import { pinyinOf } from '../i18n/zh/reading';

/** Make an element. Its text is shown in the player's language, with their second one under it. */
export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: Text): HTMLElementTagNameMap[K] => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) write(el, text);
  return el;
};

/** Put a text into an element, replacing what was there. */
export function write(el: HTMLElement, text: Text, second = true) {
  const t = both(text);
  el.textContent = t.main;
  if (t.lang !== 'en') el.lang = langInfo(t.lang).tag;
  if (!second || t.second === null) return;
  const s = document.createElement('span');
  s.className = 'second';
  s.lang = langInfo(t.under!).tag;
  s.textContent = t.second;
  el.append(s);
}

/** Chinese with the sound of each word written over it. Returns the pieces in order, so they can be revealed one at a time. */
export function ruby(text: string, on: boolean): HTMLElement[] {
  return pinyinOf(text).map(([w, p]) => {
    if (!p || !on) return h('span', 'wd', { zh: w });
    const r = document.createElement('ruby'), t = document.createElement('rt');
    r.className = 'wd';
    r.append(w, t);
    t.textContent = p;
    return r;
  });
}

/** Read something aloud with the device's own voice. */
export function speak(text: Text, lang: Lang) {
  const s = inLang(text, lang);
  if (!s || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(s), want = langInfo(lang).voice;
  u.lang = want;
  // a voice that lives on the device, so nothing is sent anywhere
  const v = speechSynthesis.getVoices().filter((x) => x.lang.replace('_', '-').startsWith(want.slice(0, 2)) && x.localService);
  u.voice = v.find((x) => x.lang.replace('_', '-') === want) ?? v[0] ?? null;
  u.rate = 0.85;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
export const canSpeak = (lang: Lang) => 'speechSynthesis' in window && speechSynthesis.getVoices().some((v) => v.localService && v.lang.startsWith(langInfo(lang).voice.slice(0, 2)));
