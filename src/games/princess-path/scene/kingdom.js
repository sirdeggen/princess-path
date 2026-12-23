// Evenlight on the table: the model of the whole kingdom in the Queen's map room. It is what Audrey builds (each beacon
// she lights stays lit here, each gift stands where it belongs, friends wave or wait with a pennant) and the resting
// scene (the chapter just lit at the centre, 1.6 times larger, Audrey on the table edge).
import * as THREE from 'three';
import { createKit, shade } from './kit.js';
import { box } from './build.js';
import { cone, cyl, lam } from './set.js';
import { makeFigure, glowTexture } from './figures.js';
import { lightFor, mix as mixHex } from './tokens.js';
import { CHAPTERS } from '../story.js';
import * as P from '../progress.js';
import { ISO } from '../fit.js';
import { easeInOut } from './anim.js';

export const PLACES = {
  0: { x: -3.2, z: -2.1 }, 1: { x: -2.7, z: 1.5 }, 2: { x: -1.2, z: -0.7 }, 3: { x: 1.3, z: 1.3 }, 4: { x: 2.3, z: -1.5 }, 5: { x: 0.0, z: -3.0 },
};
const R = 4.5;
// how she rests, chapter by chapter: waving to Hugh, kneeling by the terraces, quiet at the lake, thinking at the tower, tired and glad at the peak
const REST_POSE = { 1: 'wave', 2: 'kneel', 3: 'idle', 4: 'thinking', 5: 'tired' };

/** The table cloth: linen in the chapter's light with an embroidered border and a gold compass, so the model stands on cloth, not on a plain disc. */
function cloth(L) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  const base = L.stone.top; const rim = L.stone.shade; const lit = L.stone.lit;
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  // woven grain
  for (let i = 0; i < 260; i += 1) { g.fillStyle = `rgba(120,70,70,${0.015 + (i % 4) * 0.01})`; g.fillRect(0, i * 4, 1024, 1); g.fillRect(i * 4, 0, 1, 1024); }
  g.translate(512, 512);
  // embroidered border bands
  const ring = (r, w, col, a = 1) => { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; };
  ring(498, 26, rim, 0.9); ring(462, 6, '#E8A93A'); ring(446, 3, '#E8A93A', 0.7);
  for (let i = 0; i < 48; i += 1) { g.save(); g.rotate((i * Math.PI * 2) / 48); g.fillStyle = i % 2 ? lit : '#E8A93A'; g.beginPath(); g.moveTo(0, -482); g.lineTo(8, -470); g.lineTo(0, -458); g.lineTo(-8, -470); g.closePath(); g.fill(); g.restore(); }
  // a gold compass in the middle, under the model
  for (let i = 0; i < 8; i += 1) { g.save(); g.rotate((i * Math.PI) / 4); g.beginPath(); g.moveTo(0, -(i % 2 ? 250 : 400)); g.lineTo(20, -52); g.lineTo(0, 0); g.lineTo(-20, -52); g.closePath(); g.fillStyle = i % 2 ? 'rgba(232,169,58,0.22)' : 'rgba(232,169,58,0.34)'; g.fill(); g.restore(); }
  ring(300, 4, '#E8A93A', 0.5); ring(180, 3, '#E8A93A', 0.45);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** One miniature, about 1.4 units across, built in the chapter's own colours. */
