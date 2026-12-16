#!/usr/bin/env node
// Downloads the emoji the game actually uses, from each open-source pack,
// into client/public/emoji/<pack>/<codepoints>.<ext> plus a manifest.json.
//
//   node scripts/fetch-emoji.mjs            # all packs
//   node scripts/fetch-emoji.mjs twemoji    # one pack
//
// Packs & licences:
//   fluent   – Microsoft Fluent Emoji 3D        (MIT)
//   twemoji  – Twemoji, jdecked fork            (CC-BY 4.0)
//   noto     – Google Noto Emoji                (Apache 2.0)
//   openmoji – OpenMoji                         (CC BY-SA 4.0)
// Apple's emoji are not redistributable; the "System" pack simply draws with
// the device's own emoji font, which on Apple devices is Apple Color Emoji.

import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'client', 'src');
const OUT = join(ROOT, 'client', 'public', 'emoji');

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (/\.(ts|tsx|css|html)$/.test(e.name)) out.push(p);
  }
  return out;
}

const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
const isEmoji = (g) => /\p{Extended_Pictographic}/u.test(g) && !/^[©®™↔-↪ℹⓂ▪-◾☀-☄☎☑✔✖✝✡✳✴❄❇❗❣➕-➗➡➰⤴⤵⬅-⬇〰〽㊗㊙✦✧▾✕✓↺⛶✦]$/u.test(g);

async function collect() {
  const set = new Set();
  for (const f of await walk(SRC)) {
    const text = await readFile(f, 'utf8');
    for (const { segment } of seg.segment(text)) if (isEmoji(segment) || /\p{Extended_Pictographic}️/u.test(segment)) set.add(segment);
  }
  return [...set];
}

const cps = (e, keepVs) => [...e].map((c) => c.codePointAt(0)).filter((c) => keepVs || c !== 0xfe0f).map((c) => c.toString(16));
const key = (e) => cps(e, false).join('-');

const TONES = { '1f3fb': 'Light', '1f3fc': 'Medium-Light', '1f3fd': 'Medium', '1f3fe': 'Medium-Dark', '1f3ff': 'Dark' };
let cldr = null;
async function names() {
  if (!cldr) cldr = await (await fetch('https://cdn.jsdelivr.net/npm/unicode-emoji-json@0.8.0/data-by-emoji.json')).json();
  return cldr;
}

const PACKS = {
  twemoji: {
    ext: 'svg',
    urls: (e) => {
      const base = 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg/';
      return [base + cps(e, false).join('-') + '.svg', base + cps(e, true).join('-') + '.svg'];
    },
  },
  openmoji: {
    ext: 'svg',
    urls: (e) => {
      const base = 'https://cdn.jsdelivr.net/npm/openmoji@latest/color/svg/';
      return [base + cps(e, true).join('-').toUpperCase() + '.svg', base + cps(e, false).join('-').toUpperCase() + '.svg'];
    },
  },
  noto: {
    ext: 'png',
    urls: (e) => [`https://fonts.gstatic.com/s/e/notoemoji/latest/${cps(e, false).join('_')}/512.png`],
  },
  fluent: {
    ext: 'png',
    urls: async (e) => {
      const data = await names();
      const base = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/';
      const tone = cps(e, false).find((c) => TONES[c]);
      const bare = [...e].filter((c) => !TONES[c.codePointAt(0).toString(16)]).join('');
      const info = data[bare] ?? data[bare.replace(/️/g, '')] ?? data[bare + '️'];
      if (!info) return [];
      const name = info.name;
      const folder = encodeURIComponent(name[0].toUpperCase() + name.slice(1));
      const file = name.toLowerCase().replace(/ /g, '_');
      const t = tone ? TONES[tone] : 'Default';
      return [
        ...(tone ? [] : [`${base}${folder}/3D/${file}_3d.png`]),
        `${base}${folder}/${t}/3D/${file}_3d_${t.toLowerCase()}.png`,
      ];
    },
  },
};

async function exists(p) {
  try {
    return (await stat(p)).size > 0;
  } catch {
    return false;
  }
}

async function fetchPack(id, emojis) {
  const pack = PACKS[id];
  const dir = join(OUT, id);
  await mkdir(dir, { recursive: true });
  const have = [];
  const missing = [];
  let i = 0;
  const worker = async () => {
    while (i < emojis.length) {
      const e = emojis[i++];
      const file = join(dir, `${key(e)}.${pack.ext}`);
      if (await exists(file)) {
        have.push(key(e));
        continue;
      }
      let ok = false;
      for (const url of await pack.urls(e)) {
        try {
          const r = await fetch(url);
          if (!r.ok) continue;
          await writeFile(file, Buffer.from(await r.arrayBuffer()));
          ok = true;
          break;
        } catch {
          /* try next */
        }
      }
      (ok ? have : missing).push(ok ? key(e) : e);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  await writeFile(join(dir, 'manifest.json'), JSON.stringify(have.sort()));
  console.log(`${id.padEnd(9)} ${have.length}/${emojis.length}` + (missing.length ? `   missing: ${missing.join(' ')}` : ''));
}

const emojis = await collect();
console.log(`${emojis.length} emoji used by the game`);
const which = process.argv.slice(2).filter((a) => PACKS[a]);
for (const id of which.length ? which : Object.keys(PACKS)) await fetchPack(id, emojis);
