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
  const eyeY = 134; const ex = 58;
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
    g.beginPath(); g.ellipse(x, eyeY, 29 + wide, 33 + wide, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7A503C';
    g.beginPath(); g.ellipse(x, eyeY + 9, 21 + wide, 17, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#FFFFFF';
    g.beginPath(); g.ellipse(x + 10, eyeY - 12, 10, 10.5, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(x - 10, eyeY + 13, 5, 5, 0, 0, Math.PI * 2); g.fill();
  }
  // brows
  g.strokeStyle = 'rgba(70,44,34,0.85)'; g.lineWidth = 6;
  const brow = (s) => {
    const x = 128 + s * ex + look * 0.9;
    let y = eyeY - 50; let tilt = 0;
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


const HAIR_SHADE = (hex) => { const n = parseInt(hex.slice(1), 16); const k = (v) => Math.round(v * 0.82).toString(16).padStart(2, '0'); return `#${k((n >> 16) & 255)}${k((n >> 8) & 255)}${k(n & 255)}`; };
const HEAD = { audrey: ['ponytail', 'circlet'], hugh: ['short', 'cap'], mia: ['braid', 'straw'], olivia: ['braid', null], luke: ['swept', 'goggles'], bella: ['long', null], mommy: ['long', 'crown'], daddy: ['short', null] };

/** A round portrait of a person: skin, the shared face, and their own hair and hat, drawn from src/cast.js colours. */
export function portrait(who, hair, size = 96, state = 'idle') {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const k = size / 256;
  const [style, extra] = HEAD[who] || ['short', null];
  g.fillStyle = '#FFDDBA'; g.fillRect(0, 0, size, size);
  g.scale(k, k);
  const skin = '#F2D0B1';
  const dark = HAIR_SHADE(hair);
  // hair behind the head
  g.fillStyle = dark;
  if (style === 'long') { g.beginPath(); g.moveTo(14, 256); g.quadraticCurveTo(0, 90, 128, 24); g.quadraticCurveTo(256, 90, 242, 256); g.closePath(); g.fill(); }
  if (style === 'ponytail') { g.beginPath(); g.ellipse(214, 70, 34, 52, 0.5, 0, 7); g.fill(); g.fillStyle = '#F26B5B'; g.fillRect(190, 58, 22, 12); }
  if (style === 'braid') { for (let i = 0; i < 4; i += 1) { g.beginPath(); g.ellipse(222, 120 + i * 34, 20, 22, 0, 0, 7); g.fill(); } }
  if (style === 'bun') { g.beginPath(); g.arc(128, 26, 38, 0, 7); g.fill(); }
  g.fillStyle = skin; g.beginPath(); g.ellipse(128, 150, 96, 100, 0, 0, 7); g.fill();
  g.drawImage(cache.get(state) || (cache.set(state, drawFace(state)), cache.get(state)), 0, 0, 256, 256);
  // hair on top and the fringe
  g.fillStyle = hair;
  g.beginPath(); g.moveTo(26, 150); g.quadraticCurveTo(14, 20, 128, 22); g.quadraticCurveTo(242, 20, 230, 150); g.quadraticCurveTo(226, 96, 190, 82); g.quadraticCurveTo(160, 64, 128, 70); g.quadraticCurveTo(96, 64, 66, 82); g.quadraticCurveTo(30, 96, 26, 150); g.fill();
  if (style === 'swept') { g.beginPath(); g.ellipse(160, 52, 60, 24, -0.35, 0, 7); g.fill(); }
  if (style === 'long') { g.fillRect(14, 120, 22, 136); g.fillRect(220, 120, 22, 136); }
  g.fillStyle = dark; g.beginPath(); g.moveTo(128, 22); g.quadraticCurveTo(190, 24, 220, 90); g.quadraticCurveTo(170, 60, 128, 70); g.fill();
  // what they wear on their heads
  if (extra === 'circlet' || extra === 'crown') { g.strokeStyle = '#FFC857'; g.lineWidth = 12; g.beginPath(); g.moveTo(40, 74); g.quadraticCurveTo(128, 18, 216, 74); g.stroke(); g.fillStyle = '#FFE9A8'; for (const x of [88, 128, 168]) { g.beginPath(); g.moveTo(x - 10, 40 + (x === 128 ? -10 : 0)); g.lineTo(x, 12 + (x === 128 ? -8 : 4)); g.lineTo(x + 10, 40 + (x === 128 ? -10 : 0)); g.fill(); } }
  if (extra === 'cap') { g.fillStyle = '#FFF4E6'; g.beginPath(); g.moveTo(24, 92); g.quadraticCurveTo(128, -30, 232, 92); g.closePath(); g.fill(); g.fillStyle = '#D9B98A'; g.beginPath(); g.ellipse(128, 92, 110, 18, 0, 0, 7); g.fill(); }
  if (extra === 'straw') { g.fillStyle = '#E8C98A'; g.beginPath(); g.ellipse(128, 76, 128, 26, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(128, 40, 70, 46, 0, 0, 7); g.fill(); g.fillStyle = '#F26B5B'; g.fillRect(60, 62, 136, 12); }
  if (extra === 'goggles') { g.fillStyle = '#E8A93A'; for (const x of [84, 172]) { g.beginPath(); g.arc(x, 62, 26, 0, 7); g.fill(); } g.fillStyle = '#9FE8F0'; for (const x of [84, 172]) { g.beginPath(); g.arc(x, 62, 16, 0, 7); g.fill(); } }
  return c;
}
