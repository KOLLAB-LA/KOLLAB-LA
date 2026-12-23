// Street fronts of the brand shops you can walk into: De:MAF, RAUME and COSRX.
// The doors are real (setDoor), and behind the glass of RAUME and COSRX there is a real lit room with their products.
import * as THREE from 'three';
import { mat, box, cyl, ball, mesh, rng } from '../common.js';
import { textCanvas } from './util.js';
import { doorPair } from '../shops3d/door.js';
import { productMesh } from '../shops3d/products.js';

const SERIF = '"Instrument Serif", "Cormorant Garamond", Georgia, serif', SANS = 'NanumSquare, Nunito, sans-serif';
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
export const keep = (m) => { m.userData.keep = true; return m; };

export function screen(group, x, y, z, bg, fg, name) {
  box(0.4, 0.76, 0.05, mat(0x111111, { roughness: 0.3, metalness: 0.4 }), { x, y, z, parent: group });
  const t = textCanvas(128, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff'); gr.addColorStop(1, bg); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.font = `900 25px ${SANS}`; g.fillText(name, w / 2, 112); g.font = `800 17px ${SANS}`; g.fillText('Come on in', w / 2, 146); });
  return keep(mesh(new THREE.PlaneGeometry(0.34, 0.68), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), { x, y, z: z + 0.03, cast: false, parent: group }));
}

// De:MAF keeps the finished 3D house (now yellow). Its sign and doors sit on top of the model.
export function demafFront(group, { W, D, fz, glow, liveSign }) {
  const signs = new THREE.Group(); group.add(signs);
  const logo = new THREE.TextureLoader().load('/brands/demaf-logo.png'); logo.colorSpace = THREE.SRGBColorSpace; logo.anisotropy = 8;
  const plate = std(0xfff6cf, { roughness: 0.5, emissive: 0xffe9a0, emissiveIntensity: 0.35 }); glow.signs.push(plate);
  box(2.75, 0.56, 0.07, plate, { y: DEMAF.signY, z: fz + DEMAF.signZ, parent: signs });
  const lm = new THREE.MeshBasicMaterial({ map: logo, transparent: true }); keep(mesh(new THREE.PlaneGeometry(1.95, 0.403), lm, { y: DEMAF.signY, z: fz + DEMAF.signZ + 0.04, cast: false, parent: signs }));
  // doorway: warm light behind the leaves, seen when they open
  const x = DEMAF.doorX, z = fz + DEMAF.doorZ, w = DEMAF.doorW, h = DEMAF.doorH;
  const inside = textCanvas(256, 384, (g, a, b) => {
    const gr = g.createRadialGradient(a / 2, b * 0.45, 10, a / 2, b * 0.5, b * 0.7); gr.addColorStop(0, '#fffdf0'); gr.addColorStop(0.5, '#ffe788'); gr.addColorStop(1, '#ffc528'); g.fillStyle = gr; g.fillRect(0, 0, a, b);
    g.fillStyle = 'rgba(255,190,30,.55)'; g.beginPath(); g.moveTo(0, b); g.lineTo(a * 0.3, b * 0.74); g.lineTo(a * 0.7, b * 0.74); g.lineTo(a, b); g.fill();
  });
  keep(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: inside, toneMapped: false }), { x, y: h / 2 + 0.04, z, cast: false, receive: false, parent: group }));
  const fr = std(0xfff3c4, { roughness: 0.5 });
  for (const s of [-1, 1]) box(0.1, h + 0.1, 0.14, fr, { x: x + s * (w / 2 + 0.05), y: h / 2 + 0.05, z: z + 0.04, parent: group });
  box(w + 0.2, 0.12, 0.14, fr, { x, y: h + 0.1, z: z + 0.04, parent: group });
  const doors = doorPair({ w, h, color: 0xffc83a, style: 'demaf', out: true }); doors.group.position.set(x, 0.04, z + 0.07); group.add(doors.group);
  const ls = liveSign();
  const live = keep(box(0.78, 0.29, 0.05, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: -W / 2 + 0.62, y: 3.3, z: fz + 0.14, parent: group }));
  const scr = screen(group, W / 2 - 0.42, 1.3, fz + 0.1, '#ffd84a', '#2a2005', 'De:MAF');
  void D;
  return { live, ls, screen: scr, doors, doorX: x, depth: 1.15 };
}
const DEMAF = { signY: 3.3, signZ: 0.3, doorX: 0, doorZ: 0.08, doorW: 1.35, doorH: 2.3 };

