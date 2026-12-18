// HONGDAE: the second KOLLAB City village. A music and street-style hill town by the river:
// KOLLAB STAGE on the promenade, amphitheatre steps up to a street of neon shops,
// a star-lit stairway up to the GUITAR shop, and COFFEE at the foot of the stairs.
import * as THREE from 'three';
import { mat, box, cyl, mesh, rng, chibi, animateChibi, paverTex } from '../common.js';
import { FlowerField, batchStatic, textCanvas } from '../seongsu/util.js';
import { glow, glass, W, D } from '../seongsu/buildings.js';
import { Trees, lamp, bench, StringLights, streetClock, liveBoard, dressStaff, lights, bulbMat } from '../seongsu/props.js';
import { buildRiver, ferry, RIVER_Z, DOCK, riverGlow } from '../seongsu/river.js';
import { skyDome, blendLook } from '../seongsu/sky.js';
import { NavGrid } from '../seongsu/nav.js';
import { hongdaeShop } from './buildings.js';

const L1 = 2.4, L2 = 4.8; // terrace heights
const AMPH = { x: 12, z0: -1.8, z1: 3 }; // amphitheatre steps |x| < 12, z from 3 (bottom) to -1.8 (top)
const STAIR = { x0: 16.3, x1: 21.7, z0: -12, z1: 4 }; // star stairway, 1 m treads, 0.3 m risers
const STAGE = { x: -5.5, z: 8.4 };

// Where each shop stands: x, z, base height
const SLOTS = [
  [-20.4, -9.3, L1], [-14.8, -9.3, L1], [-9.2, -9.3, L1], [-3.6, -9.3, L1], [2.0, -9.3, L1], [7.6, -9.3, L1], [13.2, -9.3, L1],
  [26.3, -1.0, 0], [21.6, -16.6, L2],
];

// Walking height of the ground at (x, z).
export function heightAt(x, z) {
  if (x >= STAIR.x0 && x <= STAIR.x1 && z <= STAIR.z1 && z > STAIR.z0) return Math.min(L2, (Math.floor(STAIR.z1 - z) + 1) * 0.3);
  if (z >= 3.0 || (x > STAIR.x1 && z > -3.4)) return 0;
  if (x > STAIR.x0 && z <= STAIR.z0) return L2;
  if (Math.abs(x) < AMPH.x && z > AMPH.z0) return Math.min(L1, (Math.floor((AMPH.z1 - z) / 0.6) + 1) * 0.3);
  return L1;
}

function tiled(tex, w, d, size) {
  const t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / size, d / size); return t;
}

// colourful wall mural for the retaining wall (abstract shapes, no words)
function muralTex() {
  const r = rng(404);
  return textCanvas(2048, 160, (g, w, h) => {
    g.fillStyle = '#e9e6e1'; g.fillRect(0, 0, w, h);
    const cols = ['#DC1F26', '#0A0A0A', '#ff6ad5', '#3ee0ff', '#ffd34d', '#4fe3c1', '#c86bff', '#ff9e3d'];
    for (let i = 0; i < 70; i++) {
      g.fillStyle = cols[r() * cols.length | 0]; g.globalAlpha = 0.85;
      const x = r() * w, y = r() * h, s = 20 + r() * 70;
      const k = r();
      if (k < 0.35) { g.beginPath(); g.arc(x, y, s / 2, 0, 7); g.fill(); }
      else if (k < 0.6) { g.save(); g.translate(x, y); g.rotate(r() * 3); g.fillRect(-s, -8, s * 2, 16); g.restore(); }
      else if (k < 0.8) { g.lineWidth = 8; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x - s, y); for (let j = 0; j < 6; j++) g.lineTo(x - s + j * s / 2.5, y + (j % 2 ? -1 : 1) * s / 3); g.stroke(); }
      else { g.beginPath(); g.moveTo(x, y - s / 2); for (let j = 1; j < 10; j++) { const a = j * Math.PI / 5, rr = j % 2 ? s / 5 : s / 2; g.lineTo(x + Math.sin(a) * rr, y - Math.cos(a) * rr); } g.closePath(); g.fill(); }
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, h - 10, w, 10);
  });
}

// letters drawn as glowing bulbs, for the big HONGDAE letters and the KOLLAB STAGE marquee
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

