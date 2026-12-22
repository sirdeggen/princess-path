/** Grid puzzle rules for Princess Path. No rendering in here, so tests stay plain Node. */

const N = { dx: 0, dz: -1, dy: 0 };
const E = { dx: 1, dz: 0, dy: 0 };
const S = { dx: 0, dz: 1, dy: 0 };
const W = { dx: -1, dz: 0, dy: 0 };
const UP_N = { dx: 0, dz: -1, dy: 1 };

/** Openings at rot 0. Each tap turns a piece a quarter clockwise. Stairs climb toward local north. */
const SHAPES = {
  straight: [N, S],
  corner: [N, E],
  tee: [N, E, S],
  pad: [N, E, S, W],
  elevator: [N, E, S, W],
  portal: [N, E, S, W],
  stairs: [S, UP_N],
};

export function rotateXZ(dx, dz, rot) {
  let x = dx;
  let z = dz;
  const turns = ((rot % 4) + 4) % 4;
  for (let i = 0; i < turns; i += 1) {
    const nextX = -z;
    const nextZ = x;
    x = nextX;
    z = nextZ;
  }
  return { dx: x === 0 ? 0 : x, dz: z === 0 ? 0 : z };
}

export function cellKey(cell) {
  return `${cell.x},${cell.y},${cell.z}`;
}

function shapeOf(piece) {
  if (piece.type === 'bridge') return piece.raised ? 'straight' : null;
  if (piece.type === 'slider') return piece.shape || 'straight';
  return SHAPES[piece.type] ? piece.type : null;
}

/** The cells a piece stands on right now. */
export function cellsFor(piece) {
  if (piece.type === 'lever') return [];
  if (piece.type === 'slider') {
    const slot = piece.slots[piece.at || 0];
    return [{ x: slot.x, y: slot.y, z: slot.z }];
  }
  if (piece.type === 'elevator') {
    const cells = [{ x: piece.x, y: piece.y, z: piece.z }];
    if (piece.on) cells.push({ x: piece.x, y: piece.high, z: piece.z });
    return cells;
  }
  return [{ x: piece.x, y: piece.y, z: piece.z }];
}

/** Every cell a piece may ever fill: slider slots, the whole elevator shaft, the air over stairs. */
export function footprint(piece) {
  if (piece.type === 'slider') return piece.slots.map((slot) => ({ x: slot.x, y: slot.y, z: slot.z }));
  if (piece.type === 'elevator') {
    const cells = [];
    for (let y = piece.y; y <= piece.high; y += 1) cells.push({ x: piece.x, y, z: piece.z });
    return cells;
  }
  if (piece.type === 'stairs') {
    return [
      { x: piece.x, y: piece.y, z: piece.z },
      { x: piece.x, y: piece.y + 1, z: piece.z },
    ];
  }
  return [{ x: piece.x, y: piece.y, z: piece.z }];
}

const TURNED = Object.fromEntries(Object.entries(SHAPES).map(([shape, list]) => [
  shape,
  [0, 1, 2, 3].map((rot) => list.map((opening) => {
    const turned = rotateXZ(opening.dx, opening.dz, rot);
    return Object.freeze({ dx: turned.dx, dz: turned.dz, dy: opening.dy });
  })),
]));

const NONE = [];

export function openings(piece) {
  const shape = shapeOf(piece);
  if (!shape) return NONE;
  return TURNED[shape][(((piece.rot || 0) % 4) + 4) % 4];
}

/** Same string means the same road, so a half-turned straight still counts as right. */
export function openingKey(piece) {
  return openings(piece).map((opening) => `${opening.dx},${opening.dz},${opening.dy}`).sort().join('|');
}

function opens(piece, dx, dz, dy) {
  return openings(piece).some((opening) => opening.dx === dx && opening.dz === dz && opening.dy === dy);
}

/** Can a finger act on this piece right now? A drawn-up bridge waits for its heart lever. */
export function tappable(piece) {
  if (!piece) return false;
  if (piece.type === 'lever' || piece.type === 'slider') return true;
  if (piece.fixed || piece.type === 'pad' || piece.type === 'elevator' || piece.type === 'portal') return false;
  if (piece.type === 'bridge') return Boolean(piece.raised);
  return Boolean(SHAPES[piece.type]);
}

