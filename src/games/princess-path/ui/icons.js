// Code-drawn icons: 48 by 48 viewBox, 3.5 px round strokes, two-tone fills. Colours come from --ic1 (main) and
// --ic2 (accent) set by the button, so one drawing serves gold, plum and coral buttons.
const S = 'stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"';
const A = 'fill="var(--ic2)"';
const B = 'fill="var(--ic1)"';

const P = {
  home: `<path d="M10 42V22L24 8l14 14v20z" ${A} ${S}/><path d="M19 42V30a5 5 0 0 1 10 0v12" ${B} ${S}/><path d="M6 24 24 6l18 18" fill="none" ${S}/>`,
  hint: `<ellipse cx="24" cy="28" rx="6" ry="9" ${A} ${S}/><path d="M24 19c-8-10-17-8-17-1 0 6 9 9 16 7M24 19c8-10 17-8 17-1 0 6-9 9-16 7" ${B} ${S}/><path d="M20 12l-3-5M28 12l3-5" fill="none" ${S}/><circle cx="24" cy="30" r="2.5" fill="currentColor"/>`,
  undo: `<path d="M14 18h16a10 10 0 0 1 0 20H18" fill="none" ${S}/><path d="M20 10 11 18l9 8z" ${A} ${S}/>`,
  turnLeft: `<path d="M24 28 11 21l13-7 13 7z" ${A} ${S}/><path d="M11 21v10l13 7V28M37 21v10l-13 7" fill="none" ${S}/><path d="M12 14A15 15 0 0 1 30 8" fill="none" ${S}/><path d="M12 4v11h11z" ${B} ${S}/>`,
  turnRight: `<path d="M24 28 11 21l13-7 13 7z" ${A} ${S}/><path d="M11 21v10l13 7V28M37 21v10l-13 7" fill="none" ${S}/><path d="M36 14A15 15 0 0 0 18 8" fill="none" ${S}/><path d="M36 4v11H25z" ${B} ${S}/>`,
  kingdom: `<path d="M5 40c8-9 14-9 19-9s11 0 19 9z" ${A} ${S}/><path d="M16 31V17h16v14" ${B} ${S}/><path d="M16 17v-5h3v3h3v-3h4v3h3v-3h3v5" fill="none" ${S}/><path d="M22 31v-6a2 2 0 0 1 4 0v6" fill="none" ${S}/>`,
  sound: `<path d="M12 36c2-3 3-6 3-12a9 9 0 0 1 18 0c0 6 1 9 3 12z" ${A} ${S}/><path d="M21 40a3 3 0 0 0 6 0M24 8V5" fill="none" ${S}/><path d="M39 17c2 3 2 7 0 10M43 13c4 5 4 13 0 18" fill="none" ${S}/>`,
  noVoice: `<path d="M12 36c2-3 3-6 3-12a9 9 0 0 1 18 0c0 6 1 9 3 12z" ${A} ${S}/><path d="M21 40a3 3 0 0 0 6 0M24 8V5" fill="none" ${S}/><path d="M20 22h8" fill="none" ${S}/>`,
  silent: `<path d="M12 36c2-3 3-6 3-12a9 9 0 0 1 18 0c0 6 1 9 3 12z" ${A} ${S}/><path d="M21 40a3 3 0 0 0 6 0M24 8V5" fill="none" ${S}/><path d="M6 6l36 36" fill="none" ${S}/>`,
  speaker: `<path d="M8 19h8l10-8v26l-10-8H8z" ${A} ${S}/><path d="M32 18c3 3 3 9 0 12M37 13c6 6 6 16 0 22" fill="none" ${S}/>`,
  go: `<path d="M24 5v6M17 11h14" fill="none" ${S}/><path d="M16 14h16l3 6H13z" ${B} ${S}/><path d="M15 20h18v18a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3z" ${A} ${S}/><path d="M24 25c3 3 3 7 0 10-3-3-3-7 0-10z" ${B} stroke="none"/>`,
  nextIsland: `<path d="M6 30 22 22l16 8-16 8z" ${A} ${S}/><path d="M6 30v6l16 8 16-8v-6" fill="none" ${S}/><path d="M28 8h14M36 2l6 6-6 6" fill="none" ${S}/>`,
  help: `<path d="M5 25c6-3 10-3 14 0l4 3c2 2 0 5-3 4l-5-1" ${B} ${S}/><path d="M43 25c-6-3-10-3-14 0l-4 3c-2 2 0 5 3 4l5-1" ${B} ${S}/><path d="M15 17h18v6H15z" ${A} ${S}/><path d="M12 38h24" fill="none" ${S}/>`,
  walkOn: `<path d="M12 8h12v14l12 5c3 1 4 3 4 6v5H12z" ${A} ${S}/><path d="M12 38h28" fill="none" ${S}/><path d="M12 14h12" fill="none" ${S}/>`,
  stay: `<path d="M4 24C10 14 17 10 24 10s14 4 20 14c-6 10-13 14-20 14S10 34 4 24z" ${A} ${S}/><circle cx="24" cy="24" r="7" ${B} ${S}/><circle cx="22" cy="22" r="2" fill="#fff"/>`,
  nextChapter: `<path d="M5 41c4-10 12-8 14-14 2-6-4-8 0-14" fill="none" ${S}/><path d="M26 25h14M34 18l7 7-7 7" fill="none" ${S}/><circle cx="16" cy="40" r="3" ${A} ${S}/>`,
  free: `<path d="M6 40h36l-3-9H9z" ${A} ${S}/><path d="M11 31 14 22h20l3 9" ${B} ${S}/><path d="M16 22l3-9h10l3 9" ${A} ${S}/>`,
  rest: `<path d="M34 8a17 17 0 1 0 6 26A14 14 0 0 1 34 8z" ${A} ${S}/><path d="M36 10v7M32.5 13.5h7" fill="none" ${S}/>`,
  key: `<circle cx="15" cy="17" r="9" ${A} ${S}/><circle cx="15" cy="17" r="3" ${B} ${S}/><path d="M22 23l18 18M33 34l4-4M28 29l4-4" fill="none" ${S}/>`,
  skip: `<path d="M8 10l14 14L8 38zM24 10l14 14-14 14z" ${A} ${S}/><path d="M42 8v32" fill="none" ${S}/>`,
  bin: `<path d="M10 17h28l-3 24H13z" ${A} ${S}/><path d="M7 17h34M18 17c0-6 12-6 12 0" fill="none" ${S}/><path d="M19 24l1 10M29 24l-1 10" fill="none" ${S}/>`,
  shelf: `<path d="M6 8h36v34H6z" ${A} ${S}/><path d="M6 25h36" fill="none" ${S}/><path d="M12 25V13h5v12M20 25V16h5v9M30 42V30h5v12" ${B} ${S}/>`,
  up: `<path d="M24 8 8 26h10v14h12V26h10z" ${A} ${S}/>`,
  down: `<path d="M24 40 8 22h10V8h12v14h10z" ${A} ${S}/>`,
  close: `<path d="M10 10l28 28M38 10 10 38" fill="none" ${S}/>`,
  redo: `<path d="M34 18H18a10 10 0 0 0 0 20h12" fill="none" ${S}/><path d="M28 10l9 8-9 8z" ${A} ${S}/>`,
  walk: `<circle cx="26" cy="9" r="5" ${B} ${S}/><path d="M24 17l-4 12 8 4-2 9M24 17l8 8M22 25l-8 3" fill="none" ${S}/><path d="M28 33l7 6" fill="none" ${S}/>`,
  tie: `<path d="M8 36c4-18 28-18 32 0" fill="none" ${S}/><circle cx="8" cy="36" r="5" ${A} ${S}/><circle cx="40" cy="36" r="5" ${A} ${S}/>`,
  joins: `<path d="M4 24C10 14 17 10 24 10s14 4 20 14c-6 10-13 14-20 14S10 34 4 24z" ${A} ${S}/><path d="M16 24h16" fill="none" ${S}/>`,
  more: `<circle cx="10" cy="24" r="4.5" ${A} ${S}/><circle cx="24" cy="24" r="4.5" ${A} ${S}/><circle cx="38" cy="24" r="4.5" ${A} ${S}/>`,
  look: `<path d="M4 24C10 14 17 10 24 10s14 4 20 14c-6 10-13 14-20 14S10 34 4 24z" ${A} ${S}/><circle cx="24" cy="24" r="6" ${B} ${S}/>`,
};

