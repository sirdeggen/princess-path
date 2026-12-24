// Free play: the builder's table. A 6 by 6 board with up to three floors, stones from a tray that fills as she learns
// things, the real rules for the road, a walk, and eight slots on a shelf. Nothing here scores anything.
import { button, reveal } from './buttons.js';
import * as Fr from '../free.js';
import { act, createState, tappable } from '../rules.js';
import { icon } from './icons.js';
import { freeLayout } from '../shape.js';

const LABEL = { straight: 'Straight', corner: 'Corner', tee: 'Fork', 'pad:0': 'Start', 'pad:1': 'Beacon', stairs: 'Stairs', bridge: 'Bridge', lever: 'Lever', lift: 'Lift', raft: 'Raft', tie: 'Tie', tower: 'Tower', house: 'House', tree: 'Tree' };
const BLOCK = { house: 0, tower: 1, tree: 2 };
const EXT = { x0: 0, y0: 0, z0: 0, w: 6, d: 6, h: 3 };
let announced = false;

export function createFreePlay(g, screen) {
  const solvedIds = Object.keys(g.save.solved || g.save.puzzles);
  const F = {};
  const free = g.save.free;
  let cur = Math.max(0, Math.min(free.current, Math.max(0, free.slots.length - 1)));
  let board = free.slots[cur] ? Fr.fromCells(free.slots[cur].cells) : [];
  let joins = free.slots[cur] ? free.slots[cur].joins : false;
  let level = 0; let ps = null; let puzzle = null; let state = null;
  let held = null; let tie = null; let tieMode = false; let binMode = false;
  let undo = []; let redo = [];
  let drag = null; let alive = true; let walking = false;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(() => { if (alive) fn(); }, ms); timers.push(t); };
  const mine = g.token;

  // ---- DOM
  // the screen already carries Home and Sound (screens.js common); only the shelf is ours. Every control is placed from
  // the window by shape.js freeLayout, so none of them can leave the screen or lie under another.
  const tr = screen.querySelector('.pp-topright');
  const shelfB = button({ icon: 'shelf', label: 'Shelf', kind: 'plum', size: 'sq72', onPress: () => openShelf() });
  tr.insertBefore(shelfB, tr.firstChild);
  const tray = document.createElement('div'); tray.className = 'pp-tray'; screen.appendChild(tray);
  const items = {};
  const toolIds = Fr.trayFor(solvedIds);
  let trayPage = 0;
  const moreB = button({ icon: 'more', label: 'More', kind: 'plum', size: 'sq72', cls: 'pp-trayitem pp-more', aria: 'More stones', onPress: () => { trayPage = (trayPage + 1) % Math.max(1, plan ? plan.pages : 1); applyLayout(); g.sfx.tick(); } });
  const buildTray = () => {
    tray.replaceChildren();
    for (const id of toolIds) {
      const b = button({ icon: `tray:${id}`, label: LABEL[id], kind: 'plum', size: 'sq72', cls: 'pp-trayitem', aria: `${LABEL[id]} stone`, onPress: () => {} });
      b.dataset.item = id;
      b.addEventListener('pointerdown', (e) => startTrayDrag(e, id));
      tray.appendChild(b); items[id] = b;
    }
    tray.appendChild(moreB);
    const bin = button({ icon: 'bin', label: 'Bin', kind: 'coral', size: 'sq72', cls: 'pp-trayitem pp-bin', aria: 'Bin', onPress: () => { binMode = !binMode; tieMode = false; held = null; paintTray(); } });
    tray.appendChild(bin); items.bin = bin;
  };
  const paintTray = () => { for (const [id, b] of Object.entries(items)) b.classList.toggle('picked', (held === id) || (id === 'tie' && tieMode) || (id === 'bin' && binMode)); };
  const ctl = document.createElement('div'); ctl.className = 'pp-freectl';
  const undoB = button({ icon: 'undo', label: 'Undo', kind: 'coral', size: 'sq72', repeat: true, onPress: () => doUndo() });
  const redoB = button({ icon: 'redo', label: 'Redo', kind: 'coral', size: 'sq72', repeat: true, onPress: () => doRedo() });
  const upB = button({ icon: 'up', label: 'Up', kind: 'plum', size: 'sq72', onPress: () => setLevel(level + 1) });
  const downB = button({ icon: 'down', label: 'Down', kind: 'plum', size: 'sq72', onPress: () => setLevel(level - 1) });
  const tL = button({ icon: 'turnLeft', label: 'Turn left', short: 'Left', kind: 'plum', size: 'sq84', repeat: true, onPress: () => turnWorld(-1) });
  const tR = button({ icon: 'turnRight', label: 'Turn right', short: 'Right', kind: 'plum', size: 'sq84', repeat: true, onPress: () => turnWorld(1) });
  const joinsB = button({ icon: 'joins', label: 'Joins', kind: 'plum', size: 'sq72', cls: 'pp-joins', aria: 'Joins', onPress: () => { joins = !joins; joinsB.classList.toggle('picked', joins); commit(); rebuild(); } });
  joinsB.hidden = !Fr.joinsUnlocked(solvedIds);
  joinsB.classList.toggle('picked', joins);
  ctl.append(undoB, redoB, upB, downB, tL, tR, joinsB);
  screen.appendChild(ctl);
  const walkB = button({ icon: 'go', label: 'Let her walk', kind: 'gold', size: 'big', aria: 'Let her walk', onPress: () => doWalk() });
  walkB.hidden = true;
  const act$ = document.createElement('div'); act$.className = 'pp-act'; act$.appendChild(walkB); screen.appendChild(act$);
  const hit = document.createElement('div'); hit.className = 'pp-stage-hit'; g.ui.appendChild(hit);
  buildTray();
  let plan = null;
  /** Put every control where shape.js says: from the window's edges, whole, clear of each other. */
  function applyLayout() {
    const { W, H } = g.size();
    plan = freeLayout(W, H, g.safe, { n: toolIds.length, joins: !joinsB.hidden, page: trayPage, narrH: Math.max(88, g.pp.querySelector('.pp-narr')?.offsetHeight || 88) });
    trayPage = plan.page;
    const at = (b, r) => { if (!b) return; if (!r) { b.hidden = true; return; } b.style.left = `${r.x}px`; b.style.top = `${r.y}px`; b.style.width = `${r.w}px`; b.style.height = `${r.h}px`; };
    const onPage = new Map(plan.tools.map((t) => [toolIds[t.index], t.rect]));
    for (const id of toolIds) { const r = onPage.get(id); items[id].hidden = !r; if (r) at(items[id], r); }
    moreB.hidden = !plan.more; if (plan.more) at(moreB, plan.more);
    at(items.bin, plan.bin);
    at(undoB, plan.undo); at(redoB, plan.redo); at(upB, plan.up); at(downB, plan.down); at(tL, plan.turnL); at(tR, plan.turnR);
    if (plan.joins) at(joinsB, plan.joins);
    // on a phone on its side the Shelf leaves the top-right row (a column there) and joins the left block
    const side = plan.shape === 'side';
    if (side && shelfB.parentNode !== ctl) ctl.appendChild(shelfB);
    if (!side && shelfB.parentNode !== tr) { tr.insertBefore(shelfB, tr.firstChild); shelfB.style.cssText = ''; }
    if (side) at(shelfB, plan.shelf);
    const snd = tr.querySelector('.pp-sound'); if (snd) snd.style.width = side ? `${plan.sound.w}px` : '';
    act$.style.cssText = `left:${plan.walk.x}px;top:${plan.walk.y}px;bottom:auto;transform:none;width:${plan.walk.w}px;`;
    walkB.style.width = `${plan.walk.w}px`; walkB.style.height = `${plan.walk.h}px`;
    F.area = plan.area;
    paintTray();
  }

  // ---- board state
  const snapshot = () => JSON.stringify({ c: Fr.toCells(board), j: joins });
  const restore = (t) => { const o = JSON.parse(t); board = Fr.fromCells(o.c); joins = o.j; joinsB.classList.toggle('picked', joins); };
  function commit(noUndo = false) {
    if (!noUndo) { undo.push(prevSnap); if (undo.length > 80) undo.shift(); redo = []; }
    syncRots();
    if (!free.slots[cur]) { free.slots[cur] = Fr.emptySlot(); free.current = cur; g.narr.sayBrief('free.saved'); }
    const s = free.slots[cur]; s.cells = Fr.toCells(board); s.joins = joins; s.at += 1;
    free.current = cur;
    g.persist();
  }
  let prevSnap = snapshot();
  const touch = () => { prevSnap = snapshot(); };
  /** Stones she turned in play are part of the board now. */
  function syncRots() { if (!state) return; state.pieces.forEach((p, i) => { const b = board[i]; if (b && ['straight', 'corner', 'tee', 'stairs', 'bridge'].includes(b.type) && p.rot !== undefined && p.type !== 'bridge') b.rot = p.rot; }); }
  async function rebuild() {
    syncRots();
    applyLayout();
    puzzle = { ...Fr.toPuzzle(board, joins), free: true, chapter: 1, kind: 'free', goalProp: 'c2k', fixedExtent: EXT, area: plan.area };
    const yaw = state ? state.yaw : 0;
    state = createState(puzzle, []); state.yaw = yaw;
    if (!ps) ps = await g.stageFor('puzzle');
    if (!ps || !alive || mine !== g.token) return;
    ps.load({ puzzle, gifts: [], state, W: window.innerWidth, H: window.innerHeight, lit: false });
    ps.dimLevels(level);
    g.stageShow(); g.ready = true;
    syncWalk();
  }
  let toldWalk = false;
  function syncWalk() { const whole = ps && ps.whole && !walking; if (whole) { reveal(walkB); if (!toldWalk) { toldWalk = true; g.narr.sayBrief('free.walk'); } } else walkB.hidden = true; }
  function setLevel(l) { level = Math.max(0, Math.min(Fr.BOARD.y - 1, l)); upB.classList.toggle('picked', level > 0); ps?.dimLevels(level); }
  function turnWorld(d) { if (!state) return; state = act(state, d > 0 ? 'R' : 'L'); ps.apply(state); g.sfx.tick(); }
  function doUndo() { if (!undo.length) return; redo.push(snapshot()); restore(undo.pop()); prevSnap = snapshot(); commit(true); rebuild(); g.sfx.tick(); }
  function doRedo() { if (!redo.length) return; undo.push(snapshot()); restore(redo.pop()); prevSnap = snapshot(); commit(true); rebuild(); g.sfx.tick(); }

  // ---- placing
  function newPiece(id, cell) {
    const base = { x: cell.x, y: cell.y, z: cell.z, rot: 0 };
    if (id === 'pad:0') return { ...base, type: 'pad', rot: 0 };
    if (id === 'pad:1') return { ...base, type: 'pad', rot: 1 };
    if (BLOCK[id] !== undefined) return { ...base, type: 'block', rot: BLOCK[id] === 1 ? 1 : BLOCK[id] };
    if (id === 'lever') return { ...base, type: 'lever', extra: [] };
    if (id === 'lift') return { ...base, type: 'lift', extra: cell.y + 1 };
    if (id === 'raft') return { ...base, type: 'raft', extra: 'x' };
    return { ...base, type: id };
  }
  const cellCenterPx = (c) => ps.screenOfPoint(new ps.THREE.Vector3(c.x, c.y + 0.3, c.z));
  /** The nearest free cell to the finger that this piece fits in, within 48 px. */
  function snapCell(px, py, id, ignore = null) {
    const c0 = ps.cellAt(px, py, level);
    if (!c0) return null;
    let best = null; let bd = 1e9;
    for (let dx = -1; dx <= 1; dx += 1) for (let dz = -1; dz <= 1; dz += 1) {
      const c = { x: c0.x + dx, y: level, z: c0.z + dz };
      const p = ignore ? { ...ignore, x: c.x, y: c.y, z: c.z } : newPiece(id, c);
      let q = p;
      if (q.type === 'raft' && !Fr.fits(board, q, ignore)) q = { ...q, extra: 'z' };
      if (!Fr.fits(board, q, ignore)) continue;
      const m = cellCenterPx(c); const d = Math.hypot(m.x - px, m.y - py);
      if (d < bd && d <= 48 + 40) { bd = d; best = { cell: c, piece: q }; }
    }
    return best;
  }
  function placeAt(px, py, id) {
    const s = snapCell(px, py, id);
    if (!s) return false;
    touch();
    board = [...board, s.piece];
    g.sfx.place();
    commit();
    rebuild();
    if (!announced) { announced = true; }
    return true;
  }
  function startTrayDrag(e, id) {
    e.preventDefault(); e.stopPropagation();
    if (id === 'tie') { tieMode = !tieMode; binMode = false; held = null; tie = null; paintTray(); g.sfx.tick(); return; }
    drag = { kind: 'tray', id, x: e.clientX, y: e.clientY, moved: false, pid: e.pointerId };
    const ghost = document.createElement('div'); ghost.className = 'pp-dragghost'; ghost.innerHTML = icon(`tray:${id}`); ghost.style.setProperty('--ic1', '#FFC857'); ghost.style.setProperty('--ic2', '#C9A6D9');
    ghost.style.left = `${e.clientX - 32}px`; ghost.style.top = `${e.clientY - 32}px`; ghost.hidden = true; g.ui.appendChild(ghost); drag.ghost = ghost;
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  }
  function onMove(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 12) drag.moved = true;
    if (drag.ghost && drag.moved) { drag.ghost.hidden = false; drag.ghost.style.left = `${e.clientX - 32}px`; drag.ghost.style.top = `${e.clientY - 32}px`; }
    if (drag.kind === 'move' && drag.moved) { drag.ghost.hidden = false; drag.ghost.style.left = `${e.clientX - 32}px`; drag.ghost.style.top = `${e.clientY - 32}px`; }
    if (drag.kind === 'tray' || drag.kind === 'move') {
      if (drag.moved) { const s = snapCell(e.clientX, e.clientY, drag.id, drag.piece); ps.ghost(s ? s.cell : null, Boolean(s)); drag.over = overBin(e.clientX, e.clientY); items.bin?.classList.toggle('over', drag.kind === 'move' && drag.over); }
    } else if (drag.kind === 'world') {
      const delta = (dx / (0.55 * window.innerWidth)) * (Math.PI / 2); drag.delta = delta; ps.dragWorld(delta);
    }
  }
  const overBin = (x, y) => { const r = items.bin?.getBoundingClientRect(); return r && x >= r.left - 20 && x <= r.right + 20 && y >= r.top - 20 && y <= r.bottom + 20; };
  function onUp(e) {
    if (!drag) return;
    const d = drag; drag = null;
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
    d.ghost?.remove(); ps?.ghost(null); items.bin?.classList.remove('over');
    if (d.kind === 'tray') {
      if (d.moved) placeAt(e.clientX, e.clientY, d.id);
      else { held = held === d.id ? null : d.id; binMode = false; tieMode = false; paintTray(); g.sfx.tick(); }
    } else if (d.kind === 'move') {
      if (!d.moved) { tapPiece(d.piece); return; }
      if (d.over) { touch(); board = Fr.remove(board, d.piece); commit(); rebuild(); g.sfx.thud(); return; }
      const s = snapCell(e.clientX, e.clientY, null, d.piece);
      if (s) { touch(); const rest = board.filter((q) => q !== d.piece); const moved = { ...d.piece, x: s.cell.x, y: s.cell.y, z: s.cell.z };
        if (moved.type === 'lift') moved.extra = s.cell.y + (d.piece.extra - d.piece.y);
        board = [...rest, moved].map((q) => (q.type === 'lever' ? { ...q, extra: q.extra.filter((c) => !(c[0] === d.piece.x && c[1] === d.piece.y && c[2] === d.piece.z)) } : q)); commit(); rebuild(); g.sfx.place(); }
      else { rebuild(); }
    } else if (d.kind === 'world') {
      if (d.mode === 'wait') return boardTap(e.clientX, e.clientY);
      let q = Math.round((d.delta || 0) / (Math.PI / 2)); q = Math.max(-3, Math.min(3, q));
      if (q === 0) { ps.snapWorld(); return; }
      for (let i = 0; i < Math.abs(q); i += 1) state = act(state, q > 0 ? 'R' : 'L');
      ps.apply(state);
    }
  }
  function pieceAt(px, py) {
    const c = ps.cellAt(px, py, level);
    if (!c) return null;
    const hit = Fr.at(board, c.x, level, c.z);
    if (hit) return hit;
    // a tall piece may be hit through the cell behind it: try the pick proxies of stones
    return null;
  }
  function onDown(e) {
    if (!ps || walking) return;
    e.preventDefault();
    try { hit.setPointerCapture(e.pointerId); } catch { /* fine */ }
    const px = e.clientX; const py = e.clientY;
    const p = pieceAt(px, py);
    if (held && !p) { if (placeAt(px, py, held)) { held = null; paintTray(); } return; }
    if (binMode && p) { touch(); board = Fr.remove(board, p); commit(); rebuild(); g.sfx.thud(); return; }
    if (tieMode && p) { tieTap(p); return; }
    if (p) {
      drag = { kind: 'move', piece: p, id: p.type, x: px, y: py, moved: false, pid: e.pointerId };
      const ghost = document.createElement('div'); ghost.className = 'pp-dragghost'; ghost.innerHTML = icon(`tray:${p.type === 'pad' ? `pad:${p.rot}` : p.type === 'block' ? ['house', 'tower', 'tree'][p.rot] : p.type}`); ghost.style.setProperty('--ic1', '#FFC857'); ghost.style.setProperty('--ic2', '#C9A6D9'); ghost.hidden = true; g.ui.appendChild(ghost); drag.ghost = ghost;
    } else drag = { kind: 'world', x: px, y: py, mode: 'wait', pid: e.pointerId, delta: 0 };
    window.addEventListener('pointermove', onMoveHit); window.addEventListener('pointerup', onUpHit); window.addEventListener('pointercancel', onUpHit);
  }
  const onMoveHit = (e) => { if (drag && drag.kind === 'world' && drag.mode === 'wait' && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 12) drag.mode = 'turn'; if (drag && drag.kind === 'world' && drag.mode === 'wait') return; onMove(e); };
  const onUpHit = (e) => { window.removeEventListener('pointermove', onMoveHit); window.removeEventListener('pointerup', onUpHit); window.removeEventListener('pointercancel', onUpHit); if (drag && drag.kind === 'world') drag.mode = drag.mode === 'turn' ? 'turn' : 'wait'; onUp(e); };
  hit.addEventListener('pointerdown', onDown);
  function boardTap() { /* a tap on bare table does nothing */ }
  function tapPiece(p) {
    const i = board.indexOf(p);
    const id = `p${i}`;
    const sp = state.pieces.find((q) => q.id === id);
    if (!sp) return;
    if (sp.type === 'lever') { state = act(state, id); ps.apply(state); g.sfx.lever(sp.targets.length); syncWalk(); return; }
    if (sp.type === 'raft') { state = act(state, id); ps.apply(state); g.sfx.slide(); syncWalk(); return; }
    if (tappable(sp)) { state = act(state, id); ps.apply(state); g.sfx.turn(sp.rot); syncRots(); commitSoft(); syncWalk(); }
  }
  const commitSoft = () => { const s = free.slots[cur]; if (s) { syncRots(); s.cells = Fr.toCells(board); g.persist(); } };
  function tieTap(p) {
    g.sfx.tick();
    if (p.type === 'raft') { const flip = { ...p, extra: p.extra === 'x' ? 'z' : 'x' }; if (Fr.fits(board, flip, p)) { touch(); board = board.map((q) => (q === p ? flip : q)); commit(); rebuild(); } return; }
    if (!tie) { tie = p; ps.emberTo(new ps.THREE.Vector3(p.x, p.y + 0.6, p.z), 4000); return; }
    const a = tie; tie = null;
    if (a === p) return;
    touch();
    if (a.type === 'lever' && (p.type === 'bridge' || p.type === 'lift')) {
      const has = a.extra.some((c) => c[0] === p.x && c[1] === p.y && c[2] === p.z);
      board = board.map((q) => (q === a ? { ...q, extra: has ? q.extra.filter((c) => !(c[0] === p.x && c[1] === p.y && c[2] === p.z)) : [...q.extra, [p.x, p.y, p.z]] } : q));
    } else if (['straight', 'corner', 'tee', 'stairs'].includes(a.type) && ['straight', 'corner', 'tee', 'stairs'].includes(p.type)) {
      if (a.group && a.group === p.group) board = board.map((q) => (q === p ? { ...q, group: undefined } : q));
      else { const grp = a.group || p.group || Fr.nextGroup(board); board = board.map((q) => (q === a || q === p ? { ...q, group: grp } : q)); }
    } else { prevSnap = snapshot(); return; }
    commit(); rebuild();
  }
  async function doWalk() {
    if (!ps || !ps.whole || walking) return;
    walking = true; walkB.hidden = true;
    ps.setPose('audrey', 'idle');
    await ps.walk(state, {});
    ps.arrive('free');
    g.sfx.beacon();
    walking = false;
    later(() => { rebuild(); }, 3200);
  }

  // ---- the shelf
  function thumb(cells) {
    const c = document.createElement('canvas'); c.width = 160; c.height = 120;
    const x = c.getContext('2d');
    x.fillStyle = '#3A1D4A'; x.fillRect(0, 0, 160, 120);
    const b = Fr.fromCells(cells);
    const P = (px, py, pz) => [80 + (px - pz) * 11, 92 + (px + pz) * 5.5 - py * 12 - 22];
    const cols = { straight: '#FFDDBA', corner: '#FFDDBA', tee: '#FFDDBA', stairs: '#F5A27A', bridge: '#C8465A', lever: '#FFC857', lift: '#E8A93A', raft: '#2BB0A8', pad: '#FFF4E6', block: '#8E5AA8' };
    const sorted = [...b].sort((p, q) => (p.x + p.z + p.y * 2) - (q.x + q.z + q.y * 2));
    for (const p of sorted) {
      const [sx, sy] = P(p.x, p.y, p.z);
      x.fillStyle = cols[p.type] || '#FFDDBA';
      x.beginPath(); x.moveTo(sx, sy - 5.5); x.lineTo(sx + 11, sy); x.lineTo(sx, sy + 5.5); x.lineTo(sx - 11, sy); x.closePath(); x.fill();
      x.fillStyle = 'rgba(58,29,74,0.35)'; x.beginPath(); x.moveTo(sx - 11, sy); x.lineTo(sx, sy + 5.5); x.lineTo(sx, sy + 11); x.lineTo(sx - 11, sy + 5.5); x.closePath(); x.fill();
      if (p.type === 'block') { x.fillStyle = '#5A2A63'; x.fillRect(sx - 5, sy - 14, 10, 14); }
      if (p.type === 'pad' && p.rot === 1) { x.fillStyle = '#FFC857'; x.beginPath(); x.arc(sx, sy - 6, 4, 0, 7); x.fill(); }
    }
    return c;
  }
  let shelf = null;
  let shelfPage = 0;
  function openShelf() {
    if (shelf) { shelf.remove(); shelf = null; return; }
    shelfPage = 0;
    shelf = document.createElement('div'); shelf.className = 'pp-modal pp-shelf';
    drawShelf();
    screen.appendChild(shelf);
  }
  /** The shelf: every slot at once, or on a phone on its side four at a time with More and Back (nothing scrolls in this game). */
  function drawShelf() {
    const side = g.pp.dataset.shape === 'side';
    const panel = document.createElement('div'); panel.className = 'pp-shelfbox';
    const grid = document.createElement('div'); grid.className = 'grid'; panel.appendChild(grid);
    const cells = [];
    free.slots.forEach((s, i) => {
      const cell = document.createElement('div'); cell.className = `slot${i === cur ? ' on' : ''}`;
      const open = button({ icon: null, label: `Slot ${i + 1}`, kind: 'plum', size: 'big', cls: 'pp-slotbtn', aria: `Open slot ${i + 1}`, onPress: () => { cur = i; free.current = i; board = Fr.fromCells(free.slots[i].cells); joins = free.slots[i].joins; joinsB.classList.toggle('picked', joins); undo = []; redo = []; touch(); closeShelf(); state = null; rebuild(); g.persist(); } });
      open.querySelector('.pp-face').replaceChildren(thumb(s.cells));
      const del = button({ icon: 'bin', label: 'Bin', kind: 'coral', size: 'sq64', cls: 'pp-slotdel', aria: `Take slot ${i + 1} off the shelf`, onPress: () => askDelete(i) });
      cell.append(open, del); cells.push(cell);
    });
    const full = free.slots.length >= Fr.MAX_SLOTS;
    if (!full) {
      const nw = button({ icon: 'free', label: 'New', kind: 'gold', size: 'big', aria: 'New', onPress: () => { free.slots.push(Fr.emptySlot()); cur = free.slots.length - 1; free.current = cur; board = []; joins = false; joinsB.classList.remove('picked'); undo = []; redo = []; touch(); closeShelf(); state = null; rebuild(); g.persist(); g.narr.sayBrief('free.open', 4200); } });
      cells.push(nw);
    }
    const per = side ? 4 : cells.length || 1; const pages = Math.max(1, Math.ceil(cells.length / per));
    shelfPage = Math.min(shelfPage, pages - 1);
    for (const c of cells.slice(shelfPage * per, shelfPage * per + per)) grid.appendChild(c);
    if (full && !side) { const m = document.createElement('p'); m.className = 'full'; m.textContent = 'Make room: take one off the shelf.'; panel.appendChild(m); }
    const row = document.createElement('div'); row.className = 'pp-shelf-btns';
    if (pages > 1) row.appendChild(button({ icon: 'more', label: shelfPage + 1 < pages ? 'More' : 'Back', kind: 'plum', size: 'big', cls: 'pp-shelf-more', aria: shelfPage + 1 < pages ? 'More slots' : 'Back to the first slots', onPress: () => { shelfPage = (shelfPage + 1) % pages; shelf.replaceChildren(); drawShelf(); } }));
    row.appendChild(button({ icon: 'close', label: 'Close', kind: 'gold', size: 'sq72', cls: 'pp-shelfclose', aria: 'Close', onPress: closeShelf }));
    panel.appendChild(row);
    shelf.appendChild(panel);
  }
  function closeShelf() { shelf?.remove(); shelf = null; }
  function askDelete(i) {
    const m = document.createElement('div'); m.className = 'pp-modal pp-askdel';
    const box = document.createElement('div'); box.className = 'pp-confirm';
    const pic = document.createElement('div'); pic.className = 'pp-slotpic'; pic.appendChild(thumb(free.slots[i].cells));
    const txt = document.createElement('p'); txt.className = 'pp-confirm-text'; txt.textContent = 'Take this one off the shelf?';
    const row = document.createElement('div'); row.className = 'pp-confirm-btns';
    row.append(button({ icon: 'stay', label: 'Keep it', kind: 'gold', size: 'big', aria: 'Keep it', onPress: () => m.remove() }), button({ icon: 'bin', label: 'Take it off', kind: 'plum', size: 'big', aria: 'Take it off', onPress: () => { free.slots.splice(i, 1); if (cur >= free.slots.length) cur = Math.max(0, free.slots.length - 1); free.current = cur; g.persist(); m.remove(); closeShelf(); if (!free.slots.length) { board = []; joins = false; state = null; rebuild(); } openShelf(); } }));
    box.append(pic, txt, row); m.appendChild(box); screen.appendChild(m);
  }

  // ---- go
  rebuild().then(() => { if (!alive) return; if (!announced) { announced = true; g.narr.sayBrief('free.open', 4200); } });
  F.resize = () => { applyLayout(); if (puzzle) puzzle.area = plan.area; ps?.place(window.innerWidth, window.innerHeight); ps?.dimLevels(level); };
  F.destroy = () => { alive = false; timers.forEach(clearTimeout); hit.remove(); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); try { commitSoft(); } catch { /* done */ } document.querySelectorAll('.pp-dragghost').forEach((e) => e.remove()); ps?.clear(); };
  F.state = () => ({ board: Fr.toCells(board), level, joins, whole: Boolean(ps?.whole) });
  F.walk = doWalk;
  F.tray = tray;
  return F;
}
