// Matter.js bodies for the pieces that slide, rise, or get a nudge.
// Gravity is off: this is a table, seen from above. A spring force gives
// each body weight, and air friction lets it settle instead of sliding forever.

import Matter from 'matter-js';
import { createWorld } from '../../kit/physics.js';

const { Body } = Matter;

/**
 * Acceleration toward home, in matter's pixel units (force = accel * distance * mass).
 * Tuned so a tile-length glide arrives in about half a second, overshoots a few pixels,
 * and then rests. Heavier bodies pass a smaller accel.
 */
export const SLIDE_ACCEL = 0.000081;
export const LIFT_ACCEL = 0.00006;
export const PRIZE_ACCEL = 0.0001;

const QUIET = { group: -1, category: 0x0002, mask: 0 };

function finite(n, fallback) {
  return Number.isFinite(n) ? n : fallback;
}

export function createTable() {
  const world = createWorld({ width: 1200, height: 1200, gravity: 0, floor: false });
  const movers = [];

  function track(body, pull) {
    body.sleepThreshold = Infinity;
    const item = {
      body,
      x: body.position.x,
      y: body.position.y,
      pull,
    };
    movers.push(item);
    return item;
  }

  return {
    /** A block that glides toward `item.x`, `item.y`. `pull` is an acceleration scale. */
    block(x, y, w, h, { pull = SLIDE_ACCEL, density = 0.002, frictionAir = 0.2 } = {}) {
      const body = world.addBlock(finite(x, 0), finite(y, 0), w, h, {
        density,
        frictionAir,
        restitution: 0.2,
        collisionFilter: QUIET,
      });
      return track(body, pull);
    },
    ball(x, y, r, { pull = PRIZE_ACCEL, density = 0.0016, frictionAir = 0.18 } = {}) {
      const body = world.addBall(finite(x, 0), finite(y, 0), r, {
        density,
        frictionAir,
        restitution: 0.45,
        collisionFilter: QUIET,
      });
      return track(body, pull);
    },
    /** Move the home the body is seeking. The body itself keeps its speed. */
    aim(item, x, y) {
      if (!item) return;
      item.x = finite(x, item.x);
      item.y = finite(y, item.y);
    },
    placeAt(item, x, y) {
      if (!item) return;
      this.aim(item, x, y);
      Body.setPosition(item.body, { x: item.x, y: item.y });
      Body.setVelocity(item.body, { x: 0, y: 0 });
    },
    nudge(item, fx, fy) {
      if (!item) return;
      Body.applyForce(item.body, item.body.position, {
        x: finite(fx, 0),
        y: finite(fy, 0),
      });
    },
    step(dtMs) {
      for (const item of movers) {
        const dx = item.x - item.body.position.x;
        const dy = item.y - item.body.position.y;
        const mass = item.body.mass || 1;
        Body.applyForce(item.body, item.body.position, {
          x: dx * item.pull * mass,
          y: dy * item.pull * mass,
        });
      }
      return world.step(dtMs);
    },
    spot(item) {
      return world.place(item?.body);
    },
    speed(item) {
      const v = item?.body?.velocity;
      if (!v) return 0;
      return Math.hypot(v.x, v.y);
    },
    settled(item, epsilon = 2.2) {
      if (!item) return true;
      const place = this.spot(item);
      return Math.hypot(place.x - item.x, place.y - item.y) <= epsilon && this.speed(item) < 0.45;
    },
    destroy() {
      movers.length = 0;
      world.destroy();
    },
  };
}
