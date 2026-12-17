/** Tiny synthesized sound kit — wooden, clicky, mechanical. No audio files. */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let volume = 0.6;
let noiseBuf: AudioBuffer | null = null;

function ac(): AudioContext | null {
  if (!ctx) {
    try {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function setVolume(v: number) {
  volume = v;
  if (master) master.gain.value = v;
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, when = 0, slide = 0) {
  const a = ac();
  if (!a || !master || volume <= 0) return;
  const t = a.currentTime + when;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function click(freq: number, dur: number, gain: number, when = 0) {
  const a = ac();
  if (!a || !master || !noiseBuf || volume <= 0) return;
  const t = a.currentTime + when;
  const s = a.createBufferSource();
  s.buffer = noiseBuf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 2.2;
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.2, dur + 0.02);
}

export type Voice = 'bell' | 'pluck' | 'horn' | 'string' | 'flute' | 'drum';

export const sfx = {
  unlock: () => {
    ac();
    startMusic();
  },
  /** piece drops into its column */
  sink: () => {
    click(900, 0.05, 0.25);
    tone(190, 0.07, 'sine', 0.22, 0, -70);
  },
  /** piece pops out of the next one */
  pop: () => {
    click(1500, 0.04, 0.2);
    tone(300 + Math.random() * 40, 0.09, 'triangle', 0.2, 0, 160);
  },
  bump: () => {
    tone(110, 0.1, 'sine', 0.3, 0, -40);
    click(400, 0.06, 0.2);
  },
  pickup: () => {
    tone(660, 0.09, 'triangle', 0.2);
    tone(990, 0.14, 'triangle', 0.2, 0.07);
  },
  talk: () => tone(420 + Math.random() * 180, 0.045, 'square', 0.045),
  select: () => click(2200, 0.03, 0.18),
  open: () => {
    click(1200, 0.05, 0.2);
    tone(520, 0.08, 'sine', 0.12, 0.02, 200);
  },
  join: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, i * 0.07));
    click(3000, 0.2, 0.08, 0.28);
  },
  fail: () => {
    tone(220, 0.12, 'sawtooth', 0.1, 0, -60);
    tone(180, 0.16, 'sawtooth', 0.1, 0.1, -60);
  },
  hurt: () => {
    tone(300, 0.2, 'sawtooth', 0.16, 0, -200);
    click(600, 0.1, 0.25);
  },
  heal: () => {
    tone(440, 0.12, 'sine', 0.2);
    tone(660, 0.2, 'sine', 0.2, 0.09);
  },
  portal: () => {
    for (let i = 0; i < 8; i++) click(500 + i * 220, 0.05, 0.14, i * 0.045);
    tone(140, 0.7, 'sine', 0.22, 0, 220);
  },
  rise: () => {
    for (let i = 0; i < 10; i++) click(1800 - i * 120, 0.04, 0.1, i * 0.05);
    tone(330, 0.5, 'sine', 0.12, 0.1, 330);
  },
  /**
   * A note from the current scene's own scale, so anything you touch is in tune
   * with the music (and with everything else you have just touched).
   */
  note: (deg: number, voice: Voice = 'bell', when = 0, gain = 1) => {
    const f = hz(degree(deg));
    if (voice === 'bell') {
      tone(f * 2, 1.5, 'sine', 0.16 * gain, when);
      tone(f * 5.4, 0.45, 'sine', 0.035 * gain, when);
      tone(f * 2, 1.1, 'sine', 0.05 * gain, when + 0.32);
    } else if (voice === 'pluck') {
      tone(f, 0.7, 'triangle', 0.24 * gain, when);
      tone(f * 2, 0.25, 'sine', 0.1 * gain, when);
    } else if (voice === 'horn') {
      tone(f / 2, 0.8, 'sawtooth', 0.06 * gain, when);
      tone(f, 0.75, 'triangle', 0.14 * gain, when);
    } else if (voice === 'string') {
      tone(f, 1.3, 'sawtooth', 0.04 * gain, when);
      tone(f * 1.005, 1.4, 'triangle', 0.13 * gain, when);
    } else if (voice === 'flute') {
      tone(f * 2, 0.9, 'sine', 0.2 * gain, when);
      click(4200, 0.12, 0.03 * gain, when);
    } else {
      tone(150, 0.22, 'sine', 0.5 * gain, when, -90);
      click(320, 0.09, 0.3 * gain, when);
    }
  },
  /** A soft boom and crackle, far off. */
  firework: () => {
    tone(90, 0.5, 'sine', 0.3, 0.35, -50);
    for (let i = 0; i < 9; i++) click(2500 + Math.random() * 3500, 0.05, 0.07, 0.45 + Math.random() * 0.6);
  },
  coin: () => {
    tone(1320, 0.07, 'square', 0.07);
    tone(1760, 0.16, 'square', 0.07, 0.06);
  },
  fanfare: () => {
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.4, 'triangle', 0.16, i * 0.11));
  },
};

