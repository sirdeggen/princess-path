// The undo list. A gesture is a list of rules tokens (["b","b"], ["lv"], ["L"]); undoing takes the last one back by
// replaying the rest from the start arrangement, so a reload restores both the puzzle and Undo.
import { act, createState } from './rules.js';

/** Apply one gesture. Returns the new state, or null when no token of it changed anything. */
export function applyGesture(state, tokens) {
  let s = state;
  let moved = false;
  for (const t of tokens) {
    const n = act(s, t);
    if (n !== s) moved = true;
    s = n;
  }
  return moved ? s : null;
}

/** Replay a saved list from the first arrangement. A gesture that no longer applies ends the replay there. */
export function replayMoves(puzzle, gifts, moves) {
  let state = createState(puzzle, gifts);
  const applied = [];
  for (const g of moves || []) {
    let next = null;
    try { next = applyGesture(state, g); } catch { next = null; }
    if (!next) break;
    state = next;
    applied.push([...g]);
  }
  return { state, moves: applied };
}

export function createHistory(puzzle, gifts, moves = []) {
  const first = replayMoves(puzzle, gifts, moves);
  const h = {
    puzzle, gifts,
    state: first.state,
    moves: first.moves,
    /** Do a gesture. Returns the new state or null. */
    push(tokens) {
      const n = applyGesture(h.state, tokens);
      if (!n) return null;
      h.state = n;
      h.moves.push([...tokens]);
      return n;
    },
    /** Take the last gesture back. Returns the new state or null when there is nothing to undo. */
    undo() {
      if (!h.moves.length) return null;
      h.moves.pop();
      h.state = replayMoves(puzzle, gifts, h.moves).state;
      return h.state;
    },
    get canUndo() { return h.moves.length > 0; },
  };
  return h;
}
