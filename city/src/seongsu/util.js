// Helpers for the Seongsu village: shared textures, flower instancing and static mesh batching.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTex, rng, roundRect } from '../common.js';

export const FLOWER_COLS = [0xf7a8c0, 0xffc8d8, 0xf27fa1, 0xffffff, 0xf9e07a, 0xc9a7ec, 0x9db8f0, 0xff9e7a, 0xe86a92];

// Soft plaster: near-white so the material colour gives the pastel.
let plaster = null;
export function plasterTex() {
  if (plaster) return plaster;
  const r = rng(21);
  plaster = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(150,130,130,${0.015 + r() * 0.03})`; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 18, 0, 7); g.fill(); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.035})`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
  }, { repeat: [1, 1] });
  return plaster;
}

// Warm shop interior seen through the glass: shelves, products, pendant lights.
const interiors = [];
export function interiorTex(variant = 0) {
  if (interiors[variant]) return interiors[variant];
  const r = rng(40 + variant);
  const walls = ['#fbe9e4', '#f6efe6', '#f3e8f6'];
  interiors[variant] = canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, walls[variant % 3]); gr.addColorStop(1, '#e9d4cc');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // arched niches with shelves
    for (let k = 0; k < 4; k++) {
      const x = 22 + k * 124;
      g.fillStyle = 'rgba(255,240,225,0.95)'; roundRect(g, x, 40, 96, 170, 44); g.fill();
      for (let s = 0; s < 3; s++) {
        const y = 92 + s * 42; g.fillStyle = '#d9b99a'; g.fillRect(x + 8, y, 80, 5);
        for (let p = 0; p < 5; p++) {
          const c = ['#f39fb0', '#ffffff', '#f3cf63', '#c9a7ec', '#9fd3c7', '#DC1F26'][r() * 6 | 0];
          g.fillStyle = c; roundRect(g, x + 12 + p * 15, y - 14 - r() * 8, 9, 22, 3); g.fill();
        }
      }
    }
    // counter and pendant glow
    g.fillStyle = '#f7f1ec'; g.fillRect(150, 205, 210, 51);
    for (let k = 0; k < 3; k++) {
      const x = 130 + k * 125; const rg = g.createRadialGradient(x, 28, 2, x, 28, 70);
      rg.addColorStop(0, 'rgba(255,236,190,0.95)'); rg.addColorStop(1, 'rgba(255,236,190,0)');
      g.fillStyle = rg; g.fillRect(x - 70, 0, 140, 110);
    }
  });
  return interiors[variant];
}

