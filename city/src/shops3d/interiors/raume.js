// RAUME: a small conservatory. Blush limewash walls under a glass roof with daylight and hanging ivy,
// oak apothecary shelves, a travertine table with yuja fruit and a sage-tiled basin.
import * as THREE from 'three';
import { mesh, box, cyl, ball } from '../../common.js';
import { textCanvas } from '../../seongsu/util.js';
import { leaves, ivy, plant, leafShadow } from '../foliage.js';

const EAVE = 4.3, RIDGE = 5.7;
export const look = { W: 9.2, D: 10.6, H: EAVE, camTop: 4.7, door: 0x9fb39c, sky: 0xdff0ff, hemi: 1.0, hemiTop: 0xf6fbff, hemiLow: 0xf3d8d0, sun: 2.1, sunColor: 0xfff1da, sunAt: [4.2, 9, 3.4], env: 0.4, exposure: 0.95, mirror: { k: 0.2, blur: 2 }, shade: 0.2, shadeColor: 0x6a3c36, spark: 0xffe6b0 };

export function materials(k) {
  const { W, D, H, tex, std } = k;
  const lime = (rx, ry) => { const t = tex('shop_lime', rx, ry, { mirror: true }); return std(0xfff4f0, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.95 }); };
  return { floor: new THREE.MeshPhysicalMaterial({ map: tex('shop_terr', W / 2.6, D / 2.6, { mirror: true }), roughness: 0.28, clearcoat: 0.5, clearcoatRoughness: 0.15 }), back: lime(W / 4, H / 4), left: lime(D / 4, H / 4), right: lime(D / 4, H / 4), front: lime(1.4, 1.2) };
}

