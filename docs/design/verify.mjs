// Checks docs/DESIGN.md itself: every ```json puzzle block is solved by its stored solution, the stored
// solution is a shortest one, gifts are each needed, early puzzles hide nothing behind towers, every
// puzzle fits the gate viewports, and every ```json story line is short enough to speak.
// Run: node docs/design/verify.mjs            (exit code 1 on any FAIL)
import { readFileSync } from 'node:fs';
import { solve, space, greedy, layoutIssues, extent, replay, routes, createState, tappable, visible, footprint } from './engine.mjs';

const doc = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
const puzzles = [...doc.matchAll(/```json puzzle\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]));
const storyBlocks = [...doc.matchAll(/```json story\n([\s\S]*?)```/g)].flatMap((m) => JSON.parse(m[1]));
let fails = 0;
const fail = (m) => { fails += 1; console.log('FAIL', m); };

// ---- what scenery may cover. Screen coordinates in cell units after the group's yaw rotation: a ground cell is a
// diamond 2 wide; a block covers 1.6 above its base (a roof adds 0.6); a walker stands 1.7 above her tile.
const turn = (x, z, yaw) => { let a = x; let b = z; for (let i = 0; i < yaw; i += 1) { const t = b; b = -a; a = t; } return [a, b]; };
const scr = (c, yaw) => { const [rx, rz] = turn(c.x, c.z, yaw); return { sx: rx - rz, sy: (rx + rz) / 2 - c.y, depth: rx + rz + c.y }; };
const covers = (P, Q, yaw) => { const a = scr(P, yaw); const b = scr(Q, yaw); if (b.depth <= a.depth || Math.abs(a.sx - b.sx) >= 1.6) return false; return !(b.sy + 0.5 <= a.sy - 1.7 || b.sy - 1.6 >= a.sy + 0.5); };
function coverage(p, startState) {
  const bad = [];
  const gifts = p.needs || [];
  const end = replay(p, p.solution, gifts);
  for (const [label, st] of [['start', startState], ['solved', end]]) {
    const route = label === 'solved' ? new Set((routes(st, p) || []).flat().map((c) => `${c.x},${c.y},${c.z}`)) : new Set();
    const tiles = st.pieces.filter((q) => ['pad', 'straight', 'corner', 'tee', 'stairs', 'raft', 'bridge'].includes(q.type));
    for (const t of tiles) {
      const c = t.type === 'raft' ? { x: t.slots[t.at || 0][0], y: t.slots[t.at || 0][1], z: t.slots[t.at || 0][2] } : { x: t.x, y: t.y, z: t.z };
      if (!(t.type === 'pad' || route.has(`${c.x},${c.y},${c.z}`) || (label === 'start' && tappable(t)))) continue;
      for (const q of st.pieces.filter((x) => x.type === 'block')) for (const qc of footprint(q)) if (covers(c, qc, st.yaw)) bad.push(`${label} view: block ${q.id} covers ${t.id}`);
    }
  }
  return [...new Set(bad)];
}

// ---- puzzles
const VIEWPORTS = [['landscape', 1024, 768, 96, 120], ['portrait', 768, 1024, 96, 190], ['wide', 1366, 1024, 96, 120], ['narrow', 744, 1133, 96, 190], ['phone', 390, 844, 96, 190]];
const fit = (e, [, W, H, top, bottom]) => {
  const span = e.w + e.d;
  return Math.min((W - 48) / (span * 0.866 + 0.8), (H - top - bottom) / (span * 0.5 + (e.h - 1) * 0.9 + 1.8));
};
const rows = [];
if (puzzles.length < 12) fail(`only ${puzzles.length} puzzles`);
const seen = new Set();
for (const p of puzzles) {
  if (seen.has(p.id)) fail(`${p.id} twice`); seen.add(p.id);
  const issues = layoutIssues(p); if (issues.length) fail(`${p.id} layout: ${issues.join('; ')}`);
  const gifts = p.needs || [];
  const end = replay(p, p.solution, gifts);
  if (!routes(end, p)) fail(`${p.id} stored solution does not finish the road`);
  const sv = solve(p, { gifts });
  if (sv.min === null) fail(`${p.id} unsolvable`); else if (sv.min !== p.solution.length) fail(`${p.id} stored solution has ${p.solution.length} actions but the shortest has ${sv.min}`);
  for (const g of gifts) if (solve(p, { gifts: gifts.filter((x) => x !== g) }).min !== null) fail(`${p.id} can be solved without gift ${g}`);
  if (gifts.length && routes(createState(p, []), p)) fail(`${p.id} starts solved without gifts`);
  const st = createState(p, gifts);
  if (routes(st, p)) fail(`${p.id} starts already solved`);
  const sp = space(p, { gifts });
  if (p.joins && p.diff >= 6 && !p.title.startsWith('Three') && solve(p, { gifts, noView: true }).min !== null && ['c4a', 'c4b', 'c5a', 'c5h'].includes(p.id)) fail(`${p.id} should need the picture-join`);
  if (!p.joins) {
    const hiddenAt = [0, 1, 2, 3].map((yaw) => st.pieces.filter((q) => tappable(q) && !visible({ ...st, yaw, joins: true }, q)).map((q) => q.id));
    if (hiddenAt[p.view || 0].length) fail(`${p.id}: ${hiddenAt[p.view || 0].join(',')} hidden behind scenery from the starting view`);
    for (const q of st.pieces.filter((x) => tappable(x))) if (hiddenAt.filter((h) => h.includes(q.id)).length > 2) fail(`${p.id}: ${q.id} is hidden from more than two views`);
  }
  const e = extent(p);
  const u = VIEWPORTS.map((v) => Math.round(fit(e, v)));
  if (Math.min(...u.slice(0, 4)) < 50) fail(`${p.id} is too big: cell size ${u.join('/')} px`);
  if (Math.min(...u.slice(0, 4)) < 50 || u[4] < 28) fail(`${p.id} is too small on the phone: ${u[4]} px`);
  if (p.diff >= 5 && greedy(p, { gifts }) && !p.joins) console.log(`note ${p.id}: glow-following solves it`);
  for (const m of coverage(p, st)) fail(`${p.id}: ${m}`);
  rows.push(`${p.id}  d${String(p.diff).padEnd(2)} ${p.kind.padEnd(6)} min ${String(sv.min).padEnd(2)} space ${String(sp.states).padEnd(6)} solved ${String(sp.solved).padEnd(3)} greedy ${greedy(p, { gifts }) ? 'yes' : 'no '} cell px ${u.join('/')} (phone is the last)`);
}
console.log(rows.join('\n'));
const byChapter = {};
for (const p of puzzles) (byChapter[p.chapter] = byChapter[p.chapter] || []).push(p);
if (Object.keys(byChapter).length < 4) fail('fewer than four chapters');
const last = puzzles.map((p) => p.diff);
if (Math.max(...last.slice(-2)) < 9) fail('the last two puzzles are not hard enough');

// ---- story
const ok = new Set(['narrator', 'audrey', 'mommy', 'daddy', 'mia', 'olivia', 'bella', 'hugh', 'luke', 'tristan']);
const ids = new Set();
for (const l of storyBlocks) {
  if (ids.has(l.id)) fail(`line id ${l.id} twice`); ids.add(l.id);
  if (!ok.has(l.who)) fail(`line ${l.id}: unknown speaker ${l.who}`);
  const words = l.text.trim().split(/\s+/).length;
  if (words > 12 && !l.long) fail(`line ${l.id} has ${words} words`);
  if (/[^\x20-\x7E]/.test(l.text)) fail(`line ${l.id} has a non-ASCII character`);
  if (/\.\.\.|\u2026/.test(l.text)) fail(`line ${l.id} has an ellipsis`);
}
console.log(`${puzzles.length} puzzles, ${storyBlocks.length} story lines, ${fails} failures`);
process.exit(fails ? 1 : 0);
