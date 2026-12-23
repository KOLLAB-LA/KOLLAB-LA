// Shop fronts made as one 3D model (GLB) instead of code-built boxes.
// The first one (SKINCARE, now De:MAF): made Dec 18 2026 with Higgsfield (concept image -> Meshy v7 image-to-3D), ~30k triangles,
// texture shrunk to 2048 WebP and the mesh packed with meshopt (5.6 MB -> 1.1 MB).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// Where each model's building body sits inside the file (measured from the raw model), so it can be
// scaled to the shop size W x H and its pavement top put on the ground.
export const MODELS = {
  // De:MAF (Dec 23 2026): the SKINCARE house with its texture repainted yellow and the old sign text removed.
  demaf: {
    url: '/models/shops/demaf.glb',
    bodyW: 1.22, centerX: 0.01, frontZ: 0.42, groundY: -0.87,
  },
  // POP-UP (Dec 23 2026, hince look): only the inside and the floor platform; the glass house is built in popup.js.
  // Fitted so the platform is about 5.5 x 4.8 m, centred on the shop, its top just above the ground.
  popup: {
    url: '/models/shops/popup.glb',
    bodyW: 1.793, centerX: 0, frontZ: 0.793, groundY: -0.471,
  },
};

export function modelEnabled(id) {
  return !!MODELS[id] && new URLSearchParams(location.search).get('glb') !== '0';
}

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();
function load(url) {
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url));
  return cache.get(url);
}

// Adds the model to `group` when it has loaded. W = shop width, fz = front plane (local z).
// Materials go into `glowList` so the shop warms up a little in the evening.
export function addModel(group, id, { W, fz, glowList }) {
  const info = MODELS[id];
  const s = W / info.bodyW;
  load(info.url).then((g) => {
    const m = g.scene.clone(true);
    m.scale.setScalar(s);
    m.position.set(-info.centerX * s, -info.groundY * s + 0.03, fz - info.frontZ * s);
    m.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true; o.userData.keep = true;
      const mt = o.material;
      if (mt.map) { mt.map.colorSpace = THREE.SRGBColorSpace; mt.map.anisotropy = 8; }
      mt.side = THREE.FrontSide; mt.metalness = 0; mt.roughness = 0.85;
      // the texture already has soft light painted in; a touch of it as glow keeps it from going grey at dusk
      mt.emissiveMap = mt.map; mt.emissive = new THREE.Color(0xffffff); mt.emissiveIntensity = 0.12;
      mt.userData.mult = 0.25;
      glowList.push(mt);
    });
    group.add(m);
  }).catch((e) => console.warn('shop model failed to load', id, e));
}
