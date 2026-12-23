// ShaiShaiShai: a deep green and white skincare parlour. White panelled walls and a checkerboard marble floor,
// and an ingredient bar (banana, coffee, aloe, vitamin C, milk) that tells what each line is made around.
import * as THREE from 'three';
import { mesh, box, cyl, ball } from '../../common.js';
import { textCanvas } from '../../seongsu/util.js';
import { leaves, plant } from '../foliage.js';
import { marble, wash, panelled, cornice, drumGeo, lathe, globes, logoPlane } from './parts.js';

export const look = { W: 9.2, D: 10.6, H: 4.9, door: 0x1f4f49, sky: 0xeef6f3, hemi: 0.85, hemiTop: 0xffffff, hemiLow: 0xdce9e2, sun: 1.35, sunColor: 0xfff6e8, env: 0.42, exposure: 0.95, mirror: { k: 0.24, blur: 1.6 }, shade: 0.22, shadeColor: 0x12332f, spark: 0xffffff };

export function materials(k) {
  const { W, D, std, r } = k, f = marble(r, { check: '#2b5e56', n: 4 }); f.repeat.set(W / 2.8, D / 2.8);
  const wall = () => { const t = wash('#ffffff', '#f7faf8', '#e6efea'); return std(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.8 }); };
  return { floor: new THREE.MeshPhysicalMaterial({ map: f, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.08 }), back: wall(), left: wall(), right: wall(), front: wall(), ceil: std(0xffffff, { roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0.32 }) };
}

