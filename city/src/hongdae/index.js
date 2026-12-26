// HONGDAE: the second KOLLAB City village, a terraced hill town by the river (layout approved by Chloe, Dec 18 v8).
// KOLLAB STAGE on the promenade inside a half-ring of seats, a curved plaza with shops above it, a raised row of
// shops behind curved steps, a star-lit stairway up to GUITAR and a hilltop park, COFFEE and big HONGDAE letters
// beside the stairs, a ferry pier with KOLLAB staff and a split-flap LIVE board facing the pier.
import { street } from '../village/photo-props.js';
import * as THREE from 'three';
import { mat, box, cyl, mesh, rng, chibi, animateChibi, canvasTex } from '../common.js';
import { FlowerField, batchStatic, textCanvas } from '../seongsu/util.js';
import { glow, glass, W, D } from '../seongsu/buildings.js';
import { Trees, lamp, bench, StringLights, streetClock, liveBoard, dressStaff, lights, bulbMat } from '../seongsu/props.js';
import { buildRiver, ferry, RIVER_Z, DOCK, riverGlow } from '../seongsu/river.js';
import { skyDome, blendLook } from '../seongsu/sky.js';
import { NavGrid } from '../seongsu/nav.js';
import { hongdaeShop } from './buildings.js';

// Everything is laid out around the stage, in polar terms: angle a in degrees (0 = +x, -90 = straight back, away
// from the river), radius r in metres.
const S = { x: 0, z: RIVER_Z - 9 };
const L1 = 2.4, L15 = 3.6, L2 = 5.4; // plaza, raised shop row, hilltop
const SA = -28, SU = [Math.cos(SA * Math.PI / 180), Math.sin(SA * Math.PI / 180)]; // star stairway axis
const ST = { t0: 10.5, t1: 28.5, half: 2.5 }; // stairway: 18 treads of 1 m x 0.3 m, 5 m wide
const AMPH = { r0: 7, r1: 11, a0: -170, a1: -45 }; // half-ring of 8 seat steps
const RING = { r0: 17.8, r1: 19.6, a0: -128, a1: -44 }; // 3 curved steps up to the raised row
const deg = Math.PI / 180;
const WATER_BLUE = new THREE.Color(0x3f8fb8);
const pol = (a, r) => [S.x + r * Math.cos(a * deg), S.z + r * Math.sin(a * deg)];
const polar = (x, z) => { const dx = x - S.x, dz = z - S.z; return [Math.hypot(dx, dz), Math.atan2(dz, dx) / deg]; };
const stairHalfAngle = (r) => Math.asin(Math.min(1, ST.half / Math.max(r, ST.half))) / deg;

// Walking height of the ground at (x, z).
export function heightAt(x, z) {
  const dx = x - S.x, dz = z - S.z;
  const t = dx * SU[0] + dz * SU[1], s = -dx * SU[1] + dz * SU[0];
  if (Math.abs(s) <= ST.half && t >= ST.t0 && t < ST.t1) return Math.min(L2, (Math.floor(t - ST.t0) + 1) * 0.3);
  const [r, a] = polar(x, z);
  if (r >= ST.t1 && a >= -60 && a <= 10) return L2;
  if (r >= RING.r1 && a >= -132 && a <= -40) return L15;
  if (r >= RING.r0 && r < RING.r1 && a >= RING.a0 && a <= RING.a1) return L1 + (Math.floor((r - RING.r0) / 0.6) + 1) * 0.4;
  if (r >= 11 && a >= -178 && a <= SA - stairHalfAngle(r)) return L1;
  if (r >= 12 && r < ST.t1 && a >= SA + stairHalfAngle(r) && a <= 4) return L1;
  if (r >= AMPH.r0 && r < AMPH.r1 && a >= AMPH.a0 && a <= AMPH.a1) return Math.min(L1, (Math.floor((r - AMPH.r0) / 0.5) + 1) * 0.3);
  return 0;
}

