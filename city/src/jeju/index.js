// JEJU: the fifth KOLLAB City village. A seaside island village from Chloe's reference (Dec 18): a white lighthouse on
// a rocky point, big JEJU letters, black basalt walls, dol hareubang statues, tangerine and palm trees, and six small
// houses (YOGA, CAMELLIA, GREEN TEA, VOLCANIC, SUNCARE, SPA greenhouse) along stone paths.
import * as THREE from 'three';
import { floraOn } from '../flora/index.js';
import { mat, box, mesh, cyl, ball, rng, paverTex, cobbleTex } from '../common.js';
import { textCanvas, fitFont, plasterTex } from '../seongsu/util.js';
import { glass, interiorMat, liveSign, screenTex, finish, stripeAwning } from '../seongsu/buildings.js';
import { lamp, bench, streetClock, liveBoard } from '../seongsu/props.js';
import { makeVillage, signMat, RIVER_Z, DOCK } from '../village/base.js';
import { CITY } from '../cities/jeju.js';

const basaltM = () => mat(0x34363a, { roughness: 1, flatShading: true });
function rock(parent, x, y, z, s, seed) {
  const r = rng(seed);
  const g = new THREE.IcosahedronGeometry(s, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.8 + r() * 0.4), p.getY(i) * (0.6 + r() * 0.4), p.getZ(i) * (0.8 + r() * 0.4));
  g.computeVertexNormals();
  return mesh(g, basaltM(), { x, y, z, ry: r() * 6, parent });
}

function signBoard(text, bg = '#ffffff', fg = '#2b2d30') {
  return textCanvas(512, 160, (g, w, h) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 22); g.fill();
    g.strokeStyle = '#6b5a48'; g.lineWidth = 8; g.stroke();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitFont(g, text, w - 70, 900, 84); g.fillText(text, w / 2, h / 2 + 4);
  });
}

function gable(w, d, rise, color) {
  const sh = new THREE.Shape(); sh.moveTo(-d / 2 - 0.35, 0); sh.lineTo(0, rise); sh.lineTo(d / 2 + 0.35, 0); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: w + 0.5, bevelEnabled: false }); geo.translate(0, 0, -(w + 0.5) / 2); geo.rotateY(Math.PI / 2);
  return mesh(geo, mat(color, { roughness: 0.8 }));
}

