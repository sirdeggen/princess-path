// The facet button factory: a chamfered rectangle in two facets with a long hard shadow. Every button is an icon plus
// a word. Built on bindPress, so it acts on pointerdown and never fires twice from one tap.
import { bindPress } from '../../../press.js';
import { icon } from './icons.js';

/**
 * button({ icon, label, kind: 'gold'|'plum'|'coral', size: 'sq72'|'sq84'|'sq64'|'wide'|'big'|..., onPress, aria, repeat })
 * Returns the <button>.
 */
export function button({ icon: ic, label, kind = 'plum', size = 'sq84', onPress, aria, repeat = false, cls = '', portrait = null, short = null } = {}) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `pp-btn ${kind} ${size} ${cls}`.trim();
  b.setAttribute('aria-label', aria || label);
  b.innerHTML = `<span class="pp-face">${ic ? icon(ic) : ''}${portrait ? `<span class="pp-portrait">${portrait}</span>` : ''}<span class="pp-lab">${label}</span></span>`;
  // a shorter word for a phone on its side, where a square button has room for one line only (the name for the screen reader is unchanged)
  if (short) b.querySelector('.pp-lab').dataset.short = short;
  if (onPress) bindPress(b, onPress, { repeat });
  return b;
}

/** Show a button with the small scale-and-fade entrance. */
export function reveal(el) {
  el.hidden = false;
  el.classList.remove('shown');
  void el.offsetWidth;
  el.classList.add('shown');
}