// ---------------------------------------------------------------- music
//
// Calm generative music, no audio files: a slow pad that drifts between a few
// chords, a soft bass note under each, and sparse bell-like notes picked from
// the same scale and washed through an echo. Each scene has its own key and
// scale, so places sound different without any of them being a "tune".

let musicVol = 0.4;
let musicGain: GainNode | null = null;
let echoIn: GainNode | null = null;
let musicTimer = 0;
let nextBar = 0;
let bar = 0;
let mood = { root: 60, scale: [0, 2, 4, 7, 9], bar: 5.2, bright: 1 };
let lastNote = 2;

const MOODS: Record<string, Partial<typeof mood>> = {
  // the year around the mountain: Japanese pentatonic scales, one per season
  year: { root: 62, scale: [0, 2, 5, 7, 9], bar: 5.8 },
  spring: { root: 64, scale: [0, 2, 4, 7, 9], bar: 5.6, bright: 1.2 },
  summer: { root: 62, scale: [0, 3, 5, 7, 10], bar: 5.2 },
  autumn: { root: 57, scale: [0, 2, 3, 7, 8], bar: 6.2, bright: 0.9 },
  winter: { root: 59, scale: [0, 1, 5, 7, 8], bar: 7.4, bright: 1.3 },
  teahouse: { root: 60, scale: [0, 2, 3, 7, 8], bar: 7.0, bright: 0.7 },
  // the drowned hour: one tune, remembered five ways
  vesper: { root: 57, scale: [0, 2, 3, 5, 7, 9, 10], bar: 6.6, bright: 0.8 },
  glasshouse: { root: 59, scale: [0, 2, 3, 7, 8], bar: 7.2, bright: 1.1 },
  archive: { root: 52, scale: [0, 1, 5, 7, 8], bar: 7.8, bright: 0.6 },
  drowned: { root: 54, scale: [0, 2, 3, 7, 9], bar: 8.0, bright: 0.7 },
  light: { root: 57, scale: [0, 2, 4, 7, 9, 11], bar: 6.2, bright: 1.1 },
  workshop: { root: 63, scale: [0, 2, 4, 6, 7, 9, 11], bar: 5.4 },
  // what the river carries: climbing down, from thin air to salt
  wood: { root: 60, scale: [0, 2, 4, 7, 9, 11], bar: 8.2, bright: 0.9 },
  kitchen: { root: 55, scale: [0, 2, 4, 7, 9], bar: 9.0, bright: 0.55 },
  // ten thousand lights: one pentatonic scale, started from a different note each time
  lane: { root: 62, scale: [0, 2, 4, 7, 9], bar: 4.6, bright: 1.1 },
  palace: { root: 57, scale: [0, 2, 5, 7, 9], bar: 7.4, bright: 0.8 },
  cliffs: { root: 64, scale: [0, 3, 5, 7, 10], bar: 7.0, bright: 1.2 },
  neon: { root: 60, scale: [0, 2, 5, 7, 10], bar: 3.8, bright: 1.3 },
  train: { root: 55, scale: [0, 2, 4, 7, 9], bar: 5.6, bright: 0.8 },
  source: { root: 66, scale: [0, 2, 5, 7, 9], bar: 7.0, bright: 1.4 },
  ridge: { root: 64, scale: [0, 2, 4, 6, 7, 9, 11], bar: 5.6, bright: 1.3 },
  hollow: { root: 51, scale: [0, 3, 5, 7, 10], bar: 8.2, bright: 0.5 },
  rootmother: { root: 58, scale: [0, 2, 3, 7, 9], bar: 7.0, bright: 0.9 },
  rapids: { root: 62, scale: [0, 2, 4, 7, 9], bar: 3.4, bright: 1.1 },
  saltsea: { root: 60, scale: [0, 2, 4, 7, 9, 11], bar: 8.4, bright: 1.2 },
  // the small hours: lullabies
  bedroom: { root: 65, scale: [0, 2, 4, 7, 9], bar: 6.4, bright: 0.8 },
  observatory: { root: 61, scale: [0, 2, 4, 6, 7, 9, 11], bar: 7.0, bright: 1.2 },
  spectrum: { root: 60, scale: [0, 2, 4, 5, 7, 9, 11], bar: 5.4, bright: 1.1 },
  concert: { root: 62, scale: [0, 2, 4, 7, 9], bar: 5.0 },
  deep: { root: 56, scale: [0, 2, 3, 5, 7, 10], bar: 7.6, bright: 0.7 },
  cake: { root: 67, scale: [0, 2, 4, 7, 9], bar: 4.6, bright: 1.1 },
  hamlet: { root: 60, scale: [0, 2, 4, 7, 9] }, // C major pentatonic: home
  woods: { root: 62, scale: [0, 2, 3, 7, 9], bar: 5.8 }, // D dorian-ish: leafy
  castle: { root: 65, scale: [0, 2, 4, 6, 7, 9, 11], bar: 5.4 }, // F lydian: grand, floating
  caverns: { root: 57, scale: [0, 3, 5, 7, 10], bar: 6.4, bright: 0.6 }, // A minor pentatonic: deep
  cove: { root: 67, scale: [0, 2, 4, 7, 9, 11], bar: 5.0 }, // G major: breezy
  width: { root: 64, scale: [0, 2, 5, 7, 9], bar: 6.8, bright: 1.3 }, // E suspended: weightless
  bazaar: { root: 62, scale: [0, 2, 4, 5, 7, 9, 10], bar: 4.6 }, // D mixolydian: sunny, busy
  wilds: { root: 60, scale: [0, 2, 4, 7, 9, 11], bar: 6.0 }, // C major 7: wide open
  moon: { root: 59, scale: [0, 2, 3, 7, 8], bar: 7.2, bright: 1.4 }, // B minor, sparse: far away
};

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
/** The nth degree of the current scale, counted from the root (may run past an octave, or below it). */
const degree = (n: number) => {
  const sc = mood.scale, len = sc.length;
  const oct = Math.floor(n / len);
  return mood.root + oct * 12 + sc[((n % len) + len) % len];
};

