import assert from 'node:assert/strict';
import test from 'node:test';
import * as P from '../src/games/princess-path/progress.js';
import { PUZZLE_IDS } from '../src/games/princess-path/puzzles.js';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const ids = (s) => Object.keys(s.puzzles).sort();

test('a fresh save has nothing and is not a Continue', () => {
  const s = P.defaultSave();
  assert.equal(s.v, 2);
  assert.equal(P.hasProgress(s), false);
  assert.deepEqual(P.gifts(s), []);
  assert.deepEqual(P.openChapters(s), [1]);
  assert.equal(P.currentChapter(s), 1);
});

test('a save round-trips through text', () => {
  const s = P.defaultSave();
  s.puzzles = { c1a: 1, c1b: 1 };
  s.crossing = { 1: 'help' };
  s.resume = { scene: 'puzzle', id: 'c1h', moves: [['p'], ['m', 'm'], ['L']] };
  s.settings.sound = 'novoice';
  s.story.prologue = true;
  const back = P.parse(P.serialize(s));
  assert.deepEqual(back, s);
});

test('gifts, beacons, open chapters and pennants are derived, never stored', () => {
  const s = P.defaultSave();
  s.puzzles = { c1a: 1, c1b: 1, c1h: 1, c1k: 1, c2a: 1 };
  s.crossing = { 1: 'help', 2: 'walkon' };
  assert.deepEqual(P.gifts(s), ['hugh']);
  assert.deepEqual(P.beacons(s), [1]);
  assert.deepEqual(P.openChapters(s), [1, 2]);
  assert.deepEqual(P.pennants(s), [2]);
  assert.equal(P.currentChapter(s), 2);
  assert.ok(!('gifts' in s) && !('beacons' in s));
  assert.equal(P.nextPuzzle(s, 2), 'c2b');
});

test('the gate junk and every bad shape give a fresh save and never throw', () => {
  for (const text of ['{"v":99,"x":[1,', '{"v":2,"chapter":"zz","done":7,"progress":null}', '', 'null', '[]', '42', '"x"', '{"v":2', undefined, null, '{"done":"x"}', '{"v":2,"puzzles":5,"resume":7,"settings":"x","free":[]}']) {
    const s = P.parse(text);
    assert.deepEqual(s, P.defaultSave(), String(text));
  }
});

test('unknown puzzle ids, scenes and moves are dropped', () => {
  const s = P.sanitize({ v: 2, puzzles: { c1a: 1, zz: 1, c1b: 2 }, crossing: { 1: 'help', 9: 'help', 2: 'x' }, resume: { scene: 'puzzle', id: 'c1a', moves: [['a'], ['bad id!'], 'x', ['L', 'R']] }, settings: { sound: 'loud' } });
  assert.deepEqual(ids(s), ['c1a']);
  assert.deepEqual(s.crossing, { 1: 'help' });
  assert.deepEqual(s.resume.moves, [['a'], ['L', 'R']]);
  assert.equal(s.settings.sound, 'all');
  assert.equal(P.sanitize({ v: 2, resume: { scene: 'puzzle', id: 'nope' } }).resume, null);
  assert.equal(P.sanitize({ v: 2, resume: { scene: 'card' } }).resume, null);
  assert.equal(P.sanitize({ v: 2, resume: { scene: 'warp', id: 'c1a' } }).resume, null);
  const many = P.sanitize({ v: 2, resume: { scene: 'puzzle', id: 'c1a', moves: Array.from({ length: 500 }, () => ['a']) } });
  assert.equal(many.resume.moves.length, 400);
});

