// The island as a wooden table. Tiles are SVG (grain, lip, shadow). Audrey walks
// with a real stride. Sliders, the lift, and the prize are matter.js bodies.
// No WebGL: one transformed group, updated from the shared frame loop.

import { approach, ease, lerp, loop } from '../../kit/motion.js';
import { hits, SLOP } from '../../kit/touch.js';
import { cellCenter, layoutBoard } from './board.js';
import { DOLL_HEIGHT, dollMarkup } from './doll.js';
import { gait } from './gait.js';
import { cellKey, cellsFor, startsOf, tappable } from './path.js';
import {
  carMarkup,
  grooveMarkup,
  pieceMarkup,
  prizeMarkup,
  stageDefs,
  tableMarkup,
} from './pieces.js';
import { bridge as bridgeNote, foot as footNote, portal as portalNote } from './soundscape.js';
import { createSpring, springSettled, stepSpring } from './spring.js';
import { createTable, LIFT_ACCEL, PRIZE_ACCEL, SLIDE_ACCEL } from './table.js';

const UNIT = 100;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function roleOf(level, piece) {
  if (piece.type !== 'pad') return '';
  if (startsOf(level).some((cell) => cell.x === piece.x && cell.y === piece.y && cell.z === piece.z)) return 'start';
  if (level.goal.x === piece.x && level.goal.y === piece.y && level.goal.z === piece.z) return 'goal';
  return '';
}

