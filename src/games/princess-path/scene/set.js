// Set dressing: the island plinth, the goal props (boat, lighthouse, wheel, loom, beacons), and what stands around
// each chapter's island (sea and boats, terraces, lake and reeds, the plum tower, the snow ridge).
import * as THREE from 'three';
import { cloudSea, rippleRing, waterPlane } from './water.js';
import { box, mesh } from './build.js';
import { TOP, cached, contactShadow, shade } from './kit.js';
import { glowTexture } from './figures.js';
import { mix } from './tokens.js';
import { rng } from './anim.js';
import { TIME } from './glow.js';
import { platformTiles, tileRects } from '../fit.js';

export const GROUND = -0.5; // top of the plinth

const lam = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...extra });
const cone = (r, h, seg, mat) => new THREE.Mesh(cached(`cone:${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg)), mat);
const cyl = (rt, rb, h, seg, mat) => new THREE.Mesh(cached(`cyl:${rt}:${rb}:${h}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat);

/** The island: an octagonal plinth around the footprint, a faceted rock cone beneath, edging stones. */
export function plinth(kit, ext, { margin = 0.75, thick = 0.5 } = {}) {
  const g = new THREE.Group();
  const w = ext.w + margin * 2; const d = ext.d + margin * 2; const c = Math.min(w, d) * 0.22;
  const oct = (inset) => { const x0 = -w / 2 + inset; const x1 = w / 2 - inset; const z0 = -d / 2 + inset; const z1 = d / 2 - inset; const k = Math.max(0.05, c - inset * 0.4); const sh = new THREE.Shape(); sh.moveTo(x0 + k, z0); sh.lineTo(x1 - k, z0); sh.lineTo(x1, z0 + k); sh.lineTo(x1, z1 - k); sh.lineTo(x1 - k, z1); sh.lineTo(x0 + k, z1); sh.lineTo(x0, z1 - k); sh.lineTo(x0, z0 + k); sh.closePath(); return sh; };
  const geo = new THREE.ExtrudeGeometry(oct(0), { depth: thick, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(geo, kit.plinth); top.position.y = GROUND - thick; top.receiveShadow = true; top.castShadow = true;
  g.add(top);
  // a raised curb of paler stone around the edge
  const curbShape = oct(0.04); const hole = oct(0.2); curbShape.holes.push(new THREE.Path(hole.getPoints().reverse()));
  const curbGeo = new THREE.ExtrudeGeometry(curbShape, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
  curbGeo.rotateX(-Math.PI / 2);
  const curb = new THREE.Mesh(curbGeo, kit.wall); curb.position.y = GROUND + 0.0; curb.castShadow = true; curb.receiveShadow = true;
  g.add(curb);
  // the rock
  const r = Math.min(w, d) * 0.5;
  const rock = new THREE.Mesh(cached(`rock:${r.toFixed(2)}`, () => { const k = new THREE.ConeGeometry(r * 0.95, 2.6, 7); k.rotateX(Math.PI); return k; }), kit.rock);
  rock.position.y = GROUND - thick - 1.3; rock.castShadow = true; rock.rotation.y = 0.3;
  const rock2 = new THREE.Mesh(cached('rock2', () => { const k = new THREE.ConeGeometry(0.9, 1.7, 6); k.rotateX(Math.PI); return k; }), kit.pillar); rock2.position.set(r * 0.28, GROUND - thick - 1.9, -r * 0.2);
  g.add(rock, rock2);
  // posts at the far corners with a string of tiny flags between them
  const posts = [[-w / 2 + c * 0.55, -d / 2 + 0.2], [w / 2 - c * 0.55, -d / 2 + 0.2], [-w / 2 + 0.2, d / 2 - c * 0.55]];
  const pm = [];
  for (const [x, z] of posts) { const p = box(0.07, 0.95, 0.07, kit.wood, x, GROUND, z); const cap = new THREE.Mesh(cached('postcap', () => new THREE.SphereGeometry(0.07, 6, 4)), kit.brassLight); cap.position.set(x, GROUND + 1.0, z); g.add(p, cap); pm.push(new THREE.Vector3(x, GROUND + 0.95, z)); }
  g.add(bunting(kit, pm[0], pm[1], 9), bunting(kit, pm[0], pm[2], 9));
  if (kit.L.body.kind === 'moon') for (const p of pm) { const hs = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFD27A', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); hs.scale.set(0.8, 0.8, 1); hs.position.copy(p).add(new THREE.Vector3(0, 0.08, 0)); g.add(hs); }
  g.userData.top = GROUND;
  return g;
}

/** The island of one puzzle: a slab that hugs the road (see fit.platformTiles), a curb, hanging rock, posts and flags. */
export function islet(kit, puzzle, { thick = 0.5 } = {}) {
  const g = new THREE.Group();
  const tiles = platformTiles(puzzle);
  const has = (i, j) => tiles.has(`${i},${j}`);
  const pos = (i) => i * 0.5 - 0.25; // centre of tile i
  for (const r of tileRects(tiles)) {
    const top = box(r.x1 - r.x0, thick, r.z1 - r.z0, kit.plinth, (r.x0 + r.x1) / 2, GROUND - thick, (r.z0 + r.z1) / 2);
    top.receiveShadow = true; top.castShadow = true; g.add(top);
  }
  // curb: a low pale edge on every side that has no neighbour, runs merged
  const T = [...tiles].map((k) => k.split(',').map(Number));
  const run = (list, along, across, mk) => {
    const by = new Map();
    for (const t of list) { const key = t[across]; if (!by.has(key)) by.set(key, []); by.get(key).push(t[along]); }
    for (const [key, vals] of by) { vals.sort((a, b) => a - b); let s0 = vals[0]; let prev = s0; for (let n = 1; n <= vals.length; n += 1) { const v = vals[n]; if (v !== prev + 1) { mk(s0, prev, key); s0 = v; } prev = v; } }
  };
  const curb = (x, z, w, d) => { const c = box(w, 0.13, d, kit.wall, x, GROUND, z); c.castShadow = true; c.receiveShadow = true; g.add(c); };
  const t = 0.1;
  run(T.filter(([i, j]) => !has(i, j - 1)), 0, 1, (a, b, j) => curb(((a + b) * 0.25 - 0.25) , j * 0.5 - 0.5 + t / 2, (b - a + 1) * 0.5, t));
  run(T.filter(([i, j]) => !has(i, j + 1)), 0, 1, (a, b, j) => curb(((a + b) * 0.25 - 0.25), j * 0.5 - t / 2, (b - a + 1) * 0.5, t));
  run(T.filter(([i, j]) => !has(i - 1, j)), 1, 0, (a, b, i) => curb(i * 0.5 - 0.5 + t / 2, ((a + b) * 0.25 - 0.25), t, (b - a + 1) * 0.5));
  run(T.filter(([i, j]) => !has(i + 1, j)), 1, 0, (a, b, i) => curb(i * 0.5 - t / 2, ((a + b) * 0.25 - 0.25), t, (b - a + 1) * 0.5));
  // rock hanging underneath, a few faceted cones of different depth
  const rk = rng(T.length * 7 + 3);
  for (const [i, j] of T) {
    if ((i + 2 * j) % 4 !== 0) continue;
    const depth = 1.1 + rk() * 1.5; const r = 0.62 + rk() * 0.2;
    const cn = new THREE.Mesh(cached(`rockc:${r.toFixed(2)}:${depth.toFixed(2)}`, () => { const k = new THREE.ConeGeometry(r, depth, 6); k.rotateX(Math.PI); return k; }), kit.rock);
    cn.position.set(pos(i), GROUND - thick - depth / 2 + 0.02, pos(j)); cn.rotation.y = rk() * 3; cn.castShadow = true; g.add(cn);
  }
  // posts at the far corners (least x plus z, most x minus z, most z minus x) with strings of flags between them
  const far = (score) => { let best = null; for (const [i, j] of T) { const v = score(i, j); if (!best || v > best.v) best = { v, i, j }; } return best; };
  const a = far((i, j) => -(i + j) * 4 + (i - j) * 0.01); const b = far((i, j) => (i - j) * 4 - (i + j) * 0.01); const c = far((i, j) => (j - i) * 4 - (i + j) * 0.01);
  const posts = [[a.i * 0.5 - 0.5 + 0.12, a.j * 0.5 - 0.5 + 0.12], [b.i * 0.5 + 0.0 - 0.12, b.j * 0.5 - 0.5 + 0.12], [c.i * 0.5 - 0.5 + 0.12, c.j * 0.5 - 0.12]];
  const pm = [];
  for (const [x, z] of posts) { const p = box(0.07, 0.95, 0.07, kit.wood, x, GROUND, z); const cap = new THREE.Mesh(cached('postcap', () => new THREE.SphereGeometry(0.07, 6, 4)), kit.brassLight); cap.position.set(x, GROUND + 1.0, z); g.add(p, cap); pm.push(new THREE.Vector3(x, GROUND + 0.95, z)); }
  g.add(bunting(kit, pm[0], pm[1], Math.max(5, Math.round(pm[0].distanceTo(pm[1]) * 1.6))), bunting(kit, pm[0], pm[2], Math.max(5, Math.round(pm[0].distanceTo(pm[2]) * 1.6))));
  if (kit.L.body.kind === 'moon') for (const p of pm) { const hs = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFD27A', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); hs.scale.set(0.8, 0.8, 1); hs.position.copy(p).add(new THREE.Vector3(0, 0.08, 0)); g.add(hs); }
  g.userData.top = GROUND;
  return g;
}

/** A string of small triangular flags in the chapter's colours. */
export function bunting(kit, a, b, n = 8) {
  const g = new THREE.Group();
  const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= 0.32;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  const cols = [kit.L.roof, kit.L.flag, '#FFE9A8', '#FFF4E6', kit.L.stone.lit];
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.012, 4), new THREE.MeshBasicMaterial({ color: '#5A2A63' })));
  const tri = cached('flagtri', () => { const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([-0.09, 0, 0, 0.09, 0, 0, 0, -0.2, 0], 3)); t.setIndex([0, 1, 2]); t.computeVertexNormals(); return t; });
  for (let i = 1; i < n; i += 1) {
    const t = i / n; const p = curve.getPoint(t); const q = curve.getPoint(Math.min(1, t + 0.02));
    const f = new THREE.Mesh(tri, new THREE.MeshLambertMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide, flatShading: true }));
    f.position.copy(p); f.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x); f.castShadow = true;
    g.add(f);
  }
  return g;
}

