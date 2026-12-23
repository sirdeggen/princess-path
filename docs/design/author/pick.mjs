import { D } from './designs.mjs';
import { createState, routes, stateKey, solve } from '../engine.mjs';
import { enumerate, distances, greedyFrom } from './space.mjs';
import { rng } from './gen.mjs';
export function pick(id, { lo, hi, needView = false, needGift = false, needNonGreedy = true, seed = 1, cap = 400000, want = 3, noViewPrefer = false, must = null, each = false, where = null } = {}) {
  const solved = D[id]; const gifts = solved.needs || [];
  const s0 = createState(solved, gifts);
  let from = null;
  for (let y = 0; y < 4; y += 1) { const st = { ...s0, yaw: y }; if (routes(st, solved)) { from = st; break; } }
  if (!from) return { error: 'does not connect' };
  const sp = enumerate(solved, { from, cap }); const dist = distances(sp);
  const hist = {}; dist.forEach((d) => { hist[d] = (hist[d] || 0) + 1; });
  let dNo = null; const cfg = (s) => s.pieces.map((p) => `${p.rot || 0}${p.on ? 1 : 0}${p.down ? 1 : 0}${p.up ? 1 : 0}${p.at || 0}`).join('.');
  if (needView) {
    const spN = enumerate(solved, { from: { ...from, joins: false }, cap }); const dN = distances(spN);
    dNo = new Map(); spN.states.forEach((s, i) => dNo.set(cfg(s), dN[i]));
  }
  let giftOk = true;
  if (needGift) { const spG = enumerate(solved, { gifts: [], cap }); giftOk = !spG.solvedAt.some(Boolean); }
  const r = rng(seed); const cands = [];
  sp.states.forEach((s, i) => { if (dist[i] >= lo && dist[i] <= hi) cands.push(i); });
  for (let i = cands.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
  const out = [];
  for (const i of cands) {
    const s = sp.states[i];
    if (needView && dNo.get(cfg(s)) >= 0) continue;
    if (where && !where(s)) continue;
    if (needNonGreedy && greedyFrom(sp, i)) continue;
    if (must) {
      const pz = { ...solved, view: s.yaw, pieces: s.pieces.map((q) => ({ ...q })) };
      const toks = solve(pz).solution || [];
      if (!must.every((m) => toks.some((t) => new RegExp(`^(${m})-?$`).test(t)))) continue;
    }
    if (each && gifts.length > 1) {
      const pz = { ...solved, view: s.yaw, pieces: s.pieces.map((q) => ({ ...q })) };
      if (!['mia','luke','olivia','hugh','bella'].filter((g) => gifts.includes(g)).every((g) => solve(pz, { gifts: gifts.filter((x) => x !== g), cap: 30000 }).min === null)) continue;
    }
    out.push({ i, d: dist[i] });
    if (out.length >= want) break;
  }
  return { sp, dist, hist, out, giftOk, total: sp.states.length, solvedCount: sp.solvedAt.filter(Boolean).length, capped: sp.capped, candidates: cands.length, solved };
}
