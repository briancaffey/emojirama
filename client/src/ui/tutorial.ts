import { emo } from '../engine/emoji';
import { sfx } from '../engine/audio';

/**
 * The how-to-play overlay. Seven short lessons, each with a looping picture of
 * the keys or the thumbs. Shown once on first play; Skip closes it at any
 * point, and Settings can bring it back.
 */

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The thing you carry in this world, if there is one. */
export interface Power {
  icon: string;
  name: string;
  lesson: string;
}

interface Lesson {
  icon: string;
  title: string;
  lines: string[];
  demo: () => HTMLElement;
}

/** A cluster of key caps; `on` lists the caps that light up, with the animation each uses. */
function keys(rows: string[][], on: Record<string, string>, note = ''): HTMLElement {
  const wrap = h('div', 'tut-keys');
  for (const row of rows) {
    const r = h('div', 'tut-row');
    for (const k of row) {
      if (k === '') {
        r.append(h('span', 'tut-gap'));
        continue;
      }
      const cap = h('kbd', 'tut-key' + (k.length > 1 ? ' wide' : '') + (on[k] ? ' ' + on[k] : ''), k);
      r.append(cap);
    }
    wrap.append(r);
  }
  if (note) wrap.append(h('div', 'tut-note', note));
  return wrap;
}

/** A little phone with a thumb doing something. `anim` names the CSS animation; `side` shades the half it happens on. */
function phone(anim: string, side: 'left' | 'right' | 'both', extra: (screen: HTMLElement) => void = () => {}): HTMLElement {
  const p = h('div', 'tut-phone');
  const screen = h('div', 'tut-screen');
  const piece = h('div', 'tut-piece ' + anim);
  piece.append(emo('🦊'));
  screen.append(h('div', 'tut-half ' + side), piece);
  const thumb = h('div', 'tut-thumb ' + anim);
  thumb.append(h('i'));
  screen.append(thumb);
  extra(screen);
  p.append(screen);
  return p;
}

const side = (wrap: HTMLElement, ...parts: HTMLElement[]) => {
  wrap.append(...parts);
  return wrap;
};

function keyboardLessons(stroll: boolean, power?: Power): Lesson[] {
  const all: Lesson[] = [
    {
      icon: '👣',
      title: 'Walk',
      lines: ['Tap W A S D to step. I J K L and the arrow keys do the same.', 'It follows the camera: W is always “away from you”.'],
      demo: () => side(h('div', 'tut-duo'), keys([['', 'W', ''], ['A', 'S', 'D']], { W: 'tap' }), h('div', 'tut-or', 'or'), keys([['', 'I', ''], ['J', 'K', 'L']], { I: 'tap' })),
    },
    {
      icon: '💨',
      title: 'Hold to run',
      lines: ['Hold a direction and the walk winds up into a run.', 'Shift + W A S D sprints straight away. Hold into a lone tree and you slip round it.'],
      demo: () => side(h('div', 'tut-duo'), keys([['', 'W', ''], ['A', 'S', 'D']], { W: 'hold' }, 'hold'), h('div', 'tut-or', 'or'), keys([['Shift', '', 'W']], { Shift: 'hold', W: 'hold' }, 'sprint')),
    },
    {
      icon: '📍',
      title: 'Go there',
      lines: ['Click any tile and you walk to it.', 'Click a person or a thing to walk up and use it.'],
      demo: () => {
        const b = h('div', 'tut-board');
        for (let i = 0; i < 15; i++) b.append(h('i', i === 9 ? 'goal' : ''));
        const fox = h('div', 'tut-walker');
        fox.append(emo('🦊'));
        const cur = h('div', 'tut-cursor');
        cur.append(emo('👆'));
        b.append(fox, cur);
        return b;
      },
    },
    {
      icon: '🎥',
      title: 'Look around',
      lines: ['Drag to orbit. Scroll to zoom.', 'Shift + I J K L swings the camera. Q and E turn it a quarter. R puts it back.'],
      demo: () => side(h('div', 'tut-duo'), keys([['Shift', '', 'J', 'L']], { Shift: 'hold', J: 'tap', L: 'later' }, 'swing'), h('div', 'tut-or', ''), keys([['Q', 'E', '', 'R']], { Q: 'tap', E: 'later', R: 'last' }, 'turn · reset')),
    },
    {
      icon: '🎒',
      title: 'Take, talk, join',
      lines: ['Walk into anything to pick it up, talk to it or open it. Space uses what you face.', 'Tab opens your bag. Pick two things and Join them: ☀️ + 🌼 is a sunflower.'],
      demo: () => {
        const j = h('div', 'tut-join');
        j.append(emo('☀️'), h('span', '', '+'), emo('🌼'), h('span', '', '='), emo('🌻'));
        return side(h('div', 'tut-duo'), keys([['Space'], ['Tab']], { Space: 'tap', Tab: 'later' }), j);
      },
    },
    {
      icon: '💭',
      title: 'Stuck? Think',
      lines: ['Press H for a picture-hint. Press it again for plain words.', 'In a conversation any key moves it on, and Esc skips the rest.'],
      demo: () => side(h('div', 'tut-duo'), keys([['H']], { H: 'double' }, 'think · think again'), h('div', 'tut-or', ''), keys([['Esc']], { Esc: 'last' }, 'skip talk')),
    },
  ];
  return stroll ? [...all.slice(0, 5), ...strollLessons(false, power)] : all;
}

