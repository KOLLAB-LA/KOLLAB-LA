// Street furniture and landmarks for the village: trees, fountain, lamps, benches, arches, clocks, the LIVE NOW board, the stage.
import * as THREE from 'three';
import { plant, floraOn } from '../flora/index.js';
import { loadKit, place } from './megakit.js';
import { mat, box, cyl, ball, mesh, rng, C } from '../common.js';
import { textCanvas, fitFont } from './util.js';
import { street, photoLamp, photoBench } from '../village/photo-props.js';

export const lights = { lamp: null, bulbs: null, halo: null }; // emissive materials that brighten in the evening

export function lampMat() {
  if (!lights.lamp) lights.lamp = new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffd9a0, emissiveIntensity: 0.25, roughness: 0.3 });
  return lights.lamp;
}
export function bulbMat() {
  if (!lights.bulbs) lights.bulbs = new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xffe2a8, emissiveIntensity: 0.2, roughness: 0.4 });
  return lights.bulbs;
}
const iron = () => mat(0x1d1d1f, { roughness: 0.45, metalness: 0.6 });

// ---------- Trees (instanced foliage) ----------
export class Trees {
  // mk = true: only remember the spots; build() places Quaternius MegaKit trees (CC0) there,
  // and falls back to the simple code-built trees if the models fail to load.
  // kinds = which trees of the plant library (src/flora) stand in for the green ones, and how often (or a function of the place)
  constructor({ mk = false, kinds = ['zelkova'], size = 0.76 } = {}) { this.size = size; this.flora = floraOn(); this.kinds = kinds; this.wantKit = mk; mk = mk || this.flora; this.blobs = { cherry: [], green: [] }; this.group = new THREE.Group(); this.mk = mk; this.spots = { cherry: [], green: [] }; }
  cherry(x, z, s = 1, seed = 1) {
    this.spots.cherry.push([x, z, s, seed]);
    if (!this.mk) this._cherry(x, z, s, seed);
  }
  green(x, z, s = 1, seed = 2) {
    this.spots.green.push([x, z, s, seed]);
    if (!this.mk) this._green(x, z, s, seed);
  }
  _cherry(x, z, s = 1, seed = 1) {
    const r = rng(seed);
    const trunkM = mat(0x5b3d31, { roughness: 0.9 });
    const t = cyl(0.13 * s, 0.2 * s, 2.2 * s, trunkM, { x, y: 1.1 * s, z, parent: this.group }, 8);
    t.rotation.z = (r() - 0.5) * 0.15;
    for (let i = 0; i < 3; i++) { const a = r() * 6.28; const b = cyl(0.05 * s, 0.09 * s, 1.2 * s, trunkM, { x: x + Math.cos(a) * 0.35 * s, y: 2.3 * s, z: z + Math.sin(a) * 0.35 * s, parent: this.group }, 6); b.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); }
    for (let i = 0; i < 16; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 1.5 * s;
      this.blobs.cherry.push([x + Math.cos(a) * d, (2.6 + r() * 1.3) * s, z + Math.sin(a) * d, (0.55 + r() * 0.4) * s, r()]);
    }
  }
  _green(x, z, s = 1, seed = 2) {
    const r = rng(seed);
    cyl(0.12 * s, 0.18 * s, 1.6 * s, mat(0x5b4331, { roughness: 0.9 }), { x, y: 0.8 * s, z, parent: this.group }, 7);
    for (let i = 0; i < 7; i++) {
      const a = r() * 6.28, d = r() * 0.9 * s;
      this.blobs.green.push([x + Math.cos(a) * d, (2.0 + r() * 1.4) * s, z + Math.sin(a) * d, (0.7 + r() * 0.45) * s, r()]);
    }
  }
  build(parent) {
    if (this.flora) {
      const at = (list, sp, size) => list.map(([x, z, s, seed], i) => { const r = rng(Math.abs(seed | 0) + 900); return { sp: sp(i, x, z), x, z, y: -0.03, s: s * size * (0.94 + r() * 0.12), ry: r() * 6.28 }; });
      this.ready = plant(parent, [...at(this.spots.cherry, () => 'cherry', 0.88), ...at(this.spots.green, (i, x, z) => (typeof this.kinds === 'function' ? this.kinds(x, z) : this.kinds[i % this.kinds.length]), this.size)]).catch((e) => {
        console.warn('Plant library failed, using the earlier trees', e);
        this.flora = false; this.mk = this.wantKit;
        if (!this.mk) { for (const a of this.spots.cherry) this._cherry(...a); for (const a of this.spots.green) this._green(...a); }
        this.build(parent);
      });
      return;
    }
    if (this.mk) {
      this.ready = loadKit().then((kit) => this._buildKit(parent, kit)).catch((e) => {
        console.warn('MegaKit trees failed, using simple trees', e);
        this.mk = false;
        for (const a of this.spots.cherry) this._cherry(...a);
        for (const a of this.spots.green) this._green(...a);
        this._buildSimple(parent);
      });
      return;
    }
    this._buildSimple(parent);
  }
  _buildKit(parent, kit) {
    const ch = [[], []], gr = [[], [], []];
    this.spots.cherry.forEach(([x, z, s, seed]) => { const r = rng(seed + 900); ch[seed % 2].push([x, -0.05, z, s * (0.62 + r() * 0.08), r() * 6.28, 1.35]); });
    this.spots.green.forEach(([x, z, s, seed]) => { const r = rng(seed + 700); gr[seed % 3].push([x, -0.05, z, s * (0.56 + r() * 0.1), r() * 6.28, 1.25]); });
    place(parent, kit, 'CommonTree_1', ch[0], { cherry: true });
    place(parent, kit, 'CommonTree_3', ch[1], { cherry: true });
    place(parent, kit, 'CommonTree_1', gr[0]);
    place(parent, kit, 'CommonTree_3', gr[1]);
    place(parent, kit, 'CommonTree_4', gr[2]);
  }
  _buildSimple(parent) {
    parent.add(this.group);
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const make = (list, base, spread) => {
      const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.85, flatShading: false }), list.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), e = new THREE.Euler();
      list.forEach(([x, y, z, s, k], i) => {
        e.set(k * 3, k * 5, 0); q.setFromEuler(e);
        m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s * 0.82, s)); im.setMatrixAt(i, m);
        c.setHex(base).offsetHSL((k - 0.5) * spread, 0, (k - 0.5) * 0.12); im.setColorAt(i, c);
      });
      im.castShadow = true; im.receiveShadow = true; parent.add(im);
      return im;
    };
    this.cherryMesh = make(this.blobs.cherry, 0xf6b8cc, 0.03);
    this.greenMesh = make(this.blobs.green, 0x7fb069, 0.04);
  }
}

