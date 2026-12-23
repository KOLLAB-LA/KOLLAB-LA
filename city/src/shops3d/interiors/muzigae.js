// Muzigae Mansion: the salon of a silver mansion. Chrome, rippled mirrors and clear ice,
// after the brand's squeezed-glass tubes. All eleven Icy Glow shades stand on one long block of ice.
import * as THREE from 'three';
import { mesh, box, cyl, ball } from '../../common.js';
import { marble, wash, panelled, cornice, drumGeo, wavyFrame, logoPlane, archShape } from './parts.js';

export const look = { W: 9.2, D: 10.6, H: 5.0, door: 0xd5d5dc, sky: 0xf1eff5, hemi: 0.85, hemiTop: 0xffffff, hemiLow: 0xe2dce8, sun: 1.35, sunColor: 0xfffaf6, env: 0.62, exposure: 0.95, mirror: { k: 0.36, blur: 1.2 }, shade: 0.26, shadeColor: 0x3a3346, spark: 0xffffff };

export function materials(k) {
  const { W, D, std, r } = k, f = marble(r, { base: '#e9e6ee', vein: '120,110,140', k: 1.4 }); f.repeat.set(W / 4, D / 4);
  const wall = () => { const t = wash('#f4f2f8', '#e4e0ea', '#d3cddc'); return std(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.75 }); };
  return { floor: new THREE.MeshPhysicalMaterial({ map: f, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05 }), back: wall(), left: wall(), right: wall(), front: wall(), ceil: std(0xffffff, { roughness: 0.9, emissive: 0xf8f5fb, emissiveIntensity: 0.32 }) };
}

// A block whose faces are dented like squeezed glass.
function crumpled(w, h, d, r, k = 0.03) {
  const g = new THREE.BoxGeometry(w, h, d, 14, 18, 14), a = g.attributes.position, s = [r() * 9, r() * 9, r() * 9];
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), top = Math.abs(y) > h / 2 - 0.001 ? 0 : 1, n = Math.sin(x * 9 + y * 7 + s[0]) * Math.sin(y * 11 - z * 6 + s[1]) + 0.6 * Math.sin(z * 13 + y * 5 + s[2]); a.setXYZ(i, x + Math.sign(x) * n * k * top, y, z + Math.sign(z) * n * k * top); }
  g.computeVertexNormals(); return g;
}

