/** Handcrafted islands. `rot` 0 faces the road north–south; each tap turns it clockwise. */

function pad(id, x, y, z) {
  return { id, type: 'pad', x, y, z, fixed: true, rot: 0 };
}

function straight(id, x, y, z, rot, link) {
  return { id, type: 'straight', x, y, z, rot, ...(link ? { link } : {}) };
}

function corner(id, x, y, z, rot, link) {
  return { id, type: 'corner', x, y, z, rot, ...(link ? { link } : {}) };
}

/** A T-shaped road: open north, east and south at rot 0. */
function tee(id, x, y, z, rot, link) {
  return { id, type: 'tee', x, y, z, rot, ...(link ? { link } : {}) };
}

function stairs(id, x, y, z, rot) {
  return { id, type: 'stairs', x, y, z, rot };
}

function bridge(id, x, y, z, rot) {
  return { id, type: 'bridge', x, y, z, rot, raised: false };
}

function elevator(id, x, y, z, high) {
  return { id, type: 'elevator', x, y, z, high, on: false, fixed: true, rot: 0 };
}

function lever(id, x, y, z, target) {
  return { id, type: 'lever', x, y, z, target, on: false };
}

/** A magic mirror. Walk into one and pop out of the other mirror with the same `pair`. */
function portal(id, x, y, z, pair) {
  return { id, type: 'portal', x, y, z, pair, fixed: true, rot: 0 };
}

/** A cloud road that glides to its next slot on each tap. It never turns. */
function cloud(id, slots, shape, rot, at = 0) {
  const [first] = slots;
  return { id, type: 'slider', shape, rot, at, slots, x: first.x, y: first.y, z: first.z };
}

function at(x, y, z) {
  return { x, y, z };
}