// ---- goal props
function lamp(kit, x, z, h = 0.6) {
  const g = new THREE.Group();
  g.add(box(0.06, h, 0.06, kit.brass, 0, 0, 0));
  g.add(box(0.16, 0.2, 0.16, kit.glass, 0, h, 0));
  const c = cone(0.14, 0.1, 4, kit.brass); c.position.y = h + 0.25; c.rotation.y = Math.PI / 4; g.add(c);
  g.position.set(x, 0, z);
  return g;
}

function flame(kit) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: '#FFE9A8' }));
  const outer = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: '#FFC857', transparent: true, opacity: 0.75 }));
  outer.scale.set(0.9, 1.3, 0.9);
  const sprites = [];
  for (let i = 0; i < 6; i += 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: i % 2 ? '#FFB347' : '#FFE08A', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.9 + i * 0.12); g.add(s); sprites.push(s); }
  g.add(outer, core);
  g.userData.tick = (t) => { const f = 1 + Math.sin(t * 38) * 0.06 + Math.sin(t * 23) * 0.05; core.scale.setScalar(f); outer.scale.set(0.9 * f, 1.3 * f, 0.9 * f); sprites.forEach((s, i) => { s.material.opacity = 0.35 + 0.2 * Math.sin(t * (6 + i) + i); }); };
  g.visible = false;
  return g;
}