// One Jeju house (front = local +z).
function house(shop, seed) {
  const r = rng(seed);
  const g = new THREE.Group();
  const kind = shop.kind || 'tile';
  const w = kind === 'glass' ? 6.2 : 6.0, d = 5.0, H = kind === 'glass' ? 3.6 : 3.4, fz = d / 2;
  const flowers = [];
  let top = H;
  if (kind === 'glass') {
    const fr = mat(0x2f6f5e, { roughness: 0.5, metalness: 0.4 });
    box(w, 0.3, d, mat(0xe2e2df), { y: 0.15, parent: g });
    const inner = interiorMat(2);
    mesh(new THREE.PlaneGeometry(w - 0.6, H - 0.4), inner, { y: H / 2, z: -fz + 0.4, cast: false, parent: g });
    for (const [sx, sz, ry, ww] of [[0, fz, 0, w], [0, -fz, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]]) {
      const pg = new THREE.Group(); pg.position.set(sx, 0, sz); pg.rotation.y = ry; g.add(pg);
      box(ww, H - 0.3, 0.03, glass(), { y: 0.3 + (H - 0.3) / 2, cast: false, parent: pg });
      for (let i = 0; i <= 5; i++) box(0.07, H - 0.3, 0.07, fr, { x: -ww / 2 + i * ww / 5, y: 0.3 + (H - 0.3) / 2, parent: pg });
      box(ww, 0.07, 0.07, fr, { y: H, parent: pg }); box(ww, 0.07, 0.07, fr, { y: 1.6, parent: pg });
    }
    // glass gable roof
    const rise = 1.6;
    for (const sd of [-1, 1]) {
      const len = Math.hypot(d / 2, rise);
      const p = box(w, 0.03, len, glass(), { y: H + rise / 2, z: sd * d / 4, cast: false, parent: g });
      p.rotation.x = sd * Math.atan2(rise, d / 2);
      for (let i = 0; i <= 5; i++) { const b = box(0.07, 0.07, len, fr, { x: -w / 2 + i * w / 5, y: H + rise / 2, z: sd * d / 4, parent: g }); b.rotation.x = p.rotation.x; }
    }
    box(w, 0.1, 0.1, fr, { y: H + rise, parent: g });
    // hot tub inside
    cyl(1.0, 1.0, 0.7, mat(0x8a5a3c), { x: 1.2, y: 0.55, z: 0.4, parent: g }, 18);
    cyl(0.9, 0.9, 0.05, mat(0x9fd6e8, { roughness: 0.1 }), { x: 1.2, y: 0.9, z: 0.4, parent: g }, 18);
    top = H + rise;
  } else {
    const isBasalt = kind === 'basalt';
    const wallM = isBasalt ? mat(0x3a3c40, { map: cobbleTex(seed), roughness: 1 }) : mat(0xf6f5f2, { map: plasterTex(), roughness: 0.9 });
    if (isBasalt) { wallM.map = wallM.map.clone(); wallM.map.needsUpdate = true; wallM.map.wrapS = wallM.map.wrapT = THREE.RepeatWrapping; wallM.map.repeat.set(2, 1.2); wallM.color.set(0x6a6c70); }
    box(w, H, d, wallM, { y: H / 2, parent: g });
    box(w + 0.1, 0.25, d + 0.1, mat(0x45474b, { roughness: 1 }), { y: 0.12, parent: g });
    if (kind === 'tile' || kind === 'dark') {
      const rise = 1.7;
      const roof = gable(w, d, rise, kind === 'tile' ? 0xc0603e : 0x3b3d42); roof.position.y = H; g.add(roof);
      const sh2 = new THREE.Shape(); sh2.moveTo(-d / 2, 0); sh2.lineTo(0, rise - 0.1); sh2.lineTo(d / 2, 0); sh2.closePath();
      const g2 = new THREE.ShapeGeometry(sh2); g2.rotateY(Math.PI / 2);
      for (const sx of [-1, 1]) mesh(g2, wallM, { x: sx * (w / 2 - 0.01), y: H, parent: g, ry: sx < 0 ? Math.PI : 0 });
      top = H + rise;
    } else if (kind === 'tea') {
      box(w + 0.2, 0.5, d + 0.2, wallM, { y: H + 0.25, parent: g });
      const leaf = mat(0x5f9a4c, { roughness: 0.95, flatShading: true });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) ball(0.62, leaf, { x: -2.2 + i * 1.45, y: H + 0.75, z: -1.5 + j * 1.5, parent: g }, 7);
      top = H + 1.3;
    } else if (isBasalt) {
      // rough mound roof with a little smoking crater
      const m = mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.62, 2.2, 9, 1), mat(0x2c2d30, { roughness: 1, flatShading: true }), { y: H + 1.0, parent: g });
      m.scale.z = d / w;
      cyl(0.5, 0.7, 0.3, mat(0xff6a2a, { emissive: 0xff4a10, emissiveIntensity: 1.2 }), { y: H + 2.0, parent: g }, 10);
      top = H + 2.4;
    }
    // front: door, two windows, awning
    const inner = interiorMat(r() * 3 | 0);
    for (const x of [-1.9, 1.9]) {
      mesh(new THREE.PlaneGeometry(1.5, 1.4), inner, { x, y: 1.55, z: fz + 0.015, cast: false, parent: g });
      box(1.5, 1.4, 0.03, glass(), { x, y: 1.55, z: fz + 0.05, cast: false, parent: g });
      box(1.65, 0.1, 0.12, mat(0x6b4a33), { x, y: 0.82, z: fz + 0.08, parent: g });
    }
    box(1.2, 2.2, 0.08, mat(0x7a5236, { roughness: 0.7 }), { y: 1.1, z: fz + 0.04, parent: g });
    ball(0.06, mat(0xd3a54a, { metalness: 0.8, roughness: 0.3 }), { x: 0.4, y: 1.1, z: fz + 0.1, parent: g }, 8);
    const at = stripeAwning(shop.awning || '#2f6f5e', '#ffffff');
    box(w - 0.6, 0.06, 1.0, new THREE.MeshStandardMaterial({ map: at, roughness: 0.85 }), { y: 2.55, z: fz + 0.48, rx: 0.32, parent: g });
  }
  // name board above the awning
  const sb = box(2.8, 0.75, 0.1, signMat(signBoard(shop.brand || shop.name), 0.25), { y: kind === 'glass' ? H + 0.9 : H - 0.2 + (kind === 'tea' ? 0.0 : 0), z: fz + 0.12, parent: g });
  if (kind === 'glass') sb.position.z = fz + 0.1;
  const ls = liveSign();
  const live = box(1.0, 0.38, 0.06, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: w / 2 - 0.75, y: kind === 'glass' ? H + 0.9 : H - 0.2, z: fz + 0.14, parent: g });
  live.userData.keep = true;
  box(0.44, 0.84, 0.06, mat(0x111111), { x: -w / 2 + 0.4, y: 1.3, z: fz + 0.08, parent: g });
  const screen = mesh(new THREE.PlaneGeometry(0.38, 0.76), new THREE.MeshBasicMaterial({ map: screenTex(shop.name, r() * 3 | 0), toneMapped: false }), { x: -w / 2 + 0.4, y: 1.3, z: fz + 0.115, cast: false, parent: g });
  screen.userData.keep = true;
  for (const sd of [-1, 1]) flowers.push([sd * (w / 2 + 0.6), 0, fz - 0.4, 0.8, 1.6]);
  const b = finish(g, shop, top + 0.4, { live, ls, screen, flowers, popupY: null });
  b.hit.scale.set(w / 5.8, 1, (d + 2) / 6.6); b.door = new THREE.Vector3(0, 0, fz + 1.3); b.w = w; b.d = d;
  return b;
}

