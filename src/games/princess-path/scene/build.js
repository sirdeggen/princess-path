// Piece meshes: stone slabs with their road channel, pads, stairs, bridge leaves, levers, lifts, rafts, scenery
// blocks and the sockets that stand where a gift belongs. Each builder returns a view the puzzle scene drives.
import * as THREE from 'three';
import { Spring, lerp, smooth } from './anim.js';
import { channelFor, channelMaterial, stairsChannel } from './glow.js';
import { TOP, cached, edged, shade, slabGeo, contactShadow } from './kit.js';

const Q = Math.PI / 2;
const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; };
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = mesh(cached(`box:${w}:${h}:${d}`, () => new THREE.BoxGeometry(w, h, d)), mat); m.position.set(x, y + h / 2, z); return m; };

function proxy(w, h, d, y, pid) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
  m.position.y = y;
  m.userData.pid = pid;
  m.visible = false;
  return m;
}

/** Common part of a view: a group, a spin spring (turning stones) and a hop while it turns. */
function baseView(p, kit) {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  const view = {
    id: p.id, type: p.type, group, inner, mats: [], proxy: null, rot: p.rot || 0, angle: new Spring(0, { stiffness: 220, damping: 16, critical: kit.reduced }),
    apply() {}, tick() { return false; }, setGlow(g, base) { for (const m of view.mats) { m.uniforms.uGlow.value = g; m.uniforms.uBase.value = base; } },
    hop: 0,
  };
  view.angle.set(-(p.rot || 0) * Q);
  return view;
}

function channelMesh(view, type, y = 0.305) {
  const mat = channelMaterial();
  view.mats.push(mat);
  const m = new THREE.Mesh(channelFor(type, y), mat);
  m.renderOrder = 3;
  return m;
}

function turnLogic(view, kit) {
  view.tickTurn = (dt) => {
    if (view.dragging) return true;
    const moving = view.angle.step(dt);
    view.inner.rotation.y = view.angle.x;
    const err = Math.min(1, Math.abs(view.angle.target - view.angle.x) / Q);
    view.inner.position.y = 0.12 * Math.sin(err * Math.PI) * (kit.reduced ? 0 : 1);
    return moving;
  };
  view.tick = (dt) => view.tickTurn(dt);
  view.turnTo = (rot, instant = false) => {
    const d = ((((rot - view.rot) % 4) + 6) % 4) - 2; // -2..1: shortest way, a half turn goes clockwise
    const delta = d === -2 ? 2 : d;
    view.rot = rot;
    view.angle.target -= delta * Q;
    if (instant) { view.angle.set(view.angle.target); view.inner.rotation.y = view.angle.x; }
  };
  view.apply = (p, instant) => { if ((p.rot || 0) !== view.rot) view.turnTo(p.rot || 0, instant); };
}

// ---- stones
export function stoneView(kit, p) {
  const v = baseView(p, kit);
  const slab = mesh(slabGeo(), p.link ? kit.stoneAlt : kit.stone);
  edged(slab, kit);
  v.inner.add(slab, channelMesh(v, p.type));
  if (p.link) addStuds(v, kit, p);
  v.proxy = proxy(1.3, 1.0, 1.3, 0.2, p.id);
  v.group.add(v.proxy);
  turnLogic(v, kit);
  v.inner.rotation.y = v.angle.x;
  return v;
}

/** A gold stud on each end of a ribbon: the stone knows it is tied. */
function addStuds(v, kit) {
  const s = mesh(cached('stud', () => new THREE.CylinderGeometry(0.06, 0.07, 0.07, 8)), kit.brassLight);
  s.position.set(-0.3, TOP + 0.03, 0.3);
  v.inner.add(s);
}

