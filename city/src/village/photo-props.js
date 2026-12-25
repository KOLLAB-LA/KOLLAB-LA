// Photoreal street furniture (Dec 24 2026): lamp, bench and ferry are Higgsfield (Meshy v7) models, the ticket kiosk is built here
// after a Higgsfield picture. The ferry is used in every village; the rest only in Seongsu and Euljiro, the others keep the earlier props.
import * as THREE from 'three';
import { mat, box, mesh, C } from '../common.js';
import { textCanvas } from '../seongsu/util.js';
import { loadPhoto } from './photo-load.js';

export const street = { photo: false }; // each village sets this before it builds its streets

// All copies of one model in one place are drawn together. `spots` may still grow while the file loads.
const crowds = new WeakMap();
function crowd(parent, id, matrix, prepare) {
  let all = crowds.get(parent); if (!all) crowds.set(parent, all = {});
  let c = all[id]; if (!c) c = all[id] = { spots: [], meshes: [] };
  c.spots.push(matrix);
  loadPhoto(id).then((g) => {
    if (c.meshes.length && c.meshes[0].count === c.spots.length) return;
    for (const m of c.meshes) { parent.remove(m); m.dispose(); }
    c.meshes = []; g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      if (!o.material.userData.ready) { o.material.userData.ready = true; prepare(o.material); }
      const im = new THREE.InstancedMesh(o.geometry, o.material, c.spots.length), m = new THREE.Matrix4();
      c.spots.forEach((s, i) => im.setMatrixAt(i, m.multiplyMatrices(s, o.matrixWorld)));
      if (o.material.userData.follow) im.onBeforeRender = () => { o.material.emissiveIntensity = o.material.userData.follow.emissiveIntensity * 1.15; };
      im.castShadow = im.receiveShadow = im.userData.keep = true; im.computeBoundingSphere(); parent.add(im); c.meshes.push(im);
    });
  }).catch((e) => console.warn('street model failed to load', id, e));
}
const at = (x, y, z, ry, s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));

export function photoLamp(parent, x, z, h, haloMat, lampMat) {
  const H = h + 0.6; // the file is 1 tall
  const halo = new THREE.Sprite(haloMat); halo.position.set(x, H * 0.855, z); halo.scale.setScalar(1.6); halo.userData.keep = true; parent.add(halo);
  crowd(parent, 'lamp', at(x, 0, z, 0, H), (m) => {
    m.emissiveMap = m.map; m.emissive = new THREE.Color(0xffd9a0); m.userData.follow = lampMat; // only the pale glass lights up, the iron is dark in the picture
    m.metalness = 0.3; m.roughness = 0.55; m.roughnessMap = m.metalnessMap = null;
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= smoothstep(0.3, 0.6, emissiveColor.g);'); };
  });
  return halo;
}

export function photoBench(parent, x, z, ry, plaque) {
  const g = new THREE.Group(), k = 1.65; g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); // the file is 1 wide
  crowd(parent, 'bench', at(x, 0, z, ry, k), (m) => { m.metalness = 0; m.roughness = 0.75; m.roughnessMap = m.metalnessMap = null; });
  const u = k / 1.904, p = mesh(new THREE.PlaneGeometry(1.0 * u, 0.115 * u), new THREE.MeshStandardMaterial({ map: plaque, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), { y: 1.088 * u, z: -0.327 * u, parent: g, cast: false });
  p.rotation.x = -0.553; p.userData.keep = true;
  return g;
}

const flagTex = () => textCanvas(256, 128, (g, w, h) => { g.fillStyle = '#DC1F26'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '900 52px NanumSquare, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KOLLAB', w / 2, h / 2 + 2); });

