// Shared frame for the riverside villages (Euljiro, Cheongdam, Jeju): sky and light, river, dock and ferry,
// KOLLAB staff, the whole-village camera and the walking camera, day/evening blending.
// Each village passes a build(ctx) function that adds its own ground, shops and props.
import { street } from './photo-props.js';
import { photoOn } from './photo-load.js';
import * as THREE from 'three';
import { mat, box, mesh, chibi, animateChibi } from '../common.js';
import { FlowerField, batchStatic, textCanvas } from '../seongsu/util.js';
import { glow, glass, W, D } from '../seongsu/buildings.js';
import { Trees, StringLights, dressStaff, lights, bulbMat } from '../seongsu/props.js';
import { buildRiver, ferry, RIVER_Z, DOCK, riverGlow } from '../seongsu/river.js';
import { skyDome, blendLook } from '../seongsu/sky.js';
import { NavGrid } from '../seongsu/nav.js';

export { RIVER_Z, DOCK };
const WATER_BLUE = new THREE.Color(0x3f8fb8);

// glowing bulb letters (big signs, marquees)
export function bulbLetters(text, w, h, { body = '#DC1F26', bg = null, font = 900, step = 11, bulb = 3.4, family = 'NanumSquare, Nunito, sans-serif' } = {}) {
  const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
  const tg = tmp.getContext('2d'); tg.fillStyle = '#fff'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
  let size = h * 0.9; tg.font = `${font} ${size}px ${family}`;
  while (tg.measureText(text).width > w * 0.92 && size > 10) { size -= 2; tg.font = `${font} ${size}px ${family}`; }
  tg.fillText(text, w / 2, h / 2 + size * 0.04);
  const data = tg.getImageData(0, 0, w, h).data;
  return textCanvas(w, h, (g) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = body; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = tg.font; g.fillText(text, w / 2, h / 2 + size * 0.04);
    if (!bulb) return;
    g.fillStyle = '#fff6dc'; g.shadowColor = 'rgba(255,220,150,1)'; g.shadowBlur = 8;
    for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
      if (data[((y | 0) * w + (x | 0)) * 4 + 3] > 160) { g.beginPath(); g.arc(x, y, bulb, 0, 7); g.fill(); }
    }
  });
}

// A lit sign material that follows day/evening.
export function signMat(tex, k = 0.6, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: k, roughness: 0.5, ...opts });
  glow.signs.push(m); return m;
}

