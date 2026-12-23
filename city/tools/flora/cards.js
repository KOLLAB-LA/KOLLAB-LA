// Pictures used by the plants. Leaves and petals are painted; blossoms, florets and lavender spikes are modelled in 3D
// and photographed onto a transparent card, so they keep real depth and shading.
import * as THREE from 'three';
import { rng } from '/src/common.js';

export const CELL = 512, GRID = 4; // the flower picture sheet: 4 x 4 cells
export const CELLS = { petalRound: 0, petalTulip: 1, petalCosmos: 2, floret: 3, leafRose: 4, leafLong: 5, leafBroad: 6, feather: 7, lavender: 8, tuft: 9, stamens: 10, solid: 11 };

const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

let R = null;
export function shoot(group, { w, h, cx = 0, cy = 0, pxW, pxH, dir = [0, 0, 1], top = false, amb = 1.5, key = 2.1, lit = [2.5, 4, 5] }) {
  if (!R) { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.outputColorSpace = THREE.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; }
  R.setPixelRatio(1); R.setSize(pxW, pxH); R.setClearColor(0, 0);
  const s = new THREE.Scene(); s.add(group);
  s.add(new THREE.HemisphereLight(0xffffff, 0xd9cfd2, amb));
  const sun = new THREE.DirectionalLight(0xffffff, key); sun.position.set(...lit); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -w, right: w, top: h, bottom: -h, near: 0.01, far: 30 }); sun.shadow.normalBias = 0.004; sun.shadow.radius = 5; sun.shadow.intensity = 0.55; s.add(sun);
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.01, 50);
  const t = new THREE.Vector3(cx, cy, 0);
  if (top) { cam.up.set(0, 0, -1); cam.position.set(cx, 20, 0); cam.lookAt(cx, 0, 0); } else { cam.position.copy(t).addScaledVector(new THREE.Vector3(...dir).normalize(), 20); cam.lookAt(t); }
  R.render(s, cam);
  const c = canvas(pxW, pxH); c.getContext('2d').drawImage(R.domElement, 0, 0); return c;
}

// A curved petal as real geometry (for the photographed cards).
export function petalGeo({ L, W, shape, cup = 0.25, bend = 0.6, ruffle = 0, nu = 8, nv = 10, c0, c1, notch = 0, seed = 1 }) {
  const pos = [], col = [], idx = [], r = rng(seed), a = new THREE.Color(c0), b = new THREE.Color(c1), c = new THREE.Color(), ph = r() * 6;
  let y = 0, z = 0; const spine = [];
  for (let j = 0; j <= nv; j++) { const v = j / nv, ang = bend * v; spine.push([y, z]); y += Math.cos(ang) * L / nv; z += Math.sin(ang) * L / nv; }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = j / nv, u = i / nu * 2 - 1, w = W * shape(v) / 2;
    const nt = notch * Math.exp(-u * u * 14) * v ** 6 * L;
    pos.push(u * w, spine[j][0] - nt, spine[j][1] + cup * u * u * w + ruffle * v * v * Math.sin(u * 7 + ph) * W);
    c.copy(a).lerp(b, v ** 0.8).multiplyScalar(0.94 + 0.06 * Math.cos(u * 22)); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; idx.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const petalMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
const plain = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide });

