import type { Surf } from '../engine/terrain';

export interface Tile {
  h: number;
  color: number;
  surf: Surf;
  walk: boolean;
  /** A column that moves when a story flag is set: bridges that rise, stairs that appear. */
  lift?: { flag: string; h: number; color?: number; walk?: boolean; surf?: Surf };
}

export interface ShopStock {
  /** What the keeper sells: [item, price]. */
  sells: [string, number][];
  /** Will they buy from you? true = anything with a value. */
  buys?: boolean;
  blurb?: string;
}

/** One cell of endless, procedurally generated world. */
export interface GenCell {
  tile: Tile | null;
  ent?: EntDef | null;
}

export interface Speaker {
  e: string;
  name: string;
}

/** What dialogue scripts and triggers can do to the game. */
export interface G {
  flag(k: string): boolean;
  set(k: string, v?: boolean): void;
  has(item: string, n?: number): boolean;
  count(item: string): number;
  give(item: string, n?: number): void;
  take(item: string, n?: number): void;
  say(who: Speaker | null, text: string): Promise<void>;
  choose(who: Speaker | null, text: string, options: string[]): Promise<number>;
  toast(text: string, icon?: string): void;
  heal(n: number): void;
  hurt(n: number): void;
  addHeart(): void;
  learn(recipeId: string): void;
  travel(scene: string, spawn: string): void;
  /** Re-evaluate which entities exist / how they look after flags change. */
  refresh(): void;
  celebrate(): void;
  coins(): number;
  earn(n: number): void;
  /** Spend coins; false (and nothing happens) if you can't afford it. */
  pay(n: number): boolean;
  shop(who: Speaker, stock: ShopStock): Promise<void>;
  /** Small persistent counters (orders filled, crops planted…). */
  num(k: string): number;
  setNum(k: string, v: number): void;
  /** How many different things you have ever held. */
  seen(): number;
  words(): number;
  steps(): number;
  where(): { scene: string; x: number; y: number };
  /** Hop to another tile of the same scene. */
  warp(x: number, y: number): void;
  /** A companion trots after you. */
  follow(emoji: string | null): void;
  rand(): number;
}

export type Say = (text: string) => Promise<void>;
export type TalkFn = (g: G, say: Say, me: Speaker) => Promise<void> | void;

export interface EntDef {
  key?: string;
  e: string;
  x: number;
  y: number;
  size?: number;
  name?: string;
  /** Walk-through decoration (tiny sprigs, flowers). Default is solid. */
  ghost?: boolean;
  /** Picking this up gives the item (defaults to its emoji). */
  item?: string | true;
  /** Stays in the world after pickup (an endless source). */
  endless?: boolean;
  talk?: TalkFn;
  portal?: { to: string; spawn: string };
  wander?: number;
  hurt?: number;
  sway?: number;
  bob?: number;
  when?: (g: G) => boolean;
  look?: (g: G) => string;
  mark?: (g: G) => string | null;
  /** Coins scooped up on touch. */
  coin?: number;
  /** Can be shoved one tile by walking into it. */
  push?: boolean;
}

export interface Trigger {
  portal?: { to: string; spawn: string };
  run?: (g: G) => void;
  /** Pressure plate: this flag is set while something stands here. */
  plate?: string;
  /** …and stays set once pressed. */
  latch?: boolean;
}

export interface SceneData {
  id: string;
  name: string;
  tagline: string;
  bg: number;
  /** CSS colour for the vignette drawn over the canvas edges. */
  vignette: string;
  ambient: number;
  w: number;
  h: number;
  tiles: (Tile | null)[];
  ents: EntDef[];
  spawns: Record<string, [number, number]>;
  triggers: Record<number, Trigger>;
  /** Everything outside the authored grid (or, for endless scenes, everything). */
  gen?: (x: number, y: number) => GenCell;
  /** Generated cells are playable: the scene has no bounds. */
  infinite?: boolean;
  /** Called each time the player lands on a tile. */
  onStep?: (g: G, x: number, y: number) => void;
}

export interface Components {
  key: string;
  def: EntDef;
  pos: { x: number; y: number };
  glyph: { e: string; size: number };
  vis: { x: number; y: number; z: number; squash: number; lean: number; flash: number; alpha: number; yOff: number; phase: number; scale: number; yaw: number; flip: number };
  solid: true;
  player: true;
  motion: { fx: number; fy: number; fh: number; tx: number; ty: number; th: number; t: number; dur: number; swapped: boolean; style?: MoveStyle; lean?: number };
  // (MoveStyle is declared at the bottom of this file)
  wander: { r: number; hx: number; hy: number; next: number };
  shake: { t: number; amp: number };
  pop: { t: number };
  vanish: { t: number };
  remote: { id: string; name: string };
  follower: true;
}

/** How one step is animated. */
export type MoveStyle = 'skip' | 'hop' | 'dive' | 'twirl' | 'cartwheel' | 'flip' | 'leap' | 'slide';
