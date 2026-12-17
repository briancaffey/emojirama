import * as THREE from 'three';
import { World } from '../engine/ecs';
import { EmojiAtlas } from '../engine/atlas';
import { PieceRenderer, PIECE_SCALE, styleById } from '../engine/pieces';
import { TerrainRenderer, ColumnData } from '../engine/terrain';
import { CameraRig } from '../engine/camera';
import { Sky } from '../engine/sky';
import { Input } from '../engine/input';
import { GlyphAtlas } from '../engine/glyphs';
import { finishIndex } from '../engine/finishes';
import { Explorer } from './explore';
import { TALES } from './worlds/tales';
import { sfx, setVolume, setMusicVolume, setMusicMood } from '../engine/audio';
import { setUiPack } from '../engine/emoji';
import type { Components, EntDef, G, GenCell, Look, CamZone, MoveStyle, SceneData, Shot, ShopStock, Speaker, Tile } from './types';
import { Surf } from '../engine/terrain';
import { hintFor } from './story';
import { goFish, fortune } from './extras';
import { loadLocalSave, newSave, Save, Settings, storeLocalSave, storeSettings } from './state';
import { ITEMS, RECIPES, findRecipe, itemName, Recipe } from './items';
import { getScene } from './scenes';
import { WORLDS, WorldDef, worldOf, worldById } from './worlds';
import { dressBench } from './worlds/workshop/workshop';
import type { Net } from './net';
import { setLanguages, setTongue, words, type Text } from '../i18n';
import { Lens } from '../engine/lens';
import { turn } from '../engine/camera';
import { ACTS } from './acts';
import { Drones } from './drones';
import { Director, opening, type Anchor, type Film, type Stage } from './cinema';

type Ent = Partial<Components> & { id: number };

export interface UI {
  say(who: Speaker | null, text: Text): Promise<void>;
  choose(who: Speaker | null, text: Text, options: Text[]): Promise<number>;
  toast(text: Text, icon?: string): void;
  hearts(hp: number, max: number): void;
  title(name: Text, tagline: Text): void;
  bag(): void;
  prompt(text: Text | null): void;
  vignette(css: string): void;
  sparkle(): void;
  blocking(): boolean;
  coins(n: number, delta?: number): void;
  shop(who: Speaker, stock: ShopStock, game: Game): Promise<void>;
  think(rebus: string, text: Text | null): void;
  talkOver(): void;
  /** Title screen is up: the world idles and the camera drifts. */
  attract(): boolean;
  /** A keepsake was found (strolling worlds). */
  keepsake(e: string, name: Text, line: Text, found: number, total: number): void;
  /** The player has moved to another world: redraw whatever depends on it. */
  worldChanged(w: WorldDef, save: Save): void;
  /** Letterbox the view while the camera tells something. */
  cinema(on: boolean, skip?: boolean): void;
  /** Words along the bottom that don't stop anything. */
  caption(text: Text | null, seconds?: number): void;
  fade(to: number, seconds: number, color?: string): void;
  /** Close whatever is being said. */
  hush(): void;
  /** What you carry was lit, spent or gained. */
  power(): void;
  /** Mist closes over the screen and clears again. */
  mist(): void;
}

const MAX_STEP = 0.6;
const NO_OFF: [number, number, number] = [0, 0, 0];
/** How each scene likes to be framed (offsets from the player's own camera). */
const SCENE_CAM: Record<string, { pitch?: number; dist?: number }> = {
  castle: { dist: -1.5, pitch: 0.05 },
  caverns: { dist: -3, pitch: 0.08 },
  cove: { dist: 1.5, pitch: -0.03 },
  width: { dist: 2.5, pitch: -0.05 },
  bazaar: { dist: 2 },
  wilds: { dist: 4.5, pitch: -0.07 },
  moon: { dist: 3.5, pitch: -0.1 },
};
type Base = { h: number; color: number; walk: boolean; surf: Surf };
/** Resting state of lift tiles (scene data is cached and mutated, so remember the originals). */
const liftBase = new WeakMap<Tile, Base>();
const easeIn = (t: number) => t * t;
const easeOutBack = (t: number) => {
  const u = t - 1;
  return 1 + 2.4 * u * u * u + 1.4 * u * u;
};