// ---------- cherry blossom spray (the "leaf" of the cherry tree) ----------
export function cherrySpray(px = 1024) {
  const g = new THREE.Group(), r = rng(77), pm = petalMat(), bark = plain(0x5a3b33), green = plain(0x8a9a4e), red = plain(0x9c3f4e), yel = plain(0xf2cf6a), wht = plain(0xfff3f0), leafM = plain(0x9b7a4a);
  const shape = (v) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.84)), 0.72) * (0.35 + 0.65 * Math.min(1, v * 1.9));
  const shades = [['#f08fb0', '#ffe3ec'], ['#ee86aa', '#ffd6e3'], ['#f3a0bc', '#fff0f4'], ['#ea7ba2', '#ffcbdc']];
  const petals = shades.map(([a, b], i) => petalGeo({ L: 0.062, W: 0.056, shape, cup: 0.5, bend: 0.75, notch: 0.16, c0: a, c1: b, seed: i + 2, nu: 6, nv: 7 }));
  const blossom = (scale) => {
    const f = new THREE.Group(), geo = petals[r() * 4 | 0], open = 0.95 + r() * 0.35;
    for (let k = 0; k < 5; k++) { const h = new THREE.Group(); h.rotation.z = k / 5 * 6.283 + (r() - 0.5) * 0.12; const m = new THREE.Mesh(geo, pm); m.rotation.x = -(1.57 - open) + 1.15 - 0.6; m.position.y = 0.004; m.castShadow = m.receiveShadow = true; h.add(m); f.add(h); }
    for (let k = 0; k < 9; k++) { const a = r() * 6.28, d = 0.35 + r() * 0.35, len = 0.02 + r() * 0.012; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, len, 4), wht); const v = new THREE.Vector3(Math.cos(a) * d, Math.sin(a) * d, 1).normalize(); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); s.position.copy(v).multiplyScalar(len / 2); f.add(s); const t = new THREE.Mesh(new THREE.SphereGeometry(0.0019, 6, 5), yel); t.position.copy(v).multiplyScalar(len); f.add(t); }
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), red); f.add(c);
    f.scale.setScalar(scale); return f;
  };
  // branching twig, base at the bottom middle of the card, like the other leaf pictures
  const tube = (pts, rad) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, rad, 6), bark); m.castShadow = true; g.add(m); return new THREE.CatmullRomCurve3(pts); };
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const curves = [tube([V(0, 0), V(0.02, 0.28), V(-0.03, 0.58), V(0.03, 0.9)], 0.0075), tube([V(0.012, 0.2), V(0.13, 0.36, 0.03), V(0.3, 0.52, 0.02)], 0.005), tube([V(0, 0.32), V(-0.15, 0.46, -0.02), V(-0.31, 0.6)], 0.005), tube([V(-0.02, 0.52), V(0.12, 0.68, 0.03), V(0.25, 0.84)], 0.004), tube([V(0, 0.72, 0), V(-0.12, 0.82), V(-0.2, 0.92)], 0.0035)];
  const spots = [];
  curves.forEach((c, k) => { const n = [6, 4, 4, 4, 2][k]; for (let i = 0; i < n; i++) spots.push(c.getPoint(k ? 0.25 + 0.75 * (i + 0.5) / n : 0.3 + 0.7 * (i + 0.5) / n)); });
  for (const p of spots) {
    const n = 3 + (r() * 3 | 0);
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28 + r(), d = 0.04 + r() * 0.055, q = p.clone().add(V(Math.cos(a) * d, Math.sin(a) * d, 0.02 + r() * 0.07));
      const st = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p, q), 1, 0.0012, 4), green); g.add(st);
      const b = blossom(0.92 + r() * 0.35); b.position.copy(q); b.rotation.set((r() - 0.5) * 1.5, (r() - 0.5) * 1.5, r() * 6.28); g.add(b);
    }
    if (r() < 0.3) { const l = new THREE.Mesh(petalGeo({ L: 0.07, W: 0.026, shape: (v) => Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.94)), cup: 0.4, bend: 0.6, c0: '#a8783f', c1: '#9aa04c', seed: 5 }), petalMat()); l.position.copy(p).add(V(0, 0, 0.06)); l.rotation.z = r() * 6.28; g.add(l); }
  }
  void leafM;
  return shoot(g, { w: 1, h: 1, cy: 0.5, pxW: px, pxH: px, amb: 2.1, key: 1.7 });
}

