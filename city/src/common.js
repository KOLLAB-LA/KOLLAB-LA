// Shared look for KOLLAB City: palette, materials, canvas textures and the chibi character.
import * as THREE from 'three';

export const C = {
  red: 0xDC1F26, redDeep: 0xB3141B, black: 0x0A0A0A, silver: 0xD3D3D3, white: 0xffffff,
  tile: 0x3a3d44, tileDark: 0x2b2d33, wood: 0x6b4a33, woodDark: 0x4a3222,
  brick: 0x35373c, stone: 0x9a9a9e, plaster: 0xf4f1ec, gold: 0xc9a24a,
  sage: 0x8fae8b, navy: 0x2f4a73, yellow: 0xf3cf63, green: 0x5f9e57, leaf: 0x6fae4f,
  skin: [0xffd9bf, 0xf2c3a0, 0xd9a47e, 0xa8734f],
};

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...opts }));
  return matCache.get(key);
}

export function mesh(geo, material, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true, receive = true, parent } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = cast; m.receiveShadow = receive;
  if (parent) parent.add(m);
  return m;
}

export function box(w, h, d, material, o = {}) { return mesh(new THREE.BoxGeometry(w, h, d), material, o); }
export function cyl(rt, rb, h, material, o = {}, seg = 16) { return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material, o); }
export function ball(r, material, o = {}, seg = 16) { return mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75 | 0)), material, o); }

export function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

// Seeded random so the city looks the same on every visit.
export function rng(seed = 7) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function brickTex(rows = 8, cols = 4, base = '#3a3c42') {
  const r = rng(3);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#1f2024'; g.fillRect(0, 0, w, h);
    const bh = h / rows, bw = w / cols;
    for (let i = 0; i < rows; i++) for (let j = -1; j < cols; j++) {
      const x = j * bw + (i % 2 ? bw / 2 : 0), y = i * bh;
      const v = 52 + r() * 18 | 0;
      g.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
      roundRect(g, x + 4, y + 4, bw - 8, bh - 8, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x + 8, y + 7, bw - 16, 5);
    }
  }, { repeat: [1, 1] });
}

export function paverTex(seed = 5) {
  const r = rng(seed);
  const cols = ['#cfc7c2', '#d9cfca', '#c4bbb8', '#dcc6c3', '#bfc3c7', '#d3cbc1'];
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#9d9690'; g.fillRect(0, 0, w, h);
    const n = 8, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n * 2; j++) {
      const x = i * s + (j % 2 ? s / 2 : 0), y = j * s / 2;
      g.fillStyle = cols[r() * cols.length | 0];
      roundRect(g, x + 3, y + 3, s - 6, s / 2 - 6, 5); g.fill();
      if (x + s > w) { roundRect(g, x - w + 3, y + 3, s - 6, s / 2 - 6, 5); g.fill(); }
    }
  }, { repeat: [1, 1] });
}

export function cobbleTex(seed = 9) {
  const r = rng(seed);
  const cols = ['#b9b1a8', '#c7c0b6', '#aaa39b', '#cfc8bf', '#b3aca6', '#c1b5a9'];
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8a837c'; g.fillRect(0, 0, w, h);
    const n = 11, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const cx = (i + .5 + (j % 2) * .5) * s, cy = (j + .5) * s;
      g.fillStyle = cols[r() * cols.length | 0];
      g.beginPath(); g.ellipse(cx % w, cy, s * .44, s * .4, r() * 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.12)';
      g.beginPath(); g.ellipse(cx % w - 4, cy - 5, s * .24, s * .16, 0, 0, Math.PI * 2); g.fill();
    }
  }, { repeat: [1, 1] });
}

export function stripeTex(a = '#DC1F26', b = '#ffffff', n = 8) {
  return canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / n, 0, w / n, h); } });
}

export function signTex(text, { bg = '#0A0A0A', fg = '#ffffff', w = 512, h = 160, font = '800 74px NanumSquare, Nunito, sans-serif', border = '#D3D3D3' } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = border; roundRect(g, 0, 0, w, h, 26); g.fill();
    g.fillStyle = bg; roundRect(g, 10, 10, w - 20, h - 20, 18); g.fill();
    g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    fit(g, text, w - 60); g.fillText(text, w / 2, h / 2 + 4);
  });
}

