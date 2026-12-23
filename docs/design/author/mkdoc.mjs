// Prints the "puzzle list" section of docs/DESIGN.md from author/puzzles.json. Run: node mkdoc.mjs > /tmp/puzzles.md
import { readFileSync } from 'node:fs';
import { footprint, cellsFor, openings, extent, solve, space, greedy } from '../engine.mjs';
const text = readFileSync(new URL('./puzzles.json', import.meta.url), 'utf8').trim();
const list = JSON.parse(text);
const META = {
  c1a: ['First Stone', 1, 'Tap a stone and it turns a quarter. Nothing else yet.'],
  c1b: ['Two Ways Home', 2, 'Two roads lead to the harbour wall; make either one. A corner has four ways, a straight stone has two.'],
  c1h: ['Hugh\'s Boat', 3, 'Two walkers, one boat. A three-way stone (tee) joins both roads.'],
  c1k: ['The Harbour Light', 4, 'Stairs climb only one way. The borrowed plank fills the gap in the quay.'],
  c2a: ['The Heart Lever', 3, 'A lever works at a distance: pull it and the bridge comes down.'],
  c2b: ['Lift or Stairs', 4, 'Two ways up the terrace: pull the lever to raise the lift, or climb the stairs. A three-way stone chooses.'],
  c2h: ['Mia\'s Watering Can', 5, 'One lever moves two things; a second lever puts one of them back. Order of pulls is the puzzle.'],
  c2k: ['The Terrace Light', 5, 'Mia\'s crank is the only lever for the bridge; the old lever still moves the lift.'],
  c3a: ['Tied Together', 5, 'A ribbon ties two stones: turning one turns the other. Fix the first and the second is wrong.'],
  c3b: ['The Drifting Raft', 4, 'A raft glides along its water rail; tap it to send it to the next mooring.'],
  c3h: ['Olivia\'s Reeds', 6, 'Two walkers share one raft; a ribbon ties a corner on one road to the straight on the other.'],
  c3k: ['The Water Light', 7, 'Olivia\'s raft carries the road across; two ribbons tie stones on both banks; stairs lead up to the light.'],
  c4a: ['Turn and See', 5, 'Turn the world: two roads that look joined in the picture ARE joined. Discovery, no hint needed.'],
  c4b: ['Two Ways to Look', 6, 'The same gap joins from two sides: turn the world one way and one road appears, the other way and a different road does. A ribbon ties two stones.'],
  c4h: ['Luke\'s Turntable', 8, 'Two walkers cross two gaps at once, tied by one ribbon; one view makes both seams.'],
  c4k: ['The Tower Light', 8, 'The lever hides behind a tower. Turn the world to pull it, turn back to cross. Luke\'s lift cage is the way up.'],
  c5a: ['The Long Stair', 8, 'A stair cut in two; a ribbon ties a straight to a stair across the gap.'],
  c5b: ['Three Lanterns', 8, 'Three bridges, three levers, each lever moves two or three bridges. One lever hides behind a tower.'],
  c5h: ['Bella\'s Ribbon', 9, 'Two climbers meet at a three-way stone; a ribbon ties one corner on each road; one seam only shows from the right side.'],
  c5k: ['The Great Beacon', 10, 'Every gift is needed: plank, crank, raft, lift cage, ladder. Three ribbons tie stones along the road; the last gap is a seam that exists only when the world is turned the right way round.'],
};
const CHAPTER = { 1: 'Coral Harbour', 2: 'Peach Terraces', 3: 'The Water Garden', 4: 'The Plum Tower', 5: 'Beacon Peak' };
function glyph(p, cell) {
  switch (p.type) {
    case 'pad': return 'O';
    case 'block': return '#';
    case 'lever': return 'Y';
    case 'straight': return (p.rot % 2) ? '\u2500' : '\u2502';
    case 'corner': return ['\u2514', '\u250C', '\u2510', '\u2518'][p.rot % 4];
    case 'tee': return ['\u251C', '\u252C', '\u2524', '\u2534'][p.rot % 4];
    case 'stairs': return ['\u25B2', '\u25B6', '\u25BC', '\u25C0'][p.rot % 4];
    case 'bridge': return p.down ? ((p.rot % 2) ? '=' : '\u2016') : 'x';
    case 'lift': return cell.y === p.y ? 'U' : 'u';
    case 'raft': return '~';
    case 'socket': return '_';
    default: return '?';
  }
}
function maps(p) {
  const e = extent(p);
  const ys = [...new Set(p.pieces.flatMap((q) => footprint(q).map((c) => c.y)))].sort((a, b) => a - b);
  const out = [];
  for (const y of ys) {
    const rows = [];
    for (let z = e.z0; z < e.z0 + e.d; z += 1) {
      let row = '';
      for (let x = e.x0; x < e.x0 + e.w; x += 1) {
        let ch = '.';
        for (const q of p.pieces) {
          const cells = q.type === 'raft' ? [{ x: q.slots[q.at || 0][0], y: q.slots[q.at || 0][1], z: q.slots[q.at || 0][2] }] : footprint(q);
          const hit = cells.find((c) => c.x === x && c.y === y && c.z === z);
          if (hit) { ch = glyph(q, hit) + (q.gift ? '*' : ''); break; }
        }
        row += ch.padEnd(3, ' ');
      }
      rows.push(row.trimEnd());
    }
    out.push(`y=${y}\n${rows.join('\n')}`);
  }
  return `x ${e.x0}..${e.x0 + e.w - 1} left to right, z ${e.z0}..${e.z0 + e.d - 1} top (north) to bottom\n` + out.join('\n\n');
}
const one = (q) => JSON.stringify(q);
let md = '';
for (const p of list) {
  const [title, diff, idea] = META[p.id];
  const ch = +p.id[1];
  const kind = { a: 'road', b: 'road', h: 'help', k: 'beacon' }[p.id[2]];
  const gifts = p.needs || [];
  const sv = solve(p, { gifts }); const sp = space(p, { gifts }); const e0 = extent(p);
  const s = { min: sv.min, space: sp.states, solved: sp.solved, greedy: greedy(p, { gifts }), noViewMin: p.joins ? solve(p, { gifts, noView: true }).min : '-', ext: `${e0.w}x${e0.d}x${e0.h}` };
  const body = { id: p.id, chapter: ch, kind, title, diff, idea, joins: Boolean(p.joins), view: p.view || 0, needs: p.needs || [], walkers: p.walkers };
  md += `\n#### ${p.id} ${title}\n\nChapter ${ch}, ${CHAPTER[ch]}, ${kind} puzzle, difficulty ${diff}. **New idea:** ${idea}\n\n`;
  md += `Measured by \`docs/design/verify.mjs\`: shortest solution ${s.min} actions, ${s.space} arrangements, ${s.solved} of them solved, glow-following ${s.greedy ? 'solves it' : 'does NOT solve it'}${p.joins ? `, needs the picture-join: ${s.noViewMin === null ? 'yes' : 'no'}` : ''}${p.needs?.length ? ', every gift is needed' : ''}, extent ${s.ext} cells.\n\n`;
  md += '```text\n' + maps(p) + '\n```\n\n';
  md += '```json puzzle\n{\n' + [
    `"id":${JSON.stringify(p.id)},"chapter":${ch},"kind":${JSON.stringify(kind)},"title":${JSON.stringify(title)},"diff":${diff},`,
    `"joins":${Boolean(p.joins)},"view":${p.view || 0},"needs":${JSON.stringify(p.needs || [])},`,
    `"walkers":${JSON.stringify(p.walkers)},`,
    `"solution":${JSON.stringify(p.solution)},`,
    '"pieces":[',
    p.pieces.map((q, i) => '  ' + one(q) + (i < p.pieces.length - 1 ? ',' : '')).join('\n'),
    ']',
  ].join('\n') + '\n}\n```\n';
}
process.stdout.write(md);
