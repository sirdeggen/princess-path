// The shape of the window, and the geometry that depends on it. Pure: no DOM, so test/shape.test.js can check every
// control of the title and of free play at every window shape. Controls and words belong to the WINDOW (they are placed
// from its edges and its centre); only scenery belongs to the picture, which a wide or tall window crops.
//
// Four shapes, by the window and not by the device:
//   land  : a wide window (tablet on its side, laptop, a very wide screen)
//   port  : a tall window that is wider than a phone
//   phone : a narrow tall window (600 px or less)
//   side  : a phone on its side (wide but under 520 px high): its own compact layout with a rail on each side
export const SHAPES = [[1024, 768], [768, 1024], [1180, 820], [1440, 900], [1920, 1080], [2560, 1080], [600, 1400], [390, 844], [844, 390], [667, 375]];
export const NO_SAFE = { t: 0, r: 0, b: 0, l: 0 };

export function shapeOf(W, H) {
  if (W > H && H < 520) return 'side';
  if (H >= W && W <= 600) return 'phone';
  if (H > W || W <= 760) return 'port';
  return 'land';
}

/** The smallest a finger target may be: 60 px, and 56 on a phone on its side. */
export const minTarget = (W, H) => (shapeOf(W, H) === 'side' ? 56 : 60);

export const rect = (x, y, w, h) => ({ x, y, w, h });
export const overlaps = (a, b, m = 0) => a.x + m < b.x + b.w && b.x + m < a.x + a.w && a.y + m < b.y + b.h && b.y + m < a.y + a.h;
export const inside = (r, W, H, S = NO_SAFE) => r.x >= S.l - 0.01 && r.y >= S.t - 0.01 && r.x + r.w <= W - S.r + 0.01 && r.y + r.h <= H - S.b + 0.01;

/** The sizes of the corner buttons: what game.css gives them, said once in numbers. */
export function hud(W, H, S = NO_SAFE) {
  const shape = shapeOf(W, H);
  if (shape === 'side') return { shape, m: 10, gap: 8, b: 64, soundW: 84, kingdomW: 76, bigW: 200, bigH: 72, S };
  const phone = shape === 'phone';
  return { shape, m: 14, gap: phone ? 8 : 14, b: 72, soundW: 108, kingdomW: 84, bigW: 220, bigH: 96, S };
}

/** Home (top left), then the top right: Kingdom, Sound; Skip comes under them. A row on a tablet, a column on a phone on its side. */
export function corners(W, H, S = NO_SAFE, { kingdom = false, skip = false } = {}) {
  const h = hud(W, H, S);
  const out = { home: rect(S.l + h.m, S.t + h.m, h.b, h.b) };
  if (h.shape === 'side') {
    // the right rail is a column: Kingdom, Sound, Skip, each in its own place whether the one above is there or not
    const right = W - S.r - h.m; const y0 = S.t + h.m; const step = h.b + h.gap;
    if (kingdom) out.kingdom = rect(right - h.kingdomW, y0, h.kingdomW, h.b);
    out.sound = rect(right - h.soundW, y0 + (kingdom ? step : 0), h.soundW, h.b);
    if (skip) out.skip = rect(right - h.b, y0 + 2 * step, h.b, h.b);
    return out;
  }
  const right = W - S.r - 18; const top = S.t + 14;
  out.home = rect(S.l + 14, S.t + 14, 72, 72);
  const sw = h.shape === 'phone' ? 84 : 108; // a phone's Sound button is square
  out.sound = rect(right - sw, top, sw, 84);
  if (kingdom) out.kingdom = rect(right - sw - 16 - 84, top, 84, 84);
  if (skip) out.skip = rect(right - 72, S.t + 104, 72, 72);
  return out;
}