/** A beacon tower: stacked tapered drums, a lantern room, a brazier on top. Returns the group and the brazier height. */
function tower(kit, { h = 2.0, r = 0.34, stripes = null, roof = null, lanternR = 0.3, sides = 8, spire = false }) {
  const g = new THREE.Group();
  const n = stripes ? stripes.length : 4;
  const seg = h / n;
  for (let i = 0; i < n; i += 1) {
    const r0 = r * (1 - (i / n) * 0.3); const r1 = r * (1 - ((i + 1) / n) * 0.3);
    const mat = stripes ? lam(stripes[i], { map: kit.grain }) : (i % 2 ? kit.stoneAltFlat : kit.wall);
    const m = cyl(r1, r0, seg, sides, mat); m.position.y = TOP + 0.06 + seg * i + seg / 2; g.add(m);
  }
  const topY = TOP + 0.06 + h;
  const gal = cyl(lanternR + 0.1, lanternR + 0.06, 0.07, sides, kit.brass); gal.position.y = topY + 0.03; g.add(gal);
  const room = cyl(lanternR * 0.8, lanternR * 0.9, 0.34, sides, kit.glassNight); room.position.y = topY + 0.24; g.add(room);
  for (let i = 0; i < sides; i += 1) { const a = (i / sides) * Math.PI * 2; const p = box(0.035, 0.36, 0.035, kit.brass, Math.cos(a) * lanternR * 0.88, topY + 0.07, Math.sin(a) * lanternR * 0.88); g.add(p); }
  const rf = cone(lanternR + 0.1, spire ? 0.8 : 0.3, sides, roof || kit.roof); rf.position.y = topY + 0.41 + (spire ? 0.4 : 0.15); g.add(rf);
  const fl = flame(kit); fl.position.y = topY + 0.24; g.add(fl);
  g.userData.flame = fl; g.userData.topY = topY;
  return g;
}

