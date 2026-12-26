// Theatre-style bulb signs for the villages (Dec 26 2026, asked by Chloe): big letters studded with real light bulbs, a border of
// running lights, readable from both sides. Letters are built from strokes, so the bulbs always sit exactly in the middle of them.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mesh, box, mat, ball, realTex } from '../common.js';

const PI = Math.PI;
// ----- strokes: ['l', x0, y0, x1, y1, free start?, free end?] or ['a', cx, cy, r, from, to]. A free end reaches half a stroke further.
const H = 1.1, line = (a, b, c, d, s = 1, e = 1) => ['l', a, b, c, d, s, e], arc = (x, y, r, a, b) => ['a', x, y, r, a, b];
const LATIN = {
  E: [0.62, line(0, 0, 0, H), line(0, 0, 0.62, 0), line(0, H / 2, 0.52, H / 2), line(0, H, 0.62, H)],
  U: [0.68, line(0, 0.34, 0, H, 0), line(0.68, 0.34, 0.68, H, 0), arc(0.34, 0.34, 0.34, PI, 2 * PI)],
  L: [0.56, line(0, 0, 0, H), line(0, 0, 0.56, 0)],
  J: [0.56, line(0.56, 0.28, 0.56, H, 0), arc(0.28, 0.28, 0.28, PI * 0.98, 2 * PI)],
  I: [0, line(0, 0, 0, H)],
  R: [0.66, line(0, 0, 0, H), line(0, H, 0.35, H, 1, 0), arc(0.35, H - 0.29, 0.29, -PI / 2, PI / 2), line(0, H - 0.58, 0.35, H - 0.58, 1, 0), line(0.33, H - 0.58, 0.66, -0.06, 0, 0.45)],
  O: [0.76, line(0, 0.38, 0, H - 0.38, 0, 0), line(0.76, 0.38, 0.76, H - 0.38, 0, 0), arc(0.38, H - 0.38, 0.38, 0, PI), arc(0.38, 0.38, 0.38, PI, 2 * PI)],
};
const HANGUL = { // on a 1 x 1 square
  을: [line(0.04, 0.52, 0.96, 0.52), arc(0.5, 0.82, 0.155, 0, 2 * PI), line(0.18, 0.37, 0.8, 0.37), line(0.8, 0.37, 0.8, 0.2), line(0.18, 0.2, 0.8, 0.2), line(0.18, 0.2, 0.18, 0.03), line(0.18, 0.03, 0.84, 0.03)],
  지: [line(0.06, 0.86, 0.62, 0.86), line(0.35, 0.86, 0.05, 0.2, 0), line(0.3, 0.6, 0.64, 0.22, 0), line(0.88, 0, 0.88, 1)],
  로: [line(0.18, 0.97, 0.8, 0.97), line(0.8, 0.97, 0.8, 0.75), line(0.18, 0.75, 0.8, 0.75), line(0.18, 0.75, 0.18, 0.52), line(0.18, 0.52, 0.84, 0.52), line(0.5, 0.48, 0.5, 0.12, 0, 0), line(0.03, 0.1, 0.97, 0.1)],
};

function strokeGeometry(strokes, half, depth, grow = 0) {
  const w = half + grow, parts = strokes.map((s) => {
    if (s[0] === 'l') {
      const [, x0, y0, x1, y1, a, b] = s, len = Math.hypot(x1 - x0, y1 - y0), e0 = a * half + (a ? grow : 0), e1 = b * half + (b ? grow : 0);
      return new THREE.BoxGeometry(len + e0 + e1, w * 2, depth).translate((len + e1 - e0) / 2, 0, depth / 2).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate(x0, y0, 0).toNonIndexed();
    }
    const [, x, y, r, a, b] = s, sh = new THREE.Shape(); sh.absarc(0, 0, r + w, a, b, false); sh.absarc(0, 0, Math.max(0.001, r - w), b, a, true);
    return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 28 }).translate(x, y, 0);
  });
  for (const p of parts) for (const n of Object.keys(p.attributes)) if (n !== 'position' && n !== 'normal') p.deleteAttribute(n);
  return mergeGeometries(parts);
}
// Points along the middle of the strokes, evenly spaced, without doubles where strokes meet.
function along(strokes, gap) {
  const out = [], add = (x, y) => { if (!out.some(([a, b]) => Math.hypot(a - x, b - y) < gap * 0.72)) out.push([x, y]); };
  for (const s of strokes) {
    const len = s[0] === 'l' ? Math.hypot(s[3] - s[1], s[4] - s[2]) : s[3] * (s[5] - s[4]), n = Math.max(1, Math.round(len / gap));
    for (let i = 0; i <= n; i++) { const t = i / n; if (s[0] === 'l') add(s[1] + (s[3] - s[1]) * t, s[2] + (s[4] - s[2]) * t); else { const a = s[4] + (s[5] - s[4]) * t; add(s[1] + Math.cos(a) * s[3], s[2] + Math.sin(a) * s[3]); } }
  }
  return out;
}
const move = (strokes, dx, dy) => strokes.map((s) => (s[0] === 'l' ? ['l', s[1] + dx, s[2] + dy, s[3] + dx, s[4] + dy, s[5], s[6]] : ['a', s[1] + dx, s[2] + dy, ...s.slice(3)]));
// Points on a closed outline, evenly spaced; the count is a multiple of three so that the running lights meet at the end.
function outline(shape, gap) { const n = Math.max(3, Math.round(shape.getLength() / gap / 3) * 3); return shape.getSpacedPoints(n).slice(0, n).map((p) => [p.x, p.y]); }

