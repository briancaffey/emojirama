import type { Surf } from '../engine/terrain';
import type { Voice } from '../engine/audio';
import type { Text } from '../i18n';
import type { Film, Frame, PlayOpts } from './cinema';
import type { DroneShow } from './drones';

export interface Tile {
  h: number;
  color: number;
  surf: Surf;
  walk: boolean;
  /** A slim post (tree trunk, pillar) standing on ordinary ground. `h` is its top. */
  post?: { base: number; color: number; width: number; surf?: Surf };
  /** Writing on the column: a sign on top, a run of signs down the sides. `glow` is how brightly it answers as you pass; `paint` keeps an emoji's own colours. */
  glyph?: { top?: string; side?: string[]; glow?: number; paint?: boolean; /** The side signs are a sentence: shown once each, top to bottom. */ read?: boolean };
  /** An emoji inside the column (`h` is the height of its middle). Columns given the same one share it, so it can be as big as you like. Gone once `until` is set. */
  inside?: Inside;
  /** A column that moves when a story flag is set: bridges that rise, stairs that appear. */
  lift?: { flag: string; h: number; color?: number; walk?: boolean; surf?: Surf };
}

export interface Inside {
  e: string;
  x: number;
  y: number;
  h: number;
  size: number;
  /** 0 = held fast; 1 = drifting, as if in water. */
  stir?: number;
  until?: string;
  /** Not inside but on it: standing off the south or east face, or up out of the top, `size` tiles across. */
  face?: 'south' | 'east' | 'top';
  /** For writing on a face, how much it lights up (0..1). */
  glow?: number;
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
  name: Text;
}

/** What dialogue scripts and triggers can do to the game. */
export interface G {
  flag(k: string): boolean;
  set(k: string, v?: boolean): void;
  has(item: string, n?: number): boolean;
  count(item: string): number;
  give(item: string, n?: number): void;
  take(item: string, n?: number): void;
  say(who: Speaker | null, text: Text): Promise<void>;
  choose(who: Speaker | null, text: Text, options: Text[]): Promise<number>;
  toast(text: Text, icon?: string): void;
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
  // ---- little delights: none of these stop the player
  /** Throw a handful of emoji into the air. */
  burst(x: number, y: number, emoji: string[], n?: number, o?: BurstOpts): void;
  /** A ring that lifts the whole board as it travels outward. */
  ripple(x: number, y: number, amp?: number): void;
  /** A note in the scene's own scale. */
  note(degree: number, voice?: Voice, when?: number): void;
  firework(x: number, y: number, emoji?: string[]): void;
  /** Shiver everything that belongs to a group (a whole tree, say). */
  nudge(group: string): void;
  /** Do something in a moment. Dropped if the scene changes first. */
  after(seconds: number, fn: () => void): void;
  // ---- telling a story
  wait(seconds: number): Promise<void>;
  /** Point the camera somewhere, letterboxed, until `unlook`. Resolves when it has had time to arrive. */
  look(x: number, y: number, o?: Shot): Promise<void>;
  unlook(): void;
  /** Large words over the world. */
  title(name: Text, tagline: Text): void;
  /** Words along the bottom that come and go and don't stop anything. */
  caption(text: Text, seconds?: number): void;
  /** Roll a film (see game/cinema.ts). */
  play(film: Film, o?: PlayOpts): Promise<void>;
  /** One long leap through the air to another tile. */
  glide(x: number, y: number, high?: number, seconds?: number): void;
  /** Set out the Workshop's bench again. */
  rebench(): void;
  /** Have you stood within r tiles of here? */
  stoodNear(x: number, y: number, r: number): boolean;
}

export interface Shot {
  dist?: number;
  yaw?: number;
  pitch?: number;
  /** Seconds to hold before carrying on. */
  hold?: number;
  up?: number;
}

/** The light in a place. Anything left out falls back to the scene's plain settings. */
export interface Look {
  sky?: [number, number];
  stars?: number;
  tint?: number;
  /** 0 = day, 1 = only what a lamp reaches. */
  dark?: number;
  /** Radius of the light you carry. */
  lamp?: number;
  lampColor?: number;
  aurora?: number;
  /** A moon or sun: bearing in turns, height up the screen, radius, brightness, colour. */
  disc?: [number, number, number, number, number?];
  vignette?: string;
}

export interface BurstOpts {
  /** Height above the tile to start from. */
  up?: number;
  speed?: number;
  gravity?: number;
  size?: number;
  life?: number;
}

/** What is falling, rising or floating in the air. */
export interface Weather {
  n: number;
  e: (x: number, y: number, i: number) => string | null;
  kind: 'fall' | 'rise' | 'float';
  size?: number;
  speed?: number;
  wind?: number;
}

export type Say = (text: Text) => Promise<void>;
export type TalkFn = (g: G, say: Say, me: Speaker) => Promise<void> | void;