/** A goal prop for a puzzle id. light(on) lights a beacon's flame. */
export function goalProp(kit, id) {
  const g = new THREE.Group();
  const L = kit.L;
  const out = { group: g, beacon: false, tick: () => {}, light: () => {}, flame: null };
  const base = 0.36;
  g.position.y = base;
  const put = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); g.add(o); return o; };
  const k = id.slice(1);
  if (id === 'c1a' || id === 'c1b') {
    put(box(0.2, 0.52, 0.2, kit.wall, 0.2, 0, -0.2)); put(lamp(kit, 0.2, -0.2, 0.0), 0, 0.52, 0);
    put(box(0.5, 0.05, 0.05, kit.wood, -0.1, 0.18, -0.2));
  } else if (id === 'c1h') {
    const boat = new THREE.Group();
    boat.add(box(0.55, 0.2, 0.9, kit.wood, 0, 0.0, 0), box(0.5, 0.05, 0.86, kit.woodLight, 0, 0.2, 0));
    const prow = cone(0.27, 0.45, 4, kit.wood); prow.rotation.x = Math.PI / 2; prow.rotation.z = Math.PI / 4; prow.position.set(0, 0.1, -0.62); boat.add(prow);
    boat.add(box(0.04, 1.0, 0.04, kit.cream, 0, 0.2, -0.05));
    const sail = new THREE.Mesh(new THREE.BufferGeometry(), kit.roof); sail.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.35, -0.03, 0, 1.15, -0.03, 0.5, 0.35, -0.03, 0, 0.35, 0.03, 0, 1.15, 0.03, 0.5, 0.35, 0.03], 3)); sail.geometry.setIndex([0, 1, 2, 3, 5, 4]); sail.geometry.computeVertexNormals(); sail.material = lam(L.roof, { side: THREE.DoubleSide });
    boat.add(sail);
    const sail2 = sail.clone(); sail2.scale.x = -0.7; sail2.material = lam('#FFF4E6', { side: THREE.DoubleSide }); boat.add(sail2);
    boat.rotation.y = Math.PI / 2 + 0.25; boat.position.set(0.0, -0.02, 0.0);
    put(boat, 0, 0.02, 0); out.boat = boat;
    // the sand bar
    const sand = cyl(0.62, 0.7, 0.1, 8, lam('#F5C9A0')); put(sand, 0, -0.04, 0);
  } else if (id === 'c2h') {
    const can = new THREE.Group();
    can.add(cyl(0.16, 0.19, 0.3, 8, lam('#2BB0A8')));
    const sp = cyl(0.025, 0.04, 0.34, 5, lam('#2BB0A8')); sp.position.set(0.24, 0.12, 0); sp.rotation.z = -1.0; can.add(sp);
    const rose = cyl(0.07, 0.04, 0.04, 8, kit.brass); rose.position.set(0.4, 0.28, 0); rose.rotation.z = -1.0; can.add(rose);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 4, 10, Math.PI), kit.brass); hd.position.set(-0.04, 0.3, 0); can.add(hd);
    can.rotation.z = -0.25; can.position.y = 0.16; put(can, 0, 0, 0);
  } else if (id === 'c3h') {
    for (let i = 0; i < 7; i += 1) { const a = (i / 7) * 6.28; const r = cone(0.025, 0.5 + (i % 3) * 0.12, 4, kit.leaf); r.position.set(Math.cos(a) * 0.28, 0.25, Math.sin(a) * 0.28); r.rotation.z = Math.cos(a) * 0.12; g.add(r); }
    const net = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 8, 1, true), new THREE.MeshLambertMaterial({ color: '#FFF4E6', side: THREE.DoubleSide, wireframe: true })); net.position.set(0, 0.2, 0.0); g.add(net);
  } else if (id === 'c4h') {
    const wheel = new THREE.Group();
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 5, 16), kit.brass));
    for (let i = 0; i < 8; i += 1) { const sp = box(0.03, 0.3, 0.03, kit.brassLight, 0, 0.0, 0); sp.position.y = 0; sp.rotation.z = (i / 8) * Math.PI * 2; sp.position.set(Math.sin(sp.rotation.z) * -0.16, Math.cos(sp.rotation.z) * 0.16, 0); wheel.add(sp); }
    wheel.add(cyl(0.06, 0.06, 0.06, 8, kit.brass));
    wheel.position.y = 0.42; wheel.rotation.y = 0.6; g.add(wheel);
    g.add(box(0.08, 0.4, 0.08, kit.wood, 0, 0, 0));
    out.tick = (dt) => { if (out.spin) wheel.rotation.z += dt * 0.9; };
    out.wheel = wheel;
  } else if (id === 'c5h') {
    g.add(box(0.06, 0.8, 0.06, kit.wood, -0.3, 0, 0), box(0.06, 0.8, 0.06, kit.wood, 0.3, 0, 0), box(0.66, 0.06, 0.06, kit.wood, 0, 0.8, 0));
    for (let i = 0; i < 9; i += 1) g.add(box(0.012, 0.6, 0.012, lam('#D9DCE6', { emissive: '#8EA0C8' }), -0.24 + i * 0.06, 0.15, 0.02));
    g.add(box(0.5, 0.04, 0.12, kit.woodLight, 0, 0.13, 0.06));
  } else if (id === 'c2a' || id === 'c2b') {
    g.add(box(0.5, 0.1, 0.18, kit.stoneAltFlat, 0.15, 0.12, -0.26), box(0.06, 0.12, 0.16, kit.stoneFlat, -0.06, 0, -0.26), box(0.06, 0.12, 0.16, kit.stoneFlat, 0.36, 0, -0.26));
    const tr = box(0.08, 0.5, 0.08, kit.trunk, -0.3, 0, 0.12); g.add(tr);
    for (let i = 0; i < 3; i += 1) { const c = new THREE.Mesh(cached('peachball', () => new THREE.IcosahedronGeometry(0.28, 0)), lam(i === 1 ? '#F5A27A' : '#FFB5A3')); c.position.set(-0.3 + (i - 1) * 0.12, 0.7 + (i % 2) * 0.1, 0.12 + (i - 1) * 0.08); g.add(c); }
  } else if (id === 'c3a' || id === 'c3b') {
    for (const [x, z] of [[-0.28, -0.28], [0.28, -0.28], [0.28, 0.28], [-0.28, 0.28]]) g.add(box(0.05, 0.7, 0.05, kit.cream, x, 0, z));
    const rf = cone(0.55, 0.3, 4, kit.roof); rf.rotation.y = Math.PI / 4; rf.position.y = 0.85; g.add(rf);
    g.add(box(0.1, 0.1, 0.1, kit.glass, 0, 0.5, 0));
  } else if (id === 'c4a' || id === 'c4b') {
    g.add(cyl(0.2, 0.26, 0.8, 8, kit.plum).translateY(0.4));
    const face = cyl(0.14, 0.14, 0.04, 12, kit.cream); face.rotation.x = Math.PI / 2; face.position.set(0, 0.56, 0.26); g.add(face);
    g.add(box(0.02, 0.1, 0.02, kit.plum, 0, 0.56, 0.285), box(0.07, 0.02, 0.02, kit.plum, 0.025, 0.56, 0.285));
    const rf = cone(0.3, 0.36, 8, kit.roof); rf.position.y = 0.98; g.add(rf);
  } else if (id === 'c5a' || id === 'c5b') {
    for (let i = 0; i < 5; i += 1) { const s = new THREE.Mesh(cached(`cairn${i}`, () => new THREE.IcosahedronGeometry(0.24 - i * 0.03, 0)), kit.wallShade); s.position.set((i % 2) * 0.03, 0.12 + i * 0.2, 0); s.scale.y = 0.7; g.add(s); }
    g.add(lamp(kit, 0, 0, 0)); g.children[g.children.length - 1].position.y = 1.0;
  } else if (k === '1k') {
    const t = tower(kit, { h: 1.9, r: 0.36, stripes: ['#FFF4E6', '#F26B5B', '#FFF4E6', '#F26B5B'], sides: 8, lanternR: 0.26 });
    put(t); out.beacon = true; out.flame = t.userData.flame;
  } else if (k === '2k') {
    const t = tower(kit, { h: 1.5, r: 0.4, sides: 8, lanternR: 0.28, roof: lam('#F5A27A') });
    put(t); out.beacon = true; out.flame = t.userData.flame;
  } else if (k === '3k') {
    const t = tower(kit, { h: 1.55, r: 0.28, stripes: ['#FFFBF3', '#FFF4E6', '#FFFBF3', '#FFF4E6'], sides: 8, lanternR: 0.3, roof: lam('#1F8F90') });
    for (const [x, z] of [[-0.34, -0.34], [0.34, -0.34], [0.34, 0.34], [-0.34, 0.34]]) { const p = cyl(0.05, 0.06, 0.45, 6, kit.cream); p.position.set(x, 0.22, z); g.add(p); }
    put(t); out.beacon = true; out.flame = t.userData.flame;
  } else if (k === '4k') {
    const t = tower(kit, { h: 2.2, r: 0.3, sides: 6, lanternR: 0.24, spire: true, roof: lam('#8E5AA8') });
    put(t); out.beacon = true; out.flame = t.userData.flame;
  } else if (k === '5k') {
    const t = tower(kit, { h: 2.4, r: 0.4, sides: 8, lanternR: 0.38, spire: false, roof: lam('#FFC857') });
    const br = cyl(0.5, 0.3, 0.2, 8, kit.brass); br.position.y = t.userData.topY + 0.2; t.add(br);
    put(t); out.beacon = true; out.flame = t.userData.flame; out.flame.scale.setScalar(1.6);
    t.userData.flame.position.y += 0.22;
  }
  if (out.flame) {
    const ft = out.flame.userData.tick;
    out.lit = false; out.lightT = 0;
    out.light = (on) => { out.lit = on; out.flame.visible = on; out.lightT = 0; };
    out.tick = (dt, t) => { if (out.lit) { out.lightT = Math.min(1, out.lightT + dt / 0.5); out.flame.scale.setScalar((id === 'c5k' ? 1.6 : 1) * out.lightT); ft(t); } };
  }
  shade(g, true, true);
  const sh = contactShadow(kit, 0.9, 0.5); sh.position.y = -0.34; g.add(sh);
  return out;
}

