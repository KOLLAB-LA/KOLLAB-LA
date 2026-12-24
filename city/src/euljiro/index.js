// EULJIRO: the third KOLLAB City village. Old print shops and small makers under a red-brick railway viaduct,
// built from Chloe's reference (Dec 18): a train runs on the arches at the back, KOLLAB PRESS with big bulb letters
// in the middle, a lit EULJIRO steel arch at the lane entrance and a TREASURE HUNT flower arch by the river.
import * as THREE from 'three';
import { mat, box, mesh, cyl, ball, rng, cobbleTex, paverTex } from '../common.js';
import { textCanvas } from '../seongsu/util.js';
import { glass } from '../seongsu/buildings.js';
import { lamp, bench, streetClock, liveBoard, flowerArch } from '../seongsu/props.js';
import { hongdaeShop } from '../hongdae/buildings.js';
import { realTex } from '../common.js';
import { makeVillage, bulbLetters, signMat, RIVER_Z, DOCK } from '../village/base.js';
import { photoShop, photoEnabled } from '../village/photo-shop.js';
import { street, groundDetail } from '../village/photo-props.js';
import { typeTower } from '../village/type-tower.js';
import { CITY } from '../cities/euljiro.js';

let brickCanvas = null;
function redBrick(rx, ry) {
  if (new URLSearchParams(location.search).get('real') !== '0') { const t = realTex('brick_red'); t.repeat.set(rx, ry); return t; }
  if (!brickCanvas) {
    const r = rng(77);
    brickCanvas = textCanvas(512, 512, (g, w, h) => {
      g.fillStyle = '#6e4a3c'; g.fillRect(0, 0, w, h);
      const rows = 16, cols = 6, bh = h / rows, bw = w / cols;
      const cs = ['#9b5a43', '#a8644a', '#8c4f3b', '#b06d50', '#94573f', '#7f4636', '#a35f48'];
      for (let i = 0; i < rows; i++) for (let j = -1; j <= cols; j++) {
        const x = j * bw + (i % 2 ? bw / 2 : 0);
        g.fillStyle = cs[r() * cs.length | 0]; g.fillRect(x + 2, i * bh + 2, bw - 4, bh - 4);
      }
    });
  }
  const t = brickCanvas.clone(); t.needsUpdate = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
}

