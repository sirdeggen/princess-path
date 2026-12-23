// The CSS and SVG layers around the WebGL canvas: sky gradient, sun or moon and its halo, stars, far silhouettes with
// straight facet edges, drifting mist bands (behind), and front fog, vignette, light shaft and print grain (in front).
import { lightFor, mix, rgba } from './tokens.js';
import { rng } from './anim.js';

const W = 1600;

function ridge(r, base, amp, step, jag = 1) {
  const pts = [];
  let y = base;
  for (let x = -step; x <= W + step; x += step * (0.7 + r() * 0.6)) {
    y = base - amp * (0.15 + r() * 0.85 * jag);
    pts.push([x, y]);
  }
  return pts;
}
const poly = (pts, bottom, fill, extra = '') => `<polygon points="${[[pts[0][0], bottom], ...pts, [pts[pts.length - 1][0], bottom]].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" ${extra}/>`;

/** Far silhouettes for a chapter. Returns the inner SVG markup in a 1600 x 400 viewBox, horizon at the bottom. */
export function silhouettes(n, L) {
  const r = rng(n * 977 + 5);
  const fog = L.fog; const ink = '#3A1D4A';
  const c = (t) => mix(fog, ink, t);
  let out = '';
  if (n === 1) {
    out += poly(ridge(r, 330, 60, 120, 0.9), 400, c(0.16));
    out += poly(ridge(r, 372, 36, 90, 0.8), 400, c(0.24));
    // a far lighthouse and two sails
    out += `<g fill="${c(0.3)}"><polygon points="1180,372 1196,250 1224,250 1240,372"/><rect x="1194" y="232" width="32" height="20"/><polygon points="1190,232 1210,205 1230,232"/></g>`;
    out += `<g fill="${c(0.2)}"><polygon points="300,384 340,384 322,336"/><polygon points="420,386 450,386 436,350"/></g>`;
    out += `<rect x="0" y="388" width="${W}" height="12" fill="${c(0.1)}"/>`;
  } else if (n === 2) {
    for (let k = 0; k < 3; k += 1) {
      const pts = []; let y = 300 - k * 26; let x = -40;
      while (x < W + 60) { pts.push([x, y]); x += 90 + r() * 70; pts.push([x, y]); y += (r() - 0.45) * 46; y = Math.max(150, Math.min(380, y)); }
      out += poly(pts, 400, c(0.1 + k * 0.1));
    }
    out += `<g fill="${c(0.28)}">${Array.from({ length: 26 }, () => { const x = r() * W; const y = 300 + r() * 80; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(7 + r() * 8).toFixed(0)}"/>`; }).join('')}</g>`;
  } else if (n === 3) {
    out += poly(ridge(r, 340, 46, 70, 1), 400, c(0.14));
    // arcades
    let arches = '';
    for (let i = 0; i < 9; i += 1) arches += `<path d="M${180 + i * 56},392 V342 a20,20 0 0 1 36,0 V392 Z" fill="${c(0.2)}"/>`;
    for (let i = 0; i < 7; i += 1) arches += `<path d="M${1000 + i * 56},392 V330 a20,20 0 0 1 36,0 V392 Z" fill="${c(0.24)}"/>`;
    out += arches + `<rect x="170" y="334" width="520" height="10" fill="${c(0.2)}"/><rect x="990" y="322" width="410" height="10" fill="${c(0.24)}"/>`;
    out += poly(ridge(r, 380, 30, 40, 1), 400, c(0.3));
  } else if (n === 4) {
    out += poly(ridge(r, 360, 40, 140, 0.8), 400, c(0.14));
    for (let i = 0; i < 9; i += 1) {
      const x = 90 + i * 175 + r() * 60; const w = 40 + r() * 36; const h = 70 + r() * 190; const col = c(0.12 + r() * 0.12);
      out += `<g fill="${col}"><rect x="${x}" y="${390 - h}" width="${w}" height="${h}"/><polygon points="${x - 5},${390 - h} ${x + w / 2},${390 - h - 38} ${x + w + 5},${390 - h}"/></g>`;
      out += `<g fill="#FFD27A">${Array.from({ length: 3 }, (_, k) => (r() > 0.4 ? `<rect x="${x + w / 2 - 3}" y="${390 - h + 18 + k * 26}" width="6" height="10"/>` : '')).join('')}</g>`;
    }
    out += `<path d="M380,205 Q560,250 740,205 M1100,230 Q1250,262 1420,224" stroke="${c(0.3)}" stroke-width="5" fill="none"/>`;
  } else {
    out += poly([[ -40, 400 ], [120, 250], [230, 320], [380, 170], [520, 300], [640, 230], [800, 330], [980, 150], [1120, 300], [1260, 210], [1400, 310], [1520, 190], [1640, 400]], 400, c(0.14));
    out += `<g fill="${mix(fog, '#FFFFFF', 0.45)}"><polygon points="380,170 345,215 372,205 392,225 415,208 405,200"/><polygon points="980,150 935,205 968,196 992,218 1020,198 1006,190"/><polygon points="1520,190 1495,222 1516,214 1535,228 1548,214"/></g>`;
    out += poly(ridge(r, 380, 70, 110, 1), 400, c(0.26));
    out += `<g fill="#FFD27A"><circle cx="300" cy="372" r="3"/><circle cx="520" cy="376" r="3"/><circle cx="1180" cy="370" r="3"/><circle cx="1400" cy="376" r="3"/></g>`;
  }
  return out;
}

/** The thin aurora over Beacon Peak: three soft curtains, teal through plum to rose, drifting very slowly. */
function auroraSvg() {
  const curtain = (d, id, c0, c1, dur, dy) => `<path d="${d}" fill="url(#${id})" class="pp-aur" style="animation-duration:${dur}s;animation-delay:${dy}s"/>`;
  return `<svg class="pp-aurora" viewBox="0 0 1600 700" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs>
    <linearGradient id="au1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3EE0C8" stop-opacity="0"/><stop offset="0.45" stop-color="#3EE0C8" stop-opacity="0.75"/><stop offset="1" stop-color="#C77DD0" stop-opacity="0"/></linearGradient>
    <linearGradient id="au2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9A7BE0" stop-opacity="0"/><stop offset="0.5" stop-color="#B58BE6" stop-opacity="0.6"/><stop offset="1" stop-color="#FF8FB0" stop-opacity="0"/></linearGradient>
    <filter id="aub"><feGaussianBlur stdDeviation="16"/></filter></defs><g filter="url(#aub)">
    ${curtain('M-50,260 C150,120 330,300 560,170 S940,90 1180,220 S1500,140 1680,230 L1680,470 C1450,400 1250,520 1010,430 S650,360 420,470 S100,400 -50,470Z', 'au1', 0, 0, 38, 0)}
    ${curtain('M-50,330 C200,210 380,380 640,250 S1020,200 1260,300 S1520,260 1680,320 L1680,540 C1400,470 1200,590 960,500 S560,450 300,550 S60,480 -50,540Z', 'au2', 0, 0, 52, -9)}
    </g></svg>`;
}

function starsHtml(count, seed) {
  const r = rng(seed);
  const groups = [[], [], []];
  for (let i = 0; i < count; i += 1) {
    const px = 1.2 + r() * 2.2; // 1.2 to 3.4 px
    const hot = r() > 0.82;
    groups[i % 3].push(`<i style="left:${(r() * 100).toFixed(1)}%;top:${(r() * 62).toFixed(1)}%;width:${px.toFixed(1)}px;height:${px.toFixed(1)}px;opacity:${(0.45 + r() * 0.55).toFixed(2)};${hot ? 'box-shadow:0 0 6px 2px rgba(255,244,214,0.7)' : ''}"></i>`);
  }
  return groups.map((g, i) => `<div class="g g${i}">${g.join('')}</div>`).join('');
}

const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1.1 -0.1"/></filter><rect width="160" height="160" filter="url(#n)"/></svg>')}")`;

