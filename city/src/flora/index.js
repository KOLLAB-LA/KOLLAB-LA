// KOLLAB City plant library: real-looking 3D trees and flowers for every village.
//   plant(parent, [{ sp: 'cherry', x, z, y, s, ry }, ...])   (q = a full rotation instead of ry, for climbing plants)
// Trees: cherry (벚나무), zelkova (느티나무), ginkgo (은행나무), pine (소나무), birch (자작나무)
// Flowers: hydrangea, hydrangea_pink, rose, rose_red, rose_white, tulip, peony, lavender, cosmos
// Plants close to the camera are full models; far ones switch to a light version, so phones keep up.
// `?flora=0` shows the earlier plants. The GLB files are made by tools/flora/build.mjs.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { foliage, wind } from './material.js';

export const TREES = ['cherry', 'zelkova', 'ginkgo', 'pine', 'birch'];
export const FLOWERS = ['hydrangea', 'hydrangea_pink', 'rose', 'rose_red', 'rose_white', 'tulip', 'peony', 'lavender', 'cosmos'];
const BASE = '/models/flora/', HEIGHT = { cherry: 5.6, zelkova: 6.4, ginkgo: 7.2, pine: 6.8, birch: 7 };
export const floraOn = () => new URLSearchParams(location.search).get('flora') !== '0';
const phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
// how near (m) and how many plants may be full models at once
const NEAR = phone ? { tree: 15, treeMax: 5, flower: 5, flowerMax: 8 } : { tree: 26, treeMax: 12, flower: 8, flowerMax: 20 };

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), files = {};
const file = (n) => (files[n] ||= gltf.loadAsync(BASE + n + '.glb'));
// packed numbers -> plain metres, with the model's own transform applied
function plain(o) {
  const g = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(o.geometry.attributes)) {
    const n = k === 'color' ? 3 : a.itemSize, out = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) out[i * n + j] = a.getComponent(i, j);
    g.setAttribute(k, new THREE.BufferAttribute(out, n));
  }
  g.setIndex(o.geometry.index.clone()); o.updateWorldMatrix(true, false); return g.applyMatrix4(o.matrixWorld);
}
const kits = {};
const card = (im) => { im.colorSpace = THREE.SRGBColorSpace; im.anisotropy = 4; return im; };
let cards = null;
const flowerCards = () => (cards ||= new THREE.TextureLoader().loadAsync(BASE + 'flower_cards.webp').then(card));

