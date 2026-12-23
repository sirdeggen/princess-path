// The five chapters, who helps in each, and lookups into the spoken lines (lines.js).
import { LINES } from './lines.js';
import { CAST } from '../../cast.js';

const BY_ID = new Map(LINES.map((l) => [l.id, l]));

/** A line by id: { id, who, text, spoken? }. Unknown ids give null, so callers can skip them. */
export const line = (id) => BY_ID.get(id) || null;
/** The lines whose ids start with a prefix, in order (c1a.intro, c1a.intro2 ...). */
export const linesWith = (prefix) => LINES.filter((l) => l.id === prefix || l.id.startsWith(`${prefix}.`) || l.id.startsWith(prefix));
export const isSpoken = (l) => l && l.spoken !== false;

export const CHAPTERS = [
  { n: 1, id: 'harbour', place: 'Coral Harbour', hour: 'four o\'clock', helper: 'hugh', gift: 'plank', giftName: 'plank', beacon: 'Harbour Light', puzzles: ['c1a', 'c1b', 'c1h', 'c1k'], help: 'c1h', lamp: 'c1k', cross: 'x1', card: 'ch1', rest: 'rest1' },
  { n: 2, id: 'terraces', place: 'Peach Terraces', hour: 'golden hour', helper: 'mia', gift: 'crank', giftName: 'crank', beacon: 'Terrace Light', puzzles: ['c2a', 'c2b', 'c2h', 'c2k'], help: 'c2h', lamp: 'c2k', cross: 'x2', card: 'ch2', rest: 'rest2' },
  { n: 3, id: 'garden', place: 'The Water Garden', hour: 'sunset', helper: 'olivia', gift: 'raft', giftName: 'raft', beacon: 'Water Light', puzzles: ['c3a', 'c3b', 'c3h', 'c3k'], help: 'c3h', lamp: 'c3k', cross: 'x3', card: 'ch3', rest: 'rest3' },
  { n: 4, id: 'tower', place: 'The Plum Tower', hour: 'dusk', helper: 'luke', gift: 'cage', giftName: 'lift cage', beacon: 'Tower Light', puzzles: ['c4a', 'c4b', 'c4h', 'c4k'], help: 'c4h', lamp: 'c4k', cross: 'x4', card: 'ch4', rest: 'rest4' },
  { n: 5, id: 'peak', place: 'Beacon Peak', hour: 'night', helper: 'bella', gift: 'ladder', giftName: 'ladder', beacon: 'Great Beacon', puzzles: ['c5a', 'c5b', 'c5h', 'c5k'], help: 'c5h', lamp: 'c5k', cross: 'x5', card: 'ch5', rest: 'rest5' },
];

export const chapterOf = (n) => CHAPTERS[Math.max(1, Math.min(5, n)) - 1];
export const helperName = (n) => CAST[chapterOf(n).helper].name;

/** Speaker id for a name tag. */
export const nameOf = (who) => (who === 'narrator' ? '' : (CAST[who]?.name || ''));

/** Crossing lines of a chapter, in order. */
export const crossingLines = (n) => [1, 2, 3].map((i) => line(`${chapterOf(n).cross}.meet${i}`)).filter(Boolean);