function hareubang(parent, x, z, ry, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); parent.add(g);
  const m = mat(0x5a5c60, { roughness: 1, flatShading: true });
  cyl(0.45, 0.5, 0.25, m, { y: 0.12, parent: g }, 8);
  const body = cyl(0.38, 0.45, 1.2, m, { y: 0.85, parent: g }, 10); body.scale.z = 0.8;
  const head = ball(0.42, m, { y: 1.75, parent: g }, 10); head.scale.set(1, 1.25, 0.95);
  cyl(0.36, 0.42, 0.42, m, { y: 2.25, parent: g }, 10);
  ball(0.1, m, { y: 1.68, z: 0.38, parent: g }, 6);
  for (const sd of [-1, 1]) { ball(0.09, mat(0x2b2c30, { roughness: 1 }), { x: sd * 0.16, y: 1.86, z: 0.36, parent: g }, 6); box(0.12, 0.42, 0.16, m, { x: sd * 0.22, y: 1.0, z: 0.36, parent: g }); }
}

function palm(parent, x, z, s, seed) {
  const r = rng(seed);
  const trunkM = mat(0x8a6a48, { roughness: 1 }), leafM = mat(0x4f8a45, { roughness: 0.9, side: THREE.DoubleSide });
  const lean = (r() - 0.5) * 0.3;
  for (let i = 0; i < 6; i++) cyl(0.17 * s - i * 0.01, 0.2 * s - i * 0.01, 0.75 * s, trunkM, { x: x + lean * i * 0.4 * s, y: (0.38 + i * 0.72) * s, z, parent }, 7);
  const tx = x + lean * 2.4 * s, ty = 4.4 * s;
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    const leaf = mesh(new THREE.PlaneGeometry(0.6 * s, 2.4 * s), leafM, { x: tx + Math.cos(a) * 1.0 * s, y: ty - 0.25 * s, z: z + Math.sin(a) * 1.0 * s, parent });
    leaf.rotation.set(-Math.PI / 2 + 0.55, 0, 0); leaf.rotation.y = -a + Math.PI / 2; leaf.rotation.order = 'YXZ';
  }
}