// ---------- Fountain ----------
export function fountain(parent, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const stone = mat(0xf1ebe6, { roughness: 0.75 });
  const water = new THREE.MeshStandardMaterial({ color: 0x9fd6e8, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85, envMapIntensity: 1.4 });
  const ring = mesh(new THREE.TorusGeometry(2.3, 0.22, 10, 48), stone, { y: 0.42, rx: Math.PI / 2, parent: g });
  ring.scale.set(1, 1, 1.6);
  cyl(2.3, 2.45, 0.42, stone, { y: 0.21, parent: g }, 48);
  const pool = cyl(2.22, 2.22, 0.05, water, { y: 0.4, parent: g, cast: false }, 48); pool.userData.keep = true;
  cyl(0.35, 0.5, 1.2, stone, { y: 0.95, parent: g }, 20);
  const b1 = mesh(new THREE.SphereGeometry(1.15, 32, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), stone, { y: 1.75, parent: g }); b1.scale.y = 0.4;
  cyl(1.08, 1.08, 0.04, water, { y: 1.72, parent: g, cast: false }, 32);
  cyl(0.18, 0.26, 0.9, stone, { y: 2.15, parent: g }, 16);
  const b2 = mesh(new THREE.SphereGeometry(0.6, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), stone, { y: 2.6, parent: g }); b2.scale.y = 0.45;
  ball(0.16, stone, { y: 2.85, parent: g }, 12);
  // falling water sheets
  const sheet = new THREE.MeshStandardMaterial({ color: 0xe6f7ff, transparent: true, opacity: 0.45, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const s1 = mesh(new THREE.CylinderGeometry(1.12, 1.5, 1.3, 32, 1, true), sheet, { y: 1.1, parent: g, cast: false });
  const s2 = mesh(new THREE.CylinderGeometry(0.6, 0.9, 0.9, 24, 1, true), sheet, { y: 2.2, parent: g, cast: false });
  const jet = mesh(new THREE.ConeGeometry(0.08, 0.7, 8, 1, true), sheet, { y: 3.2, parent: g, cast: false, rx: Math.PI });
  for (const m of [s1, s2, jet]) m.userData.keep = true;
  return {
    update(t) {
      sheet.opacity = 0.38 + Math.sin(t * 7) * 0.06;
      s1.scale.set(1 + Math.sin(t * 5) * 0.01, 1, 1 + Math.cos(t * 5) * 0.01);
      jet.scale.y = 1 + Math.sin(t * 9) * 0.08;
    },
  };
}

// ---------- Lamp post ----------
function haloMat() {
  if (!lights.halo) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,226,170,1)'); gr.addColorStop(0.35, 'rgba(255,200,140,0.45)'); gr.addColorStop(1, 'rgba(255,190,130,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    lights.halo = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  }
  return lights.halo;
}
let bannerMat = null;
export function lampBanner(parent, x, z, ry = 0, h = 3.1) {
  if (!bannerMat) {
    const t = logoCanvas(256, 512, (g, w, hh, img) => {
      g.fillStyle = '#DC1F26'; g.fillRect(0, 0, w, hh);
      g.fillStyle = '#ffffff'; g.fillRect(28, 36, w - 56, w - 56);
      if (img) g.drawImage(img, 40, 48, w - 80, w - 80);
      g.fillStyle = '#ffffff'; g.fillRect(28, 300, w - 56, 6);
    }, 'kollab-square');
    bannerMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 });
  }
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  box(0.62, 0.03, 0.03, iron(), { x: 0.31, y: h - 0.25, parent: g });
  box(0.62, 0.03, 0.03, iron(), { x: 0.31, y: h - 1.45, parent: g });
  for (const back of [0, 1]) mesh(new THREE.PlaneGeometry(0.56, 1.12), bannerMat, { x: 0.36, y: h - 0.85, z: back ? -0.004 : 0.004, ry: back * Math.PI, parent: g, cast: true }).userData.keep = true; // the logo reads right from both sides
  return g;
}
export function lamp(parent, x, z, h = 3.1) {
  if (street.photo) return photoLamp(parent, x, z, h, haloMat(), lampMat());
  const im = iron();
  const halo = new THREE.Sprite(haloMat()); halo.position.set(x, h + 0.3, z); halo.scale.setScalar(1.6); halo.userData.keep = true; parent.add(halo);
  cyl(0.11, 0.16, 0.3, im, { x, y: 0.15, z, parent }, 10);
  cyl(0.05, 0.06, h, im, { x, y: h / 2, z, parent }, 8);
  cyl(0.2, 0.08, 0.12, im, { x, y: h + 0.06, z, parent }, 10);
  const head = mesh(new THREE.SphereGeometry(0.2, 14, 10), lampMat(), { x, y: h + 0.3, z, parent, cast: false });
  cyl(0.02, 0.18, 0.12, im, { x, y: h + 0.55, z, parent }, 10);
  return head;
}


