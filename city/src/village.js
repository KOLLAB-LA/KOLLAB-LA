// Vendor Market Square: round cobble plaza with a fountain, shops, bunting and lanterns.
// Loaded on demand when the gate opens.
import * as THREE from 'three';
import { C, mat, mesh, box, cyl, ball, canvasTex, cobbleTex, stripeTex, signTex, tileRoof, chibi, animateChibi, skyTexture, rng, timberTex } from './common.js';

export const PLAZA_R = 16.5;
const FOUNTAIN_R = 3.4;
const SHOP_R = 19.5;

// Sample shops. Every name, product and price here is sample data, shown with a "Sample" tag.
export const SHOPS = [
  { id: 'kollab', name: 'KOLLAB', cat: 'Flagship', ground: C.red, upper: 0xf4f1ec, awning: ['#0A0A0A', '#ffffff'],
    items: [['Tote bag', '$28', '#DC1F26'], ['Red cap', '$32', '#0A0A0A'], ['Sticker set', '$8', '#D3D3D3']] },
  { id: 'skin', name: 'Glow Lab', cat: 'Skin care', ground: C.sage, upper: 0xf4f1ec, awning: ['#8fae8b', '#ffffff'],
    items: [['Toner', '$22', '#cfe3d4'], ['Sun cream', '$19', '#f6e7a1'], ['Sheet masks', '$15', '#f3c6cf']] },
  { id: 'snack', name: 'Tea & Snacks', cat: 'K-snacks', ground: C.yellow, upper: 0xe9e6e1, awning: ['#DC1F26', '#ffffff'],
    items: [['Honey chips', '$6', '#f3cf63'], ['Barley tea', '$9', '#b98d58'], ['Rice cakes', '$7', '#ffffff']] },
  { id: 'goods', name: 'Sock Shop', cat: 'Goods', ground: C.navy, upper: 0xf4f1ec, awning: ['#2f4a73', '#ffffff'],
    items: [['Tiger socks', '$12', '#f3a35b'], ['Hanbok socks', '$14', '#c7a0e8'], ['Gift box', '$30', '#DC1F26']] },
  { id: 'ceramic', name: 'White Clay', cat: 'Ceramics', ground: 0xffffff, upper: 0xd9d6d1, awning: ['#0A0A0A', '#D3D3D3'],
    items: [['Moon jar mini', '$48', '#f4f1ec'], ['Tea cup', '$24', '#cfd8dc'], ['Incense dish', '$18', '#8fae8b']] },
  { id: 'hair', name: 'Hair Charms', cat: 'Accessories', ground: 0xe6a7b4, upper: 0xf4f1ec, awning: ['#DC1F26', '#f4c6cf'],
    items: [['Claw clip', '$11', '#DC1F26'], ['Ribbon set', '$9', '#ffffff'], ['Phone charm', '$13', '#f3cf63']] },
  { id: 'paper', name: 'Paper Room', cat: 'Stationery', ground: 0x5a8f84, upper: 0xe9e6e1, awning: ['#5a8f84', '#ffffff'],
    items: [['Notebook', '$10', '#0A0A0A'], ['Gel pens', '$8', '#3d7bd9'], ['Washi tape', '$6', '#f3cf63']] },
];

export const VILLAGES = ['Beauty Lane', 'K-Food Alley', 'Sound Hill', 'Flower & Scent Garden', 'Creator Avenue', 'Hanok Stay'];

