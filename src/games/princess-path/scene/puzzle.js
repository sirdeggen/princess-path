// The puzzle scene: builds an island from a puzzle, keeps its meshes in step with the rules state, lights the road,
// picks what a finger meant, and walks the figures along their routes (stairs, lifts, rafts and picture-joins).
import * as THREE from 'three';
import { act, cellKey, cellsFor, footprint, network, openings, routes, searchIn, viewJoins, visible as ruleVisible, VIEW_AXIS, tappable } from '../rules.js';
import { createKit, TOP, disposeTree } from './kit.js';
import { blockView, bridgeView, giftMesh, leverView, liftView, lilyRing, padView, pillar, raftView, socketView, stairsView, stoneView } from './build.js';
import { GROUND, dressing, boardTable, goalProp, islet } from './set.js';
import { makeEmber, makeFigure, glowTexture } from './figures.js';
import { lightFor } from './tokens.js';
import { rippleRing } from './water.js';
import { smooth } from './anim.js';
import { box } from './build.js';
import { viewFor } from '../fit.js';

const Q = Math.PI / 2;

const surfaceOf = (p) => (p.type === 'pad' ? 0.36 : p.type === 'lift' ? 0.36 : p.type === 'raft' ? 0.27 : TOP);

export function createPuzzleScene(stage, { reduced = false } = {}) {
  const T = stage.THREE;
  const world = stage.world;
  const root = new T.Group();
  world.add(root);
  const ambient = new T.Group();
  stage.scene.add(ambient);
  const raycaster = new T.Raycaster();
  const ps = { root, ambient, views: new Map(), figures: new Map(), puzzle: null, state: null, kit: null, dressing: null, props: null, extra: [], ticks: [] };
  let glowInfo = { reach: new Map(), entry: new Map() };
  let ring = null; let ringT = 0; let ringBoost = 0;
  let walking = false;
  let lastState = null;
  let puffs = [];
  let beads = [];
  let ember = null;
  let emberGoal = null; let emberUntil = 0;
  let ripple = null;
  let chapter = 1;
  let layout = { W: 1, H: 1 };
  let yawTurns = 0;
  const clock = { t: 0 };

  function clear() {
    for (const o of [...root.children, ...ambient.children]) disposeTree(o);
    for (const o of [...root.children]) root.remove(o);
    for (const o of [...ambient.children]) ambient.remove(o);
    ps.views.clear(); ps.figures.clear(); ps.ticks = []; puffs = []; beads = []; ps.dressing = null; ps.props = []; ps.puzzle = null; ps.ghostMesh = null; ember = null; ring = null;
  }

  function cellWorld(c, state = ps.state) {
    const piece = state && state.pieces.find((p) => cellsFor(p).some((q) => q.x === c.x && q.y === c.y && q.z === c.z));
    return new T.Vector3(c.x, c.y + (piece ? surfaceOf(piece) : TOP), c.z);
  }

  /** Build everything for a puzzle. */
  function load({ puzzle, gifts = [], state, ch = puzzle.chapter, W, H, lit = false, held = null }) {
    clear();
    ps.puzzle = puzzle; ps.state = state; chapter = ch; layout = { W, H };
    const L = lightFor(ch);
    const kit = createKit(L); kit.reduced = reduced;
    ps.kit = kit; ps.L = L; ps.gifts = gifts;
    const view = viewFor(puzzle, W, H);
    ps.view = view;
    const ext = view.extent;
    const focus = new T.Vector3(view.focus.x, view.focus.y, view.focus.z);

    // island, pillars, pieces
    const lake = ch === 3 && !puzzle.free;
    if (puzzle.free) root.add(boardTable(kit, ext)); else if (!lake) root.add(islet(kit, puzzle));
    const solidAt = (x, z, below) => { let top = null; for (const p of state.pieces) for (const c of footprint(p)) if (c.x === x && c.z === z && c.y < below && p.type !== 'socket') { const t = c.y + (p.type === 'stairs' ? 1 : p.type === 'block' ? 1 : 0.3); if (top === null || t > top) top = t; } return top; };
    for (const p of state.pieces) {
      let v = null;
      const cell = { x: p.x, y: p.y, z: p.z };
      if (p.type === 'straight' || p.type === 'corner' || p.type === 'tee') v = stoneView(kit, p);
      else if (p.type === 'pad') v = padView(kit, p, { start: puzzle.walkers.some((w) => w.from[0] === p.x && w.from[1] === p.y && w.from[2] === p.z && w.who === 'audrey') });
      else if (p.type === 'stairs') v = stairsView(kit, p);
      else if (p.type === 'bridge') v = bridgeView(kit, p);
      else if (p.type === 'lever') v = leverView(kit, p);
      else if (p.type === 'lift') v = liftView(kit, p);
      else if (p.type === 'raft') v = raftView(kit, p, lake ? 0.1 : 0);
      else if (p.type === 'block') v = blockView(kit, p, { top: !state.pieces.some((q) => q.type === 'block' && q.x === p.x && q.z === p.z && q.y === p.y + 1) });
      else if (p.type === 'socket') v = socketView(kit, p, giftMesh(kit, p.gift));
      if (!v) continue;
      if (p.type !== 'raft') v.group.position.set(cell.x, cell.y, cell.z);
      v.piece = p;
      ps.views.set(p.id, v);
      root.add(v.group);
      v.apply?.(p, true);
      if (p.type === 'raft') {
        for (const s of p.slots) root.add(lilyRing(kit, s[0], s[1] + 0.12, s[2]));
        continue;
      }
      if (['straight', 'corner', 'tee', 'pad', 'stairs', 'bridge', 'lever', 'lift', 'socket'].includes(p.type)) {
        const under = solidAt(p.x, p.z, p.y);
        const bottom = under === null ? (lake ? -1.4 : GROUND) : under;
        const pl = pillar(kit, p.x, p.z, bottom, p.y, p.type === 'lever' ? 0.5 : 0.62);
        if (pl && p.type !== 'lever') root.add(pl);
        else if (pl) root.add(pl);
      }
    }
    // lily rings under moving things are added above; lake bed visible through water
    // ribbons (twin stones) and lever threads
    ps.threads = [];
    const groups = new Map();
    for (const p of state.pieces) if (p.link) { if (!groups.has(p.link)) groups.set(p.link, []); groups.get(p.link).push(p); }
    for (const list of groups.values()) for (let i = 0; i + 1 < list.length; i += 1) root.add(ribbon(list[i], list[i + 1]));
    for (const p of state.pieces) if (p.type === 'lever') for (const tid of p.targets) { const t = state.pieces.find((q) => q.id === tid); if (t) { const th = thread(p, t); ps.threads.push({ lever: p.id, mesh: th }); root.add(th); } }

    // goal props
    ps.props = [];
    const goal = puzzle.walkers[0] || null;
    const gp = goalProp(kit, puzzle.goalProp || puzzle.id);
    ps.goalProp = gp;
    if (goal) {
      gp.group.position.set(goal.to[0], goal.to[1] + gp.group.position.y, goal.to[2]);
      root.add(gp.group);
      gp.light(lit);
      ps.props.push(gp);
    }
    // figures
    const startFace = Math.PI / 4;
    puzzle.walkers.forEach((w, i) => {
      const f = makeFigure(w.who, kit);
      const c = { x: w.from[0], y: w.from[1], z: w.from[2] };
      const pos = cellWorld(c, state);
      f.group.position.copy(pos);
      f.heading = startFace;
      f.group.rotation.y = startFace;
      f.cell = c;
      ps.figures.set(w.who, f);
      root.add(f.group);
      if (w.who === 'audrey') f.setPose('thinking'); else f.setPose('idle');
    });
    if (held && held.length) {
      held.forEach((who, i) => {
        if (ps.figures.has(who)) return;
        const f = makeFigure(who, kit);
        const w = puzzle.walkers[0];
        if (ch === 3) { // the lake has no quay: she waits on a small wooden float beside the start pad
          const fx = w.from[0] - 1.55; const fz = w.from[2] + 0.85; const fl = box(0.95, 0.1, 0.95, kit.woodLight, fx, w.from[1] + 0.26, fz); fl.castShadow = true; fl.receiveShadow = true; root.add(fl);
          f.group.position.set(fx, w.from[1] + 0.36, fz);
        }
        else f.group.position.set(w.from[0] - 0.95, GROUND + (w.from[1] ? 0 : 0), w.from[2] + 0.55 + i * 0.7);
        f.setPose('wave'); f.heading = Math.PI / 4; f.group.rotation.y = f.heading;
        ps.figures.set(who, f); root.add(f.group);
      });
    }
    if (puzzle.id === 'c5k' && goal) {
      const dad = makeFigure('daddy', kit);
      dad.group.position.set(goal.to[0] + 0.3, goal.to[1] + 0.36, goal.to[2] - 0.3); // to her right on the screen, never in front of her
      dad.setPose('idle'); dad.faceTo = Math.PI / 4;
      ps.figures.set('daddy', dad); root.add(dad.group);
    }
    ember = makeEmber();
    root.add(ember);
    ripple = rippleRing(); root.add(ripple);
    // break ring
    ring = new T.Mesh(new T.TorusGeometry(0.35, 0.025, 6, 28), new T.MeshBasicMaterial({ color: '#FFC857', transparent: true, opacity: 0.0, depthTest: false, depthWrite: false }));
    ring.rotation.x = Math.PI / 2; ring.renderOrder = 8; ring.visible = false;
    root.add(ring);

    // surroundings and light
    const dr = dressing(kit, L, ch, { reduced });
    ps.dressing = dr;
    ambient.add(dr.group);
    stage.setLight(L, { r: Math.max(ext.w, ext.d) * 0.9 + 4, focus });
    place(W, H);
    apply(state, { instant: true });
    stage.invalidate(500);
  }

  function place(W, H) {
    layout = { W, H };
    const view = viewFor(ps.puzzle, W, H, yawOf(ps.state));
    ps.view = view;
    const f = view.focus;
    stage.zoom = 1;
    stage.setView({ W, H, s: view.s, cx: view.cx, cy: view.cy, focus: new T.Vector3(f.x, f.y, f.z) });
    stage.resize(W, H);
    const focus = new T.Vector3(f.x, f.y, f.z);
    stage.pivot.position.set(f.x, 0, f.z);
    // keep the world group positioned so its pivot is the footprint centre
    root.position.set(-f.x, 0, -f.z);
    // lights relative to the focus
    stage.setLight(ps.L, { r: Math.max(view.extent.w, view.extent.d) * 0.9 + 4, focus });
    if (ps.dressing) ps.dressing.relayout(focus, W / view.s, H / view.s, H, stage.renderer.getPixelRatio(), 0.4);
  }

  function ribbon(a, b) {
    const pa = new T.Vector3(a.x, a.y + 0.45, a.z); const pb = new T.Vector3(b.x, b.y + 0.45, b.z);
    const mid = pa.clone().add(pb).multiplyScalar(0.5); mid.y += 0.55;
    const curve = new T.QuadraticBezierCurve3(pa, mid, pb);
    const m = new T.Mesh(new T.TubeGeometry(curve, 20, 0.022, 5), new T.MeshBasicMaterial({ color: '#FFC857' }));
    m.userData.ribbon = true;
    return m;
  }
  function thread(l, t) {
    const pa = new T.Vector3(l.x, l.y + 0.5, l.z); const pb = new T.Vector3(t.x, t.y + 0.35, t.z);
    const mid = pa.clone().add(pb).multiplyScalar(0.5); mid.y += 0.35;
    const curve = new T.QuadraticBezierCurve3(pa, mid, pb);
    const m = new T.Mesh(new T.TubeGeometry(curve, 24, 0.012, 4), new T.MeshBasicMaterial({ color: '#FFE9A8', transparent: true, opacity: 0.45 }));
    m.userData.curve = curve;
    return m;
  }

  /** Bring every mesh to a rules state. */
  function apply(state, { instant = false } = {}) {
    const prev = ps.state;
    ps.state = state;
    for (const p of state.pieces) {
      const v = ps.views.get(p.id);
      if (!v) continue;
      const before = v.piece;
      v.piece = p;
      if (v.apply) {
        v.apply(p, instant);
        if (!instant && before && ['straight', 'corner', 'tee', 'stairs'].includes(p.type) && (before.rot || 0) !== (p.rot || 0)) puff(p);
      }
    }
    for (const th of ps.threads || []) { const lv = state.pieces.find((q) => q.id === th.lever); th.mesh.material.opacity = lv && lv.on ? 0.9 : 0.4; }
    if (instant) { yawTurns = state.yaw; stage.setYaw(yawTurns, true); if (ps.view && ps.puzzle) recentre(state, true); }
    else if (prev && prev.yaw !== state.yaw) { yawTurns += ((state.yaw - prev.yaw + 6) % 4) - 2; stage.setYaw(yawTurns, false); recentre(state, false); }
    ps.updateGlow(state);
    stage.invalidate(900);
  }

  const yawOf = (state) => ((((state && state.yaw) || 0) % 4) + 4) % 4;
  let panTick = null;
  /** The island sits at a different place on the screen at each quarter turn: slide the view to its new centre. */
  function recentre(state, instant) {
    const v = viewFor(ps.puzzle, layout.W, layout.H, yawOf(state));
    const from = { cx: ps.view.cx, cy: ps.view.cy };
    ps.view = v;
    if (panTick) ps.ticks = ps.ticks.filter((x) => x !== panTick);
    panTick = null;
    if (instant || stage.reduced || (Math.abs(from.cx - v.cx) < 1 && Math.abs(from.cy - v.cy) < 1)) { stage.setView({ cx: v.cx, cy: v.cy }); return; }
    let t = 0;
    const self = (dt) => {
      t = Math.min(1, t + dt / 0.55);
      const k = smooth(t);
      stage.setView({ cx: from.cx + (ps.view.cx - from.cx) * k, cy: from.cy + (ps.view.cy - from.cy) * k });
      if (t >= 1) { ps.ticks = ps.ticks.filter((x) => x !== self); if (panTick === self) panTick = null; return false; }
      return true;
    };
    panTick = self; ps.ticks.push(self);
    stage.invalidate(700);
  }

  // ---- glow: the lit road and the ring at the break
  ps.updateGlow = (state) => {
    const puzzle = ps.puzzle;
    const net = network(state);
    const dist = new Map(); const entry = new Map();
    const reachSet = new Set();
    for (const w of puzzle.walkers) {
      const { prev } = searchIn(net, w.from);
      let i = 0;
      const d = new Map();
      for (const [k, par] of prev) { d.set(k, par === null ? 0 : d.get(par) + 1); i += 1; reachSet.add(k); if (!dist.has(k) || d.get(k) < dist.get(k)) { dist.set(k, d.get(k)); entry.set(k, par); } }
    }
    glowInfo = { reach: dist, entry, set: reachSet };
    for (const p of state.pieces) {
      const v = ps.views.get(p.id);
      if (!v || !v.mats || !v.mats.length) continue;
      const cells = cellsFor(p).map(cellKey);
      const lit = cells.some((k) => reachSet.has(k));
      const k0 = cells.find((k) => reachSet.has(k));
      v.glowTarget = lit ? 1 : 0;
      v.glowBase = k0 ? dist.get(k0) : 0;
      let ent = -5;
      if (k0 && entry.get(k0)) {
        const [px, py, pz] = entry.get(k0).split(',').map(Number);
        const c = k0.split(',').map(Number);
        const dx = px - c[0]; const dz = pz - c[2]; const dy = py - c[1];
        const ops = openings(p);
        const ix = ops.findIndex((o) => (o.dx === dx && o.dz === dz && (o.dy === 0 || p.type !== 'stairs')) || (p.type === 'stairs' && o.dy === 1 && dy === 1 && o.dx === dx && o.dz === dz));
        ent = ix;
        if (p.type === 'stairs') ent = dy === 1 ? 1 : 0;
        if (ix < 0 && p.type !== 'stairs') ent = -5;
      }
      v.entry = ent;
    }
    // the break
    ps.whole = puzzle.walkers.length > 0 && routes(state, puzzle) !== null;
    ring.visible = false;
    if (!ps.whole && puzzle.walkers.length) {
      const goal = puzzle.walkers[0].to;
      let best = null; let bestD = 1e9;
      const byKey = net.byKey;
      for (const k of reachSet) {
        const node = byKey.get(k);
        if (!node) continue;
        if (node.piece.type === 'lever') continue;
        for (const o of openings(node.piece)) {
          if (o.dy !== 0) continue;
          const nx = node.cell.x + o.dx; const nz = node.cell.z + o.dz;
          const nb = byKey.get(cellKey({ x: nx, y: node.cell.y, z: nz }));
          if (nb && reachSet.has(nb.key)) continue;
          // a pad's own four mouths are not a break unless it is a dead end for the road
          const dd = Math.abs(nx - goal[0]) + Math.abs(nz - goal[2]) + Math.abs(node.cell.y - goal[1]) * 1.5;
          if (dd < bestD) { bestD = dd; best = { x: node.cell.x + o.dx * 0.5, y: node.cell.y + TOP + 0.04, z: node.cell.z + o.dz * 0.5 }; }
        }
      }
      if (best) { ring.position.set(best.x, best.y, best.z); ring.visible = true; ps.breakAt = best; } else ps.breakAt = null;
    } else ps.breakAt = null;
    updateSeams(state);
    return ps.whole;
  };

  // ---- seams: where two roads touch in the picture, both ends flare
  let seams = [];
  function updateSeams(state) {
    for (const g of seams) root.remove(g);
    seams = [];
    if (!ps.puzzle.joins || ps.puzzle.free) return;
    const axis = VIEW_AXIS[((state.yaw % 4) + 4) % 4];
    for (const [ka, kb] of viewJoins(state.pieces, state.yaw)) {
      const a = ka.split(',').map(Number); const b = kb.split(',').map(Number);
      let e = null;
      for (let t = -2; t <= 2 && !e; t += 1) { if (!t) continue; const ex = (b[0] - a[0]) - t * axis.x; const ez = (b[2] - a[2]) - t * axis.z; const ey = (b[1] - a[1]) - t; if (ey === 0 && Math.abs(ex) + Math.abs(ez) === 1) e = { x: ex, z: ez }; }
      if (!e) continue;
      const g = new T.Group();
      for (const [px, py, pz, dir] of [[a[0] + 0.5 * e.x, a[1] + 0.5, a[2] + 0.5 * e.z, 1], [b[0] - 0.5 * e.x, b[1] + 0.5, b[2] - 0.5 * e.z, -1]]) {
        const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), color: '#FFC857', transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, depthTest: false }));
        sp.scale.set(0.9, 0.9, 1); sp.position.set(px, py, pz); sp.renderOrder = 9; g.add(sp);
        const chev = new T.Mesh(new T.ConeGeometry(0.1, 0.22, 4), new T.MeshBasicMaterial({ color: '#FFE9A8', depthTest: false })); chev.position.set(px, py + 0.02, pz); chev.rotation.z = -dir * e.x * Math.PI / 2; chev.rotation.x = dir * e.z * Math.PI / 2; chev.renderOrder = 9; g.add(chev);
      }
      const line = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(a[0] + 0.5 * e.x, a[1] + 0.5, a[2] + 0.5 * e.z), new T.Vector3(b[0] - 0.5 * e.x, b[1] + 0.5, b[2] - 0.5 * e.z)]), new T.LineBasicMaterial({ color: '#FFE9A8', transparent: true, opacity: 0.8 }));
      g.add(line);
      g.userData.t0 = performance.now();
      root.add(g); seams.push(g);
    }
  }

  // ---- picking
  function ray(px, py) {
    const v = stage.view;
    const ndc = new T.Vector2((px / v.W) * 2 - 1, -(py / v.H) * 2 + 1);
    raycaster.setFromCamera(ndc, stage.camera);
    return raycaster;
  }
  /** What did the finger mean? Returns { kind: 'piece', id } | { kind: 'block', id, cells } | null. */
  ps.pick = (px, py, state = ps.state) => {
    stage.scene.updateMatrixWorld(true);
    const rc = ray(px, py);
    const proxies = []; const blocks = [];
    for (const v of ps.views.values()) { if (v.proxy) proxies.push(v.proxy); if (v.type === 'block') v.group.traverse((o) => { if (o.isMesh) { o.userData.bid = v.id; blocks.push(o); } }); }
    const hits = rc.intersectObjects([...proxies, ...blocks], false);
    let nearestBlock = null; const cands = [];
    for (const h of hits) {
      if (h.object.userData.bid && !nearestBlock) nearestBlock = h;
      if (h.object.userData.pid && !cands.some((c) => c.id === h.object.userData.pid)) cands.push({ id: h.object.userData.pid, distance: h.distance });
    }
    // the proxies are bigger than their stones, so a neighbour's box can be in the way: the finger meant the stone
    // whose top face is nearest to it on the screen
    let nearestProxy = null; let nd = 1e9;
    for (const c of cands) {
      const piece = state.pieces.find((p) => p.id === c.id); if (!piece) continue;
      const q = ps.screenOfPiece(piece); if (!q) continue;
      const d = Math.hypot(q.x - px, q.y - py);
      if (d < nd) { nd = d; nearestProxy = { object: { userData: { pid: c.id } }, distance: c.distance }; }
    }
    if (nearestProxy) {
      const piece = state.pieces.find((p) => p.id === nearestProxy.object.userData.pid);
      if (nearestBlock && nearestBlock.distance < nearestProxy.distance - 0.01 && piece && !ruleVisible(state, piece)) return { kind: 'block', id: nearestBlock.object.userData.bid };
      if (piece) return { kind: 'piece', id: piece.id };
    }
    if (nearestBlock) return { kind: 'block', id: nearestBlock.object.userData.bid };
    // the nearest tappable piece whose centre is within 36 px
    let best = null; let bd = 36;
    for (const p of state.pieces) {
      if (!tappable(p)) continue;
      const v = ps.views.get(p.id); if (!v) continue;
      const q = ps.screenOfPiece(p);
      if (!q) continue;
      const d = Math.hypot(q.x - px, q.y - py);
      if (d < bd) { bd = d; best = p; }
    }
    return best ? { kind: 'piece', id: best.id } : null;
  };

  ps.screenOfPiece = (p) => {
    const v = ps.views.get(p.id);
    if (!v) return null;
    const w = new T.Vector3();
    if (p.type === 'raft') { const s = p.slots[p.at || 0]; w.set(s[0], s[1] + 0.3, s[2]); }
    else if (p.type === 'lever') w.set(p.x, p.y + 0.62, p.z);
    else if (p.type === 'stairs') w.set(p.x, p.y + 0.8, p.z);
    else w.set(p.x, p.y + 0.32, p.z);
    w.add(root.position);
    stage.scene.updateMatrixWorld(true);
    const q = stage.project(w);
    return { x: q.x, y: q.y };
  };
  ps.screenOf = (token, state = ps.state) => {
    if (token === 'L' || token === 'R') return null;
    const id = token.replace(/-$/, '');
    const p = state.pieces.find((q) => q.id === id);
    return p ? ps.screenOfPiece(p) : null;
  };
  /** Screen position of the break ring, or of a figure's head, for hints. */
  ps.screenOfPoint = (v3) => { const w = v3.clone().add(root.position); stage.scene.updateMatrixWorld(true); return stage.project(w); };
  ps.worldOf = (id) => {
    const p = ps.state.pieces.find((q) => q.id === id);
    if (!p) return null;
    if (p.type === 'raft') { const s = p.slots[p.at || 0]; return new T.Vector3(s[0], s[1] + 0.4, s[2]); }
    return new T.Vector3(p.x, p.y + (p.type === 'lever' ? 0.7 : 0.5), p.z);
  };

  // ---- effects
  function puff(p) {
    const g = new T.Group();
    for (let i = 0; i < 6; i += 1) { const m = new T.Mesh(new T.IcosahedronGeometry(0.05, 0), new T.MeshBasicMaterial({ color: '#FFF4E6', transparent: true, opacity: 0.7, depthWrite: false })); const a = (i / 6) * Math.PI * 2; m.userData.d = [Math.cos(a), Math.sin(a)]; g.add(m); }
    g.position.set(p.x, p.y + 0.3, p.z); g.userData.t = 0;
    root.add(g); puffs.push(g);
  }
  ps.wobble = (id) => { const v = ps.views.get(id); if (v && v.wobble) v.wobble(); };
  ps.wobbleLine = (id, state = ps.state) => {
    // wobble every block on the view line of a hidden piece
    const p = state.pieces.find((q) => q.id === id); if (!p) return;
    const ax = VIEW_AXIS[((state.yaw % 4) + 4) % 4];
    for (let s = 1; s <= 4; s += 1) for (const b of state.pieces) if (b.type === 'block' && b.x === p.x + ax.x * s && b.y === p.y + s && b.z === p.z + ax.z * s) ps.wobble(b.id);
  };
  ps.shake = (id) => { const v = ps.views.get(id); if (v) v.shakeT = 0.001; };
  ps.emberTo = (target, ms = 2400) => { emberGoal = target; emberUntil = performance.now() + ms; stage.invalidate(ms + 200); };
  /** A gold ring that breathes round a piece for a moment: the wordless 'tap here'. */
  ps.cuePiece = (id, ms = 2400) => {
    const w = ps.worldOf(id); if (!w) return;
    const r = new T.Mesh(new T.TorusGeometry(0.5, 0.045, 6, 32), new T.MeshBasicMaterial({ color: '#FFC857', transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
    r.rotation.x = Math.PI / 2; r.position.set(w.x, w.y - 0.15, w.z); r.renderOrder = 9;
    const glowS = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), color: '#FFD27A', transparent: true, opacity: 0, depthTest: false, depthWrite: false, blending: T.AdditiveBlending }));
    glowS.scale.set(1.9, 1.9, 1); glowS.position.copy(r.position); glowS.renderOrder = 8;
    root.add(r, glowS);
    let t = 0;
    const tick = (dt) => {
      t += dt;
      const k = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 / 0.9);
      const fade = Math.min(1, t / 0.25, Math.max(0, (ms / 1000 - t) / 0.4));
      r.material.opacity = (0.55 + 0.4 * k) * fade; r.scale.setScalar(0.92 + 0.22 * k);
      glowS.material.opacity = (0.35 + 0.35 * k) * fade;
      if (t * 1000 >= ms) { root.remove(r, glowS); r.geometry.dispose(); r.material.dispose(); glowS.material.dispose(); ps.ticks = ps.ticks.filter((x) => x !== tick); return false; }
      return true;
    };
    ps.ticks.push(tick); stage.invalidate(ms + 200);
  };
  ps.ghost = null;

  // ---- per-frame
  stage.onFrame((dt, now) => {
    if (!ps.puzzle) return false;
    clock.t += dt;
    let busy = false;
    for (const v of ps.views.values()) {
      if (v.tick && v.tick(dt, clock.t)) busy = true;
      if (v.mats && v.mats.length) {
        const g = v.glowTarget ?? 0;
        const cur = v.mats[0].uniforms.uGlow.value;
        const nxt = cur + (g - cur) * Math.min(1, dt / 0.22);
        const val = Math.abs(nxt - g) < 0.01 ? g : nxt;
        for (const m of v.mats) { m.uniforms.uGlow.value = val; m.uniforms.uBase.value = v.glowBase ?? 0; m.uniforms.uEntry.value = v.entry ?? -5; }
        if (val !== g) busy = true;
      }
      if (v.shakeT) { v.shakeT += dt; v.inner.position.x = Math.sin(v.shakeT * 50) * 0.03 * Math.max(0, 1 - v.shakeT / 0.25); if (v.shakeT > 0.25) { v.shakeT = 0; v.inner.position.x = 0; } else busy = true; }
    }
    const yawA = stage.yaw.x;
    for (const f of ps.figures.values()) {
      if (!f.walkingNow) {
        const face = Math.PI / 4 - yawA;
        f.heading = f.faceHeading ?? face;
        f.group.rotation.y = lerpAngle(f.group.rotation.y, f.heading, Math.min(1, dt * 8));
      }
      f.update(dt, now, { lookY: f.lookY });
      if (f.walking || f.walkingNow || f.speaking || f.hopT < 1 || f.pose === 'wave') busy = true;
    }
    for (const p of ps.props) { p.tick(dt, clock.t); if (p.beacon && p.lit && p.lightT < 1) busy = true; }
    for (let i = puffs.length - 1; i >= 0; i -= 1) {
      const g = puffs[i]; g.userData.t += dt / 0.45; const k = g.userData.t;
      g.children.forEach((m) => { m.position.set(m.userData.d[0] * k * 0.45, k * 0.25, m.userData.d[1] * k * 0.45); m.material.opacity = 0.7 * (1 - k); m.scale.setScalar(1 + k); });
      if (k >= 1) { root.remove(g); puffs.splice(i, 1); }
      busy = true;
    }
    if (ripple && ripple.userData.tick(dt)) busy = true;
    for (const g of seams) { const k = 0.8 + 0.2 * Math.sin((now - g.userData.t0) / 1000 * 5); g.children.forEach((c) => { if (c.isSprite) c.scale.setScalar(0.9 * k); }); }
    // ember: sits at the lantern, flies to a target for a while
    const aud = ps.figures.get('audrey');
    if (ember && aud) {
      const home = new T.Vector3();
      if (aud.glass) { aud.glass.getWorldPosition(home); root.worldToLocal(home); home.y += 0.12; home.x += Math.sin(clock.t * 1.9) * 0.05; }
      const flying = emberGoal && now < emberUntil;
      const goal = flying ? emberGoal.clone().add(new T.Vector3(Math.sin(clock.t * 2.2) * 0.18, 0.5 + Math.sin(clock.t * 3.1) * 0.08, Math.cos(clock.t * 2.2) * 0.18)) : home.clone().add(new T.Vector3(Math.sin(clock.t * 0.9) * 0.08, Math.sin(clock.t * 1.7) * 0.05, Math.cos(clock.t * 0.9) * 0.08));
      ember.position.lerp(goal, Math.min(1, dt * (flying ? 3.5 : 6)));
      // it grows while it shows the way, so a child can see where it points
      const es = ember.scale.x + ((flying ? 3.4 : 1.1) - ember.scale.x) * Math.min(1, dt * 5); ember.scale.setScalar(es);
      ember.userData.tick(clock.t);
      if (!flying) emberGoal = null; else busy = true;
    }
    // ring pulse
    if (ring && ring.visible) {
      ringT += dt;
      const k = 0.5 + 0.5 * Math.sin(ringT * Math.PI * 2 / 1.6);
      ring.material.opacity = 0.35 + 0.35 * k + ringBoost * 0.3;
      ring.scale.setScalar(0.9 + 0.15 * k + ringBoost * 0.25);
      busy = true;
    }
    ringBoost = Math.max(0, ringBoost - dt * 0.4);
    for (const t of ps.dressing ? ps.dressing.ticks : []) t(dt, clock.t);
    if (ps.dressing) { for (const a of ps.dressing.anchors) { if (a.obj.userData.bob !== undefined) a.obj.position.y += Math.sin(clock.t + a.fx * 9) * 0.0008; } }
    for (const t of ps.ticks) if (t(dt, now)) busy = true;
    return busy;
  });

  ps.boostRing = () => { ringBoost = 1; };
  /** Free play: draw every level but one at 35 percent. */
  ps.dimLevels = (level) => {
    for (const v of ps.views.values()) {
      const dim = level !== null && v.piece && v.piece.y !== level && (v.piece.type !== 'raft');
      v.group.traverse((o) => {
        if (!o.isMesh || o === v.proxy) return;
        if (!o.userData.orig) o.userData.orig = o.material;
        if (dim) { if (!o.userData.dimMat) { const m = (Array.isArray(o.userData.orig) ? o.userData.orig[0] : o.userData.orig).clone(); m.transparent = true; m.opacity = 0.35; m.depthWrite = false; o.userData.dimMat = m; } o.material = o.userData.dimMat; }
        else o.material = o.userData.orig;
      });
    }
    stage.invalidate(300);
  };
  /** A ghost box under the finger. */
  ps.ghost = (cell, ok = true) => {
    if (!ps.ghostMesh) { ps.ghostMesh = new T.Mesh(new T.BoxGeometry(0.96, 0.3, 0.96), new T.MeshBasicMaterial({ color: '#FFE9A8', transparent: true, opacity: 0.5, depthWrite: false })); ps.ghostMesh.renderOrder = 7; root.add(ps.ghostMesh); }
    ps.ghostMesh.visible = Boolean(cell);
    if (cell) { ps.ghostMesh.position.set(cell.x, cell.y + 0.15, cell.z); ps.ghostMesh.material.color.set(ok ? '#FFE9A8' : '#C9A6D9'); }
    stage.invalidate(120);
  };
  /** The cell under a screen point on the floor at a level, or null. */
  ps.cellAt = (px, py, level) => {
    stage.scene.updateMatrixWorld(true);
    const v = stage.view;
    raycaster.setFromCamera(new T.Vector2((px / v.W) * 2 - 1, -(py / v.H) * 2 + 1), stage.camera);
    const plane = new T.Plane(new T.Vector3(0, 1, 0), -(level + 0.3));
    const pt = new T.Vector3();
    // the root is shifted by -focus and the world turned: work in the world group's frame
    const inv = new T.Matrix4().copy(root.matrixWorld).invert();
    const ray = raycaster.ray.clone().applyMatrix4(inv);
    if (!ray.intersectPlane(plane, pt)) return null;
    return { x: Math.round(pt.x), y: level, z: Math.round(pt.z), fx: pt.x, fz: pt.z };
  };
  ps.markPiece = (id) => { const p = ps.state.pieces.find((q) => q.id === id); if (!p) { ps.mark?.(null); return; } ps.markAt = p; };
  /** Live drag of a stone: angle in radians clockwise from where it rests. */
  ps.dragTurn = (id, delta) => { const v = ps.views.get(id); if (!v || !v.angle) return; v.dragging = true; v.angle.x = v.angle.target - delta; v.angle.v = 0; v.inner.rotation.y = v.angle.x; v.inner.position.y = 0.1; stage.invalidate(200); };
  ps.endDrag = (id) => { const v = ps.views.get(id); if (v) v.dragging = false; stage.invalidate(900); };
  ps.dragWorld = (delta) => { stage.yaw.x = yawTurns * Math.PI / 2 + delta; stage.yaw.v = 0; stage.yaw.target = stage.yaw.x; stage.invalidate(200); };
  ps.snapWorld = () => { stage.yaw.target = yawTurns * Math.PI / 2; stage.invalidate(1200); };
  ps.setPose = (who, pose) => ps.figures.get(who)?.setPose(pose);
  ps.setSpeaking = (who, on) => { const f = ps.figures.get(who); if (f) f.speaking = on; };
  ps.lookAtBreak = () => { const aud = ps.figures.get('audrey'); if (!aud) return; if (ps.breakAt && ps.state) { aud.lookY = 0.5; } };

  // ---- walking
  /** Waypoints (world positions in the root frame) for one route, with the kind of each step. */
  function waypoints(route, state, slot = 0) {
    const pts = [];
    const piece = (c) => state.pieces.find((p) => cellsFor(p).some((q) => q.x === c.x && q.y === c.y && q.z === c.z));
    const axis = VIEW_AXIS[((state.yaw % 4) + 4) % 4];
    route.forEach((c, i) => {
      const p = piece(c);
      const surf = p ? surfaceOf(p) : TOP;
      const center = new T.Vector3(c.x, c.y + surf, c.z);
      const prev = route[i - 1];
      if (p && p.type === 'stairs') {
        const ops = openings(p);
        const low = ops.find((o) => o.dy === 0); const high = ops.find((o) => o.dy === 1);
        pts.push({ pos: new T.Vector3(c.x + low.dx * 0.42, c.y + TOP, c.z + low.dz * 0.42), kind: 'walk' });
        pts.push({ pos: new T.Vector3(c.x + high.dx * 0.42, c.y + TOP + 0.9, c.z + high.dz * 0.42), kind: 'stairs', from: new T.Vector3(c.x + low.dx * 0.42, c.y + TOP, c.z + low.dz * 0.42) });
        return;
      }
      if (prev) {
        const dx = c.x - prev.x; const dz = c.z - prev.z; const dy = c.y - prev.y;
        const adj = Math.abs(dx) + Math.abs(dz) === 1 && dy === 0;
        const pp = piece(prev);
        if (!adj) {
          if (dx === 0 && dz === 0 && dy !== 0 && pp && pp.type === 'lift') { pts.push({ pos: center, kind: 'ride', cage: pp }); return; }
          if (pp && pp.type === 'stairs') { pts.push({ pos: center, kind: 'walk' }); return; }
          // picture join: B = A + e + t (axis, 1)
          for (let t = -2; t <= 2; t += 1) {
            if (!t) continue;
            const ex = dx - t * axis.x; const ez = dz - t * axis.z; const ey = dy - t;
            if (ey === 0 && Math.abs(ex) + Math.abs(ez) === 1) {
              const a = pts[pts.length - 1].pos;
              const out = new T.Vector3(prev.x + ex * 0.5, a.y, prev.z + ez * 0.5);
              const inn = new T.Vector3(c.x - ex * 0.5, c.y + surf, c.z - ez * 0.5);
              pts.push({ pos: out, kind: 'walk' });
              pts.push({ pos: inn, kind: 'join' });
              break;
            }
          }
        }
      }
      pts.push({ pos: center, kind: pts.length ? 'walk' : 'start' });
    });
    // at the goal pad, stand beside the beacon, the boat or the wheel, not inside it: the leader in front, a follower behind
    const lastCell = route[route.length - 1]; const lastPiece = piece(lastCell);
    if (pts.length > 1 && lastPiece && lastPiece.type === 'pad') {
      const k = slot === 0 ? 0.34 : -0.34;
      const end = pts[pts.length - 1].pos.clone(); end.x += axis.x * k; end.z += axis.z * k;
      pts.push({ pos: end, kind: 'walk' });
    }
    return pts;
  }

  /** Walk every walker along its route. Resolves when the leaders and followers have arrived. */
  ps.walk = (state, { onStep = null, courage = null, leaderFirst = true, onFollow = null } = {}) => {
    const rs = routes(state, ps.puzzle);
    if (!rs) return Promise.resolve(false);
    walking = true;
    const speed = 1.1;
    const follow = stage.reduced ? null : { t: 0, back: 0 };
    // live: a turn of the device mid-walk re-places the board, and the camera must return to where the board now is
    const startView = { get cx() { return ps.view.cx; }, get cy() { return ps.view.cy; }, get s() { return ps.view.s; }, get focus() { return ps.view.focus; } };
    const jobs = ps.puzzle.walkers.map((w, i) => ({ w, f: ps.figures.get(w.who), pts: waypoints(rs[i], state, i), idx: 0, t: 0, done: false, started: false, wait: 0, highest: null }));
    // the leader is the first walker; followers set off when the leader stands on the goal pad
    return new Promise((resolve) => {
      let courageDone = !courage;
      let pause = 0;
      const stop = () => { ps.ticks = ps.ticks.filter((x) => x !== tick); if (follow) ps.ticks.push(back); };
      const goalW = ps.goalProp ? ps.goalProp.group.getWorldPosition(new T.Vector3()) : null;
      const aim = (z) => {
        const f = ps.figures.get('audrey'); if (!f) return;
        const w = new T.Vector3(); f.group.getWorldPosition(w); w.y += 0.9;
        const F = startView.focus; const Rv = new T.Vector3(1, 0, -1).normalize(); const Uv = new T.Vector3(-1, 2, -1).normalize();
        // near the goal the camera pulls back and sits lower, so the lit beacon, the heroine and the HUD margin all stay in the picture
        const near = goalW ? Math.max(0, Math.min(1, 1 - w.distanceTo(goalW) / 3.2)) : 0;
        const zz = z - (z - 1.08) * smooth(near);
        const d = w.clone().sub(F); const right = d.dot(Rv); const up = d.dot(Uv); const s0 = startView.s;
        const tx = layout.W / 2; const ty = layout.H * (0.46 + 0.14 * smooth(near));
        const k = smooth(Math.min(1, follow.t));
        const cx = startView.cx + (tx - right * s0 * zz - startView.cx) * k; const cy = startView.cy + (ty + up * s0 * zz - startView.cy) * k;
        stage.zoom = 1 + (zz - 1) * k; stage.setView({ cx, cy });
      };
      const back = (dt) => {
        follow.back += dt / 0.8;
        const k = 1 - smooth(Math.min(1, follow.back));
        follow.t = k; aim(1.45);
        if (follow.back >= 1) { stage.zoom = 1; stage.setView({ cx: startView.cx, cy: startView.cy }); ps.ticks = ps.ticks.filter((x) => x !== back); return false; }
        return true;
      };
      const tick = (dt) => {
        if (follow) { follow.t = Math.min(1, follow.t + dt / 0.8); aim(1.45); }
        let alive = false;
        for (let j = 0; j < jobs.length; j += 1) {
          const job = jobs[j];
          if (job.done) continue;
          alive = true;
          if (j > 0 && leaderFirst && !jobs[0].done) { job.f.walking = false; continue; }
          if (j > 0 && !job.started && onFollow) onFollow(job.w.who);
          if (!job.started) { job.started = true; job.f.walkingNow = true; job.cur = job.pts[0].pos.clone(); job.idx = 1; job.f.setPose('idle'); }
          // courage beat: stop at the highest point of the leader's route
          if (j === 0 && courage && !courageDone && job.idx > 0) {
            const hi = Math.max(...job.pts.map((p) => p.pos.y));
            if (Math.abs(job.cur.y - hi) < 0.05 && job.idx > 1 && job.idx < job.pts.length) { courageDone = true; pause = 0.9; job.f.setPose('brave'); courage(); }
          }
          if (pause > 0 && j === 0) { pause -= dt; job.f.walking = false; if (pause <= 0) job.f.setPose('idle'); continue; }
          const target = job.pts[job.idx];
          if (!target) { job.done = true; job.f.walking = false; job.f.walkingNow = false; job.f.faceHeading = undefined; continue; }
          if (target.kind === 'join') {
            job.cur.copy(target.pos); job.idx += 1; setDepth(job.f, true); job.joinT = 0.35; job.f.group.position.copy(job.cur); continue;
          }
          if (job.joinT > 0) { job.joinT -= dt; if (job.joinT <= 0) setDepth(job.f, false); }
          if (target.kind === 'ride') {
            job.ride = job.ride || { t: 0, from: job.cur.clone() };
            job.ride.t += dt / 0.9;
            const k = smooth(job.ride.t);
            job.cur.set(target.pos.x, job.ride.from.y + (target.pos.y - job.ride.from.y) * k, target.pos.z);
            const v = ps.views.get(target.cage.id);
            if (v) { v.up.set(k); v.cage.position.set(0, v.rise * k + 0.3, 0); }
            job.f.walking = false;
            if (job.ride.t >= 1) { job.ride = null; job.idx += 1; if (v) { v.up.set(1); } }
            job.f.group.position.copy(job.cur);
            continue;
          }
          const d = target.pos.clone().sub(job.cur);
          const stairs = target.kind === 'stairs';
          const horiz = Math.hypot(d.x, d.z);
          const v = (stairs ? 0.6 : speed) * dt;
          if (horiz > 0.001) job.f.heading = Math.atan2(d.x, d.z);
          job.f.walking = true;
          const len = stairs ? Math.hypot(horiz, d.y) : horiz;
          if (len <= v || len < 0.001) { job.cur.copy(target.pos); job.idx += 1; if (onStep) onStep(job.w.who, job.idx); }
          else {
            job.cur.x += (d.x / len) * v; job.cur.z += (d.z / len) * v;
            if (stairs) { const s = target.from; const tt = Math.min(1, Math.hypot(job.cur.x - s.x, job.cur.z - s.z) / Math.max(0.001, Math.hypot(target.pos.x - s.x, target.pos.z - s.z))); job.cur.y = s.y + Math.floor(tt * 5 + 0.0001) / 5 * (target.pos.y - s.y) + 0.0; }
            else job.cur.y += (d.y / len) * v;
          }
          job.f.group.position.copy(job.cur);
          job.f.group.rotation.y = lerpAngle(job.f.group.rotation.y, job.f.heading, Math.min(1, dt * 14));
        }
        if (!alive) { stop(); walking = false; resolve(true); }
        return true;
      };
      ps.ticks.push(tick);
      stage.invalidate(100);
    });
  };
  ps.isWalking = () => walking;

  function setDepth(f, off) { f.group.traverse((o) => { if (o.isMesh || o.isSprite) { o.material.depthTest = !off; if (off) o.renderOrder = 20; else o.renderOrder = 0; } }); }

  /** The goal reacts: the beacon lights, the boat floats, the can is lifted. */
  ps.arrive = (kind) => { const aud = ps.figures.get('audrey'); aud?.setPose('glad'); ps.figures.get('daddy')?.setPose('wave'); for (const [who, f] of ps.figures) if (who !== 'audrey' && who !== 'daddy' && kind === 'help') f.setPose('glad'); if (ps.goalProp?.beacon) ps.goalProp.light(true); void kind; };
  ps.reset = (state) => { apply(state, { instant: true }); for (const f of ps.figures.values()) { const w = ps.puzzle.walkers.find((x) => x.who === f.id); if (w) { f.group.position.copy(cellWorld({ x: w.from[0], y: w.from[1], z: w.from[2] }, state)); f.setPose(f.id === 'audrey' ? 'thinking' : 'idle'); f.walkingNow = false; f.walking = false; } } };

  ps.yawTurns = () => yawTurns;
  ps.THREE = T;
  ps.litSize = (state) => { const net = network(state); const set = new Set(); for (const w of ps.puzzle.walkers) for (const k of searchIn(net, w.from).prev.keys()) set.add(k); return set.size; };
  ps.seamsNow = () => { if (!ps.puzzle.joins || !glowInfo.set) return 0; return viewJoins(ps.state.pieces, ps.state.yaw).filter(([a, b]) => glowInfo.set.has(a) && glowInfo.set.has(b)).length; };
  ps.load = load;
  ps.apply = apply;
  ps.place = place;
  ps.clear = clear;
  ps.cellWorld = cellWorld;
  ps.root = root;
  ps.act = act;
  ps.dispose = () => { clear(); world.remove(root); stage.scene.remove(ambient); };
  return ps;
}

function lerpAngle(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