export function padView(kit, p, { start = false, goal = false } = {}) {
  const v = baseView(p, kit);
  const base = mesh(cached('pad', () => new THREE.CylinderGeometry(0.43, 0.47, 0.36, 8)), kit.padStone);
  edged(base, kit);
  const ring = mesh(cached('padring', () => new THREE.TorusGeometry(0.39, 0.022, 5, 8)), kit.brass);
  ring.rotation.x = Math.PI / 2; ring.rotation.z = Math.PI / 8; ring.position.y = 0.37;
  const disc = mesh(cached('paddisc', () => new THREE.CylinderGeometry(0.31, 0.33, 0.02, 8)), kit.stoneAltFlat);
  disc.position.y = 0.37;
  const sq = mesh(slabGeo(), kit.stone); sq.scale.set(1.0, 0.45, 1.0);
  edged(sq, kit);
  v.inner.add(sq, base, ring, disc, channelMesh(v, 'pad', 0.306));
  if (start) {
    const post = box(0.05, 0.62, 0.05, kit.brass, -0.3, 0.37, -0.3);
    const lamp = box(0.15, 0.2, 0.15, kit.glass, -0.3, 0.99, -0.3);
    const cap = mesh(cached('lcap', () => new THREE.ConeGeometry(0.13, 0.1, 4)), kit.brass); cap.position.set(-0.3, 1.24, -0.3); cap.rotation.y = Math.PI / 4;
    v.inner.add(post, lamp, cap);
  }
  void goal;
  v.group.userData.surface = 0.36;
  return v;
}

export function stairsView(kit, p) {
  const v = baseView(p, kit);
  const steps = 5;
  for (let i = 0; i < steps; i += 1) {
    const h = TOP + ((i + 1) / steps) * 1.0;
    const s = box(0.94, h, 0.2, i % 2 ? kit.stoneAltFlat : kit.stoneFlat, 0, 0, 0.4 - i * 0.2);
    edged(s, kit);
    v.inner.add(s);
  }
  const mat = channelMaterial(); v.mats.push(mat);
  const strip = new THREE.Mesh(stairsChannel(), mat); strip.renderOrder = 3;
  v.inner.add(strip);
  v.proxy = proxy(1.3, 1.6, 1.3, 0.5, p.id);
  v.group.add(v.proxy);
  turnLogic(v, kit);
  v.inner.rotation.y = v.angle.x;
  return v;
}

// ---- bridge: a leaf hinged at the north edge. Down it is a span, up it stands on edge like a gate.
export function bridgeView(kit, p) {
  const v = baseView(p, kit);
  const hinge = new THREE.Group();
  hinge.position.set(0, 0, -0.5);
  const leaf = mesh(slabGeo(), kit.woodLight);
  leaf.scale.set(1, 0.7, 1.02); leaf.position.set(0, 0, 0.49);
  edged(leaf, kit);
  const ch = channelMesh(v, 'bridge', 0.215); ch.position.set(0, 0, 0.5 - 0.0);
  for (const sx of [-0.43, 0.43]) { const rail = box(0.05, 0.1, 0.9, kit.wood, sx, 0.2, 0.5); hinge.add(rail); }
  for (const z of [0.1, 0.5, 0.9]) { hinge.add(box(0.94, 0.02, 0.04, kit.wood, 0, 0.21, z)); }
  hinge.add(leaf, ch);
  const footN = box(0.94, 0.14, 0.14, kit.brass, 0, 0.0, -0.45);
  v.inner.add(hinge, footN);
  v.hinge = hinge;
  v.down = new Spring(p.down ? 0 : 1, { stiffness: 80, damping: 11, critical: kit.reduced });
  v.apply = (q, instant) => { v.down.target = q.down ? 0 : 1; if (instant) v.down.set(v.down.target); };
  v.tick = (dt) => { const m = v.down.step(dt); hinge.rotation.x = -v.down.x * Q * 0.999; v.mats[0].uniforms.uAlpha.value = lerp(1, 0.0, Math.min(1, v.down.x * 1.4)); return m; };
  hinge.rotation.x = -v.down.x * Q * 0.999;
  v.inner.rotation.y = -(p.rot || 0) * Q;
  v.group.userData.static = true;
  return v;
}