export function createJeju() {
  return makeVillage(CITY, (ctx) => {
    const { root, flowers, trees, nav } = ctx;
    const orange = mat(0xf28a1c, { roughness: 0.6 });
    const tangerine = (x, z, s, seed) => {
      trees.green(x, z, s, seed);
      const r = rng(seed + 9);
      if (floraOn()) { for (let i = 0; i < 16; i++) { const a = i * 2.4 + r(), u = r() * 1.3 - 0.45, c = Math.sqrt(1 - u * u), k = 1.32 * s; ball(0.1 * s, orange, { x: x + Math.cos(a) * c * k, y: (2.35 + u * 0.95) * s, z: z + Math.sin(a) * c * k, parent: root }, 6); } } // fruit on the outside of the fuller crown
      else for (let i = 0; i < 9; i++) { const a = r() * 6.28, dd = 0.5 + r() * 0.7; ball(0.13 * s, orange, { x: x + Math.cos(a) * dd * s, y: (1.9 + r() * 1.2) * s, z: z + Math.sin(a) * dd * s, parent: root }, 6); }
      nav.disc(x, z, 0.6, 1);
    };

    // ----- ground: grass, stone paths, a gray stone sea walk -----
    mesh(new THREE.PlaneGeometry(320, 160), mat(0x86b06a, { roughness: 1 }), { y: -0.01, z: RIVER_Z - 80, rx: -Math.PI / 2, cast: false, parent: root });
    const pv = paverTex(61); pv.wrapS = pv.wrapT = THREE.RepeatWrapping; pv.repeat.set(40, 6);
    mesh(new THREE.PlaneGeometry(160, RIVER_Z - 3.6), mat(0xe2ded8, { map: pv, roughness: 0.95 }), { y: 0.008, z: (RIVER_Z + 3.6) / 2, rx: -Math.PI / 2, cast: false, parent: root });
    nav.rect(-34, -24, 34, 3.6, 0);
    const pathM = mat(0xd8d2c8, { map: (() => { const t = cobbleTex(71); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 8); return t; })(), roughness: 0.95 });
    const path = (x0, z0, x1, z1, w = 3.2) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      mesh(new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2), pathM, { x: (x0 + x1) / 2, y: 0.012, z: (z0 + z1) / 2, ry: Math.atan2(x1 - x0, z1 - z0), cast: false, parent: root });
    };
    path(-2, 3.8, 3, -8, 3.6); path(3, -8, 8, -19, 3.2); path(3, -8, 20, -6.5, 3.0); path(-2, 3.8, -16, 0.4, 2.8); path(3, -8, -8, -11.5, 2.8);

    // ----- shops -----
    const place = {
      yoga: [-19.5, -4.2, 0.12], camellia: [-9.5, -15.6, 0.05], greentea: [-4.2, -4.6, 0.25],
      volcanic: [6.8, -24.2, 0.0], suncare: [20.5, -13.8, -0.25], spa: [17.8, -1.6, -0.2],
    };
    const fitPts = [];
    for (const s of CITY.shops) {
      const p = place[s.id]; if (!p) continue;
      const b = house(s, s.slot * 19 + 3);
      ctx.addShop(b, s, p[0], 0, p[1], p[2]);
      fitPts.push(new THREE.Vector3(p[0], 7, p[1]));
    }
    // yoga deck
    {
      const wood = mat(0x9a6b45, { roughness: 0.85 });
      box(5.5, 0.3, 3.4, wood, { x: -25.6, y: 0.15, z: -3.0, parent: root });
      for (let i = 0; i < 8; i++) box(0.08, 0.9, 0.08, wood, { x: -28.3 + i * 0.78, y: 0.75, z: -1.35, parent: root });
      box(5.5, 0.08, 0.1, wood, { x: -25.6, y: 1.2, z: -1.35, parent: root });
      nav.rect(-28.4, -4.8, -22.8, -1.2, 1);
    }
    // extra houses at the back (no shop), for the village feel
    for (const [x, z, ry] of [[22, -25, -0.2], [30, -18, -0.4]]) {
      const b = house({ id: 'deco', name: '', kind: 'tile', awning: '#2f6f5e' }, (x * 3) | 0);
      b.group.position.set(x, 0, z); b.group.rotation.y = ry; root.add(b.group);
      b.group.remove(b.hit);
      nav.orect(x, z, 3.4, 2.9, ry, 1);
    }

    // ----- basalt stone walls along the paths -----
    const wall = (x0, z0, x1, z1, seed) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 0.55); const r = rng(seed);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        rock(root, x, 0.35, z, 0.42 + r() * 0.12, seed * 31 + i);
        if (r() < 0.6) rock(root, x + (r() - 0.5) * 0.2, 0.85, z + (r() - 0.5) * 0.2, 0.3 + r() * 0.08, seed * 37 + i);
      }
      const nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
      for (let i = 0; i <= n; i++) { const t = i / n; nav.disc(x0 + (x1 - x0) * t + nx * 0, z0 + (z1 - z0) * t + nz * 0, 0.55, 1); }
    };
    wall(-29, 2.4, -6.5, 2.0, 1); wall(1.5, 2.2, 12, 2.4, 2);
    wall(-12.5, -9.0, -3.2, -8.0, 3); wall(8.5, -10.2, 14.5, -11.4, 4);
    wall(-21, -19.5, -12, -20.5, 5); wall(12, -18, 12.5, -28, 6); wall(26, -6, 33, -8, 7);
    for (const [x0, z0, x1, z1] of [[-29, 2.4, -6.5, 2.0], [1.5, 2.2, 12, 2.4]]) flowers.addRect((x0 + x1) / 2, z0 + 0.9, Math.abs(x1 - x0) - 1, 0.7, 0, 60, x0 | 0);

    // ----- dol hareubang, tangerine and palm trees -----
    for (const [x, z, ry] of [[-1.6, -9.8, 0.4], [5.6, -12, -0.3], [-14.2, -2.2, 0.3], [24.5, -9.5, -0.6], [21.6, 2.4, -0.3], [11, -21.5, 0.2]]) { hareubang(root, x, z, ry, 0.95); nav.disc(x, z, 0.55, 1); }
    for (const [x, z, s] of [[25, -2, 1.1], [27.5, -6.6, 1.0], [12.8, -4.0, 1.0], [24, 1.2, 1.0], [14.2, -16.5, 1.0], [-6, -20, 1.1], [2, -16.5, 0.95], [30.5, -12, 1.1], [-17, -12, 1.0]]) tangerine(x, z, s, (x * 7 + z) | 0);
    for (const [x, z, s] of [[-24.5, 0.6, 1.0], [-30, -8, 1.1], [14.5, 3.0, 0.95], [31, 2.6, 1.05], [-22.5, -23.2, 1.0]]) { palm(root, x, z, s, (x * 5) | 0); nav.disc(x, z, 0.45, 1); }
    for (const [x, z] of [[-8, -1.0], [6.5, -8.6], [10.5, -15.5], [-3.4, 1.6], [17, -8.0]]) { lamp(root, x, z); nav.disc(x, z, 0.3, 1); }
    for (const [x, z, ry] of [[-10.5, 0.6, 0], [-6.2, 0.6, 0]]) { bench(root, x, z, ry); nav.disc(x, z, 0.8, 1); }
    flowers.addRect(-9, -12, 3, 1.2, 0, 50, 91); flowers.addRect(15, -8.6, 3, 1.2, 0, 50, 92);

    // ----- lighthouse on a rocky point in the sea, big JEJU letters on land -----
    {
      const lx = -27, lz = -15;
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = 3.2 + (i % 3) * 0.6; rock(root, lx + Math.cos(a) * rr, 0.4, lz + Math.sin(a) * rr, 1.2 + (i % 4) * 0.3, 500 + i); }
      nav.disc(lx, lz, 5.2, 1);
      cyl(3.6, 4.2, 1.6, basaltM(), { x: lx, y: 0.1, z: lz, parent: root }, 12);
      cyl(3.4, 3.4, 0.2, mat(0x86b06a, { roughness: 1 }), { x: lx, y: 0.95, z: lz, parent: root }, 14);
      const white = mat(0xf7f7f5, { roughness: 0.7 });
      cyl(0.95, 1.3, 6.0, white, { x: lx, y: 4.0, z: lz, parent: root }, 18);
      cyl(1.15, 1.15, 0.2, mat(0x2b2c30), { x: lx, y: 7.1, z: lz, parent: root }, 18);
      cyl(0.75, 0.75, 1.1, mat(0xfff3c4, { emissive: 0xffe08a, emissiveIntensity: 1.0 }), { x: lx, y: 7.75, z: lz, parent: root }, 14);
      const cap = mesh(new THREE.ConeGeometry(0.95, 0.9, 14), mat(0x2b2c30), { x: lx, y: 8.75, z: lz, parent: root }); cap.castShadow = true;
      box(0.5, 1.0, 0.1, mat(0x7a5236), { x: lx, y: 1.6, z: lz + 1.25, parent: root });
      // rocks scattered along the shore
      for (let i = 0; i < 18; i++) { const x = -38 + i * 4.3 + ((i * 7) % 3); if (x > DOCK.x0 - 3 && x < DOCK.x1 + 9) continue; // the ferry's berth and the room it needs to turn
        const lane = x > DOCK.x1; // east of the dock the ferry sails past, so the rocks stay small and close to the wall
        rock(root, x, -0.4, RIVER_Z + (lane ? 0.7 : 1.6 + (i % 3) * 0.9), lane ? 0.6 + (i % 4) * 0.2 : 0.9 + (i % 4) * 0.35, 700 + i); }
      // a small seaplane by the dock
      const pl = new THREE.Group(); pl.position.set(DOCK.x0 - 7, -0.55, RIVER_Z + 6.5); pl.rotation.y = 0.5; root.add(pl);
      const wm = mat(0xf7f7f5, { roughness: 0.5 }), rm = mat(0xDC1F26, { roughness: 0.5 });
      box(4.2, 0.8, 0.8, wm, { y: 1.4, parent: pl }); box(0.6, 0.12, 6.4, wm, { x: 0.3, y: 1.9, parent: pl }); box(0.1, 0.9, 0.5, rm, { x: -2.0, y: 2.0, parent: pl });
      for (const sd of [-1, 1]) { box(3.6, 0.3, 0.35, wm, { y: 0.15, z: sd * 1.1, parent: pl }); box(0.06, 1.0, 0.06, mat(0x888888), { y: 0.7, z: sd * 1.1, parent: pl }); }
      box(4.21, 0.15, 0.82, rm, { y: 1.2, parent: pl });
    }
    {
      // JEJU letters standing on the grass by the sea walk
      const g = new THREE.Group(); g.position.set(-15.5, 0, -22.6); root.add(g);
      const t = textCanvas(1024, 320, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = '900 300px NanumSquare, Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 16; c.strokeStyle = '#6b5a48'; c.strokeText('JEJU', w / 2, h / 2 + 10); c.fillStyle = '#ffffff'; c.fillText('JEJU', w / 2, h / 2 + 10); });
      const lm = signMat(t, 0.3, { transparent: true, alphaTest: 0.1 });
      for (let k = 0; k < 4; k++) mesh(new THREE.PlaneGeometry(9, 2.8), lm, { y: 1.5, z: -k * 0.05, cast: k === 0, parent: g });
      for (let i = 0; i < 6; i++) rock(root, -20 + i * 2, 0.2, -21.4, 0.6, 900 + i);
      nav.rect(-20.5, -23.5, -10.5, -21, 1);
    }

    // ----- LIVE board and clocks -----
    const bx = -30, bz = RIVER_Z - 4.4, bry = Math.atan2((DOCK.x0 + DOCK.x1) / 2 - bx, DOCK.z0 + 3 - bz);
    const board = liveBoard(root, bx, bz, bry); board.group.scale.setScalar(1.3);
    nav.orect(bx, bz, 3.6, 0.6, bry, 1);
    const clocks = [streetClock(root, 3.0, 4.4, -0.2), streetClock(root, DOCK.x1 + 2.0, RIVER_Z - 1.4, -0.35)];
    nav.disc(3.0, 4.4, 0.5, 1); nav.disc(DOCK.x1 + 2.0, RIVER_Z - 1.4, 0.5, 1);

    return {
      board, clocks,
      yaw: -0.5, pitch: 0.64,
      fitPts: [...fitPts, new THREE.Vector3(-27, 10, -15), new THREE.Vector3(bx - 3, 0, bz + 2), new THREE.Vector3(-10, 4, -25), new THREE.Vector3(30, 5, -18)],
      boardPoint: new THREE.Vector3(bx + Math.sin(bry) * 3.2, 0, bz + Math.cos(bry) * 3.2),
      walkStart: new THREE.Vector3(-1.2, 0, 7.2),
      walkStartYaw: Math.atan2(3 + 1.2, -12 - 7.2),
    };
  });
}
