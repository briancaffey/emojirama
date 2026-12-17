import { drawInk, isInk } from './ink';

// Emoji packs. "native" draws with the system colour-emoji font (Apple on
// macOS/iOS, Noto on Android, Segoe on Windows). The others are open-source
// image sets downloaded into /public/emoji/<pack>/ by scripts/fetch-emoji.mjs.

export type PackId = 'native' | 'fluent' | 'twemoji' | 'noto' | 'openmoji';

export interface PackInfo {
  id: PackId;
  name: string;
  blurb: string;
  license: string;
  ext?: 'svg' | 'png';
}

export const PACKS: PackInfo[] = [
  { id: 'native', name: 'System', blurb: 'Your device’s own emoji (Apple on Mac & iPhone)', license: 'System font' },
  { id: 'fluent', name: 'Fluent 3D', blurb: 'Microsoft’s soft, toy-like 3D set', license: 'MIT', ext: 'png' },
  { id: 'twemoji', name: 'Twemoji', blurb: 'Flat, bold and friendly', license: 'CC-BY 4.0', ext: 'svg' },
  { id: 'noto', name: 'Noto', blurb: 'Google’s rounded classic', license: 'Apache 2.0', ext: 'png' },
  { id: 'openmoji', name: 'OpenMoji', blurb: 'Hand-drawn outlines', license: 'CC BY-SA 4.0', ext: 'svg' },
];

/** Lowercase hex codepoints joined by '-', with variation selector FE0F dropped. This is the local file key. */
export function emojiKey(e: string): string {
  const out: string[] = [];
  for (const ch of e) {
    const cp = ch.codePointAt(0)!;
    if (cp === 0xfe0f) continue;
    out.push(cp.toString(16));
  }
  return out.join('-');
}

const manifests = new Map<PackId, Promise<Set<string>>>();

export function packManifest(pack: PackId): Promise<Set<string>> {
  if (pack === 'native') return Promise.resolve(new Set());
  let m = manifests.get(pack);
  if (!m) {
    m = fetch(`${import.meta.env.BASE_URL}emoji/${pack}/manifest.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((list: string[]) => new Set(list))
      .catch(() => new Set<string>());
    manifests.set(pack, m);
  }
  return m;
}

export function packUrl(pack: PackId, e: string): string {
  const info = PACKS.find((p) => p.id === pack)!;
  return `${import.meta.env.BASE_URL}emoji/${pack}/${emojiKey(e)}.${info.ext}`;
}

export const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';

// ---- DOM helper: render an emoji in the active pack inside HTML UI ----
let uiPack: PackId = 'native';
let uiSet: Set<string> = new Set();

export async function setUiPack(pack: PackId) {
  uiSet = await packManifest(pack);
  uiPack = pack;
  document.querySelectorAll<HTMLElement>('[data-emo]').forEach((el) => paintEmo(el, el.dataset.emo!));
}

function paintEmo(el: HTMLElement, e: string) {
  if (isInk(e)) {
    const c = document.createElement('canvas');
    c.width = c.height = 192;
    drawInk(c.getContext('2d')!, e, 96, 96, 192);
    el.replaceChildren(c);
    return;
  }
  if (uiPack !== 'native' && uiSet.has(emojiKey(e))) {
    el.textContent = '';
    const img = document.createElement('img');
    img.src = packUrl(uiPack, e);
    img.alt = e;
    img.draggable = false;
    el.appendChild(img);
  } else {
    el.textContent = e;
  }
}

/** A <span class="emo"> that follows the active pack. */
export function emo(e: string, cls = ''): HTMLSpanElement {
  const el = document.createElement('span');
  el.className = 'emo ' + cls;
  el.dataset.emo = e;
  paintEmo(el, e);
  return el;
}

/** HTML string version (painted on next setUiPack or via hydrateEmo). */
export function emoHTML(e: string, cls = ''): string {
  return emo(e, cls).outerHTML;
}
