// Princess Path rules, v2. Pure ES module, no DOM. This file is NORMATIVE: port it as
// src/games/princess-path/rules.js (keep exports and behaviour) and keep its tests green.
// It extends the shipped path.js (same pieces, same turning, same stairs and lift rules)
// with: a viewpoint (yaw) that can join roads which touch in the picture, a lever with
// several targets, walkers with their own goals, gift pieces, and scenery blocks.
//
// Coordinates: x east, z south, y up. A cell is {x, y, z}. North is -z.
// Yaw v = 0..3 is where the camera stands: 0 south-east, 1 south-west, 2 north-west, 3 north-east.
// Action tokens: a piece id (tap it: a quarter turn clockwise), id+'-' (a quarter turn counter-clockwise),
// 'L' (turn the world left: the near corner swings to the left, yaw-1) and 'R' (turn right, yaw+1).

const N = { dx: 0, dz: -1, dy: 0 };
const E = { dx: 1, dz: 0, dy: 0 };
const S = { dx: 0, dz: 1, dy: 0 };
const W = { dx: -1, dz: 0, dy: 0 };
const UP_N = { dx: 0, dz: -1, dy: 1 };

/** Openings at rot 0. A tap turns a piece one quarter clockwise as seen from above. */
export const SHAPES = {
  straight: [N, S],
  corner: [N, E],
  tee: [N, E, S],
  pad: [N, E, S, W],
  lift: [N, E, S, W],
  stairs: [S, UP_N],
};

/** Horizontal part of the direction towards the camera, per yaw. Vertical part is always +1. */
export const VIEW_AXIS = [
  { x: 1, z: 1 },
  { x: -1, z: 1 },
  { x: -1, z: -1 },
  { x: 1, z: -1 },
];

export function rotateXZ(dx, dz, rot) {
  let x = dx;
  let z = dz;
  for (let i = 0; i < (((rot % 4) + 4) % 4); i += 1) {
    const nx = -z;
    z = x;
    x = nx;
  }
  return { dx: x === 0 ? 0 : x, dz: z === 0 ? 0 : z };
}

export const cellKey = (c) => `${c.x},${c.y},${c.z}`;

export function shapeOf(p) {
  if (p.type === 'bridge') return p.down ? 'straight' : null;
  if (p.type === 'raft') return p.shape || 'straight';
  return SHAPES[p.type] ? p.type : null;
}

export function openings(p) {
  const shape = shapeOf(p);
  if (!shape) return [];
  return SHAPES[shape].map((o) => {
    const t = rotateXZ(o.dx, o.dz, p.rot || 0);
    return { dx: t.dx, dz: t.dz, dy: o.dy };
  });
}

const opens = (p, dx, dz, dy) => openings(p).some((o) => o.dx === dx && o.dz === dz && o.dy === dy);

/** Cells a piece stands on right now (roads you can walk). */
export function cellsFor(p) {
  if (p.type === 'lever' || p.type === 'block' || p.type === 'socket') return [];
  if (p.type === 'raft') {
    const s = p.slots[p.at || 0];
    return [{ x: s[0], y: s[1], z: s[2] }];
  }
  if (p.type === 'lift') {
    const cells = [{ x: p.x, y: p.y, z: p.z }];
    if (p.up) cells.push({ x: p.x, y: p.high, z: p.z });
    return cells;
  }
  return [{ x: p.x, y: p.y, z: p.z }];
}

/** Every cell a piece may ever fill (used for overlap checks and for what blocks the view). */
export function footprint(p) {
  if (p.type === 'raft') return p.slots.map((s) => ({ x: s[0], y: s[1], z: s[2] }));
  if (p.type === 'lift') {
    const out = [];
    for (let y = p.y; y <= p.high; y += 1) out.push({ x: p.x, y, z: p.z });
    return out;
  }
  if (p.type === 'stairs') return [{ x: p.x, y: p.y, z: p.z }, { x: p.x, y: p.y + 1, z: p.z }];
  return [{ x: p.x, y: p.y, z: p.z }];
}

