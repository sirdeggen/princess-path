// Hand-built SVG art that paints in the first frame: Audrey as a flat-faceted figure (same girl as the 3D one: golden
// ponytail, circlet, teal tunic, plum cloak, lantern), the silk banner, and the title picture itself.
import { mix } from '../scene/tokens.js';

const tri = (pts, fill) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${fill}"/>`;

/** Audrey, 0..200 wide, 0..420 tall in her own box (feet at the bottom). */
export function audreySvg({ mood = 'idle', id = 'aud' } = {}) {
  const skin = '#F2D0B1'; const skinS = '#DDAF8D'; const hair = '#E2BD5F'; const hairS = '#C79B3E'; const hairL = '#F4D98A';
  const teal = '#2BB0A8'; const tealS = '#1F8F90'; const tealL = '#58CDC2'; const plum = '#8E5AA8'; const plumS = '#5A2A63';
  const mouth = mood === 'glad' ? '<path d="M82 214q18 22 36 0z" fill="#7A2E36"/>' : '<path d="M86 216q14 12 28 0" stroke="#8A3F3A" stroke-width="4" fill="none" stroke-linecap="round"/>';
  return `<svg class="pp-audrey" id="${id}" viewBox="0 0 220 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Audrey, the princess, with her lantern">
    <ellipse cx="108" cy="428" rx="78" ry="11" fill="#3A1D4A" opacity="0.28"/>
    <path d="M70 160 C40 200 38 300 52 372 L164 372 C176 300 172 200 146 160z" fill="${plumS}"/>
    <path d="M70 160 C46 210 44 300 56 372 L110 372 L110 160z" fill="${plum}"/>
    <path d="M84 366v-60h20v60M118 366v-60h20v60" fill="#5A2A63"/>
    <path d="M70 392h40v20q0 12-14 12H68q-14 0-12-14z M112 392h40v20q0 12-14 12h-30q-14 0-12-14z" fill="#F26B5B"/>
    <path d="M66 410h48v10H64z M110 410h48v10h-50z" fill="#FFF4E6"/>
    <path d="M62 226 78 372h64L158 226z" fill="${teal}"/>
    <path d="M62 226 78 372h32V226z" fill="${tealL}" opacity="0.85"/>
    <path d="M110 226V372h32l16-146z" fill="${tealS}"/>
    <path d="M76 366h68v10H76z" fill="#FFF4E6"/>
    <path d="M66 290h88v10H66z" fill="#E8A93A"/>
    <path d="M76 226 66 292M144 226l10 66" stroke="${tealS}" stroke-width="2" fill="none"/>
    <path d="M52 228c-14 8-20 40-18 62l18 4 6-46z" fill="${teal}"/><path d="M52 228c-12 10-16 36-14 60l10 2z" fill="${tealL}"/>
    <circle cx="40" cy="298" r="13" fill="${skin}"/><circle cx="40" cy="298" r="13" fill="${skinS}" opacity="0.25"/>
    <rect x="28" y="286" width="26" height="10" rx="4" fill="#FFF4E6"/>
    <path d="M166 228c18 10 22 40 20 62l-18 4-6-46z" fill="${tealS}"/>
    <circle cx="178" cy="298" r="13" fill="${skin}"/>
    <rect x="164" y="286" width="26" height="10" rx="4" fill="#FFF4E6"/>
    <g class="pp-lantern"><path d="M178 306v18" stroke="#E8A93A" stroke-width="3"/><path d="M164 330l14-12 14 12z" fill="#E8A93A"/><path d="M166 330h24l-3 30h-18z" fill="#FFE9A8"/><path d="M166 330h12v30h-9z" fill="#FFF8D8"/><rect x="164" y="358" width="28" height="8" fill="#E8A93A"/><circle cx="178" cy="346" r="40" fill="#FFD27A" opacity="0.28"/><circle cx="178" cy="346" r="24" fill="#FFE08A" opacity="0.4"/></g>
    <circle cx="178" cy="318" r="3" fill="#FFC857"/>
    <rect x="94" y="168" width="24" height="26" fill="${skin}"/>
    <path d="M86 176c14 16 34 16 48 0v16H86z" fill="#FFF4E6"/><circle cx="110" cy="194" r="5" fill="#FFC857"/>
    <path d="M110 18c-14-16-4-28 18-30 20 4 22 22 6 34z" fill="${hair}" transform="translate(66 -4) rotate(14 110 18)"/>
    <path d="M150 12c20-14 38-6 36 12 6 14-14 26-26 16 10-8 6-20-10-28z" fill="${hair}"/>
    <path d="M176 26c10 8 12 26 0 36-8 8-18 4-18-4 8-4 14-14 18-32z" fill="${hairS}"/>
    <rect x="148" y="26" width="16" height="10" rx="5" fill="#F26B5B" transform="rotate(30 156 31)"/>
    <ellipse cx="110" cy="106" rx="64" ry="62" fill="${skin}"/>
    <path d="M110 44c-38 0-62 22-64 62l12 4c4-22 18-34 52-34s48 12 52 34l12-4c-2-40-26-62-64-62z" fill="${hair}"/>
    <path d="M110 44c-38 0-62 22-64 62l12 4c4-22 18-34 52-34z" fill="${hairL}" opacity="0.7"/>
    <path d="M60 94c10-16 26-20 50-20-14 8-18 22-48 26z M160 94c-10-16-26-20-50-20 16 8 20 22 48 26z" fill="${hairS}" opacity="0.7"/>
    <path d="M58 80q52-34 104 0" stroke="#FFC857" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M82 56 86 44 92 54M106 50l4-14 4 14M128 54l6-10 4 12" fill="#FFE9A8" stroke="#FFC857" stroke-width="2"/>
    <path d="M52 128c0 36 26 60 58 60s58-24 58-60c-10 6-20 12-58 12s-48-6-58-12z" fill="${skin}"/>
    <path d="M110 140c-38 0-48-6-58-12 0 36 26 60 58 60z" fill="${skinS}" opacity="0.3"/>
    <ellipse cx="82" cy="124" rx="16" ry="19" fill="#3B2420"/><ellipse cx="82" cy="130" rx="11" ry="9" fill="#7A503C"/><circle cx="87" cy="118" r="5.5" fill="#fff"/><circle cx="77" cy="134" r="2.6" fill="#fff"/>
    <ellipse cx="138" cy="124" rx="16" ry="19" fill="#3B2420"/><ellipse cx="138" cy="130" rx="11" ry="9" fill="#7A503C"/><circle cx="143" cy="118" r="5.5" fill="#fff"/><circle cx="133" cy="134" r="2.6" fill="#fff"/>
    <path d="M68 96q14-8 28 0M124 96q14-8 28 0" stroke="#6B4636" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="62" cy="152" r="13" fill="#F5A08F" opacity="0.5"/><circle cx="158" cy="152" r="13" fill="#F5A08F" opacity="0.5"/>
    <ellipse cx="110" cy="158" rx="3.5" ry="3" fill="#BE7864" opacity="0.6"/>
    ${mouth}
  </svg>`;
}

