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

export const sfx = {
  unlock: () => void ac(),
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
  coin: () => {
    tone(1320, 0.07, 'square', 0.07);
    tone(1760, 0.16, 'square', 0.07, 0.06);
  },
  fanfare: () => {
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.4, 'triangle', 0.16, i * 0.11));
  },
};
