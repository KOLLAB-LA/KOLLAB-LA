// Inside a brand shop: one room per brand (De:MAF all yellow, RAUME blush and sage, COSRX blue).
// The room offers the same things to main.js as a village does (scene, camera, pickables, nav, follow, update),
// so walking, looking around and tapping work the same way in here.
import * as THREE from 'three';
import { mat, mesh, box, cyl, ball, rng, chibi, animateChibi } from '../common.js';
import { textCanvas } from '../seongsu/util.js';
import { NavGrid } from '../seongsu/nav.js';
import { BRANDS } from './brands.js';
import { productMesh, priceTag, productWidth, shine } from './products.js';
import { doorPair } from './door.js';

const SERIF = '"Instrument Serif", "Cormorant Garamond", Georgia, serif', SANS = 'NanumSquare, Nunito, sans-serif';
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const glowM = (color, k = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.5 });

const LOOK = {
  demaf: { W: 10.5, D: 11, H: 4.9, wall: 0xffd23d, side: 0xffdb5c, ceil: 0xffefb0, floor: ['#ffe58a', '#ffd95a'], furn: 0xffc21f, niche: 0xfff0b3, led: 0xfff2c0, podium: 0xffe27a, trim: 0xfff4cf, door: 0xffc21f, sky: 0xfff6df, hemi: 1.15, sun: 1.5 },
  raume: { W: 10.5, D: 11, H: 4.9, wall: 0xcfd8cb, side: 0xf3d9d2, ceil: 0xfaf1ec, floor: ['#f1dfd7', '#ead3ca'], furn: 0xf0cbc3, niche: 0xfff3ee, led: 0xffeee2, podium: 0xf7e4dc, trim: 0xffffff, door: 0x9fb39c, sky: 0xffffff, hemi: 1.05, sun: 1.7 },
  cosrx: { W: 10.5, D: 11, H: 4.9, wall: 0x1c49f0, side: 0x3f74ff, ceil: 0xdfeaff, floor: ['#dfeaff', '#cfdfff'], furn: 0xffffff, niche: 0xeaf2ff, led: 0xbcd4ff, podium: 0xffffff, trim: 0xffffff, door: 0x1c49f0, sky: 0xeaf4ff, hemi: 1.1, sun: 1.4 },
};

function archShape(w, h) { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.closePath(); return s; }
function label(w, h, px, draw, o = {}) {
  const t = textCanvas(Math.round(w * px), Math.round(h * px), draw); t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, ...o }));
}
// A round stage with a soft edge and a line of light at its foot.
function podium(parent, x, z, r, h, m, led) {
  const e = Math.min(0.07, h / 3), pts = [[0.001, 0.05], [r - 0.05, 0.05], [r - 0.05, 0.07], [r, 0.07], [r, h - e], [r - e * 0.3, h - e * 0.3], [r - e, h], [0.001, h]].map(([a, b]) => new THREE.Vector2(a, b));
  mesh(new THREE.LatheGeometry(pts, 48), m, { x, z, parent });
  mesh(new THREE.CylinderGeometry(r - 0.02, r - 0.02, 0.05, 48), led, { x, y: 0.035, z, cast: false, parent });
}

