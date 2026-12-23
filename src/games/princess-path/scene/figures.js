// The people: a toy-proportioned flat-shaded rig built from primitives, one table of outfits, face decals and
// poses (idle, glad, thinking, brave, wave, walk). Unit is one puzzle cell; Audrey is 1.7 tall.
import * as THREE from 'three';
import { CAST, SKIN } from '../../../cast.js';
import { faceTexture } from './faces.js';
import { cached, contactShadow, shade } from './kit.js';
import { lerp } from './anim.js';

const lam = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: c, emissiveIntensity: 0.11, ...extra });
const PI = Math.PI;

/** Outfits, from docs/DESIGN.md 6.6. All children and grown-ups are fully covered. */
export const PEOPLE = {
  audrey: { h: 1.7, hair: 'ponytail', top: '#2BB0A8', topStyle: 'tunic', hem: '#FFF4E6', sleeve: '#2BB0A8', cuff: '#FFF4E6', legs: '#5A2A63', boots: '#F26B5B', cloak: '#8E5AA8', crown: 'circlet', lantern: true, ribbon: '#F26B5B' },
  hugh: { h: 1.6, hair: 'short', top: '#1F8F90', topStyle: 'jersey', hem: '#FFF4E6', sleeve: '#1F8F90', cuff: '#FFF4E6', legs: '#D9B98A', boots: '#5A3A2E', bootH: 0.3, hat: 'cap', prop: 'rope' },
  mia: { h: 1.6, hair: 'braid', top: '#F5A27A', topStyle: 'smock', hem: '#FFF4E6', sleeve: '#FFF4E6', cuff: '#FFF4E6', skirt: '#1F8F90', legs: '#5A2A63', boots: '#5A3A2E', hat: 'straw', prop: 'can' },
  olivia: { h: 1.6, hair: 'braid', top: '#FFC857', topStyle: 'coat', hem: '#E8A93A', sleeve: '#FFC857', cuff: '#E8A93A', legs: '#3A5A7A', boots: '#2BB0A8', bootH: 0.3, hood: true, prop: 'net' },
  luke: { h: 1.6, hair: 'swept', top: '#FFF4E6', topStyle: 'vest', vest: '#5A2A63', hem: '#FFF4E6', sleeve: '#FFF4E6', cuff: '#FFF4E6', legs: '#5B4560', boots: '#5A3A2E', goggles: true, prop: 'spanner' },
  bella: { h: 1.6, hair: 'long', top: '#5A2A63', topStyle: 'dress', hem: '#C9A6D9', sleeve: '#5A2A63', cuff: '#C9A6D9', legs: '#5A2A63', boots: '#5A3A2E', cloak: '#C9A6D9', ribbon: '#D9DCE6', prop: 'spindle' },
  mommy: { h: 2.2, hair: 'long', top: '#5A2A63', topStyle: 'gown', hem: '#FFC857', sleeve: '#5A2A63', cuff: '#FFC857', legs: '#5A2A63', boots: '#3A1D4A', crown: 'crown' },
  daddy: { h: 2.2, hair: 'short', top: '#3A1D4A', topStyle: 'coat', hem: '#FFC857', sleeve: '#3A1D4A', cuff: '#FFC857', legs: '#2A1631', boots: '#2A1631', buttons: true, prop: 'keys' },
};