// The boat points to +z like the earlier one. Places in metres, read off the model: deck = where the captain stands, mast = on the cabin roof.
const FERRY = { len: 7.8, y: -0.62, z: 0.6, mast: [0, 1.68, 1.5], deck: [0, 0.6, -0.9] };
export function photoFerry() {
  const g = new THREE.Group();
  loadPhoto('ferry').then((f) => {
    const m = f.scene.clone(true); m.scale.multiplyScalar(FERRY.len); m.rotation.y = Math.PI / 2; m.position.set(0, FERRY.y, FERRY.z);
    m.traverse((o) => { if (o.isMesh) { o.material.metalness = 0; o.material.roughness = 0.55; o.material.roughnessMap = o.material.metalnessMap = null; o.castShadow = o.receiveShadow = o.userData.keep = true; } });
    g.add(m);
  }).catch((e) => console.warn('street model failed to load ferry', e));
  const [x, y, z] = FERRY.mast;
  mesh(new THREE.CylinderGeometry(0.022, 0.03, 1.3, 8), mat(0xd3d3d3, { metalness: 0.8, roughness: 0.3 }), { x, y: y + 0.65, z, parent: g });
  const fl = mesh(new THREE.PlaneGeometry(0.8, 0.4), new THREE.MeshStandardMaterial({ map: flagTex(), side: THREE.DoubleSide, roughness: 0.8 }), { x: x + 0.42, y: y + 1.08, z, parent: g, cast: false });
  g.userData.flag = fl; g.userData.deck = FERRY.deck;
  g.traverse((o) => { if (o.isMesh) o.userData.keep = true; });
  return g;
}

