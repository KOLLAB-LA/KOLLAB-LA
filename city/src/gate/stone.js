// Cut granite and grey giwa tiles for the hanok wall at the Secret Gate. Everything is merged or instanced, so the wall is a few draw calls.
import * as THREE from 'three';
import { canvasTex, mat, mesh, rng, loadTex } from '../common.js';

export function graniteTex() {
  const q = rng(23);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#f1ede6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const x = q() * w, y = q() * h, s = 30 + q() * 80, c = q() < 0.5 ? '150,140,128' : '255,252,246'; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, s); gr.addColorStop(0, `rgba(${c},.16)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x + ox - s, y + oy - s, s * 2, s * 2); } }
    for (let i = 0; i < 15000; i++) { const c = q(); g.fillStyle = c < 0.45 ? `rgba(96,88,82,${0.1 + q() * 0.22})` : c < 0.75 ? `rgba(255,255,255,${0.2 + q() * 0.4})` : `rgba(176,150,130,${0.1 + q() * 0.22})`; const s = 1 + q() * 1.8; g.fillRect(q() * w, q() * h, s, s); }
  }, { repeat: [1, 1] });
}
// Stones with a slanted edge, all in one mesh. Each: { x, y, z, w, h, d, tint } and face 'up' (paving) or 'front' (wall).
export function stones(parent, list, material, face) {
  const pos = [], nor = [], uv = [], col = [], c = new THREE.Color(), E = 0.035;
  const quad = (a, b, cc, d, n, t) => { for (const p of [a, b, cc, a, cc, d]) { pos.push(...p); nor.push(...n); uv.push(...t(p)); col.push(c.r, c.g, c.b); } };
  for (const s of list) {
    c.setHex(s.tint);
    // u, v = the two directions across the face, n = out of it
    const [U, V, D] = face === 'up' ? [s.w, s.d, s.h] : [s.w, s.h, s.d];
    const put = (u, v, n) => (face === 'up' ? [s.x + u, s.y + n, s.z - v] : [s.x + u, s.y + v, s.z + n]);
    const N = (u, v, n) => (face === 'up' ? [u, n, -v] : [u, v, n]), a = U / 2, b = V / 2, i = a - E, j = b - E, t = D, m = D - E, q = Math.SQRT1_2, o = s.o || 0;
    const flat = face === 'up' ? (p) => [p[0] * 0.45 + o, p[2] * 0.45 + o] : (p) => [p[0] * 0.45 + o, p[1] * 0.45 + o], side = face === 'up' ? (p) => [(p[0] + p[2]) * 0.45, p[1] * 0.45] : (p) => [(p[0] + p[2]) * 0.45, p[1] * 0.45];
    quad(put(-i, -j, t), put(i, -j, t), put(i, j, t), put(-i, j, t), N(0, 0, 1), flat);
    quad(put(-a, -b, m), put(a, -b, m), put(i, -j, t), put(-i, -j, t), N(0, -q, q), flat); quad(put(-i, j, t), put(i, j, t), put(a, b, m), put(-a, b, m), N(0, q, q), flat);
    quad(put(-a, -b, m), put(-i, -j, t), put(-i, j, t), put(-a, b, m), N(-q, 0, q), flat); quad(put(i, -j, t), put(a, -b, m), put(a, b, m), put(i, j, t), N(q, 0, q), flat);
    quad(put(-a, -b, 0), put(a, -b, 0), put(a, -b, m), put(-a, -b, m), N(0, -1, 0), side); quad(put(-a, b, m), put(a, b, m), put(a, b, 0), put(-a, b, 0), N(0, 1, 0), side);
    quad(put(-a, -b, 0), put(-a, -b, m), put(-a, b, m), put(-a, b, 0), N(-1, 0, 0), side); quad(put(a, -b, m), put(a, -b, 0), put(a, b, 0), put(a, b, m), N(1, 0, 0), side);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  return mesh(g, material, { parent });
}
const TINT = [0xd6cec4, 0xc9c1b8, 0xdfd7cc, 0xbeb7af, 0xd2c8bb, 0xcac5bf];

// The wall: granite below, ivory plaster above, a small roof of round grey tiles on top. Front face at z = Z.
export function hanokWall(scene, { half, Z, stoneTop = 2.55, eave = 4.72, granite }) {
  const q = rng(31), stone = new THREE.MeshStandardMaterial({ map: granite, vertexColors: true, roughness: 0.92, bumpMap: granite, bumpScale: 0.6 }), L = half * 2;
  mesh(new THREE.BoxGeometry(L, stoneTop, 0.5), mat(0x857d73, { roughness: 1 }), { y: stoneTop / 2, z: Z - 0.27, cast: false, parent: scene }); // mortar
  const rows = 6, h = stoneTop / rows, list = [];
  for (let k = 0; k < rows; k++) for (let x = -half - q() * 0.8; x < half;) { const w = 0.52 + q() * 0.5; list.push({ x: x + w / 2, y: h * (k + 0.5), z: Z - 0.06, w: w - 0.04, h: h - 0.04, d: 0.1 + q() * 0.05, tint: TINT[(q() * TINT.length) | 0], o: q() * 3 }); x += w; }
  stones(scene, list, stone, 'front');
  const plaster = loadTex('/tex/plaster_c.jpg'); plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping; plaster.repeat.set(7, 1);
  mesh(new THREE.BoxGeometry(L, eave - stoneTop + 0.5, 0.42), new THREE.MeshStandardMaterial({ map: plaster, color: 0xf2ece3, roughness: 0.95 }), { y: (eave + 0.5 + stoneTop) / 2, z: Z - 0.21, parent: scene });

  // ----- roof -----
  const back = Z - 0.35, front = Z + 0.72, rise = 0.78, len = Math.hypot(front - back, rise), tilt = Math.atan2(rise, front - back), P = 0.3, R = 0.112, n = Math.floor(L / P);
  const tile = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, bumpMap: granite, bumpScale: 0.4, side: THREE.DoubleSide }), bed = mat(0x5f5a55, { roughness: 0.95 }), trim = mat(0xf3eadb, { roughness: 0.95 });
  mesh(new THREE.BoxGeometry(L, 0.07, len), bed, { y: eave + rise / 2, z: (back + front) / 2, rx: tilt, parent: scene });
  mesh(new THREE.BoxGeometry(L, 0.14, 0.12), trim, { y: eave - 0.1, z: front - 0.24, parent: scene });
  const STEP = 4, seg = len / STEP, arc = new THREE.CylinderGeometry(R * 0.93, R, seg * 1.08, 12, 1, true, -Math.PI / 2, Math.PI); // round side up once laid down
  arc.rotateX(-Math.PI / 2); // axis along z, wide end to the front
  const m4 = new THREE.Matrix4(), e = new THREE.Euler(), quat = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
  const shade = () => c.setHex([0x9e9892, 0x948e88, 0xa8a29b, 0x8b8680, 0x9b9690][(q() * 5) | 0]);
  const put = (im, i, x, y, z, rx) => { im.setMatrixAt(i, m4.compose(p.set(x, y, z), quat.setFromEuler(e.set(rx, 0, 0)), one)); im.setColorAt(i, shade()); };
  const done = (im) => { im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); };
  const tiles = new THREE.InstancedMesh(arc, tile, n * STEP), low = new THREE.InstancedMesh(new THREE.BoxGeometry(P * 0.72, 0.035, seg * 1.05), tile, n * STEP);
  for (let i = 0; i < n; i++) for (let k = 0; k < STEP; k++) {
    const s = (k + 0.5) * seg, x = -half + (i + 0.5) * P, y = eave + rise - Math.sin(tilt) * s, z = back + Math.cos(tilt) * s;
    put(tiles, i * STEP + k, x, y + 0.045, z, tilt - 0.02); put(low, i * STEP + k, x + P / 2, y + 0.05, z, tilt - 0.05);
  }
  done(tiles); done(low);
  const cap = new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.06, 18); cap.rotateX(Math.PI / 2);
  const caps = new THREE.InstancedMesh(cap, tile, n); for (let i = 0; i < n; i++) put(caps, i, -half + (i + 0.5) * P, eave + 0.035, front + 0.02, 0); done(caps);
  const drip = new THREE.CylinderGeometry(P * 0.42, P * 0.42, 0.04, 14, 1, false, -Math.PI / 2, Math.PI); drip.rotateX(Math.PI / 2); // small tongues between the round ends
  const drips = new THREE.InstancedMesh(drip, tile, n); for (let i = 0; i < n; i++) put(drips, i, -half + i * P, eave + 0.05, front + 0.0, 0); done(drips);
  const dn = Math.floor(L / 0.42), dent = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.11, 0.42), trim, dn); for (let i = 0; i < dn; i++) dent.setMatrixAt(i, m4.makeTranslation(-half + (i + 0.5) * 0.42, eave - 0.21, Z + 0.22)); done(dent);
  // ridge: three thin courses and a rounded top
  for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(L, 0.065, 0.36 - k * 0.03), mat([0x948e88, 0xa59f98, 0x8f8a84][k], { roughness: 0.85 }), { y: eave + rise + 0.05 + k * 0.075, z: back + 0.04, parent: scene });
  const RN = Math.floor(L / 0.55), top = new THREE.CylinderGeometry(0.135, 0.145, 0.545, 14); top.rotateZ(Math.PI / 2);
  const tops = new THREE.InstancedMesh(top, tile, RN); for (let i = 0; i < RN; i++) put(tops, i, -half + (i + 0.5) * 0.55, eave + rise + 0.27, back + 0.04, 0); done(tops);
  return { stone };
}

