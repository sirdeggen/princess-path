// Builds docs/design/puzzles.json from hand-set initial states and picked scrambles, with a report.
import { writeFileSync, readFileSync } from 'node:fs';
import { pad, block, straight, corner, tee, stairs, bridge, lever, lift, raft, walk } from './dsl.mjs';
import { D } from './designs.mjs';
import { pick } from './pick.mjs';
import { solve, space, greedy, layoutIssues, extent, replay, routes, createState, tappable, visible } from '../engine.mjs';

const H = {}; // handcrafted, with their initial arrangement
H.c1a = { id: 'c1a', walkers: [walk('audrey',[0,0,0],[2,0,0])], pieces: [pad('s',0,0,0), straight('a',1,0,0,0), pad('g',2,0,0)] };
H.c1b_old = { id: 'c1b', walkers: [walk('audrey',[0,0,0],[2,0,2])], pieces: [pad('s',0,0,0), straight('a',1,0,0,0), corner('b',2,0,0,0), straight('c',2,0,1,1), pad('g',2,0,2), block('t1',0,0,2,'house')] };
H.c1h = { id: 'c1h', walkers: [walk('audrey',[0,0,2],[2,0,1]), walk('hugh',[4,0,2],[2,0,1])], pieces: [pad('s',0,0,2), straight('p',1,0,2,0), tee('m',2,0,2,0), straight('f',3,0,2,0), pad('h',4,0,2), pad('g',2,0,1)] };
H.c1k = { id: 'c1k', needs: ['hugh'], walkers: [walk('audrey',[0,0,0],[5,1,1])], pieces: [pad('s',0,0,0), straight('a',1,0,0,0), stairs('st',2,0,0,0), pad('l',3,1,0), straight('plank',4,1,0,0,{gift:'hugh'}), corner('k',5,1,0,0), pad('g',5,1,1)] };
H.c2a = { id: 'c2a', walkers: [walk('audrey',[0,0,0],[3,0,0])], pieces: [pad('s',0,0,0), straight('a',1,0,0,0), bridge('br',2,0,0,1), lever('lv',2,0,-1,['br']), pad('g',3,0,0)] };
H.c2b_old = { id: 'c2b', walkers: [walk('audrey',[0,0,0],[3,1,1])], pieces: [pad('s',0,0,0), straight('a',1,0,0,0), lift('lf',2,0,0,1,false), lever('lv',2,0,1,['lf']), corner('c',3,1,0,0), pad('g',3,1,1)] };
H.c4a = { id: 'c4a', joins: true, view: 1, walkers: [walk('audrey',[0,0,0],[4,1,1])], pieces: [pad('s',0,0,0), straight('a',1,0,0,1), straight('b',3,1,1,1), pad('g',4,1,1), block('t1',2,0,2,'tree')] };

const P = {
  c1b: { lo: 4, hi: 5, ng: false }, c2b: { lo: 4, hi: 6, ng: false },
  c2h: { lo: 3, hi: 4, ng: true }, c2k: { lo: 4, hi: 5, ng: false, gift: true, must: ['crank', 'l2'] },
  c3a: { lo: 3, hi: 3, ng: true }, c3b: { lo: 3, hi: 3, ng: false, must: ['rf'] }, c3h: { lo: 4, hi: 4, ng: true }, c3k: { lo: 8, hi: 8, ng: true, gift: true },
  c4b: { lo: 6, hi: 6, ng: false, view: true }, c4h: { lo: 8, hi: 8, ng: true, view: true }, c4k: { lo: 6, hi: 8, ng: true, gift: true, must: ['lv', 'L|R'] },
  c5a: { lo: 8, hi: 8, ng: true, view: true }, c5b: { lo: 8, hi: 8, ng: true, must: ['L1|L2|L3'] }, c5h: { lo: 12, hi: 12, ng: true }, c5k: { lo: 8, hi: 9, ng: true, gift: true, must: ['rf', 'L|R'], where: (s) => s.pieces.find((x) => x.id === 'br').down === false },
};
const ORDER = ['c1a','c1b','c1h','c1k','c2a','c2b','c2h','c2k','c3a','c3b','c3h','c3k','c4a','c4b','c4h','c4k','c5a','c5b','c5h','c5k'];
const out = [];
for (const id of ORDER) {
  if (process.env.ONLY && !process.env.ONLY.split(',').includes(id)) continue;
  let p = H[id];
  if (!p) {
    const q = P[id]; const seed = +(process.env.SEED || 1);
    const r = pick(id, { lo: q.lo, hi: q.hi, needView: !!q.view, needGift: !!q.gift, needNonGreedy: q.ng, seed, want: 1, must: q.must || null, each: !!q.each, where: q.where || null });
    if (!r.out.length) { console.log(id, 'NO CANDIDATE', r.total, JSON.stringify(r.hist)); continue; }
    const s = r.sp.states[r.out[0].i];
    p = { ...r.solved, view: s.yaw, pieces: s.pieces.map((x) => ({ ...x })) };
    // gift pieces keep their real data inside the puzzle; createState swaps in sockets when the gift is missing
  }
  const gifts = p.needs || [];
  const sv = solve(p); const sp = space(p);
  const nv = solve(p, { noView: true });
  const row = { id, min: sv.min, sol: sv.solution?.join(' '), space: sp.states, solved: sp.solved, greedy: greedy(p), noViewMin: p.joins ? nv.min : '-', walkers: p.walkers.length,
    gift: gifts.length ? (gifts.every((g) => solve(p, { gifts: gifts.filter((x) => x !== g) }).min === null) ? 'each needed' : 'LEAK') : '-', issues: layoutIssues(p).join(';'), ext: (() => { const e = extent(p); return `${e.w}x${e.d}x${e.h}`; })() };
  out.push({ ...p, solution: sv.solution, stats: row });
  console.log(JSON.stringify(row));
}
if (process.env.SPLICE) {
  const file = new URL('./puzzles.json', import.meta.url);
  const all = JSON.parse(readFileSync(file, 'utf8'));
  for (const o of out) all.splice(all.findIndex((x) => x.id === o.id), 1, o);
  writeFileSync(file, '[\n' + all.map((x) => JSON.stringify(x)).join(',\n') + '\n]');
} else if (!process.env.ONLY) writeFileSync(new URL('./puzzles.json', import.meta.url), JSON.stringify(out, null, 0).replace(/\{"id":"c/g, '\n{"id":"c'));
