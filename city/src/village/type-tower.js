// The KOLLAB type tower in Euljiro's square: six giant letterpress blocks stacked on a round stone base (Chloe's pick, Dec 24 2026).
// The metal surfaces are Higgsfield pictures; blocks and letters are real geometry, so every letter is exact from every side.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mesh, realTex } from '../common.js';

// Letter outlines from DejaVu Serif Bold (free licence), 1 = one em.
const GLYPHS = {"K":{"w":0.869,"d":[["M",0.047,0.0],["L",0.047,0.059],["L",0.14,0.059],["L",0.14,0.67],["L",0.047,0.67],["L",0.047,0.729],["L",0.422,0.729],["L",0.422,0.67],["L",0.328,0.67],["L",0.328,0.404],["L",0.637,0.67],["L",0.559,0.67],["L",0.559,0.729],["L",0.831,0.729],["L",0.831,0.67],["L",0.734,0.67],["L",0.472,0.445],["L",0.828,0.059],["L",0.9,0.059],["L",0.9,0.0],["L",0.653,0.0],["L",0.328,0.354],["L",0.328,0.059],["L",0.422,0.059],["L",0.422,0.0]]},"O":{"w":0.871,"d":[["M",0.435,0.045],["Q",0.528,0.045,0.574,0.124],["Q",0.619,0.202,0.619,0.364],["Q",0.619,0.526,0.574,0.604],["Q",0.528,0.683,0.435,0.683],["Q",0.342,0.683,0.297,0.604],["Q",0.251,0.524,0.251,0.364],["Q",0.251,0.204,0.297,0.124],["Q",0.342,0.045,0.435,0.045],["M",0.435,-0.014],["Q",0.251,-0.014,0.146,0.086],["Q",0.042,0.187,0.042,0.364],["Q",0.042,0.541,0.147,0.641],["Q",0.251,0.742,0.435,0.742],["Q",0.619,0.742,0.724,0.642],["Q",0.828,0.541,0.828,0.364],["Q",0.828,0.187,0.723,0.086],["Q",0.619,-0.014,0.435,-0.014]]},"L":{"w":0.703,"d":[["M",0.047,0.0],["L",0.047,0.059],["L",0.14,0.059],["L",0.14,0.67],["L",0.047,0.67],["L",0.047,0.729],["L",0.422,0.729],["L",0.422,0.67],["L",0.328,0.67],["L",0.328,0.067],["L",0.615,0.067],["L",0.615,0.182],["L",0.681,0.182],["L",0.681,0.0]]},"A":{"w":0.776,"d":[["M",-0.008,0.0],["L",-0.008,0.059],["L",0.052,0.059],["L",0.326,0.729],["L",0.443,0.729],["L",0.718,0.059],["L",0.787,0.059],["L",0.787,0.0],["L",0.446,0.0],["L",0.446,0.059],["L",0.517,0.059],["L",0.457,0.208],["L",0.183,0.208],["L",0.122,0.059],["L",0.209,0.059],["L",0.209,0.0],["M",0.207,0.267],["L",0.433,0.267],["L",0.321,0.546]]},"B":{"w":0.845,"d":[["M",0.047,0.0],["L",0.047,0.059],["L",0.14,0.059],["L",0.14,0.67],["L",0.047,0.67],["L",0.047,0.729],["L",0.479,0.729],["Q",0.612,0.729,0.679,0.684],["Q",0.746,0.639,0.746,0.549],["Q",0.746,0.484,0.7,0.446],["Q",0.654,0.408,0.563,0.398],["Q",0.673,0.388,0.731,0.339],["Q",0.79,0.291,0.79,0.211],["Q",0.79,0.103,0.708,0.051],["Q",0.626,0.0,0.452,0.0],["M",0.328,0.425],["L",0.392,0.425],["Q",0.476,0.425,0.517,0.455],["Q",0.557,0.486,0.557,0.549],["Q",0.557,0.612,0.518,0.641],["Q",0.479,0.67,0.392,0.67],["L",0.328,0.67],["M",0.328,0.059],["L",0.398,0.059],["Q",0.491,0.059,0.536,0.096],["Q",0.581,0.133,0.581,0.211],["Q",0.581,0.289,0.536,0.328],["Q",0.49,0.366,0.398,0.366],["L",0.328,0.366]]}};

