// hince: a dressing room in dusty rose. Veils hang along the walls and across the ceiling, gold lines,
// fresh roses, and one arch that shows the shades of Half Moon Cheek as they are.
import * as THREE from 'three';
import { mesh, box, cyl } from '../../common.js';
import { productMesh } from '../products.js';
import { marble, wash, drumGeo, archShape, bouquet, globes } from './parts.js';

export const look = { W: 8.6, D: 10.2, H: 4.7, door: 0xe9c6cf, sky: 0xfbeef0, hemi: 0.85, hemiTop: 0xfff8f6, hemiLow: 0xf0cfd6, sun: 1.35, sunColor: 0xfff0e6, env: 0.42, exposure: 0.95, mirror: { k: 0.24, blur: 1.8 }, shade: 0.24, shadeColor: 0x7a3a4c, spark: 0xfff0d8 };

export function materials(k) {
  const { W, D, std, r } = k, f = marble(r, { base: '#fdf6f5', vein: '205,150,158' }); f.repeat.set(W / 4, D / 4);
  const wall = () => { const t = wash('#f9e3e6', '#f1cfd6', '#e3b4be'); return std(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.14, roughness: 0.85 }); };
  return { floor: new THREE.MeshPhysicalMaterial({ map: f, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.1 }), back: wall(), left: wall(), right: wall(), front: wall(), ceil: std(0xfff4f3, { roughness: 0.95, emissive: 0xfff0ee, emissiveIntensity: 0.35 }) };
}

// Cloth hanging in folds: `drop(x)` = how far it hangs, `sag` pulls the top edge down between two hooks.
function veil(w, h, folds, r, { depth = 0.09, sag = 0 } = {}) {
  const g = new THREE.PlaneGeometry(w, h, folds * 8, 14), a = g.attributes.position, ph = r() * 6;
  for (let i = 0; i < a.count; i++) { const u = a.getX(i) / w + 0.5, v = 0.5 - a.getY(i) / h; a.setZ(i, (Math.sin(u * folds * Math.PI * 2 + ph) + 0.35 * Math.sin(u * folds * 4.4 + v * 2)) * depth * (0.55 + v * 0.6)); if (sag) a.setY(i, a.getY(i) - sag * 4 * u * (1 - u) * (1 - v)); }
  g.computeVertexNormals(); return g;
}