/** Worlds for wandering have nothing to join and nothing to solve, so they get a gentler last page. */
function strollLessons(touch: boolean, power?: Power): Lesson[] {
  if (power)
    return [
      {
        icon: power.icon,
        title: power.name,
        lines: [power.lesson, touch ? `Tap ${power.icon} at the top, or tap yourself.` : `Press X, or click yourself.`],
        demo: () => {
          const b = h('div', 'tut-btns'), x = h('span', 'tut-btn tap');
          x.append(emo(power.icon));
          b.append(x);
          return b;
        },
      },
      {
        icon: '🗺️',
        title: 'No walls, no hurry',
        lines: ['If you can see it, there’s probably a way to it. Look at the edges.', `🗺️ shows where you’ve been, and takes you back there. ${touch ? 'Tap 💭' : 'Press H'} when you’d like a nudge.`],
        demo: () => {
          const b = h('div', 'tut-btns');
          for (const [e, c] of [['💭', ''], ['🗺️', ' tap'], ['🎒', '']]) {
            const x = h('span', 'tut-btn' + c);
            x.append(emo(e));
            b.append(x);
          }
          return b;
        },
      },
    ];
  return [
    {
      icon: '✨',
      title: 'Touch everything',
      lines: [`${touch ? 'Tap' : 'Click'} anything, or walk into it, and something happens: a note, a word, a small firework.`, 'There’s nothing to solve and nothing can hurt you.'],
      demo: () => {
        const j = h('div', 'tut-join');
        j.append(emo(touch ? '👆' : '🖱️'), h('span', '', '+'), emo('🌸'), h('span', '', '='), emo('🎶'));
        return j;
      },
    },
    {
      icon: '🧺',
      title: 'Keepsakes',
      lines: ['Small things are hidden all over. Walk into one to keep it.', `${touch ? 'Tap 💭' : 'Press H'} and you’ll think of the nearest one. 🎒 shows what you’ve found, and takes you to the other worlds.`],
      demo: () => {
        const b = h('div', 'tut-btns');
        for (const [e, c] of [['💭', ' tap'], ['🎒', '']]) {
          const x = h('span', 'tut-btn' + c);
          x.append(emo(e));
          b.append(x);
        }
        return b;
      },
    },
  ];
}

function touchLessons(lefty: boolean, stroll: boolean, power?: Power): Lesson[] {
  const walk = lefty ? 'right' : 'left';
  const look = lefty ? 'left' : 'right';
  const m = lefty ? ' mirror' : '';
  const all: Lesson[] = [
    {
      icon: '👣',
      title: 'Walk',
      lines: [`Swipe anywhere on the ${walk} half, the way the tiles run.`, 'Keep your thumb down to keep walking. Lift to stop. There are no buttons to find.'],
      demo: () => phone('drag' + m, walk),
    },
    {
      icon: '💨',
      title: 'Run',
      lines: ['Swipe further, or just keep holding: the walk winds up into a run.', 'Hold into a lone tree and you slip round it.'],
      demo: () => phone('far' + m, walk),
    },
    {
      icon: '👆',
      title: 'Flick',
      lines: ['A quick flick is a single step, for lining things up.'],
      demo: () => phone('flick' + m, walk),
    },
    {
      icon: '📍',
      title: 'Go there',
      lines: ['Tap any tile and you find your own way there, picking up loose things as you pass.', 'Tap a person to walk up and talk. Tap a thing to fetch it. Tap water to fish.'],
      demo: () =>
        phone('tap' + m, 'both', (s) => {
          s.append(h('div', 'tut-pin', '🔻'));
        }),
    },
    {
      icon: '🎥',
      title: 'Look around',
      lines: [`Drag on the ${look} half to swing the camera.`, 'Slide a thumb up or down the very edge of the screen to zoom, or pinch. Settings lets you move all of these areas.'],
      demo: () =>
        phone('look' + m, look, (s) => {
          const t2 = h('div', 'tut-thumb pinch' + m);
          t2.append(h('i'));
          s.append(t2);
        }),
    },
    {
      icon: '🎒',
      title: 'Take, talk, join',
      lines: ['Walk into anything, or tap it, to pick it up, talk to it or open it.', '🎒 opens your bag. Pick two things and Join them: ☀️ + 🌼 is a sunflower.'],
      demo: () => {
        const j = h('div', 'tut-join');
        j.append(emo('☀️'), h('span', '', '+'), emo('🌼'), h('span', '', '='), emo('🌻'));
        const b = h('div', 'tut-btns');
        const c = h('span', 'tut-btn');
        c.append(emo('🎒'));
        b.append(c);
        return side(h('div', 'tut-duo'), b, j);
      },
    },
    {
      icon: '💭',
      title: 'Stuck? Think',
      lines: ['Tap 💭 at the top for a picture-hint. Tap it again for plain words.', 'In a conversation, tap anywhere to move it on. “Skip” jumps to the end.'],
      demo: () => {
        const b = h('div', 'tut-btns');
        const a = h('span', 'tut-btn tap');
        a.append(emo('💭'));
        b.append(a);
        return b;
      },
    },
  ];
  return stroll ? [...all.slice(0, 5), ...strollLessons(true, power)] : all;
}