export function createHongdae(CITY) {
  const scene = new THREE.Scene();
  const root = new THREE.Group(); scene.add(root);
  const flowers = new FlowerField(7000);
  const trees = new Trees(), trees1 = new Trees(), trees2 = new Trees();
  const up1 = new THREE.Group(); up1.position.y = L1; root.add(up1);
  const up2 = new THREE.Group(); up2.position.y = L2; root.add(up2);
  const strings = new StringLights();
  const bunting = new Bunting();
  const nav = new NavGrid(-32, -23, 32, RIVER_Z + 6.5, 0.5);
  const bulbs = []; // positions of loose bulbs (star arches)

  // ----- sky, light, fog -----
  const sky = skyDome(); scene.add(sky.dome);
  scene.fog = new THREE.Fog(0xe4eef3, 70, 190);
  const hemi = new THREE.HemisphereLight(0xe3f1ff, 0xb7d3a4, 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3e0, 3.0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 32, bottom: -32, near: 1, far: 170 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // ----- ground and terraces -----
  const paver = paverTex(8);
  const paveM = (w, d) => new THREE.MeshStandardMaterial({ map: tiled(paver, w, d, 2.4), roughness: 0.92 });
  const wallTex = textCanvas(256, 256, (g, w, h) => {
    const r = rng(5); g.fillStyle = '#c9c4bd'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const v = 185 + r() * 25 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.fillRect(j * 64 + (i % 2) * 32 + 2, i * 32 + 2, 60, 28); }
  });
  const wallM = (w, h) => new THREE.MeshStandardMaterial({ map: tiled(wallTex, w, h, 2.0), roughness: 0.92 });
  const grassM = mat(0x93c07a, { roughness: 1 });
  // promenade level
  mesh(new THREE.PlaneGeometry(84, RIVER_Z + 1 - 2.6), paveM(84, RIVER_Z - 1.6), { x: 0, y: 0, z: (RIVER_Z + 0.4 + 2.6) / 2, rx: -Math.PI / 2, cast: false, parent: root });
  mesh(new THREE.PlaneGeometry(10, 7), paveM(10, 7), { x: 27, y: 0.005, z: -0.4, rx: -Math.PI / 2, cast: false, parent: root });
  mesh(new THREE.CircleGeometry(150, 48, 0, Math.PI), grassM, { y: -0.03, z: RIVER_Z, rx: -Math.PI / 2, cast: false, parent: root }).scale.set(1, 0.4, 1);
  // terrace blocks: [x0, z0, x1, z1, top]
  const block = (x0, z0, x1, z1, top, paved = true) => {
    const w = x1 - x0, d = z1 - z0;
    box(w, top, d, wallM(Math.max(w, d), top), { x: (x0 + x1) / 2, y: top / 2, z: (z0 + z1) / 2, parent: root });
    mesh(new THREE.PlaneGeometry(w, d), paved ? paveM(w, d) : grassM, { x: (x0 + x1) / 2, y: top + 0.01, z: (z0 + z1) / 2, rx: -Math.PI / 2, cast: false, parent: root });
  };
  block(-36, -6.9, STAIR.x0 - 0.3, AMPH.z0, L1); // upper street
  block(-36, -26, STAIR.x0 - 0.3, -6.9, L1, false); // behind the shops (grass)
  block(-36, AMPH.z0, -AMPH.x, AMPH.z1, L1);
  block(AMPH.x, AMPH.z0, STAIR.x0 - 0.3, AMPH.z1, L1);
  block(STAIR.x0 - 0.3, -26, 36, STAIR.z0, L2); // GUITAR level
  block(STAIR.x1 + 0.3, STAIR.z0, 36, -3.4, L2, false); // hill beside the stairs
  // mural on the front wall of the terrace (left part)
  const mural = new THREE.MeshStandardMaterial({ map: muralTex(), roughness: 0.9 });
  mesh(new THREE.PlaneGeometry(23.8, L1 - 0.1), mural, { x: -24, y: L1 / 2, z: AMPH.z1 + 0.012, cast: false, parent: root });
  // terrace railings
  const iron = mat(0x1d1d1f, { roughness: 0.45, metalness: 0.6 });
  const railing = (x0, x1, z, y) => {
    const len = x1 - x0, mid = (x0 + x1) / 2;
    box(len, 0.05, 0.05, iron, { x: mid, y: y + 1.0, z, parent: root });
    for (let x = x0; x <= x1 + 0.01; x += 0.6) box(0.03, 1.0, 0.03, iron, { x, y: y + 0.5, z, parent: root, cast: false });
  };
  railing(-35, -AMPH.x - 0.2, AMPH.z1 - 0.15, L1); railing(AMPH.x + 0.2, STAIR.x0 - 0.5, AMPH.z1 - 0.15, L1);
  railing(STAIR.x1 + 0.4, 31, -3.55, L2);
  // amphitheatre steps (8 x 0.3 m), light stone with wooden seats every other step
  const stoneA = mat(0xd9d5cf, { roughness: 0.9 }), stoneB = mat(0xcfcac3, { roughness: 0.9 }), seatM = mat(0xb07e52, { roughness: 0.8 });
  for (let i = 0; i < 8; i++) {
    const top = (i + 1) * 0.3, zf = AMPH.z1 - i * 0.6;
    box(AMPH.x * 2, top, zf - AMPH.z0, i % 2 ? stoneB : stoneA, { y: top / 2, z: (zf + AMPH.z0) / 2, parent: root });
    if (i % 2 === 0 && i < 7) for (const sx of [-1, 1]) box(AMPH.x - 2.2, 0.06, 0.42, seatM, { x: sx * (AMPH.x / 2 + 0.9), y: top + 0.03, z: zf - 0.3, parent: root });
  }
  // side walls of the amphitheatre
  for (const sx of [-1, 1]) box(0.4, L1 + 0.5, AMPH.z1 - AMPH.z0, wallM(5, 3), { x: sx * (AMPH.x + 0.2), y: (L1 + 0.5) / 2, z: (AMPH.z1 + AMPH.z0) / 2, parent: root });

  // star stairway: 16 treads, walls on both sides
  const stepM = mat(0xd3cec7, { roughness: 0.9 }), noseM = mat(0x8e8a85, { roughness: 0.8 });
  for (let i = 0; i < 16; i++) {
    const top = (i + 1) * 0.3, zf = STAIR.z1 - i;
    box(STAIR.x1 - STAIR.x0, top, zf - STAIR.z0, stepM, { x: (STAIR.x0 + STAIR.x1) / 2, y: top / 2, z: (zf + STAIR.z0) / 2, parent: root });
    box(STAIR.x1 - STAIR.x0, 0.04, 0.08, noseM, { x: (STAIR.x0 + STAIR.x1) / 2, y: top, z: zf - 0.04, parent: root, cast: false });
    for (const [x, sx] of [[STAIR.x0 - 0.15, -1], [STAIR.x1 + 0.15, 1]]) {
      const h = Math.max(top + 0.7, sx < 0 && zf < AMPH.z1 + 0.5 ? L1 + 0.3 : 0);
      box(0.3, h, 1.0, wallM(1, h), { x, y: h / 2, z: zf - 0.5, parent: root });
      // flower pots on the walls
      if (i % 3 === 1) { cyl(0.18, 0.13, 0.28, mat(0xc9774f, { roughness: 0.85 }), { x, y: h + 0.14, z: zf - 0.5, parent: root }, 10); flowers.addDisc(x, zf - 0.5, 0.2, h + 0.3, 40, 900 + i * 2 + (sx > 0 ? 1 : 0)); }
    }
  }

  // ----- shops -----
  nav.rect(-32, 3.5, 32, RIVER_Z - 0.2, 0); // promenade
  nav.rect(-AMPH.x + 0.4, AMPH.z0 - 0.1, AMPH.x - 0.4, 3.4, 0); // amphitheatre
  nav.rect(-30, -6.6, STAIR.x0 - 0.7, AMPH.z0, 0); // upper street
  nav.rect(-30, AMPH.z0, -AMPH.x - 0.6, 2.4, 0); nav.rect(AMPH.x + 0.6, AMPH.z0, STAIR.x0 - 0.7, 2.4, 0);
  nav.rect(STAIR.x0 + 0.3, STAIR.z0, STAIR.x1 - 0.3, STAIR.z1 + 0.2, 0); // stairs
  nav.rect(STAIR.x0 + 0.3, -21, 30, STAIR.z0 - 0.1, 0); // GUITAR level
  nav.rect(STAIR.x1 + 0.6, 1.6, 31, 3.4, 0); // COFFEE lane
  const shops = new Map();
  CITY.shops.forEach((s) => {
    const [x, z, y] = SLOTS[s.slot];
    const b = hongdaeShop(s, { seed: s.slot * 17 + 3 });
    b.group.position.set(x, y, z);
    root.add(b.group); b.group.updateMatrixWorld(true);
    for (const [lx, ly, lz, w, d] of b.flowers) { const p = new THREE.Vector3(lx, ly, lz); b.group.localToWorld(p); flowers.addRect(p.x, p.z, w, d, p.y, 130, s.slot * 31 + Math.round(lx * 10)); }
    const door = b.door.clone(); b.group.localToWorld(door);
    nav.orect(x, z, W / 2 + 0.35, D / 2 + 0.35, 0, 1);
    shops.set(s.id, { ...b, shop: s, door, x, z, ry: 0, labelPos: new THREE.Vector3(x, y + b.height + 1.2, z) });
  });

  // ----- KOLLAB STAGE on the promenade -----
  const stageG = new THREE.Group(); stageG.position.set(STAGE.x, 0, STAGE.z); root.add(stageG);
  const black = mat(0x111114, { roughness: 0.5 }), silver = mat(0xD3D3D3, { roughness: 0.3, metalness: 0.8 }), white = mat(0xf4f4f4, { roughness: 0.5 });
  cyl(2.6, 2.7, 0.55, black, { y: 0.275, parent: stageG }, 40);
  cyl(2.62, 2.62, 0.06, silver, { y: 0.56, parent: stageG }, 40);
  cyl(1.6, 1.6, 0.03, mat(0xDC1F26, { roughness: 0.6 }), { y: 0.58, parent: stageG }, 32);
  // truss towers and top beam (white lattice)
  const truss = (x, y, z, w, h, d) => {
    for (const [dx, dz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) box(0.05, h, 0.05, white, { x: x + dx, y: y + h / 2, z: z + dz, parent: stageG });
    const n = Math.round(h / 0.4);
    for (let i = 0; i < n; i++) { const yy = y + (i + 0.5) * h / n; const b1 = box(0.03, Math.hypot(w, h / n), 0.03, white, { x, y: yy, z: z + d / 2, parent: stageG, cast: false }); b1.rotation.z = (i % 2 ? 1 : -1) * Math.atan2(w, h / n); const b2 = b1.clone(); b2.position.z = z - d / 2; stageG.add(b2); }
  };
  for (const sx of [-1, 1]) truss(sx * 2.9, 0, -0.6, 0.35, 4.6, 0.35);
  const beam = (y) => { for (const dz of [-0.17, 0.17]) for (const dy of [-0.17, 0.17]) box(6.15, 0.05, 0.05, white, { y: y + dy, z: -0.6 + dz, parent: stageG }); };
  beam(4.75);
  const marquee = bulbLetters('KOLLAB STAGE', 1024, 160, { body: '#DC1F26', bg: '#0b0b0d', step: 12, bulb: 3.6 });
  const marqueeM = new THREE.MeshStandardMaterial({ map: marquee, emissiveMap: marquee, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.5 });
  glow.signs.push(marqueeM);
  box(5.0, 0.8, 0.12, marqueeM, { y: 4.35, z: -0.4, parent: stageG });
  // LED screen
  const ledTex = [0, 1, 2].map((k) => textCanvas(512, 288, (g, w, h) => {
    const cs = [['#DC1F26', '#0A0A0A'], ['#ff6ad5', '#3ee0ff'], ['#0A0A0A', '#DC1F26']][k];
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, cs[0]); gr.addColorStop(1, cs[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 64px NanumSquare, Nunito, sans-serif'; g.fillText(['HONGDAE', 'LIVE ON', 'BUSKING'][k], w / 2, h / 2 - 20);
    g.font = '700 30px NanumSquare, Nunito, sans-serif'; g.fillText(['KOLLAB City', 'Sat 1\u20135 PM PT', 'Sample'][k], w / 2, h / 2 + 44);
  }));
  const led = mesh(new THREE.PlaneGeometry(3.6, 2.0), new THREE.MeshBasicMaterial({ map: ledTex[0], toneMapped: false }), { y: 2.55, z: -0.82, parent: stageG, cast: false });
  led.userData.keep = true;
  box(3.8, 2.2, 0.1, black, { y: 2.55, z: -0.9, parent: stageG });
  for (const sx of [-1, 1]) { box(0.7, 1.4, 0.6, black, { x: sx * 2.0, y: 1.28, z: 0.1, parent: stageG }); for (const yy of [0.95, 1.55]) cyl(0.18, 0.18, 0.02, mat(0x3a3a3a), { x: sx * 2.0, y: yy, z: 0.41, rx: Math.PI / 2, parent: stageG }, 14); }
  cyl(0.015, 0.015, 1.3, iron, { y: 1.2, z: 0.9, parent: stageG }, 6);
  // busker with a guitar
  const busker = chibi({ seed: 41, shirt: 0xffffff, pants: 0x1b2a44, shoes: 0x111111, hair: 0x1a1410 });
  busker.position.set(0.4, 0.58, 0.3); busker.scale.setScalar(1.1); stageG.add(busker);
  const gtr = new THREE.Group(); gtr.position.set(0, 0.85, 0.28); gtr.rotation.z = 0.5; busker.add(gtr);
  cyl(0.2, 0.2, 0.08, mat(0xb8743f, { roughness: 0.6 }), { rx: Math.PI / 2, parent: gtr }, 16);
  box(0.06, 0.55, 0.04, mat(0x3b2415), { y: 0.35, parent: gtr });
  // spark fountains at the front of the stage
  const SP = 140, spGeo = new THREE.BufferGeometry(), spPos = new Float32Array(SP * 3), spVel = new Float32Array(SP * 3), spLife = new Float32Array(SP);
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: 0xffd27a, size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.position.set(STAGE.x, 0.6, STAGE.z); sparks.frustumCulled = false; scene.add(sparks);
  nav.disc(STAGE.x, STAGE.z, 3.1, 1);
  const crowns = [[new THREE.Vector3(STAGE.x, 2.5, STAGE.z - 0.5), 3.2]];

  // ----- big HONGDAE bulb letters in front of the mural -----
  const word = 'HONGDAE';
  [...word].forEach((ch, i) => {
    const tex = bulbLetters(ch, 160, 200, { body: '#DC1F26', step: 12, bulb: 4 });
    const front = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.6, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
    const backT = bulbLetters(ch, 160, 200, { body: '#7a0e12', step: 999, bulb: 0 });
    const back = new THREE.MeshStandardMaterial({ map: backT, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 });
    glow.signs.push(front);
    const x = -29 + i * 1.45, z = 4.4;
    mesh(new THREE.PlaneGeometry(1.4, 1.75), front, { x, y: 1.25, z, parent: root, cast: false }).userData.keep = true;
    for (let k = 1; k <= 3; k++) mesh(new THREE.PlaneGeometry(1.4, 1.75), back, { x, y: 1.25, z: z - k * 0.04, parent: root });
  });
  box(10.6, 0.35, 0.8, black, { x: -24.6, y: 0.18, z: 4.3, parent: root });
  nav.rect(-30.2, 3.7, -19.2, 4.9, 1);

  // ----- star light arches over the stairway -----
  const archM = white;
  const starPts = (cx, cy, z, R) => { const pts = []; for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5, rr = j % 2 ? R * 0.45 : R; pts.push(new THREE.Vector3(cx + Math.sin(a) * rr, cy + Math.cos(a) * rr, z)); } return pts; };
  for (const z of [3.0, 0.0, -3.0, -6.0, -9.0]) {
    const y0 = heightAt(19, z), hgt = 3.5, xm = (STAIR.x0 + STAIR.x1) / 2;
    for (const x of [STAIR.x0 + 0.45, STAIR.x1 - 0.45]) {
      for (const dx of [-0.08, 0.08]) box(0.05, hgt, 0.05, archM, { x: x + dx, y: y0 + hgt / 2, z, parent: root });
      for (let k = 0; k < 7; k++) box(0.2, 0.03, 0.03, archM, { x, y: y0 + 0.3 + k * 0.5, z, parent: root, cast: false });
      for (let k = 0; k < 9; k++) bulbs.push(new THREE.Vector3(x, y0 + 0.25 + k * 0.4, z + 0.06));
      nav.disc(x, z, 0.3, 1);
    }
    for (const dy of [-0.08, 0.08]) box(STAIR.x1 - STAIR.x0 - 0.9, 0.05, 0.05, archM, { x: xm, y: y0 + hgt + dy, z, parent: root });
    for (let k = 0; k <= 12; k++) bulbs.push(new THREE.Vector3(STAIR.x0 + 0.45 + k * (STAIR.x1 - STAIR.x0 - 0.9) / 12, y0 + hgt - 0.12, z + 0.06));
    // star on top
    const sp = starPts(xm, y0 + hgt + 0.95, z, 0.85);
    for (let j = 0; j < 10; j++) {
      const a = sp[j], b = sp[(j + 1) % 10], len = a.distanceTo(b);
      const bar = box(len, 0.05, 0.05, archM, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z, parent: root }); bar.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      for (let k = 0; k < 3; k++) bulbs.push(a.clone().lerp(b, k / 3).setZ(z + 0.05));
    }
    box(0.05, 0.55, 0.05, archM, { x: xm, y: y0 + hgt + 0.1, z, parent: root });
  }
  // string lights from the arches to the walls
  for (const z of [3.0, -3.0, -9.0]) { const y0 = heightAt(19, z); strings.add(new THREE.Vector3(STAIR.x0 + 0.45, y0 + 3.4, z), new THREE.Vector3(STAIR.x0 + 0.45, y0 + 3.4, z - 3), 0.25, 10); strings.add(new THREE.Vector3(STAIR.x1 - 0.45, y0 + 3.4, z), new THREE.Vector3(STAIR.x1 - 0.45, y0 + 3.4, z - 3), 0.25, 10); }

  // ----- upper street: lamps, string lights, bunting, benches -----
  const streetLamps = [];
  for (let x = -24; x <= 14; x += 7.6) { lamp(up1, x, -2.4); nav.disc(x, -2.4, 0.3, 1); streetLamps.push(new THREE.Vector3(x, L1 + 3.3, -2.4)); }
  for (let i = 0; i < streetLamps.length - 1; i++) strings.add(streetLamps[i], streetLamps[i + 1], 0.45, 16);
  for (const [x] of SLOTS.slice(0, 7)) bunting.add(new THREE.Vector3(x - 2.4, L1 + 5.6, -7.0), new THREE.Vector3(x + 1.0, L1 + 3.4, -2.6), 0.3, 9);
  for (const x of [-27, -17, 14.2]) { bench(up1, x, -3.2, Math.PI); nav.disc(x, -3.2, 0.8, 1); }

  // ----- promenade: lamps, benches, bunting over the plaza, trees -----
  const promLamps = [];
  for (let x = -30; x <= 30; x += 7.5) { if (Math.abs(x - 5.5) < 3) continue; lamp(root, x, 10.3); nav.disc(x, 10.3, 0.3, 1); promLamps.push(new THREE.Vector3(x, 3.3, 10.3)); }
  for (let i = 0; i < promLamps.length - 1; i++) if (promLamps[i + 1].x - promLamps[i].x < 9) bunting.add(promLamps[i], promLamps[i + 1], 0.35, 12);
  for (const x of [-15, 10.5, 14.5]) { bench(root, x, 9.4, Math.PI); nav.disc(x, 9.4, 0.8, 1); }
  for (const [x, z] of [[-1.2, 5.2], [1.2, 5.2]]) { lamp(root, x, z); nav.disc(x, z, 0.3, 1); }
  bunting.add(new THREE.Vector3(-1.2, 3.3, 5.2), new THREE.Vector3(STAGE.x + 2.9, 4.6, STAGE.z - 0.6), 0.4, 12);
  const greens = [[-11.5, 6.0], [12.5, 5.6], [-34, 6], [30.5, 7], [-19.5, 7.5]];
  greens.forEach(([x, z], i) => { trees.green(x, z, 1.05 + (i % 2) * 0.15, 600 + i); nav.disc(x, z, 0.5, 1); crowns.push([new THREE.Vector3(x, 3.2, z), 2.0]); });
  trees.cherry(24.5, 6.4, 1.1, 650); nav.disc(24.5, 6.4, 0.5, 1); crowns.push([new THREE.Vector3(24.5, 3.4, 6.4), 2.2]);
  // trees on the terraces and the hills behind
  for (let i = 0; i < 14; i++) { const x = -32 + i * 3.6, z = -13.5 - (i % 3) * 2.5; trees1.green(x, z, 1.1 + (i % 3) * 0.15, 700 + i); }
  for (const [x, z] of [[-28, -4.6], [-33, 0.5]]) { trees1.green(x, z, 1.0, 760 + x | 0); nav.disc(x, z, 0.6, 1); }
  for (let i = 0; i < 6; i++) trees2.green(23 + i * 2.2, -6 - (i % 2) * 2.5, 1.0 + (i % 3) * 0.12, 800 + i);
  for (let i = 0; i < 5; i++) trees2.green(16 + i * 3.4, -21.5 - (i % 2) * 1.5, 1.2, 820 + i);
  for (let i = 0; i < 22; i++) { const x = -60 + i * 5.6, z = -30 - (i % 3) * 3; trees1.green(x, z, 1.5 + (i % 2) * 0.25, 900 + i); }
  // pots along the promenade edge of the mural wall
  for (let x = -34; x < -12; x += 2.6) { cyl(0.26, 0.2, 0.4, mat(0x2a2b2e, { roughness: 0.7 }), { x, y: 0.2, z: 3.45, parent: root }, 12); flowers.addDisc(x, 3.45, 0.28, 0.42, 60, 950 + Math.round(x)); }

  // ----- LIVE NOW board, clocks -----
  const board = liveBoard(root, 9.6, 6.6, -0.35); nav.orect(9.6, 6.6, 2.9, 0.5, -0.35, 1);
  const clocks = [streetClock(root, -10.6, 9.2, 0.2), streetClock(root, DOCK.x1 + 2.0, RIVER_Z - 1.4, -0.35)];
  nav.disc(-10.6, 9.2, 0.5, 1); nav.disc(DOCK.x1 + 2.0, RIVER_Z - 1.4, 0.5, 1);

  // ----- river, dock, ferry -----
  const rv = buildRiver(root, flowers, strings, { name: 'HONGDAE', places: CITY.villages.map((v) => v.name) });
  nav.rect(DOCK.x0 + 0.3, RIVER_Z - 0.4, DOCK.x1 - 0.2, DOCK.z1 - 0.4, 0);
  nav.orect(rv.kiosk.position.x, rv.kiosk.position.z, 1.1, 0.9, 0, 1);
  nav.disc(rv.signpost.position.x, rv.signpost.position.z, 0.35, 1);
  nav.rect(DOCK.x0 - 3.6 - 2.4, RIVER_Z - 1.4, DOCK.x0 - 3.6 + 2.4, RIVER_Z - 0.6, 1);
  const boat = ferry(); boat.position.set(DOCK.x1 + 1.6, -0.6, DOCK.z0 + 3.4); scene.add(boat);
  const boatHome = boat.position.clone();
  const boatHit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.5, 7.4), Object.assign(new THREE.MeshBasicMaterial(), { visible: false }));
  boatHit.userData = { dock: true }; boat.add(boatHit); boatHit.position.y = 1.0;
  const dockHit = new THREE.Mesh(new THREE.BoxGeometry(DOCK.x1 - DOCK.x0 + 1, 3, DOCK.z1 - DOCK.z0 + 1), Object.assign(new THREE.MeshBasicMaterial(), { visible: false }));
  dockHit.position.set((DOCK.x0 + DOCK.x1) / 2, 1.5, (DOCK.z0 + DOCK.z1) / 2); dockHit.userData = { dock: true }; scene.add(dockHit);

  // ----- KOLLAB staff -----
  const staff = [];
  const mkStaff = (seed, x, z, ry, parent = scene) => {
    const c = dressStaff(chibi({ seed, shirt: 0x111111, pants: 0x111111, shoes: 0x111111, skin: [0xffd9bf, 0xf2c3a0, 0xd9a47e][seed % 3] }));
    c.position.set(x, parent === scene ? 0.05 : 0, z); c.rotation.y = ry; c.scale.setScalar(1.05); parent.add(c); staff.push(c); return c;
  };
  mkStaff(24, DOCK.x1 - 0.8, DOCK.z0 + 2.2, -0.6);
  mkStaff(25, DOCK.x0 + 2.0, DOCK.z0 + 4.4, 0.4);
  const captain = mkStaff(26, -0.4, 0.4, Math.PI * 0.85, boat); captain.position.y = 0.38; captain.position.z = 1.3;
  nav.disc(DOCK.x1 - 0.8, DOCK.z0 + 2.2, 0.4, 1); nav.disc(DOCK.x0 + 2.0, DOCK.z0 + 4.4, 0.4, 1);

  // ----- instanced bits and batching -----
  trees.build(root); trees1.build(up1); trees2.build(up2);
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

  // invisible walking surfaces, for tap-to-walk on the terraces and stairs
  const proxM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const quad = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); const m = new THREE.Mesh(g, proxM); m.updateMatrixWorld(true); return m; };
  const flat = (x0, z0, x1, z1, y) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
  const surfaces = [
    flat(-60, 3.0, 60, RIVER_Z + 8, 0), flat(STAIR.x1, -3.4, 36, 3.0, 0),
    flat(-40, -26, STAIR.x0, AMPH.z0, L1), flat(-40, AMPH.z0, -AMPH.x, AMPH.z1, L1), flat(AMPH.x, AMPH.z0, STAIR.x0, AMPH.z1, L1),
    quad([-AMPH.x, 0, AMPH.z1], [AMPH.x, 0, AMPH.z1], [AMPH.x, L1, AMPH.z0], [-AMPH.x, L1, AMPH.z0]),
    quad([STAIR.x0, 0, STAIR.z1], [STAIR.x1, 0, STAIR.z1], [STAIR.x1, L2, STAIR.z0], [STAIR.x0, L2, STAIR.z0]),
    flat(STAIR.x0, -26, 36, STAIR.z0, L2),
  ];
  const surfRay = new THREE.Raycaster();
  function groundHit(ray) { surfRay.ray.copy(ray.ray); const h = surfRay.intersectObjects(surfaces, false)[0]; return h ? h.point : null; }

  // ----- camera -----
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 700);
  const view = { target: new THREE.Vector3(), pos: new THREE.Vector3(), base: null, focus: null, k: 0, fov: 30, fogNear: 70, fogFar: 190 };
  const follow = { on: false, k: 1, yaw: 0, pitch: 0.27, dist: 6.5, at: new THREE.Vector3(), from: null, portrait: false };
  const colliders = pickables.filter((m) => m.userData.shop);
  const camRay = new THREE.Raycaster();
  const fitPts = [];
  for (const [x, z, y] of SLOTS) for (const [dx, dz] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2 + 1], [W / 2, D / 2 + 1]]) fitPts.push(new THREE.Vector3(x + dx, y, z + dz), new THREE.Vector3(x + dx, y + 7.2, z + dz));
  fitPts.push(new THREE.Vector3(DOCK.x1 + 3.2, 0, DOCK.z1 + 0.5), new THREE.Vector3(-29, 0, RIVER_Z + 1.5), new THREE.Vector3(29, 0, RIVER_Z + 1.5));
  function fit(w, h) {
    camera.aspect = w / h;
    const portrait = h > w;
    camera.fov = portrait ? 34 : 30; view.fov = camera.fov; follow.portrait = portrait;
    camera.updateProjectionMatrix();
    const pitch = portrait ? 1.22 : 0.62;
    const dir = new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch));
    const target = new THREE.Vector3(0, 0, 1.0);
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
  function setFollow(on, yaw) {
    if (on === follow.on) { if (yaw !== undefined) follow.yaw = yaw; return; }
    follow.on = on; follow.k = 0;
    follow.from = { pos: camera.position.clone(), target: view.target.clone(), fov: camera.fov };
    if (yaw !== undefined) follow.yaw = yaw;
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
    rv.water.color.copy(L.water);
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
    boardPoint: new THREE.Vector3(9.3, 0, 8.4),
    arrival: new THREE.Vector3((DOCK.x0 + DOCK.x1) / 2 - 0.6, 0.05, DOCK.z0 + 1.4),
    // the walking view starts on the promenade, looking at the stage and the steps up to the shops
    walkStart: new THREE.Vector3(3.4, 0, 5.8),
    walkStartYaw: -2.6,
    fit, focusOn, sail, setFollow, follow,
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
          view.pos.lerp(fP, Math.min(1, dt * 9)); view.target.lerp(fT, Math.min(1, dt * 12));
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
      const goalT = view.focus ? view.base.target.clone().lerp(view.focus, 0.15) : view.base.target;
      const goalP = view.focus ? view.base.pos.clone().sub(view.base.target).multiplyScalar(0.93).add(goalT) : view.base.pos;
      view.target.lerp(goalT, Math.min(1, dt * 3)); view.pos.lerp(goalP, Math.min(1, dt * 3));
      camera.position.copy(view.pos); camera.lookAt(view.target);
    },
    resetBoat() { boat.position.copy(boatHome); boat.rotation.set(0, 0, 0); },
  };
}
