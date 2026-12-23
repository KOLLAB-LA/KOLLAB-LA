// Street fronts of ShaiShaiShai (deep green and white panelling, like the brand's own photos)
// and Muzigae Mansion (a silver little mansion held up by two giant Icy Glow tints).
import * as THREE from 'three';
import { box, cyl, ball, mesh, rng } from '../common.js';
import { textCanvas } from './util.js';
import { doorPair } from '../shops3d/door.js';
import { productMesh } from '../shops3d/products.js';
import { openShop, screen, lit, keep, std } from './fronts.js';

const put = (group, model, x, y, z, h, mw, ry = 0) => { const p = productMesh({ model, handle: '' }, h, mw); p.position.set(x, y, z); p.rotation.y = ry; p.traverse(keep); group.add(p); return p; };
const wash = (a, b) => textCanvas(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

// The brand's own logo picture (black on white or clear), recoloured and laid on a sign.
const logos = {};
export function logoTexture(src, color, done) {
  const key = src + color; if (logos[key]) { done(logos[key]); return; }
  const i = new Image();
  i.onload = () => {
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; logos[key] = t; done(t);
  };
  i.src = src;
}
export function logoPlane(w, h, src, color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0, roughness: 0.5, ...o });
  logoTexture(src, color, (t) => { m.map = t; m.opacity = 1; if (o.emissiveIntensity) { m.emissiveMap = t; m.emissive = new THREE.Color(0xffffff); } m.needsUpdate = true; });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

// Slim glass front with a double door in the middle.
function glassFront(group, { W, FLOOR, fz, glass, frame, dw, dh, style = 'cosrx', color }) {
  const side = (W - dw) / 2 - 0.14;
  for (const s of [-1, 1]) {
    const cx = s * (dw / 2 + side / 2);
    keep(mesh(new THREE.PlaneGeometry(side, FLOOR - 0.2), glass, { x: cx, y: FLOOR / 2, z: fz - 0.02, cast: false, receive: false, parent: group })).renderOrder = 3;
    for (const x of [s * dw / 2, s * (dw / 2 + side)]) box(0.07, FLOOR, 0.1, frame, { x, y: FLOOR / 2, z: fz - 0.02, parent: group });
    box(side, 0.34, 0.12, frame, { x: cx, y: 0.2, z: fz - 0.02, parent: group });
  }
  box(dw, FLOOR - dh - 0.06, 0.06, frame, { y: dh + (FLOOR - dh) / 2 + 0.03, z: fz - 0.02, parent: group });
  const doors = doorPair({ w: dw - 0.07, h: dh, color, style }); doors.group.position.set(0, 0.06, fz - 0.02); group.add(doors.group);
  return doors;
}