export function openTutorial(root: HTMLElement, opts: { touch: boolean; lefty: boolean; stroll: boolean; power?: Power; onClose: () => void }): () => void {
  let touch = opts.touch;
  const pick = () => (touch ? touchLessons(opts.lefty, opts.stroll, opts.power) : keyboardLessons(opts.stroll, opts.power));
  let lessons = pick();
  let i = 0;

  const overlay = h('div', 'tutorial');
  const card = h('div', 'tut-card');
  const skip = h('button', 'tut-skip', 'Skip');
  const stage = h('div', 'tut-stage');
  const title = h('div', 'tut-title');
  const text = h('div', 'tut-text');
  const dots = h('div', 'tut-dots');
  const back = h('button', 'btn tut-back', 'Back');
  const next = h('button', 'btn primary tut-next', 'Next');
  const nav = h('div', 'tut-nav');
  const swap = h('button', 'tut-swap');
  nav.append(back, dots, next);
  card.append(skip, stage, title, text, nav, swap);
  overlay.append(card);

  const render = (dir = 0) => {
    const L = lessons[i];
    stage.replaceChildren(L.demo());
    stage.dataset.dir = String(dir);
    stage.classList.remove('in');
    void stage.offsetWidth;
    stage.classList.add('in');
    title.replaceChildren(emo(L.icon), h('span', '', L.title));
    text.replaceChildren(...L.lines.map((l) => h('p', '', l)));
    dots.replaceChildren(
      ...lessons.map((_, k) => {
        const d = h('button', 'tut-dot' + (k === i ? ' on' : ''));
        d.addEventListener('click', () => go(k));
        return d;
      }),
    );
    back.style.visibility = i === 0 ? 'hidden' : '';
    next.textContent = i === lessons.length - 1 ? 'Play!' : 'Next';
    swap.textContent = touch ? 'Playing with a keyboard? Show those instead' : 'On a touch screen? Show those instead';
  };
  const close = () => {
    removeEventListener('keydown', onKey, true);
    overlay.classList.add('out');
    setTimeout(() => overlay.remove(), 260);
    sfx.select();
    opts.onClose();
  };
  const go = (k: number) => {
    if (k < 0) return;
    if (k >= lessons.length) return close();
    const dir = Math.sign(k - i);
    i = k;
    sfx.select();
    render(dir);
  };
  const onKey = (e: KeyboardEvent) => {
    e.stopImmediatePropagation();
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Escape') close();
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyJ' || e.code === 'Backspace') go(i - 1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'KeyL' || e.code === 'Enter' || e.code === 'Space') go(i + 1);
  };
  addEventListener('keydown', onKey, true);

  skip.addEventListener('click', close);
  back.addEventListener('click', () => go(i - 1));
  next.addEventListener('click', () => go(i + 1));
  swap.addEventListener('click', () => {
    touch = !touch;
    lessons = pick();
    i = Math.min(i, lessons.length - 1);
    render();
  });

  // swipe through the lessons
  let sx = 0, sy = 0, sid = -1;
  card.addEventListener('pointerdown', (e) => {
    sid = e.pointerId;
    sx = e.clientX;
    sy = e.clientY;
  });
  card.addEventListener('pointerup', (e) => {
    if (e.pointerId !== sid) return;
    sid = -1;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) go(i + (dx < 0 ? 1 : -1));
  });

  root.append(overlay);
  render();
  return close;
}
