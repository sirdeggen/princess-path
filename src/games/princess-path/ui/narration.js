// The narration bar: every spoken line is also shown here (aria-live), with the speaker's name chip and face when a
// character talks. Tap the speaker to hear it again. Voice never gates anything: lines show at once and speech is
// best effort (it can be off, missing or slow).
import { button } from './buttons.js';
import { line, nameOf } from '../story.js';
import { portrait } from '../scene/facedraw.js';
import { CAST } from '../../../cast.js';

export function createNarration(host, { voice, getMode, onSpeaking = () => {} }) {
  const el = document.createElement('div');
  el.className = 'pp-narr quiet';
  el.innerHTML = '<div class="face"></div><div class="body"><div class="who"><span class="chip"></span></div><p class="text" role="status" aria-live="polite"></p></div>';
  const spk = button({ icon: 'speaker', label: 'Hear', kind: 'plum', size: 'sq64', cls: 'spk', aria: 'Hear the line again', onPress: () => n.repeat() });
  el.prepend(spk);
  host.appendChild(el);
  // the bar's height is shared with the controls that sit above it (Go on, Next, the friend), so words never cover them
  const root = host.closest('.pp') || host.parentElement;
  if (typeof ResizeObserver === 'function' && root) new ResizeObserver(() => { root.style.setProperty('--narr-h', `${Math.ceil(el.offsetHeight)}px`); }).observe(el);
  const textEl = el.querySelector('.text');
  const chip = el.querySelector('.chip');
  const faceEl = el.querySelector('.face');
  let current = null;
  let token = 0;
  let timers = [];
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  const n = {
    el,
    get current() { return current; },
    /** Show a line (id, or { text, who }) and speak it. Resolves when the voice is done or after a reading time. */
    say(what, { speak = true } = {}) {
      const l = typeof what === 'string' ? line(what) : what;
      if (!l) return Promise.resolve();
      current = l;
      const my = ++token;
      textEl.textContent = l.text;
      const who = l.who && l.who !== 'narrator' ? l.who : null;
      el.classList.toggle('says', Boolean(who));
      chip.textContent = who ? nameOf(who) : '';
      faceEl.replaceChildren();
      if (who) { try { faceEl.appendChild(portrait(who, CAST[who].hair, 88)); } catch { /* the chip is enough */ } }
      el.classList.remove('quiet');
      return new Promise((resolve) => {
        const reading = 900 + l.text.length * 55;
        let done = false;
        const finish = () => { if (done) return; done = true; if (my === token) onSpeaking(null); resolve(); };
        timers.push(setTimeout(finish, reading + 4000));
        if (speak && l.spoken !== false && getMode() === 'all' && voice) {
          onSpeaking(who || 'narrator');
          const p = voice.speak(l.text, { who: l.who || 'narrator', respell: { Evenlight: 'even light' } });
          p.then(finish, finish);
          timers.push(setTimeout(() => { if (my === token) onSpeaking(null); }, reading));
        } else timers.push(setTimeout(finish, Math.min(reading, 1600)));
      });
    },
    /** A line that leaves the bar again a moment after it was said, so it never sits over a control (free play). */
    async sayBrief(what, ms = 2600) {
      const l = typeof what === 'string' ? line(what) : what;
      await n.say(what);
      if (l && current === l) timers.push(setTimeout(() => { if (current === l) n.hide(); }, ms));
    },
    /** Play lines one after another. A later say() or cancel() stops the rest. */
    async sequence(ids, { gap = 250 } = {}) {
      const run = ++n.seq;
      for (const id of ids) {
        if (run !== n.seq) return false;
        await n.say(id);
        if (run !== n.seq) return false;
        await new Promise((r) => timers.push(setTimeout(r, gap)));
      }
      return run === n.seq;
    },
    seq: 0,
    repeat() { if (current) { voice?.cancel(); n.say(current); } },
    cancel() { n.seq += 1; token += 1; clearTimers(); voice?.cancel(); onSpeaking(null); },
    hide() { el.classList.add('quiet'); },
    show() { el.classList.remove('quiet'); },
    set(text) { textEl.textContent = text; el.classList.remove('quiet', 'says'); current = { text, who: 'narrator' }; },
    destroy() { n.cancel(); el.remove(); },
  };
  return n;
}
