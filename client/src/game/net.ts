import { Save, getToken, setToken } from './state';

/**
 * Campaign mode: a build with VITE_STATIC=1 never looks for a server. The game
 * is then plain files — it can live on GitHub Pages, be installed, and run offline.
 */
export const STATIC = import.meta.env.VITE_STATIC === '1';

export interface Peer {
  id: string;
  name: string;
  x: number;
  y: number;
  emoji: string;
}

/**
 * Talks to the Rust server: one-click guest login, cloud save, and live
 * presence over WebSocket. Everything degrades silently — with no server the
 * game simply runs from localStorage.
 */
export class Net {
  online = false;
  token: string | null = getToken();
  playerId: string | null = null;
  private ws: WebSocket | null = null;
  private lastState: object | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  onPeers: (scene: string, peers: Peer[]) => void = () => {};
  onPeer: (scene: string, p: Peer) => void = () => {};
  onLeave: (id: string) => void = () => {};
  onStatus: (online: boolean) => void = () => {};

  async login(name: string): Promise<boolean> {
    if (STATIC) return false;
    try {
      const r = await fetch('/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, token: this.token ?? undefined }),
        signal: AbortSignal.timeout(2500),
      });
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      this.token = j.token;
      this.playerId = j.player.id;
      setToken(j.token);
      this.online = true;
    } catch {
      this.online = false;
    }
    this.onStatus(this.online);
    return this.online;
  }

  async loadSave(): Promise<Save | null> {
    if (!this.online) return null;
    try {
      const r = await fetch('/api/save', { headers: { authorization: `Bearer ${this.token}` }, signal: AbortSignal.timeout(2500) });
      if (!r.ok) return null;
      const j = await r.json();
      return j.save && j.save.v === 1 ? (j.save as Save) : null;
    } catch {
      return null;
    }
  }

  /** Debounced cloud save. */
  pushSave(save: Save) {
    if (!this.online) return;
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      fetch('/api/save', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${this.token}` },
        body: JSON.stringify({ save }),
      }).catch(() => {});
    }, 1500);
  }

  connect() {
    if (!this.online || !this.token || this.ws) return;
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws?token=${encodeURIComponent(this.token)}`);
    this.ws = ws;
    ws.onopen = () => {
      if (this.lastState) ws.send(JSON.stringify(this.lastState));
    };
    ws.onmessage = (ev) => {
      let m: any;
      try {
        m = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (m.t === 'peers') this.onPeers(m.scene, m.peers);
      else if (m.t === 'peer') this.onPeer(m.scene, m);
      else if (m.t === 'leave') this.onLeave(m.id);
    };
    ws.onclose = () => {
      this.ws = null;
      setTimeout(() => this.connect(), 4000);
    };
    ws.onerror = () => ws.close();
  }

  sendState(scene: string, x: number, y: number, emoji: string, name: string) {
    this.lastState = { t: 'state', scene, x, y, emoji, name };
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(this.lastState));
  }
}
