// Materials and shared geometry for one chapter's look: crisp faceted stone, brass, wood, glass.
import * as THREE from 'three';
import { mix } from './tokens.js';
import { rng } from './anim.js';

export const TOP = 0.3; // slab thickness; a figure stands on this
const noiseCache = new Map();

/** A small value-noise greyscale texture: stone grain. */
export function grainTexture(seed = 3) {
  if (noiseCache.has(seed)) return noiseCache.get(seed);
  const n = 128;
  const c = document.createElement('canvas');
  c.width = n; c.height = n;
  const g = c.getContext('2d');
  const r = rng(seed);
  const cells = 16;
  const grid = Array.from({ length: cells * cells }, () => r());
  const img = g.createImageData(n, n);
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
    const fx = (x / n) * cells; const fy = (y / n) * cells;
    const x0 = Math.floor(fx); const y0 = Math.floor(fy);
    const tx = fx - x0; const ty = fy - y0;
    const a = (xx, yy) => grid[((yy + cells) % cells) * cells + ((xx + cells) % cells)];
    const v = (a(x0, y0) * (1 - tx) + a(x0 + 1, y0) * tx) * (1 - ty) + (a(x0, y0 + 1) * (1 - tx) + a(x0 + 1, y0 + 1) * tx) * ty;
    const fine = r() * 0.5;
    const val = Math.round(255 * (0.93 + 0.07 * (v * 0.65 + fine * 0.35)));
    const i = (y * n + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = val; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  noiseCache.set(seed, t);
  return t;
}

/** Rounded slab geometry: a 1 by 1 cell (a hair smaller, so seams show), 0.3 high, bevel 0.025, bottom darker. */
function slabGeometry(w = 0.94, d = 0.94, h = TOP, bevel = 0.025) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  g.computeVertexNormals();
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    const k = y < h * 0.3 ? 0.8 : 1;
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

const geoCache = new Map();
const shared = new WeakSet();
export function cached(key, make) {
  if (!geoCache.has(key)) { const geo = make(); geoCache.set(key, geo); shared.add(geo); }
  return geoCache.get(key);
}
/** Free what one scene made (its own geometries and materials); geometry shared through cached() stays. */
export function disposeTree(obj) {
  obj.traverse((c) => {
    if (c.geometry && !shared.has(c.geometry)) c.geometry.dispose();
    const m = c.material;
    if (m) for (const x of Array.isArray(m) ? m : [m]) { for (const k of ['map', 'emissiveMap', 'alphaMap']) x[k]?.dispose?.(); x.uniforms && Object.values(x.uniforms).forEach((u) => u.value?.isTexture && u.value.dispose()); x.dispose?.(); }
  });
}
export const slabGeo = () => cached('slab', () => slabGeometry());

export function createKit(L) {
  const grain = grainTexture(3);
  const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
  const stoneTop = mix(L.stone.top, '#000000', 0.04);
  const kit = {
    L,
    grain,
    stone: lambert(stoneTop, { map: grain, vertexColors: true }),
    stoneAlt: lambert(mix(L.stone.top, L.stone.lit, 0.5), { map: grain, vertexColors: true }),
    stoneFlat: lambert(stoneTop, { map: grain }),
    stoneAltFlat: lambert(mix(L.stone.top, L.stone.lit, 0.5), { map: grain }),
    pillar: lambert(mix(L.stone.lit, L.stone.shade, 0.35), { map: grain }),
    plinth: lambert(L.plinth, { map: grain }),
    rock: lambert(L.rock),
    padStone: lambert(mix(L.stone.top, '#FFFFFF', 0.3), { map: grain }),
    brass: lambert('#E8A93A'),
    brassLight: lambert('#FFC857'),
    wood: lambert(mix('#C8465A', L.stone.top, 0.2)),
    woodLight: lambert(mix('#F5A27A', L.stone.top, 0.3)),
    cream: lambert('#FFF4E6'),
    roof: lambert(L.roof),
    flag: lambert(L.flag, { side: THREE.DoubleSide }),
    wall: lambert(mix(L.stone.top, '#FFF4E6', 0.4), { map: grain }),
    wallShade: lambert(mix(L.stone.lit, '#FFF4E6', 0.25), { map: grain }),
    teal: lambert('#1F8F90'),
    tealDark: lambert('#0E5E66'),
    plum: lambert('#5A2A63'),
    plumLight: lambert('#8E5AA8'),
    glass: new THREE.MeshBasicMaterial({ color: '#FFE9A8' }),
    glassNight: new THREE.MeshBasicMaterial({ color: '#FFD27A' }),
    leaf: lambert(mix('#2BB0A8', L.stone.lit, 0.15)),
    leafDark: lambert('#1F8F90'),
    trunk: lambert('#5A2A63'),
    edge: new THREE.LineBasicMaterial({ color: '#FFF4E6', transparent: true, opacity: 0.22 }),
    shadowBlob: null,
  };
  kit.shadowBlob = shadowTexture();
  return kit;
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(58,29,74,0.55)');
  gr.addColorStop(1, 'rgba(58,29,74,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  return t;
}

/** A soft contact shadow quad under a figure or prop. */
export function contactShadow(kit, size = 0.8, opacity = 0.7) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: kit.shadowBlob, transparent: true, depthWrite: false, opacity }));
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 2;
  return m;
}

/** Add shadows to everything under a node. */
export function shade(node, cast = true, receive = true) {
  node.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return node;
}

/** Cream edge lines on a mesh, so facets catch the light. */
export function edged(mesh, kit, angle = 35) {
  const e = new THREE.LineSegments(cached(`e:${mesh.geometry.uuid}`, () => new THREE.EdgesGeometry(mesh.geometry, angle)), kit.edge);
  mesh.add(e);
  return mesh;
}