export function createWorld(host, { reduced = false, audio = null, onFrame } = {}) {
  const springOpts = reduced ? { stiffness: 130, damping: 18 } : {};
  let alive = true;
  let layout = null;
  let level = null;
  let state = null;
  let themeId = 'meadow';
  let viewW = 800;
  let viewH = 600;
  let insets = { top: 0, right: 0, bottom: 0, left: 0 };
  let keepTop = 0;
  let table = null;
  let views = [];
  let walkers = [];
  let prize = null;
  let parade = [];
  let hintId = null;
  let happy = false;
  let walkDone = null;
  let time = 0;
  let framed = false;
  const nudge = { x: 0, y: 0, held: 0 };
  const settleWaiters = [];

  host.innerHTML = `<svg class="pp-stage" viewBox="0 0 ${viewW} ${viewH}" aria-hidden="true">
    ${stageDefs()}
    <g class="pp-nudge">
      <g class="pp-table-slot"></g>
      <g class="pp-board"></g>
      <g class="pp-people"></g>
      <g class="pp-front"></g>
    </g>
  </svg>`;
  const svg = host.querySelector('.pp-stage');
  const nudgeEl = host.querySelector('.pp-nudge');
  const tableSlot = host.querySelector('.pp-table-slot');
  const board = host.querySelector('.pp-board');
  const people = host.querySelector('.pp-people');
  const front = host.querySelector('.pp-front');
  front.innerHTML = `<g class="pp-hint-mark">
    <circle r="38" fill="none" stroke="#D4A857" stroke-width="5"/>
    <circle cy="-50" r="7" fill="#C98A6A"/>
    <circle cy="-52" cx="-2" r="2" fill="#ffffff" opacity="0.6"/>
  </g>`;
  const hintMark = front.querySelector('.pp-hint-mark');

  function area() {
    return {
      top: Math.max(108 + (insets.top || 0), keepTop),
      bottom: 120 + (insets.bottom || 0),
      side: 16 + Math.max(insets.left || 0, insets.right || 0),
    };
  }

  function pieceById(id) {
    return state?.pieces.find((piece) => piece.id === id) || null;
  }

  function viewById(id) {
    return views.find((view) => view.id === id) || null;
  }

  function pieceAt(cell) {
    return state?.pieces.find((piece) => (
      piece.type !== 'lever' && cellsFor(piece).some((other) => cellKey(other) === cellKey(cell))
    )) || null;
  }

  function centerOf(piece, slot = null) {
    if (!layout || !piece) return { x: 0, y: 0 };
    if (piece.type === 'slider') {
      const at = slot == null ? (piece.at || 0) : slot;
      return cellCenter(layout, piece.slots[at] || piece.slots[0]);
    }
    return cellCenter(layout, piece);
  }

  function scaleOf() {
    return (layout?.pitch || UNIT) / UNIT;
  }

  function syncSpin(view, rot) {
    const turns = Math.round(view.spin.target);
    const mod = ((turns % 4) + 4) % 4;
    const next = ((rot % 4) + 4) % 4;
    if (mod !== next) view.spin.target = turns + ((next - mod + 4) % 4);
  }

  function makeDoll(who, cell) {
    const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    wrap.innerHTML = dollMarkup(who);
    const root = wrap.firstElementChild;
    people.appendChild(root);
    const spot = cellCenter(layout, cell);
    return {
      who,
      name: who === 'audrey' ? 'princess' : 'friend',
      root,
      turn: root.querySelector('.pp-turn'),
      bob: root.querySelector('.pp-bob'),
      legL: root.querySelector('.leg-l'),
      legR: root.querySelector('.leg-r'),
      armL: root.querySelector('.arm-l'),
      armR: root.querySelector('.arm-r'),
      x: spot.x,
      y: spot.y,
      cell,
      from: null,
      face: 0,
      jump: 0,
      walk: null,
      stride: 0,
      planted: 0,
    };
  }

  function clearLevel() {
    table?.destroy();
    table = createTable();
    views = [];
    walkers = [];
    prize = null;
    parade = [];
    happy = false;
    walkDone = null;
    hintId = null;
    board.replaceChildren();
    people.replaceChildren();
    const mark = hintMark;
    front.replaceChildren(mark);
  }

  function build() {
    if (!level || !state || !layout) return;
    clearLevel();
    tableSlot.innerHTML = tableMarkup(layout, themeId);
    const depth = (piece) => (piece.z || 0) * 8 - (piece.y || 0);
    const pieces = [...state.pieces].sort((a, b) => depth(a) - depth(b) || (a.x || 0) - (b.x || 0));
    const markup = [];
    for (const piece of pieces) {
      if (piece.type === 'slider') {
        piece.slots.forEach((_, index) => markup.push(grooveMarkup(piece.id, index)));
      }
      markup.push(pieceMarkup(piece, { role: roleOf(level, piece) }));
      if (piece.type === 'elevator') markup.push(carMarkup(piece.id));
    }
    const goalKind = level.goalKind || 'crown';
    markup.push(goalKind === 'friend'
      ? `<g class="pp-prize" data-kind="friend"><g transform="scale(0.62)">${dollMarkup('luke')}</g></g>`
      : prizeMarkup(goalKind));
    board.innerHTML = markup.join('');

    for (const piece of state.pieces) {
      const node = board.querySelector(`.pp-piece[data-id="${CSS.escape(piece.id)}"]`);
      if (!node) continue;
      const spin = createSpring(piece.rot || 0);
      const hinge = createSpring(piece.type === 'bridge' ? (piece.raised ? 0 : 1) : (piece.on ? 42 : -28));
      const squash = createSpring(1);
      let mover = null;
      if (piece.type === 'slider') {
        const spot = centerOf(piece);
        mover = table.block(spot.x, spot.y, layout.pitch * 0.78, layout.pitch * 0.78, {
          pull: SLIDE_ACCEL,
          density: 0.002,
          frictionAir: 0.2,
        });
      }
      views.push({
        id: piece.id,
        kind: piece.type,
        node,
        spinEl: node.querySelector('.pp-spin'),
        plankEl: node.querySelector('.pp-plank'),
        leverEl: node.querySelector('.pp-lever'),
        roadEl: node.querySelector('.pp-road'),
        spin,
        hinge,
        squash,
        mover,
        hingeWas: hinge.value,
      });
    }

    for (const piece of state.pieces) {
      if (piece.type !== 'elevator') continue;
      const node = board.querySelector(`.pp-car[data-id="${CSS.escape(piece.id)}"]`);
      const spot = cellCenter(layout, piece);
      const mover = table.block(spot.x, spot.y, layout.pitch * 0.7, layout.pitch * 0.42, {
        pull: LIFT_ACCEL,
        density: 0.006,
        frictionAir: 0.18,
      });
      const view = viewById(piece.id);
      if (view) view.car = { node, mover };
    }

    const goal = cellCenter(layout, level.goal);
    const prizeNode = board.querySelector('.pp-prize');
    const prizeBody = table.ball(goal.x, goal.y, Math.max(10, layout.pitch * 0.16), {
      pull: PRIZE_ACCEL,
      density: 0.0016,
      frictionAir: 0.18,
    });
    prize = { node: prizeNode, mover: prizeBody };

    startsOf(level).forEach((cell, index) => {
      walkers.push(makeDoll(index === 0 ? 'audrey' : 'mia', cell));
    });
    poseAll(0);
  }

  function resize(width, height, edges = insets) {
    if (!alive || width < 2 || height < 2) return;
    insets = edges;
    viewW = width;
    viewH = height;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    if (!level) return;
    layout = layoutBoard(level, viewW, viewH, area());
    tableSlot.innerHTML = tableMarkup(layout, themeId);
    for (const view of views) {
      const piece = pieceById(view.id);
      if (view.mover && piece) {
        const spot = centerOf(piece);
        table.placeAt(view.mover, spot.x, spot.y);
      }
      if (view.car && piece) {
        const spot = cellCenter(layout, piece);
        table.placeAt(view.car.mover, spot.x, spot.y);
      }
    }
    if (prize && level) {
      const spot = cellCenter(layout, level.goal);
      table.placeAt(prize.mover, spot.x, spot.y);
    }
    for (const walker of walkers) {
      if (!walker.walk) standAt(walker);
    }
    hintMark.querySelector('circle').setAttribute('r', String(layout.pitch * 0.42));
  }

  function load(nextLevel, nextState, nextTheme) {
    level = nextLevel;
    state = nextState;
    themeId = nextTheme || 'meadow';
    keepTop = 0;
    layout = layoutBoard(level, viewW, viewH, area());
    svg.setAttribute('viewBox', `0 0 ${viewW} ${viewH}`);
    build();
  }

  function sync(nextState) {
    state = nextState;
    for (const view of views) {
      const piece = pieceById(view.id);
      if (!piece) continue;
      if (piece.type !== 'lever' && piece.type !== 'elevator' && piece.type !== 'portal' && piece.type !== 'pad') {
        syncSpin(view, piece.rot || 0);
      }
      if (piece.type === 'bridge') view.hinge.target = piece.raised ? 0 : 1;
      if (piece.type === 'lever') view.hinge.target = piece.on ? 46 : -26;
      if (piece.type === 'slider' && view.mover) {
        const spot = centerOf(piece);
        table.aim(view.mover, spot.x, spot.y);
      }
    }
  }

  function cellsLit(reached, walks) {
    if (walks) return new Set(walks.flat().map(cellKey));
    return reached instanceof Set ? reached : new Set(reached || []);
  }

  function glow(reached, walks = null) {
    const lit = cellsLit(reached, walks);
    const full = Boolean(walks);
    for (const view of views) {
      const piece = pieceById(view.id);
      if (!piece || !view.roadEl || piece.type === 'lever') continue;
      const on = cellsFor(piece).some((cell) => lit.has(cellKey(cell)));
      view.roadEl.classList.toggle('is-lit', on && !full);
      view.roadEl.classList.toggle('is-path', on && full);
    }
  }

  function hint(id) {
    hintId = id;
  }

  function flashTwins(ids) {
    for (const id of ids || []) {
      const view = viewById(id);
      if (!view) continue;
      view.node.classList.add('is-twin');
      const node = view.node;
      setTimeout(() => node.classList.remove('is-twin'), 420);
    }
  }

  function settled() {
    for (const view of views) {
      if (!springSettled(view.spin, 0.02)) return false;
      if (view.kind === 'bridge' || view.kind === 'lever') {
        if (!springSettled(view.hinge, view.kind === 'bridge' ? 0.05 : 1.5)) return false;
      }
      if (view.mover && !table.settled(view.mover, Math.max(2, layout.pitch * 0.03))) return false;
      if (view.car && !table.settled(view.car.mover, Math.max(2.4, layout.pitch * 0.04))) return false;
    }
    return true;
  }

  function whenSettled(fn) {
    if (settled()) fn();
    else settleWaiters.push(fn);
  }

  function stepKind(a, b) {
    if (a.x === b.x && a.z === b.z) return 'lift';
    const piece = pieceAt(a);
    if (piece?.type === 'stairs' && b.y !== a.y) return 'stairs';
    if (piece?.type === 'portal' && Math.abs(a.x - b.x) + Math.abs(a.z - b.z) !== 1) return 'hop';
    return 'walk';
  }

  function planWalk(cells, index, walks) {
    const kinds = cells.slice(1).map((cell, i) => stepKind(cells[i], cell));
    const side = cells.map(() => 0);
    if (walks.length > 1) {
      const others = new Set(walks.filter((_, i) => i !== index).flat().map(cellKey));
      const first = cells.findIndex((cell) => others.has(cellKey(cell)));
      if (first > 0) {
        const a = cells[Math.max(0, cells.length - 2)];
        const b = cells[cells.length - 1];
        const dirX = Math.sign(b.x - a.x);
        const dirZ = Math.sign(b.z - a.z);
        const perpX = -dirZ || 0;
        const perpZ = dirX || 0;
        const from = cells[first - 1];
        const to = cells[first];
        let sign = Math.sign((from.x - to.x) * perpX + (from.z - to.z) * perpZ);
        if (!sign) sign = index === 0 ? -1 : 1;
        for (let i = first; i < cells.length; i += 1) side[i] = sign;
      }
    }
    return { cells, kinds, side, seg: 0, t: 0, armed: false };
  }

  function sample(plan, index) {
    const cell = plan.cells[index];
    const spot = cellCenter(layout, cell);
    const sign = plan.side[index] || 0;
    if (sign) {
      const next = plan.cells[Math.min(plan.cells.length - 1, index + 1)];
      const prev = plan.cells[Math.max(0, index - 1)];
      const dx = Math.sign((next.x - prev.x) || (cell.x - prev.x));
      const dz = Math.sign((next.z - prev.z) || (cell.z - prev.z));
      const px = -dz || 0;
      const pz = dx || (dx === 0 && dz === 0 ? 1 : 0);
      const len = Math.hypot(px, pz) || 1;
      spot.x += (px / len) * sign * layout.pitch * 0.2;
      spot.y += (pz / len) * sign * layout.pitch * 0.2;
    }
    if (index === plan.cells.length - 1 && index > 0) {
      const before = cellCenter(layout, plan.cells[index - 1]);
      const dx = spot.x - before.x;
      const dy = spot.y - before.y;
      const len = Math.hypot(dx, dy) || 1;
      spot.x -= (dx / len) * layout.pitch * 0.4;
      spot.y -= (dy / len) * layout.pitch * 0.4;
    }
    return spot;
  }

  function standAt(walker) {
    if (!walker?.cell || !layout) return;
    const spot = cellCenter(layout, walker.cell);
    if (walker.from) {
      const before = cellCenter(layout, walker.from);
      const dx = spot.x - before.x;
      const dy = spot.y - before.y;
      const len = Math.hypot(dx, dy) || 1;
      spot.x -= (dx / len) * layout.pitch * 0.4;
      spot.y -= (dy / len) * layout.pitch * 0.4;
    }
    walker.x = spot.x;
    walker.y = spot.y;
  }

  function play(walks, onDone) {
    const list = (walks || []).filter((cells) => cells && cells.length >= 2);
    if (!walkers.length || !list.length) {
      onDone?.();
      return;
    }
    walkDone = onDone;
    hintId = null;
    list.forEach((cells, index) => {
      const walker = walkers[index];
      if (walker) walker.walk = planWalk(cells, index, list);
    });
  }

  function land(walks) {
    const list = (walks || []).filter((cells) => cells && cells.length >= 2);
    list.forEach((cells, index) => {
      const walker = walkers[index];
      if (!walker) return;
      const plan = planWalk(cells, index, list);
      const end = sample(plan, plan.cells.length - 1);
      const before = sample(plan, plan.cells.length - 2);
      walker.walk = null;
      walker.x = end.x;
      walker.y = end.y;
      const dx = end.x - before.x;
      const dy = end.y - before.y;
      if (Math.hypot(dx, dy) > 1) walker.face = Math.atan2(dx, -dy) * 180 / Math.PI;
      walker.cell = cells[cells.length - 1];
      walker.from = cells[cells.length - 2];
      standAt(walker);
    });
  }

  function happyNow() {
    happy = true;
    if (prize) table.nudge(prize.mover, 0, -0.004);
  }

  function paradeNow(kinds) {
    const list = [...new Set(kinds || [])].slice(0, 6);
    if (!layout || !level || !list.length) return;
    const goal = cellCenter(layout, level.goal);
    list.forEach((kind, index) => {
      const angle = -Math.PI / 2 + (index - (list.length - 1) / 2) * 0.55;
      const radius = layout.pitch * 0.95;
      const node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      node.innerHTML = kind === 'friend' ? dollMarkup('luke') : prizeMarkup(kind);
      front.appendChild(node);
      parade.push({
        node,
        x: goal.x + Math.sin(angle) * radius,
        y: goal.y - layout.pitch * 0.15 + Math.cos(angle) * radius * 0.28,
        drop: createSpring(-layout.pitch * 0.7, 0),
      });
    });
  }

  function keepBelow(px) {
    keepTop = Math.max(0, px || 0);
    if (level) resize(viewW, viewH, insets);
  }

  function drag(dx, dy) {
    const sx = viewW / Math.max(1, host.clientWidth);
    const sy = viewH / Math.max(1, host.clientHeight);
    nudge.x = clamp(nudge.x + dx * sx, -32, 32);
    nudge.y = clamp(nudge.y + dy * sy, -24, 24);
    nudge.held = performance.now();
  }

  function localPoint(clientX, clientY) {
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * viewW - nudge.x;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * viewH - nudge.y;
    return { x, y };
  }

  function screenPoint(x, y) {
    const rect = host.getBoundingClientRect();
    return {
      x: ((x + nudge.x) / viewW) * rect.width + rect.left,
      y: ((y + nudge.y) / viewH) * rect.height + rect.top,
    };
  }

  function moverSpot(view) {
    if (view?.mover) return table.spot(view.mover);
    const piece = pieceById(view?.id);
    return centerOf(piece);
  }

  function pick(clientX, clientY) {
    if (!layout) return null;
    const point = localPoint(clientX, clientY);
    const half = layout.pitch * 0.5;
    let best = null;
    let bestDist = Infinity;
    const consider = (item, dist) => {
      if (dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    };
    for (const walker of walkers) {
      const box = {
        left: walker.x - layout.pitch * 0.28,
        right: walker.x + layout.pitch * 0.28,
        top: walker.y - layout.pitch * 0.72,
        bottom: walker.y - layout.pitch * 0.05,
      };
      if (hits(box, point.x, point.y, SLOP * 0.4)) {
        consider({ kind: walker.name }, Math.hypot(point.x - walker.x, point.y - (walker.y - layout.pitch * 0.35)));
      }
    }
    if (prize) {
      const spot = table.spot(prize.mover);
      const box = {
        left: spot.x - half * 0.7,
        right: spot.x + half * 0.7,
        top: spot.y - half * 0.8,
        bottom: spot.y + half * 0.5,
      };
      if (hits(box, point.x, point.y, SLOP * 0.5)) consider({ kind: 'prize' }, Math.hypot(point.x - spot.x, point.y - spot.y));
    }
    for (const groove of board.querySelectorAll('.pp-groove')) {
      const piece = pieceById(groove.dataset.id);
      const slot = Number(groove.dataset.slot);
      if (!piece || piece.type !== 'slider') continue;
      const spot = cellCenter(layout, piece.slots[slot]);
      const box = { left: spot.x - half, right: spot.x + half, top: spot.y - half, bottom: spot.y + half };
      if (!hits(box, point.x, point.y, SLOP)) continue;
      const current = (piece.at || 0) === slot;
      consider(
        current ? { kind: 'piece', id: piece.id } : { kind: 'piece', id: piece.id, slot },
        Math.hypot(point.x - spot.x, point.y - spot.y),
      );
    }
    for (const view of views) {
      const spot = moverSpot(view);
      const box = { left: spot.x - half, right: spot.x + half, top: spot.y - half, bottom: spot.y + half };
      if (!hits(box, point.x, point.y, SLOP)) continue;
      const dist = Math.hypot(point.x - spot.x, point.y - spot.y);
      const piece = pieceById(view.id);
      if (tappable(piece) || view.kind === 'slider') consider({ kind: 'piece', id: view.id }, dist);
      else if (view.kind === 'bridge' || view.kind === 'elevator') {
        const lever = state.pieces.find((item) => item.type === 'lever' && item.target === view.id);
        consider({ kind: view.kind, id: view.id, lever: lever?.id }, dist);
      } else consider({ kind: view.kind, id: view.id }, dist);
    }
    return best;
  }

  function poke(target) {
    if (!target) return null;
    if (target.kind === 'princess' || target.kind === 'friend') {
      const walker = walkers.find((item) => item.name === target.kind);
      if (walker && !walker.walk) walker.jump = 1;
      return null;
    }
    if (target.kind === 'prize' && prize) {
      table.nudge(prize.mover, (Math.random() - 0.5) * 0.01, -0.008);
      return null;
    }
    const view = viewById(target.id);
    if (!view) return null;
    if (view.kind === 'pad') view.squash.value = 0.9;
    if (view.kind === 'portal') view.squash.value = 0.92;
    if ((view.kind === 'elevator' || view.kind === 'bridge') && target.lever) {
      const lever = viewById(target.lever);
      if (lever) lever.hinge.value += lever.hinge.target > 0 ? -8 : 8;
      return target.lever;
    }
    return null;
  }

  function screenOf(id, slot = null) {
    const piece = pieceById(id);
    if (!piece || !layout) return null;
    const spot = slot == null ? moverSpot(viewById(id)) : centerOf(piece, slot);
    return screenPoint(spot.x, spot.y);
  }

  function cellPixels() {
    if (!layout) return 0;
    const rect = host.getBoundingClientRect();
    return layout.pitch * (rect.width / Math.max(1, viewW));
  }

  function travelOf(facing) {
    const rad = facing * Math.PI / 180;
    return { x: Math.sin(rad), y: -Math.cos(rad) };
  }

  function poseDoll(walker, pose, x, y, facing) {
    const scale = (layout?.pitch || 100) * 0.78 / DOLL_HEIGHT;
    const hop = Math.sin(Math.max(0, walker.jump) * Math.PI) * (layout?.pitch || 100) * 0.16;
    const dir = travelOf(facing);
    const lean = clamp(dir.x * 10 + pose.lean * 0.45, -16, 16);
    walker.root.setAttribute('transform', `translate(${x} ${y - hop}) scale(${scale})`);
    walker.turn.setAttribute('transform', `rotate(${lean})`);
    walker.bob.setAttribute('transform', `translate(${-dir.x * pose.bob * 0.8} ${-pose.bob * 1.6})`);
    const step = (swing, lift, hip) => `translate(${hip + dir.x * swing} ${-30 + dir.y * swing - lift})`;
    walker.legL.setAttribute('transform', step(pose.swingL, pose.liftL, -8));
    walker.legR.setAttribute('transform', step(pose.swingR, pose.liftR, 8));
    const lead = pose.swingL >= pose.swingR ? walker.legL : walker.legR;
    if (lead.parentNode) lead.parentNode.appendChild(lead);
    walker.armL.setAttribute('transform', `translate(${-18 - dir.x * pose.armL * 0.45} ${-46}) rotate(${pose.armL})`);
    walker.armR.setAttribute('transform', `translate(${14 - dir.x * pose.armR * 0.45} ${-46}) rotate(${pose.armR})`);
  }

  function stepWalker(walker, dt) {
    walker.jump = Math.max(0, walker.jump - dt / 280);
    const plan = walker.walk;
    if (!plan) {
      walker.face = approach(walker.face, 0, 5, dt);
      const idle = reduced ? 0 : Math.sin(time / (happy ? 380 : 620) + (walker.name === 'friend' ? 1 : 0));
      const pose = gait(0, { scale: 0, reduced: true });
      pose.bob = Math.abs(idle) * (happy ? 2.4 : 1);
      pose.lean = idle * (happy ? 2 : 0.6);
      poseDoll(walker, pose, walker.x, walker.y, walker.face);
      return;
    }
    const from = sample(plan, plan.seg);
    const to = sample(plan, plan.seg + 1);
    const kind = plan.kinds[plan.seg] || 'walk';
    const dur = reduced ? 280 : kind === 'lift' ? 980 : kind === 'hop' ? 860 : kind === 'stairs' ? 920 : 860;
    plan.t += dt / dur;
    const t = Math.min(1, plan.t);
    const eased = ease.smooth(t);
    let x = lerp(from.x, to.x, eased);
    let y = lerp(from.y, to.y, eased);
    if (kind === 'hop') y -= Math.sin(Math.PI * t) * layout.pitch * 0.36;
    if (kind === 'lift') {
      const stair = state.pieces.find((piece) => piece.type === 'elevator'
        && cellsFor({ ...piece, on: true }).some((cell) => cellKey(cell) === cellKey(plan.cells[plan.seg]) || cellKey(cell) === cellKey(plan.cells[plan.seg + 1])));
      const view = stair ? viewById(stair.id) : null;
      if (view?.car) {
        if (!plan.armed) {
          plan.armed = true;
          table.placeAt(view.car.mover, from.x, from.y);
          table.aim(view.car.mover, to.x, to.y);
        }
        const spot = table.spot(view.car.mover);
        x = spot.x;
        y = spot.y;
      }
    } else if (kind === 'hop' && t > 0.45 && !plan.chimed) {
      plan.chimed = true;
      portalNote(audio);
    }
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    if (Math.hypot(dx, dy) > 1 && kind !== 'lift') {
      const want = Math.atan2(dx, -dy) * 180 / Math.PI;
      let delta = ((want - walker.face + 540) % 360) - 180;
      walker.face = approach(walker.face, walker.face + delta, reduced ? 14 : 8, dt);
    }
    const phase = walker.stride + t;
    const pose = kind === 'lift'
      ? gait(time / 800, { scale: reduced ? 0 : 2, reduced })
      : kind === 'hop'
        ? gait(0.25, { scale: reduced ? 2 : 6, reduced })
        : gait(phase, { scale: reduced ? 5 : 18, climb: kind === 'stairs', reduced });
    if (kind === 'walk' || kind === 'stairs') {
      const gate = Math.floor(phase * 2);
      if (gate !== walker.planted && t > 0.04) {
        walker.planted = gate;
        footNote(audio, walker.stride + gate);
      }
    }
    walker.x = x;
    walker.y = y;
    poseDoll(walker, pose, x, y, walker.face);
    if (t >= 1) {
      plan.seg += 1;
      plan.t = 0;
      plan.armed = false;
      plan.chimed = false;
      walker.stride += 1;
      if (plan.seg >= plan.cells.length - 1) {
        walker.cell = plan.cells[plan.cells.length - 1];
        walker.from = plan.cells[plan.cells.length - 2];
        walker.walk = null;
        standAt(walker);
      }
    }
  }

  function poseGrooves() {
    const scale = scaleOf();
    for (const groove of board.querySelectorAll('.pp-groove')) {
      const piece = pieceById(groove.dataset.id);
      const slot = Number(groove.dataset.slot);
      if (!piece?.slots?.[slot]) continue;
      const spot = cellCenter(layout, piece.slots[slot]);
      groove.setAttribute('transform', `translate(${spot.x} ${spot.y}) scale(${scale})`);
    }
  }

  function posePiece(view) {
    const piece = pieceById(view.id);
    if (!piece || !layout) return;
    const scale = scaleOf() * view.squash.value;
    let spot = centerOf(piece);
    if (view.mover) spot = table.spot(view.mover);
    const rock = clamp(view.spin.vel * 22, -8, 8);
    view.node.setAttribute('transform', `translate(${spot.x} ${spot.y}) rotate(${rock}) scale(${scale})`);
    if (view.spinEl && view.kind !== 'bridge') {
      view.spinEl.setAttribute('transform', `rotate(${view.spin.value * 90})`);
    }
    if (view.plankEl) {
      const lift = clamp(view.hinge.value, -0.08, 1.15);
      const scaleY = 1 - Math.max(0, lift) * 0.78;
      view.plankEl.setAttribute('transform', `translate(0 ${-lift * 46}) scale(1 ${Math.max(0.18, scaleY)})`);
      if (view.spinEl) view.spinEl.setAttribute('transform', `rotate(${view.spin.value * 90})`);
    }
    if (view.leverEl) view.leverEl.setAttribute('transform', `rotate(${view.hinge.value})`);
    if (view.car?.node) {
      const carSpot = table.spot(view.car.mover);
      view.car.node.setAttribute('transform', `translate(${carSpot.x} ${carSpot.y}) scale(${scaleOf()})`);
    }
    if (view.kind === 'bridge') {
      if (view.hingeWas > 0.55 && view.hinge.value < 0.28) bridgeNote(audio);
      view.hingeWas = view.hinge.value;
    }
  }

  function poseAll(dt) {
    poseGrooves();
    for (const view of views) {
      stepSpring(view.spin, dt, springOpts);
      stepSpring(view.hinge, dt, view.kind === 'lever' ? { stiffness: 70, damping: 8 } : springOpts);
      view.squash.target = 1;
      stepSpring(view.squash, dt, { stiffness: 90, damping: 10 });
      posePiece(view);
    }
    if (prize?.node && layout) {
      const spot = table.spot(prize.mover);
      const bob = happy && !reduced ? Math.abs(Math.sin(time / 280)) * 4 : 0;
      prize.node.setAttribute('transform', `translate(${spot.x} ${spot.y - bob}) scale(${scaleOf()})`);
    }
    for (const walker of walkers) stepWalker(walker, dt);
    for (const item of parade) {
      stepSpring(item.drop, dt, { stiffness: 60, damping: 8 });
      item.node.setAttribute('transform', `translate(${item.x} ${item.y + item.drop.value}) scale(${scaleOf() * 0.55})`);
    }
    if (hintId && layout) {
      const view = viewById(hintId);
      const piece = pieceById(hintId);
      if (view && piece) {
        const spot = moverSpot(view);
        const bob = reduced ? 0 : Math.sin(time / 220) * 6;
        hintMark.setAttribute('transform', `translate(${spot.x} ${spot.y - layout.pitch * 0.08 + bob})`);
        hintMark.setAttribute('visibility', 'visible');
      } else hintMark.setAttribute('visibility', 'hidden');
    } else hintMark.setAttribute('visibility', 'hidden');
  }

  function step(dt) {
    if (!alive || !layout) return;
    time += dt;
    table?.step(dt);
    if (performance.now() - nudge.held > 90) {
      nudge.x = approach(nudge.x, 0, 5, dt);
      nudge.y = approach(nudge.y, 0, 5, dt);
    }
    nudgeEl.setAttribute('transform', `translate(${nudge.x} ${nudge.y})`);
    poseAll(dt);
    if (settleWaiters.length && settled()) {
      const waiting = settleWaiters.splice(0);
      for (const fn of waiting) fn();
    }
    if (walkDone && walkers.every((walker) => !walker.walk)) {
      const done = walkDone;
      walkDone = null;
      done();
    }
    if (!framed) {
      framed = true;
      onFrame?.();
    }
  }

  const stop = loop((dt) => step(dt));

  return {
    resize,
    load,
    sync,
    glow,
    hint,
    whenSettled,
    play,
    land,
    keepBelow,
    happy: happyNow,
    parade: paradeNow,
    poke,
    flashTwins,
    pick,
    screenOf,
    cellPixels,
    stats: () => ({ pieces: views.length, pitch: layout?.pitch || 0, bodies: views.length }),
    drag,
    restore() {
      return alive;
    },
    destroy() {
      alive = false;
      stop();
      table?.destroy();
      table = null;
      if (host.isConnected) host.replaceChildren();
    },
  };
}
