// River front: water, stone embankment with railing, the flower dock with ferry kiosk and signpost,
// the big SEONGSU sign, the ferry itself, and the elevated railway with its train.
import * as THREE from 'three';
import { street, photoKiosk, photoFerry } from '../village/photo-props.js';
import { photoOn } from '../village/photo-load.js';
import { mat, box, cyl, ball, mesh, rng, canvasTex, C } from '../common.js';
import { textCanvas, fitFont } from './util.js';
import { lamp } from './props.js';
import { soonLabel } from '../../worker/villages.js';
import { Water } from 'three/examples/jsm/objects/Water.js';

export const RIVER_Z = 13.6; // the railing line
export const DOCK = { x0: 3.0, x1: 8.0, z0: RIVER_Z - 0.2, z1: RIVER_Z + 6.0, y: 0.05 };

export const riverGlow = { signs: [], screens: [] };

function rippleNormal() {
  const r = rng(11);
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = r() * w, y = r() * h, rw = 10 + r() * 34, rh = 2 + r() * 4;
      const gr = g.createLinearGradient(x, y - rh, x, y + rh);
      gr.addColorStop(0, 'rgba(128,90,255,0.5)'); gr.addColorStop(1, 'rgba(128,166,255,0.5)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rw, rh, 0, 0, 7); g.fill();
    }
  }, { repeat: [10, 6], srgb: false });
  return t;
}

