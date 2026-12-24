import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { LIGHT, PAL, contrast } from '../src/games/princess-path/scene/tokens.js';
import { margins, boundsU, viewFor, turns, ISO } from '../src/games/princess-path/fit.js';
import { PUZZLES } from '../src/games/princess-path/puzzles.js';

test('the palette has every token of the design, and each chapter has a full light set', () => {
  for (const [ramp, stops] of Object.entries({ coral: [50, 200, 400, 500, 700], peach: [100, 200, 300, 500], teal: [200, 400, 600, 800, 900], plum: [200, 400, 600, 800, 900], gold: [200, 400, 600] })) for (const s of stops) assert.match(PAL[ramp][s], /^#[0-9A-F]{6}$/i, `${ramp} ${s}`);
  for (let n = 1; n <= 5; n += 1) {
    const L = LIGHT[n];
    for (const k of ['sky', 'body', 'sun', 'hemi', 'fog', 'stone', 'roof', 'flag', 'plinth', 'particles']) assert.ok(L[k], `${n}.${k}`);
    assert.equal(L.sky.length, 3);
  }
});

test('ink on cream, peach and gold, and cream on plum, are over 7 to 1', () => {
  const ink = PAL.plum[900];
  for (const bg of [PAL.cream, PAL.peach[100], PAL.peach[200], PAL.gold[200], PAL.gold[400]]) assert.ok(contrast(ink, bg) >= 7, `ink on ${bg}: ${contrast(ink, bg).toFixed(1)}`);
  assert.ok(contrast(PAL.cream, PAL.plum[800]) >= 7);
  assert.ok(contrast(PAL.cream, PAL.plum[600]) >= 7, `cream on plum 600: ${contrast(PAL.cream, PAL.plum[600]).toFixed(1)}`);
});

test('every font in the service worker REQUIRED list is in public/fonts, and no Fredoka is left', () => {
  const sw = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  const req = sw.slice(sw.indexOf('const REQUIRED'), sw.indexOf('const OPTIONAL'));
  const fonts = [...req.matchAll(/'(\/fonts\/[^']+)'/g)].map((m) => m[1]);
  assert.equal(fonts.length, 4);
  for (const f of fonts) assert.ok(fs.existsSync(new URL(`../public${f}`, import.meta.url)), f);
  for (const l of ['OFL-philosopher.txt', 'OFL-andika.txt']) assert.ok(fs.existsSync(new URL(`../public/fonts/${l}`, import.meta.url)));
  for (const dir of ['src', 'test', 'public', 'scripts']) {
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'voice' ? [] : walk(`${d}/${e.name}`)) : [`${d}/${e.name}`]));
    for (const f of walk(new URL(`../${dir}`, import.meta.url).pathname)) { if (/\.(js|css|html|mjs|json|webmanifest)$/.test(f) && !f.endsWith('art.test.js') && !f.endsWith('fit-art.test.js')) assert.ok(!/fredoka/i.test(fs.readFileSync(f, 'utf8')), f); }
  }
  assert.ok(!/fredoka/i.test(fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8')));
});

test('the HUD keeps clear of the island: the bar heights and the narration bar fit three lines at 24 px on a phone', () => {
  for (const [W, H] of [[1024, 768], [768, 1024], [390, 844]]) { const m = margins(W, H); assert.ok(m.top >= 84 && m.bottom >= 120); }
  const m = margins(390, 844);
  assert.ok(m.bottom >= 3 * 24 * 1.3 + 16 + 84 + 14, 'room for a three line bar above a row of buttons');
});

test('the view is centred on the island and the figure on the start pad stays on the screen', () => {
  for (const p of PUZZLES) for (const [W, H] of [[1024, 768], [768, 1024], [1366, 1024], [744, 1133]]) {
    const v = viewFor(p, W, H);
    const m = margins(W, H);
    const b = boundsU(p);
    const top = v.cy - b.y1 * v.u; const bottom = v.cy - b.y0 * v.u;
    assert.ok(top >= 0, `${p.id} ${W}x${H} head at ${top.toFixed(0)}`);
    assert.ok(bottom <= H, `${p.id} ${W}x${H} bottom ${bottom.toFixed(0)}`);
    assert.ok(v.u / ISO > 0 && m.top > 0);
    assert.ok(v.u >= 30, `${p.id} ${W}x${H} u ${v.u}`);
  }
});

test('a shader directive starts its own line, so no shader fails to compile (the Beacon Peak aurora once did)', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
  for (const f of walk(new URL('../src/games/princess-path', import.meta.url).pathname).filter((x) => x.endsWith('.js'))) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/#include <[a-z_]+>/g)) {
      const before = src.slice(Math.max(0, m.index - 4), m.index);
      assert.ok(/(^|\n)[ \t]*$/.test(before) || before.endsWith('\\n') || /['"`]$/.test(before), `${f}: ${m[0]} must start its own line`);
    }
  }
});

test('the island hugs the road, and at every quarter turn it stays on the screen, centred on its own bounds', async () => {
  const { platformTiles, tileRects, turns } = await import('../src/games/princess-path/fit.js');
  const { footprint } = await import('../src/games/princess-path/rules.js');
  for (const p of PUZZLES) {
    const tiles = platformTiles(p);
    for (const pc of p.pieces) for (const c of footprint(pc)) for (const [dx, dz] of [[-0.25, -0.25], [0.25, 0.25]]) assert.ok(tileRects(tiles).some((r) => c.x + dx >= r.x0 && c.x + dx <= r.x1 && c.z + dz >= r.z0 && c.z + dz <= r.z1), `${p.id} road cell ${c.x},${c.z} is on the island`);
    for (const [W, H] of [[1024, 768], [768, 1024], [390, 844], [2560, 1080], [600, 1400], [844, 390], [667, 375]]) {
      const yaws = turns(p) ? [0, 1, 2, 3] : [p.view || 0];
      for (const yaw of yaws) {
        const v = viewFor(p, W, H, yaw); const b = boundsU(p, yaw);
        assert.ok(v.cx + b.x0 * v.u >= 0 && v.cx + b.x1 * v.u <= W, `${p.id} ${W}x${H} yaw ${yaw} sideways`);
        assert.ok(v.cy - b.y1 * v.u >= 0 && v.cy - b.y0 * v.u <= H - margins(W, H).bottom + 40, `${p.id} ${W}x${H} yaw ${yaw} vertically`);
      }
    }
  }
});

test('on a phone on its side every island stays between the two rails of buttons and above the narration bar', () => {
  for (const p of PUZZLES) for (const [W, H] of [[844, 390], [667, 375]]) {
    const yaws = turns(p) ? [0, 1, 2, 3] : [p.view || 0];
    for (const yaw of yaws) {
      const v = viewFor(p, W, H, yaw); const b = boundsU(p, yaw);
      assert.ok(v.cx + b.x0 * v.u >= 84 && v.cx + b.x1 * v.u <= W - 84, `${p.id} ${W}x${H} yaw ${yaw} under a rail`);
      assert.ok(v.cy - b.y1 * v.u >= 0 && v.cy - b.y0 * v.u <= H - 100, `${p.id} ${W}x${H} yaw ${yaw} off the picture area`);
      assert.ok(v.u >= 22, `${p.id} ${W}x${H} u ${v.u}`);
    }
  }
});
