// SEONGSU: the first KOLLAB City village. Pastel boutiques around a fountain plaza,
// flower paths, an elevated railway behind, the river and the ferry dock in front.
import { street, groundDetail } from '../village/photo-props.js';
import { photoOn } from '../village/photo-load.js';
import * as THREE from 'three';
import { mat, box, cyl, mesh, rng, chibi, animateChibi } from '../common.js';
import { plant as grow, floraOn } from '../flora/index.js';
import { checkinZone } from './checkin.js';
import { FlowerField, batchStatic, textCanvas } from './util.js';
import { shopBuilding, glow, glass, W, D } from './buildings.js';
import { Trees, lamp, lampBanner, bench, flowerArch, StringLights, streetClock, liveBoard, stage, dressStaff, lights } from './props.js';
import { buildRiver, ferry, railway, train, RIVER_Z, DOCK, riverGlow } from './river.js';
import { skyDome, petals, blendLook } from './sky.js';
import { NavGrid } from './nav.js';
import { loadKit, place, megakitEnabled } from './megakit.js';
import { modelEnabled } from './model3d.js';
import { fountain } from './fountain.js';

export const PLAZA = { x: 0, z: -2.8, r: 8.5 };

// Where each of the 12 shops stands: x, z, rotation (front faces local +z), look variant, roof kind.
const SLOTS = [
  [-18.75, -15, 0, 'box', 'garden'], [-11.25, -15, 0, 'round', 'terrace'], [-3.75, -15, 0, 'box', 'ac'],
  [3.75, -15, 0, 'box', 'dome'], [11.25, -15, 0, 'round', 'garden'], [18.75, -15, 0, 'box', 'pergola'],
  [-23.2, -2.8, 0.85, 'box', 'terrace'], [23.2, -2.8, -0.85, 'glass', null],
  [-20.5, 7.5, 0, 'box', 'garden'], [-12.5, 7.5, 0, 'round', 'ac'], [12.5, 7.5, 0, 'box', 'pergola'], [20.5, 7.5, 0, 'box', 'terrace'],
];

// Paved areas: [x0, z0, x1, z1]
const PATHS = [
  [-25, -12.9, 25, -9.6], [-40, 9.9, 40, RIVER_Z], [-3.4, -9.6, 3.4, 9.9], [-22.5, -4.7, 22.5, -1.0],
  [-17.9, -1.0, -15.1, 9.9], [15.1, -1.0, 17.9, 9.9],
];

function groundTexture() {
  // world x[-40,40], z[-40, RIVER_Z]; 26 px per metre
  const X0 = -40, Z0 = -40, WX = 80, WZ = RIVER_Z + 40, S = 24;
  const r = rng(12);
  const tile = document.createElement('canvas'); tile.width = tile.height = 96;
  {
    const g = tile.getContext('2d'); g.fillStyle = '#cdbcb2'; g.fillRect(0, 0, 96, 96);
    const cols = ['#eadbd2', '#f1e3db', '#e4d3cb', '#efdcd6', '#e7dcd0', '#f3e7df'];
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) {
      const x = i * 32 + (j % 2) * 16, y = j * 12;
      g.fillStyle = cols[r() * cols.length | 0]; g.fillRect(x + 1, y + 1, 30, 10);
    }
  }
  const plazaTile = document.createElement('canvas');
  return canvasTexFrom(WX * S, WZ * S, (g, w, h) => {
    const px = (x) => (x - X0) * S, pz = (z) => (z - Z0) * S;
    // grass
    g.fillStyle = '#a3cf86'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(80,140,60,0.10)' : 'rgba(220,240,180,0.10)'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.025)'; g.fillRect(0, i * h / 40, w, h / 80); }
    // paths
    const pat = g.createPattern(tile, 'repeat');
    for (const [x0, z0, x1, z1] of PATHS) {
      g.fillStyle = '#d8c7bd'; g.fillRect(px(x0) - 4, pz(z0) - 4, (x1 - x0) * S + 8, (z1 - z0) * S + 8);
      g.fillStyle = pat; g.fillRect(px(x0), pz(z0), (x1 - x0) * S, (z1 - z0) * S);
    }
    // plaza: rings of pinkish stone
    const cx = px(PLAZA.x), cz = pz(PLAZA.z), R = PLAZA.r * S;
    g.fillStyle = '#dccbc2'; g.beginPath(); g.arc(cx, cz, R + 5, 0, 7); g.fill();
    for (let ring = 0; ring < 14; ring++) {
      const r0 = R - ring * (R / 14), r1 = r0 - R / 14;
      const n = Math.max(8, Math.round(r0 / 14));
      for (let k = 0; k < n; k++) {
        const a0 = k / n * Math.PI * 2 + ring * 0.2, a1 = (k + 1) / n * Math.PI * 2 + ring * 0.2;
        g.fillStyle = ['#f0dfd8', '#ead6cf', '#f4e6df', '#e6d2cc', '#efe0e4'][(k + ring) % 5];
        g.beginPath(); g.arc(cx, cz, r0 - 1, a0, a1 - 0.01); g.arc(cx, cz, r1 + 1, a1 - 0.01, a0, true); g.closePath(); g.fill();
      }
    }
    g.strokeStyle = '#c9a9a6'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cz, R * 0.55, 0, 7); g.stroke();
    // fallen petals
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${245 + r() * 10 | 0},${170 + r() * 40 | 0},${195 + r() * 30 | 0},${0.5 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 2.5, 1.2 + r(), r() * 3, 0, 7); g.fill(); }
    void plazaTile;
  }, { X0, Z0, WX, WZ });
}
function canvasTexFrom(w, h, draw, meta) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.userData.meta = meta; return t;
}

