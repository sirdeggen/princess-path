// The puzzle screen: input (tap, drag-turn, turn the world), the road glowing and breaking, Undo, the hint ladder, the
// walk, the gap, and what the buttons do next. All rules come from rules.js; all pictures from scene/puzzle.js.
import { createHistory } from './history.js';
import { createHintMap, createLadder, describeNext } from './hints.js';
import { tappable, visible as ruleVisible } from './rules.js';
import { puzzleById } from './puzzles.js';
import { CHAPTERS, chapterOf } from './story.js';
import * as F from './flow.js';
import { gifts as giftsOf, isSolved } from './progress.js';
import { CAST } from '../../cast.js';
import { button, reveal } from './ui/buttons.js';
import { homeButton, kingdomButton, soundButton } from './ui/hud.js';
import { portrait } from './scene/facedraw.js';

const Q = Math.PI / 2;
const TAP_SLOP = 12;

export function createPlay(g) {
  let scope = null;
  const P = {
    active: false, id: null, puzzle: null, hist: null, phase: null, replay: false,
    get state() { return P.hist ? P.hist.state : null; },
  };

  P.enter = async (id, { replay = false, mend = false, back = null } = {}) => {
    P.exit();
    const puzzle = puzzleById(id);
    if (!puzzle) { g.go({ scene: 'title' }); return; }
    const mine = ++g.token;
    const sc = scope = { timers: [], off: [], dead: false };
    const later = (fn, ms) => { const t = setTimeout(() => { if (!sc.dead) fn(); }, ms); sc.timers.push(t); return t; };
    const n = puzzle.chapter;
    const c = chapterOf(n);
    const held = giftsOf(g.save);
    const gifts = held;
    const saved = g.save.resume && g.save.resume.scene === 'puzzle' && g.save.resume.id === id && !replay ? g.save.resume.moves : [];
    const comeFrom = back || (g.save.resume && g.save.resume.scene === 'puzzle' && g.save.resume.id === id && !replay ? g.save.resume.back : null) || null;
    const hist = createHistory(puzzle, gifts, saved);
    P.id = id; P.puzzle = puzzle; P.hist = hist; P.replay = replay; P.phase = 'loading'; P.active = true; P.n = n;
    g.sky.set(n, { mode: 'puzzle' });
    g.sfx.bed(n);
    const gap = F.giftMissing(g.save, id);
    const needs = F.missingFriend(g.save, puzzle);

    // ---- DOM
    const ui = g.screen('puzzle');
    const hit = document.createElement('div'); hit.className = 'pp-stage-hit'; g.ui.appendChild(hit); sc.off.push(() => hit.remove());
    ui.appendChild(homeButton(g));
    const tr = document.createElement('div'); tr.className = 'pp-topright';
    tr.append(soundButton(g), kingdomButton(g, () => { g.flush(); g.go({ scene: 'kingdom', from: { scene: 'puzzle', id } }); }));
    ui.appendChild(tr);
    const turnL = button({ icon: 'turnLeft', label: 'Turn left', short: 'Left', kind: 'plum', size: 'sq84', repeat: true, onPress: () => gesture(['L']) });
    const undo = button({ icon: 'undo', label: 'Undo', kind: 'coral', size: 'sq72', repeat: true, onPress: () => doUndo() });
    const hint = button({ icon: 'hint', label: 'Hint', kind: 'gold', size: 'sq84', onPress: () => doHint() });
    const turnR = button({ icon: 'turnRight', label: 'Turn right', short: 'Right', kind: 'plum', size: 'sq84', repeat: true, onPress: () => gesture(['R']) });
    const bl = document.createElement('div'); bl.className = 'pp-bl'; bl.append(turnL, undo);
    const br = document.createElement('div'); br.className = 'pp-br'; br.append(hint, turnR);
    ui.append(bl, br);
    const act$ = document.createElement('div'); act$.className = 'pp-act'; ui.appendChild(act$);
    const go = button({ icon: 'go', label: puzzle.kind === 'help' ? 'Go first' : 'Go on', kind: 'gold', size: 'big', aria: puzzle.kind === 'help' ? 'Go first' : 'Go on', onPress: () => { if (P.phase === 'whole') startWalk(); } });
    go.hidden = true;
    const next = button({ icon: 'nextIsland', label: 'Next island', kind: 'gold', size: 'big', aria: 'Next island', onPress: () => nextGo() });
    next.hidden = true;
    act$.append(go, next);
    let friend = null;
    if (gap && needs) {
      const person = CAST[needs.helper];
      friend = button({ icon: null, label: `Back to ${person.name}`, kind: 'coral', size: 'big', cls: 'pp-friend', aria: `Back to ${person.name}`, portrait: '<span></span>', onPress: () => { g.go(F.backToFriend(needs.n, id)); } });
      friend.hidden = true; g.pp.dataset.gap = '1'; sc.off.push(() => { delete g.pp.dataset.gap; });
      ui.appendChild(friend);
      try { friend.querySelector('.pp-portrait').replaceChildren(portrait(needs.helper, person.hair, 96)); } catch { /* the name is enough */ }
    }
    g.narr.hide();
    sc.off.push(() => { sc.dead = true; });

    // ---- 3D
    const ps = await g.stageFor('puzzle');
    if (!ps || mine !== g.token || sc.dead) return;
    const lit = isSolved(g.save, id) && puzzle.kind === 'beacon';
    const helperHeld = puzzle.kind === 'beacon' && !replay && isSolved(g.save, c.help) ? [c.helper] : [];
    ps.load({ puzzle, gifts, state: hist.state, W: window.innerWidth, H: window.innerHeight, lit, held: helperHeld });
    g.ready = true;
    P.ps = ps;
    g.stageShow();
    let hintMap = createHintMap(puzzle, gifts);
    let ladder = createLadder();
    const slice = () => {
      if (sc.dead || hintMap.ready) return;
      const t0 = performance.now();
      while (performance.now() - t0 < 5 && !hintMap.step(60));
      later(slice, 12);
    };
    later(slice, 150);
    let quietMs = 0; let nudges = 0;
    let wholeTimer = null; let walking = false;
    ps.setPose('audrey', ps.whole ? 'idle' : 'thinking');
    const quiet = () => { quietMs = 0; };
    const tickQuiet = setInterval(() => {
      if (sc.dead || P.phase !== 'play') return;
      quietMs += 1000;
      if (quietMs >= 25000 && nudges < 2 && !document.hidden) { quietMs = 0; nudges += 1; nudge(); }
    }, 1000);
    sc.off.push(() => clearInterval(tickQuiet));

    // the first stone of a new idea invites her without words: after a few quiet seconds Ember drifts to the piece (or the turn buttons glow) until her first move
    const CUES = { c1a: { piece: 'a' }, c2a: { piece: 'lv' }, c3b: { piece: 'rf' }, c4a: { buttons: true } };
    const cue = CUES[id];
    let acted = false;
    function cueOnce(k) {
      if (!cue || acted || sc.dead || P.phase !== 'play' || k > 4) return;
      if (cue.piece) { const w = ps.worldOf(cue.piece); if (w) ps.emberTo(w, 2200); ps.cuePiece(cue.piece, 2200); }
      if (cue.buttons) for (const b of [turnL, turnR]) { b.classList.add('pp-nudge'); later(() => b.classList.remove('pp-nudge'), 2600); }
      later(() => cueOnce(k + 1), 9000);
    }
    if (cue && !P.replay) later(() => cueOnce(0), 5000);

    function nudge() { if (ps.breakAt) ps.emberTo(new ps.THREE.Vector3(ps.breakAt.x, ps.breakAt.y, ps.breakAt.z), 1400); else ps.emberTo(ps.worldOf(hist.state.pieces.find((p) => tappable(p))?.id || 's') || new ps.THREE.Vector3(), 1400); }

    // ---- gestures
    function tokenSfx(tokens, before, after) {
      const t = tokens[0];
      if (t === 'L' || t === 'R') g.sfx.tick();
      else {
        const id = t.replace(/-$/, '');
        const p = after.pieces.find((q) => q.id === id);
        if (p?.type === 'lever') g.sfx.lever(p.targets.length);
        else if (p?.type === 'raft') g.sfx.slide();
        else g.sfx.turn(p?.rot || 0);
        if (p?.type === 'lever') for (const tid of p.targets) { const q = after.pieces.find((x) => x.id === tid); g.later(() => (q.type === 'bridge' ? g.sfx.bridge() : g.sfx.lift()), 350); }
      }
    }
    function litCount(state) { return ps.litSize ? ps.litSize(state) : 0; }
    function gesture(tokens) {
      if (!['play', 'whole'].includes(P.phase) || walking) return false;
      quiet(); ladder.reset(); acted = true;
      const before = hist.state;
      const next$ = hist.push(tokens);
      if (!next$) return false;
      const lc = litCount(before);
      ps.apply(next$);
      tokenSfx(tokens, before, next$);
      const lc2 = litCount(next$);
      if (lc2 > lc) g.later(() => g.sfx.glow(lc2 - lc, lc), 160);
      if (ps.seamsNow && ps.seamsNow() > 0) g.later(() => g.sfx.seam(), 300);
      save();
      changed();
      return true;
    }
    P.gesture = gesture;
    function refuse(pick) {
      if (!pick) return;
      if (pick.kind === 'block') { ps.wobble(pick.id); g.sfx.thud(); }
      else { ps.shake(pick.id); ps.wobbleLine(pick.id, hist.state); g.sfx.thud(); }
    }
    function doUndo() {
      if (!['play', 'whole'].includes(P.phase) || walking) return;
      quiet(); ladder.reset();
      const s = hist.undo();
      if (!s) return;
      ps.apply(s);
      g.sfx.tick();
      save(); changed();
    }
    function save() {
      if (P.replay) return;
      g.save.resume = { scene: 'puzzle', id, moves: hist.moves.map((m) => [...m]), ...(comeFrom ? { back: comeFrom } : {}) };
      g.persist();
    }
    function changed() {
      clearTimeout(wholeTimer);
      const whole = ps.whole;
      if (walking || P.phase === 'done') return;
      if (whole && P.phase !== 'whole') enterWhole();
      else if (!whole && P.phase === 'whole') leaveWhole();
      else if (!whole) ps.setPose('audrey', 'thinking');
      else if (puzzle.kind === 'road') wholeTimer = later(() => { if (P.phase === 'whole') startWalk(); }, 1700);
    }
    function enterWhole() {
      P.phase = 'whole';
      ps.setPose('audrey', 'glad');
      g.later(() => { if (P.phase === 'whole') ps.setPose('audrey', 'idle'); }, 900);
      g.sfx.whole();
      if (puzzle.kind === 'road') { g.narr.say('go.open'); wholeTimer = later(() => { if (P.phase === 'whole') startWalk(); }, 1700); }
      else { reveal(go); g.narr.say('go.open'); ps.boostRing(); }
    }
    function leaveWhole() { P.phase = 'play'; go.hidden = true; ps.setPose('audrey', 'thinking'); }

    // ---- pointer
    let drag = null;
    const down = (e) => {
      if (!['play', 'whole'].includes(P.phase) || walking) return;
      e.preventDefault();
      quiet();
      try { hit.setPointerCapture(e.pointerId); } catch { /* fine */ }
      const x = e.clientX; const y = e.clientY;
      const pick = ps.pick(x, y, hist.state);
      drag = { id: e.pointerId, x, y, t: performance.now(), pick, mode: 'wait', last: { x, y, t: performance.now() }, vel: 0 };
      const p = pick && pick.kind === 'piece' ? hist.state.pieces.find((q) => q.id === pick.id) : null;
      drag.piece = p;
      if (p && p.type !== 'lever' && p.type !== 'raft') { const c0 = ps.screenOfPiece(p); drag.c = c0; drag.a0 = Math.atan2(y - c0.y, x - c0.x); drag.visible = ruleVisible(hist.state, p); }
      if (!pick || pick.kind === 'block') drag.world = true;
      drag.yaw0 = stage().yaw.x;
    };
    const stage = () => g.stage;
    const move = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
      const now = performance.now();
      if (drag.mode === 'wait' && Math.hypot(dx, dy) > TAP_SLOP) {
        if (drag.piece && drag.c && drag.visible && tappable(drag.piece)) drag.mode = 'turn';
        else if (drag.piece && drag.piece.type === 'raft') drag.mode = 'raft';
        else if (!drag.piece || drag.world) drag.mode = 'world';
        else drag.mode = 'cancel';
      }
      if (drag.mode === 'turn') {
        let d = Math.atan2(e.clientY - drag.c.y, e.clientX - drag.c.x) - drag.a0;
        while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        drag.delta = d; ps.dragTurn(drag.piece.id, d);
      } else if (drag.mode === 'world') {
        const w = window.innerWidth;
        const delta = (dx / (0.55 * w)) * Q;
        drag.vel = (e.clientX - drag.last.x) / Math.max(1, now - drag.last.t);
        drag.last = { x: e.clientX, y: e.clientY, t: now };
        drag.delta = delta; ps.dragWorld(delta);
      }
    };
    const up = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      try { hit.releasePointerCapture(e.pointerId); } catch { /* fine */ }
      if (d.mode === 'wait') {
        // a tap
        const p = d.piece;
        if (!d.pick) return;
        if (d.pick.kind === 'block') { refuse(d.pick); return; }
        if (!p || !tappable(p)) return;
        if (!ruleVisible(hist.state, p)) { refuse(d.pick); return; }
        gesture([p.id]);
      } else if (d.mode === 'turn') {
        ps.endDrag(d.piece.id);
        const qn = (((Math.round((d.delta || 0) / Q) % 4) + 4) % 4);
        if (qn === 0) { ps.apply(hist.state); return; }
        const tokens = qn === 3 ? [`${d.piece.id}-`] : Array.from({ length: qn }, () => d.piece.id);
        if (!gesture(tokens)) ps.apply(hist.state);
      } else if (d.mode === 'raft') {
        const slots = d.piece.slots; const at = d.piece.at || 0;
        let bestK = at; let bd = 1e9;
        slots.forEach((s, k) => { const q = ps.screenOfPoint(new ps.THREE.Vector3(s[0], s[1] + 0.3, s[2])); const dd = Math.hypot(q.x - e.clientX, q.y - e.clientY); if (dd < bd) { bd = dd; bestK = k; } });
        if (bestK !== at) { const nSl = slots.length; const f = (bestK - at + nSl) % nSl; const b = nSl - f; gesture(b < f ? Array.from({ length: b }, () => `${d.piece.id}-`) : Array.from({ length: f }, () => d.piece.id)); }
      } else if (d.mode === 'world') {
        const w = window.innerWidth;
        let q = Math.round(d.delta / Q);
        if (Math.abs(d.vel) > 0.6 && q === 0) q = d.vel > 0 ? 1 : -1;
        q = Math.max(-3, Math.min(3, q));
        if (q === 0) { ps.snapWorld(); return; }
        gesture(Array.from({ length: Math.abs(q) }, () => (q > 0 ? 'R' : 'L')));
      }
    };
    hit.addEventListener('pointerdown', down);
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerup', up);
    hit.addEventListener('pointercancel', up);

    // ---- hints
    function doHint() {
      if (!['play', 'whole'].includes(P.phase) || walking) return;
      quiet();
      const { rung, first } = ladder.press();
      g.sfx.ember();
      const st = hist.state;
      if (ps.whole) { g.narr.say('hint.glow'); return; }
      if (rung === 1) { ps.boostRing(); if (ps.breakAt) ps.emberTo(new ps.THREE.Vector3(ps.breakAt.x, ps.breakAt.y, ps.breakAt.z)); g.narr.say('hint.glow'); return; }
      if (!hintMap.ready) hintMap.finishNow();
      const token = hintMap.next(st);
      if (!token && gap) {
        g.narr.say(`${id.slice(0, 2)}k.gap2`);
        const fb = friend || g.ui.querySelector('[aria-label="Kingdom"]');
        if (fb) { fb.classList.add('pp-nudge'); later(() => fb.classList.remove('pp-nudge'), 2600); }
        return;
      }
      const info = describeNext(puzzle, st, token, hintMap);
      if (!info) return;
      if (rung === 2) {
        if (info.kind === 'world') {
          const b = info.dir === 'L' ? turnL : turnR;
          b.classList.add('pp-nudge'); later(() => b.classList.remove('pp-nudge'), 2600);
          if (info.hidden) { const blk = st.pieces.find((q) => q.type === 'block'); if (blk) ps.emberTo(new ps.THREE.Vector3(blk.x, blk.y + 1, blk.z)); g.narr.say('hint.hidden'); } else g.narr.say('hint.world');
        } else {
          const w = ps.worldOf(info.id); if (w) ps.emberTo(w); ps.cuePiece(info.id, 2600);
          g.narr.say(info.kind === 'lever' ? 'hint.lever' : info.kind === 'raft' ? 'hint.raft' : 'hint.piece');
        }
        return;
      }
      if (first) g.narr.say('hint.show');
      showGhost(token);
    }
    function showGhost(token) {
      const pos = token === 'L' || token === 'R' ? null : ps.screenOf(token, hist.state);
      const el = document.createElement('div'); el.className = 'pp-ghost';
      el.innerHTML = '<svg viewBox="0 0 48 48"><path d="M16 6c0-3 5-3 5 0v16l3-1c3-1 5 1 4 3l7-1c3 0 4 3 2 4l5 1c3 1 3 4 0 5 1 3-1 5-4 5l-1 6H20c-5-5-9-11-9-16 0-3 4-4 5-1z" fill="#FFF4E6" stroke="#5A2A63" stroke-width="2.5" stroke-linejoin="round"/></svg>';
      let tx; let ty;
      if (pos) { tx = pos.x; ty = pos.y; } else { const b = g.buttonRect(token === 'L' ? 'Turn left' : 'Turn right'); tx = b ? b.x : window.innerWidth / 2; ty = b ? b.y : window.innerHeight - 60; }
      el.style.left = `${tx - 16}px`; el.style.top = `${ty + 60}px`;
      g.ui.appendChild(el);
      requestAnimationFrame(() => { el.style.transform = 'translateY(-52px)'; el.style.opacity = '1'; });
      later(() => { el.classList.add('press'); }, 700);
      later(() => { el.remove(); gesture([token]); ladder.hold(2); }, 1100);
      sc.off.push(() => el.remove());
    }

    // ---- walking and finishing
    async function startWalk() {
      if (walking || !ps.whole) return;
      walking = true; P.phase = 'walk'; go.hidden = true; clearTimeout(wholeTimer);
      // the walk is hers alone: the turning, Undo and Hint buttons rest until she arrives
      bl.classList.add('dim'); br.classList.add('dim');
      ps.setPose('audrey', 'idle');
      if (puzzle.kind === 'help') {
        await Promise.race([g.narr.sequence([`${id}.go1`, `${id}.go2`], { gap: 120 }), new Promise((r) => later(r, 4800))]);
        if (sc.dead) return;
      }
      g.narr.hide();
      ps.walk(hist.state, {
        courage: puzzle.kind === 'road' ? null : () => { g.sfx.breath(); const l = puzzle.kind === 'beacon' ? `${id}.go` : null; if (l) g.narr.say(l); },
        onStep: (who, idx) => { if (who === 'audrey' && idx % 1 === 0) g.sfx.step(false); },
        onFollow: () => { if (puzzle.kind === 'help') g.narr.say(`${id}.go3`); },
      }).then(() => { if (!sc.dead) arrive(); });
    }
    async function arrive() {
      P.phase = 'done';
      // the road is walked: the turning buttons are put away and the way on takes their corner, clear of the board
      bl.style.display = 'none'; br.style.display = 'none'; act$.classList.add('done');
      ps.arrive(puzzle.kind);
      if (puzzle.kind === 'beacon') g.sfx.beacon(); else if (puzzle.kind === 'help') g.sfx.gift(); else g.sfx.whole();
      if (!P.replay) {
        g.save.puzzles[id] = 1;
        g.save.resume = { scene: 'puzzle', id, moves: [], ...(comeFrom ? { back: comeFrom } : {}) };
        g.persist();
      }
      const lines = F.puzzleLines(id).done.filter((x) => g.line(x));
      g.narr.sequence(lines, { gap: 300 });
      const nx = F.nextAfterSolved(g.save, id, { replay: P.replay, back: comeFrom });
      next.querySelector('.pp-lab').textContent = nx.label;
      next.setAttribute('aria-label', nx.label);
      later(() => reveal(next), 1500);
      P.next = nx;
    }
    function nextGo() { if (P.phase !== 'done' || !P.next) return; g.go(P.next.go); }

    // ---- entering lines
    P.resize = () => { ps.place(window.innerWidth, window.innerHeight); };
    P.hint = doHint; P.undo = doUndo;
    P.afterIntro = null;
    const intro = F.puzzleLines(id).intro.filter((x) => g.line(x));
    const seq = [];
    if (mend && g.line(`${id}.back`)) seq.push(`${id}.back`);
    if (!replay || true) seq.push(...intro);
    if (friend) later(() => { friend.hidden = false; reveal(friend); }, 600);
    if (gap && !friend) later(() => { const kb = g.ui.querySelector('[aria-label="Kingdom"]'); if (kb) { kb.classList.add('pp-nudge'); later(() => kb.classList.remove('pp-nudge'), 6000); } }, 1200);
    g.narr.sequence(seq, { gap: 200 }).then(async (ok) => {
      if (!ok || sc.dead) return;
      if (gap) { await g.narr.sequence([`${id.slice(0, 2)}k.gap1`, `${id.slice(0, 2)}k.gap2`], { gap: 200 }); }
    });
    if (puzzle.id === 'c5k' && gap) later(() => g.narr.say('c5k.dad'), 9000);
    // she may touch the board once the screen has settled (the shared tap guard ignores new fingers for a moment)
    if (!P.replay) save();
    later(() => { if (P.phase === 'loading') P.phase = 'play'; }, 340);
    if (ps.whole) enterWhole();
    g.fire('puzzle');
  };

  P.exit = () => {
    if (!scope) return;
    scope.dead = true;
    scope.timers.forEach(clearTimeout);
    scope.off.forEach((f) => { try { f(); } catch { /* done */ } });
    scope = null; P.active = false; P.hist = null; P.puzzle = null; P.id = null; P.phase = null;
    if (P.ps) { P.ps.clear(); }
    P.ps = null;
  };
  return P;
}
