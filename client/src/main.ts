import '@fontsource-variable/fredoka';
import '@fontsource/lilita-one';
import './ui/ui.css';
import { Game } from './game/game';
import { Hud, toggleFullscreen } from './ui/hud';
import { Net, STATIC } from './game/net';
import { emo } from './engine/emoji';
import { sfx } from './engine/audio';
import { loadLocalSave, loadSettings, migrate, newSave, Save, storeLocalSave } from './game/state';

const AVATARS = ['🙂', '😎', '🤠', '🧑', '🧑🏻', '🧑🏽', '🧑🏿', '👧🏼', '🧒🏾', '🧓🏽', '🐸', '🤖', '👽', '🦊', '🐱', '🥸'];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

async function boot() {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const settings = loadSettings();
  const fresh = sessionStorage.getItem('emojirama.fresh');
  sessionStorage.removeItem('emojirama.fresh');
  const params = new URLSearchParams(location.search);

  const net = new Net();
  let save: Save | null = fresh ? null : loadLocalSave();
  const hud = new Hud();

  // One-click login happens in the background; the game never waits on it.
  const loggedIn = net.login(save?.name ?? 'Wanderer').then(async (ok) => {
    hud.setOnline(ok);
    if (ok && !save && !fresh) {
      const cloud = await net.loadSave();
      if (cloud) save = migrate(cloud);
    }
    return ok;
  });
  if (!STATIC) await Promise.race([loggedIn, new Promise((r) => setTimeout(r, 900))]);
  hud.setSolo(STATIC);

  const begin = (s: Save): Game => {
    storeLocalSave(s);
    const game = new Game(canvas, s, settings, hud);
    hud.attach(game);
    (window as any).emojirama = game;
    game.net = net;
    game.onSave = (sv) => net.pushSave(sv);
    net.onPeers = (scene, peers) => {
      if (scene !== game.data.id) return;
      for (const p of peers) game.setRemote(p.id, p.name, p.x, p.y, p.emoji);
    };
    net.onPeer = (scene, p) => scene === game.data.id && game.setRemote(p.id, p.name, p.x, p.y, p.emoji);
    net.onLeave = (id) => game.dropRemote(id);
    loggedIn.then((ok) => ok && net.connect());
    // Closing the tab freezes the world exactly where it is.
    const freeze = () => {
      const p = game.player?.pos;
      if (p && !game.traveling) {
        game.save.x = p.x;
        game.save.y = p.y;
      }
      game.flushSave();
    };
    addEventListener('pagehide', freeze);
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && freeze());
    game.start();
    return game;
  };

  if (params.has('new')) return void begin(newSave(params.get('avatar') ?? '🙂'));
  if (params.has('play') && save) return void begin(save);

  // ---- title screen, over the live world
  const hadSave = !!save;
  hud.setAttract(true);
  const game = begin(save ?? newSave(AVATARS[0]));
  const screen = el('div', 'title-screen');
  const card = el('div', 'title-card');
  const logo = el('div', 'logo');
  logo.append('Emoji', emo('🌈'), 'rama');
  const panel = el('div', 'title-panel');
  let avatar = game.save.avatar;
  const avs = el('div', 'avatars');
  const paint = () =>
    avs.replaceChildren(
      ...AVATARS.map((a) => {
        const b = el('button', 'avatar' + (a === avatar ? ' active' : ''));
        b.append(emo(a));
        b.addEventListener('click', () => {
          avatar = a;
          sfx.select();
          game.setAvatar(a);
          paint();
        });
        return b;
      }),
    );
  paint();
  const play = el('button', 'btn primary play', hadSave ? 'Continue' : 'Play');
  const links = el('div', 'title-links');
  const lab = el('a', '', '🧪 Piece Lab');
  lab.href = 'lab.html';
  const fs = el('button', '', '⛶ Fullscreen');
  fs.addEventListener('click', toggleFullscreen);
  links.append(lab, fs);
  if (hadSave) {
    const again = el('button', '', '↺ New game');
    again.addEventListener('click', () => {
      storeLocalSave(newSave(avatar));
      sessionStorage.setItem('emojirama.fresh', '1');
      location.href = './?new&avatar=' + encodeURIComponent(avatar);
    });
    links.append(again);
  }
  panel.append(el('div', 'panel-label', 'Who are you?'), avs, play, links);
  card.append(logo, el('div', 'logo-sub', 'a small world of joined-up words'), panel, el('div', 'title-foot', matchMedia('(pointer: coarse)').matches ? 'drag to walk · tap a tile to go there · walk into things' : 'WASD to walk · hold to run · click a tile to go there'));
  screen.append(card);
  document.getElementById('ui')!.append(screen);

  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    sfx.unlock();
    sfx.open();
    screen.classList.add('out');
    setTimeout(() => screen.remove(), 600);
    hud.setAttract(false);
    game.rig.home();
    hud.title(game.data.name, game.data.tagline);
    hud.hearts(game.save.hp, game.save.maxHp);
    if (!game.settings.tutorial) setTimeout(() => hud.tutorial(), 700);
  };
  play.addEventListener('click', go);
  addEventListener('keydown', function onKey(e) {
    if (e.code === 'Enter' || e.code === 'Space') {
      removeEventListener('keydown', onKey);
      go();
    }
  });
}

boot();

// Installable + offline: the service worker only exists in production builds.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {}));
}
