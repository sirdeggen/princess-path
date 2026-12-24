// Every control of the title, of free play and of a puzzle screen is whole, big enough, clear of the others and clear of
// the words at every window shape (the ten of docs/DESIGN.md), with and without a notch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES, NO_SAFE, shapeOf, minTarget, corners, titleLayout, banner, freeLayout, freeControls, hudRects, overlaps, inside, rect } from '../src/games/princess-path/shape.js';

const NOTCH = { t: 24, r: 44, b: 21, l: 44 };
const SAFES = [NO_SAFE, NOTCH];
// a notch cuts the sides of a window only on a phone on its side (the ones 800 px wide or more), never the sides of a tall one
const safeFor = (W, H, S) => (W > H && H < 520 ? { t: 0, b: S.b, r: W >= 800 ? S.r : 0, l: W >= 800 ? S.l : 0 } : W > H ? S : { ...S, r: 0, l: 0 });
const name = (W, H, S) => `${W}x${H}${S.t ? ' with a notch' : ''}`;

test('the ten window shapes fall into four layouts', () => {
  const want = { '1024x768': 'land', '768x1024': 'port', '1180x820': 'land', '1440x900': 'land', '1920x1080': 'land', '2560x1080': 'land', '600x1400': 'phone', '390x844': 'phone', '844x390': 'side', '667x375': 'side' };
  for (const [W, H] of SHAPES) assert.equal(shapeOf(W, H), want[`${W}x${H}`], `${W}x${H}`);
  assert.equal(shapeOf(932, 430), 'side');
  assert.equal(shapeOf(568, 320), 'side');
  assert.equal(minTarget(844, 390), 56);
  assert.equal(minTarget(1024, 768), 60);
});

function check(list, W, H, S, label) {
  const min = minTarget(W, H);
  for (const [n, r] of list) {
    assert.ok(r, `${label}: ${n} is missing`);
    assert.ok(inside(r, W, H, S), `${label}: ${n} leaves the window ${JSON.stringify(r)}`);
    assert.ok(Math.min(r.w, r.h) >= min, `${label}: ${n} is too small (${r.w}x${r.h})`);
  }
  for (let i = 0; i < list.length; i += 1) for (let j = i + 1; j < list.length; j += 1) assert.ok(!overlaps(list[i][1], list[j][1], 1), `${label}: ${list[i][0]} covers ${list[j][0]}`);
}

test('the corner buttons are whole and apart at every shape', () => {
  for (const S0 of SAFES) for (const [W, H] of SHAPES) {
    const S = safeFor(W, H, S0); const c = corners(W, H, S, { kingdom: true, skip: true });
    check(Object.entries(c), W, H, S, name(W, H, S0));
  }
});

test('the title: every button and the name are whole, big enough and clear of each other and of the corner buttons', () => {
  for (const S0 of SAFES) for (const [W, H] of SHAPES) for (const save of [false, true]) {
    const S = safeFor(W, H, S0); const label = `${name(W, H, S0)} ${save ? 'with a save' : 'new'}`;
    const T = titleLayout(W, H, S, { save }); const c = corners(W, H, S, { kingdom: save });
    const list = [['main', T.main], ...T.second.map((b) => [b.id, b]), ['grown', T.grown], ...Object.entries(c)];
    check(list, W, H, S, label);
    assert.equal(T.second.length, save ? 2 : 1);
    if (T.banner) {
      const b = T.banner;
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H, `${label}: the name leaves the window ${JSON.stringify(b)}`);
      for (const [n, r] of list) assert.ok(!overlaps(b, r, 1), `${label}: ${n} covers the name`);
    } else assert.ok(shapeOf(W, H) === 'port' || shapeOf(W, H) === 'phone', `${label}: no name`);
  }
});