// which trees and flowers of the plant library (src/flora) grow in each village
const PLANTS = {
  cheongdam: { trees: (x, z) => (z < -10 ? 'pine' : 'zelkova'), size: 0.6, flowers: ['rose_white', 'hydrangea', 'peony', 'rose_white'] },
  euljiro: { trees: ['ginkgo'], flowers: ['rose_red', 'cosmos', 'lavender'] },
  jeju: { trees: ['zelkova'], size: 0.56, flowers: ['hydrangea', 'cosmos', 'hydrangea', 'lavender'] },
};
export function makeVillage(CITY, build) {
  street.photo = photoOn && CITY.id === 'euljiro'; // photoreal street furniture: only Seongsu and Euljiro
  const scene = new THREE.Scene();
  const root = new THREE.Group(); scene.add(root);
  const flowers = new FlowerField(9000, PLANTS[CITY.id]?.flowers);
  const trees = new Trees(PLANTS[CITY.id] && { kinds: PLANTS[CITY.id].trees, size: PLANTS[CITY.id].size });
  const strings = new StringLights();
  const nav = new NavGrid(-34, -24, 34, RIVER_Z + 6.5, 0.5);
  const bulbs = [];
  const crowns = [];
  const shops = new Map();
  const updates = [];

  const sky = skyDome(); scene.add(sky.dome);
  scene.fog = new THREE.Fog(0xe4eef3, 70, 190);
  const hemi = new THREE.HemisphereLight(0xe3f1ff, 0xb7d3a4, 0.95); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3e0, 3.0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 32, bottom: -32, near: 1, far: 170 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const ctx = {
    scene, root, flowers, trees, strings, nav, bulbs, crowns, shops, updates, CITY,
    // register a built shop at (x, y, z) facing rotation ry (front = local +z)
    addShop(b, s, x, y, z, ry = 0) {
      b.group.position.set(x, y, z); b.group.rotation.y = ry;
      root.add(b.group); b.group.updateMatrixWorld(true);
      for (const [lx, ly, lz, w, d, kind] of b.flowers) { const p = new THREE.Vector3(lx, ly, lz); b.group.localToWorld(p); flowers.addRect(p.x, p.z, w, d, p.y, kind === 'roof' ? 10 : 130, s.slot * 31 + Math.round(lx * 10), undefined, ry); }
      const door = b.door.clone(); b.group.localToWorld(door);
      const hw = (b.w || W) / 2 + 0.35, hd = (b.d || D) / 2 + 0.35;
      const ex = Math.max(0, (b.back || 0) - (b.d || D) / 2); // photoreal houses reach further back
      nav.orect(x - Math.sin(ry) * ex / 2, z - Math.cos(ry) * ex / 2, hw, hd + ex / 2, ry, 1);
      shops.set(s.id, { ...b, shop: s, door, x, z, ry, labelPos: new THREE.Vector3(x, y + b.height + 1.2, z) });
    },
  };
  // open the promenade and the dock; villages open their own streets
  nav.rect(-34, 3.5, 34, RIVER_Z - 0.2, 0);
  const v = build(ctx) || {};

  // ----- river, dock, ferry -----
  const rv = buildRiver(root, flowers, strings, { name: CITY.name, places: CITY.villages.map((x) => x.name) });
  nav.rect(DOCK.x0 + 0.3, RIVER_Z - 0.4, DOCK.x1 - 0.2, DOCK.z1 - 0.4, 0);
  nav.orect(rv.kiosk.position.x, rv.kiosk.position.z, 1.1, 0.9, 0, 1);
  nav.disc(rv.signpost.position.x, rv.signpost.position.z, 0.35, 1);
  nav.rect(DOCK.x0 - 3.6 - 2.4, RIVER_Z - 1.4, DOCK.x0 - 3.6 + 2.4, RIVER_Z - 0.6, 1);
  const boat = ferry(); boat.position.set(DOCK.x1 + 1.6, -0.6, DOCK.z0 + 3.4); scene.add(boat);
  const boatHome = boat.position.clone();
  const invisible = () => Object.assign(new THREE.MeshBasicMaterial(), { visible: false });
  const boatHit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.5, 7.4), invisible());
  boatHit.userData = { dock: true }; boat.add(boatHit); boatHit.position.y = 1.0;
  const dockHit = new THREE.Mesh(new THREE.BoxGeometry(DOCK.x1 - DOCK.x0 + 1, 3, DOCK.z1 - DOCK.z0 + 1), invisible());
  dockHit.position.set((DOCK.x0 + DOCK.x1) / 2, 1.5, (DOCK.z0 + DOCK.z1) / 2); dockHit.userData = { dock: true }; scene.add(dockHit);

  // ----- KOLLAB staff -----
  const staff = [];
  const mkStaff = (seed, x, z, ry, parent = scene) => {
    const c = dressStaff(chibi({ seed, shirt: 0x111111, pants: 0x111111, shoes: 0x111111, skin: [0xffd9bf, 0xf2c3a0, 0xd9a47e][seed % 3] }));
    c.position.set(x, parent === scene ? 0.05 : 0, z); c.rotation.y = ry; c.scale.setScalar(1.05); parent.add(c); staff.push(c); return c;
  };
  mkStaff(27, DOCK.x1 - 0.8, DOCK.z0 + 2.2, -0.6);
  mkStaff(28, DOCK.x0 + 2.0, DOCK.z0 + 4.4, 0.4);
  const captain = mkStaff(29, -0.4, 0.4, Math.PI * 0.85, boat); captain.position.y = 0.38; captain.position.z = 1.3; if (boat.userData.deck) captain.position.set(...boat.userData.deck);
  nav.disc(DOCK.x1 - 0.8, DOCK.z0 + 2.2, 0.4, 1); nav.disc(DOCK.x0 + 2.0, DOCK.z0 + 4.4, 0.4, 1);

  // ----- instanced bits and batching -----
  trees.build(root);
  flowers.build(root);
  strings.build(root);
  if (bulbs.length) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), bulbMat(), bulbs.length);
    const m4 = new THREE.Matrix4(); bulbs.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, m4); });
    root.add(im);
  }
  batchStatic(root);

  const board = v.board;
  const clocks = v.clocks || [];
  const pickables = [...[...shops.values()].map((s) => s.hit), boatHit, dockHit];
  if (board) {
    pickables.push(...board.pickables);
    const boardHit = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.0, 0.6), invisible());
    boardHit.position.set(0, 2.9, 0); boardHit.userData = { board: true }; board.group.add(boardHit); pickables.push(boardHit);
  }
  const heightAt = v.heightAt || (() => 0);
  const flatHit = (ray) => { const o = ray.ray.origin, d = ray.ray.direction; if (d.y >= -1e-4) return null; const t = -o.y / d.y; return new THREE.Vector3(o.x + d.x * t, 0, o.z + d.z * t); };

  // ----- camera -----
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 700);
  const view = { target: new THREE.Vector3(), pos: new THREE.Vector3(), base: null, focus: null, fov: 30, fogNear: 70, fogFar: 190, zoom: 1, pan: new THREE.Vector3() };
  // yaw/pitch/dist are where the camera is; the *Goal values are where the visitor asked it to go (eased, never snapped)
  const follow = { on: false, k: 1, yaw: 0, pitch: 0.27, dist: 6.5, yawGoal: 0, pitchGoal: 0.27, distGoal: 6.5, at: new THREE.Vector3(), from: null, portrait: false };
  const colliders = pickables.filter((m) => m.userData.shop);
  const camRay = new THREE.Raycaster();
  const fitPts = [];
  for (const s of shops.values()) {
    const hw = (s.w || W) / 2, hd = (s.d || D) / 2, c = Math.cos(s.ry), sn = Math.sin(s.ry), y = s.group.position.y;
    for (const [dx, dz] of [[-hw, -hd], [hw, -hd], [-hw, hd + 1], [hw, hd + 1]]) fitPts.push(new THREE.Vector3(s.x + dx * c + dz * sn, y, s.z - dx * sn + dz * c), new THREE.Vector3(s.x + dx * c + dz * sn, y + 7, s.z - dx * sn + dz * c));
  }
  fitPts.push(new THREE.Vector3(DOCK.x1 + 3.2, 0, DOCK.z1 + 0.5), new THREE.Vector3(-28, 0, RIVER_Z + 1.5), new THREE.Vector3(28, 0, RIVER_Z + 1.5), ...(v.fitPts || []));
  function fit(w, h) {
    camera.aspect = w / h;
    const portrait = h > w;
    camera.fov = portrait ? 34 : 30; view.fov = camera.fov; follow.portrait = portrait;
    camera.updateProjectionMatrix();
    const pitch = portrait ? 1.22 : (v.pitch || 0.62);
    const yaw = portrait ? (v.yawPortrait || 0) : (v.yaw || 0);
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const target = new THREE.Vector3(0, 0, 1.0);
    const topMargin = portrait ? 0.78 : 0.84, botMargin = portrait ? -0.6 : -0.92, side = portrait ? 1.0 : 0.97;
    let dist = 60;
    const p2 = new THREE.Vector3();
    for (let iter = 0; iter < 4; iter++) {
      let lo = 10, hi = 400;
      for (let i = 0; i < 30; i++) {
        dist = (lo + hi) / 2;
        camera.position.copy(target).addScaledVector(dir, dist); camera.lookAt(target); camera.updateMatrixWorld(true);
        let ok = true;
        for (const p of fitPts) { p2.copy(p).project(camera); if (p2.x < -side || p2.x > side || p2.y > topMargin || p2.y < botMargin) { ok = false; break; } }
        if (ok) hi = dist; else lo = dist;
      }
      dist = hi;
      camera.position.copy(target).addScaledVector(dir, dist); camera.lookAt(target); camera.updateMatrixWorld(true);
      let minY = 9, maxY = -9, minX = 9, maxX = -9;
      for (const p of fitPts) { p2.copy(p).project(camera); minY = Math.min(minY, p2.y); maxY = Math.max(maxY, p2.y); minX = Math.min(minX, p2.x); maxX = Math.max(maxX, p2.x); }
      const offY = ((topMargin + botMargin) / 2 - (minY + maxY) / 2), offX = -(minX + maxX) / 2;
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const scale = dist * Math.tan(camera.fov * Math.PI / 360);
      const fwd = new THREE.Vector3(up.x, 0, up.z).normalize();
      target.addScaledVector(fwd, -offY * scale / Math.max(0.3, Math.sin(pitch)));
      target.addScaledVector(right, -offX * scale * camera.aspect);
    }
    view.base = { target: target.clone(), pos: camera.position.clone() };
    view.fogNear = dist * 1.5; view.fogFar = dist * 4.5;
    if (!follow.on) { scene.fog.near = view.fogNear; scene.fog.far = view.fogFar; }
    if (follow.on) return;
    if (!view.focus) { view.target.copy(target); view.pos.copy(camera.position); }
  }
  function clampPan() {
    const lim = 34 * (1 - view.zoom) + 2;
    view.pan.x = THREE.MathUtils.clamp(view.pan.x, -lim, lim); view.pan.z = THREE.MathUtils.clamp(view.pan.z, -lim, lim * 0.6);
  }
  function setFollow(on, yaw) {
    if (on === follow.on) { if (yaw !== undefined) follow.yawGoal = yaw; return; }
    follow.on = on; follow.k = 0;
    follow.from = { pos: camera.position.clone(), target: view.target.clone(), fov: camera.fov };
    if (yaw !== undefined) follow.yaw = follow.yawGoal = yaw;
    view.zoom = 1; view.pan.set(0, 0, 0);
    if (!on) { view.focus = null; camera.fov = view.fov; camera.updateProjectionMatrix(); scene.fog.near = view.fogNear; scene.fog.far = view.fogFar; }
  }
  const fT = new THREE.Vector3(), fP = new THREE.Vector3(), fD = new THREE.Vector3();
  function followGoal() {
    const dist = follow.dist * (follow.portrait ? 1.2 : 1);
    fT.copy(follow.at); fT.y += 1.5;
    fD.set(Math.sin(follow.yaw) * Math.cos(follow.pitch), Math.sin(follow.pitch), Math.cos(follow.yaw) * Math.cos(follow.pitch));
    camRay.set(fT, fD); camRay.far = dist;
    const hit = camRay.intersectObjects(colliders, false)[0];
    let near = hit ? hit.distance : dist;
    for (const [c, r] of crowns) {
      const ox = fT.x - c.x, oy = fT.y - c.y, oz = fT.z - c.z;
      const b = ox * fD.x + oy * fD.y + oz * fD.z, cc = ox * ox + oy * oy + oz * oz - r * r, disc = b * b - cc;
      if (disc < 0 || cc < 0) continue;
      const t0 = -b - Math.sqrt(disc);
      if (t0 > 0 && t0 < near) near = t0;
    }
    const d = near < dist ? Math.max(1.6, near - 0.4) : dist;
    fP.copy(fT).addScaledVector(fD, d);
    const floor = heightAt(fP.x, fP.z) + 0.6;
    if (fP.y < floor) fP.y = floor;
  }

  let skyK = 0, skyTo = 0;
  function applyLook(k) {
    const L = blendLook(k);
    sky.uniforms.top.value.copy(L.top); sky.uniforms.mid.value.copy(L.mid); sky.uniforms.horizon.value.copy(L.horizon); sky.uniforms.cloudCol.value.copy(L.cloud);
    scene.fog.color.copy(L.fog);
    hemi.color.copy(L.hemiSky); hemi.groundColor.copy(L.hemiGround); hemi.intensity = L.hemi;
    sun.color.copy(L.sun); sun.intensity = L.sunI; sun.position.set(...L.sunPos);
    scene.environmentIntensity = L.env;
    rv.water.color.copy(L.water).lerp(WATER_BLUE, 0.85); // keep the river blue at sunset (no pink)
    glow.interior.forEach((m) => (m.emissiveIntensity = L.interior * (m.userData.mult || 1)));
    [...glow.signs, ...riverGlow.signs].forEach((m) => (m.emissiveIntensity = L.signs * 1.25));
    if (lights.lamp) lights.lamp.emissiveIntensity = L.lamp;
    if (lights.bulbs) lights.bulbs.emissiveIntensity = L.bulbs * 1.2;
    if (lights.halo) lights.halo.opacity = Math.max(0, (k - 0.2) / 0.8) * 0.85;
    clocks.forEach((c) => (c.faceM.emissiveIntensity = 0.1 + k * 0.6));
    glass().iridescence = L.iridescence;
    scene.userData.exposure = L.exposure;
    if (v.look) v.look(k, L);
  }
  applyLook(0);

  let ride = null, adT = 0;
  return {
    scene, camera, pickables, shops, board, clocks, nav, boat, staff, heightAt, groundHit: v.groundHit || flatHit,
    dockPoint: new THREE.Vector3(DOCK.x1 - 0.6, 0.05, DOCK.z0 + 3.4),
    boardPoint: v.boardPoint || new THREE.Vector3(0, 0, 6),
    arrival: new THREE.Vector3((DOCK.x0 + DOCK.x1) / 2 - 0.6, 0.05, DOCK.z0 + 1.4),
    walkStart: v.walkStart || new THREE.Vector3(0, 0, 6),
    walkStartYaw: v.walkStartYaw ?? Math.PI,
    fit, focusOn(p) { view.focus = p ? p.clone() : null; },
    // map zoom: k < 1 zooms in toward the ground point `at` (keeps that point under the fingers)
    zoomMap(k, at) {
      const z0 = view.zoom, z1 = THREE.MathUtils.clamp(z0 * k, 0.3, 1);
      if (z1 === z0) return;
      if (at) { const c = view.base.target.clone().add(view.pan); view.pan.addScaledVector(at.clone().sub(c), 1 - z1 / z0); view.pan.y = 0; }
      view.zoom = z1; if (z1 >= 0.999) view.pan.multiplyScalar(0);
      clampPan();
    },
    panMap(dx, dz) { view.pan.x += dx; view.pan.z += dz; clampPan(); },
    get mapZoom() { return view.zoom; }, sail(done) { ride = { t: 0, done }; }, setFollow, follow,
    setSky(mode, instant = false) { skyTo = mode === 'evening' ? 1 : 0; if (instant) { skyK = skyTo; applyLook(skyK); } },
    get skyK() { return skyK; },
    update(dt, t) {
      if (skyK !== skyTo) { skyK += Math.sign(skyTo - skyK) * Math.min(Math.abs(skyTo - skyK), dt / 4); applyLook(skyK); }
      sky.uniforms.shift.value = t * 0.004;
      if (board) board.update(dt, t);
      rv.water.normalMap.offset.set(t * 0.01, t * 0.006);
      for (const s of shops.values()) s.blink(t);
      adT += dt; if (adT > 4) { adT = 0; for (const s of shops.values()) s.nextAd(); }
      for (const f of updates) f(dt, t);
      if (ride) {
        ride.t += dt;
        const k = Math.min(1, ride.t / 3.2), e = k * k * (3 - 2 * k);
        boat.position.x = boatHome.x + e * 34; boat.position.z = boatHome.z + Math.sin(e * Math.PI) * 2.5; boat.rotation.y = Math.PI / 2 * Math.min(1, k * 2.5);
        if (k >= 1) { const d = ride.done; ride = null; d && d(); }
      } else {
        boat.position.y = boatHome.y + Math.sin(t * 1.3) * 0.05; boat.rotation.z = Math.sin(t * 1.1) * 0.015;
      }
      boat.userData.flag.rotation.y = Math.sin(t * 3) * 0.2;
      staff.forEach((c, i) => { animateChibi(c, t + i, 0); const arm = c.userData.arms[1]; arm.rotation.z = c.userData.waving ? 2.4 + Math.sin(t * 8) * 0.35 : 0.12; });
      if (follow.on) {
        // ease the camera toward where the visitor turned / zoomed it: smooth, no sudden swings
        const ek = Math.min(1, dt * 6);
        let dy = follow.yawGoal - follow.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        follow.yaw += dy * ek; follow.pitch += (follow.pitchGoal - follow.pitch) * ek; follow.dist += (follow.distGoal - follow.dist) * ek;
        followGoal();
        const fov = follow.portrait ? 58 : 48;
        if (follow.k < 1) {
          follow.k = Math.min(1, follow.k + dt / 2.6);
          const e = follow.k * follow.k * (3 - 2 * follow.k);
          view.pos.copy(follow.from.pos).lerp(fP, e);
          view.pos.y += Math.sin(e * Math.PI) * 4;
          view.target.copy(follow.from.target).lerp(fT, e);
          camera.fov = follow.from.fov + (fov - follow.from.fov) * e;
          scene.fog.near = view.fogNear + (28 - view.fogNear) * e; scene.fog.far = view.fogFar + (130 - view.fogFar) * e;
        } else {
          view.pos.lerp(fP, Math.min(1, dt * 5)); view.target.lerp(fT, Math.min(1, dt * 7));
          camera.fov = fov; scene.fog.near = 28; scene.fog.far = 130;
        }
        camera.updateProjectionMatrix();
        camera.position.copy(view.pos); camera.lookAt(view.target);
        return;
      }
      if (follow.k < 1 && follow.from) {
        follow.k = Math.min(1, follow.k + dt / 1.8);
        const e = follow.k * follow.k * (3 - 2 * follow.k);
        view.pos.copy(follow.from.pos).lerp(view.base.pos, e); view.target.copy(follow.from.target).lerp(view.base.target, e);
        camera.fov = follow.from.fov + (view.fov - follow.from.fov) * e; camera.updateProjectionMatrix();
        camera.position.copy(view.pos); camera.lookAt(view.target);
        return;
      }
      // map view: pinch / wheel zoom (view.zoom < 1 = closer) and one-finger pan when zoomed in
      const baseT = view.base.target.clone().add(view.pan);
      const goalT = view.focus ? baseT.clone().lerp(view.focus, 0.15) : baseT;
      const goalP = view.base.pos.clone().sub(view.base.target).multiplyScalar(view.zoom * (view.focus ? 0.93 : 1)).add(goalT);
      view.target.lerp(goalT, Math.min(1, dt * 3)); view.pos.lerp(goalP, Math.min(1, dt * 3));
      camera.position.copy(view.pos); camera.lookAt(view.target);
    },
    resetBoat() { boat.position.copy(boatHome); boat.rotation.set(0, 0, 0); },
  };
}

export { mat, box, mesh };
