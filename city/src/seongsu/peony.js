// The mirror-steel peony over Seongsu's fountain (Chloe's pick, Dec 24 2026). The shape is a Higgsfield (Meshy v7) model;
// the mirror is real: the village around it is photographed into a cube once it has loaded and again whenever the sky changes.
import * as THREE from 'three';
import { loadPhoto } from '../village/photo-load.js';

export function peony(parent, y, height = 5) {
  const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cam = new THREE.CubeCamera(0.3, 1000, cubeRT);
  const g = new THREE.Group(); g.position.y = y; g.userData.keep = true; parent.add(g, cam);
  let dirty = false, busy = false, sky = 0, ready = false; const later = [];
  loadPhoto('peony').then((file) => {
    const m = file.scene.clone(true), box = new THREE.Box3().setFromObject(m), foot = new THREE.Box3(), v = new THREE.Vector3();
    m.updateMatrixWorld(true);
    m.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y < box.min.y + 0.03) foot.expandByPoint(v); } });
    const k = height / (box.max.y - box.min.y), w = new THREE.Group(); // stand the round foot in the middle of the bowl
    m.position.set(m.position.x - (foot.min.x + foot.max.x) / 2, m.position.y - box.min.y, m.position.z - (foot.min.z + foot.max.z) / 2);
    w.scale.setScalar(k); w.add(m); g.add(w);
    cam.position.set(((box.min.x + box.max.x) / 2 - (foot.min.x + foot.max.x) / 2) * k, y + height * 0.72, 0);
    m.traverse((o) => {
      if (!o.isMesh) return;
      const old = o.material;
      o.material = new THREE.MeshStandardMaterial({ map: old.map, color: new THREE.Color(1.9, 1.9, 1.92), metalness: 1, roughness: 0.07, envMap: cubeRT.texture, envMapIntensity: 1.25, side: THREE.DoubleSide });
      // polished steel is a little cooler than what it mirrors, so the flower stays silver between pink sky and pink paving
      o.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'float grey = dot(outgoingLight, vec3(0.3, 0.59, 0.11)); outgoingLight = mix(outgoingLight, grey * vec3(0.99, 1.0, 1.04), 0.55);\n#include <opaque_fragment>'); };
      o.castShadow = o.receiveShadow = true; o.userData.keep = true;
      o.onBeforeRender = (r, scene) => {
        if (!dirty || busy) return;
        busy = true; dirty = false;
        const auto = r.shadowMap.autoUpdate, exp = r.toneMappingExposure; r.shadowMap.autoUpdate = false; g.visible = false;
        cam.update(r, scene);
        g.visible = true; r.shadowMap.autoUpdate = auto; r.toneMappingExposure = exp; busy = false;
      };
    });
    ready = dirty = true;
  }).catch((e) => console.warn('peony failed to load', e));
  let t0 = null;
  return {
    // the shops arrive one after another, so the mirror looks around again a few times
    update(t) { if (!ready) return; if (t0 === null) { t0 = t; later.push(1.5, 5, 12); } if (later.length && t - t0 > later[0]) { later.shift(); dirty = true; } },
    sky(k) { if (Math.abs(k - sky) > 0.24 || (k !== sky && (k === 0 || k === 1))) { sky = k; dirty = ready; } },
  };
}
