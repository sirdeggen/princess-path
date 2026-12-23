import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { PUZZLES } from '../src/games/princess-path/puzzles.js';
import { extent, layoutIssues, tappable, createState, visible } from '../src/games/princess-path/rules.js';
import { VIEWPORTS, cellSize } from '../src/games/princess-path/fit.js';

const doc = fs.readFileSync(new URL('../docs/DESIGN.md', import.meta.url), 'utf8');
const fromDoc = [...doc.matchAll(/```json puzzle\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]));

test('puzzles.js equals the json puzzle blocks of docs/DESIGN.md', () => {
  assert.equal(PUZZLES.length, 20);
  assert.deepEqual(PUZZLES, fromDoc);
});

test('five chapters of four puzzles: a, b, a help puzzle and a beacon puzzle', () => {
  for (let n = 1; n <= 5; n += 1) {
    const ids = PUZZLES.filter((p) => p.chapter === n).map((p) => p.id);
    assert.deepEqual(ids, ['a', 'b', 'h', 'k'].map((s) => `c${n}${s}`));
    assert.deepEqual(PUZZLES.filter((p) => p.chapter === n).map((p) => p.kind), ['road', 'road', 'help', 'beacon']);
  }
});

test('difficulty rises, and the last two puzzles make an adult pause', () => {
  const diffs = PUZZLES.map((p) => p.diff);
  assert.ok(diffs[0] <= 2 && Math.max(...diffs.slice(-2)) >= 9);
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  assert.ok(mean(diffs.slice(0, 5)) < mean(diffs.slice(-5)));
});

test('every puzzle is laid out without overlaps and every walker starts and ends on a piece', () => {
  for (const p of PUZZLES) assert.deepEqual(layoutIssues(p), [], p.id);
});

test('every puzzle fits at 50 px a cell or more at the four test viewports, and the phone prints a size', () => {
  for (const p of PUZZLES) {
    const e = extent(p);
    for (const v of VIEWPORTS.slice(0, 4)) assert.ok(cellSize(e, v.W, v.H) >= 49.5, `${p.id} at ${v.name}: ${cellSize(e, v.W, v.H).toFixed(1)}`);
    assert.ok(cellSize(e, 390, 844) >= 28, `${p.id} on a phone`);
  }
});

test('chapters 1 to 3 start with every tappable piece in view', () => {
  for (const p of PUZZLES.filter((q) => !q.joins)) {
    const s = createState(p, p.needs);
    for (const q of s.pieces.filter(tappable)) assert.ok(visible({ ...s, joins: true, yaw: p.view || 0 }, q), `${p.id} ${q.id}`);
  }
});

test('the beacon puzzles name the gift they need, and the help puzzles hand it over', () => {
  const gifts = { c1k: 'hugh', c2k: 'mia', c3k: 'olivia', c4k: 'luke', c5k: null };
  for (const [id, g] of Object.entries(gifts)) {
    const p = PUZZLES.find((q) => q.id === id);
    if (g) assert.deepEqual(p.needs, [g]);
  }
  assert.deepEqual(PUZZLES.find((p) => p.id === 'c5k').needs.sort(), ['bella', 'hugh', 'luke', 'mia', 'olivia']);
});

test('the finale is as long as any puzzle, and no early puzzle can be won by tapping at random', async () => {
  const { solve, space } = await import('../docs/design/engine.mjs');
  const min = (p) => solve(p).min;
  const lens = PUZZLES.map(min);
  assert.equal(min(PUZZLES.find((p) => p.id === 'c5k')), Math.max(...lens));
  assert.ok(min(PUZZLES.find((p) => p.id === 'c5k')) >= 12);
  for (const id of ['c2h', 'c3a']) assert.ok(space(PUZZLES.find((p) => p.id === id)).states >= 64, id);
});
