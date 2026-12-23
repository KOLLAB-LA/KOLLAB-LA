// Fixtures shared by the makeup shops (ShaiShaiShai, Muzigae Mansion, hince).
import * as THREE from 'three';
import { mesh, box, ball } from '../../common.js';
import { textCanvas } from '../../seongsu/util.js';

export const lathe = (pts, seg = 64) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg);
export const drumGeo = (r, h, e = 0.04) => lathe([[0.001, 0], [r - e, 0], [r, e], [r, h - e], [r - e * 0.3, h - e * 0.3], [r - e, h], [0.001, h]], 72);
export function archShape(w, h) { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.closePath(); return s; }

// White marble with soft veins. `check` lays it as tiles with every second tile in that colour.
export function marble(r, { base = '#fbfbfa', vein = '120,130,135', check, n = 4, k = 1 } = {}) {
  const t = textCanvas(1024, 1024, (g, W) => {
    const s = W / n, veins = (count, col, a) => { for (let i = 0; i < count; i++) { let x = r() * W, y = r() * W, d = r() * 6.28; g.strokeStyle = `rgba(${col},${a * (0.3 + r() * 0.7)})`; g.lineWidth = 0.6 + r() * 2.4; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 26; j++) { d += (r() - 0.5) * 0.7; x += Math.cos(d) * 13; y += Math.sin(d) * 13; g.lineTo(x, y); } g.stroke(); } };
    g.fillStyle = base; g.fillRect(0, 0, W, W); veins(60 * k, vein, 0.2);
    if (!check) return;
    g.save(); g.beginPath(); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) g.rect(i * s, j * s, s, s); g.clip(); g.fillStyle = check; g.fillRect(0, 0, W, W); veins(90 * k, '255,255,255', 0.2); g.restore();
    g.strokeStyle = 'rgba(60,70,70,.35)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, W); g.moveTo(0, i * s); g.lineTo(W, i * s); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// A soft up-and-down colour wash for painted walls.
export const wash = (...stops) => textCanvas(8, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), c)); g.fillStyle = q; g.fillRect(0, 0, w, h); });

// Raised frame on a wall group: a rectangle of slim bars.
export function panel(g, m, x, y, w, h, t = 0.045, d = 0.035) {
  for (const s of [-1, 1]) { box(w, t, d, m, { x, y: y + s * (h - t) / 2, z: d / 2, cast: false, parent: g }); box(t, h, d, m, { x: x + s * (w - t) / 2, y, z: d / 2, cast: false, parent: g }); }
}
// Panelled wall: tall frames above, low frames under a rail.
export function panelled(g, m, len, H, { n = 4, rail = 0.95, inner = true, from = 0 } = {}) {
  box(len, 0.2, 0.05, m, { y: 0.1, z: 0.025, cast: false, parent: g }); box(len, 0.07, 0.06, m, { y: rail, z: 0.03, cast: false, parent: g });
  const s = len / n; for (let i = from; i < n; i++) { const x = -len / 2 + s * (i + 0.5), h = H - rail - 0.75; panel(g, m, x, rail + 0.2 + h / 2, s - 0.3, h); if (inner) panel(g, m, x, rail + 0.2 + h / 2, s - 0.46, h - 0.16, 0.02, 0.02); panel(g, m, x, 0.2 + (rail - 0.2) / 2, s - 0.3, rail - 0.42); }
}
// Ceiling cornice with a line of light, on all three walls.
export function cornice(k, m, led) {
  for (const [side, len] of [['back', k.W], ['left', k.D], ['right', k.D]]) { const g = k.wall(side); box(len, 0.16, 0.26, m, { y: k.H - 0.08, z: 0.13, cast: false, parent: g }); box(len, 0.09, 0.16, m, { y: k.H - 0.2, z: 0.08, cast: false, parent: g }); box(len, 0.03, 0.04, led, { y: k.H - 0.265, z: 0.12, cast: false, parent: g }); }
}