/** The silk banner as an SVG group: cloth between two points, sagging, with the name lettered on it. */
export function bannerSvg(x0, x1, y, sag, h, size) {
  const mid = (x0 + x1) / 2;
  const top = `M${x0},${y} Q${mid},${y + sag * 2} ${x1},${y}`;
  const bot = `M${x0},${y + h} Q${mid},${y + h + sag * 2} ${x1},${y + h}`;
  return `<g class="pp-banner">
    <path d="${top} L${x1},${y + h} ${bot.replace(/^M[^Q]+/, '').replace(/^Q/, 'Q')}" fill="none"/>
    <path d="${top} L${x1},${y + h} Q${mid},${y + h + sag * 2} ${x0},${y + h}z" fill="#FFF4E6"/>
    <path d="${top} L${x1},${y + h} Q${mid},${y + h + sag * 2} ${x0},${y + h}z" fill="url(#cloth-l)"/>
    <path id="bannerLine" d="M${x0 + 20},${y + h * 0.78} Q${mid},${y + h * 0.78 + sag * 2} ${x1 - 20},${y + h * 0.78}" fill="none"/>
    <text class="pp-banner-text" font-size="${size}"><textPath href="#bannerLine" startOffset="50%" text-anchor="middle">Princess Path</textPath></text>
    <path d="M${x0},${y + h} Q${mid},${y + h + sag * 2} ${x1},${y + h}" stroke="#E8A93A" stroke-width="5" fill="none" transform="translate(0 4)"/>
    <g fill="#E8A93A">${Array.from({ length: 12 }, (_, i) => { const px = x0 + 14 + i * ((x1 - x0 - 28) / 11); const t = (px - x0) / (x1 - x0); const py = y + h + 2 * sag * 2 * t * (1 - t) + 2; return `<path d="M${px - 4},${py}h8l-1 16h-6z"/>`; }).join('')}</g>
  </g>`;
}

