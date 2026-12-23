// The POP-UP glass house (Dec 2026 look: hince-style, soft pastel, see-through).
// The inside (floor platform, arched shelf wall, tables, mirror, flowers) is one 3D model made with
// Higgsfield (model3d.js, id "hince"). The glass, the thin pastel frame, the gabled roof, sheer curtains,
// the sign and the pendant lights are built here, so the glass is really transparent and reflective.
import * as THREE from 'three';
import { mesh, box } from '../common.js';
import { textCanvas } from './util.js';
import { doorPair } from '../shops3d/door.js';
import { productMesh } from '../shops3d/products.js';

export function glassPopupShell(group, { W, D, h, name, glass, glowSigns, glowInterior }) {
  const fz = D / 2, rise = 1.25;
  const frameM = new THREE.MeshStandardMaterial({ color: 0xe8cfdf, roughness: 0.35, metalness: 0.35 });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xe2c08f, roughness: 0.3, metalness: 1 });
  const panelM = new THREE.MeshStandardMaterial({ color: 0xf2dde8, roughness: 0.6 });
  const T = 0.055; // frame bar thickness

  const bar = (len, x, y, z, rot = {}) => {
    const b = mesh(new THREE.BoxGeometry(T, len, T), frameM, { x, y, z, parent: group, ...rot }); return b;
  };
  const xs = [-W / 2, -W / 4, 0, W / 4, W / 2], zs = [-D / 2, -D / 6, D / 6, D / 2];

  // low panelled base wall all round (front has a gap for the door)
  const bh = 0.55;
  box(W, bh, 0.08, panelM, { y: bh / 2 + 0.12, z: -fz, parent: group });
  for (const sx of [-1, 1]) box(0.08, bh, D, panelM, { x: sx * W / 2, y: bh / 2 + 0.12, parent: group });
  const doorW = 1.2, sideW = (W - doorW) / 2;
  for (const sx of [-1, 1]) box(sideW, bh, 0.08, panelM, { x: sx * (doorW / 2 + sideW / 2), y: bh / 2 + 0.12, z: fz, parent: group });
  // gold trim on the base
  for (const sx of [-1, 1]) box(sideW, 0.03, 0.1, goldM, { x: sx * (doorW / 2 + sideW / 2), y: bh + 0.13, z: fz, parent: group });

  // posts
  for (const x of xs) for (const z of [-fz, fz]) if (!(z === fz && x === 0)) bar(h, x, h / 2 + 0.1, z);
  for (const z of zs) for (const x of [-W / 2, W / 2]) bar(h, x, h / 2 + 0.1, z);
  // door posts
  for (const sx of [-1, 1]) bar(h - 0.35, sx * doorW / 2, (h - 0.35) / 2 + 0.1, fz);
  // eaves and mid rails
  for (const y of [h + 0.1, bh + 0.12]) {
    for (const z of [-fz, fz]) if (z < 0 || y > h) mesh(new THREE.BoxGeometry(W + T, T, T), frameM, { y, z, parent: group }); else for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(sideW, T, T), frameM, { x: sx * (doorW / 2 + sideW / 2), y, z, parent: group }); // the doorway stays free
    for (const x of [-W / 2, W / 2]) mesh(new THREE.BoxGeometry(T, T, D + T), frameM, { x, y, parent: group });
  }
  // lace brackets: a little arch between each pair of posts, just under the eaves
  const archGeo = (span) => new THREE.TorusGeometry(span / 2, 0.02, 6, 20, Math.PI);
  for (let i = 0; i < xs.length - 1; i++) {
    const span = xs[i + 1] - xs[i], cx = (xs[i] + xs[i + 1]) / 2;
    for (const z of [-fz, fz]) {
      const a = mesh(archGeo(span), frameM, { x: cx, y: h + 0.1 - span / 2 + 0.06, z, parent: group, cast: false });
      a.scale.y = 0.28; a.position.y = h + 0.1 - 0.02; a.rotation.z = Math.PI; // hangs down
    }
  }
  for (let i = 0; i < zs.length - 1; i++) {
    const span = zs[i + 1] - zs[i], cz = (zs[i] + zs[i + 1]) / 2;
    for (const x of [-W / 2, W / 2]) {
      const a = mesh(archGeo(span), frameM, { x, y: h + 0.08, z: cz, ry: Math.PI / 2, rz: Math.PI, parent: group, cast: false });
      a.scale.y = 0.28;
    }
  }
  // arched door top
  const doorArch = mesh(new THREE.TorusGeometry(doorW / 2, T / 2, 8, 24, Math.PI), frameM, { y: h - 0.25, z: fz, parent: group });
  doorArch.scale.y = 0.7;

  // glass: walls above the base, front split around the door, glass door leaves
  const gH = h - bh - 0.02, gY = bh + 0.12 + gH / 2;
  const pane = (w, hh, x, y, z, ry = 0) => { const p = mesh(new THREE.PlaneGeometry(w, hh), glass, { x, y, z, ry, parent: group, cast: false, receive: false }); p.material.side = THREE.DoubleSide; p.renderOrder = 3; p.userData.keep = true; return p; };
  pane(W, gH, 0, gY, -fz);
  for (const sx of [-1, 1]) pane(D, gH, sx * W / 2, gY, 0, Math.PI / 2);
  for (const sx of [-1, 1]) pane(sideW, gH, sx * (doorW / 2 + sideW / 2), gY, fz);
  // real doors that open, with a fixed pane above them
  const doorH = 2.45, doors = doorPair({ w: doorW - 0.05, h: doorH, color: 0xe8cfdf, style: 'cosrx' });
  doors.group.position.set(0, 0.1, fz); group.add(doors.group);
  box(doorW, T, T, frameM, { y: doorH + 0.13, z: fz, parent: group });
  pane(doorW, h - doorH - 0.05, 0, (h + doorH) / 2 + 0.12, fz);

  // two little stands behind the front glass: the cheek compacts and the balm
  const standM = new THREE.MeshStandardMaterial({ color: 0xfaf1f4, roughness: 0.4 });
  const put = (model, x, y, z, s, mw) => { const p = productMesh({ model, handle: '' }, s, mw); p.position.set(x, y, z); p.traverse((o) => { o.userData.keep = true; }); group.add(p); return p; };
  for (const [sx, top] of [[-1, 0.95], [1, 0.95]]) mesh(new THREE.CylinderGeometry(0.4, 0.4, top, 40), standM, { x: sx * 1.62, y: top / 2 + 0.1, z: fz - 0.62, parent: group });
  put('hince-cheek-2', -1.62, 1.05, fz - 0.62, 0.42, 0.6); put('hince-cheek-3', -1.86, 1.05, fz - 0.4, 0.26, 0.36); put('hince-cheek-7', -1.4, 1.05, fz - 0.36, 0.26, 0.36);
  put('hince-true-dimension-radiance-balm-0-35-oz-10g', 1.62, 1.05, fz - 0.62, 0.95);

  // gabled glass roof
  const slope = Math.hypot(W / 2, rise), ang = Math.atan2(rise, W / 2);
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * W / 4, h + 0.1 + rise / 2, 0); pivot.rotation.z = -sx * ang; group.add(pivot);
    const p = mesh(new THREE.PlaneGeometry(slope, D + 0.1), glass, { rx: -Math.PI / 2, parent: pivot, cast: false, receive: false });
    p.renderOrder = 3; p.userData.keep = true;
    for (const z of zs) mesh(new THREE.BoxGeometry(slope, T, T), frameM, { x: sx * W / 4, y: h + 0.1 + rise / 2, z, rz: -sx * ang, parent: group, cast: false });
  }
  mesh(new THREE.BoxGeometry(T * 1.4, T * 1.4, D + 0.2), frameM, { y: h + 0.1 + rise, parent: group }); // ridge
  // gable ends (front and back triangles)
  const tri = new THREE.Shape(); tri.moveTo(-W / 2, 0); tri.lineTo(W / 2, 0); tri.lineTo(0, rise); tri.lineTo(-W / 2, 0);
  for (const z of [-fz, fz]) { const t = mesh(new THREE.ShapeGeometry(tri), glass, { y: h + 0.1, z, parent: group, cast: false, receive: false }); t.renderOrder = 3; t.userData.keep = true; }
  for (const z of [-fz, fz]) for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(slope, T, T), frameM, { x: sx * W / 4, y: h + 0.1 + rise / 2, z, rz: -sx * ang, parent: group, cast: false });
  // little round window frame in the front gable
  mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 32), frameM, { y: h + 0.1 + rise * 0.42, z: fz + 0.01, parent: group, cast: false });

  // sheer lilac curtains tied back at the four front/back corners
  const curtainTex = textCanvas(128, 256, (g, w, hh) => {
    for (let x = 0; x < w; x++) { const a = 0.42 + 0.22 * Math.sin(x / w * Math.PI * 9) ** 2; g.fillStyle = `rgba(226,205,240,${a})`; g.fillRect(x, 0, 1, hh); }
  });
  const curtainM = new THREE.MeshStandardMaterial({ map: curtainTex, transparent: true, side: THREE.DoubleSide, roughness: 0.9, depthWrite: false });
  const curtainGeo = (() => {
    const geo = new THREE.PlaneGeometry(0.62, h - 0.15, 8, 16), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / (h - 0.15) + 0.5;               // 0 bottom .. 1 top
      const tie = 0.42, pinch = 1 - 0.7 * Math.exp(-((y - tie) ** 2) / 0.02);
      const x = p.getX(i);
      p.setX(i, (x + 0.31) * pinch - 0.31);                   // gathered toward the post side
      p.setZ(i, Math.sin((x + 0.31) * 18) * 0.025);          // soft folds
    }
    geo.computeVertexNormals(); return geo;
  })();
  for (const [sx, z] of [[-1, fz - 0.12], [1, fz - 0.12], [-1, -fz + 0.12], [1, -fz + 0.12]]) {
    const c = mesh(curtainGeo, curtainM, { x: sx * (W / 2 - 0.08), y: (h - 0.15) / 2 + 0.12, z, parent: group, cast: false });
    c.scale.x = -sx; c.renderOrder = 2; c.userData.keep = true;
  }

  // name sign: a milky plaque with thin serif letters, softly lit
  const signTex = textCanvas(512, 160, (g, w, hh) => {
    g.fillStyle = '#e2c08f'; g.fillRect(0, 0, w, hh); // gold to the very corners, no black behind the round plaque
    g.fillStyle = '#fbf3f7'; g.beginPath(); g.roundRect(6, 6, w - 12, hh - 12, 40); g.fill();
    g.strokeStyle = '#d8b98d'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#7b5a6c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '400 92px "Instrument Serif", "Cormorant Garamond", Georgia, serif';
    g.fillText(name, w / 2, hh / 2 + 4);
  });
  const signM = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.5 });
  glowSigns.push(signM);
  box(1.5, 0.47, 0.05, signM, { y: h + 0.34, z: fz + 0.05, parent: group });

  // pendant globe lights hanging from the ridge
  const globeM = new THREE.MeshStandardMaterial({ color: 0xfff4ea, emissive: 0xffe3c4, emissiveIntensity: 0.6, roughness: 0.3 });
  globeM.userData.mult = 2.2; glowInterior.push(globeM);
  for (const z of [-1.1, 0, 1.1]) {
    const drop = 0.9;
    mesh(new THREE.CylinderGeometry(0.006, 0.006, drop, 4), goldM, { y: h + 0.1 + rise - drop / 2, z, parent: group, cast: false });
    mesh(new THREE.SphereGeometry(0.13, 16, 12), globeM, { y: h + 0.1 + rise - drop - 0.1, z, parent: group, cast: false });
  }
  return doors;
}