function graph(pieces) {
  const byKey = new Map();
  const portals = new Map();
  for (const piece of pieces) {
    for (const cell of cellsFor(piece)) {
      const key = cellKey(cell);
      if (byKey.has(key)) continue;
      const node = { piece, cell, key };
      byKey.set(key, node);
      if (piece.type === 'portal') {
        if (!portals.has(piece.pair)) portals.set(piece.pair, []);
        portals.get(piece.pair).push(node);
      }
    }
  }
  return { byKey, portals };
}

function neighbours(node, { byKey, portals }) {
  const out = [];
  const { piece, cell } = node;
  if (piece.type === 'elevator' && piece.on) {
    const otherY = cell.y === piece.y ? piece.high : piece.y;
    const other = byKey.get(cellKey({ x: cell.x, y: otherY, z: cell.z }));
    if (other && other.piece === piece) out.push(other);
  }
  if (piece.type === 'portal') {
    for (const other of portals.get(piece.pair) || []) {
      if (other.piece !== piece) out.push(other);
    }
  }
  for (const opening of openings(piece)) {
    const x = cell.x + opening.dx;
    const z = cell.z + opening.dz;
    if (opening.dy === 1) {
      const upper = byKey.get(cellKey({ x, y: cell.y + 1, z }));
      if (upper && opens(upper.piece, -opening.dx, -opening.dz, 0)) out.push(upper);
      continue;
    }
    const level = byKey.get(cellKey({ x, y: cell.y, z }));
    if (level && opens(level.piece, -opening.dx, -opening.dz, 0)) out.push(level);
    const below = byKey.get(cellKey({ x, y: cell.y - 1, z }));
    if (below && below.piece.type === 'stairs' && opens(below.piece, -opening.dx, -opening.dz, 1)) {
      out.push(below);
    }
  }
  return out;
}

function search(pieces, from) {
  const net = graph(pieces);
  const prev = new Map();
  const startKey = cellKey(from);
  if (!net.byKey.has(startKey)) return { prev, byKey: net.byKey };
  prev.set(startKey, null);
  const queue = [startKey];
  for (let head = 0; head < queue.length; head += 1) {
    const node = net.byKey.get(queue[head]);
    for (const other of neighbours(node, net)) {
      if (prev.has(other.key)) continue;
      prev.set(other.key, node.key);
      queue.push(other.key);
    }
  }
  return { prev, byKey: net.byKey };
}

export function startsOf(level) {
  return level.starts || [level.start];
}

function pathTo(pieces, from, goal) {
  const { prev, byKey } = search(pieces, from);
  const goalKey = cellKey(goal);
  if (!prev.has(goalKey)) return null;
  const path = [];
  for (let cursor = goalKey; cursor; cursor = prev.get(cursor)) {
    path.push({ ...byKey.get(cursor).cell });
  }
  return path.reverse();
}

/** Shortest walk from the first start to the goal, or null when the road does not connect. */
export function route(state, level) {
  return pathTo(state.pieces, startsOf(level)[0], level.goal);
}

/** One walk per walker, or null unless everybody can reach the goal. */
export function routes(state, level) {
  const walks = [];
  for (const start of startsOf(level)) {
    const walk = pathTo(state.pieces, start, level.goal);
    if (!walk) return null;
    walks.push(walk);
  }
  return walks;
}

/** Every cell the road already reaches from any start, nearest first (the road glows this far). */
export function reach(state, level) {
  const out = new Set();
  for (const start of startsOf(level)) {
    for (const key of search(state.pieces, start).prev.keys()) out.add(key);
  }
  return out;
}

export function createState(level) {
  return { pieces: level.pieces.map((piece) => ({ ...piece })) };
}

function toggleTarget(piece) {
  if (piece.type === 'bridge') return { ...piece, raised: !piece.raised };
  if (piece.type === 'elevator') return { ...piece, on: !piece.on };
  if (piece.type === 'slider') return { ...piece, at: ((piece.at || 0) + 1) % piece.slots.length };
  return piece;
}