// ---- lever: a post with a heart-shaped brass handle, at most 0.9 tall
const heartShape = () => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.3); s.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5);
  return s;
};
export function leverView(kit, p) {
  const v = baseView(p, kit);
  const base = mesh(cached('lvbase', () => new THREE.CylinderGeometry(0.16, 0.22, 0.2, 6)), kit.stoneAltFlat);
  edged(base, kit);
  const arm = new THREE.Group();
  arm.position.set(0, 0.2, 0);
  const rod = box(0.05, 0.42, 0.05, kit.brass, 0, 0, 0);
  const heart = mesh(cached('heart', () => { const g = new THREE.ExtrudeGeometry(heartShape(), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 }); g.scale(0.15, 0.15, 1); g.translate(0, 0, -0.03); return g; }), kit.brassLight);
  heart.position.set(0, 0.5, 0);
  arm.add(rod, heart);
  v.inner.add(base, arm);
  v.arm = arm;
  v.on = new Spring(p.on ? 1 : 0, { stiffness: 260, damping: 13, critical: kit.reduced });
  const setArm = () => { arm.rotation.z = lerp(0.62, -0.62, v.on.x); };
  setArm();
  v.apply = (q, instant) => { v.on.target = q.on ? 1 : 0; if (instant) v.on.set(v.on.target); };
  v.tick = (dt) => { const m = v.on.step(dt); setArm(); return m; };
  v.proxy = proxy(1.3, 1.4, 1.3, 0.55, p.id);
  v.group.add(v.proxy);
  v.group.userData.static = true;
  return v;
}

// ---- lift: a permanent base stone, a column, and a cage that rides between the levels
export function liftView(kit, p) {
  const v = baseView(p, kit);
  const slab = mesh(slabGeo(), kit.padStone); edged(slab, kit);
  v.inner.add(slab);
  const rise = (p.high - p.y);
  v.inner.add(box(0.1, rise + 1.5, 0.1, kit.brass, -0.4, 0, -0.4));
  const cage = new THREE.Group();
  const deck = mesh(slabGeo(), kit.woodLight); deck.scale.set(0.9, 0.5, 0.9); edged(deck, kit);
  const ch = channelMesh(v, 'pad', 0.18); ch.scale.set(0.9, 1, 0.9); ch.position.y = 0;
  cage.add(deck, ch);
  for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]) cage.add(box(0.045, 0.95, 0.045, kit.brass, x, 0.15, z));
  cage.add(box(0.9, 0.04, 0.05, kit.brass, 0, 1.1, -0.4), box(0.9, 0.04, 0.05, kit.brass, 0, 1.1, 0.4), box(0.05, 0.04, 0.9, kit.brass, -0.4, 1.1, 0), box(0.05, 0.04, 0.9, kit.brass, 0.4, 1.1, 0));
  const arm = box(0.6, 0.04, 0.04, kit.brass, -0.1, rise + 1.32, -0.4);
  v.inner.add(arm);
  const rope = box(0.012, 0.3, 0.012, kit.brass, 0, 0, 0); rope.position.y = 1.15;
  cage.add(rope);
  v.inner.add(cage);
  v.cage = cage;
  v.up = new Spring(p.up ? 1 : 0, { stiffness: 60, damping: 10, critical: kit.reduced });
  const put = () => { cage.position.set(0, rise * v.up.x + 0.12, 0); cage.rotation.y = Math.sin(v.up.x * Math.PI) * 0.04; };
  put();
  v.apply = (q, instant) => { v.up.target = q.up ? 1 : 0; if (instant) v.up.set(v.up.target); };
  v.tick = (dt) => { const m = v.up.step(dt); put(); return m; };
  v.group.userData.static = true;
  v.rise = rise;
  return v;
}

// ---- raft: planks on two floats, moored in one of its slots (lily rings mark where it can go)
export function raftView(kit, p, water = 0.1) {
  const v = baseView(p, kit);
  const deck = mesh(slabGeo(), kit.woodLight); deck.scale.set(0.92, 0.72, 0.92); edged(deck, kit);
  v.inner.add(deck, channelMesh(v, 'raft', 0.225));
  for (const z of [-0.3, 0, 0.3]) v.inner.add(box(0.9, 0.025, 0.02, kit.wood, 0, 0.222, z));
  for (const x of [-0.34, 0.34]) { const f = mesh(cached('float', () => new THREE.CylinderGeometry(0.07, 0.07, 0.8, 6)), kit.wood); f.rotation.x = Math.PI / 2; f.position.set(x, 0.02, 0); v.inner.add(f); }
  v.inner.rotation.y = -(p.rot || 0) * Q;
  v.slots = p.slots;
  v.at = p.at || 0;
  v.from = new THREE.Vector3(); v.to = new THREE.Vector3(); v.t = 1; v.rockT = 0;
  const posOf = (i) => new THREE.Vector3(p.slots[i][0], p.slots[i][1], p.slots[i][2]);
  v.setPos = (i) => { const s = posOf(i); v.group.position.copy(s); };
  v.apply = (q, instant) => {
    const at = q.at || 0;
    if (at === v.at && !instant) return;
    v.from.copy(v.group.position); v.to.copy(posOf(at)); v.at = at; v.t = instant ? 1 : 0; v.rockT = 0;
    if (instant) v.setPos(at);
  };
  v.tick = (dt) => {
    if (v.t >= 1) { v.inner.rotation.z = 0; return false; }
    v.t = Math.min(1, v.t + dt / 0.9);
    const k = smooth(v.t);
    v.group.position.lerpVectors(v.from, v.to, k);
    v.inner.rotation.z = Math.sin(v.t * Math.PI * 2) * 0.05 * (kit.reduced ? 0 : 1);
    v.inner.position.y = Math.sin(v.t * Math.PI) * 0.03;
    return v.t < 1;
  };
  v.proxy = proxy(1.3, 1.0, 1.3, 0.2, p.id);
  v.group.add(v.proxy);
  v.setPos(v.at);
  v.group.userData.static = true;
  v.water = water;
  return v;
}

