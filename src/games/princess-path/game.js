// Princess Path. mount(root, { audio, onHome }) builds the layers (sky, WebGL stage, front mist, UI), owns the scene
// router, the save, the voice and sound, and the window.__sparkleTest hook; destroy() lets everything go.
import './game.css';
import { createVoice } from '../../sound.js';
import { hushPointers } from '../../press.js';
import * as P from './progress.js';
import * as F from './flow.js';
import { createSky } from './scene/sky.js';
import { createSfx } from './sound/sfx.js';
import { createNarration } from './ui/narration.js';
import { button } from './ui/buttons.js';
import { createPlay } from './play.js';
import { createScreens } from './screens.js';
import { puzzleById } from './puzzles.js';
import { line } from './story.js';
import { createHintMap } from './hints.js';
import { shapeOf, NO_SAFE } from './shape.js';

export function mount(root, { audio, onHome = () => {} } = {}) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  root.innerHTML = '';
  const pp = document.createElement('section');
  pp.className = 'pp';
  pp.dataset.game = 'princess-path';
  pp.setAttribute('aria-label', 'Princess Path');
  root.appendChild(pp);
  const ui = document.createElement('div');
  ui.className = 'pp-ui';
  pp.appendChild(ui);
  // the shape of the window (wide, tall, phone, phone on its side) decides the layout; the safe-area insets are measured once per resize
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  pp.appendChild(probe);
  let safe = NO_SAFE;
  const measure = () => {
    const W = pp.clientWidth || window.innerWidth; const H = pp.clientHeight || window.innerHeight;
    const cs = getComputedStyle(probe);
    safe = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    pp.dataset.shape = shapeOf(W, H);
    return { W, H };
  };
  measure();

  const store = P.createStore();
  const save = store.load();
  const sitting = F.createSitting();
  const sky = createSky(pp, { reduced });
  let alive = true;
  let stageMod = null; let stage = null; let ps = null; let stagePromise = null; let glFailed = false;
  let timers = [];
  let saveTimer = null;

  const g = {
    root, pp, ui, audio, onHome, save, store, sitting, sky, reduced, token: 0, ready: false, scene: 'title', chapter: 1,
    get stage() { return stage; }, line, buttonRect: null,
    get safe() { return safe; }, size: () => ({ W: pp.clientWidth || window.innerWidth, H: pp.clientHeight || window.innerHeight }),
  };
  const getMode = () => g.save.settings.sound;
  g.voice = createVoice({ audio, game: 'princess-path' });
  g.sfx = createSfx(audio, { getMode });
  g.narr = createNarration(ui, { voice: g.voice, getMode, onSpeaking: (who) => { g.ps()?.setSpeaking?.('audrey', who === 'audrey'); } });
  g.applySound = () => { if (getMode() === 'silent') { g.sfx.stopBed(); } else if (g.chapterBed) g.sfx.bed(g.chapterBed); };
  g.later = (fn, ms) => { const t = setTimeout(() => { if (alive) fn(); }, ms); timers.push(t); return t; };
  g.ps = () => ps;
  g.fire = (ev) => {
    if (ev === 'lost') {
      if (pp.querySelector('.pp-wake')) return;
      const wrap = document.createElement('div'); wrap.className = 'pp-wake pp-modal';
      wrap.appendChild(button({ icon: 'go', label: 'Wake', kind: 'gold', size: 'big', aria: 'Wake', onPress: () => { g.flush(); window.location.reload(); } }));
      ui.appendChild(wrap);
    } else if (ev === 'restored') pp.querySelector('.pp-wake')?.remove();
  };

  // ---- saving
  g.persist = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => store.write(g.save), 150); };
  g.flush = () => { clearTimeout(saveTimer); store.write(g.save); };
  const onHide = () => { if (document.hidden) g.flush(); };
  window.addEventListener('pagehide', g.flush);
  document.addEventListener('visibilitychange', onHide);

  // ---- the WebGL chunk is loaded on demand, once
  g.stageFor = (kind) => {
    if (glFailed) return Promise.resolve(null);
    if (!stagePromise) {
      stagePromise = import('./scene/index.js').then((m) => {
        stageMod = m;
        stage = m.createStage(pp, { reduced, onLost: () => g.fire('lost'), onRestored: () => g.fire('restored') });
        pp.insertBefore(stage.canvas, pp.querySelector('.pp-front'));
        stage.resize(window.innerWidth, window.innerHeight);
        ps = m.createPuzzleScene(stage, { reduced });
        g.mod = m;
        if (import.meta.env.DEV) { window.__stage = stage; window.__ps = ps; }
        return ps;
      }).catch((e) => { glFailed = true; console.warn('WebGL scene failed', e?.message); g.ready = true; return null; });
    }
    return stagePromise.then((p) => (kind === 'puzzle' ? p : stageMod));
  };
  g.stageShow = () => { stage?.canvas.classList.add('ready'); };
  g.stageHide = () => { stage?.canvas.classList.remove('ready'); };

  // ---- screens
  let screenEl = null;
  g.screen = (name) => {
    if (screenEl) screenEl.remove();
    screenEl = document.createElement('div');
    screenEl.className = `pp-screen pp-s-${name}`;
    ui.appendChild(screenEl);
    screenEl.setAttribute('data-screen', name);
    g.screenEl = screenEl;
    g.scene = name;
    pp.dataset.scene = name;
    return screenEl;
  };

  const play = createPlay(g);
  const screens = createScreens(g, play);
  g.play = play;
  g.screens = screens;

  // scene to scene: an iris through the lantern (a plum dip when motion is reduced)
  let irisBusy = false;
  function iris(swap) {
    const el = document.createElement('div');
    el.className = 'pp-iris';
    pp.appendChild(el);
    const W = window.innerWidth; const H = window.innerHeight;
    let cx = W * 0.3; let cy = H * 0.62;
    try { const a = ps?.figures?.get('audrey'); if (a && g.scene === 'puzzle' && a.glass) { const w = new stage.THREE.Vector3(); a.glass.getWorldPosition(w); const q = stage.project(w); if (Number.isFinite(q.x)) { cx = q.x; cy = q.y; } } } catch { /* the default centre is fine */ }
    const far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 20;
    const paint = (r) => { el.style.background = `radial-gradient(circle at ${cx}px ${cy}px, transparent ${Math.max(0, r)}px, #2A1631 ${Math.max(0, r) + 2}px)`; };
    if (reduced) { el.style.cssText = 'background:#2A1631;opacity:0;transition:opacity 0.1s'; requestAnimationFrame(() => { el.style.opacity = '1'; }); setTimeout(() => { swap(); el.style.opacity = '0'; setTimeout(() => el.remove(), 150); }, 110); return; }
    const t0 = performance.now(); const close = 280; const open = 480;
    const step = (now) => {
      const t = now - t0;
      if (t < close) { paint(far * (1 - easeIO(t / close))); requestAnimationFrame(step); return; }
      if (!step.swapped) { step.swapped = true; paint(0); swap(); step.t1 = now; }
      const u = (now - step.t1) / open;
      if (u < 1) { paint(far * easeIO(u)); requestAnimationFrame(step); } else el.remove();
    };
    requestAnimationFrame(step);
  }
  const easeIO = (x) => (x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2);

  g.go = (target) => {
    if (!alive || irisBusy) return;
    if (!g.ready || !target || target.scene === 'title' && g.scene === 'title' || g.noIris) { go0(target); return; }
    irisBusy = true;
    iris(() => { irisBusy = false; go0(target); });
  };
  const go0 = (target) => {
    if (!alive) return;
    g.token += 1;
    g.narr.cancel();
    g.later = (fn, ms) => { const t = setTimeout(() => { if (alive) fn(); }, ms); timers.push(t); return t; };
    play.exit();
    screens.leave();
    hushPointers(300);
    ui.querySelectorAll('.pp-ghost').forEach((e) => e.remove());
    document.querySelectorAll('.pp-stage-hit').forEach((e) => e.remove());
    const t = target || { scene: 'title' };
    g.target = t;
    switch (t.scene) {
      case 'puzzle': g.chapter = puzzleById(t.id)?.chapter || g.chapter; play.enter(t.id, { replay: t.replay, mend: t.mend, back: t.back }); break;
      default: screens.enter(t); break;
    }
  };

  g.noIris = true; // the first scene appears at once
  g.continueGame = () => { const t = F.resumeTarget(g.save); g.go(t.scene === 'title' ? { scene: 'card', chapter: 1 } : t); };
  g.begin = () => { g.go(F.begin(g.save)); };
  g.askNewGame = () => g.go({ scene: 'confirm' });
  g.resetGame = () => { const n = P.newGame(g.save); Object.assign(g.save, n); g.flush(); };

  // ---- the hook for play scripts: reads only
  const test = {
    version: 2,
    saveKey: P.STORAGE_KEY,
    state() {
      const h = play.hist;
      const pieces = h ? h.state.pieces.map((p) => ({ id: p.id, type: p.type, rot: p.rot || 0, on: Boolean(p.on), down: Boolean(p.down), up: Boolean(p.up), at: p.at || 0, slots: p.slots ? p.slots.length : undefined })) : [];
      let next = null;
      if (h && play.puzzle) { try { if (!g.hintMap || g.hintMap.id !== play.id) g.hintMap = { id: play.id, map: createHintMap(play.puzzle, P.gifts(g.save)) }; next = g.hintMap.map.next(h.state); } catch { next = null; } }
      const s = g.scene === 'puzzle' && g.target?.scene !== 'puzzle' ? 'puzzle' : g.scene;
      return {
        screen: g.overlay || s, ready: g.ready, chapter: g.chapter, puzzle: play.id, phase: play.phase, yaw: h ? h.state.yaw : 0,
        mem: stage ? { ...stage.renderer.info.memory, programs: stage.renderer.info.programs?.length ?? 0 } : null,
        solved: P.solvedIds(g.save), hasProgress: P.hasProgress(g.save), hasSave: P.hasProgress(g.save), pieces, solution: play.puzzle ? [...play.puzzle.solution] : [], moves: h ? h.moves.map((m) => [...m]) : [], next,
      };
    },
    screenOf(token) { if (token === 'L' || token === 'R') return test.button(token === 'L' ? 'Turn left' : 'Turn right'); const q = play.ps?.screenOf(token, play.hist?.state); return q ? { x: q.x, y: q.y } : null; },
    button(label) { return g.buttonRect(label); },
    peek() { try { return P.parse(localStorage.getItem(P.STORAGE_KEY)); } catch { return null; } },
  };
  g.buttonRect = (label) => {
    const want = label.toLowerCase();
    for (const b of pp.querySelectorAll('.pp-btn')) {
      const a = (b.getAttribute('aria-label') || '').toLowerCase();
      if (!a.startsWith(want)) continue;
      const r = b.getBoundingClientRect();
      const st = getComputedStyle(b);
      if (!r.width || st.visibility === 'hidden' || b.hidden || b.closest('[hidden]')) continue;
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    }
    return null;
  };
  window.__sparkleTest = test;

  // ---- resize
  const onResize = () => {
    measure();
    if (stage) stage.resize(window.innerWidth, window.innerHeight);
    play.resize?.();
    screens.resize?.();
    g.fixAudrey?.();
  };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => onResize()) : null;
  ro?.observe(pp);

  // ---- boot: the title paints from the first frame; the scene chunk loads behind it
  const fonts = Promise.all([document.fonts?.load('700 120px Philosopher'), document.fonts?.load('400 26px Andika'), document.fonts?.load('700 20px Andika')]).catch(() => {});
  sky.set(1, { mode: 'wide', fast: true });
  go0({ scene: 'title' });
  g.noIris = false;
  fonts.then(() => { g.ready = true; });
  setTimeout(() => g.stageFor('puzzle').then(() => { g.ready = true; }), 300);

  return {
    destroy() {
      alive = false;
      timers.forEach(clearTimeout);
      play.exit();
      screens.destroy?.();
      g.narr.destroy();
      g.voice.destroy();
      g.sfx.stopBed();
      g.flush();
      window.removeEventListener('pagehide', g.flush);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      ro?.disconnect();
      if (window.__sparkleTest === test) delete window.__sparkleTest;
      stage?.dispose();
      sky.dispose();
      root.innerHTML = '';
    },
  };
}
