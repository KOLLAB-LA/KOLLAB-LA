// Turns the raw image-to-3D shop models (Higgsfield, Meshy v7) into the light files the city loads.
//   node tools/shops/build.mjs <folder with raw .glb files> <folder with @gltf-transform + sharp + meshoptimizer> [id ...]
// For every shop it cuts the pavement slab off, moves the house so that its width is 1, its front wall is at z = 0 and
// the ground is at y = 0, repaints worn walls and name boards (clean.mjs), and writes two files: <id>.glb (computers) and <id>-m.glb (phones: fewer triangles, smaller picture).
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { CLEAN, flatten, locate, repaint } from './clean.mjs';

const [, , rawDir, libDir, ...only] = process.argv;
const need = createRequire(path.resolve(libDir, 'x.js'));
const lib = async (n) => { const m = await import(pathToFileURL(need.resolve(n))); return m.default && Object.keys(m).length < 3 ? m.default : m; };
const { NodeIO } = await lib('@gltf-transform/core');
const { ALL_EXTENSIONS } = await lib('@gltf-transform/extensions');
const fn = await lib('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await lib('meshoptimizer');
const sharp = await lib('sharp');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;

const here = path.dirname(new URL(import.meta.url).pathname), out = path.join(here, '../../public/models/shops');
const fit = JSON.parse(readFileSync(path.join(here, 'fit.json'), 'utf8'));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

// Removes the pavement: every triangle that lies completely at or under ground level.
function cutSlab(doc, y) {
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const pos = p.getAttribute('POSITION'), ix = p.getIndices().getArray(), keep = [], v = [];
    const h = (i) => pos.getElement(i, v)[1];
    for (let i = 0; i < ix.length; i += 3) if (Math.max(h(ix[i]), h(ix[i + 1]), h(ix[i + 2])) > y) keep.push(ix[i], ix[i + 1], ix[i + 2]);
    p.setIndices(doc.createAccessor().setType('SCALAR').setBuffer(doc.getRoot().listBuffers()[0]).setArray(new Uint32Array(keep)));
  }
}

// The generated meshes blend their normals over hard corners, which leaves smears on big flat walls. This gives every corner
// of a triangle the average normal of only those neighbours that lean the same way, so walls are flat and edges are crisp.
function crispNormals(doc, degrees) {
  const limit = Math.cos(degrees * Math.PI / 180);
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const pos = p.getAttribute('POSITION'), uv = p.getAttribute('TEXCOORD_0'), ix = p.getIndices().getArray(), n = ix.length, v = [];
    const P = new Float32Array(n * 3), U = new Float32Array(n * 2), F = new Float32Array(n), N = new Float32Array(n * 3), at = new Map();
    for (let i = 0; i < n; i++) { P.set(pos.getElement(ix[i], v), i * 3); U.set(uv.getElement(ix[i], []), i * 2); }
    for (let i = 0; i < n; i += 3) {
      const a = i * 3, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], wx = P[a + 6] - P[a], wy = P[a + 7] - P[a + 1], wz = P[a + 8] - P[a + 2];
      F[i] = uy * wz - uz * wy; F[i + 1] = uz * wx - ux * wz; F[i + 2] = ux * wy - uy * wx; // length = twice the area
      for (let k = 0; k < 3; k++) { const q = [0, 1, 2].map((c) => Math.round(P[a + k * 3 + c] * 2e4)).join(); if (!at.has(q)) at.set(q, []); at.get(q).push(i, i + k); }
    }
    for (const list of at.values()) for (let c = 0; c < list.length; c += 2) {
      const f = list[c], len = Math.hypot(F[f], F[f + 1], F[f + 2]) || 1; let x = 0, y = 0, z = 0;
      for (let d = 0; d < list.length; d += 2) {
        const g = list[d], lg = Math.hypot(F[g], F[g + 1], F[g + 2]) || 1;
        if ((F[f] * F[g] + F[f + 1] * F[g + 1] + F[f + 2] * F[g + 2]) / (len * lg) >= limit) { x += F[g]; y += F[g + 1]; z += F[g + 2]; }
      }
      const l = Math.hypot(x, y, z) || 1; N.set([x / l, y / l, z / l], list[c + 1] * 3);
    }
    const acc = (type, a) => doc.createAccessor().setType(type).setBuffer(doc.getRoot().listBuffers()[0]).setArray(a);
    p.setAttribute('POSITION', acc('VEC3', P)).setAttribute('TEXCOORD_0', acc('VEC2', U)).setAttribute('NORMAL', acc('VEC3', N)).setAttribute('TANGENT', null)
      .setIndices(acc('SCALAR', Uint32Array.from({ length: n }, (_, i) => i)));
  }
}

