// Inside a brand shop. This file is the part every shop shares: the shell with its door, light, products with their
// price cards, taps, camera and movement. How a shop looks lives in interiors/<id>.js, which exports
//   look  - size, colours and light of the room
//   build(kit) - puts in walls, fixtures, shelves and posters with the helpers below (see makeKit)
// The room offers the same things to main.js as a village does (scene, camera, pickables, nav, follow, update),
// so walking, looking around and tapping work the same way in here.
import * as THREE from 'three';
import { mesh, box, rng, chibi, animateChibi } from '../common.js';
import { textCanvas } from '../seongsu/util.js';
import { NavGrid } from '../seongsu/nav.js';
import { BRANDS } from './brands.js';
import { productMesh, priceTag, shine } from './products.js';
import { softShadow, spot, twinkles, stockShelf, poster, mirrorFloor, edgeShade, std, glow, tex } from './display.js';
import { doorPair } from './door.js';
import * as demaf from './interiors/demaf.js';
import * as raume from './interiors/raume.js';
import * as cosrx from './interiors/cosrx.js';
import * as shaishaishai from './interiors/shaishaishai.js';
import * as muzigae from './interiors/muzigae.js';
import * as hince from './interiors/hince.js';

const INTERIORS = { demaf, raume, cosrx, shaishaishai, muzigae, hince };
const SERIF = '"Instrument Serif", "Cormorant Garamond", Georgia, serif', SANS = 'NanumSquare, Nunito, sans-serif';

// A flat sign drawn on a canvas; px = pixels per metre.
export function label(w, h, px, draw, o = {}) {
  const t = textCanvas(Math.round(w * px), Math.round(h * px), draw); t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, ...o }));
}

