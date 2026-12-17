import { canSpeak, h, ruby, speak, write } from './dom';
import { blank, both, tr, inLang, langInfo, LANGS, onLanguage, words, type LangChoice, type Text } from '../i18n';
import { emo, PACKS, PackId } from '../engine/emoji';
import { STYLES } from '../engine/pieces';
import './tutorial.css';
import { openTutorial } from './tutorial';
import { renderStats } from './stats';
import { places, poster, progress } from './posters';
import { openAt, renderBook } from './book';
import { renderLab } from './lab';
import { renderMap } from './map';
import { openZones, ZoneLayer } from './zones';
import { FINISHES } from '../engine/finishes';
import { setBench } from '../game/bench';
import { TALES } from '../game/worlds/tales';
import { refreshApp, versionText } from '../update';
import { WORLDS, type WorldDef } from '../game/worlds';
import { sfx } from '../engine/audio';
import type { Game, UI } from '../game/game';
import type { ShopStock, Speaker } from '../game/types';
import { ITEMS, RECIPES, itemName } from '../game/items';
import { journal } from '../game/story';


const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

type Tab = 'keepsakes' | 'bag' | 'words' | 'album' | 'journal' | 'map' | 'book' | 'lab' | 'worlds' | 'settings' | 'help' | 'stats';

/** iPhones have no fullscreen for web pages, so there is no point offering it. */
export const canFullscreen = () => !!(document.fullscreenEnabled || (document as any).webkitFullscreenEnabled);

/** All DOM UI: HUD, dialogue, menu, toasts, touch controls. */
export class Hud implements UI {
  game!: Game;
  private root: HTMLElement;
  private heartsEl = h('div', 'hearts');
  private promptEl = h('div', 'prompt');
  private toasts = h('div', 'toasts');
  private titleEl = h('div', 'scene-title');
  private dlg = h('div', 'dialogue hidden');
  private menu = h('div', 'menu hidden');
  private menuBody = h('div', 'menu-body');
  private tab: Tab = 'bag';
  private sel: string[] = [];
  private dlgAdvance: (() => void) | null = null;
  private touch = h('div', 'touch hidden');
  private netDot = h('span', 'net-dot');
  private titleOpen = false;
  private captionEl = h('div', 'caption');
  private fadeEl = h('div', 'fade');
  private skipBtn = h('button', 'film-skip hidden', 'Skip');
  private captionTimer = 0;
  private titleTimer = 0;
  private coinsEl = h('div', 'coins');
  private foundEl = h('button', 'found');
  private keepEl: HTMLElement | null = null;
  private thought = h('div', 'thought');
  private shopEl = h('div', 'menu shop hidden');
  private thoughtTimer = 0;
  private tutorialOpen = false;
  /** Set by Skip: every remaining line of the current conversation resolves at once. */
  private skipping = false;
  private dlgOpenedAt = 0;
  private skippedAt = 0;
  private powerBtn!: HTMLButtonElement;
  private mistEl = h('div', 'mist');
  private zones!: ZoneLayer;
  private arranging = false;

  constructor() {
    this.root = document.getElementById('ui')!;
    const top = h('div', 'topbar');
    const left = h('div', 'top-left');
    left.append(this.heartsEl, this.coinsEl, this.foundEl);
    this.foundEl.title = 'Keepsakes found';
    this.foundEl.addEventListener('click', () => this.toggleMenu('keepsakes'));
    const right = h('div', 'top-right');
    const bagBtn = this.iconBtn('🎒', 'Open your backpack (Tab)', () => this.toggleMenu());
    const hintBtn = this.iconBtn('💭', 'Think (H) — a picture-hint; think twice for words', () => this.game?.think());
    this.powerBtn = this.iconBtn('🏮', '', () => this.game?.usePower());
    this.powerBtn.classList.add('power', 'hidden');
    const mapBtn = this.iconBtn('🗺️', 'Map (M)', () => this.toggleMenu('map'));
    right.append(this.netDot, this.powerBtn, hintBtn, mapBtn, bagBtn);
    top.append(left, right);
    this.skipBtn.addEventListener('click', () => this.game.director.skip());
    this.root.append(this.fadeEl, h('div', 'bars'), this.captionEl, this.skipBtn, this.mistEl, top, this.titleEl, this.toasts, this.thought, this.promptEl, this.dlg, this.touch, this.menu, this.shopEl);
    this.buildMenu();
    onLanguage(() => {
      this.skipBtn.replaceChildren(h('span', '', 'Skip'));
      if (this.game) this.power();
    });

    addEventListener('keydown', (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const talking = !this.dlg.classList.contains('hidden');
      if (e.code === 'Escape' && this.game?.director.skippable && !this.game.director.brief) {
        e.preventDefault();
        this.skippedAt = performance.now();
        this.game.director.skip();
      } else if (talking && e.code === 'Escape') {
        // Esc: skip to the end of this conversation (it stops at any question)
        e.preventDefault();
        this.skipTalk();
      } else if (this.dlgAdvance && !/^(Shift|Control|Alt|Meta|Digit|Caps)/.test(e.code)) {
        // any key moves the conversation on — but not the keypress that walked you into it
        const confirm = e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF';
        if (!confirm && performance.now() - this.dlgOpenedAt < 260) return;
        e.preventDefault();
        this.dlgAdvance();
      } else if (!this.dlg.classList.contains('hidden') && /^Digit[1-9]$/.test(e.code)) {
        const btn = this.dlg.querySelectorAll<HTMLButtonElement>('.choice')[Number(e.code.slice(5)) - 1];
        btn?.click();
      }
    });
    this.dlg.addEventListener('click', () => this.dlgAdvance?.());
  }

