// One walking stride for a wooden doll.
// phase 0 and 1 are the same pose: left foot forward, right foot back, body low.
// phase 0.5 swaps the feet. The body is highest while a foot is passing.

function wrap(phase) {
  if (!Number.isFinite(phase)) return 0;
  return ((phase % 1) + 1) % 1;
}

/**
 * `scale` is the stride length in the doll's own units.
 * `climb` lifts the swinging knee (stairs).
 * `reduced` keeps a readable step with almost no bob.
 */
export function gait(phase, { scale = 1, climb = false, reduced = false } = {}) {
  const theta = wrap(phase) * Math.PI * 2;
  const reach = Number.isFinite(scale) ? scale : 1;
  const swingL = Math.cos(theta) * reach;
  const swingR = -swingL;
  const passing = Math.abs(Math.sin(theta));
  const liftL = reduced ? 0 : Math.max(0, -Math.sin(theta)) * reach * (climb ? 0.85 : 0.42);
  const liftR = reduced ? 0 : Math.max(0, Math.sin(theta)) * reach * (climb ? 0.85 : 0.42);
  return {
    bob: reduced ? 0 : passing * reach * 0.22,
    swingL: reduced ? swingL * 0.35 : swingL,
    swingR: reduced ? swingR * 0.35 : swingR,
    liftL,
    liftR,
    armL: (reduced ? -swingL * 0.2 : -swingL * 0.55),
    armR: (reduced ? swingL * 0.2 : swingL * 0.55),
    lean: reduced ? 0 : Math.sin(theta) * 3.5,
  };
}

/** True at the planted poses (the start, the middle, and the end of a stride). */
export function footDown(phase) {
  const t = wrap(phase);
  const near = (mark) => Math.min(Math.abs(t - mark), Math.abs(t - mark + 1), Math.abs(t - mark - 1)) < 0.04;
  return near(0) || near(0.5);
}
