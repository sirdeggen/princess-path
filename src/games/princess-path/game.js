import { bindPress } from '../../press.js';
import { createVoice } from '../../sound.js';
import {
  CROWN,
  GIFT,
  HINT,
  HOME,
  MARK,
  NEXT,
  STAR,
  worldIcon,
} from './art.js';
import './game.css';
import * as soundscape from './soundscape.js';
import { generateLevel, surpriseTries } from './gen.js';
import {
  levels,
  levelsIn,
  worldOf,
  worlds,
} from './levels.js';
import {
  applyMove,
  createHintMap,
  createState,
  hintTarget,
  reach,
  routes,
  slideTo,
  tappable,
  turnsWith,
} from './path.js';
import {
  parseProgress,
  recordWin,
  worldDone,
  writeProgress,
} from './progress.js';
import { css, themeFor } from './themes.js';

const STORAGE_KEY = 'sparkle-games:princess-path';
const NUDGE_AFTER = 20000;

const PLACE = {
  meadow: 'A meadow made of wood.',
  garden: 'The garden path.',
  lake: 'Across the little water.',
  stars: 'A quiet night path.',
};
const WHOLE = {
  meadow: 'The meadow path is whole.',
  garden: 'The garden is whole.',
  lake: 'The lake path is whole.',
  stars: 'Every night path is walked.',
};
const SURPRISE_AFTER = 14;

function cssTheme(id) {
  const theme = themeFor(id);
  return {
    decor: theme.decor,
    island: css(theme.island),
    cliff: css(theme.cliff),
    tower: css(theme.tower),
    roof: css(theme.roof),
    flag: css(theme.flag),
    water: css(theme.water || 0xc9e4ff),
  };
}

function kindsIn(list) {
  return [...new Set(list.map((level) => level.goalKind))];
}

