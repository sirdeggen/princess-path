// Camera fit for the isometric stage. Pure, so test/fit.test.js can check every puzzle at every viewport.
import { extent, footprint } from './rules.js';
import { shapeOf } from './shape.js';

export const ISO = 0.8164966; // projected length of a unit edge, per world unit of scale
export const VIEWPORTS = [
  { name: 'landscape', W: 1024, H: 768 }, { name: 'portrait', W: 768, H: 1024 }, { name: 'wide', W: 1366, H: 1024 },
  { name: 'narrow', W: 744, H: 1133 }, { name: 'phone', W: 390, H: 844 },
];

/** Space the HUD keeps: the top bar, and the bottom (buttons and narration bar). */
export function margins(W, H) {
  if (shapeOf(W, H) === 'side') return { top: 12, bottom: 130, side: 94 }; // a rail of buttons each side, the narration bar under
  const portrait = H > W;
  const phone = W < 600;
  return { top: phone ? 84 : 96, bottom: phone ? 230 : portrait ? 190 : 132, side: 24 };
}

/**
 * The island the road stands on, as rectangles on the ground (world x and z): every column the road touches, grown
 * by half a cell, with an apron round both ends where friends stand. It hugs the road instead of a box round it.
 * Built on a half-cell grid; runs along x are merged, so a puzzle needs only a few boxes.
 */
export function platformTiles(puzzle) {
  const t = new Set();
  const put = (i, j) => t.add(`${i},${j}`);
  const cell = (x, z, r = 0) => { for (let i = 2 * x - r; i <= 2 * x + 1 + r; i += 1) for (let j = 2 * z - r; j <= 2 * z + 1 + r; j += 1) put(i, j); };
  for (const p of puzzle.pieces) for (const c of footprint(p)) cell(Math.round(c.x), Math.round(c.z), 1);
  for (const w of puzzle.walkers) {
    for (const [x, z, a, b] of [[w.from[0], w.from[2], 2, 1], [w.to[0], w.to[2], 1, 1]]) {
      for (let i = 2 * x - a * 2 + 1; i <= 2 * x + 2; i += 1) for (let j = 2 * z - 1; j <= 2 * z + b * 2; j += 1) put(i, j);
    }
  }
  const ii = [...t].map((k) => +k.split(',')[0]); const jj = [...t].map((k) => +k.split(',')[1]);
  const all = new Set(t);
  for (let i = Math.min(...ii); i <= Math.max(...ii); i += 1) for (let j = Math.min(...jj); j <= Math.max(...jj); j += 1) {
    if (t.has(`${i},${j}`)) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([di, dj]) => t.has(`${i + di},${j + dj}`)).length >= 3) all.add(`${i},${j}`);
  }
  return all;
}

/** Tiles of a half-cell grid (tile i spans x from i/2 - 1/2 to i/2) as rectangles, runs along x merged. */
export function tileRects(tiles) {
  const ii = [...tiles].map((k) => +k.split(',')[0]); const jj = [...tiles].map((k) => +k.split(',')[1]);
  const rects = [];
  for (let j = Math.min(...jj); j <= Math.max(...jj); j += 1) {
    let start = null;
    for (let i = Math.min(...ii); i <= Math.max(...ii) + 1; i += 1) {
      const on = tiles.has(`${i},${j}`);
      if (on && start === null) start = i;
      if (!on && start !== null) { rects.push({ x0: start * 0.5 - 0.5, x1: i * 0.5 - 0.5, z0: j * 0.5 - 0.5, z1: j * 0.5 }); start = null; }
    }
  }
  return rects;
}

/** u, the projected edge length in px (every cell edge and every level project to this length). */
export function cellSize(e, W, H) {
  const m = margins(W, H);
  const span = e.w + e.d;
  return Math.min((W - 2 * m.side) / (span * 0.866 + 0.8), (H - m.top - m.bottom) / (span * 0.5 + (e.h - 1) * 0.9 + 1.8));
}

/** The same, for a table of w by h px (free play: the part of the window the buttons leave free). */
export function cellSizeIn(e, w, h) {
  const span = e.w + e.d;
  return Math.min((w - 48) / (span * 0.866 + 0.8), h / (span * 0.5 + (e.h - 1) * 0.9 + 1.8));
}