  attach(game: Game) {
    this.game = game;
    game.input.onPress = (kind) => {
      if (kind === 'pointer') this.dlgAdvance?.();
    };
    game.input.on((a) => {
      if (a === 'menu') {
        // the Esc that skipped a conversation is not also a request for the menu
        if (this.game.director.skippable || !this.dlg.classList.contains('hidden') || performance.now() - this.skippedAt < 250) return;
        this.toggleMenu();
      } else if (a === 'map') {
        if (this.titleOpen || this.tutorialOpen || this.arranging || !this.dlg.classList.contains('hidden')) return;
        if (this.menu.classList.contains('hidden') || this.tab === 'map') this.toggleMenu('map');
        else {
          this.tab = 'map';
          this.renderTab();
        }
      } else if (a === 'fullscreen') toggleFullscreen();
    });
    this.zones = new ZoneLayer(game);
    this.root.prepend(this.zones.root);
    this.buildTouch();
    this.worldChanged(game.def);
  }

  /** Campaign builds have no server at all, so there is nothing to be offline from. */
  setSolo(solo: boolean) {
    this.netDot.style.display = solo ? 'none' : '';
  }

  setOnline(on: boolean) {
    this.netDot.className = 'net-dot ' + (on ? 'on' : 'off');
    this.netDot.title = on ? 'Connected — progress is saved to the server' : 'Offline — progress is saved in this browser';
  }

