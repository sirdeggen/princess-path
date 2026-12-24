// Hand-built SVG art that paints in the first frame: Audrey as a flat-faceted figure (same girl as the 3D one: golden
// ponytail, circlet, teal tunic, plum cloak, lantern), the silk banner, and the title picture itself.
import { mix } from '../scene/tokens.js';

const tri = (pts, fill) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${fill}"/>`;

/**
 * Audrey, 0..220 wide, 0..440 tall in her own box (feet at the bottom). The same girl as the 3D figure: golden ponytail
 * with a coral ribbon, a thin gold circlet, small dark eyes, a teal bell dress with a gold belt and cream hem, puffed
 * sleeves, plum leggings, coral boots, and the lantern in her right hand. Shading is faceted, in steps, never a half split.
 */
export function audreySvg({ mood = 'idle', id = 'aud' } = {}) {
  const skin = '#F2D0B1'; const skinS = '#E2B896'; const hair = '#E2BD5F'; const hairS = '#C79B3E'; const hairL = '#F4D98A';
  const t1 = '#58CDC2'; const t2 = '#2BB0A8'; const t3 = '#239C98'; const t4 = '#1B7F82';
  const poly = (pts, fill, extra = '') => `<polygon points="${pts.map((q) => q.join(',')).join(' ')}" fill="${fill}" ${extra}/>`;
  const mouth = mood === 'glad' ? '<path d="M93 188q17 20 34 0z" fill="#7A2E36"/>' : '<path d="M96 188q14 11 28 0" stroke="#8A3F3A" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
  const eye = (x) => `<ellipse cx="${x}" cy="150" rx="10.5" ry="12.5" fill="#3B2420"/><ellipse cx="${x}" cy="154" rx="7.5" ry="7" fill="#7A503C"/><circle cx="${x + 3.6}" cy="145" r="3.8" fill="#fff"/><circle cx="${x - 3.6}" cy="158" r="1.8" fill="#fff"/>`;
  return `<svg class="pp-audrey" id="${id}" viewBox="0 0 220 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Audrey, the princess, with her lantern">
    <ellipse cx="112" cy="428" rx="70" ry="9" fill="#3A1D4A" opacity="0.28"/>
    <!-- ponytail, behind -->
    <g>${poly([[150, 78], [186, 56], [200, 92], [192, 134], [172, 160], [160, 126]], hair)}${poly([[150, 78], [186, 56], [178, 100], [160, 126]], hairL, 'opacity="0.7"')}${poly([[192, 134], [172, 160], [186, 176], [204, 150], [200, 92]], hairS)}</g>
    <!-- legs and boots -->
    <rect x="86" y="356" width="20" height="40" fill="#5A2A63"/><rect x="114" y="356" width="20" height="40" fill="#5A2A63"/>
    <path d="M78 392h32v18q0 10-12 10H80q-10 0-8-12z" fill="#F26B5B"/><path d="M110 392h32v18q2 12-8 12h-18q-10 0-12-10z" fill="#E35A4C"/>
    <path d="M72 414h40v8H70zM110 414h42v8h-44z" fill="#FFF4E6"/>
    <!-- dress: facets from light to shade -->
    ${poly([[84, 222], [104, 222], [100, 376], [58, 376]], t1)}${poly([[104, 222], [118, 222], [120, 376], [100, 376]], t2)}${poly([[118, 222], [138, 222], [164, 376], [120, 376]], t3)}${poly([[130, 222], [138, 222], [164, 376], [148, 376]], t4)}
    <path d="M70 288q40 14 80 0v12q-40 14-80 0z" fill="#E8A93A"/>
    <path d="M56 368h108l-4 14H60z" fill="#FFF4E6"/>
    <!-- collar and neck -->
    <rect x="98" y="196" width="24" height="30" fill="${skin}"/><ellipse cx="110" cy="224" rx="28" ry="11" fill="#FFF4E6"/><circle cx="110" cy="238" r="5" fill="#E8A93A"/>
    <!-- left arm (her left, our right is the lantern arm) -->
    <circle cx="80" cy="244" r="19" fill="${t2}"/><circle cx="76" cy="240" r="9" fill="${t1}" opacity="0.8"/>
    <path d="M66 250q-10 34-8 62l20 3q0-30 6-58z" fill="${t3}"/><path d="M66 250q-10 34-8 62l8 1q-2-30 8-60z" fill="${t2}"/>
    <rect x="54" y="306" width="28" height="11" rx="4" fill="#FFF4E6"/><circle cx="66" cy="326" r="11" fill="${skin}"/><circle cx="70" cy="330" r="6" fill="${skinS}" opacity="0.6"/>
    <circle cx="140" cy="244" r="19" fill="${t3}"/><circle cx="136" cy="240" r="9" fill="${t2}" opacity="0.8"/>
    <path d="M146 250q14 34 14 62l-20 3q-2-30-8-58z" fill="${t3}"/><path d="M146 250q14 34 14 62l-8 1q0-30-12-60z" fill="${t2}"/>
    <rect x="138" y="306" width="28" height="11" rx="4" fill="#FFF4E6"/><circle cx="152" cy="326" r="11" fill="${skin}"/>
    <!-- lantern hanging from her fingers -->
    <g class="pp-lantern"><path d="M154 332v12" stroke="#E8A93A" stroke-width="3"/><path d="M142 352q12-18 24 0" stroke="#E8A93A" stroke-width="3" fill="none"/><path d="M142 356l12-10 12 10z" fill="#E8A93A"/><path d="M144 356h20l-3 28h-14z" fill="#FFE9A8"/><path d="M144 356h9v28h-6z" fill="#FFF8D8"/><rect x="142" y="382" width="24" height="7" fill="#E8A93A"/><circle cx="154" cy="370" r="38" fill="#FFD27A" opacity="0.26"/><circle cx="154" cy="370" r="22" fill="#FFE08A" opacity="0.36"/></g>
    <!-- head: round, with faceted cheeks -->
    <ellipse cx="110" cy="136" rx="62" ry="60" fill="${skin}"/>
    ${poly([[52, 150], [70, 196], [110, 204], [96, 168]], skinS, 'opacity="0.28"')}${poly([[168, 150], [150, 196], [110, 204], [124, 168]], skinS, 'opacity="0.2"')}
    <!-- hair: cap, fringe and side locks, all in steps of tone -->
    ${poly([[48, 140], [50, 96], [70, 64], [110, 52], [150, 64], [172, 96], [172, 140], [160, 112], [140, 100], [120, 108], [100, 100], [80, 108], [62, 112]], hair)}
    ${poly([[70, 64], [110, 52], [96, 96], [82, 104], [62, 112], [50, 96]], hairL, 'opacity="0.75"')}
    ${poly([[110, 52], [150, 64], [172, 96], [160, 112], [140, 100], [128, 84]], hairS, 'opacity="0.55"')}
    ${poly([[50, 120], [60, 120], [58, 170], [48, 168]], hair)}${poly([[160, 120], [170, 120], [172, 168], [162, 170]], hairS)}
    <path d="M56 86q54-40 108 0" stroke="#FFC857" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M140 66q8-4 14 2" stroke="#F26B5B" stroke-width="9" fill="none" stroke-linecap="round"/>
    ${eye(86)}${eye(134)}
    <path d="M72 128q14-8 28 0M120 128q14-8 28 0" stroke="#6B4636" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="68" cy="172" r="11" fill="#F5A08F" opacity="0.42"/><circle cx="152" cy="172" r="11" fill="#F5A08F" opacity="0.42"/>
    <ellipse cx="110" cy="172" rx="3" ry="2.6" fill="#BE7864" opacity="0.6"/>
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

/**
 * The name on its silk banner as a picture of its own (740 by 200 units), hung by two ropes that run up out of the
 * top of the WINDOW. It belongs to the window, so a wide window never crops it away with the top of the scene.
 */
export function bannerOverlay() {
  return `<svg class="pp-title-banner" viewBox="0 0 740 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="overflow:visible">
    <defs><linearGradient id="cloth-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.9"/><stop offset="1" stop-color="#F5D9BE" stop-opacity="0.55"/></linearGradient></defs>
    <g class="pp-ropes"><line class="up" x1="0" y1="0" x2="-40" y2="-3000" stroke="#5A2A63" stroke-width="3"/><line class="up" x1="740" y1="0" x2="780" y2="-3000" stroke="#5A2A63" stroke-width="3"/><line class="tie" x1="740" y1="80" x2="740" y2="80" stroke="#5A2A63" stroke-width="3"/></g>
    ${bannerSvg(0, 740, 0, 26, 130, 112)}
  </svg>`;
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
  // two gulls glide across the sky band (CSS, off when motion is reduced)
  const gull = (x, y, k, d) => `<path class="pp-gull" style="animation-delay:${d}s" d="M${x - 16 * k},${y} q${8 * k},${-9 * k} ${16 * k},0 q${8 * k},${-9 * k} ${16 * k},0" stroke="#5A2A63" stroke-width="${3 * k}" fill="none" stroke-linecap="round" opacity="0.75"/>`;
  s += `<g class="pp-gulls">${gull(land ? 300 : 120, hz - 330, 1, 0)}${gull(land ? 360 : 190, hz - 300, 0.7, -3)}</g>`;
  // the quay, bottom left, with bollards and bunting
  const qx = land ? 0 : 0; const qy = land ? 800 : 1330; const qw = land ? 840 : 640;
  s += `<polygon points="${qx},${qy} ${qx + qw},${qy} ${qx + qw - 90},${VH} ${qx},${VH}" fill="#E3A98C"/><polygon points="${qx},${qy} ${qx + qw},${qy} ${qx + qw + 40},${qy + 34} ${qx},${qy + 34}" fill="#FFE2C6"/><polygon points="${qx + qw},${qy} ${qx + qw + 40},${qy + 34} ${qx + qw - 50},${VH} ${qx + qw - 90},${VH}" fill="#C8465A"/>`;
  for (let i = 0; i < 9; i += 1) s += `<line x1="${qx + i * (qw / 8)}" y1="${qy + 34}" x2="${qx + i * (qw / 8) - 30}" y2="${VH}" stroke="#C8465A" stroke-opacity="0.35" stroke-width="3"/>`;
  s += `<g><rect x="${qx + qw - 40}" y="${qy - 70}" width="16" height="74" fill="#C8465A"/><circle cx="${qx + qw - 32}" cy="${qy - 74}" r="11" fill="#FFC857"/><rect x="${qx + 30}" y="${qy - 60}" width="14" height="64" fill="#C8465A"/><circle cx="${qx + 37}" cy="${qy - 64}" r="10" fill="#FFC857"/></g>`;
  s += `<path class="pp-bunting" d="M${qx + 37},${qy - 60} Q${qx + qw / 2},${qy + 30} ${qx + qw - 32},${qy - 66}" stroke="#5A2A63" stroke-width="3" fill="none"/>`;
  for (let i = 1; i < 10; i += 1) { const t = i / 10; const px = (qx + 37) * (1 - t) * (1 - t) + 2 * (1 - t) * t * (qx + qw / 2) + t * t * (qx + qw - 32); const py = (qy - 60) * (1 - t) * (1 - t) + 2 * (1 - t) * t * (qy + 30) + t * t * (qy - 66); s += `<polygon class="pp-flagtri" style="animation-delay:${(-i * 0.37).toFixed(2)}s" points="${px - 13},${py} ${px + 13},${py} ${px},${py + 32}" fill="${['#F26B5B', '#2BB0A8', '#FFE9A8', '#FFF4E6', '#F5A27A'][i % 5]}"/>`; }
  if (!land) {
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