export function build(k) {
  const { W, D, H, root, std, glow, tex, r, label, narrow } = k;
  const white = std(0xffffff, { roughness: 0.45 }), oakT = tex('shop_oak', 1, 1, { mirror: true }), oak = std(0xffffff, { map: oakT, roughness: 0.55 }), led = glow(0xffe9c8, 1.5), brass = std(0xcf9f4c, { metalness: 0.95, roughness: 0.26 }), sageM = std(0xa9bda3, { roughness: 0.7 });

  // ----- glass roof -----
  for (const s of [-1, 1]) { const g = new THREE.Shape(); g.moveTo(-W / 2, 0); g.lineTo(W / 2, 0); g.lineTo(0, RIDGE - EAVE); g.closePath(); const o = mesh(new THREE.ShapeGeometry(g), k.M.front, { y: H, z: s * D / 2, ry: s > 0 ? Math.PI : 0, cast: false, parent: root }); o.geometry.attributes.uv.array.forEach((v, i, a) => (a[i] = v / 4)); }
  const sky = tex('shop_sky'); mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }), { y: 10.5, rx: Math.PI / 2, cast: false, receive: false, parent: root });
  const sl = Math.hypot(W / 2, RIDGE - EAVE), an = Math.atan2(RIDGE - EAVE, W / 2), pane = new THREE.MeshPhysicalMaterial({ color: 0xf2fbff, roughness: 0.04, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * W / 4, (EAVE + RIDGE) / 2, 0); g.rotation.z = -s * an; root.add(g);
    mesh(new THREE.PlaneGeometry(sl, D), pane, { rx: Math.PI / 2, cast: false, receive: false, parent: g });
    for (let i = 0; i <= 8; i++) box(sl, 0.13, 0.055, white, { z: -D / 2 + i * D / 8, parent: g });
    for (const x of [-sl / 6, sl / 6]) box(0.045, 0.07, D, white, { x, parent: g });
    box(0.22, 0.2, D, white, { x: s * sl / 2 * 1, y: -0.02, cast: false, parent: g });
  }
  box(0.12, 0.2, D, white, { y: RIDGE - 0.02, parent: root });

  // ----- back wall: the name in a round plaster frame with a halo, plants below -----
  const z = -D / 2, R = 1.32, cy = 3.0;
  const hl = textCanvas(256, 256, (g) => { const q = g.createRadialGradient(128, 128, 78, 128, 128, 128); q.addColorStop(0, 'rgba(255,238,205,1)'); q.addColorStop(0.35, 'rgba(255,232,200,.55)'); q.addColorStop(1, 'rgba(255,232,200,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
  mesh(new THREE.PlaneGeometry(R * 3.1, R * 3.1), new THREE.MeshBasicMaterial({ map: hl, transparent: true, depthWrite: false, toneMapped: false }), { y: cy, z: z + 0.02, cast: false, receive: false, parent: root });
  mesh(new THREE.CylinderGeometry(R, R, 0.12, 80), std(0xfbe6df, { roughness: 0.9, emissive: 0xfbe6df, emissiveIntensity: 0.15 }), { y: cy, z: z + 0.12, rx: Math.PI / 2, parent: root });
  mesh(new THREE.TorusGeometry(R - 0.05, 0.055, 14, 100), white, { y: cy, z: z + 0.19, parent: root }); mesh(new THREE.TorusGeometry(R - 0.17, 0.02, 10, 100), white, { y: cy, z: z + 0.19, parent: root });
  const sign = label(2.1, 1.05, 330, (g, w) => { g.fillStyle = '#174a36'; g.textAlign = 'center'; g.font = `400 184px ${k.SERIF}`; g.fillText('RAUME', w / 2, 200, w * 0.95); g.font = `400 54px ${k.SERIF}`; g.fillText('Cerafit Time', w / 2, 282); }); sign.position.set(0, cy + 0.02, z + 0.2); root.add(sign);
  const bx = 5.4; box(bx, 0.78, 0.62, sageM, { x: -1.0, y: 0.39, z: z + 0.36, parent: root }); box(bx + 0.06, 0.05, 0.68, sageM, { x: -1.0, y: 0.79, z: z + 0.36, parent: root }); box(bx - 0.12, 0.03, 0.5, std(0x5a4636, { roughness: 1 }), { x: -1.0, y: 0.815, z: z + 0.36, cast: false, parent: root }); k.blockWall('back', 1.1);
  const L = [];
  for (let i = 0; i < 11; i++) { const x = -3.5 + i * 0.5 + r() * 0.15; L.push(...plant(x, 0.8, z + 0.3 + r() * 0.14, r, i % 3 === 1 ? { kind: 'palm', h: i < 2 || i > 8 ? 1.35 : 0.72, n: 10, size: 0.2 } : { kind: 'bush', h: i < 2 || i > 8 ? 1.0 : 0.55, n: 13, size: 0.24 })); }
  // ivy along the eaves and down the corners
  const e = W / 2 - 0.18;
  L.push(...ivy([-e, H + 0.1, -D / 2 + 0.2], [-e, H + 0.1, 1.5], r, { strands: k.lite ? 16 : 26, len: 0.55, out: [1, 0, 0] }), ...ivy([e, H + 0.1, -D / 2 + 0.2], [e, H + 0.1, 1.5], r, { strands: k.lite ? 16 : 26, len: 0.62, out: [-1, 0, 0] }));
  for (const s of [-1, 1]) L.push(...ivy([s * e, H + 0.15, z + 0.25], [s * 1.9, RIDGE - 0.75, z + 0.25], r, { strands: 17, len: 1.35, out: [0, 0, 1] }));
  leaves(root, L, r);
  const s1 = leafShadow(5, 4.2, 0.26); s1.position.set(2.1, 2.3, z + 0.025); root.add(s1); const s2 = leafShadow(6, 4.2, 0.2); s2.position.set(-W / 2 + 0.6, 0.012, 1.8); s2.rotation.set(-Math.PI / 2, 0, 0.6); s2.position.x = 1.6; root.add(s2);

  // ----- left wall: oak shelves -----
  k.shelf(k.wall('left'), { x: -0.45, w: 7.4, units: 3, y0: 0.85, rowH: 0.76, rows: 4, depth: 0.46, bay: 1.15, back: ['#fff3e0', '#e9c79c'], backGlow: 0.55, shelfM: oak, ledM: led, sideM: oak, baseM: oak });
  k.blockWall('left', 0.95);

  // ----- right wall: framed posters and the tiled basin -----
  const right = k.wall('right');
  [[0, 1, 0.79, 'Yuja Glow', '#6b2a1a'], [1, 2, 0.76, 'Booster Serum', '#7a2f22'], [2, 3, 0.795, 'Glow Oil Mist', '#1f4434']].forEach(([i, bg, py, title, ink], n) => k.poster(right, i, { x: 2.6 - n * 1.95, y: 2.35, w: 1.4, h: 2.1, bg: `/brands/posters/raume-${bg}.jpg`, py, size: 0.45, title, sub: 'RAUME', ink, frame: oak, titleY: 0.14 }));
  const tl = tex('shop_sage', 1, 1), tile = new THREE.MeshPhysicalMaterial({ map: tl, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 }), bz = z + 1.95, sx = W / 2 - 0.45;
  mesh(new THREE.BoxGeometry(0.9, 0.95, 1.7), tile, { x: sx, y: 0.475, z: bz, parent: root }); box(0.98, 0.07, 1.78, std(0xffffff, { map: tex('shop_trav', 0.5, 0.5, { mirror: true }), roughness: 0.6 }), { x: sx, y: 0.98, z: bz, parent: root });
  mesh(new THREE.PlaneGeometry(1.7, 1.7), tile, { x: W / 2 - 0.02, y: 1.86, z: bz, ry: -Math.PI / 2, cast: false, parent: root });
  mesh(new THREE.LatheGeometry([[0.001, 0.03], [0.2, 0.03], [0.31, 0.12], [0.34, 0.2], [0.36, 0.2], [0.33, 0.1], [0.22, 0], [0.001, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide }), { x: sx, y: 1.01, z: bz, parent: root });
  const tap = new THREE.CatmullRomCurve3([[0.36, 0, 0], [0.36, 0.42, 0], [0.28, 0.54, 0], [0.12, 0.54, 0], [0.05, 0.44, 0]].map((v) => new THREE.Vector3(...v))); mesh(new THREE.TubeGeometry(tap, 30, 0.022, 10), brass, { x: sx, y: 1.01, z: bz, parent: root });
  mesh(new THREE.TorusGeometry(0.42, 0.03, 12, 60), brass, { x: W / 2 - 0.06, y: 2.15, z: bz, ry: Math.PI / 2, parent: root }); mesh(new THREE.CircleGeometry(0.41, 60), std(0xeaf3f4, { metalness: 1, roughness: 0.06, envMapIntensity: 1.6 }), { x: W / 2 - 0.05, y: 2.15, z: bz, ry: -Math.PI / 2, cast: false, parent: root });
  k.softShadow(root, sx, bz, 1.9, 2.8, 0.35); k.nav.rect(W / 2 - 1.3, bz - 1.2, W / 2, bz + 1.2, 1);

  // ----- travertine table -----
  const cz = -1.3, tw = narrow ? 2.5 : 3.2, td = 1.5, th = 0.8, stone = std(0xffffff, { map: tex('shop_trav', 0.8, 0.8, { mirror: true }), roughness: 0.75 }), side = std(0xffffff, { map: tex('shop_trav', 1, 0.5, { mirror: true }), roughness: 0.75 });
  const edge = []; for (let i = 0; i < 180; i++) { const a = i / 180 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.abs(c) ** 4 + Math.abs(s) ** 4, -0.25), w = 1 + Math.sin(a * 7) * 0.012 + Math.sin(a * 3 + 1) * 0.018 + (r() - 0.5) * 0.004; edge.push(new THREE.Vector2(c * q * tw / 2 * w, s * q * td / 2 * w)); }
  mesh(new THREE.ExtrudeGeometry(new THREE.Shape(edge), { depth: 0.13, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 2 }), stone, { y: th - 0.155, z: cz, rx: -Math.PI / 2, parent: root });
  for (const s of [-1, 1]) box(0.5, th - 0.14, td * 0.62, side, { x: s * tw * 0.27, y: (th - 0.14) / 2, z: cz, parent: root });
  k.softShadow(root, 0, cz, tw * 1.7, td * 2.1, 0.5, { color: 0x3a201a }); for (const x of [-tw / 3, 0, tw / 3]) k.block(x, cz, td / 2 + 0.05, 1.5);
  const slab = (x, zz, w, h, d, ry = 0) => box(w, h, d, side, { x, y: th + h / 2, z: cz + zz, ry, parent: root });
  slab(0, -0.22, 0.72, 0.3, 0.52, 0.08); const px = tw * 0.33; slab(-px, 0.12, 0.62, 0.13, 0.5, -0.1); slab(px - 0.08, 0.12, 0.62, 0.13, 0.5, 0.12);
  k.hero(0, { x: 0, y: th + 0.3, z: cz - 0.22, h: 0.86, mw: 0.56 }, narrow ? [0, -0.3, 0.44] : [0.53, -0.3, 0.42], { away: 2.1 });
  k.hero(1, { x: -px, y: th + 0.13, z: cz + 0.12, ry: 0.1, h: 0.86, mw: 0.5 }, [0.22, -0.13, 0.42], { away: 1.8 });
  k.hero(2, { x: px - 0.08, y: th + 0.13, z: cz + 0.12, ry: -0.1, h: 0.9, mw: 0.5 }, [0.2, -0.13, 0.42], { away: 1.8 });
  const yuja = std(0xf6b91c, { roughness: 0.55 }), Y = [];
  for (const [x, zz, s] of [[-0.5, -0.3, 0.12], [-0.42, 0.0, 0.1], [0.98, -0.38, 0.12], [0.76, -0.42, 0.095], [-1.2, -0.38, 0.11]]) if (Math.abs(x) < tw / 2 - 0.15) { const g = new THREE.SphereGeometry(s, 28, 20), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const f = 1 + Math.sin(a.getX(i) * 90) * Math.sin(a.getY(i) * 80) * Math.sin(a.getZ(i) * 85) * 0.03; a.setXYZ(i, a.getX(i) * f, a.getY(i) * f * 0.88, a.getZ(i) * f); } g.computeVertexNormals(); mesh(g, yuja, { x, y: th + s * 0.88, z: cz + zz, parent: root }); Y.push([x, th + s * 1.72, cz + zz, 1.2, r() * 6, 0, 0.14], [x, th + s * 1.72, cz + zz, 1.4, r() * 6, 0, 0.11]); k.softShadow(root, x, cz + zz, s * 3.2, s * 3.2, 0.4, { y: th + 0.004 }); }
  leaves(root, Y, r);

  // ----- light -----
  const o = { color: 0xfff0d8, beam: 0.045, angle: 0.24, body: 0xffffff };
  k.spot([0, EAVE + 0.4, cz + 1.7], [0, 1.5, cz - 0.2], { ...o, power: 34 }); k.spot([-1.9, EAVE + 0.3, cz + 1.4], [-px, 1.2, cz + 0.1], { ...o, power: 34 }); k.spot([1.9, EAVE + 0.3, cz + 1.4], [px, 1.2, cz + 0.1], { ...o, power: 34 });
  cyl(0.02, 0.02, W, white, { y: EAVE + 0.45, z: cz + 1.6, rz: Math.PI / 2, cast: false, parent: root }, 8);
  const ray = textCanvas(128, 256, (g) => { const a = g.createLinearGradient(0, 0, 128, 0); a.addColorStop(0, 'rgba(255,255,255,0)'); a.addColorStop(0.5, '#fff'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 256); g.globalCompositeOperation = 'destination-in'; const b = g.createLinearGradient(0, 0, 0, 256); b.addColorStop(0, '#fff'); b.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = b; g.fillRect(0, 0, 128, 256); });
  const sh = new THREE.MeshBasicMaterial({ map: ray, color: 0xfff6e2, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }); // sunbeams
  for (const x of [-0.6, 0.9, 2.2]) mesh(new THREE.PlaneGeometry(1.1, 6.5), sh, { x, y: 2.7, z: -3.2 + x * 0.3, rz: -0.55, cast: false, receive: false, parent: root }).renderOrder = 4;
  void ball;
}
