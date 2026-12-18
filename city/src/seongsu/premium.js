// "Realistic" test version of one boutique's ground floor (the SKINCARE shop).
// Same simple shapes, but real-looking materials: troweled plaster with a normal map,
// travertine stone, brass frames, clear reflective glass, and a real lit room behind the glass
// (oak floor, arched back-lit shelves, bottles, a counter, pendant lights).
// Textures are made by us (city/public/tex), so there is no licence to track.
import * as THREE from 'three';
import { mat, box, cyl, ball, mesh, canvasTex } from '../common.js';
import { gardenBed } from './garden.js';

const loader = new THREE.TextureLoader();
const texCache = new Map();
function tex(name, { srgb = true, repeat = [1, 1] } = {}) {
  const key = name + repeat.join(',');
  if (!texCache.has(key)) {
    const t = loader.load('/tex/' + name);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, t);
  }
  return texCache.get(key);
}

// Pastel plaster with real surface relief. World-sized UVs: one texture tile = 2.5 m.
export function plasterMaterial(hex) {
  return new THREE.MeshStandardMaterial({
    color: hex, map: tex('plaster_c.jpg', { repeat: [0.4, 0.4] }),
    normalMap: tex('plaster_n.jpg', { srgb: false, repeat: [0.4, 0.4] }), normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: tex('plaster_r.jpg', { srgb: false, repeat: [0.4, 0.4] }), roughness: 1.0,
  });
}
const stoneM = () => new THREE.MeshStandardMaterial({
  color: 0xffffff, map: tex('stone_c.jpg', { repeat: [0.6, 0.6] }), normalMap: tex('stone_n.jpg', { srgb: false, repeat: [0.6, 0.6] }),
  normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.55,
});
const brass = new THREE.MeshStandardMaterial({ color: 0xd2ab6e, metalness: 1, roughness: 0.28, envMapIntensity: 1.3 });
const clearGlass = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.1, depthWrite: false,
  clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.4, specularIntensity: 1,
});

// Box-mapped UVs in metres, so textures keep their real size on any box.
function worldUV(geo, scale = 1) {
  geo.computeBoundingBox();
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (ay >= az) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u * scale; uv[i * 2 + 1] = v * scale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
function wbox(w, h, d, m, o) { const g = worldUV(new THREE.BoxGeometry(w, h, d)); return mesh(g, m, o); }

// Soft baked light for the inside walls: brighter near the ceiling and behind the shelves.
function roomWallTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#fff6f4'); gr.addColorStop(0.55, '#f6dcdc'); gr.addColorStop(1, '#e6c4c6');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}
function ceilingTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fbf6f4'; g.fillRect(0, 0, w, h);
    for (const [x, y] of [[0.25, 0.3], [0.5, 0.3], [0.75, 0.3], [0.25, 0.7], [0.5, 0.7], [0.75, 0.7]]) {
      const rg = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, 26);
      rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.25, '#fff3dd'); rg.addColorStop(1, 'rgba(255,243,221,0)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
    }
  });
}
function archShape(w, h) {
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
  return s;
}
function letterTex(text) {
  return canvasTex(1024, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = '400 112px "Times New Roman", Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const spaced = text.split('').join('\u200a\u200a');
    g.fillStyle = '#7a5a2c'; g.fillText(spaced, w / 2 + 3, h / 2 + 4); // shadow edge
    const gr = g.createLinearGradient(0, 30, 0, 130); gr.addColorStop(0, '#f3dcaa'); gr.addColorStop(0.5, '#c99a52'); gr.addColorStop(1, '#f0d29a');
    g.fillStyle = gr; g.fillText(spaced, w / 2, h / 2);
  });
}
function boardTex(text) {
  return canvasTex(1024, 160, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0A0A0A'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 118; do { g.font = `700 ${fs}px "Times New Roman", Georgia, serif`; fs -= 4; } while (g.measureText(text).width > w - 90 && fs > 40);
    g.fillText(text.split('').join('\u200a'), w / 2, h / 2 + 6);
  });
}
function bladeTex(text) {
  return canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = '#fbfaf8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9a26a'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#2a2523'; g.font = '400 64px "Times New Roman", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4);
  });
}
function aoTex() {
  return canvasTex(64, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,20,25,0.55)'); gr.addColorStop(1, 'rgba(40,20,25,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, { srgb: false });
}