/** Ids that move when `id` is tapped: the piece itself plus its twins. */
export function turnsWith(state, id) {
  const current = state.pieces.find((piece) => piece.id === id);
  if (!current || !tappable(current)) return [];
  if (current.type === 'lever' || current.type === 'slider' || !current.link) return [id];
  return state.pieces
    .filter((piece) => piece.id === id || (piece.link === current.link && tappable(piece)))
    .map((piece) => piece.id);
}

export function applyMove(state, id) {
  const current = state.pieces.find((piece) => piece.id === id);
  if (!current || !tappable(current)) return state;
  if (current.type === 'lever') {
    return {
      pieces: state.pieces.map((piece) => {
        if (piece.id === current.id) return { ...piece, on: !piece.on };
        return piece.id === current.target ? toggleTarget(piece) : piece;
      }),
    };
  }
  if (current.type === 'slider') {
    return { pieces: state.pieces.map((piece) => (piece.id === id ? toggleTarget(piece) : piece)) };
  }
  const turning = new Set(turnsWith(state, id));
  return {
    pieces: state.pieces.map((piece) => (
      turning.has(piece.id) ? { ...piece, rot: ((piece.rot || 0) + 1) % 4 } : piece
    )),
  };
}

/** A cloud glides straight to the spot you tapped: the same arrangement a few taps would make. */
export function slideTo(state, id, slot) {
  const current = state.pieces.find((piece) => piece.id === id);
  if (!current || current.type !== 'slider' || !Number.isInteger(slot)) return state;
  if (slot < 0 || slot >= current.slots.length || slot === (current.at || 0)) return state;
  return { pieces: state.pieces.map((piece) => (piece.id === id ? { ...piece, at: slot } : piece)) };
}

export function stateAfter(level, moves) {
  return moves.reduce((state, id) => applyMove(state, id), createState(level));
}

export function stateKey(state) {
  return state.pieces.map((piece) => (
    `${piece.rot || 0}${piece.on ? 1 : 0}${piece.raised ? 1 : 0}${piece.at || 0}`
  )).join('.');
}

function moveOrder(level, state) {
  const order = [];
  for (const id of level.solution || []) if (!order.includes(id)) order.push(id);
  for (const piece of state.pieces) if (!order.includes(piece.id)) order.push(piece.id);
  return order;
}

/**
 * Breadth-first over taps: the fewest taps from `state` to a road everybody can walk.
 * Returns [] when it already connects, or null when the search budget runs out.
 */
export function solve(level, state = createState(level), limit = 60000) {
  if (routes(state, level)) return [];
  const order = moveOrder(level, state);
  const seen = new Set([stateKey(state)]);
  let frontier = [{ state, moves: [] }];
  while (frontier.length) {
    const next = [];
    for (const item of frontier) {
      for (const id of order) {
        const after = applyMove(item.state, id);
        if (after === item.state) continue;
        const key = stateKey(after);
        if (seen.has(key)) continue;
        seen.add(key);
        const moves = [...item.moves, id];
        if (routes(after, level)) return moves;
        if (seen.size > limit) return null;
        next.push({ state: after, moves });
      }
    }
    frontier = next;
  }
  return null;
}

/**
 * Every arrangement an island can reach from its start, and how many taps each one is from a
 * finished road. `grow(count)` looks at a few more arrangements at a time, so building it can
 * be spread over quiet moments; `next(state)` then answers a hint with one lookup.
 */
