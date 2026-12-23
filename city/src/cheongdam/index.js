// CHEONGDAM: the fourth KOLLAB City village. Clean white-and-glass clinics (DERMA, DEVICE, PRO SKIN, ESTHETIC,
// SERUM, LAB) around the round glass KOLLAB ACADEMY with fountains, from Chloe's reference (Dec 18):
// streets with crosswalks, a bus shelter, a black limousine, a stone CHEONGDAM sign and a street clock.
import * as THREE from 'three';
import { mat, box, mesh, cyl, ball, rng, paverTex } from '../common.js';
import { textCanvas, fitFont, plasterTex } from '../seongsu/util.js';
import { glass, interiorMat, liveSign, screenTex, finish } from '../seongsu/buildings.js';
import { lamp, bench, streetClock, liveBoard, fountain } from '../seongsu/props.js';
import { makeVillage, signMat, RIVER_Z, DOCK } from '../village/base.js';
import { CITY } from '../cities/cheongdam.js';

const steel = () => mat(0x8e9399, { roughness: 0.35, metalness: 0.7 });

function bandTex(text) {
  return textCanvas(1024, 160, (g, w, h) => {
    g.fillStyle = '#6d7177'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitFont(g, text, w * 0.62, 800, 92); g.fillText(text, w * 0.42, h / 2 + 4);
  });
}

// A two-storey white clinic with full glass fronts and a grey sign band (front = local +z).
function clinic(shop, seed, { w = 8, d = 6.4 } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const H = 7.6, fz = d / 2;
  const wallT = plasterTex();
  const wallM = mat(0xf3f3f1, { map: wallT, roughness: 0.85 });
  const st = steel();
  box(w, H, d, wallM, { y: H / 2, parent: g });
  box(w + 0.3, 0.5, d + 0.3, wallM, { y: H + 0.25, parent: g });
  box(w + 0.32, 0.12, d + 0.32, mat(0xd7d9dc), { y: H + 0.55, parent: g });
  // ground floor glass
  const gw = w - 0.9, gh = 3.0;
  mesh(new THREE.PlaneGeometry(gw, gh), interiorMat(r() * 3 | 0), { y: 0.15 + gh / 2, z: fz + 0.015, cast: false, parent: g });
  box(gw, gh, 0.03, glass(), { y: 0.15 + gh / 2, z: fz + 0.06, cast: false, parent: g });
  for (let i = 0; i <= 4; i++) box(0.09, gh, 0.12, st, { x: -gw / 2 + i * gw / 4, y: 0.15 + gh / 2, z: fz + 0.07, parent: g });
  box(gw + 0.1, 0.1, 0.14, st, { y: 0.15 + gh, z: fz + 0.07, parent: g });
  box(0.04, 0.9, 0.05, steel(), { x: 0.15, y: 1.3, z: fz + 0.14, parent: g });
  box(0.04, 0.9, 0.05, steel(), { x: -0.15, y: 1.3, z: fz + 0.14, parent: g });
  // sign band with the name and LIVE ON
  box(w + 0.02, 0.95, 0.3, mat(0x6d7177, { roughness: 0.5, metalness: 0.3 }), { y: 3.65, z: fz + 0.05, parent: g });
  mesh(new THREE.PlaneGeometry(w - 0.2, 0.9), signMat(bandTex(shop.brand || shop.name), 0.35), { y: 3.65, z: fz + 0.21, cast: false, parent: g });
  const ls = liveSign();
  const live = box(1.2, 0.45, 0.06, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: w / 2 - 1.05, y: 3.65, z: fz + 0.24, parent: g });
  live.userData.keep = true;
  // upper floor glass
  const uh = 2.9;
  mesh(new THREE.PlaneGeometry(gw, uh), interiorMat((r() * 3 | 0)), { y: 4.35 + uh / 2, z: fz + 0.015, cast: false, parent: g });
  box(gw, uh, 0.03, glass(), { y: 4.35 + uh / 2, z: fz + 0.06, cast: false, parent: g });
  for (let i = 0; i <= 5; i++) box(0.08, uh, 0.12, st, { x: -gw / 2 + i * gw / 5, y: 4.35 + uh / 2, z: fz + 0.07, parent: g });
  // side glass on the upper floor
  for (const sd of [-1, 1]) {
    mesh(new THREE.PlaneGeometry(d - 1.2, uh), interiorMat(2), { x: sd * (w / 2 + 0.015), y: 4.35 + uh / 2, ry: sd * Math.PI / 2, cast: false, parent: g });
    box(0.03, uh, d - 1.2, glass(), { x: sd * (w / 2 + 0.05), y: 4.35 + uh / 2, cast: false, parent: g });
  }
  // screen by the door, roof unit, planters
  box(0.5, 1.0, 0.06, mat(0x111111, { roughness: 0.4 }), { x: -w / 2 + 0.45, y: 1.4, z: fz + 0.08, parent: g });
  const screen = mesh(new THREE.PlaneGeometry(0.44, 0.9), new THREE.MeshBasicMaterial({ map: screenTex(shop.name, r() * 3 | 0), toneMapped: false }), { x: -w / 2 + 0.45, y: 1.4, z: fz + 0.115, cast: false, parent: g });
  screen.userData.keep = true;
  box(1.6, 0.7, 1.2, mat(0xc9ccd0, { roughness: 0.5, metalness: 0.4 }), { x: w / 2 - 1.6, y: H + 0.85, z: -d / 2 + 1.2, parent: g });
  const flowers = [];
  for (const sd of [-1, 1]) {
    box(0.6, 0.55, 0.6, mat(0xe6e6e4, { roughness: 0.7 }), { x: sd * (w / 2 - 0.35), y: 0.27, z: fz + 0.7, parent: g });
    ball(0.38, mat(0x4f8a45, { roughness: 0.95 }), { x: sd * (w / 2 - 0.35), y: 0.85, z: fz + 0.7, parent: g }, 10);
  }
  const b = finish(g, shop, H + 1.0, { live, ls, screen, flowers, popupY: null });
  b.hit.scale.set(w / 5.8, 1, (d + 2) / 6.6); b.hit.position.z = 0.6;
  b.door = new THREE.Vector3(0, 0, fz + 1.3); b.w = w; b.d = d;
  return b;
}