/** Piece icons for the free play tray: tiny stones drawn from their top view. */
const road = (d) => `<path d="${d}" fill="none" stroke="var(--ic1)" stroke-width="7" stroke-linecap="butt"/>`;
const slab = (inner) => `<rect x="7" y="7" width="34" height="34" rx="4" ${A} ${S}/>${inner}`;
Object.assign(P, {
  'tray:straight': slab(road('M24 7V41')),
  'tray:corner': slab(road('M24 7V24H41')),
  'tray:tee': slab(road('M24 7V41M24 24H41')),
  'tray:pad:0': `<circle cx="24" cy="24" r="17" ${A} ${S}/><circle cx="24" cy="24" r="7" ${B} ${S}/><path d="M24 10v-5" fill="none" ${S}/>`,
  'tray:pad:1': `<circle cx="24" cy="24" r="17" ${A} ${S}/><path d="M24 14c5 5 5 10 0 15-5-5-5-10 0-15z" ${B} ${S}/>`,
  'tray:stairs': slab('<path d="M11 36h8v-6h8v-6h8v-6" fill="none" stroke="var(--ic1)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'),
  'tray:bridge': slab('<path d="M7 24h34" stroke="var(--ic1)" stroke-width="7"/><path d="M14 17v14M34 17v14" ' + S + '/>'),
  'tray:lever': `<circle cx="24" cy="36" r="8" ${A} ${S}/><path d="M24 36 16 12" fill="none" ${S}/><path d="M16 6c-5 0-6 7 0 10 6-3 5-10 0-10z" ${B} ${S}/>`,
  'tray:lift': slab('<rect x="14" y="14" width="20" height="20" rx="2" fill="var(--ic1)" stroke="currentColor" stroke-width="3"/><path d="M24 17v14M18 24h12" stroke="var(--ic2)" stroke-width="3"/>'),
  'tray:raft': `<path d="M4 38c6-4 10 4 20 0s14 4 20 0" fill="none" ${S}/><rect x="10" y="12" width="28" height="18" rx="3" ${A} ${S}/><path d="M24 12v18" fill="none" ${S}/>`,
  'tray:tie': P.tie,
  'tray:tower': `<rect x="14" y="14" width="20" height="28" ${A} ${S}/><path d="M12 14 24 5l12 9z" ${B} ${S}/><rect x="21" y="22" width="6" height="9" fill="var(--ic1)"/>`,
  'tray:house': `<rect x="9" y="22" width="30" height="20" ${A} ${S}/><path d="M6 23 24 8l18 15z" ${B} ${S}/><rect x="20" y="30" width="8" height="12" fill="var(--ic1)"/>`,
  'tray:tree': `<path d="M24 5 11 26h26z" ${B} ${S}/><path d="M24 15 8 38h32z" ${A} ${S}/><path d="M24 38v6" fill="none" ${S}/>`,
});

export function icon(name, cls = '') {
  const body = P[name];
  if (!body) return '';
  return `<svg class="pp-ic ${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${body}</svg>`;
}
export const ICON_NAMES = Object.keys(P);
