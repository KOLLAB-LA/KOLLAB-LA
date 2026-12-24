// The plaza fountain: a classic two-tier stone fountain with moving water.
// Water that pours over each bowl lip is a curved sheet whose streak texture scrolls downward,
// a jet rises from the top and falls back in a crown, rings spread where the water lands and
// small droplets splash up. Everything is built here (no downloads) and stays cheap on phones.
import * as THREE from 'three';
import { mesh } from '../common.js';
import { peony } from './peony.js';
import { photoEnabled } from '../village/photo-shop.js';

const loader = new THREE.TextureLoader();
function stoneMaterial() {
  const c = loader.load('/tex/stone_c.jpg'), n = loader.load('/tex/stone_n.jpg');
  for (const t of [c, n]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); t.anisotropy = 4; }
  c.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ color: 0xfbf4f0, map: c, normalMap: n, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 0.7 });
}

// Vertical streaks of light and foam, tiled around the water sheets.
function streakTexture() {
  const w = 128, h = 256, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgb(70,70,70)'; g.fillRect(0, 0, w, h);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    const x = r() * w, len = 30 + r() * 140, y = r() * h, lw = 1 + r() * 3, a = 0.35 + r() * 0.6;
    const gr = g.createLinearGradient(0, y, 0, y + len);
    gr.addColorStop(0, `rgba(255,255,255,0)`); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, `rgba(255,255,255,0)`);
    g.fillStyle = gr;
    for (const dy of [0, -h, h]) g.fillRect(x, y + dy, lw, len); // wrap top/bottom so it tiles
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// A soft white ring for the ripples where water lands.
function ringTexture() {
  const s = 128, cv = document.createElement('canvas'); cv.width = cv.height = s;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(cv);
}

// Lathe from [radius, height] pairs.
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// A sheet of water leaving a lip at (r0, y0) with outward speed v, landing at height y1.
function curtain(r0, y0, y1, v, seg = 40) {
  const pts = [], drop = y0 - y1, T = Math.sqrt(drop / 4.9), n = 10;
  for (let i = 0; i <= n; i++) { const t = (i / n) * T; pts.push(new THREE.Vector2(r0 + v * t, y0 - 4.9 * t * t)); }
  return { geo: new THREE.LatheGeometry(pts, seg), landR: r0 + v * T };
}