/** Free play: a board on the drafting table, with a faint grid. */
export function boardTable(kit, ext) {
  // the builder's table is the harbour quay itself: a paved slab in the low sun, the joints of its paving engraved
  const g = new THREE.Group();
  const w = ext.w + 1.2; const d = ext.d + 1.2;
  const cx = ext.x0 + (ext.w - 1) / 2; const cz = ext.z0 + (ext.d - 1) / 2;
  const slab = box(w, 0.7, d, kit.plinth, cx, GROUND - 0.7, cz); slab.receiveShadow = true; slab.castShadow = true; g.add(slab);
  const px = 48;
  const c = document.createElement('canvas'); c.width = ext.w * px; c.height = ext.d * px;
  const x = c.getContext('2d');
  const base = '#FFE2C6'; const edge = '#D98A7C';
  for (let i = 0; i < ext.w; i += 1) for (let j = 0; j < ext.d; j += 1) {
    const k = (i * 7 + j * 13) % 5;
    x.fillStyle = ['#FFE2C6', '#FFD9BC', '#FFE8D2', '#FBD3B8', '#FFDEC2'][k]; x.fillRect(i * px, j * px, px, px);
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(i * px + 3, j * px + 3, px - 6, 3); x.fillRect(i * px + 3, j * px + 3, 3, px - 6);
    x.fillStyle = 'rgba(200,70,90,0.12)'; x.fillRect(i * px + 3, j * px + px - 7, px - 6, 4);
  }
  x.strokeStyle = edge; x.lineWidth = 4;
  for (let i = 0; i <= ext.w; i += 1) { x.beginPath(); x.moveTo(i * px, 0); x.lineTo(i * px, c.height); x.stroke(); }
  for (let j = 0; j <= ext.d; j += 1) { x.beginPath(); x.moveTo(0, j * px); x.lineTo(c.width, j * px); x.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(ext.w, ext.d), new THREE.MeshLambertMaterial({ map: tex }));
  top.rotation.x = -Math.PI / 2; top.position.set(cx, GROUND + 0.012, cz); top.receiveShadow = true; g.add(top);
  for (const [bw, bd, bx, bz] of [[w, 0.3, cx, cz - d / 2 + 0.15], [w, 0.3, cx, cz + d / 2 - 0.15], [0.3, d - 0.6, cx - w / 2 + 0.15, cz], [0.3, d - 0.6, cx + w / 2 - 0.15, cz]]) { const cb = box(bw, 0.16, bd, kit.wall, bx, GROUND, bz); cb.castShadow = true; cb.receiveShadow = true; g.add(cb); }
  return g;
}

// ---- gifts held by friends are shown as sockets or pieces elsewhere. Ambient set follows.

const R = new THREE.Vector3(1, 0, -1).normalize();
const U = new THREE.Vector3(-1, 2, -1).normalize();
const V = new THREE.Vector3(1, 1, 1).normalize();

/** Place an object at a screen position in world units (right, up) and a depth behind the focus (positive = further). */
export function farPoint(focus, right, up, depth = 0) {
  return new THREE.Vector3().copy(focus).addScaledVector(R, right).addScaledVector(U, up).addScaledVector(V, -depth);
}
/** The world point that appears at screen offset (right, up) from the focus and stands on the horizontal plane y. */
export function groundPoint(focus, right, up, y) {
  const p = new THREE.Vector3().copy(focus).addScaledVector(R, right).addScaledVector(U, up);
  const t = (y - p.y) / V.y;
  return p.addScaledVector(V, t);
}

