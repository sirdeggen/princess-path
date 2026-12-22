import assert from 'node:assert/strict';
import test from 'node:test';
import { levels, levelsIn, worldOf, worlds } from '../src/games/princess-path/levels.js';
import {
  applyMove,
  cellKey,
  createHintMap,
  createState,
  extent,
  hintTarget,
  layoutIssues,
  reach,
  rotateXZ,
  route,
  routes,
  slideTo,
  solve,
  startsOf,
  stateAfter,
  summarize,
  tappable,
} from '../src/games/princess-path/path.js';

const byId = (id) => levels.find((level) => level.id === id);
const pieceAt = (level, cell) => level.pieces.find((piece) => (
  piece.type !== 'lever' && piece.x === cell.x && piece.y === cell.y && piece.z === cell.z
));

test('a clockwise quarter-turn swings north to the east', () => {
  assert.deepEqual(rotateXZ(0, -1, 1), { dx: 1, dz: 0 });
  assert.deepEqual(rotateXZ(1, 0, 1), { dx: 0, dz: 1 });
  assert.deepEqual(rotateXZ(0, -1, 4), { dx: 0, dz: -1 });
});

test('there are fifty handcrafted levels with ids 1 to 50', () => {
  assert.equal(levels.length, 50);
  assert.deepEqual(levels.map((level) => level.id), levels.map((_, index) => index + 1));
  assert.equal(levels[0].solution.length, 1);
});

test('the first fourteen islands keep their ids and layouts', () => {
  const layout = (level) => level.pieces.map((piece) => (
    `${piece.id}@${piece.x},${piece.y},${piece.z}r${piece.rot || 0}`
  )).join(' ');
  assert.deepEqual(levels.slice(0, 14).map(layout), [
    'start@0,0,0r0 road@1,0,0r0 goal@2,0,0r0',
    'start@0,0,0r0 turn@1,0,0r1 goal@1,0,1r0',
    'start@0,0,0r0 road@1,0,0r0 turn@2,0,0r1 goal@2,0,1r0',
    'start@0,0,0r0 steps@1,0,0r0 goal@2,1,0r0',
    'start@0,0,0r0 turn@1,0,0r1 steps@1,0,1r1 goal@1,1,2r0',
    'start@0,0,0r0 span@1,0,0r0 goal@2,0,0r0 heart@1,0,-1r0',
    'start@0,0,0r0 road@1,0,0r0 span@2,0,0r0 goal@3,0,0r0 heart@2,0,1r0',
    'start@0,0,0r0 road@1,0,0r0 lift@2,0,0r0 goal@3,1,0r0 heart@2,0,1r0',
    'start@0,0,0r0 steps@1,0,0r0 turn@2,1,0r0 goal@2,1,1r0',
    'start@0,0,0r0 steps@1,0,0r0 land@2,1,0r0 span@3,1,0r0 goal@4,1,0r0 heart@3,1,1r0',
    'start@0,0,0r0 road@1,0,0r0 lift@2,0,0r0 turn@3,1,0r1 goal@3,1,1r0 heart@2,0,-1r0',
    'start@0,0,0r0 road@1,0,0r0 turn@2,0,0r1 lane@2,0,1r1 goal@2,0,2r0',
    'start@0,0,0r0 road@1,0,0r0 steps@2,0,0r0 land@3,1,0r0 turn@4,1,0r1 span@4,1,1r1 goal@4,1,2r0 heart@5,1,1r0',
    'start@0,0,0r0 road@1,0,0r0 lift@2,0,0r0 turn@3,2,0r2 lane@3,2,-1r1 goal@3,2,-2r0 heart@2,0,1r0',
  ]);
});

test('four worlds cover every level exactly once, in order', () => {
  assert.equal(worlds.length, 4);
  let next = 1;
  for (const world of worlds) {
    assert.equal(world.first, next, world.id);
    assert.ok(world.last >= world.first, world.id);
    next = world.last + 1;
    for (const level of levelsIn(world)) assert.equal(worldOf(level.id), world);
  }
  assert.equal(next, levels.length + 1);
  assert.deepEqual(worlds.map((world) => levelsIn(world).length), [14, 12, 12, 12]);
  assert.equal(worldOf(99), null);
});

test('every level is laid out without overlapping pieces', () => {
  for (const level of levels) {
    assert.deepEqual(layoutIssues(level), [], `level ${level.id}`);
    assert.equal(pieceAt(level, level.goal)?.type, 'pad', `level ${level.id} goal is a pad`);
    for (const start of startsOf(level)) {
      assert.equal(pieceAt(level, start)?.type, 'pad', `level ${level.id} start is a pad`);
    }
    for (const id of level.solution) {
      const piece = level.pieces.find((item) => item.id === id);
      assert.ok(tappable(piece) || piece.type === 'bridge', `${level.id} ${id}`);
    }
  }
});