export const levels = [
  {
    id: 1,
    goalKind: 'crown',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 2, y: 0, z: 0 },
    solution: ['road'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('road', 1, 0, 0, 0),
      pad('goal', 2, 0, 0),
    ],
  },
  {
    id: 2,
    goalKind: 'star',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 1, y: 0, z: 1 },
    solution: ['turn'],
    pieces: [
      pad('start', 0, 0, 0),
      corner('turn', 1, 0, 0, 1),
      pad('goal', 1, 0, 1),
    ],
  },
  {
    id: 3,
    goalKind: 'friend',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 2, y: 0, z: 1 },
    solution: ['road', 'turn'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('road', 1, 0, 0, 0),
      corner('turn', 2, 0, 0, 1),
      pad('goal', 2, 0, 1),
    ],
  },
  {
    id: 4,
    goalKind: 'crown',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 2, y: 1, z: 0 },
    solution: ['steps'],
    pieces: [
      pad('start', 0, 0, 0),
      stairs('steps', 1, 0, 0, 0),
      pad('goal', 2, 1, 0),
    ],
  },
  {
    id: 5,
    goalKind: 'star',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 1, y: 1, z: 2 },
    solution: ['turn', 'steps'],
    pieces: [
      pad('start', 0, 0, 0),
      corner('turn', 1, 0, 0, 1),
      stairs('steps', 1, 0, 1, 1),
      pad('goal', 1, 1, 2),
    ],
  },
  {
    id: 6,
    goalKind: 'friend',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 2, y: 0, z: 0 },
    solution: ['heart', 'span'],
    pieces: [
      pad('start', 0, 0, 0),
      bridge('span', 1, 0, 0, 0),
      pad('goal', 2, 0, 0),
      lever('heart', 1, 0, -1, 'span'),
    ],
  },
  {
    id: 7,
    goalKind: 'crown',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 3, y: 0, z: 0 },
    solution: ['road', 'heart', 'span'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('road', 1, 0, 0, 0),
      bridge('span', 2, 0, 0, 0),
      pad('goal', 3, 0, 0),
      lever('heart', 2, 0, 1, 'span'),
    ],
  },
  {
    id: 8,
    goalKind: 'star',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 3, y: 1, z: 0 },
    solution: ['road', 'heart'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('road', 1, 0, 0, 0),
      elevator('lift', 2, 0, 0, 1),
      pad('goal', 3, 1, 0),
      lever('heart', 2, 0, 1, 'lift'),
    ],
  },
  {
    id: 9,
    goalKind: 'friend',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 2, y: 1, z: 1 },
    solution: ['steps', 'turn', 'turn'],
    pieces: [
      pad('start', 0, 0, 0),
      stairs('steps', 1, 0, 0, 0),
      corner('turn', 2, 1, 0, 0),
      pad('goal', 2, 1, 1),
    ],
  },
  {
    id: 10,
    goalKind: 'crown',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 4, y: 1, z: 0 },
    solution: ['steps', 'heart', 'span'],
    pieces: [
      pad('start', 0, 0, 0),
      stairs('steps', 1, 0, 0, 0),
      pad('land', 2, 1, 0),
      bridge('span', 3, 1, 0, 0),
      pad('goal', 4, 1, 0),
      lever('heart', 3, 1, 1, 'span'),
    ],
  },
  {
    id: 11,
    goalKind: 'star',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 3, y: 1, z: 1 },
    solution: ['road', 'heart', 'turn'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('road', 1, 0, 0, 0),
      elevator('lift', 2, 0, 0, 1),
      corner('turn', 3, 1, 0, 1),
      pad('goal', 3, 1, 1),
      lever('heart', 2, 0, -1, 'lift'),
    ],
  },
  {
    id: 12,
    goalKind: 'friend',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 2, y: 0, z: 2 },
    solution: ['road', 'turn', 'lane'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('road', 1, 0, 0, 0),
      corner('turn', 2, 0, 0, 1),
      straight('lane', 2, 0, 1, 1),
      pad('goal', 2, 0, 2),
    ],
  },
  {
    id: 13,
    goalKind: 'crown',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 4, y: 1, z: 2 },
    solution: ['road', 'steps', 'turn', 'heart', 'span'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('road', 1, 0, 0, 0),
      stairs('steps', 2, 0, 0, 0),
      pad('land', 3, 1, 0),
      corner('turn', 4, 1, 0, 1),
      bridge('span', 4, 1, 1, 1),
      pad('goal', 4, 1, 2),
      lever('heart', 5, 1, 1, 'span'),
    ],
  },
  {
    id: 14,
    goalKind: 'friend',
    start: { x: 0, y: 0, z: 0 },
    goal: { x: 3, y: 2, z: -2 },
    solution: ['road', 'heart', 'turn', 'lane'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('road', 1, 0, 0, 0),
      elevator('lift', 2, 0, 0, 2),
      corner('turn', 3, 2, 0, 2),
      straight('lane', 3, 2, -1, 1),
      pad('goal', 3, 2, -2),
      lever('heart', 2, 0, 1, 'lift'),
    ],
  },

  // Twinkle Garden: T-roads and twin gems that turn together.
  {
    id: 15,
    goalKind: 'flower',
    start: at(0, 0, 0),
    goal: at(2, 0, 1),
    solution: ['road', 'fork'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('road', 1, 0, 0, 0),
      tee('fork', 2, 0, 0, 0),
      pad('bench', 3, 0, 0),
      pad('goal', 2, 0, 1),
    ],
  },
  {
    id: 16,
    goalKind: 'star',
    start: at(0, 0, 1),
    goal: at(3, 0, 0),
    solution: ['low', 'high', 'high'],
    pieces: [
      pad('start', 0, 0, 1),
      straight('lane', 1, 0, 1, 1),
      tee('low', 2, 0, 1, 1),
      tee('high', 2, 0, 0, 2),
      pad('goal', 3, 0, 0),
    ],
  },
  {
    id: 17,
    goalKind: 'friend',
    start: at(0, 0, 0),
    goal: at(4, 0, 1),
    solution: ['a', 'bend'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('a', 1, 0, 0, 0, 'rose'),
      pad('mid', 2, 0, 0),
      straight('b', 3, 0, 0, 0, 'rose'),
      corner('bend', 4, 0, 0, 1),
      pad('goal', 4, 0, 1),
    ],
  },
  {
    id: 18,
    goalKind: 'crown',
    start: at(0, 0, 0),
    goal: at(2, 0, 2),
    solution: ['road', 'bend', 'bend', 'bend'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('road', 1, 0, 0, 0),
      corner('bend', 2, 0, 0, 3, 'lilac'),
      straight('lane', 2, 0, 1, 1, 'lilac'),
      pad('goal', 2, 0, 2),
    ],
  },
  {
    id: 19,
    goalKind: 'flower',
    start: at(0, 0, 0),
    goal: at(2, 1, 1),
    solution: ['steps', 'top', 'top'],
    pieces: [
      pad('start', 0, 0, 0),
      stairs('steps', 1, 0, 0, 0),
      tee('top', 2, 1, 0, 3),
      pad('lookout', 3, 1, 0),
      pad('goal', 2, 1, 1),
    ],
  },
  {
    id: 20,
    goalKind: 'star',
    start: at(0, 0, 0),
    goal: at(3, 0, 2),
    solution: ['a', 'a', 'lane', 'end'],
    pieces: [
      pad('start', 0, 0, 0),
      corner('a', 1, 0, 0, 0, 'mint'),
      corner('b', 1, 0, 1, 2, 'mint'),
      straight('lane', 2, 0, 1, 0),
      corner('end', 3, 0, 1, 1),
      pad('goal', 3, 0, 2),
    ],
  },
  {
    id: 21,
    goalKind: 'friend',
    start: at(0, 0, 1),
    goal: at(2, 0, -1),
    solution: ['fork', 'fork', 'up', 'end'],
    pieces: [
      pad('start', 0, 0, 1),
      tee('fork', 1, 0, 1, 0),
      pad('pond', 1, 0, 2),
      straight('up', 1, 0, 0, 1),
      corner('end', 1, 0, -1, 0),
      pad('goal', 2, 0, -1),
    ],
  },
  {
    id: 22,
    goalKind: 'crown',
    start: at(0, 0, 0),
    goal: at(4, 0, 1),
    solution: ['a', 'heart', 'turn', 'turn'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('a', 1, 0, 0, 0, 'rose'),
      bridge('span', 2, 0, 0, 1),
      straight('b', 3, 0, 0, 0, 'rose'),
      tee('turn', 4, 0, 0, 3),
      pad('goal', 4, 0, 1),
      lever('heart', 2, 0, -1, 'span'),
    ],
  },
  {
    id: 23,
    goalKind: 'flower',
    start: at(0, 0, 0),
    goal: at(4, 0, 2),
    solution: ['r1', 'm1', 'm1', 'end'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('r1', 1, 0, 0, 0, 'rose'),
      corner('m1', 2, 0, 0, 0, 'mint'),
      straight('r2', 2, 0, 1, 1, 'rose'),
      corner('m2', 2, 0, 2, 2, 'mint'),
      straight('end', 3, 0, 2, 0),
      pad('goal', 4, 0, 2),
    ],
  },
  {
    id: 24,
    goalKind: 'star',
    start: at(0, 0, 0),
    goal: at(3, 1, -1),
    solution: ['fork', 'heart', 'bend', 'bend'],
    pieces: [
      pad('start', 0, 0, 0),
      tee('fork', 1, 0, 0, 0),
      elevator('lift', 2, 0, 0, 1),
      corner('bend', 3, 1, 0, 1),
      pad('goal', 3, 1, -1),
      pad('rose', 1, 0, 1),
      lever('heart', 2, 0, 1, 'lift'),
    ],
  },
  {
    id: 25,
    goalKind: 'friend',
    start: at(0, 0, 0),
    goal: at(3, 1, 2),
    solution: ['a', 'steps', 'hub', 'hub'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('a', 1, 0, 0, 0, 'sun'),
      stairs('steps', 2, 0, 0, 0),
      tee('hub', 3, 1, 0, 3),
      straight('b', 3, 1, 1, 1, 'sun'),
      pad('goal', 3, 1, 2),
    ],
  },
  {
    id: 26,
    goalKind: 'crown',
    start: at(0, 0, 0),
    goal: at(4, 1, 1),
    solution: ['a', 'fork', 'fork', 'steps', 'top', 'heart'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('a', 1, 0, 0, 0, 'rose'),
      tee('fork', 2, 0, 0, 3),
      pad('pond', 3, 0, 0),
      stairs('steps', 2, 0, 1, 1),
      tee('top', 2, 1, 2, 2),
      bridge('span', 3, 1, 2, 1),
      corner('b', 4, 1, 2, 2, 'rose'),
      pad('goal', 4, 1, 1),
      lever('heart', 3, 0, 3, 'span'),
    ],
  },
  // Cloud Lake: clouds that glide into place and magic mirrors.
  {
    id: 27,
    goalKind: 'heart',
    start: at(0, 0, 0),
    goal: at(3, 0, 0),
    solution: ['puff', 'road'],
    pieces: [
      pad('start', 0, 0, 0),
      cloud('puff', [at(1, 0, 1), at(1, 0, 0)], 'straight', 1),
      straight('road', 2, 0, 0, 0),
      pad('goal', 3, 0, 0),
    ],
  },
  {
    id: 28,
    goalKind: 'star',
    start: at(0, 0, 0),
    goal: at(2, 0, 1),
    solution: ['road', 'puff'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('road', 1, 0, 0, 0),
      cloud('puff', [at(2, 0, -1), at(2, 0, 0)], 'corner', 2),
      pad('goal', 2, 0, 1),
    ],
  },
  {
    id: 29,
    goalKind: 'friend',
    start: at(0, 0, 1),
    goal: at(4, 0, 1),
    solution: ['one', 'two', 'two'],
    pieces: [
      pad('start', 0, 0, 1),
      cloud('one', [at(1, 0, 0), at(1, 0, 1)], 'straight', 1),
      pad('isle', 2, 0, 1),
      cloud('two', [at(3, 0, 2), at(3, 0, 0), at(3, 0, 1)], 'straight', 1),
      pad('goal', 4, 0, 1),
    ],
  },
  {
    id: 30,
    goalKind: 'heart',
    start: at(0, 0, 0),
    goal: at(3, 1, 2),
    solution: ['steps', 'puff', 'end'],
    pieces: [
      pad('start', 0, 0, 0),
      stairs('steps', 1, 0, 0, 0),
      pad('land', 2, 1, 0),
      cloud('puff', [at(3, 1, -1), at(3, 1, 0)], 'corner', 2),
      straight('end', 3, 1, 1, 1),
      pad('goal', 3, 1, 2),
    ],
  },
  {
    id: 31,
    goalKind: 'crown',
    start: at(0, 0, 0),
    goal: at(1, 0, 2),
    solution: ['fork', 'fork', 'puff'],
    pieces: [
      pad('start', 0, 0, 0),
      tee('fork', 1, 0, 0, 3),
      pad('shell', 2, 0, 0),
      cloud('puff', [at(2, 0, 1), at(1, 0, 1)], 'straight', 0),
      pad('goal', 1, 0, 2),
    ],
  },
  {
    id: 32,
    goalKind: 'friend',
    start: at(0, 0, 0),
    goal: at(2, 0, 2),
    solution: ['a', 'b'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('a', 1, 0, 0, 0),
      portal('moonA', 2, 0, 0, 'moon'),
      portal('moonB', 0, 0, 2, 'moon'),
      straight('b', 1, 0, 2, 0),
      pad('goal', 2, 0, 2),
    ],
  },
  {
    id: 33,
    goalKind: 'star',
    start: at(3, 0, 0),
    goal: at(0, 2, 2),
    solution: ['a', 'b', 'end'],
    pieces: [
      pad('start', 3, 0, 0),
      straight('a', 3, 0, 1, 1),
      portal('sunA', 3, 0, 2, 'sun'),
      portal('sunB', 1, 2, 0, 'sun'),
      straight('b', 1, 2, 1, 1),
      corner('end', 1, 2, 2, 2),
      pad('goal', 0, 2, 2),
    ],
  },
  {
    id: 34,
    goalKind: 'heart',
    start: at(0, 0, 2),
    goal: at(4, 0, 1),
    solution: ['a', 'fork', 'fork', 'e'],
    pieces: [
      pad('start', 0, 0, 2),
      straight('a', 1, 0, 2, 0),
      tee('fork', 2, 0, 2, 3),
      portal('moonA', 2, 0, 1, 'moon'),
      portal('moonB', 0, 0, 0, 'moon'),
      portal('sunA', 2, 0, 3, 'sun'),
      portal('sunB', 4, 0, 3, 'sun'),
      straight('e', 4, 0, 2, 1),
      pad('goal', 4, 0, 1),
    ],
  },
  {
    id: 35,
    goalKind: 'crown',
    start: at(0, 0, 0),
    goal: at(3, 0, 3),
    solution: ['puff', 'b', 'drift'],
    pieces: [
      pad('start', 0, 0, 0),
      cloud('puff', [at(1, 0, 1), at(1, 0, 0)], 'straight', 1),
      portal('moonA', 2, 0, 0, 'moon'),
      portal('moonB', 0, 0, 3, 'moon'),
      straight('b', 1, 0, 3, 0),
      cloud('drift', [at(2, 0, 2), at(2, 0, 3)], 'straight', 1),
      pad('goal', 3, 0, 3),
    ],
  },
  {
    id: 36,
    goalKind: 'friend',
    start: at(0, 0, 0),
    goal: at(3, 1, 0),
    solution: ['a', 'heart', 'span'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('a', 1, 0, 0, 0),
      portal('starA', 2, 0, 0, 'star'),
      portal('starB', 3, 1, 3, 'star'),
      pad('rest', 3, 1, 2),
      bridge('span', 3, 1, 1, 1),
      pad('goal', 3, 1, 0),
      lever('heart', 2, 0, 2, 'span'),
    ],
  },
  {
    id: 37,
    goalKind: 'star',
    start: at(0, 0, 1),
    goal: at(4, 0, 0),
    solution: ['a', 'heart', 'top', 'end'],
    pieces: [
      pad('start', 0, 0, 1),
      straight('a', 1, 0, 1, 0),
      elevator('lift', 2, 0, 1, 2),
      corner('top', 2, 2, 0, 0),
      portal('sunA', 3, 2, 0, 'sun'),
      portal('sunB', 4, 0, 2, 'sun'),
      straight('end', 4, 0, 1, 1),
      pad('goal', 4, 0, 0),
      lever('heart', 1, 0, 2, 'lift'),
    ],
  },
  {
    id: 38,
    goalKind: 'crown',
    start: at(0, 0, 0),
    goal: at(3, 1, 2),
    solution: ['fork', 'puff', 'steps', 'end', 'end'],
    pieces: [
      pad('start', 0, 0, 0),
      tee('fork', 1, 0, 0, 0),
      pad('isle', 2, 0, 0),
      cloud('puff', [at(2, 0, 1), at(1, 0, 1)], 'straight', 0),
      portal('moonA', 1, 0, 2, 'moon'),
      portal('moonB', 4, 0, 0, 'moon'),
      stairs('steps', 4, 0, 1, 1),
      corner('end', 4, 1, 2, 1),
      pad('goal', 3, 1, 2),
    ],
  },
  // Starry Heights: two friends meet in the middle, and tall towers.
  {
    id: 39,
    goalKind: 'crown',
    starts: [at(0, 0, 1), at(2, 0, 1)],
    start: at(0, 0, 1),
    goal: at(1, 0, 0),
    solution: ['meet', 'meet'],
    pieces: [
      pad('start', 0, 0, 1),
      pad('friend', 2, 0, 1),
      tee('meet', 1, 0, 1, 1),
      pad('goal', 1, 0, 0),
    ],
  },
  {
    id: 40,
    goalKind: 'moon',
    starts: [at(0, 0, 1), at(4, 0, 1)],
    start: at(0, 0, 1),
    goal: at(2, 0, 0),
    solution: ['p', 'meet', 'f'],
    pieces: [
      pad('start', 0, 0, 1),
      straight('p', 1, 0, 1, 0),
      tee('meet', 2, 0, 1, 2),
      straight('f', 3, 0, 1, 0),
      pad('friend', 4, 0, 1),
      pad('goal', 2, 0, 0),
    ],
  },
  {
    id: 41,
    goalKind: 'star',
    starts: [at(0, 0, 2), at(4, 1, 2)],
    start: at(0, 0, 2),
    goal: at(2, 0, 1),
    solution: ['p', 'meet', 'steps', 'steps'],
    pieces: [
      pad('start', 0, 0, 2),
      straight('p', 1, 0, 2, 0),
      tee('meet', 2, 0, 2, 2),
      stairs('steps', 3, 0, 2, 3),
      pad('friend', 4, 1, 2),
      pad('goal', 2, 0, 1),
    ],
  },
  {
    id: 42,
    goalKind: 'crown',
    starts: [at(0, 0, 1), at(4, 0, 1)],
    start: at(0, 0, 1),
    goal: at(2, 0, 2),
    solution: ['a', 'meet', 'meet'],
    pieces: [
      pad('start', 0, 0, 1),
      straight('a', 1, 0, 1, 0, 'rose'),
      tee('meet', 2, 0, 1, 3),
      straight('b', 3, 0, 1, 0, 'rose'),
      pad('friend', 4, 0, 1),
      pad('goal', 2, 0, 2),
    ],
  },
  {
    id: 43,
    goalKind: 'moon',
    starts: [at(0, 0, 0), at(4, 0, 2)],
    start: at(0, 0, 0),
    goal: at(2, 0, 2),
    solution: ['p', 'g', 'f'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('p', 1, 0, 0, 0),
      portal('moonA', 2, 0, 0, 'moon'),
      portal('moonB', 1, 0, 3, 'moon'),
      corner('g', 2, 0, 3, 2),
      pad('goal', 2, 0, 2),
      straight('f', 3, 0, 2, 0),
      pad('friend', 4, 0, 2),
    ],
  },
  {
    id: 44,
    goalKind: 'star',
    start: at(0, 0, 0),
    goal: at(3, 1, 2),
    solution: ['a', 'heart', 'top', 'steps'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('a', 1, 0, 0, 0),
      elevator('lift', 2, 0, 0, 2),
      corner('top', 3, 2, 0, 1),
      stairs('steps', 3, 1, 1, 3),
      pad('goal', 3, 1, 2),
      lever('heart', 2, 0, 1, 'lift'),
    ],
  },
  {
    id: 45,
    goalKind: 'moon',
    start: at(0, 0, 0),
    goal: at(3, 2, 2),
    solution: ['low', 'high', 'high', 'sky'],
    pieces: [
      pad('start', 0, 0, 0),
      stairs('low', 1, 0, 0, 0),
      stairs('high', 2, 1, 0, 3),
      pad('peak', 3, 2, 0),
      straight('sky', 3, 2, 1, 1),
      pad('goal', 3, 2, 2),
    ],
  },
  {
    id: 46,
    goalKind: 'crown',
    starts: [at(0, 0, 0), at(4, 0, 0)],
    start: at(0, 0, 0),
    goal: at(2, 0, 2),
    solution: ['p', 'meet', 'f', 'puff'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('p', 1, 0, 0, 0),
      tee('meet', 2, 0, 0, 0),
      straight('f', 3, 0, 0, 0),
      pad('friend', 4, 0, 0),
      cloud('puff', [at(3, 0, 1), at(2, 0, 1)], 'straight', 0),
      pad('goal', 2, 0, 2),
    ],
  },
  {
    id: 47,
    goalKind: 'star',
    start: at(0, 0, 0),
    goal: at(3, 2, 2),
    solution: ['steps', 'heart', 'span', 'a'],
    pieces: [
      pad('start', 0, 0, 0),
      stairs('steps', 1, 0, 0, 0),
      pad('land', 2, 1, 0),
      bridge('span', 3, 1, 0, 0),
      portal('sunA', 4, 1, 0, 'sun'),
      portal('sunB', 1, 2, 2, 'sun'),
      straight('a', 2, 2, 2, 0, 'mint'),
      pad('goal', 3, 2, 2),
      straight('b', 0, 2, 2, 1, 'mint'),
      lever('heart', 4, 0, 1, 'span'),
    ],
  },
  {
    id: 48,
    goalKind: 'moon',
    starts: [at(0, 0, 1), at(4, 2, 2)],
    start: at(0, 0, 1),
    goal: at(2, 1, 2),
    solution: ['bend', 'low', 'high', 'high'],
    pieces: [
      pad('start', 0, 0, 1),
      corner('bend', 0, 0, 2, 3),
      stairs('low', 1, 0, 2, 0),
      pad('goal', 2, 1, 2),
      stairs('high', 3, 1, 2, 3),
      pad('friend', 4, 2, 2),
    ],
  },
  {
    id: 49,
    goalKind: 'crown',
    starts: [at(0, 0, 0), at(4, 0, 0)],
    start: at(0, 0, 0),
    goal: at(2, 1, 2),
    solution: ['p', 'turn', 'steps', 'bend', 'heart'],
    pieces: [
      pad('start', 0, 0, 0),
      straight('p', 1, 0, 0, 0, 'rose'),
      corner('turn', 2, 0, 0, 1),
      stairs('steps', 2, 0, 1, 1),
      pad('goal', 2, 1, 2),
      elevator('lift', 3, 0, 2, 1),
      corner('bend', 4, 0, 2, 2),
      straight('f', 4, 0, 1, 1, 'rose'),
      pad('friend', 4, 0, 0),
      lever('heart', 3, 0, 1, 'lift'),
    ],
  },
  {
    id: 50,
    goalKind: 'star',
    starts: [at(3, 0, 2), at(0, 0, 2)],
    start: at(3, 0, 2),
    goal: at(1, 2, 0),
    solution: ['bend', 'bend', 'steps', 'steps', 'pb', 'heart'],
    pieces: [
      pad('start', 3, 0, 2),
      corner('bend', 3, 0, 1, 0),
      stairs('steps', 2, 0, 1, 1),
      portal('sunA', 1, 1, 1, 'sun'),
      portal('sunB', 3, 2, 0, 'sun'),
      tee('pb', 2, 2, 0, 0, 'rose'),
      pad('goal', 1, 2, 0),
      elevator('lift', 0, 0, 0, 2),
      straight('f', 0, 0, 1, 1, 'rose'),
      pad('friend', 0, 0, 2),
      lever('heart', 1, 0, 2, 'lift'),
    ],
  },
];

/** Four places to visit. Ids stay contiguous so saved stars (plain level ids) keep working. */
export const worlds = [
  { id: 'meadow', first: 1, last: 14 },
  { id: 'garden', first: 15, last: 26 },
  { id: 'lake', first: 27, last: 38 },
  { id: 'stars', first: 39, last: 50 },
];

export function worldOf(id) {
  return worlds.find((world) => id >= world.first && id <= world.last) || null;
}

export function levelsIn(world) {
  return levels.filter((level) => level.id >= world.first && level.id <= world.last);
}
