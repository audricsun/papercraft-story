// src/audio.js — sample-based forest score + unit/skill SFX.
//
// All instruments come from the open-source "tonejs-instruments" sample library (nbrosowsky / CC-BY 3.0; the
// underlying samples are VSCO 2 Community Edition, Karoryfer, and University of Iowa public-domain recordings).
// See audio/SAMPLES-LICENSE.md and audio/SAMPLES-SOURCE.txt. The MP3s are loaded once and decoded with WebAudio;
// the score and every one-shot SFX are constructed live from those samples (pitch, filter, reverse, envelopes).

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midiOf = (n) => {
  if (typeof n === 'number') return n;
  const m = /^([A-G])([s#]?)(-?\d+)$/.exec(n);
  return m ? 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] ? 1 : 0) : 60;
};

// The samples kept in audio/samples; each entry: { file note name -> MIDI note }.
const SAMPLE_NOTES = {
  piano: { A1: 33, C2: 36, A2: 45, C3: 48, E3: 52, A3: 57, C4: 60, E4: 64, G4: 67, A4: 69, C5: 72, E5: 76, G5: 79, A5: 81, C6: 84 },
  harp: { A2: 45, C3: 48, E3: 52, G3: 55, A4: 69, C5: 72, E5: 76, G5: 79, A6: 93 },
  flute: { C4: 60, E4: 64, A4: 69, C5: 72, E5: 76, A5: 81, C6: 84 },
  xylophone: { G4: 67, C5: 72, G5: 79, C6: 84, G6: 91, C7: 96, C8: 108 },
  cello: { C2: 36, G2: 43, A2: 45, C3: 48, D3: 50, E3: 52, G3: 55, A3: 57, C4: 60 },
};

const BPM = 68, BEAT = 60 / BPM, BARS = 16, LOOP_BEATS = BARS * 4;

/** Build the 16-bar Wuyin Forest loop: soft felt-piano arpeggios, a low cello drone, a wandering flute melody,
 *  harp sparkles and a few music-box xylophone pings in A minor / A dorian. */
function makeScore() {
  const ev = [];
  const add = (beat, inst, note, durBeats, gain, pan = 0, opts = {}) => ev.push({
    beat, inst, midi: midiOf(note), gain, pan, durSec: Math.max(0.1, durBeats * BEAT), opts,
  });
  const chords = [
    ['A2', 'E3', 'A3', 'C4', 'E4', 'C4', 'A3', 'E3'],           // Am(add9)
    ['F3', 'C4', 'F4', 'A4', 'C5', 'E4', 'C4', 'A3'],           // Fmaj7
    ['C3', 'G3', 'C4', 'E4', 'G4', 'E4', 'C4', 'G3'],           // Cmaj7
    ['G2', 'D3', 'G3', 'B3', 'D4', 'E4', 'D4', 'B3'],           // G6
    ['A2', 'E3', 'A3', 'C4', 'E4', 'G4', 'E4', 'C4'],           // Am7
    ['F3', 'C4', 'F4', 'A4', 'C5', 'E4', 'C4', 'A3'],           // Fmaj7
    ['D3', 'A3', 'D4', 'F4', 'A4', 'C5', 'A4', 'F4'],           // Dm7
    ['E3', 'B3', 'E4', 'A4', 'B4', 'E4', 'A4', 'B3'],           // Esus4
    ['A3', 'E4', 'A4', 'C5', 'E5', 'C5', 'A4', 'E4'],           // Am (higher answer)
    ['F3', 'C4', 'F4', 'A4', 'C5', 'E5', 'C5', 'A4'],           // Fmaj7
    ['C4', 'G4', 'C5', 'E5', 'G5', 'E5', 'C5', 'G4'],           // Cmaj7
    ['G3', 'D4', 'G4', 'B4', 'D5', 'E5', 'D5', 'B4'],           // G6
    ['A2', 'E3', 'A3', 'C4', 'E4', 'A4', 'E4', 'C4'],           // Am
    ['F3', 'C4', 'F4', 'A4', 'C5', 'E4', 'C4', 'A3'],           // Fmaj7
    ['D3', 'A3', 'D4', 'F4', 'A4', 'C4', 'A3', 'F3'],           // Dm7
    ['E3', 'A3', 'B3', 'D4', 'E4', 'B3', 'A3', 'E3'],           // E7sus4
  ];
  chords.forEach((ch, b) => {
    ch.forEach((n, i) => {
      const accent = i === 0 ? 0.055 : i === 4 ? 0.035 : 0;
      add(b * 4 + i * 0.5, 'piano', n, 0.84, 0.2 + accent + (i % 2 ? -0.012 : 0.008), -0.17 + (i % 2) * 0.09,
        { tail: 1.35, attack: 0.006, release: 0.85, filter: 'lowpass', freq: 3900 });
    });
  });
  const bass = ['A2', 'F2', 'C3', 'G2', 'A2', 'F2', 'D3', 'E2', 'A2', 'F2', 'C3', 'G2', 'A2', 'F2', 'D3', 'E2'];
  bass.forEach((n, b) => add(b * 4, 'cello', n, 3.78, 0.165, -0.06,
    { tail: 0.2, attack: 0.22, release: 0.55, filter: 'lowpass', freq: 1150 }));
  // flute melody
  const flute = [
    [1.0, 'E5', 1.7, 0.19], [3.0, 'D5', 0.7, 0.15],
    [4.0, 'C5', 1.3, 0.185], [5.4, 'D5', 0.55, 0.15], [6.1, 'E5', 1.35, 0.19],
    [8.0, 'G5', 1.7, 0.2], [10.0, 'E5', 0.85, 0.16], [11.0, 'D5', 0.8, 0.16],
    [12.0, 'D5', 2.1, 0.19],
    [16.0, 'A4', 1.45, 0.17], [17.5, 'C5', 0.65, 0.15], [18.2, 'D5', 1.25, 0.18],
    [20.0, 'E5', 1.55, 0.19], [21.8, 'G5', 1.35, 0.2],
    [24.0, 'E5', 1.15, 0.17], [25.3, 'D5', 0.75, 0.15], [26.1, 'C5', 1.4, 0.17],
    [28.0, 'A4', 2.4, 0.19],
    [33.0, 'A5', 1.3, 0.19], [34.5, 'G5', 0.75, 0.16], [35.3, 'E5', 1.15, 0.17],
    [36.0, 'D5', 0.95, 0.16], [37.1, 'C5', 0.75, 0.15], [37.9, 'D5', 1.3, 0.18],
    [40.0, 'E5', 1.5, 0.19], [41.7, 'G5', 0.75, 0.16], [42.5, 'A5', 1.0, 0.19],
    [44.0, 'G5', 1.15, 0.18], [45.3, 'E5', 0.75, 0.16], [46.1, 'D5', 1.45, 0.18],
    [48.0, 'C5', 1.35, 0.17], [49.5, 'D5', 0.75, 0.15], [50.3, 'E5', 1.15, 0.18],
    [52.0, 'G5', 1.3, 0.19], [53.5, 'E5', 0.75, 0.16], [54.3, 'D5', 0.95, 0.16],
    [56.0, 'C5', 1.15, 0.17], [57.3, 'B4', 0.75, 0.15], [58.1, 'A4', 1.4, 0.18],
    [60.0, 'A4', 2.7, 0.19],
  ];
  for (const [beat, note, dur, gain] of flute) add(beat, 'flute', note, dur, gain, -0.16 + Math.sin(beat * 0.22) * 0.12,
    { tail: 0.18, attack: 0.075, release: 0.3, filter: 'lowpass', freq: 4200, q: 0.6 });
  // harp flourishes
  const arps = [
    [14.0, ['D5', 'E5', 'G5', 'A5'], 0.25, 0.115, 0.34],
    [15.35, ['A4', 'C5', 'E5'], 0.18, 0.08, 0.28],
    [29.0, ['E5', 'G5', 'A5', 'C6'], 0.23, 0.105, 0.33],
    [31.0, ['A4', 'C5', 'E5', 'G5'], 0.2, 0.085, 0.28],
    [46.0, ['E5', 'G5', 'A5', 'D6'], 0.23, 0.105, 0.35],
    [47.4, ['C5', 'E5', 'A5'], 0.19, 0.08, 0.28],
    [61.2, ['A4', 'C5', 'E5', 'G5', 'A5'], 0.26, 0.095, 0.3],
  ];
  for (const [b0, notes, step, gain, pan] of arps) notes.forEach((n, i) => add(b0 + i * step, 'harp', n, 0.9, gain, pan + (i - 1) * 0.05,
    { tail: 1.05, attack: 0.005, release: 0.85, filter: 'highpass', freq: 220 }));
  // sparse music-box xylophone pings
  const pings = [[6.5, 'E6', 0.065, 0.35], [15.0, 'G6', 0.06, -0.3], [22.8, 'A6', 0.055, 0.32], [30.5, 'C7', 0.05, -0.34],
    [38.8, 'E6', 0.055, 0.3], [47.0, 'A6', 0.055, -0.3], [55.0, 'G6', 0.055, 0.3], [62.6, 'A6', 0.055, 0.0]];
  for (const [beat, n, gain, pan] of pings) add(beat, 'xylophone', n, 0.55, gain, pan, { tail: 0.85, attack: 0.003, release: 0.7 });
  ev.sort((a, b) => a.beat - b.beat);
  return ev;
}
const SCORE = makeScore();
const LOOP_SEC = LOOP_BEATS * BEAT;

