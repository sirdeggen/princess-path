// Wooden tiles for the path, drawn once in a 100-unit cell (the world scales them).
// Layered tops, a darker lip, grain, and a contact shadow. No blur filter:
// these pieces move, and a filter would repaint every frame on an old iPad.

import { PALETTE } from '../../kit/wood.js';
import { openings } from './path.js';

const LINK = {
  rose: PALETTE.clay,
  mint: PALETTE.sage,
  sky: PALETTE.sky,
  sun: PALETTE.ochre,
  lilac: PALETTE.walnut,
};

const MIRROR = {
  moon: PALETTE.birch,
  sun: PALETTE.ochre,
  star: PALETTE.clay,
};

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function stageDefs() {
  return `<defs>
    <pattern id="pp-grain" width="14" height="9" patternUnits="userSpaceOnUse">
      <path d="M0 2.2 Q7 0.4 14 2.2" fill="none" stroke="${PALETTE.walnut}" stroke-opacity="0.22" stroke-width="0.9"/>
      <path d="M0 6.4 Q7 4.8 14 6.4" fill="none" stroke="${PALETTE.oak}" stroke-opacity="0.45" stroke-width="0.8"/>
    </pattern>
    <pattern id="pp-cloth" width="18" height="12" patternUnits="userSpaceOnUse">
      <path d="M0 3 Q9 1 18 3" fill="none" stroke="${PALETTE.walnut}" stroke-opacity="0.12" stroke-width="1"/>
      <path d="M0 9 Q9 7.2 18 9" fill="none" stroke="${PALETTE.sage}" stroke-opacity="0.2" stroke-width="0.8"/>
    </pattern>
  </defs>`;
}

function shadow(rx, ry, y) {
  return `<ellipse cx="1" cy="${y}" rx="${rx}" ry="${ry}" fill="${PALETTE.walnut}" opacity="0.16"/>`;
}

/** A square wooden block. The top sits on y = -lip so the front face shows. */
function block(fill, lip) {
  return `
    ${shadow(40, 9, 18)}
    <rect x="-46" y="-34" width="92" height="86" rx="16" fill="${lip}"/>
    <rect x="-46" y="-46" width="92" height="86" rx="16" fill="${fill}"/>
    <rect x="-46" y="-46" width="92" height="86" rx="16" fill="url(#pp-grain)"/>
    <rect x="-34" y="-38" width="36" height="10" rx="5" fill="#ffffff" opacity="0.32"/>
    <rect x="-40" y="24" width="80" height="8" rx="4" fill="${PALETTE.walnut}" opacity="0.08"/>`;
}

function roundStone(fill, lip) {
  return `
    ${shadow(36, 8, 16)}
    <ellipse cx="0" cy="6" rx="40" ry="36" fill="${lip}"/>
    <ellipse cx="0" cy="-2" rx="40" ry="36" fill="${fill}"/>
    <ellipse cx="0" cy="-2" rx="40" ry="36" fill="url(#pp-grain)"/>
    <ellipse cx="-12" cy="-16" rx="14" ry="8" fill="#ffffff" opacity="0.3"/>`;
}

function roadArm(dx, dy) {
  const length = 62;
  const width = 28;
  const cx = dx * (length / 2);
  const cy = dy * (length / 2);
  const w = dx !== 0 ? length : width;
  const h = dy !== 0 ? length : width;
  const stripe = dx !== 0
    ? `<rect x="${cx - length / 2 + 4}" y="${cy - 4}" width="${length - 8}" height="7" rx="3" fill="${PALETTE.birch}" opacity="0.55"/>`
    : `<rect x="${cx - 4}" y="${cy - length / 2 + 4}" width="7" height="${length - 8}" rx="3" fill="${PALETTE.birch}" opacity="0.55"/>`;
  return `
    <rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="11" fill="${PALETTE.walnut}" opacity="0.28"/>
    <rect x="${cx - w / 2 + 2}" y="${cy - h / 2 + 2}" width="${w - 4}" height="${h - 4}" rx="9" fill="${PALETTE.ochre}"/>
    ${stripe}`;
}

function roadCap() {
  return `<rect x="-16" y="-16" width="32" height="32" rx="10" fill="${PALETTE.ochre}"/>
    <rect x="-8" y="-8" width="10" height="6" rx="3" fill="${PALETTE.birch}" opacity="0.45"/>`;
}