// Grey granite pavers (the first version read pink).
function graniteTex(seed = 3) {
  const r = rng(seed);
  const cols = ['#c9c8c5', '#bfbebb', '#d2d1ce', '#b6b5b2', '#c4c2bd', '#cdccc8'];
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8f8e8b'; g.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let j = 0; j < n * 2; j++) for (let i = -1; i < n; i++) {
      const x = i * s + (j % 2 ? s / 2 : 0), y = j * s / 2;
      g.fillStyle = cols[r() * cols.length | 0]; g.fillRect(x + 3, y + 3, s - 6, s / 2 - 6);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},0.05)`; g.fillRect(x + 3 + r() * (s - 8), y + 3 + r() * (s / 2 - 8), 3, 3); }
    }
  }, { repeat: [1, 1] });
}
function stoneWallTex(seed = 5) {
  const r = rng(seed);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8b8781'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) for (let j = -1; j < 4; j++) { const v = 168 + r() * 30 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(j * 64 + (i % 2) * 32 + 2, i * 32 + 2, 60, 28); }
  }, { repeat: [1, 1] });
}
function rep(tex, size) { const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size, 1 / size); return t; }
function bulbLetters(text, w, h, { body = '#DC1F26', bg = null, font = 900, step = 11, bulb = 3.4 } = {}) {
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
  const tg = tmp.getContext('2d'); tg.fillStyle = '#fff'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
  let size = h * 0.9; tg.font = `${font} ${size}px NanumSquare, Nunito, sans-serif`;
  while (tg.measureText(text).width > w * 0.92 && size > 10) { size -= 2; tg.font = `${font} ${size}px NanumSquare, Nunito, sans-serif`; }
  tg.fillText(text, w / 2, h / 2 + size * 0.04);
  const data = tg.getImageData(0, 0, w, h).data;
  return textCanvas(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = body; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = tg.font; g.fillText(text, w / 2, h / 2 + size * 0.04);
    g.fillStyle = '#fff6dc'; g.shadowColor = 'rgba(255,220,150,1)'; g.shadowBlur = 8;
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
      if (data[((y | 0) * w + (x | 0)) * 4 + 3] > 160) { g.beginPath(); g.arc(x, y, bulb, 0, 7); g.fill(); }
    }
  });
}

// pennant flags on a string
class Bunting {
  constructor() { this.flags = []; this.wires = []; }
  add(a, b, sag = 0.5, n = 14) {
    const curve = new THREE.QuadraticBezierCurve3(a, new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 - sag * 2, (a.z + b.z) / 2), b);
    this.wires.push(curve);
    for (let i = 1; i < n; i++) this.flags.push([curve.getPoint(i / n), curve.getTangent(i / n)]);
  }
  build(parent) {
    const cols = [0xDC1F26, 0xffffff, 0x0A0A0A, 0xffd34d, 0x3ee0ff, 0xff6ad5, 0x4fe3c1].map((c) => new THREE.Color(c));
    const pos = [], col = [];
    this.flags.forEach(([p, t], i) => {
      const c = cols[i % cols.length], hw = 0.17;
      pos.push(p.x - t.x * hw, p.y, p.z - t.z * hw, p.x + t.x * hw, p.y, p.z + t.z * hw, p.x, p.y - 0.42, p.z);
      for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }));
    m.userData.keep = true; parent.add(m);
    const wm = mat(0x222222, { roughness: 0.6 });
    for (const c of this.wires) mesh(new THREE.TubeGeometry(c, 16, 0.01, 4, false), wm, { parent, cast: false });
  }
}


// A flat-topped terrace piece between radii r0..r1, from angle aLo(r) to aHi(r) (numbers or functions of r),
// from height y0 to y1. Caps get `top`, sides get `side`; both are tiled by world metres.
function terrace(root, r0, r1, aLo, aHi, y0, y1, top, side) {
  const lo = typeof aLo === 'function' ? aLo : () => aLo, hi = typeof aHi === 'function' ? aHi : () => aHi;
  const sh = new THREE.Shape(), n = 48, m = 24, pts = [];
  const P = (a, r) => new THREE.Vector2(S.x + r * Math.cos(a * deg), -(S.z + r * Math.sin(a * deg)));
  for (let i = 0; i <= n; i++) pts.push(P(lo(r1) + (hi(r1) - lo(r1)) * i / n, r1)); // outer arc, lo -> hi
  for (let i = 1; i < m; i++) { const r = r1 + (r0 - r1) * i / m; pts.push(P(hi(r), r)); } // hi edge, outer -> inner
  for (let i = 0; i <= n; i++) pts.push(P(hi(r0) + (lo(r0) - hi(r0)) * i / n, r0)); // inner arc, hi -> lo
  for (let i = 1; i < m; i++) { const r = r0 + (r1 - r0) * i / m; pts.push(P(lo(r), r)); } // lo edge, inner -> outer
  sh.setFromPoints(pts);
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
  const o = new THREE.Mesh(g, [top, side]); o.castShadow = o.receiveShadow = true; o.userData.keep = true; root.add(o); // two materials: kept out of batching
  return o;
}

export function createHongdae(CITY) {
  street.photo = false; // the photoreal street furniture is only for Seongsu and Euljiro
  const scene = new THREE.Scene();
  const root = new THREE.Group(); scene.add(root);
  const flowers = new FlowerField(7000, ['cosmos', 'rose', 'lavender', 'tulip']);
  const levels = {}; // a Trees set and a group per ground height
  const at = (y) => { const k = y.toFixed(2); if (!levels[k]) { const g = new THREE.Group(); g.position.y = y; root.add(g); levels[k] = { g, trees: new Trees({ kinds: ['zelkova', 'ginkgo', 'zelkova'] }) }; } return levels[k]; };
  const strings = new StringLights();
  const bunting = new Bunting();
  const nav = new NavGrid(-44, S.z - 42, 44, RIVER_Z + 6.5, 0.5);
  const bulbs = []; // loose bulbs (star arches)
  // ----- walkable cells: open wherever the ground has no cliff, props close cells as they are placed -----
  nav.forEach((k, x, z) => {
    if (z > RIVER_Z - 0.3) return;
    const [r, a] = polar(x, z); if (r > 42 || Math.abs(x) > 42) return;
    const h = heightAt(x, z); let ok = true;
    for (const [ox, oz] of [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35], [0.25, 0.25], [-0.25, 0.25], [0.25, -0.25], [-0.25, -0.25]]) if (Math.abs(heightAt(x + ox, z + oz) - h) > 0.45) { ok = false; break; }
    if (ok) nav.blocked[k] = 0; void a;
  });
  const crowns = []; // tree crowns and the stage roof, for the follow camera

  // ----- sky, light, fog -----
  const sky = skyDome(); scene.add(sky.dome);
  scene.fog = new THREE.Fog(0xe4eef3, 70, 190);
  const hemi = new THREE.HemisphereLight(0xe3f1ff, 0xb7d3a4, 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3e0, 3.0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 190 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // ----- materials -----
  const granite = graniteTex(3), wallT = stoneWallTex(5);
  const paveM = new THREE.MeshStandardMaterial({ map: rep(granite, 3.2), roughness: 0.92 });
  const wallM = new THREE.MeshStandardMaterial({ map: rep(wallT, 2.0), roughness: 0.92 });
  const grassM = mat(0x8dbd72, { roughness: 1 });
  const lawnM = mat(0x86c46a, { roughness: 1 });
  const stoneA = mat(0xd4d2ce, { roughness: 0.9 }), stoneB = mat(0xc4c2be, { roughness: 0.9 }), seatM = mat(0xa8794f, { roughness: 0.8 });
  const iron = mat(0x1d1d1f, { roughness: 0.45, metalness: 0.6 });
  const white = mat(0xf4f4f4, { roughness: 0.5 }), black = mat(0x111114, { roughness: 0.5 }), silver = mat(0xD3D3D3, { roughness: 0.3, metalness: 0.8 });
  const red = mat(0xDC1F26, { roughness: 0.55 });

  // ----- ground: promenade, grass beyond, terraces -----
  const promZ0 = S.z - 14;
  mesh(new THREE.PlaneGeometry(96, RIVER_Z + 0.4 - promZ0), paveM, { x: 0, y: 0, z: (RIVER_Z + 0.4 + promZ0) / 2, rx: -Math.PI / 2, cast: false, parent: root });
  mesh(new THREE.PlaneGeometry(300, RIVER_Z - promZ0 + 120), grassM, { y: -0.03, z: (RIVER_Z + promZ0 - 120) / 2, rx: -Math.PI / 2, cast: false, parent: root });
  const stairLo = (r) => SA + stairHalfAngle(r), stairHi = (r) => SA - stairHalfAngle(r);
  // curved plaza (L1) left of the stairway, paved near, grass on the hill behind
  terrace(root, 11, 30, -178, (r) => Math.min(-36, stairHi(r)), 0, L1, paveM, wallM);
  terrace(root, 30, 64, -178, -132, 0, L1, grassM, wallM);
  // raised shop row (L15) behind three curved steps
  for (let i = 0; i < 3; i++) terrace(root, RING.r0 + i * 0.6, RING.r1, RING.a0, RING.a1, L1, L1 + (i + 1) * 0.4, i % 2 ? stoneB : stoneA, wallM);
  terrace(root, RING.r1, 27, -132, -40, L1, L15, paveM, wallM);
  terrace(root, 27, 64, -132, -40, L1, L15, grassM, wallM);
  // right terrace (L1) with COFFEE and the HONGDAE letters
  terrace(root, 12, ST.t1, stairLo, 4, 0, L1, paveM, wallM);
  // hilltop (L2): GUITAR, the park, the hill
  terrace(root, ST.t1, 40, -60, -14, 0, L2, paveM, wallM);
  terrace(root, ST.t1, 40, -14, 10, 0, L2, lawnM, wallM);
  terrace(root, 40, 64, -60, 10, 0, L2, grassM, wallM);
  // amphitheatre: 8 curved steps, wooden seats on every other one
  for (let i = 0; i < 8; i++) terrace(root, AMPH.r0 + i * 0.5, AMPH.r1, AMPH.a0, AMPH.a1, 0, (i + 1) * 0.3, i % 2 ? stoneB : stoneA, wallM);
  for (let i = 0; i < 7; i += 2) terrace(root, AMPH.r0 + i * 0.5 + 0.06, AMPH.r0 + i * 0.5 + 0.44, AMPH.a0 + 5, AMPH.a1 - 5, (i + 1) * 0.3, (i + 1) * 0.3 + 0.06, seatM, seatM);
  // railings along the plaza edge above the promenade (left of the amphitheatre) and around the hilltop
  const railArc = (r, a0, a1, y, step = 1.2) => {
    const n = Math.max(2, Math.round(Math.abs(a1 - a0) * deg * r / step));
    for (let i = 0; i < n; i++) {
      const [xa, za] = pol(a0 + (a1 - a0) * i / n, r), [xb, zb] = pol(a0 + (a1 - a0) * (i + 1) / n, r);
      const len = Math.hypot(xb - xa, zb - za), b = box(len, 0.05, 0.05, iron, { x: (xa + xb) / 2, y: y + 1.0, z: (za + zb) / 2, parent: root, cast: false });
      b.rotation.y = -Math.atan2(zb - za, xb - xa);
      box(0.04, 1.0, 0.04, iron, { x: xa, y: y + 0.5, z: za, parent: root, cast: false });
    }
  };
  railArc(11.15, -178, -171, L1); railArc(11.15, -44, -38, L1);
  railArc(ST.t1 + 0.15, -14, 9, L2); railArc(12.15, -12, 3.5, L1);

  // ----- star stairway -----
  const stairG = new THREE.Group(); stairG.position.set(S.x, 0, S.z); stairG.rotation.y = -SA * deg; root.add(stairG); // local +x = up the stairs
  const stepM = mat(0xd3d0cb, { roughness: 0.9 }), noseM = mat(0x8e8b86, { roughness: 0.8 });
  for (let i = 0; i < 18; i++) {
    const top = (i + 1) * 0.3, t0 = ST.t0 + i;
    box(ST.t1 - t0, top, ST.half * 2, i % 2 ? stepM : stoneA, { x: (t0 + ST.t1) / 2, y: top / 2, parent: stairG });
    box(0.08, 0.04, ST.half * 2, noseM, { x: t0 + 0.04, y: top, parent: stairG, cast: false });
  }
  // low walls with flower pots, then iron rails where the stairs stand above the ground beside them
  for (let i = 0; i < 18; i++) {
    const t = ST.t0 + i + 0.5, top = (i + 1) * 0.3;
    for (const sd of [-1, 1]) {
      const zl = sd * (ST.half + 0.12);
      const side = heightAt(S.x + t * SU[0] + sd * (ST.half + 0.6) * -SU[1], S.z + t * SU[1] + sd * (ST.half + 0.6) * SU[0]);
      if (side < top + 0.2) {
        box(1.0, 0.05, 0.05, iron, { x: t, y: top + 1.0, z: zl, parent: stairG, cast: false });
        box(0.04, 1.0, 0.04, iron, { x: t - 0.5, y: top + 0.5, z: zl, parent: stairG, cast: false });
      }
      if (i % 3 === 1) {
        const py = Math.max(top, side);
        cyl(0.2, 0.15, 0.32, mat(0xc9774f, { roughness: 0.85 }), { x: t, y: py + 0.16, z: sd * (ST.half - 0.25), parent: stairG }, 10);
        const p = new THREE.Vector3(t, 0, sd * (ST.half - 0.25)).applyAxisAngle(new THREE.Vector3(0, 1, 0), -SA * deg);
        flowers.addDisc(S.x + p.x, S.z + p.z, 0.22, py + 0.34, 40, 900 + i * 2 + (sd > 0 ? 1 : 0));
      }
    }
  }
  // star light arches: white truss, bulbs, a star on top
  const starPts = (cx, cy, R) => { const pts = []; for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5, rr = j % 2 ? R * 0.45 : R; pts.push(new THREE.Vector3(cx, cy + Math.cos(a) * rr, Math.sin(a) * rr)); } return pts; };
  const archBulbs = [];
  for (let k = 0; k < 6; k++) {
    const t = ST.t0 + 0.8 + k * 3.25, y0 = Math.min(L2, (Math.floor(t - ST.t0) + 1) * 0.3), hgt = 3.4;
    for (const sd of [-1, 1]) {
      const z = sd * (ST.half - 0.35);
      for (const dz of [-0.08, 0.08]) box(0.05, hgt, 0.05, white, { x: t + dz, y: y0 + hgt / 2, z, parent: stairG });
      for (let q = 0; q < 7; q++) box(0.2, 0.03, 0.03, white, { x: t, y: y0 + 0.3 + q * 0.5, z, parent: stairG, cast: false });
      for (let q = 0; q < 9; q++) archBulbs.push(new THREE.Vector3(t + 0.07, y0 + 0.25 + q * 0.4, z));
    }
    // round top: a half circle of truss over the stairs
    const R = ST.half - 0.35, segs = 12;
    for (let q = 0; q < segs; q++) {
      const a0 = Math.PI * q / segs, a1 = Math.PI * (q + 1) / segs;
      const p0 = [y0 + hgt + Math.sin(a0) * R * 0.6, Math.cos(a0) * R], p1 = [y0 + hgt + Math.sin(a1) * R * 0.6, Math.cos(a1) * R];
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const b = box(0.05, 0.05, len, white, { x: t, y: (p0[0] + p1[0]) / 2, z: (p0[1] + p1[1]) / 2, parent: stairG, cast: false });
      b.rotation.x = Math.atan2(-(p1[0] - p0[0]), p1[1] - p0[1]);
      archBulbs.push(new THREE.Vector3(t + 0.07, p0[0], p0[1]));
    }
    const sp = starPts(t, y0 + hgt + R * 0.6 + 0.95, 0.8);
    for (let j = 0; j < 10; j++) {
      const a = sp[j], b = sp[(j + 1) % 10], len = a.distanceTo(b);
      const bar = box(0.05, 0.05, len, white, { x: t, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, parent: stairG, cast: false });
      bar.rotation.x = -Math.atan2(b.y - a.y, b.z - a.z);
      for (let q = 0; q < 3; q++) archBulbs.push(a.clone().lerp(b, q / 3).setX(t + 0.06));
    }
  }
  stairG.updateMatrixWorld(true);
  for (const p of archBulbs) bulbs.push(p.applyMatrix4(stairG.matrixWorld));

  // ----- shops -----
  const F = (x) => [S.x + (x - S.x) * 0.25, S.z + 28]; // the L1 and L2 shops turn a little toward the river
  const RW = 23, row = ['karaoke', 'records', 'makeupwear', 'streetwear', 'nail'];
  const rowStep = (W + 0.12) / RW / deg;
  const place = {
    liveclub: { a: -155, r: 25, y: L1 }, vinyl: { a: -141, r: 21.6, y: L1 },
    coffee: { a: -12, r: 23.6, y: L1 }, guitar: { a: -46, r: 34.7, y: L2 },
  };
  row.forEach((id, i) => { place[id] = { a: -82.5 + (i - 2) * rowStep, r: RW, y: L15, radial: true }; });
  const shops = new Map();
  const shopPts = [];
  CITY.shops.forEach((s) => {
    const p = place[s.id]; if (!p) return;
    const [x, z] = pol(p.a, p.r);
    const ry = p.radial ? Math.atan2(S.x - x, S.z - z) : (([fx, fz]) => Math.atan2(fx - x, fz - z))(F(x));
    const b = hongdaeShop(s, { seed: s.slot * 17 + 3 });
    b.group.position.set(x, p.y, z); b.group.rotation.y = ry;
    root.add(b.group); b.group.updateMatrixWorld(true);
    for (const [lx, ly, lz, w, d] of b.flowers) { const q = new THREE.Vector3(lx, ly, lz); b.group.localToWorld(q); flowers.addRect(q.x, q.z, w, d, q.y, 130, s.slot * 31 + Math.round(lx * 10)); }
    const door = b.door.clone(); b.group.localToWorld(door);
    nav.orect(x, z, W / 2 + 0.35, D / 2 + 0.35, ry, 1);
    shops.set(s.id, { ...b, shop: s, door, x, z, ry, labelPos: new THREE.Vector3(x, p.y + b.height + 1.2, z) });
    for (const [dx, dz] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2 + 1], [W / 2, D / 2 + 1]]) {
      const q = new THREE.Vector3(dx, 0, dz).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      shopPts.push(new THREE.Vector3(x + q.x, p.y, z + q.z), new THREE.Vector3(x + q.x, p.y + b.height + 1.6, z + q.z));
    }
  });

  // ----- KOLLAB STAGE, bigger, at the centre of the half-ring -----
  const SS = 1.55;
  const stageG = new THREE.Group(); stageG.position.set(S.x, 0, S.z); stageG.scale.setScalar(SS); root.add(stageG);
  cyl(2.6, 2.7, 0.55, black, { y: 0.275, parent: stageG }, 40);
  cyl(2.62, 2.62, 0.06, silver, { y: 0.56, parent: stageG }, 40);
  cyl(1.6, 1.6, 0.03, red, { y: 0.58, parent: stageG }, 32);
  const truss = (x, y, z, w, h, d) => {
    for (const [dx, dz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) box(0.05, h, 0.05, silver, { x: x + dx, y: y + h / 2, z: z + dz, parent: stageG });
    const n = Math.round(h / 0.4);
    for (let i = 0; i < n; i++) { const yy = y + (i + 0.5) * h / n; const b1 = box(0.03, Math.hypot(w, h / n), 0.03, silver, { x, y: yy, z: z + d / 2, parent: stageG, cast: false }); b1.rotation.z = (i % 2 ? 1 : -1) * Math.atan2(w, h / n); const b2 = b1.clone(); b2.position.z = z - d / 2; stageG.add(b2); }
  };
  for (const sx of [-1, 1]) truss(sx * 2.9, 0, -0.6, 0.35, 4.6, 0.35);
  for (const dz of [-0.17, 0.17]) for (const dy of [-0.17, 0.17]) box(6.15, 0.05, 0.05, silver, { y: 4.75 + dy, z: -0.6 + dz, parent: stageG });
  // moving-head lights on the top beam
  for (let i = 0; i < 6; i++) { const lx = -2.2 + i * 0.88; box(0.22, 0.2, 0.22, black, { x: lx, y: 4.45, z: -0.3, parent: stageG }); cyl(0.07, 0.07, 0.04, mat(0xfff0c0, { emissive: 0xfff0c0, emissiveIntensity: 0.8 }), { x: lx, y: 4.33, z: -0.18, rx: 0.9, parent: stageG }, 10); }
  const marquee = bulbLetters('KOLLAB STAGE', 1024, 180, { body: '#e8501f', bg: null, step: 12, bulb: 3.8 });
  const marqueeM = new THREE.MeshStandardMaterial({ map: marquee, emissiveMap: marquee, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.5, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
  glow.signs.push(marqueeM);
  mesh(new THREE.PlaneGeometry(6.0, 1.05), marqueeM, { y: 5.55, z: -0.55, parent: stageG, cast: false }).userData.keep = true;
  const ledTex = [0, 1, 2].map((k) => textCanvas(512, 288, (g, w, h) => {
    const cs = [['#DC1F26', '#0A0A0A'], ['#7a3cff', '#ff4fa0'], ['#0A0A0A', '#DC1F26']][k];
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, cs[0]); gr.addColorStop(1, cs[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 64px NanumSquare, Nunito, sans-serif'; g.fillText(['HONGDAE', 'LIVE ON', 'BUSKING'][k], w / 2, h / 2 - 20);
    g.font = '700 30px NanumSquare, Nunito, sans-serif'; g.fillText(['KOLLAB City', 'Sat 1\u20135 PM PT', 'Sample'][k], w / 2, h / 2 + 44);
  }));
  const led = mesh(new THREE.PlaneGeometry(4.2, 2.4), new THREE.MeshBasicMaterial({ map: ledTex[0], toneMapped: false }), { y: 2.7, z: -0.82, parent: stageG, cast: false });
  led.userData.keep = true;
  box(4.4, 2.6, 0.1, black, { y: 2.7, z: -0.9, parent: stageG });
  // speaker stacks
  for (const sx of [-1, 1]) {
    for (let q = 0; q < 3; q++) box(0.8, 0.7, 0.6, black, { x: sx * 2.15, y: 0.58 + 0.35 + q * 0.72, z: 0.1, parent: stageG });
    for (let q = 0; q < 2; q++) box(0.9, 0.8, 0.7, black, { x: sx * 3.4, y: 0.4 + q * 0.82, z: 1.6, parent: stageG });
  }
  cyl(0.015, 0.015, 1.3, iron, { y: 1.2, z: 0.9, parent: stageG }, 6);
  const busker = chibi({ seed: 41, shirt: 0xffffff, pants: 0x1b2a44, shoes: 0x111111, hair: 0x1a1410 });
  busker.position.set(0.4, 0.58, 0.3); busker.scale.setScalar(1.1); stageG.add(busker);
  const gtr = new THREE.Group(); gtr.position.set(0, 0.5, 0.24); gtr.rotation.z = 0.5; busker.add(gtr);
  cyl(0.2, 0.2, 0.08, mat(0xb8743f, { roughness: 0.6 }), { rx: Math.PI / 2, parent: gtr }, 16);
  box(0.06, 0.55, 0.04, mat(0x3b2415), { y: 0.35, parent: gtr });
  const SP = 180, spGeo = new THREE.BufferGeometry(), spPos = new Float32Array(SP * 3), spVel = new Float32Array(SP * 3), spLife = new Float32Array(SP);
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: 0xffd27a, size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.position.set(S.x, 0.6 * SS, S.z); sparks.scale.setScalar(SS); sparks.frustumCulled = false; scene.add(sparks);
  nav.disc(S.x, S.z, 2.9 * SS, 1); nav.disc(S.x - 3.4 * SS, S.z + 1.6 * SS, 0.9, 1); nav.disc(S.x + 3.4 * SS, S.z + 1.6 * SS, 0.9, 1);
  crowns.push([new THREE.Vector3(S.x, 4.5, S.z - 0.6), 5.0]);

  // ----- HONGDAE bulb letters on the right terrace edge, facing the river -----
  {
    const cx = 17.2, cz = S.z - 2.8, ry = Math.atan2(-6 - cx, S.z + 34 - cz);
    const g = new THREE.Group(); g.position.set(cx, L1, cz); g.rotation.y = ry; root.add(g);
    [...'HONGDAE'].forEach((ch, i) => {
      const tex = bulbLetters(ch, 160, 200, { body: '#DC1F26', step: 12, bulb: 4 });
      const front = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.6, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
      const backT = bulbLetters(ch, 160, 200, { body: '#7a0e12', step: 999, bulb: 0 });
      const back = new THREE.MeshStandardMaterial({ map: backT, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 });
      glow.signs.push(front);
      const x = (i - 3) * 1.3;
      mesh(new THREE.PlaneGeometry(1.3, 1.62), front, { x, y: 1.0, z: 0, parent: g, cast: false }).userData.keep = true;
      for (let k = 1; k <= 3; k++) mesh(new THREE.PlaneGeometry(1.3, 1.62), back, { x, y: 1.0, z: -k * 0.04, parent: g });
    });
    box(9.4, 0.22, 0.7, black, { y: 0.11, z: -0.05, parent: g });
    nav.orect(cx, cz, 4.8, 0.5, ry, 1);
  }

  // ----- lamps, string lights, bunting, benches, trees -----
  const plazaLamps = [];
  for (let a = -168; a <= -50; a += 14) { const [x, z] = pol(a, 13.2); lamp(at(L1).g, x, z); nav.disc(x, z, 0.3, 1); plazaLamps.push(new THREE.Vector3(x, L1 + 3.3, z)); }
  for (let i = 0; i < plazaLamps.length - 1; i++) strings.add(plazaLamps[i], plazaLamps[i + 1], 0.45, 16);
  for (let i = 0; i < plazaLamps.length - 1; i += 2) { const [x, z] = pol(-161 + i * 14, 15.8); bench(at(L1).g, x, z, Math.atan2(S.x - x, S.z - z) + Math.PI); nav.disc(x, z, 0.8, 1); }
  // bunting from the shop fronts down to the plaza lamps
  for (const id of ['liveclub', 'vinyl', 'karaoke', 'makeupwear', 'streetwear', 'nail']) { const s = shops.get(id); if (!s) continue; const [x, z] = pol(polar(s.x, s.z)[1], 14); bunting.add(new THREE.Vector3(s.x, s.labelPos.y - 2.4, s.z).lerp(new THREE.Vector3(x, 0, z), 0.12), new THREE.Vector3(x, L1 + 3.2, z), 0.3, 9); }
  const promLamps = [];
  for (let x = -38; x <= 38; x += 7.6) { if (Math.abs(x - 5.5) < 3.5) continue; lamp(root, x, RIVER_Z - 1.3); nav.disc(x, RIVER_Z - 1.3, 0.3, 1); promLamps.push(new THREE.Vector3(x, 3.3, RIVER_Z - 1.3)); }
  for (let i = 0; i < promLamps.length - 1; i++) if (promLamps[i + 1].x - promLamps[i].x < 9) bunting.add(promLamps[i], promLamps[i + 1], 0.35, 12);
  for (const x of [-15, -9, 14, 20]) { bench(root, x, RIVER_Z - 2.1, 0); nav.disc(x, RIVER_Z - 2.1, 0.8, 1); }
  // trees: promenade, plaza, hill behind
  const tree = (x, z, s, seed, cherry = false) => { const y = heightAt(x, z), L = at(y); L.trees[cherry ? 'cherry' : 'green'](x, z, s, seed); nav.disc(x, z, 0.5, 1); crowns.push([new THREE.Vector3(x, y + 3.2 * s, z), 2.0 * s]); };
  tree(-16, S.z + 3, 1.1, 600); tree(-7.5, S.z + 5.8, 1.0, 601); tree(27.5, S.z + 5.4, 1.05, 602); tree(24, S.z + 4.4, 1.15, 603, true); tree(-33, S.z + 2.0, 1.2, 604); tree(33, S.z + 5.5, 1.1, 605);
  tree(-30, S.z - 4, 1.1, 606); tree(-25.5, S.z - 2, 1.0, 607);
  for (let a = -170; a <= -8; a += 7) { const rr = a > -60 ? 44 + (a % 3) * 2 : 31.5 + ((a / 7) % 2 ? 2 : 0); const [x, z] = pol(a, rr); const y = heightAt(x, z); at(y).trees.green(x, z, 1.2 + ((a / 7) % 3 ? 0.15 : 0), 700 + a); }
  for (let i = 0; i < 24; i++) { const x = -70 + i * 6, z = S.z - 52 - (i % 3) * 4; at(heightAt(x, z)).trees.green(x, z, 1.6 + (i % 2) * 0.3, 900 + i); }
  // pots along the promenade under the left plaza wall
  for (let a = -177; a <= -172; a += 1.6) { const [x, z] = pol(a, 10.6); cyl(0.26, 0.2, 0.4, mat(0x2a2b2e, { roughness: 0.7 }), { x, y: 0.2, z, parent: root }, 12); flowers.addDisc(x, z, 0.28, 0.42, 60, 950 + Math.round(a)); }

  // ----- hilltop park: lawn, playground, benches -----
  {
    const PY = L2 + 0.02, P = at(PY).g, steel = mat(0xc8ccd0, { metalness: 0.5, roughness: 0.4 }), yel = mat(0xffc83d, { roughness: 0.6 }), wood = mat(0xa8794f, { roughness: 0.8 });
    const grp = (a, r, ry = 0) => { const [x, z] = pol(a, r); const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; P.add(g); return [g, x, z]; };
    { const [g, x, z] = grp(-4, 32, 0.6); // slide tower
      for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) box(0.12, 2.4, 0.12, steel, { x: dx, y: 1.2, z: dz, parent: g });
      box(1.8, 0.15, 1.8, wood, { y: 1.5, parent: g });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.9, 4), red); roof.position.y = 2.85; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
      const sl = box(0.8, 0.08, 3.2, yel, { y: 0.8, z: 2.3, parent: g }); sl.rotation.x = 0.5;
      for (const sx of [-0.42, 0.42]) { const rl = box(0.06, 0.2, 3.2, yel, { x: sx, y: 0.92, z: 2.3, parent: g }); rl.rotation.x = 0.5; }
      for (let q = 0; q < 5; q++) box(0.7, 0.05, 0.05, steel, { y: 0.3 + q * 0.3, z: -0.95, parent: g });
      nav.orect(x, z, 1.2, 2.6, 0.6, 1); }
    { const [g, x, z] = grp(4, 35, 0.3); // swings
      for (const sx of [-1.6, 1.6]) for (const dz of [-1, 1]) { const l = box(0.1, 2.6, 0.1, red, { x: sx, y: 1.25, z: dz * 0.3, parent: g }); l.rotation.x = dz * 0.25; }
      box(3.4, 0.12, 0.12, red, { y: 2.5, parent: g });
      for (const sx of [-0.7, 0.7]) { for (const dx of [-0.2, 0.2]) box(0.02, 1.8, 0.02, steel, { x: sx + dx, y: 1.6, parent: g, cast: false }); box(0.55, 0.06, 0.3, mat(0x222222), { x: sx, y: 0.7, parent: g }); }
      nav.orect(x, z, 1.9, 0.9, 0.3, 1); }
    { const [g, x, z] = grp(-9, 37); // merry-go-round
      cyl(1.3, 1.3, 0.2, red, { y: 0.25, parent: g }, 24); cyl(0.08, 0.08, 1.0, steel, { y: 0.8, parent: g }, 8);
      for (let q = 0; q < 4; q++) { const h = box(2.4, 0.06, 0.06, steel, { y: 1.25, parent: g }); h.rotation.y = q * Math.PI / 4; }
      nav.disc(x, z, 1.5, 1); }
    { const [g, x, z] = grp(6, 30.8, 0.5); // seesaw
      box(0.3, 0.5, 0.3, steel, { y: 0.25, parent: g }); const b = box(3.4, 0.1, 0.35, yel, { y: 0.55, parent: g }); b.rotation.z = 0.2;
      nav.orect(x, z, 1.8, 0.4, 0.5, 1); }
    { const [g, x, z] = grp(0, 38.5, 0.3); // sandbox
      box(3, 0.25, 2.2, wood, { y: 0.12, parent: g }); box(2.7, 0.27, 1.9, mat(0xe9d49a, { roughness: 1 }), { y: 0.13, parent: g }); void x; void z; }
    for (const [a, r] of [[-11, 29.8], [-5, 29.6], [1, 29.6], [8, 29.8]]) { const [x, z] = pol(a, r); bench(P, x, z, Math.atan2(S.x - x, S.z - z) + Math.PI); nav.disc(x, z, 0.8, 1); }
    for (const [a, r] of [[-12, 32], [8.5, 37]]) { const [x, z] = pol(a, r); lamp(P, x, z); nav.disc(x, z, 0.3, 1); }
    for (const [a, r, s] of [[-13, 38.5, 1.1], [9, 39, 1.2], [-2, 41, 1.3]]) { const [x, z] = pol(a, r); at(PY).trees.green(x, z, s, 1000 + a); nav.disc(x, z, 0.6, 1); }
  }

  // ----- split-flap LIVE board on the promenade, facing the pier -----
  const bx = -26, bz = S.z + 6.2, bry = Math.atan2((DOCK.x0 + DOCK.x1) / 2 - bx, DOCK.z0 + 3 - bz);
  const board = liveBoard(root, bx, bz, bry); board.group.scale.setScalar(1.45);
  nav.orect(bx, bz, 4.0, 0.6, bry, 1);
  const clocks = [streetClock(root, S.x + 6.4, S.z + 4.8, -0.35), streetClock(root, DOCK.x1 + 2.0, RIVER_Z - 1.4, -0.35)];
  nav.disc(S.x + 6.4, S.z + 4.8, 0.5, 1); nav.disc(DOCK.x1 + 2.0, RIVER_Z - 1.4, 0.5, 1);

  // ----- river, pier, ferry -----
  const rv = buildRiver(root, flowers, strings, { name: 'HONGDAE', places: CITY.villages.map((v) => v.name) });
  {
    const ftex = textCanvas(1024, 160, (g, w, h) => { g.fillStyle = '#DC1F26'; g.fillRect(0, 0, w, h); g.fillStyle = '#0A0A0A'; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = '#ffffff'; g.font = '900 96px NanumSquare, Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KOLLAB FERRY', w / 2, h / 2 + 4); });
    const fm = new THREE.MeshStandardMaterial({ map: ftex, emissiveMap: ftex, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.5 });
    glow.signs.push(fm);
    const dcx = (DOCK.x0 + DOCK.x1) / 2;
    for (const sx of [-1, 1]) box(0.22, 3.6, 0.22, red, { x: dcx + sx * 2.45, y: 1.8, z: DOCK.z0 + 0.25, parent: root });
    box(5.2, 0.85, 0.16, fm, { x: dcx, y: 3.3, z: DOCK.z0 + 0.25, parent: root });
  }
  nav.rect(-60, RIVER_Z - 0.3, 60, RIVER_Z + 20, 1);
  nav.rect(DOCK.x0 + 0.3, RIVER_Z - 0.4, DOCK.x1 - 0.2, DOCK.z1 - 0.4, 0);
  rv.seongsuSign.removeFromParent(); // not in the approved layout; it hid the stage from the promenade
  nav.orect(rv.kiosk.position.x, rv.kiosk.position.z, 1.1, 0.9, 0, 1);
  nav.disc(rv.signpost.position.x, rv.signpost.position.z, 0.35, 1);
  const boat = ferry(); boat.position.set(DOCK.x1 + 1.6, -0.6, DOCK.z0 + 3.4); scene.add(boat);
  const boatHome = boat.position.clone();
  const boatHit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.5, 7.4), Object.assign(new THREE.MeshBasicMaterial(), { visible: false }));
  boatHit.userData = { dock: true }; boat.add(boatHit); boatHit.position.y = 1.0;
  const dockHit = new THREE.Mesh(new THREE.BoxGeometry(DOCK.x1 - DOCK.x0 + 1, 3, DOCK.z1 - DOCK.z0 + 1), Object.assign(new THREE.MeshBasicMaterial(), { visible: false }));
  dockHit.position.set((DOCK.x0 + DOCK.x1) / 2, 1.5, (DOCK.z0 + DOCK.z1) / 2); dockHit.userData = { dock: true }; scene.add(dockHit);

  // ----- KOLLAB staff on the pier -----
  const staff = [];
  const mkStaff = (seed, x, z, ry, parent = scene) => {
    const c = dressStaff(chibi({ seed, shirt: 0x111111, pants: 0x111111, shoes: 0x111111, skin: [0xffd9bf, 0xf2c3a0, 0xd9a47e][seed % 3] }));
    c.position.set(x, parent === scene ? 0.05 : 0, z); c.rotation.y = ry; c.scale.setScalar(1.05); parent.add(c); staff.push(c); return c;
  };
  mkStaff(24, DOCK.x1 - 0.8, DOCK.z0 + 2.2, -0.6);
  mkStaff(25, DOCK.x0 + 1.2, DOCK.z0 + 0.9, 0.5);
  const captain = mkStaff(26, -0.4, 0.4, Math.PI * 0.85, boat); captain.position.y = 0.38; captain.position.z = 1.3; if (boat.userData.deck) captain.position.set(...boat.userData.deck);

  // ----- instanced bits and batching -----
  for (const L of Object.values(levels)) L.trees.build(L.g);
  flowers.build(root);
  strings.build(root);
  bunting.build(root);
  const bulbIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), bulbMat(), bulbs.length);
  const mtx = new THREE.Matrix4(); bulbs.forEach((p, i) => { mtx.makeTranslation(p.x, p.y, p.z); bulbIM.setMatrixAt(i, mtx); });
  root.add(bulbIM);
  batchStatic(root);

  // tap targets
  const pickables = [...[...shops.values()].map((s) => s.hit), ...board.pickables, boatHit, dockHit];
  const boardHit = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.0, 0.6), Object.assign(new THREE.MeshBasicMaterial(), { visible: false }));
  boardHit.position.set(0, 2.9, 0); boardHit.userData = { board: true }; board.group.add(boardHit); pickables.push(boardHit);

  // tap-to-walk: march the ray over the height field
  function groundHit(ray) {
    const o = ray.ray.origin, d = ray.ray.direction; let prev = 0;
    for (let t = 0.5; t < 260; t += 0.4) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (y <= heightAt(x, z)) { let lo = prev, hi = t; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (o.y + d.y * m <= heightAt(o.x + d.x * m, o.z + d.z * m)) hi = m; else lo = m; } const px = o.x + d.x * hi, pz = o.z + d.z * hi; return new THREE.Vector3(px, heightAt(px, pz), pz); }
      prev = t;
    }
    return null;
  }

  const fitPts = [...shopPts,
    new THREE.Vector3(DOCK.x1 + 3.2, 0, DOCK.z1 + 0.5), new THREE.Vector3(bx - 4, 0, bz + 2), new THREE.Vector3(-36, 0, RIVER_Z + 1.5), new THREE.Vector3(34, 0, RIVER_Z + 1.5),
    ...[[-4, 32], [4, 35], [8.5, 37]].map(([a, r]) => { const [x, z] = pol(a, r); return new THREE.Vector3(x, L2 + 2.5, z); })];

  // ----- camera -----
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 700);
  const view = { target: new THREE.Vector3(), pos: new THREE.Vector3(), base: null, focus: null, k: 0, fov: 30, fogNear: 70, fogFar: 190, zoom: 1, pan: new THREE.Vector3() };
  const follow = { on: false, k: 1, yaw: 0, pitch: 0.27, dist: 6.5, yawGoal: 0, pitchGoal: 0.27, distGoal: 6.5, at: new THREE.Vector3(), from: null, portrait: false };
  const colliders = pickables.filter((m) => m.userData.shop);
  const camRay = new THREE.Raycaster();
  function fit(w, h) {
    camera.aspect = w / h;
    const portrait = h > w;
    camera.fov = portrait ? 34 : 30; view.fov = camera.fov; follow.portrait = portrait;
    camera.updateProjectionMatrix();
    // a three-quarter view from the front left, like Chloe's mockup
    const pitch = portrait ? 1.15 : 0.56, yaw = portrait ? -0.18 : -0.33;
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const target = new THREE.Vector3(S.x + 4, 0, S.z - 6);
    const topMargin = portrait ? 0.78 : 0.84, botMargin = portrait ? -0.6 : -0.92, side = portrait ? 1.0 : 0.97;
    let dist = 60;
    const v = new THREE.Vector3();
    for (let iter = 0; iter < 4; iter++) {
      let lo = 10, hi = 400;
      for (let i = 0; i < 30; i++) {
        dist = (lo + hi) / 2;
        camera.position.copy(target).addScaledVector(dir, dist); camera.lookAt(target); camera.updateMatrixWorld(true);
        let ok = true;
        for (const p of fitPts) { v.copy(p).project(camera); if (v.x < -side || v.x > side || v.y > topMargin || v.y < botMargin) { ok = false; break; } }
        if (ok) hi = dist; else lo = dist;
      }
      dist = hi;
      camera.position.copy(target).addScaledVector(dir, dist); camera.lookAt(target); camera.updateMatrixWorld(true);
      let minY = 9, maxY = -9, minX = 9, maxX = -9;
      for (const p of fitPts) { v.copy(p).project(camera); minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x); }
      const offY = ((topMargin + botMargin) / 2 - (minY + maxY) / 2), offX = -(minX + maxX) / 2;
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const scale = dist * Math.tan(camera.fov * Math.PI / 360);
      const fwd = new THREE.Vector3(up.x, 0, up.z).normalize();
      target.addScaledVector(fwd, -offY * scale / Math.max(0.3, Math.sin(pitch)));
      target.addScaledVector(right, -offX * scale * camera.aspect);
    }
    view.base = { target: target.clone(), pos: camera.position.clone() };
    view.fogNear = dist * 1.5; view.fogFar = dist * 4.5;
    if (!follow.on) { scene.fog.near = view.fogNear; scene.fog.far = view.fogFar; }
    if (follow.on) return;
    if (!view.focus) { view.target.copy(target); view.pos.copy(camera.position); }
  }
  function focusOn(p) { view.focus = p ? p.clone() : null; }
  function clampPan() {
    const lim = 34 * (1 - view.zoom) + 2;
    view.pan.x = THREE.MathUtils.clamp(view.pan.x, -lim, lim); view.pan.z = THREE.MathUtils.clamp(view.pan.z, -lim, lim * 0.6);
  }
  function setFollow(on, yaw) {
    if (on === follow.on) { if (yaw !== undefined) follow.yawGoal = yaw; return; }
    follow.on = on; follow.k = 0;
    follow.from = { pos: camera.position.clone(), target: view.target.clone(), fov: camera.fov };
    if (yaw !== undefined) follow.yaw = follow.yawGoal = yaw;
    view.zoom = 1; view.pan.set(0, 0, 0);
    if (!on) { view.focus = null; camera.fov = view.fov; camera.updateProjectionMatrix(); scene.fog.near = view.fogNear; scene.fog.far = view.fogFar; }
  }
  const fT = new THREE.Vector3(), fP = new THREE.Vector3(), fD = new THREE.Vector3();
  function followGoal() {
    const dist = follow.dist * (follow.portrait ? 1.2 : 1);
    fT.copy(follow.at); fT.y += 1.5;
    fD.set(Math.sin(follow.yaw) * Math.cos(follow.pitch), Math.sin(follow.pitch), Math.cos(follow.yaw) * Math.cos(follow.pitch));
    camRay.set(fT, fD); camRay.far = dist;
    const hit = camRay.intersectObjects(colliders, false)[0];
    let near = hit ? hit.distance : dist;
    for (const [c, r] of crowns) {
      const ox = fT.x - c.x, oy = fT.y - c.y, oz = fT.z - c.z;
      const b = ox * fD.x + oy * fD.y + oz * fD.z, cc = ox * ox + oy * oy + oz * oz - r * r, disc = b * b - cc;
      if (disc < 0 || cc < 0) continue;
      const t0 = -b - Math.sqrt(disc);
      if (t0 > 0 && t0 < near) near = t0;
    }
    const d = near < dist ? Math.max(1.6, near - 0.4) : dist;
    fP.copy(fT).addScaledVector(fD, d);
    const floor = heightAt(fP.x, fP.z) + 0.6;
    if (fP.y < floor) fP.y = floor;
  }

  // ----- sky blending -----
  let skyK = 0, skyTo = 0;
  function applyLook(k) {
    const L = blendLook(k);
    sky.uniforms.top.value.copy(L.top); sky.uniforms.mid.value.copy(L.mid); sky.uniforms.horizon.value.copy(L.horizon); sky.uniforms.cloudCol.value.copy(L.cloud);
    scene.fog.color.copy(L.fog);
    hemi.color.copy(L.hemiSky); hemi.groundColor.copy(L.hemiGround); hemi.intensity = L.hemi;
    sun.color.copy(L.sun); sun.intensity = L.sunI; sun.position.set(...L.sunPos);
    scene.environmentIntensity = L.env;
    rv.water.color.copy(L.water).lerp(WATER_BLUE, 0.85); // keep the river blue at sunset
    glow.interior.forEach((m) => (m.emissiveIntensity = L.interior * (m.userData.mult || 1)));
    [...glow.signs, ...riverGlow.signs].forEach((m) => (m.emissiveIntensity = L.signs * 1.25));
    if (lights.lamp) lights.lamp.emissiveIntensity = L.lamp;
    if (lights.bulbs) lights.bulbs.emissiveIntensity = L.bulbs * 1.2;
    if (lights.halo) lights.halo.opacity = Math.max(0, (k - 0.2) / 0.8) * 0.85;
    clocks.forEach((c) => (c.faceM.emissiveIntensity = 0.1 + k * 0.6));
    glass().iridescence = L.iridescence;
    scene.userData.exposure = L.exposure;
  }
  applyLook(0);

  let ride = null;
  function sail(done) { ride = { t: 0, done }; }

  let adT = 0, ledT = 0, ledK = 0, sparkT = 0;
  return {
    scene, camera, pickables, shops, board, clocks, nav, boat, staff, heightAt, groundHit,
    dockPoint: new THREE.Vector3(DOCK.x1 - 0.6, 0.05, DOCK.z0 + 3.4),
    boardPoint: new THREE.Vector3(bx + Math.sin(bry) * 3.2, 0, bz + Math.cos(bry) * 3.2),
    arrival: new THREE.Vector3((DOCK.x0 + DOCK.x1) / 2 - 0.6, 0.05, DOCK.z0 + 1.4),
    // the walking view starts on the promenade by the pier, looking at the stage and the star stairway
    walkStart: new THREE.Vector3(-9, 0, RIVER_Z - 2.6),
    walkStartYaw: Math.atan2(5 + 9, S.z - 9 - (RIVER_Z - 2.6)),
    fit, focusOn, sail, setFollow, follow,
    zoomMap(k, at) {
      const z0 = view.zoom, z1 = THREE.MathUtils.clamp(z0 * k, 0.3, 1);
      if (z1 === z0) return;
      if (at) { const c = view.base.target.clone().add(view.pan); view.pan.addScaledVector(at.clone().sub(c), 1 - z1 / z0); view.pan.y = 0; }
      view.zoom = z1; if (z1 >= 0.999) view.pan.multiplyScalar(0);
      clampPan();
    },
    panMap(dx, dz) { view.pan.x += dx; view.pan.z += dz; clampPan(); },
    get mapZoom() { return view.zoom; },
    setSky(mode, instant = false) { skyTo = mode === 'evening' ? 1 : 0; if (instant) { skyK = skyTo; applyLook(skyK); } },
    get skyK() { return skyK; },
    update(dt, t) {
      if (skyK !== skyTo) { skyK += Math.sign(skyTo - skyK) * Math.min(Math.abs(skyTo - skyK), dt / 4); applyLook(skyK); }
      sky.uniforms.shift.value = t * 0.004;
      board.update(dt, t);
      rv.water.normalMap.offset.set(t * 0.01, t * 0.006);
      for (const s of shops.values()) s.blink(t);
      adT += dt; if (adT > 4) { adT = 0; for (const s of shops.values()) s.nextAd(); }
      ledT += dt; if (ledT > 2.5) { ledT = 0; ledK = (ledK + 1) % 3; led.material.map = ledTex[ledK]; }
      // sparks: a burst every few seconds from both front corners of the stage
      sparkT += dt;
      const burst = (sparkT % 6) < 1.6;
      for (let i = 0; i < SP; i++) {
        spLife[i] -= dt;
        if (spLife[i] <= 0) {
          if (!burst) { spPos[i * 3 + 1] = -50; continue; }
          const sx = i % 2 ? 1 : -1;
          spPos[i * 3] = sx * 2.2; spPos[i * 3 + 1] = 0; spPos[i * 3 + 2] = 1.6;
          spVel[i * 3] = (Math.random() - 0.5) * 0.5; spVel[i * 3 + 1] = 3.5 + Math.random() * 1.5; spVel[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
          spLife[i] = 0.6 + Math.random() * 0.5;
        }
        spVel[i * 3 + 1] -= 9 * dt;
        spPos[i * 3] += spVel[i * 3] * dt; spPos[i * 3 + 1] += spVel[i * 3 + 1] * dt; spPos[i * 3 + 2] += spVel[i * 3 + 2] * dt;
      }
      spGeo.attributes.position.needsUpdate = true;
      // busker strums
      animateChibi(busker, t, 0); busker.userData.arms[1].rotation.x = -0.9 + Math.sin(t * 9) * 0.25;
      if (ride) {
        ride.t += dt;
        const k = Math.min(1, ride.t / 3.2), e = k * k * (3 - 2 * k);
        boat.position.x = boatHome.x + e * 34; boat.position.z = boatHome.z + Math.sin(e * Math.PI) * 2.5; boat.rotation.y = Math.PI / 2 * Math.min(1, k * 2.5);
        if (k >= 1) { const d = ride.done; ride = null; d && d(); }
      } else {
        boat.position.y = boatHome.y + Math.sin(t * 1.3) * 0.05; boat.rotation.z = Math.sin(t * 1.1) * 0.015;
      }
      boat.userData.flag.rotation.y = Math.sin(t * 3) * 0.2;
      staff.forEach((c, i) => { animateChibi(c, t + i, 0); const arm = c.userData.arms[1]; arm.rotation.z = c.userData.waving ? 2.4 + Math.sin(t * 8) * 0.35 : 0.12; });
      if (follow.on) {
        const ek = Math.min(1, dt * 6);
        let dy = follow.yawGoal - follow.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        follow.yaw += dy * ek; follow.pitch += (follow.pitchGoal - follow.pitch) * ek; follow.dist += (follow.distGoal - follow.dist) * ek;
        followGoal();
        const fov = follow.portrait ? 58 : 48;
        if (follow.k < 1) {
          follow.k = Math.min(1, follow.k + dt / 2.6);
          const e = follow.k * follow.k * (3 - 2 * follow.k);
          view.pos.copy(follow.from.pos).lerp(fP, e);
          view.pos.y += Math.sin(e * Math.PI) * 4;
          view.target.copy(follow.from.target).lerp(fT, e);
          camera.fov = follow.from.fov + (fov - follow.from.fov) * e;
          scene.fog.near = view.fogNear + (28 - view.fogNear) * e; scene.fog.far = view.fogFar + (130 - view.fogFar) * e;
        } else {
          view.pos.lerp(fP, Math.min(1, dt * 5)); view.target.lerp(fT, Math.min(1, dt * 7));
          camera.fov = fov; scene.fog.near = 28; scene.fog.far = 130;
        }
        camera.updateProjectionMatrix();
        camera.position.copy(view.pos); camera.lookAt(view.target);
        return;
      }
      if (follow.k < 1 && follow.from) {
        follow.k = Math.min(1, follow.k + dt / 1.8);
        const e = follow.k * follow.k * (3 - 2 * follow.k);
        view.pos.copy(follow.from.pos).lerp(view.base.pos, e); view.target.copy(follow.from.target).lerp(view.base.target, e);
        camera.fov = follow.from.fov + (view.fov - follow.from.fov) * e; camera.updateProjectionMatrix();
        camera.position.copy(view.pos); camera.lookAt(view.target);
        return;
      }
      const baseT = view.base.target.clone().add(view.pan);
      const goalT = view.focus ? baseT.clone().lerp(view.focus, 0.15) : baseT;
      const goalP = view.base.pos.clone().sub(view.base.target).multiplyScalar(view.zoom * (view.focus ? 0.93 : 1)).add(goalT);
      view.target.lerp(goalT, Math.min(1, dt * 3)); view.pos.lerp(goalP, Math.min(1, dt * 3));
      camera.position.copy(view.pos); camera.lookAt(view.target);
    },
    resetBoat() { boat.position.copy(boatHome); boat.rotation.set(0, 0, 0); },
  };
}
