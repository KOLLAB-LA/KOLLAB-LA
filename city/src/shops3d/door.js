// Double shop doors that really open. set(0) = closed, set(1) = wide open.
import * as THREE from 'three';
import { mesh, box } from '../common.js';

const glassM = new THREE.MeshPhysicalMaterial({ color: 0xf2fbff, roughness: 0.03, transparent: true, opacity: 0.22, clearcoat: 1, envMapIntensity: 2, depthWrite: false, side: THREE.DoubleSide });

// Stands on y = 0, centred on x = 0, front towards +z. `out` opens the leaves towards the street.
export function doorPair({ w = 1.6, h = 2.5, color = 0xffffff, style = 'cosrx', out = false }) {
  const group = new THREE.Group(); group.userData.keep = true;
  const fm = new THREE.MeshStandardMaterial({ color, roughness: 0.4 }), handle = new THREE.MeshStandardMaterial({ color: style === 'cosrx' ? 0xffffff : 0xd9b36a, metalness: 0.9, roughness: 0.25 });
  const lw = w / 2, t = style === 'cosrx' ? 0.07 : 0.11, leaves = [];
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.position.x = s * lw; group.add(hinge); leaves.push([hinge, s]);
    const leaf = new THREE.Group(); leaf.position.x = -s * lw / 2; hinge.add(leaf);
    const W = lw - 0.015;
    for (const k of [-1, 1]) box(t, h, 0.06, fm, { x: k * (W / 2 - t / 2), y: h / 2, parent: leaf });
    box(W, t * 1.1, 0.06, fm, { y: h - t / 2, parent: leaf });
    const kick = style === 'cosrx' ? 0.14 : 0.62; box(W, kick, 0.06, fm, { y: kick / 2, parent: leaf });
    if (style !== 'cosrx') box(W - t * 3, kick - 0.2, 0.075, fm, { y: kick / 2, parent: leaf });
    const g = mesh(new THREE.PlaneGeometry(W - t * 2, h - kick - t), glassM, { y: kick + (h - kick - t) / 2, cast: false, receive: false, parent: leaf }); g.renderOrder = 3;
    for (const f of [-1, 1]) box(0.03, 0.5, 0.05, handle, { x: -s * (W / 2 - t / 2 - 0.01), y: 1.12, z: f * 0.055, parent: leaf });
  }
  let k = -1;
  const set = (v) => { if (v === k) return; k = v; leaves.forEach(([g, s]) => (g.rotation.y = s * (out ? 1 : -1) * v * 1.75)); };
  set(0);
  return { group, set, get k() { return k; } };
}
