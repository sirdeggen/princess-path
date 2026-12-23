// Water: a big plane whose colour runs shallow to deep, with a column of sun glitter below the sun, fading into the
// fog colour at the far edge so it melts into the CSS sky. Also the cloud sea of the two high chapters.
import * as THREE from 'three';
import { TIME } from './glow.js';
import { mix } from './tokens.js';

export function waterPlane(L, { y = -1.4, size = 60, centre = { x: 0, z: 0 }, alpha = 0.86, sunLine = 0 } = {}) {
  const [shallow, deep] = L.water;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: TIME, uShallow: { value: new THREE.Color(shallow) }, uDeep: { value: new THREE.Color(deep) }, uSun: { value: new THREE.Color(L.body.color) },
      uFog: { value: new THREE.Color(L.fog) }, uCentre: { value: new THREE.Vector2(centre.x, centre.z) }, uSunLine: { value: sunLine }, uAlpha: { value: alpha }, uSize: { value: size }, uSky: { value: new THREE.Color(L.sky[2]) }, uHorizonPx: { value: 300 }, uResY: { value: 768 },
    },
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      uniform float uTime; uniform vec3 uShallow; uniform vec3 uDeep; uniform vec3 uSun; uniform vec3 uFog; uniform vec2 uCentre; uniform float uSunLine; uniform float uAlpha; uniform float uSize; uniform vec3 uSky; uniform float uHorizonPx; uniform float uResY;
      varying vec3 vW;
      void main() {
        vec2 xz = vW.xz - uCentre;
        float d = length(xz);
        vec3 base = mix(uShallow, uDeep, smoothstep(2.0, 11.0, d));
        float across = (xz.x - xz.y) * 0.7071;
        float up = -(xz.x + xz.y) * 0.7071;
        // low-poly facets: a square lattice cut on its diagonal, each triangle a slightly different tone, drifting slowly
        vec2 p = xz * 0.55 + vec2(uTime * 0.035, uTime * 0.02);
        vec2 cell = floor(p); vec2 f = fract(p);
        float tri = (f.x + f.y > 1.0) ? 1.0 : 0.0;
        vec2 h = cell + tri * vec2(17.0, 31.0);
        float id = fract(sin(dot(h, vec2(12.9898, 78.233))) * 43758.5453);
        float tone = (id - 0.5) * 0.16;
        float twinkle = smoothstep(0.82, 1.0, fract(id * 7.0 + uTime * 0.06 * (0.5 + id)));
        float ripple = sin(up * 13.0 + sin(across * 1.7 + uTime * 0.5) * 0.5 + uTime * 0.9) * 0.5 + 0.5;
        float dash = smoothstep(0.35, 0.8, sin(across * 9.0 + up * 2.3 + uTime * 0.4) * 0.5 + 0.5);
        float stripe = smoothstep(0.9, 1.0, ripple) * dash;
        float gd = (across - uSunLine) / 0.8;
        float glitter = exp(-gd * gd) * smoothstep(-4.5, 3.0, up) * (1.0 - smoothstep(5.0, 14.0, up));
        vec3 col = base * (1.0 + tone) + stripe * uSun * 0.75 * glitter + twinkle * uSun * 0.16 * glitter;
        // far water melts into the haze of the horizon; the line along the camera's far side (north-west) is the fog edge
        float far = dot(normalize(vec2(-1.0, -1.0)), xz);
        float haze = smoothstep(uSize * 0.18, uSize * 0.42, far);
        col = mix(col, uFog, smoothstep(10.0, 28.0, d) * 0.5 + haze * 0.55);
        float yTop = uResY - gl_FragCoord.y;
        float band = 0.09 * uResY;
        float below = smoothstep(uHorizonPx, uHorizonPx + band, yTop);
        col = mix(uFog, col, mix(0.55, 1.0, below));
        float a = uAlpha * (1.0 - smoothstep(uSize * 0.36, uSize * 0.5, d)) * below;
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 1, 1), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(centre.x, y, centre.z);
  m.renderOrder = 0;
  return m;
}

/** A ripple ring that expands and fades where something touches the water. */
export function rippleRing() {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 24), new THREE.MeshBasicMaterial({ color: '#FFF4E6', transparent: true, opacity: 0, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.userData.t = 1;
  m.userData.start = (x, y, z) => { m.position.set(x, y, z); m.userData.t = 0; };
  m.userData.tick = (dt) => { if (m.userData.t >= 1) { m.material.opacity = 0; return false; } m.userData.t = Math.min(1, m.userData.t + dt / 1.1); const k = m.userData.t; m.scale.setScalar(1 + k * 3.4); m.material.opacity = 0.5 * (1 - k); return true; };
  return m;
}

/** The cloud sea of the two high chapters: a gradient that melts into the sky at the horizon, with soft cloud layers
 *  drifting over it. */
export function cloudSea(L, { y = -2.6, size = 70 } = {}) {
  const g = new THREE.Group();
  const [a, b] = L.cloud;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: TIME, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uFog: { value: new THREE.Color(L.fog) }, uCentre: { value: new THREE.Vector2() }, uHorizonPx: { value: 300 }, uResY: { value: 768 } },
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec3 uFog; uniform vec2 uCentre; uniform float uHorizonPx; uniform float uResY;
      varying vec3 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 xz = vW.xz - uCentre;
        float up = -(xz.x + xz.y) * 0.7071;
        float n = noise(xz * 0.28 + vec2(uTime * 0.012, uTime * 0.007)) * 0.6 + noise(xz * 0.7 - vec2(uTime * 0.02, 0.0)) * 0.4;
        float cloud = smoothstep(0.42, 0.78, n);
        vec3 col = mix(uB, uA, smoothstep(-6.0, 8.0, up));
        col = mix(col, uFog, cloud * 0.55);
        // far windows and lanterns of the valleys, seen through the thin places of the cloud
        vec2 lc = xz * 1.7; vec2 lf = fract(lc) - 0.5; float lh = hash(floor(lc));
        float lamp = step(0.9, lh) * smoothstep(0.2, 0.0, length(lf)) * (1.0 - cloud * 0.8) * (0.7 + 0.3 * sin(uTime * 1.6 + lh * 60.0));
        col += vec3(1.0, 0.72, 0.38) * lamp * 0.85;
        float yTop = uResY - gl_FragCoord.y;
        float band = 0.10 * uResY;
        float below = smoothstep(uHorizonPx, uHorizonPx + band, yTop);
        col = mix(uFog, col, mix(0.5, 1.0, below));
        gl_FragColor = vec4(col, below);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  m.rotation.x = -Math.PI / 2; m.position.y = y;
  g.add(m);
  g.userData.mat = mat;
  g.userData.tick = () => false;
  return g;
}

/** A cloud sea for any chapter: the two high chapters have their own colours, the others take them from their haze. */
export function cloudSeaFor(L, opts) {
  const cloud = L.cloud || [mix(L.fog, '#FFFFFF', 0.4), mix(L.fog, L.stone.shade, 0.5)];
  return cloudSea({ ...L, cloud }, opts);
}
/** Keep the cloud sea's horizon in step with the screen. */
export function cloudHorizon(sea, H, ratio, share = 0.3) {
  const u = sea.userData.mat.uniforms; u.uHorizonPx.value = share * H * ratio; u.uResY.value = H * ratio;
}
