import type { Game } from '../game/game';
import { PACKS } from '../engine/emoji';
import { SCENE_IDS, getScene } from '../game/scenes';
import { WORLDS } from '../game/worlds';
import { saveKey } from '../game/state';
import { STATIC } from '../game/net';
import { versionText } from '../update';

/** "Under the hood": what the game is made of and what it costs to run, measured live. */

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
export const bytes = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB` : `${(n / 1048576).toFixed(1)} MB`);
const num = (n: number) => Math.round(n).toLocaleString();
const bytesOf = (s: string) => new Blob([s]).size;

interface Census { pieces: number; tiles: number; emoji: number; json: number }
let census: Census | null = null;

/** Grow every scene once and count what is in it. A few scenes at a time, so nothing stutters. */
async function count(alive: () => boolean): Promise<Census | null> {
  if (census) return census;
  const c: Census = { pieces: 0, tiles: 0, emoji: 0, json: 0 };
  const kinds = new Set<string>();
  for (const id of SCENE_IDS) {
    if (!alive()) return null;
    const s = getScene(id);
    const tiles = s.tiles.filter(Boolean);
    c.pieces += s.ents.length;
    c.tiles += tiles.length;
    for (const e of s.ents) kinds.add(e.e);
    c.json += bytesOf(JSON.stringify(tiles)) + bytesOf(JSON.stringify(s.ents.map((e) => [e.e, e.x, e.y, e.size, e.name])));
    await new Promise((r) => setTimeout(r, 16));
  }
  c.emoji = kinds.size;
  return (census = c);
}

/** Sizes of the files that make up the app, from the offline cache if there is one. */
async function appFiles(): Promise<{ total: number; kinds: [string, number][]; art: number; offline: boolean }> {
  const by: Record<string, number> = {};
  const add = (url: string, n: number) => {
    const p = new URL(url, location.href).pathname;
    const k = /\.js$/.test(p) ? 'Code' : /\.css$/.test(p) ? 'Styles' : /\.(woff2?|ttf)$/.test(p) ? 'Typeface' : /\.(png|svg|webp)$/.test(p) ? 'Icons' : 'Pages';
    by[k] = (by[k] ?? 0) + n;
  };
  let offline = false, art = 0;
  if ('caches' in window) {
    for (const key of await caches.keys()) {
      if (!key.startsWith('emojirama-')) continue;
      const c = await caches.open(key);
      for (const req of await c.keys()) {
        const n = (await (await c.match(req))!.blob()).size;
        if (key.startsWith('emojirama-art')) art += n;
        else {
          add(req.url, n);
          offline = true;
        }
      }
    }
  }
  if (!offline) for (const r of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) if (r.name.startsWith(location.origin)) add(r.name, r.decodedBodySize);
  return { total: Object.values(by).reduce((a, b) => a + b, 0), kinds: Object.entries(by).sort((a, b) => b[1] - a[1]), art, offline };
}

export function renderStats(body: HTMLElement, game: Game) {
  body.append(h('div', 'page-title', 'Under the hood'), h('div', 'page-sub', 'What this is made of, and what it’s costing your device right now.'));
  const alive = () => body.isConnected && body.contains(hero) && !body.closest('.hidden');

  const hero = h('div', 'stat-hero');
  const big = (label: string) => {
    const el = h('div', 'stat-big'), v = h('b', '', '–');
    el.append(v, h('span', '', label));
    hero.append(el);
    return { el, set: (s: string) => (v.textContent = s) };
  };
  const fps = big('frames a second'), calls = big('draw calls a frame'), tris = big('triangles a frame'), size = big('whole app, unpacked');
  const graph = h('canvas');
  graph.width = 240;
  graph.height = 52;
  fps.el.append(graph);

  const grid = h('div', 'stats');
  const section = (title: string) => {
    const s = h('div', 'stat-sec');
    s.append(h('h3', '', title));
    grid.append(s);
    return (label: string, value = '…') => {
      const r = h('div', 'stat'), v = h('span', '', value);
      r.append(h('span', '', label), v);
      s.append(r);
      return (x: string) => (v.textContent = x);
    };
  };

  const d = game.data, r = game.renderer, G = game;
  const here = section('This place');
  here('Scene', d.name);
  here('Size', `${d.w} × ${d.h} tiles`);
  here('Solid ground', num(d.tiles.filter(Boolean).length) + ' columns');
  here('Pieces placed', num(d.ents.length));
  here('Different emoji', num(new Set(d.ents.map((e) => e.e)).size));
  const drawn = here('Being drawn now');

  const gpu = section('Graphics');
  gpu('Canvas', `${r.domElement.width} × ${r.domElement.height}`);
  gpu('Pixel ratio', `${+r.getPixelRatio().toFixed(2)} of ${+devicePixelRatio.toFixed(2)}`);
  const slots = gpu('Emoji in the atlas');
  const a = G.atlas;
  // colour and halo pages, four bytes a pixel, and a third again for mipmaps
  gpu('Texture memory, about', bytes(a.size * a.height * 4 * 1.25 * 1.334));
  const progs = gpu('Shader programs');
  const ext = r.getContext().getExtension('WEBGL_debug_renderer_info');
  if (ext) gpu('GPU', String(r.getContext().getParameter(ext.UNMASKED_RENDERER_WEBGL)).replace(/^ANGLE \((.*)\)$/, '$1').split(',').slice(0, 2).join(','));

  const mem = section('Memory and storage');
  const heap = (performance as any).memory ? mem('JavaScript memory') : null;
  if (!heap) mem('JavaScript memory', 'not shared by this browser');
  for (const w of WORLDS) {
    const s = localStorage.getItem(saveKey(w.id));
    mem(`Save: ${w.name}`, s ? bytes(bytesOf(s)) : 'not started');
  }
  const used = mem('Kept on this device');
  const artEl = mem('Downloaded emoji art');

  const files = section('Files');
  files('Version', versionText());
  const offline = files('Plays offline');

  const all = section('Every world together');
  all('Worlds', String(WORLDS.length));
  all('Places', String(SCENE_IDS.length));
  const cP = all('Pieces placed'), cT = all('Columns of ground'), cE = all('Different emoji'), cJ = all('If maps were stored as JSON');
  all('Stored instead as', 'recipes, inside the code');

  const dev = section('Device');
  dev('Screen', `${innerWidth} × ${innerHeight}`);
  dev('Processor threads', String(navigator.hardwareConcurrency || 'unknown'));
  dev('Opened from', matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone ? 'home screen' : 'browser');
  dev('Emoji set', PACKS.find((p) => p.id === game.settings.pack)!.name);
  dev('Mode', STATIC ? 'single player, no server' : 'with server');

  body.append(hero, grid);

  // ---- live numbers
  const hist: number[] = [];
  let frames = 0, t0 = performance.now();
  const g = graph.getContext('2d')!;
  const colour = getComputedStyle(body).getPropertyValue('--accent').trim() || '#ff5d8f';
  const loop = () => {
    if (!alive()) return;
    frames++;
    const t = performance.now();
    if (t - t0 > 400) {
      const v = (frames * 1000) / (t - t0);
      frames = 0;
      t0 = t;
      hist.push(v);
      if (hist.length > 40) hist.shift();
      fps.set(String(Math.round(v)));
      const top = Math.max(60, ...hist);
      g.clearRect(0, 0, 240, 52);
      g.fillStyle = colour;
      hist.forEach((x, i) => g.fillRect(i * 6, 52 - (x / top) * 52, 4, (x / top) * 52));
      calls.set(num(r.info.render.calls));
      tris.set(r.info.render.triangles > 9999 ? `${Math.round(r.info.render.triangles / 1000)}k` : num(r.info.render.triangles));
      drawn(`${num(G.pieces.count)} pieces, ${num(G.terrain.count)} columns`);
      slots(`${a.used} of ${a.capacity} slots`);
      progs(String(r.info.programs?.length ?? 0));
      heap?.(bytes((performance as any).memory.usedJSHeapSize));
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  appFiles().then((f) => {
    size.set(bytes(f.total));
    offline(f.offline ? 'yes' : 'not yet');
    for (const [k, n] of f.kinds) files(k, bytes(n));
    artEl(f.art ? bytes(f.art) : 'none');
  });
  (navigator.storage?.estimate?.() ?? Promise.resolve(null)).then((e) => used(e?.usage != null ? bytes(e.usage) : 'not shared by this browser')).catch(() => used('not shared by this browser'));
  count(alive).then((c) => {
    if (!c) return;
    cP(num(c.pieces));
    cT(num(c.tiles));
    cE(num(c.emoji));
    cJ(bytes(c.json));
  });
}