/** A ring of lily pads on the water where a raft can be moored. */
export function lilyRing(kit, x, y, z) {
  const g = new THREE.Group();
  const r = mesh(cached('lilyring', () => new THREE.TorusGeometry(0.42, 0.018, 4, 24)), kit.cream);
  r.rotation.x = Math.PI / 2; r.position.y = 0.04; r.castShadow = false;
  g.add(r);
  for (let i = 0; i < 5; i += 1) {
    const a = i * 1.26 + 0.3;
    const pad = mesh(cached('lily', () => new THREE.CylinderGeometry(0.1, 0.1, 0.012, 7)), kit.leaf);
    pad.position.set(Math.cos(a) * 0.48, 0.035, Math.sin(a) * 0.48); pad.castShadow = false;
    g.add(pad);
  }
  g.position.set(x, y, z);
  return g;
}

// ---- scenery: houses, towers and trees. A block's mesh stays inside its cell.
export function blockView(kit, p, { top = true, groundDrop = 0.9, roofOf = null } = {}) {
  const v = baseView(p, kit);
  const kind = p.kind || 'tower';
  const g = v.inner;
  const found = p.y === 0 ? groundDrop : 0;
  if (kind === 'house') {
    g.add(box(0.82, 0.62 + found, 0.78, kit.wall, 0, -found, 0));
    const roof = mesh(cached('hroof', () => { const c = new THREE.ConeGeometry(0.66, 0.5, 4); c.rotateY(Math.PI / 4); return c; }), kit.roof);
    roof.position.y = 0.62 + 0.25; g.add(roof);
    g.add(box(0.14, 0.26, 0.02, kit.plum, 0.12, 0.0, 0.4), box(0.16, 0.14, 0.02, kit.glass, -0.22, 0.28, 0.4));
    g.add(box(0.12, 0.22, 0.12, kit.wallShade, 0.2, 0.74, -0.15));
  } else if (kind === 'tree') {
    g.add(box(0.12, 0.45 + found, 0.12, kit.trunk, 0, -found, 0));
    for (let i = 0; i < 3; i += 1) { const c = mesh(cached(`tc${i}`, () => new THREE.ConeGeometry(0.42 - i * 0.1, 0.55, 6)), i % 2 ? kit.leafDark : kit.leaf); c.position.y = 0.55 + i * 0.3; g.add(c); }
  } else {
    // a tower block: one cell tall, plum stone with a lit window slit; the top block wears a roof
    const w = 0.8;
    g.add(box(w, 1 + found, w, kit.plum, 0, -found, 0));
    const band = box(w + 0.03, 0.1, w + 0.03, kit.plumLight, 0, 0.88, 0); g.add(band);
    g.add(box(0.1, 0.36, 0.02, kit.glassNight, 0.0, 0.34, w / 2 + 0.001), box(0.02, 0.36, 0.1, kit.glassNight, w / 2 + 0.001, 0.34, 0.0));
    if (top) {
      const r = mesh(cached('troof', () => { const c = new THREE.ConeGeometry(0.62, 0.55, 4); c.rotateY(Math.PI / 4); return c; }), kit.roof);
      r.position.y = 1 + 0.275; g.add(r);
    }
  }
  void roofOf;
  v.wob = 0;
  v.wobble = () => { v.wob = 0.001; };
  v.tick = (dt) => { if (!v.wob) return false; v.wob += dt; const t = v.wob / 0.25; v.inner.rotation.z = t < 1 ? Math.sin(t * Math.PI * 4) * 0.045 * (1 - t) : 0; if (t >= 1) v.wob = 0; return t < 1; };
  v.group.userData.block = true;
  return v;
}

