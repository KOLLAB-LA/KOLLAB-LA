// Photoreal shop buildings for Seongsu and Euljiro (Dec 24 2026).
// Every house is one 3D model made with Higgsfield (concept picture -> Meshy v7 image-to-3D) and lightened by tools/shops/build.mjs,
// which leaves each file with its front wall at z = 0, the ground at y = 0 and a width of 1.
// The name boards on the models are blank on purpose: names, logos, LIVE ON, screens and opening doors are added here.
import * as THREE from 'three';
import { mat, box, mesh } from '../common.js';
import { textCanvas } from '../seongsu/util.js';
import { glow, glass, liveSign, screenTex, finish, W, D } from '../seongsu/buildings.js';
import { logoPlane } from '../seongsu/fronts-makeup.js';
import { doorPair } from '../shops3d/door.js';
import { loadPhoto, photoOn } from './photo-load.js';
import { letters } from './photo-letters.js';
import { SPECS } from './photo-specs.js';

export { loadPhoto };
export const photoEnabled = (id) => !!SPECS[id] && photoOn;

const MAXWIN = 9;
// The shop windows are part of the model's picture. Inside the window areas of a shop this turns them into lit rooms:
// a warmer, deeper picture that glows, more so in the evening.
function litWindows(m, group, S) {
  const rects = Array.from({ length: MAXWIN }, (_, i) => new THREE.Vector4(...(S.win?.[i] || [0, 0, 0, 0])));
  const u = { uWin: { value: rects }, uInv: { value: new THREE.Matrix4() }, uGlassZ: { value: S.glassZ ?? -0.12 }, uTint: { value: new THREE.Color(...(S.tint || [1, 0.84, 0.62])) }, uRoom: { value: S.room ?? 17 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uInv; varying vec3 vShop; varying float vFace;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvShop = (uInv * modelMatrix * vec4(transformed, 1.0)).xyz; vFace = normalize(mat3(uInv) * mat3(modelMatrix) * objectNormal).z;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform vec4 uWin[${MAXWIN}]; uniform float uGlassZ, uRoom; uniform vec3 uTint; varying vec3 vShop; varying float vFace;
float inWindow() { float k = 0.0; for (int i = 0; i < ${MAXWIN}; i++) { vec4 r = uWin[i]; if (r.z > r.x && vShop.x > r.x && vShop.x < r.z && vShop.y > r.y && vShop.y < r.w) k = 1.0; }
  return k * (1.0 - smoothstep(uGlassZ, uGlassZ + 0.03, vShop.z)) * step(-0.6, vFace); }`)
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat kWin = inWindow(); diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(1.3)) * uTint * 0.8, kWin);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(vec3(1.0), uTint * uRoom / (1.0 + 5.0 * max(emissiveColor.r, max(emissiveColor.g, emissiveColor.b))), kWin);');
  };
  m.customProgramCacheKey = () => 'photo-shop';
  return (at) => { group.updateWorldMatrix(true, false); u.uInv.value.copy(group.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(0, 0, at)).invert(); };
}

// Warm light behind an opening door.
function doorway([a, b, c]) {
  return textCanvas(256, 384, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h * 0.5, h * 0.7); gr.addColorStop(0, a); gr.addColorStop(0.5, b); gr.addColorStop(1, c); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = c; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.3, h * 0.74); g.lineTo(w * 0.7, h * 0.74); g.lineTo(w, h); g.fill();
  });
}

// Builds one shop. Same return shape as shopBuilding() / hongdaeShop().
export function photoShop(shop, opts = {}) {
  const S = SPECS[shop.id], w = S.w || W, fz = S.front ?? D / 2, name = shop.brand || shop.name;
  const group = new THREE.Group(), face = new THREE.Group(); // `face` = everything on the front; hidden until the house is there
  face.position.z = fz; face.visible = false; face.userData.keep = true; group.add(face);
  const put = (o, x, y, z) => { o.position.set(x, y, z); face.add(o); return o; };

  if (S.sign) {
    const s = S.sign;
    if (s.logo) put(logoPlane(s.w, s.h, s.logo, s.color, s.lit === false ? {} : { emissiveIntensity: 0.7 }), s.x || 0, s.y, s.z + 0.02);
    else put(letters(S, name), s.x || 0, s.y, s.z);
    if (s.logo && s.lit !== false) glow.signs.push(face.children[face.children.length - 1].material);
  }
  const ls = liveSign(), [lx, ly, lz, lk = 1] = S.live;
  const live = box(0.78 * lk, 0.29 * lk, 0.05, new THREE.MeshStandardMaterial({ map: ls.off, roughness: 0.5 }), { x: lx, y: ly, z: lz + 0.03, parent: face });
  const [sx, sy, sz, sk = 1] = S.screen;
  box(0.4 * sk, 0.76 * sk, 0.05, mat(0x111111, { roughness: 0.3, metalness: 0.4 }), { x: sx, y: sy, z: sz + 0.02, parent: face });
  const screen = mesh(new THREE.PlaneGeometry(0.34 * sk, 0.68 * sk), new THREE.MeshBasicMaterial({ map: screenTex(name, shop.slot % 3), toneMapped: false }), { x: sx, y: sy, z: sz + 0.05, cast: false, parent: face });
  // real glass over the painted windows, for the reflections
  for (const [x0, y0, x1, y1] of (S.win || []).slice(0, S.panes ?? 3)) { const p = mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), glass(), { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (S.glassZ ?? -0.12) + 0.012, cast: false, receive: false, parent: face }); p.renderOrder = 3; }

  let doors = null;
  if (S.door) {
    const d = S.door, dg = put(new THREE.Group(), d.x || 0, 0.03, d.z);
    mesh(new THREE.PlaneGeometry(d.w, d.h), new THREE.MeshBasicMaterial({ map: doorway(d.light), toneMapped: false }), { y: d.h / 2, cast: false, receive: false, parent: dg });
    const fr = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.4, metalness: d.metal || 0 });
    for (const s of [-1, 1]) box(0.07, d.h + 0.07, 0.1, fr, { x: s * (d.w / 2 + 0.035), y: (d.h + 0.07) / 2, z: 0.03, parent: dg });
    box(d.w + 0.14, 0.08, 0.1, fr, { y: d.h + 0.04, z: 0.03, parent: dg });
    doors = doorPair({ w: d.w, h: d.h, color: d.color, style: d.style, out: true }); doors.group.position.z = 0.06; dg.add(doors.group);
  }
  if (S.extra) S.extra(face, put, shop);

  loadPhoto(shop.id).then((g) => {
    const m = g.scene.clone(true); m.scale.multiplyScalar(w); m.position.z = fz; m.userData.keep = true;
    let place = null;
    m.traverse((o) => {
      if (!o.isMesh) return;
      const mt = o.material = o.material.clone(); // each shop has its own windows
      mt.map.anisotropy = 8; mt.side = THREE.FrontSide; mt.metalness = 0; mt.roughness = S.rough ?? 0.82; mt.envMapIntensity = 1;
      mt.emissiveMap = mt.map; mt.emissive = new THREE.Color(0xffffff); mt.emissiveIntensity = 0.06; mt.userData.mult = S.mult ?? 0.16;
      place = litWindows(mt, group, S); glow.interior.push(mt);
      o.castShadow = o.receiveShadow = o.userData.keep = true;
    });
    group.add(m); place(fz); face.visible = true;
    if (opts.onLoad) opts.onLoad();
  }).catch((e) => console.warn('shop model failed to load', shop.id, e));

  const depth = S.depth || 5.6;
  // floor of the shop, seen through the open windows
  const fl = new THREE.MeshStandardMaterial({ color: S.floor || 0xb98f68, roughness: 0.5, emissive: S.floor || 0xb98f68, emissiveIntensity: 0.05 }); fl.userData.mult = 0.12; glow.interior.push(fl);
  mesh(new THREE.PlaneGeometry(w - 0.4, depth - 0.5), fl, { y: 0.03, z: -(depth - 0.5) / 2 - 0.12, rx: -Math.PI / 2, cast: false, parent: face });
  const b = finish(group, shop, S.top, { live, ls, screen, flowers: [], popupY: null }, { w, d: D, x: S.hitX || 0 });
  return { ...b, w, back: depth - fz, ...(S.doorX ? { door: new THREE.Vector3(S.doorX, 0, fz + 1.35) } : {}), ...(doors ? { setDoor: doors.set, depth: 1.15 + (S.door.deeper || 0), nextAd() {} } : {}) };
}
