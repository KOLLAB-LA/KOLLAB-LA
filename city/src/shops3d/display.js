// Display pieces shared by the brand rooms: spotlights with a visible beam, twinkles on the products,
// backlit wall shelves stacked with real products, framed posters and soft shadows where things touch the floor.
import * as THREE from 'three';
import { textCanvas } from '../seongsu/util.js';
import { productStock, cutout } from './products.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const cache = new Map();
const once = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };
// white in the middle, clear at the edge
const softDot = () => once('dot', () => textCanvas(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));

// Dark, soft patch under or behind an object.
export function softShadow(parent, x, z, w, d, k = 0.3, o = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: softDot(), color: o.color || 0x000000, transparent: true, opacity: k, depthWrite: false, toneMapped: false }));
  m.position.set(x, o.y ?? 0.008, z); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; parent.add(m);
  return m;
}

// A ceiling spot aimed at a product: lamp head, real light and a faint beam.
export function spot(parent, from, to, { color = 0xfff3dc, power = 60, angle = 0.3, beam = 0.16, body = 0xffffff, real = true } = {}) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), dir = b.clone().sub(a), len = dir.length(); dir.normalize();
  const g = new THREE.Group(); g.position.copy(a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); parent.add(g);
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.26, 24, 1, false), std(body, { roughness: 0.35, metalness: 0.2 })); shell.position.y = 0.05; g.add(shell);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); lens.rotation.x = Math.PI / 2; lens.position.y = -0.082; g.add(lens);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.setScalar(0.5); halo.position.y = -0.1; g.add(halo);
  if (beam) {
    const R = Math.tan(angle) * len * 0.8, geo = new THREE.CylinderGeometry(0.07, R, len, 40, 1, true); geo.translate(0, -len / 2, 0);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
      uniforms: { c: { value: new THREE.Color(color) }, k: { value: beam } },
      vertexShader: 'varying float h; varying vec3 n, v; void main(){ h = uv.y; n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform vec3 c; uniform float k; varying float h; varying vec3 n, v; void main(){ float e = pow(abs(dot(normalize(n), normalize(v))), 2.2); gl_FragColor = vec4(c, k * e * h * h); }',
    });
    const cone = new THREE.Mesh(geo, m); cone.renderOrder = 4; g.add(cone);
  }
  if (real) { const l = new THREE.SpotLight(color, power, len + 3, angle, 0.7, 1.6); l.position.copy(a); l.target.position.copy(b); parent.add(l, l.target); }
  return g;
}

// Little four-pointed twinkles. `spots` = [{ x, y, z, w, h }] boxes to sparkle around.
export function twinkles(parent, spots, { color = 0xffffff, per = 7, size = 1 } = {}) {
  const pos = [], ph = [], sz = []; let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const b of spots) for (let i = 0; i < (b.n || per); i++) {
    const a = (i + r()) / (b.n || per) * Math.PI * 2, edge = 0.75 + r() * 0.45;
    pos.push(b.x + Math.cos(a) * b.w * 0.5 * edge, b.y + b.h * 0.5 + Math.sin(a) * b.h * 0.5 * edge, b.z + (b.d ?? 0.12) + r() * 0.1); ph.push(r()); sz.push((0.5 + r() * 0.8) * (b.size || 1));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1)); geo.setAttribute('sz', new THREE.Float32BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { t: { value: 0 }, k: { value: 190 * size }, c: { value: new THREE.Color(color) } },
    vertexShader: 'attribute float ph, sz; uniform float t, k; varying float a; void main(){ float q = fract(t * (.22 + ph * .16) + ph * 7.); a = pow(max(0., sin(q * 3.14159)), 6.); vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = k * sz * (.35 + a * .65) / -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 c; varying float a; void main(){ vec2 p = abs(gl_PointCoord - .5) * 2.; float star = max(0., 1. - pow(p.x, .42) - pow(p.y, .42) + .22) * 2.2; float d = length(p), glow = exp(-d * d * 9.) * .55; float v = clamp(star + glow, 0., 1.) * a * smoothstep(1., .8, max(p.x, p.y)); if (v < .01) discard; gl_FragColor = vec4(mix(c, vec3(1.), clamp(star + glow * .8, 0., 1.)), v); }',
  });
  const pts = new THREE.Points(geo, m); pts.renderOrder = 6; pts.frustumCulled = false; parent.add(pts);
  return { set(t) { m.uniforms.t.value = t; }, points: pts };
}