/** Screen box of the island in units of u, relative to the focus point: right/up, with the figures standing on the pads. */
export function boundsU(puzzle, yaw = puzzle.view || 0) {
  const e = puzzle.fixedExtent || extent(puzzle);
  const f = { x: e.x0 + (e.w - 1) / 2, y: e.y0 + (e.h - 1) / 2, z: e.z0 + (e.d - 1) / 2 };
  let x0 = 1e9; let x1 = -1e9; let y0 = 1e9; let y1 = -1e9;
  const cs = Math.round(Math.cos(yaw * Math.PI / 2)); const sn = Math.round(Math.sin(yaw * Math.PI / 2));
  const put = (x, y, z, up = 0) => {
    // the world turns about the footprint centre by whole quarter turns
    const dx = (x - f.x) * cs + (z - f.z) * sn; const dz = -(x - f.x) * sn + (z - f.z) * cs;
    const sx = 0.866 * (dx - dz);
    const sy = 0.5 * (2 * (y - f.y) - dx - dz);
    x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy + up);
  };
  const cells = puzzle.fixedExtent ? [{ x: e.x0, y: e.y0, z: e.z0 }, { x: e.x0 + e.w - 1, y: e.y0, z: e.z0 }, { x: e.x0, y: e.y0, z: e.z0 + e.d - 1 }, { x: e.x0 + e.w - 1, y: e.y0 + e.h - 1, z: e.z0 + e.d - 1 }].map((c) => ({ c, p: { type: 'slab' } })) : puzzle.pieces.flatMap((p) => footprint(p).map((c) => ({ c, p })));
  for (const { c, p } of cells) {
    for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) put(c.x + dx, c.y + 0.3, c.z + dz, p.type === 'block' ? 1.6 : 0);
  }
  for (const w of puzzle.walkers) { put(w.from[0], w.from[1] + 0.36, w.from[2], 1.95); put(w.to[0], w.to[1] + 0.36, w.to[2], puzzle.kind === 'beacon' ? 1.9 : 0.4); }
  if (!puzzle.fixedExtent && puzzle.chapter !== 3) { // the lake has no island under the road
    // the island itself: its far corners (a shade inside the rim) and the underside of its slab
    for (const r of tileRects(platformTiles(puzzle))) for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1 + 0.0], [r.x1, r.z1]]) put(x, -0.7, z);
  }
  return { x0, x1, y0, y1 };
}

/** Does this puzzle ask her to turn the world? */
export const turns = (puzzle) => Boolean(puzzle.joins) || puzzle.solution.some((t) => t === 'L' || t === 'R');

/** Everything the stage needs to place a puzzle: pixels per world unit, and the screen centre of the footprint. */
export function viewFor(puzzle, W, H, yaw = puzzle.view || 0) {
  const e = puzzle.fixedExtent || extent(puzzle);
  let m = margins(W, H);
  // free play keeps its buttons clear of the table: freeLayout says which part of the window is the table's
  const A = puzzle.free ? puzzle.area : null;
  if (A) m = { top: A.y0, bottom: H - A.y1, side: 24 };
  // (no area given: the tray is on the left in landscape)
  const tray = !A && puzzle.free && W > H;
  const b = boundsU(puzzle, yaw);
  const freeH = H - m.top - m.bottom;
  const floor = shapeOf(W, H) === 'side' ? 22 : 30; // the tallest boards shrink a little more on a phone on its side, rather than leave the window
  const hUnits = b.y1 - b.y0 + 0.5;
  let u;
  if (puzzle.fixedExtent) {
    u = A ? cellSizeIn(e, A.x1 - A.x0, freeH) : cellSize(e, tray ? W - 220 : W, H);
    if (hUnits * u > freeH) u = Math.max(floor, freeH / hUnits);
  } else {
    // fit the road and its island, not a box around them; the heroine never grows past a third of the screen
    let bw = b.x1 - b.x0; let bh = hUnits;
    if (turns(puzzle)) {
      // the world is part of this puzzle's idea: the island must fit at every quarter turn (the camera re-centres on each)
      for (let q = 1; q < 4; q += 1) { const o = boundsU(puzzle, (yaw + q) % 4); bw = Math.max(bw, o.x1 - o.x0); bh = Math.max(bh, o.y1 - o.y0 + 0.5); }
    }
    u = Math.max(floor, Math.min((W - 2 * m.side) / (bw + 0.3), freeH / bh, H * 0.2));
  }
  const focus = { x: e.x0 + (e.w - 1) / 2, y: e.y0 + (e.h - 1) / 2, z: e.z0 + (e.d - 1) / 2 };
  const cyArea = m.top + freeH / 2;
  const cy = cyArea + ((b.y0 + b.y1) / 2) * u;
  const cx = (A ? (A.x0 + A.x1) / 2 : W / 2 + (tray ? 80 : 0)) - ((b.x0 + b.x1) / 2) * u;
  return { u, s: u / ISO, cx, cy, focus, extent: e, bounds: b };
}

/** Approximate screen height of a figure 1.7 units tall, in px. */
export const figurePx = (u) => 1.7 * u;
