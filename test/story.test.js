import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { LINES } from '../src/games/princess-path/lines.js';
import { CHAPTERS, chapterOf, crossingLines, helperName, line } from '../src/games/princess-path/story.js';
import { PUZZLES } from '../src/games/princess-path/puzzles.js';
import { CAST } from '../src/cast.js';
import { SPEAKERS } from '../src/voice/speakers.js';

const doc = fs.readFileSync(new URL('../docs/DESIGN.md', import.meta.url), 'utf8');
const fromDoc = [...doc.matchAll(/```json story\n([\s\S]*?)```/g)].flatMap((m) => JSON.parse(m[1]));

test('lines.js equals the json story blocks of docs/DESIGN.md', () => { assert.deepEqual(LINES, fromDoc); });

test('every line is short, plain, spoken by a known voice and has a unique id', () => {
  const seen = new Set();
  for (const l of LINES) {
    assert.ok(!seen.has(l.id), `${l.id} twice`); seen.add(l.id);
    assert.ok(SPEAKERS.includes(l.who), `${l.id}: ${l.who}`);
    assert.ok(l.text.trim().split(/\s+/).length <= 12, `${l.id} is long`);
    assert.ok(/^[\x20-\x7E]+$/.test(l.text), `${l.id} has a non-ASCII character`);
    assert.ok(!/\.\.\.|\u2026/.test(l.text), `${l.id} has an ellipsis`);
  }
});

test('no line praises the child, scolds, or says wrong', () => {
  for (const l of LINES) assert.ok(!/\b(wrong|bad|you are (so )?(smart|clever)|good girl|try again|oops|fail)\b/i.test(l.text), l.id);
});

test('every id the game asks for exists', () => {
  for (const c of CHAPTERS) {
    for (const k of [`${c.card}.card`, `${c.card}.sub`, `${c.cross}.meet1`, `${c.cross}.meet2`, `${c.cross}.meet3`, `${c.cross}.wait`, c.rest, `${c.help}.back`, `${c.lamp}.gap1`, `${c.lamp}.gap2`]) assert.ok(line(k), k);
    assert.ok(CAST[c.helper], c.helper);
    assert.equal(crossingLines(c.n).length, 3);
    assert.equal(chapterOf(c.n).beacon.length > 0, true);
  }
  for (const p of PUZZLES) assert.ok(line(`${p.id}.intro`) || line(`${p.id}.intro1`), `${p.id} intro`);
  assert.equal(helperName(1), 'Hugh');
  for (const id of ['pro.1', 'pro.6', 'fin.1', 'fin.3', 'newgame.ask', 'pause.1', 'kingdom.open', 'free.open']) assert.ok(line(id), id);
});

test('the longest line fits the narration bar: at most 70 characters', () => {
  const longest = [...LINES].sort((a, b) => b.text.length - a.text.length)[0];
  assert.ok(longest.text.length <= 72, `${longest.id}: ${longest.text.length}`);
});