// Paving: a raised terrace along the wall with a granite edge, and big slabs in front of it.
export function paving(scene, stone, { half, Z, edge = 2.3, drop = 0.34, far = 20 }) {
  const q = rng(47), list = [], tint = () => TINT[(q() * TINT.length) | 0];
  const rows = (z0, z1, y, dMin, dMax, wMin, wMax) => { for (let z = z0; z < z1 - 0.05;) { const d = Math.min(z1 - z, dMin + q() * (dMax - dMin)); for (let x = -half - q(); x < half;) { const w = wMin + q() * (wMax - wMin); list.push({ x: x + w / 2, y: y - 0.12, z: z + d / 2, w: w - 0.03, d: d - 0.03, h: 0.12 + q() * 0.008, tint: tint(), o: q() * 3 }); x += w; } z += d; } };
  rows(Z - 0.1, edge - 0.42, 0, 0.55, 0.75, 0.7, 1.15);
  for (let x = -half; x < half;) { const w = 1.6 + q() * 0.9; list.push({ x: x + w / 2, y: -drop - 0.1, z: edge - 0.21, w: w - 0.02, d: 0.42, h: drop + 0.115, tint: tint(), o: q() * 3 }); x += w; }
  rows(edge, far, -drop, 0.95, 1.4, 1.3, 2.3);
  stones(scene, list, stone, 'up');
  mesh(new THREE.PlaneGeometry(half * 2, far - Z), mat(0x6b645b, { roughness: 1 }), { rx: -Math.PI / 2, y: -drop - 0.05, z: (far + Z) / 2, cast: false, parent: scene });
  mesh(new THREE.BoxGeometry(half * 2, 0.1, edge - Z - 0.2), mat(0x6b645b, { roughness: 1 }), { y: -0.09, z: (edge + Z) / 2 - 0.1, cast: false, parent: scene });
}
