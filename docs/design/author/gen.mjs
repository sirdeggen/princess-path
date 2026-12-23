// Design aid, not shipped: grows candidate puzzles backwards from a solved arrangement, scrambles them
// with random legal actions (so every candidate is solvable by construction) and ranks them.
import { createState, act, tokensOf, routes, solve, space, greedy, layoutIssues, extent, footprint, cellKey } from '../engine.mjs';

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W as [dx,dz]
const pick = (r, a) => a[Math.floor(r() * a.length)];

// piece type + rot that provides exactly the wanted openings (list of dir indexes 0..3), or null
function fit(want, r, allowTee) {
  const set = new Set(want);
  const opts = [];
  for (let rot = 0; rot < 4; rot += 1) {
    const rotD = (d) => (d + rot) % 4;
    const has = (list) => new Set(list.map(rotD));
    const straight = has([0, 2]); const corner = has([0, 1]); const tee = has([0, 1, 2]);
    const cover = (o) => [...set].every((d) => o.has(d));
    if (set.size <= 2 && cover(straight) && set.size === 2 && [...set].every((d) => straight.has(d))) opts.push({ type: 'straight', rot });
    if (set.size === 2 && cover(corner)) opts.push({ type: 'corner', rot });
    if (set.size === 1 && cover(straight)) opts.push({ type: 'straight', rot });
    if (set.size === 1 && cover(corner)) opts.push({ type: 'corner', rot });
    if (allowTee && set.size <= 3 && cover(tee)) opts.push({ type: 'tee', rot });
  }
  return opts.length ? pick(r, opts) : null;
}

export function candidate(seed, o = {}) {
  const r = rng(seed);
  const segs = o.segs ?? 2;
  const cells = []; // backbone {x,y,z, inD, outD}
  let cur = { x: 1 + Math.floor(r() * 2), y: 0, z: 1 + Math.floor(r() * 3) };
  const used = new Set();
  const add = (c, inD, outD) => { cells.push({ ...c, inD, outD }); used.add(cellKey(c)); };
  let inD = null;
  for (let s = 0; s < segs; s += 1) {
    const len = 1 + Math.floor(r() * 2); // cells before the exit cell
    let c = cur;
    for (let i = 0; i < len; i += 1) {
      const out = pick(r, [0, 1, 2, 3]);
      if (inD !== null && out === (inD + 2) % 4) continue;
      add(c, inD, out);
      c = { x: c.x + DIRS[out][0], y: c.y, z: c.z + DIRS[out][1] };
      inD = (out + 2) % 4;
      if (used.has(cellKey(c))) return null;
    }
    // exit cell with a join (except after the last segment)
    if (s === segs - 1) { add(c, inD, null); break; }
    const e = pick(r, [1, 2, 3, 0]);
    if (e === inD) return null;
    add(c, inD, e);
    const t = pick(r, o.ts || [1, 1, 2, -1]);
    const seam = { x: c.x + DIRS[e][0], y: c.y, z: c.z + DIRS[e][1] };
    cur = { x: seam.x + t, y: seam.y + t, z: seam.z + t };
    inD = (e + 2) % 4;
    if (cur.x < 0 || cur.z < 0 || cur.x > 5 || cur.z > 5 || cur.y < 0 || cur.y > 3) return null;
    if (used.has(cellKey(cur))) return null;
  }
  // bounds
  for (const c of cells) if (c.x < 0 || c.z < 0 || c.x > 5 || c.z > 5 || c.y < 0 || c.y > 3) return null;
  const pieces = [];
  cells.forEach((c, i) => {
    const want = [];
    if (c.inD !== null) want.push(c.inD);
    if (c.outD !== null) want.push(c.outD);
    const id = `p${i}`;
    if (i === 0) { pieces.push({ id: 's', type: 'pad', x: c.x, y: c.y, z: c.z, fixed: true, rot: 0 }); return; }
    if (i === cells.length - 1) { pieces.push({ id: 'g', type: 'pad', x: c.x, y: c.y, z: c.z, fixed: true, rot: 0 }); return; }
    const f = fit(want, r, o.tee !== false);
    if (!f) { pieces.length = 0; return; }
    pieces.push({ id, type: f.type, x: c.x, y: c.y, z: c.z, rot: f.rot });
  });
  if (pieces.length !== cells.length) return null;
  // decoys
  const nd = o.decoys ?? 1;
  for (let i = 0; i < nd; i += 1) {
    const x = Math.floor(r() * 6); const z = Math.floor(r() * 6); const y = 0;
    const k = cellKey({ x, y, z });
    if (used.has(k) || pieces.some((p) => footprint(p).some((c) => cellKey(c) === k))) continue;
    pieces.push({ id: `d${i}`, type: pick(r, ['straight', 'corner', 'tee']), x, y, z, rot: Math.floor(r() * 4) });
  }
  // blocks
  const nb = o.blocks ?? 1;
  for (let i = 0; i < nb; i += 1) {
    const x = Math.floor(r() * 6); const z = Math.floor(r() * 6); const y = Math.floor(r() * 2);
    const k = cellKey({ x, y, z });
    if (pieces.some((p) => footprint(p).some((c) => cellKey(c) === k))) continue;
    pieces.push({ id: `k${i}`, type: 'block', x, y, z, kind: 'tower' });
  }
  // twins
  if (o.twins) {
    const t = pieces.filter((p) => ['straight', 'corner', 'tee'].includes(p.type) && p.id.startsWith('p'));
    if (t.length >= 2) { const a = pick(r, t); let b = pick(r, t); while (b === a) b = pick(r, t); a.link = 'rib'; b.link = 'rib'; }
  }
  const puzzle = { id: `g${seed}`, joins: true, view: 0, walkers: [{ who: 'audrey', from: [cells[0].x, cells[0].y, cells[0].z], to: [cells.at(-1).x, cells.at(-1).y, cells.at(-1).z] }], pieces };
  if (layoutIssues(puzzle).length) return null;
  // scramble from solved at some yaw where it is solved
  let s0 = createState(puzzle);
  let target = null;
  for (let y = 0; y < 4; y += 1) { const st = { ...s0, yaw: y }; if (routes(st, puzzle)) { target = st; break; } }
  if (!target) return null;
  let s = target;
  const toks = tokensOf(s);
  const steps = o.scramble ?? 10;
  for (let i = 0; i < steps; i += 1) s = act(s, pick(r, toks));
  if (routes(s, puzzle)) return null;
  puzzle.pieces = s.pieces.map((p) => ({ ...p }));
  puzzle.view = s.yaw;
  return puzzle;
}
