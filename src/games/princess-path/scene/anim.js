// Tiny animation helpers: a spring, easings and a tween list. Time is wall clock (performance.now), never frame count,
// so a slow machine plays the same story at fewer frames.

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export const easeInOut = (t) => { const x = clamp(t); return x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2; };
export const easeOut = (t) => 1 - (1 - clamp(t)) ** 3;
export const wrapAngle = (a) => { let x = a; while (x > Math.PI) x -= Math.PI * 2; while (x < -Math.PI) x += Math.PI * 2; return x; };

/** A damped spring on one number. `critical` removes the overshoot (reduced motion). */
export class Spring {
  constructor(value = 0, { stiffness = 220, damping = 16, critical = false } = {}) {
    this.x = value; this.v = 0; this.target = value; this.k = stiffness;
    this.c = critical ? 2 * Math.sqrt(stiffness) : damping;
  }
  set(value) { this.x = value; this.target = value; this.v = 0; }
  /** Advance by dt seconds (sub-stepped so a long frame cannot explode it). Returns true while still moving. */
  step(dt) {
    let left = Math.min(dt, 0.25);
    while (left > 0) {
      const h = Math.min(left, 1 / 120);
      this.v += (-this.k * (this.x - this.target) - this.c * this.v) * h;
      this.x += this.v * h;
      left -= h;
    }
    return this.moving;
  }
  get moving() { return Math.abs(this.x - this.target) > 0.0005 || Math.abs(this.v) > 0.0005; }
}

/** Run named tweens: add(duration, fn(t), done) and tick(nowMs). */
export class Tweens {
  constructor() { this.list = []; }
  add(ms, fn, { ease = easeInOut, done = null, delay = 0 } = {}) {
    const t = { start: performance.now() + delay, ms: Math.max(1, ms), fn, ease, done, dead: false };
    this.list.push(t);
    return () => { t.dead = true; };
  }
  get busy() { return this.list.length > 0; }
  tick(now = performance.now()) {
    for (const t of [...this.list]) {
      if (t.dead) continue;
      const p = (now - t.start) / t.ms;
      if (p < 0) continue;
      t.fn(t.ease(Math.min(1, p)));
      if (p >= 1) { t.dead = true; if (t.done) t.done(); }
    }
    this.list = this.list.filter((t) => !t.dead);
  }
  clear() { this.list = []; }
}

/** A seeded random in [0,1), so scenery is the same on every visit. */
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