// ---- socket: an empty mount with a dashed outline of the missing piece and the gift floating above it
export function socketView(kit, p, giftMesh) {
  const v = baseView(p, kit);
  const slab = mesh(slabGeo(), kit.stoneAlt); slab.scale.set(1, 0.45, 1); edged(slab, kit);
  v.inner.add(slab);
  const dash = new THREE.Group();
  const gm = new THREE.MeshBasicMaterial({ color: '#FFC857', transparent: true, opacity: 0.9 });
  for (let i = 0; i < 4; i += 1) for (let k = 0; k < 4; k += 1) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.035), gm);
    const t = -0.33 + k * 0.22; d.position.set(t, 0.145, 0.38); const w = new THREE.Group(); w.rotation.y = i * Q; w.add(d); dash.add(w);
  }
  v.inner.add(dash);
  if (giftMesh) { giftMesh.position.y = 0.55; v.inner.add(giftMesh); v.gift = giftMesh; }
  v.t = 0;
  v.tick = (dt) => { v.t += dt; gm.opacity = 0.55 + 0.4 * Math.sin(v.t * 2.2); if (v.gift) { v.gift.position.y = 0.6 + Math.sin(v.t * 1.6) * 0.06; v.gift.rotation.y += dt * 0.6; } return true; };
  v.proxy = proxy(1.1, 1.0, 1.1, 0.4, p.id);
  v.group.add(v.proxy);
  return v;
}

/** Small models of the five gifts: plank, crank, raft, lift cage, ladder. */
export function giftMesh(kit, gift) {
  const g = new THREE.Group();
  if (gift === 'hugh') { g.add(box(0.7, 0.07, 0.24, kit.woodLight)); g.add(box(0.5, 0.02, 0.02, kit.wood, 0, 0.07, 0)); }
  else if (gift === 'mia') { g.add(box(0.05, 0.4, 0.05, kit.brass, 0, 0, 0)); const h = box(0.3, 0.05, 0.05, kit.brassLight, 0.1, 0.4, 0); g.add(h); g.add(box(0.05, 0.18, 0.05, kit.brassLight, 0.25, 0.25, 0)); }
  else if (gift === 'olivia') { g.add(box(0.6, 0.06, 0.6, kit.woodLight)); g.add(box(0.6, 0.02, 0.05, kit.wood, 0, 0.06, 0.15), box(0.6, 0.02, 0.05, kit.wood, 0, 0.06, -0.15)); }
  else if (gift === 'luke') { g.add(box(0.4, 0.05, 0.4, kit.woodLight)); for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]]) g.add(box(0.03, 0.4, 0.03, kit.brass, x, 0.05, z)); g.add(box(0.4, 0.03, 0.4, kit.brass, 0, 0.45, 0)); }
  else if (gift === 'bella') { for (const x of [-0.12, 0.12]) g.add(box(0.035, 0.7, 0.035, kit.woodLight, x, 0, 0)); for (let i = 0; i < 5; i += 1) g.add(box(0.27, 0.025, 0.03, kit.wood, 0, 0.08 + i * 0.13, 0)); }
  shade(g, false, false);
  g.scale.setScalar(0.85);
  g.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshLambertMaterial) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#FFC857'); o.material.emissiveIntensity = 0.45; } });
  return g;
}

/** Pillar under a stone, from the ground (or the stone below) up to its underside. */
export function pillar(kit, x, z, bottom, top, w = 0.62) {
  const h = top - bottom;
  if (h <= 0.02) return null;
  const m = mesh(cached(`pil:${w}`, () => new THREE.CylinderGeometry(w * 0.5, w * 0.62, 1, 6)), kit.pillar);
  m.scale.y = h; m.position.set(x, bottom + h / 2, z);
  return m;
}

export { box, mesh, contactShadow };
