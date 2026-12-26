// The letters K, L, A, B of the KOLLAB logo as big soft-edged blocks. Outlines are traced from brand/logos (cap height 224 units).
// The O is not here: it is the round red door, built in gate.js.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const CAP = 224, EDGE = 13; // EDGE = how round the corners are
const OUT = {
  K: { w: 198, pts: [[0, 0], [61, 0], [61, 92], [126, 0], [198, 0], [112, 118], [199, 224], [129, 224], [61, 139], [61, 224], [0, 224]] },
  L: { w: 141, pts: [[0, 0], [141, 0], [141, 54], [62, 54], [62, 224], [0, 224]] },
  A: { w: 222, pts: [[0, 0], [61, 0], [75, 45], [145, 45], [160, 0], [222, 0], [148, 224], [73, 224]], holes: [[[89, 94], [110, 166], [132, 94]]] },
};
function rounded(path, pts, e) {
  const n = pts.length, v = pts.map((p) => new THREE.Vector2(...p));
  v.forEach((p, i) => {
    const a = v[(i + n - 1) % n], b = v[(i + 1) % n], q = Math.min(e, a.distanceTo(p) / 3, b.distanceTo(p) / 3);
    const s = p.clone().add(a.clone().sub(p).setLength(q)), t = p.clone().add(b.clone().sub(p).setLength(q));
    if (i) path.lineTo(s.x, s.y); else path.moveTo(s.x, s.y);
    path.quadraticCurveTo(p.x, p.y, t.x, t.y);
  });
  path.closePath(); return path;
}
function shapeB() {
  const s = new THREE.Shape(), e = EDGE;
  s.moveTo(e, 0); s.lineTo(92, 0); s.bezierCurveTo(140, 0, 169, 25, 169, 64); s.bezierCurveTo(169, 90, 158, 106, 140, 114); // lower bowl
  s.bezierCurveTo(156, 122, 165, 140, 165, 162); s.bezierCurveTo(165, 202, 136, 224, 88, 224); // upper bowl
  s.lineTo(e, 224); s.quadraticCurveTo(0, 224, 0, 224 - e); s.lineTo(0, e); s.quadraticCurveTo(0, 0, e, 0);
  for (const [y, h, x] of [[48, 44, 87], [134, 43, 83]]) { const p = new THREE.Path(); p.moveTo(59, y); p.lineTo(59, y + h); p.lineTo(x, y + h); p.absarc(x, y + h / 2, h / 2, Math.PI / 2, -Math.PI / 2, true); p.closePath(); s.holes.push(p); }
  return s;
}
const cache = {};
// height = letter height in metres. The letter stands on y = 0, centred on x = 0, its middle on z = 0.
export function letter(ch, height, depth) {
  const key = ch + height + depth; if (cache[key]) return cache[key];
  const k = height / CAP, b = 0.09 / k, w = ch === 'B' ? 169 : OUT[ch].w;
  let s; if (ch === 'B') s = shapeB(); else { s = rounded(new THREE.Shape(), OUT[ch].pts, EDGE); for (const h of OUT[ch].holes || []) s.holes.push(rounded(new THREE.Path(), h, 5)); }
  let g = new THREE.ExtrudeGeometry(s, { depth: depth / k - b * 2, curveSegments: 10, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.7, bevelOffset: -b * 0.7, bevelSegments: 5 });
  g.translate(-w / 2, 0, -depth / k / 2 + b); g.scale(k, k, k); g = toCreasedNormals(g, 0.7);
  return (cache[key] = { geo: g, w: w * k });
}