export function shaishaishaiFront(group, { W, D, FLOOR, H, fz, glass, glow, liveSign, flowers }) {
  const green = new THREE.MeshPhysicalMaterial({ color: 0x1f4f49, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 }), white = std(0xfbfbf9, { roughness: 0.55 }), dark = std(0x173d38, { roughness: 0.4 });
  const w0 = wash('#ffffff', '#cfe0da');
  const inM = lit(glow, std(0xf7faf8, { emissive: 0xf4fbf7, emissiveIntensity: 0.45 }), 1);
  openShop(group, { W, D, fz, FLOOR, wallM: green, inM, floorM: std(0xdfe8e3, { roughness: 0.35 }), backM: lit(glow, std(0xffffff, { map: w0, emissiveMap: w0, emissive: 0xffffff, emissiveIntensity: 0.45 }), 1), trimM: dark, glass, glow });
  // products in the window, each on its own round stand
  const P = 'shaishaishai-', stand = [std(0x9fb8a6, { roughness: 0.5 }), white, std(0xd98a55, { roughness: 0.5 })];
  [[P + 'aloe-pdrn-cooling-repair-ampoule-50ml', -1.75, 0.75, 1.15, 0], [P + 'liposome-repair-milky-cream-50ml', 0, 0.95, 1.3, 1], [P + 'vita-c-toning-serum-30ml', 1.75, 0.75, 1.2, 2]].forEach(([m, x, ph, h, c]) => { cyl(0.44, 0.44, ph, stand[c], { x, y: ph / 2 + 0.06, z: -0.7, parent: group }, 40); put(group, m, x, ph + 0.06, -0.7, h, 0.8); });
  put(group, P + 'repair-milky-skin-peel-pad-120ml', -1.72, 0.44, fz - 0.5, 0.42, 0.55, 0.2); put(group, P + 'repair-milky-urea-glow-bubble-serum-110ml', 1.75, 0.44, fz - 0.5, 0.85, 0.4, -0.15);
  box(1.4, 0.38, 0.6, white, { x: -1.72, y: 0.25, z: fz - 0.5, parent: group }); box(1.4, 0.38, 0.6, white, { x: 1.72, y: 0.25, z: fz - 0.5, parent: group });
  const doors = glassFront(group, { W, FLOOR, fz, glass, frame: dark, dw: 1.6, dh: 2.5, color: 0x1f4f49 });
  // green sign band with the brand's logo
  box(W + 0.16, 0.92, D + 0.3, green, { y: FLOOR + 0.42, z: 0.1, parent: group });
  const sign = logoPlane(3.9, 0.609, '/brands/shaishaishai-logo.png', '#ffffff', { emissiveIntensity: 0.7 }); sign.position.set(0, FLOOR + 0.44, fz + 0.27); keep(sign); group.add(sign); glow.signs.push(sign.material);
  // upper floor: white moulded wall panels, as in the brand's photos
  const y0 = FLOOR + 0.88, uh = H - y0; box(W, uh, D, white, { y: y0 + uh / 2, parent: group });
  const frameRect = (cx, cy, w, h) => { for (const [bw, bh, x, y] of [[w, 0.05, cx, cy + h / 2], [w, 0.05, cx, cy - h / 2], [0.05, h, cx - w / 2, cy], [0.05, h, cx + w / 2, cy]]) box(bw, bh, 0.05, white, { x, y, z: fz + 0.02, parent: group }); };
  const my = y0 + uh / 2; for (const s of [-1, 1]) { frameRect(s * 1.95, my, 0.95, uh - 0.5); frameRect(s * 1.95, my, 0.75, uh - 0.7); }
  const winM = lit(glow, std(0xf3f8f4, { emissive: 0xfff3dd, emissiveIntensity: 0.35 }), 1);
  mesh(new THREE.PlaneGeometry(2.2, uh - 0.5), winM, { y: my, z: fz + 0.01, cast: false, parent: group }); const ug = keep(mesh(new THREE.PlaneGeometry(2.2, uh - 0.5), glass, { y: my, z: fz + 0.05, cast: false, receive: false, parent: group })); ug.renderOrder = 3;
  for (const x of [-1.1, -0.37, 0.37, 1.1]) box(0.06, uh - 0.45, 0.08, dark, { x, y: my, z: fz + 0.04, parent: group }); for (const y of [-1, 1]) box(2.26, 0.06, 0.08, dark, { y: my + y * (uh - 0.5) / 2, z: fz + 0.04, parent: group });
  box(2.5, 0.2, 0.34, dark, { y: y0 + 0.14, z: fz + 0.17, parent: group }); flowers.push([0, y0 + 0.22, fz + 0.18, 2.3, 0.24, 'box']);
  box(W + 0.26, 0.2, D + 0.26, white, { y: H + 0.08, parent: group }); box(W + 0.1, 0.1, D + 0.1, dark, { y: H + 0.22, parent: group });
  // the banana eye cream, the brand's best known product, stands on the roof
  cyl(0.95, 1.05, 0.42, green, { y: H + 0.46, z: 0.9, parent: group }, 48); put(group, P + 'banana-conceal-eye-cream-15g', 0, H + 0.66, 0.9, 2.7);
  const bn = std(0xffd34a, { roughness: 0.45 }), tip = std(0x5a4526);
  // two bunches of bananas beside it
  for (const s of [-1, 1]) for (const [dx, k, lean] of [[0.78, 1.25, 0.1], [1.12, 0.95, 0.4]]) {
    const g = new THREE.Group(); g.position.set(s * dx, H + 0.62 + 0.4 * k, 1.1 - lean * 0.5); g.scale.setScalar(k); g.rotation.set(0, s < 0 ? Math.PI : 0, -lean); group.add(g);
    mesh(new THREE.TorusGeometry(0.42, 0.1, 14, 26, 2.2), bn, { x: -0.3, rz: -1.1, parent: g });
    for (const a of [-1.1, 1.1]) ball(0.075, tip, { x: -0.3 + Math.cos(a) * 0.42, y: Math.sin(a) * 0.42, parent: g }, 10);
  }
  for (const s of [-1, 1]) { const x = s * (W / 2 + 0.1), z = fz + 0.55; cyl(0.3, 0.24, 0.5, dark, { x, y: 0.25, z, parent: group }, 24); flowers.push([x, 0.5, z, 0.45, 0.45, 'pot']); }
  const ls = liveSign(), live = keep(box(0.78, 0.29, 0.05, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: -W / 2 + 0.62, y: FLOOR - 0.3, z: fz + 0.06, parent: group }));
  return { live, ls, screen: screen(group, W / 2 - 0.36, 1.45, fz + 0.06, '#9fc4b4', '#12332f', 'ShaiShaiShai'), doors, doorX: 0, top: H + 3.4 };
}