// Shared body: closed upper floors over an open, lit ground floor with real doors.
export function openShop(group, { W, D, fz, FLOOR, wallM, inM, floorM, backM, trimM, glass, glow }) {
  const back = keep(mesh(new THREE.PlaneGeometry(W - 0.2, FLOOR), backM, { y: FLOOR / 2, z: -fz + 0.3, cast: false, parent: group }));
  for (const s of [-1, 1]) { box(0.14, FLOOR, D, wallM, { x: s * (W / 2 - 0.07), y: FLOOR / 2, parent: group }); mesh(new THREE.PlaneGeometry(D, FLOOR), inM, { x: s * (W / 2 - 0.15), y: FLOOR / 2, ry: -s * Math.PI / 2, cast: false, parent: group }); }
  box(W, FLOOR, 0.12, wallM, { y: FLOOR / 2, z: -fz + 0.06, parent: group });
  box(W + 0.1, 0.06, D + 0.1, trimM, { y: 0.03, parent: group });
  mesh(new THREE.PlaneGeometry(W - 0.3, D - 0.3), floorM, { y: 0.065, rx: -Math.PI / 2, cast: false, parent: group });
  mesh(new THREE.PlaneGeometry(W - 0.3, D - 0.3), inM, { y: FLOOR - 0.02, rx: Math.PI / 2, cast: false, parent: group });
  void glass; void glow; return back;
}
export const lit = (glow, m, mult = 1) => { m.userData.mult = mult; glow.interior.push(m); return m; };