export function build(k) {
  const { W, D, H, root, std, glow, r, label, narrow, B } = k;
  const white = std(0xfdfefd, { roughness: 0.45 }), green = new THREE.MeshPhysicalMaterial({ color: 0x1f4f49, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.15 }), brass = std(0xd2a560, { metalness: 0.95, roughness: 0.24 }), led = glow(0xfff4e0, 1.5);
  const mt = marble(r, {}), stone = new THREE.MeshPhysicalMaterial({ map: mt, roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.08 });
  cornice(k, white, led);

  // ----- back wall: green fluted niche with the logo over the ingredient bar -----
  const back = k.wall('back'), nw = 4.5, nh = 3.55;
  panelled(back, white, W, H, { n: 5 });
  const fl = textCanvas(256, 8, (g) => { for (let i = 0; i < 8; i++) { const q = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); q.addColorStop(0, '#12332f'); q.addColorStop(0.45, '#3a7a70'); q.addColorStop(1, '#173f3a'); g.fillStyle = q; g.fillRect(i * 32, 0, 32, 8); } }); fl.wrapS = THREE.RepeatWrapping; fl.repeat.set(5, 1);
  box(nw + 0.24, nh + 0.12, 0.1, brass, { y: 0.55 + nh / 2, z: 0.05, parent: back }); mesh(new THREE.PlaneGeometry(nw + 0.14, nh + 0.02), std(0xffffff, { map: fl, roughness: 0.4, emissive: 0xffffff, emissiveMap: fl, emissiveIntensity: 0.12 }), { y: 0.55 + nh / 2, z: 0.106, cast: false, parent: back });
  const sign = logoPlane(3.5, 0.56, '/brands/shaishaishai-logo.png', '#ffffff'); sign.position.set(0, 3.42, 0.15); back.add(sign);
  mesh(new THREE.PlaneGeometry(4.4, 1.7), new THREE.MeshBasicMaterial({ map: textCanvas(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 63); q.addColorStop(0, 'rgba(255,250,235,.55)'); q.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, toneMapped: false }), { y: 3.42, z: 0.13, cast: false, receive: false, parent: back });
  box(nw + 0.3, 0.95, 0.72, green, { y: 0.475, z: 0.4, parent: back }); box(nw + 0.42, 0.07, 0.82, stone, { y: 0.985, z: 0.42, parent: back }); box(nw + 0.32, 0.05, 0.74, brass, { y: 0.1, z: 0.41, cast: false, parent: back });
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.92; for (const s of [-1, 1]) { box(0.018, 0.62, 0.02, brass, { x: x + s * 0.39, y: 0.52, z: 0.768, cast: false, parent: back }); box(0.8, 0.018, 0.02, brass, { x, y: 0.52 + s * 0.31, z: 0.768, cast: false, parent: back }); } }
  // glass jars filled with what each line is named after
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xf4fffb, roughness: 0.03, transparent: true, opacity: 0.2, clearcoat: 1, envMapIntensity: 2, depthWrite: false, side: THREE.DoubleSide });
  const jar = (i, name, fill) => {
    const g = new THREE.Group(); g.position.set((i - 2) * 0.92, 1.02, 0.42); back.add(g);
    fill(g); const b = mesh(lathe([[0.001, 0.01], [0.27, 0.01], [0.29, 0.05], [0.29, 0.62], [0.24, 0.7], [0.24, 0.76]], 48), glass, { cast: false, receive: false, parent: g }); b.renderOrder = 4;
    mesh(drumGeo(0.255, 0.06, 0.015), brass, { y: 0.76, parent: g }); ball(0.05, brass, { y: 0.86, parent: g }, 16);
    const t = label(0.46, 0.2, 380, (c, w, h) => { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(0, 0, w, h, 14); c.fill(); c.fillStyle = B.ink; c.font = `800 34px ${k.SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, w / 2, h / 2 + 2, w - 16); }); t.position.set(0, 0.3, 0.3); g.add(t);
  };
  const heap = (g, geo, m, n, rad, top, spin = true) => { const o = new THREE.InstancedMesh(geo, m, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1); for (let i = 0; i < n; i++) { const a = r() * 6.28, R = Math.sqrt(r()) * rad; e.set(spin ? r() * 6 : 0, r() * 6, spin ? r() * 6 : 0); M.compose(p.set(Math.cos(a) * R, 0.05 + (i / n) * top, Math.sin(a) * R), q.setFromEuler(e), s); o.setMatrixAt(i, M); } o.userData.keep = true; g.add(o); };
  const yellow = std(0xffd23f, { roughness: 0.5 }), brown = std(0x5a3421, { roughness: 0.4 }), bananaG = new THREE.TorusGeometry(0.17, 0.045, 10, 18, 2.1), bean = new THREE.SphereGeometry(0.042, 10, 8); bean.scale(1, 0.62, 0.7);
  jar(0, 'Banana', (g) => heap(g, bananaG, yellow, 13, 0.1, 0.42)); jar(1, 'Caffeine', (g) => heap(g, bean, brown, k.lite ? 160 : 300, 0.25, 0.5));
  const aloeG = new THREE.ConeGeometry(0.05, 0.6, 8); aloeG.scale(1, 1, 0.45); jar(2, 'Aloe PDRN', (g) => { for (let i = 0; i < 11; i++) { const a = i * 2.4, q = 0.04 + (i % 3) * 0.045; mesh(aloeG, std(i % 2 ? 0x6fa86a : 0x8bbf7e, { roughness: 0.45 }), { x: Math.cos(a) * q, y: 0.34, z: Math.sin(a) * q, rz: -Math.cos(a) * 0.24, rx: Math.sin(a) * 0.24, cast: false, parent: g }); } });
  jar(3, 'Vita C', (g) => heap(g, new THREE.SphereGeometry(0.1, 18, 14), std(0xff9a2e, { roughness: 0.5 }), 17, 0.17, 0.48, false)); jar(4, 'Milky', (g) => { mesh(new THREE.CylinderGeometry(0.275, 0.265, 0.5, 40), std(0xfffaf4, { roughness: 0.25 }), { y: 0.28, cast: false, parent: g }); });
  k.blockWall('back', 1.15);
  // tall plants in brass pots at both ends
  const Lf = []; for (const s of [-1, 1]) { const x = s * (W / 2 - 0.75), z = -D / 2 + 0.75; mesh(lathe([[0.001, 0], [0.24, 0], [0.34, 0.5], [0.31, 0.5], [0.22, 0.44], [0.001, 0.44]], 40), green, { x, z, parent: root }); Lf.push(...plant(x, 0.4, z, r, { kind: 'palm', h: 2.1, n: 13, size: 0.3 })); k.softShadow(root, x, z, 1.7, 1.7, 0.4); k.block(x, z, 0.35, 0); }

  // ----- left wall: the full range in green cabinets -----
  const left = k.wall('left'); panelled(left, white, D, H, { n: 5 });
  k.shelf(left, { x: -0.35, w: 7.2, units: 3, y0: 0.85, rowH: 0.8, rows: 4, depth: 0.46, bay: 0.8, back: ['#ffffff', '#cfe0d6'], shelfM: white, ledM: led, sideM: green, baseM: green }); k.blockWall('left', 0.95);

  // ----- right wall: posters, one per ingredient, over a counter with the mask -----
  const right = k.wall('right'), find = (s) => k.list.findIndex((p) => p.handle.includes(s)); panelled(right, white, D, H, { n: 5 });
  [['banana-conceal', 'Banana', 'CONCEAL EYE CREAM', ['#fff3c0', '#ffd45c'], '#5b4300'], ['cooling-repair-ampoule', 'Aloe PDRN', 'COOLING REPAIR AMPOULE', ['#eef6ec', '#a9cdb2'], '#12332f'], ['vita-c', 'Caffeine Shot', 'VITA C TONING SERUM', ['#ffe9d2', '#ffb06a'], '#6b2f00']].forEach(([h, title, sub, colors, ink], n) => k.poster(right, find(h), { x: 2.55 - n * 2.0, y: 2.62, w: 1.45, h: 2.05, colors, py: 0.93, size: 0.58, title, sub, ink, frame: green, lamp: brass, titleY: 0.15 }));
  box(5.9, 0.88, 0.62, green, { x: 0.55, y: 0.44, z: 0.31, parent: right }); box(6.0, 0.06, 0.7, stone, { x: 0.55, y: 0.91, z: 0.34, parent: right }); box(5.92, 0.05, 0.64, brass, { x: 0.55, y: 0.09, z: 0.32, cast: false, parent: right });
  k.blockWall('right', 1.0, -3.7, 2.6);
  const row = ['urea-cream-gel-mask', 'gel-mask-sheet', 'skin-peel-pad', 'toning-booster', 'collagen-eye-cream'].map(find).filter((i) => i > 2);
  row.forEach((i, n) => k.hero(i, { x: W / 2 - 0.36, y: 0.94, z: -(2.7 - n * 1.12) + 0.3, ry: -Math.PI / 2, h: 0.62, mw: 0.46 }, [0.36, 0, 0.1], { away: 1.35, w: 0.32, sparks: 3 }));

  // ----- marble table in the middle -----
  const cz = -1.3, R = narrow ? 1.2 : 1.5;
  mesh(drumGeo(R * 0.8, 0.1), brass, { z: cz, parent: root }); const n = 44; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; cyl(R * 0.055, R * 0.055, 0.6, green, { x: Math.cos(a) * R * 0.74, y: 0.39, z: cz + Math.sin(a) * R * 0.74, parent: root }, 12); }
  mesh(new THREE.CylinderGeometry(R * 0.74, R * 0.74, 0.6, 48), green, { y: 0.39, z: cz, cast: false, parent: root }); mesh(drumGeo(R, 0.09, 0.03), stone, { y: 0.68, z: cz, parent: root });
  mesh(drumGeo(R * 0.44, 0.24), green, { y: 0.77, z: cz - R * 0.4, parent: root }); mesh(drumGeo(R * 0.47, 0.035, 0.012), brass, { y: 1.0, z: cz - R * 0.4, parent: root });
  k.softShadow(root, 0, cz, R * 3, R * 3, 0.5); k.block(0, cz, R, 1.6); const hx = R * 0.58;
  k.hero(0, { x: 0, y: 1.035, z: cz - R * 0.4, h: 1.0, mw: 0.6 }, narrow ? [0.02, -0.27, 0.6] : [0.42, 0, 0.16], { away: R + 1.3, w: narrow ? 0.44 : 0.52 });
  k.hero(1, { x: -hx - 0.05, y: 0.77, z: cz + R * 0.3, ry: 0.1, h: 0.8, mw: 0.56 }, narrow ? [0.12, 0, 0.42] : [0.4, 0, 0.3], { away: R + 0.5, w: narrow ? 0.44 : 0.52 });
  k.hero(2, { x: hx - 0.12, y: 0.77, z: cz + R * 0.3, ry: -0.1, h: 0.95, mw: 0.5 }, narrow ? [0.12, 0, 0.42] : [0.4, 0, 0.3], { away: R + 0.5, w: narrow ? 0.44 : 0.52 });
  // a hand of bananas beside the eye cream
  const hand = new THREE.Group(); hand.position.set(-R * 0.68, 0.79, cz - R * 0.42); hand.rotation.y = 0.5; root.add(hand); const bg = new THREE.TorusGeometry(0.3, 0.062, 12, 26, 1.9), tip = std(0x5a4526);
  for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.rotation.set(0, i * 0.34 - 0.5, 0); b.position.set(0.02 * i, 0.08, 0); hand.add(b); mesh(bg, yellow, { x: 0, y: 0.24, rz: Math.PI + 0.62, parent: b }); ball(0.05, tip, { x: Math.cos(Math.PI + 0.62) * 0.3, y: 0.24 + Math.sin(Math.PI + 0.62) * 0.3, parent: b }, 10); }
  leaves(root, Lf, r);

  // ----- light -----
  globes(k, [[-2.5, 3.75, -0.6, 0.24], [2.5, 3.75, -0.6, 0.24], [-1.9, 4.0, 1.9, 0.18], [1.9, 4.0, 1.9, 0.18]], brass, glow(0xfff3dc, 1.4));
  const o = { color: 0xfff1da, beam: 0.05, angle: 0.24, body: 0x1f4f49 };
  k.spot([0, H - 0.2, cz + 1.6], [0, 1.5, cz - 0.4], { ...o, power: 38 }); k.spot([-1.9, H - 0.2, cz + 1.2], [-hx, 1.0, cz + 0.4], { ...o, power: 38 }); k.spot([1.9, H - 0.2, cz + 1.2], [hx, 1.0, cz + 0.4], { ...o, power: 38 });
}