/** The narration bar's box on a puzzle screen (game.css): centred between the corner groups, or full width on a tall window. */
export function narrBox(W, H, S = NO_SAFE, narrH = 88) {
  const shape = shapeOf(W, H);
  if (shape === 'side') return rect(S.l + 94, H - S.b - 10 - Math.max(80, narrH), W - S.l - S.r - 188, Math.max(80, narrH));
  if (shape === 'land') { const w = Math.min(640, W - 470 - 2 * Math.max(S.l, S.r)); return rect((W - w) / 2, H - S.b - 18 - Math.max(88, narrH), w, Math.max(88, narrH)); }
  return rect(S.l + 16, H - S.b - 112 - Math.max(96, narrH), W - S.l - S.r - 32, Math.max(96, narrH));
}

/**
 * The buttons of a puzzle screen: Home, Kingdom, Sound, Turn left and Undo at the bottom left, Hint and Turn right at the
 * bottom right, the narration bar, and "Go on" above it. These are the numbers game.css gives them.
 */
export function hudRects(W, H, S = NO_SAFE, { narrH = 88 } = {}) {
  const shape = shapeOf(W, H); const c = corners(W, H, S, { kingdom: true });
  const out = { home: c.home, kingdom: c.kingdom, sound: c.sound, narr: narrBox(W, H, S, narrH) };
  const bottom = H - S.b;
  if (shape === 'side') {
    const x0 = S.l + 10; const x1 = W - S.r - 10 - 64;
    out.turnL = rect(x0, bottom - 10 - 64 * 2 - 8, 64, 64); out.undo = rect(x0, bottom - 10 - 64, 64, 64);
    out.hint = rect(x1, bottom - 10 - 64 * 2 - 8, 64, 64); out.turnR = rect(x1, bottom - 10 - 64, 64, 64);
    out.act = rect(W / 2 - 100, out.narr.y - 8 - 72, 200, 72);
    return out;
  }
  const phone = shape === 'phone'; const tb = phone ? 80 : 84; const gap = phone ? 8 : 14; const bm = shape === 'land' ? 18 : 14;
  out.turnL = rect(S.l + 18, bottom - bm - tb, tb, tb); out.undo = rect(S.l + 18 + tb + gap, bottom - bm - 72, 72, 72);
  out.turnR = rect(W - S.r - 18 - tb, bottom - bm - tb, tb, tb); out.hint = rect(out.turnR.x - gap - tb, bottom - bm - tb, tb, tb);
  out.act = rect(W / 2 - 110, out.narr.y - (shape === 'land' ? 22 : 14) - 96, 220, 96);
  return out;
}

// ---- the title -----------------------------------------------------------------------------------------------

/**
 * The silk banner with the name, lettered on cloth that hangs from two ropes out of the top of the WINDOW. It was drawn
 * inside the picture, and a wide window crops the top of the picture. cx is the centre, y the top of the cloth.
 */
export function banner(W, H, S = NO_SAFE, { kingdom = false } = {}) {
  const shape = shapeOf(W, H);
  const BW = 740; const BH = 200; // the cloth with its sag and tassels, in its own units
  if (shape === 'port' || shape === 'phone') return null; // the portrait banner is part of the (uncropped) picture
  const s = Math.max(W / 1600, H / 1000); // the cover scale of the picture
  const k = Math.min(s, H / 760);
  const w = BW * k; const h = BH * k;
  const y = Math.max(S.t + 8, H - 930 * s); // where the picture hung it (70 of 1000 units from the top at 1024x768)
  // it hangs a little right of the middle (Audrey stands on the left), but never under Home, Kingdom or Sound
  const c = corners(W, H, S, { kingdom });
  const lo = c.home.x + c.home.w + 8; const hi = (c.kingdom || c.sound).x - 8;
  const cx = Math.max(lo + w / 2, Math.min(hi - w / 2, W / 2 + 80 * k));
  // the right end of the cloth is tied to the flame of the Great Beacon in the picture, when the picture shows it
  const ox = (W - 1600 * s) / 2; const oy = H - 1000 * s; const tx = ox + 1300 * s; const ty = oy + 290 * s;
  const tie = tx < W - 8 && ty > y + h * 0.5 && ty < H - 8 ? { x: tx, y: ty } : null;
  return { x: cx - w / 2, y, w, h, k, tie };
}

