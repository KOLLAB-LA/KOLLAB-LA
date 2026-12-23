// De:MAF: a sunny yellow boutique. Fluted lacquer walls, three lit arches, checkerboard marble,
// a brass-trimmed round display and a chandelier of glass bubbles.
import * as THREE from 'three';
import { mesh, box, cyl, ball } from '../../common.js';
import { textCanvas } from '../../seongsu/util.js';

export const look = { W: 9.2, D: 10.6, H: 5.1, door: 0xffc21f, sky: 0xfff3cf, hemi: 0.75, hemiTop: 0xfff8e6, hemiLow: 0xffe08a, sun: 1.25, env: 0.42, exposure: 0.95, mirror: { k: 0.3, blur: 1.6 }, shade: 0.26, shadeColor: 0x8a5a00, spark: 0xffe9a0 };

const YEL = 0xffd04a;
// Vertical flutes: colour with soft light at the top, plus bumps for the light to catch.
function fluted(k, len) {
  const n = Math.round(len / 1.6), map = textCanvas(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff1b4'); gr.addColorStop(0.2, '#ffdf73'); gr.addColorStop(0.75, '#ffd257'); gr.addColorStop(1, '#f3bd38'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { const x = i * 32, s = g.createLinearGradient(x, 0, x + 32, 0); s.addColorStop(0, 'rgba(150,90,0,.42)'); s.addColorStop(0.18, 'rgba(180,115,0,.12)'); s.addColorStop(0.42, 'rgba(255,255,255,.3)'); s.addColorStop(0.62, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(150,90,0,.34)'); g.fillStyle = s; g.fillRect(x, 0, 32, h); }
  });
  map.wrapS = THREE.RepeatWrapping; map.repeat.set(n, 1);
  const nor = textCanvas(256, 4, (g) => { for (let x = 0; x < 256; x++) { const a = ((x % 32) / 31 - 0.5) * 2.1, nx = Math.sin(a) * 0.85, nz = Math.sqrt(1 - nx * nx); g.fillStyle = `rgb(${(nx * 0.5 + 0.5) * 255 | 0},128,${(nz * 0.5 + 0.5) * 255 | 0})`; g.fillRect(x, 0, 1, 4); } });
  nor.colorSpace = THREE.NoColorSpace; nor.wrapS = nor.wrapT = THREE.RepeatWrapping; nor.repeat.set(n, 1);
  return new THREE.MeshPhysicalMaterial({ map, normalMap: nor, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.2, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.16 });
}

export function materials(k) {
  const { W, D, std, tex } = k;
  return {
    floor: new THREE.MeshPhysicalMaterial({ map: tex('shop_check', W / 2.8, D / 2.8), roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.08 }),
    back: fluted(k, W), left: fluted(k, D), right: fluted(k, D), front: std(YEL, { roughness: 0.6 }), ceil: std(0xffe9a6, { roughness: 0.9, emissive: 0xffe49a, emissiveIntensity: 0.35 }),
  };
}

