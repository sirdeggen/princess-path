// The corner buttons every screen shares: Home (always top left, 72 px), Sound (three states), Kingdom, Skip.
import { button } from './buttons.js';

export function homeButton(g) {
  const b = button({ icon: 'home', label: 'Home', kind: 'coral', size: 'sq72', cls: 'pp-home', onPress: () => { g.flush(); g.onHome(); } });
  return b;
}

const SOUND_NEXT = { all: 'novoice', novoice: 'silent', silent: 'all' };
const SOUND_UI = { all: { icon: 'sound', label: 'Sound' }, novoice: { icon: 'noVoice', label: 'No voice' }, silent: { icon: 'silent', label: 'Silent' } };

export function soundButton(g) {
  const b = button({ icon: 'sound', label: 'Sound', kind: 'plum', size: 'sq64', aria: 'Sound: everything. Tap to change.', onPress: () => {
    g.save.settings.sound = SOUND_NEXT[g.save.settings.sound] || 'all';
    g.persist();
    g.applySound();
    paint();
    if (g.save.settings.sound === 'silent') g.narr.cancel();
    g.sfx.tick();
  } });
  const paint = () => {
    const s = SOUND_UI[g.save.settings.sound] || SOUND_UI.all;
    b.querySelector('.pp-face').innerHTML = `${''}`;
    b.innerHTML = '';
    const fresh = button({ icon: s.icon, label: s.label, kind: 'plum', size: 'sq64' });
    b.innerHTML = fresh.innerHTML;
    b.setAttribute('aria-label', `${s.label}${g.save.settings.sound === 'all' ? ': everything' : ''}. Tap to change.`);
  };
  paint();
  return b;
}

export function kingdomButton(g, onPress) {
  return button({ icon: 'kingdom', label: 'Kingdom', kind: 'plum', size: 'sq84', cls: 'tight', onPress });
}

export function skipButton(onPress) {
  return button({ icon: 'skip', label: 'Skip', kind: 'plum', size: 'sq72', onPress });
}