export function build(k) {
  const { W, D, H, root, std, glow, r, narrow, label } = k;
  const rose = new THREE.MeshPhysicalMaterial({ color: 0xe6b3bd, roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.25 }), white = std(0xfffaf9, { roughness: 0.45 }), gold = std(0xdcb27a, { metalness: 0.95, roughness: 0.22 }), led = glow(0xfff0e2, 1.5);
  const cloth = new THREE.MeshStandardMaterial({ color: 0xfff3f3, roughness: 0.95, transparent: true, opacity: 0.72, side: THREE.DoubleSide, emissive: 0xffe9ea, emissiveIntensity: 0.38 });

  // ----- veils: along both side walls near the door, in the back corners, and swagged under the ceiling -----
  const hang = (side, x, w, folds) => { const g = k.wall(side); mesh(veil(w, H - 0.25, folds, r), cloth, { x, y: (H - 0.25) / 2 + 0.02, z: 0.22, cast: false, parent: g }); cyl(0.022, 0.022, w + 0.2, gold, { x, y: H - 0.2, z: 0.22, rz: Math.PI / 2, cast: false, parent: g }, 10); };
  hang('left', 3.55, 2.7, 9); hang('right', -3.55, 2.7, 9); hang('left', -4.45, 1.0, 4); hang('right', 4.45, 1.0, 4); hang('back', -3.75, 1.0, 4); hang('back', 3.75, 1.0, 4);
  for (let i = 0; i < 4; i++) { const m = veil(W, 1.7, 5, r, { depth: 0.05 }), a = m.attributes.position; for (let j = 0; j < a.count; j++) { const u = a.getX(j) / W * 2, v = a.getY(j); a.setXYZ(j, a.getX(j), -0.75 * (1 - u * u) + a.getZ(j) * 0.8, v); } m.computeVertexNormals(); mesh(m, cloth, { y: H - 0.12, z: -D / 2 + 1.4 + i * 2.3, cast: false, receive: false, parent: root }); }

  // ----- back wall: the name in a halo, the shade arch and the balm arch -----
  const back = k.wall('back'), arch = (x, w, h, d) => {
    const g = new THREE.Group(); g.position.x = x; back.add(g); const t = wash('#fffdfb', '#fdeceb', '#f3cdd3'), s = new THREE.ShapeGeometry(archShape(w, h), 40); s.attributes.uv.array.forEach((v, i, a) => (a[i] = i % 2 ? v / h : 0.5));
    mesh(s, std(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55 }), { z: 0.02, cast: false, parent: g });
    const ring = archShape(w + 0.26, h + 0.13); ring.holes.push(archShape(w, h)); mesh(new THREE.ExtrudeGeometry(ring, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 44 }), rose, { parent: g });
    const line = archShape(w - 0.02, h - 0.01); line.holes.push(archShape(w - 0.07, h - 0.035)); mesh(new THREE.ExtrudeGeometry(line, { depth: 0.03, bevelEnabled: false, curveSegments: 44 }), led, { z: 0.03, cast: false, parent: g }); return g;
  };
  const mid = arch(0, 2.9, 4.1, 0.3), z0 = -D / 2, cheek = k.list.find((p) => /half-moon/.test(p.handle)), balm = k.list.find((p) => /radiance-balm/.test(p.handle));
  const sign = label(2.3, 0.95, 320, (g, w, h) => { g.fillStyle = '#8f4a5c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 220px ${k.SERIF}`; g.fillText('hince', w / 2, h / 2); }); sign.position.set(0, 3.2, 0.07); mid.add(sign);
  const pick = (x, y, z, w, h, it, stand) => { const i = k.list.indexOf(it), hit = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.6), k.invisible); hit.position.set(x, y, z); hit.userData = { product: i, at: { item: it, slot: { x, y, z, ry: 0 }, stand } }; root.add(hit); k.pickables.push(hit); };
  box(2.8, 1.0, 0.56, rose, { y: 0.5, z: 0.32, parent: mid }); box(2.9, 0.05, 0.64, white, { y: 1.02, z: 0.34, parent: mid }); box(2.82, 0.02, 0.58, gold, { y: 0.98, z: 0.335, cast: false, parent: mid });
  // tester bar: the shades, open to look at
  const shades = [1, 2, 3, 5, 6, 7], step = 0.44;
  if (cheek) {
    shades.forEach((n, i) => { const p = productMesh({ model: 'hince-cheek-' + n, handle: '' }, 0.3, 0.4); p.position.set((i - 2.5) * step, 1.05, 0.42); p.rotation.x = -0.12; mid.add(p); box(0.36, 0.012, 0.3, gold, { x: (i - 2.5) * step, y: 1.05, z: 0.42, cast: false, parent: mid }); });
    const c = label(1.5, 0.24, 300, (g, w, h) => { g.fillStyle = '#8f4a5c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 50px ${k.SERIF}`; g.fillText('Half Moon Cheek, 9 colors', w / 2, h / 2, w); }); c.position.set(0, 2.45, 0.07); mid.add(c); pick(0, 1.3, z0 + 0.42, 2.7, 0.8, cheek, new THREE.Vector3(0, 0, z0 + 1.7));
    const open = productMesh({ model: 'hince-cheek-4', handle: '' }, 0.62, 0.8); open.position.set(0, 1.55, 0.2); mid.add(open); box(0.9, 0.04, 0.3, white, { y: 1.53, z: 0.18, parent: mid });
  }
  k.blockWall('back', 1.05);
  for (const s of [-1, 1]) { mesh(drumGeo(0.3, 0.95, 0.04), white, { x: s * 2.35, z: z0 + 0.62, parent: root }); bouquet(root, s * 2.35, 0.95, z0 + 0.62, { s: 1.5, r, n: 14, colors: [0xf2b8c2, 0xfde6e4, 0xe59aa8, 0xfff4ef], vase: white }); k.block(s * 2.35, z0 + 0.62, 0.3, 0); }

  // ----- left wall: lit shelves with both products -----
  k.shelf(k.wall('left'), { x: -0.7, w: 5.4, units: 3, y0: 0.9, rowH: 0.82, rows: 3, depth: 0.42, bay: 0.88, tagW: 0.4, back: ['#fffaf8', '#f2c9d0'], shelfM: white, ledM: led, sideM: rose, baseM: rose }); k.blockWall('left', 0.95, -3.6, 2.2);

  // ----- right wall: a dressing table with a round mirror, and two posters -----
  const right = k.wall('right'), sheen = wash('#fff6f4', '#f6dde1', '#e9c3ca'), oval = std(0xffffff, { map: sheen, emissive: 0xffffff, emissiveMap: sheen, emissiveIntensity: 0.45, metalness: 0.35, roughness: 0.08 });
  const iC = k.list.indexOf(cheek), iB = k.list.indexOf(balm);
  if (cheek) k.poster(right, iC, { x: 1.9, y: 2.35, w: 1.5, h: 2.1, colors: ['#fff1ef', '#e9aeba'], py: 0.84, size: 0.3, title: 'Half Moon Cheek', sub: 'hince', ink: '#6d3445', frame: gold, titleY: 0.2 });
  if (balm) k.poster(right, iB, { x: 0.05, y: 2.35, w: 1.5, h: 2.1, colors: ['#fffaf6', '#dcc7cf'], py: 0.93, size: 0.6, title: 'Radiance Balm', sub: 'TRUE DIMENSION', ink: '#6d3445', frame: gold, titleY: 0.16 });
  const vx = -2.0; box(1.9, 0.06, 0.62, white, { x: vx, y: 0.82, z: 0.36, parent: right }); for (const s of [-1, 1]) for (const zz of [0.12, 0.6]) cyl(0.022, 0.016, 0.8, gold, { x: vx + s * 0.86, y: 0.4, z: zz, parent: right }, 12); box(1.7, 0.16, 0.5, rose, { x: vx, y: 0.71, z: 0.36, parent: right });
  mesh(new THREE.TorusGeometry(0.66, 0.035, 14, 72), gold, { x: vx, y: 1.95, z: 0.1, parent: right }); mesh(new THREE.CircleGeometry(0.65, 64), oval, { x: vx, y: 1.95, z: 0.09, cast: false, parent: right }); mesh(new THREE.TorusGeometry(0.75, 0.014, 8, 72), led, { x: vx, y: 1.95, z: 0.05, cast: false, parent: right });
  bouquet(right, vx - 0.62, 0.85, 0.34, { s: 0.85, r, n: 9, colors: [0xfff1ec, 0xf2b8c2], vase: gold });
  [[2, 0.05], [6, 0.42]].forEach(([n, x]) => { const p = productMesh({ model: 'hince-cheek-' + n, handle: '' }, 0.24, 0.34); p.position.set(vx + x, 0.85, 0.42); right.add(p); }); { const p = productMesh({ model: 'hince-true-dimension-radiance-balm-0-35-oz-10g', handle: '' }, 0.42); p.position.set(vx + 0.75, 0.85, 0.36); right.add(p); }
  { const g = new THREE.Group(); g.position.set(W / 2 - 1.15, 0, -vx * 1); root.add(g); mesh(drumGeo(0.34, 0.24, 0.08), std(0xf3cdd4, { roughness: 0.95 }), { y: 0.38, parent: g }); mesh(drumGeo(0.3, 0.05), gold, { parent: g }); cyl(0.05, 0.05, 0.36, gold, { y: 0.2, parent: g }, 16); k.softShadow(root, g.position.x, g.position.z, 1.3, 1.3, 0.4); k.block(g.position.x, g.position.z, 0.34, 0); }
  k.nav.rect(W / 2 - 0.95, 1.0, W / 2, 3.1, 1);

  // ----- the round table in the middle, dressed in cloth -----
  const cz = -1.0, R = narrow ? 1.1 : 1.35, skirt = new THREE.CylinderGeometry(R, R * 1.07, 0.74, 220, 6, true), sa = skirt.attributes.position;
  for (let i = 0; i < sa.count; i++) { const a = Math.atan2(sa.getZ(i), sa.getX(i)), v = 0.5 - sa.getY(i) / 0.74, q = 1 + Math.sin(a * 34) * 0.022 * v + Math.sin(a * 11) * 0.012 * v; sa.setX(i, sa.getX(i) * q); sa.setZ(i, sa.getZ(i) * q); } skirt.computeVertexNormals();
  mesh(skirt, std(0xf7dfe2, { roughness: 0.9, side: THREE.DoubleSide }), { y: 0.38, z: cz, parent: root }); mesh(drumGeo(R + 0.01, 0.05, 0.02), white, { y: 0.74, z: cz, parent: root }); mesh(new THREE.TorusGeometry(R + 0.01, 0.014, 8, 100), gold, { y: 0.765, z: cz, rx: Math.PI / 2, cast: false, parent: root });
  k.softShadow(root, 0, cz, R * 3.1, R * 3.1, 0.45, { color: 0x4a1f2c }); k.block(0, cz, R, 1.5);
  const hx = R * 0.5; for (const [x, h] of [[-hx, 0.3], [hx, 0.16]]) { mesh(drumGeo(R * 0.36, h, 0.03), x < 0 ? rose : white, { x, y: 0.79, z: cz + 0.22, parent: root }); mesh(drumGeo(R * 0.38, 0.02, 0.008), gold, { x, y: 0.79 + h, z: cz + 0.22, parent: root }); }
  k.hero(0, { x: -hx, y: 1.11, z: cz + 0.22, h: 0.62, mw: 0.78 }, narrow ? [0, -0.32, 0.47] : [0, -0.33, 0.57], { away: R + 0.9, w: narrow ? 0.46 : 0.54, sparks: 10 });
  k.hero(1, { x: hx, y: 0.97, z: cz + 0.22, h: 1.0, mw: 0.6 }, narrow ? [0.0, -0.18, 0.47] : [0.02, -0.19, 0.57], { away: R + 0.9, w: narrow ? 0.46 : 0.54, sparks: 10 });
  bouquet(root, 0, 0.79, cz - R * 0.5, { s: 1.35, r, n: 16, colors: [0xf6c7ce, 0xfff3ef, 0xe8a3b0, 0xfbdcdc], vase: gold });
  // fallen petals
  const pg = new THREE.CircleGeometry(0.05, 10); pg.scale(1, 0.7, 1); const pi = new THREE.InstancedMesh(pg, std(0xffffff, { side: THREE.DoubleSide, roughness: 0.8 }), 46), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1), c = new THREE.Color(); pi.userData.keep = true;
  for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = R * 1.12 + r() * 0.9; q.setFromEuler(e.set(-Math.PI / 2 + (r() - 0.5) * 0.4, 0, r() * 6)); M.compose(p.set(Math.cos(a) * d, 0.018, cz + Math.sin(a) * d), q, s1); pi.setMatrixAt(i, M); pi.setColorAt(i, c.set([0xf3b9c3, 0xfbdadc, 0xe9a0ae][i % 3])); } root.add(pi);

  // ----- light -----
  globes(k, [[-1.5, 3.2, 1.7, 0.15], [1.5, 3.2, 1.7, 0.15]], gold, glow(0xfff0e4, 1.4));
  const o = { color: 0xffeadb, beam: 0.05, angle: 0.24, body: 0xfffaf6 };
  k.spot([-1.9, H - 0.9, cz + 1.9], [-hx, 1.2, cz + 0.2], { ...o, power: 34 }); k.spot([1.9, H - 0.9, cz + 1.9], [hx, 1.2, cz + 0.2], { ...o, power: 34 }); k.spot([0, H - 0.9, z0 + 2.4], [0, 1.3, z0 + 0.4], { ...o, power: 26 });
}
