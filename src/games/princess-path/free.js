// Free play model: the builder's table. Pure. A slot is { name, at, joins, cells } where cells are saved arrays
// [type, x, y, z, rot, extra?, group?]; in memory the board is a list of piece objects built by fromCells().
import { footprint, routes, createState, tappable } from './rules.js';

export const BOARD = { x: 6, z: 6, y: 3 };
export const MAX_SLOTS = 8;
export const TYPES = ['pad', 'straight', 'corner', 'tee', 'stairs', 'bridge', 'lever', 'lift', 'raft', 'block'];
export const BLOCKS = ['house', 'tower', 'tree'];
const GROUP = /^r\d+$/;

/** What the tray shows. Nothing is ever shown locked: an item simply is not there until she has learned it. */
export function trayFor(solved) {
  const has = (id) => solved.includes(id);
  const tray = ['straight', 'corner', 'tee', 'pad:0', 'pad:1', 'tower', 'house', 'tree'];
  if (has('c1k')) tray.push('stairs');
  if (has('c2a')) tray.push('bridge', 'lever');
  if (has('c2b')) tray.push('lift');
  if (has('c3a')) tray.push('tie');
  if (has('c3b')) tray.push('raft');
  return tray;
}
export const joinsUnlocked = (solved) => solved.includes('c4a');

export const emptySlot = () => ({ name: '', at: 0, joins: false, cells: [] });

const inBoard = (x, y, z) => Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(z) && x >= 0 && z >= 0 && y >= 0 && x < BOARD.x && z < BOARD.z && y < BOARD.y;

/** A saved cell array as a piece object, or null when it is not a legal cell. */
export function fromCell(a) {
  if (!Array.isArray(a) || !TYPES.includes(a[0])) return null;
  const [type, x, y, z, rot] = a;
  if (!inBoard(x, y, z) || !Number.isInteger(rot) || rot < 0 || rot > 3) return null;
  const p = { type, x, y, z, rot };
  let rest = a.slice(5);
  if (rest.length && typeof rest[rest.length - 1] === 'string' && GROUP.test(rest[rest.length - 1])) { p.group = rest[rest.length - 1]; rest = rest.slice(0, -1); }
  const extra = rest[0];
  if (type === 'lift') { p.extra = Number.isInteger(extra) ? extra : y + 1; if (p.extra <= y || p.extra >= BOARD.y) return null; }
  else if (type === 'raft') { p.extra = extra === 'z' ? 'z' : 'x'; }
  else if (type === 'lever') { p.extra = Array.isArray(extra) ? extra.filter((c) => Array.isArray(c) && c.length === 3 && c.every(Number.isInteger)).slice(0, 8) : []; }
  else if (type === 'pad') { if (rot > 1) return null; }
  else if (type === 'block') { if (rot > 2) return null; }
  if (['pad', 'block', 'lever', 'lift', 'bridge', 'raft'].includes(type) && type !== 'bridge' && type !== 'lift') delete p.group;
  return p;
}
export function toCell(p) {
  const out = [p.type, p.x, p.y, p.z, p.rot];
  if (p.extra !== undefined) out.push(p.extra);
  if (p.group) out.push(p.group);
  return out;
}

/** Cells a free piece fills. */
export function cellsOf(p) {
  const base = { id: 'q', ...p, type: p.type === 'lift' ? 'lift' : p.type, high: p.extra, slots: p.type === 'raft' ? raftSlots(p) : undefined };
  return footprint(base);
}
export function raftSlots(p) { return [0, 1, 2].map((i) => (p.extra === 'z' ? [p.x, p.y, p.z + i] : [p.x + i, p.y, p.z])); }

export function fits(board, p, ignore = null) {
  if (!inBoard(p.x, p.y, p.z)) return false;
  const cells = cellsOf(p);
  if (cells.some((c) => !inBoard(c.x, c.y, c.z))) return false;
  if (p.type === 'pad') {
    const same = board.filter((q) => q !== ignore && q.type === 'pad' && q.rot === p.rot);
    if (same.length) return false;
  }
  const taken = new Set();
  for (const q of board) if (q !== ignore) for (const c of cellsOf(q)) taken.add(`${c.x},${c.y},${c.z}`);
  return cells.every((c) => !taken.has(`${c.x},${c.y},${c.z}`));
}