function boat(kit, L, scale = 1, sail = true) {
  const g = new THREE.Group();
  g.add(box(0.5, 0.18, 1.0, kit.wood, 0, 0, 0), box(0.44, 0.04, 0.9, kit.woodLight, 0, 0.18, 0));
  const prow = cone(0.25, 0.5, 4, kit.wood); prow.rotation.x = Math.PI / 2; prow.rotation.z = Math.PI / 4; prow.position.set(0, 0.09, -0.7); g.add(prow);
  if (sail) {
    g.add(box(0.04, 1.2, 0.04, kit.cream, 0, 0.2, 0));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.4, 0, 0, 1.3, 0, 0.55, 0.4, 0], 3)); geo.setIndex([0, 1, 2]); geo.computeVertexNormals();
    const s = new THREE.Mesh(geo, lam(L.roof, { side: THREE.DoubleSide })); g.add(s);
    const s2 = new THREE.Mesh(geo, lam('#FFF4E6', { side: THREE.DoubleSide })); s2.scale.x = -0.7; g.add(s2);
  }
  g.scale.setScalar(scale);
  shade(g, true, true);
  return g;
}

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c); return t;
}

/** The weather of each chapter: gulls, petals, fireflies, lantern sparks, snow and a thin aurora. Static when motion is reduced. */
function weather(n, L, r, reduced) {
  const g = new THREE.Group(); const ticks = [];
  const points = (count, color, size, additive, fn, box = { x: 7, z: 7, y0: -1, y1: 5 }) => {
    const pos = new Float32Array(count * 3); const seed = Array.from({ length: count }, () => ({ a: r() * 6.28, b: r(), c: r(), s: 0.5 + r() }));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color, size, sizeAttenuation: false, map: dotTexture(), transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0.9 });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; g.add(pts);
    const upd = (t) => { for (let i = 0; i < count; i += 1) { const q = fn(seed[i], t, box); pos[i * 3] = q[0]; pos[i * 3 + 1] = q[1]; pos[i * 3 + 2] = q[2]; } geo.attributes.position.needsUpdate = true; };
    upd(0);
    if (!reduced) ticks.push((dt, t) => { upd(t); void dt; return false; });
    return pts;
  };
  const wrap = (v, lo, hi) => lo + (((v - lo) % (hi - lo)) + (hi - lo)) % (hi - lo);
  if (n === 2) points(60, '#FFB5A3', 9, false, (s, t, b) => [wrap(s.b * b.x * 2 - b.x + t * 0.35 * s.s, -b.x, b.x), wrap(b.y1 - s.c * (b.y1 - b.y0) - t * 0.25 * s.s, b.y0, b.y1), s.c * b.z * 2 - b.z + Math.sin(t * 0.9 + s.a) * 0.5]);
  else if (n === 3) points(30, '#FFE08A', 14, true, (s, t, b) => [s.b * b.x * 2 - b.x + Math.sin(t * 0.3 * s.s + s.a) * 0.8, 0.5 + s.c * 2.2 + Math.sin(t * 0.5 + s.a) * 0.2, s.c * b.z * 2 - b.z + Math.cos(t * 0.27 * s.s + s.a) * 0.8], { x: 7, z: 7, y0: 0, y1: 3 }).material.opacity = 0.85;
  else if (n === 4) points(22, '#FFC857', 12, true, (s, t, b) => [s.b * b.x * 2 - b.x + Math.sin(t * 0.4 + s.a) * 0.3, wrap(b.y0 + s.c * 6 + t * 0.35 * s.s, b.y0, b.y1), s.a / 6.28 * b.z * 2 - b.z], { x: 6, z: 6, y0: -1.5, y1: 5.5 });
  else if (n === 5) points(80, '#FFFFFF', 6, false, (s, t, b) => [wrap(s.b * b.x * 2 - b.x + t * 0.12 * s.s + Math.sin(t * 0.7 + s.a) * 0.3, -b.x, b.x), wrap(b.y1 - s.c * (b.y1 - b.y0) - t * 0.45 * s.s, b.y0, b.y1), s.a / 6.28 * b.z * 2 - b.z], { x: 7, z: 7, y0: -2, y1: 6 });
  if (n === 1) {
    // gulls: small, far, high in the sky band and tinted by the sky so none can read as a paper shard in front of her
    const gm = new THREE.MeshBasicMaterial({ color: '#FFE3D2', side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false });
    for (let i = 0; i < 7; i += 1) {
      const gull = new THREE.Group();
      const wing = (sd) => { const w = new THREE.Mesh(new THREE.BufferGeometry(), gm); w.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, sd * 0.2, 0.05, -0.05, sd * 0.1, 0, 0.07], 3)); w.geometry.setIndex([0, 1, 2]); return w; };
      const wl = wing(-1); const wr = wing(1);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), gm); body.scale.set(1, 0.8, 2.2);
      gull.add(wl, wr, body); gull.renderOrder = -2; g.add(gull);
      // placed in screen terms (right, up, far behind), so they cross the sky band above the horizon and never the island
      const spd = 0.018 + (i % 3) * 0.004; const lane = 1.9 + (i % 4) * 0.42;
      const Rv = new THREE.Vector3(1, 0, -1).normalize(); const Uv = new THREE.Vector3(-1, 2, -1).normalize(); const Vv = new THREE.Vector3(1, 1, 1).normalize();
      const fly = (dt, t) => {
        const k = (((t * spd + i * 0.143) % 1) + 1) % 1; const right = -6.5 + k * 13; const up = lane + Math.sin(t * 0.9 + i * 2) * 0.18;
        gull.position.set(0, 0, 0).addScaledVector(Rv, right).addScaledVector(Uv, up).addScaledVector(Vv, -16);
        gull.rotation.y = Math.PI * 0.75; const f = reduced ? 0.25 : 0.25 + Math.sin(t * 4 + i) * 0.35; wl.rotation.z = f; wr.rotation.z = -f; return false;
      };
      fly(0, i * 7); ticks.push(fly); // placed once even when motion is reduced
    }
  }
  if (n === 5) {
    const mat = new THREE.ShaderMaterial({ uniforms: { uTime: TIME }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uTime; varying vec2 vUv; void main() { float band = sin(vUv.x * 9.0 + uTime * 0.25) * 0.5 + sin(vUv.x * 17.0 - uTime * 0.2) * 0.25 + 0.5; float h = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y)); vec3 c = mix(vec3(0.17, 0.88, 0.77), vec3(0.56, 0.35, 0.66), vUv.y); gl_FragColor = vec4(c, h * band * 0.3);\n#include <colorspace_fragment>\n}', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const au = new THREE.Mesh(new THREE.PlaneGeometry(26, 6, 1, 1), mat); au.rotation.y = Math.PI / 4; au.position.set(-12, 5.5, -12); g.add(au);
  }
  return { group: g, ticks };
}