// ---------- ticket kiosk: mint boards, white trim, scalloped gable, striped awning, wooden counter ----------
function boards(w, h, base, { seam = 'rgba(40,70,64,.55)', light = 'rgba(255,255,255,.35)', step = 26 } = {}) {
  return textCanvas(w, h, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += step) {
      g.fillStyle = `rgba(${x % 3 ? '255,255,255' : '30,60,55'},${0.03 + (x * 7 % 5) * 0.012})`; g.fillRect(x, 0, step, h);
      g.fillStyle = seam; g.fillRect(x, 0, 2, h); g.fillStyle = light; g.fillRect(x + 2, 0, 1.5, h);
    }
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(60,90,84,${(i % 7) * 0.008})`; g.fillRect((i * 97) % w, (i * 61) % h, 1, 20 + i % 40); }
    const s = g.createLinearGradient(0, h * 0.75, 0, h); s.addColorStop(0, 'rgba(60,50,40,0)'); s.addColorStop(1, 'rgba(60,50,40,.22)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  });
}
export function photoKiosk(g) {
  const W = 1.8, D = 1.4, H = 2.12, R = 0.72;
  const wall = new THREE.MeshStandardMaterial({ map: boards(512, 512, '#b9dcd2'), roughness: 0.8 }), white = mat(0xf7f7f5, { roughness: 0.6 }), dark = mat(0x23272a, { roughness: 0.15, metalness: 0.3 });
  const wood = new THREE.MeshStandardMaterial({ map: boards(256, 256, '#a06f45', { seam: 'rgba(70,40,20,.5)', light: 'rgba(255,220,170,.2)', step: 64 }), roughness: 0.7 });
  box(W + 0.04, 0.16, D + 0.04, wood, { y: 0.08, parent: g });
  box(W, H, D, wall, { y: 0.12 + H / 2, parent: g });
  const top = 0.12 + H, tri = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, R)]);
  const gable = new THREE.ExtrudeGeometry(tri, { depth: D, bevelEnabled: false }), uv = gable.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / W + 0.5, uv.getY(i) / H); gable.translate(0, 0, -D / 2);
  mesh(gable, wall, { y: top, parent: g });
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(0.11, H, 0.11, white, { x: x * (W / 2 - 0.03), y: 0.12 + H / 2, z: z * (D / 2 - 0.03), parent: g });
  for (const y of [0.22, 0.98]) box(W + 0.03, 0.09, D + 0.03, white, { y, parent: g });
  // roof with shingles and a scalloped white edge
  const shingle = new THREE.MeshStandardMaterial({ roughness: 0.9, map: textCanvas(256, 256, (c, w, h) => { c.fillStyle = '#5b6066'; c.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let k = -1; k < 8; k++) { const v = 84 + (r * 31 + k * 17 + 60) % 34; c.fillStyle = `rgb(${v},${v + 4},${v + 9})`; c.fillRect(k * 32 + (r % 2) * 16 + 1, r * 32 + 1, 30, 29); } }) });
  const ang = Math.atan2(R, W / 2), len = Math.hypot(R, W / 2) + 0.28, over = 0.24;
  for (const s of [-1, 1]) {
    const r = new THREE.Group(); r.position.set(0, top + R + 0.06, 0); r.rotation.z = -s * ang; g.add(r);
    box(len, 0.05, D + over * 2, white, { x: s * len / 2, y: -0.01, parent: r });
    box(len + 0.02, 0.03, D + over * 2 + 0.02, shingle, { x: s * len / 2, y: 0.03, parent: r });
    for (const z of [-1, 1]) {
      const sh = new THREE.Shape(); sh.moveTo(0, 0.03); sh.lineTo(len, 0.03); sh.lineTo(len, -0.1); const n = 8, st = len / n; for (let i = n; i > 0; i--) sh.quadraticCurveTo((i - 0.5) * st, -0.2, (i - 1) * st, -0.1); sh.closePath();
      const e = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false }); if (s < 0) e.scale(-1, 1, 1);
      const m = mesh(e, new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.6, side: THREE.DoubleSide }), { z: z * (D / 2 + over) - 0.017, parent: r }); m.castShadow = true;
    }
  }
  // serving window, counter and awning
  box(1.32, 0.92, 0.06, white, { y: 1.5, z: D / 2 + 0.01, parent: g });
  box(1.2, 0.8, 0.04, dark, { y: 1.5, z: D / 2 + 0.03, parent: g });
  box(1.5, 0.05, 0.3, wood, { y: 1.06, z: D / 2 + 0.16, parent: g });
  for (const x of [-0.6, 0.6]) box(0.05, 0.2, 0.18, wood, { x, y: 0.95, z: D / 2 + 0.1, parent: g });
  const stripes = textCanvas(512, 128, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#fbfaf8' : '#f0b3c2'; c.fillRect(i * w / 16, 0, w / 16, h); } const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(90,50,60,.18)'); s.addColorStop(0.3, 'rgba(90,50,60,0)'); c.fillStyle = s; c.fillRect(0, 0, w, h); });
  const aw = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.9, side: THREE.DoubleSide });
  mesh(new THREE.PlaneGeometry(1.56, 0.5), aw, { y: 2.03, z: D / 2 + 0.24, rx: -1.05, parent: g });
  const fr = new THREE.Shape(); fr.moveTo(-0.78, 0); fr.lineTo(0.78, 0); fr.lineTo(0.78, -0.07); for (let i = 16; i > 0; i--) fr.quadraticCurveTo(-0.78 + (i - 0.5) * 0.0975, -0.14, -0.78 + (i - 1) * 0.0975, -0.07); fr.closePath();
  const fg = new THREE.ShapeGeometry(fr), fu = fg.attributes.uv; for (let i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) / 1.56 + 0.5, 0.3);
  mesh(fg, aw, { y: 1.905, z: D / 2 + 0.455, parent: g });
  // side door
  box(0.05, 1.7, 0.72, white, { x: W / 2 + 0.01, y: 1.0, parent: g });
  box(0.04, 1.6, 0.62, mat(0xa9d1c6, { roughness: 0.7 }), { x: W / 2 + 0.025, y: 0.98, parent: g });
  mesh(new THREE.SphereGeometry(0.03, 10, 8), mat(C.silver || 0xd3d3d3, { metalness: 0.9, roughness: 0.25 }), { x: W / 2 + 0.07, y: 0.98, z: 0.24, parent: g });
}

// ---------- ground: real grass blades and stone grain over the painted ground ----------
const tile = (name) => { const t = new THREE.TextureLoader().load(`/tex/${name}_c.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
let grass = null, grain = null;
export function groundDetail(m) {
  grass = grass || tile('grass'); grain = grain || tile('stone');
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrass = { value: grass }; sh.uniforms.uGrain = { value: grain };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;').replace('#include <project_vertex>', '#include <project_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xz;');
    // a second, larger and turned copy hides the repeat; both are divided by their mean brightness
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround; uniform sampler2D uGrass, uGrain;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 p = vGround; vec2 q = mat2(0.8, -0.6, 0.6, 0.8) * p;
  float green = smoothstep(0.02, 0.12, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
  vec3 blades = mix(texture2D(uGrass, p / 2.3).rgb, texture2D(uGrass, q / 5.1).rgb, 0.4);
  float patchy = 0.86 + 0.28 * dot(texture2D(uGrass, q / 23.0).rgb, vec3(0.33)) / 0.198 * 0.5;
  vec3 lawn = blades * (dot(diffuseColor.rgb, vec3(0.33)) / 0.198) * patchy * 0.8;
  float g = mix(texture2D(uGrain, p / 1.4).g, texture2D(uGrain, q / 3.7).g, 0.4) / 0.680;
  diffuseColor.rgb = mix(diffuseColor.rgb * mix(1.0, g, 0.75), lawn, green); }`);
  };
  return m;
}
