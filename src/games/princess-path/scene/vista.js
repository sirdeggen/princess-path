// Wide shots that are not puzzles: the prologue panels, the chapter card, the crossing. Each one is a small tableau in the
// same faceted style, laid out for the screen shape, with Audrey at 28 percent of the screen height or more.
import * as THREE from 'three';
import { createKit, contactShadow, shade } from './kit.js';
import { box, mesh } from './build.js';
import { dressing, farPoint, groundPoint, goalProp, plinth, GROUND, cone, cyl, lam, bunting } from './set.js';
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
  5: { bg: '#D9D2E8', fg: '#FFC857', edge: '#5B4A80', plank: false },
};

export function titleSign(n, place, sub, kit) {
  const st = SIGNS[n];
  const W = 1024; const H = 360;
  const tex = letterTexture(W, H, (g, w, h) => {
    g.fillStyle = st.bg; g.fillRect(0, 0, w, h);
    if (n === 1) { for (let i = 0; i < 6; i += 1) { g.fillStyle = i % 2 ? '#E85A4A' : '#F77A6A'; g.fillRect(0, i * (h / 6), w, h / 6 - 3); } }
    if (n === 2) { for (let i = 0; i < 40; i += 1) { g.fillStyle = `rgba(90,50,30,${0.05 + (i % 3) * 0.03})`; g.fillRect(0, i * 9, w, 2); } }
    if (n === 5) { for (let i = 0; i < 300; i += 1) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.2})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } }
    g.strokeStyle = st.edge; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 54px Andika, sans-serif'; g.fillStyle = st.fg; g.globalAlpha = 0.9; g.fillText(`Chapter ${n}`, w / 2, 70); g.globalAlpha = 1;
    let size = 120; g.font = `700 ${size}px Philosopher, serif`;
    while (g.measureText(place).width > w - 80 && size > 50) { size -= 6; g.font = `700 ${size}px Philosopher, serif`; }
    g.lineWidth = 8; g.strokeStyle = n === 5 ? '#5B4A80' : 'rgba(58,29,74,0.35)'; g.strokeText(place, w / 2 + 3, 205 + 4); g.fillStyle = st.fg; g.fillText(place, w / 2, 205);
    g.font = '400 40px Andika, sans-serif'; g.fillStyle = st.fg; g.globalAlpha = 0.85; g.fillText(sub, w / 2, 304); g.globalAlpha = 1;
  });
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.26, 0.12), [lam(st.edge), lam(st.edge), lam(st.edge), lam(st.edge), new THREE.MeshBasicMaterial({ map: tex }), lam(st.edge)]);
  board.castShadow = true; g.add(board);
  const post = (x) => g.add(box(0.1, 1.6, 0.1, kit.wood, x, -1.8, -0.05));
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
    const s = (AUDREY_SHARE * H) / (1.7 * ISO) * (kind === 'prologue' ? 1.0 : 1.0);
    stage.setView({ W, H, s, cx: W / 2, cy: H / 2, focus });
    stage.resize(W, H);
    stage.pivot.position.set(0, 0, 0); root.position.set(0, 0, 0);
    stage.setLight(L, { r: 9, focus });
    stage.zoom = 1;
    stage.setYaw(0, true);
    layoutFn(W, H, s);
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
    dress = dressing(kit, L, n, { seed: kind === 'card' ? 3 : 5 });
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
      const portrait = H > W;
      const k = Math.min(1, (W / s) / 6.4);
      void k;
      place(isl, portrait ? -0.18 : -0.27, portrait ? 0.3 : 0.2, W, H, s, 0);
      a.group.position.copy(isl.position).add(new THREE.Vector3(0, 0.0, 0));
      far.scale.setScalar(0.7);
      place(far, portrait ? 0.27 : 0.28, portrait ? -0.12 : 0.02, W, H, s, 0);
      beacon.group.scale.setScalar(0.8);
      beacon.group.position.copy(far.position).add(new THREE.Vector3(0, 0.0, 0));
      beacon.group.position.y = far.position.y + 0.0;
      const sp = groundPoint(focus, (portrait ? 0 : 0.02) * W / s, (portrait ? 0.3 : 0.24) * H / s, 1.6);
      sign.position.copy(sp); sign.rotation.y = Math.PI / 4; sign.scale.setScalar(Math.min(1.1, (W / s) / 4.2));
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
      const portrait = H > W;
      place(isl1, portrait ? -0.2 : -0.28, portrait ? 0.3 : 0.18, W, H, s, 0);
      place(isl2, portrait ? 0.16 : 0.2, portrait ? 0.0 : 0.12, W, H, s, 0);
      place(hill, portrait ? 0.3 : 0.4, portrait ? -0.36 : -0.3, W, H, s, 0); hill.scale.setScalar(0.62);
      beacon.group.scale.setScalar(0.8);
      a.group.position.set(isl1.position.x, isl1.position.y + GROUND, isl1.position.z); a.faceTo = Math.PI / 4 + 0.3;
      c.group.position.set(isl2.position.x - 0.3, isl2.position.y + GROUND, isl2.position.z + 0.1); c.faceTo = Math.PI / 4 - 0.5;
      stuck.position.set(isl2.position.x + 0.7, isl2.position.y + GROUND + (n === 3 ? 0.1 : 0.05), isl2.position.z - 0.4);
      beacon.group.position.set(hill.position.x, hill.position.y + GROUND, hill.position.z);
    };
    a.setPose('thinking'); c.setPose('idle');
  } else if (kind === 'prologue') {
    buildPrologue(opts.panel || 0);
  }

  function buildPrologue(panel) {
    const a = fig('audrey', panel === 2 ? 'glad' : 'idle');
    const m = fig('mommy', panel === 3 ? 'wave' : 'idle');
    a.faceTo = Math.PI / 4; m.faceTo = Math.PI / 4;
    const floor = box(7, 0.3, 7, kit.plinth, 0, -0.3, 0); root.add(floor);
    for (let i = -3; i <= 3; i += 1) root.add(box(0.02, 0.01, 7, kit.stoneAlt, i + 0.5, 0, 0));
    if (panel <= 1) {
      // the tower room: a back wall with an arched window, the five dark beacons far off
      const wallShape = new THREE.Shape(); wallShape.moveTo(-3.5, 0); wallShape.lineTo(3.5, 0); wallShape.lineTo(3.5, 5); wallShape.lineTo(-3.5, 5); wallShape.closePath();
      const hole = new THREE.Path(); hole.moveTo(-0.9, 1.2); hole.lineTo(0.9, 1.2); hole.lineTo(0.9, 3.0); hole.absarc(0, 3.0, 0.9, 0, Math.PI, false); hole.lineTo(-0.9, 1.2); wallShape.holes.push(hole);
      const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape, { depth: 0.4, bevelEnabled: false }), kit.wall);
      wall.position.set(-3, -0.3, -3.2); wall.rotation.y = Math.PI / 2 * 0 - Math.PI / 2 + Math.PI / 2; wall.castShadow = true; wall.receiveShadow = true;
      const w1 = wall.clone(); w1.rotation.y = 0; w1.position.set(0, -0.3, -3.6); w1.scale.set(1, 1, 1);
      root.add(w1);
      const wall2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5, 7), kit.wallShade); wall2.position.set(-3.6, 2.2, 0); root.add(wall2);
      // far hills with five unlit beacons, seen through the arch
      for (let i = 0; i < 5; i += 1) { const t = cyl(0.07, 0.1, 0.5 + (i % 2) * 0.15, 6, lam('#3A1D4A')); t.position.set(-1.6 + i * 0.8, 1.3 + (i % 3) * 0.25, -7); t.scale.setScalar(1.5); root.add(t); const cap = cone(0.14, 0.18, 6, lam('#5A2A63')); cap.position.set(t.position.x, t.position.y + 0.4, -7); root.add(cap); }
      const hearth = box(1.2, 1.0, 0.6, kit.wallShade, 2.4, -0.3, -3.1); root.add(hearth);
      const rug = box(2.2, 0.02, 1.6, lam('#8E5AA8'), 0, 0.0, 0.4); root.add(rug);
    }
    if (panel === 0) {
      layoutFn = (W, H, s) => { place(m.group, 0.0, 0.02, W, H, s, 0); m.group.position.y = 0; a.group.visible = false; m.faceTo = Math.PI / 4 - 0.8; m.setPose('idle'); };
    } else if (panel === 1) {
      layoutFn = (W, H, s) => { m.group.position.set(-0.3, 0, 0.2); a.group.position.set(0.9, 0, 0.9); m.faceTo = Math.PI / 4 + 0.9; a.faceTo = Math.PI / 4 - 2.3; m.torso.rotation.x = 0.22; };
      ticks.push(() => { m.torso.rotation.x = 0.22; return false; });
    } else if (panel === 2) {
      layoutFn = (W, H, s) => { a.group.position.set(-0.8, 0, 0.3); m.group.visible = false; };
      const big = new THREE.Group();
      const body = cyl(0.3, 0.36, 0.6, 6, lam('#FFE9A8')); big.add(body); body.material = new THREE.MeshBasicMaterial({ color: '#FFE9A8' }); body.position.y = 0.6;
      const capL = cone(0.46, 0.3, 6, kit.brass); capL.position.y = 1.05; big.add(capL);
      const baseL = cyl(0.38, 0.32, 0.12, 6, kit.brass); baseL.position.y = 0.28; big.add(baseL);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFD27A', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(3, 3, 1); halo.position.y = 0.6; big.add(halo);
      const ember = makeEmber(); ember.scale.setScalar(2.4); ember.position.y = 0.62; big.add(ember);
      big.scale.setScalar(1.7); big.position.set(1.2, 0, 0.5);
      root.add(big);
      ticks.push((dt, t) => { ember.userData.tick(t); ember.position.x = Math.sin(t * 1.6) * 0.1; ember.position.y = 0.62 + Math.sin(t * 2.3) * 0.06; halo.material.opacity = 0.7 + Math.sin(t * 5) * 0.1; return true; });
      const hearth = box(1.4, 1.2, 0.7, kit.wallShade, 2.6, -0.3, -2.4); root.add(hearth);
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FF9A4A', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); fl.scale.set(1.6, 1.8, 1); fl.position.set(2.6, 1.2, -2.1); root.add(fl);
      ticks.push((dt, t) => { fl.scale.set(1.5 + Math.sin(t * 9) * 0.1, 1.7 + Math.sin(t * 7) * 0.15, 1); return true; });
    } else {
      // the castle gate and the first path
      const gateShape = new THREE.Shape(); gateShape.moveTo(-1.6, 0); gateShape.lineTo(1.6, 0); gateShape.lineTo(1.6, 3.6); gateShape.lineTo(-1.6, 3.6); gateShape.closePath();
      const gh = new THREE.Path(); gh.moveTo(-0.8, 0); gh.lineTo(0.8, 0); gh.lineTo(0.8, 1.7); gh.absarc(0, 1.7, 0.8, 0, Math.PI, false); gh.lineTo(-0.8, 0); gateShape.holes.push(gh);
      const gate = new THREE.Mesh(new THREE.ExtrudeGeometry(gateShape, { depth: 0.6, bevelEnabled: false }), kit.wall); gate.position.set(-1.0, -0.3, -2.2); gate.castShadow = true; gate.receiveShadow = true; root.add(gate);
      for (const x of [-2.6, 0.6]) { const tw = cyl(0.55, 0.65, 4.4, 8, kit.wallShade); tw.position.set(x, 1.9, -2.0); tw.castShadow = true; root.add(tw); const rf = cone(0.8, 0.9, 8, kit.roof); rf.position.set(x, 4.5, -2.0); root.add(rf); }
      for (let i = 0; i < 6; i += 1) root.add(box(0.9 - i * 0.04, 0.12, 0.9, kit.stone, 1.3 + i * 0.55, -0.3 + 0.0 - i * 0.04, 0.4 + i * 0.5));
      layoutFn = (W, H, s) => { a.group.position.set(0.7, 0, 0.5); a.faceTo = Math.PI / 4 + 0.7; m.group.position.set(-2.8, 0.0, -0.5); m.group.visible = false; };
    }
    if (panel <= 1) {
      if (panel === 1) {} else { layoutFn = ((prev) => (W, H, s) => { prev(W, H, s); })(layoutFn); }
    }
    for (const f of figures) f.group.rotation.y = f.faceTo || Math.PI / 4;
    stage.setLight(L, { r: 9, focus });
  }

  layout(opts.W, opts.H);
  for (const f of figures) f.group.rotation.y = f.faceTo ?? Math.PI / 4;
  v.figures = figures;
  void contactShadow; void shade; void mesh; void bunting;
  return v;
}