function stairTreads(up) {
  const ux = up?.dx || 0;
  const uy = up?.dz || -1;
  const px = -uy;
  const py = ux;
  let marks = '';
  for (let i = 0; i < 4; i += 1) {
    const t = 6 + i * 11;
    const cx = ux * t;
    const cy = uy * t;
    marks += `<line x1="${cx - px * 16}" y1="${cy - py * 16}" x2="${cx + px * 16}" y2="${cy + py * 16}" stroke="${PALETTE.walnut}" stroke-width="3.2" stroke-linecap="round" opacity="0.5"/>`;
  }
  return marks;
}

function roadGraphic(piece) {
  const arms = openings(piece);
  if (!arms.length && piece.type !== 'bridge') return '';
  const list = piece.type === 'bridge' ? openings({ ...piece, type: 'straight', raised: true }) : arms;
  const up = list.find((opening) => opening.dy === 1);
  const flat = list.filter((opening) => opening.dy !== 1);
  const body = flat.map((opening) => roadArm(opening.dx, opening.dz)).join('');
  const steps = up ? `${roadArm(up.dx, up.dz)}${stairTreads(up)}` : '';
  return `<g class="pp-road">${roadCap()}${body}${steps}<ellipse class="shine" cx="0" cy="0" rx="12" ry="7" fill="${PALETTE.paper}"/></g>`;
}

function bead(cx, cy, fill, r = 7) {
  return `<circle cx="${cx}" cy="${cy}" r="${r + 1.4}" fill="${PALETTE.walnut}" opacity="0.2"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>
    <circle cx="${cx - r * 0.3}" cy="${cy - r * 0.35}" r="${r * 0.28}" fill="#ffffff" opacity="0.55"/>`;
}

function linkBead(piece) {
  if (!piece.link) return '';
  const fill = LINK[piece.link] || PALETTE.ochre;
  return `<g class="pp-link">${bead(30, -30, fill, 6.5)}</g>`;
}

function posts() {
  const post = (x, y) => `
    <rect x="${x - 5}" y="${y}" width="10" height="16" rx="3" fill="${PALETTE.walnut}"/>
    <rect x="${x - 6}" y="${y - 3}" width="12" height="6" rx="2" fill="${PALETTE.oak}"/>
    <rect x="${x - 3}" y="${y - 1}" width="4" height="3" rx="1" fill="#ffffff" opacity="0.3"/>`;
  return `<g class="pp-posts">${post(-32, -40)}${post(22, -40)}${post(-32, 18)}${post(22, 18)}</g>`;
}

function leverArt() {
  return `
    ${shadow(16, 6, 20)}
    <rect x="-8" y="-6" width="16" height="34" rx="7" fill="${PALETTE.oak}"/>
    <rect x="-8" y="-6" width="16" height="34" rx="7" fill="url(#pp-grain)"/>
    <circle cx="0" cy="24" r="12" fill="${PALETTE.walnut}" opacity="0.25"/>
    <circle cx="0" cy="22" r="11" fill="${PALETTE.birch}"/>
    <g class="pp-lever">
      <rect x="-5" y="-36" width="10" height="34" rx="5" fill="${PALETTE.walnut}"/>
      <rect x="-3.5" y="-34" width="3" height="22" rx="1.5" fill="${PALETTE.oak}" opacity="0.7"/>
      ${bead(0, -40, PALETTE.clay, 8)}
    </g>`;
}

function portalArt(piece) {
  const wash = MIRROR[piece.pair] || PALETTE.sky;
  return `
    ${roundStone(PALETTE.birch, PALETTE.oak)}
    <circle cx="0" cy="-2" r="24" fill="${PALETTE.walnut}" opacity="0.25"/>
    <circle cx="0" cy="-4" r="22" fill="${wash}"/>
    <circle cx="0" cy="-4" r="16" fill="${PALETTE.paper}"/>
    <ellipse cx="-6" cy="-12" rx="7" ry="4" fill="#ffffff" opacity="0.55"/>
    <circle cx="0" cy="-4" r="22" fill="none" stroke="${PALETTE.oak}" stroke-width="4"/>
    ${bead(0, -4, wash, 5)}
    ${linkBead(piece)}`;
}