  private iconBtn(icon: string, title: string, fn: () => void, plain = false): HTMLButtonElement {
    const b = h('button', 'icon-btn');
    b.title = title;
    if (plain) b.textContent = icon;
    else b.append(emo(icon));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      sfx.select();
      fn();
      b.blur();
    });
    return b;
  }

  // ------------------------------------------------------------ UI interface

  attract() {
    return this.titleOpen;
  }
  setAttract(on: boolean) {
    this.titleOpen = on;
    this.root.classList.toggle('attract', on);
  }

  blocking() {
    return this.titleOpen || this.tutorialOpen || this.arranging || !this.menu.classList.contains('hidden') || !this.dlg.classList.contains('hidden') || !this.shopEl.classList.contains('hidden');
  }

  hearts(hp: number, max: number) {
    this.heartsEl.replaceChildren();
    for (let i = 0; i < max; i++) this.heartsEl.append(emo(i < hp ? '❤️' : '🤍', i < hp ? 'heart' : 'heart empty'));
  }

  coins(n: number, delta = 0) {
    this.coinsEl.replaceChildren(emo('📀'), h('span', '', String(n)));
    this.coinsEl.classList.toggle('show', n > 0 || delta !== 0);
    if (delta) {
      const f = h('span', 'coin-delta ' + (delta > 0 ? 'up' : 'down'), (delta > 0 ? '+' : '') + delta);
      this.coinsEl.append(f);
      this.coinsEl.classList.remove('bump');
      void this.coinsEl.offsetWidth;
      this.coinsEl.classList.add('bump');
    }
  }


  /** The conversation (or script) has finished: stop skipping. */
  talkOver() {
    this.skipping = false;
  }

  private skipTalk() {
    this.skipping = true;
    this.skippedAt = performance.now();
    const adv = this.dlgAdvance;
    if (adv) {
      adv();
      // a line that was still appearing needs a second nudge to close
      if (this.dlgAdvance === adv) adv();
    }
  }

  /** The how-to-play overlay. */
  tutorial(then?: () => void) {
    if (this.tutorialOpen) return;
    if (!this.menu.classList.contains('hidden')) this.toggleMenu();
    this.tutorialOpen = true;
    const touch = !this.touch.classList.contains('hidden');
    openTutorial(this.root, {
      touch,
      lefty: this.game.settings.hand === 'left',
      stroll: this.game.def.stroll,
      power: TALES[this.game.def.id]?.power,
      onClose: () => {
        this.tutorialOpen = false;
        if (!this.game.settings.tutorial) this.game.applySettings({ tutorial: true });
        then?.();
      },
    });
  }

  cinema(on: boolean, skip = false) {
    this.root.classList.toggle('cinema', on);
    this.skipBtn.classList.toggle('hidden', !on || !skip);
  }
  caption(text: Text | null, seconds = 3) {
    clearTimeout(this.captionTimer);
    this.captionEl.classList.remove('show');
    if (!text) return;
    write(this.captionEl, text);
    void this.captionEl.offsetWidth;
    this.captionEl.classList.add('show');
    this.captionTimer = window.setTimeout(() => this.captionEl.classList.remove('show'), Math.max(600, seconds * 1000 - 500));
  }
  fade(to: number, seconds: number, color = '#000') {
    this.fadeEl.style.cssText = `background:${color};transition:opacity ${seconds}s ease;opacity:${to}`;
  }
  /** A film is being skipped: close whatever is being said, and let nothing else be. */
  hush() {
    this.skipTalk();
  }
  mist() {
    this.mistEl.classList.remove('show');
    void this.mistEl.offsetWidth;
    this.mistEl.classList.add('show');
  }
  /** What you carry: shown once you have it, lit while it is lit. */
  power() {
    const p = TALES[this.game?.def.id]?.power, g = this.game?.api;
    const have = !!p && p.have(g);
    this.powerBtn.classList.toggle('hidden', !have);
    if (!have) return;
    if (this.powerBtn.dataset.icon !== p.icon) {
      this.powerBtn.dataset.icon = p.icon;
      this.powerBtn.replaceChildren(emo(p.icon));
    }
    this.powerBtn.title = tr(words`${p.name} (X)`);
    this.powerBtn.setAttribute('aria-label', tr(p.name));
    this.powerBtn.classList.toggle('lit', !!p.on?.(g));
  }

  /** A thought bubble over the player's head. */
  think(rebus: string, text: Text | null) {
    clearTimeout(this.thoughtTimer);
    const row = h('div', 'thought-rebus');
    for (const part of rebus.split(' ')) {
      if (/^[+=→…?]+$|^❓+$/.test(part) && !/❓/.test(part)) row.append(h('span', 'op', part));
      else row.append(emo(part));
    }
    this.thought.replaceChildren(row);
    this.thought.append(h('div', 'thought-text', text ?? 'Think again for words'));
    this.thought.classList.toggle('words', !!text);
    this.thought.classList.remove('show');
    void this.thought.offsetWidth;
    this.thought.classList.add('show');
    this.thoughtTimer = window.setTimeout(() => this.thought.classList.remove('show'), text ? 9000 : 6500);
  }

  /** Buy and sell. Resolves when the player leaves the stall. */
  shop(who: Speaker, stock: ShopStock, game: Game): Promise<void> {
    return new Promise((res) => {
      const g = game.api;
      let mode: 'buy' | 'sell' = stock.sells.length ? 'buy' : 'sell';
      const close = () => {
        this.shopEl.classList.add('hidden');
        removeEventListener('keydown', onKey, true);
        sfx.select();
        res();
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.code === 'Escape' || e.code === 'Tab') {
          e.preventDefault();
          e.stopImmediatePropagation();
          close();
        }
      };
      addEventListener('keydown', onKey, true);
      const render = () => {
        const panel = h('div', 'menu-panel shop-panel');
        const head = h('div', 'shop-head');
        const port = h('div', 'dlg-portrait');
        port.append(emo(who.e));
        const purse = h('div', 'purse');
        purse.append(emo('📀'), h('span', '', String(g.coins())));
        head.append(port, h('div', 'shop-title', who.name || 'Stall'), purse);
        const x = h('button', 'menu-close', '✕');
        x.addEventListener('click', close);
        const tabs = h('div', 'shop-tabs');
        const mk = (m: 'buy' | 'sell', label: string) => {
          const b = h('button', 'opt' + (mode === m ? ' active' : ''), label);
          b.addEventListener('click', () => {
            mode = m;
            sfx.select();
            render();
          });
          return b;
        };
        if (stock.sells.length) tabs.append(mk('buy', 'Buy'));
        if (stock.buys) tabs.append(mk('sell', 'Sell'));
        const list = h('div', 'shop-list');
        const row = (item: string, price: number, label: string, can: boolean, fn: () => void, n?: number) => {
          const r = h('button', 'shop-row' + (can ? '' : ' cant'));
          const tx = h('div', 'shop-tx');
          tx.append(h('div', 'item-name', itemName(item) + (n && n > 1 ? `  ×${n}` : '')), h('div', 'item-desc', ITEMS[item]?.desc ?? ''));
          const pr = h('div', 'price');
          pr.append(h('span', '', label), emo('📀'), h('b', '', String(price)));
          r.append(emo(item, 'big'), tx, pr);
          r.addEventListener('click', () => {
            fn();
            render();
          });
          list.append(r);
        };
        if (mode === 'buy') {
          for (const [item, price] of stock.sells) {
            row(item, price, 'buy', g.coins() >= price, () => {
              if (g.pay(price)) g.give(item);
            }, g.count(item) || undefined);
          }
        } else {
          const inv = game.save.inv;
          const sellable = Object.keys(inv).filter((k) => ITEMS[k]?.value);
          if (!sellable.length) list.append(h('div', 'empty', 'Nothing in your bag that they’d pay for. Forage, fish, grow, or join things into words — words sell best.'));
          for (const item of sellable) {
            row(item, ITEMS[item].value!, 'sell', true, () => {
              g.take(item);
              g.earn(ITEMS[item].value!);
            }, inv[item]);
          }
        }
        panel.append(head, x, tabs, list);
        if (stock.blurb) panel.append(h('div', 'shop-blurb', stock.blurb));
        this.shopEl.replaceChildren(panel);
      };
      this.shopEl.classList.remove('hidden');
      sfx.open();
      render();
    });
  }

  title(name: Text, tagline: Text) {
    const nm = h('div', 'st-name'), t = both(name);
    if (t.lang === 'zh') nm.classList.add('zh');
    let word = h('span', 'wd'); // whole words, so a long name never breaks inside one
    nm.append(word);
    [...seg.segment(t.main)].forEach((s, i) => {
      const ch = h('span', s.segment === ' ' ? 'sp' : '', s.segment);
      ch.style.setProperty('--i', String(i));
      (s.segment === ' ' ? nm : word).append(ch);
      if (s.segment === ' ') nm.append((word = h('span', 'wd')));
    });
    this.titleEl.replaceChildren(nm);
    if (t.second) this.titleEl.append(h('div', 'st-second', { en: t.second }));
    this.titleEl.append(h('div', 'st-tag', tagline));
    this.titleEl.classList.remove('show');
    void this.titleEl.offsetWidth;
    this.titleEl.classList.add('show');
  }

  vignette(css: string) {
    document.getElementById('vignette')!.style.setProperty('--vig', css);
  }

  prompt(text: Text | null) {
    if (!text) return this.promptEl.classList.remove('show');
    const touch = !this.touch.classList.contains('hidden');
    this.promptEl.replaceChildren(h('kbd', '', touch ? 'Tap it' : 'Space'), h('span', '', text));
    this.promptEl.classList.add('show');
  }

  toast(text: Text, icon?: string) {
    const t = h('div', 'toast');
    if (icon) t.append(emo(icon));
    t.append(h('span', '', text));
    this.toasts.append(t);
    while (this.toasts.children.length > 4) this.toasts.firstChild!.remove();
    setTimeout(() => t.classList.add('out'), 2600);
    setTimeout(() => t.remove(), 3100);
  }

  sparkle() {
    const s = h('div', 'sparkle');
    for (let i = 0; i < 14; i++) {
      const p = h('i');
      p.textContent = ['✨', '⭐', '💫', '✦'][i % 4];
      p.style.setProperty('--a', `${(i / 14) * 360}deg`);
      p.style.setProperty('--d', `${90 + Math.random() * 120}px`);
      s.append(p);
    }
    this.root.append(s);
    setTimeout(() => s.remove(), 900);
  }

  keepsake(e: string, name: Text, line: Text, found: number, total: number) {
    this.keepEl?.remove();
    const c = h('div', 'keep-card');
    const tx = h('div');
    const count = h('div', 'keep-count');
    const bar = h('div', 'keep-bar');
    bar.append(h('i'));
    bar.style.setProperty('--p', (found / total) * 100 + '%');
    bar.style.setProperty('--from', ((found - 1) / total) * 100 + '%');
    count.append(bar, h('span', '', `${found} of ${total}`));
    tx.append(h('div', 'keep-name', name), h('div', 'keep-line', found === total ? words`${line} ${{ en: 'And that’s every one of them.', zh: '这下，齐了。' }}` : line), count);
    c.append(emo(e), tx);
    this.keepEl = c;
    this.root.append(c);
    const stay = found === total ? 9000 : 4600;
    setTimeout(() => c.classList.add('out'), stay);
    setTimeout(() => c.remove(), stay + 450);
    this.paintFound(true);
  }

  private paintFound(bump = false) {
    const n = this.game.found(), all = this.game.def.keepsakes.length;
    const ring = h('span', 'ring');
    ring.style.setProperty('--p', (all ? (n / all) * 100 : 0) + '%');
    ring.append(emo('🧺'));
    const tx = h('span', '', String(n));
    tx.append(h('small', '', ` / ${all}`));
    this.foundEl.replaceChildren(ring, tx);
    if (bump) {
      this.foundEl.classList.remove('bump');
      void this.foundEl.offsetWidth;
      this.foundEl.classList.add('bump');
    }
  }

  worldChanged(w: WorldDef) {
    document.documentElement.style.setProperty('--accent', w.accent);
    this.root.classList.toggle('stroll', w.stroll);
    this.tab = w.id === 'workshop' ? 'lab' : w.stroll ? 'keepsakes' : 'bag';
    this.foundEl.classList.toggle('hidden', !w.keepsakes.length);
    this.power();
    this.keepEl?.remove();
    this.paintFound();
    const s = this.game.save;
    this.hearts(s.hp, s.maxHp);
    this.coins(s.coins);
  }

  bag() {
    if (!this.menu.classList.contains('hidden')) this.renderTab();
  }

  say(who: Speaker | null, text: Text): Promise<void> {
    if (this.skipping || blank(text)) return Promise.resolve();
    return new Promise((res) => {
      const t = both(text), st = this.game.settings;
      const body = this.openDialogue(who, true, text);
      const textEl = h('div', 'dlg-text'), under = h('div', 'dlg-under'), more = h('div', 'dlg-more', '▾');
      textEl.lang = langInfo(t.lang).tag;
      body.append(textEl);
      if (t.second) {
        under.lang = langInfo(t.under!).tag;
        under.textContent = t.second;
        body.append(under);
      }
      body.append(more);
      let done = false, tick = 0;
      // Chinese goes in whole, hidden, and is uncovered a word at a time, so nothing moves about as it appears
      const parts = t.lang === 'zh' ? ruby(t.main, st.pinyin) : null;
      const finish = () => {
        clearTimeout(tick);
        clearInterval(tick);
        textEl.classList.remove('flash');
        if (parts) {
          for (const p of parts) p.classList.add('in');
          textEl.replaceChildren(...parts);
        } else textEl.textContent = t.main;
        done = true;
        more.classList.add('show');
        under.classList.add('show');
      };
      if (st.talk === 'flash') {
        // speed-reading: one big word at a time, then the whole line to glance back over
        const list = t.lang === 'zh' ? ruby(t.main, false).map((x) => x.textContent!).filter((x) => /\p{L}/u.test(x)) : t.main.split(/\s+/).filter(Boolean);
        const beat = 60000 / (st.wpm || 330);
        textEl.classList.add('flash');
        const word = h('span', 'flash-word'), bar = h('i', 'flash-bar');
        textEl.append(word, bar);
        let i = 0;
        const step = () => {
          if (i >= list.length) return finish();
          const w = list[i++];
          // the letter the eye should land on, a little left of centre
          const cps = [...seg.segment(w)].map((x) => x.segment);
          const pivot = Math.min(cps.length - 1, Math.floor((cps.length + 2) / 4));
          const bit = (tag: 'span' | 'b', cls: string, x: string) => { const el = h(tag, cls); el.textContent = x; return el; };
          word.replaceChildren(bit('span', 'pre', cps.slice(0, pivot).join('')), bit('b', '', cps[pivot] ?? ''), bit('span', 'post', cps.slice(pivot + 1).join('')));
          bar.style.width = (i / list.length) * 100 + '%';
          if (i % 2 === 0) sfx.talk();
          const pause = /[.!?…]["”’)]*$/.test(w) ? 2.1 : /[,;:—–]$/.test(w) ? 1.5 : cps.length > 8 ? 1.3 : 1;
          tick = window.setTimeout(step, beat * pause);
        };
        step();
      } else if (parts) {
        textEl.append(...parts);
        let i = 0;
        tick = window.setInterval(() => {
          if (i % 2 === 0) sfx.talk();
          parts[i++]?.classList.add('in');
          if (i >= parts.length) finish();
        }, 62);
      } else {
        const letters = [...seg.segment(t.main)].map((x) => x.segment);
        let i = 0;
        tick = window.setInterval(() => {
          i += 3;
          textEl.textContent = letters.slice(0, i).join('');
          if (i % 6 === 0) sfx.talk();
          if (i >= letters.length) finish();
        }, 18);
      }
      this.dlgAdvance = () => {
        if (!done) return finish();
        this.dlgAdvance = null;
        this.dlg.classList.add('hidden');
        sfx.select();
        res();
      };
    });
  }

  /** A whole line at once: with its sounds, and its second language under it. */
  private line(cls: string, text: Text): HTMLElement {
    const t = both(text), el = h('div', cls);
    el.lang = langInfo(t.lang).tag;
    if (t.lang === 'zh') for (const p of ruby(t.main, this.game.settings.pinyin)) { p.classList.add('in'); el.append(p); }
    else el.textContent = t.main;
    if (t.second) {
      const u = h('div', 'dlg-under show');
      u.textContent = t.second;
      el.append(u);
    }
    return el;
  }

  choose(who: Speaker | null, text: Text, options: Text[]): Promise<number> {
    this.skipping = false;
    return new Promise((res) => {
      const body = this.openDialogue(who, false, text);
      body.append(this.line('dlg-text', text));
      const list = h('div', 'choices');
      options.forEach((o, i) => {
        const b = h('button', 'choice');
        b.append(h('kbd', '', String(i + 1)), this.line('choice-tx', o));
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          this.dlg.classList.add('hidden');
          sfx.select();
          res(i);
        });
        list.append(b);
      });
      body.append(list);
      this.dlgAdvance = null;
    });
  }

  private openDialogue(who: Speaker | null, skippable = false, line?: Text): HTMLElement {
    this.promptEl.classList.remove('show');
    this.dlgOpenedAt = performance.now();
    this.dlg.replaceChildren();
    this.dlg.classList.remove('hidden');
    const card = h('div', 'dlg-card');
    if (who) {
      const port = h('div', 'dlg-portrait');
      if (who.e === '‍') port.append(h('span', 'ghost-portrait'));
      else port.append(emo(who.e));
      card.append(port);
    }
    const body = h('div', 'dlg-body');
    const top = h('div', 'dlg-top');
    if (who?.name) top.append(h('div', 'dlg-name', who.name));
    // only for a language somebody might be learning
    if (line && inLang(line, 'zh') && canSpeak('zh')) {
      const b = h('button', 'dlg-hear');
      b.title = tr('Listen');
      b.append(emo('🔊'));
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        speak(line, 'zh');
        b.blur();
      });
      top.append(b);
    }
    if (top.childElementCount) body.append(top);
    card.append(body);
    if (skippable) {
      const skip = h('button', 'dlg-skip', 'skip');
      skip.title = 'Skip this conversation (Esc)';
      skip.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.game.director.skippable) this.game.director.skip();
        else this.skipTalk();
      });
      card.append(skip);
    }
    this.dlg.append(card);
    return body;
  }

  // ------------------------------------------------------------ menu

  toggleMenu(tab?: Tab) {
    const open = this.menu.classList.contains('hidden');
    if (open) {
      if (tab) this.tab = tab;
      this.sel = [];
      this.menu.classList.remove('hidden');
      sfx.open();
      this.renderTab();
    } else {
      this.menu.classList.add('hidden');
      sfx.select();
    }
  }

  private tabsEl = h('div', 'tabs');
  private panel!: HTMLElement;
  private buildMenu() {
    const panel = h('div', 'menu-panel');
    this.panel = panel;
    const close = h('button', 'menu-close', '✕');
    close.addEventListener('click', () => this.toggleMenu());
    panel.append(this.tabsEl, this.menuBody, close);
    this.menu.append(panel);
    this.menu.addEventListener('click', (e) => {
      if (e.target === this.menu) this.toggleMenu();
    });
  }

  private renderTab() {
    const stroll = this.game.def.stroll;
    const w = this.game.def, told = !!TALES[w.id]?.journal(this.game.api).length;
    const tabs: ([Tab, string, string] | null)[] = [
      ...((stroll
        ? [...(w.keepsakes.length ? [['keepsakes', '🧺', 'Keepsakes']] : []), ...(told ? [['journal', '📔', 'Journal']] : [])]
        : [['bag', '🎒', 'Bag'], ['words', '📖', 'Words'], ['album', '📒', 'Album'], ['journal', '🧭', 'Journal']]) as [Tab, string, string][]),
      ['map', '🗺️', 'Map'],
      ['book', '📚', 'Dictionary'],
      ['lab', '🧪', 'Lab'],
      ['worlds', '🌍', 'Worlds'],
      null,
      ['settings', '⚙️', 'Settings'],
      ['help', '👋', 'How to play'],
      ['stats', '🔬', 'Stats'],
    ];
    if (!tabs.some((t) => t?.[0] === this.tab)) this.tab = tabs[0]![0];
    this.tabsEl.replaceChildren(
      ...tabs.map((t) => {
        if (!t) return h('span', 'tab-gap');
        const [id, icon, label] = t;
        const b = h('button', 'tab' + (id === this.tab ? ' active' : ''));
        b.append(emo(icon), h('span', '', label));
        b.addEventListener('click', () => {
          this.tab = id;
          sfx.select();
          this.renderTab();
          this.menuBody.scrollTop = 0;
        });
        return b;
      }),
    );
    const body = this.menuBody;
    const at = body.scrollTop;
    body.replaceChildren();
    body.className = 'menu-body tab-' + this.tab;
    // in the Workshop the Lab is a side sheet, so you can see the bench change
    this.menu.classList.toggle('sheet', this.tab === 'lab' && this.game.data.id === 'workshop');
    const page = { map: (b: HTMLElement) => renderMap(b, this.game, () => this.toggleMenu()), book: this.renderDictionary, lab: (b: HTMLElement) => renderLab(b, this.game, { close: () => this.toggleMenu(), book: () => this.open('book') }, () => this.renderTab()), keepsakes: this.renderKeepsakes, bag: this.renderBag, words: this.renderWords, album: this.renderAlbum, journal: this.renderJournal, worlds: this.renderWorlds, settings: this.renderSettings, help: this.renderHelp, stats: (b: HTMLElement) => renderStats(b, this.game) }[this.tab];
    page.call(this, body);
    body.scrollTop = at;
  }

  private head(body: HTMLElement, title: Text, sub: Text = '') {
    body.append(h('div', 'page-title', title));
    if (sub) body.append(h('div', 'page-sub', sub));
  }

  private open(tab: Tab) {
    this.tab = tab;
    sfx.select();
    this.renderTab();
    this.menuBody.scrollTop = 0;
  }
  private renderDictionary(body: HTMLElement) {
    renderBook(body, this.game, {
      bench: (e) => {
        setBench({ e });
        openAt(e);
        if (this.game.data.id === 'workshop') this.game.rebench();
        this.open('lab');
      },
    }, () => this.tab === 'book' && this.renderTab());
  }

  private renderKeepsakes(body: HTMLElement) {
    const w = this.game.def, inv = this.game.save.inv;
    const n = this.game.found(), all = w.keepsakes.length;
    this.head(body, w.name, n === 0 ? 'Small things are hidden all over this world. Walk into one and it’s yours. 💭 will point you to the nearest.' : n === all ? 'You found every one. Stay as long as you like.' : 'Everything you’ve brought back so far. 💭 will point you to the nearest one you haven’t.');
    const m = h('div', 'meter'), bar = h('div', 'keep-bar');
    bar.append(h('i'));
    bar.style.setProperty('--p', (n / all) * 100 + '%');
    m.append(bar, h('span', '', `${n} of ${all}`));
    const grid = h('div', 'keeps');
    for (const k of [...w.keepsakes].sort((a, b) => Number(!!inv[b.e]) - Number(!!inv[a.e]))) {
      const c = h('div', 'keep' + (inv[k.e] ? '' : ' no'));
      c.append(emo(k.e));
      if (inv[k.e]) c.append(h('b', '', k.name), h('span', '', k.line));
      else c.append(h('span', '', 'Not found yet'));
      grid.append(c);
    }
    grid.style.marginTop = '16px';
    body.append(m, grid);
  }

  private renderWorlds(body: HTMLElement) {
    const g = this.game;
    this.head(body, 'Worlds', 'Each is its own game, and remembers where you left off. Go back and forth as you please.');
    const grid = h('div', 'worlds');
    for (const w of WORLDS) {
      const here = w.id === g.def.id;
      const c = h('button', 'world' + (here ? ' here' : ''));
      c.style.setProperty('--own', w.accent);
      const pr = progress(w, here ? g.save : undefined);
      c.append(poster(w), h('p', '', w.blurb), h('div', 'where', here ? (pr ? words`${'You’re here'} · ${pr}` : 'You’re here') : pr ?? places(w)));
      c.addEventListener('click', () => {
        this.toggleMenu();
        if (!here) g.enterWorld(w.id);
      });
      grid.append(c);
    }
    body.append(grid);
  }

  private renderBag(body: HTMLElement) {
    const g = this.game;
    const inv = g.save.inv;
    const items = Object.keys(inv);
    const grid = h('div', 'bag-grid');
    if (items.length === 0) grid.append(h('div', 'empty', 'Your bag is empty. Walk into things to pick them up.'));
    for (const it of items) {
      const b = h('button', 'slot' + (this.sel.includes(it) ? ' selected' : ''));
      b.append(emo(it));
      if (inv[it] > 1) b.append(h('span', 'count', String(inv[it])));
      b.title = itemName(it);
      b.addEventListener('click', () => {
        if (this.sel.includes(it)) this.sel = this.sel.filter((x) => x !== it);
        else this.sel = [...this.sel, it].slice(-2);
        sfx.select();
        this.renderTab();
      });
      grid.append(b);
    }
    const side = h('div', 'bag-side');
    const canJoin = !!inv['🔗'];
    if (this.sel.length === 0) {
      side.append(h('div', 'hint', 'Tap something to see what it is.'));
    } else if (this.sel.length === 1) {
      const it = this.sel[0];
      const info = ITEMS[it];
      side.append(emo(it, 'big'), h('div', 'item-name', itemName(it)), h('div', 'item-desc', info?.desc ?? ''));
      if (info?.value) side.append(h('div', 'worth', `worth ${info.value} 📀`));
      if (info?.heal || it === '🥠') {
        const use = h('button', 'btn', it === '🥠' ? 'Crack open' : info!.heal! > 50 ? 'Use' : `Eat  +${info!.heal} ❤️`);
        use.addEventListener('click', () => {
          if (g.use(it)) {
            if (!g.save.inv[it]) this.sel = [];
            this.renderTab();
          }
        });
        side.append(use);
      }
    } else {
      const [a, b] = this.sel;
      const eq = h('div', 'join-eq');
      eq.append(emo(a, 'big'), h('span', 'plus', '+'), emo(b, 'big'));
      side.append(eq, h('div', 'item-name', `${itemName(a)} + ${itemName(b)}`));
      const join = h('button', 'btn primary');
      join.append(emo('🔗'), h('span', '', ' Join'));
      join.disabled = !canJoin;
      join.addEventListener('click', () => {
        const r = g.join(a, b);
        if (r) {
          this.sel = [r.out];
          this.renderTab();
          this.menuBody.querySelector('.bag-side')?.classList.add('joined');
        } else {
          side.classList.remove('shake');
          void side.offsetWidth;
          side.classList.add('shake');
          msg.textContent = 'Those two don’t make a word. Say them out loud and try another pair.';
        }
      });
      const msg = h('div', 'item-desc', canJoin ? 'Do these two make a word together?' : 'You need something to join them with.');
      side.append(join, msg);
    }
    this.head(body, 'Bag', canJoin ? 'Tap one thing to look at it. Tap two to join them into a word.' : 'Everything you’re carrying.');
    const wrap = h('div', 'bag-wrap');
    wrap.append(grid);
    if (items.length) wrap.append(side);
    body.append(wrap);
  }

  private renderWords(body: HTMLElement) {
    const known = new Set(this.game.save.lexicon);
    this.head(body, 'Words', `${known.size} of ${RECIPES.length} rejoined. Some are joined in your bag; some only out in the world, on someone who came apart.`);
    const list = h('div', 'words');
    for (const r of RECIPES) {
      const row = h('div', 'word' + (known.has(r.id) ? '' : ' unknown'));
      if (known.has(r.id)) {
        row.append(emo(r.a), h('span', 'plus', '+'), emo(r.b), h('span', 'plus', '→'), emo(r.out, 'out'), h('span', 'word-text', r.word));
        if (r.zwj) row.append(h('span', 'tag', 'true join'));
      } else {
        row.append(h('span', 'q', '?'), h('span', 'plus', '+'), h('span', 'q', '?'), h('span', 'plus', '→'), h('span', 'q', '?'), h('span', 'word-text', r.world ? 'someone, somewhere' : 'undiscovered'));
      }
      list.append(row);
    }
    body.append(list);
  }

  private renderAlbum(body: HTMLElement) {
    const seen = this.game.save.seen;
    const all = Object.keys(ITEMS);
    const n = all.filter((k) => seen[k]).length;
    this.head(body, 'Album', `${n} of ${all.length} kinds of thing held. The Cataloguer at the Bazaar pays for a full page.`);
    const grid = h('div', 'album');
    for (const k of all) {
      const c = h('div', 'stamp' + (seen[k] ? '' : ' unknown'));
      if (seen[k]) {
        c.append(emo(k), h('span', '', itemName(k)));
        c.title = ITEMS[k].desc;
      } else c.append(h('span', 'q', '?'));
      grid.append(c);
    }
    body.append(grid);
  }

  private renderJournal(body: HTMLElement) {
    const tale = TALES[this.game.def.id];
    const entries = tale ? tale.journal(this.game.api) : journal(this.game.api);
    this.head(body, 'Journal');
    const list = h('div', 'journal');
    for (const e of [...entries].reverse()) {
      const row = h('div', 'entry' + (e.done ? ' done' : ''));
      row.append(h('div', 'entry-check', e.done ? '✓' : '•'), h('div', 'entry-main'));
      row.lastElementChild!.append(h('div', 'entry-title', e.title), h('div', 'entry-text', e.text));
      list.append(row);
    }
    body.append(list);
  }

  private renderSettings(body: HTMLElement) {
    const g = this.game;
    const s = g.settings;
    this.head(body, 'Settings');
    const group = (label: Text, note: Text = '') => {
      const el = h('div', 'set-group');
      el.append(h('div', 'set-label', label));
      if (note) el.append(h('div', 'set-note', note));
      body.append(el);
      return el;
    };
    const options = <T extends string>(parent: HTMLElement, opts: [T, Text, Text?][], cur: T, pickFn: (v: T) => void) => {
      const row = h('div', 'opts');
      for (const [v, label, sub] of opts) {
        const b = h('button', 'opt' + (v === cur ? ' active' : ''));
        b.append(h('span', 'opt-label', label));
        if (sub) b.append(h('span', 'opt-sub', sub));
        b.addEventListener('click', () => {
          sfx.select();
          pickFn(v);
        });
        row.append(b);
      }
      parent.append(row);
    };

    /** A row with its words on the left and one button on the right. */
    const action = (label: Text, note: Text, btnText: Text, cls = '') => {
      const el = h('div', 'set-group set-row'), tx = h('div'), n = h('div', 'set-note', note), b = h('button', 'btn ' + cls, btnText);
      tx.append(h('div', 'set-label', label), n);
      el.append(tx, b);
      body.append(el);
      return { b, n };
    };

    const up = action('Get the latest version', `Fetches the newest Emojirama and reloads. Your progress stays. You have ${versionText()}.`, 'Update now', 'primary');
    up.b.addEventListener('click', async () => {
      up.b.disabled = true;
      write(up.b, 'Updating…');
      g.flushSave();
      if ((await refreshApp()) === 'offline') {
        up.b.disabled = false;
        write(up.b, 'Try again');
        write(up.n, 'Couldn’t reach the internet, so nothing was changed. Connect and try again.');
      }
    });

    const change = (patch: Partial<typeof s>) => {
      g.applySettings(patch);
      this.renderTab();
    };
    options(group('Language', 'What you read first. Auto is whatever language the world is written in.'), [['auto', 'Auto', 'the world’s own'], ...LANGS.map((l) => [l.id, { [l.id]: l.name }] as [LangChoice, Text])], s.lang, (v) => change({ lang: v }));
    options(group('Second language', 'Shown underneath, smaller.'), [['auto', 'Auto'], ['off', 'Off'], ...LANGS.map((l) => [l.id, { [l.id]: l.name }] as [LangChoice, Text])], s.lang2, (v) => change({ lang2: v }));
    options(group('Sounds over Chinese', 'Pinyin above each word, and 🔊 to hear a line read out.'), [['on', 'On'], ['off', 'Off']], s.pinyin ? 'on' : 'off', (v) => change({ pinyin: v === 'on' }));
    options(group('Openings', 'What the camera does when you arrive somewhere.'), [['full', 'Full', 'Every first visit is a small film'], ['brief', 'Brief', 'A quick turn and you’re in'], ['off', 'Off', 'Straight in']], s.openings, (v) => change({ openings: v }));

    options(group('Emoji set', 'Redraws every piece on the board. Anything a set is missing uses your device’s own.'), PACKS.map((p) => [p.id, p.name, p.blurb] as [PackId, string, string]), s.pack, async (v) => {
      await g.applySettings({ pack: v });
      this.renderTab();
    });
    const sg = group('Piece style', 'How emoji stand on the board.');
    options(sg, STYLES.map((st) => [st.id, st.name] as [string, string]), s.style, (v) => {
      g.applySettings({ style: v });
      this.renderTab();
    });
    options(group('Made of', 'What your own piece is made of. Try them all in the Lab.'), FINISHES.map((f) => [f.id, f.name] as [string, string]), s.finish, (v) => {
      g.applySettings({ finish: v });
      this.renderTab();
    });
    options(group('Movement', 'How a step looks. Lively mixes them, with the odd flip, twirl or cartwheel.'), [['lively', 'Lively', 'Quick skips, and surprises'], ['tunnel', 'Sink & pop', 'Drop into your column, pop out of the next'], ['hop', 'Hop', 'A plain jump between tiles']], s.move, (v) => {
      g.applySettings({ move: v });
      this.renderTab();
    });
    options(group('Speech', 'Typed out, or flashed one big word at a time for speed-reading.'), [['type', 'Typed'], ['flash', 'One word at a time']], s.talk, (v) => {
      g.applySettings({ talk: v });
      this.renderTab();
    });
    options(group('Camera', 'Lively pulls back when you run, drifts when you rest and frames each place differently.'), [['on', 'Lively'], ['off', 'Steady']], s.autoCam ? 'on' : 'off', (v) => {
      g.applySettings({ autoCam: v === 'on' });
      this.renderTab();
    });
    action('Touch areas', 'Move and resize where you walk, look and zoom.', 'Arrange').b.addEventListener('click', () => {
      this.toggleMenu();
      openZones(this.root, g, this.zones, () => this.toggleMenu('settings'), (on) => (this.arranging = on));
    });
    options(group('Walking', 'What a held swipe does.'), [['flow', 'Keeps going', 'Hold to walk, further to run'], ['step', 'One step', 'Each swipe is a single tile']], s.steer, (v) => {
      g.applySettings({ steer: v });
      this.renderTab();
    });
    const slider = (label: string, min: number, max: number, val: number, fn: (v: number) => void) => {
      const el = group(label);
      const inp = h('input');
      inp.type = 'range';
      inp.min = String(min);
      inp.max = String(max);
      inp.step = '0.05';
      inp.value = String(val);
      const fill = () => inp.style.setProperty('--v', ((Number(inp.value) - min) / (max - min)) * 100 + '%');
      fill();
      inp.setAttribute('aria-label', label);
      inp.addEventListener('input', () => {
        fill();
        fn(Number(inp.value));
      });
      el.append(inp);
    };
    slider('Sound effects', 0, 1, s.volume, (v) => {
      g.applySettings({ volume: v });
      sfx.select();
    });
    slider('Music', 0, 1, s.music, (v) => g.applySettings({ music: v }));
    slider('Camera speed', 0.4, 2, s.camSpeed, (v) => g.applySettings({ camSpeed: v }));
    if (s.talk === 'flash') slider('Reading speed (words a minute)', 180, 700, s.wpm, (v) => g.applySettings({ wpm: v }));

    if (canFullscreen()) action('Fullscreen', 'G does the same.', 'Toggle').b.addEventListener('click', () => toggleFullscreen());
    action('Tutorial', 'A minute of pictures.', 'Show it').b.addEventListener('click', () => this.tutorial());
    const { b: reset, n: note } = action(words`${{ en: 'Start', zh: '重新开始' }} ${g.def.name}${{ en: ' again', zh: '' }}`, 'Erases your progress in this world only.', 'Start over', 'danger');
    reset.addEventListener('click', () => {
      if (reset.dataset.armed) {
        this.toggleMenu();
        g.restart();
      } else {
        reset.dataset.armed = '1';
        write(reset, 'Yes, erase it');
        write(note, words`${{ en: 'This can’t be undone. Everything you’ve done will be gone from', zh: '清掉就找不回来了：' }} ${g.def.name}`);
      }
    });
  }

  private renderHelp(body: HTMLElement) {
    const stroll = this.game.def.stroll;
    const pw = TALES[this.game.def.id]?.power;
    const power = (how: string): [string, Text][] => (pw ? [[how, pw.name]] : []);
    const touch: [string, Text][] = [
      ['Swipe, walking half', 'Step the way the tiles run. Keep your thumb down to keep going; further is faster'],
      ['Flick', 'One step'],
      ['Tap a tile', 'Walk there'],
      ['Tap a thing', 'Walk up and use it'],
      ['Drag, other half', 'Swing the camera'],
      ['Slide along the left or right edge', 'Zoom. So does a pinch'],
      ...power('Tap yourself'),
      ['Settings, Touch areas', 'Move and resize all of these'],
    ];
    const keys: [string, Text][] = [
      ['W A S D, I J K L or arrows', 'Walk. Hold to wind up into a run'],
      ['Shift + W A S D', 'Sprint straight away'],
      ['Click a tile or a thing', 'Walk there, or walk up and use it'],
      ['Space', stroll ? 'Use what you’re facing' : 'Talk to, take or fish what you’re facing'],
      ['Shift + I J K L, or drag', 'Swing the camera'],
      ['Q, E, R', 'Quarter-turn the camera, or reset it'],
      ['Scroll', 'Zoom'],
      ['H', TALES[this.game.def.id] ? 'Think about where to go next' : stroll ? 'Think of the nearest keepsake' : 'Think: a picture-hint. Again for words'],
      ['Any key, in a conversation', 'Move it on. Esc skips the rest'],
      ...power('X'),
      ['M', 'Map. Tap where you’ve been to jump there'],
      ['Tab', 'This backpack'],
      ['G', 'Fullscreen'],
    ];
    this.head(body, 'How to play', TALES[this.game.def.id]?.about ?? (stroll
      ? 'Wander. Touch anything and something happens. There’s nothing to solve and nothing can hurt you.'
      : 'Emoji are a language, and some of its words came apart. Find the halves, open your bag and join them: ☀️ + 🌼 is a sunflower. When you’re stuck, say the pictures out loud.'));
    const coarse = !this.touch.classList.contains('hidden');
    for (const rows of coarse ? [touch, keys] : [keys, touch]) {
      const t = h('div', 'help');
      t.append(h('div', 'keeps-place', rows === touch ? 'On a touch screen' : 'With a keyboard and mouse'));
      for (const [k, v] of rows) {
        const r = h('div', 'help-row');
        r.append(h('kbd', '', k), h('span', '', v));
        t.append(r);
      }
      body.append(t);
    }
  }

  // ------------------------------------------------------------ touch

  private buildTouch() {
    // Touch has no on-screen controls: swipe one half to walk, drag the other to look, tap to go.
    const show = () => {
      this.touch.classList.remove('hidden');
      this.root.classList.add('touched');
    };
    if (matchMedia('(pointer: coarse)').matches) show();
    addEventListener('touchstart', show, { once: true, passive: true });
  }
}

export function toggleFullscreen() {
  const d = document as any;
  const el = document.documentElement as any;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen ?? d.webkitExitFullscreen)?.call(d);
  else (el.requestFullscreen ?? el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
}