export function createSeongsu(CITY) {
  street.photo = photoOn; // photoreal lamps, benches, ferry
  const scene = new THREE.Scene();
  const root = new THREE.Group(); scene.add(root);
  const flowers = new FlowerField(9000, ['hydrangea', 'hydrangea_pink', 'rose', 'tulip', 'peony', 'lavender', 'cosmos', 'rose_white']);
  const MK = megakitEnabled();
  const trees = new Trees({ mk: MK, kinds: ['zelkova', 'zelkova', 'birch'] });
  const beds = [], lawns = [];
  const strings = new StringLights();
  const nav = new NavGrid(-27, -13.2, 27, RIVER_Z + 6.5, 0.5);

  // ----- sky, light, fog -----
  const sky = skyDome(); scene.add(sky.dome);
  scene.fog = new THREE.Fog(0xe4eef3, 70, 190);
  const hemi = new THREE.HemisphereLight(0xe3f1ff, 0xb7d3a4, 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3e0, 3.0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 30, bottom: -30, near: 1, far: 160 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // ----- ground -----
  const detail = (m) => (street.photo ? groundDetail(m) : m);
  const gt = groundTexture(), gm = gt.userData.meta;
  const ground = mesh(new THREE.PlaneGeometry(gm.WX, gm.WZ), detail(new THREE.MeshStandardMaterial({ map: gt, roughness: 0.95 })), { x: gm.X0 + gm.WX / 2, y: 0, z: gm.Z0 + gm.WZ / 2, rx: -Math.PI / 2, cast: false });
  root.add(ground);
  // real brick pavers on every path (photo-like color + bump), plaza rings drawn on top
  if (new URLSearchParams(location.search).get('real') !== '0') {
    const tl = new THREE.TextureLoader();
    const pc = tl.load('/tex/paver_c.jpg'), pn = tl.load('/tex/paver_n.jpg');
    pc.colorSpace = THREE.SRGBColorSpace;
    for (const t of [pc, pn]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
    for (const [x0, z0, x1, z1] of PATHS) {
      const w = x1 - x0, d = z1 - z0;
      const geo = new THREE.PlaneGeometry(w, d);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * w) / 2, (z0 + uv.getY(i) * d) / 2);
      const m = new THREE.MeshStandardMaterial({ map: pc, normalMap: pn, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.88 });
      mesh(geo, m, { x: (x0 + x1) / 2, y: 0.008, z: (z0 + z1) / 2, rx: -Math.PI / 2, cast: false, parent: root }).receiveShadow = true;
    }
    const disc = new THREE.CircleGeometry(PLAZA.r + 0.25, 64);
    const duv = disc.attributes.uv, dp = disc.attributes.position;
    for (let i = 0; i < duv.count; i++) { const x = PLAZA.x + dp.getX(i), z = PLAZA.z - dp.getY(i); duv.setXY(i, (x - gm.X0) / gm.WX, 1 - (z - gm.Z0) / gm.WZ); }
    mesh(disc, detail(new THREE.MeshStandardMaterial({ map: gt, normalMap: pn, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.85 })), { x: PLAZA.x, y: 0.014, z: PLAZA.z, rx: -Math.PI / 2, cast: false, parent: root }).receiveShadow = true;
  }
  mesh(new THREE.CircleGeometry(150, 48, 0, Math.PI), detail(mat(0x9fc985, { roughness: 1 }).clone()), { y: -0.03, z: RIVER_Z, rx: -Math.PI / 2, cast: false, parent: root }).scale.set(1, 0.36, 1);
  // hills far behind
  for (let i = 0; i < 26; i++) { const x = -64 + i * 5.1, z = -38 - (i % 3) * 3; trees.green(x, z, 1.35 + (i % 2) * 0.2, 200 + i); }

  // ----- shops -----
  nav.rect(-27, -13.2, 27, RIVER_Z - 0.2, 0); // open the land
  const shops = new Map();
  CITY.shops.forEach((s) => {
    const [x, z, ry, variant, roof] = SLOTS[s.slot];
    const b = shopBuilding(s, { variant, roof, seed: s.slot * 13 + 5, model: modelEnabled(s.id) });
    b.group.position.set(x, 0, z); b.group.rotation.y = ry;
    root.add(b.group); b.group.updateMatrixWorld(true);
    // flowers belonging to the building (window boxes, pots, roof)
    for (const [lx, ly, lz, w, d, kind] of b.flowers) {
      const p = new THREE.Vector3(lx, ly, lz); b.group.localToWorld(p);
      const dens = kind === 'roof' ? 10 : kind === 'pot' ? 140 : kind === 'box' ? 130 : 30;
      flowers.addRect(p.x, p.z, w, d, p.y, dens, s.slot * 31 + Math.round(lx * 10), undefined, ry);
    }
    const door = b.door.clone(); b.group.localToWorld(door);
    const extra = Math.max(0, (b.back || 0) - D / 2); // the photoreal houses reach further back than the old ones
    nav.orect(x - Math.sin(ry) * extra / 2, z - Math.cos(ry) * extra / 2, W / 2 + 0.35, (D + extra) / 2 + 0.35, ry, 1);
    shops.set(s.id, { ...b, shop: s, door, x, z, ry, labelPos: new THREE.Vector3(x, b.height + 1.2, z) });
  });

  // ----- plaza: fountain, benches, lamps, clock, LIVE NOW board, stage -----
  const fnt = fountain(root, PLAZA.x, PLAZA.z); nav.disc(PLAZA.x, PLAZA.z, 2.9, 1);
  for (const a of [45, 135, 225, 315]) {
    const rad = a * Math.PI / 180, bx = PLAZA.x + Math.cos(rad) * 6.6, bz = PLAZA.z + Math.sin(rad) * 6.6;
    bench(root, bx, bz, Math.atan2(PLAZA.x - bx, PLAZA.z - bz));
    nav.disc(bx, bz, 0.9, 1);
  }
  const plazaLamps = [];
  for (const a of [20, 160, 70, 110]) {
    const rad = a * Math.PI / 180, lx = PLAZA.x + Math.cos(rad) * 8.9, lz = PLAZA.z + Math.sin(rad) * 8.9;
    lamp(root, lx, lz); nav.disc(lx, lz, 0.3, 1); plazaLamps.push(new THREE.Vector3(lx, 3.35, lz));
  }
  // string lights over the plaza (like a canopy)

  const clocks = [streetClock(root, -3.6, 4.6, 0.25), streetClock(root, DOCK.x1 + 2.0, RIVER_Z - 1.4, -0.35)];
  nav.disc(-3.6, 4.6, 0.5, 1); nav.disc(DOCK.x1 + 2.0, RIVER_Z - 1.4, 0.5, 1);
  const board = liveBoard(root, 9.0, -7.4, -0.28); nav.orect(9.0, -7.4, 2.9, 0.5, -0.28, 1);
  stage(root, strings, -9.4, -7.4, 0.3); nav.orect(-9.4, -7.4, 1.9, 1.3, 0.3, 1);

  // ----- flower arches over the paths -----
  flowerArch(root, flowers, 0, 7.4, 0, 5.4, 4);

  // ----- flower beds along the paths (low stone edging) -----
  const edge = mat(0xe9e2dc, { roughness: 0.9 });
  const bed = (x0, z0, x1, z1, seed) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    box(w, 0.28, d, edge, { x: cx, y: 0.14, z: cz, parent: root });
    box(w - 0.12, 0.06, d - 0.12, mat(0x6b4f3a, { roughness: 1 }), { x: cx, y: 0.29, z: cz, parent: root, cast: false });
    flowers.addRect(cx, cz, w - 0.2, d - 0.2, 0.3, MK ? 16 : 34, seed);
    beds.push([x0, z0, x1, z1, seed]);
    nav.rect(x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2, 1);
  };
  bed(-4.5, 0.3, -3.6, 6.2, 101); bed(3.6, 0.3, 4.5, 6.2, 102);
  bed(-4.5, -9.3, -3.6, -6.6, 103); bed(3.6, -9.3, 4.5, -6.6, 104);
  bed(-21.5, -0.8, -18.4, -0.1, 105); bed(-14.6, -0.8, -9.6, -0.1, 106); bed(9.6, -0.8, 14.6, -0.1, 107); bed(18.4, -0.8, 21.5, -0.1, 108);
  bed(-21.5, -5.6, -14.6, -4.9, 109); bed(14.6, -5.6, 21.5, -4.9, 110);
  bed(-8.0, 8.6, -4.2, 9.5, 111); bed(4.2, 8.6, 8.0, 9.5, 112);
  // wild flower meadows on the lawns
  const meadow = [[-14.5, -9.2, -5.5, -5.8], [12.5, -9.2, 22.5, -5.8], [-14.8, 0.2, -10.0, 4.5], [9.6, 0.2, 15.0, 4.5], [-8.6, 1.5, -4.8, 7.6], [4.8, 1.5, 8.6, 7.6], [-26, -9.4, -23, 3.0], [23, -9.4, 26, 3.0], [-27, 3, -24, 9.6], [24, 3, 27, 9.6]];
  lawns.push(...meadow);
  meadow.forEach(([x0, z0, x1, z1], i) => flowers.addRect((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0.0, 5, 300 + i));

  // ----- trees -----
  const cherries = [[-25.5, 5.5], [25.5, 5.5], [-25.6, -8.6], [25.8, -8.6], [-7.0, 5.2], [7.0, 5.2]];
  cherries.forEach(([x, z], i) => { trees.cherry(x, z, 1 + (i % 3) * 0.12, i + 1); nav.disc(x, z, 0.5, 1); });
  // tree crowns as simple spheres, so the walking camera stays out of them
  const crowns = cherries.map(([x, z], i) => { const sc = 1 + (i % 3) * 0.12; return MK ? [new THREE.Vector3(x, 3.4 * sc, z), 2.5 * sc] : [new THREE.Vector3(x, 3.2 * sc, z), 2.1 * sc]; });
  crowns.push([new THREE.Vector3(-9.4, 1.4, -7.4), 2.4]); // stage
  for (let i = 0; i < 16; i++) { const x = -40 + i * 5.3 + (i % 2) * 1.5, z = -21 - (i % 3) * 2.2; trees.green(x, z, 1.0 + (i % 4) * 0.12, 50 + i); }
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) trees.green(sx * (30 + (i % 2) * 3), -15 + i * 4.5, 1.2, 120 + i + (sx > 0 ? 10 : 0));

  // ----- lamps along the promenade and back street -----
  for (const x of [-28, -16.5, -8.5, 9.5, 16.5, 28]) { lamp(root, x, 10.3); lampBanner(root, x, 10.3, x < 0 ? 0 : Math.PI); nav.disc(x, 10.3, 0.3, 1); }
  for (const x of [-15, -7.5, 7.5, 15]) { lamp(root, x, -9.9); lampBanner(root, x, -9.9, x < 0 ? Math.PI : 0); nav.disc(x, -9.9, 0.3, 1); }

  // ----- river, dock, ferry, railway -----
  const rv = buildRiver(root, flowers, strings);
  nav.rect(DOCK.x0 + 0.3, RIVER_Z - 0.4, DOCK.x1 - 0.2, DOCK.z1 - 0.4, 0);
  nav.orect(rv.kiosk.position.x, rv.kiosk.position.z, 1.1, 0.9, 0, 1);
  nav.disc(rv.signpost.position.x, rv.signpost.position.z, 0.35, 1);
  nav.rect(DOCK.x0 - 3.6 - 2.4, RIVER_Z - 1.4, DOCK.x0 - 3.6 + 2.4, RIVER_Z - 0.6, 1); // SEONGSU sign base
  const deckY = railway(root);
  const tr = train(deckY); scene.add(tr);
  const boat = ferry(); boat.position.set(DOCK.x1 + 1.6, -0.6, DOCK.z0 + 3.4); boat.rotation.y = 0; scene.add(boat);
  const boatHome = boat.position.clone();
  const boatHit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.5, 7.4), Object.assign(new THREE.MeshBasicMaterial(), { visible: false }));
  boatHit.userData = { dock: true }; boat.add(boatHit); boatHit.position.y = 1.0;
  const dockHit = new THREE.Mesh(new THREE.BoxGeometry(DOCK.x1 - DOCK.x0 + 1, 3, DOCK.z1 - DOCK.z0 + 1), Object.assign(new THREE.MeshBasicMaterial(), { visible: false }));
  dockHit.position.set((DOCK.x0 + DOCK.x1) / 2, 1.5, (DOCK.z0 + DOCK.z1) / 2); dockHit.userData = { dock: true }; scene.add(dockHit);

  // ----- KOLLAB staff -----
  const staff = [];
  const mkStaff = (seed, x, z, ry, parent = scene) => {
    const c = dressStaff(chibi({ seed, shirt: 0x111111, pants: 0x111111, shoes: 0x111111, skin: [0xffd9bf, 0xf2c3a0, 0xd9a47e][seed % 3] }));
    c.position.set(x, parent === scene ? 0.05 : 0, z); c.rotation.y = ry; c.scale.setScalar(1.05); parent.add(c); staff.push(c); return c;
  };
  mkStaff(21, DOCK.x1 - 0.8, DOCK.z0 + 2.2, -0.6);
  mkStaff(22, DOCK.x0 + 2.0, DOCK.z0 + 4.4, 0.4);
  const captain = mkStaff(23, -0.4, 0.4, Math.PI * 0.85, boat); captain.position.y = 0.38; captain.position.z = 1.3; if (boat.userData.deck) captain.position.set(...boat.userData.deck);
  nav.disc(DOCK.x1 - 0.8, DOCK.z0 + 2.2, 0.4, 1); nav.disc(DOCK.x0 + 2.0, DOCK.z0 + 4.4, 0.4, 1);

  // ----- check-in zone: right of the main path, next to where the walk starts (sign kept low, clear of the LIVE NOW board) -----
  const checkin = checkinZone(root, 2.62, 2.35, -Math.PI / 2);
  { const [d, w, dp] = checkin.desk; nav.orect(d.x, d.z, w / 2, dp / 2, -Math.PI / 2, 1); }
  for (const [a, b] of checkin.ropes) nav.rect(Math.min(a.x, b.x) - 0.1, a.z - 0.12, Math.max(a.x, b.x) + 0.1, a.z + 0.12, 1);
  const host = mkStaff(24, checkin.hostAt.x, checkin.hostAt.z, -Math.PI / 2); host.position.y = 0.3; host.userData.waving = true;

  // ----- build instanced bits, then batch the static meshes -----
  trees.build(root);
  flowers.build(root);
  // MegaKit garden: real-looking flower clumps in the beds, flowering bushes, grass tufts on the lawns
  if (MK) loadKit().then((kit) => {
    const f3 = [], f4 = [], bushF = [], bush = [], grass = [], plant = [];
    beds.forEach(([x0, z0, x1, z1, seed]) => {
      const r = rng(seed + 50), w = x1 - x0, d = z1 - z0, long = Math.max(w, d), n = Math.max(2, Math.round(long / 0.75));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, j = (r() - 0.5) * 0.25;
        const x = w > d ? x0 + t * w : (x0 + x1) / 2 + j, z = w > d ? (z0 + z1) / 2 + j : z0 + t * d;
        (r() < 0.5 ? f3 : f4).push([x, 0.3, z, 0.26 + r() * 0.08, r() * 6.28]);
      }
      // a flowering bush at each end of the bed
      const ends = w > d ? [[x0 - 0.15, (z0 + z1) / 2], [x1 + 0.15, (z0 + z1) / 2]] : [[(x0 + x1) / 2, z0 - 0.15], [(x0 + x1) / 2, z1 + 0.15]];
      ends.forEach(([x, z]) => bushF.push([x, 0, z, 0.55 + r() * 0.1, r() * 6.28]));
    });
    lawns.forEach(([x0, z0, x1, z1], k) => {
      const r = rng(700 + k), area = (x1 - x0) * (z1 - z0), n = Math.round(area * 0.9);
      for (let i = 0; i < n; i++) grass.push([x0 + r() * (x1 - x0), 0, z0 + r() * (z1 - z0), 0.35 + r() * 0.25, r() * 6.28]);
      for (let i = 0; i < Math.round(area * 0.08); i++) plant.push([x0 + r() * (x1 - x0), 0, z0 + r() * (z1 - z0), 0.45 + r() * 0.2, r() * 6.28]);
      // a couple of green bushes in the lawn corners
      bush.push([x0 + 0.6, 0, z0 + 0.6, 0.6 + r() * 0.15, r() * 6.28], [x1 - 0.6, 0, z1 - 0.6, 0.6 + r() * 0.15, r() * 6.28]);
    });
    const old = () => { place(root, kit, 'Flower_3_Group', f3); place(root, kit, 'Flower_4_Group', f4); place(root, kit, 'Bush_Common_Flowers', bushF); place(root, kit, 'Bush_Common_Flowers', bush); };
    if (floraOn()) grow(root, [...bushF, ...bush].map(([x, y, z, s, ry], i) => ({ sp: i % 2 ? 'hydrangea' : 'hydrangea_pink', x, y, z, s: s * 1.7, ry }))).catch(old); else old();
    place(root, kit, 'Grass_Common_Short', grass, { shadow: false }); place(root, kit, 'Plant_1', plant, { shadow: false });
  }).catch((e) => console.warn('MegaKit garden skipped', e));
  strings.build(root);
  batchStatic(root);

  const pet = petals(); scene.add(pet.points);

  // tap targets
  const pickables = [...[...shops.values()].map((s) => s.hit), ...board.pickables, boatHit, dockHit];
  board.group.updateMatrixWorld(true);
  const boardHit = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.0, 0.6), Object.assign(new THREE.MeshBasicMaterial(), { visible: false }));
  boardHit.position.set(0, 2.9, 0); boardHit.userData = { board: true }; board.group.add(boardHit); pickables.push(boardHit);

  // ----- camera: fixed, looking down over the whole village -----
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 700);
  const view = { target: new THREE.Vector3(), pos: new THREE.Vector3(), base: null, focus: null, k: 0, fov: 30, fogNear: 70, fogFar: 190, zoom: 1, pan: new THREE.Vector3() };
  // Close-up "walk around" camera that sits behind and above the avatar.
  const follow = { on: false, k: 1, yaw: 0, pitch: 0.27, dist: 6.5, yawGoal: 0, pitchGoal: 0.27, distGoal: 6.5, at: new THREE.Vector3(), from: null, portrait: false };
  const colliders = pickables.filter((m) => m.userData.shop);
  const camRay = new THREE.Raycaster();
  function fit(w, h) {
    camera.aspect = w / h;
    const portrait = h > w;
    camera.fov = portrait ? 34 : 30; view.fov = camera.fov; follow.portrait = portrait;
    camera.updateProjectionMatrix();
    const pitch = portrait ? 1.22 : 0.62, yaw = 0;
    const pts = [];
    for (const [x, z, ry] of SLOTS) for (const [dx, dz] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2 + 1], [W / 2, D / 2 + 1]]) {
      const c = Math.cos(ry), s = Math.sin(ry);
      pts.push(new THREE.Vector3(x + dx * c + dz * s, 0, z - dx * s + dz * c), new THREE.Vector3(x + dx * c + dz * s, 6.6, z - dx * s + dz * c));
    }
    pts.push(new THREE.Vector3(DOCK.x1 + 3.2, 0, DOCK.z1 + 0.5), new THREE.Vector3(-26, 0, RIVER_Z + 1.5), new THREE.Vector3(26, 0, RIVER_Z + 1.5));
    if (!portrait) pts.push(new THREE.Vector3(0, deckY + 3.4, -27));
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const target = new THREE.Vector3(0, 0, 1.0);
    const topMargin = portrait ? 0.78 : 0.84, botMargin = portrait ? -0.6 : -0.92, side = portrait ? 1.0 : 0.97;
    let dist = 60;
    const v = new THREE.Vector3();
    for (let iter = 0; iter < 4; iter++) {
      // binary search the distance
      let lo = 10, hi = 400;
      for (let i = 0; i < 30; i++) {
        dist = (lo + hi) / 2;
        camera.position.copy(target).addScaledVector(dir, dist); camera.lookAt(target); camera.updateMatrixWorld(true);
        let ok = true;
        for (const p of pts) { v.copy(p).project(camera); if (v.x < -side || v.x > side || v.y > topMargin || v.y < botMargin) { ok = false; break; } }
        if (ok) hi = dist; else lo = dist;
      }
      dist = hi;
      camera.position.copy(target).addScaledVector(dir, dist); camera.lookAt(target); camera.updateMatrixWorld(true);
      // re-centre the projected box between the margins
      let minY = 9, maxY = -9, minX = 9, maxX = -9;
      for (const p of pts) { v.copy(p).project(camera); minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y); minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x); }
      const offY = ((topMargin + botMargin) / 2 - (minY + maxY) / 2), offX = -(minX + maxX) / 2;
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const scale = dist * Math.tan(camera.fov * Math.PI / 360);
      // move the target on the ground plane along the camera's up/right
      const fwd = new THREE.Vector3(up.x, 0, up.z).normalize();
      target.addScaledVector(fwd, -offY * scale / Math.max(0.3, Math.sin(pitch)));
      target.addScaledVector(right, -offX * scale * camera.aspect);
    }
    view.base = { target: target.clone(), pos: camera.position.clone() };
    view.fogNear = dist * 1.5; view.fogFar = dist * 4.5;
    if (!follow.on) { scene.fog.near = view.fogNear; scene.fog.far = view.fogFar; }
    if (follow.on) return;
    if (!view.focus) { view.target.copy(target); view.pos.copy(camera.position); }
  }
  function focusOn(p) { view.focus = p ? p.clone() : null; }
  // Switch between the whole-village view and the walking camera.
  function clampPan() {
    const lim = 34 * (1 - view.zoom) + 2;
    view.pan.x = THREE.MathUtils.clamp(view.pan.x, -lim, lim); view.pan.z = THREE.MathUtils.clamp(view.pan.z, -lim, lim * 0.6);
  }
  function setFollow(on, yaw) {
    if (on === follow.on) { if (yaw !== undefined) follow.yawGoal = yaw; return; }
    follow.on = on; follow.k = 0;
    follow.from = { pos: camera.position.clone(), target: view.target.clone(), fov: camera.fov };
    if (yaw !== undefined) follow.yaw = follow.yawGoal = yaw;
    view.zoom = 1; view.pan.set(0, 0, 0);
    if (!on) { view.focus = null; camera.fov = view.fov; camera.updateProjectionMatrix(); scene.fog.near = view.fogNear; scene.fog.far = view.fogFar; }
  }
  const fT = new THREE.Vector3(), fP = new THREE.Vector3(), fD = new THREE.Vector3();
  function followGoal() {
    const dist = follow.dist * (follow.portrait ? 1.2 : 1);
    fT.copy(follow.at); fT.y += 1.5;
    fD.set(Math.sin(follow.yaw) * Math.cos(follow.pitch), Math.sin(follow.pitch), Math.cos(follow.yaw) * Math.cos(follow.pitch));
    // keep the camera in front of walls between it and the avatar
    camRay.set(fT, fD); camRay.far = dist;
    const hit = camRay.intersectObjects(colliders, false)[0];
    let near = hit ? hit.distance : dist;
    for (const [c, r] of crowns) {
      // ray-sphere: first entry point along the ray
      const ox = fT.x - c.x, oy = fT.y - c.y, oz = fT.z - c.z;
      const b = ox * fD.x + oy * fD.y + oz * fD.z, cc = ox * ox + oy * oy + oz * oz - r * r, disc = b * b - cc;
      if (disc < 0) continue;
      const t0 = -b - Math.sqrt(disc);
      if (cc < 0) continue; // the avatar is under this crown: ignore it
      if (t0 > 0 && t0 < near) near = t0;
    }
    const d = near < dist ? Math.max(1.6, near - 0.4) : dist;
    fP.copy(fT).addScaledVector(fD, d);
    if (fP.y < 0.6) fP.y = 0.6;
  }

  // ----- sky blending -----
  let skyK = 0, skyTo = 0;
  function applyLook(k) {
    fnt.sky(k);
    const L = blendLook(k);
    sky.uniforms.top.value.copy(L.top); sky.uniforms.mid.value.copy(L.mid); sky.uniforms.horizon.value.copy(L.horizon); sky.uniforms.cloudCol.value.copy(L.cloud);
    scene.fog.color.copy(L.fog);
    hemi.color.copy(L.hemiSky); hemi.groundColor.copy(L.hemiGround); hemi.intensity = L.hemi;
    sun.color.copy(L.sun); sun.intensity = L.sunI; sun.position.set(...L.sunPos);
    scene.environmentIntensity = L.env;
    rv.water.color.copy(L.water);
    glow.interior.forEach((m) => (m.emissiveIntensity = L.interior * (m.userData.mult || 1)));
    [...glow.signs, ...riverGlow.signs].forEach((m) => (m.emissiveIntensity = L.signs)); checkin.signs.forEach((m) => (m.emissiveIntensity = 0.35 + k * 0.4));
    if (lights.lamp) lights.lamp.emissiveIntensity = L.lamp;
    if (lights.bulbs) lights.bulbs.emissiveIntensity = L.bulbs;
    if (lights.halo) lights.halo.opacity = 0.35 + k * 0.5;
    clocks.forEach((c) => (c.faceM.emissiveIntensity = 0.1 + k * 0.6));
    glass().iridescence = L.iridescence;
    pet.material.opacity = L.petals;
    tr.userData.win.emissiveIntensity = L.trainWin;
    scene.userData.exposure = L.exposure;
  }
  applyLook(0);

  // ----- ride the ferry -----
  let ride = null;
  function sail(done) { ride = { t: 0, done }; }

  let adT = 0, trainX = -80;
  return {
    scene, camera, pickables, shops, checkin, board, clocks, nav, boat, staff,
    dockPoint: new THREE.Vector3(DOCK.x1 - 0.6, 0.05, DOCK.z0 + 3.4),
    boardPoint: new THREE.Vector3(9.0 - 0.3, 0, -5.6),
    arrival: new THREE.Vector3((DOCK.x0 + DOCK.x1) / 2 - 0.6, 0.05, DOCK.z0 + 1.4),
    // where the walking view starts: just inside the flower arch, looking up the main path to the fountain
    walkStart: new THREE.Vector3(0, 0, 3.2),
    fit, focusOn, sail, setFollow, follow,
    zoomMap(k, at) {
      const z0 = view.zoom, z1 = THREE.MathUtils.clamp(z0 * k, 0.3, 1);
      if (z1 === z0) return;
      if (at) { const c = view.base.target.clone().add(view.pan); view.pan.addScaledVector(at.clone().sub(c), 1 - z1 / z0); view.pan.y = 0; }
      view.zoom = z1; if (z1 >= 0.999) view.pan.multiplyScalar(0);
      clampPan();
    },
    panMap(dx, dz) { view.pan.x += dx; view.pan.z += dz; clampPan(); },
    get mapZoom() { return view.zoom; },
    setSky(mode, instant = false) { skyTo = mode === 'evening' ? 1 : 0; if (instant) { skyK = skyTo; applyLook(skyK); } },
    get skyK() { return skyK; },
    update(dt, t) {
      // sky blend over ~4 seconds
      if (skyK !== skyTo) { skyK += Math.sign(skyTo - skyK) * Math.min(Math.abs(skyTo - skyK), dt / 4); applyLook(skyK); }
      sky.uniforms.shift.value = t * 0.004;
      fnt.update(t); checkin.update(dt, t);
      pet.update(dt, t);
      board.update(dt, t);
      rv.water.normalMap.offset.set(t * 0.01, t * 0.006);
      for (const s of shops.values()) s.blink(t);
      adT += dt; if (adT > 4) { adT = 0; for (const s of shops.values()) s.nextAd(); }
      // train runs across now and then
      trainX += dt * 9; if (trainX > 95) trainX = -120; tr.position.x = trainX;
      // ferry bobbing or sailing
      if (ride) {
        ride.t += dt;
        const k = Math.min(1, ride.t / 3.2), e = k * k * (3 - 2 * k);
        boat.position.x = boatHome.x + e * 34; boat.position.z = boatHome.z + Math.sin(e * Math.PI) * 2.5; boat.rotation.y = Math.PI / 2 * Math.min(1, k * 2.5);
        if (k >= 1) { const d = ride.done; ride = null; d && d(); }
      } else {
        boat.position.y = boatHome.y + Math.sin(t * 1.3) * 0.05; boat.rotation.z = Math.sin(t * 1.1) * 0.015;
      }
      boat.userData.flag.rotation.y = Math.sin(t * 3) * 0.2;
      // staff idle / wave
      staff.forEach((c, i) => { animateChibi(c, t + i, 0); const arm = c.userData.arms[1]; arm.rotation.z = c.userData.waving ? 2.4 + Math.sin(t * 8) * 0.35 : 0.12; });
      // camera: walking view
      if (follow.on) {
        const ek = Math.min(1, dt * 6);
        let dy = follow.yawGoal - follow.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        follow.yaw += dy * ek; follow.pitch += (follow.pitchGoal - follow.pitch) * ek; follow.dist += (follow.distGoal - follow.dist) * ek;
        followGoal();
        const fov = follow.portrait ? 58 : 48;
        if (follow.k < 1) {
          follow.k = Math.min(1, follow.k + dt / 2.6);
          const e = follow.k * follow.k * (3 - 2 * follow.k);
          view.pos.copy(follow.from.pos).lerp(fP, e);
          view.pos.y += Math.sin(e * Math.PI) * 4; // gentle swoop
          view.target.copy(follow.from.target).lerp(fT, e);
          camera.fov = follow.from.fov + (fov - follow.from.fov) * e;
          scene.fog.near = view.fogNear + (28 - view.fogNear) * e; scene.fog.far = view.fogFar + (130 - view.fogFar) * e;
        } else {
          view.pos.lerp(fP, Math.min(1, dt * 5)); view.target.lerp(fT, Math.min(1, dt * 7));
          camera.fov = fov; scene.fog.near = 28; scene.fog.far = 130;
        }
        camera.updateProjectionMatrix();
        camera.position.copy(view.pos); camera.lookAt(view.target);
        return;
      }
      if (follow.k < 1 && follow.from) {
        // flying back up to the whole-village view
        follow.k = Math.min(1, follow.k + dt / 1.8);
        const e = follow.k * follow.k * (3 - 2 * follow.k);
        view.pos.copy(follow.from.pos).lerp(view.base.pos, e); view.target.copy(follow.from.target).lerp(view.base.target, e);
        camera.fov = follow.from.fov + (view.fov - follow.from.fov) * e; camera.updateProjectionMatrix();
        camera.position.copy(view.pos); camera.lookAt(view.target);
        return;
      }
      // camera ease
      const baseT = view.base.target.clone().add(view.pan);
      const goalT = view.focus ? baseT.clone().lerp(view.focus, 0.15) : baseT;
      const goalP = view.base.pos.clone().sub(view.base.target).multiplyScalar(view.zoom * (view.focus ? 0.93 : 1)).add(goalT);
      view.target.lerp(goalT, Math.min(1, dt * 3)); view.pos.lerp(goalP, Math.min(1, dt * 3));
      camera.position.copy(view.pos); camera.lookAt(view.target);
    },
    resetBoat() { boat.position.copy(boatHome); boat.rotation.set(0, 0, 0); },
  };
}
