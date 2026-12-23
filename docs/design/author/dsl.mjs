// Tiny constructors for puzzle data. Cells are [x, y, z].
export const pad = (id, x, y, z) => ({ id, type: 'pad', x, y, z, fixed: true, rot: 0 });
export const block = (id, x, y, z, kind = 'tower') => ({ id, type: 'block', x, y, z, kind });
export const straight = (id, x, y, z, rot = 0, o = {}) => ({ id, type: 'straight', x, y, z, rot, ...o });
export const corner = (id, x, y, z, rot = 0, o = {}) => ({ id, type: 'corner', x, y, z, rot, ...o });
export const tee = (id, x, y, z, rot = 0, o = {}) => ({ id, type: 'tee', x, y, z, rot, ...o });
export const stairs = (id, x, y, z, rot = 0, o = {}) => ({ id, type: 'stairs', x, y, z, rot, ...o });
export const bridge = (id, x, y, z, rot = 1, down = false) => ({ id, type: 'bridge', x, y, z, rot, down });
export const lever = (id, x, y, z, targets, o = {}) => ({ id, type: 'lever', x, y, z, targets, on: false, ...o });
export const lift = (id, x, y, z, high, up = false, o = {}) => ({ id, type: 'lift', x, y, z, high, up, fixed: true, rot: 0, ...o });
export const raft = (id, slots, shape = 'straight', rot = 1, at = 0, o = {}) => ({ id, type: 'raft', slots, shape, rot, at, x: slots[0][0], y: slots[0][1], z: slots[0][2], ...o });
export const walk = (who, from, to) => ({ who, from, to });
