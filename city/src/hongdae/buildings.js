// Hongdae shop buildings: concrete, brick and painted walls, big neon signs, AC units, balconies and rooftop clutter.
import * as THREE from 'three';
import { mat, box, cyl, ball, mesh, rng, realTex } from '../common.js';
import { textCanvas, fitFont, plasterTex } from '../seongsu/util.js';
import { glow, glass, interiorMat, stripeAwning, liveSign, screenTex, finish, W, D } from '../seongsu/buildings.js';

export const FLOOR = 3.6;

export const WALLS = {
  concrete: { color: 0xa9a7a3, tex: 'concrete' },
  concrete2: { color: 0xb9b2c6, tex: 'concrete' },
  concrete3: { color: 0xf0efed, tex: 'plaster' },
  cream: { color: 0xdcd7cf, tex: 'plaster' },
  brick: { color: 0xffffff, tex: 'brick' },
  pink: { color: 0xf3b9c8, tex: 'plaster' },
  pink2: { color: 0xc9d4dc, tex: 'plaster' },
  yellow: { color: 0xf4d46c, tex: 'plaster' },
  terracotta: { color: 0xe0a184, tex: 'plaster' },
  teal: { color: 0x7fb8a8, tex: 'plaster' },
  rose: { color: 0xe9a3b0, tex: 'plaster' },
  ochre: { color: 0xe8c25a, tex: 'plaster' },
  stone: { color: 0xcfc8bd, tex: 'concrete' },
  redbrick: { color: 0xd9b8a8, tex: 'brick' },
};

let concrete = null, brick = null;
export function concreteTex() {
  if (concrete) return concrete;
  const r = rng(77);
  concrete = textCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,90,90,${0.02 + r() * 0.05})`; g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 30, 0, 7); g.fill(); }
    for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.08})`; g.fillRect(r() * w, r() * h, 2, 2); }
    // form-tie holes and panel joints, like poured concrete
    g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2;
    for (let i = 1; i < 2; i++) { g.beginPath(); g.moveTo(0, i * h / 2); g.lineTo(w, i * h / 2); g.stroke(); g.beginPath(); g.moveTo(i * w / 2, 0); g.lineTo(i * w / 2, h); g.stroke(); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.arc((i + 0.5) * w / 4, (j + 0.5) * h / 4, 4, 0, 7); g.fill(); }
  });
  concrete.wrapS = concrete.wrapT = THREE.RepeatWrapping; concrete.repeat.set(1.3, 1.3);
  return concrete;
}
export function brickTexture() {
  if (brick) return brick;
  if (new URLSearchParams(location.search).get('real') !== '0') { brick = realTex('brick_red'); brick.repeat.set(1.6, 1.6); return brick; }
  const r = rng(31);
  brick = textCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#d8cfc6'; g.fillRect(0, 0, w, h);
    const rows = 16, cols = 6, bh = h / rows, bw = w / cols;
    for (let i = 0; i < rows; i++) for (let j = -1; j <= cols; j++) {
      const x = j * bw + (i % 2 ? bw / 2 : 0), y = i * bh;
      const v = r();
      g.fillStyle = `rgb(${150 + v * 40 | 0},${70 + v * 25 | 0},${55 + v * 20 | 0})`;
      g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 2, y + bh - 6, bw - 4, 4);
    }
  });
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(1.6, 1.6);
  return brick;
}

// A neon sign: dark board with glowing coloured letters.
function neonTex(text, color, vertical = false) {
  const w = vertical ? 128 : 512, h = vertical ? 512 : 128;
  return textCanvas(w, h, (g) => {
    g.fillStyle = '#0d0d10'; g.fillRect(0, 0, w, h);
    g.strokeStyle = color; g.lineWidth = 5; g.shadowColor = color; g.shadowBlur = 16;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (vertical) {
      const letters = text.replace(/\s+/g, '').slice(0, 8).split('');
      const step = (h - 50) / letters.length;
      g.font = `900 ${Math.min(64, step * 0.9) | 0}px NanumSquare, Nunito, sans-serif`;
      letters.forEach((c, i) => { g.shadowBlur = 22; g.fillStyle = color; g.fillText(c, w / 2, 25 + step * (i + 0.5)); g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.globalAlpha = 0.7; g.fillText(c, w / 2, 25 + step * (i + 0.5)); g.globalAlpha = 1; });
    } else {
      fitFont(g, text, w - 60, 900, 70);
      g.shadowBlur = 26; g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 3);
      g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.globalAlpha = 0.75; g.fillText(text, w / 2, h / 2 + 3); g.globalAlpha = 1;
    }
  });
}
function neonMat(text, color, vertical) {
  const t = neonTex(text, color, vertical);
  const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.5 });
  glow.signs.push(m);
  return m;
}