export function createGameAudio({ enabled = true } = {}) {
  const A = {
    enabled, ctx: null, loading: null, loaded: false, failed: 0, muted: false,
    samples: {}, reverseCache: new Map(), noiseBuf: null,
    master: null, comp: null, musicBus: null, sfxBus: null, convolver: null, wet: null, musicSend: null, sfxSend: null,
    musicOn: false, nextLoopAt: 0, timer: null, sfxAt: new Map(), lastSfx: new Map(),
  };

  function initGraph() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) { A.enabled = false; return false; }
    A.ctx = new Ctx({ latencyHint: 'interactive' });
    const ctx = A.ctx;
    A.master = ctx.createGain(); A.master.gain.value = 0.86;
    A.comp = ctx.createDynamicsCompressor();
    try { A.comp.threshold.value = -16; A.comp.knee.value = 18; A.comp.ratio.value = 3; A.comp.attack.value = 0.004; A.comp.release.value = 0.18; } catch {}
    A.master.connect(A.comp); A.comp.connect(ctx.destination);
    // reverb: deterministic decaying-noise forest hall
    A.convolver = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    let seed = 0x51f15eed;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1; };
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        d[i] = rnd() * Math.pow(1 - t, 2.8) * (i < 380 ? i / 380 : 1);
      }
    }
    A.convolver.buffer = ir;
    A.wet = ctx.createGain(); A.wet.gain.value = 0.34;
    A.convolver.connect(A.wet); A.wet.connect(A.master);
    A.musicBus = ctx.createGain(); A.musicBus.gain.value = 0.0001; A.musicBus.connect(A.master);
    A.musicSend = ctx.createGain(); A.musicSend.gain.value = 0.36; A.musicBus.connect(A.musicSend); A.musicSend.connect(A.convolver);
    A.sfxBus = ctx.createGain(); A.sfxBus.gain.value = 0.78; A.sfxBus.connect(A.master);
    A.sfxSend = ctx.createGain(); A.sfxSend.gain.value = 0.13; A.sfxBus.connect(A.sfxSend); A.sfxSend.connect(A.convolver);
    return true;
  }

  A.preload = () => {
    if (!A.enabled) return Promise.resolve();
    if (A.loading) return A.loading;
    if (!A.ctx && !initGraph()) return Promise.resolve();
    const jobs = [];
    for (const [inst, notes] of Object.entries(SAMPLE_NOTES)) {
      A.samples[inst] = [];
      for (const [name, midi] of Object.entries(notes)) {
        const url = `audio/samples/${inst}/${name}.mp3`;
        jobs.push(fetch(url).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); })
          .then((buf) => new Promise((resolve, reject) => A.ctx.decodeAudioData(buf, resolve, reject)))
          .then((buffer) => { A.samples[inst].push({ midi, name, buffer }); })
          .catch(() => { A.failed++; }));
      }
    }
    A.loading = Promise.all(jobs).then(() => {
      for (const inst of Object.keys(A.samples)) A.samples[inst].sort((a, b) => a.midi - b.midi);
      A.loaded = true;
    });
    return A.loading;
  };

  A.unlock = async () => {
    if (!A.enabled) return;
    if (!A.ctx) A.preload();
    try { if (A.ctx && A.ctx.state === 'suspended') await A.ctx.resume(); } catch {}
    if (A.loading) await A.loading;
  };

  function pick(inst, midi) {
    const list = A.samples[inst];
    if (!list || !list.length) return null;
    let best = list[0], bd = Math.abs(list[0].midi - midi);
    for (let i = 1; i < list.length; i++) {
      const d = Math.abs(list[i].midi - midi);
      if (d < bd) { bd = d; best = list[i]; }
    }
    return { buffer: best.buffer, rate: Math.pow(2, (midi - best.midi) / 12) };
  }
  function reversed(buffer) {
    if (A.reverseCache.has(buffer)) return A.reverseCache.get(buffer);
    const rev = A.ctx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const src = buffer.getChannelData(ch), dst = rev.getChannelData(ch);
      for (let i = 0, n = src.length; i < n; i++) dst[i] = src[n - 1 - i];
    }
    A.reverseCache.set(buffer, rev);
    return rev;
  }

  function noiseBuffer() {
    if (A.noiseBuf) return A.noiseBuf;
    const ctx = A.ctx, len = Math.floor(ctx.sampleRate * 1.0), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let seed = 0x9e3779b9;
    for (let i = 0; i < len; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; d[i] = (seed / 4294967296) * 2 - 1; }
    A.noiseBuf = buf; return buf;
  }

  /** Short filtered paper-air / transient noise layer for attack SFX (filtered noise over the played air). */
  A.noise = (opts = {}) => {
    if (!A.ctx || !A.enabled) return null;
    const ctx = A.ctx, when = opts.when != null ? opts.when : ctx.currentTime + (opts.at || 0);
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true;
    src.playbackRate.setValueAtTime(opts.rate || 1, when);
    let node = src;
    if (opts.filter) {
      const f = ctx.createBiquadFilter(); f.type = opts.filter;
      const f0 = Math.max(30, opts.freq ?? 1400); f.frequency.setValueAtTime(f0, when);
      if (opts.freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(30, opts.freqEnd), when + Math.max(0.03, opts.filterDur ?? opts.dur ?? 0.2));
      f.Q.value = opts.q ?? 0.8; node.connect(f); node = f;
    }
    if (opts.pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.setValueAtTime(Math.max(-1, Math.min(1, opts.pan)), when);
      node.connect(p); node = p;
    }
    const g = ctx.createGain(), dur = Math.max(0.03, opts.dur ?? 0.2), gain = Math.max(0.0002, opts.gain ?? 0.15);
    const attack = Math.min(dur * 0.8, Math.max(0.0015, opts.attack ?? 0.003)), release = Math.max(0.02, opts.release ?? 0.1);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + attack);
    if (dur > attack + 0.01) g.gain.setValueAtTime(gain, when + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur + release);
    node.connect(g); g.connect(opts.bus || A.sfxBus);
    try { src.start(when, Math.max(0, Math.min(0.95, opts.offset ?? 0))); src.stop(when + dur + release + 0.06); } catch {}
    return src;
  };

  /** Low-level sample voice. when = absolute AudioContext time, or `at` seconds from now. */
  A.tone = (inst, midi, opts = {}) => {
    if (!A.ctx || !A.loaded || !A.enabled) return null;
    const ctx = A.ctx, md = midiOf(midi), s = pick(inst, md);
    if (!s) return null;
    const when = opts.when != null ? opts.when : ctx.currentTime + (opts.at || 0);
    const src = ctx.createBufferSource();
    src.buffer = opts.reverse ? reversed(s.buffer) : s.buffer;
    const baseRate = s.rate * (opts.rate || 1) * (opts.semis ? Math.pow(2, opts.semis / 12) : 1);
    src.playbackRate.setValueAtTime(Math.max(0.08, baseRate), when);
    const dur = Math.max(0.03, opts.dur ?? 0.25), slideDur = opts.slideDur ?? dur;
    if (opts.slide) {
      const target = Math.max(0.08, baseRate * Math.pow(2, opts.slide / 12));
      src.playbackRate.exponentialRampToValueAtTime(target, when + Math.max(0.03, slideDur));
    }
    let node = src;
    if (opts.filter) {
      const f = ctx.createBiquadFilter();
      f.type = opts.filter;
      const f0 = Math.max(30, opts.freq ?? 1400);
      f.frequency.setValueAtTime(f0, when);
      if (opts.freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(30, opts.freqEnd), when + Math.max(0.03, opts.filterDur ?? dur));
      f.Q.value = opts.q ?? 1;
      node.connect(f); node = f;
    }
    if (opts.pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.setValueAtTime(Math.max(-1, Math.min(1, opts.pan)), when);
      node.connect(p); node = p;
    }
    const g = ctx.createGain();
    const gain = Math.max(0.0002, opts.gain ?? 0.25);
    const attack = Math.min(dur * 0.8, Math.max(0.002, opts.attack ?? 0.005));
    const release = Math.max(0.025, opts.release ?? 0.12);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(gain, when + attack);
    if (dur > attack + 0.01) g.gain.setValueAtTime(gain, when + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur + release);
    node.connect(g); g.connect(opts.bus || A.sfxBus);
    try { src.start(when, opts.offset || 0); src.stop(when + dur + release + 0.06); } catch {}
    return src;
  };

  // ---------------- SFX definitions: every sound is derived from the open-source instrument samples ----------
  const m = midiOf;
  const SFX = {
    bookOpen() {
      ['A2', 'E3', 'A3', 'C4', 'E4', 'A4', 'C5', 'E5'].forEach((n, i) => A.tone('harp', n, { at: i * 0.045, gain: 0.15 - i * 0.008, dur: 1.2, release: 0.9, pan: -0.35 + i * 0.1 }));
      A.tone('flute', 'E5', { at: 0.04, gain: 0.11, dur: 0.55, attack: 0.12, release: 0.35, reverse: true, filter: 'highpass', freq: 500, pan: -0.15 });
    },
    jump() {
      A.tone('flute', 'A4', { gain: 0.16, dur: 0.15, slide: 12, slideDur: 0.14, attack: 0.01, release: 0.07, filter: 'bandpass', freq: 750, q: 1.1, pan: -0.1 });
      A.tone('harp', 'E5', { gain: 0.11, dur: 0.16, release: 0.1, pan: 0.15 });
    },
    jump2() {
      A.tone('flute', 'E5', { gain: 0.16, dur: 0.18, slide: 12, slideDur: 0.16, attack: 0.008, release: 0.09, filter: 'bandpass', freq: 1000, q: 1.1, pan: 0.1 });
      A.tone('harp', 'A5', { gain: 0.12, dur: 0.2, release: 0.12, pan: -0.2 });
      A.tone('harp', 'E5', { at: 0.045, gain: 0.1, dur: 0.18, release: 0.1, pan: 0.2 });
    },
    land() {
      A.tone('piano', 'C3', { gain: 0.18, dur: 0.1, slide: -2, release: 0.09, filter: 'lowpass', freq: 700 });
      A.tone('xylophone', 'C5', { gain: 0.05, dur: 0.06, release: 0.05 });
    },
    saber() {
      // 光刃: quick rising hard-light hum + airy crescent sweep + bright edge shimmer
      A.tone('cello', 'A2', { gain: 0.16, dur: 0.26, slide: 19, slideDur: 0.15, attack: 0.012, release: 0.08, filter: 'bandpass', freq: 220, freqEnd: 1900, q: 1.5, pan: -0.06 });
      A.tone('flute', 'A4', { gain: 0.15, dur: 0.27, slide: 19, slideDur: 0.19, reverse: true, attack: 0.02, release: 0.1, filter: 'bandpass', freq: 800, q: 2.4, pan: 0.1 });
      A.noise({ gain: 0.12, dur: 0.22, attack: 0.03, release: 0.1, filter: 'bandpass', freq: 900, freqEnd: 4200, q: 1.2, offset: 0.13, pan: 0.14 });
      A.tone('harp', 'A5', { at: 0.025, gain: 0.1, dur: 0.2, slide: -7, slideDur: 0.18, filter: 'highpass', freq: 1400, release: 0.09, pan: -0.16 });
      A.tone('xylophone', 'C7', { at: 0.04, gain: 0.045, dur: 0.08, slide: -7, release: 0.06, pan: 0.22 });
    },
    saberHit() {
      // crisp paper-metal contact: bright zap + dry snap + low body
      A.tone('xylophone', 'C7', { gain: 0.16, dur: 0.1, slide: -12, slideDur: 0.08, filter: 'bandpass', freq: 3400, freqEnd: 1200, q: 1.8, release: 0.08, pan: 0.14 });
      A.tone('harp', 'E5', { gain: 0.12, dur: 0.14, slide: -9, filter: 'bandpass', freq: 1800, freqEnd: 640, q: 1.6, release: 0.09, pan: -0.14 });
      A.noise({ gain: 0.11, dur: 0.07, attack: 0.002, release: 0.06, filter: 'bandpass', freq: 2800, freqEnd: 900, q: 1.4, offset: 0.37 });
      A.tone('piano', 'A2', { gain: 0.17, dur: 0.14, slide: -3, release: 0.13, filter: 'lowpass', freq: 820 });
    },
    shot() {
      // 霰射: one low thump, one paper-dry blast, then six tight pellet cracks across the stereo field
      A.tone('piano', 'A1', { gain: 0.27, dur: 0.17, slide: -8, slideDur: 0.1, release: 0.16, filter: 'lowpass', freq: 420, freqEnd: 140 });
      A.tone('cello', 'C2', { gain: 0.19, dur: 0.14, slide: -3, release: 0.12, filter: 'lowpass', freq: 320 });
      A.noise({ gain: 0.22, dur: 0.11, attack: 0.002, release: 0.12, filter: 'bandpass', freq: 1500, freqEnd: 420, q: 0.7, offset: 0.21 });
      A.noise({ gain: 0.1, dur: 0.2, attack: 0.004, release: 0.14, filter: 'lowpass', freq: 800, freqEnd: 220, q: 0.9, offset: 0.52 });
      const pans = [-0.48, -0.3, -0.12, 0.08, 0.27, 0.46];
      for (let i = 0; i < 6; i++) {
        A.noise({ at: i * 0.011, gain: 0.075 - i * 0.006, dur: 0.035, attack: 0.0015, release: 0.045, filter: 'bandpass', freq: 2600 - i * 130, freqEnd: 950, q: 1.1, offset: 0.08 + i * 0.137, pan: pans[i] });
        A.tone('xylophone', i % 2 ? 'G6' : 'C8', { at: i * 0.011, gain: 0.034, dur: 0.055, slide: -18 - i * 2, slideDur: 0.045, filter: 'bandpass', freq: 2500, q: 1.2, release: 0.045, pan: pans[i] });
      }
      A.tone('harp', 'E4', { at: 0.012, gain: 0.07, dur: 0.18, reverse: true, filter: 'bandpass', freq: 900, freqEnd: 2600, q: 1.0, release: 0.07, pan: 0.04 });
    },
    shotHit() {
      A.noise({ gain: 0.085, dur: 0.05, attack: 0.0015, release: 0.05, filter: 'bandpass', freq: 1800, freqEnd: 700, q: 1.1, offset: 0.43 });
      A.tone('xylophone', 'G5', { gain: 0.07, dur: 0.07, slide: -5, release: 0.045, pan: 0.06 });
      A.tone('piano', 'E3', { gain: 0.1, dur: 0.1, release: 0.09, filter: 'lowpass', freq: 650 });
    },
    missile() {
      // 追踪飞弹: launch pop, rising rocket motor sweep, and a two-note lock-on chime
      A.tone('piano', 'A1', { gain: 0.18, dur: 0.12, slide: -4, release: 0.1, filter: 'lowpass', freq: 360 });
      A.noise({ gain: 0.16, dur: 0.42, attack: 0.02, release: 0.12, filter: 'bandpass', freq: 420, freqEnd: 2400, q: 1.4, offset: 0.29 });
      A.noise({ at: 0.05, gain: 0.07, dur: 0.34, attack: 0.03, release: 0.1, filter: 'highpass', freq: 1800, freqEnd: 3400, q: 0.8, offset: 0.63, pan: 0.12 });
      A.tone('cello', 'A2', { gain: 0.12, dur: 0.38, slide: 24, slideDur: 0.34, attack: 0.02, release: 0.1, filter: 'bandpass', freq: 260, freqEnd: 1500, q: 1.6, pan: -0.08 });
      A.tone('flute', 'A4', { gain: 0.09, dur: 0.38, slide: 19, slideDur: 0.34, filter: 'bandpass', freq: 700, freqEnd: 2800, q: 2.0, release: 0.1, pan: 0.08, reverse: true });
      A.tone('xylophone', 'E6', { gain: 0.055, dur: 0.1, slide: 5, slideDur: 0.08, release: 0.08, pan: 0.18 });
      A.tone('xylophone', 'A6', { at: 0.075, gain: 0.045, dur: 0.12, slide: 5, slideDur: 0.09, release: 0.09, pan: -0.18 });
    },
    explosion() {
      A.tone('piano', 'A1', { gain: 0.3, dur: 0.3, slide: -5, slideDur: 0.28, release: 0.25, filter: 'lowpass', freq: 480, freqEnd: 150 });
      A.tone('cello', 'C2', { gain: 0.23, dur: 0.26, release: 0.22, filter: 'lowpass', freq: 380 });
      A.noise({ gain: 0.22, dur: 0.3, attack: 0.004, release: 0.25, filter: 'lowpass', freq: 1300, freqEnd: 180, q: 0.7, offset: 0.15 });
      A.noise({ gain: 0.09, dur: 0.14, attack: 0.002, release: 0.12, filter: 'bandpass', freq: 2600, freqEnd: 800, q: 0.9, offset: 0.71, pan: 0.1 });
      A.tone('xylophone', 'G5', { gain: 0.1, dur: 0.14, slide: -5, release: 0.08, pan: 0.2 });
      A.tone('harp', 'A4', { gain: 0.12, dur: 0.24, reverse: true, release: 0.09, pan: -0.15 });
    },
    hurt() {
      A.tone('piano', 'A2', { gain: 0.22, dur: 0.18, release: 0.16, filter: 'lowpass', freq: 900 });
      A.tone('xylophone', 'C5', { gain: 0.08, dur: 0.05, slide: -5, release: 0.05, pan: -0.1 });
    },
    defenseBreak() {
      A.tone('xylophone', 'G5', { gain: 0.13, dur: 0.14, slide: -7, release: 0.09, pan: -0.2 });
      A.tone('xylophone', 'C5', { at: 0.07, gain: 0.1, dur: 0.14, slide: -5, release: 0.1, pan: 0.2 });
      A.tone('piano', 'E3', { gain: 0.15, dur: 0.14, release: 0.16, filter: 'bandpass', freq: 650, q: 1.4 });
    },
    death() {
      ['A4', 'G4', 'E4', 'D4', 'C4', 'A3'].forEach((n, i) => A.tone('harp', n, { at: i * 0.11, gain: 0.13 - i * 0.012, dur: 0.95, release: 0.7, pan: -0.2 + i * 0.07 }));
      A.tone('cello', 'A2', { at: 0.1, gain: 0.18, dur: 1.1, attack: 0.08, release: 0.5, filter: 'lowpass', freq: 700 });
    },
    victory() {
      ['A3', 'C4', 'E4', 'A4', 'C5', 'E5', 'A5', 'C6'].forEach((n, i) => A.tone('harp', n, { at: i * 0.075, gain: 0.15, dur: 1.7, release: 1.1, pan: -0.3 + i * 0.08 }));
      A.tone('flute', 'E5', { at: 0.18, gain: 0.12, dur: 1.05, attack: 0.09, release: 0.35, pan: -0.1 });
      A.tone('flute', 'A5', { at: 0.64, gain: 0.11, dur: 1.2, attack: 0.08, release: 0.4, pan: 0.1 });
      A.tone('xylophone', 'A6', { at: 0.9, gain: 0.06, dur: 0.7, release: 0.5, pan: 0.25 });
    },
    heal() {
      A.tone('harp', 'A4', { gain: 0.09, dur: 0.8, release: 0.55, pan: -0.2 });
      A.tone('harp', 'E5', { at: 0.12, gain: 0.08, dur: 0.75, release: 0.5, pan: 0.2 });
      A.tone('xylophone', 'A6', { at: 0.22, gain: 0.035, dur: 0.45, release: 0.35 });
    },
    fruitDrop() {
      A.tone('flute', 'E5', { gain: 0.07, dur: 0.42, slide: -16, slideDur: 0.42, filter: 'bandpass', freq: 1300, freqEnd: 500, q: 1.2, release: 0.08, pan: 0.1 });
    },
    fruitHit() {
      A.tone('piano', 'E2', { gain: 0.18, dur: 0.16, slide: -3, release: 0.15, filter: 'lowpass', freq: 520 });
      A.tone('xylophone', 'C5', { gain: 0.09, dur: 0.1, slide: -6, release: 0.07, pan: 0.15 });
      A.tone('harp', 'E5', { gain: 0.08, dur: 0.17, reverse: true, release: 0.08, pan: -0.15 });
    },
    mount() {
      ['A4', 'C5', 'E5', 'A5'].forEach((n, i) => A.tone('harp', n, { at: i * 0.055, gain: 0.12 - i * 0.01, dur: 0.65, release: 0.5, pan: -0.2 + i * 0.12 }));
      A.tone('flute', 'E5', { gain: 0.1, dur: 0.25, slide: 5, slideDur: 0.22, attack: 0.03, release: 0.12, filter: 'highpass', freq: 600, pan: 0.1 });
    },
    dismount() {
      ['A5', 'E5', 'C5', 'A4'].forEach((n, i) => A.tone('harp', n, { at: i * 0.055, gain: 0.09 - i * 0.01, dur: 0.55, release: 0.4, pan: 0.2 - i * 0.1 }));
    },
    boneSwing() {
      A.tone('xylophone', 'C6', { gain: 0.09, dur: 0.06, slide: -3, release: 0.045, pan: -0.1 });
      A.tone('xylophone', 'G5', { at: 0.055, gain: 0.08, dur: 0.07, slide: -2, release: 0.05, pan: 0.1 });
      A.tone('piano', 'A3', { gain: 0.07, dur: 0.1, release: 0.09, filter: 'lowpass', freq: 1000 });
    },
    heavySwing() {
      A.tone('cello', 'A2', { gain: 0.15, dur: 0.24, slide: -2, release: 0.16, filter: 'lowpass', freq: 560 });
      A.tone('xylophone', 'G4', { gain: 0.09, dur: 0.1, slide: -4, release: 0.08, pan: -0.12 });
      A.tone('harp', 'E4', { gain: 0.09, dur: 0.2, reverse: true, release: 0.08, pan: 0.15 });
    },
    axeThrow() {
      A.tone('xylophone', 'G5', { gain: 0.085, dur: 0.17, slide: -5, slideDur: 0.16, release: 0.08, pan: 0.15 });
      A.tone('harp', 'A4', { gain: 0.1, dur: 0.22, reverse: true, release: 0.08, pan: -0.15 });
      A.tone('cello', 'E3', { gain: 0.1, dur: 0.16, release: 0.12, filter: 'lowpass', freq: 650 });
    },
    guardSwing() {
      A.tone('xylophone', 'E5', { gain: 0.07, dur: 0.1, slide: -3, release: 0.07, pan: 0.1, filter: 'highpass', freq: 400 });
      A.tone('harp', 'A4', { gain: 0.09, dur: 0.18, reverse: true, release: 0.07, pan: -0.1 });
    },
    shieldClank() {
      const notes = ['E6', 'A6', 'C7'];
      notes.forEach((n, i) => A.tone('xylophone', n, { at: i * 0.012, gain: 0.07 - i * 0.012, dur: 0.22, release: 0.18, pan: -0.15 + i * 0.15 }));
      A.tone('xylophone', 'G5', { gain: 0.07, dur: 0.13, release: 0.1, filter: 'highpass', freq: 900 });
      A.tone('piano', 'A2', { gain: 0.1, dur: 0.1, release: 0.1, filter: 'lowpass', freq: 600 });
    },
    shieldRaise() {
      A.tone('xylophone', 'G5', { gain: 0.04, dur: 0.09, release: 0.07, pan: 0.1 });
      A.tone('harp', 'E5', { gain: 0.05, dur: 0.14, release: 0.1, pan: -0.1 });
    },
    spearThrow() {
      A.tone('flute', 'A5', { gain: 0.1, dur: 0.2, slide: 12, slideDur: 0.18, filter: 'bandpass', freq: 1500, freqEnd: 2600, q: 1.3, attack: 0.01, release: 0.08, pan: 0.12 });
      A.tone('xylophone', 'E6', { gain: 0.05, dur: 0.1, release: 0.08, pan: -0.1 });
    },
    waveCast() {
      A.tone('harp', 'E4', { gain: 0.12, dur: 0.28, slide: 10, slideDur: 0.25, reverse: true, filter: 'bandpass', freq: 900, freqEnd: 2800, q: 0.8, release: 0.08, pan: -0.15 });
      A.tone('xylophone', 'A6', { gain: 0.05, dur: 0.2, slide: -4, release: 0.12, pan: 0.15 });
    },
    arrowShot() {
      A.tone('xylophone', 'C6', { gain: 0.1, dur: 0.09, slide: -8, slideDur: 0.08, release: 0.05, pan: 0.12 });
      A.tone('harp', 'A5', { gain: 0.07, dur: 0.16, slide: -5, slideDur: 0.14, filter: 'highpass', freq: 700, release: 0.07, pan: -0.12 });
    },
    aimTick() {
      A.tone('xylophone', 'C6', { gain: 0.035, dur: 0.08, release: 0.09, pan: 0.15, filter: 'highpass', freq: 1200 });
      A.tone('xylophone', 'G5', { at: 0.18, gain: 0.025, dur: 0.08, release: 0.08, pan: 0.12, filter: 'highpass', freq: 1200 });
    },
    bowBonk() {
      A.tone('xylophone', 'G4', { gain: 0.08, dur: 0.1, slide: -3, release: 0.07 });
      A.tone('piano', 'A2', { gain: 0.09, dur: 0.11, release: 0.1, filter: 'lowpass', freq: 600 });
    },
    treantReveal() {
      A.tone('cello', 'A2', { gain: 0.16, dur: 0.55, attack: 0.06, release: 0.3, filter: 'lowpass', freq: 750 });
      A.tone('harp', 'E4', { gain: 0.1, dur: 0.35, reverse: true, release: 0.12, pan: 0.15 });
      A.tone('xylophone', 'A5', { at: 0.1, gain: 0.06, dur: 0.2, slide: -7, release: 0.12, pan: -0.15 });
    },
    fruitThrow() {
      A.tone('harp', 'E4', { gain: 0.09, dur: 0.2, slide: 7, slideDur: 0.18, filter: 'bandpass', freq: 900, q: 1.2, release: 0.08, pan: 0.1 });
    },
    stoneClank() {
      const seq = ['A6', 'E6', 'C7'];
      seq.forEach((n, i) => A.tone('xylophone', n, { at: i * 0.02, gain: 0.055 - i * 0.01, dur: 0.25, release: 0.2, pan: -0.15 + i * 0.15 }));
      A.tone('cello', 'C2', { gain: 0.12, dur: 0.16, release: 0.14, filter: 'lowpass', freq: 420 });
    },
    enemyDown() {
      A.tone('piano', 'E3', { gain: 0.15, dur: 0.22, slide: -4, release: 0.2, filter: 'lowpass', freq: 760 });
      A.tone('xylophone', 'G4', { gain: 0.07, dur: 0.16, slide: -6, release: 0.12, pan: 0.15 });
      A.tone('harp', 'A3', { at: 0.04, gain: 0.09, dur: 0.3, release: 0.22, pan: -0.12 });
    },
    bossWake() {
      A.tone('cello', 'A2', { gain: 0.24, dur: 1.0, attack: 0.25, release: 0.6, filter: 'lowpass', freq: 620 });
      A.tone('cello', 'E3', { at: 0.12, gain: 0.17, dur: 0.85, attack: 0.2, release: 0.5, filter: 'lowpass', freq: 700 });
      A.tone('piano', 'A1', { at: 0.08, gain: 0.19, dur: 0.8, slide: -3, release: 0.7, filter: 'lowpass', freq: 380 });
      A.tone('harp', 'A3', { at: 0.55, gain: 0.13, dur: 0.5, slide: 12, slideDur: 0.45, reverse: true, release: 0.2, pan: 0.25 });
      A.tone('flute', 'E5', { at: 0.85, gain: 0.09, dur: 0.5, slide: 12, slideDur: 0.4, reverse: true, release: 0.2, pan: -0.2 });
    },
    bossPhase2() {
      A.tone('cello', 'C2', { gain: 0.26, dur: 0.9, slide: -3, release: 0.55, filter: 'lowpass', freq: 520 });
      A.tone('piano', 'A1', { gain: 0.2, dur: 0.55, slide: -4, release: 0.45, filter: 'lowpass', freq: 420 });
      A.tone('harp', 'A2', { gain: 0.13, dur: 0.45, slide: 19, slideDur: 0.42, reverse: true, release: 0.15, pan: -0.2 });
      A.tone('xylophone', 'C7', { at: 0.42, gain: 0.06, dur: 0.25, slide: -10, release: 0.16, pan: 0.25 });
      A.tone('piano', 'E4', { at: 0.1, gain: 0.1, dur: 0.5, release: 0.4, filter: 'bandpass', freq: 900, q: 2 });
    },
    waveCharge() {
      A.tone('cello', 'A2', { gain: 0.14, dur: 0.55, slide: 12, slideDur: 0.55, attack: 0.12, release: 0.2, filter: 'lowpass', freq: 900, freqEnd: 1800 });
      A.tone('flute', 'A4', { gain: 0.09, dur: 0.55, slide: 12, slideDur: 0.55, attack: 0.15, release: 0.22, reverse: true, filter: 'bandpass', freq: 800, q: 1.4, pan: 0.15 });
    },
    waveLaunch() {
      A.tone('cello', 'C2', { gain: 0.22, dur: 0.45, slide: -2, release: 0.28, filter: 'lowpass', freq: 500 });
      A.tone('harp', 'E4', { gain: 0.15, dur: 0.4, slide: 12, slideDur: 0.38, reverse: true, filter: 'bandpass', freq: 800, freqEnd: 2400, q: 0.8, release: 0.15, pan: 0.15 });
      A.tone('flute', 'A5', { at: 0.05, gain: 0.1, dur: 0.36, slide: -7, slideDur: 0.34, release: 0.12, filter: 'highpass', freq: 600, pan: -0.15 });
    },
    rootsRumble() {
      A.tone('cello', 'C2', { gain: 0.17, dur: 0.55, release: 0.35, filter: 'lowpass', freq: 460 });
      A.tone('piano', 'D3', { gain: 0.11, dur: 0.35, release: 0.3, filter: 'lowpass', freq: 520 });
      A.tone('harp', 'D4', { gain: 0.07, dur: 0.32, reverse: true, release: 0.15 });
    },
    spikeStrike() {
      A.tone('xylophone', 'G4', { gain: 0.1, dur: 0.12, slide: -6, release: 0.09, pan: 0.15 });
      A.tone('cello', 'C2', { gain: 0.2, dur: 0.2, release: 0.18, filter: 'lowpass', freq: 450 });
      A.tone('piano', 'A2', { gain: 0.13, dur: 0.16, release: 0.14, filter: 'lowpass', freq: 650 });
    },
    bombCast() {
      A.tone('xylophone', 'C5', { gain: 0.07, dur: 0.09, slide: 7, slideDur: 0.09, release: 0.06, pan: 0.1 });
      A.tone('harp', 'E4', { gain: 0.07, dur: 0.15, release: 0.1, pan: -0.1 });
    },
    clawCast() {
      A.tone('cello', 'E2', { gain: 0.18, dur: 0.65, attack: 0.12, release: 0.35, filter: 'lowpass', freq: 560 });
      A.tone('harp', 'C4', { gain: 0.11, dur: 0.5, slide: -9, slideDur: 0.5, reverse: true, filter: 'bandpass', freq: 800, freqEnd: 380, q: 1.4, release: 0.2, pan: -0.15 });
    },
    clawSwing() {
      A.tone('harp', 'A4', { gain: 0.13, dur: 0.28, slide: -12, slideDur: 0.26, reverse: true, filter: 'lowpass', freq: 1800, release: 0.1, pan: 0.15 });
      A.tone('cello', 'A2', { gain: 0.12, dur: 0.22, slide: -2, release: 0.16, filter: 'lowpass', freq: 520 });
    },
    clawStrike() {
      A.tone('cello', 'C2', { gain: 0.24, dur: 0.32, slide: -3, release: 0.26, filter: 'lowpass', freq: 420 });
      A.tone('xylophone', 'G4', { gain: 0.1, dur: 0.16, slide: -7, release: 0.12, pan: -0.15 });
      A.tone('harp', 'A3', { gain: 0.13, dur: 0.28, reverse: true, release: 0.12, pan: 0.15 });
    },
    portalOpen() {
      ['A3', 'C4', 'E4', 'A4', 'C5', 'E5', 'A5', 'C6', 'E6'].forEach((n, i) => A.tone('harp', n, { at: i * 0.065, gain: 0.14 - i * 0.008, dur: 1.5, release: 1.0, pan: -0.35 + i * 0.08 }));
      A.tone('flute', 'E5', { at: 0.25, gain: 0.11, dur: 0.9, attack: 0.12, slide: 7, slideDur: 0.85, release: 0.35, pan: -0.08 });
      A.tone('xylophone', 'E6', { at: 0.68, gain: 0.055, dur: 0.65, release: 0.5, pan: 0.25 });
    },
    bossDown() {
      A.tone('cello', 'C2', { gain: 0.24, dur: 0.9, slide: -5, release: 0.55, filter: 'lowpass', freq: 500 });
      A.tone('piano', 'A1', { gain: 0.2, dur: 0.7, slide: -4, release: 0.5, filter: 'lowpass', freq: 380 });
      A.tone('harp', 'A4', { gain: 0.12, dur: 0.45, slide: -12, slideDur: 0.42, reverse: true, release: 0.2, pan: 0.15 });
    },
    frogCroak() {
      A.tone('cello', 'C3', { gain: 0.085, dur: 0.11, slide: -3, slideDur: 0.11, release: 0.08, filter: 'lowpass', freq: 520, q: 1.4, pan: 0.12 });
      A.tone('cello', 'G2', { at: 0.12, gain: 0.075, dur: 0.14, slide: 2, slideDur: 0.14, release: 0.1, filter: 'lowpass', freq: 480, q: 1.4, pan: 0.1 });
      A.tone('xylophone', 'G4', { gain: 0.025, dur: 0.055, slide: -3, release: 0.04, filter: 'lowpass', freq: 900, pan: 0.15 });
    },
  };

  A.sfx = (name, opts = {}) => {
    if (!A.enabled || !A.ctx || !A.loaded) return;
    const fn = SFX[name];
    if (!fn) return;
    const now = A.ctx.currentTime, gap = opts.throttle ?? 0.035;
    if (now - (A.lastSfx.get(name) ?? -9) < gap) return;
    A.lastSfx.set(name, now);
    try { fn(opts); } catch (e) { console.warn('audio sfx failed', name, e); }
  };

  A.scheduleLoop = (loopStart) => {
    for (const ev of SCORE) {
      const o = ev.opts || {};
      A.tone(ev.inst, ev.midi, {
        when: loopStart + ev.beat * BEAT, gain: ev.gain, pan: ev.pan, dur: Math.max(0.08, ev.durSec), bus: A.musicBus,
        attack: o.attack ?? 0.006, release: o.release ?? 0.25, filter: o.filter, freq: o.freq, freqEnd: o.freqEnd, q: o.q,
        slide: o.slide, slideDur: o.slideDur, semis: o.semis, reverse: o.reverse,
      });
    }
  };
  A.startMusicNow = () => {
    if (!A.ctx || !A.loaded || A.musicOn) return;
    A.musicOn = true;
    const ctx = A.ctx, t0 = ctx.currentTime + 0.12;
    A.musicBus.gain.cancelScheduledValues(ctx.currentTime);
    A.musicBus.gain.setValueAtTime(0.0001, ctx.currentTime);
    A.musicBus.gain.exponentialRampToValueAtTime(0.56, ctx.currentTime + 1.8);
    A.scheduleLoop(t0); A.scheduleLoop(t0 + LOOP_SEC);
    A.nextLoopAt = t0 + 2 * LOOP_SEC;
    A.timer = setInterval(A.musicTick, 400);
  };
  A.musicTick = () => {
    if (!A.musicOn || !A.ctx) return;
    const ctx = A.ctx;
    let guard = 0;
    while (ctx.currentTime > A.nextLoopAt - 3.0 && guard++ < 4) {
      A.scheduleLoop(A.nextLoopAt);
      A.nextLoopAt += LOOP_SEC;
    }
  };
  A.start = async () => {
    if (!A.enabled) return;
    await A.unlock();
    if (!A.ctx || !A.loaded) return;
    A.startMusicNow();
    A.sfx('bookOpen');
  };
  A.setMuted = (v) => {
    A.muted = !!v;
    if (A.ctx && A.master) {
      const now = A.ctx.currentTime;
      A.master.gain.cancelScheduledValues(now);
      A.master.gain.setTargetAtTime(A.muted ? 0.0001 : 0.86, now, 0.03);
    }
  };
  A.toggleMute = () => { A.setMuted(!A.muted); return A.muted; };
  A.sfxNames = Object.keys(SFX);
  A.scoreEvents = SCORE;
  A.loopSeconds = LOOP_SEC;
  return A;
}