test('the title keeps the 1024 by 768 and 768 by 1024 places it always had', () => {
  const a = titleLayout(1024, 768, NO_SAFE, { save: true });
  assert.deepEqual([a.main.x, a.main.y, a.main.w, a.main.h].map(Math.round), [159, 650, 300, 100]);
  assert.deepEqual([a.grown.x, a.grown.y, a.grown.w, a.grown.h], [854, 686, 152, 64]);
  const b = banner(1024, 768); assert.deepEqual([Math.round(b.x), Math.round(b.y), Math.round(b.w)], [289, 54, 568]);
  const p = titleLayout(768, 1024, NO_SAFE, { save: true });
  assert.deepEqual([p.main.x, p.main.y, p.main.w, p.main.h], [450, 806, 300, 100]);
  assert.deepEqual([p.second[0].x, p.second[0].y, p.second[1].x], [430, 922, 598]);
});

test('free play: every control is whole, big enough and apart, at every shape and with every number of stones', () => {
  for (const S0 of SAFES) for (const [W, H] of SHAPES) for (const n of [8, 10, 14]) for (const joins of [false, true]) {
    const S = safeFor(W, H, S0); const label = `${name(W, H, S0)} ${n} stones${joins ? ' and joins' : ''}`;
    const first = freeLayout(W, H, S, { n, joins });
    const seen = new Set();
    for (let page = 0; page < first.pages; page += 1) {
      const { L, list } = freeControls(W, H, S, { n, joins, page });
      check(list, W, H, S, `${label} page ${page}`);
      for (const t of L.tools) seen.add(t.index);
      // the Let her walk button and the brief line of the narration bar are clear of every control
      assert.ok(inside(L.walk, W, H, S), `${label}: Let her walk leaves the window`);
      for (const [nm, r] of list) { assert.ok(!overlaps(L.walk, r, 1), `${label}: Let her walk covers ${nm}`); assert.ok(!overlaps(L.narr, r, 1), `${label}: the narration bar covers ${nm}`); }
      assert.ok(!overlaps(L.walk, L.narr, 1), `${label}: Let her walk meets the narration bar`);
      // the table is a real area, and no control is on it
      const A = L.area; assert.ok(A.x1 - A.x0 > 300 && A.y1 - A.y0 > 150, `${label}: the table is too small ${JSON.stringify(A)}`);
      const table = rect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
      for (const [nm, r] of list) assert.ok(!overlaps(table, r, 4), `${label}: ${nm} lies on the table`);
      if (L.more) assert.ok(first.pages > 1);
    }
    assert.equal(seen.size, n, `${label}: only ${seen.size} of ${n} stones can be reached`);
    assert.ok(first.pages === 1 || first.pages * (first.tools.length) >= n, `${label}: pages`);
  }
});

test('free play: a phone on its side shows seven stones and More, then the rest, and the table is still big', () => {
  const a = freeLayout(667, 375, NO_SAFE, { n: 14 }); assert.equal(a.pages, 2); assert.equal(a.tools.length, 7); assert.ok(a.more);
  assert.ok(a.area.x1 - a.area.x0 >= 340);
  const b = freeLayout(667, 375, NO_SAFE, { n: 8 }); assert.equal(b.pages, 1); assert.equal(b.more, null);
});

test('a puzzle screen: Home, Kingdom, Sound, Turn, Undo, Hint, the narration bar and Go on never meet', () => {
  for (const S0 of SAFES) for (const [W, H] of SHAPES) for (const narrH of [88, 110, 140]) {
    const S = safeFor(W, H, S0); const label = `${name(W, H, S0)} bar ${narrH}`;
    const R = hudRects(W, H, S, { narrH });
    const buttons = Object.entries(R).filter(([n]) => n !== 'narr');
    check(buttons, W, H, S, label);
    assert.ok(inside(R.narr, W, H, S), `${label}: the narration bar leaves the window`);
    for (const [n, r] of buttons) if (n !== 'act') assert.ok(!overlaps(R.narr, r, 1), `${label}: the narration bar covers ${n}`);
    assert.ok(!overlaps(R.act, R.narr, 0), `${label}: Go on meets the narration bar`);
  }
});

test('the 1024 by 768 landscape puzzle screen keeps its places', () => {
  const R = hudRects(1024, 768, NO_SAFE, { narrH: 88 });
  assert.deepEqual([R.narr.x, R.narr.y, R.narr.w], [235, 662, 554]);
  assert.deepEqual([R.act.x, R.act.y], [402, 544]);
});
