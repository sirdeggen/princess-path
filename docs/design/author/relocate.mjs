// Moves each tower-hidden lever (and its tower) to a spot where the tower covers nothing on the road.
import { readFileSync, writeFileSync } from 'node:fs';
import { createState, replay, routes, solve, footprint, cellKey, visible, tappable, VIEW_AXIS } from '../engine.mjs';
const file = new URL('./puzzles.json', import.meta.url);
const items = JSON.parse(readFileSync(file, 'utf8'));
const rot = (x, z, yaw) => { let a = x, b = z; for (let i = 0; i < yaw; i += 1) { const t = b; b = -a; a = t; } return [a, b]; };
const scr = (c, yaw) => { const [rx, rz] = rot(c.x, c.z, yaw); return { sx: rx - rz, sy: (rx + rz) / 2 - c.y, depth: rx + rz + c.y }; };
const overlaps = (P, Q, yaw) => { const a = scr(P, yaw), b = scr(Q, yaw); if (b.depth <= a.depth) return false; if (Math.abs(a.sx - b.sx) >= 1.6) return false; return !(b.sy + 0.5 <= a.sy - 1.7 || b.sy - 1.6 >= a.sy + 0.5); };
function lint(p) {
  const gifts = p.needs || []; const start = createState(p, gifts); const end = replay(p, p.solution, gifts); const bad = [];
  for (const [label, st] of [['start', start], ['solved', end]]) {
    const route = label === 'solved' ? new Set((routes(st, p) || []).flat().map(cellKey)) : new Set();
    for (const t of st.pieces.filter((q) => ['pad', 'straight', 'corner', 'tee', 'stairs', 'raft', 'bridge'].includes(q.type))) {
      const c = t.type === 'raft' ? { x: t.slots[t.at || 0][0], y: t.slots[t.at || 0][1], z: t.slots[t.at || 0][2] } : { x: t.x, y: t.y, z: t.z };
      if (!(t.type === 'pad' || route.has(cellKey(c)) || (label === 'start' && tappable(t)))) continue;
      for (const q of st.pieces.filter((x) => x.type === 'block')) for (const qc of footprint(q)) if (overlaps(c, qc, st.yaw)) bad.push(`${label} ${q.id} covers ${t.id}`);
    }
  }
  return bad;
}
const targets = { c4k: 'lv', c5b: 'L3', c5k: 'crank' };
for (const [id, lid] of Object.entries(targets)) {
  const p = items.find((x) => x.id === id); const gifts = p.needs || [];
  const lever = p.pieces.find((q) => q.id === lid);
  const towers = p.pieces.filter((q) => q.type === 'block' && q.id.startsWith('w'));
  const keep = p.pieces.filter((q) => !towers.includes(q));
  const startYaw = p.view || 0;
  const occupied = new Set(keep.filter((q) => q !== lever).flatMap((q) => footprint(q)).map(cellKey));
  const want = solve(p, { gifts }).min;
  let best = null;
  for (let x = 0; x <= 5; x += 1) for (let z = 0; z <= 5; z += 1) {
    const lc = { x, y: 0, z }; if (occupied.has(cellKey(lc))) continue;
    const ax = VIEW_AXIS[startYaw]; const tx = x + ax.x, tz = z + ax.z; if (tx > 5 || tz > 5 || tx < 0 || tz < 0) continue;
    const cells = [{ x: tx, y: 0, z: tz }, { x: tx, y: 1, z: tz }]; if (cells.some((c) => occupied.has(cellKey(c)))) continue;
    const q = { ...p, pieces: [...keep.filter((k) => k !== lever), { ...lever, x, y: 0, z }, ...cells.map((c, i) => ({ id: `w${i}`, type: 'block', x: c.x, y: c.y, z: c.z, kind: 'tower' }))] };
    const st = createState(q, gifts);
    const lv = st.pieces.find((k) => k.id === lid);
    if (visible({ ...st, yaw: startYaw }, lv)) continue; // must be hidden at the start view
    if ([0, 1, 2, 3].filter((yy) => yy !== startYaw).some((yy) => !visible({ ...st, yaw: yy }, lv))) continue;
    const L = lint(q); if (L.length) { (best ? 0 : (globalThis.__n = (globalThis.__n || 0) + 1)); if (process.env.DBG) console.log(x, z, L.join(',')); continue; }
    const sv = solve(q, { gifts });
    if (sv.min !== want) continue;
    const dist = Math.min(...keep.filter((k) => ['straight', 'corner', 'tee', 'stairs', 'pad', 'raft', 'bridge'].includes(k.type)).map((k) => Math.hypot(k.x - tx, k.z - tz)));
    if (!best || dist > best.dist) best = { q, dist, sv, x, z };
  }
  if (!best) { console.log(id, 'no spot'); continue; }
  p.pieces = best.q.pieces; p.solution = best.sv.solution;
  console.log(id, 'lever at', best.x, best.z, 'tower dist', best.dist.toFixed(1), 'solution', best.sv.solution.join(' '));
}
writeFileSync(file, '[\n' + items.map((x) => JSON.stringify(x)).join(',\n') + '\n]');
