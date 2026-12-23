// Hints without a score. The whole space of arrangements of a puzzle is enumerated once (a slice per call, so it
// can be built while the board is idle), and a breadth-first walk from the solved arrangements gives every
// arrangement its distance to home. The next token is any neighbour one step nearer.
import { act, cellKey, createState, network, routes, searchIn, solve, stateKey, tappable, tokensOf, visible } from './rules.js';

export function createHintMap(puzzle, gifts = puzzle.needs || [], { cap = 150000 } = {}) {
  const start = createState(puzzle, gifts);
  const tokens = tokensOf(start);
  const index = new Map([[stateKey(start), 0]]);
  const states = [start];
  const edges = [];
  const solvedAt = [];
  let dist = null;
  let cursor = 0;

  const walkersOk = (s) => {
    const net = network(s);
    return puzzle.walkers.every((w) => searchIn(net, w.from).prev.has(cellKey({ x: w.to[0], y: w.to[1], z: w.to[2] })));
  };
  function finish() {
    const n = states.length;
    dist = new Int32Array(n).fill(-1);
    const back = Array.from({ length: n }, () => []);
    edges.forEach((out, i) => out.forEach((j) => { if (j >= 0) back[j].push(i); }));
    const q = [];
    solvedAt.forEach((v, i) => { if (v) { dist[i] = 0; q.push(i); } });
    for (let h = 0; h < q.length; h += 1) for (const f of back[q[h]]) if (dist[f] < 0) { dist[f] = dist[q[h]] + 1; q.push(f); }
  }
  const map = {
    tokens,
    get ready() { return dist !== null; },
    /** Do up to `n` arrangements of work. Returns true once finished. */
    step(n = 400) {
      if (dist) return true;
      for (let k = 0; k < n && cursor < states.length && states.length < cap; k += 1, cursor += 1) {
        const s = states[cursor];
        solvedAt.push(walkersOk(s));
        const out = [];
        for (const t of tokens) {
          const a = act(s, t);
          if (a === s) { out.push(-1); continue; }
          const key = stateKey(a);
          let j = index.get(key);
          if (j === undefined) { j = states.length; index.set(key, j); states.push(a); }
          out.push(j);
        }
        edges.push(out);
      }
      if (cursor >= states.length || states.length >= cap) { while (solvedAt.length < states.length) solvedAt.push(false); while (edges.length < states.length) edges.push([]); finish(); }
      return Boolean(dist);
    },
    finishNow() { while (!map.step(5000)); return map; },
    /** Distance to home, or -1 when unknown. */
    distance(state) {
      if (!dist) return -1;
      const i = index.get(stateKey(state));
      return i === undefined ? -1 : dist[i];
    },
    /** A token on a shortest way home from this arrangement, or null (solved or unknown). */
    next(state) {
      if (!dist) map.finishNow();
      const i = index.get(stateKey(state));
      if (i === undefined) { const sv = solve(puzzle, { gifts, from: state }); return sv.min ? sv.solution[0] : null; }
      if (dist[i] <= 0) return null;
      const best = [];
      edges[i].forEach((j, k) => { if (j >= 0 && dist[j] === dist[i] - 1) best.push(tokens[k]); });
      // prefer a plain tap over a counter-clockwise turn, and a piece over a world turn, so the ghost hand looks natural
      best.sort((a, b) => score(a) - score(b));
      return best[0] || null;
    },
    get size() { return states.length; },
  };
  return map;
}
const score = (t) => (t === 'L' || t === 'R' ? 2 : t.endsWith('-') ? 1 : 0);

/**
 * What the next rung should show for the token: { kind: 'piece'|'lever'|'raft'|'world', id?, dir?, hidden? }.
 * `hidden` is true when a world turn is the way to uncover a piece behind a tower.
 */
export function describeNext(puzzle, state, token, map) {
  if (!token) return null;
  if (token === 'L' || token === 'R') {
    let hidden = false;
    if (state.joins) {
      const after = act(state, token);
      const was = new Set(state.pieces.filter((p) => tappable(p) && !visible(state, p)).map((p) => p.id));
      const follow = map ? map.next(after) : null;
      const id = follow ? follow.replace(/-$/, '') : null;
      hidden = Boolean(id && was.has(id) && visible(after, after.pieces.find((p) => p.id === id)));
    }
    return { kind: 'world', dir: token, hidden };
  }
  const id = token.replace(/-$/, '');
  const p = state.pieces.find((q) => q.id === id);
  return { kind: p?.type === 'lever' ? 'lever' : p?.type === 'raft' ? 'raft' : 'piece', id, back: token.endsWith('-') };
}

/** The ladder: look here, a partial step, show me. Any move of her own resets it. */
export function createLadder() {
  let rung = 0;
  let shown = false;
  return {
    get rung() { return rung; },
    press() { rung = Math.min(3, rung + 1); const first = rung === 3 && !shown; if (rung === 3) shown = true; return { rung, first }; },
    reset() { rung = 0; },
    /** Stand on rung `r` so the next press goes one further (after the ghost hand moved for her). */
    hold(r) { rung = r; },
  };
}
export { routes };
