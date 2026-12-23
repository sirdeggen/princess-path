// Free play (placeholder until the builder's table is built): see ui/free.js.
export function createFreePlay(g, s) {
  const note = document.createElement('div');
  note.className = 'pp-cardbox';
  note.textContent = 'The builder\'s table';
  s.appendChild(note);
  return { destroy() { note.remove(); }, resize() {} };
}
