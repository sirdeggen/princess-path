// Face decals drawn on a canvas, with no three.js in them, so the narration bar and the buttons can use the same faces.
export const FACE_STATES = ['idle', 'glad', 'thinking', 'brave', 'talkA', 'talkB', 'blink'];
const cache = new Map();

export function drawFace(state) {
  const n = 256;
  const c = document.createElement('canvas');
  c.width = n; c.height = n;
  const g = c.getContext('2d');
  g.clearRect(0, 0, n, n);
  const ink = '#3B2420';
  const eyeY = 134; const ex = 56;
  const look = state === 'thinking' ? 9 : 0;
  g.lineCap = 'round'; g.lineJoin = 'round';
  // blush
  for (const s of [-1, 1]) {
    const gr = g.createRadialGradient(128 + s * 82, 176, 4, 128 + s * 82, 176, 32);
    gr.addColorStop(0, 'rgba(245,160,143,0.62)'); gr.addColorStop(1, 'rgba(245,160,143,0)');
    g.fillStyle = gr; g.fillRect(128 + s * 82 - 34, 140, 68, 68);
  }
  // eyes
  const wide = state === 'brave' ? 3 : state === 'glad' ? 0 : 0;
  for (const s of [-1, 1]) {
    const x = 128 + s * ex + look * 0.9;
    if (state === 'blink' || (state === 'glad' && false)) {
      g.strokeStyle = ink; g.lineWidth = 6;
      g.beginPath(); g.moveTo(x - 16, eyeY + 2); g.quadraticCurveTo(x, eyeY + 12, x + 16, eyeY + 2); g.stroke();
      continue;
    }
    g.fillStyle = ink;
    g.beginPath(); g.ellipse(x, eyeY, 25 + wide, 28 + wide, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7A503C';
    g.beginPath(); g.ellipse(x, eyeY + 8, 18 + wide, 14, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#FFFFFF';
    g.beginPath(); g.ellipse(x + 9, eyeY - 10, 8, 8.5, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(x - 9, eyeY + 11, 4, 4, 0, 0, Math.PI * 2); g.fill();
  }
  // brows
  g.strokeStyle = 'rgba(70,44,34,0.85)'; g.lineWidth = 6;
  const brow = (s) => {
    const x = 128 + s * ex + look * 0.9;
    let y = eyeY - 44; let tilt = 0;
    if (state === 'glad') y -= 7;
    if (state === 'brave') { y -= 1; tilt = 0; }
    if (state === 'thinking') { y -= s > 0 ? 9 : 0; tilt = s > 0 ? -4 : 3; }
    g.beginPath(); g.moveTo(x - 17, y + 4 + tilt); g.quadraticCurveTo(x, y - 4, x + 17, y + 4 - tilt); g.stroke();
  };
  brow(-1); brow(1);
  // nose
  g.fillStyle = 'rgba(190,120,100,0.55)';
  g.beginPath(); g.ellipse(128 + look * 0.4, 174, 5, 4, 0, 0, Math.PI * 2); g.fill();
  // mouth
  g.strokeStyle = '#8A3F3A'; g.fillStyle = '#7A2E36'; g.lineWidth = 6;
  const mx = 128 + look * 0.5; const my = 206;
  if (state === 'idle' || state === 'blink') { g.beginPath(); g.moveTo(mx - 20, my - 3); g.quadraticCurveTo(mx, my + 13, mx + 20, my - 3); g.stroke(); }
  else if (state === 'glad') { g.beginPath(); g.moveTo(mx - 30, my - 8); g.quadraticCurveTo(mx, my + 8, mx + 30, my - 8); g.quadraticCurveTo(mx, my + 44, mx - 30, my - 8); g.fill(); g.fillStyle = '#FFF4E6'; g.beginPath(); g.moveTo(mx - 25, my - 6); g.quadraticCurveTo(mx, my + 4, mx + 25, my - 6); g.quadraticCurveTo(mx, my + 8, mx - 25, my - 6); g.fill(); }
  else if (state === 'thinking') { g.beginPath(); g.ellipse(mx + 4, my + 2, 10, 9, 0, 0, Math.PI * 2); g.fill(); }
  else if (state === 'brave') { g.beginPath(); g.moveTo(mx - 17, my + 1); g.lineTo(mx + 17, my + 1); g.stroke(); }
  else if (state === 'talkA') { g.beginPath(); g.ellipse(mx, my + 3, 15, 15, 0, 0, Math.PI * 2); g.fill(); }
  else if (state === 'talkB') { g.beginPath(); g.moveTo(mx - 18, my - 2); g.quadraticCurveTo(mx, my + 10, mx + 18, my - 2); g.stroke(); }
  return c;
}


/** A small canvas copy of a face state, for portraits in the DOM. */
export function faceCanvas(state, size = 128) {
  if (!cache.has(state)) cache.set(state, drawFace(state));
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d').drawImage(cache.get(state), 0, 0, size, size);
  return c;
}
