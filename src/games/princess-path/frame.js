/** Camera framing for Princess Path: keep every piece big and clear of the buttons. No DOM in here. */
import { Vector3 } from 'three';
import { cellsFor, tappable } from './path.js';
import {
  CELL,
  RISE,
  SAFE,
  fitDistance,
  viewPoints,
} from './sight.js';

export {
  CELL,
  PITCH_TALL,
  PITCH_WIDE,
  RISE,
  SAFE,
  YAW0,
  measure,
} from './sight.js';

/** Points the view must hold, as three.js vectors. */
export function framePoints(level) {
  const frame = viewPoints(level);
  const { x, y, z } = frame.focus;
  return {
    ...frame,
    points: frame.points.map((point) => new Vector3(point.x, point.y, point.z)),
    focus: new Vector3(x, y, z),
  };
}

export function placeCamera(camera, focus, distance, yaw, pitch) {
  const flat = Math.cos(pitch);
  camera.position.set(
    focus.x + distance * flat * Math.sin(yaw),
    focus.y + distance * Math.sin(pitch),
    focus.z + distance * flat * Math.cos(yaw),
  );
  camera.lookAt(focus);
  camera.updateMatrixWorld();
}

function projectedBox(camera, points, width, height) {
  const box = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, behind: false };
  const scratch = new Vector3();
  for (const point of points) {
    scratch.copy(point).project(camera);
    if (scratch.z > 1) box.behind = true;
    const x = (scratch.x * 0.5 + 0.5) * width;
    const y = (-scratch.y * 0.5 + 0.5) * height;
    box.minX = Math.min(box.minX, x);
    box.maxX = Math.max(box.maxX, x);
    box.minY = Math.min(box.minY, y);
    box.maxY = Math.max(box.maxY, y);
  }
  return box;
}

/** Closest camera that still fits every point in the free space, then centre it there. */
export function fitCamera(camera, points, focus, yaw, pitch, width, height, safe = SAFE) {
  camera.aspect = width / height;
  camera.clearViewOffset();
  const distance = fitDistance(points, focus, yaw, pitch, width, height, safe);
  placeCamera(camera, focus, distance, yaw, pitch);
  const safeW = Math.max(120, width - safe.side * 2);
  const safeH = Math.max(120, height - safe.top - safe.bottom);
  const box = projectedBox(camera, points, width, height);
  const offsetX = (box.minX + box.maxX) / 2 - (safe.side + safeW / 2);
  const offsetY = (box.minY + box.maxY) / 2 - (safe.top + safeH / 2);
  camera.setViewOffset(width, height, offsetX, offsetY, width, height);
  return distance;
}

/** The smallest on-screen size of one cell among the pieces a finger can turn. */
export function smallestCell(camera, level, width, height) {
  const { midX, midZ } = framePoints(level);
  const scratch = new Vector3();
  const toScreen = (x, y, z) => {
    scratch.set(x, y, z).project(camera);
    return [(scratch.x * 0.5 + 0.5) * width, (-scratch.y * 0.5 + 0.5) * height];
  };
  const span = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let smallest = Infinity;
  for (const piece of level.pieces) {
    if (!tappable(piece) && piece.type !== 'bridge') continue;
    const cell = piece.type === 'lever' ? piece : cellsFor(piece)[0];
    const x = cell.x * CELL - midX;
    const y = cell.y * RISE + 0.2;
    const z = cell.z * CELL - midZ;
    const half = CELL / 2;
    smallest = Math.min(
      smallest,
      span(toScreen(x - half, y, z), toScreen(x + half, y, z)),
      span(toScreen(x, y, z - half), toScreen(x, y, z + half)),
    );
  }
  return smallest;
}