// ---------- KOLLAB logo helpers ----------
const logoImgs = {};
function logoImg(name) {
  if (!logoImgs[name]) { const im = new Image(); im.src = `/brand/${name}.png`; logoImgs[name] = new Promise((res) => { im.onload = () => res(im); im.onerror = () => res(null); }); }
  return logoImgs[name];
}
// A canvas texture that is drawn now and drawn again once the logo image has loaded.
export function logoCanvas(w, h, draw, name = 'kollab-red') {
  const t = textCanvas(w, h, (g) => draw(g, w, h, null));
  logoImg(name).then((im) => { if (!im) return; const g = t.userData.canvas.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h, im); t.needsUpdate = true; });
  return t;
}
const benchPlaque = () => logoCanvas(1024, 128, (g, w, h, im) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#0A0A0A'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.font = 'italic 400 64px "Instrument Serif", Georgia, serif'; g.fillText('Take a rest with us', 40, h / 2 + 4);
  if (im) { const lh = 52, lw = lh * im.width / im.height; g.drawImage(im, w - lw - 40, (h - lh) / 2, lw, lh); }
  else { g.fillStyle = '#DC1F26'; g.font = '900 56px NanumSquare, sans-serif'; g.textAlign = 'right'; g.fillText('KOLLAB', w - 40, h / 2 + 2); }
});
let plaqueTex = null;