/** What stands in the way of the eye right now. Rafts count only where they float. */
function solid(p) {
  if (p.type === 'raft') return cellsFor(p);
  if (p.type === 'socket') return [];
  if (p.type === 'stairs') return [{ x: p.x, y: p.y, z: p.z }]; // the headroom above a stair is air
  return footprint(p);
}

/** Can the eye see this piece's cell from this yaw? A tower (or anything solid) straight in front hides it. */
export function visible(state, p) {
  if (!state.joins) return true;
  const axis = VIEW_AXIS[((state.yaw % 4) + 4) % 4];
  const occ = new Set();
  for (const q of state.pieces) if (q !== p) for (const c of solid(q)) occ.add(cellKey(c));
  const cells = p.type === 'lever' ? [{ x: p.x, y: p.y, z: p.z }] : (cellsFor(p).length ? cellsFor(p) : [{ x: p.x, y: p.y, z: p.z }]);
  return cells.some((c) => {
    for (let s = 1; s <= 4; s += 1) if (occ.has(cellKey({ x: c.x + axis.x * s, y: c.y + s, z: c.z + axis.z * s }))) return false;
    return true;
  });
}

export function tappable(p) {
  if (!p) return false;
  if (p.type === 'lever' || p.type === 'raft') return true;
  if (p.fixed || ['pad', 'lift', 'bridge', 'block', 'socket'].includes(p.type)) return false;
  return Boolean(SHAPES[p.type]);
}

/** Build the live piece list for a puzzle. Pieces marked gift:'<id>' exist only if the gift is held. */
export function createState(puzzle, gifts = []) {
  const held = new Set(gifts);
  const pieces = puzzle.pieces.map((p) => {
    if (p.gift && !held.has(p.gift)) return { id: `${p.id}`, type: 'socket', x: p.x, y: p.y, z: p.z, gift: p.gift };
    return { ...p };
  });
  return { pieces, yaw: puzzle.view || 0, joins: Boolean(puzzle.joins) };
}

function graph(pieces) {
  const byKey = new Map();
  for (const piece of pieces) {
    for (const cell of cellsFor(piece)) {
      const key = cellKey(cell);
      if (!byKey.has(key)) byKey.set(key, { piece, cell, key });
    }
  }
  return byKey;
}

function occupiedSet(pieces) {
  const set = new Set();
  for (const p of pieces) for (const c of solid(p)) set.add(cellKey(c));
  return set;
}

const MAX_T = 2;

/** Roads that touch in the picture from this yaw: B stands where A's neighbour would appear. */
export function viewJoins(pieces, yaw, byKey = graph(pieces)) {
  const axis = VIEW_AXIS[((yaw % 4) + 4) % 4];
  const occ = occupiedSet(pieces);
  const free = (c) => !occ.has(cellKey(c));
  const clearAhead = (c) => {
    for (let s = 1; s <= 4; s += 1) {
      if (occ.has(cellKey({ x: c.x + axis.x * s, y: c.y + s, z: c.z + axis.z * s }))) return false;
    }
    return true;
  };
  const out = [];
  for (const a of byKey.values()) {
    if (!clearAhead(a.cell)) continue;
    for (const o of openings(a.piece)) {
      if (o.dy !== 0) continue;
      const seam = { x: a.cell.x + o.dx, y: a.cell.y, z: a.cell.z + o.dz };
      if (!free(seam)) continue;
      for (let t = -MAX_T; t <= MAX_T; t += 1) {
        if (t === 0) continue;
        const bc = { x: seam.x + axis.x * t, y: seam.y + t, z: seam.z + axis.z * t };
        const b = byKey.get(cellKey(bc));
        if (!b || b.piece === a.piece) continue;
        if (!opens(b.piece, -o.dx, -o.dz, 0)) continue;
        if (!clearAhead(bc)) continue;
        if (!free({ x: bc.x - o.dx, y: bc.y, z: bc.z - o.dz })) continue;
        out.push([a.key, b.key]);
      }
    }
  }
  return out;
}