// far-away flower clump: two crossed photos and one from above
function cardGeo(i) {
  const p = [], n = [], u = [], ix = [], C = 6, R = 3, col = (i % 3) * 2, row = i / 3 | 0;
  const quad = (c, pts) => { const b = p.length / 3, e = 0.004; pts.forEach(([x, y, z], k) => { p.push(x, y, z); n.push(x * 0.7, 0.85, z * 0.7); u.push((col + c + [e, 1 - e, 1 - e, e][k]) / C, 1 - (row + [1 - e, 1 - e, e, e][k]) / R); }); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (const [cx, cz] of [[0.5, 0], [0, 0.5]]) quad(0, [[-cx, -0.04, cz], [cx, -0.04, -cz], [cx, 0.96, -cz], [-cx, 0.96, cz]]);
  quad(1, [[-0.5, 0.36, 0.5], [0.5, 0.36, 0.5], [0.5, 0.36, -0.5], [-0.5, 0.36, -0.5]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.normalizeNormals(); return g;
}
let flowerMat = null, cardMat = null;
// kit = { hi: [[geometry, material, castShadow, receiveShadow]...], lo: [...] }
function kit(sp) {
  return (kits[sp] ||= (async () => {
    if (TREES.includes(sp)) {
      const g = await file(sp), out = { tree: true, hi: [], lo: [] }, mats = {};
      g.scene.traverse((o) => {
        if (!o.isMesh) return; const [part, lod] = o.name.split('_');
        const m = (mats[part] ||= (() => { const x = o.material; if (x.map) x.map.anisotropy = 4; x.metalness = 0; if (part === 'leaf') { foliage(x, { sway: 0.09, tall: HEIGHT[sp] }); x.color.setRGB(...({ cherry: [1.22, 1.16, 1.17], zelkova: [0.95, 1.04, 0.72], birch: [1, 1.04, 0.76] }[sp] || [1, 1, 1])); } return x; })());
        out[lod].push([plain(o), m, true, part === 'bark']);
      });
      return out;
    }
    const [g, t] = await Promise.all([file('flowers'), flowerCards()]); let o = null; g.scene.traverse((x) => { if (x.isMesh && x.name === sp) o = x; });
    if (!flowerMat) { flowerMat = foliage(o.material, { sway: 0.035, tall: 0.6, flat: false, size: 1024 }); flowerMat.map.anisotropy = 4; flowerMat.metalness = 0; }
    cardMat ||= foliage(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85 }), { sway: 0.03, tall: 0.6, size: 1024 });
    return { tree: false, hi: [[plain(o), flowerMat, true, true]], lo: [[cardGeo(FLOWERS.indexOf(sp)), cardMat, false, true]] };
  })());
}

// All plants of one scene. A tiny invisible mesh notices each drawn frame and re-sorts near / far twice a second.
class Field {
  constructor(scene) {
    this.sets = []; this.last = 0; const eye = new THREE.Vector3();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    const s = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); s.frustumCulled = false; s.userData.keep = true; s.raycast = () => {};
    s.onBeforeRender = (r, sc, cam) => { const t = performance.now(); wind.value = t / 1000; if (t - this.last < 500) return; this.last = t; eye.setFromMatrixPosition(cam.matrixWorld); setTimeout(() => this.sort(eye), 0); };
    scene.add(s); this.scene = scene;
  }
  add(k, mats) {
    const set = { tree: k.tree, mats, at: mats.map((m) => new THREE.Vector3().setFromMatrixPosition(m)), near: new Set(), hi: [], lo: [], all: k.tree ? NEAR.treeMax : NEAR.flowerMax };
    for (const l of ['hi', 'lo']) for (const [g, m, cast, recv] of k[l]) {
      const im = new THREE.InstancedMesh(g, m, l === 'hi' ? Math.min(set.all, mats.length) : mats.length); im.castShadow = cast; im.receiveShadow = recv; im.userData.keep = true; im.raycast = () => {};
      mats.forEach((x, i) => { if (i < im.count) im.setMatrixAt(i, x); }); im.computeBoundingSphere();
      if (l === 'hi') { im.visible = false; im.frustumCulled = false; }
      this.scene.add(im); set[l].push(im);
    }
    this.sets.push(set); this.last = 0;
  }
  sort(eye) {
    // nearest plants of all kinds share the budget; 12% slack stops flicker at the border
    for (const tree of [true, false]) {
      const lim = tree ? NEAR.tree : NEAR.flower, list = [];
      this.sets.forEach((s) => { if (s.tree === tree) s.at.forEach((p, i) => { const d = p.distanceTo(eye) * (s.near.has(i) ? 0.88 : 1); if (d < lim) list.push([d, s, i]); }); });
      list.sort((a, b) => a[0] - b[0]); list.length = Math.min(list.length, tree ? NEAR.treeMax : NEAR.flowerMax);
      for (const s of this.sets) {
        if (s.tree !== tree) continue; const now = new Set(list.filter((l) => l[1] === s).map((l) => l[2]));
        if (now.size === s.near.size && [...now].every((i) => s.near.has(i))) continue; s.near = now;
        const put = (ims, ids) => { for (const im of ims) { ids.forEach((id, j) => im.setMatrixAt(j, s.mats[id])); im.count = ids.length; im.visible = ids.length > 0; im.instanceMatrix.needsUpdate = true; } };
        put(s.hi, [...now]); put(s.lo, s.mats.map((_, i) => i).filter((i) => !now.has(i)));
      }
    }
  }
}
const fields = new WeakMap(); let queue = null;
// Resolves when the plants stand; rejects if the models cannot be loaded (callers then use the simple plants).
export function plant(parent, items) {
  if (!items.length) return Promise.resolve();
  if (!queue) { const q = (queue = { list: [] }); q.done = new Promise((ok, no) => setTimeout(() => { queue = null; settle(q.list).then(ok, no); }, 0)); }
  queue.list.push([parent, items]); return queue.done;
}
async function settle(list) {
  const need = [...new Set(list.flatMap(([, it]) => it.map((i) => i.sp)))], got = Object.fromEntries(await Promise.all(need.map(async (s) => [s, await kit(s)])));
  const byScene = new Map(), up = new THREE.Vector3(0, 1, 0);
  for (const [parent, items] of list) {
    let top = parent; while (top.parent) top = top.parent; parent.updateWorldMatrix(true, false);
    const m = byScene.get(top) || {}; byScene.set(top, m);
    for (const { sp, x, z, y = 0, s = 1, ry = 0, q = null } of items) (m[sp] ||= []).push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q || new THREE.Quaternion().setFromAxisAngle(up, ry), new THREE.Vector3(s, s, s)).premultiply(parent.matrixWorld));
  }
  for (const [scene, m] of byScene) { if (!fields.has(scene)) fields.set(scene, new Field(scene)); const f = fields.get(scene); for (const [sp, mats] of Object.entries(m)) f.add(got[sp], mats); }
}