function musicBus(a: AudioContext) {
  if (musicGain) return;
  musicGain = a.createGain();
  musicGain.gain.value = musicVol * 0.55;
  musicGain.connect(a.destination);
  // one echo for everything melodic
  echoIn = a.createGain();
  const delay = a.createDelay(1.5);
  delay.delayTime.value = 0.47;
  const fb = a.createGain();
  fb.gain.value = 0.42;
  const damp = a.createBiquadFilter();
  damp.type = 'lowpass';
  damp.frequency.value = 1800;
  echoIn.connect(delay);
  delay.connect(damp).connect(fb).connect(delay);
  damp.connect(musicGain);
  echoIn.connect(musicGain);
}

function voice(a: AudioContext, freq: number, t: number, dur: number, gain: number, type: OscillatorType, attack: number, out: AudioNode, cutoff = 0) {
  t = Math.max(a.currentTime + 0.01, t);
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.detune.value = (Math.random() - 0.5) * 9;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.setTargetAtTime(0.0001, t + Math.max(attack, dur * 0.55), dur * 0.28);
  if (cutoff) {
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    o.connect(f).connect(g);
  } else o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + dur * 2.2 + 0.2);
}

/** Chords as scale degrees: gentle moves that never feel like they resolve too hard. */
const CHORDS = [[0, 2, 4], [3, 5, 7], [1, 3, 5], [4, 6, 8], [0, 2, 4], [2, 4, 6], [3, 5, 7], [-1, 1, 3]];

function scheduleBar(a: AudioContext, t: number) {
  if (!musicGain || !echoIn) return;
  const len = mood.bar;
  const chord = CHORDS[bar % CHORDS.length];
  // pad: three soft voices an octave down, slow in, slow out, overlapping the next bar
  for (const d of chord) voice(a, hz(degree(d) - 12), t, len * 1.25, 0.055, 'triangle', len * 0.32, musicGain, 900 * mood.bright);
  voice(a, hz(degree(chord[0]) - 24), t, len * 1.1, 0.09, 'sine', len * 0.2, musicGain);
  // bells: a handful of notes on a loose grid, mostly stepping to neighbours
  const slots = 8;
  for (let i = 0; i < slots; i++) {
    const strong = i % 4 === 0;
    if (Math.random() > (strong ? 0.66 : 0.32)) continue;
    const step = [-2, -1, -1, 1, 1, 2, 3][Math.floor(Math.random() * 7)];
    lastNote = Math.max(0, Math.min(mood.scale.length * 2, lastNote + step));
    // lean on chord tones when the beat is strong
    const n = strong ? chord[Math.floor(Math.random() * 3)] + (Math.random() < 0.5 ? mood.scale.length : 0) : lastNote;
    const when = t + (i / slots) * len + (Math.random() - 0.5) * 0.05;
    voice(a, hz(degree(n) + 12), when, 1.5, 0.05 * mood.bright, 'sine', 0.012, echoIn);
    voice(a, hz(degree(n) + 24), when, 0.6, 0.012 * mood.bright, 'sine', 0.008, echoIn);
  }
  bar++;
}

function musicTick() {
  const a = ctx;
  if (!a || a.state !== 'running' || musicVol <= 0 || document.hidden) return;
  musicBus(a);
  if (nextBar < a.currentTime) nextBar = a.currentTime + 0.25;
  while (nextBar < a.currentTime + 1.2) {
    scheduleBar(a, nextBar);
    nextBar += mood.bar;
  }
}

/** Begin (idempotent). Browsers only allow sound after a first tap or key, so this is called from there. */
export function startMusic() {
  if (musicTimer || !ac()) return;
  musicTimer = window.setInterval(musicTick, 300);
  musicTick();
}

export function setMusicVolume(v: number) {
  musicVol = v;
  if (musicGain && ctx) musicGain.gain.setTargetAtTime(v * 0.55, ctx.currentTime, 0.25);
}

/** Change key and pace for a scene. The change lands on the next bar, so it never jolts. */
export function setMusicMood(scene: string) {
  mood = { root: 60, scale: [0, 2, 4, 7, 9], bar: 5.2, bright: 1, ...MOODS[scene] };
  lastNote = 2;
}
