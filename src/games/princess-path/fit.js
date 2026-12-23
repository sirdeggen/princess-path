// Camera fit for the isometric stage. Pure, so test/fit.test.js can check every puzzle at every viewport.
import { extent, footprint } from './rules.js';

export const ISO = 0.8164966; // projected length of a unit edge, per world unit of scale
export const VIEWPORTS = [
  { name: 'landscape', W: 1024, H: 768 }, { name: 'portrait', W: 768, H: 1024 }, { name: 'wide', W: 1366, H: 1024 },
  { name: 'narrow', W: 744, H: 1133 }, { name: 'phone', W: 390, H: 844 },
];

/** Space the HUD keeps: the top bar, and the bottom (buttons and narration bar). */
export function margins(W, H) {
  const portrait = H > W;
  const phone = W < 600;
  return { top: phone ? 84 : 96, bottom: phone ? 230 : portrait ? 190 : 120, side: 24 };
}

/** u, the projected edge length in px (every cell edge and every level project to this length). */
export function cellSize(e, W, H) {
  const m = margins(W, H);
  const span = e.w + e.d;
  return Math.min((W - 2 * m.side) / (span * 0.866 + 0.8), (H - m.top - m.bottom) / (span * 0.5 + (e.h - 1) * 0.9 + 1.8));
}

/** Screen box of the island in units of u, relative to the focus point: right/up, with the figures standing on the pads. */
export function boundsU(puzzle) {
  const e = puzzle.fixedExtent || extent(puzzle);
  const f = { x: e.x0 + (e.w - 1) / 2, y: e.y0 + (e.h - 1) / 2, z: e.z0 + (e.d - 1) / 2 };
  let x0 = 1e9; let x1 = -1e9; let y0 = 1e9; let y1 = -1e9;
  const put = (x, y, z, up = 0) => {
    const sx = 0.866 * ((x - f.x) - (z - f.z));
    const sy = 0.5 * (2 * (y - f.y) - (x - f.x) - (z - f.z));
    x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy + up);
  };
  const cells = puzzle.fixedExtent ? [{ x: e.x0, y: e.y0, z: e.z0 }, { x: e.x0 + e.w - 1, y: e.y0, z: e.z0 }, { x: e.x0, y: e.y0, z: e.z0 + e.d - 1 }, { x: e.x0 + e.w - 1, y: e.y0 + e.h - 1, z: e.z0 + e.d - 1 }].map((c) => ({ c, p: { type: 'slab' } })) : puzzle.pieces.flatMap((p) => footprint(p).map((c) => ({ c, p })));
  for (const { c, p } of cells) {
    for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) put(c.x + dx, c.y + 0.3, c.z + dz, p.type === 'block' ? 1.6 : 0);
  }
  for (const w of puzzle.walkers) { put(w.from[0], w.from[1] + 0.36, w.from[2], 1.95); put(w.to[0], w.to[1] + 0.36, w.to[2], 0.4); }
  return { x0, x1, y0, y1 };
}

/** Everything the stage needs to place a puzzle: pixels per world unit, and the screen centre of the footprint. */
export function viewFor(puzzle, W, H) {
  const e = puzzle.fixedExtent || extent(puzzle);
  const m = margins(W, H);
  // free play keeps the stone tray (left, landscape) clear of the table
  const tray = puzzle.free && W > H;
  let u = cellSize(e, tray ? W - 220 : W, H);
  const b = boundsU(puzzle);
  const freeH = H - m.top - m.bottom;
  const hUnits = b.y1 - b.y0 + 0.5;
  if (hUnits * u > freeH) u = Math.max(30, freeH / hUnits);
  const focus = { x: e.x0 + (e.w - 1) / 2, y: e.y0 + (e.h - 1) / 2, z: e.z0 + (e.d - 1) / 2 };
  const cyArea = m.top + freeH / 2;
  const cy = cyArea + ((b.y0 + b.y1) / 2) * u;
  const cx = W / 2 + (tray ? 80 : 0) - ((b.x0 + b.x1) / 2) * u;
  return { u, s: u / ISO, cx, cy, focus, extent: e, bounds: b };
}

/** Approximate screen height of a figure 1.7 units tall, in px. */
export const figurePx = (u) => 1.7 * u;
