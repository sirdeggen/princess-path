// The road channel: an inlaid strip on each stone with a lamp line. Cool grey-plum when the road is not lit,
// warm gold with a flow of light running away from the walker when it is. The glow stops at the break.
import * as THREE from 'three';
import { SHAPES } from '../rules.js';
import { ROAD } from './tokens.js';
import { cached } from './kit.js';

export const TIME = { value: 0 };
const W = 0.34;

const VERT = `
attribute float aArm;
varying vec2 vUv;
varying float vArm;
void main() { vUv = uv; vArm = aArm; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `
uniform float uGlow; uniform float uTime; uniform float uBase; uniform float uEntry;
uniform vec3 uCool; uniform vec3 uWarm; uniform vec3 uFlow; uniform float uAlpha;
varying vec2 vUv; varying float vArm;
void main() {
  float d = abs(vUv.y - 0.5);
  float edge = smoothstep(0.5, 0.40, d);
  float core = smoothstep(0.13, 0.0, d);
  float sgn = abs(vArm - uEntry) < 0.5 ? -1.0 : 1.0;
  float out_ = uBase + sgn * vUv.x * 2.0;
  float wave = smoothstep(0.55, 1.0, sin((out_ - uTime * 0.8) * 6.2831 * 0.8) * 0.5 + 0.5);
  vec3 c = mix(uCool, uWarm, uGlow);
  c += uFlow * wave * uGlow * 0.55 * edge;
  c += vec3(1.0, 0.9, 0.6) * core * uGlow * 0.42;
  float rim = smoothstep(0.34, 0.5, d);
  c = mix(c, vec3(0.23, 0.11, 0.29), rim * (1.0 - uGlow * 0.55) * 0.7);
  gl_FragColor = vec4(c, edge * uAlpha);
  #include <colorspace_fragment>
}`;

export function channelMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uGlow: { value: 0 }, uTime: TIME, uBase: { value: 0 }, uEntry: { value: -5 }, uCool: { value: new THREE.Color(ROAD.cool) }, uWarm: { value: new THREE.Color(ROAD.warm) }, uFlow: { value: new THREE.Color(ROAD.flow) }, uAlpha: { value: 1 } },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
}

/** Flat strip geometry for a list of directions {dx, dz}: centre square and a strip to each edge. y is the height. */
export function channelGeometry(dirs, y, { w = W, centre = true, reach = 0.5 } = {}) {
  const pos = []; const uv = []; const sign = []; const idx = [];
  const quad = (a, b, c, d, u0, u1, s) => {
    const base = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    uv.push(u0, 0, u0, 1, u1, 1, u1, 0);
    sign.push(s, s, s, s);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const h = w / 2;
  dirs.forEach((d, arm) => {
    // a strip from the centre square edge to the cell edge; local u runs outward
    const nx = -d.dz; const nz = d.dx; // across
    const p = (along, across) => [d.dx * along + nx * across, y, d.dz * along + nz * across];
    quad(p(-h, -h), p(-h, h), p(reach, h), p(reach, -h), 0, reach - h, arm);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aArm', new THREE.Float32BufferAttribute(sign, 1));
  g.setIndex(idx);
  return g;
}

/** The strip mesh for a piece type, at its rot 0. */
export function channelFor(type, y = 0.305) {
  const shape = SHAPES[type === 'bridge' || type === 'raft' ? 'straight' : type];
  const dirs = shape.filter((o) => o.dy === 0).map((o) => ({ dx: o.dx, dz: o.dz }));
  return cached(`ch:${type}:${y}`, () => channelGeometry(dirs, y));
}

/** Stairs: five short lamp strips, one on each step, running up the flight. */
export function stairsChannel(steps = 5, top0 = 0.3, rise = 1) {
  return cached(`ch:stairs:${steps}`, () => {
    const pos = []; const uv = []; const sign = []; const idx = [];
    const run = 1 / steps;
    for (let i = 0; i < steps; i += 1) {
      const z1 = 0.5 - i * run - 0.02; const z0 = 0.5 - (i + 1) * run + 0.02; const y = top0 + ((i + 1) / steps) * rise + 0.004;
      const base = pos.length / 3;
      pos.push(-W / 2, y, z1, -W / 2, y, z0, W / 2, y, z0, W / 2, y, z1);
      const u0 = i / steps * 1.0; const u1 = (i + 1) / steps * 1.0;
      uv.push(u0 * 0.5, 0, u1 * 0.5, 0, u1 * 0.5, 1, u0 * 0.5, 1);
      sign.push(1, 1, 1, 1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aArm', new THREE.Float32BufferAttribute(sign, 1));
    g.setIndex(idx);
    return g;
  });
}
