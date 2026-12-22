// A damped spring. Pieces ease, overshoot a little, and come to rest.
// Units are whatever the caller stores (turns, degrees, pixels).

import { clampFrame } from '../../kit/motion.js';

export function createSpring(value = 0, target = value) {
  return { value, vel: 0, target };
}

/**
 * Advance one capped frame. Returns the new value.
 * Underdamped settings (damping under 2*sqrt(stiffness*mass)) bounce once.
 */
export function stepSpring(spring, dtMs, {
  stiffness = 88,
  damping = 7.4,
  mass = 1,
} = {}) {
  if (!spring) return 0;
  const dt = clampFrame(dtMs) / 1000;
  if (dt === 0) return spring.value;
  const m = mass > 0 ? mass : 1;
  const acc = ((spring.target - spring.value) * stiffness - spring.vel * damping) / m;
  spring.vel += acc * dt;
  spring.value += spring.vel * dt;
  if (Math.abs(spring.vel) < 0.02 && Math.abs(spring.target - spring.value) < 0.0008) {
    spring.value = spring.target;
    spring.vel = 0;
  }
  return spring.value;
}

export function springSettled(spring, epsilon = 0.02) {
  if (!spring) return true;
  return Math.abs(spring.target - spring.value) <= epsilon && Math.abs(spring.vel) <= epsilon * 4;
}
