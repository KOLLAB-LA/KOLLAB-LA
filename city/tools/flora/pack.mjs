// raw GLB from gen.js -> phone-sized GLB: cleaned leaf edges, WebP pictures, meshopt geometry
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, prune, weld, reorder, quantize, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), [, , src, dst] = process.argv;
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(src); await doc.transform(dedup(), prune({ keepAttributes: true }));
doc.createExtension(EXTTextureWebP).setRequired(true); let i = 0;
for (const t of doc.getRoot().listTextures()) {
  const mats = doc.getRoot().listMaterials(), normal = mats.some((m) => m.getNormalTexture() === t), leaf = mats.some((m) => m.getBaseColorTexture() === t && m.getName() !== 'bark');
  const a = `${dst}.${i}.png`, b = `${dst}.${i++}.webp`; fs.writeFileSync(a, t.getImage());
  execFileSync('python3', [`${here}/edges.py`, a, b, leaf ? '1024' : normal ? '256' : '512', leaf ? '84' : '78']);
  t.setImage(fs.readFileSync(b)).setMimeType('image/webp'); fs.rmSync(a); fs.rmSync(b);
}
await doc.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeColor: 8 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(dst, doc); console.log(path.basename(dst), (fs.statSync(dst).size / 1024 | 0) + ' KB');