/** The whole title picture. Landscape is 1600 by 1000, portrait 1000 by 1600. */
export function titleSvg(orient, L) {
  const fog = L.fog;
  const land = orient === 'landscape';
  const VW = land ? 1600 : 1000; const VH = land ? 1000 : 1600;
  const F = (a, b, t) => mix(a, b, t);
  const hill = (pts, fill) => tri(pts, fill);
  let s = `<svg class="pp-title-art" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><linearGradient id="cloth-${land ? 'l' : 'p'}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.9"/><stop offset="1" stop-color="#F5D9BE" stop-opacity="0.55"/></linearGradient>
  <linearGradient id="seaG-${land ? 'l' : 'p'}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FD0C8"/><stop offset="1" stop-color="#157F86"/></linearGradient>
  <linearGradient id="glit-${land ? 'l' : 'p'}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9A8" stop-opacity="0.9"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></linearGradient></defs>`;
  const hz = land ? 640 : 900;
  // far kingdom: hills, terraces, the lake, the plum tower, the beacon peak, the castle
  const peakX = land ? 1320 : 850; const towerX = land ? 470 : 520; const castleX = land ? 130 : 60;
  s += hill([[0, hz], [0, hz - 160], [200, hz - 250], [420, hz - 120], [640, hz - 210], [900, hz - 90], [1100, hz - 280], [peakX - 140, hz - 150], [peakX, hz - 240], [peakX + 120, hz - 170], [VW, hz - 160], [VW, hz]], F(fog, '#8E5AA8', 0.28));
  s += hill([[peakX, hz - 240], [peakX + 120, hz - 170], [peakX + 20, hz - 190]], F(fog, '#FFFFFF', 0.2));
  s += hill([[0, hz], [0, hz - 110], [260, hz - 150], [560, hz - 70], [900, hz - 130], [1240, hz - 80], [VW, hz - 120], [VW, hz]], F(fog, '#5A2A63', 0.45));
  // terraces (stepped bands with peach trees) on the left hill
  for (let i = 0; i < 4; i += 1) s += `<polygon points="${[[150 + i * 40, hz - 90 - i * 34], [560 - i * 30, hz - 90 - i * 34], [590 - i * 30, hz - 62 - i * 34], [130 + i * 40, hz - 62 - i * 34]].map((p) => p.join(',')).join(' ')}" fill="${i % 2 ? '#F5A27A' : '#FFB5A3'}"/>`;
  // the plum tower
  const tw = (x, base, w, h, c1, c2) => `<polygon points="${x},${base} ${x},${base - h} ${x + w * 0.55},${base - h - 8} ${x + w * 0.55},${base - 6}" fill="${c1}"/><polygon points="${x + w * 0.55},${base - 6} ${x + w * 0.55},${base - h - 8} ${x + w},${base - h} ${x + w},${base}" fill="${c2}"/>`;
  const th = land ? 300 : 200; const tTop = hz - 40 - th;
  s += tw(towerX, hz - 40, 70, th, '#8E5AA8', '#5A2A63') + tri([[towerX - 6, tTop + 5], [towerX + 38, tTop - 100], [towerX + 76, tTop + 5]], '#F26B5B');
  s += `<g fill="#FFD27A">${[0, 1, 2, 3].slice(0, land ? 4 : 3).map((i) => `<rect x="${towerX + 20}" y="${hz - 110 - i * 58}" width="12" height="22"/><rect x="${towerX + 46}" y="${hz - 100 - i * 58}" width="10" height="20" opacity="0.8"/>`).join('')}</g>`;
  // castle
  s += tw(castleX, hz - 20, 80, 120, '#FFB5A3', '#C8465A') + tw(castleX + 76, hz - 20, 46, 170, '#FFC9A3', '#C8465A') + tri([[castleX + 70, hz - 192], [castleX + 99, hz - 250], [castleX + 128, hz - 192]], '#F26B5B') + `<rect x="${castleX + 92}" y="${hz - 150}" width="12" height="20" fill="#FFD27A"/>`;
  // the great beacon on the peak
  s += tw(peakX - 30, hz - 210, 60, 110, '#FFF4E6', '#F5A27A') + `<rect x="${peakX - 26}" y="${hz - 340}" width="52" height="26" fill="#FFE9A8"/>` + tri([[peakX - 34, hz - 340], [peakX, hz - 380], [peakX + 34, hz - 340]], '#FFC857') + `<g class="pp-flame"><path d="M${peakX},${hz - 430}c18,22 18,40 0,52-18-12-18-30 0-52z" fill="#FFC857"/><path d="M${peakX},${hz - 410}c8,12 8,22 0,28-8-6-8-16 0-28z" fill="#FFF4D6"/><circle cx="${peakX}" cy="${hz - 390}" r="60" fill="#FFD27A" opacity="0.25"/></g>`;
  // lake with a shine
  s += `<polygon points="${[[620, hz - 20], [880, hz - 20], [940, hz + 10], [560, hz + 10]].map((p) => p.join(',')).join(' ')}" fill="#3FB6B0"/><polygon points="${[[680, hz - 14], [840, hz - 14], [860, hz]].map((p) => p.join(',')).join(' ')}" fill="#8FDCD3" opacity="0.7"/>`;
  // the sea
  s += `<polygon points="0,${hz} ${VW},${hz} ${VW},${VH} 0,${VH}" fill="url(#seaG-${land ? 'l' : 'p'})"/>`;
  const sunX = (land ? 0.74 : 0.78) * VW;
  s += `<polygon points="${sunX - 60},${hz} ${sunX + 60},${hz} ${sunX + 150},${VH} ${sunX - 150},${VH}" fill="url(#glit-${land ? 'l' : 'p'})" opacity="0.5"/>`;
  for (let i = 0; i < 26; i += 1) { const y = hz + 16 + i * ((VH - hz - 120) / 26); const w = 40 + i * 10; const x = sunX + Math.sin(i * 2.3) * (30 + i * 6); s += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${3 + i * 0.25}" rx="2" fill="#FFF4E6" opacity="${0.35 - i * 0.008}"/>`; }
  // sails on the water
  const boat = (x, y, sc, body, sail) => `<g class="pp-boat" transform="translate(${x} ${y}) scale(${sc})"><polygon points="-70,0 70,0 52,24 -52,24" fill="${body}"/><polygon points="-70,0 70,0 66,-8 -66,-8" fill="#FFF4E6"/><rect x="-3" y="-190" width="6" height="190" fill="#FFF4E6"/><polygon points="6,-186 6,-20 96,-20" fill="${sail}"/><polygon points="-6,-170 -6,-20 -70,-20" fill="#FFF4E6"/></g>`;
  s += boat(land ? 1010 : 640, hz + 90, 0.65, '#C8465A', '#F26B5B') + boat(land ? 1250 : 820, hz + 170, 0.9, '#1F8F90', '#FFC857');
  // the quay, bottom left, with bollards and bunting
  const qx = land ? 0 : 0; const qy = land ? 800 : 1330; const qw = land ? 840 : 640;
  s += `<polygon points="${qx},${qy} ${qx + qw},${qy} ${qx + qw - 90},${VH} ${qx},${VH}" fill="#E3A98C"/><polygon points="${qx},${qy} ${qx + qw},${qy} ${qx + qw + 40},${qy + 34} ${qx},${qy + 34}" fill="#FFE2C6"/><polygon points="${qx + qw},${qy} ${qx + qw + 40},${qy + 34} ${qx + qw - 50},${VH} ${qx + qw - 90},${VH}" fill="#C8465A"/>`;
  for (let i = 0; i < 9; i += 1) s += `<line x1="${qx + i * (qw / 8)}" y1="${qy + 34}" x2="${qx + i * (qw / 8) - 30}" y2="${VH}" stroke="#C8465A" stroke-opacity="0.35" stroke-width="3"/>`;
  s += `<g><rect x="${qx + qw - 40}" y="${qy - 70}" width="16" height="74" fill="#C8465A"/><circle cx="${qx + qw - 32}" cy="${qy - 74}" r="11" fill="#FFC857"/><rect x="${qx + 30}" y="${qy - 60}" width="14" height="64" fill="#C8465A"/><circle cx="${qx + 37}" cy="${qy - 64}" r="10" fill="#FFC857"/></g>`;
  s += `<path class="pp-bunting" d="M${qx + 37},${qy - 60} Q${qx + qw / 2},${qy + 30} ${qx + qw - 32},${qy - 66}" stroke="#5A2A63" stroke-width="3" fill="none"/>`;
  for (let i = 1; i < 10; i += 1) { const t = i / 10; const px = (qx + 37) * (1 - t) * (1 - t) + 2 * (1 - t) * t * (qx + qw / 2) + t * t * (qx + qw - 32); const py = (qy - 60) * (1 - t) * (1 - t) + 2 * (1 - t) * t * (qy + 30) + t * t * (qy - 66); s += `<polygon class="pp-flagtri" points="${px - 13},${py} ${px + 13},${py} ${px},${py + 32}" fill="${['#F26B5B', '#2BB0A8', '#FFE9A8', '#FFF4E6', '#F5A27A'][i % 5]}"/>`; }
  if (land) {
    s += `<line x1="${towerX + 38}" y1="${hz - 440}" x2="${towerX + 40}" y2="200" stroke="#5A2A63" stroke-width="3"/><line x1="${peakX - 20}" y1="${hz - 350}" x2="${peakX - 70}" y2="150" stroke="#5A2A63" stroke-width="3"/>`;
    s += bannerSvg(towerX + 40, peakX - 70, 70, 26, 130, 112);
  } else {
    // portrait: the same hung silk as the landscape banner, two lines, 88 percent of the width of a phone, tied to two ropes
    const py = 330; const x0 = 170; const x1 = 770; const mid = 470; // low enough to clear the part a wide portrait screen crops from the top
    s += `<g class="pp-banner"><line x1="${x0}" y1="${py}" x2="${x0 - 40}" y2="-20" stroke="#5A2A63" stroke-width="5"/><line x1="${x1}" y1="${py}" x2="${x1 + 40}" y2="-20" stroke="#5A2A63" stroke-width="5"/>
      <path d="M${x0},${py} Q${mid},${py + 56} ${x1},${py} L${x1},${py + 330} Q${mid},${py + 386} ${x0},${py + 330}z" fill="#FFF4E6"/>
      <path d="M${x0},${py} Q${mid},${py + 56} ${x1},${py} L${x1},${py + 330} Q${mid},${py + 386} ${x0},${py + 330}z" fill="url(#cloth-p)"/>
      <path d="M${x0 + 14},${py + 22} Q${mid},${py + 76} ${x1 - 14},${py + 22} M${x0 + 14},${py + 308} Q${mid},${py + 364} ${x1 - 14},${py + 308}" stroke="#E8A93A" stroke-width="4" fill="none"/>
      <g fill="#E8A93A">${Array.from({ length: 10 }, (_, i) => { const t = (i + 0.5) / 10; const px2 = x0 + t * (x1 - x0); const py2 = py + 330 + 2 * 56 * t * (1 - t) + 2; return `<path d="M${px2 - 5},${py2}h10l-2 18h-6z"/>`; }).join('')}</g>
      <circle cx="${x0}" cy="${py}" r="11" fill="#FFC857"/><circle cx="${x1}" cy="${py}" r="11" fill="#FFC857"/></g>`;
    s += `<text class="pp-banner-text" font-size="132" x="${mid}" y="${py + 150}" text-anchor="middle">Princess</text><text class="pp-banner-text" font-size="150" x="${mid}" y="${py + 290}" text-anchor="middle">Path</text>`;
  }
  s += '</svg>';
  return s;
}