export function createEuljiro() {
  return makeVillage(CITY, (ctx) => {
    const { root, flowers, trees, strings, nav, bulbs, shops, updates } = ctx;
    const r = rng(19);

    // ----- ground: cobbles for the streets, grass at the edges -----
    const ct = cobbleTex(23); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(26, 13);
    mesh(new THREE.PlaneGeometry(74, 36), mat(0xffffff, { map: ct, roughness: 0.95 }), { y: 0.005, z: -12.5, rx: -Math.PI / 2, cast: false, parent: root });
    mesh(new THREE.PlaneGeometry(300, 160), street.photo ? groundDetail(new THREE.MeshStandardMaterial({ color: 0x87996f, roughness: 1 })) : mat(0x8fae74, { roughness: 1 }), { y: -0.01, z: RIVER_Z - 80, rx: -Math.PI / 2, cast: false, parent: root });
    const pv = paverTex(31); pv.wrapS = pv.wrapT = THREE.RepeatWrapping; pv.repeat.set(40, 6);
    mesh(new THREE.PlaneGeometry(160, RIVER_Z - 3.6), mat(0xffffff, { map: pv, roughness: 0.95 }), { y: 0.008, z: (RIVER_Z + 3.6) / 2, rx: -Math.PI / 2, cast: false, parent: root });
    nav.rect(-34, -17, 34, 3.6, 0);

    // ----- red-brick railway viaduct with arches across the back -----
    const VZ = -20, VD = 4.2, VH = 7.4, SPAN = 7.5, X0 = -45, X1 = 42;
    const brickM = mat(0xffffff, { map: redBrick(2, 2.2), roughness: 0.9 });
    const stoneM = mat(0xb9ab98, { roughness: 0.85 });
    for (let x = X0; x < X1; x += SPAN) {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.lineTo(SPAN, 0); sh.lineTo(SPAN, VH); sh.lineTo(0, VH); sh.closePath();
      const hole = new THREE.Path(); const hw = SPAN / 2 - 0.85, spring = 3.6;
      hole.moveTo(SPAN / 2 - hw, 0); hole.lineTo(SPAN / 2 - hw, spring);
      hole.absarc(SPAN / 2, spring, hw, Math.PI, 0, true); hole.lineTo(SPAN / 2 + hw, 0); hole.closePath();
      sh.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: VD, bevelEnabled: false });
      const m = mesh(geo, brickM, { x, z: VZ - VD / 2, parent: root });
      m.userData.keep = true;
      box(1.9, 0.35, VD + 0.2, stoneM, { x: x + 0.05, y: spring - 0.1, z: VZ, parent: root });
      box(1.9, 0.35, VD + 0.2, stoneM, { x: x + SPAN - 0.05, y: spring - 0.1, z: VZ, parent: root });
      if (x > -36 && x < 32) { nav.rect(x - 0.2, VZ - VD / 2 - 0.4, x + 0.95, VZ + VD / 2 + 0.4, 1); nav.rect(x + SPAN - 0.95, VZ - VD / 2 - 0.4, x + SPAN + 0.2, VZ + VD / 2 + 0.4, 1); }
    }
    // deck, cornice, railings, tracks, catenary
    box(X1 - X0, 0.5, VD + 0.6, stoneM, { x: (X0 + X1) / 2, y: VH + 0.25, z: VZ, parent: root });
    const iron = mat(0x2c2e31, { roughness: 0.5, metalness: 0.6 });
    for (const sd of [-1, 1]) {
      box(X1 - X0, 0.06, 0.06, iron, { x: (X0 + X1) / 2, y: VH + 1.5, z: VZ + sd * (VD / 2 + 0.2), parent: root });
      for (let x = X0; x < X1; x += 1.2) box(0.05, 1.0, 0.05, iron, { x, y: VH + 1.0, z: VZ + sd * (VD / 2 + 0.2), parent: root, cast: false });
    }
    box(X1 - X0, 0.12, 2.4, mat(0x7c7670, { roughness: 1 }), { x: (X0 + X1) / 2, y: VH + 0.56, z: VZ, parent: root, cast: false });
    for (const sd of [-0.55, 0.55]) box(X1 - X0, 0.08, 0.08, mat(0x9aa0a6, { metalness: 0.8, roughness: 0.3 }), { x: (X0 + X1) / 2, y: VH + 0.66, z: VZ + sd, parent: root, cast: false });
    for (let x = X0 + 4; x < X1; x += 10) {
      box(0.18, 4.2, 0.18, iron, { x, y: VH + 2.6, z: VZ - VD / 2 + 0.2, parent: root });
      box(0.12, 0.12, 2.6, iron, { x, y: VH + 4.4, z: VZ - VD / 2 + 1.3, parent: root });
    }
    box(X1 - X0, 0.025, 0.025, iron, { x: (X0 + X1) / 2, y: VH + 4.3, z: VZ, parent: root, cast: false });
    // lamps on the viaduct piers, posters inside the arches
    for (let x = X0 + SPAN; x < X1; x += SPAN * 2) {
      const lm = ball(0.22, mat(0xfff0cc, { emissive: 0xffd28a, emissiveIntensity: 0.8 }), { x, y: 5.2, z: VZ + VD / 2 + 0.3, parent: root }, 10);
      lm.castShadow = false;
    }

    // train running along the viaduct
    const train = new THREE.Group(); train.position.set(0, VH + 0.7, VZ); root.add(train);
    train.userData.keep = true;
    const bodyM = mat(0xe8e4dc, { roughness: 0.5 }), stripeM = mat(0xDC1F26, { roughness: 0.5 }), winM = mat(0xffe9b0, { emissive: 0xffd88a, emissiveIntensity: 0.6 }), roofM = mat(0x8d9196, { roughness: 0.6 });
    for (let c = 0; c < 4; c++) {
      const g = new THREE.Group(); g.position.x = -c * 10.6; train.add(g);
      box(10.2, 2.5, 2.6, bodyM, { y: 1.45, parent: g });
      box(10.22, 0.2, 2.62, stripeM, { y: 0.75, parent: g });
      box(10.0, 0.3, 2.2, roofM, { y: 2.85, parent: g });
      for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) box(1.1, 0.8, 0.04, winM, { x: -4.2 + k * 1.65, y: 1.75, z: sd * 1.31, parent: g, cast: false });
      box(1.2, 0.35, 0.8, roofM, { x: 2.5, y: 3.15, parent: g });
      if (c === 0) box(0.04, 1.0, 2.0, winM, { x: 5.11, y: 1.8, parent: g, cast: false });
    }
    train.traverse((o) => { o.userData.keep = true; });
    updates.push((dt, t) => { train.position.x = ((t * 7) % 120) - 50; });

    // ----- shops -----
    const place = {
      limited: [-25.2, -1.2, 0], goods: [-19.8, -1.2, 0], candle: [-13.6, -1.4, 0],
      noodles: [-21.6, -12, 0], print: [-14.6, -11.6, 0],
      press: [0, -11.2, 0], flower: [4.6, -0.6, 0],
      books: [16.4, -12.4, 0], bakery: [21.8, -12.4, 0], craft: [27.4, -12, -0.12],
      vintage: [18.6, -1.6, 0], studio: [26.2, -1.2, -0.08],
    };
    const shopPts = [];
    for (const s of CITY.shops) {
      const p = place[s.id]; if (!p) continue;
      const def = s.id === 'press' ? { ...s, style: 'redbrick', roof: 'flat', floors: 3, sign: 'warm', awning: '#DC1F26' } : s;
      const photo = photoEnabled(s.id); // photoreal house; the code-built one stays as the ?glb=0 look
      if (photo && s.id === 'press') p[0] = 3.6; // tower and print hall are one model
      const b = photo ? photoShop(s) : hongdaeShop(def, { seed: s.slot * 13 + 5 });
      ctx.addShop(b, s, p[0], 0, p[1], p[2]);
      shopPts.push(new THREE.Vector3(p[0], b.height + 1.5, p[1]));
      if (photo) continue; // roof signs, roller and camera belong to the model
      if (s.id === 'press') {
        // wide print hall beside the tower, with big bulb letters on the roof
        const hall = new THREE.Group(); hall.position.set(p[0] + 6.3, 0, p[1] - 0.3); root.add(hall);
        box(7.4, 6.2, 5.0, mat(0xffffff, { map: redBrick(1.6, 1.4), roughness: 0.9 }), { y: 3.1, parent: hall });
        for (let i = 0; i < 4; i++) {
          const x = -2.7 + i * 1.8;
          mesh(new THREE.PlaneGeometry(1.3, 2.0), mat(0xffd9a0, { emissive: 0xffc070, emissiveIntensity: 0.5 }), { x, y: 3.9, z: 2.51, parent: hall, cast: false });
          box(1.3, 2.0, 0.03, glass(), { x, y: 3.9, z: 2.53, parent: hall, cast: false });
          mesh(new THREE.CircleGeometry(0.65, 16, 0, Math.PI), mat(0x2b2c30), { x, y: 4.9, z: 2.52, parent: hall, cast: false });
        }
        box(7.6, 0.3, 5.2, stoneM, { y: 6.3, parent: hall });
        nav.orect(p[0] + 6.3, p[1] - 0.3, 4.1, 2.9, 0, 1);
        const sg = new THREE.Group(); sg.position.set(p[0] + 6.3, 7.0, p[1] + 1.2); root.add(sg);
        const tex = bulbLetters('KOLLAB PRESS', 1024, 300, { body: '#DC1F26', bg: '#1d1d1f', step: 12, bulb: 4 });
        mesh(new THREE.PlaneGeometry(7.6, 2.2), signMat(tex, 0.7), { y: 1.2, z: 0.05, parent: sg, cast: false });
        for (const sd of [-3.2, -1, 1, 3.2]) box(0.1, 2.4, 0.1, iron, { x: sd, y: 0.9, z: -0.3, parent: sg });
        box(7.4, 0.08, 0.08, iron, { y: 0.15, z: -0.3, parent: sg });
        shopPts.push(new THREE.Vector3(p[0] + 6.3, 9.6, p[1]));
      }
      if (s.roller) {
        // a giant print roller on the roof, KOLLAB PRESS printed on it
        const g = new THREE.Group(); g.position.set(p[0], b.height - 0.1, p[1] + 0.2); root.add(g);
        const rt = textCanvas(512, 256, (c, w, h) => { c.fillStyle = '#eee7da'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d1d1f'; c.font = '900 88px NanumSquare, Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KOLLAB', w / 2, h / 2 - 48); c.fillText('PRESS', w / 2, h / 2 + 52); });
        const rm = new THREE.MeshStandardMaterial({ map: rt, roughness: 0.6 });
        mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.4, 24), rm, { y: 1.5, rz: Math.PI / 2, parent: g });
        for (const sd of [-1, 1]) { box(0.3, 1.6, 0.9, iron, { x: sd * 1.85, y: 0.9, parent: g }); cyl(0.3, 0.3, 0.3, iron, { x: sd * 2.0, y: 1.5, rz: Math.PI / 2, parent: g }, 12); }
      }
      if (s.camera) {
        const g = new THREE.Group(); g.position.set(p[0] - 0.6, b.height - 0.1, p[1] + 0.6); root.add(g);
        box(1.7, 1.1, 0.9, mat(0x1d1d1f, { roughness: 0.4 }), { y: 0.65, parent: g });
        cyl(0.42, 0.45, 0.5, mat(0x2b2c30, { roughness: 0.3, metalness: 0.5 }), { y: 0.65, z: 0.65, rx: Math.PI / 2, parent: g }, 20);
        cyl(0.3, 0.3, 0.02, glass(), { y: 0.65, z: 0.91, rx: Math.PI / 2, parent: g }, 20);
        box(0.4, 0.2, 0.3, mat(0xd3d3d3, { metalness: 0.8, roughness: 0.3 }), { x: 0.5, y: 1.3, parent: g });
      }
    }

    // ----- EULJIRO steel arch over the lane entrance -----
    {
      const g = new THREE.Group(); g.position.set(-8.3, 0, 1.4); root.add(g);
      for (const sd of [-1, 1]) {
        box(0.45, 4.6, 0.45, iron, { x: sd * 2.4, y: 2.3, parent: g });
        ball(0.3, iron, { x: sd * 2.4, y: 4.75, parent: g }, 10);
        nav.disc(-8.3 + sd * 2.4, 1.4, 0.45, 1);
      }
      const arc = mesh(new THREE.TorusGeometry(2.4, 0.16, 8, 28, Math.PI), iron, { y: 3.6, parent: g });
      arc.castShadow = true;
      const tex = bulbLetters('EULJIRO', 768, 200, { body: '#ffffff', bg: '#26282b', step: 10, bulb: 3.2 });
      mesh(new THREE.PlaneGeometry(4.0, 1.05), signMat(tex, 0.7), { y: 4.45, z: 0.12, parent: g, cast: false });
      mesh(new THREE.PlaneGeometry(4.0, 1.05), signMat(tex, 0.7), { y: 4.45, z: -0.12, ry: Math.PI, parent: g, cast: false });
      for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; bulbs.push(new THREE.Vector3(-8.3 + Math.cos(a) * 2.4, 3.6 + Math.sin(a) * 2.4, 1.6)); }
    }

    // ----- KOLLAB type tower in the square beside the arch -----
    const tower = photoEnabled('press') ? typeTower(root, -2.5, -1.5) : null;
    if (tower) nav.disc(-2.5, -1.5, tower.radius + 0.3, 1);

    // ----- TREASURE HUNT flower arch and a small walled garden by the promenade -----
    {
      const ax = -16, az = 6.2;
      flowerArch(root, flowers, ax, az, 0, 3.0, 8);
      const tex = bulbLetters('TREASURE HUNT', 900, 180, { body: '#fff3df', bg: '#2f6f5e', step: 9, bulb: 2.8 });
      mesh(new THREE.PlaneGeometry(2.8, 0.56), signMat(tex, 0.6), { x: ax, y: 3.65, z: az + 0.2, cast: false, parent: root });
      for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; bulbs.push(new THREE.Vector3(ax + Math.cos(a) * 1.5, 2.2 + Math.sin(a) * 1.5, az + 0.22)); }
      const wallM = mat(0xffffff, { map: redBrick(3, 0.4), roughness: 0.9 });
      for (const [x0, x1] of [[-27, ax - 1.8], [ax + 1.8, -9]]) {
        box(x1 - x0, 0.9, 0.4, wallM, { x: (x0 + x1) / 2, y: 0.45, z: az, parent: root });
        box(x1 - x0 + 0.1, 0.12, 0.5, stoneM, { x: (x0 + x1) / 2, y: 0.95, z: az, parent: root });
        nav.rect(x0, az - 0.35, x1, az + 0.35, 1);
        flowers.addRect((x0 + x1) / 2, az - 1.2, x1 - x0 - 0.6, 1.4, 0, 90, 300 + x0 | 0);
      }
      for (const x of [-27, ax - 1.8, ax + 1.8, -9]) box(0.6, 1.3, 0.6, stoneM, { x, y: 0.65, z: az, parent: root });
      trees.green(-23, 4.6, 1.1, 41); nav.disc(-23, 4.6, 0.6, 1);
      trees.green(-11, 4.4, 1.0, 42); nav.disc(-11, 4.4, 0.6, 1);
      bench(root, -20, 4.6, 0); nav.disc(-20, 4.6, 0.8, 1);
    }

    // ----- street life: lamps, string lights, trees, planters, a clock -----
    const lampPts = [[-10.4, -6], [-10.4, -15], [-4.6, -5.4], [9.5, -6], [12.6, -15.5], [13, 2.6], [22, 2.8], [-24, 2.8], [-4.3, 3.3], [30.5, -6]];
    for (const [x, z] of lampPts) { lamp(root, x, z); nav.disc(x, z, 0.3, 1); }
    const sp = (x, y, z) => new THREE.Vector3(x, y, z);
    strings.add(sp(-22.4, 5.6, 1.2), sp(-10.4, 3.2, -6), 0.5);
    strings.add(sp(-10.4, 3.2, -6), sp(-3, 6.4, -8.6), 0.5);
    strings.add(sp(-3, 6.4, -8.6), sp(9.5, 3.2, -6), 0.6);
    strings.add(sp(9.5, 3.2, -6), sp(18.6, 5.6, 0.7), 0.6);
    strings.add(sp(9.5, 3.2, -6), sp(16.4, 5.6, -10.1), 0.5);
    strings.add(sp(-14.6, 5.6, -9.3), sp(-13.6, 5.6, 0.9), 0.7);
    strings.add(sp(-4.3, 3.2, 3.3), sp(4.6, 3.6, 1.7), 0.3);
    strings.add(sp(-27, 3.6, -17), sp(-21.6, 5.6, -9.7), 0.4);
    for (const [x, z, s] of [[9.2, -2.6, 1.15], [31.5, 2.6, 1.2], [-31, -7, 1.1], [12, -17, 1.0], [-6.5, -15.5, 0.9]]) { trees.green(x, z, s, 60 + x | 0); nav.disc(x, z, 0.6, 1); }
    // cafe tables in front of FLOWER
    const wood = mat(0x8a5a3c, { roughness: 0.8 });
    for (const [x, z] of [[1.4, 2.6], [8, 2.6]]) {
      cyl(0.55, 0.55, 0.06, wood, { x, y: 0.75, z, parent: root }, 14); cyl(0.05, 0.05, 0.75, iron, { x, y: 0.37, z, parent: root }, 6);
      for (const sd of [-1, 1]) cyl(0.22, 0.22, 0.45, wood, { x: x + sd * 0.8, y: 0.22, z, parent: root }, 10);
      nav.disc(x, z, 1.1, 1);
    }
    for (const [x, z] of [[-5.2, -8], [11.4, -9], [-28.5, -4]]) { box(1.6, 0.5, 0.6, mat(0x3a3b3e), { x, y: 0.25, z, parent: root }); flowers.addRect(x, z, 1.5, 0.5, 0.5, 30, x * 7 | 0); nav.rect(x - 0.9, z - 0.4, x + 0.9, z + 0.4, 1); }

    // ----- LIVE board and clocks -----
    const bx = -27, bz = RIVER_Z - 4.2, bry = Math.atan2((DOCK.x0 + DOCK.x1) / 2 - bx, DOCK.z0 + 3 - bz);
    const board = liveBoard(root, bx, bz, bry); board.group.scale.setScalar(1.35);
    nav.orect(bx, bz, 3.8, 0.6, bry, 1);
    const CLOCK = tower ? [0.7, 4.0] : [-4.4, 4.2]; // clear of the type tower
    const clocks = [streetClock(root, CLOCK[0], CLOCK[1], -0.3), streetClock(root, DOCK.x1 + 2.0, RIVER_Z - 1.4, -0.35)];
    nav.disc(CLOCK[0], CLOCK[1], 0.5, 1); nav.disc(DOCK.x1 + 2.0, RIVER_Z - 1.4, 0.5, 1);
    void r; void shops;

    return {
      board, clocks, look: (k) => tower && tower.look(k),
      yaw: -0.42, pitch: 0.66,
      fitPts: [...shopPts, new THREE.Vector3(-34, VH + 4, VZ), new THREE.Vector3(32, VH + 4, VZ), new THREE.Vector3(bx - 3, 0, bz + 2)],
      boardPoint: new THREE.Vector3(bx + Math.sin(bry) * 3.2, 0, bz + Math.cos(bry) * 3.2),
      walkStart: new THREE.Vector3(-8.3, 0, 8.2),
      walkStartYaw: Math.atan2(2.3, -20.2),
    };
  });
}