const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export function createVillage() {
  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xdfe6e8, 35, 95);
  scene.add(new THREE.HemisphereLight(0xdfeaf7, 0x7a6a58, 0.75));
  const sun = new THREE.DirectionalLight(0xffe6c4, 3.1);
  sun.position.set(14, 22, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 70 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const pickables = []; // meshes with userData.shop or userData.sign
  const colliders = []; // {x, z, r}

  // ---------- ground ----------
  const ct = cobbleTex(); ct.repeat.set(26, 26);
  mesh(new THREE.CircleGeometry(SHOP_R + 2, 72), new THREE.MeshStandardMaterial({ map: ct, bumpMap: ct, bumpScale: 3, roughness: 0.9 }), { rx: -Math.PI / 2, cast: false, parent: scene });
  // ring of light stones
  mesh(new THREE.RingGeometry(7.2, 7.8, 72), mat(0xcfc9c0), { rx: -Math.PI / 2, y: 0.01, cast: false, parent: scene });
  mesh(new THREE.RingGeometry(PLAZA_R + 0.4, PLAZA_R + 1.0, 72), mat(0xcfc9c0), { rx: -Math.PI / 2, y: 0.01, cast: false, parent: scene });
  mesh(new THREE.CircleGeometry(80, 48), mat(0x7da463, { roughness: 1 }), { rx: -Math.PI / 2, y: -0.02, cast: false, parent: scene });

  // ---------- fountain ----------
  const stone = mat(0xd8d3cb, { roughness: 0.8 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x7cc6e8, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 });
  const basin = new THREE.LatheGeometry([[0, 0], [3.1, 0], [3.2, 0.7], [2.9, 0.75], [2.85, 0.15], [0, 0.15]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
  mesh(basin, stone, { parent: scene });
  mesh(new THREE.CircleGeometry(2.86, 48), waterMat, { rx: -Math.PI / 2, y: 0.55, cast: false, parent: scene });
  cyl(0.45, 0.6, 1.6, stone, { y: 0.8, parent: scene }, 20);
  const bowl = new THREE.LatheGeometry([[0, 0], [1.3, 0.05], [1.4, 0.35], [1.25, 0.38], [0, 0.25]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
  mesh(bowl, stone, { y: 1.6, parent: scene });
  mesh(new THREE.CircleGeometry(1.22, 36), waterMat, { rx: -Math.PI / 2, y: 1.93, cast: false, parent: scene });
  cyl(0.18, 0.25, 0.9, stone, { y: 2.3, parent: scene }, 14);
  ball(0.32, mat(C.red, { roughness: 0.4 }), { y: 2.9, parent: scene }, 18);
  colliders.push({ x: 0, z: 0, r: FOUNTAIN_R });

  // water droplets
  const DROPS = 260, dPos = new Float32Array(DROPS * 3), dVel = new Float32Array(DROPS * 3);
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dot = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
  scene.add(new THREE.Points(dGeo, new THREE.PointsMaterial({ size: 0.12, map: dot, color: 0xd9f2ff, transparent: true, depthWrite: false })));
  const spawnDrop = (i) => {
    const a = Math.random() * Math.PI * 2, s = 0.9 + Math.random() * 0.5;
    dPos[i * 3] = 0; dPos[i * 3 + 1] = 3.15; dPos[i * 3 + 2] = 0;
    dVel[i * 3] = Math.cos(a) * s; dVel[i * 3 + 1] = 1.8 + Math.random() * 0.8; dVel[i * 3 + 2] = Math.sin(a) * s;
  };
  for (let i = 0; i < DROPS; i++) { spawnDrop(i); dPos[i * 3 + 1] -= Math.random() * 2.5; }

  // ---------- shops ----------
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0f5, emissive: 0xffe2b0, emissiveIntensity: 0.35, roughness: 0.15 });
  const n = SHOPS.length;
  const span = Math.PI * 2 * (n / (n + 1)); // leave the south side open for the entrance
  const startA = Math.PI / 2 + (Math.PI * 2 - span) / 2 + span / n / 2;
  const shopSpots = [];
  SHOPS.forEach((s, i) => {
    const a = startA + (i * span) / n;
    const x = Math.cos(a) * SHOP_R, z = Math.sin(a) * SHOP_R;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.lookAt(0, 0, 0); scene.add(g);
    const W = 6.2, D = 4.5;
    const front = (o) => { o.userData.shop = s.id; pickables.push(o); return o; };
    front(box(W, 3.0, D, mat(s.ground), { y: 1.5, parent: g }));
    box(W + 0.15, 0.22, D + 0.15, mat(C.black), { y: 3.05, parent: g });
    // upper floor: plaster with dark timber and lattice windows (hanok look)
    const tt = timberTex(hex(s.upper), '#4a3222', i + 3);
    box(W - 0.2, 2.3, D - 0.3, new THREE.MeshStandardMaterial({ map: tt, bumpMap: tt, bumpScale: 1.5, roughness: 0.85 }), { y: 4.3, parent: g });
    const lattice = canvasTex(128, 128, (c, w, h) => {
      c.fillStyle = '#fff4dc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5b3a26'; c.lineWidth = 6;
      for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(k * w / 4, 0); c.lineTo(k * w / 4, h); c.stroke(); c.beginPath(); c.moveTo(0, k * h / 4); c.lineTo(w, k * h / 4); c.stroke(); }
    });
    const latMat = new THREE.MeshStandardMaterial({ map: lattice, emissive: 0xffd9a0, emissiveIntensity: 0.15 });
    [-1.4, 1.4].forEach((wx) => box(1.3, 1.1, 0.06, latMat, { x: wx, y: 4.35, z: (D - 0.3) / 2 + 0.04, parent: g, cast: false }));
    const roof = tileRoof({ length: W + 1.0, depth: 1.9, rise: 0.95, upturn: 0.5 });
    roof.position.set(0, 5.45, 0.95); g.add(roof);
    const roofB = tileRoof({ length: W + 1.0, depth: 1.9, rise: 0.95, upturn: 0.5 });
    roofB.position.set(0, 5.45, -0.95); roofB.rotation.y = Math.PI; g.add(roofB);
    // shopfront
    const fz = D / 2 + 0.01;
    front(box(W * 0.62, 1.7, 0.05, glass, { x: -0.6, y: 1.25, z: fz, parent: g, cast: false }));
    box(1.1, 2.1, 0.06, mat(C.woodDark), { x: W / 2 - 1.0, y: 1.05, z: fz, parent: g, cast: false });
    ball(0.05, mat(C.gold, { metalness: 0.8, roughness: 0.3 }), { x: W / 2 - 0.6, y: 1.05, z: fz + 0.05, parent: g }, 8);
    // goods in the window
    s.items.forEach(([, , col], k) => box(0.45, 0.5 + k * 0.1, 0.3, mat(new THREE.Color(col).getHex()), { x: -1.6 + k * 1.0, y: 0.75, z: fz - 0.3, parent: g }));
    // sign board
    const sign = mesh(new THREE.PlaneGeometry(3.6, 0.62), new THREE.MeshStandardMaterial({ map: signTex(s.name, { bg: '#0A0A0A', font: '800 66px NanumSquare, Nunito, sans-serif' }) }), { y: 2.62, z: fz + 0.04, cast: false, parent: g });
    front(sign);
    // striped awning
    const at = stripeTex(s.awning[0], s.awning[1], 10);
    const awn = box(W * 0.9, 0.06, 1.3, new THREE.MeshStandardMaterial({ map: at, side: THREE.DoubleSide }), { y: 2.2, z: fz + 0.6, rx: 0.38, parent: g });
    const valance = canvasTex(256, 32, (c, w, h) => { for (let k = 0; k < 10; k++) { c.fillStyle = k % 2 ? s.awning[1] : s.awning[0]; c.beginPath(); c.moveTo(k * w / 10, 0); c.lineTo((k + 1) * w / 10, 0); c.lineTo((k + 1) * w / 10, h * 0.5); c.arc((k + 0.5) * w / 10, h * 0.5, w / 20, 0, Math.PI); c.fill(); } });
    mesh(new THREE.PlaneGeometry(W * 0.9, 0.28), new THREE.MeshStandardMaterial({ map: valance, transparent: true, side: THREE.DoubleSide }), { y: 1.86, z: fz + 1.2, parent: g, cast: false });
    void awn;
    // flower boxes under the lattice windows
    [-1.4, 1.4].forEach((wx) => {
      box(1.3, 0.25, 0.35, mat(C.woodDark), { x: wx, y: 3.65, z: (D - 0.3) / 2 + 0.2, parent: g });
      for (let k = 0; k < 6; k++) ball(0.08, mat([C.red, 0xffffff, 0xff8fb1][k % 3]), { x: wx - 0.5 + k * 0.2, y: 3.82, z: (D - 0.3) / 2 + 0.22, parent: g }, 6);
    });
    // hanging sign on a bracket
    box(0.06, 0.06, 0.8, mat(0x1d1d1d), { x: -W / 2 + 0.3, y: 2.95, z: fz + 0.4, parent: g });
    const hs = mesh(new THREE.CircleGeometry(0.32, 24), new THREE.MeshStandardMaterial({ color: s.ground === 0xffffff ? C.red : 0xffffff, side: THREE.DoubleSide }), { x: -W / 2 + 0.3, y: 2.55, z: fz + 0.7, ry: Math.PI / 2, parent: g });
    void hs;
    // door mat spot in front, used for "Enter shop"
    const spot = new THREE.Vector3(0, 0, fz + 2.2).applyMatrix4(g.matrixWorld.clone().compose(g.position, g.quaternion, new THREE.Vector3(1, 1, 1)));
    shopSpots.push({ id: s.id, x: spot.x, z: spot.z });
    colliders.push({ x, z, r: 4.3 });
  });

  // ---------- entrance moon arch on the south side (where you arrive) ----------
  const arch = new THREE.Group(); arch.position.set(0, 0, SHOP_R + 1.5); scene.add(arch);
  const archWall = new THREE.Shape(); archWall.moveTo(-3.2, 0); archWall.lineTo(3.2, 0); archWall.lineTo(3.2, 4.6); archWall.lineTo(-3.2, 4.6); archWall.closePath();
  const h = new THREE.Path(); h.absarc(0, 2.0, 1.9, 0, Math.PI * 2, true); archWall.holes.push(h);
  const ag = new THREE.ExtrudeGeometry(archWall, { depth: 0.5, bevelEnabled: false, curveSegments: 40 }); ag.translate(0, 0, -0.25);
  mesh(ag, mat(0x2b2d33), { parent: arch });
  mesh(new THREE.TorusGeometry(1.98, 0.18, 14, 60), mat(C.red), { y: 2.0, z: -0.3, parent: arch });
  const ar = tileRoof({ length: 7.2, depth: 1.2, rise: 0.6, upturn: 0.35 }); ar.position.set(0, 4.65, -0.4); ar.rotation.y = Math.PI; arch.add(ar);
  [-1, 1].forEach((sd) => colliders.push({ x: sd * 2.7, z: SHOP_R + 1.5, r: 0.9 }));

  // ---------- signpost to other villages ----------
  const post = new THREE.Group(); post.position.set(6.6, 0, 12.4); post.rotation.y = -0.35; scene.add(post);
  cyl(0.09, 0.11, 3.6, mat(C.woodDark), { y: 1.8, parent: post }, 10);
  VILLAGES.forEach((v, i) => {
    const dir = i % 2 ? 1 : -1;
    const board = mesh(new THREE.BoxGeometry(1.7, 0.34, 0.06), new THREE.MeshStandardMaterial({ map: signTex(v, { bg: '#ffffff', fg: '#0A0A0A', border: '#DC1F26', font: '800 52px NanumSquare, Nunito, sans-serif', w: 512, h: 104 }) }),
      { x: dir * 0.8, y: 3.3 - i * 0.42, ry: dir * 0.15 + (i % 3) * 0.12, parent: post });
    board.userData.sign = true; pickables.push(board);
  });
  colliders.push({ x: 6.6, z: 12.4, r: 0.6 });

  // ---------- bunting and lanterns between shops and the centre ----------
  const flagGeo = new THREE.BufferGeometry();
  flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.16, 0, 0, 0.16, 0, 0, 0, -0.34, 0], 3));
  flagGeo.computeVertexNormals();
  const flagCols = [C.red, 0xffffff, C.silver, 0x0A0A0A];
  const lanternMat = new THREE.MeshStandardMaterial({ color: C.red, emissive: 0xff3a2a, emissiveIntensity: 0.55, roughness: 0.5 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
  const poleMat = mat(0x1d1d1d, { metalness: 0.4 });
  const ringPoles = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.31;
    const px = Math.cos(a) * 12.5, pz = Math.sin(a) * 12.5;
    if (pz > 10 && Math.abs(px) < 4) continue; // keep the entrance path clear
    cyl(0.07, 0.09, 5.2, poleMat, { x: px, y: 2.6, z: pz, parent: scene }, 8);
    ball(0.14, poleMat, { x: px, y: 5.25, z: pz, parent: scene }, 8);
    ringPoles.push(new THREE.Vector3(px, 5.1, pz));
    colliders.push({ x: px, z: pz, r: 0.35 });
  }
  const top = new THREE.Vector3(0, 6.2, 0);
  const flagList = [], lanternList = [], bulbList = [];
  ringPoles.forEach((p, i) => {
    // to the centre
    const a = p, b = top.clone().lerp(p, 0.28);
    const sag = (s, e, d) => { const m = s.clone().lerp(e, 0.5); m.y -= d; return new THREE.QuadraticBezierCurve3(s, m, e); };
    const c1 = sag(a, b, 0.9);
    mesh(new THREE.TubeGeometry(c1, 12, 0.015, 4), mat(0x222222), { parent: scene, cast: false });
    for (let k = 1; k < 14; k++) flagList.push({ p: c1.getPoint(k / 14), dir: b.clone().sub(a), c: flagCols[(k + i) % flagCols.length] });
    // around the ring: string lights with lanterns
    const q = ringPoles[(i + 1) % ringPoles.length];
    if (p.distanceTo(q) < 12) {
      const c2 = sag(p.clone().setY(4.6), q.clone().setY(4.6), 0.7);
      mesh(new THREE.TubeGeometry(c2, 12, 0.015, 4), mat(0x222222), { parent: scene, cast: false });
      for (let k = 1; k < 10; k++) bulbList.push(c2.getPoint(k / 10));
      [0.3, 0.7].forEach((t) => lanternList.push(c2.getPoint(t)));
    }
  });
  const flags = new THREE.InstancedMesh(flagGeo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), flagList.length);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  flagList.forEach((f, i) => {
    const d = f.dir.clone().setY(0).normalize();
    q4.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d);
    m4.compose(f.p, q4, one); flags.setMatrixAt(i, m4); flags.setColorAt(i, new THREE.Color(f.c));
  });
  scene.add(flags);
  const lanterns = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 14, 10), lanternMat, lanternList.length);
  lanternList.forEach((p, i) => { m4.compose(p.clone().setY(p.y - 0.28), q4.identity(), new THREE.Vector3(1, 1.25, 1)); lanterns.setMatrixAt(i, m4); });
  lanterns.castShadow = true; scene.add(lanterns);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 6), bulbMat, bulbList.length);
  bulbList.forEach((p, i) => { m4.compose(p.clone().setY(p.y - 0.06), q4.identity(), one); bulbs.setMatrixAt(i, m4); });
  scene.add(bulbs);
  void up;

  // ---------- two market stalls ----------
  [[-8.6, 5.4, 0.9], [9.2, -2.2, -1.7]].forEach(([x, z, ry], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    box(2.4, 0.9, 1.0, mat(C.wood), { y: 0.45, parent: g });
    [-1.1, 1.1].forEach((sx) => cyl(0.05, 0.05, 2.4, mat(C.woodDark), { x: sx, y: 1.2, z: -0.4, parent: g }, 8));
    const rt = stripeTex(i ? '#0A0A0A' : '#DC1F26', '#ffffff', 8);
    box(2.8, 0.06, 1.6, new THREE.MeshStandardMaterial({ map: rt }), { y: 2.35, z: 0.05, rx: 0.2, parent: g });
    for (let k = 0; k < 5; k++) ball(0.13, mat([C.red, C.yellow, 0xff8fb1, C.sage, 0xffffff][k]), { x: -0.9 + k * 0.45, y: 1.0, z: 0.1, parent: g }, 10);
    colliders.push({ x, z, r: 1.6 });
  });

  // ---------- benches, planters, trees ----------
  const rand = rng(21);
  [[-5.2, -5.6], [5.6, -5.0], [-6.4, 3.0], [6.8, 2.4]].forEach(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.lookAt(0, 0, 0); scene.add(g);
    box(1.8, 0.1, 0.5, mat(C.wood), { y: 0.5, parent: g });
    box(1.8, 0.4, 0.08, mat(C.wood), { y: 0.8, z: -0.22, parent: g });
    [-0.75, 0.75].forEach((sx) => box(0.08, 0.5, 0.45, mat(0x1d1d1d), { x: sx, y: 0.25, parent: g }));
    colliders.push({ x, z, r: 1.0 });
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.7;
    const x = Math.cos(a) * 9.6, z = Math.sin(a) * 9.6;
    if (z > 6 && z < 11) continue;
    cyl(0.55, 0.45, 0.6, mat(0x9a9a9e), { x, y: 0.3, z, parent: scene }, 14);
    const cols = [C.red, 0xffffff, 0xff8fb1, C.yellow];
    for (let k = 0; k < 9; k++) ball(0.12, mat(cols[k % 4]), { x: x + (rand() - 0.5) * 0.7, y: 0.68 + rand() * 0.1, z: z + (rand() - 0.5) * 0.7, parent: scene }, 8);
    colliders.push({ x, z, r: 0.7 });
  }
  // trees and hills beyond the shops
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, r = 27 + rand() * 6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    cyl(0.2, 0.3, 2.2, mat(C.woodDark), { x, y: 1.1, z, parent: scene }, 8);
    const crown = ball(1.6 + rand() * 0.8, mat(rand() > 0.3 ? C.leaf : 0xf2a7b8), { x, y: 3.4, z, parent: scene }, 12);
    crown.scale.y = 0.85;
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    const hill = ball(16, mat(0x8fb872, { roughness: 1 }), { x: Math.cos(a) * 62, y: -6, z: Math.sin(a) * 62, parent: scene, cast: false }, 16);
    hill.scale.set(1.4, 0.7, 1);
  }

  // ---------- canal with a stone bridge (red rails, silver caps) ----------
  const CZ = 8.5, CW = 1.9; // canal centre line and half width
  const BW = 1.35;          // bridge half width
  const water = new THREE.MeshStandardMaterial({ color: 0x4f9fc2, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.92 });
  const chord = Math.sqrt(PLAZA_R * PLAZA_R + 6 - CZ * CZ) + 1.2;
  mesh(new THREE.PlaneGeometry(chord * 2, CW * 2), mat(0x3d5f6b, { roughness: 1 }), { rx: -Math.PI / 2, y: 0.005, z: CZ, cast: false, parent: scene });
  const waterMesh = mesh(new THREE.PlaneGeometry(chord * 2, CW * 2 - 0.3, 40, 6), water, { rx: -Math.PI / 2, y: 0.03, z: CZ, cast: false, parent: scene });
  const stoneEdge = mat(0xb9b2a7, { roughness: 0.85 });
  [-1, 1].forEach((sd) => {
    for (let x = -chord; x < chord; x += 0.9) {
      if (Math.abs(x + 0.45) < BW + 0.2) continue;
      box(0.86, 0.26 + ((x * 7) % 3) * 0.02, 0.42, stoneEdge, { x: x + 0.45, y: 0.13, z: CZ + sd * (CW - 0.1), parent: scene });
    }
  });
  // lily pads and reeds
  const pad = mat(0x5c8f45, { roughness: 0.7 });
  for (let i = 0; i < 18; i++) {
    const x = (rand() - 0.5) * chord * 1.8; if (Math.abs(x) < BW + 0.4) continue;
    mesh(new THREE.CircleGeometry(0.16 + rand() * 0.1, 12, 0.3, Math.PI * 1.8), pad, { rx: -Math.PI / 2, x, y: 0.045, z: CZ + (rand() - 0.5) * 2.4, cast: false, parent: scene });
  }
  // bridge: stone arch deck
  const archH = 0.75, bspan = CW * 2 + 1.6;
  const deck = new THREE.Shape();
  deck.moveTo(-bspan / 2, 0);
  for (let i = 0; i <= 20; i++) { const t = i / 20; deck.lineTo(-bspan / 2 + t * bspan, archH * Math.sin(Math.PI * t) + 0.12); }
  deck.lineTo(bspan / 2, 0);
  const hole = new THREE.Path(); hole.absellipse(0, 0, CW - 0.15, archH - 0.2, 0, Math.PI, false); deck.holes.push(hole);
  const dg = new THREE.ExtrudeGeometry(deck, { depth: BW * 2, bevelEnabled: false, curveSegments: 24 });
  dg.rotateY(Math.PI / 2); dg.translate(-BW, 0, CZ);
  const stoneT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9d968c'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { c.fillStyle = ['#c9c2b6', '#bdb5a8', '#d3ccc0', '#b3ab9e'][(x + y * 3 + 8) % 4]; c.fillRect(x * 64 + (y % 2) * 32 + 3, y * 32 + 3, 58, 26); } }, { repeat: [1, 1] });
  stoneT.repeat.set(0.6, 0.6);
  mesh(dg, new THREE.MeshStandardMaterial({ map: stoneT, bumpMap: stoneT, bumpScale: 2, roughness: 0.85 }), { parent: scene });
  const deckY = (z) => { const t = (z - (CZ - bspan / 2)) / bspan; return t <= 0 || t >= 1 ? 0 : archH * Math.sin(Math.PI * t) + 0.12; };
  // rails
  const red = mat(C.red, { roughness: 0.4 }), silver = mat(C.silver, { metalness: 0.85, roughness: 0.25 });
  [-1, 1].forEach((sd) => {
    const pts = [];
    for (let i = 0; i <= 7; i++) {
      const z = CZ - bspan / 2 + 0.25 + (i / 7) * (bspan - 0.5), y = deckY(z);
      cyl(0.075, 0.085, 0.9, red, { x: sd * (BW - 0.1), y: y + 0.45, z, parent: scene }, 10);
      ball(0.095, silver, { x: sd * (BW - 0.1), y: y + 0.95, z, parent: scene }, 12);
      pts.push(new THREE.Vector3(sd * (BW - 0.1), y + 0.8, z));
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.045, 8), red, { parent: scene });
    const pts2 = pts.map((v) => v.clone().setY(v.y - 0.4));
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 40, 0.03, 6), red, { parent: scene });
  });

  // ---------- flower beds (instanced so phones stay fast) ----------
  const flowerGeo = new THREE.IcosahedronGeometry(0.075, 0);
  const flowerPos = [];
  const bed = (x, z, w, d) => {
    mesh(new THREE.BoxGeometry(w, 0.18, d), mat(0x5b4636, { roughness: 1 }), { x, y: 0.09, z, parent: scene, cast: false });
    mesh(new THREE.BoxGeometry(w - 0.1, 0.06, d - 0.1), mat(0x4f7d3c, { roughness: 1 }), { x, y: 0.2, z, parent: scene, cast: false });
    const k = Math.round(w * d * 22);
    for (let i = 0; i < k; i++) flowerPos.push([x + (rand() - 0.5) * (w - 0.2), 0.27 + rand() * 0.12, z + (rand() - 0.5) * (d - 0.2)]);
    colliders.push({ x, z, r: Math.max(w, d) / 2 });
  };
  [[-4.2, CZ - 2.6, 3.2, 0.9], [4.2, CZ - 2.6, 3.2, 0.9], [-6.6, CZ + 2.7, 2.4, 0.9], [6.6, CZ + 2.7, 2.4, 0.9]].forEach((b) => bed(...b));
  const flowerCols = [0xff6f91, 0xffffff, C.red, 0xf3cf63, 0xb48ae6, 0xff9e5e, 0xf7b6c8];
  const flowers = new THREE.InstancedMesh(flowerGeo, new THREE.MeshStandardMaterial({ roughness: 0.6 }), flowerPos.length);
  flowerPos.forEach((fp, i) => { m4.compose(new THREE.Vector3(...fp), q4.identity(), one); flowers.setMatrixAt(i, m4); flowers.setColorAt(i, new THREE.Color(flowerCols[i % flowerCols.length])); });
  scene.add(flowers);

  // ---------- street lamps ----------
  const lampMat = mat(0x22252b, { metalness: 0.5, roughness: 0.4 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffcf7a, emissiveIntensity: 1.3 });
  [[-3.4, CZ + 2.4], [3.4, CZ + 2.4], [-2.2, CZ - 2.4], [2.2, CZ - 2.4]].forEach(([x, z]) => {
    cyl(0.06, 0.09, 3.0, lampMat, { x, y: 1.5, z, parent: scene }, 10);
    cyl(0.14, 0.14, 0.12, lampMat, { x, y: 3.05, z, parent: scene }, 10);
    mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.36, 6), glowMat, { x, y: 3.28, z, parent: scene });
    mesh(new THREE.ConeGeometry(0.22, 0.2, 6), lampMat, { x, y: 3.56, z, parent: scene });
    colliders.push({ x, z, r: 0.25 });
  });

  // ---------- flower cart near the bridge ----------
  {
    const g = new THREE.Group(); g.position.set(-6.2, 0, 12.2); g.rotation.y = 0.7; scene.add(g);
    box(1.5, 0.5, 0.8, mat(C.wood), { y: 0.7, parent: g });
    [-1, 1].forEach((sd) => mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 20), mat(C.woodDark), { x: sd * 0.55, y: 0.34, z: 0.42, parent: g }));
    for (let i = 0; i < 14; i++) ball(0.1, mat(flowerCols[i % 7]), { x: -0.6 + (i % 7) * 0.2, y: 1.02 + (i > 6 ? 0.08 : 0), z: i > 6 ? 0.15 : -0.15, parent: g }, 8);
    colliders.push({ x: -6.2, z: 12.2, r: 1.0 });
  }

  // ---------- wandering visitors (computer-controlled, not real people) ----------
  const npcs = [];
  for (let i = 0; i < 9; i++) {
    const c = chibi({ seed: 40 + i, cap: i % 3 === 0 ? [0xff7a2f, 0x7a62c9, C.red][i % 3] : undefined, backpack: i % 4 === 1 ? 0x3d7bd9 : undefined, long: i % 3 === 2 });
    c.scale.setScalar(1.05);
    const a = (i / 9) * Math.PI * 2;
    c.position.set(Math.cos(a) * 6, 0, Math.sin(a) * 6 - 0.5);
    c.userData.target = null; c.userData.wait = rand() * 3;
    scene.add(c); npcs.push(c);
  }
  const blocked = (x, z) => Math.abs(z - CZ) < CW && Math.abs(x) > BW - 0.35;
  const groundY = (x, z) => (Math.abs(x) <= BW && Math.abs(z - CZ) < bspan / 2 ? deckY(z) : 0);
  const randPoint = () => { for (;;) { const a = Math.random() * Math.PI * 2, r = FOUNTAIN_R + 1.5 + Math.random() * (PLAZA_R - FOUNTAIN_R - 3); const x = Math.cos(a) * r, z = Math.sin(a) * r; if (!blocked(x, z) && Math.abs(z - CZ) > CW + 0.4) return new THREE.Vector3(x, 0, z); } };

  let clock = 0;
  return {
    scene, pickables, colliders, shopSpots, blocked, groundY,
    spawn: new THREE.Vector3(0, 0, 11.5),
    update(dt) {
      clock += dt;
      for (let i = 0; i < DROPS; i++) {
        dVel[i * 3 + 1] -= 4.5 * dt;
        dPos[i * 3] += dVel[i * 3] * dt; dPos[i * 3 + 1] += dVel[i * 3 + 1] * dt; dPos[i * 3 + 2] += dVel[i * 3 + 2] * dt;
        if (dPos[i * 3 + 1] < 1.95 && Math.hypot(dPos[i * 3], dPos[i * 3 + 2]) < 1.25) spawnDrop(i);
        else if (dPos[i * 3 + 1] < 0.55) spawnDrop(i);
      }
      dGeo.attributes.position.needsUpdate = true;
      water.color.setHSL(0.55, 0.45, 0.5 + Math.sin(clock * 0.8) * 0.02);
      npcs.forEach((c) => {
        const u = c.userData;
        if (!u.target) { u.wait -= dt; animateChibi(c, clock, 0); if (u.wait <= 0) u.target = randPoint(); return; }
        const d = u.target.clone().sub(c.position); d.y = 0;
        const dist = d.length();
        if (dist < 0.3) { u.target = null; u.wait = 1 + Math.random() * 4; return; }
        d.normalize();
        const next = c.position.clone().addScaledVector(d, dt * 1.6);
        if (Math.hypot(next.x, next.z) < FOUNTAIN_R + 0.6 || blocked(next.x, next.z) || Math.abs(next.z - CZ) < CW + 0.2) { u.target = randPoint(); return; }
        c.position.copy(next);
        c.rotation.y = Math.atan2(d.x, d.z);
        animateChibi(c, clock, 1);
      });
    },
  };
}
export { hex };
