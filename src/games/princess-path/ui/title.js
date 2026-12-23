// The title: a full-bleed living illustration (SVG, paints in the first frame), the name lettered on a silk banner,
// Audrey on the quay with her lantern, and large picture buttons. Begin without a save; Continue and New game with one.
import { button } from './buttons.js';
import { audreySvg, titleSvg } from './art.js';
import { lightFor } from '../scene/tokens.js';
import { continueLabel } from '../flow.js';
import { hasProgress } from '../progress.js';

export function createTitle(g) {
  const L = lightFor(1);
  const el = document.createElement('div');
  el.className = 'pp-title';
  el.innerHTML = `
    <div class="pp-title-art-wrap land">${titleSvg('landscape', L)}</div>
    <div class="pp-title-art-wrap port">${titleSvg('portrait', L)}</div>
    <div class="pp-aud-wrap">${audreySvg()}</div>
    <h1 class="pp-sr">Princess Path</h1>
    <div class="pp-title-btns"></div>`;
  const btns = el.querySelector('.pp-title-btns');
  const progress = hasProgress(g.save);
  const mk = (o) => { const b = button(o); btns.appendChild(b); return b; };
  if (progress) {
    const c = mk({ icon: 'go', label: 'Continue', kind: 'gold', size: 'primary', aria: 'Continue', onPress: () => g.continueGame() });
    const lab = c.querySelector('.pp-lab');
    lab.innerHTML = `Continue<span class="pp-sub">${continueLabel(g.save)}</span>`;
    c.setAttribute('aria-label', `Continue. ${continueLabel(g.save)}`);
    mk({ icon: 'walkOn', label: 'New game', kind: 'plum', size: 'wide', cls: 'second', aria: 'New game', onPress: () => g.askNewGame() });
  } else {
    mk({ icon: 'go', label: 'Begin', kind: 'gold', size: 'primary', aria: 'Begin', onPress: () => g.begin() });
  }
  mk({ icon: 'free', label: 'Free play', kind: 'plum', size: 'wide', cls: 'second', aria: 'Free play', onPress: () => g.go({ scene: 'free' }) });
  const grown = button({ icon: 'key', label: 'Grown-ups', kind: 'plum', size: 'grown', cls: 'pp-grown', aria: 'Grown-ups', onPress: () => g.go({ scene: 'grownups' }) });
  el.appendChild(grown);
  g.fixAudrey = layout;

  function layout() {
    const W = window.innerWidth; const H = window.innerHeight;
    const land = W >= H;
    const scale = land ? Math.max(W / 1600, H / 1000) : Math.max(W / 1000, H / 1600);
    const qTop = land ? (1000 - 800) * scale : (1600 - 1330) * scale; // quay surface height above the bottom edge
    const ah = Math.min(land ? H * 0.31 : H * 0.26, 330);
    el.style.setProperty('--aud-h', `${ah.toFixed(0)}px`);
    el.style.setProperty('--aud-b', `${(qTop - 10).toFixed(0)}px`);
    el.dataset.orient = land ? 'land' : 'port';
  }
  layout();
  return { el, layout, destroy: () => el.remove() };
}