export function build(k) {
  const { W, D, H, root, std, glow, label, B, narrow } = k;
  const lacquer = new THREE.MeshPhysicalMaterial({ color: YEL, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }), brass = std(0xd9a441, { metalness: 0.95, roughness: 0.24 }), led = glow(0xfff0c4, 1.6), cream = std(0xfff3cf, { roughness: 0.5 });

  // mouldings and light under the ceiling
  for (const [w, x, z, ry] of [[W, 0, -D / 2, 0], [D, -W / 2, 0, Math.PI / 2], [D, W / 2, 0, Math.PI / 2]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = x > 0 ? -ry : ry; root.add(g);
    box(w, 0.16, 0.28, cream, { y: H - 0.08, z: 0.14, cast: false, parent: g }); box(w, 0.1, 0.18, cream, { y: H - 0.21, z: 0.09, cast: false, parent: g }); box(w, 0.03, 0.04, led, { y: H - 0.28, z: 0.13, cast: false, parent: g });
    box(w, 0.2, 0.05, brass, { y: 0.1, z: 0.025, cast: false, parent: g });
  }

  // ----- back wall: Regina's portrait in the middle arch, stocked arches left and right -----
  const back = k.wall('back');
  const archShape = (w, h) => { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.closePath(); return s; };
  const arch = (x, w, h, d) => {
    const g = new THREE.Group(); g.position.x = x; back.add(g);
    const lit = textCanvas(256, 256, (c) => { const r = c.createRadialGradient(128, 150, 40, 128, 150, 210); r.addColorStop(0, '#ffe07a'); r.addColorStop(0.6, '#ffeaa8'); r.addColorStop(1, '#fffbea'); c.fillStyle = r; c.fillRect(0, 0, 256, 256); });
    lit.repeat.set(1 / w, 1 / h); lit.offset.set(0.5, 0);
    mesh(new THREE.ShapeGeometry(archShape(w, h), 40), std(0xffffff, { map: lit, emissive: 0xffffff, emissiveMap: lit, emissiveIntensity: 0.5, roughness: 0.6 }), { z: 0.02, cast: false, parent: g });
    const ring = archShape(w + 0.2, h + 0.1); ring.holes.push(archShape(w, h)); mesh(new THREE.ExtrudeGeometry(ring, { depth: d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 40 }), lacquer, { parent: g });
    const line = archShape(w - 0.02, h - 0.01); line.holes.push(archShape(w - 0.09, h - 0.045)); mesh(new THREE.ExtrudeGeometry(line, { depth: 0.03, bevelEnabled: false, curveSegments: 40 }), led, { z: 0.03, cast: false, parent: g });
    return g;
  };
  const mid = arch(0, 3.0, 4.35, 0.3), tl = new THREE.TextureLoader();
  const logo = tl.load('/brands/demaf-logo.png'); logo.colorSpace = THREE.SRGBColorSpace; logo.anisotropy = 8;
  mesh(new THREE.PlaneGeometry(1.42, 0.293), new THREE.MeshBasicMaterial({ map: logo, transparent: true }), { y: 3.98, z: 0.06, cast: false, parent: mid });
  // the official photo from the De:MAF "Our Story" page, shown as it is
  const pw = 2.3, ph = pw * 721 / 1000, py = 2.86;
  box(pw + 0.16, ph + 0.16, 0.08, brass, { y: py, z: 0.07, parent: mid }); box(pw + 0.08, ph + 0.08, 0.02, cream, { y: py, z: 0.115, cast: false, parent: mid });
  const face = tl.load('/brands/demaf-regina.jpg'); face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = 8;
  mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: face, toneMapped: false }), { y: py, z: 0.13, cast: false, parent: mid });
  const cap = label(1.7, 0.36, 300, (g, w, h) => { g.fillStyle = '#fffbea'; g.beginPath(); g.roundRect(0, 0, w, h, 14); g.fill(); g.fillStyle = B.ink; g.textAlign = 'center'; g.font = `400 54px ${k.SERIF}`; g.fillText('Regina Choi', w / 2, 50); g.font = `800 26px ${k.SANS}`; g.fillText('Founder & CEO, De:MAF', w / 2, 88); });
  cap.position.set(0, py - ph / 2 - 0.3, 0.08); mid.add(cap);
  // a low console with flowers under the portrait
  box(2.4, 0.08, 0.5, lacquer, { y: 1.0, z: 0.3, parent: mid }); box(2.2, 0.92, 0.42, lacquer, { y: 0.5, z: 0.26, parent: mid }); box(2.42, 0.025, 0.52, brass, { y: 0.955, z: 0.3, cast: false, parent: mid });
  k.blockWall('back', 1.0);
  const ax = 3.05, sh = { w: 1.5, y0: 0.95, rowH: 0.66, rows: 3, depth: 0.34, bay: 0.72, back: ['#fff8de', '#ffdc78'], shelfM: lacquer, ledM: led, baseM: lacquer, tags: true, tagW: 0.3 };
  const rest = k.list.slice(3), half = Math.ceil(rest.length / 2);
  for (const s of [-1, 1]) { arch(s * ax, 1.62, 3.9, 0.36); k.shelf(back, { ...sh, x: s * ax, z: 0.03, items: s < 0 ? rest.slice(0, half) : rest.slice(half) }); }

  // ----- left wall: the full range, stacked -----
  const left = k.wall('left');
  k.shelf(left, { x: -0.55, w: 7.2, units: 3, y0: 0.85, rowH: 0.76, rows: 4, depth: 0.46, bay: 1.1, back: ['#fff3c4', '#ffd35c'], shelfM: lacquer, ledM: led, sideM: lacquer, baseM: lacquer });
  k.blockWall('left', 0.95);

  // ----- right wall: posters -----
  const right = k.wall('right'), oak = std(0xffffff, { map: k.tex('shop_oak', 1, 1, { mirror: true }), roughness: 0.5 });
  [[0, 3, 0.755, 'First Serum', '#5b4300'], [1, 1, 0.75, 'EGF Peptide', '#7a1016'], [2, 2, 0.79, 'My Glow Oil', '#5b4300']].forEach(([i, bg, py2, title, ink], n) => k.poster(right, i, { x: 2.5 - n * 2.15, y: 2.45, w: 1.6, h: 2.4, bg: `/brands/posters/demaf-${bg === 3 ? 3 : bg}.jpg`, py: py2, size: 0.46, title, sub: 'De:MAF', ink, frame: oak, lamp: brass, titleY: 0.13 }));
  // a bench to rest on, under the posters
  const cushion = std(0xffc83a, { roughness: 0.95 });
  for (const [z, len] of [[-0.35, 3.2]]) { const g = new THREE.Group(); g.position.set(W / 2 - 0.55, 0, z); root.add(g); const c = mesh(new THREE.CapsuleGeometry(0.24, len, 8, 24), cushion, { y: 0.4, rx: Math.PI / 2, parent: g }); c.scale.set(1.25, 1, 0.75); box(0.44, 0.2, len + 0.1, brass, { y: 0.14, parent: g }); k.softShadow(root, W / 2 - 0.55, z, 1.3, len + 1.2, 0.4); k.nav.rect(W / 2 - 1.15, z - len / 2 - 0.5, W / 2, z + len / 2 + 0.5, 1); }

  // ----- the round display in the middle -----
  const cz = -1.35, R = narrow ? 1.2 : 1.45, drum = (r, y, h, m = lacquer) => { const e = 0.05; mesh(new THREE.LatheGeometry([[0.001, 0], [r - e, 0], [r, e], [r, h - e], [r - e * 0.3, h - e * 0.3], [r - e, h], [0.001, h]].map(([a, b]) => new THREE.Vector2(a, b)), 72), m, { y, z: cz, parent: root }); };
  drum(R * 0.93, 0, 0.12, brass); drum(R, 0.1, 0.62); mesh(new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.05, 72, 1, true), brass, { y: 0.62, z: cz, cast: false, parent: root });
  mesh(new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.03, 72, 1, true), brass, { y: 0.2, z: cz, cast: false, parent: root });
  mesh(new THREE.CylinderGeometry(R * 0.5, R * 0.5, 0.05, 64), brass, { y: 0.745, z: cz - R * 0.42, parent: root }); mesh(new THREE.CylinderGeometry(R * 0.47, R * 0.47, 0.16, 64), lacquer, { y: 0.84, z: cz - R * 0.42, parent: root }); mesh(new THREE.CylinderGeometry(R * 0.49, R * 0.49, 0.03, 64), brass, { y: 0.925, z: cz - R * 0.42, parent: root });
  k.softShadow(root, 0, cz, R * 3, R * 3, 0.5, { color: 0x4a2f00 }); k.block(0, cz, R, 1.6);
  const hx = R * 0.6;
  k.hero(0, { x: 0, y: 0.94, z: cz - R * 0.42, h: 0.98, mw: 0.6 }, narrow ? [0.04, -0.21, 0.66] : [0.44, 0, 0.12], { away: R + 1.3, w: narrow ? 0.44 : 0.56 });
  k.hero(1, { x: -hx - 0.05, y: 0.72, z: cz + R * 0.3, ry: 0.1, h: 0.86, mw: 0.5 }, [0.32, 0, 0.3], { away: R + 0.5 });
  k.hero(2, { x: hx - 0.2, y: 0.72, z: cz + R * 0.3, ry: -0.1, h: 0.86, mw: 0.5 }, [0.38, 0, 0.3], { away: R + 0.5 });

  // ----- light: track spots and a chandelier of glass bubbles -----
  for (const s of [-1, 1]) box(0.05, 0.05, D * 0.72, std(0xffffff, { roughness: 0.4 }), { x: s * 1.9, y: H - 0.03, z: -0.6, cast: false, parent: root });
  const o = { color: 0xffe2a6, beam: 0.1, angle: 0.24, body: 0xffffff };
  k.spot([0, H - 0.22, cz + 1.6], [0, 1.4, cz - 0.4], { ...o, power: 46, beam: 0.07 });
  k.spot([-1.9, H - 0.18, cz + 1.2], [-hx, 1.0, cz + 0.4], { ...o, power: 46 }); k.spot([1.9, H - 0.18, cz + 1.2], [hx, 1.0, cz + 0.4], { ...o, power: 46 });
  for (const z of [-3.2, 1.2]) for (const s of [-1, 1]) k.spot([s * 1.9, H - 0.18, z], [s * W / 2, 2.2, z - 0.2], { ...o, real: false, beam: 0.05, angle: 0.3 });
  const ch = new THREE.Group(); ch.position.set(0, H - 0.72, cz + 0.2); root.add(ch); cyl(0.018, 0.018, 0.7, brass, { y: 0.38, cast: false, parent: ch }, 8); cyl(0.16, 0.16, 0.04, brass, { y: 0.7, cast: false, parent: ch }, 32); ball(0.08, brass, { cast: false, parent: ch });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xfffaf0, roughness: 0.02, transparent: true, opacity: 0.2, clearcoat: 1, envMapIntensity: 2.4, depthWrite: false }), bulb = glow(0xffedc0, 2.4);
  for (let i = 0; i < 18; i++) { const y = 1 - (i + 0.5) / 18 * 2, a = i * 2.4, q = Math.sqrt(1 - y * y), R2 = 0.42, x = Math.cos(a) * q * R2 * 1.25, zz = Math.sin(a) * q * R2 * 1.25, yy = y * R2 * 0.7, s = 0.12 + (i % 3) * 0.035; const g1 = ball(s, glass, { x, y: yy, z: zz, cast: false, receive: false, parent: ch }, 24); g1.renderOrder = 5; ball(0.032, bulb, { x, y: yy, z: zz, cast: false, parent: ch }, 10); }
  const pl = new THREE.PointLight(0xffe3a0, 6, 7, 1.6); pl.position.copy(ch.position); root.add(pl);
  for (const s of [-1, 1]) k.sparkleAt({ x: s * 0.1, y: H - 1.0, z: cz + 0.7, w: 1.0, h: 0.6, n: 6, size: 1.3 });
}