export function createRoom(id, { items, narrow = false, lite = false }) {
  const B = BRANDS[id], I = INTERIORS[id], L = I.look, { W, D, H } = L, r = rng(id.length * 17 + 3);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(L.sky ?? 0xffffff); scene.userData.exposure = L.exposure ?? 0.95; scene.userData.env = L.env ?? 0.5;
  const root = new THREE.Group(); scene.add(root);
  const pickables = [], blockers = [], ticks = [], shown = [];
  const nav = new NavGrid(-W / 2, -D / 2, W / 2, D / 2, 0.25);
  nav.rect(-W / 2 + 0.4, -D / 2 + 0.4, W / 2 - 0.4, D / 2 - 0.45, 0);
  const block = (x, z, rad, h) => { nav.disc(x, z, rad + 0.32, 1); if (h) blockers.push([x, z, rad, h]); };
  const invisible = new THREE.MeshBasicMaterial({ visible: false });

  // ----- light: a soft fill, one sun-like light with shadows; spotlights come from the interiors -----
  scene.add(new THREE.HemisphereLight(L.hemiTop ?? 0xffffff, L.hemiLow ?? 0xffffff, L.hemi));
  const sun = new THREE.DirectionalLight(L.sunColor ?? 0xfff6e6, L.sun); sun.position.set(...(L.sunAt || [2.6, 9, 5])); sun.target.position.set(0, 0, -1); sun.castShadow = true;
  sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 7, bottom: -7, near: 1, far: 22 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 6;
  scene.add(sun, sun.target);

  // ----- products -----
  const rank = (it) => { const i = B.heroes.findIndex((k) => it.handle === k || it.model === `${id}-${k}` || it.handle.includes(k)); return i < 0 ? 99 : i; };
  const list = items.map((it, i) => [it, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  const sparkle = [];

  const DW = 1.8, DH = 2.7;
  const kit = {
    THREE, id, B, L, W, D, H, DW, DH, root, scene, list, narrow, lite, r, nav, block, pickables, label, SERIF, SANS, std, glow, tex, softShadow, invisible,
    tick(fn) { ticks.push(fn); }, // fn(t, dt)
    // A group on a wall: x runs along the wall (left to right as you face it), y up, z out into the room.
    wall(side) { const g = new THREE.Group(); root.add(g); if (side === 'left') { g.position.x = -W / 2; g.rotation.y = Math.PI / 2; } else if (side === 'right') { g.position.x = W / 2; g.rotation.y = -Math.PI / 2; } else if (side === 'front') { g.position.z = D / 2; g.rotation.y = Math.PI; } else g.position.z = -D / 2; return g; },
    spot(from, to, o = {}) { return spot(root, from, to, o); },
    // Hero product number i (0 = best): big, sparkling, slowly turning, with a small price card beside it.
    // at = { x, y, z, ry, h, mw } and card = [x, y, z] of the price card, measured from the product.
    hero(i, at, card, { w = 0.56, sparks = 8, away = 1.7 } = {}) {
      const it = list[i]; if (!it) return null;
      const g = new THREE.Group(), ry = at.ry || 0; g.position.set(at.x, at.y, at.z); g.rotation.y = ry; root.add(g);
      const p = productMesh(it, at.h, at.mw); g.add(p);
      const tag = priceTag(it, { ink: B.ink, accent: B.accent, w }); tag.position.set(...card); g.add(tag);
      const ph = p.userData.h, pw = p.userData.w;
      const sh = softShadow(g, 0, 0, pw * 2.1, Math.min(pw, 0.7) * 2.1, 0.42, { y: 0.004 }); sh.renderOrder = 2;
      const hit = new THREE.Mesh(new THREE.BoxGeometry(Math.max(pw, 0.4) + Math.abs(card[0]) + 0.2, ph + 0.25, 0.7), invisible); hit.position.set(card[0] / 2, ph / 2, 0); hit.userData = { product: i }; g.add(hit); pickables.push(hit);
      sparkle.push({ x: at.x, y: at.y, z: at.z, w: Math.max(pw, 0.35), h: ph, d: Math.min(pw, 0.8) / 2 + 0.05, n: sparks });
      shown[i] = { item: it, slot: { ...at, hero: 1 }, g: p, tag, stand: new THREE.Vector3(at.x + Math.sin(ry) * away, 0, at.z + Math.cos(ry) * away), delay: 0.25 + Math.min(i, 9) * 0.12, hero: true };
      return shown[i];
    },
    // A stocked wall shelf in a wall group. Tapping a bay walks up to it and opens that product.
    // `opts.items` limits the products; every product gets a price card once, the other bays a small price chip.
    shelf(wall, opts) {
      const s = stockShelf(wall, opts.items || list, opts, B); s.group.position.set(opts.x || 0, 0, opts.z || 0.01); wall.updateWorldMatrix(true, true);
      const n = new THREE.Vector3(0, 0, 1).transformDirection(s.group.matrixWorld);
      for (const b of s.bays) {
        const i = list.indexOf(b.item), at = new THREE.Vector3(b.x, b.y, b.z / 2).applyMatrix4(s.group.matrixWorld), stand = at.clone().addScaledVector(n, b.z / 2 + 1.0).setY(0);
        const entry = { item: b.item, slot: { x: at.x, y: at.y, z: at.z, ry: 0 }, stand };
        if (!shown[i]) shown[i] = entry;
        const hit = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.z), invisible); hit.position.set(b.x, b.y + b.h / 2, b.z / 2); hit.userData = { product: i, at: entry }; s.group.add(hit); pickables.push(hit);
      }
      return s;
    },
    poster(wall, i, o) { const g = poster(wall, { product: list[i], ink: B.ink, ...o }); g.position.set(o.x || 0, o.y || 2.3, 0.01); if (list[i]) { const hit = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, 0.1), invisible); hit.userData = { product: i }; g.add(hit); pickables.push(hit); } return g; },
    sparkleAt(b) { sparkle.push(b); },
    blockWall(side, depth, from = -99, to = 99) { if (side === 'left') nav.rect(-W / 2, from, -W / 2 + depth, to, 1); else if (side === 'right') nav.rect(W / 2 - depth, from, W / 2, to, 1); else nav.rect(from, -D / 2, to, -D / 2 + depth, 1); },
    host: null,
  };

  // ----- shell: floor, walls, door -----
  const plane = (w, h, m, o) => mesh(new THREE.PlaneGeometry(w, h), m, { cast: false, parent: root, ...o });
  const M = I.materials ? I.materials(kit) : {};
  kit.M = M;
  plane(W, D, M.floor, { rx: -Math.PI / 2 });
  if (!lite && L.mirror) mirrorFloor(root, W, D, L.mirror);
  if (M.back) plane(W, H, M.back, { y: H / 2, z: -D / 2 });
  if (M.left) plane(D, H, M.left, { x: -W / 2, y: H / 2, ry: Math.PI / 2 });
  if (M.right) plane(D, H, M.right, { x: W / 2, y: H / 2, ry: -Math.PI / 2 });
  if (M.ceil) plane(W, D, M.ceil, { y: H, rx: Math.PI / 2 });
  for (const s of [-1, 1]) plane((W - DW) / 2, H, M.front, { x: s * (DW / 2 + (W - DW) / 4), y: H / 2, z: D / 2, ry: Math.PI });
  plane(DW, H - DH, M.front, { y: DH + (H - DH) / 2, z: D / 2, ry: Math.PI });
  edgeShade(root, W, D, H, L.shade ?? 0.3, L.shadeColor);
  mesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshBasicMaterial({ color: 0xf6fbff }), { y: 1.8, z: D / 2 + 1.4, ry: Math.PI, cast: false, parent: root }); // daylight outside
  const doors = doorPair({ w: DW, h: DH, color: L.door, style: id }); doors.group.position.set(0, 0, D / 2 - 0.04); doors.group.rotation.y = Math.PI; root.add(doors.group);
  const wayOut = label(1.5, 0.34, 220, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,.94)'; g.beginPath(); g.roundRect(0, 0, w, h, h / 2); g.fill(); g.fillStyle = B.ink; g.font = `900 34px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Back to Seongsu', w / 2, h / 2 + 2); });
  wayOut.position.set(0, DH + 0.35, D / 2 - 0.05); wayOut.rotation.y = Math.PI; root.add(wayOut);
  const exitHit = new THREE.Mesh(new THREE.BoxGeometry(DW + 0.4, DH + 0.8, 0.5), invisible); exitHit.position.set(0, DH / 2 + 0.3, D / 2); exitHit.userData = { exit: true }; root.add(exitHit); pickables.push(exitHit);

  I.build(kit);

  // ----- a person to talk to: tapping them opens the TikTok LIVE -----
  let host = null;
  if (kit.host) {
    const { x: hx, z: hz, ry = -0.35, look } = kit.host;
    host = chibi({ seed: 31, style: 'long', ...look }); host.scale.setScalar(1.3); host.position.set(hx, 0, hz); host.rotation.y = ry; root.add(host); block(hx, hz, 0.35, 0);
    softShadow(root, hx, hz, 1.3, 1.1, 0.4);
    const bub = textCanvas(420, 220, (g, w) => {
      g.fillStyle = '#DC1F26'; g.beginPath(); g.roundRect(6, 6, w - 12, 168, 46); g.fill(); g.beginPath(); g.moveTo(w / 2 - 26, 170); g.lineTo(w / 2, 212); g.lineTo(w / 2 + 26, 170); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(72, 62, 14, 0, 7); g.fill(); g.textBaseline = 'middle'; g.font = `900 60px ${SANS}`; g.fillText('TikTok LIVE', 100, 64, w - 130); g.font = `800 38px ${SANS}`; g.textAlign = 'center'; g.fillText('Tap me to watch', w / 2, 130);
    });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bub, toneMapped: false, transparent: true, depthTest: false })); sp.renderOrder = 9; sp.scale.set(...(narrow ? [0.98, 0.51, 1] : [1.15, 0.6, 1])); sp.position.set(hx, 2.42, hz); root.add(sp);
    ticks.push((t) => { sp.position.y = 2.42 + Math.sin(t * 0.9) * 0.05; animateChibi(host, t, 0); host.userData.arms[1].rotation.z = 2.3 + Math.sin(t * 7) * 0.32; });
    const hh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 0.9), invisible); hh.position.set(hx, 1.4, hz); hh.userData = { host: true }; root.add(hh); pickables.unshift(hh);
  }
  const tw = twinkles(root, sparkle, { color: L.spark ?? 0xffffff });

  // ----- camera: over the shoulder, always inside the room -----
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 80);
  const follow = { on: true, k: 1, yaw: 0, pitch: 0.54, dist: 4.6, yawGoal: 0, pitchGoal: 0.54, distGoal: 4.6, at: new THREE.Vector3(0, 0, D / 2 - 1) };
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), gp = new THREE.Vector3(), gl = new THREE.Vector3();
  let snap = true, age = 0;
  function goal() {
    const f = follow; f.distGoal = Math.min(6, Math.max(1.6, f.distGoal));
    const sx = Math.sin(f.yaw), cz = Math.cos(f.yaw), cp = Math.cos(f.pitch), sp = Math.sin(f.pitch), M = 0.3;
    let d = f.dist;
    if (sx) d = Math.min(d, ((sx > 0 ? W / 2 - M - f.at.x : f.at.x + W / 2 - M) / Math.abs(sx)) / cp);
    if (cz) d = Math.min(d, ((cz > 0 ? D / 2 - M - f.at.z : f.at.z + D / 2 - M) / Math.abs(cz)) / cp);
    for (let k = 0.7; k < d; k += 0.12) { const x = f.at.x + sx * cp * k, z = f.at.z + cz * cp * k, y = 1.4 + sp * k; if (blockers.some(([bx, bz, br, bh]) => y < bh && Math.hypot(x - bx, z - bz) < br + 0.25)) { d = k; break; } }
    d = Math.max(0.5, d);
    // close to a wall the camera rises a little, so it still looks over the head
    const lift = Math.max(0, 1 - d / 3.2) * 0.75;
    gp.set(f.at.x + sx * cp * d, Math.min((L.camTop ?? H) - 0.3, 1.4 + sp * d + lift), f.at.z + cz * cp * d);
    gl.set(f.at.x - sx * 3, 1.75 - (f.pitch - 0.54) * 6, f.at.z - cz * 3);
  }
  const ease = (x) => 1 - Math.pow(1 - x, 3), pop = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);
  return {
    scene, camera, pickables, nav, follow, doors, W, D, H, items: list, shown, isRoom: true, host,
    entry: new THREE.Vector3(0, 0, D / 2 - 0.5), inside: new THREE.Vector3(0, 0, 1.7), hostAt: host && new THREE.Vector3(host.position.x - 0.5, 0, host.position.z + 1.0),
    fit(w, h) { camera.aspect = w / h; camera.fov = h > w ? 60 : 48; camera.updateProjectionMatrix(); },
    focusOn() {}, setFollow(on, yaw) { if (yaw !== undefined) follow.yawGoal = yaw; }, zoomMap() {}, panMap() {}, mapZoom: 1,
    // start again from the doorway
    reset() { age = 0; snap = true; follow.yaw = follow.yawGoal = 0; follow.pitch = follow.pitchGoal = 0.54; follow.dist = follow.distGoal = 4.6; },
    ready() { age = 9; },
    update(dt, t) {
      age += dt; shine.value = t;
      shown.forEach((p, i) => { if (!p.hero) return; const k = pop((age - p.delay) / 0.55); p.g.scale.setScalar(Math.max(0.001, k)); p.tag.scale.setScalar(Math.max(0.001, pop((age - p.delay - 0.25) / 0.4))); p.g.rotation.y = Math.sin(t * 0.7 + i) * 0.32 + (1 - ease(Math.min(1, Math.max(0, (age - p.delay) / 1.1)))) * -2.2; });
      ticks.forEach((f) => f(t, dt)); tw.set(t);
      const ek = Math.min(1, dt * 6); let dy = follow.yawGoal - follow.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      follow.yaw += dy * ek; follow.pitch += (follow.pitchGoal - follow.pitch) * ek; follow.dist += (follow.distGoal - follow.dist) * ek;
      goal();
      if (snap) { pos.copy(gp); look.copy(gl); snap = false; } else { pos.lerp(gp, Math.min(1, dt * 5)); look.lerp(gl, Math.min(1, dt * 7)); }
      camera.position.copy(pos); camera.lookAt(look);
    },
    dispose() { scene.traverse((o) => { if (o.isMesh && !o.userData.keep && !shown.some((s) => s.g && s.g === o.parent)) o.geometry.dispose(); }); },
  };
}

