// Every screen that is not a puzzle: title, prologue, chapter card, crossing, resting scene, kingdom, free play,
// the grown-ups page, the new-game confirm. Nothing here advances by itself past a quiet moment: buttons do that.
import { button, reveal } from './ui/buttons.js';
import { homeButton, kingdomButton, skipButton, soundButton } from './ui/hud.js';
import { createTitle } from './ui/title.js';
import { CAST } from '../../cast.js';
import { VOICE_CREDIT } from '../../sound.js';
import { chapterOf, helperName, line } from './story.js';
import { puzzleById } from './puzzles.js';
import * as F from './flow.js';
import * as P from './progress.js';
import { portrait } from './scene/facedraw.js';
import { createFreePlay } from './ui/free.js';

// the five beacons in their own colours: the harbour's coral, the terraces' peach, the lake's teal, the tower's plum, the peak's gold
const LAMP = [['#FF9A85', '#C8465A'], ['#FFC9A3', '#E0875B'], ['#6FD0C8', '#1F8F90'], ['#B58BD0', '#5A2A63'], ['#FFE9A8', '#E8A93A']];
const VISIT = { road: 'Road', help: 'Friend', beacon: 'Beacon' };
const VISIT_ICON = { road: 'joins', help: 'help', beacon: 'kingdom' };
const PROLOGUE = [['pro.1', 'pro.2'], ['pro.3', 'pro.4'], ['pro.5'], ['pro.6']];

