import assert from 'node:assert/strict';
import test from 'node:test';
import * as Fr from '../src/games/princess-path/free.js';
import { act, routes, createState } from '../src/games/princess-path/rules.js';

const piece = (type, x, y, z, rot = 0, extra) => ({ type, x, y, z, rot, ...(extra !== undefined ? { extra } : {}) });

test('the tray shows only what she has learned, and nothing is shown locked', () => {
  const t0 = Fr.trayFor([]);
  assert.ok(t0.includes('straight') && t0.includes('pad:0') && t0.includes('tower'));
  for (const later of ['stairs', 'bridge', 'lever', 'lift', 'tie', 'raft']) assert.ok(!t0.includes(later), later);
  const all = Fr.trayFor(['c1k', 'c2a', 'c2b', 'c3a', 'c3b']);
  for (const later of ['stairs', 'bridge', 'lever', 'lift', 'tie', 'raft']) assert.ok(all.includes(later), later);
  assert.equal(Fr.joinsUnlocked([]), false);
  assert.equal(Fr.joinsUnlocked(['c4a']), true);
});

test('placement: inside the board, no overlap, one start and one beacon', () => {
  let b = [];
  b = Fr.place(b, piece('pad', 0, 0, 0, 0));
  assert.ok(b);
  assert.equal(Fr.place(b, piece('pad', 1, 0, 0, 0)), null, 'one start pad only');
  assert.ok(Fr.place(b, piece('pad', 1, 0, 0, 1)));
  assert.equal(Fr.place(b, piece('straight', 0, 0, 0, 0)), null, 'overlap');
  assert.equal(Fr.place(b, piece('straight', 6, 0, 0, 0)), null, 'outside');
  assert.equal(Fr.place(b, piece('straight', 0, 3, 0, 0)), null, 'too high');
  assert.equal(Fr.place(b, piece('stairs', 2, 2, 0, 0)), null, 'stairs need the level above');
  const s = Fr.place(b, piece('stairs', 2, 0, 0, 0));
  assert.equal(Fr.place(s, piece('block', 2, 1, 0, 1)), null, 'the cell above the stairs is reserved');
  assert.equal(Fr.place(b, piece('raft', 4, 0, 0, 0, 'x')), null, 'a raft needs three cells of rail');
  assert.ok(Fr.place(b, piece('raft', 3, 0, 1, 0, 'x')));
});

test('a road from the start pad to the beacon pad is found with the real rules', () => {
  let b = [];
  for (const p of [piece('pad', 0, 0, 0, 0), piece('straight', 1, 0, 0, 0), piece('pad', 2, 0, 0, 1)]) b = Fr.place(b, p);
  const puzzle = Fr.toPuzzle(b);
  assert.equal(puzzle.walkers.length, 1);
  let st = createState(puzzle, []);
  assert.equal(Fr.routeOf(puzzle, st), null, 'the straight is the wrong way round');
  st = act(st, 'p1');
  assert.ok(Fr.routeOf(puzzle, st));
  assert.equal(Fr.toPuzzle([piece('straight', 0, 0, 0)]).walkers.length, 0);
});

test('levers tied to bridges, ribbons tied to stones: the model builds a rules puzzle', () => {
  let b = [];
  for (const p of [piece('pad', 0, 0, 0, 0), piece('bridge', 1, 0, 0, 1), piece('pad', 2, 0, 0, 1), piece('lever', 1, 0, 1, 0, [[1, 0, 0]]), { ...piece('corner', 4, 0, 4), group: 'r1' }, { ...piece('corner', 5, 0, 4), group: 'r1' }]) b = Fr.place(b, p);
  const puzzle = Fr.toPuzzle(b);
  const lever = puzzle.pieces.find((p) => p.type === 'lever');
  assert.deepEqual(lever.targets, ['p1']);
  const st = createState(puzzle, []);
  assert.equal(Fr.routeOf(puzzle, st), null);
  assert.ok(Fr.routeOf(puzzle, act(st, lever.id)), 'pulling the lever lowers the bridge');
  const t = act(st, 'p4');
  assert.equal(t.pieces.find((p) => p.id === 'p5').rot, 1, 'the ribbon turns the partner');
  assert.equal(Fr.nextGroup(b), 'r2');
  assert.equal(Fr.remove(b, b[1]).find((p) => p.type === 'lever').extra.length, 0, 'removing a target drops the thread');
});

test('save cells round-trip and bad ones are dropped', () => {
  const cells = [['pad', 0, 0, 0, 0], ['lift', 1, 0, 1, 0, 2], ['raft', 3, 0, 3, 0, 'z'], ['lever', 2, 0, 2, 0, [[1, 0, 1]]], ['block', 5, 0, 5, 1], ['corner', 4, 0, 0, 2, 'r3']];
  const board = Fr.fromCells(cells);
  assert.deepEqual(Fr.toCells(board), cells);
  assert.equal(Fr.fromCells([['pad', 0, 0, 0, 0], ['mystery', 1, 0, 0, 0], ['pad', 1, 0, 0, 7], null, 5]).length, 1);
  assert.equal(Fr.sanitizeSlots('x').length, 0);
  assert.equal(Fr.MAX_SLOTS, 8);
});

test('a saved house, tower and tree come back as the scenery she picked', () => {
  const board = Fr.fromCells([['block', 0, 0, 0, 0], ['block', 1, 0, 0, 1], ['block', 2, 0, 0, 2]]);
  const puzzle = Fr.toPuzzle(board);
  assert.deepEqual(puzzle.pieces.map((p) => p.kind), ['house', 'tower', 'tree']);
});