function neighbours(node, byKey, joinsFrom) {
  const out = [];
  const { piece, cell } = node;
  if (piece.type === 'lift' && piece.up) {
    const otherY = cell.y === piece.y ? piece.high : piece.y;
    const other = byKey.get(cellKey({ x: cell.x, y: otherY, z: cell.z }));
    if (other && other.piece === piece) out.push(other);
  }
  for (const o of openings(piece)) {
    const x = cell.x + o.dx;
    const z = cell.z + o.dz;
    if (o.dy === 1) {
      const upper = byKey.get(cellKey({ x, y: cell.y + 1, z }));
      if (upper && opens(upper.piece, -o.dx, -o.dz, 0)) out.push(upper);
      continue;
    }
    const level = byKey.get(cellKey({ x, y: cell.y, z }));
    if (level && opens(level.piece, -o.dx, -o.dz, 0)) out.push(level);
    const below = byKey.get(cellKey({ x, y: cell.y - 1, z }));
    if (below && below.piece.type === 'stairs' && opens(below.piece, -o.dx, -o.dz, 1)) out.push(below);
  }
  for (const k of joinsFrom.get(node.key) || []) out.push(byKey.get(k));
  return out;
}

/** Build the walkable network of a state once: nodes by cell, plus picture joins. */
export function network(state, { viewJoin = state.joins } = {}) {
  const byKey = graph(state.pieces);
  const joinsFrom = new Map();
  if (viewJoin) {
    for (const [a, b] of viewJoins(state.pieces, state.yaw, byKey)) {
      if (!joinsFrom.has(a)) joinsFrom.set(a, []);
      if (!joinsFrom.has(b)) joinsFrom.set(b, []);
      joinsFrom.get(a).push(b);
      joinsFrom.get(b).push(a);
    }
  }
  return { byKey, joinsFrom };
}

export function searchIn(net, from) {
  const { byKey, joinsFrom } = net;
  const start = cellKey({ x: from[0], y: from[1], z: from[2] });
  const prev = new Map();
  if (!byKey.has(start)) return { prev, byKey };
  prev.set(start, null);
  const queue = [start];
  for (let head = 0; head < queue.length; head += 1) {
    const node = byKey.get(queue[head]);
    for (const other of neighbours(node, byKey, joinsFrom)) {
      if (prev.has(other.key)) continue;
      prev.set(other.key, node.key);
      queue.push(other.key);
    }
  }
  return { prev, byKey };
}

/** Cells reachable from `from`, with the way there. Set viewJoin:false to ignore picture joins. */
export function search(state, from, opt) {
  return searchIn(network(state, opt), from);
}

/** One walk (list of cells) per walker, or null unless every walker can reach their goal. */
export function routes(state, puzzle) {
  const net = network(state);
  const walks = [];
  for (const w of puzzle.walkers) {
    const { prev, byKey } = searchIn(net, w.from);
    const goal = cellKey({ x: w.to[0], y: w.to[1], z: w.to[2] });
    if (!prev.has(goal)) return null;
    const walk = [];
    for (let c = goal; c; c = prev.get(c)) walk.push({ ...byKey.get(c).cell });
    walks.push(walk.reverse());
  }
  return walks;
}

/** Cells the lit road already reaches from any walker (the glow). */
export function reach(state, puzzle) {
  const net = network(state);
  const out = new Set();
  for (const w of puzzle.walkers) for (const k of searchIn(net, w.from).prev.keys()) out.add(k);
  return out;
}

export function turnsWith(state, id) {
  const cur = state.pieces.find((p) => p.id === id);
  if (!cur || !tappable(cur)) return [];
  if (cur.type === 'lever' || cur.type === 'raft' || !cur.link) return [id];
  return state.pieces.filter((p) => p.id === id || (p.link === cur.link && tappable(p))).map((p) => p.id);
}