export function miniature(n) {
  const L = lightFor(n);
  const kit = createKit(L);
  const g = new THREE.Group();
  const out = { group: g, flameSprite: null, coal: null, giftAt: new THREE.Vector3(), friendAt: new THREE.Vector3(), beamBase: null };
  const add = (o) => { g.add(o); return o; };
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 0.18, n === 3 ? 12 : 7), n === 1 ? lam('#E3A98C') : n === 5 ? lam('#F3EDF7') : kit.plinth);
  mound.position.y = 0.09; add(mound);
  let beaconAt = new THREE.Vector3(0, 1.4, 0);
  if (n === 1) {
    add(box(1.5, 0.08, 0.5, kit.stoneFlat, 0, 0.18, 0.2));
    for (const x of [-0.55, -0.15]) { add(box(0.28, 0.2, 0.24, kit.wall, x, 0.26, -0.18)); const r = cone(0.22, 0.14, 4, kit.roof); r.position.set(x, 0.55, -0.18); r.rotation.y = Math.PI / 4; add(r); }
    const lh = new THREE.Group();
    [['#FFF4E6', 0], ['#F26B5B', 1], ['#FFF4E6', 2], ['#F26B5B', 3]].forEach(([c, i]) => { const d = cyl(0.14 - i * 0.015, 0.16 - i * 0.015, 0.22, 8, lam(c)); d.position.y = 0.11 + i * 0.22; lh.add(d); });
    const lr = cyl(0.1, 0.1, 0.12, 8, kit.glassNight); lr.position.y = 1.0; lh.add(lr); const rf = cone(0.14, 0.14, 8, kit.roof); rf.position.y = 1.13; lh.add(rf);
    lh.position.set(0.5, 0.18, 0.2); add(lh); beaconAt.set(0.5, 1.4, 0.2);
    out.giftAt.set(0.0, 0.28, 0.4); out.friendAt.set(-0.55, 0.22, 0.5);
  } else if (n === 2) {
    for (let i = 0; i < 3; i += 1) { add(box(1.5 - i * 0.35, 0.14, 1.1 - i * 0.2, i % 2 ? kit.stoneAltFlat : kit.wall, 0, 0.2 + i * 0.16, -0.1 - i * 0.05)); }
    for (const [x, y, z] of [[-0.45, 0.44, 0.15], [0.4, 0.3, 0.35], [0.15, 0.62, -0.1]]) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), lam('#FFB5A3')); t.position.set(x, y + 0.14, z); add(t); add(box(0.04, 0.12, 0.04, kit.trunk, x, y, z)); }
    const tw = cyl(0.14, 0.18, 0.7, 8, kit.wall); tw.position.set(0.2, 0.95, -0.2); add(tw); const rf = cone(0.22, 0.2, 8, lam('#F5A27A')); rf.position.set(0.2, 1.4, -0.2); add(rf);
    const wl = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 4, 12), kit.wood); wl.position.set(-0.75, 0.4, 0.0); wl.rotation.y = Math.PI / 2; add(wl);
    beaconAt.set(0.2, 1.3, -0.2); out.giftAt.set(-0.2, 0.5, 0.5); out.friendAt.set(0.5, 0.35, 0.5);
  } else if (n === 3) {
    const lake = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.03, 12), lam('#3FB6B0')); lake.position.set(0.0, 0.2, 0.1); add(lake);
    for (let i = 0; i < 6; i += 1) { const a = i * 1.05; const pd = cyl(0.08, 0.08, 0.01, 6, kit.leaf); pd.position.set(Math.cos(a) * 0.4, 0.225, Math.sin(a) * 0.4 + 0.1); add(pd); }
    for (let i = 0; i < 5; i += 1) { const rd = cone(0.015, 0.4, 4, kit.leaf); rd.position.set(-0.65 + i * 0.04, 0.4, -0.4); add(rd); }
    for (const [x, z] of [[-0.12, -0.12], [0.12, -0.12], [0.12, 0.12], [-0.12, 0.12]]) { const p = cyl(0.03, 0.04, 0.4, 6, kit.cream); p.position.set(0.55 + x, 0.4, -0.3 + z); add(p); }
    const tw = cyl(0.1, 0.13, 0.55, 8, lam('#FFFBF3')); tw.position.set(0.55, 0.85, -0.3); add(tw); const rf = cone(0.18, 0.18, 8, lam('#1F8F90')); rf.position.set(0.55, 1.22, -0.3); add(rf);
    beaconAt.set(0.55, 1.15, -0.3); out.giftAt.set(0.0, 0.28, 0.1); out.friendAt.set(-0.5, 0.22, 0.5);
  } else if (n === 4) {
    for (let i = 0; i < 6; i += 1) { const w = 0.6 - i * 0.04; add(box(w, 0.26, w, i % 2 ? kit.plum : kit.plumLight, 0, 0.18 + i * 0.26, 0)); add(box(0.06, 0.12, 0.02, kit.glassNight, 0, 0.3 + i * 0.26, w / 2 + 0.005)); }
    const sp = cone(0.34, 0.7, 8, kit.roof); sp.position.y = 1.95; add(sp);
    const br = box(1.2, 0.05, 0.1, kit.wall, 0, 0.9, 0.0); br.rotation.y = Math.PI / 4; add(br);
    beaconAt.set(0, 1.6, 0); out.giftAt.set(0.55, 0.32, 0.3); out.friendAt.set(-0.55, 0.22, 0.5);
  } else {
    const pk = cone(0.7, 1.4, 5, lam('#E8DFF2')); pk.position.y = 0.9; add(pk);
    const pk2 = cone(0.45, 0.9, 5, lam('#B9A6D6')); pk2.position.set(-0.6, 0.65, 0.2); add(pk2);
    const tw = cyl(0.11, 0.14, 0.4, 8, kit.wall); tw.position.set(0, 1.8, 0); add(tw); const rf = cone(0.17, 0.16, 8, lam('#FFC857')); rf.position.set(0, 2.1, 0); add(rf);
    beaconAt.set(0, 2.0, 0); out.giftAt.set(0.5, 0.55, 0.5); out.friendAt.set(-0.2, 0.2, 0.7);
  }
  // beacon: a cold coal, or a flame with a halo and a slow beam
  const coal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: '#4B3A70' })); coal.position.copy(beaconAt); add(coal);
  const fl = new THREE.Group(); fl.position.copy(beaconAt);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: '#FFE9A8' })); core.scale.set(0.9, 1.3, 0.9); fl.add(core);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFC857', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(1.5, 1.5, 1); fl.add(halo);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(0.3, 2.6, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#FFE9A8', transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.z = Math.PI / 2; beam.position.x = 1.3; const bp = new THREE.Group(); bp.add(beam); fl.add(bp);
  fl.visible = false; add(fl);
  out.setLit = (on) => { fl.visible = on; coal.visible = !on; };
  out.tick = (t) => { if (fl.visible) { core.scale.set(0.9 + Math.sin(t * 30) * 0.06, 1.3 + Math.sin(t * 21) * 0.1, 0.9); halo.material.opacity = 0.7 + Math.sin(t * 7) * 0.12; bp.rotation.y = t * 0.15 + n; } };
  out.beaconAt = beaconAt;
  shade(g, true, true);
  return out;
}

