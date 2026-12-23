// What happens next, as pure functions: no DOM, no timers. game.js asks, then shows. Nothing here ever starts a
// chapter by itself: every step past a finished puzzle or chapter waits for a button.
import { CHAPTERS, chapterOf } from './story.js';
import { isSolved, hasProgress, continueTarget, currentChapter, nextPuzzle } from './progress.js';
import { puzzleById } from './puzzles.js';

const chapterNo = (id) => Number(id[1]);
const slot = (id) => id[2]; // a, b, h, k

/** Where Begin goes: the prologue the first time, then the first card. */
export const begin = (save) => (save.story.prologue ? { scene: 'card', chapter: 1 } : { scene: 'prologue' });

/** What the Continue button shows under its name. */
export function continueLabel(save) {
  const t = continueTarget(save);
  const n = t.chapter || (t.id ? chapterNo(t.id) : currentChapter(save));
  const c = chapterOf(n);
  return `Chapter ${n}, ${c.place}`;
}

/** Where Continue goes. A saved scene wins; a stale kingdom or free scene still opens. */
export function resumeTarget(save) {
  if (!hasProgress(save)) return begin(save);
  const t = continueTarget(save);
  if (!save.story.prologue && (!save.resume || t.scene === 'title')) return { scene: 'prologue' };
  if (t.scene === 'prologue' && save.story.prologue) return { scene: 'card', chapter: currentChapter(save) };
  if (t.scene === 'puzzle' && isSolved(save, t.id) && !t.moves?.length) return nextAfterSolved(save, t.id).go;
  return t;
}

/**
 * After a puzzle is finished, the one button that appears: { label, go }. Replays (opened from the kingdom) go
 * back to the kingdom.
 */
export function nextAfterSolved(save, id, { replay = false, back = null } = {}) {
  const n = chapterNo(id);
  if (replay) return { label: 'Back to the kingdom', go: { scene: 'kingdom', from: { scene: 'rest', chapter: n } } };
  const c = chapterOf(n);
  const s = slot(id);
  if (s === 'a') return { label: 'Next island', go: { scene: 'puzzle', id: c.puzzles[1] } };
  if (s === 'b') return { label: 'Next', go: { scene: 'crossing', chapter: n } };
  if (s === 'h') {
    // she came here from a gap at another beacon: the way on is back to that beacon
    if (back && !isSolved(save, back)) return { label: 'Back to the beacon', go: { scene: 'puzzle', id: back } };
    if (isSolved(save, c.lamp)) return { label: 'Back to the kingdom', go: { scene: 'kingdom', from: { scene: 'rest', chapter: n } } };
    return { label: save.crossing[n] === 'walkon' ? 'Back to the beacon' : 'Next island', go: { scene: 'puzzle', id: c.lamp } };
  }
  return { label: 'See the kingdom', go: { scene: 'rest', chapter: n, lit: true } };
}

/** After the crossing choice. */
export const afterCrossing = (n, choice) => ({ scene: 'puzzle', id: chapterOf(n).puzzles[choice === 'help' ? 2 : 3] });

/** The button on a gap: back to the child, who is at the crossing of that chapter. `from` is the beacon she left. */
export const backToFriend = (n, from = null) => ({ scene: 'puzzle', id: chapterOf(n).help, mend: true, ...(from ? { back: from } : {}) });

/** The three equal buttons of a resting scene. The last chapter swaps the middle one. */
export function restButtons(n) {
  return n >= 5
    ? [{ id: 'stay', label: 'Stay and look' }, { id: 'visit', label: 'Visit a chapter' }, { id: 'free', label: 'Free play' }]
    : [{ id: 'stay', label: 'Stay and look' }, { id: 'next', label: 'Next chapter' }, { id: 'free', label: 'Free play' }];
}
export const restNext = (n) => (n >= 5 ? { scene: 'kingdom' } : { scene: 'card', chapter: n + 1 });

/** One soft pause offer, at the third resting scene of a sitting. */
export function createSitting() {
  let rests = 0;
  let offered = false;
  return {
    /** Call when a resting scene is reached after lighting a beacon. Returns true if the pause is offered now. */
    rested() { rests += 1; if (rests >= 3 && !offered) { offered = true; return true; } return false; },
    get rests() { return rests; },
    get offered() { return offered; },
  };
}

/** Lines of a puzzle: intro lines in order, the go line, the done lines. */
export function puzzleLines(id) {
  return { intro: [`${id}.intro`, `${id}.intro1`, `${id}.intro2`, `${id}.intro3`, `${id}.turn`], go: [`${id}.go`, `${id}.go1`, `${id}.go2`, `${id}.go3`], done: [`${id}.done`, `${id}.done1`, `${id}.done2`, `${id}.done3`] };
}

/** Is the gift of a beacon puzzle missing? Then its socket shows the gap. */
export function giftMissing(save, id) {
  const p = puzzleById(id);
  return Boolean(p && p.needs.some((g) => !CHAPTERS.some((c) => c.helper === g && isSolved(save, c.help))));
}
/** The chapter of the first friend whose gift a puzzle needs and she does not hold yet, or null. The gap button goes there. */
export function missingFriend(save, puzzle) {
  return CHAPTERS.find((c) => puzzle.needs.includes(c.helper) && !isSolved(save, c.help)) || null;
}
export { nextPuzzle };