// The round glass KOLLAB ACADEMY.
function academy(shop) {
  const g = new THREE.Group();
  const R = 4.6, H = 7.2;
  const st = steel();
  const inner = new THREE.MeshStandardMaterial({ map: interiorMat(1).map, emissiveMap: interiorMat(1).map, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.9, side: THREE.DoubleSide });
  cyl(R - 0.25, R - 0.25, H - 0.2, inner, { y: H / 2, parent: g }, 40);
  const gl = mesh(new THREE.CylinderGeometry(R, R, H, 48, 1, true), glass(), { y: H / 2, cast: false, parent: g }); gl.userData.keep = true;
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; box(0.1, H, 0.1, st, { x: Math.sin(a) * R, y: H / 2, z: Math.cos(a) * R, parent: g }); }
  for (const y of [0.15, 3.4, H]) mesh(new THREE.TorusGeometry(R, 0.09, 6, 64), st, { y, rx: Math.PI / 2, parent: g });
  cyl(R + 0.35, R + 0.35, 0.5, mat(0xeceeef, { roughness: 0.5 }), { y: H + 0.25, parent: g }, 64);
  cyl(R - 0.3, R - 0.3, 0.1, mat(0xd8dde2, { roughness: 0.3, metalness: 0.4 }), { y: H + 0.5, parent: g }, 48);
  cyl(R + 1.2, R + 1.4, 0.3, mat(0xe2e2df, { roughness: 0.8 }), { y: 0.15, parent: g }, 64);
  // entrance canopy
  box(4.2, 0.18, 2.0, st, { y: 3.2, z: R + 0.7, parent: g });
  for (const sd of [-1, 1]) box(0.1, 3.1, 0.1, st, { x: sd * 1.9, y: 1.6, z: R + 1.6, parent: g });
  // name in big white letters across the glass
  const nt = textCanvas(1024, 400, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 150px NanumSquare, Nunito, sans-serif'; c.lineWidth = 10; c.strokeStyle = '#4a4e54';
    for (const [tx, ty] of [['KOLLAB', 0.3], ['ACADEMY', 0.72]]) { c.strokeText(tx, w / 2, h * ty); c.fillText(tx, w / 2, h * ty); }
  });
  const nm = signMat(nt, 0.5, { transparent: true, alphaTest: 0.1 });
  const sign = mesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, 3.0, 48, 1, true, -0.62, 1.24), nm, { y: 5.3, cast: false, parent: g });
  sign.userData.keep = true;
  const ls = liveSign();
  const live = box(1.3, 0.48, 0.06, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: 1.4, y: 3.62, z: R + 1.72, parent: g });
  live.userData.keep = true;
  box(0.5, 1.0, 0.06, mat(0x111111), { x: -2.4, y: 1.4, z: R + 0.5, parent: g });
  const screen = mesh(new THREE.PlaneGeometry(0.44, 0.9), new THREE.MeshBasicMaterial({ map: screenTex(shop.name, 0), toneMapped: false }), { x: -2.4, y: 1.4, z: R + 0.54, cast: false, parent: g });
  screen.userData.keep = true;
  const b = finish(g, shop, H + 0.6, { live, ls, screen, flowers: [], popupY: null });
  b.hit.scale.set((2 * R + 0.6) / 5.8, 1, (2 * R + 1) / 6.6); b.hit.position.z = 0.4;
  b.door = new THREE.Vector3(0, 0, R + 2.4); b.w = 2 * R + 0.4; b.d = 2 * R + 0.4;
  return b;
}

