// The WebGL stage: one renderer, one transparent canvas over the CSS sky layers, an isometric camera, a world group
// that turns in quarter turns while the sun stays put, and a loop that renders on demand.
import * as THREE from 'three';
import { Spring } from './anim.js';

const CAM = 40;

export function createStage(host, { reduced = false, onLost = () => {}, onRestored = () => {} } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pp-gl';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0x000000, 0);
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 1, 160);
  const world = new THREE.Group(); // turns with the yaw
  const pivot = new THREE.Group(); // sits at the footprint centre
  pivot.add(world);
  scene.add(pivot);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x886688, 2);
  const sun = new THREE.DirectionalLight(0xffffff, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun, sun.target);

  const yaw = new Spring(0, { stiffness: 90, damping: 14, critical: reduced });
  const updaters = new Set();
  let view = { W: 1, H: 1, s: 80, cx: 0, cy: 0, focus: new THREE.Vector3() };
  let zoom = 1;
  let dirtyUntil = 0;
  let last = performance.now();
  let raf = 0;
  let stopped = false;
  let lastDraw = 0;
  const frames = [];
  let governor = 0;
  let lost = false;

  const stage = {
    THREE, canvas, renderer, scene, camera, world, pivot, sun, hemi, yaw, reduced,
    get view() { return view; },
    get zoom() { return zoom; },
    set zoom(z) { zoom = z; place(); stage.invalidate(); },
    get lost() { return lost; },
    /** Make sure frames are drawn for the next `ms`. */
    invalidate(ms = 80) { dirtyUntil = Math.max(dirtyUntil, performance.now() + ms); wake(); },
    /** Register fn(dt, now) called every frame while the stage runs; return true to keep the stage drawing at full rate. */
    onFrame(fn) { updaters.add(fn); wake(); return () => updaters.delete(fn); },
    /** Put the focus point of the world at pixel (cx, cy), with s pixels per world unit. */
    setView(v) {
      view = { ...view, ...v };
      place();
      stage.invalidate();
    },
    resize(W, H) {
      view.W = W; view.H = H;
      renderer.setSize(W, H, false);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      place();
      stage.invalidate();
    },
    setYaw(q, instant = false) { yaw.target = q * Math.PI / 2; if (instant) yaw.set(yaw.target); stage.invalidate(1200); },
    /** Light a world with a light set (colours as hex strings). */
    setLight(L, fit = { r: 6, focus: view.focus }) {
      hemi.color.set(L.hemi.sky); hemi.groundColor.set(L.hemi.ground); hemi.intensity = L.hemi.intensity;
      sun.color.set(L.sun.color); sun.intensity = L.sun.intensity;
      const f = fit.focus || view.focus;
      sun.position.set(f.x + L.sun.pos[0], f.y + L.sun.pos[1], f.z + L.sun.pos[2]);
      sun.target.position.set(f.x, f.y, f.z);
      sun.target.updateMatrixWorld();
      const c = sun.shadow.camera;
      c.left = -fit.r; c.right = fit.r; c.top = fit.r; c.bottom = -fit.r; c.near = 1; c.far = 60;
      c.updateProjectionMatrix();
      stage.invalidate();
    },
    /** World point to CSS pixels (after the yaw, the zoom and the view). */
    project(v3) {
      const p = v3.clone().applyMatrix4(world.matrixWorld).project(camera);
      return { x: (p.x * 0.5 + 0.5) * view.W, y: (-p.y * 0.5 + 0.5) * view.H };
    },
    render() { renderer.render(scene, camera); },
    pause() { stopped = true; cancelAnimationFrame(raf); raf = 0; },
    resume() { stopped = false; last = performance.now(); wake(); },
    dispose() { stage.pause(); updaters.clear(); renderer.dispose(); canvas.remove(); document.removeEventListener('visibilitychange', onVis); canvas.removeEventListener('webglcontextlost', onLost_); canvas.removeEventListener('webglcontextrestored', onRest_); },
  };

  function place() {
    const { W, H, s } = view;
    const z = s * zoom;
    camera.left = -W / 2 / z; camera.right = W / 2 / z; camera.top = H / 2 / z; camera.bottom = -H / 2 / z;
    camera.updateProjectionMatrix();
    // the focus point appears at (cx, cy): slide the camera across the picture plane
    const right = new THREE.Vector3(1, 0, -1).normalize();
    const up = new THREE.Vector3(-1, 2, -1).normalize();
    const offR = (view.cx - W / 2) / z;
    const offU = (H / 2 - view.cy) / z;
    const f = view.focus;
    const target = new THREE.Vector3(f.x, f.y, f.z).addScaledVector(right, -offR).addScaledVector(up, -offU);
    camera.position.set(target.x + CAM, target.y + CAM, target.z + CAM);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    pivot.position.set(f.x, 0, f.z);
    world.position.set(0, 0, 0);
    camera.userData.target = target;
  }

  function wake() { if (!raf && !stopped && !document.hidden) raf = requestAnimationFrame(frame); }

  function frame(now) {
    raf = 0;
    if (stopped || document.hidden) return;
    raf = requestAnimationFrame(frame); // first, so a wake() from inside an updater cannot start a second loop
    const dt = Math.min(0.25, Math.max(0.001, (now - last) / 1000));
    last = now;
    let busy = now < dirtyUntil;
    if (yaw.step(dt)) busy = true;
    world.rotation.y = yaw.x;
    for (const fn of updaters) if (fn(dt, now) === true) busy = true;
    const gap = busy ? 0 : (reduced ? 1e9 : 66);
    if (!lost && now - lastDraw >= gap - 2) {
      const t0 = performance.now();
      renderer.render(scene, camera);
      lastDraw = now;
      if (busy) govern(performance.now() - t0, now - lastDraw);
    }
  }

  // Quality governor: if the 95th percentile frame time of 120 busy frames is over 20 ms, step down. Never back up.
  function govern(cost) {
    frames.push(cost);
    if (frames.length < 120) return;
    const sorted = [...frames].sort((a, b) => a - b);
    frames.length = 0;
    if (sorted[Math.floor(sorted.length * 0.95)] <= 20) return;
    governor += 1;
    if (governor <= 3) { ratio = [1.5, 1.25, 1][governor - 1]; renderer.setPixelRatio(Math.min(ratio, window.devicePixelRatio || 1)); renderer.setSize(view.W, view.H, false); }
    else { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  }

  const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else { last = performance.now(); wake(); } };
  const onLost_ = (e) => { e.preventDefault(); lost = true; onLost(); };
  const onRest_ = () => { lost = false; stage.invalidate(300); onRestored(); };
  document.addEventListener('visibilitychange', onVis);
  canvas.addEventListener('webglcontextlost', onLost_);
  canvas.addEventListener('webglcontextrestored', onRest_);
  wake();
  return stage;
}
