// COSRX: a cobalt-blue glass laboratory. Steel frames, a ceiling of light panels, a round portal with the name,
// glass tanks of bubbling blue serum under the three hero products, and a molecule hanging above.
import * as THREE from 'three';
import { mesh, box, cyl, ball, mat } from '../../common.js';
import { textCanvas } from '../../seongsu/util.js';

export const look = { W: 9.2, D: 10.6, H: 4.8, door: 0x1c49f0, sky: 0xeaf4ff, hemi: 0.85, hemiTop: 0xf4f9ff, hemiLow: 0xbcd0ff, sun: 1.15, sunColor: 0xf4f8ff, env: 0.6, exposure: 0.95, mirror: { k: 0.42, blur: 1.1 }, shade: 0.28, shadeColor: 0x04145c, spark: 0xffffff };

export function materials(k) {
  const { std } = k, map = textCanvas(1024, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#3f7dff'); q.addColorStop(0.35, '#1f55f2'); q.addColorStop(1, '#0f36c4'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { g.save(); g.beginPath(); g.rect(i * 256, 0, 256, h); g.clip(); for (const [x, b, a] of [[40, 70, 0.2], [128, 22, 0.14], [214, 40, 0.09]]) { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, `rgba(215,232,255,${a * 1.6})`); s.addColorStop(1, 'rgba(215,232,255,0)'); g.fillStyle = s; g.beginPath(); g.moveTo(i * 256 + x + 60, 0); g.lineTo(i * 256 + x + 60 + b, 0); g.lineTo(i * 256 + x + b - 60, h); g.lineTo(i * 256 + x - 60, h); g.fill(); } g.restore(); } }); // slanted reflections, one set per glass panel
  const glass = new THREE.MeshPhysicalMaterial({ map, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.22 });
  return { floor: new THREE.MeshPhysicalMaterial({ color: 0xe9f0fb, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05 }), back: glass, left: glass, right: glass, front: glass, ceil: std(0x2a4ea8, { roughness: 0.4 }) };
}

export function build(k) {
  const { W, D, H, root, std, glow, label, narrow, r } = k;
  const steel = std(0xe8eef6, { metalness: 0.85, roughness: 0.26, envMapIntensity: 1.7 }), led = glow(0xe6f1ff, 1.7), lamp = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });

  // ceiling of light panels in a steel grid, steel frames on the walls
  const nx = 3, nz = 4, pw = W / nx, pd = D / nz, panel = textCanvas(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 10, 64, 64, 92); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#dbe9ff'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) mesh(new THREE.PlaneGeometry(pw - 0.24, pd - 0.24), new THREE.MeshBasicMaterial({ map: panel, toneMapped: false }), { x: -W / 2 + pw * (i + 0.5), y: H - 0.03, z: -D / 2 + pd * (j + 0.5), rx: Math.PI / 2, cast: false, receive: false, parent: root });
  for (let i = 0; i <= nx; i++) box(0.12, 0.14, D, steel, { x: -W / 2 + pw * i, y: H - 0.07, cast: false, parent: root });
  for (let j = 0; j <= nz; j++) box(W, 0.14, 0.12, steel, { y: H - 0.07, z: -D / 2 + pd * j, cast: false, parent: root });
  for (const s of [-1, 1]) { for (let j = 0; j <= nz; j++) box(0.09, H, 0.09, steel, { x: s * (W / 2 - 0.045), y: H / 2, z: -D / 2 + pd * j + (j ? 0 : 0.05), cast: false, parent: root }); box(0.07, 0.07, D, steel, { x: s * (W / 2 - 0.035), y: 3.95, cast: false, parent: root }); box(0.06, 0.12, D, steel, { x: s * (W / 2 - 0.03), y: 0.06, cast: false, parent: root }); }
  for (const x of [-W / 2 + pw, W / 2 - pw]) box(0.08, H, 0.06, steel, { x, y: H / 2, z: -D / 2 + 0.03, cast: false, parent: root });
  box(W, 0.12, 0.06, steel, { y: 0.06, z: -D / 2 + 0.03, cast: false, parent: root });

  // ----- back wall: the portal -----
  const z = -D / 2, R = 1.55, cy = 2.75, disc = textCanvas(512, 512, (g) => { const q = g.createRadialGradient(256, 256, 40, 256, 256, 256); q.addColorStop(0, '#1746e6'); q.addColorStop(0.6, '#2b62ff'); q.addColorStop(0.86, '#7fb1ff'); q.addColorStop(1, '#eaf4ff'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); });
  mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshBasicMaterial({ map: disc, toneMapped: false }), { y: cy, z: z + 0.06, cast: false, receive: false, parent: root });
  mesh(new THREE.TorusGeometry(R + 0.09, 0.1, 20, 120), steel, { y: cy, z: z + 0.1, parent: root }); mesh(new THREE.TorusGeometry(R - 0.03, 0.025, 10, 120), lamp, { y: cy, z: z + 0.13, cast: false, parent: root });
  const hl = textCanvas(256, 256, (g) => { const q = g.createRadialGradient(128, 128, 84, 128, 128, 128); q.addColorStop(0, 'rgba(150,195,255,.95)'); q.addColorStop(1, 'rgba(90,150,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
  mesh(new THREE.PlaneGeometry(R * 3, R * 3), new THREE.MeshBasicMaterial({ map: hl, transparent: true, depthWrite: false, toneMapped: false }), { y: cy, z: z + 0.045, cast: false, receive: false, parent: root });
  const sign = label(2.5, 0.95, 300, (g, w, h) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 158px Jost, "Century Gothic", Futura, ${k.SANS}`; g.letterSpacing = '9px'; g.fillText('COSRX', w / 2, h * 0.4, w * 0.96); g.font = `800 40px ${k.SANS}`; g.letterSpacing = '7px'; g.fillText('THE BLUE PEPTIDE', w / 2, h * 0.83, w * 0.9); });
  sign.position.set(0, cy + 0.12, z + 0.15); root.add(sign); k.blockWall('back', 0.7);

  // ----- left wall: steel and acrylic shelves, right wall: light boxes -----
  k.shelf(k.wall('left'), { x: -0.4, w: 7.3, units: 3, y0: 0.72, rowH: 0.62, rows: 5, depth: 0.42, bay: 1.2, back: ['#ffffff', '#cfe0ff'], backGlow: 0.8, shelfM: steel, ledM: led, sideM: steel, baseM: k.M.left, fill: 0.7 });
  k.blockWall('left', 0.9);
  const right = k.wall('right');
  [[0, 1, 0.86, 'Peptide Serum', '#0f36c4'], [1, 2, 0.79, 'Bounce Cream', '#ffffff'], [2, 3, 0.9, 'Plump Mist', '#ffffff']].forEach(([i, bg, py, title, ink], n) => k.poster(right, i, { x: D / 8 - n * pd, y: 2.4, w: 1.85, h: 2.75, bg: `/brands/posters/cosrx-${bg}.jpg`, py, size: i === 1 ? 0.3 : 0.5, title, sub: 'COSRX', ink, frame: steel, glow: 0.8, titleY: 0.13, font: (s) => `800 ${s * 0.68}px ${k.SANS}` }));

  // ----- glass tanks with blue serum, one hero product on each -----
  const liquid = textCanvas(8, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#9fd4ff'); q.addColorStop(0.5, '#3f8dff'); q.addColorStop(1, '#1747e8'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
  const liqM = new THREE.MeshPhysicalMaterial({ map: liquid, emissive: 0xffffff, emissiveMap: liquid, emissiveIntensity: 0.62, roughness: 0.1, transparent: true, opacity: 0.86 });
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xeaf5ff, roughness: 0.02, transparent: true, opacity: 0.2, clearcoat: 1, envMapIntensity: 2.6, depthWrite: false }), bubM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.6, clearcoat: 1, emissive: 0xbfe0ff, emissiveIntensity: 0.7 });
  const bubbles = [], bubG = new THREE.SphereGeometry(1, 10, 8);
  const tank = (x, zz, rad, h) => {
    const g = new THREE.Group(); g.position.set(x, 0, zz); root.add(g);
    mesh(new THREE.CylinderGeometry(rad + 0.05, rad + 0.07, 0.12, 64), steel, { y: 0.06, parent: g }); mesh(new THREE.CylinderGeometry(rad + 0.03, rad + 0.03, 0.03, 64), lamp, { y: 0.135, cast: false, parent: g });
    const b = mesh(new THREE.CylinderGeometry(rad - 0.06, rad - 0.06, h - 0.34, 48, 1), liqM, { y: 0.15 + (h - 0.34) / 2, parent: g }); b.renderOrder = 2;
    const o = mesh(new THREE.CylinderGeometry(rad, rad, h - 0.24, 64, 1, true), glassM, { y: 0.14 + (h - 0.24) / 2, cast: false, receive: false, parent: g }); o.renderOrder = 5;
    mesh(new THREE.CylinderGeometry(rad + 0.05, rad + 0.05, 0.1, 64), steel, { y: h - 0.07, parent: g }); mesh(new THREE.CylinderGeometry(rad + 0.01, rad + 0.01, 0.03, 64), std(0xffffff, { roughness: 0.2 }), { y: h - 0.012, parent: g });
    const n = k.lite ? 16 : 30, inst = new THREE.InstancedMesh(bubG, bubM, n); inst.userData.keep = true; inst.renderOrder = 3; g.add(inst);
    bubbles.push([inst, Array.from({ length: n }, () => { const a = r() * 6.28, q = (rad - 0.05) * (0.9 + r() * 0.12); return [Math.cos(a) * q, Math.sin(a) * q, r(), 0.05 + r() * 0.09, 0.008 + r() * r() * 0.03]; }), h - 0.36]);
    k.softShadow(root, x, zz, rad * 3.4, rad * 3.4, 0.4, { color: 0x04145c }); const pool = k.softShadow(root, x, zz, rad * 5, rad * 5, 0.4, { color: 0x5aa0ff, y: 0.01 }); pool.renderOrder = 2; k.block(x, zz, rad + 0.05, h + 0.9);
  };
  const M = new THREE.Matrix4(); k.tick((t) => bubbles.forEach(([o, L, h]) => { L.forEach(([x, zz, p, v, s], i) => { const y = (p + t * v) % 1; M.makeScale(s, s, s).setPosition(x + Math.sin(t * 2 + i) * 0.006, 0.17 + y * h, zz); o.setMatrixAt(i, M); }); o.instanceMatrix.needsUpdate = true; }));
  const cz = -1.5;
  if (narrow) { // phones: the three heroes stand close together, so the host fits beside them
    tank(-0.35, cz - 0.7, 0.5, 1.05); tank(-1.3, cz + 0.2, 0.52, 0.72); tank(0.55, cz + 0.25, 0.42, 0.72);
    k.hero(0, { x: -0.35, y: 1.05, z: cz - 0.7, h: 1.2, mw: 0.72 }, [0, -0.42, 0.66], { away: 2.4, w: 0.5 }); k.hero(1, { x: -1.3, y: 0.72, z: cz + 0.2, h: 0.9, mw: 0.84 }, [0, -0.42, 0.68], { away: 1.6, w: 0.52 }); k.hero(2, { x: 0.55, y: 0.72, z: cz + 0.25, h: 1.15, mw: 0.5 }, [0, -0.42, 0.58], { away: 1.6, w: 0.5 });
    k.host = { x: 1.5, z: cz + 1.0, look: null };
  } else {
    const sx = 2.05; tank(0, cz - 0.4, 0.72, 1.0); tank(-sx, cz + 0.3, 0.66, 0.78); tank(sx, cz + 0.3, 0.56, 0.78);
    k.hero(0, { x: -0.12, y: 1.0, z: cz - 0.4, h: 1.3, mw: 0.95 }, [0.62, 0, 0.28], { away: 2.3, sparks: 11 }); k.hero(1, { x: -sx - 0.02, y: 0.78, z: cz + 0.3, ry: 0.12, h: 0.95, mw: 0.95 }, [0.3, -0.36, 0.82], { away: 1.9, sparks: 11 }); k.hero(2, { x: sx, y: 0.78, z: cz + 0.3, ry: -0.12, h: 1.35, mw: 0.6 }, [-0.36, 0, 0.34], { away: 1.9, sparks: 11 });
    k.host = { x: 3.05, z: 0.55 };
    const st = new THREE.Group(); st.position.set(3.85, 0, 0.1); st.rotation.y = -0.5; root.add(st); // ring light with a phone
    cyl(0.02, 0.02, 1.5, steel, { y: 0.75, parent: st }, 8); cyl(0.2, 0.24, 0.04, steel, { y: 0.02, parent: st }, 24); mesh(new THREE.TorusGeometry(0.27, 0.035, 12, 48), lamp, { y: 1.76, cast: false, parent: st }); box(0.17, 0.32, 0.02, mat(0x111111, { roughness: 0.3 }), { y: 1.76, parent: st });
  }
  k.host.look = { shirt: 0x2f63ff, pants: 0xffffff, skirt: 0xffffff, shoes: 0xffffff, hair: 0x2b1d16, skin: 0xffd9bf, clip: 0x2f63ff, eyes: '#3b5fd6' };

  // ----- hanging molecule -----
  const mol = new THREE.Group(); mol.position.set(0, H - 0.78, cz + 0.2); root.add(mol); const atom = new THREE.MeshPhysicalMaterial({ color: 0x2a6bff, roughness: 0.04, clearcoat: 1, envMapIntensity: 2.2, emissive: 0x1c49f0, emissiveIntensity: 0.35, transparent: true, opacity: 0.9 });
  const P = [[0, 0, 0], [0.42, 0.18, 0.1], [-0.42, 0.14, -0.1], [0.8, -0.06, -0.12], [-0.8, -0.04, 0.12], [1.15, 0.2, 0.08], [-1.15, 0.22, -0.05], [0.22, -0.26, 0.3], [-0.26, -0.22, -0.32], [0.62, 0.3, -0.42], [-0.62, 0.3, 0.42], [1.45, -0.06, -0.1], [-1.45, -0.04, 0.08]].map((v) => new THREE.Vector3(...v)), J = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [0, 7], [0, 8], [1, 9], [2, 10], [5, 11], [6, 12], [3, 7], [4, 8]];
  P.forEach((p, i) => ball(0.1 + (i % 3) * 0.035, atom, { x: p.x, y: p.y, z: p.z, cast: false, parent: mol }, 24));
  J.forEach(([a, b]) => { const d = P[b].clone().sub(P[a]), o = mesh(new THREE.CylinderGeometry(0.018, 0.018, d.length(), 10), steel, { cast: false, parent: mol }); o.position.copy(P[a]).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); });
  for (const x of [-0.8, 0.8]) cyl(0.006, 0.006, 0.8, steel, { x, y: 0.36, cast: false, parent: mol }, 6);
  k.tick((t) => { mol.rotation.y = Math.sin(t * 0.25) * 0.35; mol.position.y = H - 0.78 + Math.sin(t * 0.6) * 0.02; });
  k.sparkleAt({ x: 0, y: H - 1.1, z: cz + 0.5, w: 2.6, h: 0.6, n: 9, size: 1.2 });

  // ----- light -----
  const o = { color: 0xf2f8ff, beam: 0.06, angle: 0.24, body: 0xdfe8f2 };
  k.spot([0, H - 0.25, cz + 1.7], [0, 1.6, cz - 0.4], { ...o, power: 34 }); if (!narrow) { k.spot([-2.4, H - 0.25, cz + 1.8], [-2.05, 1.2, cz + 0.3], { ...o, power: 34 }); k.spot([2.4, H - 0.25, cz + 1.8], [2.05, 1.3, cz + 0.3], { ...o, power: 34 }); }
}
