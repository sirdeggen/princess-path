import assert from 'node:assert/strict';
import test from 'node:test';
import { generateLevel, mulberry32, surpriseTries } from '../src/games/princess-path/gen.js';
import {
  applyMove,
  createHintMap,
  createState,
  extent,
  hintTarget,
  layoutIssues,
  routes,
  stateAfter,
  summarize,
  tappable,
} from '../src/games/princess-path/path.js';

test('the seeded random numbers repeat for the same seed', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  const first = [a(), a(), a()];
  assert.deepEqual([b(), b(), b()], first);
  assert.ok(first.every((value) => value >= 0 && value < 1));
});

test('the same seed builds the same surprise island', () => {
  assert.deepEqual(generateLevel(1234, 3), generateLevel(1234, 3));
  assert.notDeepEqual(generateLevel(1234, 3), generateLevel(1235, 3));
  assert.equal(typeof generateLevel(7, 1).id, 'string');
});

test('the island can be built a try at a time, and ends the same', () => {
  for (const seed of [5, 77, 1234, 99991]) {
    const tries = [...surpriseTries(seed, 4)];
    const made = tries[tries.length - 1];
    assert.ok(made, `seed ${seed}`);
    assert.ok(tries.slice(0, -1).every((item) => item === null));
    assert.deepEqual(made, generateLevel(seed, 4));
  }
});

test('every surprise island is tidy, starts broken, and the hint brings her home', () => {
  for (let difficulty = 1; difficulty <= 4; difficulty += 1) {
    for (let seed = 1; seed <= 120; seed += 1) {
      const level = generateLevel(seed * 97, difficulty);
      const name = `seed ${seed * 97} difficulty ${difficulty}`;
      assert.ok(level, name);
      assert.deepEqual(layoutIssues(level), [], name);
      assert.equal(routes(createState(level), level), null, `${name} is already solved`);
      assert.ok(routes(stateAfter(level, level.solution), level), name);
      assert.ok(level.solution.length >= 2 && level.solution.length <= 7, name);
      const { w, d, h } = extent(level);
      assert.ok(w <= 5 && d <= 5 && h <= 3, `${name} is ${w}x${d}x${h}`);
      assert.ok(level.pieces.length <= 12, name);
      const map = createHintMap(level);
      map.grow();
      assert.ok(map.complete && map.size <= 4096, `${name} has ${map.size} arrangements`);
      let state = createState(level);
      let taps = 0;
      while (!routes(state, level) && taps < 12) {
        const id = hintTarget(level, state, map);
        assert.ok(tappable(state.pieces.find((piece) => piece.id === id)), `${name}: ${summarize(state)}`);
        state = applyMove(state, id);
        taps += 1;
      }
      assert.ok(routes(state, level), `${name} hints never connected`);
    }
  }
});
