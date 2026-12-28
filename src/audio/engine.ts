/**
 * All sound is synthesised here with Web Audio, so there are no files to load and nothing to license.
 * The context is created on the first tap, which is what browser autoplay rules require.
 */
type Ctx = AudioContext;
let ctx: Ctx | null = null;
let sfxBus: GainNode, musicBus: GainNode, noiseBuf: AudioBuffer;
let soundOn = true, musicOn = true;
let timer: ReturnType<typeof setInterval> | null = null;
let step = 0, nextAt = 0, lively = false;
/** 0 calm, 1 busy, 2 on a roll, 3 frantic. */
let intensity = 0;
/** Where new sounds go: the flat bus, or a panner placed in the scene. */
let out: AudioNode | null = null;
const panners = new Map<string, PannerNode>();

const MUSIC_LEVEL = 0.34;

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const master = ctx.createDynamicsCompressor();
    master.threshold.value = -14; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); musicBus = ctx.createGain();
    sfxBus.gain.value = soundOn ? 0.9 : 0; musicBus.gain.value = musicOn ? MUSIC_LEVEL : 0;
    sfxBus.connect(master); musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startAmbience();
    nextAt = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 60);
  }
  if (ctx.state === 'suspended') void ctx.resume();
}
export function setSound(on: boolean) { soundOn = on; if (ctx) sfxBus.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.03); }
export function setMusic(on: boolean) { musicOn = on; if (ctx) musicBus.gain.setTargetAtTime(on ? MUSIC_LEVEL : 0, ctx.currentTime, 0.08); }
/** Rounds add the busier drum part. */
export function setLively(on: boolean) { lively = on; }
export function suspendAudio(hidden: boolean) {
  if (!ctx) return;
  if (hidden) void ctx.suspend(); else { void ctx.resume(); nextAt = Math.max(nextAt, ctx.currentTime + 0.05); }
}
export function disposeAudio() { if (timer) clearInterval(timer); timer = null; void ctx?.close(); ctx = null; panners.clear(); }
export function setIntensity(n: number) { intensity = n; }

export type P3 = [number, number, number];
/** The ears sit where the camera is behind the counter. */
function panner(at: P3) {
  const key = at.map((n) => n.toFixed(1)).join();
  let p = panners.get(key);
  if (!p) {
    p = ctx!.createPanner();
    p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 3.2; p.rolloffFactor = 0.8;
    p.positionX.value = at[0]; p.positionY.value = at[1] - 2.2; p.positionZ.value = at[2] - 3;
    p.connect(sfxBus); panners.set(key, p);
  }
  return p;
}
/** Plays `f` from a point in the world. */
export function spatial(at: P3, f: () => void) {
  if (!ctx) return;
  out = panner(at);
  f();
  out = null;
}

interface Tone { f: number; to?: number; type?: OscillatorType; at?: number; dur?: number; vol?: number; attack?: number; bus?: GainNode }
function tone({ f, to, type = 'sine', at = 0, dur = 0.2, vol = 0.3, attack = 0.004, bus }: Tone) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus ?? out ?? sfxBus); o.start(t); o.stop(t + dur + 0.03);
}
interface Hiss { at?: number; dur?: number; vol?: number; f: number; to?: number; q?: number; type?: BiquadFilterType; bus?: GainNode }
function hiss({ at = 0, dur = 0.1, vol = 0.3, f, to, q = 1, type = 'bandpass', bus }: Hiss) {
  if (!ctx) return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t);
  if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(bus ?? out ?? sfxBus); s.start(t, Math.random() * 1.5, dur + 0.05);
}
const bell = (f: number, at = 0, vol = 0.16, dur = 0.5) => { tone({ f, at, dur, vol }); tone({ f: f * 2.76, at, dur: dur * 0.5, vol: vol * 0.35 }); };

