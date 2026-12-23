import assert from 'node:assert/strict';
import test from 'node:test';
import { createHintMap, createLadder, describeNext } from '../src/games/princess-path/hints.js';
import { createHistory, replayMoves } from '../src/games/princess-path/history.js';
import * as F from '../src/games/princess-path/flow.js';
import * as P from '../src/games/princess-path/progress.js';
import { PUZZLES, puzzleById } from '../src/games/princess-path/puzzles.js';
import { act, createState, routes } from '../src/games/princess-path/rules.js';
import { line } from '../src/games/princess-path/story.js';

test('hints: the next token always lowers the distance by one, to every puzzle', () => {
  for (const p of PUZZLES) {
    const map = createHintMap(p, p.needs).finishNow();
    let s = createState(p, p.needs);
    const d0 = map.distance(s);
    assert.ok(d0 > 0, p.id);
    assert.equal(d0, p.solution.length, `${p.id} distance equals the shortest solution`);
    for (let i = d0; i > 0; i -= 1) {
      assert.equal(map.distance(s), i, p.id);
      const t = map.next(s);
      s = act(s, t);
    }
    assert.ok(routes(s, p), `${p.id} reaches home by following hints`);
    assert.equal(map.next(s), null);
  }
});

test('hints: a sample of scrambled arrangements still finds the way', () => {
  const p = puzzleById('c3k');
  const map = createHintMap(p, p.needs).finishNow();
  let s = createState(p, p.needs);
  for (const t of ['a', 'b', 'b', 'c']) s = act(s, t);
  const d = map.distance(s);
  assert.ok(d >= 0);
  const n = act(s, map.next(s));
  assert.equal(map.distance(n), d - 1);
});

test('hints: the world turn that uncovers a hidden lever is named', () => {
  const p = puzzleById('c4k');
  const map = createHintMap(p, p.needs).finishNow();
  const s = createState(p, p.needs);
  const info = describeNext(p, s, map.next(s), map);
  assert.ok(info);
  assert.ok(['world', 'piece', 'lever'].includes(info.kind));
});

test('the ladder climbs look, step, show, and resets after her own move', () => {
  const l = createLadder();
  assert.equal(l.press().rung, 1);
  assert.equal(l.press().rung, 2);
  const third = l.press();
  assert.deepEqual(third, { rung: 3, first: true });
  assert.equal(l.press().first, false);
  l.reset();
  assert.equal(l.press().rung, 1);
});

test('undo and replay: a gesture is one step, a reload restores it', () => {
  const p = puzzleById('c1b');
  const h = createHistory(p, []);
  assert.equal(h.canUndo, false);
  h.push(['a']);
  h.push(['b', 'b']);
  assert.equal(h.moves.length, 2);
  const before = JSON.stringify(h.state);
  h.undo();
  assert.equal(h.moves.length, 1);
  assert.notEqual(JSON.stringify(h.state), before);
  const again = replayMoves(p, [], [['a'], ['b', 'b']]);
  assert.equal(JSON.stringify(again.state), before);
  assert.equal(replayMoves(p, [], [['a'], ['zz'], ['b']]).moves.length, 1, 'a move that does not apply ends the replay');
  assert.equal(h.push(['nope']), null);
});

test('flow: Begin plays the prologue once; Continue never starts a chapter by itself', () => {
  const s = P.defaultSave();
  assert.deepEqual(F.begin(s), { scene: 'prologue' });
  s.story.prologue = true;
  assert.deepEqual(F.begin(s), { scene: 'card', chapter: 1 });
  assert.deepEqual(F.nextAfterSolved(s, 'c1a').go, { scene: 'puzzle', id: 'c1b' });
  assert.deepEqual(F.nextAfterSolved(s, 'c1b').go, { scene: 'crossing', chapter: 1 });
  assert.equal(F.nextAfterSolved(s, 'c1a').label, 'Next island');
  assert.equal(F.nextAfterSolved(s, 'c1b').label, 'Next');
  assert.deepEqual(F.nextAfterSolved(s, 'c1k').go, { scene: 'rest', chapter: 1, lit: true });
  assert.deepEqual(F.restNext(1), { scene: 'card', chapter: 2 });
  assert.equal(F.restButtons(5)[1].label, 'Visit a chapter');
  assert.equal(F.restButtons(2).length, 3);
});

