// Realistic-ish planter beds made by us (no downloaded models): travertine planter,
// boxwood made of leaf cards, hydrangea heads made of hundreds of small florets, tulips.
// Everything is instanced, so a whole bed is only a handful of draw calls.
import * as THREE from 'three';
import { rng } from '../common.js';
import { plant, floraOn } from '../flora/index.js';

const loader = new THREE.TextureLoader();
const tx = {};
function t(name) {
  if (!tx[name]) { tx[name] = loader.load('/tex/' + name); tx[name].colorSpace = THREE.SRGBColorSpace; tx[name].anisotropy = 4; }
  return tx[name];
}
let mats = null;
function materials() {
  if (mats) return mats;
  const stoneMap = loader.load('/tex/stone_c.jpg'); stoneMap.colorSpace = THREE.SRGBColorSpace; stoneMap.wrapS = stoneMap.wrapT = THREE.RepeatWrapping; stoneMap.repeat.set(0.8, 0.8);
  mats = {
    floret: new THREE.MeshStandardMaterial({ map: t('floret.png'), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }),
    leaf: new THREE.MeshStandardMaterial({ map: t('leaf.png'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 }),
    leaves: new THREE.MeshStandardMaterial({ map: t('leaves.png'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }),
    stem: new THREE.MeshStandardMaterial({ color: 0x5f8f45, roughness: 0.8 }),
    tulip: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, side: THREE.DoubleSide }),
    stone: new THREE.MeshStandardMaterial({ color: 0xffffff, map: stoneMap, roughness: 0.6 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 1 }),
  };
  return mats;
}
const HYDRANGEA = [0x9db8f0, 0xb9a3e8, 0xf2b6cf, 0xffffff, 0xc7d6f7];
const TULIP = [0xf48fb1, 0xffd54f, 0xffffff, 0xf06292, 0xffb3c6];

const tulipGeo = (() => {
  const pts = [[0, 0], [0.03, 0.005], [0.045, 0.03], [0.048, 0.06], [0.04, 0.085], [0.034, 0.09]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 7);
})();

