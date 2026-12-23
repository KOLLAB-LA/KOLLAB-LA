// Hints of the other villages: four small islands floating in the dusk sky beyond the wall.
import * as THREE from 'three';
import { box, cyl, ball, mesh, mat, rng, C } from '../common.js';

const glowMat = new THREE.MeshBasicMaterial({ color: 0xffdf9e });
const glass = () => mat(0x6fb4d8, { emissive: 0xffc98a, emissiveIntensity: 0.28, roughness: 0.2 });
const house = (g, x, z, w, h, d, wall, roof) => {
  box(w, h, d, mat(wall), { x, y: h / 2, z, parent: g });
  if (roof) mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.82, h * 0.55, 4), mat(roof), { x, y: h * 1.27, z, ry: Math.PI / 4, parent: g });
  for (let i = 0; i < 2; i++) box(w * 0.22, h * 0.26, 0.02, glowMat, { x: x + (i - 0.5) * w * 0.45, y: h * 0.5, z: z + d / 2 + 0.01, parent: g });
};
const tree = (g, x, z, s, c) => { cyl(0.04 * s, 0.06 * s, 0.4 * s, mat(C.woodDark), { x, y: 0.2 * s, z, parent: g }, 6); ball(0.3 * s, mat(c), { x, y: 0.58 * s, z, parent: g }, 10); };

function base(seed, top) {
  const g = new THREE.Group(), q = rng(seed);
  const geo = new THREE.ConeGeometry(2, 2.6, 14, 5); geo.rotateX(Math.PI); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 1.25) { const k = 1 + 0.28 * Math.sin(p.getX(i) * 5 + seed) * Math.cos(p.getZ(i) * 4 + y * 3); p.setXYZ(i, p.getX(i) * k, y + (q() - 0.5) * 0.12, p.getZ(i) * k); } }
  geo.computeVertexNormals();
  mesh(geo, mat(0x7b6a86, { roughness: 1, flatShading: true }), { y: -0.95, parent: g }).scale.y = 0.72;
  cyl(2.03, 1.96, 0.16, mat(top), { y: -0.06, parent: g }, 28);
  return g;
}