// ---------- painted leaves and petals ----------
function leafCell(g, S, { w = 0.5, tip = 1, serr = 0, base = '#3f7a34', light = '#6fae4c', dark = '#28562a', vein = 'rgba(205,228,160,0.75)', side = 9, seed = 3, gloss = 0.28 }) {
  const r = rng(seed), H = S * 0.96, y0 = S * 0.98, half = (v) => S * w / 2 * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.78 * tip)), 0.85);
  const path = new Path2D(), N = 90;
  for (let i = 0; i <= N; i++) { const v = i / N, s = serr * S * (((i * 0.5) % 1) - 0.2) * Math.sin(Math.PI * v); path.lineTo(S / 2 - half(v) - s, y0 - v * H); }
  for (let i = N; i >= 0; i--) { const v = i / N, s = serr * S * (((i * 0.5) % 1) - 0.2) * Math.sin(Math.PI * v); path.lineTo(S / 2 + half(v) + s, y0 - v * H); }
  path.closePath(); g.save(); g.clip(path);
  const gr = g.createLinearGradient(0, S, 0, 0); gr.addColorStop(0, dark); gr.addColorStop(0.45, base); gr.addColorStop(1, light); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,50,20,0.07)' : 'rgba(200,230,140,0.07)'; g.beginPath(); g.arc(r() * S, r() * S, 1 + r() * 7, 0, 7); g.fill(); }
  for (const sd of [-1, 1]) for (let i = 1; i < side; i++) {
    const v = i / side * 0.92, y = y0 - v * H, hw = half(Math.min(1, v + 0.13));
    // soft valley beside each vein, then the vein
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(15,45,20,0.28)'; g.lineWidth = S * 0.016; g.beginPath(); g.moveTo(S / 2, y); g.quadraticCurveTo(S / 2 + sd * hw * 0.55, y - H * 0.045, S / 2 + sd * hw, y - H * 0.135); g.stroke();
    g.strokeStyle = vein; g.lineWidth = S * 0.0045; g.beginPath(); g.moveTo(S / 2, y - S * 0.006); g.quadraticCurveTo(S / 2 + sd * hw * 0.55, y - H * 0.052, S / 2 + sd * hw, y - H * 0.142); g.stroke();
    g.fillStyle = `rgba(235,250,215,${gloss * 0.4})`; g.beginPath(); g.ellipse(S / 2 + sd * hw * 0.5, y - H * 0.085, hw * 0.3, H * 0.018, -sd * 0.35, 0, 7); g.fill();
  }
  g.strokeStyle = vein; g.lineWidth = S * 0.012; g.beginPath(); g.moveTo(S / 2, S); g.lineTo(S / 2, y0 - H * 0.97); g.stroke();
  g.restore();
}
// Near-white petals: the plant tints them. Fine veins run from the base and fan out.
function petalCell(g, S, { shape, vein = 0.1, notch = 0, seed = 4, edge = 0.06 }) {
  const r = rng(seed), N = 80, H = S * 0.97, y0 = S * 0.985, hw = (v) => S * 0.485 * shape(v), wob = (v) => S * 0.008 * Math.sin(v * 31) * v;
  const p = new Path2D(); for (let i = 0; i <= N; i++) { const v = i / N; p.lineTo(S / 2 - hw(v) + wob(v), y0 - v * H); } if (notch) p.lineTo(S / 2, y0 - H * (1 - notch));
  for (let i = N; i >= 0; i--) { const v = i / N; p.lineTo(S / 2 + hw(v) + wob(v + 0.3), y0 - v * H); } p.closePath();
  g.save(); g.clip(p); g.fillStyle = '#fbf8f9'; g.fillRect(0, 0, S, S);
  const gr = g.createLinearGradient(0, S, 0, 0); gr.addColorStop(0, 'rgba(120,90,110,0.28)'); gr.addColorStop(0.35, 'rgba(120,90,110,0.04)'); gr.addColorStop(1, 'rgba(255,255,255,0.3)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) { const u = (i / 45 - 0.5) * 2; g.strokeStyle = `rgba(120,70,100,${vein * (0.4 + r() * 0.6)})`; g.lineWidth = 1 + r() * 2.2; g.beginPath(); g.moveTo(S / 2 + u * S * 0.05, S); g.bezierCurveTo(S / 2 + u * S * 0.22, S * 0.7, S / 2 + u * S * 0.42, S * 0.4, S / 2 + u * S * 0.5 + (r() - 0.5) * 12, S * (0.03 + r() * 0.12)); g.stroke(); }
  g.strokeStyle = `rgba(255,255,255,0.7)`; g.lineWidth = S * edge * 0.5; g.stroke(p); g.restore();
}
function feather(g, S) {
  const r = rng(8); g.lineCap = 'round';
  const br = (x, y, a, len, w, d) => { const x2 = x + Math.cos(a) * len, y2 = y - Math.sin(a) * len; g.strokeStyle = ['#4f7d3a', '#5f9445', '#75a955', '#86b862'][d]; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (d >= 3) return; const n = 6 - d; for (let i = 1; i <= n; i++) for (const s of [-1, 1]) { const t = i / (n + 0.4); br(x + (x2 - x) * t, y + (y2 - y) * t, a + s * (0.6 + r() * 0.25), len * (0.46 - 0.2 * t) * (0.8 + r() * 0.4), w * 0.62, d + 1); } };
  br(S / 2, S * 0.995, Math.PI / 2, S * 0.88, S * 0.016, 0);
}
function tuft(g, S) {
  const r = rng(15);
  for (let i = 0; i < 34; i++) {
    const x = S * (0.3 + r() * 0.4), lean = (x / S - 0.5) * 1.5 + (r() - 0.5) * 0.55, h = S * (0.5 + r() * 0.44), w = S * (0.018 + r() * 0.022);
    const tx = x + lean * h * 0.62, ty = S - h; const gr = g.createLinearGradient(0, S, 0, ty); const k = r(); gr.addColorStop(0, '#2f5a2a'); gr.addColorStop(0.5, k < 0.5 ? '#4f8a3a' : '#5f9a42'); gr.addColorStop(1, k < 0.5 ? '#86b758' : '#a2c866');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, S); g.quadraticCurveTo(x + lean * h * 0.12 - w, S - h * 0.6, tx, ty); g.quadraticCurveTo(x + lean * h * 0.12 + w, S - h * 0.55, x + w, S); g.fill();
    g.strokeStyle = 'rgba(230,245,190,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x + lean * h * 0.12, S - h * 0.58, tx, ty); g.stroke();
  }
}
function floret3d() {
  const g = new THREE.Group(), m = petalMat(), shape = (v) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.86)), 0.55);
  for (let k = 0; k < 4; k++) { const h = new THREE.Group(); h.rotation.z = k * 1.5708 + 0.785 + (k % 2) * 0.08; const p = new THREE.Mesh(petalGeo({ L: 0.49, W: 0.52, shape, cup: 0.22, bend: 0.42, c0: '#d9d6e8', c1: '#ffffff', seed: k + 4, ruffle: 0.012 }), m); p.rotation.x = 0.12; p.position.z = (k % 2) * 0.03; p.castShadow = p.receiveShadow = true; h.add(p); g.add(h); }
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), plain(0xe9efc0)); c.position.z = 0.04; g.add(c); return g;
}
function lavender3d() {
  const g = new THREE.Group(), r = rng(31), cols = ['#6d4fb3', '#8463cf', '#9a7ee0', '#5a3f9c', '#b49af0'].map(plain), cal = plain(0x6a6f94), st = plain(0x7c9a62);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 1, 6), st); stem.position.y = 0.5; g.add(stem);
  const bud = new THREE.SphereGeometry(0.022, 7, 6);
  for (let k = 0; k < 11; k++) { const y = 0.44 + k * 0.05 + (k === 0 ? -0.08 : 0), rad = 0.045 * (1 - Math.max(0, k - 6) * 0.13); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + k; const b = new THREE.Mesh(bud, r() < 0.25 ? cal : cols[r() * 5 | 0]); b.position.set(Math.cos(a) * rad, y + (r() - 0.5) * 0.02, Math.sin(a) * rad); b.scale.set(0.9, 1.4, 0.9); b.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); b.castShadow = b.receiveShadow = true; g.add(b); } }
  return g;
}
export function flowerSheet() {
  const S = CELL, c = canvas(S * GRID), g = c.getContext('2d');
  const cell = (name, draw) => { const t = canvas(S); draw(t.getContext('2d'), S); const k = CELLS[name]; g.drawImage(t, (k % GRID) * S, (k / GRID | 0) * S); };
  cell('petalRound', (x) => petalCell(x, S, { shape: (v) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.8)), 0.6), seed: 4 }));
  cell('petalTulip', (x) => petalCell(x, S, { shape: (v) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.14 + v * 0.86)), 0.7), vein: 0.13, seed: 5 }));
  cell('petalCosmos', (x) => petalCell(x, S, { shape: (v) => 0.28 + 0.72 * Math.pow(Math.min(1, v * 1.35), 0.9) * (v > 0.9 ? 1 - (v - 0.9) * 2.6 : 1), vein: 0.16, notch: 0.05, seed: 6 }));
  cell('floret', (x) => x.drawImage(shoot(floret3d(), { w: 1, h: 1, pxW: S, pxH: S, amb: 2.2, key: 1.4 }), 0, 0));
  cell('leafRose', (x) => leafCell(x, S, { w: 0.68, serr: 0.028, base: '#356b30', light: '#5c9a45', dark: '#234c26', seed: 3 }));
  cell('leafLong', (x) => leafCell(x, S, { w: 0.42, base: '#5b8f58', light: '#86b57a', dark: '#3f6f42', vein: 'rgba(220,238,205,0.22)', side: 4, seed: 9, gloss: 0.1 }));
  cell('leafBroad', (x) => leafCell(x, S, { w: 0.82, serr: 0.02, base: '#43843a', light: '#79b653', dark: '#2b5a2c', side: 8, seed: 12 }));
  cell('feather', (x) => feather(x, S));
  cell('lavender', (x) => x.drawImage(shoot(lavender3d(), { w: 1.04, h: 1.04, cy: 0.52, pxW: S, pxH: S, amb: 1.9, key: 1.9 }), 0, 0));
  cell('tuft', (x) => tuft(x, S));
  cell('stamens', (x) => { const r = rng(9); for (let i = 0; i < 420; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * S * 0.45; x.fillStyle = ['#e8a81e', '#f6c93a', '#ffe27a', '#b97812'][r() * 4 | 0]; x.beginPath(); x.arc(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, S * 0.018, 0, 7); x.fill(); } });
  cell('solid', (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); });
  return c;
}
