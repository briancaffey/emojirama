import '@fontsource-variable/fredoka';
import './ui/ui.css';
import { Game } from './game/game';
import { Hud } from './ui/hud';
import { begun, places, poster, progress } from './ui/posters';
import { WORLDS, worldById } from './game/worlds';
import { justRefreshed, versionText } from './update';
import { Net, STATIC } from './game/net';
import { emo } from './engine/emoji';
import { sfx } from './engine/audio';
import { lastWorld, loadLocalSave, loadSettings, migrate, newSave, Save, storeLocalSave } from './game/state';

const AVATARS = ['🙂', '😎', '🤠', '🧑', '🧑🏻', '🧑🏽', '🧑🏿', '👧🏼', '🧒🏾', '🧓🏽', '🐸', '🤖', '👽', '🦊', '🐱', '🥸', '🐼', '🦉'];

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

async function boot() {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const settings = loadSettings();
  const params = new URLSearchParams(location.search);

  const net = new Net();
  let save: Save | null = loadLocalSave();
  const hud = new Hud();

  // One-click login happens in the background; the game never waits on it.
  const loggedIn = net.login(save?.name ?? 'Wanderer').then(async (ok) => {
    hud.setOnline(ok);
    if (ok && !save) {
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

  if (params.has('new')) return void begin(newSave(params.get('avatar') ?? '🙂', undefined, params.get('world') ?? 'home'));
  // Apps installed before there was more than one world were told to open at ?play. They should meet the home screen too.
  const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as any).standalone;
  if (params.has('play') && save && !installed) return void begin(save);

  // ---- home screen: choose a world, with that world alive behind the posters
  hud.setAttract(true);
  const game = begin(save ?? newSave(AVATARS[0], undefined, lastWorld()));
  const screen = el('div', 'title-screen');
  const head = el('div', 'title-head');
  const sub = el('div', 'logo-sub', justRefreshed() ? `Up to date: ${versionText()}` : 'Little worlds, made entirely of emoji');
  head.append(el('div', 'logo', 'Emojirama'), sub);

  const row = el('div', 'title-worlds');
  const blurb = el('div', 'title-blurb');
  const play = el('button', 'btn primary play');
  const note = el('div', 'title-note');
  let want = game.def.id, moving = false;

  const paint = () => {
    const w = worldById(want), s = want === game.def.id ? game.save : loadLocalSave(want);
    for (const p of row.children) {
      p.classList.toggle('on', (p as HTMLElement).dataset.id === want);
      p.setAttribute('aria-pressed', String((p as HTMLElement).dataset.id === want));
    }
    document.documentElement.style.setProperty('--accent', w.accent);
    blurb.textContent = w.blurb;
    play.textContent = begun(s) ? 'Continue' : 'Play';
    note.textContent = progress(w, s) ?? places(w);
  };
  /** Change the world behind the glass. Quick fingers can outrun it; it settles on the last choice. */
  const settle = async () => {
    if (moving) return;
    moving = true;
    while (game.def.id !== want) {
      if (game.traveling) await new Promise((r) => setTimeout(r, 60));
      else await game.enterWorld(want);
    }
    moving = false;
    paint();
  };
  const choose = (id: string, scroll = true) => {
    if (id === want) return;
    want = id;
    sfx.select();
    paint();
    if (scroll) centre('smooth');
    settle();
  };
  const centre = (behavior: ScrollBehavior) => {
    const on = [...row.children].find((p) => (p as HTMLElement).dataset.id === want) as HTMLElement;
    row.scrollTo({ left: on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior });
  };
  for (const w of WORLDS) {
    const p = el('button', 'pick');
    p.dataset.id = w.id;
    p.append(poster(w));
    p.addEventListener('click', () => (w.id === want ? go() : choose(w.id)));
    row.append(p);
  }
  // on an upright phone the posters are a carousel: whichever comes to rest in the middle is chosen
  let rest = 0;
  row.addEventListener('scroll', () => {
    clearTimeout(rest);
    rest = window.setTimeout(() => {
      if (row.scrollWidth <= row.clientWidth + 4) return;
      const mid = row.scrollLeft + row.clientWidth / 2;
      const best = [...row.children].map((c) => c as HTMLElement).sort((a, b) => Math.abs(a.offsetLeft - row.offsetLeft + a.offsetWidth / 2 - mid) - Math.abs(b.offsetLeft - row.offsetLeft + b.offsetWidth / 2 - mid))[0];
      choose(best.dataset.id!, false);
    }, 140);
  }, { passive: true });

  // ---- who you are
  const who = el('button', 'who');
  who.setAttribute('aria-label', 'Choose who you are');
  const pop = el('div', 'who-pop hidden');
  const avs = el('div', 'avatars');
  pop.append(el('b', '', 'Who are you?'), avs);
  const paintWho = () => {
    who.replaceChildren(emo(game.save.avatar));
    avs.replaceChildren(
      ...AVATARS.map((a) => {
        const b = el('button', 'avatar' + (a === game.save.avatar ? ' active' : ''));
        b.append(emo(a));
        b.addEventListener('click', () => {
          sfx.select();
          game.setAvatar(a);
          paintWho();
          pop.classList.add('hidden');
        });
        return b;
      }),
    );
  };
  paintWho();
  who.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.select();
    pop.classList.toggle('hidden');
  });
  pop.addEventListener('click', (e) => e.stopPropagation());
  screen.addEventListener('click', () => pop.classList.add('hidden'));

  const bar = el('div', 'title-go');
  bar.append(who, play, pop);
  const foot = el('div', 'title-foot');
  foot.append(blurb, bar, note);
  screen.append(head, row, foot);
  document.getElementById('ui')!.append(screen);
  paint();
  centre('instant');

  let started = false;
  async function go() {
    if (started) return;
    started = true;
    removeEventListener('keydown', onKey);
    sfx.unlock();
    sfx.open();
    while (moving || game.traveling || game.def.id !== want) await new Promise((r) => setTimeout(r, 40));
    screen.classList.add('out');
    setTimeout(() => screen.remove(), 700);
    hud.setAttract(false);
    game.rig.home();
    hud.title(game.data.name, game.data.tagline);
    hud.worldChanged(game.def);
    game.flushSave();
    if (!game.settings.tutorial) setTimeout(() => hud.tutorial(() => game.enter()), 900);
    else setTimeout(() => game.enter(), 900);
  }
  play.addEventListener('click', go);
  function onKey(e: KeyboardEvent) {
    const i = WORLDS.findIndex((w) => w.id === want);
    if (e.code === 'Enter' || e.code === 'Space') {
      // a focused poster or button handles its own key
      if (document.activeElement instanceof HTMLButtonElement && screen.contains(document.activeElement)) return;
      e.preventDefault();
      go();
    } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') choose(WORLDS[(i + WORLDS.length - 1) % WORLDS.length].id);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') choose(WORLDS[(i + 1) % WORLDS.length].id);
  }
  addEventListener('keydown', onKey);
}

boot();

// Installable + offline: the service worker only exists in production builds.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {}));
}
