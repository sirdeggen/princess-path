// Wide shots that are not puzzles: the prologue panels, the chapter card, the crossing. Each one is a small tableau in the
// same faceted style, laid out for the screen shape, with Audrey at 28 percent of the screen height or more.
import * as THREE from 'three';
import { createKit, cached } from './kit.js';
import { cloudSeaFor, cloudHorizon } from './water.js';
import { box } from './build.js';
import { dressing, groundPoint, goalProp, plinth, GROUND, cone, cyl, lam } from './set.js';
import { makeEmber, makeFigure, glowTexture } from './figures.js';
import { lightFor } from './tokens.js';
import { createKingdomVista } from './kingdom.js';
import { ISO } from '../fit.js';

const AUDREY_SHARE = 0.28;

/** Canvas lettering that waits for the fonts: returns a texture plane. */
function letterTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const SIGNS = {
  1: { bg: '#F26B5B', fg: '#FFF4E6', edge: '#C8465A', plank: true },
  2: { bg: '#C98B5A', fg: '#FFF4E6', edge: '#8A5C3A', plank: false },
  3: { bg: '#FFF4E6', fg: '#8E5AA8', edge: '#E8A93A', plank: false },
  4: { bg: '#E8A93A', fg: '#3A1D4A', edge: '#FFE9A8', plank: false },
  5: { bg: '#2F1A45', fg: '#FFF4E6', accent: '#FFC857', edge: '#C9A6D9', plank: false },
};

export function titleSign(n, place, sub, kit) {
  const st = SIGNS[n];
  const W = 1024; const H = 420;
  const tex = letterTexture(W, H, (g, w, h) => {
    g.fillStyle = st.bg; g.fillRect(0, 0, w, h);
    if (n === 1) { for (let i = 0; i < 6; i += 1) { g.fillStyle = i % 2 ? '#E85A4A' : '#F77A6A'; g.fillRect(0, i * (h / 6), w, h / 6 - 3); } }
    if (n === 2) { for (let i = 0; i < 40; i += 1) { g.fillStyle = `rgba(90,50,30,${0.05 + (i % 3) * 0.03})`; g.fillRect(0, i * 9, w, 2); } }
    if (n === 5) { for (let i = 0; i < 300; i += 1) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.2})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }
    g.strokeStyle = st.edge; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 56px Andika, sans-serif'; g.fillStyle = st.fg; g.globalAlpha = 0.92; g.fillText(`Chapter ${n}`, w / 2, 76); g.globalAlpha = 1;
    let size = 120; g.font = `700 ${size}px Philosopher, serif`;
    while (g.measureText(place).width > w - 80 && size > 50) { size -= 6; g.font = `700 ${size}px Philosopher, serif`; }
    g.lineWidth = 8; g.strokeStyle = n === 5 ? 'rgba(0,0,0,0.45)' : 'rgba(58,29,74,0.35)'; g.strokeText(place, w / 2 + 3, 222 + 4); g.fillStyle = st.accent || st.fg; g.fillText(place, w / 2, 222);
    g.font = '400 50px Andika, sans-serif'; g.fillStyle = st.fg; g.globalAlpha = 0.95; g.fillText(sub, w / 2, 340); g.globalAlpha = 1;
  });
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.48, 0.12), [lam(st.edge), lam(st.edge), lam(st.edge), lam(st.edge), new THREE.MeshBasicMaterial({ map: tex }), lam(st.edge)]);
  board.castShadow = true; g.add(board);
  const post = (x) => g.add(box(0.1, 1.6, 0.1, kit.wood, x, -1.9, -0.05));
  if (n === 2 || n === 4) { post(-1.6); post(1.6); }
  if (n === 4) { for (const x of [-1.5, 1.5]) g.add(box(0.03, 1.2, 0.03, kit.brass, x, 0.6, 0)); }
  g.userData.tex = tex;
  return g;
}

function fontsReady() { return Promise.all([document.fonts?.load('700 100px Philosopher'), document.fonts?.load('400 40px Andika')]).catch(() => {}); }

/** The islet Audrey (or a friend) stands on. */
function islet(kit, w, d, h = 0) {
  const g = new THREE.Group();
  g.add(plinth(kit, { w, d }, { margin: 0.55, thick: 0.5 }));
  g.position.y = h;
  return g;
}