// Bottle shapes (profiles turned on a lathe).
const PROFILES = {
  serum: [[0, 0], [0.055, 0], [0.06, 0.01], [0.06, 0.15], [0.05, 0.17], [0.02, 0.18], [0.02, 0.2], [0, 0.2]],
  pump: [[0, 0], [0.07, 0], [0.075, 0.015], [0.075, 0.22], [0.04, 0.25], [0.015, 0.26], [0.015, 0.3], [0, 0.3]],
  jar: [[0, 0], [0.08, 0], [0.085, 0.01], [0.085, 0.07], [0.08, 0.075], [0, 0.075]],
  tube: [[0, 0], [0.035, 0], [0.04, 0.02], [0.04, 0.2], [0.02, 0.24], [0, 0.24]],
};
const lathe = new Map();
function bottleGeo(kind) {
  if (!lathe.has(kind)) lathe.set(kind, new THREE.LatheGeometry(PROFILES[kind].map(([x, y]) => new THREE.Vector2(x, y)), 18));
  return lathe.get(kind);
}
const BOTTLE_MATS = [
  new THREE.MeshPhysicalMaterial({ color: 0xf6c4cf, roughness: 0.15, clearcoat: 1 }),
  new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, clearcoat: 0.8 }),
  new THREE.MeshPhysicalMaterial({ color: 0xc98a52, roughness: 0.1, clearcoat: 1 }),
  new THREE.MeshPhysicalMaterial({ color: 0xe9d6ee, roughness: 0.2, clearcoat: 1 }),
];
const capM = new THREE.MeshStandardMaterial({ color: 0xd8b47a, metalness: 1, roughness: 0.3 });
function bottle(parent, kind, x, y, z, k) {
  const b = mesh(bottleGeo(kind), BOTTLE_MATS[k % BOTTLE_MATS.length], { x, y, z, parent, cast: false });
  if (kind !== 'jar') { const top = PROFILES[kind].at(-1)[1]; cyl(0.022, 0.022, 0.04, capM, { x, y: y + top, z, parent, cast: false }, 10); }
  return b;
}