const sphere = (r, mat, ws = 10, hs = 8) => new THREE.Mesh(cached(`sph:${r}:${ws}:${hs}`, () => new THREE.SphereGeometry(r, ws, hs)), mat);
const cyl = (rt, rb, h, mat, seg = 8) => new THREE.Mesh(cached(`cyl:${rt}:${rb}:${h}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
const caps = (r, len, mat) => new THREE.Mesh(cached(`cap:${r}:${len}`, () => new THREE.CapsuleGeometry(r, len, 3, 8)), mat);
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

function lighten(hex, t) { const n = parseInt(hex.slice(1), 16); const k = (v) => Math.round(v + (255 - v) * t).toString(16).padStart(2, '0'); return `#${k((n >> 16) & 255)}${k((n >> 8) & 255)}${k(n & 255)}`; }

function hairParts(kind, color, ribbon) {
  const m = lam(color);
  const g = new THREE.Group();
  const top = new THREE.Mesh(cached('hairtop', () => new THREE.SphereGeometry(0.328, 12, 8, 0, PI * 2, 0, 1.3)), m);
  const back = new THREE.Mesh(cached('hairback', () => new THREE.SphereGeometry(0.326, 12, 9, PI / 2 + 0.95, PI * 2 - 1.9, 0, 1.78)), m);
  g.add(top, back);
  const fringe = (x, y, z, s, r) => { const f = new THREE.Mesh(cached('fringe', () => new THREE.IcosahedronGeometry(0.1, 0)), m); f.position.set(x, y, z); f.scale.set(s * 1.1, s * 0.62, s * 0.7); f.rotation.z = r; g.add(f); };
  fringe(-0.17, 0.17, 0.25, 1.3, 0.5); fringe(0.0, 0.2, 0.28, 1.35, 0); fringe(0.18, 0.17, 0.25, 1.25, -0.55);
  // a parting, a lighter facet where the sun catches the crown, and locks that fall past the ears
  const hi = lam(lighten(color, 0.22));
  const part = new THREE.Mesh(cached('hairhi', () => new THREE.IcosahedronGeometry(0.09, 0)), hi); part.position.set(-0.07, 0.28, 0.17); part.scale.set(1.5, 0.45, 0.9); part.rotation.z = 0.35; g.add(part); g.userData.part = part;
  if (kind === 'ponytail' || kind === 'bun' || kind === 'braid' || kind === 'long') for (const sd of [-1, 1]) { const lock = new THREE.Mesh(cached('lock', () => new THREE.CapsuleGeometry(0.05, 0.14, 3, 6)), m); lock.position.set(sd * 0.285, -0.04, 0.07); lock.rotation.z = sd * 0.12; g.add(lock); }
  const tail = new THREE.Group();
  if (kind === 'ponytail') {
    const base = at(new THREE.Group(), 0, 0.2, -0.3);
    base.rotation.x = -0.35;
    const rb = new THREE.Mesh(cached('pband', () => new THREE.TorusGeometry(0.085, 0.032, 5, 10)), lam(ribbon || '#F26B5B')); rb.position.set(0, 0, 0); base.add(rb);
    let parent = base;
    const link = [[0.11, 0.0, -0.06], [0.1, -0.01, -0.17], [0.075, -0.0, -0.17]];
    base.userData.chain = [];
    link.forEach(([r, y, z], i) => {
      const seg = new THREE.Group(); seg.position.set(0, y - (i ? 0.06 : 0.0), z * (i ? 0.6 : 0.4)); parent.add(seg);
      const s = sphere(r, m, 8, 6); s.scale.set(1, 1.15, 1.35); s.position.set(0, -0.04, -0.08 * (i + 1) + 0.0); seg.add(s);
      seg.rotation.x = 0.2 + i * 0.0;
      base.userData.chain.push(seg); parent = seg;
    });
    tail.add(base);
    tail.userData.chain = base.userData.chain; tail.userData.base = base;
  } else if (kind === 'bun') {
    const b = sphere(0.14, m); b.position.set(0, 0.34, -0.06); tail.add(b);
    const rb = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 5, 10), lam('#FFF4E6')); rb.rotation.x = PI / 2; rb.position.set(0, 0.28, -0.06); tail.add(rb);
  } else if (kind === 'long') {
    const lg = new THREE.Mesh(cached('longhair', () => new THREE.CylinderGeometry(0.27, 0.19, 0.78, 9)), m); lg.position.set(0, -0.28, -0.12); lg.scale.set(1.1, 1, 0.55); tail.add(lg);
    if (ribbon) { const rb = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 5, 10), lam(ribbon)); rb.position.set(0, -0.5, -0.16); rb.rotation.x = PI / 2; rb.scale.set(1.2, 1, 0.6); tail.add(rb); }
  } else if (kind === 'braid') {
    for (let i = 0; i < 4; i += 1) { const s = sphere(0.085 - i * 0.008, m, 7, 5); s.position.set(0.17, -0.12 - i * 0.12, -0.2 + i * 0.02); s.scale.set(0.95, 1.2, 0.95); tail.add(s); }
    const rb = sphere(0.045, lam('#F26B5B'), 6, 4); rb.position.set(0.17, -0.62, -0.13); tail.add(rb);
  } else if (kind === 'swept') {
    const sw = new THREE.Mesh(cached('sweep', () => new THREE.IcosahedronGeometry(0.15, 0)), m); sw.position.set(0.06, 0.3, 0.12); sw.scale.set(1.5, 0.7, 1.1); sw.rotation.z = -0.3; tail.add(sw);
  }
  g.add(tail);
  g.userData.tail = tail;
  return g;
}