export function fountain(parent, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const stone = stoneMaterial();
  const flower = photoEnabled('peony') ? peony(g, 2.6) : null; // the steel peony stands where the jet used to rise

  // ----- stone -----
  // outer basin with a moulded rim
  mesh(lathe([[2.18, 0.0], [2.52, 0.0], [2.52, 0.07], [2.44, 0.1], [2.44, 0.36], [2.56, 0.42], [2.6, 0.5], [2.56, 0.56], [2.36, 0.58], [2.28, 0.54], [2.26, 0.3], [2.18, 0.3]], 64), stone, { parent: g });
  mesh(new THREE.CircleGeometry(2.26, 48), stone, { y: 0.05, rx: -Math.PI / 2, parent: g, cast: false });
  // pedestal (with a carved bulb) holding the big bowl
  mesh(lathe([[0.0, 0.05], [0.55, 0.05], [0.55, 0.18], [0.42, 0.24], [0.32, 0.5], [0.42, 0.72], [0.42, 0.82], [0.26, 0.95], [0.22, 1.25], [0.3, 1.36], [0.0, 1.36]], 32), stone, { parent: g });
  // big bowl: underside curve, rounded lip, shallow inside
  mesh(lathe([[0.26, 1.3], [0.55, 1.36], [0.85, 1.48], [1.1, 1.62], [1.24, 1.72], [1.28, 1.79], [1.24, 1.84], [1.16, 1.83], [1.1, 1.76], [0.0, 1.74]], 56), stone, { parent: g });
  // upper stem and small bowl
  mesh(lathe([[0.0, 1.74], [0.24, 1.74], [0.2, 1.86], [0.14, 2.05], [0.2, 2.22], [0.16, 2.34], [0.0, 2.34]], 24), stone, { parent: g });
  mesh(lathe([[0.15, 2.3], [0.35, 2.36], [0.56, 2.48], [0.66, 2.56], [0.68, 2.62], [0.62, 2.65], [0.57, 2.6], [0.0, 2.58]], 40), stone, { parent: g });
  // finial the jet comes out of
  if (!flower) mesh(lathe([[0.0, 2.58], [0.1, 2.58], [0.07, 2.7], [0.11, 2.8], [0.05, 2.92], [0.035, 2.98], [0.0, 2.98]], 16), stone, { parent: g });

  // ----- still water in the bowls -----
  const poolMat = new THREE.MeshStandardMaterial({ color: 0x86cfe4, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.88, envMapIntensity: 1.6 });
  const pools = [[2.27, 0.42], [1.13, 1.79], [0.58, 2.6]].map(([r, y]) => {
    const p = mesh(new THREE.CircleGeometry(r, 48), poolMat, { y, rx: -Math.PI / 2, parent: g, cast: false }); p.userData.keep = true; return p;
  });

  // ----- falling water -----
  const streak = streakTexture();
  const sheetMat = (rep, op) => {
    const t = streak.clone(); t.needsUpdate = true; t.repeat.set(rep, 1);
    return new THREE.MeshBasicMaterial({ color: 0xeaf8ff, alphaMap: t, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false });
  };
  const flows = [];
  const addFlow = (geo, rep, op, speed) => {
    const m = sheetMat(rep, op), o = mesh(geo, m, { parent: g, cast: false, receive: false }); o.userData.keep = true; o.renderOrder = 2;
    flows.push({ tex: m.alphaMap, speed, m, op }); return o;
  };
  const big = curtain(1.29, 1.8, 0.43, 0.55), small = curtain(0.69, 2.62, 1.8, 0.4);
  addFlow(big.geo, 14, 0.78, 1.4);
  addFlow(small.geo, 8, 0.75, 1.6);
  // jet: rises from the finial and falls back as a crown into the small bowl
  const crownPts = []; for (let i = 0; i <= 12; i++) { const s = i / 12; crownPts.push(new THREE.Vector2(0.03 + 0.52 * s, 2.98 + 1.05 * s - 1.43 * s * s)); }
  if (!flower) { addFlow(new THREE.LatheGeometry(crownPts, 24), 6, 0.7, 1.1); addFlow(new THREE.CylinderGeometry(0.03, 0.05, 0.22, 10, 1, true), 2, 0.7, 2.0).position.y = 3.06; }

  // ----- ripples where the water lands -----
  const ringTex = ringTexture();
  const ripples = [];
  for (const [r, y, n] of [[big.landR, 0.425, 3], [small.landR, 1.795, 3], [0.5, 2.605, 2]]) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, opacity: 0 });
      // an annulus a bit wider than the landing line, so the ring spreads both ways
      const o = mesh(new THREE.RingGeometry(r - 0.12, r + 0.12, 48, 1), m, { y: y + 0.004 * i, rx: -Math.PI / 2, parent: g, cast: false, receive: false });
      o.userData.keep = true; ripples.push({ o, m, r, phase: i / n });
    }
  }

  // ----- splash droplets -----
  const N = 240, pos = new Float32Array(N * 3), drops = [];
  const lands = [[big.landR, 0.43, 150], [small.landR, 1.8, 60], [0.5, 2.6, 30]];
  for (const [r, y, n] of lands) for (let i = 0; i < n; i++) drops.push({ a: Math.random() * Math.PI * 2, r, y, ph: Math.random(), up: 0.12 + Math.random() * 0.22, out: (Math.random() - 0.3) * 0.25 });
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dots = new THREE.Points(dGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.055, transparent: true, opacity: 0.85, depthWrite: false }));
  dots.frustumCulled = false; dots.userData.keep = true; g.add(dots);

  let last = null;
  return {
    sky(k) { if (flower) flower.sky(k); },
    update(t) {
      if (flower) flower.update(t);
      const dt = last === null ? 0 : Math.min(0.1, t - last); last = t;
      for (const f of flows) { f.tex.offset.y += dt * f.speed; f.m.opacity = f.op + Math.sin(t * 6 + f.speed) * 0.04; }
      for (const p of ripples) {
        const k = (t * 0.7 + p.phase) % 1; // 0..1 life of a ring
        p.o.scale.setScalar(1 + k * 0.12); p.m.opacity = 0.55 * (1 - k) * Math.min(1, k * 6);
      }
      for (const [i, d] of drops.entries()) {
        const k = (t * 1.6 + d.ph) % 1, h = d.up * 4 * k * (1 - k), rr = d.r + d.out * k;
        pos[i * 3] = Math.cos(d.a) * rr; pos[i * 3 + 1] = d.y + h; pos[i * 3 + 2] = Math.sin(d.a) * rr;
        if (k < 0.02) d.a += 0.7; // land somewhere else next time
      }
      dGeo.attributes.position.needsUpdate = true;
      pools[0].position.y = 0.42 + Math.sin(t * 2.1) * 0.004;
    },
  };
}