// Builds the ground floor of the shop. Returns the interior materials (they glow more at dusk).
export function premiumGroundFloor(group, { W, D, FLOOR, wallM, name }) {
  const fz = D / 2;
  const gw = 3.9, gy0 = 0.32, gh = 2.42, gTop = gy0 + gh, T = 0.3; // opening and wall thickness
  const glowMats = [];

  // ---- facade wall with the shop-window opening ----
  const s = new THREE.Shape();
  s.moveTo(-W / 2, 0); s.lineTo(-gw / 2, 0); s.lineTo(-gw / 2, gTop); s.lineTo(gw / 2, gTop); s.lineTo(gw / 2, 0); s.lineTo(W / 2, 0);
  s.lineTo(W / 2, FLOOR); s.lineTo(-W / 2, FLOOR); s.lineTo(-W / 2, 0);
  const fg = worldUV(new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }));
  mesh(fg, wallM, { z: fz - T, parent: group });
  // moulded surround around the opening
  const trim = wallM;
  wbox(gw + 0.36, 0.16, 0.1, trim, { y: gTop + 0.08, z: fz + 0.04, parent: group });
  wbox(gw + 0.5, 0.06, 0.14, trim, { y: gTop + 0.19, z: fz + 0.06, parent: group });
  for (const sd of [-1, 1]) wbox(0.18, gTop, 0.1, trim, { x: sd * (gw / 2 + 0.09), y: gTop / 2, z: fz + 0.04, parent: group });
  // side and back walls of the ground floor
  for (const sd of [-1, 1]) wbox(T, FLOOR, D - T, wallM, { x: sd * (W / 2 - T / 2), y: FLOOR / 2, z: -T / 2, parent: group });
  wbox(W - 2 * T, FLOOR, T, wallM, { y: FLOOR / 2, z: -fz + T / 2, parent: group });

  // ---- stone plinth, sills and door step ----
  const st = stoneM();
  wbox(W + 0.1, gy0, 0.42, st, { y: gy0 / 2, z: fz - 0.12, parent: group });
  wbox(1.7, 0.06, 0.7, st, { y: 0.03, z: fz + 0.3, parent: group });
  // contact shadow on the pavement
  const ao = new THREE.MeshBasicMaterial({ map: aoTex(), transparent: true, depthWrite: false, color: 0xffffff });
  mesh(new THREE.PlaneGeometry(W + 0.6, 0.9), ao, { y: 0.015, z: fz + 0.5, rx: -Math.PI / 2, cast: false, receive: false, parent: group }).userData.keep = true;

  // ---- the room behind the glass ----
  const rw = W - 2 * T - 0.04, rh = FLOOR - 0.04, rd = D - 2 * T - 0.04; // a hair inside the walls (no flicker)
  const wallT = roomWallTex();
  const wallIn = new THREE.MeshStandardMaterial({ map: wallT, emissive: 0xffffff, emissiveMap: wallT, emissiveIntensity: 0.35, roughness: 0.9, side: THREE.BackSide });
  const floorIn = new THREE.MeshStandardMaterial({ map: tex('oak_c.jpg', { repeat: [2, 2] }), roughness: 0.45, side: THREE.BackSide, emissive: 0x6a4a30, emissiveIntensity: 0.5 });
  const ceilT = ceilingTex();
  const ceilIn = new THREE.MeshStandardMaterial({ map: ceilT, emissive: 0xffffff, emissiveMap: ceilT, emissiveIntensity: 0.6, roughness: 1, side: THREE.BackSide });
  const none = new THREE.MeshBasicMaterial({ visible: false });
  wallIn.userData.mult = 1.9; ceilIn.userData.mult = 2.2;
  glowMats.push(wallIn, ceilIn);
  const room = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), [wallIn, wallIn, ceilIn, floorIn, none, wallIn]);
  room.position.set(0, rh / 2 + 0.01, 0); room.receiveShadow = false; room.userData.keep = true; group.add(room);

  // arched back-lit shelf niches on the back wall
  const nicheGlow = new THREE.MeshStandardMaterial({ color: 0xfff1e6, emissive: 0xffe2c4, emissiveIntensity: 0.9, roughness: 0.8 });
  nicheGlow.userData.mult = 2.4; glowMats.push(nicheGlow);
  const shelfM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false });
  const backZ = -rd / 2 + 0.02;
  const nW = 0.95, nH = 2.3;
  const kinds = ['serum', 'pump', 'jar', 'tube'];
  let k = 0;
  for (const nx of [-1.35, 0, 1.35]) {
    const ng = new THREE.ShapeGeometry(archShape(nW, nH), 24);
    mesh(ng, nicheGlow, { x: nx, y: 0.25, z: backZ, cast: false, parent: group });
    // a white frame around the arch
    const fr = new THREE.Shape(); fr.absarc(0, 0, nW / 2 + 0.07, 0, Math.PI, false); fr.lineTo(-nW / 2, 0); fr.absarc(0, 0, nW / 2, Math.PI, 0, true); fr.lineTo(nW / 2 + 0.07, 0);
    mesh(new THREE.ExtrudeGeometry(fr, { depth: 0.05, bevelEnabled: false, curveSegments: 20 }), mat(0xffffff, { roughness: 0.5 }), { x: nx, y: 0.25 + nH - nW / 2, z: backZ, cast: false, parent: group });
    for (const sd of [-1, 1]) box(0.07, nH - nW / 2, 0.05, mat(0xffffff, { roughness: 0.5 }), { x: nx + sd * (nW / 2 + 0.035), y: 0.25 + (nH - nW / 2) / 2, z: backZ + 0.025, cast: false, parent: group });
    for (const sy of [0.75, 1.2, 1.65]) {
      box(nW - 0.04, 0.025, 0.28, shelfM, { x: nx, y: sy, z: backZ + 0.15, cast: false, parent: group });
      for (let i = 0; i < 4; i++) bottle(group, kinds[(k + i) % 4], nx - 0.33 + i * 0.22, sy + 0.013, backZ + 0.15, k + i);
      k++;
    }
  }
  // centre table with products and a little vase of flowers
  const table = stoneM();
  cyl(0.55, 0.55, 0.06, table, { y: 0.86, z: 0.15, cast: false, parent: group }, 32);
  cyl(0.22, 0.3, 0.83, mat(0xf3ece8, { roughness: 0.6 }), { y: 0.43, z: 0.15, cast: false, parent: group }, 24);
  [[-0.3, 0.1], [-0.12, 0.32], [0.18, 0.28], [0.32, 0.02], [0.05, -0.2]].forEach(([x, z], i) => bottle(group, kinds[i % 4], x, 0.89, 0.15 + z, i + 1));
  cyl(0.06, 0.05, 0.18, mat(0xffffff, { roughness: 0.2 }), { x: -0.05, y: 0.98, z: 0.1, cast: false, parent: group }, 14);
  [0xf7a8c0, 0xffffff, 0xf27fa1, 0xffc8d8, 0xc9a7ec].forEach((c, i) => ball(0.05, mat(c, { roughness: 0.8 }), { x: -0.05 + Math.cos(i * 1.3) * 0.06, y: 1.12 + (i % 2) * 0.03, z: 0.1 + Math.sin(i * 1.3) * 0.06, cast: false, parent: group }, 10));
  // pendant globes
  const globe = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d6, emissiveIntensity: 1.6, roughness: 0.3 });
  globe.userData.mult = 4; glowMats.push(globe);
  for (const x of [-1.2, 0, 1.2]) {
    cyl(0.006, 0.006, 0.7, brass, { x, y: rh - 0.35, z: 0.4, cast: false, parent: group }, 4);
    ball(0.13, globe, { x, y: rh - 0.78, z: 0.4, cast: false, parent: group }, 16);
  }

  // ---- shop front: brass frames, glass, double doors ----
  const fzG = fz - 0.12; // glass sits a little back from the wall face
  const doorW = 1.5, sideW = (gw - doorW) / 2;
  const bar = (w, h, x, y) => box(w, h, 0.07, brass, { x, y, z: fzG, parent: group });
  bar(gw, 0.05, 0, gy0 + 0.025); bar(gw, 0.05, 0, gTop - 0.025); bar(gw, 0.04, 0, gTop - 0.42); // transom
  for (const x of [-gw / 2 + 0.025, -doorW / 2, doorW / 2, gw / 2 - 0.025]) bar(0.05, gh, x, gy0 + gh / 2);
  // side windows (fixed glass) and transom glass
  for (const sd of [-1, 1]) box(sideW, gh - 0.1, 0.012, clearGlass, { x: sd * (doorW / 2 + sideW / 2), y: gy0 + gh / 2, z: fzG, cast: false, parent: group });
  box(doorW, 0.36, 0.012, clearGlass, { y: gTop - 0.22, z: fzG, cast: false, parent: group });
  // door leaves: glass in slim brass frames, long pull handles
  const dh = gh - 0.46;
  for (const sd of [-1, 1]) {
    const cx = sd * doorW / 4;
    box(doorW / 2 - 0.06, dh - 0.08, 0.012, clearGlass, { x: cx, y: gy0 + dh / 2, z: fzG + 0.02, cast: false, parent: group });
    for (const x of [cx - doorW / 4 + 0.04, cx + doorW / 4 - 0.04]) box(0.035, dh, 0.05, brass, { x, y: gy0 + dh / 2, z: fzG + 0.02, parent: group });
    box(doorW / 2 - 0.06, 0.12, 0.05, brass, { x: cx, y: gy0 + 0.06, z: fzG + 0.02, parent: group }); // kick plate
    box(doorW / 2 - 0.06, 0.035, 0.05, brass, { x: cx, y: gy0 + dh - 0.02, z: fzG + 0.02, parent: group });
    const hx = sd * 0.09;
    cyl(0.016, 0.016, 0.95, brass, { x: hx, y: 1.3, z: fzG + 0.11, parent: group }, 10);
    for (const y of [0.9, 1.7]) cyl(0.01, 0.01, 0.08, brass, { x: hx, y, z: fzG + 0.07, rx: Math.PI / 2, parent: group }, 6);
  }

  // ---- signs and lamps on the wall ----
  // brand name board: white face, black letters, brass edge, lit at night
  const bt0 = boardTex(name);
  const boardM = new THREE.MeshStandardMaterial({ map: bt0, emissive: 0xffffff, emissiveMap: bt0, emissiveIntensity: 0.12, roughness: 0.5 });
  boardM.userData.mult = 0.5; glowMats.push(boardM);
  box(2.62, 0.4, 0.06, brass, { x: 0.55, y: gTop + 0.36, z: fz + 0.1, parent: group });
  const lp = mesh(new THREE.PlaneGeometry(2.54, 0.34), boardM, { x: 0.55, y: gTop + 0.36, z: fz + 0.135, cast: false, parent: group });
  lp.userData.keep = true;
  // blade sign on a brass bracket at the left corner
  const bx = -W / 2 + 0.25;
  cyl(0.015, 0.015, 0.95, brass, { x: bx, y: 3.02, z: fz + 0.47, rx: Math.PI / 2, parent: group }, 8);
  const bt = bladeTex(name);
  const face = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.6 }), edge = mat(0xfbfaf8);
  const blade = box(0.05, 0.42, 0.86, [face, face, edge, edge, edge, edge], { x: bx, y: 2.75, z: fz + 0.52, parent: group });
  blade.userData.keep = true;
  // wall sconces either side of the window
  const lampGlow = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe0b0, emissiveIntensity: 1.2, roughness: 0.4 });
  lampGlow.userData.mult = 3; glowMats.push(lampGlow);
  for (const sd of [-1, 1]) {
    const x = sd * (gw / 2 + 0.42);
    box(0.1, 0.16, 0.04, brass, { x, y: 2.1, z: fz + 0.02, parent: group });
    cyl(0.07, 0.05, 0.22, lampGlow, { x, y: 2.24, z: fz + 0.12, cast: false, parent: group }, 14);
  }
  // planter beds either side of the door
  for (const sd of [-1, 1]) {
    const bed = gardenBed(1.55, 0.52, { h: 0.45, seed: sd > 0 ? 5 : 2, hydrangeas: 3, tulips: 16 });
    bed.position.set(sd * 1.75, 0, fz + 0.42); group.add(bed);
  }
  return { glowMats, liveAt: { x: -W / 2 + 0.78, y: gTop + 0.37 } };
}