export const sfx = {
  click: () => { tone({ f: 620, to: 380, type: 'triangle', dur: 0.07, vol: 0.22 }); hiss({ f: 3000, dur: 0.02, vol: 0.12 }); },
  pick: () => { tone({ f: 320, to: 760, type: 'triangle', dur: 0.12, vol: 0.2 }); hiss({ f: 2600, dur: 0.05, vol: 0.14 }); },
  crack: () => { for (let i = 0; i < 7; i++) hiss({ at: i * 0.013 + Math.random() * 0.014, f: 2200 + Math.random() * 3800, q: 2.5, dur: 0.03 + Math.random() * 0.035, vol: 0.75 - i * 0.07 }); tone({ f: 210, to: 90, type: 'square', dur: 0.05, vol: 0.14 }); },
  plop: () => { for (let i = 0; i < 3; i++) tone({ f: 250 + Math.random() * 90, to: 120, at: 0.16 + i * 0.05, dur: 0.08, vol: 0.26 }); hiss({ at: 0.16, f: 900, dur: 0.07, vol: 0.18 }); },
  sprinkle: () => { for (let i = 0; i < 9; i++) hiss({ at: 0.1 + i * 0.022, f: 5200 + Math.random() * 2600, q: 5, dur: 0.025, vol: 0.32 }); },
  squeeze: () => { tone({ f: 180, to: 420, type: 'sawtooth', dur: 0.16, vol: 0.05 }); tone({ f: 420, to: 200, at: 0.17, dur: 0.09, vol: 0.2 }); },
  pour: () => { hiss({ at: 0.12, f: 700, to: 1900, q: 1.4, dur: 0.42, vol: 0.32 }); for (let i = 0; i < 9; i++) tone({ f: 420 + i * 55 + Math.random() * 110, to: 780 + i * 60, at: 0.18 + i * 0.038, dur: 0.05, vol: 0.085 }); },
  munch: () => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) hiss({ at: 0.36 + i * 0.15 + j * 0.018, f: 1500 + Math.random() * 2600, q: 2, dur: 0.045, vol: 0.4 - i * 0.09 }); },
  happy: () => [523, 659, 784].forEach((f, i) => bell(f, 0.4 + i * 0.07, 0.15, 0.35)),
  perfect: () => [523, 659, 784, 1047].forEach((f, i) => bell(f, 0.4 + i * 0.065, 0.17, 0.5)),
  wrong: () => { tone({ f: 233, to: 185, type: 'sawtooth', at: 0.34, dur: 0.2, vol: 0.13 }); tone({ f: 175, to: 98, type: 'sawtooth', at: 0.54, dur: 0.38, vol: 0.13 }); },
  coin: (i = 0) => { tone({ f: 1319, at: 0.95 + i * 0.06, dur: 0.05, vol: 0.1, type: 'square' }); tone({ f: 1976, at: 1.0 + i * 0.06, dur: 0.2, vol: 0.085, type: 'square' }); },
  arrive: () => { bell(1175, 0, 0.09, 0.35); bell(1568, 0.1, 0.09, 0.45); },
  leave: () => [392, 349, 311, 247].forEach((f, i) => tone({ f, to: f * 0.94, type: 'triangle', at: i * 0.13, dur: 0.17, vol: 0.22 })),
  confused: () => { tone({ f: 440, to: 700, at: 0, dur: 0.16, vol: 0.18, type: 'triangle' }); tone({ f: 520, to: 880, at: 0.18, dur: 0.2, vol: 0.18, type: 'triangle' }); },
  deny: () => { tone({ f: 170, type: 'square', dur: 0.06, vol: 0.09 }); tone({ f: 140, type: 'square', at: 0.08, dur: 0.08, vol: 0.09 }); },
  trash: () => { hiss({ f: 1300, to: 380, dur: 0.16, vol: 0.3 }); tone({ f: 130, to: 70, at: 0.22, dur: 0.14, vol: 0.35 }); },
  combo: (n: number) => { const r = 392 * 2 ** (Math.min(n, 12) / 24); [1, 1.25, 1.5, 2].forEach((k, i) => tone({ f: r * k, at: 0.42 + i * 0.05, dur: 0.24, vol: 0.13, type: 'triangle' })); dhol(0.42); dhol(0.56); dhol(0.64); },
  count: (n: number) => { if (n > 0) { bell(660, 0, 0.18, 0.25); dhol(0); } else { [784, 988, 1319].forEach((f, i) => bell(f, i * 0.05, 0.18, 0.5)); dhol(0); dhol(0.1); dhol(0.2); } },
  hover: () => tone({ f: 880, to: 990, dur: 0.035, vol: 0.05, type: 'triangle' }),
  step: () => { hiss({ f: 420 + Math.random() * 200, q: 1.5, dur: 0.05, vol: 0.13 }); tone({ f: 85, to: 55, dur: 0.05, vol: 0.09 }); },
  crumbs: () => { for (let i = 0; i < 5; i++) hiss({ at: 0.22 + Math.random() * 0.25, f: 3500 + Math.random() * 3000, q: 4, dur: 0.012, vol: 0.14 }); },
  drips: () => { for (let i = 0; i < 4; i++) tone({ f: 900 + Math.random() * 500, to: 1600, at: 0.55 + i * 0.09 + Math.random() * 0.04, dur: 0.04, vol: 0.05 }); },
  thump: () => tone({ f: 130, to: 48, dur: 0.11, vol: 0.3 }),
  clink: () => { for (let i = 0; i < 4; i++) bell(2100 + Math.random() * 500, 0.75 + i * 0.07 + Math.random() * 0.03, 0.04, 0.09); },
  buy: () => [784, 988, 1175, 1568].forEach((f, i) => bell(f, i * 0.06, 0.14, 0.3)),
  chime: () => { [1047, 1319, 1568, 2093].forEach((f, i) => bell(f, 0.1 + i * 0.08, 0.12, 0.6)); dhol(0.1); },
  bonus: () => { bell(1568, 0.5, 0.13, 0.2); bell(2093, 0.58, 0.13, 0.35); },
  horn: () => { for (const at of [0, 0.2]) { tone({ f: 415, at, dur: 0.14, vol: 0.14, type: 'square' }); tone({ f: 330, at, dur: 0.14, vol: 0.1, type: 'square' }); } },
  bird: () => { for (let i = 0; i < 3; i++) tone({ f: 2600 + Math.random() * 600, to: 3600, at: i * 0.11, dur: 0.06, vol: 0.035 }); },
  cycleBell: () => { bell(2350, 0, 0.06, 0.25); bell(2350, 0.14, 0.06, 0.4); },
  tick: () => tone({ f: 1250, dur: 0.05, vol: 0.13, type: 'square' }),
  over: (won: boolean) => { (won ? [523, 659, 784, 1047, 1319] : [659, 587, 523, 440, 392]).forEach((f, i) => bell(f, i * 0.13, 0.2, 0.7)); dhol(0); dhol(0.26); dhol(0.52); },
};
const dhol = (at: number) => { tone({ f: 150, to: 52, at, dur: 0.2, vol: 0.5 }); hiss({ at, f: 1900, dur: 0.04, vol: 0.16 }); };

