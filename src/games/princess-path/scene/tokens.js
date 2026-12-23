// Palette and the five light sets (docs/DESIGN.md section 6.2). Numbers here, CSS custom properties in game.css.

export const PAL = {
  coral: { 50: '#FFE9E2', 200: '#FFB5A3', 400: '#FF7F6B', 500: '#F26B5B', 700: '#C8465A' },
  peach: { 100: '#FFF1E0', 200: '#FFDDBA', 300: '#FFC9A3', 500: '#F5A27A' },
  teal: { 200: '#8FDCD3', 400: '#2BB0A8', 600: '#1F8F90', 800: '#0E5E66', 900: '#083F4A' },
  plum: { 200: '#C9A6D9', 400: '#8E5AA8', 600: '#5A2A63', 800: '#3A1D4A', 900: '#2A1631' },
  gold: { 200: '#FFE9A8', 400: '#FFC857', 600: '#E8A93A' },
  cream: '#FFF4E6',
  snow: '#FFFBF3',
};

/** One object per chapter. Colours are hex strings; positions are relative to the table centre. */
export const LIGHT = {
  1: {
    id: 'harbour', sky: ['#86C9D9', '#FFD9B5', '#FFB38F'], body: { kind: 'sun', color: '#FFE9A8', x: 0.74, y: 0.34, r: 0.07 },
    sun: { color: '#FFD49A', pos: [8, 5.2, -10], intensity: 2.6 }, hemi: { sky: '#FFE6D0', ground: '#A45A6A', intensity: 2.0 },
    fog: '#FFD9BE', water: ['#2BB0A8', '#157F86'], stone: { top: '#FFE2C6', lit: '#FFB192', shade: '#C8465A' },
    roof: '#F26B5B', flag: '#2BB0A8', plinth: '#E3A98C', rock: '#8A5C7A', particles: 'gulls', ink: '#C8465A',
  },
  2: {
    id: 'terraces', sky: ['#F7B88B', '#FFD39A', '#FFE7B8'], body: { kind: 'sun', color: '#FFF0C0', x: 0.22, y: 0.38, r: 0.07 },
    sun: { color: '#FFC98A', pos: [-7, 6, 9], intensity: 2.7 }, hemi: { sky: '#FFE9C8', ground: '#9A5E5E', intensity: 2.0 },
    fog: '#FFE2B8', water: null, stone: { top: '#FFD6AE', lit: '#F5A27A', shade: '#B8505F' },
    roof: '#F5A27A', flag: '#8E5AA8', plinth: '#4FA58A', rock: '#8A5C7A', particles: 'petals', ink: '#B8505F',
  },
  3: {
    id: 'garden', sky: ['#6B4E9B', '#F28C8C', '#FFC38F'], body: { kind: 'sun', color: '#FF9A6B', x: 0.5, y: 0.58, r: 0.09 },
    sun: { color: '#FF9A6B', pos: [-2, 3.5, -12], intensity: 2.2 }, hemi: { sky: '#FFB0A0', ground: '#5A2A63', intensity: 2.4 },
    fog: '#F6B7B5', water: ['#3FB6B0', '#0E5E66'], stone: { top: '#E9C6C9', lit: '#C98CA3', shade: '#6B3F8F' },
    roof: '#1F8F90', flag: '#FFC857', plinth: '#6FAF9A', rock: '#7A4C80', particles: 'fireflies', ink: '#6B3F8F',
  },
  4: {
    id: 'tower', sky: ['#2A1A5A', '#A04F8C', '#FF9877'], body: { kind: 'moon', color: '#FFF1C9', x: 0.8, y: 0.2, r: 0.05 },
    sun: { color: '#FFB48C', pos: [8, 7, -6], intensity: 2.0 }, hemi: { sky: '#C99AD0', ground: '#7A3A5E', intensity: 1.9 },
    fog: '#C0698F', water: null, cloud: ['#F0A39A', '#8E4A8A'], stone: { top: '#E6C4DC', lit: '#D9789A', shade: '#4E2466' },
    roof: '#8E5AA8', flag: '#F26B5B', plinth: '#9A68B5', rock: '#4B2A5C', particles: 'sparks', ink: '#3A1D4A',
  },
  5: {
    id: 'peak', sky: ['#0C1E3C', '#34306A', '#D27594'], body: { kind: 'moon', color: '#FFF4D6', x: 0.2, y: 0.17, r: 0.06 },
    sun: { color: '#FFD9A0', pos: [6, 10, -8], intensity: 2.0 }, hemi: { sky: '#9FD0E0', ground: '#6A3A66', intensity: 1.7 },
    fog: '#7A5C94', water: null, cloud: ['#9FB4D4', '#4A3A7C'], stone: { top: '#EAF3F4', lit: '#BFD2E6', shade: '#5A4A82' },
    roof: '#FFC857', flag: '#FFF4E6', plinth: '#F3EDF7', rock: '#5B4A80', particles: 'snow', ink: '#4B3A70',
  },
};

export const lightFor = (n) => LIGHT[Math.max(1, Math.min(5, n || 1))];

/** Mix two hex colours. */
export function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const c = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${[16, 8, 0].map((s) => c(s).toString(16).padStart(2, '0')).join('')}`;
}
export const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

/** The cool grey-plum of unlit road, and the warm of a lit one. */
export const ROAD = { cool: '#7A6B8C', warm: '#FFC857', flow: '#FFE9A8' };

/** Contrast ratio of two hex colours (WCAG), used by art.test.js. */
export function contrast(a, b) {
  const lum = (h) => { const v = [16, 8, 0].map((s) => { const c = ((parseInt(h.slice(1), 16) >> s) & 255) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