export function muzigaeFront(group, { W, D, FLOOR, H, fz, glass, glow, liveSign, flowers, plaster }) {
  const r = rng(41), wallM = plaster(0xe9e5ee), white = std(0xffffff, { roughness: 0.4 }), silver = new THREE.MeshPhysicalMaterial({ color: 0xd5d5dc, metalness: 0.95, roughness: 0.2, clearcoat: 0.6, envMapIntensity: 1.5 });
  const w0 = wash('#ffffff', '#e7cbd6'), inM = lit(glow, std(0xf6f1f6, { emissive: 0xfff2f6, emissiveIntensity: 0.4 }), 0.9);
  openShop(group, { W, D, fz, FLOOR, wallM, inM, floorM: std(0xe6e0e8, { roughness: 0.3 }), backM: lit(glow, std(0xffffff, { map: w0, emissiveMap: w0, emissive: 0xffffff, emissiveIntensity: 0.45 }), 1), trimM: silver, glass, glow });
  // window: squeezed glass tubes (Objet Liquid) and a row of Icy Glow shades
  [['newsku_102', -1.45, 0.85, 1.2], ['newsku_103', 0, 1.0, 1.3], ['newsku_101', 1.45, 0.85, 1.2]].forEach(([m, x, ph, h]) => { cyl(0.42, 0.42, ph, white, { x, y: ph / 2 + 0.06, z: -0.8, parent: group }, 40); put(group, m, x, ph + 0.06, -0.8, h, 0.7); });
  for (const s of [-1, 1]) { box(1.15, 0.42, 0.5, silver, { x: s * 1.42, y: 0.27, z: fz - 0.42, parent: group }); for (let i = 0; i < 4; i++) put(group, 'newsku_' + (s < 0 ? 104 + i : 108 + i), s * 1.42 + (i - 1.5) * 0.26, 0.48, fz - 0.42, 0.66); }
  const doors = glassFront(group, { W, FLOOR, fz, glass, frame: silver, dw: 1.6, dh: 2.5, color: 0xd5d5dc });
  // two giant Icy Glow tints stand as the mansion's columns and carry the porch
  for (const [s, m] of [[-1, 'newsku_104'], [1, 'newsku_107']]) { box(0.86, 0.16, 0.86, white, { x: s * (W / 2 - 0.1), y: 0.08, z: fz + 0.42, parent: group }); put(group, m, s * (W / 2 - 0.1), 0.16, fz + 0.42, FLOOR - 0.2); }
  box(W + 0.7, 0.16, 1.2, white, { y: FLOOR + 0.06, z: fz + 0.3, parent: group }); box(W + 0.8, 0.06, 1.3, silver, { y: FLOOR + 0.17, z: fz + 0.3, parent: group });
  // first floor with tall windows, silver wavy frames like the Mirror Oil Paper case
  const top = H - 0.35; box(W, top - FLOOR, D, wallM, { y: (top + FLOOR) / 2, parent: group });
  const up = lit(glow, std(0xfff4f7, { emissive: 0xffe6ee, emissiveIntensity: 0.4 }), 1);
  for (const x of [-1.85, 1.85]) {
    mesh(new THREE.PlaneGeometry(0.85, 1.75), up, { x, y: FLOOR + 1.35, z: fz + 0.01, cast: false, parent: group });
    keep(mesh(new THREE.PlaneGeometry(0.85, 1.75), glass, { x, y: FLOOR + 1.35, z: fz + 0.03, cast: false, receive: false, parent: group })).renderOrder = 3;
    const n = 64, pts = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.abs(c) ** 7 + Math.abs(s) ** 7, -1 / 7), w = Math.sin(a * 9) * 0.022; return new THREE.Vector3(x + c * k * (0.47 + w), FLOOR + 1.35 + s * k * (0.92 + w), fz + 0.05); });
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, 0.06, 10, true), silver, { parent: group });
    box(0.03, 1.7, 0.03, silver, { x, y: FLOOR + 1.35, z: fz + 0.04, parent: group });
  }
  // sign with the brand's arched logo
  box(2.36, 1.32, 0.1, white, { y: FLOOR + 1.36, z: fz + 0.05, parent: group });
  const rim = std(0xffffff, { emissive: 0xffeef4, emissiveIntensity: 0.4 }); lit(glow, rim, 1.2); box(2.46, 1.42, 0.06, silver, { y: FLOOR + 1.36, z: fz + 0.03, parent: group });
  const sign = logoPlane(2.12, 0.943, '/brands/muzigae-logo.png', '#17151c'); sign.position.set(0, FLOOR + 1.36, fz + 0.108); keep(sign); group.add(sign);
  for (const s of [-1, 1]) ball(0.09, rim, { x: s * 1.02, y: FLOOR + 2.2, z: fz + 0.14, parent: group }, 16);
  // mansard roof in brushed silver with round dormers
  box(W + 0.28, 0.16, D + 0.28, white, { y: top + 0.08, parent: group });
  const mh = 1.15, mg = new THREE.CylinderGeometry((W - 1.1) / Math.SQRT2, (W + 0.1) / Math.SQRT2, mh, 4, 1); mg.rotateY(Math.PI / 4); const roofM = new THREE.MeshStandardMaterial({ color: 0xaeabb8, metalness: 0.55, roughness: 0.38, flatShading: true });
  mesh(mg, roofM, { y: top + 0.16 + mh / 2, parent: group }).scale.z = D / W;
  box(W - 1.0, 0.1, D - 1.0, white, { y: top + mh + 0.2, parent: group });
  for (const x of [-1.25, 0, 1.25]) { cyl(0.36, 0.36, 0.7, white, { x, y: top + 0.68, z: fz - 0.32, rx: Math.PI / 2, parent: group }, 32); mesh(new THREE.CircleGeometry(0.26, 32), up, { x, y: top + 0.68, z: fz + 0.035, cast: false, parent: group }); mesh(new THREE.TorusGeometry(0.29, 0.045, 10, 40), silver, { x, y: top + 0.68, z: fz + 0.04, parent: group }); }
  // clear glass drops resting on the roof edge
  const gel = new THREE.MeshPhysicalMaterial({ color: 0xf3dbe6, roughness: 0.04, transparent: true, opacity: 0.6, clearcoat: 1, iridescence: 0.7, envMapIntensity: 1.8 });
  for (let i = 0; i < 11; i++) { const d = 0.12 + r() * 0.2; keep(ball(d, gel, { x: -2 + i * 0.4, y: top + mh + 0.25 + d * 0.7, z: 0.9 + r() * 0.6, parent: group }, 24)); }
  for (const s of [-1, 1]) { const x = s * (W / 2 + 0.62), z = fz + 0.5; cyl(0.28, 0.22, 0.5, silver, { x, y: 0.25, z, parent: group }, 24); flowers.push([x, 0.5, z, 0.42, 0.42, 'pot']); }
  const ls = liveSign(), live = keep(box(0.78, 0.29, 0.05, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: -1.3, y: FLOOR - 0.25, z: fz + 0.06, parent: group }));
  return { live, ls, screen: screen(group, 1.75, 1.62, fz + 0.06, '#e9b9cb', '#17151c', 'MUZIGAE'), doors, doorX: 0, top: top + mh + 0.8 };
}