function fit(g, text, max) {
  let size = parseInt(g.font.match(/(\d+)px/)[1], 10);
  while (g.measureText(text).width > max && size > 12) { size -= 2; g.font = g.font.replace(/\d+px/, size + 'px'); }
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export function skyTexture() {
  return canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#5fa8e6'); gr.addColorStop(.55, '#a9d6f5'); gr.addColorStop(.8, '#ffe9cf'); gr.addColorStop(1, '#ffd7b0');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

export function loadTex(url) {
  const t = new THREE.TextureLoader().load(url);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ---------- Hanok roof tiles along a wall or a building ----------
// A run of convex roof tiles with upturned ends, length along x, sloping down toward +z.
export function tileRoof({ length, depth = 1.6, rise = 0.7, tileR = 0.12, upturn = 0.35, color = C.tile }) {
  const g = new THREE.Group();
  const n = Math.max(4, Math.round(length / (tileR * 2.2)));
  const tileGeo = new THREE.CylinderGeometry(tileR, tileR, depth, 8, 1, false, 0, Math.PI);
  tileGeo.rotateZ(Math.PI / 2); tileGeo.rotateY(Math.PI / 2);
  const slope = Math.atan2(rise, depth);
  const inst = new THREE.InstancedMesh(tileGeo, mat(color, { roughness: 0.55 }), n);
  const capGeo = new THREE.CylinderGeometry(tileR * 1.12, tileR * 1.12, 0.06, 12);
  capGeo.rotateX(Math.PI / 2);
  const caps = new THREE.InstancedMesh(capGeo, mat(C.tileDark, { roughness: 0.5 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < n; i++) {
    const x = -length / 2 + (i + 0.5) * (length / n);
    const t = Math.abs(x) / (length / 2);
    const lift = upturn * Math.pow(t, 3);
    e.set(-slope - lift * 0.4, 0, 0); q.setFromEuler(e);
    p.set(x, rise / 2 + lift, 0); m.compose(p, q, s); inst.setMatrixAt(i, m);
    p.set(x, lift + 0.02, depth / 2 + 0.02); e.set(0, 0, 0); q.setFromEuler(e); m.compose(p, q, s); caps.setMatrixAt(i, m);
  }
  inst.castShadow = true; inst.receiveShadow = true; caps.castShadow = true;
  g.add(inst, caps);
  // Underlay and ridge
  const under = box(length, 0.12, depth + 0.1, mat(C.tileDark), { y: rise / 2 - 0.12, rx: -slope });
  g.add(under);
  const ridge = box(length + 0.3, 0.26, 0.34, mat(C.tileDark, { roughness: 0.5 }), { y: rise + 0.08, z: -depth / 2 + 0.05 });
  g.add(ridge);
  [-1, 1].forEach((sd) => {
    const end = box(0.34, 0.5, 0.34, mat(C.tileDark), { x: sd * (length / 2 + 0.12), y: rise + upturn + 0.12, z: -depth / 2 + 0.05, rz: sd * -0.35 });
    g.add(end);
  });
  return g;
}

// ---------- Chibi character ----------
const HAIR = [0x2b1d16, 0x5a3825, 0x1a1a1a, 0x8a5a2b, 0xe0b45e, 0x3b2a4a];
const SHIRT = [C.red, 0x2f9e8f, 0xf3cf63, 0x7a62c9, 0x3d7bd9, 0xff8fb1, 0xffffff, 0x5f9e57];
const PANTS = [0x2f4a73, 0x2b2b2b, 0x6b6f78, 0x4a6fa5];

export function chibi(opts = {}) {
  const r = rng(opts.seed ?? 1);
  const pick = (a) => a[(r() * a.length) | 0];
  const skin = opts.skin ?? pick(C.skin), hair = opts.hair ?? pick(HAIR);
  const shirt = opts.shirt ?? pick(SHIRT), pants = opts.pants ?? pick(PANTS);
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const legGeo = new THREE.CapsuleGeometry(0.075, 0.16, 4, 8);
  const legs = [-1, 1].map((sd) => {
    const pivot = new THREE.Group(); pivot.position.set(sd * 0.09, 0.32, 0); body.add(pivot);
    mesh(legGeo, mat(pants), { y: -0.14, parent: pivot });
    mesh(new THREE.SphereGeometry(0.09, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(opts.shoes ?? 0xffffff), { y: -0.3, z: 0.03, parent: pivot });
    return pivot;
  });
  const torso = cyl(0.17, 0.22, 0.36, mat(shirt), { y: 0.5, parent: body }, 14);
  ball(0.17, mat(shirt), { y: 0.66, parent: body }, 14).scale.set(1, 0.45, 1);
  const armGeo = new THREE.CapsuleGeometry(0.06, 0.2, 4, 8);
  const arms = [-1, 1].map((sd) => {
    const pivot = new THREE.Group(); pivot.position.set(sd * 0.23, 0.64, 0); pivot.rotation.z = sd * 0.25; body.add(pivot);
    mesh(armGeo, mat(shirt), { y: -0.14, parent: pivot });
    ball(0.06, mat(skin), { y: -0.3, parent: pivot }, 8);
    return pivot;
  });
  const head = new THREE.Group(); head.position.y = 1.0; body.add(head);
  ball(0.34, mat(skin, { roughness: 0.6 }), { parent: head }, 24);
  const hairCap = mesh(new THREE.SphereGeometry(0.355, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), mat(hair, { roughness: 0.55 }), { y: 0.02, z: -0.03, rx: -0.25, parent: head });
  if (opts.long) cyl(0.3, 0.33, 0.42, mat(hair), { y: -0.18, z: -0.1, parent: head }, 16);
  [-1, 1].forEach((sd) => {
    ball(0.045, mat(0x1a1a1a, { roughness: 0.3 }), { x: sd * 0.12, y: -0.02, z: 0.31, parent: head }, 10).scale.set(1, 1.3, 0.6);
    ball(0.016, mat(0xffffff, { roughness: 0.2 }), { x: sd * 0.12 + 0.015, y: 0.02, z: 0.345, parent: head }, 6);
    ball(0.05, mat(0xff9a9a, { roughness: 0.9 }), { x: sd * 0.2, y: -0.1, z: 0.27, parent: head }, 8).scale.set(1, 0.6, 0.4);
  });
  if (opts.cap) {
    mesh(new THREE.SphereGeometry(0.37, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(opts.cap), { y: 0.04, parent: head });
    cyl(0.22, 0.22, 0.03, mat(opts.cap), { y: 0.1, z: 0.28, rx: 0.25, parent: head }, 16).scale.set(1, 1, 0.7);
  }
  if (opts.backpack) box(0.3, 0.32, 0.14, mat(opts.backpack), { y: 0.55, z: -0.22, parent: body });
  if (opts.headphones) {
    mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 20, Math.PI), mat(0x222222), { y: 0.02, parent: head });
    [-1, 1].forEach((sd) => cyl(0.09, 0.09, 0.07, mat(0x333333), { x: sd * 0.35, rz: Math.PI / 2, parent: head }, 12));
  }
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  root.userData = { legs, arms, body, head, phase: r() * 6, hairCap, torso };
  return root;
}

// Walk animation: speed 0..1
export function animateChibi(c, t, speed) {
  const u = c.userData, w = t * 10 + u.phase;
  const swing = Math.sin(w) * 0.6 * speed;
  u.legs[0].rotation.x = swing; u.legs[1].rotation.x = -swing;
  u.arms[0].rotation.x = -swing * 0.8; u.arms[1].rotation.x = swing * 0.8;
  u.body.position.y = Math.abs(Math.sin(w)) * 0.05 * speed + Math.sin(t * 2 + u.phase) * 0.008;
  u.head.rotation.z = Math.sin(t * 1.3 + u.phase) * 0.04;
}