function elevatorArt() {
  return `
    ${shadow(40, 9, 18)}
    <rect x="-46" y="-34" width="92" height="86" rx="16" fill="${PALETTE.oak}"/>
    <rect x="-40" y="-40" width="80" height="74" rx="12" fill="${PALETTE.walnut}" opacity="0.22"/>
    <rect x="-34" y="-34" width="68" height="62" rx="10" fill="${PALETTE.birch}"/>
    <rect x="-34" y="-34" width="68" height="62" rx="10" fill="url(#pp-grain)" opacity="0.7"/>
    ${posts()}`;
}

export function carMarkup(id) {
  return `<g class="pp-car" data-id="${esc(id)}">
    ${shadow(34, 7, 10)}
    <rect x="-36" y="-28" width="72" height="58" rx="14" fill="${PALETTE.oak}"/>
    <rect x="-36" y="-36" width="72" height="58" rx="14" fill="${PALETTE.birch}"/>
    <rect x="-36" y="-36" width="72" height="58" rx="14" fill="url(#pp-grain)"/>
    <rect x="-24" y="-28" width="22" height="7" rx="3.5" fill="#ffffff" opacity="0.34"/>
    <rect x="-8" y="-6" width="16" height="12" rx="4" fill="${PALETTE.ochre}"/>
  </g>`;
}

function bridgeArt(piece) {
  return `
    ${shadow(40, 9, 18)}
    <rect x="-46" y="-30" width="92" height="78" rx="14" fill="${PALETTE.walnut}" opacity="0.18"/>
    <rect x="-40" y="-36" width="80" height="64" rx="12" fill="${PALETTE.sky}" opacity="0.35"/>
    ${posts()}
    <g class="pp-plank">
      <g class="pp-spin">
        <rect x="-40" y="-16" width="80" height="32" rx="10" fill="${PALETTE.oak}"/>
        <rect x="-40" y="-16" width="80" height="32" rx="10" fill="url(#pp-grain)"/>
        <rect x="-36" y="-10" width="72" height="8" rx="4" fill="#ffffff" opacity="0.28"/>
        ${roadGraphic({ ...piece, type: 'straight', raised: true })}
      </g>
    </g>
    ${linkBead(piece)}`;
}

function pathArt(piece) {
  return `
    <g class="pp-rock">${block(PALETTE.birch, PALETTE.oak)}</g>
    <g class="pp-spin">${roadGraphic(piece)}</g>
    ${linkBead(piece)}`;
}

function padArt(role) {
  const mark = role === 'start'
    ? `<ellipse cx="0" cy="-2" rx="12" ry="8" fill="${PALETTE.sage}" opacity="0.85"/>
       <ellipse cx="-4" cy="-5" rx="4" ry="2.4" fill="#ffffff" opacity="0.35"/>`
    : `<ellipse cx="0" cy="-2" rx="10" ry="7" fill="${PALETTE.ochre}" opacity="0.35"/>`;
  return `${roundStone(PALETTE.oak, PALETTE.walnut)}${mark}`;
}

function stairsArt(piece) {
  return `
    <g class="pp-rock">${block(PALETTE.birch, PALETTE.oak)}</g>
    <g class="pp-spin">${roadGraphic(piece)}</g>
    ${linkBead(piece)}`;
}

export function pieceMarkup(piece, { role = '' } = {}) {
  let inner = '';
  if (piece.type === 'lever') inner = leverArt();
  else if (piece.type === 'portal') inner = portalArt(piece);
  else if (piece.type === 'elevator') inner = elevatorArt();
  else if (piece.type === 'bridge') inner = bridgeArt(piece);
  else if (piece.type === 'pad') inner = padArt(role);
  else if (piece.type === 'stairs') inner = stairsArt(piece);
  else inner = pathArt(piece);
  return `<g class="pp-piece" data-id="${esc(piece.id)}" data-kind="${esc(piece.type)}">${inner}</g>`;
}

export function grooveMarkup(id, slot) {
  return `<g class="pp-groove" data-id="${esc(id)}" data-slot="${slot}">
    <rect x="-40" y="-40" width="80" height="80" rx="18" fill="${PALETTE.walnut}" opacity="0.08"/>
    <rect x="-34" y="-34" width="68" height="68" rx="16" fill="${PALETTE.paper}" opacity="0.45"/>
    <rect x="-34" y="-34" width="68" height="68" rx="16" fill="url(#pp-grain)" opacity="0.5"/>
  </g>`;
}

