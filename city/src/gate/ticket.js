// The phone version of the Secret Gate: one big boarding pass with the round red door cut into it, like the pass in the sign-up form
// of the landing page. White front, black header with the KOLLAB logo, a tear line with two notches, and a red card behind it.
import * as THREE from 'three';
import { C, mat, mesh, box } from '../common.js';

const W = 7.5, H = 8.7, R = 0.42, NOTCH = 0.34; // size, corner, notch
export const TICKET = { tear: 5.02, clock: 6.0, header: 6.98, lift: 0.14 };

function outline(hole, y, tearNotch = true) {
  const s = new THREE.Shape(), x = W / 2, t = TICKET.tear;
  s.moveTo(-x + R, 0); s.lineTo(x - R, 0); s.absarc(x - R, R, R, -Math.PI / 2, 0, false);
  if (tearNotch) { s.lineTo(x, t - NOTCH); s.absarc(x, t, NOTCH, -Math.PI / 2, Math.PI / 2, true); }
  s.lineTo(x, H - R); s.absarc(x - R, H - R, R, 0, Math.PI / 2, false);
  s.lineTo(-x + R, H); s.absarc(-x + R, H - R, R, Math.PI / 2, Math.PI, false);
  if (tearNotch) { s.lineTo(-x, t + NOTCH); s.absarc(-x, t, NOTCH, Math.PI / 2, -Math.PI / 2, true); }
  s.lineTo(-x, R); s.absarc(-x + R, R, R, Math.PI, Math.PI * 1.5, false);
  const p = new THREE.Path(); p.absarc(hole.x, y, hole.r, 0, Math.PI * 2, true); s.holes.push(p);
  return s;
}
// door = { x, y, r }: the middle of the round door and the radius of its opening
export function createTicket(scene, door) {
  const g = new THREE.Group(); scene.add(g);
  const card = (shape, depth, material, at) => mesh(new THREE.ExtrudeGeometry(shape, { depth, curveSegments: 40, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelOffset: -0.05, bevelSegments: 4 }), material, { ...at, parent: g });
  const lift = TICKET.lift, white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.07, roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  card(outline({ x: door.x - 0.16, r: door.r + 0.2 }, door.y), 0.26, mat(C.red, { roughness: 0.4 }), { x: 0.16, z: -0.62 }); // red card, a little to the right and lower
  const face = card(outline(door, door.y - lift), 0.2, white, { y: lift, z: -0.27 });

  const x = W / 2 - 0.02, y0 = TICKET.header, y1 = H - 0.02, k = R - 0.02, s = new THREE.Shape(); // black header
  s.moveTo(-x, y0); s.lineTo(x, y0); s.lineTo(x, y1 - k); s.absarc(x - k, y1 - k, k, 0, Math.PI / 2, false); s.lineTo(-x + k, y1); s.absarc(-x + k, y1 - k, k, Math.PI / 2, Math.PI, false); s.closePath();
  mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false, curveSegments: 20 }), new THREE.MeshBasicMaterial({ color: 0x0a0a0a }), { y: lift, z: -0.03, parent: g });
  const logo = new THREE.TextureLoader().load('/brand/kollab-white.png', (t) => { const w = 4.5; sign.scale.set(w, w * t.image.height / t.image.width, 1); });
  logo.colorSpace = THREE.SRGBColorSpace; logo.anisotropy = 8;
  const sign = mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: logo, transparent: true, toneMapped: false }), { y: (y0 + y1) / 2 + lift, z: 0.012, cast: false, receive: false, parent: g }); sign.scale.set(4.5, 0.9, 1);

  const grey = mat(0xb9b9b9, { roughness: 0.7 }), ink = mat(0x0a0a0a, { roughness: 0.6 });
  for (let i = 0, n = 26; i < n; i++) box(0.15, 0.035, 0.012, grey, { x: -W / 2 + NOTCH + 0.2 + i * (W - NOTCH * 2 - 0.4) / (n - 1), y: TICKET.tear + lift, z: -0.018, cast: false, parent: g }); // tear line
  const bars = [3, 1, 1, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 1, 2, 1, 1, 3, 2, 1]; let bx = -W / 2 + 0.4; // barcode
  bars.forEach((b, i) => { const w = b * 0.026; box(w, 0.72, 0.012, ink, { x: bx + w / 2, y: 0.78, z: -0.018, cast: false, parent: g }); bx += w + (i % 3 ? 0.026 : 0.045); });
  return { group: g, face };
}