export function createRoom(id, { items, narrow = false }) {
  const B = BRANDS[id], L = LOOK[id], { W, D, H } = L, r = rng(id.length * 17 + 3);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(L.sky); scene.userData.exposure = 0.95;
  const root = new THREE.Group(); scene.add(root);
  const pickables = [], blockers = [], moving = [], shown = [];
  const nav = new NavGrid(-W / 2, -D / 2, W / 2, D / 2, 0.25);
  nav.rect(-W / 2 + 0.55, -D / 2 + 0.75, W / 2 - 0.55, D / 2 - 0.45, 0);
  const block = (x, z, rad, h) => { nav.disc(x, z, rad + 0.32, 1); blockers.push([x, z, rad, h]); };

  // ----- light -----
  scene.add(new THREE.HemisphereLight(0xffffff, new THREE.Color(L.podium).lerp(new THREE.Color(0xffffff), 0.3), L.hemi));
  const sun = new THREE.DirectionalLight(0xfffaf0, L.sun); sun.position.set(3.2, 9, 6); sun.target.position.set(0, 0, -1.5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 22 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  scene.add(sun, sun.target);

  // ----- shell -----
  const ledM = glowM(L.led, 1.1), furnM = std(L.furn, { roughness: 0.45 }), podM = std(L.podium, { roughness: 0.35 }), trimM = std(L.trim, { roughness: 0.5 });
  const floorT = textCanvas(512, 512, (g) => {
    if (id === 'cosrx') { const gr = g.createRadialGradient(256, 256, 20, 256, 256, 360); gr.addColorStop(0, '#f4f8ff'); gr.addColorStop(1, L.floor[1]); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); return; }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = L.floor[(i + j) % 2]; g.fillRect(i * 128, j * 128, 128, 128); }
    if (id === 'raume') for (let i = 0; i < 900; i++) { g.fillStyle = ['rgba(255,255,255,.5)', 'rgba(150,170,150,.35)', 'rgba(215,160,150,.35)'][r() * 3 | 0]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 1.5 + r() * 4, 1 + r() * 3, r() * 3, 0, 7); g.fill(); }
  });
  if (id !== 'cosrx') { floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(W / 4, D / 4); }
  const floor = mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshPhysicalMaterial({ map: floorT, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.18 }), { rx: -Math.PI / 2, cast: false, parent: root });
  const wallTex = (a, b) => textCanvas(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const hex = (c) => '#' + new THREE.Color(c).getHexString();
  const wallM = (c) => std(0xffffff, { map: id === 'cosrx' ? wallTex('#7fb0ff', hex(c)) : wallTex(hex(new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.18)), hex(c)), roughness: id === 'cosrx' ? 0.35 : 0.85 });
  const lift = (m) => { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = id === 'cosrx' ? 0.18 : 0.34; return m; }; // the walls glow a little, so corners stay clean and bright
  const back = lift(wallM(L.wall)), side = lift(wallM(L.side));
  mesh(new THREE.PlaneGeometry(W, H), back, { y: H / 2, z: -D / 2, cast: false, parent: root });
  mesh(new THREE.PlaneGeometry(D, H), side, { x: -W / 2, y: H / 2, ry: Math.PI / 2, cast: false, parent: root });
  mesh(new THREE.PlaneGeometry(D, H), side, { x: W / 2, y: H / 2, ry: -Math.PI / 2, cast: false, parent: root });
  mesh(new THREE.PlaneGeometry(W, D), std(L.ceil, { roughness: 0.9, emissive: L.ceil, emissiveIntensity: 0.5 }), { y: H, rx: Math.PI / 2, cast: false, parent: root });
  // front wall with the door opening
  const DW = 1.8, DH = 2.7;
  for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry((W - DW) / 2, H), side, { x: s * (DW / 2 + (W - DW) / 4), y: H / 2, z: D / 2, ry: Math.PI, cast: false, parent: root });
  mesh(new THREE.PlaneGeometry(DW, H - DH), side, { y: DH + (H - DH) / 2, z: D / 2, ry: Math.PI, cast: false, parent: root });
  mesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshBasicMaterial({ color: 0xf6fbff }), { y: 1.8, z: D / 2 + 1.4, ry: Math.PI, cast: false, parent: root }); // daylight outside
  const doors = doorPair({ w: DW, h: DH, color: L.door, style: id }); doors.group.position.set(0, 0, D / 2 - 0.04); doors.group.rotation.y = Math.PI; root.add(doors.group);
  const wayOut = label(1.5, 0.34, 220, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.94)'; g.beginPath(); g.roundRect(0, 0, w, h, h / 2); g.fill(); g.fillStyle = B.ink; g.font = `900 34px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Back to Seongsu', w / 2, h / 2 + 2); });
  wayOut.position.set(0, DH + 0.35, D / 2 - 0.05); wayOut.rotation.y = Math.PI; root.add(wayOut);
  const invisible = new THREE.MeshBasicMaterial({ visible: false });
  const exitHit = new THREE.Mesh(new THREE.BoxGeometry(DW + 0.4, DH + 0.8, 0.5), invisible); exitHit.position.set(0, DH / 2 + 0.3, D / 2); exitHit.userData = { exit: true }; root.add(exitHit); pickables.push(exitHit);
  // skirting and a light line under the ceiling
  for (const [w, x, z, ry] of [[W, 0, -D / 2 + 0.03, 0], [D, -W / 2 + 0.03, 0, Math.PI / 2], [D, W / 2 - 0.03, 0, Math.PI / 2]]) {
    box(w, 0.16, 0.05, trimM, { x, y: 0.08, z, ry, cast: false, parent: root });
    box(w, 0.05, 0.08, ledM, { x, y: H - 0.09, z, ry, cast: false, parent: root });
  }

  // ----- where products stand -----
  const slots = [];
  const spread = narrow ? 1.42 : id === 'cosrx' ? 2.55 : 2.2;
  const pz = -2.3;
  if (id === 'cosrx' && narrow) {
    // phones: the three heroes stand close together, so the host fits beside them
    for (const [x, z, rad, ph, h, mw] of [[-0.45, pz - 0.6, 0.62, 0.78, 1.4, 0.8], [-1.42, pz + 0.15, 0.6, 0.5, 1.0, 0.95], [0.5, pz + 0.15, 0.48, 0.5, 1.5, 0.6]]) { podium(root, x, z, rad, ph, podM, ledM); block(x, z, rad, 2); slots.push({ x, y: ph, z, ry: 0, h, mw, r: rad, hero: 1, front: 1 }); }
  } else if (id === 'cosrx') {
    podium(root, 0, pz - 0.35, 1.0, 0.72, podM, ledM); block(0, pz - 0.35, 1.0, 2.4);
    for (const s of [-1, 1]) { podium(root, s * spread, pz + 0.35, 0.8, 0.5, podM, ledM); block(s * spread, pz + 0.35, 0.8, 1.9); }
    slots.push({ x: 0, y: 0.72, z: pz - 0.35, ry: 0, h: 1.5, mw: 1.1, r: 1.0, hero: 1 }, { x: -spread, y: 0.5, z: pz + 0.35, ry: 0.14, h: 1.0, mw: narrow ? 0.85 : 1.05, r: 0.8, hero: 1 }, { x: spread, y: 0.5, z: pz + 0.35, ry: -0.14, h: 1.65, mw: 0.8, r: 0.8, hero: 1 });
  } else {
    podium(root, 0, pz, 0.95, 0.78, podM, ledM); block(0, pz, 0.95, 1.9);
    for (const s of [-1, 1]) { podium(root, s * spread, pz + 0.45, 0.72, 0.5, furnM, ledM); block(s * spread, pz + 0.45, 0.72, 1.5); }
    slots.push({ x: 0, y: 0.78, z: pz, ry: 0, h: 1.12, mw: 0.8, r: 0.95, hero: 1 }, { x: -spread, y: 0.5, z: pz + 0.45, ry: 0.14, h: 0.98, mw: 0.62, r: 0.72, hero: 1 }, { x: spread, y: 0.5, z: pz + 0.45, ry: -0.14, h: 0.98, mw: 0.62, r: 0.72, hero: 1 });
    // lit arches with shelves: two on the back wall, one on each side wall
    const nicheM = std(L.niche, { emissive: L.led, emissiveIntensity: 0.35, roughness: 0.8 });
    const arch = (x, z, ry) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g);
      const w = 1.85, h = 3.3, ring = archShape(w + 0.3, h + 0.15); ring.holes.push(archShape(w, h));
      mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.5, bevelEnabled: false, curveSegments: 24 }), id === 'raume' ? trimM : furnM, { parent: g });
      mesh(new THREE.ShapeGeometry(archShape(w, h), 24), nicheM, { z: 0.03, cast: false, parent: g });
      box(w, 0.85, 0.5, furnM, { y: 0.425, z: 0.26, parent: g });
      box(w, 0.06, 0.46, trimM, { y: 1.95, z: 0.25, parent: g });
      box(w, 0.02, 0.03, ledM, { y: 1.91, z: 0.46, cast: false, parent: g });
      const c = Math.cos(ry), s = Math.sin(ry);
      for (const y of [0.85, 1.98]) slots.push({ x: x + s * 0.27 - c * 0.34, y, z: z + c * 0.27 + s * 0.34, ry, h: y < 1 ? 0.86 : 0.8, mw: 0.62 });
      nav.orect(x + s * 0.3, z + c * 0.3, 1.2, 0.7, ry, 1);
    };
    const first = slots.length;
    arch(-3.55, -D / 2, 0); arch(3.55, -D / 2, 0); arch(-W / 2, -1.6, Math.PI / 2); arch(W / 2, -1.6, -Math.PI / 2);
    slots.push(...slots.splice(first).sort((a, b) => a.y - b.y)); // fill the lower shelves first
  }

  // ----- products with a small price card beside each -----
  const rank = (it) => { const i = B.heroes.findIndex((k) => it.handle === k || it.model === 'cosrx-' + k || (id === 'cosrx' && it.handle.includes(k))); return i < 0 ? 99 : i; };
  const list = items.map((it, i) => [it, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]).slice(0, slots.length);
  list.forEach((it, i) => {
    const s = slots[i], g = new THREE.Group(); g.position.set(s.x, s.y, s.z); g.rotation.y = s.ry; root.add(g);
    const p = productMesh(it, s.h, s.mw); g.add(p);
    const tag = priceTag(it, { ink: B.ink, accent: B.accent, w: s.hero ? 0.6 : 0.54 }); g.add(tag);
    if (s.hero) {
      const tx = Math.min(p.userData.w / 2 + 0.36, s.r - 0.05), over = p.userData.w / 2 + 0.36 > s.r - 0.05;
      p.position.x = over ? -Math.min(0.22, s.r - 0.05 - p.userData.w / 2) : -0.1; tag.position.set(tx, 0, Math.sqrt(Math.max(0.04, (s.r - 0.12) ** 2 - Math.min(tx, s.r - 0.2) ** 2)) * 0.75);
      if (s.front) { p.position.x = 0; tag.position.set(0.04, -0.4, s.r + 0.03); } else if (id === 'cosrx' && i === 2) { tag.position.x *= -1; p.position.x *= -1; } // the host stands on the right
    } else tag.position.set(p.userData.w / 2 + 0.32, 0, 0.1);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(s.hero ? s.r * 2 : 1.6, p.userData.h + 0.3, s.hero ? s.r * 1.6 : 0.7), invisible);
    hit.position.set(s.hero ? 0 : 0.34, p.userData.h / 2, 0); hit.userData = { product: i }; g.add(hit); pickables.push(hit);
    const c = Math.cos(s.ry), sn = Math.sin(s.ry), away = s.hero ? s.r + 0.75 : 1.35;
    shown.push({ item: it, slot: s, g: p, tag, stand: new THREE.Vector3(s.x + sn * away, 0, s.z + c * away), delay: 0.25 + i * 0.09, face: s });
  });

  // a shelf without a product gets a small vase
  slots.slice(list.length).filter((s) => !s.hero).forEach((s) => {
    const g = new THREE.Group(), vm = std(L.podium, { roughness: 0.3 }), pm = std(L.furn, { roughness: 0.6 }); g.position.set(s.x + Math.cos(s.ry) * 0.34, s.y, s.z - Math.sin(s.ry) * 0.34); root.add(g);
    mesh(new THREE.LatheGeometry([[0.001, 0], [0.12, 0], [0.17, 0.14], [0.1, 0.27], [0.06, 0.33], [0.08, 0.37]].map(([a, b]) => new THREE.Vector2(a, b)), 28), vm, { parent: g });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, R = 0.05 + (i % 3) * 0.07; ball(0.06, pm, { x: Math.cos(a) * R, y: 0.48 + (i % 4) * 0.07, z: Math.sin(a) * R, parent: g }, 12); }
  });

  // ----- brand decoration -----
  let host = null;
  if (id === 'demaf') demafDecor(); else if (id === 'raume') raumeDecor(); else cosrxDecor();

  function pendant(x, z, y, rad, m) { cyl(0.012, 0.012, H - y, trimM, { x, y: (H + y) / 2, z, cast: false, parent: root }, 6); const b = ball(rad, m, { x, y, z, cast: false, parent: root }, 24); return b; }
  function leafPlant(x, z, s, leaf, fruit) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); root.add(g); block(x, z, 0.32 * s, 2);
    mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.5, 24), id === 'demaf' ? furnM : trimM, { y: 0.25, parent: g });
    cyl(0.035, 0.05, 1.3, mat(0x8a6a4a), { y: 1.05, parent: g }, 8);
    const lm = std(leaf, { roughness: 0.6, side: THREE.DoubleSide }), lg = new THREE.SphereGeometry(0.16, 8, 6); lg.scale(0.55, 0.12, 1.15); lg.translate(0, 0, 0.17);
    const n = 130, inst = new THREE.InstancedMesh(lg, lm, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    for (let i = 0; i < n; i++) { const a = r() * 6.28, b = Math.acos(2 * r() - 1), R = 0.5 * Math.cbrt(r()); p.set(Math.sin(b) * Math.cos(a) * R, 1.95 + Math.cos(b) * R * 0.95, Math.sin(b) * Math.sin(a) * R); e.set((r() - 0.5) * 1.6, r() * 6.28, 0); q.setFromEuler(e); sc.setScalar(0.75 + r() * 0.5); m.compose(p, q, sc); inst.setMatrixAt(i, m); }
    inst.castShadow = true; g.add(inst);
    if (fruit) for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1.65 + (i % 4) * 0.2; ball(0.085, std(fruit, { roughness: 0.45 }), { x: Math.cos(a) * 0.5, y, z: Math.sin(a) * 0.5, parent: g }, 14); }
  }
  function demafDecor() {
    const z = -D / 2 + 0.04, tl = new THREE.TextureLoader();
    // brand logo
    const logo = tl.load('/brands/demaf-logo.png'); logo.colorSpace = THREE.SRGBColorSpace; logo.anisotropy = 8;
    mesh(new THREE.PlaneGeometry(2.3, 0.475), new THREE.MeshBasicMaterial({ map: logo, transparent: true }), { y: 4.42, z: z + 0.02, cast: false, parent: root });
    // Regina's portrait: the official photo from the De:MAF "Our Story" page, shown as it is
    const pw = 2.7, ph = pw * 721 / 1000, py = 2.93;
    box(pw + 0.34, ph + 0.34, 0.09, furnM, { y: py, z: z + 0.05, parent: root });
    box(pw + 0.16, ph + 0.16, 0.03, trimM, { y: py, z: z + 0.1, cast: false, parent: root });
    const face = tl.load('/brands/demaf-regina.jpg'); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 8;
    mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: face, toneMapped: false }), { y: py, z: z + 0.12, cast: false, parent: root });
    const cap = label(2.1, 0.42, 260, (g, w, h) => { g.fillStyle = '#fffbea'; g.beginPath(); g.roundRect(0, 0, w, h, 18); g.fill(); g.fillStyle = B.ink; g.textAlign = 'center'; g.font = `400 58px ${SERIF}`; g.fillText('Regina Choi', w / 2, 52); g.font = `800 27px ${SANS}`; g.fillText('Founder & CEO, De:MAF', w / 2, 90); });
    cap.position.set(0, py - ph / 2 - 0.42, z + 0.06); root.add(cap);
    // sunny details: globe lamps, soft pouffes, a wave on the side walls, flowers
    const lamp = glowM(0xfff0b0, 0.9); [[-2.6, -0.6, 3.7, 0.28], [2.6, -0.6, 3.7, 0.28], [-1.4, 1.6, 4.0, 0.2], [1.4, 1.6, 4.0, 0.2]].forEach((a) => pendant(...a, lamp));
    for (const [x, zz, rad, c] of [[-4.1, 2.2, 0.5, 0xffc21f], [-3.3, 2.9, 0.36, 0xffe27a], [4.1, 2.2, 0.5, 0xffc21f], [3.3, 2.9, 0.36, 0xffe27a]]) { const b = ball(rad, std(c, { roughness: 0.95 }), { x, y: rad * 0.55, z: zz, parent: root }, 24); b.scale.y = 0.6; block(x, zz, rad, 0.7); }
    leafPlant(-4.55, 0.7, 0.95, 0x7fae4a, 0xffd21c); leafPlant(4.55, 0.7, 0.95, 0x7fae4a, 0xffd21c);
    const gloss = new THREE.MeshPhysicalMaterial({ color: 0xffcf2e, roughness: 0.12, clearcoat: 1 }), pale = new THREE.MeshPhysicalMaterial({ color: 0xfff0b0, roughness: 0.15, clearcoat: 1 });
    for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, b = ball(0.12 + r() * 0.2, i % 3 ? gloss : pale, { x: s * (3.6 + r() * 1.3), y: 3.6 + r() * 1.0, z: 0.8 + r() * 3, cast: false, parent: root }, 22); moving.push([b, b.position.y, r() * 6, 0.06]); }
  }
  function raumeDecor() {
    const z = -D / 2 + 0.05;
    // a big soft disc of light behind the stage, like the shadows in the brand's own photos
    mesh(new THREE.CircleGeometry(1.95, 64), std(0xfbe9e2, { emissive: 0xfff0ea, emissiveIntensity: 0.45 }), { y: 2.75, z, cast: false, parent: root });
    mesh(new THREE.TorusGeometry(1.95, 0.05, 10, 90), ledM, { y: 2.75, z: z + 0.02, cast: false, parent: root });
    const sign = label(3.0, 1.5, 260, (g, w) => { g.fillStyle = '#174a36'; g.textAlign = 'center'; g.font = `400 210px ${SERIF}`; g.save(); g.translate(w / 2, 200); g.fillText('RAUME', 0, 0); g.restore(); g.font = `400 58px ${SERIF}`; g.fillText('Cerafit Time', w / 2, 290); });
    sign.position.set(0, 3.0, z + 0.05); root.add(sign);
    // slanted window light on the back wall and floor
    const beam = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false });
    for (const [x0, w] of [[-5.2, 0.9], [2.0, 0.9]]) { const s = new THREE.Shape(); s.moveTo(x0, 0); s.lineTo(x0 + w, 0); s.lineTo(x0 + w + 1.7, H); s.lineTo(x0 + 1.7, H); mesh(new THREE.ShapeGeometry(s), beam, { z: z - 0.03, cast: false, receive: false, parent: root }); }
    leafPlant(-4.5, 0.9, 1.05, 0x5f8f56, 0xf4b52a); leafPlant(4.5, 0.9, 1.05, 0x5f8f56, 0xf4b52a);
    leafPlant(-4.4, 3.4, 0.8, 0x7da274, null); leafPlant(4.4, 3.4, 0.8, 0x7da274, null);
    const lamp = glowM(0xfff1e8, 0.9); [[-2.5, -0.4, 3.75, 0.24], [2.5, -0.4, 3.75, 0.24], [-1.3, 1.8, 4.1, 0.18], [1.3, 1.8, 4.1, 0.18]].forEach((a) => pendant(...a, lamp));
    // sheer curtains along the side walls
    const ct = textCanvas(256, 64, (g, w, h) => { for (let x = 0; x < w; x++) { g.fillStyle = `rgba(255,248,244,${0.35 + 0.35 * Math.sin(x / w * Math.PI * 22) ** 2})`; g.fillRect(x, 0, 1, h); } });
    for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(3.6, H - 0.3), std(0xffffff, { map: ct, transparent: true, depthWrite: false }), { x: s * (W / 2 - 0.08), y: H / 2 - 0.1, z: 2.6, ry: -s * Math.PI / 2, cast: false, parent: root });
  }
  function cosrxDecor() {
    const z = -D / 2 + 0.05;
    // glowing wall: halo, brand and line name
    mesh(new THREE.CircleGeometry(1.6, 64), new THREE.MeshBasicMaterial({ map: textCanvas(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#cfe2ff'); gr.addColorStop(0.7, '#5f97ff'); gr.addColorStop(1, '#2c5dff'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }), toneMapped: false }), { y: 1.9, z, cast: false, parent: root });
    mesh(new THREE.TorusGeometry(1.63, 0.045, 12, 100), glowM(0xffffff, 1.6), { y: 1.9, z: z + 0.04, cast: false, parent: root });
    const sign = label(narrow ? 2.9 : 4.2, narrow ? 0.62 : 0.9, 240, (g, w, h) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${h * 0.92 | 0}px Jost, "Century Gothic", Futura, ${SANS}`; g.letterSpacing = (h * 0.07 | 0) + 'px'; g.fillText('COSRX', w / 2, h / 2); });
    sign.position.set(0, 4.28, z + 0.12); root.add(sign);
    const line = label(2.6, 0.24, 260, (g, w, h) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 42px ${SANS}`; g.letterSpacing = '8px'; g.fillText('THE BLUE PEPTIDE', w / 2, h / 2); }); line.position.set(0, 3.76, z + 0.12); root.add(line);
    // wavy side walls with light lines, like ripples of serum
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
      const c = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(s * (W / 2 - 0.05), 1.0 + k * 0.62 + Math.sin(i * 0.9 + k * 0.7) * 0.22, -D / 2 + 0.2 + i * (D - 0.4) / 11)));
      mesh(new THREE.TubeGeometry(c, 90, 0.022, 6), glowM(0xdbe8ff, 1.0), { cast: false, receive: false, parent: root });
    }
    // a shallow pool of light under the stage
    mesh(new THREE.CircleGeometry(narrow ? 2.6 : 3.7, 72), new THREE.MeshPhysicalMaterial({ color: 0x3f7bff, roughness: 0.08, clearcoat: 1, emissive: 0x1c49f0, emissiveIntensity: 0.25 }), { y: 0.012, z: pz, rx: -Math.PI / 2, cast: false, parent: root });
    for (let i = 1; i < 4; i++) { const ring = mesh(new THREE.RingGeometry(0.98, 1, 90), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }), { y: 0.02 + i * 0.001, z: pz, rx: -Math.PI / 2, cast: false, receive: false, parent: root }); ring.userData.k = i / 3; moving.push([ring, null, 0, 0]); }
    // floating gel drops
    const gel = new THREE.MeshPhysicalMaterial({ color: 0x5f97ff, roughness: 0.04, transparent: true, opacity: 0.55, clearcoat: 1, iridescence: 0.5, envMapIntensity: 1.8, depthWrite: false }), deep = gel.clone(); deep.color.set(0x1c49f0); deep.opacity = 0.72;
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, b = ball(0.08 + r() ** 2 * 0.34, i % 3 ? gel : deep, { x: s * (narrow ? 1.3 + r() * 3.4 : 2.0 + r() * 2.9), y: 2.7 + r() * 1.7, z: -4.6 + r() * 7, cast: false, receive: false, parent: root }, 24); moving.push([b, b.position.y, r() * 6, 0.12]); }
    // the host: tap to open the TikTok LIVE
    const hx = narrow ? 1.48 : 2.95, hz = narrow ? -1.5 : -0.15;
    host = chibi({ seed: 31, shirt: 0x2f63ff, pants: 0xffffff, skirt: 0xffffff, shoes: 0xffffff, hair: 0x2b1d16, style: 'long', skin: 0xffd9bf, clip: 0x2f63ff, eyes: '#3b5fd6' });
    host.scale.setScalar(1.3); host.position.set(hx, 0, hz); host.rotation.y = -0.35; root.add(host); block(hx, hz, 0.35, 0);
    // ring light with a phone on a stand, beside the host
    if (!narrow) {
    const st = new THREE.Group(); st.position.set(hx + 0.85, 0, hz - 0.35); st.rotation.y = -0.5; root.add(st);
    cyl(0.02, 0.02, 1.5, trimM, { y: 0.75, parent: st }, 8); cyl(0.2, 0.24, 0.04, trimM, { y: 0.02, parent: st }, 24);
    mesh(new THREE.TorusGeometry(0.27, 0.035, 12, 48), glowM(0xffffff, 1.5), { y: 1.76, cast: false, parent: st }); box(0.17, 0.32, 0.02, mat(0x111111, { roughness: 0.3 }), { y: 1.76, parent: st });
    }
    const bub = textCanvas(420, 220, (g, w) => {
      g.fillStyle = '#DC1F26'; g.beginPath(); g.roundRect(6, 6, w - 12, 168, 46); g.fill(); g.beginPath(); g.moveTo(w / 2 - 26, 170); g.lineTo(w / 2, 212); g.lineTo(w / 2 + 26, 170); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(72, 62, 14, 0, 7); g.fill(); g.textBaseline = 'middle'; g.font = `900 60px ${SANS}`; g.fillText('TikTok LIVE', 100, 64, w - 130); g.font = `800 38px ${SANS}`; g.textAlign = 'center'; g.fillText('Tap me to watch', w / 2, 130);
    });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bub, toneMapped: false, transparent: true, depthTest: false })); sp.renderOrder = 9; sp.scale.set(...(narrow ? [0.98, 0.51, 1] : [1.15, 0.6, 1])); sp.position.set(hx, 2.42, hz); root.add(sp); moving.push([sp, 2.42, 0, 0.05]);
    const hh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 0.9), invisible); hh.position.set(hx, 1.4, hz); hh.userData = { host: true }; root.add(hh); pickables.unshift(hh);
  }
  // walls also catch taps, so a tap on a wall never walks through it
  void floor;

  // ----- camera: over the shoulder, always inside the room -----
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 80);
  const follow = { on: true, k: 1, yaw: 0, pitch: 0.54, dist: 4.6, yawGoal: 0, pitchGoal: 0.54, distGoal: 4.6, at: new THREE.Vector3(0, 0, D / 2 - 1) };
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), gp = new THREE.Vector3(), gl = new THREE.Vector3();
  let snap = true, age = 0;
  function goal() {
    const f = follow; f.distGoal = Math.min(6, Math.max(1.6, f.distGoal));
    const sx = Math.sin(f.yaw), cz = Math.cos(f.yaw), cp = Math.cos(f.pitch), sp = Math.sin(f.pitch), M = 0.3;
    let d = f.dist;
    if (sx) d = Math.min(d, ((sx > 0 ? W / 2 - M - f.at.x : f.at.x + W / 2 - M) / Math.abs(sx)) / cp);
    if (cz) d = Math.min(d, ((cz > 0 ? D / 2 - M - f.at.z : f.at.z + D / 2 - M) / Math.abs(cz)) / cp);
    for (let k = 0.7; k < d; k += 0.12) { const x = f.at.x + sx * cp * k, z = f.at.z + cz * cp * k, y = 1.4 + sp * k; if (blockers.some(([bx, bz, br, bh]) => y < bh && Math.hypot(x - bx, z - bz) < br + 0.25)) { d = k; break; } }
    d = Math.max(0.5, d);
    // close to a wall the camera rises a little, so it still looks over the head
    const lift = Math.max(0, 1 - d / 3.2) * 0.75;
    gp.set(f.at.x + sx * cp * d, Math.min(H - 0.3, 1.4 + sp * d + lift), f.at.z + cz * cp * d);
    gl.set(f.at.x - sx * 3, 1.75 - (f.pitch - 0.54) * 6, f.at.z - cz * 3);
  }
  const ease = (x) => 1 - Math.pow(1 - x, 3), pop = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);
  return {
    scene, camera, pickables, nav, follow, doors, W, D, H, items: list, shown, isRoom: true, host,
    entry: new THREE.Vector3(0, 0, D / 2 - 0.5), inside: new THREE.Vector3(0, 0, 1.7), hostAt: host && new THREE.Vector3(host.position.x - 0.5, 0, host.position.z + 1.0),
    fit(w, h) { camera.aspect = w / h; camera.fov = h > w ? 60 : 48; camera.updateProjectionMatrix(); },
    focusOn() {}, setFollow(on, yaw) { if (yaw !== undefined) follow.yawGoal = yaw; }, zoomMap() {}, panMap() {}, mapZoom: 1,
    // start again from the doorway
    reset() { age = 0; snap = true; follow.yaw = follow.yawGoal = 0; follow.pitch = follow.pitchGoal = 0.54; follow.dist = follow.distGoal = 4.6; },
    ready() { age = 9; },
    update(dt, t) {
      age += dt; shine.value = t;
      shown.forEach((p, i) => { const k = pop((age - p.delay) / 0.55); p.g.scale.setScalar(Math.max(0.001, k)); p.tag.scale.setScalar(Math.max(0.001, pop((age - p.delay - 0.25) / 0.4))); p.g.rotation.y = Math.sin(t * 0.7 + i) * (p.slot.hero ? 0.32 : 0.14) + (1 - ease(Math.min(1, Math.max(0, (age - p.delay) / 1.1)))) * -2.2; });
      moving.forEach(([o, y, ph, a]) => { if (y === null) { const k = (t * 0.14 + o.userData.k) % 1; o.scale.setScalar((narrow ? 1.1 : 1.3) + k * (narrow ? 1.4 : 2.3)); o.material.opacity = 0.55 * (1 - k); } else o.position.y = y + Math.sin(t * 0.9 + ph) * a; });
      if (host) { animateChibi(host, t, 0); host.userData.arms[1].rotation.z = 2.3 + Math.sin(t * 7) * 0.32; }
      const ek = Math.min(1, dt * 6); let dy = follow.yawGoal - follow.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      follow.yaw += dy * ek; follow.pitch += (follow.pitchGoal - follow.pitch) * ek; follow.dist += (follow.distGoal - follow.dist) * ek;
      goal();
      if (snap) { pos.copy(gp); look.copy(gl); snap = false; } else { pos.lerp(gp, Math.min(1, dt * 5)); look.lerp(gl, Math.min(1, dt * 7)); }
      camera.position.copy(pos); camera.lookAt(look);
    },
    dispose() { scene.traverse((o) => { if (o.isMesh && !shown.some((s) => s.g === o.parent)) o.geometry.dispose(); }); },
  };
}
void productWidth;
