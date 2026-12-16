/**
 * "Get the latest version", for the installed app. Throws away the cached
 * program and fetches it again. Saves and settings live in localStorage, which
 * this never touches.
 */
const MARK = 'emojirama.updated';

export async function refreshApp(): Promise<'offline' | void> {
  // Make sure there is something to come back to before letting go of what we have.
  try {
    const url = new URL('index.html', document.baseURI);
    url.search = '?check=' + Date.now();
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return 'offline';
  } catch {
    return 'offline';
  }
  if ('caches' in window) {
    for (const k of await caches.keys()) if (k.startsWith('emojirama-shell-')) await caches.delete(k);
  }
  if ('serviceWorker' in navigator) {
    for (const r of await navigator.serviceWorker.getRegistrations()) if (location.href.startsWith(r.scope)) await r.unregister();
  }
  sessionStorage.setItem(MARK, '1');
  location.reload();
}

/** True once, just after a refresh. */
export function justRefreshed(): boolean {
  const y = sessionStorage.getItem(MARK);
  sessionStorage.removeItem(MARK);
  return !!y;
}

export const VERSION = __APP_VERSION__;
export const VERSION_DATE = new Date(__APP_DATE__);
export const versionText = () => `${VERSION_DATE.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}, ${VERSION_DATE.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} (${VERSION})`;
