// A walkable wooden doll. Feet sit at the local origin; the head is up (negative y).
// Legs, arms, and the body are separate groups so a stride can move them.
// Colors come from the shared cast, the same people as the peg-doll portraits.

import { CAST } from '../../cast.js';
import { PALETTE } from '../../kit/wood.js';

const CLOTH = {
  audrey: PALETTE.sage,
  mia: PALETTE.clay,
  luke: PALETTE.birch,
  mommy: PALETTE.sky,
  daddy: PALETTE.oak,
};

function hairBack(style, color) {
  if (style === 'long') {
    return `<path d="M-16 -58 C-24 -30 -18 -8 -12 -2 L12 -2 C18 -8 24 -30 16 -58" fill="${color}"/>`;
  }
  if (style === 'ponytail') {
    return `<ellipse cx="18" cy="-36" rx="8" ry="16" fill="${color}" transform="rotate(16 18 -36)"/>
      <circle cx="14" cy="-50" r="4" fill="${PALETTE.ochre}"/>`;
  }
  if (style === 'bun') {
    return `<circle cx="0" cy="-72" r="9" fill="${color}"/>`;
  }
  if (style === 'swept') {
    return `<path d="M-14 -62 C-18 -78 16 -80 18 -60 C8 -70 -8 -68 -14 -62" fill="${color}"/>`;
  }
  return '';
}

function hairCap(color) {
  return `<path d="M-16 -58
    C-18 -78 18 -78 16 -58
    C8 -66 -8 -66 -16 -58 Z" fill="${color}"/>`;
}

function face() {
  return `
    <ellipse cx="-6" cy="-52" rx="2.3" ry="2.7" fill="${PALETTE.walnut}"/>
    <ellipse cx="6" cy="-52" rx="2.3" ry="2.7" fill="${PALETTE.walnut}"/>
    <circle cx="-5.2" cy="-53" r="0.8" fill="#ffffff"/>
    <circle cx="6.8" cy="-53" r="0.8" fill="#ffffff"/>
    <path d="M-5 -46 Q0 -42 5 -46" fill="none" stroke="${PALETTE.walnut}" stroke-width="1.4" stroke-linecap="round"/>
    <ellipse cx="-12" cy="-48" rx="3.2" ry="1.8" fill="${PALETTE.clay}" opacity="0.35"/>
    <ellipse cx="12" cy="-48" rx="3.2" ry="1.8" fill="${PALETTE.clay}" opacity="0.35"/>`;
}

function crown() {
  return `<path d="M-12 -70 L-8 -80 L-2 -72 L0 -84 L2 -72 L8 -80 L12 -70 Z" fill="${PALETTE.ochre}" stroke="${PALETTE.walnut}" stroke-width="1.3" stroke-linejoin="round"/>`;
}

/**
 * `who` is a cast id. Audrey wears the little wooden crown for this path.
 * The markup is in doll units; the stage scales it with the cell size.
 */
export function dollMarkup(who = 'audrey') {
  const person = CAST[who] || CAST.audrey;
  const cloth = CLOTH[who] || PALETTE.oak;
  const hair = person.hair || PALETTE.oak;
  const style = person.style || 'short';
  const top = who === 'audrey' ? crown() : '';
  return `<g class="pp-actor" data-who="${who}">
    <ellipse class="pp-feet-shadow" cx="0" cy="4" rx="20" ry="6" fill="${PALETTE.walnut}" opacity="0.18"/>
    <g class="pp-turn">
      <g class="pp-bob">
        ${hairBack(style, hair)}
        <g class="leg leg-l" transform="translate(-8 -30)">
          <rect x="-4" y="0" width="8" height="26" rx="4" fill="${PALETTE.birch}"/>
          <rect x="-4" y="0" width="8" height="26" rx="4" fill="url(#pp-grain)" opacity="0.45"/>
          <ellipse cx="0" cy="26" rx="6" ry="3.4" fill="${PALETTE.oak}"/>
        </g>
        <g class="leg leg-r" transform="translate(8 -30)">
          <rect x="-4" y="0" width="8" height="26" rx="4" fill="${PALETTE.oak}"/>
          <ellipse cx="0" cy="26" rx="6" ry="3.4" fill="${PALETTE.walnut}"/>
        </g>
        <g class="arm arm-l" transform="translate(-18 -46)">
          <rect x="-4" y="0" width="7" height="20" rx="3.5" fill="${PALETTE.skin}"/>
          <circle cx="0" cy="20" r="4" fill="${PALETTE.skin}"/>
        </g>
        <g class="arm arm-r" transform="translate(14 -46)">
          <rect x="-3" y="0" width="7" height="20" rx="3.5" fill="${PALETTE.skin}"/>
          <circle cx="0" cy="20" r="4" fill="${PALETTE.skin}"/>
        </g>
        <g class="pp-torso">
          <rect x="-16" y="-50" width="32" height="36" rx="14" fill="${cloth}"/>
          <rect x="-16" y="-50" width="32" height="36" rx="14" fill="url(#pp-grain)" opacity="0.55"/>
          <rect x="-8" y="-44" width="10" height="5" rx="2.5" fill="#ffffff" opacity="0.3"/>
          <circle cx="0" cy="-58" r="16" fill="${PALETTE.skin}"/>
          <ellipse cx="-5" cy="-64" rx="5" ry="3" fill="#ffffff" opacity="0.38"/>
          ${hairCap(hair)}
          ${top}
          ${face()}
        </g>
      </g>
    </g>
  </g>`;
}

/** How tall the doll graphic is, in its own units, from feet to the top of the hair. */
export const DOLL_HEIGHT = 92;