function crownArt() {
  return `
    ${shadow(22, 6, 16)}
    <path d="M-22 8 L-18 -14 L-8 -2 L0 -20 L8 -2 L18 -14 L22 8 Z" fill="${PALETTE.ochre}" stroke="${PALETTE.walnut}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="-22" y="6" width="44" height="10" rx="4" fill="${PALETTE.oak}" stroke="${PALETTE.walnut}" stroke-width="2"/>
    ${bead(0, -2, PALETTE.clay, 4)}
    <ellipse cx="-8" cy="-8" rx="4" ry="2.5" fill="#ffffff" opacity="0.4"/>`;
}

function starArt() {
  return `
    ${shadow(20, 6, 14)}
    <path d="M0 -24 L6 -8 L22 -6 L10 4 L14 20 L0 11 L-14 20 L-10 4 L-22 -6 L-6 -8 Z" fill="${PALETTE.ochre}" stroke="${PALETTE.walnut}" stroke-width="2.2" stroke-linejoin="round"/>
    <ellipse cx="-4" cy="-10" rx="4" ry="2.4" fill="#ffffff" opacity="0.45"/>`;
}

function flowerArt() {
  const petal = (i) => {
    const a = (i / 5) * Math.PI * 2;
    const x = Math.cos(a) * 12;
    const y = Math.sin(a) * 12 - 4;
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="8" ry="6" fill="${PALETTE.clay}" transform="rotate(${(a * 180 / Math.PI).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  };
  return `
    ${shadow(16, 5, 18)}
    <rect x="-3" y="-2" width="6" height="22" rx="3" fill="${PALETTE.sage}"/>
    ${[0, 1, 2, 3, 4].map(petal).join('')}
    <circle cx="0" cy="-4" r="6" fill="${PALETTE.ochre}"/>
    <circle cx="-2" cy="-6" r="2" fill="#ffffff" opacity="0.45"/>`;
}

function heartArt() {
  return `
    ${shadow(16, 5, 14)}
    <path d="M0 16 C-18 4 -20 -10 -10 -14 C-4 -16 0 -10 0 -10 C0 -10 4 -16 10 -14 C20 -10 18 4 0 16 Z" fill="${PALETTE.clay}" stroke="${PALETTE.walnut}" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="-6" cy="-6" rx="4" ry="2.5" fill="#ffffff" opacity="0.4"/>`;
}

function moonArt() {
  return `
    ${shadow(18, 5, 14)}
    <circle cx="0" cy="-2" r="18" fill="${PALETTE.ochre}"/>
    <circle cx="7" cy="-4" r="14" fill="${PALETTE.birch}"/>
    <circle cx="-6" cy="-8" r="2.2" fill="${PALETTE.walnut}" opacity="0.35"/>
    <circle cx="-2" cy="2" r="1.6" fill="${PALETTE.walnut}" opacity="0.28"/>`;
}

export function prizeMarkup(kind) {
  const art = {
    star: starArt,
    friend: () => '',
    flower: flowerArt,
    heart: heartArt,
    moon: moonArt,
  }[kind] || crownArt;
  return `<g class="pp-prize" data-kind="${esc(kind)}">${art()}</g>`;
}

const MAT = {
  meadow: { cloth: '#D5E0D0', rim: PALETTE.sage, water: null },
  garden: { cloth: '#E3EBD8', rim: PALETTE.sage, water: null },
  lake: { cloth: '#D7E1E6', rim: PALETTE.sky, water: PALETTE.sky },
  stars: { cloth: '#E7DCC8', rim: PALETTE.walnut, water: null },
};

function castle(x, y) {
  return `<g transform="translate(${x} ${y})">
    <ellipse cx="0" cy="28" rx="36" ry="8" fill="${PALETTE.walnut}" opacity="0.15"/>
    <rect x="-26" y="-8" width="22" height="36" rx="4" fill="${PALETTE.birch}"/>
    <rect x="4" y="-2" width="22" height="30" rx="4" fill="${PALETTE.oak}"/>
    <rect x="-26" y="-8" width="22" height="36" rx="4" fill="url(#pp-grain)" opacity="0.7"/>
    <polygon points="-30,-8  -15,-28  0,-8" fill="${PALETTE.sage}" stroke="${PALETTE.walnut}" stroke-width="1.6" stroke-linejoin="round"/>
    <polygon points="2,-2  15,-20  28,-2" fill="${PALETTE.clay}" stroke="${PALETTE.walnut}" stroke-width="1.6" stroke-linejoin="round"/>
    <rect x="-12" y="8" width="6" height="8" rx="1" fill="${PALETTE.sky}"/>
    <rect x="12" y="10" width="6" height="8" rx="1" fill="${PALETTE.walnut}" opacity="0.35"/>
    <path d="M-15 -28 V-36 L-6 -31 L-15 -28" fill="${PALETTE.ochre}"/>
  </g>`;
}

function flowers(x, y) {
  const one = (dx, color, h) => `<g transform="translate(${x + dx} ${y})">
    <rect x="-2" y="${-h}" width="4" height="${h}" rx="2" fill="${PALETTE.sage}"/>
    <circle cx="0" cy="${-h}" r="7" fill="${color}"/>
    <circle cx="-2" cy="${-h - 2}" r="2" fill="#ffffff" opacity="0.4"/>
  </g>`;
  return `${one(-16, PALETTE.clay, 22)}${one(2, PALETTE.ochre, 28)}${one(18, PALETTE.sage, 18)}`;
}

function moonDecor(x, y) {
  return `<g transform="translate(${x} ${y})">
    <circle cx="0" cy="0" r="16" fill="${PALETTE.ochre}"/>
    <circle cx="6" cy="-2" r="12" fill="${PALETTE.birch}"/>
    <circle cx="-28" cy="10" r="3" fill="${PALETTE.ochre}" opacity="0.8"/>
    <circle cx="-14" cy="22" r="2" fill="${PALETTE.walnut}" opacity="0.35"/>
    <circle cx="22" cy="16" r="2.4" fill="${PALETTE.ochre}" opacity="0.7"/>
  </g>`;
}

/** The table under the tiles, in screen pixels. */
export function tableMarkup(layout, themeId) {
  const mat = MAT[themeId] || MAT.meadow;
  const pad = layout.pitch * 0.55;
  const x = layout.originX - pad;
  const y = layout.originY - layout.maxY * layout.rise - layout.head * 0.35 - pad * 0.35;
  const w = layout.cols * layout.pitch + pad * 2;
  const h = layout.rows * layout.pitch + layout.maxY * layout.rise + pad * 1.3;
  const decor = themeId === 'garden'
    ? flowers(x + w - 8, y + 18)
    : themeId === 'lake'
      ? `<ellipse cx="${x + w * 0.5}" cy="${y + h + 8}" rx="${w * 0.62}" ry="${layout.pitch * 0.28}" fill="${mat.water}" opacity="0.55"/>
         <ellipse cx="${x + w * 0.42}" cy="${y + h + 4}" rx="${w * 0.28}" ry="${layout.pitch * 0.1}" fill="#ffffff" opacity="0.28"/>`
      : themeId === 'stars'
        ? moonDecor(x + w - layout.pitch * 0.2, y - layout.pitch * 0.05)
        : castle(x + w - Math.max(86, layout.pitch * 0.72), y + Math.max(34, layout.pitch * 0.28));
  const lip = Math.max(14, layout.pitch * 0.1);
  return `<g class="pp-table">
    <ellipse cx="${x + w / 2}" cy="${y + h + lip + 6}" rx="${w * 0.46}" ry="${lip * 0.7}" fill="${PALETTE.walnut}" opacity="0.16"/>
    <rect x="${x - 8}" y="${y + lip}" width="${w + 16}" height="${h}" rx="${26}" fill="${PALETTE.walnut}"/>
    <rect x="${x - 4}" y="${y + lip * 0.55}" width="${w + 8}" height="${h}" rx="${24}" fill="${PALETTE.oak}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${22}" fill="${mat.cloth}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${22}" fill="url(#pp-cloth)"/>
    <rect x="${x + 14}" y="${y + 10}" width="${Math.max(16, w * 0.22)}" height="9" rx="4.5" fill="#ffffff" opacity="0.33"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${22}" fill="none" stroke="${mat.rim}" stroke-width="7"/>
    ${decor}
  </g>`;
}