// Real-looking water: live reflections of sky and buildings with moving waves (three.js Water).
// Phones and ?water=0 get a lighter version: same wave texture, no reflection pass.
const waterNormals = (() => { let t = null; return () => { if (!t) { t = new THREE.TextureLoader().load('/tex/waternormals.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; }; })();
function realWater(root) {
  const q = new URLSearchParams(location.search).get('water');
  const phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
  const geo = new THREE.PlaneGeometry(200, 60);
  const look = { color: new THREE.Color(0x6fb2c4), normalMap: { offset: new THREE.Vector2() } };
  if (q !== '0' && !(phone && q !== '1')) {
    const w = new Water(geo, { textureWidth: 512, textureHeight: 512, waterNormals: waterNormals(), sunDirection: new THREE.Vector3(0.35, 0.8, 0.45).normalize(), sunColor: 0xfff4e0, waterColor: 0x1f5566, distortionScale: 1.6, fog: true });
    w.rotation.x = -Math.PI / 2; w.position.set(0, -0.85, RIVER_Z + 30); w.userData.keep = true;
    w.material.uniforms.size.value = 2.2;
    const deep = new THREE.Color(), t0 = performance.now();
    const base = w.onBeforeRender;
    w.onBeforeRender = function (...a) {
      w.material.uniforms.time.value = (performance.now() - t0) / 1600;
      deep.copy(look.color).multiplyScalar(0.75); w.material.uniforms.waterColor.value.copy(deep);
      base.apply(this, a);
    };
    root.add(w);
    return look;
  }
  const n = waterNormals().clone(); n.repeat.set(14, 4); n.needsUpdate = true;
  const m = new THREE.MeshPhysicalMaterial({ color: 0x3d8197, roughness: 0.06, metalness: 0, normalMap: n, normalScale: new THREE.Vector2(0.55, 0.55), clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 });
  const wm = mesh(geo, m, { y: -0.85, z: RIVER_Z + 30, rx: -Math.PI / 2, cast: false });
  wm.userData.keep = true; root.add(wm);
  look.normalMap = n;
  wm.onBeforeRender = () => m.color.copy(look.color).multiplyScalar(0.62);
  return look;
}

export function buildRiver(root, flowers, strings, { name = 'SEONGSU', places = null } = {}) {
  const water = realWater(root);
  // far bank
  box(200, 1.2, 30, mat(0x9cc08a, { roughness: 1 }), { y: -0.6, z: RIVER_Z + 62, parent: root, cast: false });
  // embankment wall
  const stone = mat(0xd9d0c8, { roughness: 0.9 });
  box(120, 1.1, 0.7, stone, { y: -0.45, z: RIVER_Z + 0.05, parent: root });
  box(120, 0.12, 0.85, mat(0xece6e0, { roughness: 0.85 }), { y: 0.06, z: RIVER_Z + 0.05, parent: root });
  // black iron railing with flower boxes (gap for the dock)
  const iron = mat(0x1d1d1f, { roughness: 0.45, metalness: 0.6 });
  for (const [a, b] of [[-40, DOCK.x0 - 0.3], [DOCK.x1 + 0.3, 40]]) {
    const len = b - a, mid = (a + b) / 2;
    box(len, 0.05, 0.05, iron, { x: mid, y: 1.0, z: RIVER_Z - 0.1, parent: root });
    box(len, 0.04, 0.04, iron, { x: mid, y: 0.35, z: RIVER_Z - 0.1, parent: root });
    for (let x = a; x <= b; x += 0.5) box(0.025, 0.95, 0.025, iron, { x, y: 0.55, z: RIVER_Z - 0.1, parent: root, cast: false });
    for (let x = a + 1.5; x < b - 0.8; x += 3.0) {
      box(1.6, 0.22, 0.3, mat(0x3a3a3a, { roughness: 0.6 }), { x, y: 1.0, z: RIVER_Z - 0.3, parent: root });
      flowers.addRect(x, RIVER_Z - 0.3, 1.5, 0.25, 1.08, 40, Math.round(x * 7 + 99));
    }
  }

  // ---- the dock ----
  const plank = canvasTex(256, 256, (g, w, h) => {
    const r = rng(5); g.fillStyle = '#9b7652'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { const v = 130 + r() * 40 | 0; g.fillStyle = `rgb(${v},${v * 0.74 | 0},${v * 0.52 | 0})`; g.fillRect(0, i * 32 + 2, w, 28); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(60,40,20,${r() * 0.15})`; g.fillRect(r() * w, r() * h, 10 + r() * 30, 1); }
  }, { repeat: [3, 3] });
  const wood = new THREE.MeshStandardMaterial({ map: plank, roughness: 0.85 });
  const dw = DOCK.x1 - DOCK.x0, dd = DOCK.z1 - DOCK.z0, dcx = (DOCK.x0 + DOCK.x1) / 2, dcz = (DOCK.z0 + DOCK.z1) / 2;
  box(dw, 0.18, dd, wood, { x: dcx, y: -0.05, z: dcz, parent: root });
  const post = mat(0x6e5038, { roughness: 0.9 });
  for (let x = DOCK.x0; x <= DOCK.x1 + 0.01; x += dw / 3) for (const z of [DOCK.z0 + 1.2, DOCK.z1 - 0.1]) cyl(0.14, 0.14, 1.4, post, { x, y: -0.6, z, parent: root }, 8);
  // rails on the west side and end, open on the east (boat side)
  const rail = mat(0x8a6644, { roughness: 0.8 });
  box(0.1, 0.08, dd - 1.2, rail, { x: DOCK.x0 + 0.05, y: 0.95, z: dcz + 0.6, parent: root });
  box(dw, 0.08, 0.1, rail, { x: dcx, y: 0.95, z: DOCK.z1 - 0.05, parent: root });
  for (let z = DOCK.z0 + 1.2; z <= DOCK.z1; z += 1.0) box(0.08, 0.95, 0.08, rail, { x: DOCK.x0 + 0.05, y: 0.48, z, parent: root });
  for (let x = DOCK.x0; x <= DOCK.x1; x += 1.0) box(0.08, 0.95, 0.08, rail, { x, y: 0.48, z: DOCK.z1 - 0.05, parent: root });
  // flower pots along the dock
  const pot = mat(0xc9774f, { roughness: 0.85 });
  for (const [x, z] of [[DOCK.x0 + 0.45, DOCK.z0 + 2.0], [DOCK.x0 + 0.45, DOCK.z0 + 3.6], [DOCK.x0 + 0.45, DOCK.z1 - 0.6], [dcx, DOCK.z1 - 0.55], [DOCK.x1 - 0.5, DOCK.z1 - 0.55]]) {
    cyl(0.28, 0.2, 0.4, pot, { x, y: 0.24, z, parent: root }, 12);
    flowers.addDisc(x, z, 0.3, 0.42, 60, Math.round(x * 13 + z * 7));
  }
  // flower pergola over the dock entrance
  const pm = mat(0xffffff, { roughness: 0.6 });
  for (const x of [DOCK.x0 + 0.3, DOCK.x1 - 0.3]) for (const z of [DOCK.z0 + 0.6, DOCK.z0 + 2.4]) box(0.14, 2.6, 0.14, pm, { x, y: 1.3, z, parent: root });
  for (let i = 0; i < 6; i++) box(dw - 0.2, 0.1, 0.1, pm, { x: dcx, y: 2.65, z: DOCK.z0 + 0.6 + i * 0.36, parent: root });
  flowers.addRect(dcx, DOCK.z0 + 1.5, dw - 0.4, 2.0, 2.66, 26, 71, [0xffc2d4, 0xf7a8c0, 0xffffff, 0xf27fa1, 0xc9a7ec]);
  for (const x of [DOCK.x0 + 0.3, DOCK.x1 - 0.3]) flowers.addRect(x, DOCK.z0 + 1.5, 0.3, 1.9, 0.0, 30, Math.round(x * 3), [0xffc2d4, 0xf7a8c0, 0xffffff]);

  // ferry kiosk with FERRY sign and NEXT BOAT screen
  const kx = DOCK.x0 + 1.1, kz = DOCK.z1 - 1.6;
  const kiosk = new THREE.Group(); kiosk.position.set(kx, 0, kz); root.add(kiosk);
  if (street.photo) photoKiosk(kiosk);
  else {
    box(1.8, 2.2, 1.4, mat(0xcfe8df, { roughness: 0.85 }), { y: 1.1, parent: kiosk });
    box(2.1, 0.14, 1.7, pm, { y: 2.27, parent: kiosk });
    box(1.2, 0.8, 0.04, mat(0x2a2a2a, { roughness: 0.3 }), { y: 1.4, z: 0.71, parent: kiosk });
  }
  const ferrySign = textCanvas(256, 64, (g, w, h) => { g.fillStyle = '#141414'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff3dc'; g.shadowColor = 'rgba(255,220,160,.9)'; g.shadowBlur = 10; g.font = '900 40px NanumSquare, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FERRY', w / 2, h / 2 + 2); });
  const fsm = new THREE.MeshStandardMaterial({ map: ferrySign, emissiveMap: ferrySign, emissive: 0xffffff, emissiveIntensity: 0.6 }); riverGlow.signs.push(fsm);
  if (street.photo) box(0.98, 0.25, 0.04, fsm, { y: 2.31, z: 0.75, parent: kiosk }); else box(1.3, 0.32, 0.05, fsm, { y: 2.0, z: 0.72, parent: kiosk });
  const nb = textCanvas(256, 96, (g, w, h) => { g.fillStyle = '#060606'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff6a4d'; g.font = '800 30px "Roboto Mono", Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NEXT BOAT', w / 2, 30); g.fillText('2 MIN', w / 2, 68); });
  mesh(new THREE.PlaneGeometry(0.75, 0.28), new THREE.MeshBasicMaterial({ map: nb, toneMapped: false }), { x: street.photo ? 0.24 : 0.45, y: 1.38, z: 0.74, parent: kiosk, cast: false }).userData.keep = true;
  // signpost to other villages
  const sp = new THREE.Group(); sp.position.set(DOCK.x1 - 0.7, 0, DOCK.z0 + 3.6); root.add(sp);
  cyl(0.07, 0.08, 2.6, mat(0x6e5038), { y: 1.3, parent: sp }, 8);
  const arrows = (places || ['HONGDAE', 'EULJIRO', 'CHEONGDAM', 'JEJU', 'BUKCHON', 'MANGWON']).slice(0, 6).map((n, i) => [n, i % 2 ? -1 : 1]);
  arrows.forEach(([name, dir], i) => {
    const t = textCanvas(256, 64, (g, w, h) => {
      g.fillStyle = '#8a6644'; g.beginPath(); g.moveTo(0, 6); g.lineTo(w - 30, 6); g.lineTo(w - 4, h / 2); g.lineTo(w - 30, h - 6); g.lineTo(0, h - 6); g.closePath(); g.fill();
      g.fillStyle = '#fff6e8'; g.textAlign = 'center'; g.textBaseline = 'middle'; const soon = soonLabel(name.toLowerCase()), mid = (w - 26) / 2; // a village that is not open yet carries its label
      fitFont(g, name, w - 60, 800, soon ? 28 : 34); g.fillText(name, mid, soon ? 23 : h / 2 + 2);
      if (soon) { fitFont(g, soon, w - 70, 900, 15); const sw = g.measureText(soon).width + 20; g.fillStyle = '#DC1F26'; g.beginPath(); g.roundRect(mid - sw / 2, 38, sw, 19, 9.5); g.fill(); g.fillStyle = '#ffffff'; g.fillText(soon, mid, 48.5); }
    });
    const a = box(1.15, 0.29, 0.05, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), { x: dir * 0.5, y: 2.42 - i * 0.31, parent: sp });
    if (dir < 0) a.rotation.y = Math.PI;
  });
  sp.rotation.y = -0.5;

  // Big lit SEONGSU sign on the promenade by the dock
  const sg = new THREE.Group(); sg.position.set(DOCK.x0 - 3.6, 0, RIVER_Z - 1.0); sg.rotation.y = 0; root.add(sg);
  const st = textCanvas(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#fffaf0'; g.shadowColor = 'rgba(255,214,150,1)'; g.shadowBlur = 30;
    g.font = '400 170px "Instrument Serif", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(name, w / 2, h / 2 - 8);
    g.shadowBlur = 0; g.fillStyle = '#DC1F26'; g.fillRect(w / 2 - 60, h - 26, 120, 8);
  });
  const sgm = new THREE.MeshStandardMaterial({ map: st, emissiveMap: st, emissive: 0xffffff, emissiveIntensity: 0.5, transparent: true, alphaTest: 0.05 });
  riverGlow.signs.push(sgm);
  box(4.6, 0.08, 0.08, mat(0x111111, { metalness: 0.6, roughness: 0.4 }), { y: 2.0, parent: sg });
  for (const sd of [-1, 1]) box(0.08, 2.0, 0.08, mat(0x111111, { metalness: 0.6, roughness: 0.4 }), { x: sd * 2.2, y: 1.0, parent: sg });
  mesh(new THREE.PlaneGeometry(4.6, 1.15), sgm, { y: 2.65, z: 0.02, parent: sg, cast: false });
  flowers.addRect(sg.position.x, sg.position.z + 0.25, 4.4, 0.6, 0.0, 40, 555);

  // dock lamps
  lamp(root, DOCK.x1 - 0.2, DOCK.z0 + 1.0);
  lamp(root, DOCK.x0 + 0.2, DOCK.z1 - 0.3);

  return { kiosk, signpost: sp, water, seongsuSign: sg };
}

// ---------- Ferry ----------
export function ferry() {
  if (photoOn) return photoFerry(); // every village has the photoreal ferry; `?glb=0` shows the earlier one
  const g = new THREE.Group();
  const red = mat(C.red, { roughness: 0.45 }), white = mat(0xffffff, { roughness: 0.5 }), dark = mat(0x222428, { roughness: 0.3 });
  // hull: rounded bow using a lathe-like shape
  const shape = new THREE.Shape();
  shape.moveTo(-1.1, -2.6); shape.lineTo(1.1, -2.6); shape.lineTo(1.15, 1.6); shape.quadraticCurveTo(1.0, 2.9, 0, 3.3); shape.quadraticCurveTo(-1.0, 2.9, -1.15, 1.6); shape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3 });
  hullGeo.rotateX(-Math.PI / 2); hullGeo.rotateY(Math.PI); hullGeo.translate(0, -0.55, 0);
  mesh(hullGeo, red, { parent: g });
  const deckGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false }); deckGeo.rotateX(-Math.PI / 2); deckGeo.rotateY(Math.PI); deckGeo.translate(0, 0.15, 0);
  mesh(deckGeo, white, { parent: g });
  box(2.5, 0.1, 6.2, mat(0x111111), { y: -0.2, z: 0.35, parent: g }).scale.set(0.97, 1, 0.97);
  // cabin
  box(1.8, 1.2, 2.4, white, { y: 1.0, z: -0.6, parent: g });
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) box(0.03, 0.42, 0.55, dark, { x: sd * 0.91, y: 1.15, z: -1.4 + i * 0.75, parent: g });
  box(1.4, 0.42, 0.03, dark, { y: 1.15, z: 0.61, parent: g });
  box(2.0, 0.12, 2.7, white, { y: 1.66, z: -0.6, parent: g });
  box(2.02, 0.1, 2.72, red, { y: 1.56, z: -0.6, parent: g });
  // canopy at the back
  box(2.1, 0.06, 1.6, mat(0xf4f1ee, { roughness: 0.8 }), { y: 1.75, z: -2.6, parent: g });
  for (const sd of [-1, 1]) for (const z of [-3.3, -1.9]) cyl(0.03, 0.03, 1.5, mat(0xd3d3d3, { metalness: 0.8, roughness: 0.3 }), { x: sd * 0.95, y: 1.0, z, parent: g }, 6);
  // rails
  for (const sd of [-1, 1]) box(0.04, 0.04, 4.6, mat(0xd3d3d3, { metalness: 0.8, roughness: 0.3 }), { x: sd * 1.1, y: 0.75, z: 0.1, parent: g });
  // life ring
  mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 16), mat(0xff6a3d), { x: 0.93, y: 1.0, z: 0.2, ry: Math.PI / 2, parent: g });
  // mast with KOLLAB flag
  cyl(0.03, 0.03, 1.4, mat(0xd3d3d3, { metalness: 0.8 }), { y: 2.35, z: -1.2, parent: g }, 6);
  const flag = textCanvas(128, 64, (gg, w, h) => { gg.fillStyle = '#DC1F26'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#fff'; gg.font = '900 26px NanumSquare, sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('KOLLAB', w / 2, h / 2 + 1); });
  const fl = mesh(new THREE.PlaneGeometry(0.7, 0.35), new THREE.MeshStandardMaterial({ map: flag, side: THREE.DoubleSide, roughness: 0.8 }), { x: 0.36, y: 2.85, z: -1.2, parent: g, cast: false });
  g.userData.flag = fl;
  g.traverse((o) => { if (o.isMesh) o.userData.keep = true; });
  return g;
}

// ---------- Elevated railway and train ----------
export const RAIL_Z = -27;
export function railway(root) {
  const concrete = mat(0xd8d4d0, { roughness: 0.9 });
  const deckY = 4.6;
  box(160, 0.7, 3.6, concrete, { y: deckY, z: RAIL_Z, parent: root });
  box(160, 0.35, 0.25, mat(0xc9c4bf), { y: deckY + 0.5, z: RAIL_Z + 1.7, parent: root });
  box(160, 0.35, 0.25, mat(0xc9c4bf), { y: deckY + 0.5, z: RAIL_Z - 1.7, parent: root });
  for (let x = -70; x <= 70; x += 9) {
    box(1.0, deckY, 1.6, concrete, { x, y: deckY / 2, z: RAIL_Z, parent: root });
    box(1.4, 0.5, 3.4, concrete, { x, y: deckY - 0.5, z: RAIL_Z, parent: root });
  }
  const steel = mat(0x8c8f94, { roughness: 0.4, metalness: 0.7 });
  for (const z of [RAIL_Z - 0.55, RAIL_Z + 0.55]) box(160, 0.08, 0.08, steel, { y: deckY + 0.4, z, parent: root, cast: false });
  // catenary poles
  for (let x = -64; x <= 64; x += 16) { cyl(0.06, 0.06, 3.2, steel, { x, y: deckY + 1.9, z: RAIL_Z - 1.5, parent: root }, 6); box(0.06, 0.06, 2.2, steel, { x, y: deckY + 3.3, z: RAIL_Z - 0.6, parent: root }); }
  box(160, 0.02, 0.02, mat(0x333333), { y: deckY + 3.15, z: RAIL_Z, parent: root, cast: false });
  return deckY;
}

export function train(deckY) {
  const g = new THREE.Group();
  const body = mat(0xf2f2f0, { roughness: 0.35, metalness: 0.3 }), red = mat(C.red, { roughness: 0.5 }), win = new THREE.MeshStandardMaterial({ color: 0x2a3340, roughness: 0.15, metalness: 0.4, emissive: 0xffe3b0, emissiveIntensity: 0.05 });
  for (let i = 0; i < 4; i++) {
    const cx = i * 7.4;
    box(7.1, 2.4, 2.7, body, { x: cx, y: deckY + 1.75, parent: g });
    box(7.12, 0.16, 2.72, red, { x: cx, y: deckY + 1.2, parent: g });
    for (const sd of [-1, 1]) box(6.2, 0.8, 0.04, win, { x: cx, y: deckY + 2.2, z: sd * 1.36, parent: g, cast: false });
    box(7.0, 0.2, 2.4, mat(0x9a9a9a, { metalness: 0.6, roughness: 0.4 }), { x: cx, y: deckY + 3.0, parent: g });
  }
  box(0.04, 1.0, 2.0, win, { x: -3.58, y: deckY + 2.1, parent: g, cast: false });
  g.traverse((o) => { if (o.isMesh) o.userData.keep = true; });
  g.userData.win = win;
  g.position.z = RAIL_Z;
  return g;
}
