// Save v2: one JSON string under STORAGE_KEY. Everything derived (gifts, beacons, open chapters, pennants) is
// computed here and never stored. Reading never throws: anything unrecognised gives a fresh default save.
import { PUZZLE_IDS } from './puzzles.js';
import { CHAPTERS } from './story.js';
import { sanitizeSlots } from './free.js';

export const STORAGE_KEY = 'sparkle-games:princess-path';
export const VERSION = 2;
export const SCENES = ['title', 'prologue', 'card', 'puzzle', 'crossing', 'rest', 'kingdom', 'free'];
export const SOUNDS = ['all', 'novoice', 'silent'];
const MOVE = /^[A-Za-z0-9]+-?$|^[LR]$/;

export function defaultSave() {
  return { v: VERSION, story: { prologue: false, finale: false }, puzzles: {}, crossing: {}, resume: null, settings: { sound: 'all' }, free: { current: 0, slots: [] } };
}

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);

function cleanMoves(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const g of raw.slice(0, 400)) {
    if (!Array.isArray(g) || !g.length || g.length > 12) continue;
    if (g.every((t) => typeof t === 'string' && MOVE.test(t))) out.push([...g]);
  }
  return out;
}

function cleanResume(raw) {
  if (!isObj(raw) || !SCENES.includes(raw.scene)) return null;
  const r = { scene: raw.scene };
  if (typeof raw.id === 'string' && PUZZLE_IDS.includes(raw.id)) r.id = raw.id;
  if (Number.isInteger(raw.chapter) && raw.chapter >= 1 && raw.chapter <= 5) r.chapter = raw.chapter;
  if (raw.scene === 'puzzle' && !r.id) return null;
  if ((raw.scene === 'card' || raw.scene === 'crossing' || raw.scene === 'rest') && !r.chapter) return null;
  if (raw.scene === 'puzzle') { r.moves = cleanMoves(raw.moves); if (typeof raw.back === 'string' && PUZZLE_IDS.includes(raw.back) && raw.back !== r.id) r.back = raw.back; }
  return r;
}

/** Build a clean v2 save from whatever was in storage. */
export function sanitize(raw) {
  const s = defaultSave();
  if (!isObj(raw) || raw.v !== VERSION) return s;
  if (isObj(raw.story)) { s.story.prologue = raw.story.prologue === true; s.story.finale = raw.story.finale === true; }
  if (isObj(raw.puzzles)) for (const id of PUZZLE_IDS) if (raw.puzzles[id] === 1) s.puzzles[id] = 1;
  if (isObj(raw.crossing)) for (let n = 1; n <= 5; n += 1) { const c = raw.crossing[n]; if (c === 'help' || c === 'walkon') s.crossing[n] = c; }
  s.resume = cleanResume(raw.resume);
  if (isObj(raw.settings) && SOUNDS.includes(raw.settings.sound)) s.settings.sound = raw.settings.sound;
  if (isObj(raw.free)) { s.free.slots = sanitizeSlots(raw.free.slots); s.free.current = Number.isInteger(raw.free.current) ? Math.max(0, Math.min(Math.max(0, s.free.slots.length - 1), raw.free.current)) : 0; }
  return s;
}

/** Old worlds: levels 1 to 14 meadow, 15 to 26 garden, 27 to 38 lake, 39 to 50 stars. */
const OLD_WORLDS = [[1, 14], [15, 26], [27, 38], [39, 50]];