/** Street murmur, a sizzling tawa and the odd distant horn. */
function startAmbience() {
  if (!ctx) return;
  const layer = (f: number, q: number, vol: number, rate: number, wobble: number) => {
    const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), g = ctx!.createGain(), l = ctx!.createOscillator(), lg = ctx!.createGain();
    s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = rate; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
    g.gain.value = vol; l.frequency.value = wobble; lg.gain.value = vol * 0.45;
    s.connect(b).connect(g).connect(sfxBus); l.connect(lg).connect(g.gain); s.start(); l.start();
  };
  layer(420, 0.8, 0.034, 0.5, 0.31); layer(850, 1.6, 0.016, 0.7, 0.83); layer(6200, 0.7, 0.0045, 1, 0.17);
}

// ---- Music: an original eight-beat keherwa groove with a plucked tune over a drone. ----
const SA = 293.66; // D
const note = (n: number) => SA * 2 ** (n / 12);
const TUNE: (number | null)[] = [
  0, null, 4, 5, 7, null, 7, 9, 10, 9, 7, null, 5, 4, null, 2,
  0, null, 4, 5, 7, null, 12, null, 10, 9, 7, 5, 4, null, null, null,
  7, 7, null, 9, 10, null, 12, 10, 9, null, 7, 9, 7, 5, 4, null,
  5, null, 4, 2, 4, null, 5, 4, 2, null, -2, null, 0, null, null, null,
];
const DRUM = ['D', '', 'g', 't', 'n', '', 'k', 'd', 'D', '', 'g', 'n', 'D', 'k', 'n', 't'];

function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  const len = lively ? [0.136, 0.133, 0.126, 0.114][intensity] : 0.152;
  if (nextAt < ctx.currentTime - 0.5) nextAt = ctx.currentTime + 0.05;
  while (nextAt < ctx.currentTime + 0.18) {
    if (musicOn) playStep(step, nextAt - ctx.currentTime);
    step = (step + 1) % (TUNE.length * 2);
    nextAt += len;
  }
}
function playStep(i: number, at: number) {
  const bus = musicBus;
  const n = TUNE[i % TUNE.length];
  const second = i >= TUNE.length;
  if (n !== null) {
    const f = note(n + (second && i % 32 < 16 ? 12 : 0));
    tone({ f, at, dur: 0.42, vol: 0.2, type: 'triangle', bus }); tone({ f: f * 2, at, dur: 0.2, vol: 0.055, type: 'sawtooth', bus }); hiss({ at, f: f * 4, q: 6, dur: 0.02, vol: 0.12, bus });
  }
  if (i % 16 === 0) for (const k of [-24, -17, -12]) tone({ f: note(k), at, dur: 2.5, vol: 0.075, type: 'sawtooth', attack: 0.3, bus });
  const d = DRUM[i % 16];
  if (d === 'D') { tone({ f: 118, to: 62, at, dur: 0.24, vol: 0.55, bus }); tone({ f: 350, at, dur: 0.07, vol: 0.13, bus }); }
  if (d === 'd' || d === 'g') tone({ f: 92, to: 128, at, dur: 0.16, vol: 0.3, bus });
  if (d === 'n' || d === 't') tone({ f: d === 'n' ? 415 : 372, at, dur: 0.1, vol: 0.17, type: 'triangle', bus });
  if (d === 'k') hiss({ at, f: 1500, q: 2, dur: 0.035, vol: 0.2, bus });
  // Layers join as the round heats up.
  if (lively && intensity >= 2) {
    if (n !== null && i % 2 === 0) tone({ f: note(n + 7), at, dur: 0.22, vol: 0.075, type: 'triangle', bus });
    if (i % 4 === 2) hiss({ at, f: 2600, q: 3, dur: 0.05, vol: 0.14, bus });
  }
  if (lively && intensity >= 3) {
    tone({ f: i % 2 ? 190 : 230, to: 120, at: at + 0.055, dur: 0.06, vol: 0.14, bus });
    if (i % 8 === 0) tone({ f: note(12), to: note(19), at, dur: 0.5, vol: 0.05, type: 'sawtooth', attack: 0.15, bus });
  }
  if (lively && i % 2 === 0) hiss({ at, f: 7800, q: 2, dur: i % 4 ? 0.025 : 0.05, vol: 0.1, bus });
}
