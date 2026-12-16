import { emo, PACKS, PackId } from '../engine/emoji';
import { STYLES } from '../engine/pieces';
import { openTutorial } from './tutorial';
import { sfx } from '../engine/audio';
import type { Game, UI } from '../game/game';
import type { ShopStock, Speaker } from '../game/types';
import { ITEMS, RECIPES, itemName } from '../game/items';
import { journal } from '../game/story';
import { clearLocalSave } from '../game/state';

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
};

const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

type Tab = 'bag' | 'words' | 'album' | 'journal' | 'settings' | 'help';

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
  private coinsEl = h('div', 'coins');
  private thought = h('div', 'thought');
  private shopEl = h('div', 'menu shop hidden');
  private thoughtTimer = 0;
  private cruiseEl = h('div', 'cruise');
  private stickEl = h('div', 'fstick rest');
  private tutorialOpen = false;
  /** Set by Skip: every remaining line of the current conversation resolves at once. */
  private skipping = false;
  private dlgOpenedAt = 0;
  private skippedAt = 0;

  constructor() {
    this.root = document.getElementById('ui')!;
    const top = h('div', 'topbar');
    const left = h('div', 'top-left');
    left.append(this.heartsEl, this.coinsEl);
    const right = h('div', 'top-right');
    const bagBtn = this.iconBtn('🎒', 'Bag & menu (Tab)', () => this.toggleMenu('bag'));
    const fsBtn = this.iconBtn('⛶', 'Fullscreen (G)', () => toggleFullscreen(), true);
    const hintBtn = this.iconBtn('💭', 'Think (H) — a picture-hint; think twice for words', () => this.game?.think());
    right.append(this.netDot, hintBtn, bagBtn, fsBtn);
    top.append(left, right);
    this.cruiseEl.append(h('b', '', '▸▸'), h('span', '', 'cruising'), h('i', '', 'tap or Space to stop'));
    this.root.append(top, this.titleEl, this.toasts, this.thought, this.promptEl, this.cruiseEl, this.dlg, this.touch, this.menu, this.shopEl);
    this.buildMenu();

    addEventListener('keydown', (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const talking = !this.dlg.classList.contains('hidden');
      if (talking && e.code === 'Escape') {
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
    game.input.onStick = (st) => {
      const el = this.stickEl;
      el.classList.toggle('rest', !st.active);
      el.classList.toggle('run', st.run > 0.5);
      if (st.active) {
        const m = Math.hypot(st.x, st.y), k = m > 52 ? 52 / m : 1;
        el.style.left = st.ox + 'px';
        el.style.top = st.oy + 'px';
        el.style.setProperty('--nx', st.x * k + 'px');
        el.style.setProperty('--ny', st.y * k + 'px');
      } else {
        el.style.left = el.style.top = '';
        el.style.setProperty('--nx', '0px');
        el.style.setProperty('--ny', '0px');
      }
    };
    game.input.on((a) => {
      if (a === 'menu') {
        // the Esc that skipped a conversation is not also a request for the menu
        if (!this.dlg.classList.contains('hidden') || performance.now() - this.skippedAt < 250) return;
        this.toggleMenu();
      } else if (a === 'fullscreen') toggleFullscreen();
    });
    this.buildTouch();
    this.applyHand();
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
    return this.titleOpen || this.tutorialOpen || !this.menu.classList.contains('hidden') || !this.dlg.classList.contains('hidden') || !this.shopEl.classList.contains('hidden');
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

  cruise(on: boolean) {
    this.cruiseEl.classList.toggle('show', on);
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
  tutorial() {
    if (this.tutorialOpen) return;
    if (!this.menu.classList.contains('hidden')) this.toggleMenu();
    this.tutorialOpen = true;
    const touch = !this.touch.classList.contains('hidden');
    openTutorial(this.root, {
      touch,
      lefty: this.game.settings.hand === 'left',
      onClose: () => {
        this.tutorialOpen = false;
        if (!this.game.settings.tutorial) this.game.applySettings({ tutorial: true });
      },
    });
  }

  /** A thought bubble over the player's head. */
  think(rebus: string, text: string | null) {
    clearTimeout(this.thoughtTimer);
    const row = h('div', 'thought-rebus');
    for (const part of rebus.split(' ')) {
      if (/^[+=→…?]+$|^❓+$/.test(part) && !/❓/.test(part)) row.append(h('span', 'op', part));
      else row.append(emo(part));
    }
    this.thought.replaceChildren(row);
    this.thought.append(h('div', 'thought-text', text ?? 'think again for words · H'));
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

  title(name: string, tagline: string) {
    const nm = h('div', 'st-name');
    [...seg.segment(name)].forEach((s, i) => {
      const ch = h('span', s.segment === ' ' ? 'sp' : '', s.segment);
      ch.style.setProperty('--i', String(i));
      nm.append(ch);
    });
    this.titleEl.replaceChildren(nm, h('div', 'st-tag', tagline));
    this.titleEl.classList.remove('show');
    void this.titleEl.offsetWidth;
    this.titleEl.classList.add('show');
  }

  vignette(css: string) {
    document.getElementById('vignette')!.style.setProperty('--vig', css);
  }

  prompt(text: string | null) {
    if (!text) return this.promptEl.classList.remove('show');
    this.promptEl.replaceChildren(h('kbd', '', 'Space'), h('span', '', text));
    this.promptEl.classList.add('show');
  }

  toast(text: string, icon?: string) {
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

  bag() {
    if (!this.menu.classList.contains('hidden')) this.renderTab();
  }

  say(who: Speaker | null, text: string): Promise<void> {
    if (this.skipping) return Promise.resolve();
    return new Promise((res) => {
      const body = this.openDialogue(who, true);
      const textEl = h('div', 'dlg-text');
      const more = h('div', 'dlg-more', '▾');
      body.append(textEl, more);
      let done = false;
      let tick = 0;
      const st = this.game?.settings;
      const finish = () => {
        clearTimeout(tick);
        clearInterval(tick);
        textEl.classList.remove('flash');
        textEl.textContent = text;
        done = true;
        more.classList.add('show');
      };
      if (st?.talk === 'flash') {
        // speed-reading: one big word at a time, then the whole line to glance back over
        const words = text.split(/\s+/).filter(Boolean);
        const beat = 60000 / (st.wpm || 330);
        textEl.classList.add('flash');
        const word = h('span', 'flash-word');
        const bar = h('i', 'flash-bar');
        textEl.append(word, bar);
        let i = 0;
        const step = () => {
          if (i >= words.length) return finish();
          const w = words[i++];
          // the letter the eye should land on, a little left of centre
          const cps = [...seg.segment(w)].map((x) => x.segment);
          const pivot = Math.min(cps.length - 1, Math.floor((cps.length + 2) / 4));
          word.replaceChildren(h('span', 'pre', cps.slice(0, pivot).join('')), h('b', '', cps[pivot] ?? ''), h('span', 'post', cps.slice(pivot + 1).join('')));
          bar.style.width = (i / words.length) * 100 + '%';
          if (i % 2 === 0) sfx.talk();
          const pause = /[.!?…]["”’)]*$/.test(w) ? 2.1 : /[,;:—–]$/.test(w) ? 1.5 : cps.length > 8 ? 1.3 : 1;
          tick = window.setTimeout(step, beat * pause);
        };
        step();
      } else {
        const parts = [...seg.segment(text)].map((x) => x.segment);
        let i = 0;
        tick = window.setInterval(() => {
          i += 3;
          textEl.textContent = parts.slice(0, i).join('');
          if (i % 6 === 0) sfx.talk();
          if (i >= parts.length) finish();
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

  choose(who: Speaker | null, text: string, options: string[]): Promise<number> {
    this.skipping = false;
    return new Promise((res) => {
      const body = this.openDialogue(who);
      body.append(h('div', 'dlg-text', text));
      const list = h('div', 'choices');
      options.forEach((o, i) => {
        const b = h('button', 'choice');
        b.append(h('kbd', '', String(i + 1)), h('span', '', o));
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

  private openDialogue(who: Speaker | null, skippable = false): HTMLElement {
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
    if (who?.name) body.append(h('div', 'dlg-name', who.name));
    card.append(body);
    if (skippable) {
      const skip = h('button', 'dlg-skip', 'skip');
      skip.title = 'Skip this conversation (Esc)';
      skip.addEventListener('click', (e) => {
        e.stopPropagation();
        this.skipTalk();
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
  private buildMenu() {
    const panel = h('div', 'menu-panel');
    const close = h('button', 'menu-close', '✕');
    close.addEventListener('click', () => this.toggleMenu());
    panel.append(this.tabsEl, close, this.menuBody);
    this.menu.append(panel);
    this.menu.addEventListener('click', (e) => {
      if (e.target === this.menu) this.toggleMenu();
    });
  }

  private renderTab() {
    const tabs: [Tab, string, string][] = [
      ['bag', '🎒', 'Bag'],
      ['words', '📖', 'Words'],
      ['album', '📒', 'Album'],
      ['journal', '🧭', 'Journal'],
      ['settings', '⚙️', 'Settings'],
      ['help', '❔', 'How to play'],
    ];
    this.tabsEl.replaceChildren(
      ...tabs.map(([id, icon, label]) => {
        const b = h('button', 'tab' + (id === this.tab ? ' active' : ''));
        b.append(emo(icon), h('span', '', label));
        b.addEventListener('click', () => {
          this.tab = id;
          sfx.select();
          this.renderTab();
        });
        return b;
      }),
    );
    const body = this.menuBody;
    body.replaceChildren();
    body.className = 'menu-body tab-' + this.tab;
    if (this.tab === 'bag') this.renderBag(body);
    else if (this.tab === 'words') this.renderWords(body);
    else if (this.tab === 'album') this.renderAlbum(body);
    else if (this.tab === 'journal') this.renderJournal(body);
    else if (this.tab === 'settings') this.renderSettings(body);
    else this.renderHelp(body);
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
      side.append(h('div', 'hint', canJoin ? 'Tap one thing to look at it. Tap two things to join them into a word.' : 'Tap a thing to look at it.'));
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
    body.append(grid, side);
  }

  private renderWords(body: HTMLElement) {
    const known = new Set(this.game.save.lexicon);
    body.append(h('div', 'section-note', `Words rejoined: ${known.size} of ${RECIPES.length}. Some are joined in your bag; some only out in the world, on someone who came apart.`));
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
    body.append(h('div', 'section-note', `Kinds of thing you have held: ${n} of ${all.length}. The Cataloguer at the Bazaar pays for a full page.`));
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
    const entries = journal(this.game.api);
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
    const group = (label: string, note = '') => {
      const el = h('div', 'set-group');
      el.append(h('div', 'set-label', label));
      if (note) el.append(h('div', 'set-note', note));
      body.append(el);
      return el;
    };
    const options = <T extends string>(parent: HTMLElement, opts: [T, string, string?][], cur: T, pickFn: (v: T) => void) => {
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

    options(group('Emoji set', 'Every piece on the board, redrawn.'), PACKS.map((p) => [p.id, p.name, p.blurb] as [PackId, string, string]), s.pack, async (v) => {
      await g.applySettings({ pack: v });
      this.renderTab();
    });
    const sg = group('Piece style', 'How emoji stand on the board.');
    options(sg, STYLES.map((st) => [st.id, st.name] as [string, string]), s.style, (v) => {
      g.applySettings({ style: v });
      this.renderTab();
    });
    const lab = h('a', 'link', 'Open the Piece Lab to compare them side by side →');
    lab.href = 'lab.html';
    lab.target = '_blank';
    sg.append(lab);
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
    options(group('Touch layout', 'Which half of the screen walks.'), [['right', 'Walk left · Look right'], ['left', 'Look left · Walk right']], s.hand, (v) => {
      g.applySettings({ hand: v });
      this.applyHand();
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
      inp.addEventListener('input', () => fn(Number(inp.value)));
      el.append(inp);
    };
    slider('Sound', 0, 1, s.volume, (v) => {
      g.applySettings({ volume: v });
      sfx.select();
    });
    slider('Camera speed', 0.4, 2, s.camSpeed, (v) => g.applySettings({ camSpeed: v }));
    if (s.talk === 'flash') slider('Reading speed (words a minute)', 180, 700, s.wpm, (v) => g.applySettings({ wpm: v }));

    const how = group('How to play');
    const tut = h('button', 'btn', 'Show the tutorial');
    tut.addEventListener('click', () => this.tutorial());
    how.append(tut);

    const danger = group('Save');
    const reset = h('button', 'btn danger', 'Start over from the beginning');
    reset.addEventListener('click', () => {
      if (reset.dataset.armed) {
        clearLocalSave();
        sessionStorage.setItem('emojirama.fresh', '1');
        location.reload();
      } else {
        reset.dataset.armed = '1';
        reset.textContent = 'Really erase everything? Tap again.';
      }
    });
    danger.append(reset);
  }

  private renderHelp(body: HTMLElement) {
    const rows: [string, string][] = [
      ['W A S D  /  I J K L  /  arrows', 'Walk, relative to the camera'],
      ['Hold a direction', 'Keep walking; it winds up into a run'],
      ['Shift + W A S D', 'Sprint straight away'],
      ['Double-tap a direction', 'Cruise hands-free. Tap a direction to steer, Space to stop'],
      ['Click / tap a tile', 'Walk there. On a person or thing: walk up and use it'],
      ['Walk into things', 'Pick up, talk, open, enter'],
      ['Space', 'Talk to / take what you’re facing'],
      ['Shift + I J K L', 'Swing and tilt the camera'],
      ['Q  /  E', 'Quarter-turn the camera'],
      ['Drag · scroll · pinch', 'Orbit and zoom'],
      ['R', 'Reset the camera'],
      ['H', 'Think: a picture-hint. Think twice for words'],
      ['Any key, in a conversation', 'Move it on. Esc skips the rest'],
      ['Space, facing water', 'Fish (with a rod)'],
      ['Tab', 'Bag, words, album, journal, settings'],
      ['G', 'Fullscreen'],
      ['Touch: drag, walking half', 'Walk. Drag further or keep holding to run'],
      ['Touch: flick · flick-flick', 'One step · cruise (flick to steer, tap to stop)'],
      ['Touch: drag, other half · pinch', 'Swing the camera · zoom'],
    ];
    const t = h('div', 'help');
    for (const [k, v] of rows) {
      const r = h('div', 'help-row');
      r.append(h('kbd', '', k), h('span', '', v));
      t.append(r);
    }
    body.append(
      h('div', 'section-note', 'Emoji are a language. Some of its words came apart. Find the halves, open your bag, and join them: ☀️ + 🌼 is a sunflower. When you’re stuck, say the pictures out loud.'),
      t,
    );
  }

  // ------------------------------------------------------------ touch

  private buildTouch() {
    {
      const act = h('button', 'act-btn');
      act.append(emo('💬'));
      const hint = h('button', 'act-btn hint-btn');
      hint.append(emo('💭'));
      hint.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.game.think();
      });
      this.touch.append(hint);
      act.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
      });
      this.stickEl.append(h('i'));
      this.touch.append(this.stickEl, act);
    }
    const show = () => this.touch.classList.remove('hidden');
    if (matchMedia('(pointer: coarse)').matches) show();
    addEventListener('touchstart', show, { once: true, passive: true });
  }

  private applyHand() {
    this.touch.classList.toggle('lefty', this.game.settings.hand === 'left');
  }
}

export function toggleFullscreen() {
  const d = document as any;
  const el = document.documentElement as any;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen ?? d.webkitExitFullscreen)?.call(d);
  else (el.requestFullscreen ?? el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
}
