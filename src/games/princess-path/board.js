// Where each wooden tile sits on the table, in CSS pixels.
// North (−z) is up the screen. East (+x) is to the right. Height (y) lifts a tile.
// No DOM and no WebGL, so the fit can be checked for every island.

import { FINGER } from '../../kit/touch.js';
import { footprint } from './path.js';

/** Space the corner buttons already occupy. The island is centered in what remains. */
export const SAFE = Object.freeze({ top: 108, bottom: 120, side: 16 });

const RISE_RATIO = 0.46;
const HEAD_RATIO = 0.58;
const MAX_PITCH = 148;

export function measureCells(level) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let maxY = 0;
  for (const piece of level?.pieces || []) {
    for (const cell of footprint(piece)) {
      minX = Math.min(minX, cell.x);
      maxX = Math.max(maxX, cell.x);
      minZ = Math.min(minZ, cell.z);
      maxZ = Math.max(maxZ, cell.z);
      maxY = Math.max(maxY, cell.y);
    }
  }
  if (!Number.isFinite(minX)) {
    return { minX: 0, maxX: 0, minZ: 0, maxZ: 0, maxY: 0, cols: 1, rows: 1 };
  }
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    maxY,
    cols: maxX - minX + 1,
    rows: maxZ - minZ + 1,
  };
}

/** Pitch is the on-screen size of one cell, in CSS pixels. */
export function layoutBoard(level, width, height, safe = SAFE) {
  const box = measureCells(level);
  const w = Math.max(1, Number(width) || 1);
  const h = Math.max(1, Number(height) || 1);
  const safeW = Math.max(FINGER, w - safe.side * 2);
  const safeH = Math.max(FINGER, h - safe.top - safe.bottom);
  const denom = box.rows + box.maxY * RISE_RATIO + HEAD_RATIO;
  const pitch = Math.max(8, Math.min(MAX_PITCH, safeW / box.cols, safeH / denom));
  const rise = pitch * RISE_RATIO;
  const boardW = box.cols * pitch;
  const boardH = box.rows * pitch + box.maxY * rise;
  const head = pitch * HEAD_RATIO;
  const contentH = boardH + head;
  const originX = safe.side + (safeW - boardW) / 2;
  const originY = safe.top + Math.max(0, (safeH - contentH) / 2) + head + box.maxY * rise;
  return {
    ...box,
    width: w,
    height: h,
    pitch,
    rise,
    originX,
    originY,
    head,
  };
}

export function cellOrigin(layout, cell) {
  return {
    x: layout.originX + (cell.x - layout.minX) * layout.pitch,
    y: layout.originY + (cell.z - layout.minZ) * layout.pitch - (cell.y || 0) * layout.rise,
  };
}

export function cellCenter(layout, cell) {
  const origin = cellOrigin(layout, cell);
  return { x: origin.x + layout.pitch / 2, y: origin.y + layout.pitch / 2 };
}

/** The square a finger aims for, plus the doll's head and the block's thickness. */
export function cellBox(layout, cell, { head = false } = {}) {
  const center = cellCenter(layout, cell);
  const half = layout.pitch / 2;
  const top = head ? layout.head * 0.85 : layout.pitch * 0.08;
  const bottom = layout.pitch * 0.16;
  return {
    left: center.x - half,
    right: center.x + half,
    top: center.y - half - top,
    bottom: center.y + half + bottom,
  };
}

/** Home, the level button, and the hint. Squares in the corners. */
export function controlPads(width, height) {
  const size = 116;
  return [
    { name: 'home', left: 0, top: 0, right: size, bottom: size },
    { name: 'levels', left: width - size, top: 0, right: width, bottom: size },
    { name: 'hint', left: 0, top: height - size, right: size, bottom: height },
  ];
}

export function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
