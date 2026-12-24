// One small pastel boutique per brand: glass shop front, lit sign, little screen, LIVE ON sign, flowers.
import * as THREE from 'three';
import { mat, box, cyl, ball, mesh, rng } from '../common.js';
import { plasterTex, interiorTex, textCanvas, fitFont } from './util.js';
import { plasterMaterial, premiumGroundFloor } from './premium.js';
import { addModel } from './model3d.js';
import { glassPopupShell } from './popup.js';
import { demafFront, raumeFront, cosrxFront } from './fronts.js';
import { shaishaishaiFront, muzigaeFront } from './fronts-makeup.js';
import { photoShop, photoEnabled } from '../village/photo-shop.js';

export const W = 5.2, D = 4.6, FLOOR = 3.25;

// Materials whose glow follows day/evening.
export const glow = { interior: [], signs: [], screens: [] };

let glassMat = null;
export function glass() {
  if (!glassMat) {
    // clear shop glass: thin, slightly green-blue edge tint, sharp reflections
    glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdcecef, roughness: 0.02, metalness: 0.0, transparent: true, opacity: 0.2,
      clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, reflectivity: 0.6,
      iridescence: 0.04, iridescenceIOR: 1.5, iridescenceThicknessRange: [180, 620], envMapIntensity: 2.4, depthWrite: false,
    });
  }
  return glassMat;
}

let interiorMats = [];
export function interiorMat(v) {
  if (!interiorMats[v]) {
    const t = interiorTex(v);
    interiorMats[v] = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.9 });
    glow.interior.push(interiorMats[v]);
  }
  return interiorMats[v];
}

function roundedShape(w, d, r, rFront = r) {
  const s = new THREE.Shape(), x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2;
  // y here becomes -z after rotation, so y0 side is the front (+z).
  s.moveTo(x0 + rFront, y0);
  s.lineTo(x1 - rFront, y0); s.quadraticCurveTo(x1, y0, x1, y0 + rFront);
  s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r);
  s.lineTo(x0, y0 + rFront); s.quadraticCurveTo(x0, y0, x0 + rFront, y0);
  return s;
}

function body(w, d, h, r, rFront, material) {
  const g = new THREE.ExtrudeGeometry(roundedShape(w, d, r, rFront), { depth: h, bevelEnabled: false, curveSegments: 10 });
  g.rotateX(-Math.PI / 2); // extrude goes up; shape y (front at y0 = -d/2) maps to z = +d/2
  return mesh(g, material);
}

export function stripeAwning(c1, c2) {
  return textCanvas(256, 64, (g, w, h) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * w / 8, 0, w / 8, h); }
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, h - 10, w, 10);
  });
}

function nameSign(text, light = '#fff3dc') {
  const t = textCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#141414'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b9b9b9'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = light; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitFont(g, text, w - 70, 800, 66); g.shadowColor = 'rgba(255,230,180,0.9)'; g.shadowBlur = 14;
    g.fillText(text, w / 2, h / 2 + 3);
  });
  const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.5 });
  glow.signs.push(m);
  return m;
}

export function liveSign() {
  const make = (on) => textCanvas(256, 96, (g, w, h) => {
    g.fillStyle = on ? '#DC1F26' : '#3a2a2c'; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.fill();
    g.strokeStyle = on ? '#ffd2d4' : '#6b5557'; g.lineWidth = 5; g.stroke();
    g.fillStyle = on ? '#ffffff' : '#8c7476'; g.font = '900 46px NanumSquare, Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('LIVE ON', w / 2 + 12, h / 2 + 2);
    g.fillStyle = on ? '#ffffff' : '#6b5557'; g.beginPath(); g.arc(34, h / 2, 9, 0, 7); g.fill();
  });
  return { on: make(true), off: make(false) };
}

const ADS = [['NEW IN', '#f7a8c0', '#ffe0ea'], ['TODAY\u2019S PICK', '#c9a7ec', '#efe4ff'], ['SAMPLE', '#9fd3c7', '#e3f6f0']];
export function screenTex(shopName, k) {
  const [line, a, b] = ADS[k % ADS.length];
  return textCanvas(128, 224, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, b); gr.addColorStop(1, a);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(w / 2, h * 0.42, 34, 0, 7); g.fill();
    g.fillStyle = '#DC1F26'; g.fillRect(w / 2 - 8, h * 0.42 - 26, 16, 52);
    g.fillStyle = '#0A0A0A'; g.textAlign = 'center';
    fitFont(g, line, w - 16, 900, 20); g.fillText(line, w / 2, h * 0.74);
    fitFont(g, shopName, w - 20, 700, 15); g.fillText(shopName, w / 2, h * 0.86);
  });
}