// Instanced flowers: little blooms on short stems, scattered in rectangles or along lines.
export class FlowerField {
  constructor(max = 6000) {
    this.max = max; this.items = [];
  }
  addRect(cx, cz, w, d, y, density = 9, seed = 1, palette = FLOWER_COLS, ry = 0) {
    const r = rng(seed), n = Math.round(w * d * density), cs = Math.cos(ry), sn = Math.sin(ry);
    for (let i = 0; i < n; i++) {
      const lx = (r() - 0.5) * w, lz = (r() - 0.5) * d;
      this.items.push([cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs, palette[r() * palette.length | 0], 0.7 + r() * 0.6, r()]);
    }
  }
  addDisc(cx, cz, rad, y, density, seed, palette = FLOWER_COLS) {
    const r = rng(seed), n = Math.round(Math.PI * rad * rad * density);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad;
      this.items.push([cx + Math.cos(a) * d, y, cz + Math.sin(a) * d, palette[r() * palette.length | 0], 0.7 + r() * 0.6, r()]);
    }
  }
  addPoint(x, y, z, col, s = 1) { this.items.push([x, y, z, col, s, 0.5]); }
  build(parent) {
    if (new URLSearchParams(location.search).get('real') !== '0') return this.buildReal(parent);
    return this.buildSimple(parent);
  }
  // Photo-painted petals (Quaternius MegaKit flower atlas, CC0) on flat flower heads, same count as before.
  buildReal(parent) {
    const items = this.items.slice(0, this.max);
    const tex = new THREE.TextureLoader().load('/models/megakit/Flowers.png');
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    // atlas regions [u0, v0, u1, v1] (v from the bottom): peach, purple, pink, red, yellow
    const R = { peach: [0.01, 0.56, 0.45, 1.0], purple: [0.55, 0.56, 0.96, 0.99], pink: [0.34, 0.33, 0.68, 0.66], red: [0.0, 0.0, 0.43, 0.43], yellow: [0.63, 0.0, 0.98, 0.41] };
    const pick = (hex) => {
      const c = new THREE.Color(hex), hsl = {}; c.getHSL(hsl);
      if (hsl.l > 0.86 || hsl.s < 0.2) return 'peach';
      const h = hsl.h * 360;
      if (h >= 35 && h < 75) return 'yellow';
      if (h >= 190 && h < 300) return 'purple';
      if ((h < 12 || h >= 345) && hsl.l < 0.62) return 'red';
      if (h >= 12 && h < 35) return 'peach';
      return 'pink';
    };
    const groups = {};
    items.forEach((it) => { const k = pick(it[3]); (groups[k] = groups[k] || []).push(it); });
    const leaf = new THREE.ConeGeometry(0.06, 0.16, 5); leaf.translate(0, 0.08, 0);
    const lm = new THREE.MeshStandardMaterial({ roughness: 0.8, color: 0x5d9a4e });
    const leaves = new THREE.InstancedMesh(leaf, lm, items.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler(), col = new THREE.Color();
    let li = 0, first = null;
    for (const [k, list] of Object.entries(groups)) {
      const [u0, v0, u1, v1] = R[k];
      const geo = new THREE.PlaneGeometry(0.2, 0.2);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
      geo.rotateX(-Math.PI / 2 + 0.45); // face up, tipped a little toward the viewer
      const mm = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.65 });
      const heads = new THREE.InstancedMesh(geo, mm, list.length);
      list.forEach(([x, y, z, c, sc, kk], i) => {
        e.set((kk - 0.5) * 0.5, kk * 6.28, 0); q.setFromEuler(e);
        s.setScalar(sc * (0.85 + kk * 0.3)); p.set(x, y + 0.17 * sc, z); m.compose(p, q, s); heads.setMatrixAt(i, m);
        col.setScalar(0.92 + kk * 0.16); heads.setColorAt(i, col);
        e.set(0, kk * 6.28, 0); q.setFromEuler(e); s.set(sc * 1.3, sc, sc * 1.3); p.set(x, y, z); m.compose(p, q, s); leaves.setMatrixAt(li++, m);
      });
      heads.castShadow = false; heads.receiveShadow = true;
      parent.add(heads); first = first || heads;
    }
    leaves.count = li; leaves.receiveShadow = true; parent.add(leaves);
    return first || leaves;
  }
  buildSimple(parent) {
    const items = this.items.slice(0, this.max);
    const bloom = new THREE.IcosahedronGeometry(0.075, 0);
    const leaf = new THREE.ConeGeometry(0.06, 0.16, 5); leaf.translate(0, 0.08, 0);
    const bm = new THREE.MeshStandardMaterial({ roughness: 0.6, color: 0xffffff });
    const lm = new THREE.MeshStandardMaterial({ roughness: 0.8, color: 0x5d9a4e });
    const blooms = new THREE.InstancedMesh(bloom, bm, items.length);
    const leaves = new THREE.InstancedMesh(leaf, lm, items.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color(), e = new THREE.Euler();
    items.forEach(([x, y, z, c, sc, k], i) => {
      e.set(0, k * 6.28, 0); q.setFromEuler(e);
      s.setScalar(sc); p.set(x, y + 0.14 * sc, z); m.compose(p, q, s); blooms.setMatrixAt(i, m);
      col.setHex(c); col.offsetHSL(0, 0, (k - 0.5) * 0.08); blooms.setColorAt(i, col);
      s.set(sc * 1.3, sc, sc * 1.3); p.set(x, y, z); m.compose(p, q, s); leaves.setMatrixAt(i, m);
    });
    blooms.castShadow = false; blooms.receiveShadow = true; leaves.receiveShadow = true;
    parent.add(blooms, leaves);
    return blooms;
  }
}

// Merge every plain mesh under root into one mesh per material (far fewer draw calls on phones).
export function batchStatic(root) {
  root.updateMatrixWorld(true);
  const groups = new Map(), drop = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep || !o.visible) return;
    let p = o.parent, keep = false;
    while (p && p !== root) { if (p.userData.keep) { keep = true; break; } p = p.parent; }
    if (keep) return;
    const key = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.morphAttributes = {};
    g.applyMatrix4(o.matrixWorld);
    if (!groups.has(key)) groups.set(key, { material: o.material, cast: o.castShadow, receive: o.receiveShadow, geos: [] });
    groups.get(key).geos.push(g);
    drop.push(o);
  });
  drop.forEach((o) => o.parent.remove(o));
  const out = new THREE.Group(); out.name = 'batched';
  for (const { material, cast, receive, geos } of groups.values()) {
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    const m = new THREE.Mesh(merged, material); m.castShadow = cast; m.receiveShadow = receive;
    out.add(m);
  }
  root.add(out);
  return out;
}

// Text on a canvas (never parsed as HTML).
export function textCanvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData.canvas = c;
  return t;
}

export function fitFont(g, text, max, weight = 800, size = 60, family = 'NanumSquare, Nunito, sans-serif') {
  g.font = `${weight} ${size}px ${family}`;
  while (g.measureText(text).width > max && size > 10) { size -= 2; g.font = `${weight} ${size}px ${family}`; }
  return size;
}