function flip(p) {
  if (p.type === 'bridge') return { ...p, down: !p.down };
  if (p.type === 'lift') return { ...p, up: !p.up };
  return p;
}

/** Apply one action token. Returns the same state object when nothing changes. */
export function act(state, token) {
  if (token === 'L') return { ...state, yaw: (state.yaw + 3) % 4 };
  if (token === 'R') return { ...state, yaw: (state.yaw + 1) % 4 };
  const back = token.endsWith('-');
  const id = back ? token.slice(0, -1) : token;
  const cur = state.pieces.find((p) => p.id === id);
  if (!cur || !tappable(cur) || !visible(state, cur)) return state;
  if (back && cur.type === 'lever') return state;
  if (cur.type === 'lever') {
    const targets = new Set(cur.targets);
    return {
      ...state,
      pieces: state.pieces.map((p) => {
        if (p.id === cur.id) return { ...p, on: !p.on };
        return targets.has(p.id) ? flip(p) : p;
      }),
    };
  }
  if (cur.type === 'raft') {
    const step = back ? p => p.slots.length - 1 : () => 1;
    return { ...state, pieces: state.pieces.map((p) => (p.id === id ? { ...p, at: ((p.at || 0) + step(p)) % p.slots.length } : p)) };
  }
  const turning = new Set(turnsWith(state, id));
  const d = back ? 3 : 1;
  return { ...state, pieces: state.pieces.map((p) => (turning.has(p.id) ? { ...p, rot: ((p.rot || 0) + d) % 4 } : p)) };
}

export function stateKey(state) {
  return `${state.yaw}|${state.pieces.map((p) => `${p.rot || 0}${p.on ? 1 : 0}${p.down ? 1 : 0}${p.up ? 1 : 0}${p.at || 0}`).join('.')}`;
}

export function replay(puzzle, tokens, gifts) {
  return tokens.reduce((s, t) => act(s, t), createState(puzzle, gifts));
}

export function tokensOf(state) {
  const ids = [];
  const links = new Set();
  for (const p of state.pieces) {
    if (!tappable(p)) continue;
    if (p.link) { if (links.has(p.link)) continue; links.add(p.link); }
    ids.push(p.id);
    if (p.type !== 'lever') ids.push(`${p.id}-`);
  }
  return state.joins ? [...ids, 'L', 'R'] : ids;
}

/**
 * Breadth first over actions. Returns { min, solution, solvedStates, atMin, waysMin, states, firstSolved }
 * or { min: null } if the road cannot be made. `cap` bounds memory.
 */
export function solve(puzzle, { gifts = puzzle.needs || [], cap = 400000, from = null, noView = false } = {}) {
  const start = from || { ...createState(puzzle, gifts), ...(noView ? { joins: false } : {}) };
  const tokens = tokensOf(start).filter((t) => !(noView && (t === 'L' || t === 'R')));
  const seen = new Map([[stateKey(start), { depth: 0, ways: 1, prev: null, tok: null }]]);
  let frontier = [start];
  let min = null;
  let first = null;
  let atMin = 0;
  let waysMin = 0;
  const solvedKeys = new Set();
  if (routes(start, puzzle)) return { min: 0, solution: [], solvedStates: 1, atMin: 1, waysMin: 1, states: 1 };
  for (let depth = 1; frontier.length && seen.size < cap; depth += 1) {
    const next = [];
    for (const s of frontier) {
      const sk = stateKey(s);
      const sInfo = seen.get(sk);
      for (const t of tokens) {
        const a = act(s, t);
        if (a === s) continue;
        const k = stateKey(a);
        const known = seen.get(k);
        if (known) {
          if (known.depth === depth) known.ways += sInfo.ways;
          continue;
        }
        seen.set(k, { depth, ways: sInfo.ways, prev: sk, tok: t });
        next.push(a);
      }
    }
    for (const a of next) {
      if (routes(a, puzzle)) {
        const k = stateKey(a);
        solvedKeys.add(k);
        if (min === null) {
          min = depth;
          first = k;
        }
        if (depth === min) {
          atMin += 1;
          waysMin += seen.get(k).ways;
        }
      }
    }
    if (min !== null) {
      // keep exploring one more ring is not needed for min; count all solved states over whole space below
      break;
    }
    frontier = next;
  }
  if (min === null) return { min: null, states: seen.size, capped: seen.size >= cap };
  const solution = [];
  for (let k = first; seen.get(k).prev; k = seen.get(k).prev) solution.push(seen.get(k).tok);
  solution.reverse();
  return { min, solution, atMin, waysMin, states: seen.size };
}

