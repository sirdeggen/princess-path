// The title: a full-bleed living illustration (SVG, paints in the first frame), the name lettered on a silk banner,
// Audrey on the quay with her lantern, and large picture buttons. Begin without a save; Continue and New game with one.
// The buttons and the banner belong to the WINDOW: shape.js places them from its edges, so a wide window, which crops the
// picture, never takes them away.
import { button } from './buttons.js';
import { audreySvg, bannerOverlay, titleSvg } from './art.js';
import { lightFor } from '../scene/tokens.js';
import { continueLabel } from '../flow.js';
import { hasProgress } from '../progress.js';
import { shapeOf, titleAudrey, titleLayout } from '../shape.js';

export function createTitle(g) {
  const L = lightFor(1);
  const el = document.createElement('div');
  el.className = 'pp-title';
  el.innerHTML = `
    <div class="pp-title-art-wrap land">${titleSvg('landscape', L)}</div>
    <div class="pp-title-art-wrap port">${titleSvg('portrait', L)}</div>
    <div class="pp-title-banner-wrap">${bannerOverlay()}</div>
    <div class="pp-aud-wrap">${audreySvg()}</div>
    <h1 class="pp-sr">Princess Path</h1>`;
  const progress = hasProgress(g.save);
  const put = (b, key) => { b.dataset.slot = key; el.appendChild(b); return b; };
  if (progress) {
    const c = put(button({ icon: 'go', label: 'Continue', kind: 'gold', size: 'primary', aria: 'Continue', onPress: () => g.continueGame() }), 'main');
    const lab = c.querySelector('.pp-lab');
    lab.innerHTML = `Continue<span class="pp-sub">${continueLabel(g.save)}</span>`;
    c.setAttribute('aria-label', `Continue. ${continueLabel(g.save)}`);
    put(button({ icon: 'walkOn', label: 'New game', kind: 'plum', size: 'wide', cls: 'second', aria: 'New game', onPress: () => g.askNewGame() }), 'new');
  } else {
    put(button({ icon: 'go', label: 'Begin', kind: 'gold', size: 'primary', aria: 'Begin', onPress: () => g.begin() }), 'main');
  }
  put(button({ icon: 'free', label: 'Free play', kind: 'plum', size: 'wide', cls: 'second', aria: 'Free play', onPress: () => g.go({ scene: 'free' }) }), 'free');
  put(button({ icon: 'key', label: 'Grown-ups', kind: 'plum', size: 'grown', cls: 'pp-grown', aria: 'Grown-ups', onPress: () => g.go({ scene: 'grownups' }) }), 'grown');
  g.fixAudrey = layout;

  function layout() {
    const { W, H } = g.size(); const S = g.safe;
    const land = W >= H;
    const T = titleLayout(W, H, S, { save: progress });
    const at = (b, r) => { b.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;`; };
    at(el.querySelector('[data-slot=main]'), T.main);
    for (const s of T.second) at(el.querySelector(`[data-slot=${s.id}]`), s);
    at(el.querySelector('[data-slot=grown]'), T.grown);
    const bw = el.querySelector('.pp-title-banner-wrap');
    bw.hidden = !T.banner;
    if (T.banner) {
      const B = T.banner;
      bw.style.cssText = `left:${B.x}px;top:${B.y}px;width:${B.w}px;height:${B.h}px;`;
      // the right end is tied to the beacon in the picture when it is in view; otherwise the cloth hangs from two ropes out of the top of the window
      const tie = bw.querySelector('.tie');
      for (const u of bw.querySelectorAll('.up')) u.style.display = B.tie ? 'none' : '';
      tie.style.display = B.tie ? '' : 'none';
      if (B.tie) { tie.setAttribute('x2', String((B.tie.x - B.x) / B.k)); tie.setAttribute('y2', String((B.tie.y - B.y) / B.k)); }
    }
    const a = titleAudrey(W, H);
    el.style.setProperty('--aud-h', `${a.h.toFixed(0)}px`);
    el.style.setProperty('--aud-b', `${(a.bottom + S.b).toFixed(0)}px`);
    el.dataset.orient = land ? 'land' : 'port';
    el.dataset.shape = shapeOf(W, H);
  }
  layout();
  return { el, layout, destroy: () => el.remove() };
}