// ---------- Bench ----------
export function bench(parent, x, z, ry = 0) {
  if (!plaqueTex) plaqueTex = benchPlaque();
  if (street.photo) return photoBench(parent, x, z, ry, plaqueTex);
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const wood = mat(0xa8774f, { roughness: 0.8 });
  for (let i = 0; i < 3; i++) box(1.6, 0.05, 0.12, wood, { y: 0.45, z: -0.14 + i * 0.14, parent: g });
  for (let i = 0; i < 2; i++) box(1.6, 0.12, 0.04, wood, { y: 0.65 + i * 0.16, z: -0.24, parent: g });
  // white backrest plaque: "Take a rest with us  KOLLAB"
  const pl = mesh(new THREE.PlaneGeometry(1.36, 0.17), new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.6 }), { y: 0.81, z: -0.215, parent: g, cast: false });
  pl.userData.keep = true;
  for (const sx of [-0.7, 0.7]) { box(0.05, 0.45, 0.45, iron(), { x: sx, y: 0.22, parent: g }); box(0.05, 0.45, 0.05, iron(), { x: sx, y: 0.67, z: -0.25, parent: g }); }
  return g;
}

// ---------- Flower arch ----------
// spring = height where the curve starts, flat = how flat the curve is (1 = half circle); with a high spring the middle of the posts
// stays bare, so that shop signs behind the arch can be read
export function flowerArch(parent, flowers, x, z, ry = 0, span = 3.2, seed = 4, { spring = 2.2, flat = 1, garland = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const rad = span / 2;
  const leaf = mat(street.photo ? 0x35592c : 0x5f9a4c, { roughness: 0.9 }), thin = street.photo ? 0.55 : 1;
  for (const sd of [-1, 1]) cyl(0.09 * thin, 0.11 * thin, spring, leaf, { x: sd * rad, y: spring / 2, parent: g }, 8);
  const top = mesh(new THREE.TorusGeometry(rad, 0.16 * thin, 8, 24, Math.PI), leaf, { y: spring, parent: g });
  top.scale.y = flat;
  top.castShadow = true;
  g.updateMatrixWorld(true);
  const r = rng(seed), pal = [0xffc2d4, 0xf7a8c0, 0xffffff, 0xf27fa1, 0xffe1ea];
  const v = new THREE.Vector3();
  if (floraOn()) { // climbing roses: clumps growing out of the arch in every direction
    const list = [], up = new THREE.Vector3(0, 1, 0), kinds = ['rose', 'rose_white', 'rose', 'peony'];
    const add = (x0, y0, dx, dy, dz) => { const d = new THREE.Vector3(dx, dy, dz).normalize(); list.push({ sp: kinds[list.length % 4], x: x0 - d.x * 0.08, y: y0 - d.y * 0.08, z: -d.z * 0.08, s: 0.62 + r() * 0.16, q: new THREE.Quaternion().setFromUnitVectors(up, d).multiply(new THREE.Quaternion().setFromAxisAngle(up, r() * 6.28)) }); };
    for (let i = 0; i <= 13; i++) { const a = i / 13 * Math.PI, c = Math.cos(a), s = Math.sin(a); for (const f of [1, -1]) add(c * rad, spring + s * rad * flat, c * 0.75, s * 0.75, f * (0.8 + r() * 0.3)); }
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) add(sd * rad, 0.35 + i * 0.32, sd * (r() - 0.35), 0.35, (i % 2 ? 1 : -1) * (0.7 + r() * 0.4));
    if (street.photo && garland) { // a full garland: more clumps between and on top of the others, so that no bare arch shows
      const n = Math.round(rad * 9);
      for (let i = 0; i <= n; i++) { const a = (i + 0.5) / (n + 1) * Math.PI, c = Math.cos(a), s = Math.sin(a), t = i * 2.4; add(c * rad, spring + s * rad * flat, c * Math.cos(t), s * Math.cos(t), Math.sin(t)); }
      for (const sd of [-1, 1]) for (let i = 0; i < 9; i++) { const t = i * 2.4 + sd; add(sd * rad, 0.25 + i * 0.24, Math.cos(t), 0.3, Math.sin(t)); }
    }
    plant(g, list).catch((e) => console.warn('Arch flowers skipped', e));
    return g;
  }
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI, onPost = i < 26;
    if (onPost) { const sd = i % 2 ? 1 : -1; v.set(sd * rad + (r() - 0.5) * 0.25, 0.3 + r() * 1.9, (r() - 0.5) * 0.25); }
    else v.set(Math.cos(a) * rad + (r() - 0.5) * 0.25, spring + Math.sin(a) * rad * flat + (r() - 0.5) * 0.25, (r() - 0.5) * 0.3);
    g.localToWorld(v);
    flowers.addPoint(v.x, v.y - 0.1, v.z, pal[r() * pal.length | 0], 1.5 + r() * 0.8);
  }
  return g;
}