// Builds one shop. Returns { group, hit, door (local), live: { set(on) }, screen, flowers: [[lx,ly,lz,w,d]] }
export function shopBuilding(shop, opts = {}) {
  if (photoEnabled(shop.id)) return photoShop(shop, opts); // photoreal house; the code-built one below stays as the ?glb=0 look
  const r = rng(opts.seed || 3);
  const group = new THREE.Group();
  const floors = shop.floors || 1;
  const H = floors * FLOOR + 0.35;
  const premium = !!opts.premium && (opts.variant || 'box') === 'box';
  const wallM = premium ? plasterMaterial(new THREE.Color(shop.color).getHex()) : mat(new THREE.Color(shop.color).getHex(), { map: plasterTex(), roughness: 0.92 });
  const trimHex = new THREE.Color(shop.trim || '#ffffff').getHex();
  const trimM = mat(trimHex, { roughness: 0.6 });
  const white = mat(0xffffff, { roughness: 0.6 });
  const fz = D / 2; // shop front plane
  const variant = opts.variant || 'box';
  const flowers = [];

  if (variant === 'glass' && opts.model) {
    // hince-style glass house: 3D inside (Higgsfield) + real glass, pastel frame, roof, curtains, sign built in code
    const h = 3.0;
    addModel(group, shop.id, { W, fz, glowList: glow.interior });
    const doors = glassPopupShell(group, { W, D, h, name: shop.brand || shop.name, glass: glass(), glowSigns: glow.signs, glowInterior: glow.interior });
    const ls = liveSign();
    const live = box(0.8, 0.3, 0.04, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: -W / 2 + 0.62, y: 0.42, z: fz + 0.07, parent: group });
    live.userData.keep = true;
    box(0.36, 0.62, 0.04, mat(0x111111, { roughness: 0.3, metalness: 0.4 }), { x: W / 2 - 0.5, y: 0.42, z: fz + 0.07, parent: group });
    const screen = mesh(new THREE.PlaneGeometry(0.3, 0.54), new THREE.MeshBasicMaterial({ map: screenTex(shop.brand || shop.name, 0), toneMapped: false }), { x: W / 2 - 0.5, y: 0.42, z: fz + 0.095, cast: false, parent: group });
    screen.userData.keep = true;
    flowers.push([-W / 2 - 0.5, 0, fz + 0.2, 0.6, 1.6], [W / 2 + 0.5, 0, fz + 0.2, 0.6, 1.6]);
    return { ...finish(group, shop, H + 1.4, { live, ls, screen, flowers, popupY: null }), setDoor: doors.set, depth: 1.7, nextAd() {} };
  }

  if (variant === 'glass') {
    // A small glass house for the pop-up: white frame, glass walls, gabled glass roof.
    const fr = mat(0xffffff, { roughness: 0.4 });
    box(W, 0.25, D, mat(0xf3e6e9, { roughness: 0.9 }), { y: 0.12, parent: group });
    const h = 3.0;
    for (const x of [-W / 2, -W / 6, W / 6, W / 2]) for (const z of [-D / 2, D / 2]) box(0.1, h, 0.1, fr, { x, y: h / 2, z, parent: group });
    for (const z of [-D / 2, 0, D / 2]) for (const x of [-W / 2, W / 2]) box(0.1, h, 0.1, fr, { x, y: h / 2, z, parent: group });
    for (const y of [0.3, h]) { box(W, 0.08, 0.08, fr, { y, z: fz, parent: group }); box(W, 0.08, 0.08, fr, { y, z: -fz, parent: group }); box(0.08, 0.08, D, fr, { x: W / 2, y, parent: group }); box(0.08, 0.08, D, fr, { x: -W / 2, y, parent: group }); }
    const gm = glass();
    box(W, h, 0.03, gm, { y: h / 2, z: fz, cast: false, parent: group });
    box(0.03, h, D, gm, { x: W / 2, y: h / 2, cast: false, parent: group });
    box(0.03, h, D, gm, { x: -W / 2, y: h / 2, cast: false, parent: group });
    const back = mesh(new THREE.PlaneGeometry(W - 0.2, h - 0.3), interiorMat(2), { y: h / 2 + 0.1, z: -fz + 0.05, parent: group });
    back.castShadow = false;
    // pink display tables inside
    for (const x of [-1.4, 0, 1.4]) { cyl(0.45, 0.45, 0.8, mat(0xf6c9d6, { roughness: 0.7 }), { x, y: 0.65, z: 0.2, parent: group }, 20); ball(0.2, mat(0xDC1F26, { roughness: 0.5 }), { x, y: 1.2, z: 0.2, parent: group }, 12); }
    // gabled roof
    const rise = 1.1, half = W / 2;
    const slope = Math.hypot(D / 2, rise);
    for (const sd of [-1, 1]) {
      const p = box(W + 0.15, 0.04, slope, gm, { y: h + rise / 2, z: sd * D / 4, rx: sd * Math.atan2(rise, D / 2), cast: false, parent: group });
      p.receiveShadow = false;
    }
    box(W + 0.2, 0.1, 0.1, fr, { y: h + rise, parent: group });
    for (const x of [-half, 0, half]) for (const sd of [-1, 1]) box(0.07, 0.07, slope, fr, { x, y: h + rise / 2, z: sd * D / 4, rx: sd * Math.atan2(rise, D / 2), parent: group });
    // sign on a front frame
    box(3.2, 0.55, 0.08, nameSign(shop.name), { y: h - 0.1, z: fz + 0.08, parent: group });
    const ls = liveSign();
    const live = box(1.15, 0.43, 0.06, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: -W / 2 + 0.75, y: 2.25, z: fz + 0.09, parent: group });
    live.userData.keep = true;
    const screen = mesh(new THREE.PlaneGeometry(0.46, 0.8), new THREE.MeshBasicMaterial({ map: screenTex(shop.name, 0), toneMapped: false }), { x: W / 2 - 0.4, y: 1.45, z: fz + 0.08, parent: group });
    screen.userData.keep = true;
    flowers.push([-W / 2 - 0.5, 0, fz + 0.2, 0.6, 1.6], [W / 2 + 0.5, 0, fz + 0.2, 0.6, 1.6]);
    return finish(group, shop, H + 1, { live, ls, screen, flowers, popupY: h + 0.55 });
  }

  // Brand shops you can walk into. Their fronts have real doors and only show the brand's own name.
  const front = { demaf: demafFront, raume: raumeFront, cosrx: cosrxFront, shaishaishai: shaishaishaiFront, muzigae: muzigaeFront }[shop.id];
  if (front) {
    if (shop.id === 'demaf') addModel(group, 'demaf', { W, fz, glowList: glow.interior });
    const f = front(group, { W, D, FLOOR, H, fz, glass: glass(), glow, liveSign, flowers, plaster: plasterMaterial });
    const b = finish(group, shop, f.top || H + 0.6, { live: f.live, ls: f.ls, screen: f.screen, flowers, popupY: null });
    return { ...b, door: new THREE.Vector3(f.doorX, 0, D / 2 + 1.35), setDoor: f.doors.set, depth: f.depth || 2.3, nextAd() {} };
  }

  if (opts.model) {
    // One finished 3D model (GLB) for the whole building; only the LIVE ON sign and the little screen are added here.
    addModel(group, shop.id, { W, fz, glowList: glow.interior });
    const ls = liveSign();
    const live = box(0.78, 0.29, 0.05, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: -W / 2 + 0.62, y: 3.3, z: fz + 0.14, parent: group });
    live.userData.keep = true;
    const scr = W / 2 - 0.42;
    box(0.4, 0.76, 0.05, mat(0x111111, { roughness: 0.3, metalness: 0.4 }), { x: scr, y: 1.3, z: fz + 0.1, parent: group });
    const screen = mesh(new THREE.PlaneGeometry(0.34, 0.68), new THREE.MeshBasicMaterial({ map: screenTex(shop.name, 1), toneMapped: false }), { x: scr, y: 1.3, z: fz + 0.13, cast: false, parent: group });
    screen.userData.keep = true;
    return finish(group, shop, H + 0.6, { live, ls, screen, flowers, popupY: null });
  }

  // Main body
  let live, ls, screen;
  if (premium) {
    // realistic test: real ground floor (room behind glass), upper floors as before
    const b = body(W, D, H - FLOOR, 0.25, 0.25, wallM); b.position.y = FLOOR; group.add(b);
    const pf = premiumGroundFloor(group, { W, D, FLOOR, wallM, name: shop.brand || shop.name });
    glow.interior.push(...pf.glowMats);
    ls = liveSign();
    live = box(1.0, 0.38, 0.06, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: -1.45, y: pf.liveAt.y, z: D / 2 + 0.11, parent: group });
    live.userData.keep = true;
    const scr = W / 2 - 0.3;
    box(0.4, 0.76, 0.05, mat(0x111111, { roughness: 0.3, metalness: 0.4 }), { x: scr, y: 1.35, z: D / 2 + 0.03, parent: group });
    screen = mesh(new THREE.PlaneGeometry(0.34, 0.68), new THREE.MeshBasicMaterial({ map: screenTex(shop.name, 1), toneMapped: false }), { x: scr, y: 1.35, z: D / 2 + 0.06, cast: false, parent: group });
    screen.userData.keep = true;
  } else {
    const rr = variant === 'round' ? 1.5 : 0.25;
    group.add(body(W, D, H, 0.25, rr, wallM));
    box(W + 0.12, 0.22, D + 0.12, mat(0xe9e4e2, { roughness: 0.9 }), { y: 0.11, parent: group }); // plinth

    // Storefront glass with a lit interior behind
    const gw = variant === 'round' ? W - 3.0 : W - 1.1, gh = 2.2;
    mesh(new THREE.PlaneGeometry(gw, gh), interiorMat(r() * 3 | 0), { y: 0.3 + gh / 2, z: fz + 0.015, cast: false, parent: group });
    box(gw, gh, 0.02, glass(), { y: 0.3 + gh / 2, z: fz + 0.06, cast: false, parent: group });
    // frames and mullions
    box(gw + 0.14, 0.1, 0.1, trimM, { y: 0.3, z: fz + 0.06, parent: group });
    box(gw + 0.14, 0.1, 0.1, trimM, { y: 0.3 + gh, z: fz + 0.06, parent: group });
    for (const k of [-0.5, -0.17, 0.17, 0.5]) box(0.08, gh, 0.1, trimM, { x: k * gw, y: 0.3 + gh / 2, z: fz + 0.06, parent: group });
    // door handle bar
    box(0.03, 0.6, 0.05, mat(0xd3d3d3, { metalness: 0.8, roughness: 0.3 }), { x: 0.12 * gw, y: 1.2, z: fz + 0.1, parent: group });

    // Striped awning
    const awTex = stripeAwning(shop.trim && shop.trim !== '#ffffff' ? shop.trim : '#f39fb0', '#ffffff');
    const awning = box(gw + 0.3, 0.06, 1.0, new THREE.MeshStandardMaterial({ map: awTex, roughness: 0.85 }), { y: 2.72, z: fz + 0.48, rx: 0.32, parent: group });
    awning.castShadow = true;
    // scalloped edge
    for (let i = 0; i < 9; i++) ball(0.12, mat(0xffffff, { roughness: 0.85 }), { x: (i / 8 - 0.5) * (gw + 0.1), y: 2.53, z: fz + 0.95, parent: group }, 8).scale.set(1, 0.6, 0.4);

    // Sign band with the lit name sign and the LIVE ON sign
    const signW = W - 2.05;
    box(signW, 0.52, 0.08, nameSign(shop.name), { x: 0.75, y: 3.06, z: fz + 0.05, parent: group });
    ls = liveSign();
    live = box(1.18, 0.44, 0.06, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: -W / 2 + 0.78, y: 3.06, z: fz + 0.06, parent: group });
    live.userData.keep = true;

    // Little digital screen beside the glass
    const scr = variant === 'round' ? W / 2 - 1.15 : W / 2 - 0.28;
    box(0.44, 0.84, 0.06, mat(0x111111, { roughness: 0.4 }), { x: scr, y: 1.42, z: fz + 0.04, parent: group });
    screen = mesh(new THREE.PlaneGeometry(0.38, 0.76), new THREE.MeshBasicMaterial({ map: screenTex(shop.name, r() * 3 | 0), toneMapped: false }), { x: scr, y: 1.42, z: fz + 0.075, cast: false, parent: group });
    screen.userData.keep = true;

  }
  // Band between floors
  box(W + 0.16, 0.16, D + 0.16, trimM, { y: FLOOR + 0.12, parent: group });

  // Upper floor windows with flower boxes
  if (floors >= 2) {
    const n = variant === 'round' ? 2 : 3, ww = 1.05, wh = 1.45, y0 = FLOOR + 0.75;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (W - 1.4) / Math.max(1, n - 1) * (n === 2 ? 0.7 : 1);
      mesh(new THREE.PlaneGeometry(ww, wh), interiorMat((i + 1) % 3), { x, y: y0 + wh / 2, z: fz + 0.015, cast: false, parent: group });
      box(ww, wh, 0.02, glass(), { x, y: y0 + wh / 2, z: fz + 0.05, cast: false, parent: group });
      box(ww + 0.16, 0.09, 0.09, white, { x, y: y0, z: fz + 0.05, parent: group });
      box(ww + 0.16, 0.09, 0.09, white, { x, y: y0 + wh, z: fz + 0.05, parent: group });
      box(0.08, wh, 0.09, white, { x: x - ww / 2, y: y0 + wh / 2, z: fz + 0.05, parent: group });
      box(0.08, wh, 0.09, white, { x: x + ww / 2, y: y0 + wh / 2, z: fz + 0.05, parent: group });
      box(0.05, wh, 0.07, white, { x, y: y0 + wh / 2, z: fz + 0.05, parent: group });
      // arched top for a softer, prettier look
      if (variant !== 'round') { const a = mesh(new THREE.CylinderGeometry(ww / 2 + 0.08, ww / 2 + 0.08, 0.09, 16, 1, false, -Math.PI / 2, Math.PI), white, { x, y: y0 + wh, z: fz + 0.05, rx: Math.PI / 2, parent: group }); a.scale.set(1, 1, 0.5); }
      box(ww + 0.1, 0.18, 0.3, mat(0xfaf6f3, { roughness: 0.8 }), { x, y: y0 - 0.12, z: fz + 0.18, parent: group });
      flowers.push([x, y0 - 0.02, fz + 0.18, ww, 0.22, 'box']);
    }
    // a small balcony on some shops
    if (r() < 0.45) {
      box(W - 0.6, 0.08, 0.7, white, { y: FLOOR + 0.25, z: fz + 0.38, parent: group });
      for (let i = 0; i <= 10; i++) box(0.03, 0.5, 0.03, mat(0x2b2b2b, { metalness: 0.6, roughness: 0.4 }), { x: (i / 10 - 0.5) * (W - 0.7), y: FLOOR + 0.5, z: fz + 0.7, parent: group });
      box(W - 0.6, 0.04, 0.04, mat(0x2b2b2b, { metalness: 0.6, roughness: 0.4 }), { y: FLOOR + 0.75, z: fz + 0.7, parent: group });
    }
  }

  // Roof: slab, parapet, roof garden or terrace
  const top = H;
  const roofM = mat(0xeeeae7, { roughness: 0.95 });
  box(W - 0.2, 0.08, D - 0.2, roofM, { y: top - 0.04, parent: group });
  for (const [x, z, w, d] of [[0, fz - 0.06, W, 0.12], [0, -fz + 0.06, W, 0.12], [W / 2 - 0.06, 0, 0.12, D], [-W / 2 + 0.06, 0, 0.12, D]]) box(w, 0.3, d, trimM, { x, y: top + 0.15, z, parent: group });
  const kind = opts.roof || ['garden', 'terrace', 'ac', 'garden'][r() * 4 | 0];
  if (kind === 'garden') {
    box(W - 0.5, 0.14, D - 0.5, mat(0x86b86a, { roughness: 1 }), { y: top + 0.07, parent: group });
    for (let i = 0; i < 6; i++) ball(0.28 + r() * 0.2, mat(0x6aa356, { roughness: 0.95 }), { x: (r() - 0.5) * (W - 1.2), y: top + 0.3, z: (r() - 0.5) * (D - 1.2), parent: group }, 10);
    flowers.push([0, top + 0.14, 0, W - 0.9, D - 0.9, 'roof']);
  } else if (kind === 'terrace') {
    for (const [x, z] of [[-1.2, -0.4], [1.0, 0.5]]) {
      cyl(0.03, 0.03, 1.4, mat(0xcccccc), { x, y: top + 0.7, z, parent: group }, 6);
      cyl(0.02, 0.85, 0.35, mat(0xffffff, { roughness: 0.8 }), { x, y: top + 1.45, z, parent: group }, 14);
      cyl(0.35, 0.35, 0.05, mat(0xffffff), { x, y: top + 0.6, z, parent: group }, 14);
    }
    flowers.push([-W / 2 + 0.45, top + 0.3, 0, 0.3, D - 1.0, 'roof'], [W / 2 - 0.45, top + 0.3, 0, 0.3, D - 1.0, 'roof']);
  } else if (kind === 'ac') {
    box(0.8, 0.5, 0.5, mat(0xf2f2f2, { roughness: 0.6 }), { x: W / 2 - 1.0, y: top + 0.25, z: -0.6, parent: group });
    cyl(0.18, 0.18, 0.02, mat(0x888888), { x: W / 2 - 1.0, y: top + 0.3, z: -0.34, rx: Math.PI / 2, parent: group }, 12);
  } else if (kind === 'dome') {
    const dm = new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass());
    dm.position.set(0, top, -0.2); dm.castShadow = false; group.add(dm);
    for (let i = 0; i < 8; i++) { const rib = mesh(new THREE.TorusGeometry(1.26, 0.03, 4, 16, Math.PI), mat(0xffffff), { y: top, z: -0.2, ry: i * Math.PI / 8, parent: group }); rib.castShadow = true; }
    cyl(1.3, 1.3, 0.12, mat(0xffffff), { y: top + 0.06, z: -0.2, parent: group }, 24);
  } else if (kind === 'pergola') {
    const pm = mat(shop.trim && shop.trim !== '#ffffff' ? new THREE.Color(shop.trim).getHex() : 0xffffff, { roughness: 0.6 });
    for (const x of [-W / 2 + 0.4, W / 2 - 0.4]) for (const z of [-D / 2 + 0.4, D / 2 - 0.4]) box(0.1, 1.5, 0.1, pm, { x, y: top + 0.75, z, parent: group });
    for (let i = 0; i < 6; i++) box(W - 0.6, 0.08, 0.08, pm, { y: top + 1.5, z: (i / 5 - 0.5) * (D - 0.8), parent: group });
    for (let i = 0; i < 10; i++) ball(0.25, mat(0x6aa356, { roughness: 0.95 }), { x: (r() - 0.5) * (W - 0.8), y: top + 1.55, z: (r() - 0.5) * (D - 0.8), parent: group }, 8);
    flowers.push([0, top + 1.6, 0, W - 0.8, D - 0.8, 'roof']);
  }

  // Planters by the door
  if (!premium) for (const sd of [-1, 1]) {
    const x = sd * (W / 2 + 0.05);
    cyl(0.3, 0.24, 0.45, mat(0xf5f1ee, { roughness: 0.7 }), { x, y: 0.22, z: fz + 0.45, parent: group }, 14);
    flowers.push([x, 0.45, fz + 0.45, 0.45, 0.45, 'pot']);
  }
  return finish(group, shop, H + (kind === 'pergola' ? 1.7 : kind === 'dome' ? 1.3 : 0.4), { live, ls, screen, flowers, popupY: null });
}

export function finish(group, shop, height, { live, ls, screen, flowers, popupY }, { w = W, d = D, x = 0 } = {}) {
  // invisible tap target
  const hitM = new THREE.MeshBasicMaterial(); hitM.visible = false;
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, height + 0.5, d + 2.0), hitM);
  hit.position.set(x, (height + 0.5) / 2, 0.6); hit.userData = { shop: shop.id, keep: true };
  group.add(hit);
  let liveOn = false, screenK = 0;
  return {
    group, hit, height, flowers, popupY,
    door: new THREE.Vector3(0, 0, D / 2 + 1.35),
    setLive(on) { liveOn = on; live.material.map = on ? ls.on : ls.off; live.material.emissive = new THREE.Color(on ? 0xff3a40 : 0x000000); live.material.emissiveMap = on ? ls.on : null; live.material.emissiveIntensity = on ? 1.4 : 0; live.material.needsUpdate = true; },
    blink(t) { if (liveOn) live.material.emissiveIntensity = 1.0 + 0.6 * (Math.sin(t * 6) > 0 ? 1 : 0); },
    nextAd() { screenK++; const old = screen.material.map; screen.material.map = screenTex(shop.name, screenK); screen.material.needsUpdate = true; old.dispose(); },
  };
}