test('migration from the shipped save', () => {
  assert.equal(P.parse('{"unlocked":1,"done":[]}').resume, null);
  assert.equal(P.hasProgress(P.parse('{"unlocked":1,"done":[]}')), false);
  let s = P.parse(JSON.stringify({ unlocked: 15, done: range(1, 14) }));
  assert.deepEqual(ids(s), ['c1a', 'c1b', 'c1h', 'c1k']);
  assert.deepEqual(s.resume, { scene: 'card', chapter: 2 });
  assert.equal(s.story.prologue, false);
  s = P.parse(JSON.stringify({ unlocked: 50, done: range(1, 49) }));
  assert.deepEqual(ids(s), ['c1a', 'c1b', 'c1h', 'c1k', 'c2a', 'c2b', 'c2h', 'c2k', 'c3a', 'c3b', 'c3h', 'c3k', 'c4a', 'c4b'].sort());
  assert.deepEqual(s.resume, { scene: 'card', chapter: 4 });
  s = P.parse(JSON.stringify({ unlocked: 50, done: range(1, 50) }));
  assert.equal(ids(s).length, 16);
  assert.deepEqual(s.resume, { scene: 'card', chapter: 5 });
  s = P.parse(JSON.stringify({ unlocked: 20, done: range(1, 14).concat([15, 16, 17, 18, 19]) }));
  assert.deepEqual(ids(s), ['c1a', 'c1b', 'c1h', 'c1k'], 'five of the next world is not enough');
  s = P.parse(JSON.stringify({ unlocked: 21, done: range(1, 20) }));
  assert.deepEqual(ids(s), ['c1a', 'c1b', 'c1h', 'c1k', 'c2a', 'c2b'].sort());
  assert.ok(P.hasProgress(s));
  for (const id of ids(s)) assert.ok(PUZZLE_IDS.includes(id));
});

test('migration writes nothing: the shipped text is only read', () => {
  const store = new Map([[P.STORAGE_KEY, JSON.stringify({ unlocked: 15, done: range(1, 14) })]]);
  const storage = { getItem: (k) => store.get(k) ?? null, setItem() { throw new Error('should not write'); } };
  const s = P.createStore(storage).load();
  assert.equal(P.beacons(s).length, 1);
});

test('storage that throws on get and set still plays', () => {
  const bad = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  const store = P.createStore(bad);
  const s = store.load();
  assert.deepEqual(s, P.defaultSave());
  s.puzzles.c1a = 1;
  store.write(s);
  assert.equal(store.load().puzzles.c1a, 1, 'the in-memory copy answers');
  assert.equal(store.failed, true);
});

test('New game clears the story and keeps settings and free creations', () => {
  const s = P.defaultSave();
  s.puzzles = { c1a: 1 };
  s.settings.sound = 'silent';
  s.free = { current: 0, slots: [{ name: '', at: 3, joins: false, cells: [['pad', 0, 0, 0, 0]] }] };
  s.resume = { scene: 'card', chapter: 1 };
  s.story.prologue = true;
  const n = P.newGame(s);
  assert.deepEqual(n.puzzles, {});
  assert.equal(n.resume, null);
  assert.equal(n.story.prologue, false);
  assert.equal(n.settings.sound, 'silent');
  assert.equal(n.free.slots.length, 1);
  assert.equal(P.hasProgress(n), false, 'settings and free creations alone are not a Continue');
});

test('free slots are sanitised: bounds, overlap, types, at most eight', () => {
  const slot = (cells) => ({ name: 'x', at: 1, joins: true, cells });
  const s = P.sanitize({ v: 2, free: { current: 9, slots: [slot([['pad', 0, 0, 0, 0], ['pad', 0, 0, 0, 1], ['straight', 9, 0, 0, 0], ['wat', 1, 0, 0, 0], ['straight', 1, 0, 0, 1], ['lift', 2, 0, 0, 0, 1]]), ...Array.from({ length: 12 }, () => slot([]))] } });
  assert.equal(s.free.slots.length, 8);
  assert.equal(s.free.current, 7);
  assert.deepEqual(s.free.slots[0].cells, [['pad', 0, 0, 0, 0], ['straight', 1, 0, 0, 1], ['lift', 2, 0, 0, 0, 1]]);
  assert.equal(s.free.slots[0].name, '');
});
