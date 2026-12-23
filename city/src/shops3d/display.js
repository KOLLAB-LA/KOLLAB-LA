// Display pieces shared by the brand rooms: spotlights with a visible beam, twinkles on the products,
// backlit wall shelves stacked with real products, framed posters and soft shadows where things touch the floor.
import * as THREE from 'three';
import { textCanvas } from '../seongsu/util.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { productStock, cutout, priceTag } from './products.js';

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
export const glow = (color, k = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.5 });
// A picture from public/tex, repeated rx by ry times. `mirror` hides the seams of textures without joints.
const loader = new THREE.TextureLoader();
export function tex(name, rx = 1, ry = 1, { mirror = false, rot = 0 } = {}) {
  const t = loader.load(`/tex/${name}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.repeat.set(rx, ry); t.rotation = rot;
  return t;
}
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

// Soft shade where the walls meet the floor and each other, so the room has depth.
export function edgeShade(parent, W, D, H, k = 0.3, color = 0x000000) {
  if (!k) return;
  const t = once('edge', () => textCanvas(4, 128, (g) => { const r = g.createLinearGradient(0, 128, 0, 0); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 4, 128); }));
  const m = new THREE.MeshBasicMaterial({ map: t, color, transparent: true, opacity: k, depthWrite: false, toneMapped: false });
  const strip = (w, h, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.rotation.order = 'YXZ'; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.renderOrder = 1; parent.add(o); };
  const e = 0.012, d = 1.1, hp = Math.PI / 2;
  strip(W, d, 0, e, -D / 2 + d / 2, -hp, Math.PI, 0); strip(D, d, -W / 2 + d / 2, e, 0, -hp, -hp, 0); strip(D, d, W / 2 - d / 2, e, 0, -hp, hp, 0);
  strip(W, 0.7, 0, 0.35, -D / 2 + e, 0, 0, 0); strip(D, 0.7, -W / 2 + e, 0.35, 0, 0, hp, 0); strip(D, 0.7, W / 2 - e, 0.35, 0, 0, -hp, 0);
  for (const s of [-1, 1]) { strip(H, 0.9, s * (W / 2 - 0.45), H / 2, -D / 2 + e, 0, 0, s * hp); strip(H, 0.9, s * (W / 2 - e), H / 2, -D / 2 + 0.45, 0, -s * hp, -s * hp); }
}

// Polished floor: a soft, blurred reflection of the room laid over the floor.
export function mirrorFloor(parent, W, D, { k = 0.35, blur = 1, color = 0xffffff, size = 768 } = {}) {
  const r = new Reflector(new THREE.PlaneGeometry(W, D), {
    textureWidth: size, textureHeight: size, clipBias: 0.002,
    shader: {
      name: 'SoftFloor', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, k: { value: k }, blur: { value: blur / 260 } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main(){ vUv = textureMatrix * vec4(position, 1.); vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse; uniform float k, blur; varying vec4 vUv; varying vec3 vW;
        void main(){ vec2 u = vUv.xy / vUv.w; vec3 c = vec3(0.); float n = 0.;
          for (int i = 0; i < 16; i++) { float a = float(i) * 2.4, q = sqrt((float(i) + .5) / 16.); float w = 1. - q * .5; c += min(texture2D(tDiffuse, u + vec2(cos(a), sin(a) * 1.8) * q * blur).rgb, vec3(1.6)) * w; n += w; }
          vec3 v = normalize(cameraPosition - vW); float f = mix(.45, 1., pow(1. - max(v.y, 0.), 2.5));
          gl_FragColor = vec4(c / n * color, k * f);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  });
  r.material.uniforms.color.value = new THREE.Color(color); r.material.transparent = true; r.material.depthWrite = false; r.material.polygonOffset = true; r.material.polygonOffsetFactor = -2; r.material.polygonOffsetUnits = -8; // never fight with the floor below
  r.rotation.x = -Math.PI / 2; r.position.y = 0.004; r.userData.keep = true; parent.add(r);
  return r;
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

// Small price strip on a shelf edge.
const chips = new Map();
function chip(price, ink) {
  const k = price + ink;
  if (!chips.has(k)) { const t = textCanvas(160, 56, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, 160, 56, 8); g.fill(); g.fillStyle = ink; g.font = '900 36px NanumSquare, Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(price, 80, 30, 148); }); t.anisotropy = 8; chips.set(k, new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); }
  return chips.get(k);
}
// Light on the back of a lit shelf: bright right under each lamp, fading down.
function shelfLight(rows, top, low) {
  return textCanvas(8, 256, (g, w, h) => { const s = h / rows; for (let i = 0; i < rows; i++) { const r = g.createLinearGradient(0, i * s, 0, (i + 1) * s); r.addColorStop(0, '#ffffff'); r.addColorStop(0.18, top); r.addColorStop(1, low); g.fillStyle = r; g.fillRect(0, i * s, w, s); } });
}
// A wall shelf filled with real products, facing +z with its back at z = 0.
// Each product gets its own bay on a row; copies stand side by side and two deep, like a shop that is well stocked.
// back = [light, low] colours of the lit back panel; units = how many cabinets stand side by side.
export function stockShelf(parent, items, { w = 3, y0 = 0.8, rowH = 0.74, rows = 4, depth = 0.42, fill = 0.72, units = 1, bay = 0.95, back = ['#fff6d8', '#f0d070'], backGlow = 0.75, shelfM, ledM, sideM, baseM, thick = 0.04, offset = 0, gap = 0.035, tags = true, tagW = 0.36, deep = 2 }, B = {}) {
  const g = new THREE.Group(); parent.add(g);
  const top = y0 + rows * rowH, stock = items.map((it) => ({ item: it, ...(productStock(it) || {}) })).filter((s) => s.geo);
  const lt = shelfLight(rows, ...back), backM = std(0xffffff, { map: lt, emissiveMap: lt, emissive: 0xffffff, emissiveIntensity: backGlow, roughness: 0.6 });
  const b = new THREE.Mesh(new THREE.PlaneGeometry(w, rows * rowH), backM); b.position.set(0, (y0 + top) / 2, 0.012); g.add(b);
  const bar = (bw, bh, bd, m, x, y, z, cast = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  if (sideM) { for (let i = 0; i <= units; i++) bar(0.05, top + 0.04, depth + 0.02, sideM, -w / 2 + w * i / units, (top + 0.04) / 2, depth / 2 + 0.01); bar(w + 0.05, 0.09, depth + 0.04, sideM, 0, top + 0.04, depth / 2 + 0.02); }
  if (baseM) { // closed cupboards under the shelves
    bar(w, y0 - 0.1, depth, baseM, 0, 0.1 + (y0 - 0.1) / 2, depth / 2); bar(w, 0.1, depth - 0.06, std(0x000000, { opacity: 0.55, transparent: true }), 0, 0.05, depth / 2 - 0.03, false);
    const n = Math.round(w / 0.6), line = std(0x000000, { transparent: true, opacity: 0.22 }); for (let i = 1; i < n; i++) bar(0.012, y0 - 0.18, 0.004, line, -w / 2 + w * i / n, 0.06 + y0 / 2, depth + 0.001, false);
  }
  const places = new Map(), bays = [], uw = w / units, per = Math.max(1, Math.min(stock.length, Math.round(uw / bay))), bw = (uw - 0.05) / per, tagged = new Set();
  for (let k = 0; k < rows; k++) {
    const y = y0 + k * rowH; bar(w, thick, depth, shelfM, 0, y - thick / 2, depth / 2);
    if (ledM) bar(w - 0.06, 0.016, 0.022, ledM, 0, y + rowH - thick - 0.009, depth - 0.05, false).receiveShadow = false;
    if (!stock.length) continue;
    const h = (rowH - thick) * fill;
    for (let u = 0; u < units; u++) for (let q = 0; q < per; q++) {
      const s = stock[(u * per + q + k * (per * units % stock.length === 0 ? per + 1 : per * units) + offset) % stock.length], hh = Math.min(h, 0.4 / s.a), pw = hh * s.a + gap, n = Math.max(1, Math.floor((bw - 0.04) / pw)), cx = -w / 2 + u * uw + 0.025 + bw * (q + 0.5);
      if (!places.has(s.key)) places.set(s.key, { s, at: [] });
      for (let d = 0; d < deep; d++) for (let j = 0; j < n; j++) places.get(s.key).at.push([cx + (j - (n - 1) / 2) * pw, y, depth * (deep > 1 ? (d ? 0.3 : 0.68) : 0.55), hh, ((j * 7 + d * 3 + k) % 5 - 2) * 0.03]);
      bays.push({ item: s.item, x: cx, y, z: depth, w: bw, h: rowH - thick, row: k });
    }
  }
  if (tags) {
    // one full price card per product, on the row closest to eye level; other bays get a price strip
    for (const c of [...bays].sort((a, b2) => Math.abs(a.y - 1.45) - Math.abs(b2.y - 1.45))) {
      const full = !tagged.has(c.item); tagged.add(c.item);
      if (full) { const t = priceTag(c.item, { ink: B.ink, accent: B.accent, w: tagW }); t.position.set(c.x, c.y - tagW * 0.5625 + 0.015, depth + 0.035); t.rotation.x = -0.08; g.add(t); }
      else { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.0595), chip((c.item.from ? '' : '') + '$' + Number(c.item.price).toFixed(2), B.ink || '#111')); o.position.set(c.x, c.y - 0.02, depth + 0.012); g.add(o); }
    }
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  for (const { s, at } of places.values()) {
    const inst = new THREE.InstancedMesh(s.geo, s.mat, at.length); inst.userData.keep = true;
    at.forEach(([x, y, z, h, ry], i) => { m.compose(p.set(x, y, z), q.setFromEuler(e.set(0, ry, 0)), sc.setScalar(h)); inst.setMatrixAt(i, m); });
    g.add(inst);
  }
  // soft dark line where the products stand
  const sm = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false });
  for (let k = 0; k < rows; k++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, depth * 0.8), sm); o.rotation.x = -Math.PI / 2; o.position.set(0, y0 + k * rowH + 0.002, depth * 0.45); g.add(o); }
  return { group: g, bays, top };
}

// A framed poster: a backdrop picture (or colours), the real product photo of `product` (a store item) on top, and a few words.
export function poster(parent, { w = 1.2, h = 1.7, bg, colors = ['#ffffff', '#dddddd'], product, title, sub, ink = '#0A0A0A', frame, glow = 0.55, size = 0.62, px = 420, py = 0.93, titleY = 0.12, font, lamp }) {
  const W = Math.round(w * px), H = Math.round(h * px), c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const pics = {}, draw = () => {
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, colors[0]); gr.addColorStop(1, colors[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (pics.bg) { const i = pics.bg, k = Math.max(W / i.width, H / i.height); g.drawImage(i, (W - i.width * k) / 2, (H - i.height * k) / 2, i.width * k, i.height * k); }
    if (pics.product) {
      const i = pics.product, k = Math.min(H * size / i.height, W * 0.8 / i.width), iw = i.width * k, ih = i.height * k, x = (W - iw) / 2, y = H * py - ih; // py = where the product stands, from the top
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
  if (lamp) { const y = h / 2 + 0.2; const a = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, Math.min(0.6, w * 0.5), 16), lamp); a.rotation.z = Math.PI / 2; a.position.set(0, y + 0.05, 0.24); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8), lamp); arm.rotation.x = Math.PI / 2; arm.position.set(0, y + 0.05, 0.12); g.add(a, arm); const wash = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, h * 0.7), new THREE.MeshBasicMaterial({ map: softDot(), color: 0xfff0cc, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false })); wash.position.set(0, h / 2 - 0.05, 0.075); wash.renderOrder = 2; g.add(wash); }
  if (frame) { const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06), frame); f.position.z = 0.03; f.castShadow = true; g.add(f); }
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, { map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: glow, roughness: 0.35 })); face.position.z = frame ? 0.063 : 0.01; g.add(face);
  return g;
}
