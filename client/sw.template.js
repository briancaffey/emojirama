/*
 * Emojirama service worker: makes the static build installable and playable offline.
 * The two placeholders below are filled in by the build (see vite.config.ts).
 *
 *  - the app shell (html, js, css, fonts, icons) is precached on install
 *  - emoji pack art is cached the first time it is used
 *  - pages are network-first so a new deploy shows up on the next visit;
 *    everything else is cache-first
 */
const BUILD = '__BUILD__';
const FILES = __FILES__;
const SHELL = 'emojirama-shell-' + BUILD;
const ART = 'emojirama-art-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('emojirama-shell-') && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.searchParams.has('check')) return; // the update button asking the real network, not us
  if (url.pathname.includes('/api/') || url.pathname.endsWith('/ws')) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(SHELL).then((c) => c.put(url.pathname.endsWith('lab.html') ? 'lab.html' : './', res.clone())).catch(() => {});
          return res;
        })
        .catch(() => caches.match(url.pathname.endsWith('lab.html') ? 'lab.html' : './').then((r) => r || caches.match('index.html'))),
    );
    return;
  }

  const art = url.pathname.includes('/emoji/');
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && (art || url.pathname.includes('/assets/'))) {
            const copy = res.clone();
            caches.open(art ? ART : SHELL).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        }),
    ),
  );
});