// A wall shelf filled with real products, facing +z with its back at z = 0.
// Each item gets its own bay on a row; copies stand side by side and two deep, like a shop that is well stocked.
export function stockShelf(parent, items, { w = 3, y0 = 0.5, rowH = 0.62, rows = 4, depth = 0.42, fill = 0.7, shelfM, backM, ledM, sideM, thick = 0.035, offset = 0, gap = 0.03 }) {
  const g = new THREE.Group(); parent.add(g);
  const top = y0 + rows * rowH, stock = items.map((it, i) => ({ i, ...(productStock(it) || {}) })).filter((s) => s.geo);
  if (backM) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, rows * rowH), backM); b.position.set(0, (y0 + top) / 2, 0.012); g.add(b); }
  const bar = (bw, bh, bd, m, x, y, z, cast = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  if (sideM) { for (const s of [-1, 1]) bar(0.05, rows * rowH + 0.05, depth, sideM, s * (w / 2 + 0.025), (y0 + top) / 2, depth / 2); bar(w + 0.1, 0.05, depth, sideM, 0, top + 0.02, depth / 2); }
  const places = new Map(), bays = [];
  for (let k = 0; k < rows; k++) {
    const y = y0 + k * rowH; bar(w, thick, depth, shelfM, 0, y - thick / 2, depth / 2);
    if (ledM) { const l = bar(w - 0.06, 0.014, 0.02, ledM, 0, y + rowH - thick - 0.008, depth - 0.05, false); l.receiveShadow = false; }
    if (!stock.length) continue;
    const h = (rowH - thick) * fill, bay = w / Math.max(1, Math.min(stock.length, Math.round(w / 0.95)));
    for (let b = 0; b * bay < w - 0.01; b++) {
      const s = stock[(b + k * 2 + offset) % stock.length], hh = Math.min(h, 0.42 / s.a), pw = hh * s.a + gap, n = Math.max(1, Math.floor((bay - 0.08) / pw)), cx = -w / 2 + bay * (b + 0.5);
      if (!places.has(s.key)) places.set(s.key, { s, at: [] });
      for (let d = 0; d < 2; d++) for (let j = 0; j < n; j++) places.get(s.key).at.push([cx + (j - (n - 1) / 2) * pw, y, depth * (d ? 0.34 : 0.7), hh, ((j * 7 + d * 3 + k) % 5 - 2) * 0.03]);
      bays.push({ i: s.i, x: cx, y, z: depth, w: bay, h: rowH - thick, ph: hh });
    }
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  for (const { s, at } of places.values()) {
    const inst = new THREE.InstancedMesh(s.geo, s.mat, at.length); inst.userData.keep = true;
    at.forEach(([x, y, z, h, ry], i) => { m.compose(p.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), sc.setScalar(h)); inst.setMatrixAt(i, m); });
    inst.castShadow = false; g.add(inst);
  }
  return { group: g, bays, top };
}

// A framed poster: a backdrop picture (or colours), the real product photo of `product` (a store item) on top, and a few words.
export function poster(parent, { w = 1.2, h = 1.7, bg, colors = ['#ffffff', '#dddddd'], product, title, sub, ink = '#0A0A0A', frame, glow = 0.55, size = 0.62, px = 420, py = 0.93, titleY = 0.12, font }) {
  const W = Math.round(w * px), H = Math.round(h * px), c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const pics = {}, draw = () => {
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, colors[0]); gr.addColorStop(1, colors[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (pics.bg) { const i = pics.bg, k = Math.max(W / i.width, H / i.height); g.drawImage(i, (W - i.width * k) / 2, (H - i.height * k) / 2, i.width * k, i.height * k); }
    if (pics.product) {
      const i = pics.product, k = Math.min(H * size / i.height, W * 0.8 / i.width), iw = i.width * k, ih = i.height * k, x = (W - iw) / 2, y = H * py - ih;
      g.save(); g.filter = 'blur(14px)'; g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(W / 2, y + ih - 4, iw * 0.55, ih * 0.035 + 6, 0, 0, 7); g.fill(); g.restore();
      g.drawImage(i, x, y, iw, ih);
    }
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if (title) { let s = W * 0.17; do { g.font = font ? font(s) : `400 ${s}px "Instrument Serif", Georgia, serif`; s -= 2; } while (g.measureText(title).width > W * 0.86); g.fillText(title, W / 2, H * titleY); }
    if (sub) { g.font = `800 ${W * 0.052}px NanumSquare, Nunito, sans-serif`; g.fillText(sub, W / 2, H * titleY + W * 0.09, W * 0.88); }
    t.needsUpdate = true;
  };
  draw();
  if (bg) { const i = new Image(); i.onload = () => { pics.bg = i; draw(); }; i.src = bg; }
  if (product) cutout(product, (i) => { pics.product = i; draw(); });
  const g = new THREE.Group(); parent.add(g);
  if (frame) { const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06), frame); f.position.z = 0.03; f.castShadow = true; g.add(f); }
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, { map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.35 })); face.position.z = frame ? 0.063 : 0.01; g.add(face);
  return g;
}