// One bed: w (x) by d (z), planter top at height h. Returns a Group.
export function gardenBed(w, d, { h = 0.5, seed = 1, hydrangeas = 4, tulips = 20 } = {}) {
  const m = materials(), r = rng(seed), g = new THREE.Group();
  // planter: walls, rim, soil
  const wall = 0.08;
  const box = (bw, bh, bd, mat, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); };
  box(w, h, wall, m.stone, 0, h / 2, d / 2 - wall / 2); box(w, h, wall, m.stone, 0, h / 2, -d / 2 + wall / 2);
  box(wall, h, d, m.stone, w / 2 - wall / 2, h / 2, 0); box(wall, h, d, m.stone, -w / 2 + wall / 2, h / 2, 0);
  box(w + 0.06, 0.05, d + 0.06, m.stone, 0, h + 0.005, 0); // rim (hidden middle is covered by soil)
  box(w - 2 * wall, 0.02, d - 2 * wall, m.soil, 0, h + 0.03, 0);
  const top = h + 0.04, iw = w - 2 * wall - 0.04, id = d - 2 * wall - 0.04;
  const rand = (a, b) => a + r() * (b - a);
  const o = new THREE.Object3D(), c = new THREE.Color();

  // boxwood: crossed leaf cards filling the bed
  const nBox = Math.round(iw * id * 90);
  const bw = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.22), m.leaves, nBox);
  for (let i = 0; i < nBox; i++) {
    o.position.set(rand(-iw / 2, iw / 2), top + rand(0.05, 0.16), rand(-id / 2, id / 2));
    o.rotation.set(rand(-0.6, 0.6), rand(0, Math.PI), rand(-0.4, 0.4)); o.scale.setScalar(rand(0.8, 1.2)); o.updateMatrix();
    bw.setMatrixAt(i, o.matrix); bw.setColorAt(i, c.setHSL(0.27, 0.35, rand(0.62, 0.9)));
  }
  bw.castShadow = true; g.add(bw);

  if (floraOn()) { // clumps from the plant library
    const list = [], n = Math.max(2, Math.round(iw / 0.42));
    for (let i = 0; i < n; i++) list.push({ sp: ['hydrangea', 'tulip', 'rose', 'hydrangea_pink'][(i + seed) % 4], x: ((i + 0.5) / n - 0.5) * (iw - 0.1), y: top - 0.02, z: rand(-0.05, 0.05), s: rand(0.52, 0.62), ry: rand(0, 6.28) });
    plant(g, list).catch((e) => console.warn('Planter flowers skipped', e));
    g.traverse((x) => { x.userData.keep = true; }); g.userData.keep = true; return g;
  }

  // hydrangea heads: ~110 florets on a dome, with a few big leaves under each
  const heads = [];
  for (let i = 0; i < hydrangeas; i++) heads.push([(-iw / 2 + 0.12) + (i + 0.5) / hydrangeas * (iw - 0.24) + rand(-0.05, 0.05), top + rand(0.24, 0.32), rand(-id / 4, id / 4), HYDRANGEA[(seed + i) % HYDRANGEA.length], rand(0.13, 0.16)]);
  const per = 120;
  const fl = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.06, 0.06), m.floret, heads.length * per);
  const lv = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.06), m.leaf, heads.length * 6);
  let k = 0, kl = 0;
  const up = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3(), q = new THREE.Quaternion();
  for (const [hx, hy, hz, col, rad] of heads) {
    for (let j = 0; j < per; j++) {
      // points on the upper part of a sphere (golden spiral)
      const y = 1 - (j / (per - 1)) * 1.25, rr = Math.sqrt(Math.max(0, 1 - y * y)), th = j * 2.39996;
      n.set(Math.cos(th) * rr, y, Math.sin(th) * rr).normalize();
      o.position.set(hx + n.x * rad, hy + n.y * rad * 0.85, hz + n.z * rad);
      q.setFromUnitVectors(up, n); o.quaternion.copy(q); o.rotateZ(rand(0, 6.28)); o.scale.setScalar(rand(0.85, 1.25)); o.updateMatrix();
      fl.setMatrixAt(k, o.matrix);
      c.set(col).offsetHSL(rand(-0.02, 0.02), 0, rand(-0.08, 0.06)); fl.setColorAt(k, c); k++;
    }
    for (let j = 0; j < 6; j++) {
      const a = j / 6 * 6.28 + rand(-0.3, 0.3);
      o.position.set(hx + Math.cos(a) * rad * 0.9, hy - rad * 0.55, hz + Math.sin(a) * rad * 0.9);
      o.rotation.set(0, -a, 0); o.rotateX(-0.9); o.rotateZ(rand(-0.3, 0.3)); o.scale.setScalar(1); o.updateMatrix();
      lv.setMatrixAt(kl, o.matrix); lv.setColorAt(kl, c.setHSL(0.28, 0.4, rand(0.75, 0.95))); kl++;
    }
  }
  fl.castShadow = true; g.add(fl, lv);

  // tulips in the gaps along the front edge
  const cups = new THREE.InstancedMesh(tulipGeo, m.tulip, tulips);
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.008, 1, 5), m.stem, tulips);
  const tl = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.04), m.leaf, tulips * 2);
  for (let i = 0; i < tulips; i++) {
    const x = rand(-iw / 2 + 0.04, iw / 2 - 0.04), z = rand(id / 2 - 0.12, id / 2 - 0.02) * (i % 3 === 0 ? -1 : 1), sh = rand(0.28, 0.38);
    o.rotation.set(rand(-0.08, 0.08), 0, rand(-0.08, 0.08)); o.scale.set(1, sh, 1); o.position.set(x, top + sh / 2, z); o.updateMatrix(); stems.setMatrixAt(i, o.matrix);
    o.scale.setScalar(rand(0.9, 1.15)); o.position.set(x, top + sh - 0.01, z); o.rotation.set(rand(-0.1, 0.1), rand(0, 6), rand(-0.1, 0.1)); o.updateMatrix();
    cups.setMatrixAt(i, o.matrix); cups.setColorAt(i, c.set(TULIP[(i + seed) % TULIP.length]));
    for (let j = 0; j < 2; j++) {
      const a = rand(0, 6.28);
      o.position.set(x + Math.cos(a) * 0.05, top + 0.08, z + Math.sin(a) * 0.05); o.rotation.set(0, -a, 0); o.rotateZ(1.1); o.scale.setScalar(1); o.updateMatrix();
      tl.setMatrixAt(i * 2 + j, o.matrix); tl.setColorAt(i * 2 + j, c.setHSL(0.28, 0.35, 0.8));
    }
  }
  g.add(cups, stems, tl);
  g.traverse((x) => { x.userData.keep = true; });
  g.userData.keep = true;
  return g;
}