// ---------- String lights between two points ----------
export class StringLights {
  constructor() { this.pts = []; this.wires = []; }
  add(a, b, sag = 0.6, n = 14) {
    const curve = new THREE.QuadraticBezierCurve3(a, new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 - sag * 2, (a.z + b.z) / 2), b);
    this.wires.push(curve);
    for (let i = 1; i < n; i++) this.pts.push(curve.getPoint(i / n));
  }
  build(parent) {
    const wm = mat(0x222222, { roughness: 0.6 });
    for (const c of this.wires) mesh(new THREE.TubeGeometry(c, 16, 0.012, 4, false), wm, { parent, cast: false });
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), bulbMat(), this.pts.length);
    const m = new THREE.Matrix4();
    this.pts.forEach((p, i) => { m.makeTranslation(p.x, p.y - 0.06, p.z); im.setMatrixAt(i, m); });
    parent.add(im);
    return im;
  }
}

// ---------- KOLLAB-LA street clock (real Los Angeles time) ----------
function clockFace() {
  return textCanvas(256, 256, (g, w) => {
    g.fillStyle = '#fbfaf7'; g.beginPath(); g.arc(w / 2, w / 2, 124, 0, 7); g.fill();
    g.strokeStyle = '#111'; g.lineWidth = 4;
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2, r1 = i % 5 ? 112 : 102;
      g.lineWidth = i % 5 ? 2 : 5;
      g.beginPath(); g.moveTo(w / 2 + Math.sin(a) * r1, w / 2 - Math.cos(a) * r1); g.lineTo(w / 2 + Math.sin(a) * 118, w / 2 - Math.cos(a) * 118); g.stroke();
    }
    g.fillStyle = '#111'; g.font = '700 28px "Instrument Serif", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['XII', 'III', 'VI', 'IX'].forEach((t, i) => { const a = i * Math.PI / 2; g.fillText(t, w / 2 + Math.sin(a) * 82, w / 2 - Math.cos(a) * 82); });
    g.font = '800 15px NanumSquare, Nunito, sans-serif'; g.fillStyle = '#DC1F26'; g.fillText('KOLLAB-LA', w / 2, w / 2 + 44);
  });
}
export function streetClock(parent, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const black = mat(0x111214, { roughness: 0.35, metalness: 0.5 }), silver = mat(0xd3d3d3, { roughness: 0.25, metalness: 0.9 });
  cyl(0.32, 0.4, 0.5, black, { y: 0.25, parent: g }, 16);
  cyl(0.2, 0.24, 0.3, silver, { y: 0.62, parent: g }, 16);
  cyl(0.09, 0.11, 2.6, black, { y: 2.0, parent: g }, 12);
  cyl(0.16, 0.12, 0.25, silver, { y: 3.35, parent: g }, 12);
  const head = new THREE.Group(); head.position.y = 3.95; g.add(head);
  cyl(0.52, 0.52, 0.28, black, { rx: Math.PI / 2, parent: head }, 32);
  const rim = mesh(new THREE.TorusGeometry(0.5, 0.04, 8, 32), silver, { z: 0.15, parent: head }); rim.castShadow = false;
  mesh(new THREE.TorusGeometry(0.5, 0.04, 8, 32), silver, { z: -0.15, parent: head });
  ball(0.09, silver, { y: 0.6, parent: head }, 10);
  const faceM = new THREE.MeshStandardMaterial({ map: clockFace(), roughness: 0.4, emissive: 0xfff4dd, emissiveIntensity: 0.15 });
  const hands = [];
  for (const sd of [1, -1]) {
    mesh(new THREE.CircleGeometry(0.46, 32), faceM, { z: sd * 0.145, ry: sd > 0 ? 0 : Math.PI, parent: head, cast: false });
    const hp = new THREE.Group(); hp.position.z = sd * 0.16; if (sd < 0) hp.rotation.y = Math.PI; head.add(hp);
    const hh = new THREE.Group(), mh = new THREE.Group(); hp.add(hh, mh);
    box(0.035, 0.24, 0.012, black, { y: 0.1, parent: hh, cast: false });
    box(0.025, 0.36, 0.012, black, { y: 0.16, parent: mh, cast: false });
    ball(0.03, black, { parent: hp, cast: false }, 8);
    hands.push({ hh, mh });
  }
  // name plate
  const plate = textCanvas(256, 64, (gg, w, h) => { gg.fillStyle = '#0A0A0A'; gg.fillRect(0, 0, w, h); gg.strokeStyle = '#D3D3D3'; gg.lineWidth = 6; gg.strokeRect(3, 3, w - 6, h - 6); gg.fillStyle = '#ffffff'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; fitFont(gg, 'KOLLAB-LA', w - 40, 900, 34); gg.fillText('KOLLAB-LA', w / 2, h / 2 + 2); });
  box(0.6, 0.15, 0.03, new THREE.MeshStandardMaterial({ map: plate, roughness: 0.5 }), { y: 3.25, z: 0.12, parent: g });
  hands.forEach((h) => { h.hh.userData.keep = true; h.mh.userData.keep = true; });
  g.userData.keep = true;
  return {
    group: g, faceM,
    set(hours, minutes) {
      for (const { hh, mh } of hands) { mh.rotation.z = -minutes / 60 * Math.PI * 2; hh.rotation.z = -((hours % 12) + minutes / 60) / 12 * Math.PI * 2; }
    },
  };
}

