// Stylized Nature MegaKit (Standard, free) by Quaternius — CC0, see public/models/megakit/LICENSE-CC0.txt
// Loads a few models once and places them as instanced meshes (one draw call per model part).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const BASE = '/models/megakit/';
const NAMES = ['CommonTree_1', 'CommonTree_3', 'CommonTree_4', 'Bush_Common_Flowers', 'Flower_3_Group', 'Flower_4_Group', 'Grass_Common_Short', 'Plant_1'];
let kitPromise = null;

export function megakitEnabled() {
  return new URLSearchParams(location.search).get('mk') !== '0';
}

// name -> [{ geometry, material }] with node transforms baked in
export function loadKit() {
  if (kitPromise) return kitPromise;
  const loader = new GLTFLoader();
  kitPromise = Promise.all(NAMES.map((n) => loader.loadAsync(BASE + n + '.gltf').then((g) => {
    g.scene.updateMatrixWorld(true);
    const parts = [];
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
      const m = o.material;
      if (m.map) { m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 4; }
      m.roughness = 0.9; m.metalness = 0;
      // brighter, pastel foliage to match the Seongsu look
      if (/Leaves|Grass/.test(m.name)) m.color.setRGB(1.3, 1.35, 1.15);
      parts.push({ geometry: geo, material: m });
    });
    return [n, parts];
  }))).then((list) => Object.fromEntries(list));
  return kitPromise;
}

let cherryTex = null;
function cherryLeaves(src) {
  const m = src.clone();
  if (!cherryTex) { cherryTex = new THREE.TextureLoader().load(BASE + 'Leaves_Cherry_C.png'); cherryTex.colorSpace = THREE.SRGBColorSpace; cherryTex.flipY = false; cherryTex.anisotropy = 4; }
  m.map = cherryTex; m.color.setRGB(1.08, 1.05, 1.06); return m;
}

// items: [x, y, z, scale, rotY, tint?]
export function place(parent, kit, name, items, { cherry = false, shadow = true } = {}) {
  if (!items.length || !kit[name]) return [];
  const out = [];
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (const part of kit[name]) {
    let material = part.material;
    if (cherry && /Leaves/.test(material.name)) material = cherryLeaves(material);
    const im = new THREE.InstancedMesh(part.geometry, material, items.length);
    items.forEach(([x, y, z, sc, ry, wide = 1], i) => {
      q.setFromAxisAngle(up, ry); p.set(x, y, z); s.set(sc * wide, sc, sc * wide);
      mtx.compose(p, q, s); im.setMatrixAt(i, mtx);
    });
    im.castShadow = shadow; im.receiveShadow = true;
    im.computeBoundingSphere();
    parent.add(im); out.push(im);
  }
  return out;
}
