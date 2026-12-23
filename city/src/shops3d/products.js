// Real product photos turned into 3D: each photo has an outline (profiles.json, one left/right edge per row),
// the outline is inflated into a rounded bottle, tube or box and the photo is laid over it.
// Products without an outline (new in the store) appear as a standing photo card, so a shop is never empty.
import * as THREE from 'three';
import { textCanvas } from '../seongsu/util.js';
import PROFILES from './profiles.json';

const loader = new THREE.TextureLoader();
loader.setCrossOrigin('anonymous');
const texCache = new Map();
function photoTex(url) {
  if (!texCache.has(url)) { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texCache.set(url, t); }
  return texCache.get(url);
}

const geoCache = new Map();
// `lite` = fewer points, for the many copies stacked on a wall shelf.
function inflate(key, lite = false) {
  const id = key + (lite ? ':lite' : '');
  if (geoCache.has(id)) return geoCache.get(id);
  let p = PROFILES[key];
  if (lite) { const keep = p.l.map((_, i) => i).filter((i) => i % 4 === 0 || i === p.l.length - 1); p = { ...p, l: keep.map((i) => p.l[i]), r: keep.map((i) => p.r[i]) }; }
  const rows = p.l.length, F = lite ? 8 : 18, B = lite ? 3 : 8, cols = F + B, pos = [], uv = [], idx = [];
  // unit height, base at y = 0, centred on the widest part
  const maxR = Math.max(...p.r.map((r, i) => (r - p.l[i]) / 2)) * p.a, e = p.k === 'square' ? 5 : 2;
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1), y = 1 - t, cx = ((p.l[i] + p.r[i]) / 2 - 0.5) * p.a, r = Math.max(0.0005, (p.r[i] - p.l[i]) / 2 * p.a);
    let d = p.k === 'tube' ? r * Math.min(1, 0.1 + t * 1.05) : p.k === 'square' ? r * 0.72 : r;
    if (p.d) d = r * p.d; // flat things: sachets, compacts, squeezed tubes
    if (p.pump && t < p.pump) d = Math.min(r, maxR * 0.42); // a pump head is long but thin
    for (let j = 0; j < cols; j++) {
      const a = j <= F ? Math.PI * (1 - j / F) : -Math.PI * (j - F) / B; // front half left to right, then the back
      const c = Math.cos(a), s = Math.sin(a), k = e === 2 ? 1 : Math.pow(Math.abs(c) ** e + Math.abs(s) ** e, -1 / e);
      const x = c * k * r;
      pos.push(cx + x, y, s * k * d);
      uv.push(0.5 + (cx + x * 0.985) / p.a, y);
    }
  }
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols; j++) {
    const a = i * cols + j, b = i * cols + (j + 1) % cols, c = a + cols, d = b + cols;
    idx.push(a, c, b, b, c, d);
  }
  // close the top and the bottom
  for (const [row, up] of [[0, true], [rows - 1, false]]) {
    const n = pos.length / 3, y = 1 - row / (rows - 1), cx = ((p.l[row] + p.r[row]) / 2 - 0.5) * p.a;
    pos.push(cx, y, 0); uv.push(0.5 + cx / p.a, up ? 0.985 : 0.015);
    for (let j = 0; j < cols; j++) { const a = row * cols + j, b = row * cols + (j + 1) % cols; up ? idx.push(n, a, b) : idx.push(n, b, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  geoCache.set(id, g);
  return g;
}

// A band of light that slides over every product now and then, like a spotlight catching glossy packaging.
export const shine = { value: 0 };
function addShine(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uShine = shine;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vShineP; varying float vShineO;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vShineP = position;
        #ifdef USE_INSTANCING
          vec4 so = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        #else
          vec4 so = modelMatrix * vec4(0., 0., 0., 1.);
        #endif
        vShineO = so.x * .19 + so.y * .11 + so.z * .07;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uShine; varying vec3 vShineP; varying float vShineO;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float sw = fract(uShine * .2 - vShineO) * 4. - .6;
        float sb = vShineP.x * .8 + vShineP.y - sw;
        totalEmissiveRadiance += vec3(1.) * (exp(-sb * sb * 260.) * .55 + exp(-(sb + .13) * (sb + .13) * 1600.) * .35);`);
  };
  return m;
}
const matCache = new Map();
function productMat(key) {
  if (!matCache.has(key)) {
    const map = photoTex(`/models/products/${key}.webp`);
    // the photo already has its own light, so part of it glows by itself and labels stay readable
    matCache.set(key, addShine(new THREE.MeshPhysicalMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.34, color: 0xd8d8d8, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.08 })));
  }
  return matCache.get(key);
}

// Shades that share one closed case (the brand's photo shows a single case for the whole lipstick line).
const SAME_CASE = [[/^newsku_1(1[5-9]|2[0-2])$/, 'muzigae-moodwear-blur-lipstick']];

// Which outline belongs to a store product. COSRX is matched by product type because its store pages are not live yet.
export function profileKey(item) {
  if (item.model && PROFILES[item.model]) return item.model;
  if (PROFILES[item.handle]) return item.handle;
  if (/blue-peptide/.test(item.handle || '')) { const m = /serum|cream|mist/.exec(item.handle); if (m) return 'cosrx-' + m[0]; }
  const same = SAME_CASE.find(([re]) => re.test(item.handle || '')); if (same) return same[1];
  return null;
}
// How wide a product is when it stands `height` tall.
export function productWidth(item, height) { const k = profileKey(item); return (k ? PROFILES[k].a : 0.8) * height; }

// Shape and photo of a product for stacking many of them (one draw call per product and shelf wall).
export function productStock(item) { const k = profileKey(item); return k ? { geo: inflate(k, true), mat: productMat(k), a: PROFILES[k].a, key: k } : null; }

// The product photo cut out along its outline, for posters.
export function cutout(item, done) {
  const k = profileKey(item); if (!k) return;
  const i = new Image();
  i.onload = () => {
    const p = PROFILES[k], c = document.createElement('canvas'), n = p.l.length; c.width = i.width; c.height = i.height;
    const g = c.getContext('2d'); g.beginPath();
    p.l.forEach((x, j) => g.lineTo((x + 0.004) * c.width, (j + 0.5) / n * c.height)); for (let j = n - 1; j >= 0; j--) g.lineTo((p.r[j] - 0.004) * c.width, (j + 0.5) / n * c.height);
    g.closePath(); g.clip(); g.drawImage(i, 0, 0); done(c);
  };
  i.src = `/models/products/${k}.webp`;
}

// A product standing on y = 0. `box` limits both height and width, so jars and tall bottles fit the same shelf.
export function productMesh(item, height, maxWidth = Infinity) {
  const g = new THREE.Group(), key = profileKey(item);
  if (key) {
    const h = Math.min(height, maxWidth / PROFILES[key].a), m = new THREE.Mesh(inflate(key), productMat(key));
    m.scale.setScalar(h); m.castShadow = true; m.receiveShadow = false; g.add(m); g.userData.h = h; g.userData.w = h * PROFILES[key].a;
    return g;
  }
  const h = Math.min(height, maxWidth), t = photoTex(item.image);
  const board = new THREE.Mesh(new THREE.BoxGeometry(h * 0.86, h, 0.05), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  board.position.y = h / 2; board.castShadow = true; g.add(board);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.8, h * 0.94), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.6 }));
  pic.position.set(0, h / 2, 0.027); g.add(pic); g.userData.h = h; g.userData.w = h * 0.86;
  return g;
}

const usd = (n) => '$' + Number(n).toFixed(2);
function wrap(g, text, max, lines) {
  const out = []; let cur = '';
  for (const w of text.split(' ')) { const n = cur ? cur + ' ' + w : w; if (g.measureText(n).width <= max || !cur) cur = n; else { out.push(cur); cur = w; } }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; while (g.measureText(out[lines - 1] + '\u2026').width > max) out[lines - 1] = out[lines - 1].slice(0, -1); out[lines - 1] += '\u2026'; }
  return out;
}
// Small price card that stands next to a product.
export function priceTag(item, { ink = '#0A0A0A', accent = '#DC1F26', w = 0.5 } = {}) {
  const t = textCanvas(384, 216, (g, W, H) => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(0, 0, W, H, 26); g.fill();
    g.fillStyle = ink; g.textBaseline = 'alphabetic'; g.font = '700 30px NanumSquare, Nunito, sans-serif';
    wrap(g, item.short || item.name, W - 44, 2).forEach((l, i) => g.fillText(l, 22, 48 + i * 36));
    const price = (item.from ? 'From ' : '') + usd(item.price);
    let s = 62; do { g.font = `900 ${s}px NanumSquare, Nunito, sans-serif`; s -= 2; } while (g.measureText(price).width > (item.was && !item.from ? 220 : W - 44));
    g.fillStyle = accent; g.fillText(price, 22, 182); const pw = g.measureText(price).width;
    if (item.was && !item.from) { g.font = '700 28px NanumSquare, Nunito, sans-serif'; g.fillStyle = '#777'; const x = 34 + pw; g.fillText(usd(item.was), x, 182); g.fillRect(x - 2, 171, g.measureText(usd(item.was)).width + 4, 3); }
  });
  t.anisotropy = 8;
  const h = w * 216 / 384, g = new THREE.Group();
  const card = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.018), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true }));
  card.position.y = h / 2; face.position.set(0, h / 2, 0.011); card.castShadow = true; g.add(card, face); g.rotation.x = -0.14;
  return g;
}
