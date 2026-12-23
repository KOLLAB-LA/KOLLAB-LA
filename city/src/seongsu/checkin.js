// The KOLLAB check-in zone: a desk with a host, a lit sign and a ring on the ground to stand on.
// Local space: the visitor comes from +z, the host stands behind the desk at -z.
import * as THREE from 'three';
import { box, cyl, ball, mat, mesh, canvasTex, C } from '../common.js';
import { plant, floraOn } from '../flora/index.js';

export function checkinZone(parent, x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const black = mat(0x0a0a0a, { roughness: 0.28 }), white = mat(0xffffff, { roughness: 0.35 }), red = mat(C.red, { roughness: 0.45 }), silver = mat(0xd3d3d3, { metalness: 0.9, roughness: 0.22 });
  const W = 1.7, RING = new THREE.Vector3(0, 0, 1.3);
  // desk
  box(W, 0.92, 0.46, black, { y: 0.46, parent: g }); box(W + 0.1, 0.05, 0.56, white, { y: 0.945, parent: g });
  box(W + 0.02, 0.05, 0.48, red, { y: 0.1, parent: g });
  const front = canvasTex(1024, 480, (c, w, h) => {
    c.fillStyle = '#0A0A0A'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fff'; c.font = '150px "Instrument Serif", serif'; const a = 'Check ', b = 'in.'; const wa = c.measureText(a).width; c.font = 'italic 150px "Instrument Serif", serif'; const wb = c.measureText(b).width; const x0 = (w - wa - wb) / 2;
    c.textAlign = 'left'; c.font = '150px "Instrument Serif", serif'; c.fillText(a, x0, h * 0.42); c.fillStyle = '#DC1F26'; c.font = 'italic 150px "Instrument Serif", serif'; c.fillText(b, x0 + wa, h * 0.42);
    c.textAlign = 'center'; c.fillStyle = '#D3D3D3'; c.font = '800 42px NanumSquare, Nunito, sans-serif'; c.fillText('KOLLAB CITY', w / 2, h * 0.76);
  });
  const lit = (map, k) => { const m = new THREE.MeshStandardMaterial({ map, roughness: 0.4, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: k }); return m; };
  mesh(new THREE.PlaneGeometry(W - 0.1, 0.74), lit(front, 0.35), { y: 0.52, z: 0.236, cast: false, parent: g });
  // sign on two silver posts behind the host
  for (const sd of [-1, 1]) { cyl(0.028, 0.028, 2.3, silver, { x: sd * 0.86, y: 1.15, z: -0.86, parent: g }, 12); cyl(0.13, 0.15, 0.04, silver, { x: sd * 0.86, y: 0.02, z: -0.86, parent: g }, 20); }
  const top = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#DC1F26'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 128px NanumSquare, Nunito, sans-serif'; c.fillText('CHECK-IN', w / 2, h * 0.53);
  });
  const signs = [lit(top, 0.4)];
  box(1.84, 0.48, 0.08, black, { y: 2.24, z: -0.86, parent: g });
  for (const sd of [1, -1]) mesh(new THREE.PlaneGeometry(1.76, 0.4), signs[0], { y: 2.24, z: -0.86 + sd * 0.043, ry: sd > 0 ? 0 : Math.PI, cast: false, parent: g });
  box(0.9, 0.3, 0.5, black, { x: -0.1, y: 0.15, z: -0.52, parent: g }); // step for the host
  // tablet and a vase of roses on the desk
  const scr = canvasTex(256, 176, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#DC1F26'; c.lineWidth = 16; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.arc(w / 2, h / 2, 58, 0, 7); c.stroke(); c.beginPath(); c.moveTo(w / 2 - 26, h / 2 + 2); c.lineTo(w / 2 - 6, h / 2 + 22); c.lineTo(w / 2 + 30, h / 2 - 20); c.stroke(); });
  const tab = new THREE.Group(); tab.position.set(0.34, 1.08, 0.06); tab.rotation.x = -0.5; g.add(tab);
  box(0.36, 0.25, 0.02, black, { parent: tab }); mesh(new THREE.PlaneGeometry(0.33, 0.22), lit(scr, 0.5), { z: 0.012, cast: false, parent: tab });
  cyl(0.075, 0.055, 0.17, white, { x: -0.55, y: 1.05, parent: g }, 18);
  if (floraOn()) plant(g, [{ sp: 'rose_red', x: -0.55, y: 1.08, z: 0, s: 0.46 }]).catch(() => {}); else ball(0.14, red, { x: -0.55, y: 1.24, parent: g });
  // silver posts with a red rope either side of the ring
  const ropes = [];
  for (const sd of [-1, 1]) {
    const a = new THREE.Vector3(sd * 1.22, 0.86, 0.5), b = new THREE.Vector3(sd * 1.22, 0.86, 1.9);
    for (const p of [a, b]) { cyl(0.024, 0.024, 0.9, silver, { x: p.x, y: 0.45, z: p.z, parent: g }, 10); cyl(0.13, 0.15, 0.035, silver, { x: p.x, y: 0.018, z: p.z, parent: g }, 18); ball(0.045, silver, { x: p.x, y: 0.93, z: p.z, parent: g }, 10); }
    mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, new THREE.Vector3(a.x, 0.42, 1.2), b), 18, 0.026, 8), red, { parent: g });
    ropes.push([a, b]);
  }
  // ring to stand on
  const floor = canvasTex(512, 512, (c, w) => {
    const m = w / 2; c.fillStyle = '#0A0A0A'; c.beginPath(); c.arc(m, m, m - 4, 0, 7); c.fill(); c.strokeStyle = '#DC1F26'; c.lineWidth = 20; c.beginPath(); c.arc(m, m, m - 26, 0, 7); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 22; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(m - 62, m - 34); c.lineTo(m - 16, m + 14); c.lineTo(m + 70, m - 78); c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 46px NanumSquare, Nunito, sans-serif'; c.fillText('STAND HERE', m, m + 106);
  });
  const disc = mesh(new THREE.CircleGeometry(0.86, 48), new THREE.MeshStandardMaterial({ map: floor, transparent: true, roughness: 0.5 }), { y: 0.03, z: RING.z, rx: -Math.PI / 2, cast: false, parent: g }); disc.userData.keep = true;
  const glowM = new THREE.MeshBasicMaterial({ color: C.red, transparent: true, depthWrite: false, side: THREE.DoubleSide }), glow = mesh(new THREE.RingGeometry(0.86, 0.95, 56), glowM, { y: 0.035, z: RING.z, rx: -Math.PI / 2, cast: false, receive: false, parent: g }); glow.userData.keep = true;
  // petals that fly up after a check-in
  const N = 70, pm = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 0.055), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), N), seeds = [], o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < N; i++) { const a = i * 2.39996; seeds.push([Math.cos(a), Math.sin(a), 0.5 + (i * 0.618 % 1) * 0.9, 1.9 + (i * 0.371 % 1) * 1.7]); pm.setColorAt(i, col.set([0xDC1F26, 0xffffff, 0xf6b4c8, 0xD3D3D3][i % 4])); }
  pm.position.copy(RING); pm.visible = false; pm.frustumCulled = false; pm.userData.keep = true; g.add(pm);
  let burst = -1;
  g.updateMatrixWorld(true);
  const world = (v) => g.localToWorld(v.clone());
  return {
    group: g, spot: world(RING), face: world(new THREE.Vector3(0, 0, 0)), desk: [world(new THREE.Vector3(0, 0, 0)), W, 0.6], ropes: ropes.map((r) => r.map(world)), hostAt: world(new THREE.Vector3(-0.1, 0, -0.5)), label: world(new THREE.Vector3(0, 2.85, -0.86)),
    signs, celebrate() { burst = 0; },
    update(dt, t) {
      const k = (t * 0.6) % 1; glow.scale.setScalar(1 + k * 0.22); glowM.opacity = 0.85 * (1 - k);
      if (burst < 0) return; burst += dt; pm.visible = burst < 2.6; if (!pm.visible) { burst = -1; return; }
      seeds.forEach(([cx, cz, r, v], i) => { const s = burst, y = v * 1.35 * s - 1.15 * s * s; o.position.set(cx * r * Math.min(1, s * 1.1), Math.max(0.05, y + 0.4), cz * r * Math.min(1, s * 1.1)); o.rotation.set(s * 5 + i, s * 3 + i * 2, i); o.scale.setScalar(Math.min(1, (2.6 - s) * 2)); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); });
      pm.instanceMatrix.needsUpdate = true;
    },
  };
}
