// The acceptance play script (see sparkle-studio/qa/gate.mjs): plays the first two puzzles with real mouse events,
// proves Continue restores a half-solved puzzle after a reload, and proves New game starts over.
// It reads positions from window.__sparkleTest and waits on game state, never on speech or long sleeps.

export async function play({ page, shot, reload, assert, tap, drag, viewport }) {
  const T = (fn, arg) => page.evaluate(fn, arg);
  const state = () => T(() => window.__sparkleTest.state());
  const button = (label) => T((l) => window.__sparkleTest.button(l), label);
  const until = (fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout, polling: 100 });
  const press = async (label, timeout = 15000) => {
    await until((l) => !!window.__sparkleTest.button(l), label, timeout);
    await page.waitForTimeout(460);
    const b = await button(label);
    assert(b, `button ${label} is not there`);
    await tap(b.x, b.y);
  };
  const wait = (ms) => page.waitForTimeout(ms);
  // the gate only listens for page errors; a shader that fails to compile is a console error, so the play script listens too
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/Service Worker|favicon/i.test(m.text())) consoleErrors.push(m.text().slice(0, 200)); });

  // a token is a piece id (a quarter turn clockwise), id- (counter-clockwise), L or R (turn the world)
  async function act(token, st) {
    if (token === 'L' || token === 'R') { await press(token === 'L' ? 'Turn left' : 'Turn right'); return; }
    if (token.endsWith('-')) {
      const id = token.slice(0, -1);
      const piece = st.pieces.find((p) => p.id === id);
      const taps = piece && piece.type === "raft" ? piece.slots - 1 : 3;
      for (let i = 0; i < taps; i += 1) { const q = await T((t) => window.__sparkleTest.screenOf(t), id); assert(q, `no screen position for ${id}`); await tap(q.x, q.y); await wait(480); }
      return;
    }
    const q = await T((t) => window.__sparkleTest.screenOf(t), token);
    assert(q, `no screen position for ${token}`);
    await tap(q.x, q.y);
  }
  async function solveFrom(skip) {
    const st0 = await state();
    const tokens = st0.solution.slice(skip);
    for (const t of tokens) { const st = await state(); await act(t, st); await wait(470); }
  }


  // ---- layout: on every screen every control is whole, big enough, not covered, and clear of the words (any window shape)
  // A control that is still arriving (the pop-in) is given a moment: only what is wrong twice, 400 ms apart, counts.
  const phoneSide = viewport.width > viewport.height && viewport.height < 520;
  const minSize = phoneSide ? 56 : 60;
  const scan = () => T((min) => {
    const out = []; const vw = innerWidth; const vh = innerHeight;
    const modal = [...document.querySelectorAll('.pp-modal')].filter((m) => m.checkVisibility()).pop();
    const els = [...document.querySelectorAll('button,[role=button]')].filter((e) => {
      const st = getComputedStyle(e); const q = e.getBoundingClientRect();
      return !e.classList.contains('pp-tapall') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && st.pointerEvents !== 'none' && q.width > 1 && q.height > 1 && !e.closest('[inert],[aria-hidden=true],.pp-iris') && (!modal || modal.contains(e));
    });
    const nm = (e) => (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 24);
    const R = els.map((e) => ({ e, q: e.getBoundingClientRect(), t: nm(e) }));
    const ovl = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
    for (const { e, q, t } of R) {
      if (q.left < -1 || q.top < -1 || q.right > vw + 1 || q.bottom > vh + 1) out.push(`${t} leaves the window`);
      if (Math.min(q.width, q.height) < min - 0.6) out.push(`${t} is only ${Math.round(q.width)}x${Math.round(q.height)}`);
      for (const [fx, fy] of [[0.5, 0.5], [0.25, 0.25], [0.75, 0.75]]) { const x = q.left + q.width * fx; const y = q.top + q.height * fy; if (x < 0 || y < 0 || x >= vw || y >= vh) continue; const h = document.elementFromPoint(x, y); if (!h || !e.contains(h)) { out.push(`${t} is covered`); break; } }
    }
    for (let i = 0; i < R.length; i += 1) for (let j = i + 1; j < R.length; j += 1) if (!R[i].e.contains(R[j].e) && !R[j].e.contains(R[i].e) && ovl(R[i].q, R[j].q)) out.push(`${R[i].t} and ${R[j].t} overlap`);
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const p = n.parentElement; if (!n.textContent.trim() || !p || p.closest('button,[role=button],.pp-sr,[aria-hidden=true],[inert],script,style') || !p.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || (modal && !modal.contains(p))) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) { if (q.width < 2) continue; if (q.left < -1 || q.right > vw + 1 || q.top < -1 || q.bottom > vh + 1) out.push(`words "${n.textContent.trim().slice(0, 18)}" leave the window`); for (const r of R) if (ovl(q, r.q)) out.push(`words "${n.textContent.trim().slice(0, 18)}" are under ${r.t}`); }
    }
    return [...new Set(out)];
  }, minSize);
  const layout = async (where) => {
    await wait(700);
    const a = await scan(); await wait(400); const b = await scan();
    const bad = a.filter((x) => b.includes(x));
    assert(bad.length === 0, `layout at ${viewport.width}x${viewport.height}, ${where}: ${bad.slice(0, 4).join('; ')}`);
  };

  // ---- the title
  await until(() => window.__sparkleTest && window.__sparkleTest.state().ready, null, 30000);
  await shot('title');
  await layout('title');
  await press('Begin');
  await wait(300);
  // the prologue: Skip if it is there
  await until(() => ['prologue', 'card'].includes(window.__sparkleTest.state().screen), null, 15000);
  if ((await state()).screen === 'prologue') await press('Skip');
  await until(() => window.__sparkleTest.state().screen === 'card', null, 15000);
  await shot('card');
  await wait(1400);
  await layout('the chapter card');
  await press('Start');

  // ---- puzzle c1a
  await until(() => window.__sparkleTest.state().puzzle === 'c1a' && window.__sparkleTest.state().phase === 'play', null, 30000);
  await wait(900);
  await shot('c1a');
  await layout('a puzzle');
  await solveFrom(0);
  // a gesture in the moment between 'the road is open' and the walk must not stop the walk (it once did, for good)
  await press('Turn left');
  await until(() => window.__sparkleTest.state().phase === 'done', null, 40000);
  await shot('c1a done');
  await wait(1800);
  await layout('a puzzle, done');
  assert((await state()).solved.includes('c1a'), 'c1a is not saved as solved');
  await press('Next island', 20000);

  // ---- puzzle c1b: two moves, then a reload
  await until(() => window.__sparkleTest.state().puzzle === 'c1b' && window.__sparkleTest.state().phase === 'play', null, 30000);
  await wait(700);
  const st1 = await state();
  for (const t of st1.solution.slice(0, 2)) { const st = await state(); await act(t, st); await wait(470); }
  await shot('c1b halfway');
  await until(() => { const p = window.__sparkleTest.peek(); return p && p.resume && p.resume.moves && p.resume.moves.length >= 2; }, null, 8000);
  const before = await state();
  await reload();
  await until(() => window.__sparkleTest && window.__sparkleTest.state().ready, null, 30000);
  assert(await button('Continue'), 'the title shows no Continue after the reload');
  await press('Continue');
  await until(() => window.__sparkleTest.state().puzzle === 'c1b', null, 30000);
  await wait(500);
  const after = await state();
  assert(after.puzzle === 'c1b', 'Continue did not return to c1b');
  assert(JSON.stringify(after.pieces) === JSON.stringify(before.pieces), 'the pieces were not restored');
  assert(JSON.stringify(after.moves) === JSON.stringify(before.moves), 'Undo was not restored');
  assert(after.solved.length === 1, `expected one solved puzzle, saw ${after.solved.length}`);
  await shot('c1b continued');
  await solveFrom(2);
  await until(() => window.__sparkleTest.state().phase === 'done', null, 45000);
  await shot('c1b done');
  const done = await state();
  assert(done.solved.length === 2, 'c1b is not saved as solved');
  const continued = true;

  // ---- New game
  await reload();
  await until(() => window.__sparkleTest && window.__sparkleTest.state().ready, null, 30000);
  await press('New game');
  await until(() => window.__sparkleTest.state().screen === 'confirm', null, 8000);
  await shot('new game');
  await layout('the new game question');
  await press('Start again');
  await until(() => window.__sparkleTest.state().screen === 'title', null, 8000);
  await wait(300);
  const peek = await T(() => window.__sparkleTest.peek());
  assert(Object.keys(peek.puzzles).length === 0, 'New game did not clear the solved puzzles');
  assert(await button('Begin'), 'the title does not show Begin after New game');
  // ---- walk on: a gap shows a way back to the friend, and the way back to the beacon is remembered
  const key = await T(() => window.__sparkleTest.saveKey);
  // the game saves on pagehide, so a save planted in the page would be overwritten by the reload: plant it as the new page starts
  const plant = async (obj) => {
    const nonce = `plant${Date.now()}`;
    await page.addInitScript(([k, v, n]) => { if (!sessionStorage.getItem(n)) { sessionStorage.setItem(n, '1'); localStorage.setItem(k, v); } }, [key, JSON.stringify(obj), nonce]);
    await reload();
    await until(() => window.__sparkleTest && window.__sparkleTest.state().ready, null, 30000);
  };
  const base = { v: 2, story: { prologue: true, finale: false }, puzzles: { c1a: 1, c1b: 1 }, crossing: { 1: 'walkon' }, resume: { scene: 'puzzle', id: 'c1k', moves: [] }, settings: { sound: 'silent' }, free: { current: 0, slots: [] } };
  await plant(base);
  await press('Continue');
  await until(() => window.__sparkleTest.state().puzzle === 'c1k' && window.__sparkleTest.state().phase === 'play', null, 30000);
  await shot('gap');
  await layout('a gap');
  await press('Back to Hugh', 20000);
  await until(() => window.__sparkleTest.state().puzzle === 'c1h' && window.__sparkleTest.state().phase === 'play', null, 30000);
  await until(() => { const p = window.__sparkleTest.peek(); return p && p.resume && p.resume.id === 'c1h' && p.resume.back === 'c1k'; }, null, 8000);

  // ---- free play with every stone learned: no two buttons overlap and none is covered
  const ids = []; for (let c = 1; c <= 5; c += 1) for (const x of 'abhk') ids.push(`c${c}${x}`);
  const full = { ...base, puzzles: Object.fromEntries(ids.map((i) => [i, 1])), crossing: { 1: 'help', 2: 'help', 3: 'help', 4: 'help', 5: 'help' }, resume: { scene: 'free' } };
  await plant(full);
  await press('Continue');
  await until(() => window.__sparkleTest.state().screen === 'free', null, 20000);
  await wait(1500);
  await shot('free');
  await layout('free play');
  const clash = await T(() => {
    const els = [...document.querySelectorAll('button,[role=button]')].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && s.visibility !== 'hidden' && s.pointerEvents !== 'none' && +s.opacity > 0.05 && !e.closest('[hidden]'); });
    const info = els.map((e) => ({ t: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 24), r: e.getBoundingClientRect() }));
    const bad = [];
    for (let i = 0; i < info.length; i += 1) {
      for (let j = i + 1; j < info.length; j += 1) { const a = info[i].r; const c = info[j].r; if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 4 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 4) bad.push(`${info[i].t} / ${info[j].t}`); }
      const e = document.elementFromPoint(info[i].r.left + info[i].r.width / 2, info[i].r.top + info[i].r.height / 2);
      if (!e || !e.closest('button,[role=button]')) bad.push(`${info[i].t} is covered`);
    }
    return bad;
  });
  assert(clash.length === 0, `free play buttons clash: ${clash.join(', ')}`);
  assert(await button('Bin'), 'free play has no Bin');

  assert(consoleErrors.length === 0, `console errors: ${consoleErrors.join(' | ')}`);
  void viewport; void drag;
  return { solved: 2, continued, reset: true };
}