export function cosrxFront(group, { W, D, FLOOR, H, fz, glass, glow, liveSign }) {
  const r = rng(77), blue = new THREE.MeshPhysicalMaterial({ color: 0x1c49f0, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.12 }), white = std(0xffffff, { roughness: 0.35 });
  const wash = textCanvas(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9cc3ff'); gr.addColorStop(1, '#2f63ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const inM = lit(glow, std(0xf2f6ff, { emissive: 0xdbe7ff, emissiveIntensity: 0.6 }), 1.1);
  openShop(group, { W, D, fz, FLOOR, wallM: blue, inM, floorM: std(0xe3ecff, { roughness: 0.25, emissive: 0xcfe0ff, emissiveIntensity: 0.25 }), backM: lit(glow, std(0xffffff, { map: wash, emissiveMap: wash, emissive: 0xffffff, emissiveIntensity: 0.5 }), 1), trimM: white, glass, glow });
  // hero products inside, seen from the street
  [['cosrx-cream', -1.45, 0.62, 0.62], ['cosrx-serum', 0, 0.85, 1.25], ['cosrx-mist', 1.45, 0.62, 1.35]].forEach(([model, x, ph, h]) => {
    cyl(0.42, 0.42, ph, white, { x, y: ph / 2 + 0.06, z: -1.1, parent: group }, 32);
    const p = productMesh({ model, handle: '' }, h, 0.95); p.position.set(x, ph + 0.06, -1.1); p.traverse(keep); group.add(p);
  });
  // glass front with slim white frames, doors in the middle
  const dw = 1.6, dh = 2.55, side = (W - dw) / 2 - 0.14;
  for (const s of [-1, 1]) {
    const cx = s * (dw / 2 + side / 2);
    const g = keep(mesh(new THREE.PlaneGeometry(side, FLOOR - 0.2), glass, { x: cx, y: FLOOR / 2, z: fz - 0.02, cast: false, receive: false, parent: group })); g.renderOrder = 3;
    for (const x of [s * dw / 2, s * (dw / 2 + side)]) box(0.07, FLOOR, 0.1, white, { x, y: FLOOR / 2, z: fz - 0.02, parent: group });
  }
  box(W - 0.2, 0.08, 0.1, white, { y: 0.1, z: fz - 0.02, parent: group }).scale.x = 0.001; // sill only beside the door
  for (const s of [-1, 1]) box(side, 0.12, 0.1, white, { x: s * (dw / 2 + side / 2), y: 0.12, z: fz - 0.02, parent: group });
  box(dw, FLOOR - dh - 0.06, 0.06, white, { y: dh + (FLOOR - dh) / 2 + 0.03, z: fz - 0.02, parent: group });
  const doors = doorPair({ w: dw - 0.07, h: dh, color: 0xffffff, style: 'cosrx' }); doors.group.position.set(0, 0.06, fz - 0.02); group.add(doors.group);
  // upper floor: glossy blue with ripple lines and big white letters
  box(W, H - FLOOR, D, blue, { y: FLOOR + (H - FLOOR) / 2, parent: group });
  box(W + 0.24, 0.12, D + 0.5, white, { y: FLOOR + 0.02, z: 0.13, parent: group }); // canopy
  const lineM = lit(glow, std(0xdfe9ff, { emissive: 0xcfe0ff, emissiveIntensity: 0.6 }), 1.4);
  for (let k = 0; k < 4; k++) { const c = new THREE.CatmullRomCurve3(Array.from({ length: 11 }, (_, i) => new THREE.Vector3(-W / 2 + 0.05 + i * (W - 0.1) / 10, FLOOR + 0.42 + k * 0.17 + Math.sin(i * 0.95 + k * 0.5) * 0.12, fz + 0.012))); mesh(new THREE.TubeGeometry(c, 60, 0.016, 5), lineM, { cast: false, parent: group }); }
  const st = textCanvas(1024, 256, (g, w, h) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 216px Jost, "Century Gothic", Futura, ${SANS}`; g.letterSpacing = '16px'; g.fillText('COSRX', w / 2 + 8, h / 2 + 6); });
  st.anisotropy = 8;
  const sm = new THREE.MeshStandardMaterial({ map: st, emissiveMap: st, emissive: 0xffffff, emissiveIntensity: 0.8, transparent: true }); glow.signs.push(sm);
  keep(mesh(new THREE.PlaneGeometry(4.5, 1.125), sm, { y: H - 0.86, z: fz + 0.05, cast: false, parent: group }));
  // gel drops running down the corner, and a giant serum on the roof
  const gel = new THREE.MeshPhysicalMaterial({ color: 0x5f97ff, roughness: 0.05, transparent: true, opacity: 0.75, clearcoat: 1, envMapIntensity: 1.8 });
  for (let i = 0; i < 15; i++) { const s = i % 2 ? 1 : -1, d = 0.1 + r() ** 2 * 0.22; const b = keep(ball(d, gel, { x: s * (W / 2 - 0.05 - r() * 0.5), y: FLOOR + 0.5 + r() * (H - FLOOR - 0.4), z: fz + 0.02, parent: group }, 20)); b.scale.z = 0.6; }
  box(W + 0.1, 0.16, D + 0.1, white, { y: H + 0.06, parent: group });
  cyl(1.0, 1.1, 0.5, white, { y: H + 0.38, z: 0.9, parent: group }, 40);
  const big = productMesh({ model: 'cosrx-serum', handle: '' }, 2.5); big.position.set(0, H + 0.63, 0.9); big.traverse(keep); group.add(big);
  const ls = liveSign(), live = keep(box(0.9, 0.34, 0.05, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: -W / 2 + 0.62, y: FLOOR - 0.3, z: fz + 0.06, parent: group }));
  return { live, ls, screen: screen(group, W / 2 - 0.36, 1.3, fz + 0.06, '#5f97ff', '#0a1b6b', 'COSRX'), doors, doorX: 0, top: H + 3.2 };
}

export function raumeFront(group, { W, D, FLOOR, H, fz, glass, glow, liveSign, flowers, plaster }) {
  const blush = plaster(0xf4d6ce), cream = std(0xfffaf5, { roughness: 0.55 }), sage = std(0x9fb39c, { roughness: 0.55 });
  const wash = textCanvas(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff6f0'); gr.addColorStop(1, '#e9c6bd'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const inM = lit(glow, std(0xfbeee8, { emissive: 0xffe6da, emissiveIntensity: 0.35 }), 0.8);
  openShop(group, { W, D, fz: fz, FLOOR, wallM: blush, inM, floorM: std(0xead6cc, { roughness: 0.4 }), backM: lit(glow, std(0xffffff, { map: wash, emissiveMap: wash, emissive: 0xffffff, emissiveIntensity: 0.45 }), 1), trimM: cream, glass, glow });
  const disc = lit(glow, std(0xfff3ec, { emissive: 0xffeee4, emissiveIntensity: 0.6 }), 1.2); mesh(new THREE.CircleGeometry(1.05, 40), disc, { y: 1.75, z: -fz + 0.33, cast: false, parent: group });
  [['raume-creafit-time-booster-capsule-serum-50ml', -1.65, 0.62, 0.95], ['raume-yuja-glow-tomato-active-capsule-ampoule-50ml', 0, 0.8, 1.0], ['raume-cerafit-time-deep-peeling-gel-cream-150ml', 1.65, 0.62, 0.95]].forEach(([model, x, ph, h]) => {
    cyl(0.4, 0.4, ph, cream, { x, y: ph / 2 + 0.06, z: -0.8, parent: group }, 32); const p = productMesh({ model, handle: '' }, h, 0.75); p.position.set(x, ph + 0.06, -0.8); p.traverse(keep); group.add(p);
  });
  // front wall with three arches: window, door, window
  const arch = (cx, w, h, y0 = 0) => { const p = new THREE.Path(), a = w / 2; p.moveTo(cx - a, y0); p.lineTo(cx - a, y0 + h - a); p.absarc(cx, y0 + h - a, a, Math.PI, 0, true); p.lineTo(cx + a, y0); p.closePath(); return p; };
  const wall = new THREE.Shape(); wall.moveTo(-W / 2, 0); wall.lineTo(W / 2, 0); wall.lineTo(W / 2, H); wall.lineTo(-W / 2, H); wall.closePath();
  const dw = 1.6, dh = 2.85, ww = 1.12, wh = 2.25, wx = 1.78, uy = FLOOR + 1.02;
  wall.holes.push(arch(0, dw, dh, 0.001), arch(-wx, ww, wh, 0.55), arch(wx, ww, wh, 0.55), arch(-wx, 0.95, 1.35, uy), arch(wx, 0.95, 1.35, uy));
  const wg = new THREE.ExtrudeGeometry(wall, { depth: 0.22, bevelEnabled: false, curveSegments: 20 }); mesh(wg, blush, { z: fz - 0.22, parent: group });
  const ring = (cx, w, h, y0, m, t = 0.09) => { const s = new THREE.Shape(), a = w / 2, b = a + t, top = y0 + h - a; s.moveTo(cx - b, y0); s.lineTo(cx - b, top); s.absarc(cx, top, b, Math.PI, 0, true); s.lineTo(cx + b, y0); s.lineTo(cx + a, y0); s.lineTo(cx + a, top); s.absarc(cx, top, a, 0, Math.PI, false); s.lineTo(cx - a, y0); s.closePath(); mesh(new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false, curveSegments: 20 }), m, { z: fz, parent: group }); };
  ring(0, dw, dh, 0.002, sage, 0.13); for (const x of [-wx, wx]) { ring(x, ww, wh, 0.55, cream); ring(x, 0.95, 1.35, uy, cream); }
  // upper floor behind the front wall
  box(W, H - FLOOR, D - 0.3, blush, { y: FLOOR + (H - FLOOR) / 2, z: -0.15, parent: group });
  const upM = lit(glow, std(0xfff0e4, { emissive: 0xffe2c8, emissiveIntensity: 0.35 }), 1);
  for (const x of [-wx, wx]) {
    mesh(new THREE.PlaneGeometry(1.1, 1.5), upM, { x, y: uy + 0.7, z: fz - 0.14, cast: false, parent: group });
    keep(mesh(new THREE.PlaneGeometry(1.0, 1.4), glass, { x, y: uy + 0.7, z: fz - 0.08, cast: false, receive: false, parent: group }));
    keep(mesh(new THREE.PlaneGeometry(ww, wh), glass, { x, y: 0.55 + wh / 2, z: fz - 0.12, cast: false, receive: false, parent: group }));
    for (const [y0, h] of [[0.55, wh], [uy, 1.35]]) { box(0.035, h, 0.05, cream, { x, y: y0 + h / 2, z: fz - 0.1, parent: group }); box(ww, 0.035, 0.05, cream, { x, y: y0 + h * 0.55, z: fz - 0.1, parent: group }); }
    box(1.3, 0.24, 0.34, cream, { x, y: uy - 0.14, z: fz + 0.17, parent: group }); flowers.push([x, uy - 0.03, fz + 0.18, 1.15, 0.24, 'box']);
    box(1.35, 0.32, 0.36, cream, { x, y: 0.3, z: fz + 0.2, parent: group }); flowers.push([x, 0.45, fz + 0.2, 1.2, 0.26, 'box']);
  }
  const doors = doorPair({ w: dw, h: dh - dw / 2, color: 0x9fb39c, style: 'raume' }); doors.group.position.set(0, 0.03, fz - 0.12); group.add(doors.group);
  const fan = keep(mesh(new THREE.CircleGeometry(dw / 2, 32, 0, Math.PI), glass, { y: dh - dw / 2, z: fz - 0.12, cast: false, receive: false, parent: group })); fan.renderOrder = 3;
  box(dw, 0.06, 0.07, sage, { y: dh - dw / 2 + 0.05, z: fz - 0.12, parent: group }); for (const a of [0.25, 0.5, 0.75]) { const L = dw / 2; box(0.03, L, 0.04, sage, { x: Math.cos(a * Math.PI) * L / 2, y: dh - L + Math.sin(a * Math.PI) * L / 2, z: fz - 0.12, rz: a * Math.PI - Math.PI / 2, parent: group }); }
  // sign: deep green serif letters
  const st = textCanvas(1024, 330, (g, w, h) => { g.fillStyle = '#fffaf5'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 60); g.fill(); g.strokeStyle = '#9fb39c'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#174a36'; g.textAlign = 'center'; g.font = `400 250px ${SERIF}`; g.letterSpacing = '16px'; g.fillText('RAUME', w / 2 + 8, 246); });
  st.anisotropy = 8; const sm = new THREE.MeshStandardMaterial({ map: st, emissiveMap: st, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.6, transparent: true }); glow.signs.push(sm);
  mesh(new THREE.PlaneGeometry(2.72, 0.877), sm, { y: FLOOR + 0.42, z: fz + 0.06, cast: false, parent: group });
  // cornice, soft roof garden, yuja trees by the door
  box(W + 0.24, 0.2, D + 0.24, cream, { y: H + 0.08, parent: group }); flowers.push([0, H + 0.18, 0, W - 0.8, D - 0.8, 'roof']);
  const leaf = mat(0x5f8f56, { roughness: 0.9 }), leaf2 = mat(0x76a368, { roughness: 0.9 }), fruit = mat(0xf4b52a, { roughness: 0.5 }), r = rng(5);
  for (let i = 0; i < 7; i++) ball(0.3 + r() * 0.2, i % 2 ? leaf : leaf2, { x: (r() - 0.5) * (W - 1.2), y: H + 0.36, z: (r() - 0.5) * (D - 1.4), parent: group }, 12);
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + 0.12), z = fz + 0.62; cyl(0.32, 0.25, 0.5, sage, { x, y: 0.25, z, parent: group }, 20); cyl(0.04, 0.05, 0.9, mat(0x8a6a4a), { x, y: 0.9, z, parent: group }, 8);
    for (let i = 0; i < 9; i++) ball(0.22 + r() * 0.1, i % 2 ? leaf : leaf2, { x: x + (r() - 0.5) * 0.55, y: 1.45 + (r() - 0.5) * 0.6, z: z + (r() - 0.5) * 0.55, parent: group }, 12);
    for (let i = 0; i < 7; i++) { const a = i * 2.1; ball(0.075, fruit, { x: x + Math.cos(a) * 0.42, y: 1.3 + (i % 4) * 0.16, z: z + Math.sin(a) * 0.42, parent: group }, 12); }
  }
  const ls = liveSign(), live = keep(box(0.72, 0.27, 0.05, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: -W / 2 + 0.5, y: FLOOR + 0.62, z: fz + 0.05, parent: group }));
  return { live, ls, screen: screen(group, W / 2 - 0.27, 1.62, fz + 0.05, '#e9b8ad', '#174a36', 'RAUME'), doors, doorX: 0, top: H + 0.8 };
}
