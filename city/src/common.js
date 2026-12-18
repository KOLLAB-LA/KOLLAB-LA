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
  if (!matCache.has(key)) {
    const o = { ...opts }, n = o.map && normalOf.get(o.map);
    // photo-like textures bring their own bump map; it follows the colour map's repeat
    if (n && !o.normalMap) { n.repeat = o.map.repeat; n.offset = o.map.offset; o.normalMap = n; o.normalScale = new THREE.Vector2(0.8, 0.8); }
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o }));
  }
  return matCache.get(key);
}

// Photo-like brick / paver / cobble textures (public/tex/<name>_c.jpg + _n.jpg).
// Each call gives a fresh texture so callers can set their own repeat; mat() adds the bump map.
export const normalOf = new WeakMap();
const texLoader = new THREE.TextureLoader();
export function realTex(name) {
  const c = texLoader.load(`/tex/${name}_c.jpg`), n = texLoader.load(`/tex/${name}_n.jpg`);
  c.colorSpace = THREE.SRGBColorSpace;
  for (const t of [c, n]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  normalOf.set(c, n);
  return c;
}
const REAL = typeof location === 'undefined' || new URLSearchParams(location.search).get('real') !== '0';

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
  if (REAL) return realTex('paver_grey');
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
  if (REAL) return realTex('cobble');
  const r = rng(seed);
  const cols = ['#a99a88', '#b8a993', '#9c8f80', '#c2b39c', '#a3988c', '#b5a48d', '#8f8679'];
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#5f5a52'; g.fillRect(0, 0, w, h);
    const n = 10, s = w / n;
    for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) {
      const cx = (i + .5 + (j % 2) * .5) * s + (r() - .5) * 6, cy = (j + .5) * s + (r() - .5) * 6;
      const rx = s * (.40 + r() * .06), ry = s * (.36 + r() * .06), rot = (r() - .5) * .6;
      g.fillStyle = cols[r() * cols.length | 0];
      g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); g.fill();
      const hl = g.createRadialGradient(cx - rx * .3, cy - ry * .35, 1, cx, cy, rx);
      hl.addColorStop(0, 'rgba(255,255,255,.22)'); hl.addColorStop(1, 'rgba(0,0,0,.18)');
      g.fillStyle = hl; g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); g.fill();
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
  // One curved surface: concave slope from the ridge (z = -depth/2, y = rise) to the eave (z = +depth/2, y = 0),
  // with tile ribs along the slope and corners that sweep up, like a hanok roof.
  const g = new THREE.Group();
  const n = Math.max(6, Math.round(length / (tileR * 2.1)));
  const NX = n * 6, NZ = 14;
  const pos = new Float32Array((NX + 1) * (NZ + 1) * 3);
  const yAt = (u, v) => {
    const t = Math.abs(2 * u - 1);
    const sweep = upturn * Math.pow(t, 3) * Math.pow(v, 1.4);
    return rise * Math.pow(1 - v, 1.55) + sweep + tileR * 0.55 * Math.abs(Math.sin(Math.PI * u * n));
  };
  let k = 0;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const u = i / NX, v = j / NZ;
    const flare = 1 + 0.05 * v;
    pos[k++] = (-length / 2 + u * length) * flare;
    pos[k++] = yAt(u, v);
    pos[k++] = -depth / 2 + v * depth + Math.pow(Math.abs(2 * u - 1), 4) * v * upturn * 0.35;
  }
  const idx = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a0 = j * (NX + 1) + i, b0 = a0 + 1, c0 = a0 + NX + 1, d0 = c0 + 1;
    idx.push(a0, c0, b0, b0, c0, d0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const surf = new THREE.Mesh(geo, mat(color, { roughness: 0.5, metalness: 0.15, side: THREE.DoubleSide }));
  surf.castShadow = true; surf.receiveShadow = true; g.add(surf);
  // round end caps along the eave
  const capGeo = new THREE.CylinderGeometry(tileR * 0.95, tileR * 0.95, 0.07, 12); capGeo.rotateX(Math.PI / 2);
  const caps = new THREE.InstancedMesh(capGeo, mat(C.tileDark, { roughness: 0.45, metalness: 0.15 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    p.set((-length / 2 + u * length) * 1.05, yAt(u, 1) - tileR * 0.1, depth / 2 + Math.pow(Math.abs(2 * u - 1), 4) * upturn * 0.35 + 0.03);
    m.compose(p, q, s); caps.setMatrixAt(i, m);
  }
  caps.castShadow = true; g.add(caps);
  // white plaster band under the ridge and the ridge itself
  box(length * 0.96, 0.12, 0.3, mat(0xe9e6e1), { y: rise + 0.04, z: -depth / 2 + 0.12, parent: g });
  box(length + 0.2, 0.22, 0.32, mat(C.tileDark, { roughness: 0.45 }), { y: rise + 0.2, z: -depth / 2 + 0.06, parent: g });
  [-1, 1].forEach((sd) => box(0.3, 0.42, 0.32, mat(C.tileDark), { x: sd * (length / 2 + 0.08), y: rise + 0.36, z: -depth / 2 + 0.06, rz: sd * -0.45, parent: g }));
  // dark rafters peeking out under the eave
  const raf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.5), mat(C.woodDark), Math.max(4, Math.round(length / 0.35)));
  for (let i = 0; i < raf.count; i++) {
    const u = (i + 0.5) / raf.count;
    p.set(-length / 2 + u * length, yAt(u, 0.88) - 0.12, depth / 2 - 0.25); m.compose(p, q, s); raf.setMatrixAt(i, m);
  }
  g.add(raf);
  return g;
}