/** Everything around the island for chapter n. anchors: [{ obj, fx, fy, depth }], fractions of the visible width and height. */
export function dressing(kit, L, n, { seed = 7, reduced = false } = {}) {
  const g = new THREE.Group();
  const anchors = [];
  const ticks = [];
  const r = rng(seed * 11 + n);
  const add = (obj, fx, fy, depth = 4) => { g.add(obj); anchors.push({ obj, fx, fy, depth }); return obj; };
  const out = { group: g, anchors, ticks, water: null, flat: [] };
  if (n === 1 || n === 3) {
    out.water = waterPlane(L, { y: n === 1 ? GROUND - 0.9 : 0.1, size: 80, alpha: n === 3 ? 0.9 : 0.88 });
    g.add(out.water);
  }
  if (n === 1) {
    add(boat(kit, L, 0.9), -0.38, 0.12, -1.38).rotation.y = 0.6;
    add(boat(kit, L, 0.75, false), 0.36, -0.28, -1.38).rotation.y = -0.4;
    const post = new THREE.Group(); for (let i = 0; i < 3; i += 1) { const p = cyl(0.06, 0.07, 1.0, 5, kit.wood); p.position.set(i * 0.3, 0, 0); post.add(p); }
    add(post, -0.44, -0.3, -1.2);
    const far = new THREE.Group(); far.add(...tower(kit, { h: 1.3, r: 0.3, stripes: ['#FFF4E6', '#F26B5B', '#FFF4E6'], sides: 8 }).children); far.scale.setScalar(1.3);
    add(far, 0.4, 0.1, -1.4);
    out.flat.push(far);
  } else if (n === 2) {
    // terraces: stepped slabs below and behind
    for (let i = 0; i < 4; i += 1) {
      const t = new THREE.Group();
      t.add(box(5 - i * 0.3, 0.8, 3.0, i % 2 ? kit.plinth : kit.wall, 0, -0.8, 0));
      t.add(box(5 - i * 0.3 + 0.1, 0.12, 3.1, kit.stoneAltFlat, 0, 0, 0));
      for (let k = 0; k < 3; k += 1) { const tr = new THREE.Group(); tr.add(box(0.08, 0.5, 0.08, kit.trunk, 0, 0, 0)); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), lam(k % 2 ? '#F5A27A' : '#FFB5A3')); c.position.y = 0.7; tr.add(c); tr.position.set(-1.8 + r() * 3.6, 0.12, -0.8 + r() * 1.6); t.add(tr); }
      shade(t, true, true);
      add(t, -0.15 + i * 0.22, 0.2 - i * 0.18, -2.2 - i * 0.6);
    }
    const wheel = new THREE.Group();
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 5, 14), kit.wood));
    for (let i = 0; i < 8; i += 1) { const pd = box(0.1, 0.5, 0.1, kit.woodLight, 0, 0, 0); pd.rotation.z = (i / 8) * 6.283; pd.position.set(Math.sin(pd.rotation.z) * -0.75, Math.cos(pd.rotation.z) * 0.75, 0); wheel.add(pd); }
    wheel.rotation.y = Math.PI / 4; shade(wheel);
    add(wheel, -0.4, -0.05, -1.0);
    ticks.push((dt) => { wheel.rotation.z -= dt * 0.35; });
  } else if (n === 3) {
    for (let i = 0; i < 26; i += 1) { const pad = cyl(0.28 + r() * 0.2, 0.3 + r() * 0.2, 0.02, 7, kit.leaf); pad.castShadow = false; add(pad, -0.55 + r() * 1.1, -0.55 + r() * 1.1, 0.11).rotation.y = r() * 3; }
    for (let i = 0; i < 16; i += 1) { const reed = new THREE.Group(); for (let k = 0; k < 4; k += 1) { const c = cone(0.03, 0.8 + r() * 0.5, 4, i % 3 ? kit.leaf : kit.leafDark); c.position.set((r() - 0.5) * 0.3, 0.4, (r() - 0.5) * 0.3); c.rotation.z = (r() - 0.5) * 0.3; reed.add(c); } add(reed, -0.5 + r(), 0.3 + r() * 0.25, 0.1); }
    const heron = new THREE.Group();
    const white = lam('#F2ECF5'); const grey = lam('#9C93B5'); const yel = lam('#FFC857');
    const leg = (x, bend) => { const l = cyl(0.014, 0.014, 0.5, 4, yel); l.position.set(x, 0.25, 0); l.rotation.z = bend; heron.add(l); };
    leg(-0.05, 0.05); leg(0.06, -0.1);
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), white); body.scale.set(0.8, 0.8, 1.45); body.position.set(0, 0.68, 0); heron.add(body);
    const wing = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), grey); wing.scale.set(0.35, 0.7, 1.2); wing.position.set(0.12, 0.7, -0.04); heron.add(wing);
    const tail = cone(0.07, 0.3, 4, grey); tail.rotation.x = -Math.PI / 2 - 0.2; tail.position.set(0, 0.7, -0.42); heron.add(tail);
    let nx = 0; let ny = 0.8; let nz = 0.22;
    [[0, 0.16, 0.08], [0, 0.18, -0.03], [0, 0.18, -0.06], [0, 0.16, 0.0]].forEach((d, i) => { const seg = cyl(0.028, 0.034, 0.2, 5, white); nx += d[0]; ny += d[1]; nz += d[2]; seg.position.set(nx, ny, nz); seg.rotation.x = i < 1 ? 0.5 : i === 1 ? -0.15 : i === 2 ? 0.1 : -0.3; heron.add(seg); });
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), white); head.position.set(nx, ny + 0.12, nz + 0.02); heron.add(head);
    const beak = cone(0.02, 0.26, 4, yel); beak.rotation.x = Math.PI / 2; beak.position.set(nx, ny + 0.11, nz + 0.17); heron.add(beak);
    const crest = cone(0.012, 0.18, 3, lam('#2A1631')); crest.rotation.x = -1.9; crest.position.set(nx, ny + 0.16, nz - 0.1); heron.add(crest);
    heron.scale.setScalar(1.15); heron.rotation.y = 0.55; shade(heron);
    add(heron, 0.4, 0.08, 0.1);
  } else if (n === 4) {
    const cs = cloudSea(L, { y: -3.2 }); g.add(cs); out.cloud = cs; ticks.push(cs.userData.tick);
    const tw = new THREE.Group();
    for (let i = 0; i < 8; i += 1) {
      const w = 2.4 - i * 0.12;
      tw.add(box(w, 1.2, w, i % 2 ? kit.plum : kit.plumLight, 0, i * 1.2, 0));
      for (let k = 0; k < 4; k += 1) { const win = box(0.16, 0.38, 0.03, kit.glassNight, -w * 0.3 + k * w * 0.2, i * 1.2 + 0.5, w / 2 + 0.01); tw.add(win); const win2 = box(0.03, 0.38, 0.16, kit.glassNight, w / 2 + 0.01, i * 1.2 + 0.5, -w * 0.3 + k * w * 0.2); tw.add(win2); }
    }
    const spire = cone(1.0, 2.4, 8, kit.roof); spire.position.y = 8 * 1.2 + 1.2; tw.add(spire);
    shade(tw, true, true);
    tw.scale.setScalar(0.75); add(tw, -0.4, 0.12, -3.3);
    for (let i = 0; i < 5; i += 1) { const lanternG = new THREE.Group(); lanternG.add(box(0.012, 0.9, 0.012, kit.brass, 0, 0.0, 0)); const lg = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), kit.glassNight); lg.position.y = -0.1; lanternG.add(lg); const hs = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: i % 2 ? '#FFB347' : '#FFD27A', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); hs.scale.set(0.9, 0.9, 1); hs.position.y = -0.1; lanternG.add(hs); add(lanternG, 0.1 + i * 0.1, 0.32 - (i % 2) * 0.08, 0.2 + (i % 3) * 0.9); }
  } else if (n === 5) {
    const cs = cloudSea(L, { y: -3.4 }); g.add(cs); out.cloud = cs; ticks.push(cs.userData.tick);
    const ridge = (w, h, color, fx, fy, depth) => { const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5), lam(color)); m.rotation.y = r() * 3; add(m, fx, fy, depth); };
    ridge(2.6, 3.0, '#8E7BC4', 0.42, 0.1, -3.6); ridge(2.0, 2.2, '#B9A6D6', 0.3, 0.08, -3.6); ridge(2.4, 2.6, '#6B5A9A', -0.42, 0.1, -3.6);
    const peak = new THREE.Group(); peak.add(cone(1.4, 3.2, 5, lam('#E8DFF2')).translateY(1.6)); const bt = tower(kit, { h: 1.2, r: 0.3, sides: 8, lanternR: 0.22 }); bt.position.y = 3.1; peak.add(bt); peak.userData.beacon = bt; shade(peak);
    add(peak, 0.0, 0.12, -3.8);
    out.peak = peak;
  }
  const wx = weather(n, L, rng(seed * 5 + n), reduced); g.add(wx.group); ticks.push(...wx.ticks); out.weather = wx.group;
  out.relayout = (focus, wUnits, hUnits, Hpx = 768, dpr = 1, horizon = 0.42) => { const hp = { uHorizonPx: horizon * Hpx * dpr, uResY: Hpx * dpr }; for (const m of [out.water?.material, out.cloud?.userData.mat]) if (m) { m.uniforms.uHorizonPx.value = hp.uHorizonPx; m.uniforms.uResY.value = hp.uResY; } if (out.cloud) out.cloud.userData.mat.uniforms.uCentre.value.set(focus.x, focus.z); if (out.water) { out.water.material.uniforms.uCentre.value.set(focus.x, focus.z); out.water.material.uniforms.uSunLine.value = (L.body.x - 0.5) * wUnits; } for (const a of anchors) a.obj.position.copy(groundPoint(focus, a.fx * wUnits, a.fy * hUnits, a.depth)); if (out.water) out.water.position.set(focus.x, out.water.position.y, focus.z); if (out.cloud) { out.cloud.position.set(focus.x, 0, focus.z); } wx.group.position.set(focus.x, 0, focus.z); };
  return out;
}

export { cone, cyl, lam, mix, mesh, rippleRing };