export function createVista(stage, kind, opts) {
  if (kind === 'kingdom' || kind === 'rest') return createKingdomVista(stage, kind, opts);
  const n = opts.chapter || 1;
  const L = lightFor(n);
  const kit = createKit(L); kit.reduced = opts.reduced;
  const root = new THREE.Group(); stage.world.add(root);
  const ambient = new THREE.Group(); stage.scene.add(ambient);
  const figures = []; const props = []; const ticks = [];
  const v = { kind, dispose() { off(); stage.world.remove(root); stage.scene.remove(ambient); stage.zoom = 1; }, resize: (W, H) => layout(W, H) };
  let layoutFn = () => {};
  let dress = null;
  let prologueScale = 1;

  const focus = new THREE.Vector3(0, 0, 0);
  const lift = n === 3 ? 0.85 : 0; // the lake's islets stand a little above the water
  const place = (obj, fx, fy, W, H, s, y = 0, parent = root) => {
    // fx, fy: fractions of the screen from the centre, fy positive = down; y the height of the ground it stands on
    const p = groundPoint(focus, fx * W / s, -fy * H / s, y + lift);
    obj.position.copy(p);
    parent.add(obj);
    return obj;
  };
  const fig = (id, pose = 'idle') => { const f = makeFigure(id, kit); f.setPose(pose); figures.push(f); root.add(f.group); return f; };

  function layout(W, H) {
    // the picture is about 4.2 world units across at most, so a narrow screen scales the whole tableau down with it
    const s = Math.min((AUDREY_SHARE * H) / (1.7 * ISO) * (kind === 'prologue' ? prologueScale : 1.0), W / (kind === 'prologue' ? 3.4 : 4.2));
    stage.setView({ W, H, s, cx: W / 2, cy: H / 2, focus });
    stage.resize(W, H);
    stage.pivot.position.set(0, 0, 0); root.position.set(0, 0, 0);
    stage.setLight(L, { r: 9, focus });
    stage.zoom = 1;
    stage.setYaw(0, true);
    layoutFn(W, H, s);
    v.afterLayout?.(W, H, s);
    if (v.sea) cloudHorizon(v.sea, H, stage.renderer.getPixelRatio(), 0.34);
    if (dress) dress.relayout(focus, W / s, H / s, H, stage.renderer.getPixelRatio(), 0.45);
    stage.invalidate(600);
  }

  const off = stage.onFrame((dt, now) => {
    let busy = false;
    for (const f of figures) { f.group.rotation.y += (f.faceTo - f.group.rotation.y) * Math.min(1, dt * 6); f.update(dt, now, { lookY: f.lookY }); if (f.pose === 'glad' || f.pose === 'wave' || f.hopT < 1) busy = true; }
    for (const p of props) { p.tick?.(dt, now / 1000); }
    for (const t of ticks) if (t(dt, now / 1000)) busy = true;
    if (dress) { for (const t of dress.ticks) t(dt, now / 1000); }
    return busy;
  });

  stage.setLight(L, { r: 9, focus });
  if (kind === 'card' || kind === 'crossing') {
    dress = dressing(kit, L, n, { seed: kind === 'card' ? 3 : 5, reduced: opts.reduced });
    ambient.add(dress.group);
  }
  const ready = fontsReady();

  if (kind === 'card') {
    const a = fig('audrey', 'idle'); a.faceTo = Math.PI / 4 + 0.25;
    const isl = islet(kit, 2.2, 1.8); const beacon = goalProp(kit, `c${n}k`); props.push(beacon);
    const far = islet(kit, 1.4, 1.4);
    const sign = titleSign(n, n === 3 ? 'The Water Garden' : n === 4 ? 'The Plum Tower' : ['', 'Coral Harbour', 'Peach Terraces', '', '', 'Beacon Peak'][n], ['', 'A quiet quay at four o\'clock.', 'The wind smells of blossom.', 'The water is as still as glass.', 'Night is coming. The lanterns wake.', 'The highest light of all.'][n], kit);
    root.add(isl, far, a.group, beacon.group, sign);
    ready.then(() => {
      sign.userData.tex.needsUpdate = true;
      // redraw once the fonts are in, so the lettering is never the fallback face
      const fresh = titleSign(n, n === 3 ? 'The Water Garden' : n === 4 ? 'The Plum Tower' : ['', 'Coral Harbour', 'Peach Terraces', '', '', 'Beacon Peak'][n], ['', 'A quiet quay at four o\'clock.', 'The wind smells of blossom.', 'The water is as still as glass.', 'Night is coming. The lanterns wake.', 'The highest light of all.'][n], kit);
      sign.children[0].material[4].map = fresh.children[0].material[4].map; sign.children[0].material[4].needsUpdate = true;
      stage.invalidate(300);
    });
    layoutFn = (W, H, s) => {
      const portrait = H > W; const phone = W < 600;
      // portrait: the whole tableau rides high, so Audrey stands clear above the narration bar and the Start button
      place(isl, portrait ? (phone ? -0.24 : -0.2) : -0.27, portrait ? 0.17 : 0.2, W, H, s, 0);
      a.group.position.copy(isl.position).add(new THREE.Vector3(0, 0.0, 0));
      far.scale.setScalar(0.7);
      place(far, portrait ? 0.27 : 0.28, portrait ? (phone ? 0.0 : -0.04) : 0.02, W, H, s, 0);
      beacon.group.scale.setScalar(0.8);
      beacon.group.position.copy(far.position).add(new THREE.Vector3(0, 0.0, 0));
      beacon.group.position.y = far.position.y + 0.0;
      const sc = portrait ? Math.min(phone ? 0.74 : 0.72, (W / s) / 4.7) : Math.min(1.05, (W / s) / 6.6);
      const sp = groundPoint(focus, (portrait ? (phone ? -0.1 : -0.13) : -0.16) * W / s, (portrait ? (phone ? 0.2 : 0.345) : 0.3) * H / s, 1.6);
      sign.position.copy(sp); sign.rotation.y = Math.PI / 4; sign.scale.setScalar(sc);
      a.group.position.y = isl.position.y + 0.0;
      a.group.position.set(isl.position.x, isl.position.y + GROUND + 0.5 + 0.0, isl.position.z);
      a.group.position.y = isl.position.y + GROUND;
      beacon.group.position.set(far.position.x, far.position.y + GROUND, far.position.z);
    };
    a.setPose('idle');
  } else if (kind === 'crossing') {
    const helper = ['', 'hugh', 'mia', 'olivia', 'luke', 'bella'][n];
    const a = fig('audrey', 'idle'); const c = fig(helper, 'idle');
    const isl1 = islet(kit, 2, 2); const isl2 = islet(kit, 2.2, 2);
    const beacon = goalProp(kit, `c${n}k`); props.push(beacon); const hill = islet(kit, 1.2, 1.2);
    const stuck = new THREE.Group();
    root.add(isl1, isl2, a.group, c.group, hill, beacon.group, stuck);
    // the stuck thing, per chapter
    if (n === 1) { const g2 = goalProp(kit, 'c1h'); stuck.add(g2.group); g2.group.position.y = 0; }
    else if (n === 2) { const g2 = goalProp(kit, 'c2h'); stuck.add(g2.group); }
    else if (n === 3) { const r = box(0.8, 0.12, 0.8, kit.woodLight, 0, 0, 0); stuck.add(r); r.scale.setScalar(0.7); ticks.push((dt, t) => { r.position.y = Math.sin(t * 1.3) * 0.04; r.rotation.y = t * 0.12; return true; }); }
    else if (n === 4) { const g2 = goalProp(kit, 'c4h'); stuck.add(g2.group); }
    else { const g2 = goalProp(kit, 'c5h'); stuck.add(g2.group); }
    c.group.visible = true;
    layoutFn = (W, H, s) => {
      const portrait = H > W; const phone = W < 600;
      // portrait: both children and the hill stand above the narration bar, so no head or foot is covered
      place(isl1, portrait ? -0.2 : -0.28, portrait ? (phone ? -0.03 : 0.13) : 0.08, W, H, s, 0);
      place(isl2, portrait ? 0.16 : 0.2, portrait ? (phone ? -0.15 : -0.06) : 0.04, W, H, s, 0);
      place(hill, portrait ? 0.3 : 0.4, portrait ? (phone ? -0.3 : -0.33) : -0.3, W, H, s, 0); hill.scale.setScalar(0.62);
      beacon.group.scale.setScalar(0.8);
      a.group.position.set(isl1.position.x, isl1.position.y + GROUND, isl1.position.z); a.faceTo = Math.PI / 4 + 0.3;
      c.group.position.set(isl2.position.x - 0.3, isl2.position.y + GROUND, isl2.position.z + 0.1); c.faceTo = Math.PI / 4 - 0.5;
      stuck.position.set(isl2.position.x + (n === 3 ? 1.6 : 0.7), isl2.position.y + (n === 3 ? 0.12 : GROUND + 0.05), isl2.position.z + (n === 3 ? 1.3 : -0.4));
      beacon.group.position.set(hill.position.x, hill.position.y + GROUND, hill.position.z);
    };
    a.setPose('thinking'); c.setPose('idle');
  } else if (kind === 'prologue') {
    buildPrologue(opts.panel || 0);
  }

  function buildPrologue(panel) {
    const a = fig('audrey', panel === 2 ? 'glad' : 'idle');
    const m = fig('mommy', panel === 1 ? 'kneel' : 'idle');
    a.faceTo = Math.PI / 4; m.faceTo = Math.PI / 4;
    const room = panel <= 2;
    const scaleOf = [0.5, 0.74, 0.95, 0.6][panel];
    focus.set(0, [1.5, 0.9, 0.5, 0.6][panel], [-0.8, -0.2, 0, -0.4][panel]);
    if (room) {
      // the tower room: a tiled floor, two walls, an arched window on the north wall, a hearth, a rug
      // long warm floorboards, not a chessboard: the room is a place people live in
      const seaP = cloudSeaFor(L, { y: -2.4, size: 90 }); root.add(seaP); v.sea = seaP;
      const rockP = new THREE.Mesh(cached('prorock', () => { const k = new THREE.ConeGeometry(3.7, 3.4, 8); k.rotateX(Math.PI); return k; }), kit.rock); rockP.position.set(0, -0.45 - 1.7, 0); rockP.castShadow = true; root.add(rockP);
      const boards = ['#C98B5A', '#BE7F52', '#D49A68', '#C48458'].map((c) => lam(c));
      for (let j = -3; j <= 3; j += 1) root.add(box(7, 0.3, 0.97, boards[(j + 3) % 4], 0, -0.3, j));
      const wallShape = new THREE.Shape(); wallShape.moveTo(-3.5, 0); wallShape.lineTo(3.5, 0); wallShape.lineTo(3.5, 4.8); wallShape.lineTo(-3.5, 4.8); wallShape.closePath();
      const hole = new THREE.Path(); hole.moveTo(-1.0, 1.3); hole.lineTo(1.0, 1.3); hole.lineTo(1.0, 3.0); hole.absarc(0, 3.0, 1.0, 0, Math.PI, false); hole.lineTo(-1.0, 1.3); wallShape.holes.push(hole);
      const north = new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape, { depth: 0.45, bevelEnabled: false }), kit.wall);
      north.position.set(0, 0, -4.0); north.castShadow = true; north.receiveShadow = true; root.add(north);
      const west = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.8, 8), kit.wallShade); west.position.set(-3.75, 2.4, 0); west.castShadow = true; west.receiveShadow = true; root.add(west);
      root.add(box(2.4, 0.16, 0.7, kit.stoneAltFlat, 0, 1.2, -3.7)); // the sill
      const tap = box(0.05, 1.6, 2.4, lam('#C8465A'), -3.5, 1.8, -1.0); root.add(tap); root.add(box(0.06, 0.14, 2.6, kit.brass, -3.5, 3.45, -1.0));
      const hearth = box(1.6, 1.2, 0.8, kit.wallShade, 2.2, 0, -3.5); root.add(hearth); root.add(box(1.1, 0.7, 0.1, lam('#2A1631'), 2.2, 0.12, -3.1));
      const rug = box(3.2, 0.03, 2.6, lam('#2BB0A8'), 0.1, 0.0, 0.2); root.add(rug); root.add(box(2.8, 0.035, 2.2, lam('#F26B5B'), 0.1, 0.0, 0.2)); root.add(box(2.5, 0.04, 1.9, lam('#FFE2C6'), 0.1, 0.0, 0.2));
      // the Queen's map table with the five beacons marked on it, a book-shelf and two hanging lamps
      const wood = lam('#7A4A3A');
      const table = new THREE.Group();
      table.add(box(1.9, 0.12, 1.1, wood, 0, 0.5, 0), box(1.96, 0.03, 1.16, lam('#2BB0A8'), 0, 0.62, 0));
      for (const [lx, lz] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) table.add(box(0.1, 0.5, 0.1, wood, lx, 0, lz));
      table.add(box(1.7, 0.02, 0.9, lam('#FFE2C6'), 0, 0.655, 0));
      [['#F26B5B', -0.7, 0.18], ['#F5A27A', -0.35, -0.2], ['#2BB0A8', 0.0, 0.14], ['#8E5AA8', 0.38, -0.18], ['#FFC857', 0.72, 0.1]].forEach(([c, mx, mz]) => { const m = cyl(0.05, 0.07, 0.26, 6, lam(c)); m.position.set(mx, 0.8, mz); table.add(m); const k = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 0), new THREE.MeshBasicMaterial({ color: '#4B3A70' })); k.position.set(mx, 0.98, mz); table.add(k); });
      table.position.set(0.1, 0, 0.2); root.add(table);
      const shelf = new THREE.Group();
      shelf.add(box(0.5, 2.4, 2.0, lam('#6B3F2E'), 0, 0, 0));
      for (let r = 0; r < 4; r += 1) { for (let b = 0; b < 8; b += 1) { const bh = 0.36 + ((b * 7 + r) % 3) * 0.06; shelf.add(box(0.3, bh, 0.14, lam(['#F26B5B', '#2BB0A8', '#FFC857', '#8E5AA8', '#F5A27A'][(b + r * 2) % 5]), 0.27, 0.1 + r * 0.55, -0.85 + b * 0.22)); } shelf.add(box(0.46, 0.04, 1.96, lam('#4A2A20'), 0, 0.02 + r * 0.55, 0)); }
      shelf.position.set(-3.3, 0, 2.2); root.add(shelf);
      for (const [lx, lz] of [[-2.5, 0.2], [1.9, -0.8]]) {
        const cord = box(0.02, 1.7, 0.02, kit.brass, lx, 3.2, lz); root.add(cord);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFE9A8' })); lamp.position.set(lx, 3.1, lz); root.add(lamp);
        const lh = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFC857', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false })); lh.scale.set(2.2, 2.2, 1); lh.position.set(lx, 3.1, lz); root.add(lh);
      }
      const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FF9A4A', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })); fire.scale.set(1.5, 1.7, 1); fire.position.set(2.2, 0.7, -3.0); root.add(fire);
      ticks.push((dt, t) => { fire.scale.set(1.4 + Math.sin(t * 9) * 0.1, 1.6 + Math.sin(t * 7) * 0.15, 1); return panel < 2; });
      // five dark beacons far away, seen through the arch: put in screen space once the view is known
      const beacons = [];
      for (let i = 0; i < 5; i += 1) { const t = new THREE.Group(); const body = cyl(0.06, 0.09, 0.5 + (i % 2) * 0.14, 6, lam('#3A1D4A')); body.position.y = 0.25; const cap = cone(0.12, 0.16, 6, lam('#5A2A63')); cap.position.y = 0.55 + (i % 2) * 0.14; const coal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 0), new THREE.MeshBasicMaterial({ color: '#4B3A70' })); coal.position.y = 0.66 + (i % 2) * 0.14; t.add(body, cap, coal); root.add(t); beacons.push(t); }
      v.afterLayout = (W, H, s) => {
        stage.scene.updateMatrixWorld(true);
        const wc = stage.project(new THREE.Vector3(0, 1.9, -3.8));
        beacons.forEach((t, i) => { const rx = (wc.x - W / 2) / s + (i - 2) * 0.34; const uy = (H / 2 - wc.y) / s - 0.35 + Math.sin(i * 1.7) * 0.12; t.position.copy(groundPoint(focus, rx, uy, -2.4)); t.scale.setScalar(1.0); });
      };
      m.group.position.set(panel === 0 ? 1.45 : -0.5, 0, panel === 0 ? 0.55 : 0.0);
      a.group.position.set(0.9, 0, 0.7);
      if (panel === 0) { m.faceTo = Math.PI / 4 + 0.35; a.group.visible = false; m.setPose('idle'); }
      else if (panel === 1) { m.faceTo = Math.PI * 0.75; a.faceTo = -Math.PI * 0.25; m.group.position.set(-0.75, 0, 0.75); a.group.position.set(0.55, 0, -0.55); }
      else { m.group.visible = false; a.group.position.set(-0.9, 0, 0.4); }
    }
    if (panel === 2) {
      const big = new THREE.Group();
      const body = cyl(0.3, 0.36, 0.6, 6, new THREE.MeshBasicMaterial({ color: '#FFE9A8' })); body.position.y = 0.6; big.add(body);
      const capL = cone(0.46, 0.3, 6, kit.brass); capL.position.y = 1.05; big.add(capL);
      const baseL = cyl(0.38, 0.32, 0.12, 6, kit.brass); baseL.position.y = 0.28; big.add(baseL);
      for (let i = 0; i < 6; i += 1) { const bar = box(0.04, 0.62, 0.04, kit.brass, Math.cos(i * 1.047) * 0.34, 0.3, Math.sin(i * 1.047) * 0.34); big.add(bar); }
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFD27A', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(3, 3, 1); halo.position.y = 0.6; big.add(halo);
      const ember = makeEmber(); ember.scale.setScalar(2.4); ember.position.y = 0.62; big.add(ember);
      big.scale.setScalar(1.2); big.position.set(0.1, 0.66, 0.2);
      root.add(big);
      ticks.push((dt, t) => { ember.userData.tick(t); ember.position.x = Math.sin(t * 1.6) * 0.1; ember.position.y = 0.62 + Math.sin(t * 2.3) * 0.06; halo.material.opacity = 0.7 + Math.sin(t * 5) * 0.1; return true; });
    } else if (panel === 3) {
      // the castle gate and the first path winding down
      const gateShape = new THREE.Shape(); gateShape.moveTo(-1.7, 0); gateShape.lineTo(1.7, 0); gateShape.lineTo(1.7, 3.6); gateShape.lineTo(-1.7, 3.6); gateShape.closePath();
      const gh = new THREE.Path(); gh.moveTo(-0.85, 0); gh.lineTo(0.85, 0); gh.lineTo(0.85, 1.8); gh.absarc(0, 1.8, 0.85, 0, Math.PI, false); gh.lineTo(-0.85, 0); gateShape.holes.push(gh);
      const gate = new THREE.Mesh(new THREE.ExtrudeGeometry(gateShape, { depth: 0.7, bevelEnabled: false }), kit.wall); gate.position.set(-1.0, -0.3, -2.4); gate.castShadow = true; gate.receiveShadow = true; root.add(gate);
      root.add(box(8, 0.3, 8, lam('#6FAF9A'), 0, -0.6, 0));
      for (const x of [-3.0, 0.9]) { const tw = cyl(0.6, 0.72, 4.8, 8, kit.wallShade); tw.position.set(x, 1.9, -2.2); tw.castShadow = true; root.add(tw); const rf = cone(0.88, 1.0, 8, kit.roof); rf.position.set(x, 4.8, -2.2); root.add(rf); root.add(box(0.14, 0.34, 0.03, kit.glass, x, 3.0, -1.58)); }
      root.add(box(4.6, 0.7, 0.4, kit.wallShade, -1.0, 3.7, -2.4));
      for (let i = 0; i < 9; i += 1) root.add(box(1.0 - i * 0.04, 0.12, 1.0, kit.stoneFlat, 0.6 + i * 0.55 + Math.sin(i * 0.8) * 0.25, -0.35 - i * 0.07, 0.5 + i * 0.5));
      for (let i = 0; i < 4; i += 1) { const t = cone(0.4, 0.9, 6, i % 2 ? kit.leaf : kit.leafDark); t.position.set(-2.8 + i * 0.5, 0.2, 1.6 + (i % 2) * 0.7); root.add(t); }
      a.group.position.set(0.7, 0, 0.35); a.faceTo = Math.PI / 4 + 0.5; m.group.visible = false;
    }
    for (const f of figures) f.group.rotation.y = f.faceTo || Math.PI / 4;
    stage.setLight(L, { r: 9, focus });
    prologueScale = scaleOf;
    layoutFn = () => {};
  }

  layout(opts.W, opts.H);
  for (const f of figures) f.group.rotation.y = f.faceTo ?? Math.PI / 4;
  v.figures = figures;
  return v;
}
