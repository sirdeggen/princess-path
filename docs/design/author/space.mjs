// Full-space tools: enumerate every arrangement once, then read distances off a multi-source BFS.
import { createState, act, tokensOf, network, searchIn, cellKey, stateKey } from '../engine.mjs';
export function enumerate(puzzle, { gifts = puzzle.needs || [], from = null, cap = 400000 } = {}) {
  const start = from || createState(puzzle, gifts);
  const tokens = tokensOf(start);
  const index = new Map([[stateKey(start), 0]]);
  const states = [start]; const edges = []; const solvedAt = []; const sizes = [];
  for (let i = 0; i < states.length && states.length < cap; i += 1) {
    const s = states[i];
    const net = network(s); let ok = true; const sz = [];
    for (const w of puzzle.walkers) { const r = searchIn(net, w.from); sz.push(r.prev.size); if (!r.prev.has(cellKey({ x: w.to[0], y: w.to[1], z: w.to[2] }))) ok = false; }
    solvedAt.push(ok); sizes.push(sz);
    const out = [];
    for (const t of tokens) {
      const a = act(s, t);
      if (a === s) { out.push(-1); continue; }
      const k = stateKey(a);
      let j = index.get(k);
      if (j === undefined) { j = states.length; index.set(k, j); states.push(a); }
      out.push(j);
    }
    edges.push(out);
  }
  while (solvedAt.length < states.length) solvedAt.push(false);
  return { states, edges, solvedAt, sizes, tokens, index, capped: states.length >= cap };
}
export function distances(sp) {
  const n = sp.states.length; const dist = new Int32Array(n).fill(-1);
  const back = Array.from({ length: n }, () => []);
  sp.edges.forEach((out, i) => out.forEach((j) => { if (j >= 0) back[j].push(i); }));
  const q = [];
  sp.solvedAt.forEach((v, i) => { if (v) { dist[i] = 0; q.push(i); } });
  for (let h = 0; h < q.length; h += 1) for (const f of back[q[h]]) if (dist[f] < 0) { dist[f] = dist[q[h]] + 1; q.push(f); }
  return dist;
}

/** From state i, is there a path to a solved state that never shrinks any walker's lit road? */
export function greedyFrom(sp, i) {
  const seen = new Set([i]); const q = [i];
  for (let h = 0; h < q.length; h += 1) {
    const a = q[h];
    if (sp.solvedAt[a]) return true;
    for (const j of sp.edges[a]) {
      if (j < 0 || seen.has(j)) continue;
      if (sp.sizes[j].some((v, k) => v < sp.sizes[a][k])) continue;
      seen.add(j); q.push(j);
    }
  }
  return false;
}