test('flow: Help goes to the help puzzle, Walk on to the gap, then back and on', () => {
  const s = P.defaultSave();
  s.story.prologue = true;
  assert.deepEqual(F.afterCrossing(1, 'help'), { scene: 'puzzle', id: 'c1h' });
  assert.deepEqual(F.afterCrossing(1, 'walkon'), { scene: 'puzzle', id: 'c1k' });
  assert.equal(F.giftMissing(s, 'c1k'), true);
  assert.equal(F.giftMissing(s, 'c1a'), false);
  assert.deepEqual(F.backToFriend(1), { scene: 'puzzle', id: 'c1h', mend: true });
  s.crossing[1] = 'walkon';
  s.puzzles.c1h = 1;
  assert.equal(F.giftMissing(s, 'c1k'), false);
  assert.equal(F.nextAfterSolved(s, 'c1h').label, 'Back to the beacon');
  s.crossing[1] = 'help';
  assert.equal(F.nextAfterSolved(s, 'c1h').label, 'Next island');
  assert.deepEqual(F.nextAfterSolved(s, 'c1a', { replay: true }).go, { scene: 'kingdom', from: { scene: 'rest', chapter: 1 } });
});

test('flow: the pause is offered once, at the third rest of a sitting', () => {
  const sit = F.createSitting();
  assert.equal(sit.rested(), false);
  assert.equal(sit.rested(), false);
  assert.equal(sit.rested(), true);
  assert.equal(sit.rested(), false);
  assert.equal(sit.rested(), false);
});

test('flow: Continue goes to the saved place, or to the card of the chapter she is in', () => {
  const s = P.defaultSave();
  assert.deepEqual(F.resumeTarget(s), { scene: 'prologue' });
  s.story.prologue = true;
  s.puzzles = { c1a: 1, c1b: 1 };
  assert.deepEqual(F.resumeTarget(s), { scene: 'card', chapter: 1 });
  s.resume = { scene: 'puzzle', id: 'c1h', moves: [['p']] };
  assert.deepEqual(F.resumeTarget(s), s.resume);
  assert.match(F.continueLabel(s), /Chapter 1, Coral Harbour/);
});

test('every line the flow refers to exists', () => {
  for (const id of ['go.open', 'hint.glow', 'hint.piece', 'hint.lever', 'hint.raft', 'hint.world', 'hint.hidden', 'hint.show', 'pause.1', 'newgame.ask', 'walkon', 'kingdom.open', 'kingdom.waiting', 'free.open', 'free.walk', 'free.saved', 'rest1', 'rest5', 'fin.1', 'fin.2', 'fin.3']) assert.ok(line(id), id);
  for (const p of PUZZLES) {
    const l = F.puzzleLines(p.id);
    assert.ok(l.intro.some((id) => line(id)), `${p.id} has an intro`);
    assert.ok(l.done.some((id) => line(id)), `${p.id} has a done line`);
  }
});

test('the Show me rung chains: after the ghost hand moves for her, the next press is the next hand, not the first look', () => {
  const l = createLadder();
  assert.equal(l.press().rung, 1); assert.equal(l.press().rung, 2); assert.equal(l.press().rung, 3);
  l.hold(2); // what the ghost hand does after its move
  assert.equal(l.press().rung, 3);
  l.reset(); // a move of her own starts the ladder again
  assert.equal(l.press().rung, 1);
});

test('the gap button goes to any friend still missing, not only when exactly one is', () => {
  const save = P.defaultSave();
  const c5k = puzzleById('c5k');
  assert.equal(F.missingFriend(save, c5k).n, 1); // Hugh is the first gift not held
  for (const id of ['c1h', 'c2h', 'c3h', 'c4h']) save.puzzles[id] = 1;
  assert.equal(F.missingFriend(save, c5k).n, 5); // only Bella left: the case a one-gift rule would have missed on the finale
  save.puzzles.c5h = 1;
  assert.equal(F.missingFriend(save, c5k), null);
  assert.equal(F.missingFriend(P.defaultSave(), puzzleById('c1a')), null);
});

test('flow: a friend mended from a gap at another beacon leads back to that beacon, and the save keeps the way back', () => {
  const s = P.defaultSave();
  s.crossing[1] = 'walkon'; s.puzzles.c1k = 1;
  assert.deepEqual(F.backToFriend(1, 'c5k'), { scene: 'puzzle', id: 'c1h', mend: true, back: 'c5k' });
  const nx = F.nextAfterSolved(s, 'c1h', { back: 'c5k' });
  assert.equal(nx.label, 'Back to the beacon');
  assert.deepEqual(nx.go, { scene: 'puzzle', id: 'c5k' });
  assert.equal(F.nextAfterSolved(s, 'c1h').label, 'Back to the kingdom');
  const r = P.sanitize({ v: 2, resume: { scene: 'puzzle', id: 'c1h', moves: [], back: 'c5k' } }).resume;
  assert.equal(r.back, 'c5k');
  assert.equal(P.sanitize({ v: 2, resume: { scene: 'puzzle', id: 'c1h', moves: [], back: 'zz' } }).resume.back, undefined);
});