export function mount(root, { audio, onHome }) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.innerHTML = `
    <section class="screen pp" data-game="princess-path" data-theme="meadow" aria-label="Princess Path">
      <div class="pp-view" aria-hidden="true"></div>
      <div class="pp-edges" aria-hidden="true"></div>
      <div class="pp-loader" aria-hidden="true">${MARK}</div>
      <button class="home-btn" type="button" aria-label="Home">${HOME}</button>
      <button class="pp-levels" type="button" aria-label="Levels">
        ${STAR}
        <span class="pp-level-num">1</span>
        <span class="pp-level-gift" hidden>${GIFT}</span>
      </button>
      <button class="pp-hint" type="button" aria-label="Hint">${HINT}</button>
      <div class="pp-picker" hidden>
        <div class="pp-panel">
          <div class="pp-worlds"></div>
          <div class="pp-stars"></div>
        </div>
      </div>
      <div class="pp-yay" hidden>
        <div class="pp-yay-top">
          <div class="pp-trophy" hidden></div>
        </div>
        <button class="again pp-next" type="button" aria-label="Next">${NEXT}</button>
      </div>
      <div class="pp-wake" hidden>
        <button type="button" aria-label="Wake">${MARK}</button>
      </div>
    </section>
  `;

  const screen = root.querySelector('.screen');
  let canvas = screen.querySelector('.pp-view');
  const voice = createVoice({ audio, game: 'princess-path' });
  voice.prepare([
    ...Object.values(PLACE),
    ...Object.values(WHOLE),
    'The road is open.',
    'This piece.',
    'A new little island.',
  ], { who: 'mommy' });
  let saidPlace = '';
  let greets = 0;
  const edges = screen.querySelector('.pp-edges');
  const loader = screen.querySelector('.pp-loader');
  const homeBtn = screen.querySelector('.home-btn');
  const levelsBtn = screen.querySelector('.pp-levels');
  const levelNum = screen.querySelector('.pp-level-num');
  const levelGift = screen.querySelector('.pp-level-gift');
  const hintBtn = screen.querySelector('.pp-hint');
  const picker = screen.querySelector('.pp-picker');
  const worldRow = screen.querySelector('.pp-worlds');
  const stars = screen.querySelector('.pp-stars');
  const yay = screen.querySelector('.pp-yay');
  const trophy = screen.querySelector('.pp-trophy');
  const nextBtn = screen.querySelector('.pp-next');
  const wake = screen.querySelector('.pp-wake');
  const wakeBtn = wake.querySelector('button');

  let progress = readSaved();
  const pointers = new Map();
  const timers = new Set();
  const party = new Set();
  let alive = true;
  let world = null;
  let level = levels[0];
  let state = createState(level);
  let themeId = 'meadow';
  let surprise = false;
  let surprises = 0;
  let reached = new Set();
  let phase = 'play';
  let orbitId = null;
  let nudgeTimer = 0;
  let pickerWorld = 0;
  let hints = null;
  let hintTimer = 0;
  let spare = null;
  let spareTimer = 0;

  function readSaved() {
    try {
      return parseProgress(localStorage.getItem(STORAGE_KEY), levels);
    } catch {
      return parseProgress(null, levels);
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, writeProgress(progress));
    } catch {
      // Private mode can block storage. The island still plays for this visit.
    }
  }

  function wait(ms, fn, set = timers) {
    const id = setTimeout(() => {
      set.delete(id);
      if (alive) fn();
    }, ms);
    set.add(id);
  }

  /** Finale fanfares and the trophy belong to one island; a new island stops them. */
  function clearParty() {
    for (const id of party) clearTimeout(id);
    party.clear();
  }

  /** Work out every hint for this island a little at a time, while nobody is waiting on it. */
  function growHints() {
    clearTimeout(hintTimer);
    const map = hints;
    const tick = () => {
      hintTimer = 0;
      if (!alive || map !== hints || map.grow(40)) return;
      hintTimer = setTimeout(tick, 16);
    };
    hintTimer = setTimeout(tick, 400);
  }

  function press(el, fn) {
    bindPress(el, (event) => {
      audio.unlockFromGesture();
      fn(event);
    });
  }

  function clearNudge() {
    clearTimeout(nudgeTimer);
    nudgeTimer = 0;
    hintBtn.classList.remove('is-nudge');
  }

  /** After a quiet while the sparkle button waves. Any tap calms it again. */
  function armNudge() {
    clearNudge();
    if (phase === 'play') nudgeTimer = setTimeout(nudge, NUDGE_AFTER);
  }

  function nudge() {
    nudgeTimer = 0;
    if (!alive || phase !== 'play') return;
    if (picker.hidden) {
      hintBtn.classList.remove('is-nudge');
      void hintBtn.offsetWidth;
      hintBtn.classList.add('is-nudge');
    }
    nudgeTimer = setTimeout(nudge, NUDGE_AFTER);
  }

  function begin(next, nextTheme) {
    clearParty();
    level = next;
    state = createState(level);
    hints = createHintMap(level);
    growHints();
    themeId = nextTheme;
    phase = 'play';
    yay.hidden = true;
    picker.hidden = true;
    trophy.hidden = true;
    hintBtn.hidden = false;
    screen.dataset.theme = themeId;
    screen.dataset.level = String(level.id);
    screen.classList.toggle('is-surprise', surprise);
    const home = worldOf(level.id);
    levelNum.hidden = surprise;
    levelGift.hidden = !surprise;
    levelNum.textContent = home ? String(level.id - home.first + 1) : '';
    nextBtn.setAttribute('aria-label', !surprise && level.id === levels.length ? 'Levels' : 'Next');
    reached = reach(state, level);
    if (world) {
      world.load(level, state, themeId);
      world.glow(reached, null, true);
      world.hint(null);
    }
    armNudge();
  }

  function showLevel(id) {
    const next = levels.find((item) => item.id === id) || levels[0];
    surprise = false;
    begin(next, worldOf(next.id)?.id || 'meadow');
  }

  function surpriseDifficulty() {
    const doneWorlds = worlds.filter((item) => worldDone(progress, item)).length;
    return Math.min(4, 1 + doneWorlds + Math.floor(surprises / 4));
  }

  /** Build the next Surprise Island one try at a time, so pressing the gift or Next never stalls. */
  function prepareSurprise() {
    if (spare || spareTimer) return;
    const seed = Math.floor(Math.random() * 1e9);
    const tries = surpriseTries(seed, surpriseDifficulty());
    const tick = () => {
      spareTimer = 0;
      if (!alive) return;
      const { value, done } = tries.next();
      if (value) spare = { level: value, seed };
      else if (!done) spareTimer = setTimeout(tick, 16);
    };
    spareTimer = setTimeout(tick, 300);
  }

  function startSurprise(seed) {
    let made = null;
    let pickSeed = seed;
    if (!Number.isFinite(seed) && spare) {
      ({ level: made, seed: pickSeed } = spare);
    }
    spare = null;
    clearTimeout(spareTimer);
    spareTimer = 0;
    if (!made) {
      pickSeed = Number.isFinite(seed) ? seed : Math.floor(Math.random() * 1e9);
      made = generateLevel(pickSeed, surpriseDifficulty()) || generateLevel(1, 1);
    }
    surprise = true;
    surprises += 1;
    begin(made, worlds[Math.abs(pickSeed) % worlds.length].id);
    saidPlace = themeId;
    voice.speak('A new little island.', { who: 'mommy' });
    prepareSurprise();
  }

  function renderPicker() {
    worldRow.replaceChildren();
    worlds.forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pp-world';
      button.dataset.world = item.id;
      button.setAttribute('aria-label', `World ${index + 1}`);
      const open = item.first <= progress.unlocked;
      const complete = worldDone(progress, item);
      if (index === pickerWorld) button.classList.add('is-on');
      if (!open) {
        button.classList.add('is-locked');
        button.setAttribute('aria-disabled', 'true');
      }
      button.innerHTML = `${worldIcon(cssTheme(item.id))}${complete ? `<span class="pp-badge">${CROWN}</span>` : ''}`;
      if (open) {
        press(button, () => {
          pickerWorld = index;
          renderPicker();
        });
      }
      worldRow.appendChild(button);
    });

    const gift = document.createElement('button');
    gift.type = 'button';
    gift.className = 'pp-world pp-gift';
    gift.setAttribute('aria-label', 'Surprise');
    gift.innerHTML = GIFT;
    const giftOpen = progress.done.has(SURPRISE_AFTER);
    if (!giftOpen) {
      gift.classList.add('is-locked');
      gift.setAttribute('aria-disabled', 'true');
    } else {
      press(gift, () => startSurprise());
    }
    worldRow.appendChild(gift);

    const shown = worlds[pickerWorld];
    const list = levelsIn(shown);
    stars.replaceChildren();
    stars.style.setProperty('--cols', String(Math.ceil(list.length / 2)));
    stars.dataset.world = shown.id;
    list.forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pp-star';
      button.dataset.level = String(item.id);
      button.setAttribute('aria-label', String(index + 1));
      if (progress.done.has(item.id)) button.classList.add('is-done');
      if (!surprise && item.id === level.id) button.classList.add('is-now');
      if (item.id > progress.unlocked) {
        button.classList.add('is-locked');
        button.setAttribute('aria-disabled', 'true');
      }
      button.innerHTML = `${STAR}<span class="pp-star-num">${index + 1}</span>`;
      if (item.id <= progress.unlocked) press(button, () => showLevel(item.id));
      stars.appendChild(button);
    });
  }

  function openPicker() {
    const home = worldOf(surprise ? progress.unlocked : level.id);
    pickerWorld = Math.max(0, worlds.indexOf(home));
    renderPicker();
    picker.hidden = false;
    yay.hidden = true;
    if (progress.done.has(SURPRISE_AFTER)) prepareSurprise();
  }

  function closePicker() {
    picker.hidden = true;
    if (phase === 'won') yay.hidden = false;
  }

  function togglePicker() {
    if (picker.hidden) openPicker();
    else closePicker();
  }

  function showTrophy(home) {
    const count = home.last - home.first + 1;
    const bits = Array.from({ length: count }, (_, index) => (
      `<span class="pp-mini" style="--i:${index}">${STAR}</span>`
    )).join('');
    trophy.innerHTML = `<span class="pp-cup">${CROWN}</span><span class="pp-row">${bits}</span>`;
    trophy.classList.remove('is-leaving');
    trophy.hidden = false;
    const bottom = yay.hidden ? 0 : trophy.offsetTop + trophy.offsetHeight;
    if (bottom > 0) world?.keepBelow(bottom + 10);
    wait(3200, () => trophy.classList.add('is-leaving'), party);
    wait(3800, () => {
      trophy.hidden = true;
    }, party);
  }

  function arrive() {
    if (!alive || phase !== 'walk') return;
    phase = 'won';
    clearNudge();
    hintBtn.hidden = true;
    const homeNow = surprise ? null : worldOf(level.id);
    const finale = Boolean(homeNow && level.id === homeNow.last);
    soundscape.arrive(audio, { high: finale });
    if (finale) voice.speak(WHOLE[homeNow.id] || WHOLE.meadow, { who: 'mommy' });
    world?.happy();
    if (picker.hidden) yay.hidden = false;
    if (!surprise) {
      progress = recordWin(progress, level.id, levels);
      save();
      const home = worldOf(level.id);
      if (home && level.id === home.last) {
        const finale = level.id === levels.length;
        world?.parade(kindsIn(finale ? levels : levelsIn(home)));
        showTrophy(home);
      }
    }
  }

  function sayPlace() {
    if (saidPlace === themeId) return;
    saidPlace = themeId;
    voice.speak(surprise ? 'A new little island.' : (PLACE[themeId] || PLACE.meadow), { who: 'mommy' });
  }

  function turnSound(piece, grew, twins) {
    if (piece.type === 'lever') soundscape.bridge(audio);
    else if (piece.type === 'slider') soundscape.slide(audio);
    else soundscape.turn(audio, { twins });
    if (grew) soundscape.grew(audio, grew);
  }

  function turn(id, slot) {
    if (phase !== 'play' || !world) return;
    const piece = state.pieces.find((item) => item.id === id);
    if (!tappable(piece)) return;
    const moving = turnsWith(state, id);
    const next = slot == null ? applyMove(state, id) : slideTo(state, id, slot);
    if (next === state) return;
    state = next;
    world.sync(state);
    world.hint(null);
    if (moving.length > 1) world.flashTwins(moving);
    const walks = routes(state, level);
    const nextReach = reach(state, level);
    let grew = 0;
    for (const key of nextReach) if (!reached.has(key)) grew += 1;
    reached = nextReach;
    world.glow(reached, walks);
    turnSound(piece, grew, moving.length > 1);
    armNudge();
    if (!walks) {
      sayPlace();
      return;
    }
    phase = 'walk';
    hintBtn.hidden = true;
    clearNudge();
    saidPlace = themeId;
    voice.speak('The road is open.', { who: 'mommy' });
    world.whenSettled(() => {
      if (!alive || phase !== 'walk') return;
      world.play(walks, arrive);
    });
  }

  function hint() {
    if (phase !== 'play' || !world) return;
    armNudge();
    const id = hintTarget(level, state, hints);
    world.hint(id);
    if (!id) return;
    soundscape.hint(audio);
    voice.speak('This piece.', { who: 'mommy' });
  }

  function delight(target) {
    if (!world || !target) return;
    if (phase === 'play') armNudge();
    if (target.kind === 'princess' || target.kind === 'friend') {
      world.poke(target);
      soundscape.poke(audio);
      greets += 1;
      if (greets % 4 === 1) voice.speak('Hello.', { who: 'audrey' });
      if (phase === 'won') world.happy();
      return;
    }
    if (target.kind === 'prize') {
      world.poke(target);
      soundscape.poke(audio);
      return;
    }
    const lever = world.poke(target);
    if (target.kind === 'portal') soundscape.portal(audio);
    else if (lever) soundscape.turn(audio);
    else soundscape.poke(audio);
  }

  function goNext() {
    yay.hidden = true;
    if (surprise) {
      startSurprise();
      return;
    }
    if (level.id >= levels.length) {
      openPicker();
      return;
    }
    showLevel(level.id + 1);
  }

  function wakeUp() {
    if (world?.restore()) {
      wake.hidden = true;
      return;
    }
    if (world) {
      world.destroy();
      world = null;
      const fresh = canvas.cloneNode(false);
      unlisten(canvas);
      canvas.replaceWith(fresh);
      canvas = fresh;
      listen(canvas);
      pointers.clear();
      orbitId = null;
    }
    loader.hidden = false;
    boot();
  }

  press(homeBtn, () => {
    if (!alive) return;
    onHome();
  });
  press(levelsBtn, togglePicker);
  press(hintBtn, hint);
  press(nextBtn, goNext);
  press(wakeBtn, wakeUp);
  bindPress(picker, (event) => {
    if (event.target === picker) closePicker();
  });

  function onDown(event) {
    if (!alive) return;
    if (event.cancelable) event.preventDefault();
    audio.unlockFromGesture();
    if (orbitId == null) orbitId = event.pointerId;
    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    });
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // A pointer that already ended cannot be captured; its pointerup still arrives.
    }
  }

  function onMove(event) {
    const point = pointers.get(event.pointerId);
    if (!point || !world) return;
    const dx = event.clientX - point.x;
    const dy = event.clientY - point.y;
    if (!point.moved) {
      const travel = Math.hypot(event.clientX - point.startX, event.clientY - point.startY);
      if (travel < 18) return;
      point.moved = true;
    }
    point.x = event.clientX;
    point.y = event.clientY;
    if (event.cancelable) event.preventDefault();
    if (event.pointerId === orbitId) world.drag(dx, dy);
  }

  function forget(event) {
    const point = pointers.get(event.pointerId);
    pointers.delete(event.pointerId);
    if (orbitId === event.pointerId) orbitId = pointers.size ? pointers.keys().next().value : null;
    return point;
  }

  function onUp(event) {
    const point = forget(event);
    if (!point || point.moved || !world) return;
    if (!picker.hidden || !wake.hidden) return;
    const target = world.pick(point.startX, point.startY);
    if (!target) return;
    if (target.kind === 'piece') {
      if (phase === 'play') turn(target.id, target.slot);
      return;
    }
    if (target.lever && phase === 'play') {
      world.poke(target);
      turn(target.lever);
      return;
    }
    delight(target);
  }

  function listen(el) {
    el.addEventListener('pointerdown', onDown, { passive: false });
    el.addEventListener('pointermove', onMove, { passive: false });
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', forget);
    el.addEventListener('lostpointercapture', forget);
  }

  function unlisten(el) {
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', forget);
    el.removeEventListener('lostpointercapture', forget);
  }

  listen(canvas);

  function insets() {
    const style = getComputedStyle(edges);
    const px = (value) => Number.parseFloat(value) || 0;
    return {
      top: px(style.paddingTop),
      right: px(style.paddingRight),
      bottom: px(style.paddingBottom),
      left: px(style.paddingLeft),
    };
  }

  function resize() {
    if (!world) return;
    world.resize(screen.clientWidth, screen.clientHeight, insets());
  }

  const observer = new ResizeObserver(() => resize());
  observer.observe(screen);

  function boot() {
    import('./world.js').then((mod) => {
      if (!alive) return;
      if (world) {
        if (world.restore()) wake.hidden = true;
        return;
      }
      world = mod.createWorld(canvas, {
        reduced,
        audio,
        onFrame() {
          loader.hidden = true;
        },
        onLost() {
          if (!alive) return;
          wake.hidden = false;
        },
        onRestored() {
          if (!alive) return;
          wake.hidden = true;
        },
      });
      resize();
      world.load(level, state, themeId);
      const walks = phase === 'play' ? null : routes(state, level);
      world.glow(reached, walks, true);
      if (phase === 'walk') {
        // A rebuilt screen mid-walk starts the walk again from the start pads.
        world.whenSettled(() => {
          if (alive && phase === 'walk') world.play(routes(state, level), arrive);
        });
      } else if (phase === 'won') {
        world.land(walks);
        world.happy();
        if (!trophy.hidden && !yay.hidden) world.keepBelow(trophy.offsetTop + trophy.offsetHeight + 10);
      }
      wake.hidden = true;
    }).catch(() => {
      if (!alive) return;
      loader.hidden = true;
      wake.hidden = false;
    });
  }

  showLevel(progress.unlocked);
  if (import.meta.env.DEV) {
    const asked = Number(new URLSearchParams(window.location.search).get('level'));
    if (levels.some((item) => item.id === asked)) showLevel(asked);
  }
  boot();

  if (import.meta.env.DEV) {
    window.__princess = {
      get phase() { return phase; },
      get levelId() { return level?.id; },
      get solution() { return [...level.solution]; },
      get theme() { return themeId; },
      showLevel,
      surprise: startSurprise,
      turn,
      hint,
      screenOf: (id, slot) => world?.screenOf(id, slot) || null,
      piece: (id) => ({ ...state.pieces.find((item) => item.id === id) }),
      cellPixels: (id) => world?.cellPixels(id) || 0,
      stats: () => world?.stats() || null,
      get tappable() { return state.pieces.filter((piece) => tappable(piece) || piece.type === 'bridge').map((piece) => piece.id); },
      pick: (x, y) => world?.pick(x, y) || null,
    };
  }

  return {
    destroy() {
      alive = false;
      voice.destroy();
      clearNudge();
      clearParty();
      clearTimeout(hintTimer);
      clearTimeout(spareTimer);
      for (const id of timers) clearTimeout(id);
      timers.clear();
      observer.disconnect();
      unlisten(canvas);
      world?.destroy();
      world = null;
      if (import.meta.env.DEV) delete window.__princess;
      if (screen.isConnected) screen.remove();
    },
  };
}
