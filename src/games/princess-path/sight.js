/**
 * Where the resting camera sits and what it can see. Plain numbers (no three.js), so level
 * tests and the Surprise generator can check that nothing tall stands in front of the
 * princess, the prize or a piece she is meant to tap.
 */
import { cellsFor, footprint, startsOf, tappable } from './path.js';

export const CELL = 1.62;
export const RISE = 1.18;
export const YAW0 = 0.58;
export const PITCH_WIDE = 0.72;
export const PITCH_TALL = 0.85;
export const FOV = 38;
/** Screen pixels the corner buttons, "Yay!" and Next need at the top, bottom and sides. */
export const SAFE = { top: 104, bottom: 118, side: 14 };
const MIN_SPAN = 3.2;
const NEAR = 0.1;
const FAR = 160;

export function measure(level) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let maxY = 0;
  for (const piece of level.pieces) {
    for (const cell of footprint(piece)) {
      minX = Math.min(minX, cell.x);
      maxX = Math.max(maxX, cell.x);
      minZ = Math.min(minZ, cell.z);
      maxZ = Math.max(maxZ, cell.z);
      maxY = Math.max(maxY, cell.y);
    }
  }
  return { minX, maxX, minZ, maxZ, maxY };
}

/** Points the view must hold: every piece top, the walkers and the prize, around the island middle. */
export function viewPoints(level) {
  const bounds = measure(level);
  const midX = ((bounds.minX + bounds.maxX) / 2) * CELL;
  const midZ = ((bounds.minZ + bounds.maxZ) / 2) * CELL;
  const points = [];
  const half = CELL * 0.48;
  for (const piece of level.pieces) {
    const tall = piece.type === 'lever' ? 1.25 : piece.type === 'portal' ? 1.2 : 0.2;
    for (const cell of footprint(piece)) {
      const x = cell.x * CELL - midX;
      const z = cell.z * CELL - midZ;
      const y = cell.y * RISE;
      for (const [dx, dz] of [[-half, -half], [half, -half], [-half, half], [half, half]]) {
        points.push({ x: x + dx, y: y - 0.1, z: z + dz }, { x: x + dx, y: y + tall, z: z + dz });
      }
    }
  }
  for (const spot of [...startsOf(level), level.goal]) {
    points.push({ x: spot.x * CELL - midX, y: spot.y * RISE + 1.4, z: spot.z * CELL - midZ });
  }
  const least = (MIN_SPAN * CELL) / 2;
  for (const [x, z] of [[-least, -least], [least, -least], [-least, least], [least, least]]) {
    points.push({ x, y: 0, z });
  }
  const focus = { x: 0, y: Math.min(1.6, bounds.maxY * RISE * 0.45 + 0.4), z: 0 };
  return { bounds, midX, midZ, points, focus };
}

/** The camera spot `distance` away from `focus`, turned by yaw and tipped down by pitch. */
export function eyeAt(focus, distance, yaw, pitch) {
  const flat = Math.cos(pitch);
  return {
    x: focus.x + distance * flat * Math.sin(yaw),
    y: focus.y + distance * Math.sin(pitch),
    z: focus.z + distance * flat * Math.cos(yaw),
  };
}

/** Screen-space box of the points seen from `distance` away (the same sums a three.js camera does). */
export function screenBox(points, focus, distance, yaw, pitch, width, height) {
  const eye = eyeAt(focus, distance, yaw, pitch);
  const flat = Math.cos(pitch);
  const fwd = { x: -flat * Math.sin(yaw), y: -Math.sin(pitch), z: -flat * Math.cos(yaw) };
  const right = { x: Math.cos(yaw), y: 0, z: -Math.sin(yaw) };
  const up = {
    x: right.y * fwd.z - right.z * fwd.y,
    y: right.z * fwd.x - right.x * fwd.z,
    z: right.x * fwd.y - right.y * fwd.x,
  };
  const lens = Math.tan((FOV * Math.PI) / 360);
  const aspect = width / height;
  const box = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, behind: false };
  for (const point of points) {
    const dx = point.x - eye.x;
    const dy = point.y - eye.y;
    const dz = point.z - eye.z;
    const depth = dx * fwd.x + dy * fwd.y + dz * fwd.z;
    if (depth <= NEAR || depth >= FAR) {
      box.behind = true;
      continue;
    }
    const ndcX = (dx * right.x + dy * right.y + dz * right.z) / (depth * lens * aspect);
    const ndcY = (dx * up.x + dy * up.y + dz * up.z) / (depth * lens);
    const x = (ndcX * 0.5 + 0.5) * width;
    const y = (-ndcY * 0.5 + 0.5) * height;
    box.minX = Math.min(box.minX, x);
    box.maxX = Math.max(box.maxX, x);
    box.minY = Math.min(box.minY, y);
    box.maxY = Math.max(box.maxY, y);
  }
  return box;
}

/** Closest distance that still fits every point in the free space between the buttons. */
export function fitDistance(points, focus, yaw, pitch, width, height, safe = SAFE) {
  const safeW = Math.max(120, width - safe.side * 2);
  const safeH = Math.max(120, height - safe.top - safe.bottom);
  let lo = 3;
  let hi = 120;
  for (let i = 0; i < 24; i += 1) {
    const distance = (lo + hi) / 2;
    const box = screenBox(points, focus, distance, yaw, pitch, width, height);
    if (!box.behind && box.maxX - box.minX <= safeW && box.maxY - box.minY <= safeH) hi = distance;
    else lo = distance;
  }
  return hi;
}

export function pitchFor(width, height) {
  return width < height ? PITCH_TALL : PITCH_WIDE;
}