// A closed wavy outline (rounded rectangle whose edge ripples), like a Korean wavy mirror.
export function wavy(w, h, { n = 9, a = 0.03, p = 6, seg = 220 } = {}) {
  return Array.from({ length: seg }, (_, i) => { const q = i / seg * Math.PI * 2, c = Math.cos(q), s = Math.sin(q), k = Math.pow(Math.abs(c) ** p + Math.abs(s) ** p, -1 / p), e = Math.sin(q * n) * a; return new THREE.Vector2(c * k * (w / 2 + e), s * k * (h / 2 + e)); });
}
export function wavyFrame(parent, w, h, face, rim, { x = 0, y = 0, z = 0.05, t = 0.055, ...o } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); const pts = wavy(w, h, o), sg = new THREE.ShapeGeometry(new THREE.Shape(pts));
  const uv = sg.attributes.uv; /* square photos fill the frame without stretching */ for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / Math.max(w, h) + 0.5, uv.getY(i) / Math.max(w, h) + 0.5);
  mesh(sg, face, { cast: false, parent: g });
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, 0)), true), 260, t, 12, true), rim, { parent: g });
  return g;
}

// Globe lamps on thin rods.
export function globes(k, list, rod, bulb) { for (const [x, y, z, r] of list) { box(0.018, k.H - y, 0.018, rod, { x, y: (k.H + y) / 2, z, cast: false, parent: k.root }); ball(r, bulb, { x, y, z, cast: false, parent: k.root }, 28); ball(r * 0.35, rod, { x, y: y + r * 0.95, z, cast: false, parent: k.root }, 16); } }

// Rose-like flowers in a vase: petals curled round a middle.
export function bouquet(parent, x, y, z, { s = 1, colors = [0xf3c3cb], leaf = 0x7c9a70, vase, n = 9, r = Math.random } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  if (vase) mesh(lathe([[0.001, 0], [0.11, 0], [0.17, 0.12], [0.16, 0.24], [0.08, 0.36], [0.1, 0.42], [0.085, 0.42], [0.06, 0.36]], 40), vase, { parent: g });
  const pg = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 1.15, 0.3, 1.5), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  const per = 13, o = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide }), n * per); o.castShadow = true; o.userData.keep = true; let id = 0;
  const lm = new THREE.MeshStandardMaterial({ color: leaf, roughness: 0.7, side: THREE.DoubleSide }), lg = new THREE.SphereGeometry(0.09, 8, 6); lg.scale(0.5, 0.1, 1.2);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, R = 0.1 * Math.sqrt(i) * 1.02, fx = Math.cos(a) * R, fz = Math.sin(a) * R, fy = 0.62 - R * R * 1.4 + r() * 0.05, f = 0.1 + r() * 0.035, lx = Math.sin(a) * R * 2, lz = -Math.cos(a) * R * 2; c.set(colors[i % colors.length]);
    for (let j = 0; j < per; j++) { const t = j / per, w = f * (0.35 + t * 0.75); e.set(lz * -1 * 0.8 + (t - 0.4) * 0.35, j * 2.4, lx * -0.8); q.setFromEuler(e); M.compose(p.set(fx, fy - t * f * 0.35, fz), q, sc.set(w, f * (1.0 - t * 0.25), w)); o.setMatrixAt(id, M); o.setColorAt(id, c.clone().offsetHSL(0, 0, (t - 0.55) * 0.09)); id++; }
    mesh(lg, lm, { x: fx * 1.25, y: fy - 0.14, z: fz * 1.25, ry: -a + 1.57, rx: 0.4, parent: g });
  }
  g.add(o); return g;
}

// The brand's logo picture (drawn in one colour on clear) recoloured as a flat sign.
const logos = new Map();
export function logoPlane(w, h, src, color, o = {}) {
  const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false, depthWrite: false, ...o }), key = src + color, use = (t) => { m.map = t; m.opacity = 1; m.needsUpdate = true; };
  if (logos.has(key)) use(logos.get(key)); else {
    const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; logos.set(key, t); use(t); }; i.src = src;
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