// ---------- LIVE NOW board (split-flap style) ----------
const FLAP = '#f3d48a';
function drawRow(g, w, h, row) {
  g.fillStyle = '#121212'; g.fillRect(0, 0, w, h);
  const cell = (x, ch, cw) => {
    g.fillStyle = '#232323'; g.beginPath(); g.roundRect(x + 2, 6, cw - 4, h - 12, 5); g.fill();
    g.fillStyle = '#0b0b0b'; g.fillRect(x + 2, h / 2 - 1, cw - 4, 2);
    if (ch && ch !== ' ') { g.fillStyle = FLAP; g.fillText(ch, x + cw / 2, h / 2 + 3); }
  };
  g.font = '800 46px "Roboto Mono", Menlo, Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (!row) { for (let i = 0; i < 26; i++) cell(60 + i * 37, ' ', 37); return; }
  // red dot
  g.fillStyle = row.live ? '#ff2b33' : '#3a1b1c'; g.beginPath(); g.arc(30, h / 2, 13, 0, 7); g.fill();
  const name = row.name.padEnd(10).slice(0, 10), st = row.status.padEnd(5).slice(0, 5), tm = row.time.padStart(10).slice(-10);
  let x = 60;
  for (const ch of name) { cell(x, ch, 37); x += 37; }
  x += 12; for (const ch of st) { cell(x, ch, 37); x += 37; }
  x += 12; for (const ch of tm) { cell(x, ch, 37); x += 37; }
}
export function liveBoard(parent, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const steel = mat(0x1b1c1f, { roughness: 0.5, metalness: 0.7 });
  const BW = 5.0, BH = 2.6, y0 = 1.6;
  for (const sd of [-1, 1]) {
    box(0.18, y0 + BH + 0.4, 0.18, steel, { x: sd * (BW / 2 + 0.1), y: (y0 + BH + 0.4) / 2, parent: g });
    box(0.5, 0.1, 0.5, steel, { x: sd * (BW / 2 + 0.1), y: 0.05, parent: g });
    for (let k = 0; k < 4; k++) { const b = box(0.04, 0.55, 0.04, steel, { x: sd * (BW / 2 + 0.1), y: 0.5 + k * 0.4, z: 0.1, parent: g }); b.rotation.z = (k % 2 ? 1 : -1) * 0.5; }
  }
  box(BW + 0.4, 0.16, 0.2, steel, { y: y0 + BH + 0.3, parent: g });
  // lit KOLLAB logo standing on top of the board
  const LW = 3.0, LH = LW / 4;
  box(LW + 0.3, LH + 0.24, 0.12, steel, { y: y0 + BH + 0.38 + (LH + 0.24) / 2, parent: g });
  const logoT = logoCanvas(1024, 256, (gg, w, h, im) => { gg.fillStyle = '#ffffff'; gg.fillRect(0, 0, w, h); if (im) { const lw = w * 0.86, lh = lw * im.height / im.width; gg.drawImage(im, (w - lw) / 2, (h - lh) / 2, lw, lh); } });
  for (const sd of [1, -1]) {
    const lg = mesh(new THREE.PlaneGeometry(LW, LH), new THREE.MeshBasicMaterial({ map: logoT, toneMapped: false }), { y: y0 + BH + 0.38 + (LH + 0.24) / 2, z: sd * 0.065, parent: g, cast: false });
    if (sd < 0) lg.rotation.y = Math.PI;
    lg.userData.keep = true;
  }
  box(BW, BH, 0.16, mat(0x0f0f10, { roughness: 0.6 }), { y: y0 + BH / 2, parent: g });
  const title = textCanvas(512, 96, (gg, w, h) => { gg.fillStyle = '#0f0f10'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#ffffff'; gg.font = '900 62px NanumSquare, Nunito, sans-serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('LIVE NOW', w / 2, h / 2 + 4); });
  mesh(new THREE.PlaneGeometry(2.6, 0.48), new THREE.MeshBasicMaterial({ map: title, toneMapped: false }), { y: y0 + BH - 0.32, z: 0.085, parent: g, cast: false });
  const sampleTag = textCanvas(128, 32, (gg, w, h) => { gg.fillStyle = '#0f0f10'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#9a9a9a'; gg.font = '700 20px NanumSquare, sans-serif'; gg.textAlign = 'right'; gg.textBaseline = 'middle'; gg.fillText('SAMPLE', w - 6, h / 2); });
  const sampleM = new THREE.MeshBasicMaterial({ map: sampleTag, toneMapped: false });
  mesh(new THREE.PlaneGeometry(0.6, 0.15), sampleM, { x: BW / 2 - 0.42, y: y0 + 0.14, z: 0.085, parent: g, cast: false });
  const rows = [];
  for (let i = 0; i < 4; i++) {
    const tex = textCanvas(1100, 96, (gg, w, h) => drawRow(gg, w, h, null));
    const m = mesh(new THREE.PlaneGeometry(BW - 0.3, (BW - 0.3) * 96 / 1100), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), { y: y0 + BH - 0.82 - i * 0.46, z: 0.09, parent: g, cast: false });
    m.userData = { keep: true, boardRow: null };
    rows.push({ mesh: m, tex, cur: null, next: null, t: 0 });
  }
  g.userData.keep = true;
  const key = (r) => (r ? `${r.name}|${r.status}|${r.time}|${r.live}` : '');
  return {
    group: g, rows,
    pickables: rows.map((r) => r.mesh),
    setSample(on) { sampleM.visible = on; },
    setRows(list) {
      rows.forEach((r, i) => { const n = list[i] || null; if (key(n) !== key(r.cur) && key(n) !== key(r.next)) { r.next = n; r.t = 0; r.flipping = true; } });
    },
    update(dt, t) {
      for (const r of rows) {
        if (r.flipping) {
          r.t += dt * 3.2;
          const k = Math.min(1, r.t);
          if (k >= 0.5 && r.cur !== r.next) {
            r.cur = r.next; const c = r.tex.userData.canvas; drawRow(c.getContext('2d'), c.width, c.height, r.cur); r.tex.needsUpdate = true;
            r.mesh.userData.boardRow = r.cur ? r.cur.shop : null;
          }
          r.mesh.scale.y = Math.abs(Math.cos(k * Math.PI)) * 0.92 + 0.08;
          if (k >= 1) { r.flipping = false; r.mesh.scale.y = 1; }
        }
        // blink: redraw only the dot area
        if (r.cur && r.cur.live) {
          const on = Math.sin(t * 5) > -0.2, c = r.tex.userData.canvas, gg = c.getContext('2d');
          if (on !== r.dot) { r.dot = on; gg.fillStyle = '#121212'; gg.fillRect(10, 20, 42, 56); gg.fillStyle = on ? '#ff2b33' : '#3a1b1c'; gg.beginPath(); gg.arc(30, c.height / 2, 13, 0, 7); gg.fill(); r.tex.needsUpdate = true; }
        }
      }
    },
  };
}

// ---------- Small outdoor stage ----------
export function stage(parent, strings, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const wood = mat(0xb98a5e, { roughness: 0.8 }), white = mat(0xffffff, { roughness: 0.6 });
  box(3.6, 0.45, 2.4, wood, { y: 0.225, parent: g });
  for (let i = 0; i < 9; i++) box(0.02, 0.01, 2.4, mat(0x8a6040), { x: -1.6 + i * 0.4, y: 0.455, parent: g, cast: false });
  for (const sd of [-1, 1]) box(0.14, 3.0, 0.14, white, { x: sd * 1.7, y: 1.5, z: -1.1, parent: g });
  box(3.55, 0.16, 0.16, white, { y: 3.0, z: -1.1, parent: g });
  box(3.3, 2.4, 0.05, mat(0xf9dbe4, { roughness: 0.9 }), { y: 1.7, z: -1.15, parent: g });
  for (const sd of [-1, 1]) { box(0.42, 0.7, 0.36, mat(0x161616, { roughness: 0.5 }), { x: sd * 1.4, y: 0.8, z: -0.7, parent: g }); cyl(0.11, 0.11, 0.02, mat(0x444444), { x: sd * 1.4, y: 0.88, z: -0.51, rx: Math.PI / 2, parent: g }, 12); }
  cyl(0.015, 0.015, 1.4, iron(), { y: 1.15, z: 0.2, parent: g }, 6); ball(0.05, iron(), { y: 1.88, z: 0.2, parent: g }, 8);
  g.updateMatrixWorld(true);
  const a = new THREE.Vector3(-1.7, 3.0, -1.0), b = new THREE.Vector3(1.7, 3.0, -1.0);
  g.localToWorld(a); g.localToWorld(b);
  strings.add(a, b, 0.25, 12);
  return g;
}

// ---------- KOLLAB staff (black uniform, red accents, silver buttons, cap with a small red logo) ----------
export function dressStaff(c) {
  const u = c.userData, body = u.body;
  const red = mat(C.red, { roughness: 0.6 }), silver = mat(0xd3d3d3, { metalness: 0.9, roughness: 0.25 });
  const torsoY = u.torso.position.y;
  // red collar and cuffs, silver buttons
  const collar = mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 16), red, { y: torsoY + 0.22, rx: Math.PI / 2, parent: body }); collar.scale.set(1.1, 0.9, 1);
  for (let i = 0; i < 3; i++) ball(0.016, silver, { x: 0.035, y: torsoY + 0.12 - i * 0.1, z: 0.125, parent: body }, 6);
  cyl(0.184, 0.184, 0.03, red, { y: torsoY - 0.14, parent: body }, 24).scale.z = 0.72; // belt stripe
  for (const arm of u.arms) mesh(new THREE.TorusGeometry(0.052, 0.012, 6, 14), red, { y: -0.215, rx: Math.PI / 2, parent: arm });
  // cap: black with red band and a small red logo patch, worn over the staff member's own hair
  const head = u.head, cap = new THREE.Group();
  cap.position.set(0, 0.2, -0.01); cap.rotation.x = -0.12; head.add(cap);
  const capM = mat(0x0f0f10, { roughness: 0.6 });
  mesh(new THREE.CylinderGeometry(0.4, 0.405, 0.24, 28), capM, { y: 0.16, parent: cap });
  mesh(new THREE.CylinderGeometry(0.412, 0.412, 0.06, 28), red, { y: 0.04, parent: cap });
  const brim = cyl(0.24, 0.24, 0.028, capM, { y: 0.015, z: 0.36, rx: 0.12, parent: cap }, 20); brim.scale.z = 0.62;
  const logo = textCanvas(128, 48, (g, w, h) => { g.fillStyle = '#DC1F26'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '900 25px NanumSquare, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KOLLAB', w / 2, h / 2 + 1); });
  mesh(new THREE.PlaneGeometry(0.24, 0.09), new THREE.MeshStandardMaterial({ map: logo, roughness: 0.6 }), { y: 0.15, z: 0.412, parent: cap, cast: false });
  return c;
}
