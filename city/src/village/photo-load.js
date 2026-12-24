// Loads the photoreal models (public/models/shops, made by tools/shops/build.mjs). `?glb=0` turns them off, `?lite=1` shows the phone files.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
export const photoOn = q.get('glb') !== '0';

const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
// Phones get the lighter file. A failed download is tried once more before giving up.
export function loadPhoto(id) {
  if (!cache.has(id)) {
    const url = `/models/shops/${id}${phone || q.get('lite') === '1' ? '-m' : ''}.glb`;
    const job = loader.loadAsync(url).catch(() => new Promise((ok) => setTimeout(ok, 1500)).then(() => loader.loadAsync(url)));
    job.catch(() => cache.delete(id));
    cache.set(id, job);
  }
  return cache.get(id);
}
