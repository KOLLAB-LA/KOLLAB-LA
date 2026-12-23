// Leaves for the shop interiors: hanging ivy, potted plants and soft leaf shadows on walls.
import * as THREE from 'three';
import { textCanvas } from '../seongsu/util.js';

let leafG = null;
function leafGeo() { // one pointed, slightly folded leaf, 1 long, growing along +y
  if (leafG) return leafG;
  const rows = [[0, 0.02], [0.12, 0.2], [0.35, 0.34], [0.6, 0.28], [0.82, 0.14], [1, 0.0]], pos = [], idx = [];
  rows.forEach(([y, w]) => { const bend = -0.28 * y * y; pos.push(-w, y, bend + w * 0.28, 0, y, bend, w, y, bend + w * 0.28); });
  for (let i = 0; i < rows.length - 1; i++) { const a = i * 3; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); }
  leafG = new THREE.BufferGeometry(); leafG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leafG.setIndex(idx); leafG.computeVertexNormals();
  return leafG;
}
// leaves = [[x, y, z, rx, ry, rz, size], ...]
export function leaves(parent, list, r, { colors = [0x4f7f3c, 0x6b9a4a, 0x86b35c, 0x3e6b34], shadow = true } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide, emissive: 0x2c4a18, emissiveIntensity: 0.35 });
  const o = new THREE.InstancedMesh(leafGeo(), m, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), p = new THREE.Vector3(), s = new THREE.Vector3();
  list.forEach(([x, y, z, rx, ry, rz, k], i) => { M.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), s.setScalar(k)); o.setMatrixAt(i, M); o.setColorAt(i, c.set(colors[i % colors.length]).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.08)); });
  o.castShadow = shadow; o.receiveShadow = true; o.userData.keep = true; parent.add(o);
  return o;
}
// Strands of ivy hanging from a line a -> b. Returns leaf rows for leaves().
export function ivy(a, b, r, { strands = 16, len = 1.2, out = [0, 0, 0], size = 0.14 } = {}) {
  const L = [];
  for (let i = 0; i < strands; i++) {
    const t = (i + r()) / strands, x0 = a[0] + (b[0] - a[0]) * t, y0 = a[1] + (b[1] - a[1]) * t, z0 = a[2] + (b[2] - a[2]) * t, l = len * (0.35 + r() * r() * 1.1), n = Math.ceil(l / 0.065), ph = r() * 6;
    for (let j = 0; j < n; j++) { const d = j / n * l, w = 0.05 + (1 - j / n) * 0.09; L.push([x0 + out[0] * r() * 0.25 + Math.sin(d * 5 + ph) * w + (r() - 0.5) * 0.12, y0 - d + (r() - 0.5) * 0.05, z0 + out[2] * r() * 0.25 + Math.cos(d * 4 + ph) * w + (r() - 0.5) * 0.12, 2.0 + r() * 0.9, r() * 6.28, (r() - 0.5) * 0.8, size * (0.7 + r() * 0.6)]); }
  }
  return L;
}
// A leafy plant: arching stems with leaves on both sides ('palm') or a full bush ('bush').
export function plant(x, y, z, r, { h = 1.2, kind = 'palm', n = 12, size = 0.26 } = {}) {
  const L = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r() * 0.5, tilt = kind === 'palm' ? 0.35 + (i / n) * 0.75 : 0.2 + r() * 1.0, len = h * (0.7 + r() * 0.4), k = kind === 'palm' ? 11 : 5;
    for (let j = 1; j <= k; j++) {
      const t = j / k, out = Math.sin(tilt * t * 1.3) * len * t, up = Math.cos(tilt * t * 1.15) * len * t;
      const px = x + Math.cos(a) * out, pz = z + Math.sin(a) * out, py = y + up;
      if (kind === 'palm') for (const s of [-1, 1]) L.push([px, py, pz, 1.0 + t * 0.7, -a + Math.PI / 2 + s * 1.05, 0, size * (1.15 - Math.abs(t - 0.45)) * 1.1]);
      else L.push([px, py, pz, 0.7 + r() * 0.9, -a + Math.PI / 2 + (r() - 0.5) * 1.6, (r() - 0.5) * 0.6, size * (0.8 + r() * 0.5)]);
    }
  }
  return L;
}
// Blurred leaf shadows with slanted window light, to lay over a wall or floor.
let shadowT = null;
export function leafShadow(w, h, k = 0.2) {
  if (!shadowT) {
    let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    shadowT = textCanvas(512, 512, (g) => {
      g.clearRect(0, 0, 512, 512); g.filter = 'blur(5px)'; g.fillStyle = '#fff';
      for (let i = 0; i < 9; i++) { let x = r() * 512, y = r() * 220 - 40, a = 0.9 + r() * 0.8; for (let j = 0; j < 22; j++) { x += Math.cos(a) * 14; y += Math.sin(a) * 14; a += (r() - 0.5) * 0.25; for (const q of [-1, 1]) { g.save(); g.translate(x, y); g.rotate(a + q * 0.9); g.beginPath(); g.ellipse(17, 0, 18, 6.5, 0, 0, 7); g.fill(); g.restore(); } } }
      g.filter = 'none'; g.globalCompositeOperation = 'destination-in'; const e = g.createRadialGradient(256, 256, 120, 256, 256, 256); e.addColorStop(0, '#fff'); e.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = e; g.fillRect(0, 0, 512, 512);
    });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: shadowT, color: 0x5a3a38, transparent: true, opacity: k, depthWrite: false, toneMapped: false })); m.renderOrder = 1;
  return m;
}