test('every authored solution connects every walker, and every level starts broken', () => {
  for (const level of levels) {
    const start = createState(level);
    assert.equal(routes(start, level), null, `level ${level.id} is already solved`);
    const solved = stateAfter(level, level.solution);
    const walks = routes(solved, level);
    assert.ok(walks, `level ${level.id} does not connect: ${summarize(solved)}`);
    assert.notEqual(summarize(solved), summarize(start));
    startsOf(level).forEach((from, index) => {
      const walked = walks[index];
      assert.deepEqual(walked[0], from);
      assert.deepEqual(walked[walked.length - 1], level.goal);
      for (let i = 1; i < walked.length; i += 1) {
        const a = walked[i - 1];
        const b = walked[i];
        const dx = Math.abs(a.x - b.x);
        const dy = Math.abs(a.y - b.y);
        const dz = Math.abs(a.z - b.z);
        const flat = dy === 0 && dx + dz === 1;
        const stair = dy === 1 && dx + dz === 1;
        const lift = dx === 0 && dz === 0 && dy >= 1;
        const hop = pieceAt(level, a)?.type === 'portal' && pieceAt(level, b)?.type === 'portal';
        assert.ok(flat || stair || lift || hop, `level ${level.id} teleports`);
      }
    });
    assert.deepEqual(route(solved, level), walks[0]);
  }
});

test('the fewest taps (par) is exactly the authored solution', () => {
  for (const level of levels) {
    const par = solve(level);
    assert.ok(par, `level ${level.id} is unsolvable`);
    assert.equal(par.length, level.solution.length, `level ${level.id}: ${par} vs ${level.solution}`);
  }
});

test('new islands keep pieces big enough to tap', () => {
  for (const level of levels.filter((item) => item.id > 14)) {
    const { w, d, h } = extent(level);
    assert.ok(w <= 5 && d <= 5 && h <= 3, `level ${level.id} is ${w}x${d}x${h}`);
    assert.ok(level.pieces.length <= 12, `level ${level.id} has ${level.pieces.length} pieces`);
    assert.ok(level.solution.length >= 2 && level.solution.length <= 7, `level ${level.id} par`);
  }
});

test('each new world teaches its own trick', () => {
  const has = (world, check) => levelsIn(worlds[world]).filter((level) => level.pieces.some(check)).length;
  assert.ok(has(1, (piece) => piece.type === 'tee') >= 6);
  assert.ok(has(1, (piece) => piece.link) >= 6);
  assert.ok(has(2, (piece) => piece.type === 'slider') >= 6);
  assert.ok(has(2, (piece) => piece.type === 'portal') >= 6);
  const pairs = levelsIn(worlds[3]).filter((level) => startsOf(level).length === 2).length;
  assert.ok(pairs >= 6);
  assert.ok(levelsIn(worlds[3]).filter((level) => extent(level).h === 3).length >= 4);
});

test('two friends meet once and then walk the rest of the way together', () => {
  for (const level of levels.filter((item) => startsOf(item).length > 1)) {
    const [a, b] = routes(stateAfter(level, level.solution), level).map((walk) => walk.map(cellKey));
    const shared = a.filter((key) => b.includes(key));
    assert.ok(shared.length >= 1 && shared.length <= 3, `level ${level.id}`);
    assert.deepEqual(a.slice(-shared.length), shared, `level ${level.id}`);
    assert.deepEqual(b.slice(-shared.length), shared, `level ${level.id}`);
    assert.notEqual(level.goalKind, 'friend', `level ${level.id} already has a friend walking`);
  }
});

test('the hint sparkle leads every level home in par taps, only at things you can tap', () => {
  for (const level of levels) {
    let state = createState(level);
    let taps = 0;
    while (!routes(state, level) && taps < 24) {
      const id = hintTarget(level, state);
      assert.ok(id, `level ${level.id} hint gave up: ${summarize(state)}`);
      assert.ok(tappable(state.pieces.find((piece) => piece.id === id)), `level ${level.id} hint at ${id}`);
      const before = summarize(state);
      state = applyMove(state, id);
      assert.notEqual(summarize(state), before, `level ${level.id} hint ${id} did nothing`);
      taps += 1;
    }
    assert.ok(routes(state, level), `level ${level.id} hints never connected`);
    assert.equal(taps, level.solution.length, `level ${level.id}`);
    assert.equal(hintTarget(level, state), null);
  }
});

