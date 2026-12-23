// Synthesised sound, all through withMix: music-box and wind chimes in D major pentatonic over soft air. Every graph is
// short and gated, peaks stay at or below 0.12, nothing ever sounds like a buzzer.
import { withMix } from '../../../sound.js';

export const PENTA = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880, 1174.66];
export const MOTIF = [587.33, 440, 493.88, 369.99, 329.63, 369.99, 440, 587.33];

export function createSfx(audio, { getMode = () => 'all' } = {}) {
  const last = new Map();
  let bed = null;
  const on = () => getMode() !== 'silent';
  const gate = (name, ms) => { const now = performance.now(); if (now - (last.get(name) || -1e9) < ms) return false; last.set(name, now); return true; };
  const run = (name, ms, fn) => { if (!on() || !gate(name, ms)) return; try { withMix(audio, (ctx, dest, t) => fn(ctx, dest, t)); } catch { /* sound is best effort */ } };

  const env = (ctx, dest, t, peak, attack, dur) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(dest); return g; };
  const tone = (ctx, dest, t, freq, dur, peak, type = 'sine', attack = 0.004, endFreq = null) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur); const g = env(ctx, dest, t, peak, attack, dur); o.connect(g); o.start(t); o.stop(t + dur + 0.05); };
  const bell = (ctx, dest, t, freq, dur = 0.9, peak = 0.08, music = true) => { tone(ctx, dest, t, freq, dur, peak); tone(ctx, dest, t, freq * 2.76, dur * 0.5, peak * 0.25); if (music) tone(ctx, dest, t, freq * 2, dur * 0.6, peak * 0.3, 'triangle'); };
  const noise = (ctx, dest, t, dur, peak, type, freq, q = 1) => {
    const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < n; i += 1) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = env(ctx, dest, t, peak, Math.min(0.01, dur / 3), dur);
    src.connect(f); f.connect(g); src.start(t); src.stop(t + dur + 0.02);
  };

  const s = {
    turn(rot = 0) { run('turn', 80, (c, d, t) => { noise(c, d, t, 0.035, 0.07, 'bandpass', 1800, 4); tone(c, d, t, 180, 0.09, 0.06, 'triangle', 0.004, 120); bell(c, d, t + 0.02, PENTA[((rot % 4) + 4) % 4 + 2], 0.5, 0.03); }); },
    slide() { run('slide', 300, (c, d, t) => { noise(c, d, t, 0.9, 0.05, 'lowpass', 600); for (let i = 0; i < 3; i += 1) tone(c, d, t + 0.1 + Math.random() * 0.6, 500 + Math.random() * 400, 0.04, 0.03); }); },
    lever(n = 1) { run('lever', 200, (c, d, t) => { noise(c, d, t, 0.025, 0.08, 'bandpass', 2200); noise(c, d, t + 0.06, 0.025, 0.08, 'bandpass', 2200); tone(c, d, t + 0.02, 110, 0.12, 0.08, 'triangle'); for (let i = 0; i < n; i += 1) tone(c, d, t + 0.1 + i * 0.05, 880, 0.25, 0.04, 'sine', 0.004, 1320); }); },
    bridge() { run('bridge', 400, (c, d, t) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 70; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; const lfo = c.createOscillator(); lfo.frequency.value = 6; const lg = c.createGain(); lg.gain.value = 6; lfo.connect(lg); lg.connect(o.frequency); const g = env(c, d, t, 0.05, 0.1, 0.7); o.connect(f); f.connect(g); o.start(t); lfo.start(t); o.stop(t + 0.8); lfo.stop(t + 0.8); tone(c, d, t + 0.6, 90, 0.12, 0.07); }); },
    lift() { run('lift', 500, (c, d, t) => { tone(c, d, t, 110, 0.8, 0.05, 'sine', 0.1, 110 * 1.026); tone(c, d, t, 165, 0.8, 0.04, 'sine', 0.1, 165 * 1.026); tone(c, d, t + 0.8, 80, 0.14, 0.07); }); },
    glow(count = 1, from = 0) { run('glow', 120, (c, d, t) => { for (let i = 0; i < Math.min(5, count); i += 1) bell(c, d, t + i * 0.07, PENTA[Math.min(9, from + i + 2)], 0.6, 0.04); }); },
    whole() { run('whole', 400, (c, d, t) => { [293.66, 369.99, 440, 587.33].forEach((f, i) => bell(c, d, t + i * 0.15, f, 0.9, 0.07)); }); },
    seam() { run('seam', 300, (c, d, t) => { bell(c, d, t, 440, 0.7, 0.06, false); bell(c, d, t + 0.12, 659.25, 0.7, 0.06, false); tone(c, d, t + 0.12, 659.25 * 1.0035, 0.6, 0.02); tone(c, d, t + 0.12, 659.25 * 0.9965, 0.6, 0.02); }); },
    step(up = false) { run('step', 90, (c, d, t) => { noise(c, d, t, 0.02, 0.03, 'lowpass', up ? 1080 : 900); tone(c, d, t, up ? 168 : 140, 0.05, 0.03); }); },
    breath() { run('breath', 1500, (c, d, t) => { noise(c, d, t, 1.1, 0.02, 'bandpass', 700); }); },
    gift() { run('gift', 800, (c, d, t) => { [739.99, 880, 1174.66].forEach((f, i) => bell(c, d, t + i * 0.14, f, 1.1, 0.08)); }); },
    beacon() { run('beacon', 4000, (c, d, t) => { [146.83, 220, 369.99, 587.33].forEach((f) => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2); o.connect(g); g.connect(d); o.start(t); o.stop(t + 4.3); }); bell(c, d, t + 0.1, 587.33, 2.4, 0.1); for (let i = 0; i < 8; i += 1) bell(c, d, t + 0.3 + Math.random() * 2, PENTA[5 + Math.floor(Math.random() * 5)], 0.6, 0.025, false); }); },
    ember() { run('ember', 200, (c, d, t) => { tone(c, d, t, 1568, 0.06, 0.04); tone(c, d, t + 0.07, 1200, 0.15, 0.04, 'sine', 0.004, 1800); }); },
    tick() { run('tick', 60, (c, d, t) => { tone(c, d, t, 520, 0.04, 0.04, 'triangle'); }); },
    thud() { run('thud', 150, (c, d, t) => { tone(c, d, t, 90, 0.12, 0.05); }); },
    place() { run('place', 80, (c, d, t) => { noise(c, d, t, 0.03, 0.05, 'bandpass', 1500, 3); tone(c, d, t, 150, 0.08, 0.05, 'triangle'); }); },
    /** The Evenlight motif, eight music-box notes at 90 bpm. */
    motif(gain = 1) { if (!on() || !gate('motif', 3000)) return; try { withMix(audio, (c, d, t) => { MOTIF.forEach((f, i) => bell(c, d, t + i * 0.667, f, 1.2, 0.06 * gain)); }); } catch { /* quiet */ } },
    /** A looped ambient bed for a chapter. Fades over 2 s. */
    bed(ch) {
      s.stopBed();
      if (!on()) return;
      try {
        withMix(audio, (c, d, t) => {
          const master = c.createGain(); master.gain.setValueAtTime(0.0001, t); master.gain.exponentialRampToValueAtTime(0.05, t + 2); master.connect(d);
          const nodes = [];
          const noiseBuf = (() => { const n = c.sampleRate * 2; const b = c.createBuffer(1, n, c.sampleRate); const x = b.getChannelData(0); let lp = 0; for (let i = 0; i < n; i += 1) { lp = lp * 0.98 + (Math.random() * 2 - 1) * 0.02; x[i] = lp * 8; } return b; })();
          const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
          const f = c.createBiquadFilter(); f.type = ch === 1 ? 'bandpass' : 'lowpass'; f.frequency.value = ch === 1 ? 600 : ch === 5 ? 500 : 600; f.Q.value = ch === 1 ? 0.7 : 0.5;
          const lfo = c.createOscillator(); lfo.frequency.value = ch === 1 ? 0.12 : 0.07; const lg = c.createGain(); lg.gain.value = ch === 1 ? 250 : 120; lfo.connect(lg); lg.connect(f.frequency);
          src.connect(f); f.connect(master); src.start(t); lfo.start(t); nodes.push(src, lfo);
          if (ch === 4) { for (const fr of [73.42, 110]) { const o = c.createOscillator(); o.frequency.value = fr; const g = c.createGain(); g.gain.value = 0.35; o.connect(g); g.connect(master); o.start(t); nodes.push(o); } }
          if (ch === 5) { for (const [fr, det] of [[220, -5], [329.63, 5], [440, 0]]) { const o = c.createOscillator(); o.frequency.value = fr; o.detune.value = det; const g = c.createGain(); g.gain.value = 0.12; o.connect(g); g.connect(master); o.start(t); nodes.push(o); } }
          const chime = setInterval(() => { if (!on()) return; withMix(audio, (cc, dd, tt) => { if (ch === 1) { tone(cc, dd, tt, 1100, 0.3, 0.02, 'sine', 0.02, 1700); tone(cc, dd, tt + 0.2, 1300, 0.3, 0.02, 'sine', 0.02, 1700); } else if (ch === 2) bell(cc, dd, tt, PENTA[Math.floor(Math.random() * 10)], 1.6, 0.025, false); else if (ch === 3) { for (let i = 0; i < 3; i += 1) noise(cc, dd, tt + i * 0.2, 0.02, 0.01, 'highpass', 4800); } else if (ch === 4) bell(cc, dd, tt, 146.83, 3, 0.04, false); else tone(cc, dd, tt, 3000, 0.4, 0.012); }); }, ch === 3 ? 1100 : ch === 4 ? 12000 : ch === 1 ? 11000 : ch === 2 ? 8000 : 7000);
          bed = { master, nodes, chime, ctx: c };
        });
      } catch { /* quiet */ }
    },
    stopBed() { if (!bed) return; const b = bed; bed = null; clearInterval(b.chime); try { const t = b.ctx.currentTime; b.master.gain.cancelScheduledValues(t); b.master.gain.setValueAtTime(Math.max(0.0001, b.master.gain.value), t); b.master.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); setTimeout(() => b.nodes.forEach((n) => { try { n.stop(); } catch { /* done */ } }), 1700); } catch { /* done */ } },
  };
  return s;
}