function boat(L) {
  const g = new THREE.Group();
  g.add(box(0.14, 0.05, 0.3, lam('#C8465A'), 0, 0, 0));
  const s = new THREE.Mesh(new THREE.BufferGeometry(), lam(L.roof, { side: THREE.DoubleSide }));
  s.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.07, 0, 0, 0.36, 0, 0.16, 0.07, 0], 3)); s.geometry.setIndex([0, 1, 2]); s.geometry.computeVertexNormals();
  g.add(s, box(0.012, 0.36, 0.012, lam('#FFF4E6'), 0, 0.05, 0));
  return g;
}

export function createKingdomVista(stage, kind, opts) {
  const { W: W0, H: H0, save, reduced } = opts;
  const n0 = opts.chapter || 1;
  const L = lightFor(n0);
  const kit = createKit(L); kit.reduced = reduced;
  const root = new THREE.Group(); stage.world.add(root);
  const ambient = new THREE.Group(); stage.scene.add(ambient);
  const minis = {}; const figures = [];
  const ticks = [];
  let yawTurns = 0;
  const focus = new THREE.Vector3(0, 0.3, 0);

  // the table: a walnut drum with a gold rim, under a cloth in the chapter's light
  const wood = lam(mixHex('#5A2A3A', L.stone.shade, 0.35));
  const top = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.15, 0.36, 40), [wood, new THREE.MeshLambertMaterial({ map: cloth(L) }), wood]);
  top.position.y = -0.18; top.receiveShadow = true; top.castShadow = true; root.add(top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.02, 0.07, 5, 48), lam('#E8A93A')); rim.rotation.x = Math.PI / 2; rim.position.y = -0.02; root.add(rim);
  const leg = cyl(0.7, 1.1, 2.6, 8, wood); leg.position.y = -1.7; leg.castShadow = true; root.add(leg);
  // the map room is a terrace of the castle at that chapter's hour: long flagstones in the chapter's own stone, the table's shadow
  // and a pool of low light, melting into the haze where the sky begins
  const floorMat = new THREE.ShaderMaterial({
    uniforms: { uFog: { value: new THREE.Color(L.fog) }, uA: { value: new THREE.Color(mixHex(L.stone.top, '#FFF1E0', 0.25)) }, uB: { value: new THREE.Color(mixHex(L.stone.lit, L.stone.top, 0.45)) }, uJoint: { value: new THREE.Color(mixHex(mixHex(L.stone.shade, L.stone.lit, 0.55), '#7A4A6A', 0.2)) }, uGold: { value: new THREE.Color('#E8A93A') }, uSun: { value: new THREE.Color(L.sun.color) }, uHorizonPx: { value: 260 }, uResY: { value: 768 } },
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uFog; uniform vec3 uA; uniform vec3 uB; uniform vec3 uJoint; uniform vec3 uGold; uniform vec3 uSun; uniform float uHorizonPx; uniform float uResY; varying vec3 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 sc = vec2(0.42, 0.8);
        vec2 p = vW.xz * sc; p.x += mod(floor(p.y), 2.0) * 0.5;
        vec2 c = floor(p); vec2 f = fract(p);
        float h = hash(c);
        vec3 col = mix(uA, uB, h * 0.85);
        vec2 d = min(f, 1.0 - f) / sc;
        float jt = smoothstep(0.015, 0.075, min(d.x, d.y));
        col += 0.07 * (1.0 - smoothstep(0.0, 0.2, f.y)) * jt;
        col = mix(uJoint, col, jt);
        float r = length(vW.xz);
        col = mix(col, uGold, smoothstep(0.1, 0.0, abs(r - 7.2)) * 0.45);
        col = mix(col, col * (uSun * 0.5 + 0.7), 0.5 * smoothstep(12.0, 2.0, r));
        float sh = smoothstep(6.6, 3.4, length(vW.xz - vec2(1.4, -1.0))) * 0.4; col *= 1.0 - sh;
        float yTop = uResY - gl_FragCoord.y; float below = smoothstep(uHorizonPx, uHorizonPx + 0.12 * uResY, yTop);
        col = mix(uFog, col, mix(0.3, 1.0, below));
        gl_FragColor = vec4(col, below);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = -2.56; floor.renderOrder = -1; root.add(floor);
  // two standing lanterns on the terrace, in the foreground, so the room has its own warm light
  const posts = [];
  for (const [x, z] of [[6.4, 5.0], [-7.2, -3.0], [3.2, -8.0]]) {
    const post = new THREE.Group();
    post.add(cyl(0.07, 0.1, 1.5, 6, lam('#4B2A3A'))); post.children[0].position.y = 0.75;
    const cap = cone(0.3, 0.26, 6, lam('#E8A93A')); cap.position.y = 1.9; post.add(cap);
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 6), new THREE.MeshBasicMaterial({ color: '#FFE9A8' })); lg.position.y = 1.55; post.add(lg);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFC857', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(3.2, 3.2, 1); halo.position.y = 1.55; post.add(halo);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.2, 20), new THREE.MeshBasicMaterial({ color: '#FFC857', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.02; post.add(pool);
    post.position.set(x, -2.56, z); root.add(post); posts.push(halo);
  }
  // the sea, the hills
  const sea = new THREE.Mesh(new THREE.CircleGeometry(2.6, 10), lam('#2BB0A8')); sea.rotation.x = -Math.PI / 2; sea.position.set(-3.0, 0.015, 2.4); root.add(sea);
  const sea2 = new THREE.Mesh(new THREE.CircleGeometry(1.5, 8), lam('#3FB6B0')); sea2.rotation.x = -Math.PI / 2; sea2.position.set(-2.4, 0.02, 1.6); root.add(sea2);
  const land = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.9, 0.12, 9), lam('#6FAF9A')); land.position.set(0.6, 0.06, -0.8); land.scale.z = 0.8; land.receiveShadow = true; root.add(land);
  for (const [x, z, r, h, c] of [[-2.9, -2.5, 1.3, 0.9, '#8E5AA8'], [1.0, -3.0, 1.6, 1.2, '#6B3F8F'], [3.0, -0.8, 1.0, 0.6, '#6FAF9A']]) { const hl = cone(r, h, 7, lam(c)); hl.position.set(x, h / 2, z); hl.castShadow = true; root.add(hl); }
  // the castle on its hill, far left
  const castle = new THREE.Group();
  castle.add(box(0.7, 0.55, 0.5, kit.wall, 0, 0.55, 0), box(0.3, 0.9, 0.3, kit.wallShade, 0.4, 0.4, 0));
  const cr = cone(0.26, 0.3, 8, kit.roof); cr.position.set(0.4, 1.45, 0); castle.add(cr); const cr2 = cone(0.3, 0.3, 4, kit.roof); cr2.position.set(-0.1, 1.2, 0); cr2.rotation.y = Math.PI / 4; castle.add(cr2);
  castle.add(box(0.1, 0.14, 0.02, kit.glass, 0.4, 1.0, 0.16));
  castle.position.set(PLACES[0].x, 0.35, PLACES[0].z); shade(castle); root.add(castle);
  // the path of pale stones through all five
  const pts = [0, 1, 2, 3, 4, 5].map((i) => new THREE.Vector3(PLACES[i].x + (i === 0 ? 0.6 : 0), 0.14, PLACES[i].z + (i === 0 ? 0.3 : 0.9)));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  for (let i = 0; i < 54; i += 1) { const p = curve.getPoint(i / 53); const st = box(0.17, 0.03, 0.17, i % 2 ? kit.stoneFlat : kit.stoneAltFlat, p.x, 0.0, p.z); st.position.y = 0.13; st.rotation.y = i * 0.7; root.add(st); }
  // the miniatures
  const proxies = [];
  CHAPTERS.forEach((c) => {
    const m = miniature(c.n);
    m.group.position.set(PLACES[c.n].x, 0.0, PLACES[c.n].z);
    root.add(m.group);
    minis[c.n] = m;
    m.setLit(P.beacons(save).includes(c.n));
    // gift and friend
    const helped = P.isSolved(save, c.help);
    const gm = giftMini(c.n, kit);
    gm.position.copy(m.giftAt); gm.visible = helped; m.group.add(gm);
    const person = makeFigure(c.helper, kit); person.group.scale.setScalar(0.3); person.group.position.copy(m.friendAt); person.setPose(helped ? 'wave' : 'idle'); person.faceTo = Math.PI / 4;
    m.group.add(person.group); figures.push(person);
    const flag = new THREE.Group(); flag.add(box(0.02, 0.5, 0.02, kit.wood, 0, 0, 0));
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), lam(helped ? '#F26B5B' : '#8E5AA8', { side: THREE.DoubleSide })); cloth.position.set(0.12, 0.42, 0); flag.add(cloth);
    flag.position.copy(m.friendAt).add(new THREE.Vector3(0.28, 0, 0)); flag.visible = Boolean(save.crossing[c.n]) || helped; m.group.add(flag);
    m.flag = flag; m.person = person; m.helped = helped;
    const pr = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); pr.position.set(PLACES[c.n].x, 0.6, PLACES[c.n].z); pr.userData.chapter = c.n; root.add(pr); proxies.push(pr);
  });
  // one boat on the sea for each beacon that is lit
  P.beacons(save).forEach((n, i) => { const b = boat(L); b.position.set(-3.4 + i * 0.65, 0.03, 2.7 - (i % 2) * 0.9); b.rotation.y = 0.8 - i * 0.2; root.add(b); ticks.push((dt, t) => { b.position.y = 0.03 + Math.sin(t * 1.2 + i) * 0.012; return false; }); });
  // Audrey on the table edge in the resting scene
  let audrey = null;
  if (kind === 'rest') { audrey = makeFigure('audrey', kit); audrey.setPose(REST_POSE[n0] || 'idle'); figures.push(audrey); root.add(audrey.group); audrey.faceTo = Math.PI / 4; }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.03, 5, 32), new THREE.MeshBasicMaterial({ color: '#FFC857', transparent: true, opacity: 0.9, depthTest: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; ring.visible = false; ring.renderOrder = 6; root.add(ring);
  // Ember over the first dark beacon, only when she opened the model from Continue
  const spark = P.beacons(save).length < 5 ? new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFC857', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })) : null;
  if (spark && opts.chapter) { const next = Math.min(5, P.beacons(save).length + 1); const m = minis[next]; spark.scale.setScalar(0.35); spark.position.copy(m.group.position).add(m.beaconAt).add(new THREE.Vector3(0, 0.55, 0)); root.add(spark); spark.userData.base = spark.position.y; }

  // light: golden window light from the left
  ambient.add(new THREE.Group());

  let view = { s: 100, zoom: 1, cx: 0, cy: 0 };
  let moving = null;
  const target = { fx: 0, fz: 0, zoom: 1 };
  function layout(W, H) {
    const portrait = H > W;
    const sFit = Math.min((W * 0.9) / (2 * R), (H * (kind === 'rest' ? 0.6 : 0.66)) / (2 * R * 0.577 + 1.2)) * (kind === 'rest' ? (portrait ? 1.0 : 0.98) : 1);
    view.s = sFit;
    stage.setView({ W, H, s: sFit, cx: kind === 'rest' && !portrait ? W * 0.6 : W / 2, cy: kind === 'rest' ? H * (portrait ? 0.4 : 0.43) : H * 0.5, focus });
    stage.resize(W, H);
    stage.pivot.position.set(0, 0, 0); root.position.set(0, 0, 0);
    stage.setLight(L, { r: 8, focus });
    floorMat.uniforms.uHorizonPx.value = (kind === 'rest' ? 0.3 : 0.28) * H * stage.renderer.getPixelRatio(); floorMat.uniforms.uResY.value = H * stage.renderer.getPixelRatio();
    const zoom = kind === 'rest' ? (portrait ? 1.0 : 1.08) : 1;
    if (audrey) {
      const u = sFit * ISO * zoom;
      const k = Math.max(0.5, Math.min(2.6, (portrait ? 0.17 : 0.21) * H / (1.7 * u)));
      audrey.group.scale.setScalar(k);
      // on the rim of the table in the foreground, clear of the place that was just lit
      audrey.group.position.set(portrait ? (W < 600 ? 0.9 : -1.2) : -3.7, 0, portrait ? (W < 600 ? 4.3 : 4.1) : 3.4); // on a phone she stands well inside the edge
      if (!audrey.stone) { audrey.stone = cyl(0.8, 0.95, 0.3, 8, lam(mixHex(L.stone.lit, '#FFF1E0', 0.3))); audrey.stone.position.y = 0.0; audrey.stone.receiveShadow = true; audrey.stone.scale.setScalar(1 / k); audrey.group.add(audrey.stone); }
      audrey.faceTo = Math.PI / 4;
    }
    focusOn(opts.chapter && kind === 'rest' ? opts.chapter : 0, zoom, true);
    stage.invalidate(600);
  }
  function focusOn(n, zoom, instant) {
    const p = n ? PLACES[n] : { x: 0, z: 0 };
    target.fx = p.x * (kind === 'rest' ? 0.25 : 0.5); target.fz = p.z * (kind === 'rest' ? 0.25 : 0.5); target.zoom = zoom;
    if (instant) { setCam(target.fx, target.fz, zoom); moving = null; }
    else moving = { t: 0, from: { ...cam }, to: { fx: target.fx, fz: target.fz, zoom } };
  }
  const cam = { fx: 0, fz: 0, zoom: 1 };
  function setCam(fx, fz, zoom) {
    cam.fx = fx; cam.fz = fz; cam.zoom = zoom;
    focus.set(fx, 0.3, fz);
    stage.setView({ focus: focus.clone() });
    stage.zoom = zoom;
  }

  const off = stage.onFrame((dt, now) => {
    const t = now / 1000;
    let busy = false;
    for (const m of Object.values(minis)) m.tick(t);
    posts.forEach((h, i) => { h.material.opacity = 0.72 + Math.sin(t * 6 + i * 2) * 0.08; });
    for (const f of figures) { f.group.rotation.y += ((f.faceTo ?? Math.PI / 4) - f.group.rotation.y) * Math.min(1, dt * 6); f.update(dt, now); if (f.pose === 'glad' || f.pose === 'wave' || f.hopT < 1) busy = true; }
    for (const tk of ticks) tk(dt, t);
    if (spark) { spark.position.y = spark.userData.base + Math.sin(t * 2.2) * 0.07; spark.material.opacity = 0.65 + Math.sin(t * 5) * 0.25; }
    if (moving) { moving.t = Math.min(1, moving.t + dt / (reduced ? 0.2 : 1.2)); const k = easeInOut(moving.t); setCam(moving.from.fx + (moving.to.fx - moving.from.fx) * k, moving.from.fz + (moving.to.fz - moving.from.fz) * k, moving.from.zoom + (moving.to.zoom - moving.from.zoom) * k); if (moving.t >= 1) moving = null; busy = true; }
    return busy;
  });

  // ---- touch: drag the world, tap a place
  const raycaster = new THREE.Raycaster();
  let hitEl = null; let drag = null; let selected = 0;
  if (opts.host) {
    hitEl = document.createElement('div'); hitEl.className = 'pp-stage-hit'; opts.host.parentElement.insertBefore(hitEl, opts.host);
    const Q = Math.PI / 2;
    hitEl.addEventListener('pointerdown', (e) => { e.preventDefault(); try { hitEl.setPointerCapture(e.pointerId); } catch { /* fine */ } drag = { id: e.pointerId, x: e.clientX, y: e.clientY, mode: 'wait', last: e.clientX, vel: 0, t: performance.now() }; });
    hitEl.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (drag.mode === 'wait' && Math.abs(dx) > 12) drag.mode = 'turn';
      if (drag.mode === 'turn') { const w = window.innerWidth; drag.delta = (dx / (0.55 * w)) * Q; stage.yaw.x = yawTurns * Q + drag.delta; stage.yaw.v = 0; stage.yaw.target = stage.yaw.x; stage.invalidate(200); const now = performance.now(); drag.vel = (e.clientX - drag.last) / Math.max(1, now - drag.t); drag.last = e.clientX; drag.t = now; }
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (d.mode === 'wait') { pickAt(e.clientX, e.clientY); return; }
      let q = Math.round((d.delta || 0) / Q); if (Math.abs(d.vel) > 0.6 && q === 0) q = d.vel > 0 ? 1 : -1;
      yawTurns += q; stage.setYaw(yawTurns, false);
    };
    hitEl.addEventListener('pointerup', end); hitEl.addEventListener('pointercancel', end);
  }
  function pickAt(px, py) {
    stage.scene.updateMatrixWorld(true);
    raycaster.setFromCamera(new THREE.Vector2((px / stage.view.W) * 2 - 1, -(py / stage.view.H) * 2 + 1), stage.camera);
    const hit = raycaster.intersectObjects(proxies, false)[0];
    if (!hit) { ring.visible = false; selected = 0; return; }
    selected = hit.object.userData.chapter;
    ring.visible = true; ring.position.set(PLACES[selected].x, 0.06, PLACES[selected].z);
    opts.onPick?.({ chapter: selected });
  }

  const v = {
    kind,
    resize: layout,
    turn(dir) { yawTurns += dir; stage.setYaw(yawTurns, false); },
    focusOn,
    dispose() { off(); hitEl?.remove(); stage.world.remove(root); stage.scene.remove(ambient); stage.zoom = 1; stage.setYaw(0, true); },
  };
  layout(W0, H0);
  return v;
}

function giftMini(n, kit) {
  const g = new THREE.Group();
  if (n === 1) { g.add(box(0.5, 0.04, 0.12, kit.woodLight, 0, 0, 0)); }
  else if (n === 2) { g.add(box(0.03, 0.22, 0.03, kit.brass, 0, 0, 0), box(0.14, 0.03, 0.03, kit.brassLight, 0.05, 0.22, 0)); }
  else if (n === 3) { g.add(box(0.3, 0.04, 0.3, kit.woodLight, 0, 0, 0)); }
  else if (n === 4) { g.add(box(0.2, 0.03, 0.2, kit.woodLight, 0, 0, 0), box(0.02, 0.22, 0.02, kit.brass, -0.08, 0, -0.08), box(0.02, 0.22, 0.02, kit.brass, 0.08, 0, 0.08)); }
  else { g.add(box(0.02, 0.4, 0.02, kit.woodLight, -0.05, 0, 0), box(0.02, 0.4, 0.02, kit.woodLight, 0.05, 0, 0)); for (let i = 0; i < 4; i += 1) g.add(box(0.12, 0.012, 0.02, kit.wood, 0, 0.05 + i * 0.09, 0)); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