// Light bulbs in brass sockets. `phase` 0-2 = running lights, 3 = always on.
class Bulbs {
  constructor(parent) { this.parent = parent; this.list = [[], [], [], []]; }
  add(x, y, z, ry, size, phase) { this.list[phase].push([x, y, z, ry, size]); }
  build() {
    const g = new THREE.SphereGeometry(1, 10, 6, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2).scale(1, 1, 1.15), sock = new THREE.CylinderGeometry(1.42, 1.42, 0.3, 12, 1).rotateX(PI / 2);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), all = this.list.flat();
    const put = (geo, mt, items) => { const im = new THREE.InstancedMesh(geo, mt, items.length); items.forEach(([x, y, z, ry, s], i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, ry), new THREE.Vector3(s, s, s)))); im.userData.keep = true; this.parent.add(im); };
    this.mats = this.list.map(() => new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffe3b0, emissiveIntensity: 1, roughness: 0.25 }));
    this.list.forEach((items, i) => items.length && put(g, this.mats[i], items));
    put(sock, new THREE.MeshStandardMaterial({ color: 0xb98a45, metalness: 0.9, roughness: 0.35 }), all);
  }
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.scale(1, 0.5);
  const r = g.createRadialGradient(128, 128, 10, 128, 128, 126); r.addColorStop(0, 'rgba(255,190,130,.9)'); r.addColorStop(0.5, 'rgba(255,130,100,.35)'); r.addColorStop(1, 'rgba(255,110,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// The village gate sign: `name` in big bulb letters on a red marquee, `korean` small below it, on two posts with bulbs.
// Returns { look(k): 0 = day .. 1 = evening, update(t): running lights, posts: where people cannot walk }.
export function villageMarquee(parent, { x, z, name, korean, post = 2.95 }) {
  const root = new THREE.Group(); root.position.set(x, 0, z); root.userData.keep = true; parent.add(root);
  const red = new THREE.MeshStandardMaterial({ color: 0xDC1F26, roughness: 0.62, envMapIntensity: 0.6, emissive: 0xDC1F26, emissiveIntensity: 0.1 });
  const black = mat(0x141416, { roughness: 0.35, metalness: 0.5 }), silver = new THREE.MeshStandardMaterial({ color: 0xd3d3d3, metalness: 1, roughness: 0.24 });
  const face = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0xfff0dc, emissiveIntensity: 0.3 });
  const half = 0.15, gap = 0.17, k = 0.94, base = 5.06;
  const glyphs = [...name].map((c) => LATIN[c]), width = glyphs.reduce((s, g) => s + g[0] + half * 2, 0) + gap * (glyphs.length - 1);
  const W = width * k / 2 + 0.36, TAB = 1.38, y0 = 4.74, y1 = 6.5, top = 6.98, tab = 4.08;
  // panel with a curved top and a small tab at the bottom for the Korean name
  const panel = (i) => {
    const s = new THREE.Shape(), a = W - i, b = TAB - i, r = Math.max(0.02, 0.16 - i * 0.6);
    s.moveTo(-b + r, tab + i); s.lineTo(b - r, tab + i); s.quadraticCurveTo(b, tab + i, b, tab + i + r); s.lineTo(b, y0 + i); s.lineTo(a - r, y0 + i); s.quadraticCurveTo(a, y0 + i, a, y0 + i + r);
    s.lineTo(a, y1 - i); s.quadraticCurveTo(0, (top - i) * 2 - (y1 - i), -a, y1 - i); s.lineTo(-a, y0 + i + r); s.quadraticCurveTo(-a, y0 + i, -a + r, y0 + i); s.lineTo(-b, y0 + i); s.lineTo(-b, tab + i + r); s.quadraticCurveTo(-b, tab + i, -b + r, tab + i); return s;
  };
  const slab = (i, d, m) => mesh(new THREE.ExtrudeGeometry(panel(i), { depth: d, bevelEnabled: false, curveSegments: 40 }), m, { z: -d / 2, parent: root });
  slab(0, 0.34, black); slab(0.03, 0.4, silver); slab(0.07, 0.42, black); slab(0.2, 0.44, red);

  const bulbs = new Bulbs(root), strokes = []; let cx = -width / 2 + half;
  for (const g of glyphs) { strokes.push(...move(g.slice(1), cx, half)); cx += g[0] + half * 2 + gap; }
  const letters = [[strokeGeometry(strokes, half, 0.1, 0.045), black], [strokeGeometry(strokes, half, 0.15), face]], dots = along(strokes, 0.135);
  const hs = 0.42, kor = [...korean].flatMap((c, i) => move(HANGUL[c], (i - korean.length / 2) * 1.22 + 0.11, 0)), kg = strokeGeometry(kor, 0.052, 0.12);
  const border = outline(panel(0.135), 0.165);
  for (const s of [1, -1]) { // front and back
    const side = new THREE.Group(); side.rotation.y = s > 0 ? 0 : PI; root.add(side);
    for (const [g, m] of letters) { const o = mesh(g, m, { y: base, z: 0.22, parent: side }); o.scale.set(k, k, 1); }
    const o = mesh(kg, face, { y: 4.31, z: 0.215, parent: side, cast: false }); o.scale.set(hs, hs, 0.6);
    const ry = s > 0 ? 0 : PI;
    for (const [a, b] of dots) bulbs.add(s * a * k, base + b * k, s * 0.38, ry, 0.043, 3);
    border.forEach(([a, b], i) => bulbs.add(s * a, b, s * 0.222, ry, 0.045, i % 3));
  }
  // posts
  const st = realTex('stone'); const stone = new THREE.MeshStandardMaterial({ map: st, color: 0xc9c5c0, roughness: 0.85 });
  for (const sd of [-1, 1]) {
    box(0.74, 0.42, 0.74, stone, { x: sd * post, y: 0.21, parent: root }); box(0.6, 0.12, 0.6, silver, { x: sd * post, y: 0.48, parent: root });
    box(0.4, 4.3, 0.3, black, { x: sd * post, y: 2.65, parent: root }); box(0.24, 3.9, 0.34, red, { x: sd * post, y: 2.65, parent: root });
    for (let i = 0; i < 24; i++) for (const s of [1, -1]) bulbs.add(sd * post, 0.8 + i * 0.163, s * 0.172, s > 0 ? 0 : PI, 0.047, (24 - i) % 3);
    ball(0.17, silver, { x: sd * (W - 0.02), y: y1 + 0.1, parent: root }, 16);
  }
  ball(0.2, silver, { y: top + 0.12, parent: root }, 18);
  bulbs.build();
  const halo = new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const h1 = mesh(new THREE.PlaneGeometry(W * 3.1, 6.4), halo, { y: 5.6, parent: root, cast: false, receive: false }); h1.renderOrder = 2;
  const h2 = mesh(new THREE.PlaneGeometry(9, 6), halo, { y: 0.045, rx: -PI / 2, parent: root, cast: false, receive: false }); h2.renderOrder = 2;
  root.traverse((o) => { o.userData.keep = true; });

  let power = 1;
  return {
    look(e) { power = 1.5 + e * 1.3; red.emissiveIntensity = 0.12 + e * 0.3; face.emissiveIntensity = 0.32 + e * 0.35; halo.opacity = e * 0.5; bulbs.mats[3].emissiveIntensity = power; },
    update(t) { for (let i = 0; i < 3; i++) { const w = (Math.sin((t * 0.55 - i / 3) * 2 * PI) + 1) / 2; bulbs.mats[i].emissiveIntensity = power * (0.4 + 0.75 * w); } },
    posts: [[x - post, z], [x + post, z]],
  };
}

// A framed name board with bulbs around the edge and nothing over the letters. Both sides show the name.
export function bulbBoard(parent, bulbs, tex, signMat, { x, y, z, w, h }) {
  const f = 0.1, frame = mat(0x141416, { roughness: 0.4, metalness: 0.4 });
  box(w + f * 2, h + f * 2, 0.1, frame, { x, y, z, parent });
  for (const s of [1, -1]) {
    mesh(new THREE.PlaneGeometry(w, h), signMat, { x, y, z: z + s * 0.056, ry: s > 0 ? 0 : PI, cast: false, parent });
    const nx = Math.round(w / 0.17), ny = Math.max(2, Math.round(h / 0.17)), px = w / 2 + f / 2, py = h / 2 + f / 2;
    for (let i = 0; i <= nx; i++) for (const e of [-1, 1]) bulbs.push(new THREE.Vector3(x - px + 2 * px * i / nx, y + e * py, z + s * 0.06));
    for (let i = 1; i < ny; i++) for (const e of [-1, 1]) bulbs.push(new THREE.Vector3(x + e * px, y - py + 2 * py * i / ny, z + s * 0.06));
  }
}