function everyState(level) {
  const start = createState(level);
  const seen = new Map([[summarize(start), start]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head += 1) {
    for (const piece of level.pieces) {
      const after = applyMove(queue[head], piece.id);
      if (after === queue[head] || seen.has(summarize(after))) continue;
      seen.set(summarize(after), after);
      queue.push(after);
    }
  }
  return queue;
}

test('every island fits the hint map, so a hint is always one quick lookup', () => {
  for (const level of levels) {
    const map = createHintMap(level);
    assert.equal(map.grow(), true);
    assert.ok(map.complete, `level ${level.id} overflowed`);
    assert.ok(map.size <= 4096, `level ${level.id} has ${map.size} arrangements`);
    assert.equal(map.size, everyState(level).length, `level ${level.id}`);
  }
});

test('the hint map answers exactly like a fresh search, from any mix-up', () => {
  for (const level of levels) {
    const map = createHintMap(level);
    const states = everyState(level);
    const step = Math.max(1, Math.floor(states.length / 60));
    for (let i = 0; i < states.length; i += step) {
      const state = states[i];
      const best = solve(level, state);
      const id = hintTarget(level, state, map);
      if (!best.length) {
        assert.equal(id, null, `level ${level.id}`);
        continue;
      }
      assert.equal(id, best[0], `level ${level.id}: ${summarize(state)}`);
      assert.ok(tappable(state.pieces.find((piece) => piece.id === id)), `level ${level.id} hint at ${id}`);
    }
  }
});

test('a hint map that gives up still hints the shortest way', () => {
  const level = byId(26);
  const tiny = createHintMap(level, 1);
  let state = stateAfter(level, ['top', 'a', 'fork']);
  let taps = 0;
  while (!routes(state, level) && taps < 20) {
    const id = hintTarget(level, state, tiny);
    assert.equal(id, solve(level, state)[0]);
    state = applyMove(state, id);
    taps += 1;
  }
  assert.ok(routes(state, level));
  assert.equal(tiny.complete, false);
});

test('tapping an empty cloud spot glides the cloud straight there', () => {
  const level = byId(29);
  const state = createState(level);
  const moved = slideTo(state, 'two', 2);
  assert.equal(moved.pieces.find((piece) => piece.id === 'two').at, 2);
  assert.equal(summarize(moved), summarize(stateAfter(level, ['two', 'two'])));
  assert.equal(slideTo(state, 'two', 0), state);
  assert.equal(slideTo(state, 'two', 9), state);
  assert.equal(slideTo(state, 'isle', 1), state);
});

test('the hint never undoes a straight that is already right', () => {
  const level = byId(12);
  let state = createState(level);
  for (let i = 0; i < 3; i += 1) state = applyMove(state, 'road');
  assert.equal(hintTarget(level, state), 'turn');
});

test('the hint follows a mixed-up island back home', () => {
  const level = byId(26);
  let state = createState(level);
  for (const id of ['top', 'top', 'a', 'steps', 'fork']) state = applyMove(state, id);
  let taps = 0;
  while (!routes(state, level) && taps < 30) {
    state = applyMove(state, hintTarget(level, state));
    taps += 1;
  }
  assert.ok(routes(state, level));
  assert.ok(taps <= 12, `${taps} taps`);
});

test('the stairs only join a piece that opens back toward them', () => {
  const level = byId(9);
  assert.equal(route(stateAfter(level, ['steps', 'turn']), level), null);
  assert.ok(route(stateAfter(level, ['steps', 'turn', 'turn']), level));
});

test('a drawn-up bridge waits for its heart, and the hint points at the heart', () => {
  const level = byId(6);
  const state = createState(level);
  assert.equal(applyMove(state, 'span'), state);
  assert.equal(tappable(state.pieces.find((piece) => piece.id === 'span')), false);
  assert.equal(hintTarget(level, state), 'heart');
  const raised = applyMove(state, 'heart');
  assert.equal(tappable(raised.pieces.find((piece) => piece.id === 'span')), true);
});

test('twin gems turn together, clouds glide and mirrors join', () => {
  const twins = byId(17);
  const after = applyMove(createState(twins), 'b');
  assert.deepEqual(after.pieces.filter((piece) => piece.link).map((piece) => piece.rot), [1, 1]);
  const glide = byId(27);
  let state = createState(glide);
  state = applyMove(state, 'puff');
  assert.equal(state.pieces.find((piece) => piece.id === 'puff').at, 1);
  state = applyMove(state, 'puff');
  assert.equal(state.pieces.find((piece) => piece.id === 'puff').at, 0);
  const mirrors = byId(32);
  const walk = route(stateAfter(mirrors, mirrors.solution), mirrors);
  assert.ok(walk.some((cell) => cellKey(cell) === '2,0,0') && walk.some((cell) => cellKey(cell) === '0,0,2'));
});

test('the road glows further as it gets fixed', () => {
  const level = byId(12);
  const before = reach(createState(level), level).size;
  const mid = reach(stateAfter(level, ['road']), level).size;
  assert.ok(mid > before, `${before} -> ${mid}`);
  const keys = [...reach(createState(level), level)];
  assert.equal(keys[0], cellKey(level.start));
});

test('a wrong turn on the first island keeps the road broken', () => {
  const level = levels[0];
  let state = stateAfter(level, level.solution);
  state = applyMove(state, 'road');
  assert.equal(route(state, level), null);
});
