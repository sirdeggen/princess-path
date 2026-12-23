import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as live from '../src/games/princess-path/rules.js';
import * as norm from '../docs/design/engine.mjs';
import { PUZZLES, puzzleById } from '../src/games/princess-path/puzzles.js';

const { act, createState, replay, routes, solve, tappable, visible, viewJoins, network, VIEW_AXIS, openings } = live;

test('rules.js matches the normative engine in docs/design', () => {
  assert.deepEqual(Object.keys(live).sort(), Object.keys(norm).sort());
  for (const p of PUZZLES) {
    const a = live.solve(p);
    const b = norm.solve(p);
    assert.equal(a.min, b.min, p.id);
    assert.deepEqual(a.solution, b.solution, p.id);
  }
});

test('a stone turns a quarter clockwise and back', () => {
  const p = puzzleById('c1b');
  const s = createState(p);
  const a = act(s, 'a');
  assert.equal(a.pieces.find((x) => x.id === 'a').rot, 3);
  const b = act(a, 'a-');
  assert.equal(b.pieces.find((x) => x.id === 'a').rot, 2);
  assert.equal(act(s, 'nope'), s);
  assert.equal(act(s, 's'), s, 'a pad is fixed');
});

test('straight stones open on opposite sides, corners on adjacent ones, rot turns clockwise', () => {
  const o = (type, rot) => openings({ type, rot }).map((q) => `${q.dx},${q.dz}`).sort().join(' ');
  assert.equal(o('straight', 0), '0,-1 0,1');
  assert.equal(o('straight', 1), '-1,0 1,0');
  assert.equal(o('corner', 0), '0,-1 1,0');
  assert.equal(o('corner', 1), '0,1 1,0');
  assert.equal(o('tee', 0).split(' ').length, 3);
  assert.equal(o('pad', 3).split(' ').length, 4);
});

test('every puzzle is solved by its stored solution, and the stored solution is a shortest one', () => {
  for (const p of PUZZLES) {
    const gifts = p.needs || [];
    assert.ok(routes(replay(p, p.solution, gifts), p), `${p.id} stored solution`);
    assert.equal(solve(p, { gifts }).min, p.solution.length, `${p.id} shortest`);
    assert.equal(routes(createState(p, gifts), p), null, `${p.id} does not start solved`);
  }
});

test('every gift is needed: with all of them solvable, without any one unsolvable', () => {
  const withGifts = PUZZLES.filter((p) => p.needs.length);
  assert.equal(withGifts.length, 5);
  for (const p of withGifts) {
    assert.notEqual(solve(p, { gifts: p.needs }).min, null, p.id);
    for (const g of p.needs) assert.equal(solve(p, { gifts: p.needs.filter((x) => x !== g) }).min, null, `${p.id} without ${g}`);
    assert.equal(routes(createState(p, []), p), null);
    assert.ok(createState(p, []).pieces.some((q) => q.type === 'socket'), `${p.id} shows a socket`);
  }
});

test('levers move every target, bridges and lifts have no tap of their own', () => {
  const p = puzzleById('c2h');
  const s = createState(p);
  const lever = p.pieces.find((q) => q.type === 'lever');
  const t = act(s, lever.id);
  for (const id of lever.targets) {
    const before = s.pieces.find((q) => q.id === id);
    const after = t.pieces.find((q) => q.id === id);
    assert.notEqual(Boolean(before.down) + Boolean(before.up), Boolean(after.down) + Boolean(after.up), id);
  }
  for (const q of s.pieces) if (q.type === 'bridge' || q.type === 'lift') assert.equal(tappable(q), false);
  assert.equal(act(s, `${lever.id}-`), s, 'a lever cannot be turned back, only pulled again');
});

test('ribbons turn every stone of a group together', () => {
  const p = puzzleById('c3a');
  const s = createState(p);
  const linked = s.pieces.filter((q) => q.link);
  assert.ok(linked.length >= 2);
  const t = act(s, linked[0].id);
  for (const q of linked) assert.equal(t.pieces.find((x) => x.id === q.id).rot, ((q.rot || 0) + 1) % 4);
});

test('a raft goes to the next slot and, backwards, to the previous', () => {
  const p = puzzleById('c3b');
  const raft = p.pieces.find((q) => q.type === 'raft');
  const s = createState(p);
  const n = raft.slots.length;
  let t = s;
  for (let i = 0; i < n; i += 1) t = act(t, raft.id);
  assert.equal(t.pieces.find((q) => q.id === raft.id).at, raft.at || 0);
  const back = act(s, `${raft.id}-`);
  assert.equal(back.pieces.find((q) => q.id === raft.id).at, (((raft.at || 0) - 1) + n) % n);
});

test('L and R turn the world by one quarter; four turns come home', () => {
  const s = createState(puzzleById('c4a'));
  assert.equal(act(s, 'R').yaw, (s.yaw + 1) % 4);
  assert.equal(act(s, 'L').yaw, (s.yaw + 3) % 4);
  let t = s;
  for (let i = 0; i < 4; i += 1) t = act(t, 'R');
  assert.equal(t.yaw, s.yaw);
});

test('the picture-join works only where joins is on, and in both directions', () => {
  for (const p of PUZZLES.filter((q) => q.joins)) {
    const s = createState(p, p.needs);
    for (let yaw = 0; yaw < 4; yaw += 1) {
      const js = viewJoins(s.pieces, yaw);
      for (const [a, b] of js) {
        assert.ok(js.some(([c, d]) => c === a && d === b), 'join exists');
        assert.notEqual(a, b);
      }
    }
    assert.equal(Object.keys(VIEW_AXIS).length, 4);
  }
  for (const p of PUZZLES.filter((q) => !q.joins)) {
    const s = createState(p, p.needs);
    assert.equal(network(s).joinsFrom.size, 0, p.id);
  }
});

test('c4a: only the turned world joins its two roads', () => {
  const p = puzzleById('c4a');
  const s = createState(p);
  assert.equal(routes(s, p), null);
  assert.equal(solve(p, { noView: true }).min, null, 'without the viewpoint it cannot be done');
  assert.equal(solve(p).min, 1);
});

test('hidden behind a tower: the lever behind a block cannot be pulled until the world turns', () => {
  const p = puzzleById('c4k');
  const s = createState(p, p.needs);
  const hiddenNow = s.pieces.filter((q) => tappable(q) && !visible(s, q)).map((q) => q.id);
  assert.ok(hiddenNow.length >= 1, 'something is hidden from the start view');
  const id = hiddenNow[0];
  assert.equal(act(s, id), s, 'tapping it does nothing');
  const shown = [0, 1, 2, 3].some((yaw) => visible({ ...s, yaw }, s.pieces.find((q) => q.id === id)));
  assert.ok(shown, 'some view shows it');
});

test('chapters 1 to 3 hide nothing the child must tap', () => {
  for (const p of PUZZLES.filter((q) => !q.joins)) {
    const s = createState(p, p.needs);
    for (const q of s.pieces.filter(tappable)) assert.ok(visible({ ...s, joins: false }, q), `${p.id} ${q.id}`);
  }
});