/** Build a person. Returns { group, setFace, setPose, update(dt, now), ... }. */
export function makeFigure(id, kit, { walkOnly = false } = {}) {
  const spec = PEOPLE[id];
  const person = CAST[id];
  const scale = spec.h / 1.7;
  const skin = lam(SKIN, { emissiveIntensity: 0.3 });
  // the cold chapters: the same dress and ponytail, with a scarf from the tower on and mittens on the peak
  const cold = id === 'audrey' && kit.L && (kit.L.particles === 'sparks' || kit.L.particles === 'snow');
  const mittens = id === 'audrey' && kit.L && kit.L.particles === 'snow';
  const handMat = mittens ? lam('#FFF4E6') : skin;
  const noShadow = []; // hat brims never throw a shadow over a child's eyes
  const top = lam(spec.top); const sleeve = lam(spec.sleeve); const cuff = lam(spec.cuff); const legsM = lam(spec.legs); const boots = lam(spec.boots);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  root.scale.setScalar(scale);
  const adult = Boolean(person.grownUp);

  // legs
  const legs = [];
  const bootH = spec.bootH || 0.16;
  for (const s of [-1, 1]) {
    const hip = at(new THREE.Group(), s * 0.1, 0.58, 0);
    const leg = at(caps(0.075, 0.28, legsM), 0, -0.22, 0);
    const bt = at(cyl(0.085, 0.095, bootH, boots, 8), 0, -0.5 + bootH / 2 + 0.0, 0.0);
    const toe = at(sphere(0.095, boots, 8, 6), 0, -0.5 + 0.075, 0.045); toe.scale.set(1, 0.8, 1.25);
    const sole = at(cyl(0.095, 0.1, 0.03, lam('#FFF4E6'), 8), 0, -0.5 + 0.015, 0.02); sole.scale.set(1, 1, 1.3);
    hip.add(leg, bt, toe, sole);
    body.add(hip); legs.push(hip);
  }
  // torso
  const torso = at(new THREE.Group(), 0, 0.58, 0);
  body.add(torso);
  const longSkirt = ['gown'].includes(spec.topStyle);
  const dressLen = { tunic: 0.55, smock: 0.5, coat: 0.58, dress: 0.7, gown: 0.95, vest: 0.4, jersey: 0.42 }[spec.topStyle] || 0.5;
  const bottomR = { tunic: 0.37, smock: 0.34, coat: 0.34, dress: 0.38, gown: 0.52, vest: 0.27, jersey: 0.27 }[spec.topStyle] || 0.34;
  const bodyH = dressLen;
  const skirt = at(cyl(0.25, bottomR, bodyH, top, 8), 0, bodyH / 2, 0);
  if (spec.topStyle === 'gown') skirt.position.y = bodyH / 2 - 0.5;
  torso.add(skirt);
  if (spec.skirt) { const sk = at(cyl(0.2, 0.37, 0.52, lam(spec.skirt), 8), 0, 0.06, 0); sk.position.y = 0.0; torso.add(sk); skirt.scale.set(0.94, 0.58, 0.94); skirt.position.y = 0.3; }
  if (spec.topStyle === 'vest' || spec.topStyle === 'jersey') { skirt.scale.set(1, 1, 1); }
  const hemRing = at(new THREE.Mesh(cached(`hem:${bottomR}`, () => new THREE.TorusGeometry(bottomR, 0.026, 4, 14)), lam(spec.hem)), 0, spec.topStyle === 'gown' ? -0.49 : spec.skirt ? -0.2 : 0.012, 0); hemRing.rotation.x = PI / 2;
  if (!spec.skirt || true) torso.add(hemRing);
  const chest = at(cyl(0.22, 0.26, 0.4, spec.topStyle === 'vest' ? lam(spec.vest) : top, 8), 0, bodyH - 0.12 + (spec.topStyle === 'gown' ? -0.5 : 0), 0);
  torso.add(chest);
  if (spec.topStyle === 'vest') { torso.add(at(cyl(0.23, 0.265, 0.1, lam(spec.top), 8), 0, bodyH + 0.08, 0)); }
  if (spec.topStyle === 'jersey') for (let i = 0; i < 4; i += 1) torso.add(at(cyl(0.275 - i * 0.008, 0.28 - i * 0.008, 0.03, lam('#FFF4E6'), 8), 0, 0.08 + i * 0.09, 0));
  const beltY = spec.topStyle === 'gown' ? 0.1 : 0.4; const beltR = 0.25 + (bottomR - 0.25) * Math.max(0, (bodyH + (spec.topStyle === 'gown' ? -0.5 : 0) - beltY) / bodyH) + 0.014;
  const belt = at(cyl(beltR, beltR + 0.004, 0.05, lam(spec.topStyle === 'tunic' ? '#E8A93A' : '#5A3A2E'), 8), 0, beltY, 0);
  if (['tunic', 'dress', 'gown', 'vest'].includes(spec.topStyle)) torso.add(belt);
  if (spec.buttons) for (let i = 0; i < 3; i += 1) torso.add(at(sphere(0.022, lam('#FFC857'), 5, 4), 0, 0.12 + i * 0.14, 0.34 - i * 0.0));
  const neckY = bodyH + 0.18 + (spec.topStyle === 'gown' ? -0.5 : 0);
  const neck = at(cyl(0.07, 0.085, 0.1, skin, 6), 0, neckY, 0);
  torso.add(neck);
  const collar = at(new THREE.Mesh(cached('collar', () => new THREE.TorusGeometry(0.115, 0.035, 5, 10)), lam(spec.cuff)), 0, neckY - 0.04, 0); collar.rotation.x = PI / 2; torso.add(collar);

  if (cold) {
    const sc = lam(mittens ? '#FFF4E6' : '#F26B5B');
    const wrap = new THREE.Mesh(cached('scarf', () => new THREE.TorusGeometry(0.15, 0.06, 6, 10)), sc); wrap.rotation.x = PI / 2; wrap.position.set(0, neckY - 0.03, 0.0); wrap.scale.set(1.15, 1, 1); torso.add(wrap);
    const stripe = new THREE.Mesh(cached('scarfs', () => new THREE.TorusGeometry(0.155, 0.02, 4, 10)), lam(mittens ? '#F26B5B' : '#FFF4E6')); stripe.rotation.x = PI / 2; stripe.position.set(0, neckY - 0.05, 0.0); stripe.scale.set(1.15, 1, 1); torso.add(stripe);
    const tail = new THREE.Mesh(cached('scarft', () => new THREE.BoxGeometry(0.1, 0.32, 0.04)), sc); tail.position.set(0.1, neckY - 0.22, 0.2); tail.rotation.z = -0.1; torso.add(tail);
    const fringe = new THREE.Mesh(cached('scarff', () => new THREE.BoxGeometry(0.1, 0.04, 0.045)), lam(mittens ? '#F26B5B' : '#FFF4E6')); fringe.position.set(0.1, neckY - 0.4, 0.2); torso.add(fringe);
  }

  // cloak (a bent plane behind), springs a little
  let cloak = null;
  if (spec.cloak) {
    cloak = new THREE.Group();
    const cm = lam(spec.cloak, { side: THREE.DoubleSide });
    const flare = (rows, widths, h) => { const g = new THREE.PlaneGeometry(1, h, 1, rows); const p = g.attributes.position; for (let i = 0; i < p.count; i += 1) { const row = Math.round((0.5 - p.getY(i) / h) * rows); p.setX(i, p.getX(i) * widths[row]); } g.computeVertexNormals(); return g; };
    const upper = new THREE.Mesh(cached('cloakU2', () => flare(1, [0.3, 0.5], 0.4)), cm); upper.position.set(0, -0.2, 0);
    const lower = new THREE.Group(); lower.position.set(0, -0.4, 0);
    const lowerM = new THREE.Mesh(cached('cloakL2', () => flare(1, [0.5, 0.74], 0.46)), cm); lowerM.position.set(0, -0.23, 0);
    lower.add(lowerM); cloak.add(upper, lower);
    cloak.position.set(0, neckY - 0.08, -0.27); cloak.rotation.x = 0.12; cloak.userData.lower = lower;
    torso.add(cloak);
    const clasp = at(sphere(0.04, lam('#FFC857'), 6, 4), 0, neckY - 0.07, 0.17); torso.add(clasp);
  }

  // arms: shoulder > upper arm > elbow > forearm > hand
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = at(new THREE.Group(), s * 0.245, neckY - 0.1, 0);
    // one continuous limb: the shoulder puff, an upper arm that reaches the elbow, a forearm that starts inside it, a cuff, a hand
    const up = at(caps(0.068, 0.17, sleeve), 0, -0.14, 0);
    const el = at(new THREE.Group(), 0, -0.27, 0);
    const elbow = at(sphere(0.066, sleeve, 8, 6), 0, 0, 0);
    const fo = at(caps(0.063, 0.1, sleeve), 0, -0.12, 0);
    const cf = at(cyl(0.078, 0.086, 0.045, cuff, 8), 0, -0.25, 0);
    const hand = at(sphere(mittens ? 0.1 : 0.082, handMat, 8, 6), 0, -0.325, 0); hand.scale.set(0.92, 1.1, 0.85);
    const thumb = at(sphere(mittens ? 0.045 : 0.034, handMat, 6, 4), -s * 0.06, -0.3, 0.04); thumb.scale.set(0.9, 1.3, 0.9); hand.userData.thumb = thumb;
    el.add(elbow, fo, cf, hand, thumb);
    sh.add(up, el);
    const shoulder = at(sphere(0.085, sleeve, 8, 6), 0, 0.0, 0); sh.add(shoulder);
    torso.add(sh);
    arms.push({ sh, el, hand });
  }

  // head
  const headG = at(new THREE.Group(), 0, neckY + 0.07 + 0.3, 0);
  torso.add(headG);
  const headScale = adult ? 0.86 : 1.1; // children carry a rounder, larger head, so the face reads at puzzle distance
  const head = new THREE.Mesh(cached('head', () => new THREE.IcosahedronGeometry(0.3, 1)), skin);
  head.scale.set(1, 0.96, 0.95);
  headG.add(head);
  headG.scale.setScalar(headScale);
  const faceMat = new THREE.MeshLambertMaterial({ map: faceTexture('idle'), emissive: '#FFFFFF', emissiveMap: faceTexture('idle'), emissiveIntensity: 0.34, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const face = new THREE.Mesh(cached('facepatch', () => new THREE.SphereGeometry(0.296, 20, 14, PI / 2 - 0.82, 1.64, PI / 2 - 0.8, 1.45)), faceMat);
  face.scale.set(1, 0.96, 0.95);
  face.rotation.y = 0;
  headG.add(face);
  const earL = at(sphere(0.055, skin, 6, 4), -0.292, -0.01, 0); const earR = at(sphere(0.055, skin, 6, 4), 0.292, -0.01, 0);
  headG.add(earL, earR);
  const hair = hairParts(spec.hair, person.hair, spec.ribbon);
  hair.scale.set(1, 0.99, 0.98);
  if (spec.hat) hair.userData.part.visible = false; // the lighter crown facet would poke through a hat
  headG.add(hair);
  if (spec.crown === 'circlet') {
    const c = new THREE.Group();
    const ring = new THREE.Mesh(cached('circ', () => new THREE.TorusGeometry(0.285, 0.02, 5, 20)), lam('#FFC857')); ring.rotation.x = PI / 2; c.add(ring);
    for (let i = 0; i < 3; i += 1) { const t = new THREE.Mesh(cached('circt', () => new THREE.ConeGeometry(0.03, 0.08, 4)), lam('#FFE9A8')); const a = (i - 1) * 0.42 + PI / 2; t.position.set(Math.cos(a) * 0.285, 0.05, Math.sin(a) * 0.285); c.add(t); }
    c.position.set(0, 0.145, 0.0); c.rotation.x = -0.08;
    headG.add(c);
  } else if (spec.crown === 'crown') {
    // a small smooth crown that sits on the hair like a circlet, with five low points: it never pokes through the fringe
    const c = new THREE.Group();
    const ring = new THREE.Mesh(cached('crn', () => new THREE.CylinderGeometry(0.205, 0.225, 0.07, 12, 1, true)), lam('#FFC857', { side: THREE.DoubleSide })); c.add(ring);
    for (let i = 0; i < 5; i += 1) { const a = i * (PI * 2 / 5) + 0.3; const t = new THREE.Mesh(cached('crnt', () => new THREE.ConeGeometry(0.036, 0.1, 6)), lam('#FFE9A8')); t.position.set(Math.cos(a) * 0.215, 0.08, Math.sin(a) * 0.215); c.add(t); const gem = new THREE.Mesh(cached('crng', () => new THREE.IcosahedronGeometry(0.02, 0)), lam('#F26B5B')); gem.position.set(Math.cos(a) * 0.226, 0.0, Math.sin(a) * 0.226); c.add(gem); }
    c.position.set(0, 0.215, -0.02); c.rotation.x = -0.12; headG.add(c);
  }
  if (spec.hat === 'cap') {
    const cap = new THREE.Mesh(cached('capdome', () => new THREE.SphereGeometry(0.34, 12, 8, 0, PI * 2, 0, 0.98)), lam('#FFF4E6')); cap.position.y = 0.03;
    const brim = new THREE.Mesh(cached('capbrim', () => new THREE.CylinderGeometry(0.17, 0.18, 0.03, 8, 1, false, -0.8, 1.6)), lam('#D9B98A')); brim.position.set(0, 0.225, 0.27); brim.rotation.x = -0.3; brim.scale.set(1.2, 1, 0.6);
    headG.add(cap, brim); noShadow.push(brim);
  } else if (spec.hat === 'straw') {
    const brim = new THREE.Mesh(cached('strawbrim', () => new THREE.CylinderGeometry(0.5, 0.54, 0.035, 14)), lam('#E8C98A')); brim.position.set(0, 0.3, -0.03); brim.rotation.x = -0.2;
    const dome = new THREE.Mesh(cached('strawdome', () => new THREE.CylinderGeometry(0.26, 0.3, 0.2, 12)), lam('#E8C98A')); dome.position.set(0, 0.4, -0.02);
    const band = new THREE.Mesh(cached('strawband', () => new THREE.CylinderGeometry(0.305, 0.305, 0.05, 12)), lam('#F26B5B')); band.position.set(0, 0.34, -0.02);
    headG.add(brim, dome, band); noShadow.push(brim);
  }
  if (spec.hood) {
    const hd = new THREE.Mesh(cached('hood', () => new THREE.SphereGeometry(0.22, 8, 6)), lam(spec.top)); hd.position.set(0, neckY - 0.05, -0.16); hd.scale.set(1.3, 0.8, 0.7); torso.add(hd);
  }
  if (spec.goggles) {
    const gm = lam('#E8A93A');
    const strap = new THREE.Mesh(cached('gstrap', () => new THREE.TorusGeometry(0.31, 0.022, 4, 18)), lam('#5A3A2E')); strap.rotation.x = PI / 2; strap.position.set(0, 0.17, 0);
    headG.add(strap);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(cached('glens', () => new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10)), gm); l.rotation.x = PI / 2 - 0.35; l.position.set(s * 0.12, 0.215, 0.26); const gl = new THREE.Mesh(cached('glens2', () => new THREE.CylinderGeometry(0.052, 0.052, 0.052, 10)), new THREE.MeshBasicMaterial({ color: '#9FE8F0' })); gl.rotation.x = l.rotation.x; gl.position.copy(l.position); gl.position.y += 0.006; gl.position.z += 0.006; headG.add(l, gl); }
  }

  // things carried
  const carried = new THREE.Group();
  arms[1].hand.add(carried); carried.scale.set(1 / 0.9, 1 / 1.1, 1 / 0.8);
  let lantern = null; let glass = null;
  if (spec.lantern) {
    lantern = new THREE.Group();
    const ring = new THREE.Mesh(cached('lring', () => new THREE.TorusGeometry(0.06, 0.012, 4, 8)), lam('#E8A93A')); ring.position.y = -0.04;
    const cap = new THREE.Mesh(cached('lcap2', () => new THREE.ConeGeometry(0.1, 0.08, 6)), lam('#E8A93A')); cap.position.y = -0.14;
    glass = new THREE.Mesh(cached('lglass', () => new THREE.CylinderGeometry(0.075, 0.09, 0.2, 6)), new THREE.MeshBasicMaterial({ color: '#FFE9A8' })); glass.position.y = -0.27;
    const baseL = new THREE.Mesh(cached('lbase', () => new THREE.CylinderGeometry(0.095, 0.08, 0.04, 6)), lam('#E8A93A')); baseL.position.y = -0.38;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFD27A', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(0.9, 0.9, 1); halo.position.y = -0.27;
    // the handle: a bail over the cap and a short hook up into the closed hand, so it hangs from her fingers
    const bail = new THREE.Mesh(cached('lbail', () => new THREE.TorusGeometry(0.07, 0.011, 4, 10, PI)), lam('#E8A93A')); bail.position.y = -0.15;
    const hook = new THREE.Mesh(cached('lhook', () => new THREE.CylinderGeometry(0.011, 0.011, 0.1, 4)), lam('#E8A93A')); hook.position.y = -0.04;
    lantern.add(ring, cap, glass, baseL, halo, bail, hook);
    lantern.userData.halo = halo;
    carried.add(lantern);
  } else if (spec.prop === 'can') {
    const c = new THREE.Mesh(cached('can', () => new THREE.CylinderGeometry(0.1, 0.12, 0.2, 8)), lam('#2BB0A8')); c.position.y = -0.18; const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.2, 5), lam('#E8A93A')); sp.position.set(0.12, -0.1, 0); sp.rotation.z = -1.0; carried.add(c, sp);
  } else if (spec.prop === 'net') {
    const pole = new THREE.Mesh(cached('pole', () => new THREE.CylinderGeometry(0.018, 0.018, 1.1, 5)), lam('#8A5C3A')); pole.position.y = 0.2; const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 4, 10), lam('#8A5C3A')); ring.position.y = 0.78; ring.rotation.x = 0.4; const net = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.2, 8, 1, true), new THREE.MeshLambertMaterial({ color: '#FFF4E6', side: THREE.DoubleSide, wireframe: true })); net.position.y = 0.7; net.rotation.x = Math.PI + 0.4; carried.add(pole, ring, net);
  } else if (spec.prop === 'spanner') {
    const sp = new THREE.Mesh(cached('spanner', () => new THREE.BoxGeometry(0.035, 0.34, 0.03)), lam('#E8A93A')); sp.position.y = -0.1; const hd = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 4, 8, 4.8), lam('#E8A93A')); hd.position.y = 0.1; carried.add(sp, hd);
  } else if (spec.prop === 'spindle') {
    const sp = new THREE.Mesh(cached('spindle', () => new THREE.ConeGeometry(0.04, 0.4, 5)), lam('#8A5C3A')); sp.position.y = -0.1; const th = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 5), lam('#D9DCE6')); th.position.y = -0.06; carried.add(sp, th);
  } else if (spec.prop === 'keys') {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 4, 8), lam('#E8A93A')); r.position.y = -0.12; for (let i = 0; i < 3; i += 1) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.012), lam('#FFC857')); k.position.set((i - 1) * 0.04, -0.22, 0); carried.add(k); } carried.add(r);
  } else if (spec.prop === 'rope') {
    const r = new THREE.Mesh(cached('rope', () => new THREE.TorusGeometry(0.08, 0.028, 5, 10)), lam('#D9B98A')); r.position.y = -0.1; r.rotation.x = 0.5; carried.add(r);
  }

  const shadow = contactShadow(kit, 0.85, 0.85);
  shadow.position.y = 0.02;
  root.add(shadow);
  shade(body, true, true);
  shade(shadow, false, false);
  face.castShadow = false; face.receiveShadow = false;
  for (const b of noShadow) b.castShadow = false;

  const F = {
    id, group: root, body, torso, headG, face, faceMat, lantern, carried, arms, legs, cloak, hair, glass, shadow, spec, scale,
    pose: 'idle', face$: 'idle', walking: false, t: Math.random() * 6, walkT: 0, blinkAt: 2 + Math.random() * 3, blink: 0, talk: 0, lookYaw: 0, hop: 0, hopT: 1,
    target: { x: 0, y: 0 }, bob: 0, speaking: false, lookAt: null,
    setFace(state) { if (F.face$ !== state) { F.face$ = state; faceMat.map = faceTexture(state); faceMat.emissiveMap = faceMat.map; faceMat.needsUpdate = true; } },
    setPose(name) { if (F.pose !== name) { F.pose = name; F.poseT = 0; if (name === 'glad') { F.hopT = 0; } } },
    /** Face the camera by looking toward a yaw (radians of the figure itself). */
    update(dt, now, o = {}) {
      F.t += dt;
      const t = F.t;
      const pose = F.pose;
      const w = F.walking ? 1 : 0;
      F.walkT += dt * (F.walking ? 4.2 : 0);
      const sw = Math.sin(F.walkT * PI);
      // breathing
      const breathe = 1 + Math.sin(t * PI * 0.5) * 0.012 + (pose === 'brave' ? Math.max(0, Math.sin(t * 2.6)) * 0.03 : 0);
      torso.scale.set(1, breathe, 1);
      body.position.y = Math.abs(Math.sin(F.walkT * PI)) * 0.04 * w + (F.hopT < 1 ? Math.sin(F.hopT * PI) * 0.15 : 0);
      if (F.hopT < 1) F.hopT = Math.min(1, F.hopT + dt / 0.5);
      legs[0].rotation.x = sw * 0.49 * w; legs[1].rotation.x = -sw * 0.49 * w;
      if (pose === 'kneel') { body.position.y = -0.36; legs[0].rotation.x = -1.35; legs[1].rotation.x = -1.35; torso.rotation.x = 0.28; } else torso.rotation.x = pose === 'tired' ? 0.1 : 0;
      // arms
      const L = arms[0]; const R = arms[1];
      const set = (a, sx, sz, ex) => { a.sh.rotation.x = sx; a.sh.rotation.z = sz; a.el.rotation.x = ex; };
      const base = (a, s) => set(a, 0.05, s * 0.17, -0.15);
      base(L, -1); base(R, 1);
      if (w) { L.sh.rotation.x = -sw * 0.35; R.sh.rotation.x = sw * 0.35; R.el.rotation.x = -0.3; L.el.rotation.x = -0.2; }
      else if (pose === 'glad') { const k = Math.min(1, (F.poseT = (F.poseT || 0) + dt) / 0.25); set(L, -0.3, -0.55 * k - 0.12, -0.35); set(R, -0.3, 0.55 * k + 0.12, -0.35); }
      else if (pose === 'thinking') { set(L, -1.05, -0.25, -2.15); set(R, 0.05, 0.14, -0.2); }
      else if (pose === 'brave') { set(R, -0.55, 0.05, -1.1); set(L, -0.55, -0.15, -1.15); }
      else if (pose === 'wave') { const Wv = spec.lantern ? L : R; const Ov = spec.lantern ? R : L; const sg = spec.lantern ? -1 : 1; set(Wv, 0, sg * 2.35, -0.25); Wv.el.rotation.z = Math.sin(t * 9) * 0.35 * sg; set(Ov, 0.05, -sg * 0.14, -0.2); } // the hand with the lantern keeps it hanging
      else if (pose === 'kneel') { set(R, -0.95, 0.12, -0.55); set(L, -0.7, -0.15, -0.5); }
      else if (pose === 'tired') { set(L, 0.12, -0.1, -0.12); set(R, 0.12, 0.1, -0.12); }
      if (pose !== 'wave') { R.el.rotation.z = 0; L.el.rotation.z = 0; }
      // lantern swings from the right hand
      if (lantern) { lantern.rotation.z = Math.sin(t * 1.7) * 0.07 + (w ? Math.sin(F.walkT * PI) * 0.12 : 0); lantern.rotation.x = Math.sin(t * 1.3) * 0.04; lantern.userData.halo.material.opacity = 0.7 + Math.sin(t * 7.3) * 0.08 + Math.sin(t * 3.1) * 0.06; }
      if (cloak) { cloak.rotation.x = 0.12 + (w ? 0.3 : 0.0) + Math.sin(t * 1.4) * 0.03; cloak.userData.lower.rotation.x = (w ? 0.35 : 0.05) + Math.sin(t * 1.9) * 0.05; }
      const chain = hair.userData.tail.userData.chain;
      if (chain) chain.forEach((s, i) => { s.rotation.x = 0.25 + Math.sin(t * 2.1 - i * 0.7) * 0.1 + (w ? 0.25 : 0); s.rotation.z = Math.sin(t * 1.6 - i * 0.6) * 0.1; });
      if (pose === 'thinking') { headG.rotation.z = -0.14; headG.rotation.y = (o.lookY ?? 0.5) * 0.6; headG.rotation.x = 0.06; }
      else { headG.rotation.z = pose === 'tired' ? 0.06 : 0; headG.rotation.y = lerp(headG.rotation.y, o.lookY ?? 0, 0.1); headG.rotation.x = pose === 'brave' ? -0.1 : pose === 'tired' ? 0.14 : 0; }
      // face
      F.blinkAt -= dt;
      if (F.blinkAt < 0) { F.blink = 0.12; F.blinkAt = 3 + Math.random() * 2; }
      F.blink = Math.max(0, F.blink - dt);
      let state = pose === 'glad' ? 'glad' : pose === 'thinking' ? 'thinking' : pose === 'brave' ? 'brave' : pose === 'wave' ? 'glad' : 'idle';
      if (F.speaking) state = Math.sin(t * 13) > 0 ? 'talkA' : 'talkB';
      if (F.blink > 0 && state === 'idle') state = 'blink';
      F.setFace(state);
      return true;
    },
  };
  return F;
}

let _glow = null;
export function glowTexture() {
  if (_glow) return _glow;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.25, 'rgba(255,214,120,0.55)'); gr.addColorStop(1, 'rgba(255,200,100,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _glow = new THREE.CanvasTexture(c);
  return _glow;
}

/** Ember, the firefly in Audrey's lantern: a gold facet with two wing sprites and a short trail. */
export function makeEmber() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: '#FFE08A' }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#FFC857', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(0.55, 0.55, 1);
  const wings = [];
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.1, 8), new THREE.MeshBasicMaterial({ color: '#FFF4E6', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); w.scale.set(1.0, 0.55, 1); w.position.set(s * 0.09, 0.03, 0); w.rotation.y = s * 0.7; g.add(w); wings.push(w); }
  g.add(core, halo);
  g.userData.wings = wings;
  g.userData.tick = (t) => { wings.forEach((w, i) => { w.rotation.z = Math.sin(t * 40 + i) * 0.5; }); halo.material.opacity = 0.75 + Math.sin(t * 6) * 0.15; };
  g.renderOrder = 5;
  return g;
}