// Sign, windows and width of a shop, read from the city's own table (it is browser code, so it is read as text).
const table = readFileSync(path.join(here, '../../src/village/photo-specs.js'), 'utf8');
function specOf(id) {
  const from = table.indexOf(`\n  ${id}: {`), text = table.slice(from, table.indexOf('\n  ', table.indexOf('win:', from))), num = (k, t) => +((t.match(new RegExp(`\\b${k}: (-?[\\d.]+)`)) || [])[1] ?? 0);
  const sign = text.match(/sign: \{[^}]*\}/)[0];
  return { w: num('w', text.slice(0, text.indexOf('top:'))) || undefined, win: JSON.parse(text.match(/win: (\[\[.*?\]\])/)[1]), sign: { x: num('x', sign), y: num('y', sign), z: num('z', sign) } };
}
async function freshPaint(doc, id, f) {
  const tex = doc.getRoot().listMaterials()[0].getBaseColorTexture(), { data, info } = await sharp(tex.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true }), spec = specOf(id);
  repaint(data, info.width, locate(doc, f, info.width, spec.w), spec, id);
  flatten(doc, f, spec, id, spec.w);
  tex.setImage(await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer()).setMimeType('image/png');
}

for (const [id, f] of Object.entries(fit)) {
  if (only.length && !only.includes(id)) continue;
  for (const phone of [false, true]) {
    const doc = await io.read(path.join(rawDir, `${id}.glb`));
    for (const n of doc.getRoot().listNodes()) if (n.getMesh() && n.getMatrix().some((v, i) => Math.abs(v - (i % 5 ? 0 : 1)) > 1e-6)) throw new Error(`${id}: mesh node is moved, apply its transform first`);
    if (CLEAN[id]) await freshPaint(doc, id, f);
    if (!f.keepSlab) cutSlab(doc, f.ground + 0.012);
    for (const m of doc.getRoot().listMaterials()) {
      if (!f.metal) { m.setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(0.85); }
      m.setOcclusionTexture(null).setEmissiveTexture(null).setNormalTexture(null);
    }
    const scene = doc.getRoot().listScenes()[0], s = 1 / f.width, top = doc.createNode(id).setScale([s, s, s]).setTranslation([-f.x * s, -f.ground * s, -f.front * s]);
    for (const c of scene.listChildren()) { scene.removeChild(c); top.addChild(c); }
    scene.addChild(top);
    if (phone) await doc.transform(fn.weld(), fn.simplify({ simplifier: MeshoptSimplifier, ratio: 0.42, error: 0.002 }));
    crispNormals(doc, f.soft || 32);
    const steps = [fn.weld(), fn.prune(), fn.dedup()];
    steps.push(fn.textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^baseColor/, resize: phone ? [1024, 1024] : [2048, 2048], quality: 86 }));
    steps.push(fn.textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^metallic/, resize: [512, 512], quality: 80 }));
    steps.push(fn.meshopt({ encoder: MeshoptEncoder, level: 'high' }));
    await doc.transform(...steps);
    const file = path.join(out, `${id}${phone ? '-m' : ''}.glb`); await io.write(file, doc);
    console.log(path.basename(file), (statSync(file).size / 1024 | 0) + ' KB');
  }
}