export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly rig = new CameraRig();
  readonly input: Input;
  readonly atlas = new EmojiAtlas();
  readonly pieces: PieceRenderer;
  readonly terrain: TerrainRenderer;
  readonly world = new World<Components>();
  readonly sky = new Sky();
  readonly glyphs = new GlyphAtlas();
  private lens: Lens;
  readonly director: Director;
  /** What has been explored of this scene (null where the ground is endless). */
  map: Explorer | null = null;
  /** The world (a separate game, with its own save) being played. */
  def: WorldDef;
  readonly api: G;

  data!: SceneData;
  player!: Ent;
  time = 0;
  /** True while a dialogue or transition owns the game. */
  busy = false;
  net: Net | null = null;
  private facing: [number, number] = [0, 1];
  private occ = new Map<number, Ent>();
  private bg = new THREE.Color(0x8fd8ff);
  private bgGoal = new THREE.Color(0x8fd8ff);
  private bg2 = new THREE.Color(0x8fd8ff);
  private bg2Goal = new THREE.Color(0x8fd8ff);
  private tint = new THREE.Color(1, 1, 1);
  private rips: THREE.Vector4[] = Array.from({ length: 6 }, () => new THREE.Vector4());
  private ripNext = 0;
  private lastSpawn = 'start';
  private saveTimer = 0;
  private hurtCooldown = 0;
  private remotes = new Map<string, Ent>();
  private last = 0;
  private running = false;
  /** Radius of the live window of columns around the player. */
  private readonly RW0 = matchMedia('(pointer: coarse)').matches ? 25 : 33;
  private get RW() {
    return this.RW0 + (this.data?.far ?? 0);
  }
  private win = { cx: 0, cy: 0 };
  private genCache = new Map<number, GenCell>();
  private genEnts = new Map<number, Ent>();
  private lifts: { x: number; y: number; t: Tile }[] = [];
  private pet: Ent | null = null;
  private thinkAt = -99;
  onSave: ((s: Save) => void) | null = null;

  constructor(
    readonly canvas: HTMLCanvasElement,
    public save: Save,
    public settings: Settings,
    readonly ui: UI,
  ) {
    this.def = worldOf(save.scene);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.lens = new Lens(this.renderer, matchMedia('(pointer: coarse)').matches ? 16 : 30);
    this.input = new Input(canvas);
    this.pieces = new PieceRenderer(this.atlas);
    this.terrain = new TerrainRenderer(matchMedia('(pointer: coarse)').matches ? 1 : 2);
    this.scene.add(this.sky.mesh, this.terrain.group, this.pieces.group);
    this.terrain.uniforms.uRip.value = this.rips;
    this.terrain.uniforms.uGlyphs.value = this.glyphs.texture;
    this.terrain.uniforms.uAtlas.value = this.atlas.texture;
    (this.terrain.uniforms.uCell.value as THREE.Vector2).set(this.atlas.cell / this.atlas.size, this.atlas.cell / this.atlas.height);
    this.terrain.uniforms.uLamps.value = this.lamps;
    this.pieces.uniforms.uLamps.value = this.lamps;
    this.pieces.uniforms.uRip.value = this.rips;
    this.pieces.setStyle(styleById(settings.style));
    setVolume(settings.volume);
    setMusicVolume(settings.music);
    this.api = this.makeApi();
    this.director = new Director(this.stage());
    for (const ev of ['keydown', 'pointerdown'] as const) addEventListener(ev, () => this.director.brief && this.director.skip(), true);
    setLanguages(settings.lang, settings.lang2);
    this.resize();
    addEventListener('resize', () => this.resize());
    this.applyControls();
    this.input.onTap = (x, y) => this.goTo(x, y);
    this.input.on((a) => {
      sfx.unlock();
      if (a === 'rotL') this.rig.step(-1);
      else if (a === 'rotR') this.rig.step(1);
      else if (a === 'home') this.rig.home();
      else if (a === 'power') this.usePower();
      else if (a === 'hint' && !this.busy && !this.ui.blocking()) this.think();
      else if (a === 'interact' && !this.busy && !this.ui.blocking() && performance.now() - this.talkEnded > 250) this.interactFront();
    });
  }

  // ------------------------------------------------------------ lifecycle

  async start() {
    await this.atlas.setPack(this.settings.pack);
    await setUiPack(this.settings.pack);
    const s = this.save;
    await this.loadScene(s.scene, s.x >= 0 ? [s.x, s.y] : 'start');
    setMusicMood(s.scene);
    this.setWave(-2);
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.frame);
    const rolling = this.ui.attract() ? null : this.open(this.lastSpawn, s.steps === 0);
    await this.wave(-2, this.waveMax(), 1.3);
    this.setWave(1e6);
    this.ui.title(this.data.name, this.data.tagline);
    this.ui.hearts(s.hp, s.maxHp);
    this.ui.coins(s.coins);
    await rolling;
    this.enter();
  }
  /** Use this world's own language. The title screen, which belongs to all of them, keeps to English. */
  speak() {
    setTongue(this.ui.attract() ? 'en' : this.def.tongue);
  }
  /** The title screen has gone: introduce the place, then let it speak. */
  async arrive() {
    this.ui.title(this.data.name, this.data.tagline);
    await this.open(this.lastSpawn, this.save.steps === 0);
    this.enter();
  }

  /** Roll this place's opening, if it should have one. */
  private async open(spawn: string, first: boolean) {
    const d = this.data, how = this.settings.openings;
    if (how === 'off' || d.run) return;
    const full = first && how === 'full';
    let film: Film | null;
    const own = !!d.opening;
    if (d.opening) film = d.opening(this.api, spawn, full);
    else if (d.cam?.lock) return;
    else film = opening(this.wayIn(), [...d.id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) >>> 3, full);
    if (!film) return;
    const was = this.busy;
    this.busy = true;
    await this.director.play(film, { light: !own || !full, back: 1 });
    this.busy = was;
  }
  /** A few steps straight ahead, away from the door. */
  private wayIn(): [number, number][] {
    const p = this.player.pos!, d = this.data;
    let best: [number, number][] = [], score = -1;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const way: [number, number][] = [];
      for (let i = 1; i <= 3; i++) {
        const x = p.x + dx * i, y = p.y + dy * i;
        if (!this.canStand(x, y, this.tile(x - dx, y - dy)!.h) || this.entAt(x, y) || this.trigAt(x, y)) break;
        way.push([x, y]);
      }
      const back = this.entAt(p.x - dx, p.y - dy)?.def?.portal || this.trigAt(p.x - dx, p.y - dy)?.portal ? 3 : 0;
      const s = way.length * 2 + back + (dx * (d.w / 2 - p.x) + dy * (d.h / 2 - p.y) > 0 ? 1 : 0);
      if (way.length && s > score) { score = s; best = way; }
    }
    return best;
  }

  /** Let the scene greet you (once the title screen, if there is one, is out of the way). */
  enter() {
    if (this.data.onEnter && !this.ui.attract()) this.runScript((g) => this.data.onEnter!(g));
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.rig.resize(w, h);
    const px = this.renderer.getPixelRatio();
    this.terrain.uniforms.uResY.value = this.pieces.uniforms.uResY.value = h * px;
    this.sky.uniforms.uRes.value.set(w * px, h * px);
  }

  async applySettings(patch: Partial<Settings>) {
    Object.assign(this.settings, patch);
    storeSettings(this.settings);
    if (patch.style) this.pieces.setStyle(styleById(this.settings.style));
    this.applyControls();
    if (patch.lang || patch.lang2) setLanguages(this.settings.lang, this.settings.lang2);
    if (patch.volume !== undefined) setVolume(this.settings.volume);
    if (patch.music !== undefined) setMusicVolume(this.settings.music);
    if (patch.pack) {
      await this.atlas.setPack(this.settings.pack);
      await setUiPack(this.settings.pack);
    }
  }

  private applyControls() {
    const s = this.settings;
    this.input.zones = s.zones;
    this.input.steer = s.steer;
  }

  // ------------------------------------------------------------ scene

  private inb(x: number, y: number) {
    const d = this.data;
    return !d.infinite && x >= 0 && y >= 0 && x < d.w && y < d.h;
  }
  tile(x: number, y: number): Tile | null {
    const d = this.data;
    if (this.inb(x, y)) return d.tiles[y * d.w + x];
    return this.genAt(x, y)?.tile ?? null;
  }
  private genAt(x: number, y: number): GenCell | null {
    const gen = this.data.gen;
    if (!gen) return null;
    const k = this.idx(x, y);
    let c = this.genCache.get(k);
    if (!c) {
      c = gen(x, y);
      if (c.tile && !this.data.infinite && !(this.data.wild && this.outside(x, y) <= this.data.wild + 1)) c.tile.walk = false;
      if (c.ent) (c.ent as any).gen = true;
      if (this.genCache.size > 80000) this.genCache.clear();
      this.genCache.set(k, c);
    }
    return c;
  }
  /** How far past the edge of the map this is. */
  private outside(x: number, y: number) {
    const d = this.data;
    return Math.max(0, -x, -y, x - d.w + 1, y - d.h + 1);
  }
  private idx(x: number, y: number) {
    return (y + 1048576) * 2097152 + (x + 1048576);
  }
  private trigAt(x: number, y: number) {
    return this.inb(x, y) ? this.data.triggers[y * this.data.w + x] : undefined;
  }

  /** Lay columns (and the endless surround's inhabitants) in a disc around a point. */
  private rebuildWindow(cx: number, cy: number) {
    const R = this.RW, R2 = R * R;
    this.win = { cx, cy };
    const gen = !!this.data.gen;
    const cols: ColumnData[] = [];
    for (let y = cy - R; y <= cy + R; y++) {
      for (let x = cx - R; x <= cx + R; x++) {
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > R2) continue;
        const t = this.tile(x, y);
        if (t?.post) cols.push({ x, z: y, h: t.post.base, color: t.post.color, surf: t.post.surf ?? Surf.Ground, glyph: t.glyph && this.writing(t.glyph), inside: this.within(t) }, { x, z: y, h: t.h, color: t.color, surf: t.surf, width: t.post.width });
        else if (t) cols.push({ x, z: y, h: t.h, color: t.color, surf: t.surf, glyph: t.glyph && this.writing(t.glyph), inside: this.within(t) });
        if (gen && !this.inb(x, y)) {
          const k = this.idx(x, y);
          if (this.genEnts.has(k)) continue;
          const def = this.genAt(x, y)?.ent;
          if (def && this.shouldExist(def) && (def.ghost || !this.occ.has(k))) this.genEnts.set(k, this.spawnDef(def, false));
        }
      }
    }
    for (const [k, e] of this.genEnts) {
      const d = e.def!;
      if ((d.x - cx) * (d.x - cx) + (d.y - cy) * (d.y - cy) <= R2) continue;
      if (e.solid && this.occ.get(this.idx(e.pos!.x, e.pos!.y)) === e) this.occ.delete(this.idx(e.pos!.x, e.pos!.y));
      this.world.remove(e as any);
      this.genEnts.delete(k);
    }
    this.world.touch();
    this.terrain.front = [Math.sin(this.rig.goalYaw), Math.cos(this.rig.goalYaw)];
    this.terrain.setColumns(cols);
  }

  private writing(g: NonNullable<Tile['glyph']>): ColumnData['glyph'] {
    return { top: g.top ? this.glyphs.run([g.top]) : undefined, side: g.side ? [this.glyphs.run(g.side), g.side.length] : undefined, read: g.read, glow: g.paint ? -Math.max(0.02, g.glow ?? 0.02) : g.glow ?? 0.5 };
  }

  private within(t: Tile): ColumnData['inside'] {
    const i = t.inside;
    if (!i || (i.until && this.save.flags[i.until])) return undefined;
    const [u, v] = this.atlas.rect(i.e) as number[];
    if (i.face) return { uv: [u, v], size: i.size / 0.7, at: [i.x, i.h, i.y], stir: -({ south: 1, east: 2, top: 3 }[i.face] + Math.min(1, i.glow ?? 0) * 0.79) };
    // `size` means what it does for a piece, which stands a little short of filling its cell
    return { uv: [u, v], size: i.size * PIECE_SCALE, at: [i.x, i.h, i.y], stir: i.stir ?? 0 };
  }
  /** Things inside the ground that the story can let out. */
  private held: string[] = [];
  private heldNow = '';
  private checkHeld() {
    const now = this.held.filter((f) => this.save.flags[f]).join();
    if (now === this.heldNow) return false;
    this.heldNow = now;
    return true;
  }

  private stale = false;

  /** Move flag-driven columns (bridges, stairs) to where the story says they are. */
  private applyLifts(animate: boolean) {
    let moved = false;
    for (const L of this.lifts) {
      const t = L.t, lf = t.lift!;
      const base = liftBase.get(t)!;
      const up = !!this.save.flags[lf.flag];
      const goal: Base = up ? { h: lf.h, color: lf.color ?? base.color, walk: lf.walk ?? base.walk, surf: lf.surf ?? base.surf } : base;
      if (t.h === goal.h && t.walk === goal.walk && t.color === goal.color) continue;
      const from = t.h;
      t.walk = goal.walk;
      t.color = goal.color;
      t.surf = goal.surf;
      if (!animate) {
        t.h = goal.h;
        continue;
      }
      moved = true;
      const delay = 0.04 * (Math.abs(L.x - this.player.pos!.x) + Math.abs(L.y - this.player.pos!.y));
      this.tweens.push({
        t0: this.time + delay,
        dur: 0.55,
        fn: (k) => {
          if (k < 0) return;
          t.h = from + (goal.h - from) * easeOutBack(k);
          if (k >= 1) t.h = goal.h;
          this.terrain.patch(L.x, L.y, t.h, goal.color, goal.surf);
        },
        res: () => {},
      });
    }
    if (moved) {
      sfx.rise();
      this.rig.shake(0.08);
    }
  }

  /** Pressure plates: a flag that is true while something stands on the tile (or forever, if latched). */
  private updatePlates() {
    const d = this.data;
    let changed = false;
    for (const k in d.triggers) {
      const tr = d.triggers[k];
      if (!tr.plate) continue;
      const x = Number(k) % d.w, y = Math.floor(Number(k) / d.w);
      const on = this.occ.has(this.idx(x, y));
      const cur = !!this.save.flags[tr.plate];
      if (on && !cur) {
        this.save.flags[tr.plate] = true;
        changed = true;
        this.terrain.hold(x, y, 0.12);
        sfx.select();
      } else if (!on && cur && !tr.latch) {
        delete this.save.flags[tr.plate];
        changed = true;
        this.terrain.hold(x, y, 0);
      }
    }
    if (changed) this.refresh();
  }
  entAt(x: number, y: number): Ent | undefined {
    return this.occ.get(this.idx(x, y));
  }

  private async loadScene(id: string, at: string | [number, number]) {
    const data = getScene(id);
    this.data = data;
    this.world.clear();
    this.occ.clear();
    this.remotes.clear();
    this.atlas.reset();
    this.genCache.clear();
    this.genEnts.clear();
    this.pet = null;
    this.tweens = this.tweens.filter((t) => t.keep);
    if (worldOf(id) !== this.def) this.def = worldOf(id);
    this.speak();
    this.lifts = [];
    for (let y = 0; y < data.h; y++) {
      for (let x = 0; x < data.w; x++) {
        const t = data.tiles[y * data.w + x];
        if (!t?.lift) continue;
        if (!liftBase.has(t)) liftBase.set(t, { h: t.h, color: t.color, walk: t.walk, surf: t.surf });
        this.lifts.push({ x, y, t });
      }
    }
    this.applyLifts(false);
    this.glyphs.reset();
    this.map = data.infinite ? null : new Explorer(data.w, data.h, this.save.maps?.[id]);
    this.pieces.useFinishes([this.settings.finish, ...this.data.ents.map((e) => (typeof e.fx === 'string' ? e.fx : undefined))].map(finishIndex), true);
    // everything this scene's ground is or could turn into
    this.terrain.kinds.clear();
    for (let i = 0; i < this.data.tiles.length; i++) {
      const t = this.data.tiles[i];
      if (!t) continue;
      this.terrain.kinds.add(t.surf);
      if (t.lift?.surf !== undefined) this.terrain.kinds.add(t.lift.surf);
      const w = this.data.bloom?.tile(i % this.data.w, Math.floor(i / this.data.w));
      if (w?.surf !== undefined) this.terrain.kinds.add(w.surf);
    }
    this.held = [...new Set(data.tiles.flatMap((t) => (t?.inside?.until ? [t.inside.until] : [])))];
    this.checkHeld();
    this.terrain.keepEmbed = data.tiles.some((t) => t?.inside);
    this.terrain.keepRelief = data.tiles.some((t) => t?.inside?.face);
    this.drones = null;
    this.terrain.keepThrough = this.lifts.some((l) => l.t.lift!.surf === Surf.Veil || l.t.lift!.surf === Surf.Memory);
    this.resetBloom();
    this.rig.held = null;
    this.raft = null;
    this.zone = null;
    this.terrain.uniforms.uAmbient.value = data.ambient;
    this.particles.length = 0;
    this.later.length = 0;
    for (const r of this.rips) r.set(0, 0, 0, 0);
    this.applyLook(true);
    this.glowers = data.ents.filter((e) => e.glow);

    for (const def of data.ents) if (this.shouldExist(def)) this.spawnDef(def, false);

    let pos: [number, number];
    if (typeof at === 'string') {
      pos = data.spawns[at] ?? data.spawns.start;
      this.lastSpawn = data.spawns[at] ? at : 'start';
    } else {
      const t = this.tile(at[0], at[1]);
      pos = t && t.walk && !this.entAt(at[0], at[1]) ? at : data.spawns.start;
    }
    this.player = this.world.spawn({
      key: 'player',
      player: true,
      solid: true,
      pos: { x: pos[0], y: pos[1] },
      glyph: { e: this.save.avatar, size: 1 },
      vis: this.newVis(pos[0], pos[1]),
    });
    this.occ.set(this.idx(pos[0], pos[1]), this.player);
    this.save.scene = id;
    this.save.x = pos[0];
    this.save.y = pos[1];

    this.noteWhereabouts(pos[0], pos[1], false);
    this.rebuildWindow(pos[0], pos[1]);
    if (this.save.pet) this.spawnPet();
    this.updatePlates();
    this.rig.goal.set(pos[0], this.tile(pos[0], pos[1])?.h ?? 0, pos[1]);
    if (data.skyAt) this.setSky(data.skyAt(pos[0], pos[1]));
    this.frameScene();
    Object.assign(this.rig.auto, { yaw: 0, fov: 0, blur: 0 });
    this.rig.snap();
    this.setOrigin(pos[0], pos[1]);

    // warm the atlas so nothing pops in mid-rise
    for (const e of this.world.with('glyph')) this.atlas.rect(e.glyph.e);
    for (const m of ['💬', '❗', '✨', '❓', '💤', '🔒', '📀', '💭']) this.atlas.rect(m);
    await this.atlas.whenIdle(2500);
    this.net?.sendState(id, pos[0], pos[1], this.save.avatar, this.save.name);
    this.queueSave();
  }

  private newVis(x: number, y: number): Components['vis'] {
    return { x, y: this.tile(x, y)?.h ?? 0, z: y, squash: 1, lean: 0, flash: 0, alpha: 1, yOff: 0, phase: Math.random() * 6.28, scale: 1, yaw: 0, flip: 0 };
  }

  private shouldExist(def: EntDef): boolean {
    if (this.save.taken[`${this.data.id}/${def.key}`]) return false;
    if (def.bloom && !this.bloomed.has(this.idx(def.x, def.y))) return false;
    return !def.when || def.when(this.api);
  }

  private spawnDef(def: EntDef, pop: boolean): Ent {
    const e = this.world.spawn({
      key: def.key!,
      def,
      pos: { x: def.x, y: def.y },
      // walk-over decorations read better a touch larger (but still clearly smaller than things you can use)
      glyph: { e: def.look ? def.look(this.api) : def.e, size: def.ghost && !def.off && !def.flat && !def.track && !def.orbit && (def.size ?? 1) < 0.72 ? Math.min(0.78, (def.size ?? 1) * 1.32) : def.size ?? 1 },
      vis: this.newVis(def.x, def.y),
    });
    if (!def.ghost) {
      e.solid = true;
      this.occ.set(this.idx(def.x, def.y), e);
    }
    if (def.track) e.clock = 0;
    if (def.wander) e.wander = { r: def.wander, hx: def.x, hy: def.y, next: this.time + 1 + Math.random() * 3 };
    if (pop) e.pop = { t: 0 };
    this.world.touch();
    return e;
  }

  setAvatar(e: string) {
    this.save.avatar = e;
    if (this.player) {
      this.player.glyph!.e = e;
      this.player.pop = { t: 0 };
      this.world.touch();
    }
    this.queueSave();
  }

  /** Reconcile live entities with scene definitions after story flags change. */
  refresh() {
    this.stale = false;
    const live = new Map<string, Ent>();
    for (const e of this.world.with('def', 'key')) live.set(e.key, e);
    for (const def of this.data.ents) {
      const e = live.get(def.key!);
      const want = this.shouldExist(def);
      if (want && !e) {
        if (!def.ghost && this.entAt(def.x, def.y)) continue; // something is standing there; try again next refresh
        this.spawnDef(def, true);
      } else if (!want && e && !e.vanish) {
        this.despawn(e);
      } else if (want && e && def.look) {
        const look = def.look(this.api);
        if (look !== e.glyph!.e) {
          e.glyph!.e = look;
          e.pop = { t: 0 };
          e.vis!.flash = 1;
          this.world.touch();
        }
      }
    }
    for (const [k, e] of this.genEnts) {
      const def = e.def!;
      if (!this.shouldExist(def)) {
        this.genEnts.delete(k);
        if (!e.vanish) this.despawn(e);
      } else if (def.look) {
        const look = def.look(this.api);
        if (look !== e.glyph!.e) {
          e.glyph!.e = look;
          e.pop = { t: 0 };
          this.world.touch();
        }
      }
    }
    this.applyLifts(true);
    if (this.checkHeld()) this.rebuildWindow(this.win.cx, this.win.cy);
    this.applyLook(false);
    this.ui.power();
  }

  private despawn(e: Ent) {
    if (e.def && (e.def as any).gen) {
      const k = this.idx(e.def.x, e.def.y);
      if (this.genEnts.get(k) === e) this.genEnts.delete(k);
    }
    if (e.solid && this.occ.get(this.idx(e.pos!.x, e.pos!.y)) === e) this.occ.delete(this.idx(e.pos!.x, e.pos!.y));
    delete e.solid;
    delete e.wander;
    e.vanish = { t: 0 };
    this.world.touch();
  }

  // ------------------------------------------------------------ transitions

  private setOrigin(x: number, z: number) {
    (this.terrain.uniforms.uOrigin.value as THREE.Vector2).set(x, z);
    (this.pieces.uniforms.uOrigin.value as THREE.Vector2).set(x, z);
  }
  private setWave(v: number) {
    this.terrain.uniforms.uWave.value = v;
    this.pieces.uniforms.uWave.value = v;
  }
  private waveMax() {
    return this.RW + 8;
  }
  private tweens: { t0: number; dur: number; fn: (k: number) => void; res: () => void; keep?: boolean }[] = [];
  private wave(from: number, to: number, dur: number): Promise<void> {
    return new Promise((res) => {
      this.tweens.push({
        t0: this.time,
        dur,
        keep: true,
        fn: (k) => this.setWave(from + (to - from) * (from < to ? 1 - Math.pow(1 - k, 2.2) : k * k)),
        res,
      });
    });
  }

  /** Step the simulation by hand (tests, screenshots, hidden tabs). */
  advance(seconds: number) {
    const n = Math.round(seconds * 60);
    for (let i = 0; i < n; i++) {
      this.time += 1 / 60;
      this.update(1 / 60);
    }
    this.lens.render(this.scene, this.rig.camera, this.rig.reach, this.rig.blur);
  }

  /** The board retracts toward the player, a new one rises around them. */
  async travel(to: string, spawn: string | [number, number], quiet = false) {
    if (this.busy && this.traveling) return;
    this.traveling = true;
    this.busy = true;
    this.ui.prompt(null);
    sfx.portal();
    const p = this.player.pos!;
    this.setOrigin(p.x, p.y);
    await this.wave(this.waveMax(), -2, 0.75);
    const first = !this.been(to);
    await this.loadScene(to, spawn);
    setMusicMood(to);
    this.setWave(-2);
    sfx.rise();
    const rolling = quiet || this.ui.attract() ? null : this.open(this.lastSpawn, first);
    await this.wave(-2, this.waveMax(), 1.15);
    this.setWave(1e6);
    this.ui.title(this.data.name, this.data.tagline);
    await rolling;
    this.busy = false;
    this.traveling = false;
    this.enter();
  }
  traveling = false;

  /** Jump to somewhere you have already stood (tapped on the map). */
  hop(x: number, y: number): boolean {
    const t = this.tile(x, y);
    if (this.busy || this.traveling || !this.map?.hasTrod(x, y) || !t?.walk || this.data.run) return false;
    this.travel(this.data.id, [x, y], true);
    return true;
  }
  /** Has the player been to this scene? (Saves from before there were maps are read from what they picked up.) */
  been(scene: string) {
    const s = this.save;
    return s.scene === scene || !!s.maps?.[scene] || Object.keys(s.taken).some((k) => k.startsWith(scene + '/'));
  }

  /** Every scene visited, in any world. */
  beenAnywhere(): string[] {
    const out: string[] = [];
    for (const w of WORLDS) {
      const s = w.id === this.def.id ? this.save : loadLocalSave(w.id);
      if (s) for (const id of w.scenes) if (s.scene === id || s.maps?.[id] || Object.keys(s.taken).some((k) => k.startsWith(id + '/'))) out.push(id);
    }
    return out;
  }
  /** Doors you have seen here, and people you have stood near: what the map may show. */
  markers(): { e: string; x: number; y: number; door: boolean }[] {
    const out = [];
    for (const e of this.world.with('def', 'pos', 'glyph')) {
      const d = e.def, { x, y } = e.pos;
      const door = !!d.portal || !!d.landmark;
      if (!(door || (d.talk && d.name)) || e.vanish) continue;
      if (this.map ? (door ? this.map.hasSeen(x, y) : this.map.nearestTrod(x, y, 4, () => true)) : Math.hypot(x - this.player.pos!.x, y - this.player.pos!.y) < 24) out.push({ e: e.glyph.e, x, y, door });
    }
    return out;
  }
  /** Something on the Workshop's bench has changed. */
  rebench() {
    if (this.data.id !== 'workshop') return;
    dressBench(this.data);
    for (const e of [...this.world.with('def')]) if (e.def.key === 'bench') { this.occ.delete(this.idx(e.pos!.x, e.pos!.y)); this.world.remove(e); }
    const def = this.data.ents.find((e) => e.key === 'bench');
    if (def) this.spawnDef(def, true);
    const p = this.player.pos!;
    this.rebuildWindow(p.x, p.y);
    if (def) this.api.ripple(def.x, def.y, 0.18);
  }

  /** Use the thing you carry. */
  usePower() {
    const p = TALES[this.def.id]?.power;
    if (!p || this.busy || this.ui.blocking() || this.traveling || this.player.motion || !p.have(this.api)) return;
    if (p.flag) {
      if (!this.safeToFlip(p.flag)) {
        sfx.bump();
        this.ui.toast(p.unsafe ?? 'Not here.', p.icon);
        return;
      }
      this.api.set(p.flag, !this.api.flag(p.flag));
    }
    p.use(this.api);
    this.player.pop = { t: 0.4 };
    this.refresh();
    this.queueSave();
  }
  /**
   * Would changing this flag leave the player standing on nothing? Bridges that
   * exist only by lantern-light must not be switched off underfoot.
   */
  safeToFlip(flag: string): boolean {
    const p = this.player.pos!, t = this.tile(p.x, p.y);
    if (!t?.lift || t.lift.flag !== flag) return true;
    const on = !!this.save.flags[flag];
    const base = liftBase.get(t)!;
    return on ? base.walk : t.lift.walk ?? base.walk;
  }

  /** Step out of this world and into another one. Each keeps its own save; only the avatar comes along. */
  async enterWorld(id: string) {
    if (id === this.def.id || this.traveling) return;
    const p = this.player.pos!;
    this.save.x = p.x;
    this.save.y = p.y;
    this.flushSave();
    const avatar = this.save.avatar;
    this.def = worldById(id);
    this.save = loadLocalSave(id) ?? newSave(avatar, this.save.name, id);
    this.save.avatar = avatar;
    this.ui.worldChanged(this.def, this.save);
    const s = this.save;
    await this.travel(s.scene, s.x >= 0 ? [s.x, s.y] : 'start');
    this.flushSave();
  }

  /** Begin the current world again. Other worlds are left alone. */
  async restart() {
    if (this.traveling) return;
    this.save = newSave(this.save.avatar, this.save.name, this.def.id);
    this.ui.worldChanged(this.def, this.save);
    this.ui.hearts(this.save.hp, this.save.maxHp);
    this.ui.coins(0);
    await this.travel(this.save.scene, 'start');
    this.flushSave();
  }

  // ------------------------------------------------------------ light

  private lamps = Array.from({ length: 8 }, () => new THREE.Vector4());
  private glowers: EntDef[] = [];
  private look_: Look = {};
  private dark = 0;
  private lampR = 6;
  /** Read the scene's light, which may have changed with the story. */
  private applyLook(now: boolean) {
    const d = this.data;
    const L = (this.look_ = typeof d.look === 'function' ? d.look(this.api) : d.look ?? {});
    if (!d.skyAt || now) this.setSky(L.sky ?? d.sky ?? [d.bg, d.bg]);
    this.tint.setHex(L.tint ?? d.tint ?? 0xffffff);
    this.ui.vignette(L.vignette ?? d.vignette);
    const u = this.sky.uniforms;
    if (L.disc) {
      u.uDisc.value.set(L.disc[0] * Math.PI * 2, L.disc[1], L.disc[2], u.uDisc.value.w);
      u.uDiscCol.value.setHex(L.disc[4] ?? 0xfff2cf);
    }
    for (const t of [this.terrain.uniforms, this.pieces.uniforms]) (t.uLampCol.value as THREE.Color).setHex(L.lampColor ?? 0xffc078);
    if (now) {
      this.dark = L.dark ?? 0;
      this.lampR = L.lamp ?? 6;
      u.uStars.value = L.stars ?? d.stars ?? 0;
      u.uAurora.value = L.aurora ?? 0;
      u.uDisc.value.w = L.disc?.[3] ?? 0;
    }
  }
  private syncLight(dt: number) {
    const L = this.look_, k = 1 - Math.exp(-2.4 * dt), u = this.sky.uniforms, v = this.player.vis!;
    this.dark += ((L.dark ?? 0) - this.dark) * k;
    this.lampR += ((L.lamp ?? 6) - this.lampR) * k;
    u.uStars.value += ((L.stars ?? this.data.stars ?? 0) - u.uStars.value) * k;
    u.uAurora.value += ((L.aurora ?? 0) - u.uAurora.value) * k;
    u.uDisc.value.w += ((L.disc?.[3] ?? 0) - u.uDisc.value.w) * k;
    this.terrain.uniforms.uDark.value = this.pieces.uniforms.uDark.value = this.dark;
    (this.terrain.uniforms.uPlayer.value as THREE.Vector3).set(v.x, v.y, v.z);
    this.terrain.uniforms.uCamYaw.value = this.rig.yaw;
    if (this.dark < 0.01) return;
    const t = this.time, flick = 1 + Math.sin(t * 7.3) * 0.02 + Math.sin(t * 3.1) * 0.025;
    this.lamps[0].set(v.x, v.z, Math.max(0.1, this.lampR * flick), this.lampR > 0.2 ? 1 : 0);
    const near = this.glowers
      .filter((g) => this.shouldExist(g))
      .map((g) => ({ g, d: Math.hypot(g.x + (g.off?.[0] ?? 0) - v.x, g.y + (g.off?.[2] ?? 0) - v.z) }))
      .filter((n) => n.d < 26)
      .sort((a, b) => a.d - b.d);
    for (let i = 0; i < 7; i++) {
      const n = near[i];
      // the furthest lamp in use fades with the next one out, so none of them switches on with a jolt
      const edge = near[7] ? Math.min(1, (near[7].d - (n?.d ?? 0)) / 3) : 1;
      if (!n) this.lamps[i + 1].set(0, 0, 1, 0);
      else this.lamps[i + 1].set(n.g.x + (n.g.off?.[0] ?? 0), n.g.y + (n.g.off?.[2] ?? 0), n.g.glow! * (1 + Math.sin(t * 2.2 + i * 1.7 + n.g.x) * 0.035), 0.9 * edge * Math.min(1, (26 - n.d) / 6));
    }
  }

  // ------------------------------------------------------------ remembering where you have been

  private bloomed = new Set<number>();
  private bloomWas = new Map<Tile, { h: number; color: number; surf: Surf }>();
  private bloomEnts = new Map<number, EntDef[]>();
  private resetBloom() {
    for (const [t, was] of this.bloomWas) Object.assign(t, was);
    this.bloomWas.clear();
    this.bloomed.clear();
    this.bloomEnts.clear();
    const b = this.data.bloom, m = this.map;
    if (!b || !m) return;
    for (const e of this.data.ents) if (e.bloom) this.bloomEnts.set(this.idx(e.x, e.y), [...(this.bloomEnts.get(this.idx(e.x, e.y)) ?? []), e]);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.hasTrod(x, y)) this.wake(x, y, false);
  }
  /** Ground remembers being walked on: colour spreads outward from each step. */
  private wake(cx: number, cy: number, live: boolean) {
    const b = this.data.bloom!;
    const R = Math.ceil(b.r);
    for (let j = -R; j <= R; j++) {
      for (let i = -R; i <= R; i++) {
        const d = Math.hypot(i, j), x = cx + i, y = cy + j, k = this.idx(x, y);
        if (d > b.r || this.bloomed.has(k)) continue;
        const t = this.tile(x, y);
        if (!t) continue;
        this.bloomed.add(k);
        const to = b.tile(x, y);
        const go = () => {
          if (to) {
            if (!this.bloomWas.has(t)) this.bloomWas.set(t, { h: t.h, color: t.color, surf: t.surf });
            Object.assign(t, to);
            if (live) this.terrain.patch(x, y, t.h, t.color, t.surf);
          }
          if (!live) return;
          this.terrain.press(x, y, -0.05);
          for (const e of this.bloomEnts.get(k) ?? []) if (this.shouldExist(e) && (e.ghost || !this.entAt(x, y))) this.spawnDef(e, true);
          this.bloomEnts.delete(k);
        };
        if (live) this.api.after(d * 0.09 + Math.random() * 0.05, go);
        else go();
      }
    }
  }
  private noteWhereabouts(x: number, y: number, live: boolean) {
    const m = this.map;
    if (!m) return;
    m.mark(x, y, 6, (i, j) => {
      const s = this.tile(i, j)?.surf;
      return s === Surf.Veil || s === Surf.Memory;
    });
    if (this.data.bloom) this.wake(x, y, live);
  }

  // ------------------------------------------------------------ the camera as narrator

  /** What the director may ask of the game. */
  private stage(): Stage {
    const find = (a: Anchor): [number, number, number] => {
      if (typeof a !== 'string') return [a[0], a[1], (this.tile(Math.round(a[0]), Math.round(a[1]))?.h ?? 0) + (a[2] ?? 0)];
      const v = (a === 'player' ? this.player : this.who(a) ?? this.player).vis!;
      return [v.x, v.z, v.y];
    };
    return {
      rig: this.rig,
      api: this.api,
      find,
      walk: (b, hurry) => this.lead(b, hurry),
      ui: { cinema: (on, skip) => this.ui.cinema(on, skip), caption: (t, s) => this.ui.caption(t, s), fade: (to, s, c) => this.ui.fade(to, s, c), hush: () => this.ui.hush(), unhush: () => this.ui.talkOver() },
    };
  }
  private who(key: string): Ent | undefined {
    for (const e of this.world.with('def', 'key')) if (e.key === key) return e as Ent;
  }
  /** Something the player is riding. */
  private raft: Ent | null = null;
  /** Walk somebody along a path, tile by tile, whatever the player is pressing. */
  private async lead(b: Parameters<Stage['walk']>[0], hurry: () => boolean) {
    const e = b.who ? this.who(b.who) : this.player;
    if (!e || !b.walk.length) return;
    this.raft = b.with ? this.who(b.with) ?? null : null;
    const steps: [number, number][] = [];
    let [x, y] = [e.pos!.x, e.pos!.y];
    for (const [tx, ty] of b.walk) while (x !== tx || y !== ty) {
      // corners are taken evenly, so a slanting path looks like one
      if (Math.abs(tx - x) >= Math.abs(ty - y)) x += Math.sign(tx - x);
      else y += Math.sign(ty - y);
      steps.push([x, y]);
    }
    let last = false;
    for (const [nx, ny] of steps) {
      if (hurry()) { last = true; break; }
      const t = this.tile(nx, ny);
      if (!t || (!b.over && (!t.walk || this.entAt(nx, ny)))) break;
      if (e === this.player) this.facing = [Math.sign(nx - e.pos!.x), Math.sign(ny - e.pos!.y)];
      await new Promise<void>((done) => {
        this.startMove(e, nx, ny, b.pace ?? 0.2, b.style ?? (b.with ? 'ride' : 'skip'));
        e.motion!.done = done;
      });
    }
    if (last) {
      const [nx, ny] = steps[steps.length - 1];
      if (e === this.player) this.api.warp(nx, ny);
      else this.put(e, nx, ny);
    }
    if (this.raft) this.put(this.raft, e.pos!.x, e.pos!.y);
    this.raft = null;
  }
  private put(e: Ent, x: number, y: number) {
    if (this.occ.get(this.idx(e.pos!.x, e.pos!.y)) === e) this.occ.delete(this.idx(e.pos!.x, e.pos!.y));
    delete e.motion;
    Object.assign(e.pos!, { x, y });
    Object.assign(e.vis!, { x, z: y, y: this.tile(x, y)?.h ?? 0 });
    if (e.solid) this.occ.set(this.idx(x, y), e);
    this.world.touch();
  }
  /** Some places are meant to be seen from one side. */
  private frameScene() {
    const c = this.data.cam;
    if (c?.yaw !== undefined) this.rig.face(c.yaw);
    else if (this.wasFramed) this.rig.home();
    this.wasFramed = c?.yaw !== undefined;
  }
  private wasFramed = false;

  /** Carried along: the ground moves you forward, you choose the line. */
  private runT = 0;
  private runLat = 0;
  private runStep(dt: number) {
    const R = this.data.run!, pl = this.player, p = pl.pos!;
    this.runT += dt;
    const m = this.input.move();
    let lat = this.runLat;
    this.runLat = 0;
    if (m && Math.abs(m.dir[0]) > 0.45) lat = this.rig.gridDir(Math.sign(m.dir[0]), 0)[0];
    const h = this.tile(p.x, p.y)!.h;
    const b = this.slideBias;
    const ways: [number, number][] = lat ? [[lat, 1], [0, 1], [-lat, 1], [lat, 0]] : [[0, 1], [b, 1], [-b, 1], [b, 0], [-b, 0]];
    for (const [i, [dx, dy]] of ways.entries()) {
      const nx = p.x + dx, ny = p.y + dy, t = this.tile(nx, ny);
      const e = this.entAt(nx, ny);
      if (!t?.walk || Math.abs(t.h - h) > 1.4) continue;
      if (e && this.loose(e)) this.interact(e);
      else if (e) {
        if (i === 0) {
          this.poke(e);
          this.rig.shake(0.12);
          this.runT = Math.max(0, this.runT - 3);
        }
        continue;
      }
      if (dx) this.slideBias = dx;
      const quick = Math.min(1, this.runT / 14);
      this.facing = [0, 1];
      this.terrain.press(p.x, p.y, 0.08);
      this.startMove(pl, nx, ny, R.pace * (1.25 - quick * 0.45), h - t.h > 0.5 ? 'leap' : 'run');
      this.pace = 0.6 + quick * 0.4;
      this.save.steps++;
      sfx.sink();
      return;
    }
    pl.shake = { t: 0, amp: 0.15 };
    this.inputLock = 0.25;
  }

  private setSky([top, bottom]: [number, number]) {
    this.bgGoal.setHex(top);
    this.bg2Goal.setHex(bottom);
  }

  // ------------------------------------------------------------ rules

  private canStand(x: number, y: number, fromH: number): boolean {
    const t = this.tile(x, y);
    return !!t && t.walk && Math.abs(t.h - fromH) <= MAX_STEP;
  }

  private startMove(e: Ent, nx: number, ny: number, dur: number, style?: MoveStyle) {
    const p = e.pos!;
    const fh = this.tile(p.x, p.y)!.h, th = this.tile(nx, ny)!.h;
    if (this.occ.get(this.idx(p.x, p.y)) === e) this.occ.delete(this.idx(p.x, p.y));
    e.motion = { fx: p.x, fy: p.y, fh, tx: nx, ty: ny, th, t: e === this.player ? this.carry / dur : 0, dur, swapped: false, style };
    if (e === this.player) this.carry = 0;
    p.x = nx;
    p.y = ny;
    this.occ.set(this.idx(nx, ny), e);
    this.world.touch();
  }

  /**
   * Try to move the player one tile. `run` (0..1) sets the pace; `flowing`
   * means the player is holding a direction, in which case a lone
   * obstacle is stepped around instead of bumped into. Returns true if they moved.
   */
  private playerStep(dx: number, dy: number, run = 0, flowing = false): boolean {
    const pl = this.player;
    const p = pl.pos!;
    this.facing = [dx, dy];
    const nx = p.x + dx, ny = p.y + dy;
    const here = this.tile(p.x, p.y)!;
    let other = this.entAt(nx, ny);
    if (other?.def?.push && !other.motion) {
      const ox = nx + dx, oy = ny + dy;
      const ot = this.tile(nx, ny)!;
      if (!this.entAt(ox, oy) && this.canStand(ox, oy, ot.h) && this.canStand(nx, ny, here.h)) {
        this.startMove(other, ox, oy, 0.15, 'slide');
        sfx.bump();
        other = undefined;
      }
    }
    if (other) {
      const d = other.def;
      const inert = !d || !(d.talk || d.item || d.portal || d.coin || d.push || d.hurt);
      if (inert && flowing && this.sidestep(dx, dy, run)) {
        if (d?.poke) this.poke(other);
        return true;
      }
      // things on a ledge above (or in a pit below) are out of reach: find the way round
      if (Math.abs((this.tile(nx, ny)?.h ?? 0) - here.h) > 1.1 && !d?.portal && !d?.tall) {
        pl.shake = { t: 0, amp: 0.12 };
        this.inputLock = 0.14;
        return false;
      }
      this.interact(other);
      return false;
    }
    if (!this.canStand(nx, ny, here.h)) {
      if (flowing && this.sidestep(dx, dy, run)) return true;
      // nudge against the edge: a little lean so the refusal is felt
      pl.shake = { t: 0, amp: 0.12 };
      this.inputLock = 0.14;
      return false;
    }
    this.stepTo(nx, ny, run, flowing);
    return true;
  }

  private slideBias = 1;
  /** Blocked dead ahead, but the tile beside it leads past: take that one. */
  private sidestep(dx: number, dy: number, run: number): boolean {
    const p = this.player.pos!;
    const h = this.tile(p.x, p.y)!.h;
    const b = this.slideBias;
    const sides: [number, number][] = dx !== 0 ? [[0, b], [0, -b]] : [[b, 0], [-b, 0]];
    for (const [sx, sy] of sides) {
      const ax = p.x + sx, ay = p.y + sy;
      if (this.entAt(ax, ay) || !this.canStand(ax, ay, h) || this.trigAt(ax, ay)?.portal) continue;
      const ah = this.tile(ax, ay)!.h;
      if (this.entAt(ax + dx, ay + dy) || !this.canStand(ax + dx, ay + dy, ah)) continue;
      this.slideBias = sx + sy;
      this.stepTo(ax, ay, run, true);
      return true;
    }
    return false;
  }

  private lastFlourish: MoveStyle = 'skip';
  private pickStyle(run: number, dh: number, flowing: boolean): MoveStyle {
    const mode = this.settings.move;
    if (mode === 'lively' && (flowing || run > 0.3)) return 'run';
    if (mode === 'tunnel') return 'dive';
    if (mode === 'hop') return 'hop';
    // lively: a quick skip nearly every time, and now and then something silly
    const odds = dh < -0.3 ? 0.3 : 0.11;
    if (Math.random() > odds) return dh > 0.3 ? 'hop' : 'skip';
    const pool: MoveStyle[] = dh < -0.3 ? ['flip', 'twirl', 'leap'] : ['twirl', 'cartwheel', 'flip', 'leap', 'dive'];
    let pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick === this.lastFlourish) pick = pool[(pool.indexOf(pick) + 1) % pool.length];
    this.lastFlourish = pick;
    return pick;
  }

  private stepTo(nx: number, ny: number, run: number, flowing = false) {
    const pl = this.player;
    const p = pl.pos!;
    const ox = p.x, oy = p.y;
    const style = this.pickStyle(run, (this.tile(nx, ny)?.h ?? 0) - (this.tile(ox, oy)?.h ?? 0), flowing);
    // walking pace is brisk; a held direction winds up into a run
    let dur = 0.15 - 0.064 * run;
    if (style === 'dive') dur = Math.max(dur, 0.13);
    else if (style !== 'skip' && style !== 'hop' && style !== 'run') dur = Math.max(dur * 1.25, 0.17);
    sfx.sink();
    this.terrain.press(ox, oy, 0.06);
    this.startMove(pl, nx, ny, dur, style);
    this.pace = run;
    this.save.steps++;
    const pet = this.pet;
    if (pet && (pet.pos!.x !== ox || pet.pos!.y !== oy) && !this.entAt(ox, oy)) {
      const q = pet.pos!;
      pet.motion = { fx: q.x, fy: q.y, fh: this.tile(q.x, q.y)?.h ?? 0, tx: ox, ty: oy, th: this.tile(ox, oy)?.h ?? 0, t: run > 0.5 ? -0.6 : -0.35, dur: Math.max(dur, 0.1), swapped: false, style: style === 'run' ? 'run' : Math.random() < 0.06 ? 'flip' : 'skip' };
      q.x = ox;
      q.y = oy;
      this.world.touch();
    }
  }
  /** How fast the player is going right now, 0..1 (drives the camera). */
  private pace = 0;

  // ------------------------------------------------------------ go there

  private path: [number, number][] = [];
  private pathGoal: { x: number; y: number; water?: [number, number] } | null = null;
  private pathTries = 0;
  /** Things a walk may sweep up on the way: loose items and coins, never people. */
  private loose(e: Ent | undefined) {
    return !!e?.def && !e.def.talk && !e.def.portal && !e.def.push && !e.def.hurt && !!(e.def.coin || e.def.item);
  }

  /** The horizon curve the shaders apply, so picking agrees with what is drawn. */
  private curveDrop(x: number, z: number) {
    const e = Math.max(0, Math.hypot(x - this.rig.target.x, z - this.rig.target.z) - (this.RW - 22));
    return e * e * 0.017;
  }

  /** Which tile is under this point of the screen? Pieces are checked first, since they stand in front of their tiles. */
  private pick(cx: number, cy: number): [number, number] | null {
    const cam = this.rig.camera;
    const w = innerWidth, h = innerHeight;
    const pp = this.player.pos!;
    const v = new THREE.Vector3();
    let best: [number, number] | null = null, bestD = Infinity;
    for (const e of this.world.with('vis', 'pos', 'glyph')) {
      if (e === this.player || e === this.pet || !e.def || e.vanish) continue;
      const d = e.def;
      if (!(d.talk || d.item || d.portal || d.coin || d.poke || (this.def.stroll && e.solid))) continue;
      if (Math.abs(e.pos.x - pp.x) > 22 || Math.abs(e.pos.y - pp.y) > 22) continue;
      const size = e.glyph.size * PIECE_SCALE;
      const [ox, oy, oz] = d.off ?? NO_OFF;
      v.set(e.vis.x + ox, e.vis.y + oy + size * 0.5 - this.curveDrop(e.vis.x, e.vis.z), e.vis.z + oz).project(cam);
      if (v.z > 1) continue;
      const sx = (v.x * 0.5 + 0.5) * w, sy = (-v.y * 0.5 + 0.5) * h;
      const dd = Math.hypot(sx - cx, sy - cy);
      // on-screen radius of the piece, roughly
      v.set(e.vis.x + ox, e.vis.y + oy + size - this.curveDrop(e.vis.x, e.vis.z), e.vis.z + oz).project(cam);
      const r = Math.max(16, Math.abs((-v.y * 0.5 + 0.5) * h - sy) * 1.05);
      if (dd < r && dd < bestD) {
        bestD = dd;
        best = [e.pos.x, e.pos.y];
      }
    }
    if (best) return best;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((cx / w) * 2 - 1, -(cy / h) * 2 + 1), cam);
    const o = ray.ray.origin, dir = ray.ray.direction;
    for (let t = 4; t < 160; t += 0.12) {
      const x = o.x + dir.x * t, y = o.y + dir.y * t, z = o.z + dir.z * t;
      const tx = Math.round(x), tz = Math.round(z);
      const tile = this.tile(tx, tz);
      if (tile && y <= tile.h - this.curveDrop(tx, tz)) return [tx, tz];
      if (y < -12) break;
    }
    return null;
  }

  /** Click or tap: find a way there and walk it. Tapping a person or thing walks up and uses it. */
  private goTo(cx: number, cy: number) {
    if (this.busy || this.ui.blocking() || this.traveling) return;
    if (this.data.run && this.player.pos!.y < this.data.run.to) {
      this.runLat = this.rig.gridDir(cx < innerWidth / 2 ? -1 : 1, 0)[0];
      return;
    }
    if (TALES[this.def.id]?.power) {
      const v = this.player.vis!, q = new THREE.Vector3(v.x, v.y + 0.6, v.z).project(this.rig.camera), top = new THREE.Vector3(v.x, v.y + 1.2, v.z).project(this.rig.camera);
      const sx = (q.x * 0.5 + 0.5) * innerWidth, sy = (-q.y * 0.5 + 0.5) * innerHeight;
      if (Math.hypot(sx - cx, sy - cy) < Math.max(20, Math.abs(top.y - q.y) * innerHeight * 0.5)) return this.usePower();
    }
    const hit = this.pick(cx, cy);
    if (!hit) return;
    const [gx, gy] = hit;
    const p = this.player.pos!;
    if (gx === p.x && gy === p.y) return this.usePower();
    const R = 30;
    const key = (x: number, y: number) => (x - p.x + R) * 128 + (y - p.y + R);
    const from = new Map<number, number>();
    const queue: [number, number][] = [[p.x, p.y]];
    from.set(key(p.x, p.y), -1);
    const goalEnt = this.entAt(gx, gy);
    let found = false;
    let near: [number, number] = [p.x, p.y], nearD = Infinity;
    for (let qi = 0; qi < queue.length && qi < 4000; qi++) {
      const [x, y] = queue[qi];
      const hh = this.tile(x, y)!.h;
      const dg = Math.abs(x - gx) + Math.abs(y - gy);
      if (dg < nearD) {
        nearD = dg;
        near = [x, y];
      }
      if (x === gx && y === gy) {
        found = true;
        break;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (Math.abs(nx - p.x) > R || Math.abs(ny - p.y) > R || from.has(key(nx, ny))) continue;
        const goal = nx === gx && ny === gy;
        const ent = this.entAt(nx, ny);
        if (goal && goalEnt) {
          // you use a thing from beside it, at roughly its own height
          if (Math.abs((this.tile(nx, ny)?.h ?? 0) - hh) > 1.1 && !goalEnt.def?.tall) continue;
        } else {
          if ((ent && !this.loose(ent)) || !this.canStand(nx, ny, hh)) continue;
          if (!goal && this.trigAt(nx, ny)?.portal) continue; // never wander through a door by accident
        }
        from.set(key(nx, ny), key(x, y));
        queue.push([nx, ny]);
      }
    }
    // can't get there: go as near as possible, if that is meaningfully nearer
    let end: [number, number] = [gx, gy];
    // tapping water with a rod in the bag: walk to the bank and cast
    const water = !found && this.tile(gx, gy)?.surf === Surf.Water && this.api.has('🎣') && nearD === 1 ? ([gx, gy] as [number, number]) : undefined;
    if (water && near[0] === p.x && near[1] === p.y) {
      this.facing = [gx - p.x, gy - p.y];
      this.runScript((g) => goFish(g, this.data.id));
      return;
    }
    if (!found) {
      if (nearD > 6 || (near[0] === p.x && near[1] === p.y)) {
        this.player.shake = { t: 0, amp: 0.1 };
        sfx.bump();
        return;
      }
      end = near;
    }
    const path: [number, number][] = [];
    let k = key(end[0], end[1]);
    while (k !== -1 && k !== key(p.x, p.y)) {
      path.push([Math.floor(k / 128) - R + p.x, (k % 128) - R + p.y]);
      k = from.get(k)!;
    }
    path.reverse();
    if (!path.length) return;
    this.path = path;
    this.pathGoal = { x: end[0], y: end[1], water };
    this.pathTries = 0;
    this.terrain.press(end[0], end[1], 0.22);
    sfx.select();
  }
  private pathEnd: { x: number; y: number; water?: [number, number] } | null = null;
  private clearPath() {
    this.path.length = 0;
    this.pathGoal = null;
  }

  private inputLock = 0;
  private talkEnded = 0;

  private interactFront() {
    const p = this.player.pos!;
    const hh = this.tile(p.x, p.y)?.h ?? 0;
    const near = (x: number, y: number) => Math.abs((this.tile(x, y)?.h ?? 0) - hh) <= 1.1;
    const e = this.entAt(p.x + this.facing[0], p.y + this.facing[1]);
    if (e && near(e.pos!.x, e.pos!.y)) this.interact(e);
    else {
      // nothing ahead: check the other three sides for something worth talking to
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const o = this.entAt(p.x + dx, p.y + dy);
        if (o?.def && near(p.x + dx, p.y + dy) && (o.def.talk || o.def.item || o.def.portal)) return this.interact(o);
      }
      const ft = this.tile(p.x + this.facing[0], p.y + this.facing[1]);
      if (ft && ft.surf === Surf.Water && !this.busy) this.runScript((g) => goFish(g, this.data.id));
    }
  }

  private interact(e: Ent) {
    const def = e.def;
    this.inputLock = 0.22;
    if (!def) {
      e.shake = { t: 0, amp: 0.2 };
      return;
    }
    if (def.coin) {
      this.api.earn(def.coin);
      this.save.taken[`${this.data.id}/${def.key}`] = true;
      this.despawn(e);
      this.queueSave();
      return;
    }
    if (def.item) {
      const item = def.item === true ? def.e : def.item;
      this.addItem(item, 1);
      sfx.pickup();
      if (!def.endless) {
        this.save.taken[`${this.data.id}/${def.key}`] = true;
        this.despawn(e);
      } else {
        e.shake = { t: 0, amp: 0.25 };
      }
      this.refresh();
      this.queueSave();
      return;
    }
    if (def.talk) {
      this.runTalk(e);
      return;
    }
    if (def.portal) {
      this.travel(def.portal.to, def.portal.spawn);
      return;
    }
    if (def.poke || this.def.stroll) return this.poke(e);
    e.shake = { t: 0, amp: 0.22 };
    sfx.bump();
    this.terrain.press(e.pos!.x, e.pos!.y, 0.05);
    if (def.hurt) this.damage(def.hurt);
  }

  /** Touch something that answers back. In strolling worlds, everything does. */
  private poke(e: Ent) {
    const def = e.def!;
    const p = e.pos!;
    e.shake = { t: 0, amp: 0.22 };
    e.vis!.flash = 0.5;
    this.terrain.press(p.x, p.y, 0.1);
    if (def.poke) def.poke(this.api, p);
    else {
      this.api.note(((p.x * 3 + p.y * 5) % 8) + 1, 'pluck');
      this.api.burst(p.x, p.y, [e.glyph!.e], 5, { up: e.glyph!.size * 0.7, size: 0.34 });
    }
    this.refresh();
    this.queueSave();
  }

  private async runTalk(e: Ent) {
    const def = e.def!;
    this.busy = true;
    this.ui.prompt(null);
    e.shake = { t: 0, amp: 0.1 };
    const me: Speaker = { e: e.glyph!.e, name: def.name ?? '' };
    try {
      await def.talk!(this.api, (text) => this.ui.say({ e: e.glyph!.e, name: me.name }, text), me);
    } catch (err) {
      console.error(err);
    }
    this.ui.talkOver();
    this.input.release();
    if (!this.traveling) this.busy = false;
    this.talkEnded = performance.now();
    this.refresh();
    this.queueSave();
  }

  /** Run a little dialogue script that doesn't belong to any character. */
  async runScript(fn: (g: G) => Promise<void> | void) {
    this.busy = true;
    this.ui.prompt(null);
    try {
      await fn(this.api);
    } catch (err) {
      console.error(err);
    }
    this.ui.talkOver();
    this.input.release();
    if (!this.traveling) this.busy = false;
    this.talkEnded = performance.now();
    this.refresh();
    this.queueSave();
  }

  /** A thought bubble: first a picture-riddle of what to do next; think again for plain words. */
  think() {
    const tale = TALES[this.def.id];
    const h = tale ? this.taleHint(tale.hint(this.api)) : this.def.stroll ? this.strollHint() : hintFor(this.api);
    const again = this.time - this.thinkAt < 9;
    this.thinkAt = again ? -99 : this.time;
    this.ui.think(h.rebus, again ? h.text : null);
    this.player.shake = { t: 0, amp: 0.08 };
    sfx.select();
  }

  /** How many of this world's keepsakes have been found. */
  found() {
    return this.def.keepsakes.filter((k) => this.save.inv[k.e]).length;
  }

  /** Add a direction to a story's hint when the place it speaks of is in sight of here. */
  private taleHint(h: { rebus: string; text: Text; at?: [string, number, number] }) {
    if (!h.at || h.at[0] !== this.data.id) return h;
    const w = this.bearing(h.at[1], h.at[2]);
    return { rebus: `${h.rebus} ${w.arrow}`, text: words`${words`${h.text} It’s ${w.name} from here.`}` };
  }
  private bearing(x: number, y: number) {
    const p = this.player.pos!;
    const dx = x - p.x, dy = y - p.y;
    const s = Math.sin(this.rig.yaw), c = Math.cos(this.rig.yaw);
    const ang = Math.round(Math.atan2(-(dx * s + dy * c), dx * c - dy * s) / (Math.PI / 4));
    const i = ((ang % 8) + 8) % 8;
    return { name: ['to the right', 'up and to the right', 'straight up the screen', 'up and to the left', 'to the left', 'down and to the left', 'straight down the screen', 'down and to the right'][i], arrow: ['➡️', '↗️', '⬆️', '↖️', '⬅️', '↙️', '⬇️', '↘️'][i] };
  }

  /** In a strolling world a thought is just: what is still out here, and which way? */
  private strollHint(): { rebus: string; text: string } {
    const p = this.player.pos!;
    const left = this.data.ents.filter((d) => d.item && this.def.keepsakes.some((k) => k.e === d.e) && !this.save.inv[d.e]);
    if (!left.length) {
      const n = this.def.keepsakes.length - this.found();
      return n ? { rebus: '🚪 ✨', text: `Nothing left to find here. ${n} more, through other doors.` } : { rebus: '💛', text: 'You have found everything. Stay as long as you like.' };
    }
    left.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    const n = left[0];
    const w = this.bearing(n.x, n.y);
    const steps = Math.abs(n.x - p.x) + Math.abs(n.y - p.y);
    return {
      rebus: `${n.e} ${w.arrow}`,
      text: `${left.length === 1 ? 'One keepsake' : left.length + ' keepsakes'} still here. The nearest is ${w.name}, about ${steps} steps.`,
    };
  }

  private spawnPet() {
    const p = this.player.pos!;
    this.pet = this.world.spawn({ key: 'pet', follower: true, pos: { x: p.x, y: p.y }, glyph: { e: this.save.pet!, size: 0.62 }, vis: this.newVis(p.x, p.y), pop: { t: 0 } });
    this.world.touch();
  }

  private addItem(item: string, n: number) {
    this.save.inv[item] = (this.save.inv[item] ?? 0) + n;
    const keep = this.def.keepsakes.find((k) => k.e === item);
    if (keep) {
      const p = this.player.pos!;
      const found = this.found(), all = this.def.keepsakes.length;
      this.ui.keepsake(item, keep.name, keep.line, found, all);
      this.api.ripple(p.x, p.y, 0.5);
      this.api.burst(p.x, p.y, [item, '✨', '✨'], 14, { up: 1, speed: 4.2 });
      [0, 2, 4, 7].forEach((d, i) => this.api.note(d, 'bell', i * 0.09));
      if (found === all) for (let i = 0; i < 7; i++) this.api.after(0.5 + i * 0.45, () => this.api.firework(p.x + (Math.random() - 0.5) * 12, p.y - 4 - Math.random() * 6));
      return;
    }
    if (!this.save.seen[item]) {
      this.save.seen[item] = true;
      if (ITEMS[item]) this.ui.toast(`New in your album: ${itemName(item)}`, '📒');
    }
    this.ui.toast(`${itemName(item)}`, item);
    this.ui.bag();
  }

  private damage(n: number) {
    if (this.hurtCooldown > 0) return;
    this.hurtCooldown = 0.9;
    const s = this.save;
    s.hp = Math.max(0, s.hp - n);
    this.player.vis!.flash = 1;
    this.player.shake = { t: 0, amp: 0.35 };
    this.rig.shake(0.35);
    sfx.hurt();
    this.ui.hearts(s.hp, s.maxHp);
    if (s.hp <= 0) {
      s.hp = s.maxHp;
      this.ui.toast('You came apart a little. Back you go…', '💫');
      this.travel(this.data.id, this.lastSpawn, true).then(() => this.ui.hearts(s.hp, s.maxHp));
    }
    this.queueSave();
  }

  /** Join two bag items. Returns the recipe if they make a word. */
  join(a: string, b: string): Recipe | null {
    const r = findRecipe(a, b);
    const inv = this.save.inv;
    if (!r || !inv[a] || !inv[b] || (a === b && inv[a] < 2)) {
      sfx.fail();
      return null;
    }
    this.api.take(a);
    this.api.take(b);
    inv[r.out] = (inv[r.out] ?? 0) + 1;
    this.api.learn(r.id);
    this.api.celebrate();
    this.ui.bag();
    this.refresh();
    this.queueSave();
    return r;
  }

  /** Eat / use an item from the bag. */
  use(item: string): boolean {
    const info = ITEMS[item];
    if (item === '🥠' && this.save.inv[item]) {
      this.api.take(item);
      this.ui.toast(`“${fortune()}”`, '🥠');
      return true;
    }
    if (!info?.heal || !this.save.inv[item]) return false;
    if (this.save.hp >= this.save.maxHp) {
      this.ui.toast('You’re already whole.', '❤️');
      return false;
    }
    this.api.take(item);
    this.api.heal(info.heal);
    return true;
  }

  private makeApi(): G {
    const g: G = {
      flag: (k) => !!this.save.flags[k],
      set: (k, v = true) => {
        if (!!this.save.flags[k] === !!v) return;
        if (v) this.save.flags[k] = true;
        else delete this.save.flags[k];
        this.stale = true; // the world catches up on the next frame
      },
      has: (item, n = 1) => (this.save.inv[item] ?? 0) >= n,
      count: (item) => this.save.inv[item] ?? 0,
      give: (item, n = 1) => {
        this.addItem(item, n);
        sfx.pickup();
      },
      take: (item, n = 1) => {
        const inv = this.save.inv;
        inv[item] = (inv[item] ?? 0) - n;
        if (inv[item] <= 0) delete inv[item];
        this.ui.bag();
      },
      say: (who, text) => this.ui.say(who, text),
      choose: (who, text, options) => this.ui.choose(who, text, options),
      toast: (text, icon) => this.ui.toast(text, icon),
      heal: (n) => {
        const s = this.save;
        s.hp = Math.min(s.maxHp, s.hp + n);
        sfx.heal();
        this.ui.hearts(s.hp, s.maxHp);
      },
      hurt: (n) => this.damage(n),
      addHeart: () => {
        const s = this.save;
        s.maxHp++;
        s.hp = s.maxHp;
        sfx.heal();
        this.ui.hearts(s.hp, s.maxHp);
        this.ui.toast('Your heart grew. +1 ❤️', '💗');
      },
      learn: (id) => {
        if (!this.save.lexicon.includes(id)) {
          this.save.lexicon.push(id);
          const r = RECIPES.find((x) => x.id === id);
          if (r) this.ui.toast(`New word: ${r.word}`, r.out);
        }
      },
      travel: (scene, spawn) => void this.travel(scene, spawn),
      refresh: () => this.refresh(),
      celebrate: () => {
        sfx.join();
        this.rig.shake(0.12);
        this.ui.sparkle();
        this.player.vis!.flash = 0.8;
      },
      coins: () => this.save.coins,
      earn: (n) => {
        this.save.coins += n;
        sfx.coin();
        this.ui.coins(this.save.coins, n);
        this.queueSave();
      },
      pay: (n) => {
        if (this.save.coins < n) {
          sfx.fail();
          return false;
        }
        this.save.coins -= n;
        this.ui.coins(this.save.coins, -n);
        this.queueSave();
        return true;
      },
      shop: (who, stock) => this.ui.shop(who, stock, this),
      num: (k) => this.save.nums[k] ?? 0,
      setNum: (k, v) => {
        this.save.nums[k] = v;
      },
      seen: () => Object.keys(this.save.seen).length,
      words: () => this.save.lexicon.length,
      steps: () => this.save.steps,
      where: () => ({ scene: this.data.id, x: this.player?.pos?.x ?? 0, y: this.player?.pos?.y ?? 0 }),
      warp: (x, y) => {
        const pl = this.player, p = pl.pos!;
        if (this.occ.get(this.idx(p.x, p.y)) === pl) this.occ.delete(this.idx(p.x, p.y));
        p.x = x;
        p.y = y;
        this.occ.set(this.idx(x, y), pl);
        pl.pop = { t: 0 };
        delete pl.motion;
        pl.vis!.x = x;
        pl.vis!.z = y;
        pl.vis!.y = this.tile(x, y)?.h ?? 0;
        if (this.pet) {
          this.pet.pos!.x = x;
          this.pet.pos!.y = y;
        }
        this.rebuildWindow(x, y);
        sfx.portal();
        this.arrived();
      },
      rand: () => Math.random(),
      burst: (x, y, emoji, n = 10, o = {}) => {
        const h = (this.tile(x, y)?.h ?? 0) + (o.up ?? 0.6);
        const sp = o.speed ?? 3;
        for (let i = 0; i < n && this.particles.length < 320; i++) {
          const a = (i / n) * Math.PI * 2 + Math.random() * 0.6, k = 0.45 + Math.random() * 0.55;
          this.particles.push({ e: emoji[i % emoji.length], x, y: h, z: y, vx: Math.cos(a) * sp * k * 0.6, vy: sp * (0.7 + Math.random() * 0.7), vz: Math.sin(a) * sp * k * 0.6, t: 0, life: (o.life ?? 1.3) * (0.8 + Math.random() * 0.4), size: (o.size ?? 0.4) * (0.75 + Math.random() * 0.5), g: o.gravity ?? 7, r: Math.random() * 6.28 });
        }
      },
      ripple: (x, y, amp = 0.35) => {
        this.rips[this.ripNext].set(x, y, this.time, amp);
        this.ripNext = (this.ripNext + 1) % this.rips.length;
      },
      note: (d, voice = 'bell', when = 0) => sfx.note(d, voice, when),
      firework: (x, y, emoji = ['✨', '⭐', '💫']) => {
        sfx.firework();
        const h = (this.tile(x, y)?.h ?? 0);
        this.particles.push({ e: '✨', x, y: h + 0.5, z: y, vx: 0, vy: 13, vz: 0, t: 0, life: 0.5, size: 0.4, g: 12, r: 0 });
        this.api.after(0.45, () => {
          for (let i = 0; i < 44 && this.particles.length < 320; i++) {
            const u = 1 - (2 * (i + 0.5)) / 44, a = i * 2.39996, q = Math.sqrt(1 - u * u), sp = 4.6;
            this.particles.push({ e: emoji[i % emoji.length], x, y: h + 5.6, z: y, vx: Math.cos(a) * q * sp, vy: u * sp + 0.8, vz: Math.sin(a) * q * sp, t: 0, life: 1.5 + Math.random() * 0.5, size: 0.5, g: 2.2, r: 0 });
          }
        });
      },
      nudge: (group) => {
        for (const e of this.world.with('def')) if (e.def.group === group) e.shake = { t: Math.random() * -0.05, amp: 0.3 };
      },
      after: (s, fn) => void this.later.push({ at: this.time + s, fn }),
      wait: (s) => new Promise((res) => this.tweens.push({ t0: this.time, dur: Math.max(0.01, s), keep: true, fn: () => {}, res })),
      look: (x, y, o = {}) => {
        const deg = 180 / Math.PI;
        this.director.move([{ on: [x, y], up: o.up ?? 0, ...(o.yaw !== undefined && { yaw: o.yaw * deg }), ...(o.pitch !== undefined && { pitch: o.pitch * deg }), ...(o.dist !== undefined && { dist: o.dist }) }], 1.15, 'out');
        this.ui.cinema(true);
        return this.api.wait(o.hold ?? 1.6);
      },
      unlook: () => {
        if (this.director.playing) return;
        this.director.release(1);
        this.ui.cinema(false);
      },
      title: (name, tagline) => this.ui.title(name, tagline),
      caption: (text, seconds) => this.ui.caption(text, seconds),
      play: (film, o) => this.director.play(film, o),
      glide: (x, y, high = 3.4, secs) => {
        const p = this.player.pos!;
        if (this.player.motion || this.entAt(x, y) || !this.tile(x, y)?.walk) return;
        this.clearPath();
        const far = Math.hypot(x - p.x, y - p.y);
        this.facing = Math.abs(x - p.x) > Math.abs(y - p.y) ? [Math.sign(x - p.x), 0] : [0, Math.sign(y - p.y)];
        this.startMove(this.player, x, y, secs ?? 0.55 + far * 0.07, 'glide');
        this.player.motion!.high = high;
        sfx.portal();
      },
      rebench: () => this.rebench(),
      stoodNear: (x, y, r) => !!this.map?.nearestTrod(x, y, r, () => true),
      follow: (emoji) => {
        if (this.pet) {
          this.pet.vanish = { t: 0 };
          this.pet = null;
        }
        if (emoji) {
          this.save.pet = emoji;
          this.spawnPet();
        } else delete this.save.pet;
        this.queueSave();
      },
    };
    return g;
  }

  queueSave() {
    this.saveTimer = 0.4;
  }
  flushSave() {
    if (this.map && !this.traveling) (this.save.maps ??= {})[this.data.id] = this.map.store();
    storeLocalSave(this.save);
    // only the original story syncs to a server, where there is one
    if (this.def.id === 'home') this.onSave?.(this.save);
  }

  // ------------------------------------------------------------ multiplayer ghosts

  setRemote(id: string, name: string, x: number, y: number, emoji: string) {
    let e = this.remotes.get(id);
    if (!this.tile(x, y)) return;
    if (!e) {
      e = this.world.spawn({ key: 'remote:' + id, remote: { id, name }, pos: { x, y }, glyph: { e: emoji, size: 1 }, vis: this.newVis(x, y), pop: { t: 0 } });
      e.vis!.alpha = 0.62;
      this.remotes.set(id, e);
    } else if (e.pos!.x !== x || e.pos!.y !== y) {
      const p = e.pos!;
      e.motion = { fx: p.x, fy: p.y, fh: this.tile(p.x, p.y)?.h ?? 0, tx: x, ty: y, th: this.tile(x, y)?.h ?? 0, t: 0, dur: 0.2, swapped: false };
      p.x = x;
      p.y = y;
      e.glyph!.e = emoji;
      this.world.touch();
    }
  }
  dropRemote(id: string) {
    const e = this.remotes.get(id);
    if (e) {
      this.remotes.delete(id);
      e.vanish = { t: 0 };
      this.world.touch();
    }
  }

  // ------------------------------------------------------------ frame

  private frame = (now: number) => {
    if (!this.running) return;
    const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000));
    this.last = now;
    this.time += dt;
    this.update(dt);
    this.lens.render(this.scene, this.rig.camera, this.rig.reach, this.rig.blur);
    requestAnimationFrame(this.frame);
  };

  private pulseT = 0;
  private later: { at: number; fn: () => void }[] = [];
  private particles: { e: string; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; size: number; g: number; r: number }[] = [];

  private update(dt: number) {
    for (let i = this.later.length - 1; i >= 0; i--) if (this.time >= this.later[i].at) this.later.splice(i, 1)[0].fn();
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      const k = Math.min(1, (this.time - tw.t0) / tw.dur);
      if (k < 0) continue;
      tw.fn(k);
      if (k >= 1) {
        this.tweens.splice(i, 1);
        tw.res();
      }
    }
    const pulse = this.data.pulse;
    if (pulse && !this.traveling && (this.pulseT += dt) > pulse.every) {
      this.pulseT = Math.random() * pulse.every * 0.4;
      pulse.fn(this.api);
    }
    const blocked = this.busy || this.ui.blocking() || this.director.rolling;
    this.input.enabled = !blocked;

    // camera
    if (this.ui.attract()) this.rig.goalYaw += dt * 0.09;
    const cam = this.input.cam();
    const drag = this.input.takeDrag();
    const cs = this.settings.camSpeed;
    const turned = cam.x !== 0 || drag.x !== 0 || drag.y !== 0 || cam.y !== 0;
    if (turned && this.zone) this.zoneOff = this.zone;
    if (!this.director.rolling && !this.data.cam?.lock) this.rig.rotate(-cam.x * 2.4 * cs * dt - drag.x * 0.006 * cs, cam.y * 1.3 * cs * dt + drag.y * 0.004 * cs);
    if (drag.zoom !== 1) this.rig.zoom(drag.zoom);

    // player intent
    this.inputLock -= dt;
    this.hurtCooldown -= dt;
    if (this.stale && !this.traveling) this.refresh();
    const pl = this.player;
    this.input.tick(dt);
    if (blocked) {
      this.input.move();
      this.clearPath();
    } else if (this.path.length && this.input.manual()) this.clearPath();
    const running = this.data.run && pl.pos!.y < this.data.run.to;
    if (running) {
      if (!blocked && !pl.motion && this.inputLock <= 0) this.runStep(dt);
      else this.runT += blocked ? 0 : dt;
    } else if (!blocked && !pl.motion && this.inputLock <= 0) {
      const m = this.input.move();
      if (!m || turned) this.rig.steer = this.view;
      if (m) {
        const [dx, dy] = this.rig.gridDir(m.dir[0], m.dir[1]);
        this.playerStep(dx, dy, m.run, m.flowing);
      } else if (this.path.length) {
        const [nx, ny] = this.path[0];
        const pp0 = pl.pos!;
        const run = this.path.length > 4 ? 0.85 : this.path.length > 2 ? 0.4 : 0;
        if (this.path.length > 1 && this.loose(this.entAt(nx, ny))) {
          // something to pick up lies on the way: take it, then carry on through
          if (++this.pathTries > 3) this.clearPath();
          else this.playerStep(nx - pp0.x, ny - pp0.y, run, false);
        } else {
          this.path.shift();
          this.pathTries = 0;
          const moved = this.playerStep(nx - pp0.x, ny - pp0.y, run, false);
          if (!moved) this.clearPath();
          else if (!this.path.length) this.pathEnd = this.pathGoal;
        }
      } else {
        this.pace *= Math.exp(-6 * dt);
        this.carry = 0;
      }
    }
    this.idleT = pl.motion || blocked ? 0 : this.idleT + dt;
    this.autoCamera(dt);
    this.systemGait(dt);

    this.systemWander(dt, blocked);
    this.systemMotion(dt);
    this.systemVis(dt);
    this.updatePrompt(blocked);

    const pv = pl.vis!, hd = this.heading, mx = pv.x - hd.px, mz = pv.z - hd.pz;
    hd.px = pv.x;
    hd.pz = pv.z;
    const jump = Math.hypot(mx, mz) > 1.5 || dt <= 0, hk = 1 - Math.exp(-dt / (pl.motion ? 0.34 : 0.07));
    hd.x += ((jump ? 0 : mx / dt) - hd.x) * hk;
    hd.z += ((jump ? 0 : mz / dt) - hd.z) * hk;
    // far enough ahead to make up for the camera's own lag, and a touch more if it's the lively one
    const ahead = CameraRig.LAG + (this.settings.autoCam ? 0.04 : 0);
    this.rig.goal.set(pv.x + hd.x * ahead, pv.y, pv.z + hd.z * ahead);
    const fz = this.zoneOff === this.zone ? null : this.zone?.frame;
    if (fz && this.settings.autoCam) this.rig.goal.add(this.tmp.set(fz.by?.[0] ?? 0, fz.up ?? 0, fz.by?.[1] ?? 0));
    this.director.update(dt);
    this.rig.update(dt);
    // the ground is only laid where somebody is looking
    const at = this.rig.target;
    if ((!this.traveling || this.director.playing) && Math.max(Math.abs(at.x - this.win.cx), Math.abs(at.z - this.win.cy)) > 8) this.rebuildWindow(Math.round(at.x), Math.round(at.z));
    this.syncLight(dt);

    const sk = 1 - Math.exp(-(this.data.skyAt ? 1.2 : 3.5) * dt);
    this.bg.lerp(this.bgGoal, sk);
    this.bg2.lerp(this.bg2Goal, sk);
    this.renderer.setClearColor(this.bg);
    for (const u of [this.terrain.uniforms, this.pieces.uniforms]) {
      (u.uFog.value as THREE.Color).copy(this.bg);
      (u.uFog2.value as THREE.Color).copy(this.bg2);
      u.uClock.value = this.time;
    }
    (this.pieces.uniforms.uTint.value as THREE.Color).lerp(this.tint, sk);
    this.sky.uniforms.uTop.value.copy(this.bg);
    this.sky.uniforms.uBottom.value.copy(this.bg2);
    this.sky.uniforms.uYaw.value = this.rig.yaw;
    this.sky.uniforms.uTime.value = this.time;
    this.pieces.uniforms.uYaw.value = this.rig.pieceYaw;
    this.pieces.overhead(this.rig.pitch);
    (this.pieces.uniforms.uPlayer.value as THREE.Vector3).set(pl.vis!.x, pl.vis!.y, pl.vis!.z);
    (this.pieces.uniforms.uCamDir.value as THREE.Vector2).set(Math.sin(this.rig.yaw), Math.cos(this.rig.yaw));
    const hz = this.RW - 7;
    for (const u of [this.terrain.uniforms, this.pieces.uniforms]) {
      (u.uFocus.value as THREE.Vector3).copy(this.rig.target);
      (u.uHorizon.value as THREE.Vector4).set(hz - 15, 0.017, hz - 9, hz);
    }
    this.terrain.update(dt, this.time);
    this.syncPieces(dt);
    this.atlas.flush();

    if (this.saveTimer > 0) {
      this.saveTimer -= dt;
      if (this.saveTimer <= 0) this.flushSave();
    }
  }

  private idleT = 0;
  private tmp = new THREE.Vector3();
  /** The framing in force here, and one the player has waved away by moving the camera. */
  private zone: CamZone | null = null;
  private zoneOff: CamZone | null = null;
  /** The bearing the camera means to have. */
  private view = CameraRig.HOME_YAW;
  private drones: Drones | null = null;
  /** Where the player has lately been heading, tiles a second. Zigzags average out to the diagonal they really are. */
  private heading = { x: 0, z: 0, px: 0, pz: 0 };
  /**
   * The camera has a little life of its own: it pulls back and looks ahead when
   * you run, eases in and sways when you stand still, and frames each scene
   * differently. These are offsets on top of wherever the player has put it.
   */
  private autoCamera(dt: number) {
    const a = this.rig.auto;
    let yaw = 0, pitch = 0, dist = 0, fov = 0, blur = 0;
    this.view = this.rig.goalYaw;
    if (this.director.rolling) {
      // a framed shot means exactly what it says
    } else if (this.settings.autoCam && !this.ui.attract()) {
      const sc = this.data.cam ?? SCENE_CAM[this.data.id];
      const at = this.data.camAt?.(this.player.pos!.x, this.player.pos!.y);
      pitch += (sc?.pitch ?? 0) + (at?.pitch ?? 0);
      dist += (sc?.dist ?? 0) + (at?.dist ?? 0);
      yaw += at?.yaw ?? 0;
      const run = Math.max(0, (this.pace - 0.35) / 0.65);
      const p = this.player.pos!, z = this.data.frames?.find((f) => p.x >= f.box[0] && p.y >= f.box[1] && p.x <= f.box[2] && p.y <= f.box[3] && (!f.when || f.when(this.api))) ?? null;
      if (z !== this.zone) {
        this.zone = z;
        this.zoneOff = null;
      }
      if (z && z !== this.zoneOff) {
        const f = z.frame, R = Math.PI / 180;
        if (f.yaw !== undefined) yaw = turn(this.rig.goalYaw, f.yaw * R);
        if (f.pitch !== undefined) pitch = f.pitch * R - this.rig.goalPitch;
        if (f.dist !== undefined) dist = f.dist - this.rig.goalDist;
        if (f.lens !== undefined) fov = f.lens - CameraRig.LENS;
        blur = f.blur ?? 0;
        this.view += yaw;
      }
      dist += run * 3.2;
      pitch -= run * 0.05;
      if (this.idleT > 4) {
        const k = Math.min(1, (this.idleT - 4) / 3);
        yaw += Math.sin((this.idleT - 4) * 0.22) * 0.16 * k;
        dist -= 2.2 * k;
        pitch -= 0.04 * k;
      }
    }
    const f = 1 - Math.exp(-1.6 * dt);
    a.yaw += (yaw - a.yaw) * f;
    a.pitch += (pitch - a.pitch) * f;
    a.dist += (dist - a.dist) * f;
    a.fov += (fov - a.fov) * f;
    a.blur += (blur - a.blur) * f;
  }

  private systemWander(dt: number, blocked: boolean) {
    if (blocked && !this.ui.attract()) return;
    const pp = this.player.pos!;
    for (const e of this.world.with('wander', 'pos', 'def')) {
      if (e.motion || e.vanish || this.time < e.wander.next) continue;
      e.wander.next = this.time + 0.9 + Math.random() * 2.4;
      const p = e.pos;
      if (e.def.hurt && Math.abs(pp.x - p.x) + Math.abs(pp.y - p.y) === 1 && !this.player.motion) {
        e.shake = { t: 0, amp: 0.3 };
        this.damage(e.def.hurt);
        continue;
      }
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      const [dx, dy] = dirs[Math.floor(Math.random() * 4)];
      const nx = p.x + dx, ny = p.y + dy;
      if (Math.abs(nx - e.wander.hx) > e.wander.r || Math.abs(ny - e.wander.hy) > e.wander.r) continue;
      if (this.entAt(nx, ny) || this.trigAt(nx, ny)) continue;
      if (!this.canStand(nx, ny, this.tile(p.x, p.y)!.h)) continue;
      this.startMove(e, nx, ny, 0.34);
    }
  }

  /** Time left over from the last step. */
  private carry = 0;
  /** The player's run: how much of one (k), where in the waddle (ph), and a springy tilt (lx sideways, lz toward the camera). */
  private gait = { k: 0, ph: 0, lx: 0, lz: 0, vx: 0, vz: 0 };
  private systemGait(dt: number) {
    const g = this.gait, m = this.player.motion;
    const on = m?.style === 'run';
    g.k += ((on ? 1 : 0) - g.k) * (1 - Math.exp(-(on ? 10 : 13) * dt));
    if (!on && g.k < 0.01) g.k = g.ph = 0;
    let tx = 0, tz = 0;
    if (on) {
      const s = Math.sin(this.rig.yaw), c = Math.cos(this.rig.yaw), dx = m.tx - m.fx, dy = m.ty - m.fy;
      tx = -(dx * c - dy * s) * 0.34;
      tz = (dx * s + dy * c) * 0.36;
      g.ph += (dt / m.dur) * 2.1;
    }
    // under-damped, so it rocks back a little when you stop
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      g.vx += ((tx - g.lx) * 170 - g.vx * 13) * h;
      g.vz += ((tz - g.lz) * 170 - g.vz * 13) * h;
      g.lx += g.vx * h;
      g.lz += g.vz * h;
    }
  }

  private systemMotion(dt: number) {
    const mode = this.settings.move;
    const camS = Math.sin(this.rig.yaw), camC = Math.cos(this.rig.yaw);
    for (const e of this.world.with('motion', 'vis', 'glyph')) {
      const m = e.motion, v = e.vis;
      m.t += dt / m.dur;
      if (m.t < 0) continue;
      const t = Math.min(1, m.t);
      const isPlayer = e === this.player;
      const depth = e.glyph.size * PIECE_SCALE * 0.88 + 0.12;
      const style: MoveStyle = m.style ?? (mode === 'tunnel' ? 'dive' : mode === 'hop' ? 'hop' : 'skip');
      v.yaw = 0;
      v.flip = 0;
      m.lean = 0;
      if (style === 'ride') {
        v.x = m.fx + (m.tx - m.fx) * t;
        v.z = m.fy + (m.ty - m.fy) * t;
        v.y = m.fh + (m.th - m.fh) * t;
        v.yOff = 0.5 + Math.sin(this.time * 2.2) * 0.05;
        v.squash = 1;
        m.lean = Math.sin(this.time * 1.7) * 0.05;
      } else if (style === 'run') {
        // an even glide from tile to tile; the tilt and the waddle are the gait's business
        v.x = m.fx + (m.tx - m.fx) * t;
        v.z = m.fy + (m.ty - m.fy) * t;
        v.y = m.fh + (m.th - m.fh) * t + Math.sin(Math.PI * t) * Math.abs(m.th - m.fh) * 0.35;
        v.yOff = 0;
        v.squash = 1;
        if (!isPlayer) {
          const sx = (m.tx - m.fx) * camC - (m.ty - m.fy) * camS, w = Math.sin(this.gait.ph + 1.2);
          m.lean = -sx * 0.2 + w * 0.1;
          v.yOff = Math.abs(w) * 0.1;
        }
        if (!m.swapped && t > 0.6) {
          m.swapped = true;
          this.terrain.press(m.tx, m.ty, isPlayer ? 0.1 : 0.05);
          if (isPlayer) sfx.pop();
        }
      } else if (style === 'dive') {
        if (t < 0.45) {
          // drop into the column you are standing on…
          const k = easeIn(t / 0.45);
          v.x = m.fx;
          v.z = m.fy;
          v.y = m.fh - k * depth;
          v.squash = 1 - k * 0.1;
          v.yOff = 0;
        } else {
          // …and pop out of the next one.
          if (!m.swapped) {
            m.swapped = true;
            this.terrain.press(m.tx, m.ty, isPlayer ? 0.15 : 0.07);
            if (isPlayer) sfx.pop();
          }
          const k = easeOutBack((t - 0.45) / 0.55);
          v.x = m.tx;
          v.z = m.ty;
          v.y = m.th - (1 - k) * depth;
          v.squash = 0.9 + 0.1 * k;
          v.yOff = 0;
        }
      } else {
        // everything else is an arc through the air, dressed differently
        const k = style === 'hop' || style === 'glide' ? t * t * (3 - 2 * t) : 1 - Math.pow(1 - t, 2.1);
        const arc = Math.sin(Math.PI * t);
        const dh = Math.abs(m.th - m.fh);
        const high = style === 'slide' ? 0 : style === 'skip' ? 0.26 + dh * 0.6 : style === 'hop' ? 0.55 : style === 'leap' ? 1.15 : style === 'glide' ? m.high ?? 3 : 0.8;
        v.x = m.fx + (m.tx - m.fx) * k;
        v.z = m.fy + (m.ty - m.fy) * k;
        v.y = m.fh + (m.th - m.fh) * k;
        v.yOff = arc * high;
        v.squash = 1 + arc * (style === 'leap' ? 0.2 : 0.11) - (t > 0.82 ? (t - 0.82) * 1.25 : 0);
        // which way is this step heading on screen? (+1 = to the right)
        const sx = (m.tx - m.fx) * camC - (m.ty - m.fy) * camS;
        const side = sx > 0.3 ? 1 : sx < -0.3 ? -1 : 0;
        const turn = t * t * (3 - 2 * t) * Math.PI * 2;
        if (style === 'skip' || style === 'hop' || style === 'leap') m.lean = -side * arc * 0.2;
        else if (style === 'glide') m.lean = -side * 0.25 + Math.sin(t * 9) * 0.06;
        else if (style === 'twirl') v.yaw = turn;
        else if (style === 'cartwheel') m.lean = -(side || 1) * turn;
        else if (style === 'flip') v.flip = (side < 0 ? -1 : 1) * turn;
        if (!m.swapped && t > 0.88) {
          m.swapped = true;
          this.terrain.press(m.tx, m.ty, isPlayer ? 0.16 : 0.08);
          if (isPlayer) sfx.pop();
        }
      }
      if (m.t >= 1) {
        v.x = m.tx;
        v.z = m.ty;
        v.y = m.th;
        v.squash = 1;
        v.yOff = 0;
        v.yaw = 0;
        v.flip = 0;
        // what is left of this frame belongs to the next step, so a run never stutters at the joins
        if (isPlayer) this.carry = style === 'run' ? Math.min((m.t - 1) * m.dur, 0.03) : 0;
        delete (e as Ent).motion;
        this.world.touch();
        m.done?.();
        if (isPlayer) this.arrived();
        else if (e.def?.push) this.updatePlates();
      }
    }
  }

  private arrived() {
    const p = this.player.pos!;
    this.save.x = p.x;
    this.save.y = p.y;
    this.queueSave();
    if (this.data.wild && this.outside(p.x, p.y) > this.data.wild) {
      // far enough: the mist closes, and you come out of it where you went in
      const c = this.data, x = Math.min(c.w - 3, Math.max(2, p.x)), y = Math.min(c.h - 3, Math.max(2, p.y));
      this.ui.mist();
      this.ui.toast('You walk for a long time, and come out where you went in.', '🌫️');
      const at = this.map?.nearestTrod(x, y, 12, (i, j) => !!this.tile(i, j)?.walk && !this.entAt(i, j));
      if (at) return this.api.warp(at[0], at[1]);
    }
    this.noteWhereabouts(p.x, p.y, true);
    this.net?.sendState(this.data.id, p.x, p.y, this.save.avatar, this.save.name);
    if (Math.max(Math.abs(p.x - this.win.cx), Math.abs(p.y - this.win.cy)) > 5) this.rebuildWindow(p.x, p.y);
    if (this.pathEnd) {
      // the tapped walk is over
      const w = this.pathEnd.water;
      this.pathEnd = null;
      this.clearPath();
      if (w && Math.abs(w[0] - p.x) + Math.abs(w[1] - p.y) === 1 && !this.busy) {
        this.facing = [w[0] - p.x, w[1] - p.y];
        this.runScript((g) => goFish(g, this.data.id));
      }
    }
    const trig = this.trigAt(p.x, p.y);
    if (trig?.portal) this.travel(trig.portal.to, trig.portal.spawn);
    else if (trig?.run) {
      trig.run(this.api);
      this.refresh();
    }
    this.updatePlates();
    this.data.onStep?.(this.api, p.x, p.y);
    if (this.data.skyAt) this.setSky(this.data.skyAt(p.x, p.y));
    if (this.save.steps % 6 === 0) this.refresh();
    if (this.pet && !this.def.stroll && this.save.steps % 45 === 0 && Math.random() < 0.6) {
      this.pet.shake = { t: 0, amp: 0.3 };
      this.ui.toast('Your friend sniffed something out!', this.save.pet);
      this.api.earn(1 + Math.floor(Math.random() * 4));
    }
    this.queueSave();
  }

  private systemVis(dt: number) {
    const time = this.time;
    let structural = false;
    const fx = this.rig.target.x, fz = this.rig.target.z, far2 = (this.RW + 3) * (this.RW + 3);
    for (const e of this.world.with('vis', 'pos', 'glyph')) {
      const v = e.vis;
      const def = e.def;
      if (def && (def.track || def.orbit)) {
        this.moveAlong(e as Ent, dt);
        continue;
      }
      // nothing over the horizon needs animating
      if (e !== this.player && !e.motion && !e.vanish && (e.pos.x - fx) * (e.pos.x - fx) + (e.pos.y - fz) * (e.pos.y - fz) > far2) continue;
      v.lean = e.motion?.lean ?? 0;
      v.scale = 1;
      if (!e.motion) {
        v.x = e.pos.x;
        v.z = e.pos.y;
        v.y = this.tile(e.pos.x, e.pos.y)?.h ?? 0;
        v.squash = 1;
        v.yOff = 0;
        if (def) {
          if (def.sway) v.lean = Math.sin(time * 1.15 + v.x * 0.55 + v.z * 0.35) * 0.035 * def.sway;
          if (def.item || def.bob) {
            const amp = def.bob ?? 1;
            v.yOff = (0.09 + Math.sin(time * 2.6 + v.phase) * 0.05) * amp;
            v.lean = Math.sin(time * 1.9 + v.phase) * 0.07 * amp;
          } else if (def.talk || def.wander) {
            v.squash = 1 + Math.sin(time * 2.3 + v.phase) * 0.022;
          }
          v.yaw = 0;
          if (def.act) this.perform(def.act, v);
        } else {
          v.squash = 1 + Math.sin(time * 2.6) * 0.02;
        }
      }
      if (e === this.player) {
        // running: lean into it, waddle, bounce
        const g = this.gait, w = Math.sin(g.ph);
        v.lean += g.lx + w * 0.15 * g.k;
        if (!e.motion || e.motion.style === 'run') v.flip = g.lz;
        v.yOff += Math.abs(w) * 0.15 * g.k;
        v.squash += (Math.abs(w) - 0.5) * 0.12 * g.k;
      }
      if (e.shake) {
        e.shake.t += dt;
        v.lean += Math.sin(e.shake.t * 34) * e.shake.amp * Math.exp(-e.shake.t * 9);
        if (e.shake.t > 0.6) delete e.shake;
      }
      if (e.pop) {
        e.pop.t += dt * 2.6;
        v.scale = easeOutBack(Math.min(1, e.pop.t));
        if (e.pop.t >= 1) delete e.pop;
      }
      if (e.vanish) {
        e.vanish.t += dt * 3.2;
        v.yOff += e.vanish.t * 1.1;
        v.scale = Math.max(0, 1 - e.vanish.t * e.vanish.t);
        if (e.vanish.t >= 1) {
          this.world.remove(e);
          structural = true;
        }
      }
      if (v.flash > 0) v.flash = Math.max(0, v.flash - dt * 2.4);
    }
    if (this.raft) {
      const v = this.raft.vis!, p = this.player.vis!;
      Object.assign(v, { x: p.x, z: p.z, y: p.y, yOff: p.yOff - 0.72, lean: p.lean });
    }
    if (structural) this.world.touch();
  }
  private perform(act: string, v: Components['vis']) {
    const a = ACTS[act]?.(this.time, v.phase);
    if (!a) return;
    v.lean += a.lean ?? 0;
    v.yOff += a.up ?? 0;
    v.yaw += a.yaw ?? 0;
    v.flip = a.flip ?? 0;
    v.squash *= a.squash ?? 1;
  }

  private promptFor: Ent | null = null;
  private updatePrompt(blocked: boolean) {
    if (blocked) return;
    const p = this.player.pos!;
    const e = this.entAt(p.x + this.facing[0], p.y + this.facing[1]);
    const target = e?.def && (e.def.talk || e.def.portal || e.def.item || e.def.coin || (e.def.poke && e.def.name)) ? e : null;
    if (target === this.promptFor) return;
    this.promptFor = target ?? null;
    if (!target) return this.ui.prompt(null);
    const d = target.def!;
    const verb = d.item || d.coin ? 'Take' : d.portal ? 'Enter' : d.talk ? 'Talk' : 'Touch';
    this.ui.prompt(d.name ? words`${verb} · ${d.name}` : verb);
  }

  /** Place something that is always on the move: round a loop, or circling a point. */
  private moveAlong(e: Ent, dt: number) {
    const d = e.def!, v = e.vis!;
    let x = v.x, z = v.z, y = 0;
    if (d.orbit) {
      const o = d.orbit;
      const a = this.time * o.speed + (o.phase ?? 0) * Math.PI * 2;
      x = o.cx + Math.cos(a) * o.r;
      z = o.cy + Math.sin(a) * o.r;
      y = o.h + Math.sin(a) * (o.tilt ?? 0);
    } else {
      const tr = d.track!;
      const pts = tr.pts, n = pts.length;
      let len = 0;
      for (let i = 0; i < n; i++) len += Math.hypot(pts[(i + 1) % n][0] - pts[i][0], pts[(i + 1) % n][1] - pts[i][1]);
      // people on foot wait for you rather than walk through you
      const pv = this.player.vis!, near = d.act && !tr.up && Math.hypot(pv.x - v.x, pv.z - v.z) < 1.05;
      if (near) e.held = (e.held ?? 0) + dt;
      else if (!e.held || (e.held -= dt * 2) <= 0) e.held = 0;
      if (!near || e.held! > 2.5) e.clock = (e.clock ?? 0) + dt;
      let s = (((e.clock! * tr.speed + (tr.phase ?? 0) * len) % len) + len) % len;
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (s <= l || i === n - 1) {
          const k = l ? s / l : 0;
          x = a[0] + (b[0] - a[0]) * k;
          z = a[1] + (b[1] - a[1]) * k;
          break;
        }
        s -= l;
      }
      const want = tr.sea ?? (this.tile(Math.round(x), Math.round(z))?.h ?? 0) + (tr.up ?? 0);
      y = tr.sea !== undefined ? want : v.y + (want - v.y) * Math.min(1, dt * 7);
    }
    if (d.faces) {
      // mirror the drawing so it looks where it is going
      const sx = (x - v.x) * Math.cos(this.rig.yaw) - (z - v.z) * Math.sin(this.rig.yaw);
      const right = sx > 0;
      if (Math.abs(sx) > dt * 0.12) e.turned = (e.turned ?? 0) + ((right === (d.faces === 'right') ? 0 : Math.PI) - (e.turned ?? 0)) * Math.min(1, dt * 8);
    }
    v.x = x;
    v.z = z;
    v.y = y;
    v.yOff = Math.sin(this.time * 2 + v.phase) * 0.06 * (d.bob ?? 1);
    v.lean = d.act ? 0 : Math.sin(this.time * 1.6 + v.phase) * 0.06 * (d.sway ?? 1);
    v.scale = 1;
    v.squash = 1;
    v.yaw = e.turned ?? 0;
    if (d.act) {
      v.yOff = 0;
      this.perform(d.act, v);
    }
    e.pos!.x = Math.round(x);
    e.pos!.y = Math.round(z);
  }

  /** Petals, leaves, snow, bubbles: a drifting volume of emoji that stays with the camera. */
  private syncWeather() {
    const w = this.data.weather;
    if (!w) return;
    const P = this.pieces, t = this.time, f = this.rig.target;
    const L = 30, H = 11;
    const n = this.RW0 < 30 ? Math.round(w.n * 0.7) : w.n;
    const frac = (k: number) => k - Math.floor(k);
    for (let i = 0; i < n; i++) {
      const r1 = frac(i * 0.754877), r2 = frac(i * 0.569840), r3 = frac(i * 0.323533 + 0.1), r4 = frac(i * 0.871 + 0.37);
      const sp = (w.speed ?? 1) * (0.7 + r4 * 0.6);
      const wind = (w.wind ?? 0.5) * t * (0.8 + r3 * 0.4);
      const sway = Math.sin(t * (0.6 + r4) + i) * 0.7;
      const x = frac((r1 * L + wind + sway - f.x) / L + 0.5) * L - L / 2 + f.x;
      const z = frac((r2 * L + wind * 0.4 - f.z) / L + 0.5) * L - L / 2 + f.z;
      const e = w.e(Math.round(x), Math.round(z), i);
      if (!e) continue;
      let k = w.kind === 'float' ? 0.12 + r3 * 0.3 + Math.sin(t * 0.5 * sp + i) * 0.05 : frac(r3 + (w.kind === 'fall' ? -1 : 1) * t * sp * 0.075);
      const y = f.y - 0.5 + k * H;
      // ease in and out at the top, the bottom and the sides of the volume
      const edge = Math.min(1, (L / 2 - Math.max(Math.abs(x - f.x), Math.abs(z - f.z))) / 3);
      const fade = w.kind === 'float' ? 0.5 + 0.5 * Math.sin(t * (1 + r4) + i * 2) : Math.min(1, k * 7, (1 - k) * 4);
      const size = (w.size ?? 0.3) * (0.75 + r4 * 0.5) * Math.max(0, Math.min(edge, fade));
      if (size < 0.03) continue;
      const spin = w.kind === 'fall' ? Math.sin(t * 1.3 + i) * 0.9 + i : 0;
      P.add(e, x, y, z, size, 1, spin, w.kind === 'fall' ? Math.sin(t * 1.7 + i * 1.3) * 0.9 : 0, 0, 1, 0, 1);
    }
  }

  private syncParticles(dt: number) {
    const P = this.pieces;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      if (p.t >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.g * dt;
      const drag = Math.exp(-1.1 * dt);
      p.vx *= drag;
      p.vz *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const k = p.t / p.life;
      P.add(p.e, p.x, p.y, p.z, p.size * Math.min(1, p.t * 9 + 0.2) * (1 - k * k * k), 1, p.r + p.t * 2, 0, 0, 1, 0, 1);
    }
  }

  private syncDrones(dt: number) {
    const s = this.data.drones?.(this.api) ?? null;
    if (!s) this.drones = null;
    else {
      if (this.drones?.s !== s) this.drones = new Drones(s);
      this.drones.draw(this.pieces, dt, this.rig.yaw);
    }
  }
  private syncPieces(dt: number) {
    const P = this.pieces;
    const fx = this.rig.target.x, fz = this.rig.target.z, far2 = (this.RW + 1) * (this.RW + 1);
    const pp = this.player.vis!;
    P.begin();
    for (const e of this.world.with('vis', 'glyph')) {
      const v = e.vis;
      if ((v.x - fx) * (v.x - fx) + (v.z - fz) * (v.z - fz) > far2) continue;
      const size = e.glyph.size * v.scale;
      const def = e.def;
      if (def?.flat) {
        P.add(e.glyph.e, v.x + (def.off?.[0] ?? 0), v.y + (def.off?.[1] ?? 0), v.z + (def.off?.[2] ?? 0), size, 1, 0, CameraRig.HOME_YAW + (def.spin ?? 0) * Math.PI * 2, v.flash, v.alpha, 0, 2, 0, typeof def.fx === 'string' ? finishIndex(def.fx) : 0);
        continue;
      }
      const o = def?.off ?? NO_OFF;
      P.add(e.glyph.e, v.x + o[0], v.y + o[1], v.z + o[2], size, v.squash, v.lean, v.yaw, v.flash, v.alpha, v.yOff, def && (def.ghost || def.off) ? 1 : 0, v.flip, def?.fx ? finishIndex(typeof def.fx === 'function' ? def.fx(this.api) : def.fx) : e === this.player ? finishIndex(this.settings.finish) : 0);
      if (def && !e.vanish && !this.busy) {
        const dx = v.x - pp.x, dz = v.z - pp.z;
        const d2 = dx * dx + dz * dz;
        let mark: string | null = null;
        if (def.mark && d2 < 150) mark = def.mark(this.api);
        if (!mark && def.talk && d2 < 6.5) mark = '💬';
        if (mark) {
          const bob = Math.sin(this.time * 3.2 + v.phase) * 0.05;
          P.add(mark, v.x, v.y, v.z, 0.42, 1, 0, 0, 0, 1, e.glyph.size * PIECE_SCALE * 0.82 + 0.12 + bob, 1);
        }
      }
    }
    if (this.pathGoal) {
      const g = this.pathGoal;
      const th = this.tile(g.x, g.y)?.h ?? 0;
      const top = this.entAt(g.x, g.y)?.glyph ? this.entAt(g.x, g.y)!.glyph!.size * PIECE_SCALE * 0.9 + 0.2 : 0.15;
      P.add('🔻', g.x, th, g.y, 0.36, 1, 0, this.time * 3, 0, 1, top + Math.abs(Math.sin(this.time * 5)) * 0.18, 1);
    }
    this.syncDrones(dt);
    this.syncWeather();
    this.syncParticles(dt);
    P.end();
  }
}
