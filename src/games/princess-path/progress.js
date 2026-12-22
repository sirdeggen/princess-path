/** Saved stars for Princess Path: { unlocked, done } in localStorage. Pure, so tests stay plain Node. */

export function readProgress(raw, levels) {
  const known = new Set(levels.map((level) => level.id));
  const last = levels.length ? levels[levels.length - 1].id : 1;
  const data = raw && typeof raw === 'object' ? raw : {};
  const done = new Set(
    (Array.isArray(data.done) ? data.done : []).filter((id) => Number.isInteger(id) && known.has(id)),
  );
  const furthest = [...done].reduce((max, id) => Math.max(max, id), 0);
  let unlocked = Number(data.unlocked);
  if (!Number.isFinite(unlocked)) unlocked = 1;
  unlocked = Math.max(Math.floor(unlocked), furthest + 1);
  unlocked = Math.min(last, Math.max(1, unlocked));
  return { done, unlocked };
}

export function parseProgress(text, levels) {
  try {
    return readProgress(JSON.parse(text || '{}'), levels);
  } catch {
    return readProgress({}, levels);
  }
}

export function writeProgress(progress) {
  return JSON.stringify({
    unlocked: progress.unlocked,
    done: [...progress.done].sort((a, b) => a - b),
  });
}

/** A finished island earns its star and opens the next one. Surprise islands never count. */
export function recordWin(progress, id, levels) {
  if (!Number.isInteger(id) || !levels.some((level) => level.id === id)) return progress;
  const last = levels[levels.length - 1].id;
  const done = new Set(progress.done);
  done.add(id);
  return { done, unlocked: Math.max(progress.unlocked, Math.min(last, id + 1)) };
}

export function worldDone(progress, world) {
  for (let id = world.first; id <= world.last; id += 1) {
    if (!progress.done.has(id)) return false;
  }
  return true;
}