// ---------- Chibi character ----------
const HAIR = [0x2b1d16, 0x5a3825, 0x1a1a1a, 0x8a5a2b, 0xe0b45e, 0x3b2a4a];
const SHIRT = [C.red, 0x2f9e8f, 0xf3cf63, 0x7a62c9, 0x3d7bd9, 0xff8fb1, 0xffffff, 0x5f9e57];
const PANTS = [0x2f4a73, 0x2b2b2b, 0x6b6f78, 0x4a6fa5];

export function chibi(opts = {}) {
  // Doll-like figure, about 3.5 heads tall: between a game character and a real person.
  const r = rng(opts.seed ?? 1);
  const pick = (a) => a[(r() * a.length) | 0];
  const skin = opts.skin ?? pick(C.skin), hair = opts.hair ?? pick(HAIR);
  const shirt = opts.shirt ?? pick(SHIRT), pants = opts.pants ?? pick(PANTS);
  const skinM = mat(skin, { roughness: 0.55 }), shirtM = mat(shirt, { roughness: 0.8 }), pantsM = mat(pants, { roughness: 0.85 });
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const legGeo = new THREE.CapsuleGeometry(0.068, 0.36, 4, 10);
  const legs = [-1, 1].map((sd) => {
    const pivot = new THREE.Group(); pivot.position.set(sd * 0.085, 0.56, 0); body.add(pivot);
    mesh(legGeo, pantsM, { y: -0.25, parent: pivot });
    const shoe = mesh(new THREE.CapsuleGeometry(0.06, 0.1, 4, 8), mat(opts.shoes ?? 0xf5f5f5, { roughness: 0.6 }), { y: -0.52, z: 0.04, rx: Math.PI / 2, parent: pivot });
    shoe.scale.set(1.1, 1, 0.8);
    return pivot;
  });
  const torso = cyl(0.15, 0.16, 0.42, shirtM, { y: 0.78, parent: body }, 16);
  torso.scale.z = 0.78;
  ball(0.155, shirtM, { y: 0.99, parent: body }, 16).scale.set(1.15, 0.42, 0.82);
  cyl(0.05, 0.055, 0.08, skinM, { y: 1.05, parent: body }, 10);
  const armGeo = new THREE.CapsuleGeometry(0.048, 0.3, 4, 8);
  const arms = [-1, 1].map((sd) => {
    const pivot = new THREE.Group(); pivot.position.set(sd * 0.2, 0.97, 0); pivot.rotation.z = sd * 0.12; body.add(pivot);
    mesh(armGeo, shirtM, { y: -0.2, parent: pivot });
    ball(0.05, skinM, { y: -0.4, parent: pivot }, 10);
    return pivot;
  });
  const head = new THREE.Group(); head.position.y = 1.3; head.scale.setScalar(0.66); body.add(head);
  const skull = ball(0.34, skinM, { parent: head }, 28); skull.scale.set(0.96, 1.04, 0.98);
  const hairCap = mesh(new THREE.SphereGeometry(0.36, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(hair, { roughness: 0.5 }), { y: 0.03, z: -0.03, rx: -0.28, parent: head });
  if (opts.long) { const lh = cyl(0.3, 0.34, 0.6, mat(hair, { roughness: 0.5 }), { y: -0.26, z: -0.1, parent: head }, 18); lh.scale.z = 0.8; }
  [-1, 1].forEach((sd) => {
    ball(0.038, mat(0x1a1a1a, { roughness: 0.25 }), { x: sd * 0.115, y: -0.01, z: 0.31, parent: head }, 10).scale.set(1, 1.25, 0.6);
    ball(0.012, mat(0xffffff, { roughness: 0.2 }), { x: sd * 0.115 + 0.012, y: 0.02, z: 0.34, parent: head }, 6);
    mesh(new THREE.BoxGeometry(0.08, 0.014, 0.02), mat(hair), { x: sd * 0.115, y: 0.075, z: 0.315, rz: sd * -0.12, parent: head });
    ball(0.045, mat(0xff9a9a, { roughness: 0.9, transparent: true, opacity: 0.55 }), { x: sd * 0.19, y: -0.1, z: 0.27, parent: head }, 8).scale.set(1, 0.6, 0.4);
    ball(0.06, skinM, { x: sd * 0.33, y: -0.02, parent: head }, 8).scale.set(0.5, 1, 0.8);
  });
  ball(0.025, skinM, { y: -0.07, z: 0.335, parent: head }, 8);
  mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 12, Math.PI), mat(0xb5524f), { y: -0.15, z: 0.3, rz: Math.PI, parent: head });
  if (opts.cap) {
    mesh(new THREE.SphereGeometry(0.375, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), mat(opts.cap, { roughness: 0.7 }), { y: 0.05, parent: head });
    cyl(0.22, 0.22, 0.03, mat(opts.cap), { y: 0.1, z: 0.3, rx: 0.2, parent: head }, 16).scale.set(1, 1, 0.7);
  }
  if (opts.backpack) box(0.26, 0.3, 0.12, mat(opts.backpack, { roughness: 0.7 }), { y: 0.82, z: -0.17, parent: body });
  if (opts.headphones) {
    mesh(new THREE.TorusGeometry(0.37, 0.03, 8, 20, Math.PI), mat(0x222222), { y: 0.02, parent: head });
    [-1, 1].forEach((sd) => cyl(0.09, 0.09, 0.07, mat(0x333333), { x: sd * 0.36, rz: Math.PI / 2, parent: head }, 12));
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
  u.body.position.y = Math.abs(Math.sin(w)) * 0.035 * speed + Math.sin(t * 2 + u.phase) * 0.008;
  u.head.rotation.z = Math.sin(t * 1.3 + u.phase) * 0.04;
}