export function createSky(host, { reduced = false } = {}) {
  const back = document.createElement('div');
  back.className = 'pp-sky';
  back.setAttribute('aria-hidden', 'true');
  const front = document.createElement('div');
  front.className = 'pp-front';
  front.setAttribute('aria-hidden', 'true');
  front.innerHTML = '<div class="pp-fog"></div><div class="pp-vignette"></div><div class="pp-shaft"></div><div class="pp-grain"></div>';
  front.querySelector('.pp-grain').style.backgroundImage = GRAIN;
  host.prepend(back);
  host.appendChild(front);
  let current = null; let n = 0; let bodyAt = null;
  const sky = {
    back, front,
    /** Show chapter n's sky. mode 'puzzle' moves the sun up out of the way of the island. Cross-fades over 2 s. */
    set(num, { mode = 'wide', fast = false } = {}) {
      const L = lightFor(num);
      if (current && n === num && sky.mode === mode) return;
      n = num; sky.mode = mode; host.dataset.ch = String(num);
      const layer = document.createElement('div');
      layer.className = 'pp-skylayer';
      const b = L.body;
      const by = mode === 'puzzle' ? Math.min(b.y, b.y * 0.8, 0.3) : b.y;
      const bx = mode === 'puzzle' && num === 3 ? 0.5 : b.x;
      bodyAt = { x: bx, y: by };
      const night = num >= 4;
      layer.style.cssText = `--sx:${(bx * 100).toFixed(1)}%;--sy:${(by * 100).toFixed(1)}%;--sr:${b.r};background:linear-gradient(to bottom,${L.sky[0]} 0%,${L.sky[1]} 55%,${L.sky[2]} 100%)`;
      const hor = mode === 'puzzle' ? 'bottom:60%' : 'bottom:55%';
      layer.innerHTML = `
        <div class="pp-halo" style="background:radial-gradient(circle at var(--sx) var(--sy),${rgba(b.color, 0.55)} 0,${rgba(b.color, 0.28)} 9%,${rgba(b.color, 0.1)} 24%,transparent 46%)"></div>
        ${night ? `<div class="pp-stars">${starsHtml(num === 5 ? 140 : 80, num * 31)}</div>` : ''}
        <div class="pp-body ${b.kind}" style="left:var(--sx);top:var(--sy);width:calc(var(--sr)*100vmin*1.1);height:calc(var(--sr)*100vmin*1.1);background:${b.kind === 'sun' ? `radial-gradient(circle,#FFFDF0 0,${b.color} 55%,${rgba(b.color, 0.0)} 72%)` : `radial-gradient(circle at 35% 40%,#FFFFF4 0,${b.color} 60%,${mix(b.color, '#8E5AA8', 0.4)} 100%)`}"></div>
        ${b.kind === 'moon' && num === 4 ? `<div class="pp-body shade" style="left:calc(var(--sx) + var(--sr)*100vmin*0.28);top:calc(var(--sy) - var(--sr)*100vmin*0.1);width:calc(var(--sr)*100vmin*1.1);height:calc(var(--sr)*100vmin*1.1);background:${mix(L.sky[0], L.sky[1], 0.35)}"></div>` : ''}
        <svg class="pp-sil" style="${hor}" viewBox="0 0 ${W} 400" preserveAspectRatio="xMidYMax slice">${silhouettes(num, L)}</svg>
        ${num === 4 ? `<div class="pp-glow" style="${hor};height:30%;margin-bottom:-6%;background:radial-gradient(ellipse 70% 100% at 62% 100%,rgba(255,150,110,0.75),rgba(240,96,128,0.38) 42%,transparent 72%)"></div>` : ''}
        ${num === 5 ? auroraSvg() + `<div class="pp-glow" style="${hor};height:22%;margin-bottom:-4%;background:radial-gradient(ellipse 80% 100% at 50% 100%,rgba(255,150,170,0.5),rgba(210,110,150,0.25) 45%,transparent 72%)"></div>` : ''}
        <div class="pp-mist m1" style="${hor};background:linear-gradient(transparent,${rgba(L.fog, 0.3)} 50%,transparent)"></div>
        <div class="pp-mist m2" style="${mode === 'puzzle' ? 'bottom:52%' : 'bottom:47%'};background:linear-gradient(transparent,${rgba(L.fog, 0.22)} 50%,transparent)"></div>`;
      layer.classList.toggle('still', reduced);
      back.appendChild(layer);
      const old = current;
      current = layer;
      layer.style.opacity = old && !fast && !reduced ? '0' : '1';
      layer.style.transition = `opacity ${reduced || fast ? 0.2 : 2}s ease`;
      if (old) {
        requestAnimationFrame(() => requestAnimationFrame(() => { layer.style.opacity = '1'; }));
        setTimeout(() => old.remove(), (reduced || fast ? 0.3 : 2.2) * 1000);
      }
      front.style.setProperty('--fog', L.fog);
      front.style.setProperty('--ink', '#2A1631');
      const shaft = front.querySelector('.pp-shaft');
      shaft.style.background = `linear-gradient(${bx < 0.5 ? 115 : 245}deg,transparent 30%,${rgba(b.color, night ? 0.1 : 0.2)} 48%,transparent 62%)`;
      host.style.setProperty('--sky-low', L.sky[2]);
    },
    get body() { return bodyAt; },
    dispose() { back.remove(); front.remove(); },
  };
  return sky;
}