/** The title's buttons, whole in the window at every shape. main is Begin or Continue; second are New game and Free play; grown is Grown-ups. */
export function titleLayout(W, H, S = NO_SAFE, { save = false } = {}) {
  const shape = shapeOf(W, H);
  const out = { shape, banner: banner(W, H, S, { kingdom: save }), second: [] };
  const labels = save ? ['new', 'free'] : ['free'];
  if (shape === 'land') {
    const x0 = W * 0.12; const x1 = W - 192; const gap = 16;
    const total = 300 + labels.length * (152 + gap);
    const left = Math.max(S.l + 14, x0 + ((x1 - x0) - total) / 2); const bottom = H - S.b - 18;
    out.main = rect(left, bottom - 100, 300, 100);
    labels.forEach((id, i) => out.second.push({ id, ...rect(left + 300 + gap + i * (152 + gap), bottom - 84, 152, 84) }));
    out.grown = rect(W - S.r - 18 - 152, bottom - 64, 152, 64);
  } else if (shape === 'port') {
    const right = W - S.r - 18; const bottom = H - S.b - 18;
    out.main = rect(right - 300, bottom - 84 - 16 - 100, 300, 100);
    labels.forEach((id, i) => { const n = labels.length - 1 - i; out.second.push({ id, ...rect(right - 152 - n * (152 + 16), bottom - 84, 152, 84) }); });
    out.grown = rect(S.l + 18, bottom - 64, 152, 64);
  } else if (shape === 'phone') {
    const right = W - S.r - 14; const bottom = H - S.b - 18;
    out.main = rect(right - 214, bottom - 84 - 16 - 118, 214, 118);
    labels.forEach((id, i) => { const n = labels.length - 1 - i; out.second.push({ id, ...rect(right - 99 - n * (99 + 16), bottom - 84, 99, 84) }); });
    out.grown = rect(S.l + 12, bottom - 64, 112, 64);
  } else {
    // a phone on its side: one row along the bottom of the window, the name above it
    const gap = 10; const bottom = H - S.b - 10;
    const widths = [244, ...labels.map((id) => (id === 'new' ? 126 : 118)), 128];
    const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
    const fit = Math.min(1, (W - S.l - S.r - 20) / total); if (fit < 1) for (let i = 0; i < widths.length; i += 1) widths[i] = Math.floor(widths[i] * fit);
    let x = Math.max(S.l + 10, (W - widths.reduce((a, b) => a + b, 0) - gap * (widths.length - 1)) / 2);
    out.main = rect(x, bottom - 72, widths[0], 72); x += widths[0] + gap;
    labels.forEach((id, i) => { out.second.push({ id, ...rect(x, bottom - 64, widths[1 + i], 64) }); x += widths[1 + i] + gap; });
    out.grown = rect(x, bottom - 64, widths[widths.length - 1], 64);
  }
  return out;
}

/** Audrey on the title: her height and how far her feet stand above the bottom (the picture's quay). */
export function titleAudrey(W, H) {
  const land = W >= H;
  const scale = land ? Math.max(W / 1600, H / 1000) : Math.max(W / 1000, H / 1600);
  const qTop = land ? (1000 - 800) * scale : (1600 - 1330) * scale;
  const h = Math.min(land ? H * 0.5 : H * 0.42, 470);
  return { h, bottom: qTop - 10 };
}

// ---- free play -----------------------------------------------------------------------------------------------

const CELL = 72;

/**
 * Free play: the stone tray, Undo and the others, the turning buttons, "Let her walk", and the free area for the board.
 * n is the number of stones in the tray (without the Bin). A tray that does not fit becomes pages: a More button takes
 * the last place of the page and shows the next stones, so that every stone is reachable.
 * { tools: [{ index, rect }], more: rect|null, pages, page, bin, undo, redo, up, down, joins, turnL, turnR, shelf, walk, area, narr }
 */