// warm lit shop board (cream face, dark letters), for the older streets
function warmMat(text) {
  const t = textCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#2a211b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fbf3df'; g.fillRect(8, 8, w - 16, h - 16);
    g.strokeStyle = '#8a6a44'; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#2a211b'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitFont(g, text, w - 80, 800, 64); g.fillText(text, w / 2, h / 2 + 3);
  });
  const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.6 });
  glow.signs.push(m);
  return m;
}

const darkSteel = mat(0x1e1f22, { roughness: 0.45, metalness: 0.6 });
const acM = mat(0xeeeeea, { roughness: 0.55 });
const grilleM = mat(0x8a8d90, { roughness: 0.5, metalness: 0.4 });

function acUnit(parent, x, y, z) {
  box(0.78, 0.55, 0.32, acM, { x, y, z, parent });
  cyl(0.2, 0.2, 0.02, grilleM, { x: x + 0.12, y, z: z + 0.17, rx: Math.PI / 2, parent }, 14);
  box(0.6, 0.04, 0.3, darkSteel, { x, y: y - 0.3, z, parent });
}

// Builds one Hongdae shop. Same return shape as the Seongsu shops.
export function hongdaeShop(shop, opts = {}) {
  const r = rng(opts.seed || 3);
  const group = new THREE.Group();
  const floors = shop.floors || 2;
  const H = floors * FLOOR + 0.3;
  const style = WALLS[shop.style] || WALLS.concrete;
  const map = style.tex === 'brick' ? brickTexture() : style.tex === 'concrete' ? concreteTex() : plasterTex();
  const wallM = mat(style.color, { map, roughness: 0.9 });
  const fz = D / 2;
  const flowers = [];
  const neon = shop.neon || '#ff3d7f';

  box(W, H, D, wallM, { y: H / 2, parent: group });
  box(W + 0.1, 0.18, D + 0.1, mat(0x5d5e61, { roughness: 0.9 }), { y: 0.09, parent: group });

  // ---- ground floor: dark steel shop front, glass, lit interior ----
  const gw = W - 1.0, gh = 2.25;
  mesh(new THREE.PlaneGeometry(gw, gh), interiorMat(r() * 3 | 0), { y: 0.25 + gh / 2, z: fz + 0.015, cast: false, parent: group });
  box(gw, gh, 0.02, glass(), { y: 0.25 + gh / 2, z: fz + 0.06, cast: false, parent: group });
  box(gw + 0.16, 0.12, 0.12, darkSteel, { y: 0.25, z: fz + 0.06, parent: group });
  box(gw + 0.16, 0.12, 0.12, darkSteel, { y: 0.25 + gh, z: fz + 0.06, parent: group });
  for (const k of [-0.5, -0.12, 0.2, 0.5]) box(0.09, gh, 0.12, darkSteel, { x: k * gw, y: 0.25 + gh / 2, z: fz + 0.06, parent: group });
  box(0.03, 0.7, 0.05, mat(0xd3d3d3, { metalness: 0.8, roughness: 0.3 }), { x: 0.05 * gw, y: 1.2, z: fz + 0.11, parent: group });

  // awning (striped for the record shops and the cafe, plain dark otherwise)
  if (shop.awning || shop.id === 'vinyl' || shop.id === 'coffee' || shop.id === 'records') {
    const at = stripeAwning(shop.awning || (shop.id === 'records' ? '#DC1F26' : '#1d1d1f'), '#ffffff');
    box(gw + 0.3, 0.06, 1.0, new THREE.MeshStandardMaterial({ map: at, roughness: 0.85 }), { y: 2.78, z: fz + 0.48, rx: 0.3, parent: group });
  } else {
    box(gw + 0.3, 0.08, 0.7, darkSteel, { y: 2.72, z: fz + 0.35, parent: group });
  }

  // horizontal neon name sign + LIVE ON
  box(W - 1.9, 0.62, 0.1, shop.sign === 'warm' ? warmMat(shop.name) : neonMat(shop.name, neon, false), { x: 0.6, y: 3.15, z: fz + 0.06, parent: group });
  const ls = liveSign();
  const live = box(1.1, 0.42, 0.06, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: -W / 2 + 0.72, y: 3.15, z: fz + 0.07, parent: group });
  live.userData.keep = true;

  // small screen beside the glass
  box(0.42, 0.8, 0.06, mat(0x111111, { roughness: 0.4 }), { x: W / 2 - 0.27, y: 1.35, z: fz + 0.04, parent: group });
  const screen = mesh(new THREE.PlaneGeometry(0.36, 0.72), new THREE.MeshBasicMaterial({ map: screenTex(shop.name, r() * 3 | 0), toneMapped: false }), { x: W / 2 - 0.27, y: 1.35, z: fz + 0.075, cast: false, parent: group });
  screen.userData.keep = true;

  // ---- upper floors ----
  const winM = mat(0x2b2c30, { roughness: 0.5, metalness: 0.3 });
  for (let f = 1; f < floors; f++) {
    const y0 = f * FLOOR + 0.65, wh = 1.6;
    const n = 2;
    for (let i = 0; i < n; i++) {
      const x = (i - 0.5) * 2.2 - 0.2, ww = 1.5;
      mesh(new THREE.PlaneGeometry(ww, wh), interiorMat((i + f) % 3), { x, y: y0 + wh / 2, z: fz + 0.015, cast: false, parent: group });
      box(ww, wh, 0.02, glass(), { x, y: y0 + wh / 2, z: fz + 0.05, cast: false, parent: group });
      for (const yy of [y0, y0 + wh]) box(ww + 0.12, 0.08, 0.1, winM, { x, y: yy, z: fz + 0.05, parent: group });
      for (const xx of [x - ww / 2, x, x + ww / 2]) box(0.07, wh, 0.1, winM, { x: xx, y: y0 + wh / 2, z: fz + 0.05, parent: group });
    }
    // an AC unit hanging under one window
    if (r() < 0.8) acUnit(group, (r() < 0.5 ? -1 : 1) * 1.3, y0 - 0.45, fz + 0.2);
    // balcony with plants on the first upper floor of some shops
    if (f === 1 && r() < 0.6) {
      box(W - 0.8, 0.1, 0.8, mat(0xcfcfcf, { roughness: 0.8 }), { x: -0.2, y: FLOOR + 0.08, z: fz + 0.4, parent: group });
      for (let i = 0; i <= 12; i++) box(0.03, 0.9, 0.03, darkSteel, { x: -0.2 + (i / 12 - 0.5) * (W - 0.9), y: FLOOR + 0.65, z: fz + 0.78, parent: group, cast: false });
      box(W - 0.8, 0.05, 0.05, darkSteel, { x: -0.2, y: FLOOR + 1.1, z: fz + 0.78, parent: group });
      for (const px of [-1.6, 1.2]) {
        cyl(0.2, 0.15, 0.32, mat(0xc9774f, { roughness: 0.85 }), { x: px, y: FLOOR + 0.29, z: fz + 0.5, parent: group }, 10);
        ball(0.32, mat(0x5f9a4c, { roughness: 0.95 }), { x: px, y: FLOOR + 0.66, z: fz + 0.5, parent: group }, 10);
        flowers.push([px, FLOOR + 0.48, fz + 0.5, 0.35, 0.35, 'pot']);
      }
    }
  }

  // vertical neon sign on the corner of taller shops
  if (floors >= 2 && (shop.floors >= 3 || r() < 0.55)) {
    const vh = Math.min(H - FLOOR - 0.6, 4.4);
    const vs = box(0.62, vh, 0.16, neonMat(shop.name, neon, true), { x: W / 2 + 0.22, y: FLOOR + 0.3 + vh / 2, z: fz - 0.2, ry: -Math.PI / 2, parent: group });
    vs.rotation.y = Math.PI / 2;
    box(0.4, 0.06, 0.06, darkSteel, { x: W / 2 + 0.1, y: FLOOR + 0.35, z: fz - 0.2, parent: group });
    box(0.4, 0.06, 0.06, darkSteel, { x: W / 2 + 0.1, y: FLOOR + 0.25 + vh, z: fz - 0.2, parent: group });
  }

  // ---- roof ----
  const roof = shop.roof || 'flat';
  let extra = 0.4;
  if (roof === 'flat') {
    box(W - 0.1, 0.5, 0.14, wallM, { y: H + 0.25, z: fz - 0.07, parent: group });
    box(W - 0.1, 0.5, 0.14, wallM, { y: H + 0.25, z: -fz + 0.07, parent: group });
    box(0.14, 0.5, D, wallM, { x: W / 2 - 0.07, y: H + 0.25, parent: group });
    box(0.14, 0.5, D, wallM, { x: -W / 2 + 0.07, y: H + 0.25, parent: group });
    // rooftop: AC units, a water tank, an antenna
    acUnit(group, -1.2, H + 0.3, -0.8); acUnit(group, -0.2, H + 0.3, -0.8);
    if (r() < 0.6) { cyl(0.5, 0.5, 1.0, mat(0x3d7fb8, { roughness: 0.5 }), { x: 1.4, y: H + 0.55, z: -0.6, parent: group }, 16); cyl(0.52, 0.52, 0.06, mat(0x2e6696), { x: 1.4, y: H + 1.06, z: -0.6, parent: group }, 16); extra = 1.2; }
    cyl(0.02, 0.02, 1.6, darkSteel, { x: 1.9, y: H + 0.8, z: 0.8, parent: group }, 6);
    for (let i = 0; i < 3; i++) box(0.6 - i * 0.15, 0.025, 0.025, darkSteel, { x: 1.9, y: H + 1.2 + i * 0.22, z: 0.8, parent: group });
  } else {
    // gabled roof (dark slate or terracotta), ridge along x
    const rise = 1.3, col = roof === 'gable-tile' ? 0xb4583a : 0x3b3d42;
    const sh = new THREE.Shape(); sh.moveTo(-D / 2 - 0.25, 0); sh.lineTo(0, rise); sh.lineTo(D / 2 + 0.25, 0); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: W + 0.3, bevelEnabled: false }); geo.translate(0, 0, -(W + 0.3) / 2); geo.rotateY(Math.PI / 2);
    mesh(geo, mat(col, { roughness: 0.8 }), { y: H, parent: group });
    // gable end wall fill
    const sh2 = new THREE.Shape(); sh2.moveTo(-D / 2, 0); sh2.lineTo(0, rise - 0.1); sh2.lineTo(D / 2, 0); sh2.closePath();
    const g2 = new THREE.ShapeGeometry(sh2); g2.rotateY(Math.PI / 2);
    for (const sx of [-1, 1]) mesh(g2, wallM, { x: sx * (W / 2 - 0.01), y: H, parent: group, ry: sx < 0 ? Math.PI : 0 });
    // a small dormer-ish skylight
    box(1.0, 0.5, 0.6, mat(0xf0f0f0), { x: -1.2, y: H + 0.55, z: 0.9, parent: group });
    extra = rise;
  }

  // planters by the door
  for (const sd of [-1, 1]) {
    const x = sd * (W / 2 - 0.15);
    box(0.5, 0.42, 0.5, mat(0x2a2b2e, { roughness: 0.7 }), { x, y: 0.21, z: fz + 0.5, parent: group });
    flowers.push([x, 0.42, fz + 0.5, 0.42, 0.42, 'pot']);
  }
  return finish(group, shop, H + extra, { live, ls, screen, flowers, popupY: null });
}