/** The shipped save (no v) as a v2 save, or null when it holds no progress. Pure: nothing is written. */
export function migrate(raw) {
  if (!isObj(raw) || 'v' in raw || !Array.isArray(raw.done)) return null;
  const done = new Set(raw.done.filter((n) => Number.isInteger(n) && n >= 1 && n <= 50));
  if (!done.size) return null;
  let k = 0;
  for (const [a, b] of OLD_WORLDS) {
    let all = true;
    for (let i = a; i <= b; i += 1) if (!done.has(i)) { all = false; break; }
    if (all) k += 1; else break;
  }
  const s = defaultSave();
  for (let n = 1; n <= k; n += 1) for (const id of CHAPTERS[n - 1].puzzles) s.puzzles[id] = 1;
  if (k < 4) {
    const [a, b] = OLD_WORLDS[k];
    let count = 0;
    for (let i = a; i <= b; i += 1) if (done.has(i)) count += 1;
    if (count >= 6) { const ch = CHAPTERS[k].puzzles; s.puzzles[ch[0]] = 1; s.puzzles[ch[1]] = 1; }
  }
  const next = Math.min(5, k + 1);
  s.resume = { scene: 'card', chapter: next };
  return s;
}

/** Parse the stored text: v2, a shipped save, or nothing. */
export function parse(text) {
  if (typeof text !== 'string' || !text) return defaultSave();
  let raw;
  try { raw = JSON.parse(text); } catch { return defaultSave(); }
  return (migrate(raw) || sanitize(raw));
}

export const serialize = (s) => JSON.stringify(s);

// ---- derived data
export const solvedIds = (s) => Object.keys(s.puzzles);
export const isSolved = (s, id) => s.puzzles[id] === 1;
export const gifts = (s) => CHAPTERS.filter((c) => isSolved(s, c.help)).map((c) => c.helper);
export const beacons = (s) => CHAPTERS.filter((c) => isSolved(s, c.lamp)).map((c) => c.n);
export const openChapter = (s, n) => n === 1 || isSolved(s, CHAPTERS[n - 2].lamp);
export const openChapters = (s) => CHAPTERS.filter((c) => openChapter(s, c.n)).map((c) => c.n);
/** Friends she met and has not yet helped: they hold a plum pennant. */
export const pennants = (s) => CHAPTERS.filter((c) => s.crossing[c.n] && !isSolved(s, c.help)).map((c) => c.n);
export const helped = (s) => CHAPTERS.filter((c) => isSolved(s, c.help)).map((c) => c.n);
/** Progress means story progress; settings and free creations alone do not make a Continue. */
export const hasProgress = (s) => solvedIds(s).length > 0 || Boolean(s.resume && s.resume.scene !== 'title') || s.story.prologue;

/** The chapter she is in now: the highest open chapter whose beacon is not lit, or 5. */
export function currentChapter(s) {
  for (const c of CHAPTERS) if (openChapter(s, c.n) && !isSolved(s, c.lamp)) return c.n;
  return 5;
}

/** The next puzzle to offer in a chapter, in the order a, b, then help or beacon. Null when all are solved. */
export function nextPuzzle(s, n) {
  const c = CHAPTERS[n - 1];
  const [a, b, h, k] = c.puzzles;
  if (!isSolved(s, a)) return a;
  if (!isSolved(s, b)) return b;
  if (!isSolved(s, k)) return s.crossing[n] === 'help' && !isSolved(s, h) ? h : (isSolved(s, h) ? k : null);
  return null;
}

/** Where Continue goes, and the words under the button. */
export function continueTarget(s) {
  if (s.resume) return s.resume;
  const n = currentChapter(s);
  return { scene: 'card', chapter: n };
}

/** New game: story progress is cleared, settings and free creations stay. */
export function newGame(s) {
  const f = defaultSave();
  f.settings = { ...s.settings };
  f.free = JSON.parse(JSON.stringify(s.free));
  return f;
}

/** Storage that never throws: reads fall back to memory, writes too. */
export function createStore(storage) {
  let memory = null;
  let failed = false;
  const store = () => { try { return storage || globalThis.localStorage || null; } catch { return null; } };
  return {
    load() {
      let text = null;
      try { text = store()?.getItem(STORAGE_KEY) ?? null; } catch { failed = true; }
      if (text === null && memory !== null) text = memory;
      return parse(text);
    },
    write(save) {
      const text = serialize(save);
      memory = text;
      try { store()?.setItem(STORAGE_KEY, text); } catch { failed = true; }
    },
    get failed() { return failed; },
  };
}