export function freeLayout(W, H, S = NO_SAFE, { n = 14, joins = true, page = 0, narrH = 88 } = {}) {
  const shape = shapeOf(W, H);
  const c = corners(W, H, S, { kingdom: false });
  const out = { shape, tools: [], more: null, pages: 1, page: 0, joins: null };
  const bottom = H - S.b;
  if (shape === 'land') {
    const x0 = S.l + 14; const y0 = S.t + 100; const rowH = 80; const colW = 82;
    // the Bin and the bottom row sit at bottom - 18 - 72, so the tray ends 10 above them
    const limit = bottom - 18 - CELL - 10; const rows = Math.max(1, Math.floor((limit - y0 + 8) / rowH));
    const slots = rows * 2; const paged = n > slots; const per = paged ? slots - 1 : slots; out.pages = paged ? Math.ceil(n / per) : 1;
    out.page = Math.min(page, out.pages - 1);
    const first = out.page * per; const shown = Math.min(per, n - first);
    for (let i = 0; i < shown; i += 1) out.tools.push({ index: first + i, rect: rect(x0 + (i % 2) * colW, y0 + Math.floor(i / 2) * rowH, CELL, CELL) });
    if (paged) out.more = rect(x0 + (shown % 2) * colW, y0 + Math.floor(shown / 2) * rowH, CELL, CELL);
    const by = bottom - 18 - CELL;
    out.undo = rect(x0, by, CELL, CELL); out.redo = rect(x0 + 86, by, CELL, CELL); out.up = rect(x0 + 172, by, CELL, CELL); out.down = rect(x0 + 258, by, CELL, CELL); out.bin = rect(x0 + 340, by, CELL, CELL);
    const rx = W - S.r - 18; out.turnR = rect(rx - 84, bottom - 18 - 84, 84, 84); out.turnL = rect(rx - 84 - 14 - 84, bottom - 18 - 84, 84, 84);
    if (joins) out.joins = rect(rx - 84 - 14 - 84 - 14 - CELL, bottom - 18 - CELL, CELL, CELL);
    out.shelf = rect(c.sound.x - 16 - 72, S.t + 14, 72, 72);
    out.walk = rect(W / 2 - 110, bottom - 112 - narrH - 18 - 96, 220, 96);
    out.area = { x0: S.l + 190, x1: W - S.r - 30, y0: S.t + 96, y1: H - S.b - 132 };
    const nw = Math.min(560, W - 520 - 2 * Math.max(S.l, S.r)); out.narr = rect(W / 2 - nw / 2, bottom - 112 - Math.max(88, narrH), nw, Math.max(88, narrH));
  } else if (shape === 'port' || shape === 'phone') {
    const phone = shape === 'phone';
    const cols = phone ? 5 : 8; const gap = 6; const left = S.l + 10; const right = W - S.r - 10;
    const cw = phone ? 64 : (right - left - gap * (cols - 1)) / cols;
    const totalW = cols * cw + (cols - 1) * gap; const gx = phone ? left + (right - left - totalW) / 2 : left;
    const bl = S.b + 14; const tbottom = phone ? bottom - 182 : bottom - 112;
    const slots = n + 1; const rows = Math.ceil(slots / cols);
    // the Bin is the last cell of the tray here; every stone shows at once
    const cellRect = (i) => rect(gx + (i % cols) * (cw + gap), tbottom - rows * 64 - (rows - 1) * gap + Math.floor(i / cols) * (64 + gap), cw, 64);
    for (let i = 0; i < n; i += 1) out.tools.push({ index: i, rect: cellRect(i) });
    out.bin = cellRect(n);
    const by = H - bl - CELL; const gapB = phone ? 8 : 14;
    out.undo = rect(S.l + 14, by, CELL, CELL); out.redo = rect(S.l + 14 + (CELL + gapB), by, CELL, CELL); out.up = rect(S.l + 14 + 2 * (CELL + gapB), by, CELL, CELL); out.down = rect(S.l + 14 + 3 * (CELL + gapB), by, CELL, CELL);
    const tb = phone ? 80 : 84; const rx = W - S.r - 18; const ry = phone ? bottom - 96 - tb : bottom - 14 - tb;
    out.turnR = rect(rx - tb, ry, tb, tb); out.turnL = rect(rx - tb * 2 - gapB, ry, tb, tb);
    if (joins) out.joins = rect(rx - tb * 2 - gapB * 2 - CELL, ry + tb - CELL, CELL, CELL);
    out.shelf = rect(c.sound.x - 16 - 72, S.t + 14, 72, 72);
    const trayTop = tbottom - rows * 64 - (rows - 1) * gap;
    out.walk = phone ? rect(W / 2 - 110, trayTop - 10 - 96, 220, 96) : rect(W / 2 - 110, bottom - 372 - 96, 220, 96);
    out.area = { x0: S.l + 24, x1: W - S.r - 24, y0: S.t + 96, y1: trayTop - 8 };
    out.narr = rect(S.l + 16, S.t + 100, W - S.l - S.r - 32, Math.max(96, narrH));
  } else {
    // a phone on its side: a block of two columns on each side, the board between them. Five rows of buttons fill the
    // height: the first is Home and Shelf (left) and Sound (right), the four under it hold the tray and the actions.
    const m = 10; const g = 8; const b = Math.min(64, Math.floor((H - S.t - S.b - 2 * m - 4 * g) / 5)); const bw = 2 * b + g;
    const lx = S.l + m; const rx = W - S.r - m - bw; const top = S.t + m;
    const under = 4;
    const slots = under * 2; const paged = n > slots; const per = paged ? slots - 1 : slots; out.pages = paged ? Math.ceil(n / per) : 1;
    out.page = Math.min(page, out.pages - 1);
    const first = out.page * per; const shown = Math.min(per, n - first);
    const cellAt = (i) => rect(lx + (i % 2) * (b + g), top + b + g + Math.floor(i / 2) * (b + g), b, b);
    for (let i = 0; i < shown; i += 1) out.tools.push({ index: first + i, rect: cellAt(i) });
    if (paged) out.more = cellAt(shown);
    out.shelf = rect(lx + b + g, top, b, b);
    const rowAt = (r, col) => rect(rx + col * (b + g), top + b + g + r * (b + g), b, b);
    out.undo = rowAt(0, 0); out.redo = rowAt(0, 1); out.up = rowAt(1, 0); out.down = rowAt(1, 1); out.turnL = rowAt(2, 0); out.turnR = rowAt(2, 1); out.bin = rowAt(3, 0);
    if (joins) out.joins = rowAt(3, 1);
    out.sound = rect(rx, top, bw, b);
    const area = { x0: lx + bw + m, x1: rx - m, y0: S.t + m, y1: bottom - m };
    out.area = area;
    out.walk = rect((area.x0 + area.x1) / 2 - 100, bottom - m - 72, 200, 72);
    out.narr = rect(S.l + 156, S.t + m, W - S.l - S.r - 312, Math.max(80, narrH));
    out.home = c.home;
  }
  return out;
}

/** Every control of the free play screen as a flat list of named rectangles, for the tests and the browser walk. */
export function freeControls(W, H, S, opts) {
  const L = freeLayout(W, H, S, opts); const c = corners(W, H, S, { kingdom: false });
  const list = [['home', c.home], ['sound', L.sound || c.sound], ['shelf', L.shelf]];
  for (const t of L.tools) list.push([`tool${t.index}`, t.rect]);
  if (L.more) list.push(['more', L.more]);
  for (const k of ['bin', 'undo', 'redo', 'up', 'down', 'turnL', 'turnR', 'joins']) if (L[k]) list.push([k, L[k]]);
  return { L, list };
}
