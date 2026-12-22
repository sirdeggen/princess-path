import assert from 'node:assert/strict';
import test from 'node:test';
import { levels, worlds } from '../src/games/princess-path/levels.js';
import {
  parseProgress,
  readProgress,
  recordWin,
  worldDone,
  writeProgress,
} from '../src/games/princess-path/progress.js';

const firstFourteen = Array.from({ length: 14 }, (_, index) => index + 1);

test('a returning player with the first fourteen stars lands on island 15', () => {
  const saved = JSON.stringify({ unlocked: 14, done: firstFourteen });
  const progress = parseProgress(saved, levels);
  assert.equal(progress.unlocked, 15);
  assert.deepEqual([...progress.done], firstFourteen);
  assert.ok(worldDone(progress, worlds[0]));
  assert.ok(!worldDone(progress, worlds[1]));
});

test('odd saved data is cleaned up instead of breaking the game', () => {
  assert.deepEqual(readProgress(null, levels), { done: new Set(), unlocked: 1 });
  assert.deepEqual(parseProgress('not json', levels), { done: new Set(), unlocked: 1 });
  const messy = readProgress({ unlocked: '7', done: [2, '3', 99, 4.5, null, -1] }, levels);
  assert.deepEqual([...messy.done], [2]);
  assert.equal(messy.unlocked, 7);
  assert.equal(readProgress({ unlocked: 9000, done: [] }, levels).unlocked, 50);
  assert.equal(readProgress({ unlocked: -3, done: [] }, levels).unlocked, 1);
  assert.equal(readProgress({ unlocked: 'Infinity', done: [] }, levels).unlocked, 1);
});

test('the saved shape stays { unlocked, done }', () => {
  const progress = recordWin(readProgress({}, levels), 1, levels);
  const saved = JSON.parse(writeProgress(progress));
  assert.deepEqual(Object.keys(saved).sort(), ['done', 'unlocked']);
  assert.deepEqual(saved, { unlocked: 2, done: [1] });
});

test('winning opens the next island, and surprise islands never touch the stars', () => {
  let progress = readProgress({}, levels);
  progress = recordWin(progress, 1, levels);
  progress = recordWin(progress, 2, levels);
  assert.equal(progress.unlocked, 3);
  const after = recordWin(progress, 'surprise-12-2', levels);
  assert.equal(after, progress);
  const last = recordWin(readProgress({ unlocked: 50, done: [] }, levels), 50, levels);
  assert.equal(last.unlocked, 50);
  assert.ok(last.done.has(50));
});