/** Whole reachable space: how many arrangements solve it, and is every arrangement reversible (always true here). */
export function space(puzzle, { gifts = puzzle.needs || [], cap = 600000 } = {}) {
  const start = createState(puzzle, gifts);
  const tokens = tokensOf(start);
  const seen = new Set([stateKey(start)]);
  const queue = [start];
  let solved = 0;
  let solvedViews = new Set();
  for (let h = 0; h < queue.length && seen.size < cap; h += 1) {
    const s = queue[h];
    if (routes(s, puzzle)) {
      solved += 1;
      solvedViews.add(s.yaw);
    }
    for (const t of tokens) {
      const a = act(s, t);
      if (a === s) continue;
      const k = stateKey(a);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push(a);
    }
  }
  return { states: seen.size, solved, solvedViews: [...solvedViews].sort(), capped: seen.size >= cap };
}

/** Is there a way home that never makes any walker's lit road shorter? (A child following the glow finds it.) */
export function greedy(puzzle, { gifts = puzzle.needs || [], cap = 200000 } = {}) {
  const start = createState(puzzle, gifts);
  const tokens = tokensOf(start);
  const sizes = (s) => { const net = network(s); return puzzle.walkers.map((w) => searchIn(net, w.from).prev.size); };
  const seen = new Set([stateKey(start)]);
  const queue = [{ s: start, n: sizes(start) }];
  for (let h = 0; h < queue.length && seen.size < cap; h += 1) {
    const { s, n } = queue[h];
    if (routes(s, puzzle)) return true;
    for (const t of tokens) {
      const a = act(s, t);
      if (a === s) continue;
      const k = stateKey(a);
      if (seen.has(k)) continue;
      const m = sizes(a);
      if (m.some((v, i) => v < n[i])) continue;
      seen.add(k);
      queue.push({ s: a, n: m });
    }
  }
  return false;
}

export function layoutIssues(puzzle) {
  const issues = [];
  const ids = new Set();
  const seen = new Map();
  for (const p of puzzle.pieces) {
    if (ids.has(p.id)) issues.push(`duplicate id ${p.id}`);
    ids.add(p.id);
    if (p.type === 'lever') for (const t of p.targets) if (!puzzle.pieces.some((o) => o.id === t)) issues.push(`lever ${p.id} has no target ${t}`);
    if (p.type === 'raft' && !(p.slots && p.slots.length >= 2)) issues.push(`raft ${p.id} needs 2+ slots`);
    for (const c of footprint(p)) {
      const k = cellKey(c);
      if (seen.has(k)) issues.push(`${p.id} overlaps ${seen.get(k)} at ${k}`);
      else seen.set(k, p.id);
    }
  }
  for (const w of puzzle.walkers) {
    for (const [name, c] of [['from', w.from], ['to', w.to]]) {
      if (!seen.has(cellKey({ x: c[0], y: c[1], z: c[2] }))) issues.push(`${w.who} ${name} cell is empty`);
    }
  }
  return issues;
}

export function extent(puzzle) {
  const cells = puzzle.pieces.flatMap(footprint);
  const r = (f) => [Math.min(...cells.map(f)), Math.max(...cells.map(f))];
  const [x0, x1] = r((c) => c.x);
  const [z0, z1] = r((c) => c.z);
  const [y0, y1] = r((c) => c.y);
  return { w: x1 - x0 + 1, d: z1 - z0 + 1, h: y1 - y0 + 1, x0, z0, y0 };
}