export function createHintMap(level, cap = 20000) {
  const start = createState(level);
  const order = moveOrder(level, start);
  const index = new Map([[stateKey(start), 0]]);
  const states = [start];
  const edges = [];
  const home = [];
  let dist = null;
  let overflow = false;

  function measureDistances() {
    const back = states.map(() => []);
    edges.forEach((out, from) => {
      for (const to of out) if (to >= 0) back[to].push(from);
    });
    dist = new Array(states.length).fill(Infinity);
    const queue = [...home];
    for (const at of home) dist[at] = 0;
    for (let head = 0; head < queue.length; head += 1) {
      const at = queue[head];
      for (const from of back[at]) {
        if (dist[from] !== Infinity) continue;
        dist[from] = dist[at] + 1;
        queue.push(from);
      }
    }
  }

  function grow(count = Infinity) {
    let done = 0;
    while (!dist && !overflow && done < count) {
      if (edges.length === states.length) {
        measureDistances();
        break;
      }
      const state = states[edges.length];
      if (routes(state, level)) home.push(edges.length);
      edges.push(order.map((id) => {
        const after = applyMove(state, id);
        if (after === state) return -1;
        const key = stateKey(after);
        let at = index.get(key);
        if (at === undefined) {
          if (states.length >= cap) {
            overflow = true;
            return -1;
          }
          at = states.length;
          index.set(key, at);
          states.push(after);
        }
        return at;
      }));
      done += 1;
    }
    return Boolean(dist) || overflow;
  }

  return {
    grow,
    get size() {
      return states.length;
    },
    get complete() {
      return Boolean(dist);
    },
    /** The id to tap next, null when the road already works, undefined when the map cannot say. */
    next(state) {
      grow();
      if (!dist) return undefined;
      const at = index.get(stateKey(state));
      if (at === undefined || dist[at] === Infinity) return undefined;
      if (dist[at] === 0) return null;
      const out = edges[at];
      for (let move = 0; move < order.length; move += 1) {
        if (out[move] >= 0 && dist[out[move]] === dist[at] - 1) return order[move];
      }
      return undefined;
    },
  };
}

const maps = new WeakMap();

function mapFor(level) {
  let map = maps.get(level);
  if (!map) {
    map = createHintMap(level);
    maps.set(level, map);
  }
  return map;
}

/**
 * The next piece worth tapping: always one you can tap, on a shortest way home. The map gives
 * the same answer as a fresh search, only faster; the search is kept for a map that gave up.
 */
export function hintTarget(level, state, map = mapFor(level)) {
  if (routes(state, level)) return null;
  const id = map.next(state);
  if (id !== undefined) return id;
  const best = solve(level, state);
  return best && best.length ? best[0] : null;
}

export function layoutIssues(level) {
  const issues = [];
  const seen = new Map();
  const ids = new Set();
  for (const piece of level.pieces) {
    if (ids.has(piece.id)) issues.push(`duplicate id ${piece.id}`);
    ids.add(piece.id);
    if (piece.type === 'lever' && !level.pieces.some((other) => other.id === piece.target)) {
      issues.push(`lever ${piece.id} has no target`);
    }
    if (piece.type === 'portal') {
      const partners = level.pieces.filter((other) => other.type === 'portal' && other.pair === piece.pair);
      if (partners.length !== 2) issues.push(`portal ${piece.id} needs exactly one partner`);
    }
    if (piece.type === 'slider' && !(piece.slots && piece.slots.length >= 2)) {
      issues.push(`slider ${piece.id} needs two or more slots`);
    }
    for (const cell of footprint(piece)) {
      const key = cellKey(cell);
      if (seen.has(key)) issues.push(`${piece.id} overlaps ${seen.get(key)} at ${key}`);
      else seen.set(key, piece.id);
    }
  }
  for (const start of startsOf(level)) {
    if (!seen.has(cellKey(start))) issues.push('start cell is empty');
  }
  if (!seen.has(cellKey(level.goal))) issues.push('goal cell is empty');
  for (const id of level.solution) {
    if (!ids.has(id)) issues.push(`solution uses missing piece ${id}`);
  }
  return issues;
}

/** Footprint in cells (width, depth, height), for the tap-size budget. */
export function extent(level) {
  const cells = level.pieces.flatMap(footprint);
  const xs = cells.map((cell) => cell.x);
  const zs = cells.map((cell) => cell.z);
  const ys = cells.map((cell) => cell.y);
  return {
    w: Math.max(...xs) - Math.min(...xs) + 1,
    d: Math.max(...zs) - Math.min(...zs) + 1,
    h: Math.max(...ys) + 1,
  };
}

export function summarize(state) {
  return state.pieces.map((piece) => {
    const bits = [`${piece.id}:${piece.type}`, `r${piece.rot || 0}`];
    if (piece.type === 'bridge') bits.push(piece.raised ? 'up' : 'down');
    if (piece.type === 'elevator' || piece.type === 'lever') bits.push(piece.on ? 'on' : 'off');
    if (piece.type === 'slider') bits.push(`at${piece.at || 0}`);
    return bits.join('/');
  }).join(' ');
}