export function createCheongdam() {
  return makeVillage(CITY, (ctx) => {
    const { root, flowers, trees, nav, updates } = ctx;

    // ----- ground: pale stone sidewalks, asphalt roads with white markings -----
    const pv = paverTex(41); pv.wrapS = pv.wrapT = THREE.RepeatWrapping; pv.repeat.set(36, 22);
    mesh(new THREE.PlaneGeometry(80, RIVER_Z + 34), mat(0xf2f0ec, { map: pv, roughness: 0.9 }), { y: 0.005, z: (RIVER_Z - 34) / 2, rx: -Math.PI / 2, cast: false, parent: root });
    mesh(new THREE.PlaneGeometry(320, 160), mat(0x8fb07a, { roughness: 1 }), { y: -0.01, z: RIVER_Z - 80, rx: -Math.PI / 2, cast: false, parent: root });
    nav.rect(-34, -24, 34, 3.6, 0);
    const asphalt = mat(0x55585d, { roughness: 0.95 });
    const white = mat(0xf4f4f2, { roughness: 0.7 }), yellowM = mat(0xe8c25a, { roughness: 0.7 });
    const curb = mat(0xd9d9d6, { roughness: 0.8 });
    const road = (x0, z0, x1, z1) => {
      box(x1 - x0, 0.04, z1 - z0, asphalt, { x: (x0 + x1) / 2, y: 0.02, z: (z0 + z1) / 2, parent: root, cast: false });
    };
    // main road across the front, side roads, a back road behind the clinics
    road(-40, -4.6, 40, 0.4);
    road(-12.6, -26, -8.6, -4.6); road(8.6, -26, 12.6, -4.6);
    road(-40, -15.6, -12.6, -11.8); road(12.6, -15.6, 40, -11.8);
    for (let x = -38; x < 38; x += 3.2) if (Math.abs(x) > 3.5) box(1.6, 0.05, 0.14, white, { x, y: 0.045, z: -2.1, parent: root, cast: false });
    for (const xc of [-10.6, 10.6]) for (let z = -24; z < -6; z += 3.2) box(0.14, 0.05, 1.6, white, { x: xc, y: 0.045, z, parent: root, cast: false });
    // crosswalks
    const zebra = (cx, cz, alongX, n = 7) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.75; if (alongX) box(0.42, 0.05, 2.6, white, { x: cx + o, y: 0.046, z: cz, parent: root, cast: false }); else box(2.6, 0.05, 0.42, white, { x: cx, y: 0.046, z: cz + o, parent: root, cast: false }); } };
    zebra(0, -2.1, true); zebra(-10.6, -6.4, false, 5); zebra(10.6, -6.4, false, 5); zebra(-18, -2.1, true, 6); zebra(19, -2.1, true, 6);
    // tactile paving by the crossings
    for (const x of [-2.4, 2.4]) box(1.0, 0.05, 0.5, yellowM, { x, y: 0.03, z: 0.9, parent: root, cast: false });
    // curbs
    for (const z of [-4.75, 0.55]) box(80, 0.14, 0.18, curb, { y: 0.07, z, parent: root, cast: false });

    // ----- clinics -----
    const place = {
      derma: [-20.5, -8.4, 0.0], device: [-28.6, -20.2, 0.0], proskin: [-19.8, -20.6, 0.0],
      lab: [20.8, -8.2, 0.0], esthetic: [19.6, -20.6, 0.0], serum: [28.6, -20.2, 0.0],
    };
    const fitPts = [];
    for (const s of CITY.shops) {
      if (s.id === 'academy') {
        const b = academy(s);
        ctx.addShop(b, s, 0, 0, -13.2, 0);
        nav.disc(0, -13.2, 5.0, 1);
        fitPts.push(new THREE.Vector3(0, 9, -13.2));
        continue;
      }
      const p = place[s.id]; if (!p) continue;
      const b = clinic(s, s.slot * 11 + 7, { w: s.id === 'device' || s.id === 'serum' ? 7.0 : 8.0 });
      ctx.addShop(b, s, p[0], 0, p[1], p[2]);
      fitPts.push(new THREE.Vector3(p[0], 9, p[1]));
    }

    // ----- academy plaza: fountains, flower beds, trees, benches -----
    const fns = [[-5.8, -7.0], [5.8, -7.0], [0, -20.8]].map(([x, z]) => {
      const f = fountain(root, x, z); root.children[root.children.length - 1].scale.setScalar(0.55);
      nav.disc(x, z, 1.6, 1); return f;
    });
    updates.push((dt, t) => fns.forEach((f) => f.update(t)));
    const bedM = mat(0xe8e8e5, { roughness: 0.8 });
    const bed = (x, z, w, d) => { box(w, 0.4, d, bedM, { x, y: 0.2, z, parent: root }); flowers.addRect(x, z, w - 0.3, d - 0.3, 0.4, Math.round(w * d * 10), (x * 13 + z * 7) | 0); nav.rect(x - w / 2 - 0.1, z - d / 2 - 0.1, x + w / 2 + 0.1, z + d / 2 + 0.1, 1); };
    bed(-5.8, -9.9, 3.6, 1.0); bed(5.8, -9.9, 3.6, 1.0);
    bed(-6.6, -17.2, 2.4, 3.2); bed(6.6, -17.2, 2.4, 3.2);
    for (const [x, z, ry] of [[-3.6, -5.6, 0.2], [3.6, -5.6, -0.2], [-7.4, -21.5, 1.2], [7.4, -21.5, -1.2]]) { bench(root, x, z, ry); nav.disc(x, z, 0.8, 1); }
    for (const [x, z, s] of [[-7.4, -12.6, 1.05], [7.4, -12.6, 1.05], [-3.2, -23, 0.95], [3.2, -23, 0.95]]) { trees.green(x, z, s, 300 + x * 3 | 0); nav.disc(x, z, 0.6, 1); }

    // street trees along the sidewalks, lamps
    for (let x = -31; x <= 31; x += 6.2) if (x < -7 || x > 6) { trees.green(x, 2.2, 1.0, 400 + x | 0); nav.disc(x, 2.2, 0.55, 1); box(1.5, 0.12, 1.5, mat(0x6b5a48, { roughness: 1 }), { x, y: 0.06, z: 2.2, parent: root, cast: false }); }
    for (const [x, z] of [[-14.4, -6.0], [14.4, -6.0], [-7.6, 1.6], [7.6, 1.6], [-14.4, -17.4], [14.4, -17.4], [-31, -6], [31, -6], [-24, 1.6], [24, 1.6]]) { lamp(root, x, z, 3.4); nav.disc(x, z, 0.3, 1); }
    // hedges in front of the front clinics
    for (const [x, z, w] of [[-27.5, -5.6, 5], [27.5, -5.6, 5]]) { box(w, 0.7, 0.8, mat(0x4f8a45, { roughness: 0.95 }), { x, y: 0.35, z, parent: root }); nav.rect(x - w / 2, z - 0.5, x + w / 2, z + 0.5, 1); flowers.addRect(x, z + 0.8, w, 0.6, 0, 40, x | 0); }

    // ----- bus shelter, limousine, bollards -----
    {
      const g = new THREE.Group(); g.position.set(15.5, 0, 2.3); root.add(g);
      const blk = mat(0x1d1d1f, { roughness: 0.4, metalness: 0.5 });
      for (const sd of [-1, 1]) box(0.1, 2.6, 0.1, blk, { x: sd * 1.8, y: 1.3, z: 0.6, parent: g });
      box(4.0, 0.12, 1.8, blk, { y: 2.65, parent: g });
      box(3.7, 2.2, 0.04, glass(), { y: 1.35, z: 0.75, cast: false, parent: g });
      box(3.0, 0.1, 0.45, mat(0x8a5a3c), { y: 0.5, z: 0.45, parent: g });
      nav.rect(13.5, 2.3 - 0.3, 17.5, 2.3 + 1.1, 1);
    }
    const limo = new THREE.Group(); limo.position.set(10.5, 0, -0.9); root.add(limo);
    {
      const paint = mat(0x0b0b0c, { roughness: 0.2, metalness: 0.6 }), win = mat(0x1e2730, { roughness: 0.1, metalness: 0.4 });
      box(7.2, 0.8, 1.9, paint, { y: 0.65, parent: limo });
      box(5.4, 0.6, 1.7, win, { x: -0.3, y: 1.35, parent: limo });
      box(5.2, 0.06, 1.72, paint, { x: -0.3, y: 1.66, parent: limo });
      for (const [x, z] of [[2.5, 0.9], [2.5, -0.9], [-2.6, 0.9], [-2.6, -0.9]]) cyl(0.36, 0.36, 0.28, mat(0x111111), { x, y: 0.36, z, rx: Math.PI / 2, parent: limo }, 14);
      for (const z of [0.6, -0.6]) box(0.05, 0.14, 0.32, mat(0xfff3d6, { emissive: 0xffe3a0, emissiveIntensity: 0.6 }), { x: 3.61, y: 0.75, z, parent: limo });
    }
    nav.orect(10.5, -0.9, 3.8, 1.1, 0, 1);
    for (const x of [-12.5, -11.2, -9.9]) { cyl(0.1, 0.12, 0.8, mat(0x55585d, { metalness: 0.5, roughness: 0.4 }), { x, y: 0.4, z: 1.0, parent: root }, 8); }

    // ----- CHEONGDAM stone sign with flowers, street clock -----
    {
      const g = new THREE.Group(); g.position.set(-4.6, 0, 2.6); root.add(g);
      box(6.4, 1.6, 0.7, mat(0xcfd2d4, { roughness: 0.6, metalness: 0.2 }), { y: 0.8, parent: g });
      const t = textCanvas(1024, 256, (c, w, h) => { c.fillStyle = '#2b2d30'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = '700 150px "Instrument Serif", Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CHEONGDAM', w / 2, h / 2 + 6); });
      mesh(new THREE.PlaneGeometry(5.8, 1.2), signMat(t, 0.3), { y: 0.85, z: 0.36, cast: false, parent: g });
      flowers.addRect(-4.6, 3.4, 7, 0.9, 0, 90, 77);
      nav.rect(-8, 2.1, -1.2, 3.1, 1);
    }

    // ----- background townhouses beyond the back road -----
    const bgCols = [0xf4f2ee, 0xe9ecef, 0xdfe6ea, 0xeeeae2];
    for (let x = -36, i = 0; x < 36; x += 8.5, i++) {
      if (Math.abs(x) < 6) continue;
      const h = 8 + (i % 3) * 2;
      box(7.6, h, 6, mat(bgCols[i % bgCols.length], { roughness: 0.9 }), { x, y: h / 2, z: -31, parent: root });
      for (let f = 0; f < 3; f++) for (const wx of [-2, 0, 2]) box(1.2, 1.2, 0.05, mat(0x9fb4c2, { roughness: 0.2 }), { x: x + wx, y: 2 + f * 2.6, z: -27.97, parent: root, cast: false });
    }

    // ----- LIVE board and clocks -----
    const bx = -27, bz = RIVER_Z - 4.2, bry = Math.atan2((DOCK.x0 + DOCK.x1) / 2 - bx, DOCK.z0 + 3 - bz);
    const board = liveBoard(root, bx, bz, bry); board.group.scale.setScalar(1.35);
    nav.orect(bx, bz, 3.8, 0.6, bry, 1);
    const clocks = [streetClock(root, -9.2, 2.8, -0.3), streetClock(root, DOCK.x1 + 2.0, RIVER_Z - 1.4, -0.35)];
    nav.disc(-9.2, 2.8, 0.5, 1); nav.disc(DOCK.x1 + 2.0, RIVER_Z - 1.4, 0.5, 1);

    return {
      board, clocks,
      yaw: -0.36, pitch: 0.7,
      fitPts: [...fitPts, new THREE.Vector3(bx - 3, 0, bz + 2), new THREE.Vector3(-34, 0, -26), new THREE.Vector3(34, 0, -26)],
      boardPoint: new THREE.Vector3(bx + Math.sin(bry) * 3.2, 0, bz + Math.cos(bry) * 3.2),
      walkStart: new THREE.Vector3(0, 0, 4.6),
      walkStartYaw: Math.PI,
    };
  });
}