export function fromCells(cells) {
  const board = [];
  for (const a of cells || []) {
    const p = fromCell(a);
    if (p && fits(board, p)) board.push(p);
  }
  // levers keep only targets that exist
  for (const p of board) if (p.type === 'lever') p.extra = p.extra.filter((c) => board.some((q) => (q.type === 'bridge' || q.type === 'lift') && q.x === c[0] && q.y === c[1] && q.z === c[2]));
  return board;
}
export const toCells = (board) => board.map(toCell);

export function sanitizeSlots(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const s of raw.slice(0, MAX_SLOTS)) {
    if (!s || typeof s !== 'object') continue;
    out.push({ name: '', at: Number.isInteger(s.at) && s.at >= 0 ? s.at : 0, joins: s.joins === true, cells: toCells(fromCells(s.cells)) });
  }
  return out;
}

/** Add a piece (a copy). Returns the new board, or null if it does not fit. */
export function place(board, p) {
  if (!fits(board, p)) return null;
  return [...board, { ...p }];
}
export const at = (board, x, y, z) => board.find((q) => cellsOf(q).some((c) => c.x === x && c.y === y && c.z === z)) || null;
export const remove = (board, p) => board.filter((q) => q !== p).map((q) => (q.type === 'lever' ? { ...q, extra: q.extra.filter((c) => !cellsOf(p).some((d) => d.x === c[0] && d.y === c[1] && d.z === c[2])) } : q));
export const move = (board, p, x, y, z) => { const np = { ...p, x, y, z }; if (np.type === 'lift' && np.extra !== undefined) np.extra = z === p.z && y === p.y ? np.extra : y + (p.extra - p.y); const rest = board.filter((q) => q !== p); return fits(rest, np) ? [...rest, np] : null; };

/** Next unused ribbon group name. */
export const nextGroup = (board) => { let n = 1; const used = new Set(board.map((p) => p.group)); while (used.has(`r${n}`)) n += 1; return `r${n}`; };

/** The board as a rules puzzle. Pieces are named p0, p1 ... in board order. */
export function toPuzzle(board, joins = false) {
  const pieces = board.map((p, i) => {
    const q = { id: `p${i}`, type: p.type, x: p.x, y: p.y, z: p.z, rot: p.type === 'pad' || p.type === 'block' ? 0 : p.rot };
    if (p.type === 'pad') q.fixed = true;
    if (p.type === 'block') q.kind = BLOCKS[p.rot] || 'tower';
    if (p.group) q.link = p.group;
    if (p.type === 'lift') { q.high = p.extra; q.up = false; q.fixed = true; }
    if (p.type === 'bridge') q.down = false;
    if (p.type === 'raft') { q.slots = raftSlots(p); q.at = 0; q.shape = 'straight'; q.rot = p.rot; }
    if (p.type === 'lever') { q.on = false; q.targets = p.extra.map((c) => { const i = board.findIndex((t) => t.x === c[0] && t.y === c[1] && t.z === c[2] && (t.type === 'bridge' || t.type === 'lift')); return i >= 0 ? `p${i}` : null; }).filter(Boolean); }
    return q;
  });
  const start = board.findIndex((p) => p.type === 'pad' && p.rot === 0);
  const goal = board.findIndex((p) => p.type === 'pad' && p.rot === 1);
  const walkers = start >= 0 && goal >= 0 ? [{ who: 'audrey', from: [board[start].x, board[start].y, board[start].z], to: [board[goal].x, board[goal].y, board[goal].z] }] : [];
  return { id: 'free', pieces, walkers, joins, view: 0, needs: [] };
}

/** Is there a road from her pad to the beacon pad in the current arrangement? Returns the walk (cells) or null. */
export function routeOf(puzzle, state) {
  if (!puzzle.walkers.length) return null;
  const r = routes(state, puzzle);
  return r ? r[0] : null;
}
export const stateOf = (puzzle) => createState(puzzle, []);
export { tappable };
