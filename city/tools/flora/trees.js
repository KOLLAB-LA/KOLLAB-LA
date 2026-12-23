// Five real-looking trees grown with EZ-Tree (MIT, Daniel Greenheck; bark photos CC0 from Poly Haven and TextureCan).
// Each has a full version ("hi") and a light one ("lo") for trees far away.
import * as THREE from 'three';
import { Tree } from '@dgreenheck/ez-tree';
import { rng } from '/src/common.js';

const D = 'deciduous';
export const TREES = {
  // 벚나무: short trunk, wide umbrella crown
  cherry: { height: 5.6, bark: 'willow', barkTint: 0x8a6a62, leaf: 'cherry', leafTint: 0xffffff, uv: [2, 3], ao: 0.7, opt: {
    seed: 905, type: D, branch: { levels: 3, angle: { 1: 50, 2: 44, 3: 46 }, children: { 0: 6, 1: 5, 2: 3 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.016 }, gnarliness: { 0: 0.06, 1: 0.16, 2: 0.16, 3: 0.1 }, length: { 0: 15, 1: 13, 2: 8.5, 3: 4.5 }, radius: { 0: 1.05, 1: 0.62, 2: 0.6, 3: 0.6 }, sections: { 0: 6, 1: 6, 2: 4, 3: 2 }, segments: { 0: 9, 1: 6, 2: 4, 3: 3 }, start: { 1: 0.55, 2: 0.3, 3: 0.25 }, taper: { 0: 0.55, 1: 0.6, 2: 0.65, 3: 0.7 }, twist: { 0: 0.05, 1: 0, 2: 0, 3: 0 } }, leaves: { type: 'ash', billboard: 'double', angle: 46, count: 4, start: 0.1, size: 3.5, sizeVariance: 0.35 } } },
  // 느티나무: the round green street tree
  zelkova: { height: 6.4, bark: 'willow', barkTint: 0xb8a898, leaf: 'ash', leafTint: 0xf2ffdf, uv: [2, 3], ao: 0.55, opt: {
    seed: 777, type: D, branch: { levels: 3, angle: { 1: 40, 2: 44, 3: 46 }, children: { 0: 7, 1: 5, 2: 3 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.012 }, gnarliness: { 0: 0.03, 1: 0.12, 2: 0.14, 3: 0.08 }, length: { 0: 17, 1: 14, 2: 9, 3: 4.5 }, radius: { 0: 1.0, 1: 0.6, 2: 0.6, 3: 0.6 }, sections: { 0: 6, 1: 6, 2: 4, 3: 2 }, segments: { 0: 9, 1: 6, 2: 4, 3: 3 }, start: { 1: 0.42, 2: 0.2, 3: 0.15 }, taper: { 0: 0.6, 1: 0.6, 2: 0.65, 3: 0.7 }, twist: { 0: 0, 1: 0, 2: 0, 3: 0 } }, leaves: { type: 'ash', billboard: 'double', angle: 50, count: 4, start: 0.05, size: 5.6, sizeVariance: 0.35 } } },
  // 은행나무: upright, golden
  ginkgo: { height: 7.2, bark: 'oak', barkTint: 0xc0b4a4, leaf: 'aspen', leafTint: 0xfff0b8, uv: [2, 3], ao: 0.62, opt: {
    seed: 911, type: D, branch: { levels: 2, angle: { 1: 48, 2: 42 }, children: { 0: 22, 1: 5 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.02 }, gnarliness: { 0: 0.02, 1: 0.1, 2: 0.12, 3: 0 }, length: { 0: 26, 1: 11, 2: 6, 3: 1 }, radius: { 0: 0.85, 1: 0.4, 2: 0.6, 3: 0.6 }, sections: { 0: 8, 1: 5, 2: 3, 3: 2 }, segments: { 0: 9, 1: 5, 2: 3, 3: 3 }, start: { 1: 0.26, 2: 0.12, 3: 0.1 }, taper: { 0: 0.8, 1: 0.6, 2: 0.7, 3: 0.7 }, twist: { 0: 0, 1: 0, 2: 0, 3: 0 } }, leaves: { type: 'aspen', billboard: 'double', angle: 44, count: 4, start: 0.05, size: 5.4, sizeVariance: 0.35 } } },
  // 소나무: leaning red trunk, flat cloud-like pads
  pine: { height: 6.8, bark: 'pine', barkTint: 0xcfae9c, leaf: 'pine', leafTint: 0xe6f2dc, uv: [2, 2.5], ao: 0.5, opt: {
    seed: 808, type: D, branch: { levels: 2, angle: { 1: 72, 2: 58 }, children: { 0: 11, 1: 6 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.004 }, gnarliness: { 0: 0.13, 1: 0.2, 2: 0.16, 3: 0 }, length: { 0: 19, 1: 9.5, 2: 4.4, 3: 1 }, radius: { 0: 0.9, 1: 0.42, 2: 0.55, 3: 0.6 }, sections: { 0: 9, 1: 5, 2: 3, 3: 2 }, segments: { 0: 9, 1: 5, 2: 3, 3: 3 }, start: { 1: 0.48, 2: 0.3, 3: 0.1 }, taper: { 0: 0.6, 1: 0.6, 2: 0.7, 3: 0.7 }, twist: { 0: 0.05, 1: 0, 2: 0, 3: 0 } }, leaves: { type: 'pine', billboard: 'double', angle: 48, count: 8, start: 0.05, size: 3.2, sizeVariance: 0.3 } } },
  // 자작나무: slim white trunk, light airy leaves
  birch: { height: 7.0, bark: 'birch', barkTint: 0xffffff, leaf: 'ash', leafTint: 0xffffc4, uv: [1, 1.5], ao: 0.62, opt: {
    seed: 5150, type: D, branch: { levels: 2, angle: { 1: 40, 2: 48 }, children: { 0: 18, 1: 4 }, force: { direction: { x: 0, y: 1, z: 0 }, strength: 0.01 }, gnarliness: { 0: 0.04, 1: 0.14, 2: 0.14, 3: 0 }, length: { 0: 27, 1: 9.5, 2: 5.5, 3: 1 }, radius: { 0: 0.62, 1: 0.32, 2: 0.6, 3: 0.6 }, sections: { 0: 9, 1: 5, 2: 3, 3: 2 }, segments: { 0: 9, 1: 4, 2: 3, 3: 3 }, start: { 1: 0.36, 2: 0.15, 3: 0.1 }, taper: { 0: 0.75, 1: 0.6, 2: 0.7, 3: 0.7 }, twist: { 0: 0, 1: 0, 2: 0, 3: 0 } }, leaves: { type: 'ash', billboard: 'double', angle: 40, count: 4, start: 0.1, size: 4.6, sizeVariance: 0.35 } } },
};
function copy(o, s) { for (const k in s) { if (s[k] && typeof s[k] === 'object') copy(o[k], s[k]); else o[k] = s[k]; } }