function letterGeometry(ch, height, depth) {
  const p = new THREE.ShapePath(), { d } = GLYPHS[ch];
  for (const [op, ...a] of d) { if (op === 'M') p.moveTo(...a); else if (op === 'L') p.lineTo(...a); else p.quadraticCurveTo(...a); }
  const k = height / 0.729, g = new THREE.ExtrudeGeometry(p.toShapes(), { depth: depth / k, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.018 / k, bevelSize: 0.014 / k, bevelSegments: 2 });
  g.computeBoundingBox(); const b = g.boundingBox;
  g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0); g.scale(k, k, k);
  return g;
}
// Texture position from the place on the block, so frame, rivets and plate line up on all six sides.
function blockUV(g, s) {
  g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i));
    const [u, v] = y >= x && y >= z ? [p.getX(i), p.getZ(i)] : x >= z ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u / s + 0.5; uv[i * 2 + 1] = v / s + 0.5;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
function blockGeometry(s) {
  const f = s * 0.068, deep = 0.045, parts = [new THREE.BoxGeometry(s - deep * 2, s - deep * 2, s - deep * 2)];
  const e = s / 2 - f / 2;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    parts.push(new THREE.BoxGeometry(s, f, f).translate(0, a * e, b * e), new THREE.BoxGeometry(f, s - f * 2, f).translate(a * e, 0, b * e), new THREE.BoxGeometry(f, f, s - f * 2).translate(a * e, b * e, 0));
  }
  return mergeGeometries(parts.map((g) => blockUV(g, s)));
}
const FACES = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

function haloTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,196,120,1)'); gr.addColorStop(0.55, 'rgba(255,160,80,.45)'); gr.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function typeTower(parent, x, z) {
  const S = 1.18, g = new THREE.Group(); g.position.set(x, 0, z); g.userData.keep = true; parent.add(g);
  // ----- round granite base -----
  const st = realTex('stone'); st.repeat.set(5, 1);
  const stone = new THREE.MeshStandardMaterial({ map: st, color: 0xc9c5c0, roughness: 0.85 });
  const ring = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64);
  mesh(ring([[1.95, 0], [1.95, 0.2], [1.9, 0.26], [1.45, 0.27], [1.45, 0.5], [1.4, 0.56], [0, 0.57]]), stone, { parent: g });
  mesh(ring([[1.16, 0.572], [1.16, 0.585], [1.24, 0.585], [1.24, 0.572]]), new THREE.MeshStandardMaterial({ color: 0xd3d3d3, metalness: 1, roughness: 0.22 }), { parent: g, cast: false });
  const spots = new THREE.MeshStandardMaterial({ color: 0xfff1d8, emissive: 0xffd6a0, emissiveIntensity: 0.3 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 12), spots, { x: Math.cos(a) * 1.68, y: 0.275, z: Math.sin(a) * 1.68, cast: false, parent: g }); }
  // ----- blocks -----
  const metal = (n, o) => { const c = realTex(`type_${n}`), t = new THREE.TextureLoader().load(`/tex/type_${n}_n.jpg`); return new THREE.MeshStandardMaterial({ map: c, normalMap: t, ...o }); };
  const iron = metal('iron', { color: new THREE.Color(1.75, 1.68, 1.6), metalness: 0.45, roughness: 0.5 });
  const red = metal('red', { metalness: 0.1, roughness: 0.26, envMapIntensity: 1.2 });
  const steel = metal('iron', { color: new THREE.Color(5.2, 4.9, 4.4), metalness: 0.55, roughness: 0.34 });
  const block = blockGeometry(S), halo = new THREE.MeshBasicMaterial({ map: haloTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const plane = new THREE.PlaneGeometry(S * 0.84, S * 0.84);
  [...'BALLOK'].forEach((ch, i) => { // from the bottom up
    const b = new THREE.Group(); b.position.set([0.02, -0.05, 0.05, -0.03, 0.06, -0.05][i], 0.57 + S * (i + 0.5), [0, 0.03, -0.03, 0.02, 0, 0.03][i]); b.rotation.y = [0.1, -0.14, 0.12, -0.08, 0.17, -0.12][i]; g.add(b);
    mesh(block, ch === 'A' ? red : iron, { parent: b });
    const l = blockUV(letterGeometry(ch, S * 0.62, 0.075), S);
    for (const a of FACES) {
      const f = new THREE.Group(); f.rotation.y = a; b.add(f);
      mesh(plane, halo, { z: S / 2 - 0.04, cast: false, receive: false, parent: f });
      mesh(l, steel, { z: S / 2 - 0.045, parent: f });
    }
  });
  return { top: 0.57 + S * 6, radius: 1.95, look(k) { halo.opacity = k * 0.75; spots.emissiveIntensity = 0.3 + k * 1.6; } };
}
