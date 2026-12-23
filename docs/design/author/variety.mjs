import { readFileSync } from 'node:fs';
import { createState, act, tokensOf, stateKey, routes } from '../engine.mjs';
const doc = readFileSync(new URL('../../DESIGN.md', import.meta.url), 'utf8');
const puzzles = [...doc.matchAll(/```json puzzle\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]));
for (const p of puzzles) {
  const s0 = createState(p, p.needs || []); const toks = tokensOf(s0);
  const seen = new Set([stateKey(s0)]); const q = [s0]; const roadsets = new Set(); const yaws = new Set();
  for (let h = 0; h < q.length; h += 1) {
    const s = q[h]; const r = routes(s, p);
    if (r) { roadsets.add(JSON.stringify(r.map((w) => w.map((c) => `${c.x},${c.y},${c.z}`)))); yaws.add(s.yaw); }
    for (const t of toks) { const a = act(s, t); if (a === s) continue; const k = stateKey(a); if (seen.has(k)) continue; seen.add(k); q.push(a); }
  }
  console.log(p.id, 'distinct routes', roadsets.size, 'yaws', [...yaws].join(''));
}
