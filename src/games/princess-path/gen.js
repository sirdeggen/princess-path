/** Surprise Island: endless seeded puzzles built from the same pieces. Pure, so tests stay plain Node. */
import { layoutIssues, openingKey, routes, createState, solve } from './path.js';
import { hiddenSpots } from './sight.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates, so the same seed gives the same island in every browser. */
function shuffle(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const DIRS = [
  { dx: 0, dz: -1 },
  { dx: 1, dz: 0 },
  { dx: 0, dz: 1 },
  { dx: -1, dz: 0 },
];
/** Five across and three deep keeps every piece big enough to tap on an iPad. */
const MAX_X = 4;
const MAX_Z = 2;
const PRIZES = ['crown', 'star', 'friend', 'flower', 'heart', 'moon'];

function keyOf(need) {
  return need.map((opening) => `${opening.dx},${opening.dz},${opening.dy}`).sort().join('|');
}

/** Rotations of `type` whose openings include every opening in `need`. */
function rotsFor(type, need) {
  const want = need.map((opening) => `${opening.dx},${opening.dz},${opening.dy}`);
  const out = [];
  for (let rot = 0; rot < 4; rot += 1) {
    const have = openingKey({ type, rot }).split('|');
    if (want.every((item) => have.includes(item))) out.push(rot);
  }
  return out;
}

function exactRot(type, need) {
  const want = keyOf(need);
  for (let rot = 0; rot < 4; rot += 1) {
    if (openingKey({ type, rot }) === want) return rot;
  }
  return null;
}

function walk(rand, length, difficulty) {
  const first = { x: 0, y: 0, z: Math.floor(rand() * (MAX_Z + 1)) };
  const cells = [first];
  const moves = [];
  const used = new Set([`${first.x},${first.z}`]);
  let dir = 1;
  for (let i = 0; i < length; i += 1) {
    const here = cells[cells.length - 1];
    const options = shuffle([dir, dir, (dir + 1) % 4, (dir + 3) % 4], rand);
    let placed = false;
    for (const d of options) {
      const x = here.x + DIRS[d].dx;
      const z = here.z + DIRS[d].dz;
      if (x < 0 || z < 0 || x > MAX_X || z > MAX_Z || used.has(`${x},${z}`)) continue;
      const prevDir = moves.length ? moves[moves.length - 1].d : null;
      const canClimb = difficulty >= 2 && i > 0 && i < length - 1 && prevDir === d && here.y < 2;
      const climb = canClimb && rand() < 0.35 ? 1 : 0;
      moves.push({ d, climb });
      cells.push({ x, y: here.y + climb, z });
      used.add(`${x},${z}`);
      dir = d;
      placed = true;
      break;
    }
    if (!placed) return null;
  }
  return { cells, moves, used };
}

const ATTEMPTS = 80;

/**
 * Tries one island at a time (yielding null for a miss) so the game can spread the work over
 * quiet moments. difficulty 1..4: longer roads, more pieces turned the wrong way, stairs and
 * T-roads from 2. The id is a string, so a surprise island never touches saved stars.
 */
export function* surpriseTries(seed, difficulty = 2) {
  const level = Math.max(1, Math.min(4, Math.round(difficulty) || 1));
  const rand = mulberry32((Math.abs(Math.floor(seed)) % 2147483647) * 7919 + level);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const length = 2 + level + Math.floor(rand() * 2);
    const road = walk(rand, length, level);
    if (!road) {
      yield null;
      continue;
    }
    const { cells, moves, used } = road;
    const pieces = [];
    const answers = new Map();
    cells.forEach((cell, i) => {
      if (i === 0) {
        pieces.push({ id: 'start', type: 'pad', ...cell, fixed: true, rot: 0 });
        return;
      }
      if (i === cells.length - 1) {
        pieces.push({ id: 'goal', type: 'pad', ...cell, fixed: true, rot: 0 });
        return;
      }
      const inDir = moves[i - 1].d;
      const out = moves[i];
      const back = DIRS[(inDir + 2) % 4];
      const ahead = DIRS[out.d];
      const need = [
        { dx: back.dx, dz: back.dz, dy: 0 },
        { dx: ahead.dx, dz: ahead.dz, dy: out.climb ? 1 : 0 },
      ];
      let type = 'corner';
      if (out.climb) type = 'stairs';
      else if (out.d === inDir) type = 'straight';
      if (type !== 'stairs' && level >= 2 && rand() < 0.28) type = 'tee';
      const rot = type === 'tee' ? pick(rotsFor('tee', need)) : exactRot(type, need);
      const id = `p${i}`;
      answers.set(id, { type, need });
      pieces.push({ id, type, ...cell, rot });
    });

    // A little bench off a T-road makes its third arm lead somewhere.
    for (const piece of pieces) {
      if (piece.type !== 'tee' || rand() < 0.4) continue;
      const spare = openingKey(piece).split('|').map((item) => item.split(',').map(Number))
        .find(([dx, dz]) => {
          const x = piece.x + dx;
          const z = piece.z + dz;
          return x >= 0 && z >= 0 && x <= MAX_X && z <= MAX_Z && !used.has(`${x},${z}`);
        });
      if (!spare) continue;
      const x = piece.x + spare[0];
      const z = piece.z + spare[1];
      used.add(`${x},${z}`);
      pieces.push({ id: `bench${pieces.length}`, type: 'pad', x, y: piece.y, z, fixed: true, rot: 0 });
      break;
    }

    const turnable = shuffle(pieces.filter((piece) => answers.has(piece.id)), rand);
    const wrong = turnable.slice(0, Math.min(turnable.length, level + 1));
    for (const piece of wrong) {
      const answer = answers.get(piece.id);
      const bad = [1, 2, 3].map((k) => (piece.rot + k) % 4).filter((rot) => (
        !rotsFor(answer.type, answer.need).includes(rot)
      ));
      if (bad.length) piece.rot = pick(bad);
    }

    const made = {
      id: `surprise-${seed}-${level}`,
      goalKind: pick(PRIZES),
      start: { ...cells[0] },
      goal: { ...cells[cells.length - 1] },
      solution: [],
      pieces,
    };
    if (!fair(made)) {
      yield null;
      continue;
    }
    const best = solve(made, createState(made), 1500);
    if (!best || best.length < 2 || best.length > 7) {
      yield null;
      continue;
    }
    made.solution = best;
    yield made;
    return;
  }
}

/** iPad screens, both ways round, that a surprise island must look right on. */
const SCREENS = [[1024, 768], [1133, 744], [1366, 1024]].flatMap(([w, h]) => [[w, h], [h, w]]);

/** Tidy, not already finished, and nothing tall in front of what she needs to see. */
function fair(made) {
  if (layoutIssues(made).length) return false;
  if (routes(createState(made), made)) return false;
  return SCREENS.every(([width, height]) => !hiddenSpots(made, width, height).length);
}

export function generateLevel(seed, difficulty = 2) {
  for (const made of surpriseTries(seed, difficulty)) {
    if (made) return made;
  }
  return null;
}
