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

  // ---- the title
  await until(() => window.__sparkleTest && window.__sparkleTest.state().ready, null, 30000);
  await shot('title');
  await press('Begin');
  await wait(300);
  // the prologue: Skip if it is there
  await until(() => ['prologue', 'card'].includes(window.__sparkleTest.state().screen), null, 15000);
  if ((await state()).screen === 'prologue') await press('Skip');
  await until(() => window.__sparkleTest.state().screen === 'card', null, 15000);
  await shot('card');
  await wait(1400);
  await press('Start');

  // ---- puzzle c1a
  await until(() => window.__sparkleTest.state().puzzle === 'c1a' && window.__sparkleTest.state().phase === 'play', null, 30000);
  await wait(900);
  await shot('c1a');
  await solveFrom(0);
  // a gesture in the moment between 'the road is open' and the walk must not stop the walk (it once did, for good)
  await press('Turn left');
  await until(() => window.__sparkleTest.state().phase === 'done', null, 40000);
  await shot('c1a done');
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
