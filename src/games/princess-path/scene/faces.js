// Face decals as textures: one per state, shared by every character (the features sit on clear glass; the skin is the
// head under them). The drawing is in facedraw.js.
import * as THREE from 'three';
import { FACE_STATES, drawFace } from './facedraw.js';

const textures = new Map();
export function faceTexture(state) {
  if (!textures.has(state)) {
    const t = new THREE.CanvasTexture(drawFace(state));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    textures.set(state, t);
  }
  return textures.get(state);
}
export { FACE_STATES };