export function build(k) {
  const { W, D, H, root, std, glow, r, narrow } = k;
  const white = std(0xfaf9fc, { roughness: 0.4 }), chrome = std(0xe3e3ea, { metalness: 1, roughness: 0.12, envMapIntensity: 1.5 }), silver = std(0xcfced8, { metalness: 0.9, roughness: 0.3 }), plate = new THREE.MeshPhysicalMaterial({ color: 0xf1eff6, roughness: 0.12, clearcoat: 1 }), led = glow(0xffffff, 1.4), ink = std(0x17151c, { roughness: 0.3 });
  const ice = new THREE.MeshPhysicalMaterial({ color: 0xf1ecf6, roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.5, envMapIntensity: 2.2, side: THREE.DoubleSide }), core = std(0xffffff, { roughness: 0.3, transparent: true, opacity: 0.45 });
  const photo = (f) => { const t = new THREE.TextureLoader().load(`/brands/muzigae/${f}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return std(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.45, roughness: 0.3 }); };
  const find = (n) => k.list.findIndex((p) => p.handle.endsWith('newsku_' + n));
  cornice(k, white, led);

  // ----- back wall: the arched name plate between two rippled mirrors -----
  const back = k.wall('back'); panelled(back, white, W, H, { n: 5 });
  const aw = 3.5, ah = 4.05, lit = wash('#ffffff', '#fdf3f6', '#efd3dd');
  mesh(new THREE.ShapeGeometry(archShape(aw, ah), 48), new THREE.MeshBasicMaterial({ map: lit }), { z: 0.08, cast: false, parent: back }).geometry.attributes.uv.array.forEach((v, i, a) => (a[i] = i % 2 ? v / ah : 0.5));
  const ring = archShape(aw + 0.24, ah + 0.12); ring.holes.push(archShape(aw, ah)); mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 48 }), chrome, { parent: back });
  const sign = logoPlane(2.7, 1.2, '/brands/muzigae-logo.png', '#17151c'); sign.position.set(0, 2.98, 0.11); back.add(sign);
  // vanity: the eye palettes and the mirror oil paper lie here
  box(3.3, 0.1, 0.72, plate, { y: 0.98, z: 0.44, parent: back }); box(3.1, 0.9, 0.6, white, { y: 0.47, z: 0.4, parent: back }); for (let i = 0; i < 3; i++) { box(0.94, 0.7, 0.02, white, { x: (i - 1) * 1.0, y: 0.52, z: 0.71, parent: back }); ball(0.045, chrome, { x: (i - 1) * 1.0, y: 0.7, z: 0.75, parent: back }, 20); }
  for (const s of [-1, 1]) wavyFrame(back, 1.35, 2.7, photo(s < 0 ? 'objet-liquid' : 'twist-pot'), chrome, { x: s * 3.2, y: 2.35, z: 0.09, t: 0.075, n: 11, a: 0.035 });
  k.blockWall('back', 1.1);
  [126, 123, 124, 125].forEach((n, j) => { const i = find(n); if (i > 2) k.hero(i, { x: (j - 1.5) * 0.8, y: 1.03, z: -D / 2 + 0.42, h: 0.5, mw: 0.5 }, [0.1, -0.1, 0.36], { away: 1.5, w: 0.36, sparks: 4 }); });

  // ----- left wall: every shade on lit chrome shelves -----
  const left = k.wall('left'); panelled(left, white, D, H, { n: 5 });
  k.shelf(left, { x: -0.35, w: 7.2, units: 4, y0: 0.85, rowH: 0.76, rows: 4, depth: 0.42, bay: 0.6, tagW: 0.3, back: ['#ffffff', '#dcd5e4'], shelfM: silver, ledM: led, sideM: chrome, baseM: white }); k.blockWall('left', 0.95);

  // ----- right wall: the Icy Glow bar -----
  const right = k.wall('right'); panelled(right, white, D, H, { n: 5 });
  const bl = 6.4, bz = -0.75, bx = W / 2 - 0.45;
  mesh(new THREE.BoxGeometry(0.72, 0.5, bl), white, { x: bx, y: 0.25, z: bz, parent: root }); box(0.76, 0.05, bl + 0.04, chrome, { x: bx, y: 0.52, z: bz, parent: root });
  for (let i = 0; i < 5; i++) { const L = bl / 5; mesh(crumpled(0.66, 0.4, L - 0.03, r, 0.018), ice, { x: bx, y: 0.75, z: bz - bl / 2 + L * (i + 0.5), cast: false, parent: root }).renderOrder = 3; } box(0.5, 0.36, bl - 0.2, core, { x: bx, y: 0.74, z: bz, cast: false, parent: root }); box(0.03, 0.03, bl - 0.1, led, { x: bx - 0.37, y: 0.555, z: bz, cast: false, parent: root });
  k.blockWall('right', 1.15, bz - bl / 2 - 0.2, bz + bl / 2 + 0.2);
  [...Array(11).keys()].map((j) => find(104 + j)).filter((i) => i > 2).forEach((i, j, all) => k.hero(i, { x: bx - 0.02, y: 0.955, z: bz - bl / 2 + 0.36 + j * (bl - 0.72) / Math.max(1, all.length - 1), ry: -Math.PI / 2, h: 0.72, mw: 0.3 }, [0, -0.24, 0.36], { away: 1.4, w: 0.34, sparks: 3 }));
  [['icy-glow', 2.65], ['objet-liquid-001', 0.75], ['icy-glow-08', -1.15]].forEach(([f, x]) => wavyFrame(right, 1.55, 1.55, photo(f), chrome, { x, y: 2.95, z: 0.09, t: 0.06, n: 12, a: 0.028, p: 5 }));
  const cap = k.label(1.5, 0.34, 260, (g, w, h) => { g.fillStyle = '#17151c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 66px ${k.SERIF}`; g.fillText('Icy Glow', w / 2, h / 2); }); cap.position.set(2.65, 1.94, 0.05); right.add(cap);

  // ----- three blocks of ice in the middle -----
  const cz = -1.35, R = narrow ? 1.25 : 1.6; mesh(drumGeo(R, 0.14, 0.04), chrome, { z: cz, parent: root }); mesh(drumGeo(R - 0.1, 0.05, 0.02), white, { y: 0.13, z: cz, parent: root }); k.softShadow(root, 0, cz, R * 3, R * 3, 0.45, { color: 0x2a2436 }); k.block(0, cz, R, 1.6);
  const hx = R * 0.58; for (const [x, z, w, h] of [[0, -0.48, 0.74, 0.95], [-hx, 0.35, 0.66, 0.6], [hx, 0.35, 0.66, 0.6]]) { mesh(crumpled(w, h, w, r, 0.024), ice, { x, y: 0.18 + h / 2, z: cz + z, parent: root }).renderOrder = 3; mesh(new THREE.BoxGeometry(w * 0.72, h * 0.94, w * 0.72), core, { x, y: 0.18 + h / 2, z: cz + z, cast: false, parent: root }); box(w + 0.05, 0.03, w + 0.05, plate, { x, y: 0.195 + h, z: cz + z, parent: root }); }
  k.hero(0, { x: 0, y: 1.15, z: cz - 0.48, h: 1.0, mw: 0.6 }, narrow ? [0, -0.32, 0.47] : [0.02, -0.34, 0.47], { away: R + 1.3, w: 0.46 });
  k.hero(1, { x: -hx, y: 0.8, z: cz + 0.35, ry: 0.1, h: 0.95, mw: 0.5 }, [0, -0.3, 0.43], { away: R + 0.6, w: 0.46 }); k.hero(2, { x: hx, y: 0.8, z: cz + 0.35, ry: -0.1, h: 0.95, mw: 0.5 }, [0, -0.3, 0.43], { away: R + 0.6, w: 0.46 });
  // glossy black and silver poufs near the door
  for (const [x, z, s, m] of [[-3.55, 3.3, 0.4, ink], [3.55, 3.3, 0.4, silver], [3.75, 4.1, 0.3, ink]]) { const b = mesh(new THREE.SphereGeometry(s, 32, 24), m, { x, y: s * 0.62, z, parent: root }); b.scale.y = 0.62; k.softShadow(root, x, z, s * 3.2, s * 3.2, 0.45); k.block(x, z, s, 0); }

  // ----- a chandelier of glass drops -----
  const ch = new THREE.Group(); ch.position.set(0, H - 0.02, cz + 0.1); root.add(ch); cyl(0.62, 0.62, 0.05, chrome, { y: -0.03, cast: false, parent: ch }, 48);
  const drop = new THREE.SphereGeometry(0.09, 18, 14), da = drop.attributes.position; for (let i = 0; i < da.count; i++) { const y = da.getY(i); if (y > 0) da.setXYZ(i, da.getX(i) * (1 - y * 7), y * 2.1, da.getZ(i) * (1 - y * 7)); } drop.computeVertexNormals();
  const gl = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.5, clearcoat: 1, iridescence: 0.8, envMapIntensity: 2.6 }), N = k.lite ? 34 : 60, inst = new THREE.InstancedMesh(drop, gl, N), M = new THREE.Matrix4(); inst.userData.keep = true;
  for (let i = 0; i < N; i++) { const a = i * 2.4, q = Math.sqrt(i / N) * 0.56, y = -0.35 - (1 - q / 0.56) * 0.75 - r() * 0.22, x = Math.cos(a) * q, z = Math.sin(a) * q; M.makeTranslation(x, y, z); inst.setMatrixAt(i, M); box(0.004, -y - 0.1, 0.004, silver, { x, y: y / 2, z, cast: false, parent: ch }); } ch.add(inst);
  const pl = new THREE.PointLight(0xfff4f8, 6, 7, 1.6); pl.position.set(0, H - 0.9, cz + 0.1); root.add(pl); k.sparkleAt({ x: 0, y: H - 1.4, z: cz + 0.6, w: 1.2, h: 0.9, n: 9, size: 1.2 });
  const o = { color: 0xfffafc, beam: 0.05, angle: 0.24, body: 0xe3e3ea };
  k.spot([-0.9, H - 0.2, cz + 1.9], [0, 1.6, cz - 0.4], { ...o, power: 34 }); k.spot([-2.2, H - 0.2, cz + 1.4], [-hx, 1.1, cz + 0.35], { ...o, power: 34 }); k.spot([2.2, H - 0.2, cz + 1.4], [hx, 1.1, cz + 0.35], { ...o, power: 34 });
}