function hongdae() { // terraces, the star arch and the riverside stage
  const g = base(3, 0x86b06a);
  cyl(1.5, 1.6, 0.3, mat(0xd9c9d6), { z: -0.35, y: 0.15, parent: g }, 24); cyl(1.0, 1.1, 0.35, mat(0xe7d9e2), { z: -0.7, y: 0.45, parent: g }, 24);
  mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 28, Math.PI), mat(C.red, { emissive: C.red, emissiveIntensity: 0.4 }), { y: 0.62, z: -0.5, parent: g });
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, d = i % 2 ? 0.13 : 0.32; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
  mesh(new THREE.ExtrudeGeometry(st, { depth: 0.08, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0xffe08a }), { y: 1.42, z: -0.52, parent: g });
  house(g, -1.25, 0.2, 0.55, 0.85, 0.5, 0xf2a7b8); house(g, 1.2, 0.1, 0.6, 1.05, 0.5, 0xb9a4e6); house(g, -0.75, -0.95, 0.5, 1.5, 0.45, 0x9fd6cf); house(g, 0.85, -0.95, 0.5, 1.35, 0.45, 0xf6cf7f);
  tree(g, -0.6, 0.95, 0.9, 0xffb3cd); tree(g, 0.7, 1.0, 0.8, 0xffb3cd);
  return g;
}
function euljiro() { // the brick viaduct with its little train
  const g = base(8, 0x6f8f66), brick = mat(0xa8584a);
  for (let i = -2; i <= 2; i++) box(0.24, 0.95, 0.4, brick, { x: i * 0.78, y: 0.47, z: -0.55, parent: g });
  for (let i = -2; i < 2; i++) mesh(new THREE.TorusGeometry(0.3, 0.1, 6, 14, Math.PI), brick, { x: i * 0.78 + 0.39, y: 0.72, z: -0.55, parent: g });
  box(3.9, 0.2, 0.5, brick, { y: 1.12, z: -0.55, parent: g });
  const train = new THREE.Group(); train.position.set(0, 1.4, -0.55); g.add(train);
  for (let i = 0; i < 3; i++) { box(0.62, 0.3, 0.32, mat(0xdfe5ec), { x: i * 0.68 - 0.68, parent: train }); box(0.5, 0.1, 0.34, glowMat, { x: i * 0.68 - 0.68, y: 0.03, parent: train }); }
  house(g, -1.1, 0.45, 0.55, 0.7, 0.5, 0x4f8f7a); house(g, -0.35, 0.55, 0.55, 0.6, 0.5, 0xd9604f); house(g, 0.5, 0.45, 0.65, 0.8, 0.55, 0xe0a94a); house(g, 1.25, 0.35, 0.5, 0.62, 0.5, 0x7a4a3a);
  tree(g, 0.05, 1.15, 0.8, 0x6fae4f);
  g.userData.tick = (t) => { train.position.x = Math.sin(t * 0.5) * 0.85; };
  return g;
}
function cheongdam() { // the round glass academy between modern white boxes
  const g = base(12, 0x9dbd86);
  cyl(1.75, 1.75, 0.05, mat(0xe6e6ea), { y: 0.03, parent: g }, 28);
  cyl(0.72, 0.72, 1.05, glass(), { y: 0.55, parent: g }, 28); cyl(0.8, 0.8, 0.1, mat(0xf4f4f6), { y: 1.1, parent: g }, 28); cyl(0.75, 0.75, 0.05, mat(0xf4f4f6), { y: 0.55, parent: g }, 28);
  [[-1.25, -0.35, 1.5], [1.25, -0.35, 1.75], [-0.6, -1.15, 1.95], [0.65, -1.15, 1.6]].forEach(([x, z, h]) => { box(0.6, h, 0.5, glass(), { x, y: h / 2, z, parent: g }); for (let y = 0; y <= h; y += 0.42) box(0.66, 0.06, 0.56, mat(0xf4f4f6), { x, y: Math.min(y + 0.02, h), z, parent: g }); });
  tree(g, -1.1, 0.85, 0.8, 0x6fae4f); tree(g, 1.1, 0.85, 0.8, 0x6fae4f); tree(g, 0, 1.4, 0.7, 0x6fae4f);
  return g;
}
function jeju() { // Hallasan, the lighthouse and tangerine trees
  const g = base(21, 0x7fb566);
  mesh(new THREE.CylinderGeometry(0.28, 1.15, 1.25, 16), mat(0x5f8f62, { flatShading: true }), { x: 0.35, y: 0.62, z: -0.75, parent: g });
  cyl(0.24, 0.24, 0.05, mat(0x4a6f8f), { x: 0.35, y: 1.25, z: -0.75, parent: g }, 16);
  cyl(0.15, 0.22, 1.35, mat(0xffffff), { x: -1.1, y: 0.68, z: 0.1, parent: g }, 16); cyl(0.17, 0.17, 0.22, glowMat, { x: -1.1, y: 1.46, z: 0.1, parent: g }, 12); mesh(new THREE.ConeGeometry(0.22, 0.2, 14), mat(C.red), { x: -1.1, y: 1.67, z: 0.1, parent: g });
  const beam = new THREE.Group(); beam.position.set(-1.1, 1.46, 0.1); g.add(beam);
  const bg = new THREE.ConeGeometry(0.3, 2.2, 16, 1, true); bg.translate(0, -1.1, 0); bg.rotateZ(Math.PI / 2);
  mesh(bg, new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0.22, fog: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), { parent: beam, cast: false, receive: false });
  house(g, 0.2, 0.55, 0.6, 0.45, 0.5, 0xf7efe6, 0xc8643c); house(g, 1.15, 0.45, 0.55, 0.42, 0.5, 0xf7efe6, 0xc8643c);
  [[-0.45, 1.05], [0.75, 1.15], [1.5, -0.2]].forEach(([x, z]) => { tree(g, x, z, 0.75, 0x4f9150); for (let i = 0; i < 6; i++) ball(0.045, mat(0xff9a2e, { emissive: 0xff7a00, emissiveIntensity: 0.3 }), { x: x + Math.cos(i * 1.05) * 0.21, y: 0.44 + (i % 3) * 0.07, z: z + Math.sin(i * 1.05) * 0.21, parent: g }, 6); });
  g.userData.tick = (t) => { beam.rotation.y = t * 0.7; };
  return g;
}

export function createIslands(scene) {
  const list = [hongdae(), euljiro(), cheongdam(), jeju()];
  list.forEach((g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; } }); g.rotation.x = 0.16; scene.add(g); });
  const home = list.map(() => new THREE.Vector3());
  return {
    list,
    // spots: where each island should appear, measured on the gate's own plane [x, y, size]
    place(spots, cam, z = -17) {
      list.forEach((g, i) => {
        const [x, y, s] = spots[i], k = (cam.z - z) / cam.z;
        home[i].set(cam.x + (x - cam.x) * k, cam.y + (y - cam.y) * k, z); g.position.copy(home[i]); g.scale.setScalar(s * k);
      });
    },
    update(t) { list.forEach((g, i) => { g.position.y = home[i].y + Math.sin(t * 0.45 + i * 1.7) * 0.22; g.rotation.y = Math.sin(t * 0.12 + i) * 0.25; if (g.userData.tick) g.userData.tick(t); }); },
  };
}