// Returns { hi: {bark, leaf}, lo: {bark, leaf} } geometries in metres, trunk foot at the origin.
export function growTree(name, seed) {
  const T = TREES[name], tree = new Tree(); copy(tree.options, T.opt); if (seed) tree.options.seed = seed; tree.options.trellis.enabled = false; tree.generate();
  const bark = tree.branchesMesh.geometry.clone(), leaf = tree.leavesMesh.geometry.clone();
  leaf.computeBoundingBox(); const k = T.height / leaf.boundingBox.max.y; bark.scale(k, k, k); leaf.scale(k, k, k);
  for (const g of [bark, leaf]) for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
  // bark: photo repeat baked into the uvs, foot flares out and sinks a little into the ground, darker inside the crown
  leaf.computeBoundingBox(); const bb = leaf.boundingBox, C = bb.getCenter(new THREE.Vector3()), S = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  { const p = bark.attributes.position, u = bark.attributes.uv, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), fl = 1 + 0.55 * Math.exp(-y * 4.5); if (y < 1.2) { p.setX(i, p.getX(i) * fl); p.setZ(i, p.getZ(i) * fl); if (y < 0.01) p.setY(i, -0.12); } u.setXY(i, u.getX(i) * T.uv[0], u.getY(i) * T.uv[1]); const d = 1 - Math.min(1, Math.max(0, (y - bb.min.y) / 1.2)) * 0.35; col.set([d, d, d], i * 3); }
    bark.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  // leaves: rounded normals so the crown is lit like one soft volume, shade towards the middle and underneath
  const r = rng(T.opt.seed), shade = (g) => { const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 4) { q.set(0, 0, 0); for (let j = 0; j < 4; j++) q.add(v.fromBufferAttribute(p, i + j)); q.multiplyScalar(0.25); const e = q.clone().sub(C).divide(S), out = Math.min(1, e.length()), j0 = 0.93 + r() * 0.14, warm = (r() - 0.5) * 0.08;
      for (let j = 0; j < 4; j++) { v.fromBufferAttribute(p, i + j).sub(C).divide(S); const f = (T.ao + (1 - T.ao) * Math.min(1, out * out * 0.75 + 0.35 * Math.max(0, v.y * 0.5 + 0.5))) * j0; col.set([f * (1 + warm), f, f * (1 - warm)], (i + j) * 3); v.y += 0.25; v.normalize(); n.setXYZ(i + j, v.x, v.y, v.z); } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const hi = { bark, leaf: shade(leaf) };
  // light version: thick branches only, every 5th leaf card (both of its crossed planes), drawn bigger
  const lb = bark.clone(); { const p = lb.attributes.position, idx = lb.index.array, keep = [], trunk = T.opt.branch.sections[0] * T.opt.branch.segments[0] * 6, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < idx.length; i += 3) { a.fromBufferAttribute(p, idx[i]); b.fromBufferAttribute(p, idx[i + 1]); c.fromBufferAttribute(p, idx[i + 2]); if (i < trunk || Math.min(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) > 0.05) keep.push(idx[i], idx[i + 1], idx[i + 2]); } lb.setIndex(keep); }
  const src = hi.leaf, quads = src.attributes.position.count / 8 | 0, every = 5, grow = 1.95, out = { position: [], normal: [], uv: [], color: [] }, ix = [];
  for (let q = 0; q < quads; q += every) { const b0 = q * 8, base = new THREE.Vector3().fromBufferAttribute(src.attributes.position, b0 + 1).add(new THREE.Vector3().fromBufferAttribute(src.attributes.position, b0 + 2)).multiplyScalar(0.5), mid = new THREE.Vector3().fromBufferAttribute(src.attributes.position, b0).add(new THREE.Vector3().fromBufferAttribute(src.attributes.position, b0 + 3)).multiplyScalar(0.5).lerp(base, 0.5);
    for (let j = 0; j < 8; j++) { const v = new THREE.Vector3().fromBufferAttribute(src.attributes.position, b0 + j).sub(mid).multiplyScalar(grow).add(mid.clone().lerp(C, 0.12)); out.position.push(v.x, v.y, v.z); for (const k2 of ['normal', 'color']) { const at = src.attributes[k2]; out[k2].push(at.getX(b0 + j), at.getY(b0 + j), at.getZ(b0 + j)); } out.uv.push(src.attributes.uv.getX(b0 + j), src.attributes.uv.getY(b0 + j)); }
    const o = out.position.length / 3 - 8; for (const s of [0, 4]) ix.push(o + s, o + s + 1, o + s + 2, o + s, o + s + 2, o + s + 3); }
  const ll = new THREE.BufferGeometry(); for (const [k2, a] of Object.entries(out)) ll.setAttribute(k2, new THREE.Float32BufferAttribute(a, k2 === 'uv' ? 2 : 3)); ll.setIndex(ix);
  return { hi, lo: { bark: lb, leaf: ll }, tree };
}
