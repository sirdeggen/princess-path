// Wooden notes for the path. One mix, short, quiet, and gated so taps cannot stack.
// Every graph goes through withMix, which waits for the shared context and then gives up.

import { withMix } from '../../sound.js';

const PENTA = [523.25, 587.33, 659.25, 783.99, 880];
const LOW = [261.63, 293.66, 329.63, 392, 440];

const gates = new Map();

function allowed(name, gap, now) {
  const last = gates.get(name) || 0;
  if (now - last < gap) return false;
  gates.set(name, now);
  return true;
}

function amp(ctx, dest, time, peak, attack, dur) {
  const gain = ctx.createGain();
  const safe = Math.max(0.0001, peak);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.exponentialRampToValueAtTime(safe, time + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(attack + 0.03, dur));
  gain.connect(dest);
  return gain;
}

function tone(ctx, dest, { freq, time, dur, type, peak, attack = 0.012, slideTo = 0 }) {
  const gain = amp(ctx, dest, time, peak, attack, dur);
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freq), time);
  if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), time + dur);
  osc.connect(gain);
  osc.start(time);
  osc.stop(time + dur + 0.04);
  return [osc, gain];
}

const noise = new WeakMap();

function crackle(ctx, dest, time, { dur, peak, freq, q }) {
  let buffer = noise.get(ctx);
  if (!buffer) {
    const length = Math.floor(ctx.sampleRate * 0.2);
    buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x6d2b79f5;
    for (let i = 0; i < length; i += 1) {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      data[i] = (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
    }
    noise.set(ctx, buffer);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, time);
  filter.Q.setValueAtTime(q, time);
  const gain = amp(ctx, dest, time, peak, 0.003, dur);
  source.connect(filter);
  filter.connect(gain);
  source.start(time);
  source.stop(time + dur + 0.02);
  return [source, filter, gain];
}

function play(audio, build) {
  withMix(audio, (ctx, dest, time) => {
    try {
      build(ctx, dest, time);
    } catch {
      // A missed note should not stop the turn.
    }
  });
}

/** The knock of a tile turning. Twins add one quieter echo, not a second pile of notes. */
export function turn(audio, { twins = false, now = Date.now() } = {}) {
  if (!audio || !allowed('turn', 70, now)) return;
  play(audio, (ctx, dest, time) => {
    tone(ctx, dest, { freq: 196, time, dur: 0.1, type: 'sine', peak: 0.045, attack: 0.006 });
    tone(ctx, dest, { freq: 392, time, dur: 0.07, type: 'sine', peak: 0.018, attack: 0.004 });
    crackle(ctx, dest, time, { dur: 0.04, peak: 0.02, freq: 1400, q: 0.7 });
    if (twins) {
      tone(ctx, dest, { freq: 247, time: time + 0.07, dur: 0.09, type: 'sine', peak: 0.03, attack: 0.006 });
    }
  });
}

/** A short rising phrase as the road grows. Skipped if one is already in the air. */
export function grew(audio, count, { now = Date.now() } = {}) {
  if (!audio || count < 1 || !allowed('grew', 360, now)) return;
  const notes = Math.min(3, count);
  play(audio, (ctx, dest, time) => {
    for (let i = 0; i < notes; i += 1) {
      const freq = PENTA[Math.min(PENTA.length - 1, i + 1)];
      tone(ctx, dest, {
        freq,
        time: time + i * 0.09,
        dur: 0.22,
        type: 'triangle',
        peak: 0.032,
        attack: 0.01,
      });
    }
  });
}

/** One foot planted. Two walkers share the gate so their steps alternate instead of stacking. */
export function foot(audio, index = 0, { now = Date.now() } = {}) {
  if (!audio || !allowed('foot', 90, now)) return;
  const freq = LOW[Math.abs(index) % LOW.length];
  play(audio, (ctx, dest, time) => {
    tone(ctx, dest, { freq, time, dur: 0.07, type: 'sine', peak: 0.028, attack: 0.004 });
    crackle(ctx, dest, time, { dur: 0.025, peak: 0.012, freq: 900, q: 0.8 });
  });
}

export function bridge(audio, { now = Date.now() } = {}) {
  if (!audio || !allowed('bridge', 180, now)) return;
  play(audio, (ctx, dest, time) => {
    tone(ctx, dest, { freq: 240, time, dur: 0.22, type: 'sine', peak: 0.03, attack: 0.01, slideTo: 150 });
    crackle(ctx, dest, time + 0.04, { dur: 0.08, peak: 0.012, freq: 500, q: 0.6 });
  });
}

export function slide(audio, { now = Date.now() } = {}) {
  if (!audio || !allowed('slide', 140, now)) return;
  play(audio, (ctx, dest, time) => {
    tone(ctx, dest, { freq: 330, time, dur: 0.16, type: 'sine', peak: 0.026, attack: 0.012, slideTo: 220 });
    crackle(ctx, dest, time, { dur: 0.12, peak: 0.014, freq: 700, q: 0.5 });
  });
}

export function portal(audio, { now = Date.now() } = {}) {
  if (!audio || !allowed('portal', 200, now)) return;
  play(audio, (ctx, dest, time) => {
    tone(ctx, dest, { freq: 523, time, dur: 0.2, type: 'sine', peak: 0.028, attack: 0.02 });
    tone(ctx, dest, { freq: 784, time: time + 0.06, dur: 0.22, type: 'sine', peak: 0.02, attack: 0.02 });
  });
}

export function hint(audio, { now = Date.now() } = {}) {
  if (!audio || !allowed('hint', 280, now)) return;
  play(audio, (ctx, dest, time) => {
    tone(ctx, dest, { freq: 659, time, dur: 0.14, type: 'sine', peak: 0.028, attack: 0.01 });
    tone(ctx, dest, { freq: 880, time: time + 0.09, dur: 0.18, type: 'sine', peak: 0.022, attack: 0.01 });
  });
}

export function poke(audio, { now = Date.now() } = {}) {
  if (!audio || !allowed('poke', 120, now)) return;
  play(audio, (ctx, dest, time) => {
    tone(ctx, dest, { freq: 494, time, dur: 0.09, type: 'sine', peak: 0.03, attack: 0.005, slideTo: 330 });
  });
}

/** A small music-box phrase when the road opens. One at a time. */
export function arrive(audio, { high = false, now = Date.now() } = {}) {
  if (!audio || !allowed('arrive', 900, now)) return;
  const phrase = high ? [659, 784, 880, 1046, 880] : [523, 659, 784, 880, 784];
  play(audio, (ctx, dest, time) => {
    phrase.forEach((freq, index) => {
      tone(ctx, dest, {
        freq,
        time: time + index * 0.13,
        dur: 0.32,
        type: 'sine',
        peak: 0.03,
        attack: 0.015,
      });
    });
  });
}

/** Test hook. The gates are process-wide so a suite can start clean. */
export function resetGates() {
  gates.clear();
}