/** Where the camera rests for this island on a screen this size, in island cells times CELL. */
export function restingEye(level, width, height, safe = SAFE) {
  const { points, focus, midX, midZ } = viewPoints(level);
  const pitch = pitchFor(width, height);
  const eye = eyeAt(focus, fitDistance(points, focus, YAW0, pitch, width, height, safe), YAW0, pitch);
  return { x: eye.x + midX, y: eye.y, z: eye.z + midZ };
}

function box(id, x, y0, y1, z, half) {
  return { id, minX: x - half, maxX: x + half, minY: y0, maxY: y1, minZ: z - half, maxZ: z + half };
}

/** Rough solid shapes for every piece and the column under anything up high. */
export function blockersOf(level) {
  const boxes = [];
  const tops = new Map();
  for (const piece of level.pieces) {
    for (const cell of footprint(piece)) {
      const key = `${cell.x},${cell.z}`;
      if (!tops.has(key)) tops.set(key, []);
      tops.get(key).push({ y: cell.y, piece });
    }
  }
  for (const piece of level.pieces) {
    if (piece.type === 'lever') continue;
    const cells = piece.type === 'slider' ? piece.slots : cellsFor({ ...piece, on: true });
    for (const cell of cells) {
      const x = cell.x * CELL;
      const z = cell.z * CELL;
      const y = cell.y * RISE;
      if (piece.type === 'stairs') boxes.push(box(piece.id, x, y - 0.3, y + RISE * 0.7, z, 0.5));
      else if (piece.type === 'pad' || piece.type === 'portal') boxes.push(box(piece.id, x, y - 0.45, y + 0.08, z, 0.6));
      else boxes.push(box(piece.id, x, y - 0.32, y + 0.1, z, 0.5));
      if (piece.type === 'portal') boxes.push(box(piece.id, x, y + 0.16, y + 1.2, z, 0.42));
    }
    if (piece.type === 'slider' || piece.type === 'elevator' || !(piece.y >= 1)) continue;
    const below = (tops.get(`${piece.x},${piece.z}`) || [])
      .filter((item) => item.y < piece.y && item.piece !== piece)
      .reduce((max, item) => Math.max(max, item.y * RISE + 0.12), -0.2);
    const bottom = piece.y * RISE - 0.3;
    if (bottom - below > 0.12) boxes.push(box(piece.id, piece.x * CELL, below, bottom, piece.z * CELL, 0.26));
  }
  return boxes;
}

/** The spots a child must be able to see: walkers, the prize, and everything she can tap. */
export function spotsOf(level) {
  const spots = [];
  const padAt = (cell) => level.pieces.find((piece) => (
    piece.type !== 'lever' && piece.x === cell.x && piece.y === cell.y && piece.z === cell.z
  ))?.id;
  const at = (id, cell, lift, own = id) => spots.push({
    id,
    own,
    x: cell.x * CELL,
    y: cell.y * RISE + lift,
    z: cell.z * CELL,
  });
  startsOf(level).forEach((start, index) => at(index ? 'friend' : 'princess', start, 0.5, padAt(start)));
  at('prize', level.goal, 0.5, padAt(level.goal));
  for (const piece of level.pieces) {
    if (piece.type === 'lever') at(piece.id, piece, 1.1);
    else if (piece.type === 'slider') piece.slots.forEach((slot) => at(piece.id, slot, 0.1));
    else if (piece.type === 'stairs') at(piece.id, piece, RISE * 0.5);
    else if (tappable(piece) || piece.type === 'bridge') at(piece.id, piece, 0.1);
  }
  return spots;
}

/** Does the segment from `from` to `to` pass through the box? */
function segmentHits(from, to, b) {
  let near = 0.02;
  let far = 1;
  for (const [origin, end, lo, hi] of [
    [from.x, to.x, b.minX, b.maxX],
    [from.y, to.y, b.minY, b.maxY],
    [from.z, to.z, b.minZ, b.maxZ],
  ]) {
    const step = end - origin;
    if (Math.abs(step) < 1e-9) {
      if (origin < lo || origin > hi) return false;
      continue;
    }
    let t0 = (lo - origin) / step;
    let t1 = (hi - origin) / step;
    if (t0 > t1) [t0, t1] = [t1, t0];
    near = Math.max(near, t0);
    far = Math.min(far, t1);
    if (near > far) return false;
  }
  return true;
}

/** How far apart (in world units) the sight lines around each spot are. */
const SPREAD = 0.26;
const RAYS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Pairs of [spot, piece in front of it] for spots the resting camera cannot see clearly:
 * any of the five sight lines from around the spot to the camera runs into a piece.
 */
export function hiddenSpots(level, width = 1024, height = 768, safe = SAFE) {
  const eye = restingEye(level, width, height, safe);
  const pitch = pitchFor(width, height);
  const right = { x: Math.cos(YAW0), y: 0, z: -Math.sin(YAW0) };
  const up = { x: -Math.sin(pitch) * Math.sin(YAW0), y: Math.cos(pitch), z: -Math.sin(pitch) * Math.cos(YAW0) };
  const boxes = blockersOf(level);
  const out = [];
  for (const spot of spotsOf(level)) {
    const others = boxes.filter((item) => item.id !== spot.own);
    const blocked = RAYS.map(([a, b]) => {
      const from = {
        x: spot.x + (right.x * a + up.x * b) * SPREAD,
        y: spot.y + (right.y * a + up.y * b) * SPREAD,
        z: spot.z + (right.z * a + up.z * b) * SPREAD,
      };
      return others.find((item) => segmentHits(from, eye, item))?.id || null;
    });
    const by = blocked.find(Boolean);
    if (by) out.push([spot.id, by]);
  }
  return out;
}
