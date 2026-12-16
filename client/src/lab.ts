import './ui/ui.css';
import './ui/lab.css';
import * as THREE from 'three';
import { EmojiAtlas } from './engine/atlas';
import { PieceRenderer, STYLES, PIECE_SCALE } from './engine/pieces';
import { TerrainRenderer, ColumnData, Surf } from './engine/terrain';
import { CameraRig } from './engine/camera';
import { Input } from './engine/input';
import { PACKS, PackId } from './engine/emoji';
import { loadSettings, storeSettings } from './game/state';

// The Piece Lab: every piece style on its own little board, side by side,
// built with exactly the renderer the game uses.

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ui = document.getElementById('ui')!;
const settings = loadSettings();

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const BG = new THREE.Color(0x8fd8ff);
renderer.setClearColor(BG);
const scene = new THREE.Scene();
const rig = new CameraRig();
const input = new Input(canvas);
const atlas = new EmojiAtlas();
const terrain = new TerrainRenderer(2);
scene.add(terrain.group);
(terrain.uniforms.uFog.value as THREE.Color).copy(BG);
(terrain.uniforms.uFog2.value as THREE.Color).copy(BG);

const COLS = 3;
const GAP_X = 6.4, GAP_Z = 6.8;
const GROUNDS = [0x52d62e, 0xffd84f, 0x35b84a, 0xf0dfc0, 0x7a5bb5, 0xffc94a, 0x1fb2ff, 0xe8394d, 0x58cf52];
let cast = ['🧙', '🌳', '🦊', '💎', '🏠'];

interface Stage {
  cx: number;
  cz: number;
  pieces: PieceRenderer;
  card: HTMLElement;
}
const stages: Stage[] = [];
const columns: ColumnData[] = [];
const heights = new Map<string, number>();

STYLES.forEach((style, i) => {
  const cx = ((i % COLS) - (COLS - 1) / 2) * GAP_X;
  const cz = (Math.floor(i / COLS) - (Math.ceil(STYLES.length / COLS) - 1) / 2) * GAP_Z;
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -2; dx <= 2; dx++) {
      const h = ((dx * 3 + dz * 5 + i * 7) % 3 === 0 ? 0.25 : 0) + (dz === -1 ? 0.25 : 0);
      const c = new THREE.Color(GROUNDS[i % GROUNDS.length]);
      c.offsetHSL(0, 0, (dx + dz) & 1 ? 0.02 : -0.02);
      const surf = GROUNDS[i % GROUNDS.length] === 0x1fb2ff && dz === 1 ? Surf.Water : Surf.Ground;
      columns.push({ x: cx + dx, z: cz + dz, h: surf === Surf.Water ? -0.3 : h, color: c.getHex(), surf });
      heights.set(`${i}:${dx}:${dz}`, surf === Surf.Water ? -0.3 : h);
    }
  }
  const pieces = new PieceRenderer(atlas, 64);
  pieces.setStyle(style);
  (pieces.uniforms.uFog.value as THREE.Color).copy(BG);
  (pieces.uniforms.uFog2.value as THREE.Color).copy(BG);
  scene.add(pieces.group);

  const card = document.createElement('button');
  card.className = 'lab-card';
  card.innerHTML = `<span class="lab-n">${i + 1}</span><span class="lab-name"></span><span class="lab-blurb"></span><span class="lab-use"></span>`;
  card.querySelector('.lab-name')!.textContent = style.name;
  card.querySelector('.lab-blurb')!.textContent = style.blurb;
  card.addEventListener('click', () => focus(i));
  ui.append(card);
  stages.push({ cx, cz, pieces, card });
});
terrain.setColumns(columns);

// ---- header
const head = document.createElement('div');
head.className = 'lab-head';
head.innerHTML = `
  <div class="lab-title">Piece Lab</div>
  <div class="lab-sub">Nine ways an emoji can stand on the board. Drag to orbit, scroll to zoom, click a card to look closer.</div>
  <div class="lab-row">
    <span class="lab-label">Emoji set</span><span class="lab-packs"></span>
    <span class="lab-label">Try your own</span><input class="lab-input" maxlength="24" />
    <a class="lab-back" href="/">← Back to the game</a>
  </div>`;
ui.append(head);
const packsEl = head.querySelector('.lab-packs')!;
const paintPacks = () => {
  packsEl.replaceChildren(
    ...PACKS.map((p) => {
      const b = document.createElement('button');
      b.className = 'lab-chip' + (p.id === settings.pack ? ' active' : '');
      b.textContent = p.name;
      b.title = `${p.blurb} · ${p.license}`;
      b.addEventListener('click', async () => {
        settings.pack = p.id as PackId;
        storeSettings(settings);
        paintPacks();
        await atlas.setPack(settings.pack);
      });
      return b;
    }),
  );
};
paintPacks();
const inp = head.querySelector('.lab-input') as HTMLInputElement;
inp.value = cast.join('');
inp.addEventListener('input', () => {
  const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  const list = [...seg.segment(inp.value)].map((s) => s.segment).filter((s) => /\p{Extended_Pictographic}/u.test(s));
  if (list.length) cast = list.slice(0, 5);
});