export function createScreens(g, play) {
  let cleanup = [];
  let free = null;
  let vista = null;
  const S = {};
  const onLeave = (fn) => cleanup.push(fn);
  const reset = () => { cleanup.forEach((f) => { try { f(); } catch { /* done */ } }); cleanup = []; if (vista) { vista.dispose?.(); vista = null; } if (free) { free.destroy(); free = null; } g.overlay = null; g.stageHide?.(); };

  const common = (s, { sound = true, kingdom = false, home = true } = {}) => {
    if (home) s.appendChild(homeButton(g));
    const tr = document.createElement('div'); tr.className = 'pp-topright';
    if (sound) tr.appendChild(soundButton(g));
    if (kingdom && P.hasProgress(g.save)) tr.insertBefore(kingdomButton(g, () => g.go({ scene: 'kingdom', from: g.target })), tr.firstChild);
    s.appendChild(tr);
    return tr;
  };

  async function buildVista(kind, params) {
    const mod = await g.stageFor('vista');
    if (!mod || !g.stage) return null;
    const mine = g.token;
    try {
      const v = mod.createVista(g.stage, kind, { ...params, save: g.save, host: g.screenEl, W: window.innerWidth, H: window.innerHeight, reduced: g.reduced });
      if (mine !== g.token) { v.dispose?.(); return null; }
      vista = v; g.stageShow(); g.ready = true;
      return v;
    } catch (e) { console.warn('vista failed', e?.message); return null; }
  }

  S.enter = (t) => {
    reset();
    switch (t.scene) {
      case 'title': return title();
      case 'confirm': return confirm();
      case 'grownups': return grownups();
      case 'prologue': return prologue(t.panel || 0);
      case 'card': return card(t.chapter || 1);
      case 'crossing': return crossing(t.chapter || 1);
      case 'rest': return rest(t.chapter || 1, t);
      case 'kingdom': return kingdom(t);
      case 'free': return freePlay();
      default: return title();
    }
  };
  S.leave = reset;
  S.resize = () => { vista?.resize?.(window.innerWidth, window.innerHeight); free?.resize?.(); };
  S.destroy = reset;

  // ---- title
  function title() {
    g.sky.set(1, { mode: 'wide' });
    g.sfx.stopBed();
    g.narr.hide();
    g.chapterBed = 0;
    const s = g.screen('title');
    const t = createTitle(g);
    s.appendChild(t.el);
    common(s, { kingdom: true });
    g.later(() => g.sfx.motif(), 2000);
    g.stageFor('puzzle'); // warm the scene chunk
  }

  // ---- confirm (new game): the kingdom beacons going dark, two equal buttons
  function confirm() {
    title();
    g.overlay = 'confirm';
    const s = g.screenEl || document.querySelector('.pp-screen');
    const wrap = document.createElement('div');
    wrap.className = 'pp-modal soft';
    wrap.innerHTML = '<div class="pp-confirm"><div class="pp-lamps" aria-hidden="true"></div><p class="pp-confirm-text"></p><div class="pp-confirm-btns"></div></div>';
    const lamps = wrap.querySelector('.pp-lamps');
    for (let i = 0; i < 5; i += 1) lamps.insertAdjacentHTML('beforeend', `<span class="lamp ${P.beacons(g.save).includes(i + 1) ? 'on' : ''}" style="--i:${i};--c1:${LAMP[i][0]};--c2:${LAMP[i][1]}"><u></u><i></i></span>`);
    const btns = wrap.querySelector('.pp-confirm-btns');
    const keep = button({ icon: 'stay', label: 'Keep my game', kind: 'gold', size: 'big', aria: 'Keep my game', onPress: () => g.go({ scene: 'title' }) });
    const again = button({ icon: 'walkOn', label: 'Start again', kind: 'plum', size: 'big', cls: 'again', aria: 'Start again', onPress: () => {
      // the flames go out one by one, then the game starts over
      const on = [...lamps.querySelectorAll('.lamp.on')];
      on.forEach((l, i) => setTimeout(() => l.classList.remove('on'), 350 * i));
      g.later(() => { g.resetGame(); g.go({ scene: 'title' }); }, 350 * on.length + 450);
    } });
    btns.append(again, keep);
    s.appendChild(wrap);
    wrap.querySelector('.pp-confirm-text').textContent = line('newgame.ask').text;
    g.narr.say('newgame.ask');
    g.narr.hide();
    keep.focus();
  }

  // ---- grown-ups
  function grownups() {
    title();
    g.overlay = 'grownups';
    const s = document.querySelector('.pp-screen');
    const wrap = document.createElement('div');
    wrap.className = 'pp-modal pp-grownups';
    wrap.innerHTML = `<article class="pp-arch" aria-label="A note for grown-ups" data-page="0">
      <h2>For grown-ups</h2>
      <div class="cols">
        <section data-p="0"><h3>What this teaches</h3><p>Planning ahead and putting steps in order. Quarter turns, clockwise and counter-clockwise, left and right. Reading a map and changing the point of view: two things can look joined in a picture. Simple logic: a switch, a bridge, a lift, one switch that moves two things. And that helping others is part of getting somewhere.</p></section>
        <section><div data-p="0"><h3>A question to talk about</h3><p>Which friend did you help first? What did their gift do later?</p></div>
        <div data-p="1"><h3>One thing to do away from the screen</h3><p>Build a small road of books and cushions, then look at it from three sides and from above. Which parts look joined from one place and not from another?</p></div></section>
        <section class="credits" data-p="1"><h3>Credits</h3><p>Game and art made for Audrey. Fonts: Philosopher and Andika (SIL Open Font Licence). Built with three.js.</p><p class="voice"></p></section>
      </div></article>`;
    wrap.querySelector('.voice').textContent = VOICE_CREDIT;
    const arch = wrap.querySelector('.pp-arch');
    const btns = document.createElement('div'); btns.className = 'pp-arch-btns';
    // on a phone on its side the note is two short pages, not a scroll (touch scrolling is off in the game): More and Back turn the page
    const more = button({ icon: 'more', label: 'More', kind: 'plum', size: 'big', cls: 'pp-arch-more', aria: 'More', onPress: () => {
      const next = arch.dataset.page === '0' ? '1' : '0';
      arch.dataset.page = next;
      const lab = next === '1' ? 'Back' : 'More';
      more.querySelector('.pp-lab').textContent = lab; more.setAttribute('aria-label', lab);
    } });
    const close = button({ icon: 'close', label: 'Close', kind: 'gold', size: 'big', aria: 'Close', cls: 'pp-close', onPress: () => g.go({ scene: 'title' }) });
    btns.append(more, close);
    arch.appendChild(btns);
    s.appendChild(wrap);
  }

  // ---- prologue
  function prologue(i) {
    g.sky.set(1, { mode: 'wide' });
    const s = g.screen('prologue');
    g.stageHide();
    common(s, { kingdom: false });
    const panel = Math.min(PROLOGUE.length - 1, i);
    const skip = skipButton(() => finishPrologue());
    const row = document.createElement('div'); row.className = 'pp-skiprow'; row.appendChild(skip); s.appendChild(row);
    const veil = document.createElement('div'); veil.className = 'pp-tapall'; veil.setAttribute('role', 'button'); veil.setAttribute('aria-label', 'Next'); s.appendChild(veil);
    const hint = button({ icon: 'nextChapter', label: 'Next', kind: 'gold', size: 'big', aria: 'Next', onPress: () => advance() });
    hint.hidden = true;
    const act = document.createElement('div'); act.className = 'pp-act'; act.appendChild(hint); s.appendChild(act);
    let ready = false; const mine = g.token;
    buildVista('prologue', { panel });
    g.narr.sequence(PROLOGUE[panel], { gap: 350 }).then((ok) => { if (ok && mine === g.token) { ready = true; reveal(hint); } });
    g.later(() => { ready = true; reveal(hint); }, 9000);
    const advance = () => { if (panel + 1 >= PROLOGUE.length) finishPrologue(); else g.go({ scene: 'prologue', panel: panel + 1 }); };
    veil.addEventListener('pointerdown', () => { if (ready) advance(); });
    function finishPrologue() { g.save.story.prologue = true; g.save.resume = { scene: 'card', chapter: 1 }; g.persist(); g.go({ scene: 'card', chapter: 1 }); }
  }

  // ---- chapter card
  function card(n) {
    const c = chapterOf(n);
    g.chapter = n; g.chapterBed = n;
    g.sky.set(n, { mode: 'wide' });
    g.sfx.bed(n);
    const s = g.screen('card');
    common(s, { kingdom: true });
    g.save.resume = { scene: 'card', chapter: n };
    g.persist();
    const mine = g.token;
    const cardBox = () => s.querySelector('.pp-cardbox');
    buildVista('card', { chapter: n }).then((v) => { if (v && cardBox()) cardBox().hidden = true; });
    const row = document.createElement('div'); row.className = 'pp-skiprow'; row.appendChild(skipButton(() => start())); s.appendChild(row);
    const act = document.createElement('div'); act.className = 'pp-act'; s.appendChild(act);
    const startB = button({ icon: 'go', label: 'Start', kind: 'gold', size: 'big', aria: 'Start', onPress: () => start() });
    startB.hidden = true; act.appendChild(startB);
    const sub = document.createElement('div'); sub.className = 'pp-cardsub'; sub.textContent = line(`${c.card}.sub`).text;
    const ttl = document.createElement('div'); ttl.className = 'pp-cardtitle'; ttl.innerHTML = `<small>Chapter ${n}</small><b>${c.place}</b>`;
    const box = document.createElement('div'); box.className = 'pp-cardbox'; box.append(ttl, sub); s.appendChild(box);
    g.narr.say(`${c.card}.card`);
    g.sfx.motif(0.8);
    g.later(() => { if (mine === g.token) reveal(startB); }, 1200);
    const veil = document.createElement('div'); veil.className = 'pp-tapall'; s.insertBefore(veil, s.firstChild);
    veil.addEventListener('pointerdown', () => { if (!startB.hidden) start(); });
    function start() { if (mine !== g.token) return; g.go(chapterEntry(n)); }
  }
  const chapterEntry = (n) => {
    const c = chapterOf(n); const [a, b, h, k] = c.puzzles; const sv = g.save;
    if (!P.isSolved(sv, a)) return { scene: 'puzzle', id: a };
    if (!P.isSolved(sv, b)) return { scene: 'puzzle', id: b };
    if (!P.isSolved(sv, k)) { if (!sv.crossing[n] && !P.isSolved(sv, h)) return { scene: 'crossing', chapter: n }; return { scene: 'puzzle', id: P.isSolved(sv, h) || sv.crossing[n] === 'walkon' ? k : (sv.crossing[n] === 'help' ? h : k) }; }
    return { scene: 'rest', chapter: n };
  };
  S.chapterEntry = chapterEntry;

  // ---- crossing: the child in trouble, two equal buttons
  function crossing(n) {
    const c = chapterOf(n);
    g.chapter = n; g.chapterBed = n;
    g.sky.set(n, { mode: 'wide' });
    g.sfx.bed(n);
    const s = g.screen('crossing');
    common(s, { kingdom: true });
    g.save.resume = { scene: 'crossing', chapter: n };
    g.persist();
    const person = CAST[c.helper];
    buildVista('crossing', { chapter: n });
    const act = document.createElement('div'); act.className = 'pp-act pp-choice'; s.appendChild(act);
    const help = button({ icon: 'help', label: `Help ${person.name}`, kind: 'plum', size: 'big', aria: `Help ${person.name}`, portrait: '<span></span>', onPress: () => { g.save.crossing[n] = 'help'; g.persist(); g.go(F.afterCrossing(n, 'help')); } });
    const walk = button({ icon: 'walkOn', label: 'Walk on', kind: 'plum', size: 'big', aria: 'Walk on', onPress: () => { g.save.crossing[n] = 'walkon'; g.persist(); act.querySelectorAll('.pp-btn').forEach((b) => { b.style.pointerEvents = 'none'; }); const go = () => { if (mine === g.token) g.go(F.afterCrossing(n, 'walkon')); }; g.narr.sequence([`${c.cross}.wait`, 'walkon'], { gap: 150 }).then(go); g.later(go, 7000); } });
    act.append(help, walk); act.hidden = true;
    try { help.querySelector('.pp-portrait').replaceChildren(portrait(c.helper, person.hair, 96)); } catch { /* the name is enough */ }
    const mine = g.token;
    // a child who already knows what she wants does not wait for the whole story: the choices appear after the first line
    const showChoices = () => { if (mine === g.token && act.hidden) { act.hidden = false; reveal(help); reveal(walk); } };
    g.narr.sequence([`${c.cross}.meet1`, `${c.cross}.meet2`, `${c.cross}.meet3`].filter((x) => line(x)), { gap: 250 }).then(showChoices);
    g.later(showChoices, 1700);
  }

  // ---- resting scene and the kingdom view
  function rest(n, t) {
    const c = chapterOf(n);
    g.chapter = n; g.chapterBed = n;
    g.sky.set(n, { mode: 'wide' });
    g.sfx.bed(n);
    const s = g.screen('rest');
    common(s, { kingdom: false });
    g.save.resume = { scene: 'rest', chapter: n };
    g.persist();
    let offerPause = false;
    if (t.lit) offerPause = g.sitting.rested() && n >= 3;
    let placeChipR = null; let rv = null;
    buildVista('rest', { chapter: n, lit: true, onPick: (pick) => placeChipR?.(pick) }).then((v) => { rv = v; });
    placeChipR = chipUI(s);
    const row = document.createElement('div'); row.className = 'pp-restrow'; s.appendChild(row);
    const fill = (pause) => {
      row.replaceChildren();
      if (pause) {
        row.append(
          button({ icon: 'rest', label: 'Rest here', kind: 'plum', size: 'big', aria: 'Rest here', onPress: () => g.go({ scene: 'title' }) }),
          button({ icon: 'go', label: 'Keep going', kind: 'plum', size: 'big', aria: 'Keep going', onPress: () => { fill(false); g.narr.say(`${c.rest}`); } }),
        );
      } else {
        for (const b of F.restButtons(n)) {
          const ic = { stay: 'stay', next: 'nextChapter', visit: 'kingdom', free: 'free' }[b.id];
          row.appendChild(button({ icon: ic, label: b.label, kind: 'plum', size: 'big', aria: b.label, onPress: () => restAct(b.id, n) }));
        }
      }
      for (const b of row.children) reveal(b);
    };
    fill(offerPause);
    if (offerPause) g.narr.say('pause.1'); else g.narr.say(c.rest);
    if (n === 5 && t.lit && !g.save.story.finale) { g.save.story.finale = true; g.persist(); g.later(() => g.narr.sequence(['fin.1', 'fin.2', 'fin.3', c.rest], { gap: 500 }), 1500); }
  }
  function restAct(id, n) {
    if (id === 'stay') stay(n);
    else if (id === 'next') g.go(F.restNext(n));
    else if (id === 'visit') g.go({ scene: 'kingdom', from: { scene: 'rest', chapter: n } });
    else g.go({ scene: 'free' });
  }

  function stay(n) {
    const s = g.screenEl;
    g.narr.hide();
    if (!s.querySelector('.pp-turnl')) {
      const bl = document.createElement('div'); bl.className = 'pp-bl pp-turnl'; bl.appendChild(button({ icon: 'turnLeft', label: 'Turn left', short: 'Left', kind: 'plum', size: 'sq84', repeat: true, onPress: () => vista?.turn(-1) }));
      const br = document.createElement('div'); br.className = 'pp-br'; br.appendChild(button({ icon: 'turnRight', label: 'Turn right', short: 'Right', kind: 'plum', size: 'sq84', repeat: true, onPress: () => vista?.turn(1) }));
      s.append(bl, br);
    }
    // the three choices step aside while she looks; a small pill brings them back
    const row = s.querySelector('.pp-restrow');
    if (row && !s.querySelector('.pp-choosepill')) {
      row.classList.add('away');
      const pill = document.createElement('div'); pill.className = 'pp-restrow pp-choosepill';
      pill.appendChild(button({ icon: 'go', label: 'Choose', kind: 'plum', size: 'wide', aria: 'Choose', onPress: () => { pill.remove(); row.classList.remove('away'); g.narr.hide(); } }));
      s.appendChild(pill); reveal(pill.firstChild);
    }
    g.narr.say('kingdom.open');
  }

  function kingdom(t) {
    const from = t.from || { scene: 'title' };
    const n = from.chapter || g.chapter || 1;
    g.sky.set(n, { mode: 'wide' });
    const s = g.screen('kingdom');
    common(s, { kingdom: false });
    const close = button({ icon: 'close', label: 'Close', kind: 'gold', size: 'sq72', aria: 'Close', cls: 'pp-closek', onPress: () => g.go(from.scene === 'puzzle' ? { scene: 'puzzle', id: from.id } : from.scene === 'rest' ? { scene: 'rest', chapter: from.chapter } : { scene: 'title' }) });
    s.appendChild(close);
    let kv = null;
    buildVista('kingdom', { chapter: n, onPick: (pick) => placeChip(pick) }).then((v) => { kv = v; });
    g.narr.say('kingdom.open');
    const bl = document.createElement('div'); bl.className = 'pp-bl'; bl.appendChild(button({ icon: 'turnLeft', label: 'Turn left', short: 'Left', kind: 'plum', size: 'sq84', repeat: true, onPress: () => kv?.turn(-1) }));
    const br = document.createElement('div'); br.className = 'pp-br'; br.appendChild(button({ icon: 'turnRight', label: 'Turn right', short: 'Right', kind: 'plum', size: 'sq84', repeat: true, onPress: () => kv?.turn(1) }));
    s.append(bl, br);
    const placeChip = chipUI(s);
    S.placeChip = placeChip;
  }


  /** The plum chip that names a place on the model and offers Visit and Go here. */
  function chipUI(s) {
    const chip = document.createElement('div'); chip.className = 'pp-chip'; chip.hidden = true; s.appendChild(chip);
    return function placeChip(pick) {
      g.narr.hide();
      chip.hidden = false; chip.replaceChildren();
      const c = chapterOf(pick.chapter);
      const name = document.createElement('div'); name.className = 'name'; name.textContent = c.place;
      chip.appendChild(name);
      const btns = document.createElement('div'); btns.className = 'btns';
      if (P.openChapter(g.save, c.n)) {
        const solved = c.puzzles.filter((id) => P.isSolved(g.save, id));
        btns.appendChild(button({ icon: 'go', label: 'Go here', kind: 'gold', size: 'wide', aria: 'Go here', onPress: () => g.go(chapterEntry(c.n)) }));
        if (solved.length) { const vis = document.createElement('div'); vis.className = 'visit'; const seen = {}; for (const id of solved) { const k0 = puzzleById(id)?.kind; seen[k0] = (seen[k0] || 0) + 1; const same = solved.filter((x) => puzzleById(x)?.kind === k0).length; const nm = `${VISIT[k0] || 'Visit'}${same > 1 ? ` ${seen[k0]}` : ''}`; vis.appendChild(button({ icon: VISIT_ICON[puzzleById(id)?.kind] || 'walk', label: nm, kind: 'plum', size: 'sq72', aria: `Visit ${nm}`, onPress: () => g.go({ scene: 'puzzle', id, replay: true }) })); } btns.appendChild(vis); }
      } else { const t2 = document.createElement('div'); t2.className = 'quiet'; t2.textContent = 'Not yet.'; btns.appendChild(t2); }
      chip.appendChild(btns);
      if (g.save.crossing[c.n] && !P.isSolved(g.save, c.help)) { btns.appendChild(button({ icon: 'help', label: `Help ${helperName(c.n)}`, kind: 'coral', size: 'wide', aria: `Help ${helperName(c.n)}`, onPress: () => g.go({ scene: 'puzzle', id: c.help }) })); const w = document.createElement('div'); w.className = 'quiet'; w.setAttribute('role', 'status'); w.textContent = line('kingdom.waiting').text; chip.insertBefore(w, btns); }
    };
  }

  function freePlay() {
    g.sky.set(1, { mode: 'wide' });
    g.sfx.stopBed();
    const s = g.screen('free');
    common(s, { kingdom: false });
    free = createFreePlay(g, s);
  }
  return S;
}
