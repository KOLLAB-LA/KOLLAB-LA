// Browser side of tools/flora/build.mjs: grows the plants, takes their pictures and hands GLB files back.
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { cherrySpray, flowerSheet, shoot } from './cards.js';
import { TREES, growTree } from './trees.js';
import { FLOWERS, HEADS, buildFlower, buildHead } from './flowers.js';
import { foliage } from '/src/flora/material.js';

const lib = '/tools/flora/.src/'; // EZ-Tree's pictures, copied there by build.mjs
const img = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; };
const draw = (im, w, h = w, tint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); if (tint) { g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0, w, h); } return c; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const cache = {};
const treeMats = async (name) => {
  const T = TREES[name];
  const leaf = T.leaf === 'cherry' ? (cache.spray ||= cherrySpray(1024)) : await img(`${lib}leaves/${T.leaf}_color.png`);
  const bark = new THREE.MeshStandardMaterial({ name: 'bark', map: tex(draw(await img(`${lib}bark/${T.bark}_color_1k.jpg`), 512, 512, hex(T.barkTint))), normalMap: tex(draw(await img(`${lib}bark/${T.bark}_normal_1k.jpg`), 512), false), vertexColors: true, roughness: 0.95, metalness: 0 });
  const lm = new THREE.MeshStandardMaterial({ name: 'leaf', map: tex(draw(leaf, 1024, 1024, hex(T.leafTint))), vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, metalness: 0 });
  return { bark, leaf: foliage(lm, { tall: T.height }) };
};
const glb = (o) => new GLTFExporter().parseAsync(o, { binary: true });
const b64 = (buf) => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); };
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };

const plants = {}; // name -> Group (full version) for the pictures
async function tree(name, seed) {
  const m = await treeMats(name), t = growTree(name, seed), root = new THREE.Group(); root.name = name;
  const tris = (g) => g.index.count / 3;
  for (const l of ['hi', 'lo']) for (const p of ['bark', 'leaf']) root.add(mesh(t[l][p], m[p], `${p}_${l}`));
  root.children.forEach((o) => { if (o.material === m.leaf) o.receiveShadow = false; }); // shade is painted in
  plants[name + (seed || '')] = new THREE.Group().add(root.children[0].clone(), root.children[1].clone());
  plants[name + '_lo'] = new THREE.Group().add(root.children[2].clone(), root.children[3].clone());
  return { info: { hi: [tris(t.hi.bark), tris(t.hi.leaf)], lo: [tris(t.lo.bark), tris(t.lo.leaf)] }, root };
}
let sheet = null;
function flowers() {
  sheet ||= flowerSheet();
  const m = new THREE.MeshStandardMaterial({ name: 'flower', map: tex(sheet), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.62, metalness: 0 });
  const root = new THREE.Group(), info = {}; root.name = 'flowers';
  for (const f of FLOWERS) { const g = buildFlower(f), o = mesh(g, m, f[0]); root.add(o); info[f[0]] = g.index.count / 3; plants[f[0]] = new THREE.Group().add(o.clone()); }
  return { root, info };
}
// Pictures of every clump for the far-away version: a side view and a view from above, 4 columns x 5 rows of 256 px
function flowerCards() {
  const N = 256, c = document.createElement('canvas'); c.width = N * 6; c.height = N * 3; const g = c.getContext('2d');
  FLOWERS.forEach(([n], i) => {
    const o = plants[n].clone(); o.traverse((x) => { if (x.isMesh) { x.material = x.material.clone(); x.material.roughness = 1; } });
    const x = (i % 3) * 2, y = i / 3 | 0;
    g.drawImage(shoot(o.clone(), { w: 1, h: 1, cy: 0.46, pxW: N * 2, pxH: N * 2, dir: [0, 0.22, 1], amb: 2.2, key: 1.6, lit: [2, 5, 4] }), x * N, y * N, N, N);
    g.drawImage(shoot(o.clone(), { w: 1, h: 1, pxW: N * 2, pxH: N * 2, top: true, amb: 2.2, key: 1.6, lit: [1, 5, 1] }), (x + 1) * N, y * N, N, N);
  });
  return c;
}
// Small single blooms, 4 x 2 cells of 256 px
function headSheet() {
  const N = 256, c = document.createElement('canvas'); c.width = N * 4; c.height = N * 2; const g = c.getContext('2d'), m = new THREE.MeshStandardMaterial({ map: tex(sheet), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1 });
  HEADS.forEach((n, i) => { const o = new THREE.Mesh(buildHead(n), m); o.castShadow = o.receiveShadow = true; const up = n === 'sprig'; g.drawImage(shoot(new THREE.Group().add(o), { w: { sprig: 0.2, red: 0.232, peach: 0.232 }[n] || 0.19, h: { sprig: 0.2, red: 0.232, peach: 0.232 }[n] || 0.19, cy: up ? 0.09 : 0, pxW: N * 2, pxH: N * 2, dir: up ? [0, 0.3, 1] : [0, 0, 1], amb: 2.3, key: 1.5, lit: [1.5, 3, 5] }), (i % 4) * N, (i / 4 | 0) * N, N, N); });
  return c;
}
// ---------- studio pictures ----------
let S = null;
window.studio = (names, { w = 1200, h = 900, dist = 9, ty = 2.6, ey = 2.4, gap = 0, fov = 34, ry = 0.4, bg = 0xdfe9f2 } = {}) => {
  if (!S) { const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.95; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; const env = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; S = { r, env }; }
  const { r, env } = S; r.setSize(w, h); const s = new THREE.Scene(); s.background = new THREE.Color(bg); s.environment = env; s.environmentIntensity = 0.5;
  s.add(new THREE.HemisphereLight(0xe3f1ff, 0xb7d3a4, 0.95)); const sun = new THREE.DirectionalLight(0xfff3e0, 3); sun.position.set(6, 11, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const q = Math.max(6, gap * names.length * 0.6 + 2); Object.assign(sun.shadow.camera, { left: -q, right: q, top: q, bottom: -q }); sun.shadow.normalBias = 0.02; s.add(sun);
  const gd = new THREE.Mesh(new THREE.CircleGeometry(80, 40), new THREE.MeshStandardMaterial({ color: 0xcfd6cd, roughness: 1 })); gd.rotation.x = -Math.PI / 2; gd.receiveShadow = true; s.add(gd); s.fog = new THREE.Fog(bg, dist * 1.5, dist * 5);
  names.forEach((n, i) => { const o = plants[n].clone(); o.position.x = (i - (names.length - 1) / 2) * gap; o.rotation.y = ry; s.add(o); });
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.05, 300); cam.position.set(0, ey, dist); cam.lookAt(0, ty, 0); r.render(s, cam); return r.domElement.toDataURL('image/jpeg', 0.92);
};
window.api = {
  trees: Object.keys(TREES), spray: () => (cache.spray ||= cherrySpray(1024)).toDataURL(), sheet: () => (sheet ||= flowerSheet()).toDataURL(),
  tree: async (n, seed) => { const t = await tree(n, seed); window.last = t.root; return t.info; }, flowers: () => { const f = flowers(); window.last = f.root; return f.info; },
  heads: () => headSheet().toDataURL(), cards: () => flowerCards().toDataURL(), glb: async () => b64(await glb(window.last)),
};
window.ready = 1;