export interface EntDef {
  key?: string;
  e: string;
  x: number;
  y: number;
  size?: number;
  name?: Text;
  /** Something it does with itself: a name from game/acts.ts. */
  act?: string;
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
  /** Nudge off the tile centre: across, up, down the board. For sculptures made of many emoji. */
  off?: [number, number, number];
  /** Lies flat on its tile, like an inlay. */
  flat?: boolean;
  /** Turn for flat pieces, in turns (0..1). */
  spin?: number;
  /** A quick response to being touched. Doesn't stop the player. */
  poke?: (g: G, e: { x: number; y: number }) => void;
  /** Can be touched from well below (trees on tall trunks). */
  tall?: boolean;
  /** Pieces that shiver together. */
  group?: string;
  /** Travels round a loop of points forever. `up` is height above the ground; `sea` pins it to one height. */
  track?: { pts: [number, number][]; speed: number; phase?: number; up?: number; sea?: number };
  /** Circles a point forever. */
  orbit?: { cx: number; cy: number; r: number; speed: number; phase?: number; h: number; tilt?: number };
  /** Which way the drawing faces, so movers can be mirrored to look where they're going. */
  faces?: 'left' | 'right';
  /** What it is made of: a finish from engine/finishes.ts. May depend on the story. */
  fx?: string | ((g: G) => string);
  /** It gives light this far in the dark. */
  glow?: number;
  /** Worth a mark on the map. */
  landmark?: boolean;
  /** Appears when the ground beneath it wakes (see SceneData.bloom). */
  bloom?: boolean;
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
  name: Text;
  tagline: Text;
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
  /** Backdrop gradient: [at the horizon, at the bottom]. Defaults to `bg`. */
  sky?: [number, number];
  /** …which may depend on where you are standing. */
  skyAt?: (x: number, y: number) => [number, number];
  stars?: number;
  /** Multiplies every piece's colour, to seat them in the scene's light. */
  tint?: number;
  weather?: Weather;
  cam?: { pitch?: number; dist?: number; yaw?: number; /** The player can't swing it. */ lock?: boolean };
  /** …which may change with where you stand. */
  camAt?: (x: number, y: number) => { pitch?: number; dist?: number; yaw?: number } | null;
  /** Framings that take over while you're inside them: a street shot low, a square seen from the front. The first that fits wins. */
  frames?: CamZone[];
  /** How this place introduces itself. Return null for no opening; leave it out for an ordinary one. */
  opening?: (g: G, spawn: string, first: boolean) => Film | null;
  /** Lights in the sky that spell things. */
  drones?: (g: G) => DroneShow | null;
  /** The light here; may depend on the story. */
  look?: Look | ((g: G) => Look);
  /** How the ground changes once you have passed, and how far around you. */
  bloom?: { r: number; tile: (x: number, y: number) => Partial<Pick<Tile, 'h' | 'color' | 'surf'>> | null };
  /** Land past the map you may wander into before the mist turns you round. */
  wild?: number;
  /** The ground carries you along +y until this row; you only steer. */
  run?: { to: number; pace: number };
  /** Called once each time you arrive. */
  onEnter?: (g: G) => void | Promise<void>;
  /** Something that happens by itself every so often, whether or not anyone is moving. */
  pulse?: { every: number; fn: (g: G) => void };
  /** Extra tiles of visibility. */
  far?: number;
}

export interface CamZone {
  /** x0, y0, x1, y1, inclusive. */
  box: [number, number, number, number];
  frame: Omit<Frame, 'on'>;
  when?: (g: G) => boolean;
}

export interface Components {
  key: string;
  def: EntDef;
  pos: { x: number; y: number };
  glyph: { e: string; size: number };
  vis: { x: number; y: number; z: number; squash: number; lean: number; flash: number; alpha: number; yOff: number; phase: number; scale: number; yaw: number; flip: number };
  solid: true;
  player: true;
  motion: { fx: number; fy: number; fh: number; tx: number; ty: number; th: number; t: number; dur: number; swapped: boolean; style?: MoveStyle; lean?: number; high?: number; done?: () => void };
  /** How far along its track it is, in seconds. */
  clock: number;
  /** How long a walker has been waiting for you to move, and which way it has turned. */
  held: number;
  turned: number;
  // (MoveStyle is declared at the bottom of this file)
  wander: { r: number; hx: number; hy: number; next: number };
  shake: { t: number; amp: number };
  pop: { t: number };
  vanish: { t: number };
  remote: { id: string; name: string };
  follower: true;
}

/** How one step is animated. */
export type MoveStyle = 'skip' | 'hop' | 'dive' | 'twirl' | 'cartwheel' | 'flip' | 'leap' | 'slide' | 'glide' | 'run' | 'ride';