// ---- focus / choose
let focused = -1;
function paintCards() {
  stages.forEach((s, i) => {
    s.card.classList.toggle('chosen', STYLES[i].id === settings.style);
    s.card.classList.toggle('focused', i === focused);
    s.card.querySelector('.lab-use')!.textContent = STYLES[i].id === settings.style ? '✓ In use in the game' : i === focused ? 'Click again to use this in the game' : '';
  });
}
function focus(i: number) {
  if (focused === i) {
    settings.style = STYLES[i].id;
    storeSettings(settings);
  }
  focused = i;
  rig.goal.set(stages[i].cx, 0.4, stages[i].cz);
  rig.goalDist = 11.5;
  paintCards();
}
function overview() {
  focused = -1;
  rig.goal.set(0, 0, 1.2);
  rig.goalDist = 40;
  paintCards();
}
addEventListener('keydown', (e) => {
  if (e.code === 'Escape') overview();
  const n = Number(e.key);
  if (n >= 1 && n <= STYLES.length && document.activeElement !== inp) focus(n - 1);
});
canvas.addEventListener('dblclick', overview);
input.on((a) => {
  if (a === 'rotL') rig.step(-1);
  if (a === 'rotR') rig.step(1);
  if (a === 'home') overview();
});

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  rig.resize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();
rig.goalPitch = 0.86;
rig.goalYaw = 0.34;
overview();
rig.snap();

const SPOTS: [number, number, number][] = [
  [-1, 0, 1.15],
  [1, -1, 1.5],
  [0, 1, 0.85],
  [2, 1, 0.7],
  [-2, -1, 1.7],
];
const v = new THREE.Vector3();
let last = performance.now();
let time = 0;
let idle = 0;

function frame(now: number) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = Math.max(last, now);
  time += dt;

  const drag = input.takeDrag();
  const cam = input.cam();
  if (drag.x || drag.y || cam.x || cam.y) idle = 0;
  idle += dt;
  rig.rotate(-drag.x * 0.006 - cam.x * 2 * dt, drag.y * 0.004 + cam.y * dt);
  if (drag.zoom !== 1) rig.zoom(drag.zoom);
  // a slow sway when nobody is steering, so thickness and gloss show themselves
  if (idle > 2.5) rig.goalYaw += Math.cos(time * 0.5) * 0.35 * dt;
  rig.update(dt);
  terrain.update(dt, time);

  stages.forEach((s, i) => {
    const P = s.pieces;
    P.uniforms.uYaw.value = rig.pieceYaw;
    P.begin();
    cast.forEach((e, k) => {
      const [dx, dz, size] = SPOTS[k % SPOTS.length];
      const h = heights.get(`${i}:${dx}:${dz}`) ?? 0;
      const isItem = k === 3;
      // the middle piece demonstrates the sink-and-pop step every few seconds
      let y = h, squash = 1 + Math.sin(time * 2.3 + k) * 0.02;
      if (k === 0) {
        const t = (time + i * 0.37) % 4;
        const depth = size * PIECE_SCALE * 0.88 + 0.12;
        if (t < 0.12) y = h - (t / 0.12) ** 2 * depth;
        else if (t < 0.3) {
          const u = (t - 0.12) / 0.18 - 1;
          y = h - (1 - (1 + 2.4 * u * u * u + 1.4 * u * u)) * depth;
        }
        if (t >= 0.12 && t < 0.14) terrain.press(s.cx + dx, s.cz + dz, 0.02);
      }
      P.add(e, s.cx + dx, y, s.cz + dz, size, squash, isItem ? Math.sin(time * 1.9) * 0.07 : 0, 0, 0, 1, isItem ? 0.09 + Math.sin(time * 2.6) * 0.05 : 0);
    });
    P.end();

    v.set(s.cx + Math.sin(rig.yaw) * 2.3, 0, s.cz + Math.cos(rig.yaw) * 2.3).project(rig.camera);
    const x = (v.x * 0.5 + 0.5) * innerWidth, y = (-v.y * 0.5 + 0.5) * innerHeight;
    const hide = focused >= 0 && focused !== i;
    s.card.style.transform = `translate(-50%, 0) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    s.card.style.opacity = hide ? '0' : '1';
    s.card.style.pointerEvents = hide ? 'none' : 'auto';
  });

  atlas.flush();
  renderer.render(scene, rig.camera);
  requestAnimationFrame(frame);
}

atlas.setPack(settings.pack).then(() => {
  paintCards();
  requestAnimationFrame(frame);
  (window as any).lab = { rig, focus, overview, frame };
});