// Name tag on the chest, like a badge. Text is drawn on a canvas, never parsed as HTML.
export function addNameTag(c, name) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; roundRect(g, 2, 2, 252, 92, 16); g.fill();
  g.fillStyle = '#DC1F26'; roundRect(g, 2, 2, 252, 26, 16); g.fill(); g.fillRect(2, 16, 252, 12);
  g.fillStyle = '#ffffff'; g.font = '900 17px NanumSquare, Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('HELLO, I AM', 128, 16);
  g.fillStyle = '#0A0A0A';
  let size = 44; g.font = `900 ${size}px NanumSquare, Nunito, sans-serif`;
  while (g.measureText(name).width > 228 && size > 18) { size -= 2; g.font = `900 ${size}px NanumSquare, Nunito, sans-serif`; }
  g.fillText(name, 128, 62);
  g.strokeStyle = '#0A0A0A'; g.lineWidth = 4; roundRect(g, 2, 2, 252, 92, 16); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.101), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
  const torso = c.userData.torso;
  tag.position.set(0, torso.position.y + 0.05, 0.13); tag.scale.setScalar(1.0);
  c.userData.body.add(tag);
  c.userData.nameTag = tag;
  return tag;
}

// Soft image-based light so materials pick up gentle reflections (closer to a real photo).
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
let envTex = null;
export function applyEnvironment(renderer, scene, intensity = 0.45) {
  if (!envTex) {
    const pm = new THREE.PMREMGenerator(renderer);
    envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
  }
  scene.environment = envTex;
  scene.environmentIntensity = intensity;
}

// Plaster with soft blotches and timber beams (half-timbered upper floors).
export function timberTex(base = '#f1ece3', beam = '#4a3222', seed = 3) {
  const r = rng(seed);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(120,100,80,${0.02 + r() * 0.04})`; g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 26, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = beam;
    g.fillRect(0, 0, w, 22); g.fillRect(0, h - 22, w, 22); g.fillRect(0, h / 2 - 10, w, 20);
    [0, w / 3, (2 * w) / 3, w - 20].forEach((x) => g.fillRect(x, 0, 20, h));
    g.lineWidth = 16; g.strokeStyle = beam;
    g.beginPath(); g.moveTo(20, h / 2 + 10); g.lineTo(w / 3, h - 22); g.moveTo(w - 20, h / 2 + 10); g.lineTo((2 * w) / 3 + 20, h - 22); g.stroke();
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}
