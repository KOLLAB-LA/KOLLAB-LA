// Secret Gate: black brick wall with a hanok tile roof and a red moon gate.
import * as THREE from 'three';
import { C, mat, mesh, box, cyl, ball, canvasTex, brickTex, paverTex, tileRoof, chibi, animateChibi, loadTex, stripeTex, roundRect, skyTexture } from './common.js';

const R = 1.9, CY = 2.0, WALL_W = 18, WALL_H = 5.2;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function createGate() {
  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xcfe6f7, 30, 70);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

  scene.add(new THREE.HemisphereLight(0xdfeaf7, 0x7a6a58, 0.8));
  const sun = new THREE.DirectionalLight(0xffe6c4, 3.0);
  sun.position.set(8, 14, 12); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -6, near: 1, far: 50 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun);

  // ---------- wall with the round opening ----------
  const shape = new THREE.Shape();
  shape.moveTo(-WALL_W / 2, 0); shape.lineTo(WALL_W / 2, 0); shape.lineTo(WALL_W / 2, WALL_H); shape.lineTo(-WALL_W / 2, WALL_H); shape.closePath();
  const hole = new THREE.Path(); hole.absarc(0, CY, R, 0, Math.PI * 2, true); shape.holes.push(hole);
  const wallGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false, curveSegments: 48 });
  wallGeo.translate(0, 0, -0.3);
  const bt = brickTex(); bt.repeat.set(0.62, 0.62);
  const wall = mesh(wallGeo, new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: 3, roughness: 0.88 }));
  scene.add(wall);

  // stone base course either side of the gate
  const stoneT = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#7c7c80'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { g.fillStyle = ['#b3b3b6', '#a9a9ad', '#bdbdc0', '#a3a3a8'][i]; roundRect(g, i * 64 + 3, 4, 58, h - 8, 6); g.fill(); }
  }, { repeat: [1, 1] });
  [-1, 1].forEach((sd) => {
    const w = WALL_W / 2 - (R + 0.35);
    const t = stoneT.clone(); t.needsUpdate = true; t.repeat.set(w / 1.6, 1);
    box(w, 0.75, 0.72, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), { x: sd * (R + 0.35 + w / 2), y: 0.375, parent: scene });
  });

  // roof on top of the wall (front and back slopes)
  const roofF = tileRoof({ length: WALL_W + 0.8, depth: 1.5, rise: 0.75, upturn: 0.45 });
  roofF.position.set(0, WALL_H + 0.05, 0.55); scene.add(roofF);
  const roofB = tileRoof({ length: WALL_W + 0.8, depth: 1.5, rise: 0.75, upturn: 0.45 });
  roofB.position.set(0, WALL_H + 0.05, -0.55); roofB.rotation.y = Math.PI; scene.add(roofB);
  box(WALL_W + 0.4, 0.22, 0.9, mat(C.tileDark), { y: WALL_H, parent: scene });

  // ---------- moon gate ----------
  const red = mat(C.red, { roughness: 0.45 });
  mesh(new THREE.TorusGeometry(R + 0.08, 0.2, 18, 72), red, { y: CY, z: 0.34, parent: scene });
  mesh(new THREE.TorusGeometry(R + 0.08, 0.2, 18, 72), red, { y: CY, z: -0.34, parent: scene });
  const lining = new THREE.CylinderGeometry(R, R, 0.68, 64, 1, true); lining.rotateX(Math.PI / 2);
  mesh(lining, mat(C.redDeep, { side: THREE.DoubleSide, roughness: 0.6 }), { y: CY, parent: scene });
  box(2.0, 0.16, 0.9, mat(0x8d8d92), { y: 0.08, parent: scene, cast: false });

  const plankT = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c21a20'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? '#cf2128' : '#c61d23'; g.fillRect(i * w / 6 + 2, 0, w / 6 - 4, h);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(i * w / 6, 0, 3, h);
    }
  }, { repeat: [1, 1] });
  plankT.repeat.set(0.45, 0.45);
  const doorMat = new THREE.MeshStandardMaterial({ map: plankT, roughness: 0.55 });
  const studMat = mat(0x2a2a2a, { metalness: 0.6, roughness: 0.35 });

  function door(side) { // side -1 = left, 1 = right
    const s = new THREE.Shape();
    const dr = R - 0.01;
    if (side < 0) {
      s.moveTo(dr, dr);
      s.absarc(dr, 0, dr, Math.PI / 2, Math.PI * 1.5, false);
      s.lineTo(dr - 0.005, -dr); s.closePath();
    } else {
      s.moveTo(-dr, -dr);
      s.absarc(-dr, 0, dr, -Math.PI / 2, Math.PI / 2, false);
      s.closePath();
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 36 });
    geo.translate(0, 0, -0.06);
    const pivot = new THREE.Group();
    pivot.position.set(side * dr, CY, 0.12);
    scene.add(pivot);
    const d = mesh(geo, doorMat, { parent: pivot });
    d.userData.gate = true;
    // studs and ring pull
    for (let row = -2; row <= 2; row++) for (let k = 1; k <= 3; k++) {
      const lx = -side * (dr - k * 0.42);
      const ly = row * 0.5;
      if (Math.hypot(lx - (-side * dr), ly) > dr - 0.15) continue;
      ball(0.045, studMat, { x: lx, y: ly, z: 0.08, parent: pivot }, 8);
    }
    const ringPull = mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 20), studMat, { x: -side * (dr - 0.3), y: -0.15, z: 0.1, parent: pivot });
    ringPull.userData.gate = true;
    return pivot;
  }
  const doorL = door(-1), doorR = door(1);

  // padlock with hasp
  const lock = new THREE.Group(); lock.position.set(0, CY - 0.35, 0.3); scene.add(lock);
  const steel = mat(0xb9bcc2, { metalness: 0.85, roughness: 0.28 });
  box(0.72, 0.2, 0.05, steel, { y: 0.36, parent: lock });
  const lb = box(0.38, 0.4, 0.14, steel, { parent: lock });
  mesh(new THREE.TorusGeometry(0.12, 0.035, 10, 20, Math.PI), steel, { y: 0.2, parent: lock });
  ball(0.04, mat(0x222222), { y: -0.04, z: 0.075, parent: lock }, 8);
  box(0.025, 0.08, 0.02, mat(0x222222), { y: -0.1, z: 0.075, parent: lock });
  lb.userData.gate = true;

  // light behind the gate, seen when it opens
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0 });
  const glow = mesh(new THREE.CircleGeometry(R, 48), glowMat, { y: CY, z: -0.2, cast: false, receive: false, parent: scene });
  const behind = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffd8a8'); gr.addColorStop(1, '#ffefe0');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a3d44';
    for (let i = 0; i < 4; i++) { const x = i * 140 - 30; g.beginPath(); g.moveTo(x, 210); g.quadraticCurveTo(x + 70, 150, x + 160, 210); g.lineTo(x + 140, 240); g.lineTo(x + 20, 240); g.fill(); g.fillStyle = '#b8483f'; g.fillRect(x + 30, 240, 100, 120); g.fillStyle = '#3a3d44'; }
    for (let i = 0; i < 14; i++) { g.fillStyle = '#DC1F26'; g.beginPath(); g.ellipse(20 + i * 38, 120 + Math.sin(i) * 14, 11, 14, 0, 0, Math.PI * 2); g.fill(); }
  });
  const backdrop = mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshBasicMaterial({ map: behind, transparent: true, opacity: 0 }), { y: 3, z: -6, cast: false, receive: false, parent: scene });
  const gateLight = new THREE.PointLight(0xffd59a, 0, 14, 1.5); gateLight.position.set(0, CY, -1); scene.add(gateLight);

  // sparkles
  const SP = 140, spPos = new Float32Array(SP * 3), spVel = new Float32Array(SP * 3);
  const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const dot = canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
  const sparkles = new THREE.Points(spGeo, new THREE.PointsMaterial({ size: 0.16, map: dot, color: 0xffe6a8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(sparkles);
  function resetSparkles() {
    for (let i = 0; i < SP; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * R;
      spPos[i * 3] = Math.cos(a) * r; spPos[i * 3 + 1] = CY + Math.sin(a) * r; spPos[i * 3 + 2] = -0.3;
      spVel[i * 3] = (Math.random() - 0.5) * 1.6; spVel[i * 3 + 1] = Math.random() * 1.2; spVel[i * 3 + 2] = 1 + Math.random() * 2.2;
    }
    spGeo.attributes.position.needsUpdate = true;
  }

  // ---------- countdown display ----------
  const cdCanvas = document.createElement('canvas'); cdCanvas.width = 512; cdCanvas.height = 136;
  const cdTex = new THREE.CanvasTexture(cdCanvas); cdTex.colorSpace = THREE.SRGBColorSpace;
  box(2.5, 0.74, 0.12, mat(0x1a1a1a, { metalness: 0.4, roughness: 0.4 }), { y: 4.62, z: 0.34, parent: scene });
  mesh(new THREE.PlaneGeometry(2.36, 0.62), new THREE.MeshBasicMaterial({ map: cdTex }), { y: 4.62, z: 0.41, cast: false, parent: scene });
  function drawCountdown(text, sub) {
    const g = cdCanvas.getContext('2d');
    g.fillStyle = '#120808'; g.fillRect(0, 0, 512, 136);
    g.font = '900 86px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (/\d/.test(text)) { g.fillStyle = 'rgba(220,31,38,.18)'; g.fillText(text.replace(/\d/g, '8'), 256, 62); }
    g.shadowColor = '#ff3b3b'; g.shadowBlur = 18; g.fillStyle = '#ff4a3d'; g.fillText(text, 256, 62);
    g.shadowBlur = 0; g.font = '800 20px NanumSquare, Nunito, sans-serif'; g.fillStyle = '#ffb3ad'; g.fillText(sub, 256, 118);
    cdTex.needsUpdate = true;
  }
  drawCountdown('--:--:--', '');

  // KOLLAB plaque
  const plaque = new THREE.Group(); plaque.position.set(3.4, 2.85, 0.33); scene.add(plaque);
  box(1.7, 0.62, 0.08, mat(C.silver, { metalness: 0.7, roughness: 0.3 }), { parent: plaque });
  const logoT = loadTex('/brand/logo-white-on-black.png');
  mesh(new THREE.PlaneGeometry(1.58, 0.5), new THREE.MeshBasicMaterial({ map: logoT }), { z: 0.05, cast: false, parent: plaque });

  // ---------- street ----------
  const pt = paverTex(); pt.repeat.set(12, 4);
  mesh(new THREE.PlaneGeometry(48, 9), new THREE.MeshStandardMaterial({ map: pt, bumpMap: pt, bumpScale: 2, roughness: 0.9 }), { rx: -Math.PI / 2, z: 4.5, cast: false, parent: scene });
  box(48, 0.18, 0.4, mat(0x9c9ca0), { y: 0.09, z: 9.1, parent: scene, cast: false });
  mesh(new THREE.PlaneGeometry(60, 20), mat(0x4a4c52, { roughness: 1 }), { rx: -Math.PI / 2, y: -0.02, z: 19, cast: false, parent: scene });
  mesh(new THREE.PlaneGeometry(60, 30), mat(0x6f8f5b, { roughness: 1 }), { rx: -Math.PI / 2, y: -0.03, z: -15, cast: false, parent: scene });

  // stanchions and velvet rope (opening in front of the gate)
  const gold = mat(C.gold, { metalness: 0.85, roughness: 0.25 });
  const posts = [-7.4, -5.2, -3.0, 2.2, 4.4, 6.6, 8.8];
  posts.forEach((x) => {
    cyl(0.2, 0.24, 0.06, gold, { x, y: 0.03, z: 1.55, parent: scene }, 20);
    cyl(0.045, 0.05, 1.0, gold, { x, y: 0.53, z: 1.55, parent: scene }, 12);
    ball(0.085, gold, { x, y: 1.08, z: 1.55, parent: scene }, 14);
  });
  const ropeMat = mat(C.red, { roughness: 0.6 });
  for (let i = 0; i < posts.length - 1; i++) {
    if (posts[i] === -3.0) continue;
    const a = new THREE.Vector3(posts[i], 0.98, 1.55), b = new THREE.Vector3(posts[i + 1], 0.98, 1.55);
    const mid = a.clone().lerp(b, 0.5); mid.y -= 0.32;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    mesh(new THREE.TubeGeometry(curve, 16, 0.04, 8), ropeMat, { parent: scene });
  }

  // queue of characters, facing the gate
  const queueOpts = [
    { backpack: 0x3d7bd9, seed: 11, shirt: 0xff8fb1 },
    { cap: 0xff7a2f, backpack: 0xf3cf63, seed: 12, shirt: 0x3d7bd9 },
    { headphones: true, seed: 13, shirt: 0x2f9e8f },
    { long: true, seed: 14, shirt: 0xc7a0e8, hair: 0xe0b45e },
    { cap: 0x7a62c9, seed: 15, shirt: 0xf3cf63 },
  ];
  const queue = queueOpts.map((o, i) => {
    const c = chibi(o); c.scale.setScalar(1.05);
    c.position.set(2.75 + i * 1.05, 0, 0.95); c.rotation.y = -Math.PI / 2 + (i % 2 ? 0.25 : -0.1);
    scene.add(c); return c;
  });

  // planter with a bonsai, flower boxes
  function bonsai(x, z) {
    box(1.3, 0.55, 0.7, mat(0x4f6f93), { x, y: 0.275, z, parent: scene });
    const trunk = cyl(0.07, 0.12, 0.9, mat(C.woodDark), { x, y: 0.95, z, rz: 0.2, parent: scene }, 8);
    [[0, 1.45, 0, 0.42], [-0.35, 1.2, 0.05, 0.3], [0.38, 1.3, -0.05, 0.32], [0.1, 1.7, 0, 0.26]].forEach(([dx, y, dz, r]) => ball(r, mat(C.leaf), { x: x + dx, y, z: z + dz, parent: scene }, 12).scale.set(1.3, 0.6, 1.1));
    return trunk;
  }
  bonsai(-4.3, 0.85);
  function flowers(x, z, w) {
    box(w, 0.42, 0.5, mat(0x7a5a43), { x, y: 0.21, z, parent: scene });
    const cols = [0xff8fb1, 0xffffff, C.red, 0xf3cf63, 0xc7a0e8];
    for (let i = 0; i < w * 6; i++) ball(0.09, mat(cols[i % cols.length]), { x: x - w / 2 + 0.1 + (i / (w * 6)) * (w - 0.2), y: 0.5 + (i % 3) * 0.04, z: z + ((i * 7) % 3 - 1) * 0.12, parent: scene }, 8);
    for (let i = 0; i < w * 3; i++) ball(0.13, mat(C.green), { x: x - w / 2 + 0.15 + (i / (w * 3)) * (w - 0.3), y: 0.43, z, parent: scene }, 8);
  }
  flowers(-7.2, 0.75, 1.6); flowers(8.4, 0.75, 1.3);

  // lamp post
  const lampX = -8.2;
  cyl(0.07, 0.09, 4.2, mat(0x1d1d1d, { metalness: 0.5 }), { x: lampX, y: 2.1, z: 1.6, parent: scene }, 10);
  box(0.4, 0.5, 0.4, mat(0x1d1d1d), { x: lampX, y: 4.35, z: 1.6, parent: scene });
  box(0.3, 0.36, 0.3, new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc46b, emissiveIntensity: 1.2 }), { x: lampX, y: 4.35, z: 1.6, parent: scene, cast: false });

  // side buildings
  function building(x, w, d, h, ground, upper) {
    const g = new THREE.Group(); g.position.set(x, 0, -d / 2 + 0.7); scene.add(g);
    box(w, 2.6, d, mat(ground), { y: 1.3, parent: g });
    box(w, h - 2.6, d, mat(upper), { y: 2.6 + (h - 2.6) / 2, parent: g });
    box(w + 0.2, 0.2, d + 0.2, mat(C.black), { y: 2.65, parent: g });
    const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0f5, emissive: 0xffe8c4, emissiveIntensity: 0.25, roughness: 0.2 });
    box(w * 0.55, 1.4, 0.05, glass, { y: 1.35, z: d / 2 + 0.01, parent: g, cast: false });
    const aw = box(w * 0.8, 0.08, 1.1, new THREE.MeshStandardMaterial({ map: stripeTex() }), { y: 2.35, z: d / 2 + 0.5, rx: 0.32, parent: g });
    aw.material.map.repeat.set(2, 1); aw.material.map.wrapS = THREE.RepeatWrapping;
    for (let fy = 3.4; fy < h - 0.6; fy += 1.5) for (let fx = -w / 2 + 0.9; fx < w / 2 - 0.5; fx += 1.4) {
      box(0.8, 0.95, 0.06, glass, { x: fx, y: fy, z: d / 2 + 0.01, parent: g, cast: false });
      box(0.9, 0.1, 0.12, mat(0xffffff), { x: fx, y: fy - 0.52, z: d / 2 + 0.04, parent: g, cast: false });
    }
    return g;
  }
  building(12.4, 6, 5, 9, C.red, 0xe9e6e1);
  building(-12.6, 6.4, 5, 8, C.navy, 0xb9786a);
  // distant buildings above the wall
  [[-6, 9, 0xdcd9d6], [-1.5, 11, 0xc9d9e6], [4.5, 10, 0xe6cfd1], [9, 8, 0xd6d6db]].forEach(([x, h, c], i) => {
    box(5, h, 4, mat(c), { x, y: h / 2, z: -10 - i % 2 * 2, parent: scene, cast: false });
    for (let fy = 2; fy < h - 1; fy += 1.6) for (let fx = -1.6; fx <= 1.6; fx += 1.6)
      box(0.7, 0.9, 0.05, mat(0x8fb3cf), { x: x + fx, y: fy, z: -10 - i % 2 * 2 + 2.03, parent: scene, cast: false });
  });
  [[-9.5, -6], [7.5, -6.5], [0.8, -7.5]].forEach(([x, z]) => {
    cyl(0.18, 0.25, 3, mat(C.woodDark), { x, y: 1.5, z, parent: scene }, 8);
    ball(1.6, mat(C.leaf), { x, y: 3.8, z, parent: scene }, 14);
  });

  // ---------- behaviour ----------
  const pickables = [];
  scene.traverse((o) => { if (o.isMesh && o.userData.gate) pickables.push(o); });
  // whole gate opening is also clickable
  const hit = mesh(new THREE.CircleGeometry(R + 0.2, 32), new THREE.MeshBasicMaterial({ visible: false }), { y: CY, z: 0.45, cast: false, receive: false, parent: scene });
  pickables.push(hit);

  let state = 'idle', t0 = 0, clock = 0, onDone = null;
  const camHome = new THREE.Vector3(0, 2.35, 10.5), look = new THREE.Vector3(0, 2.75, 0);
  let aspect = 1;

  function frame() {
    const fovH = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect);
    const needW = aspect < 1 ? 7.6 : 17; // keep the gate and queue in view
    camHome.z = Math.max(10.5, needW / 2 / Math.tan(fovH / 2));
    camHome.y = 2.4 + (camHome.z - 10.5) * 0.1;
  }

  return {
    scene, camera, pickables,
    resize(w, h) { aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix(); frame(); if (state === 'idle') { camera.position.copy(camHome); camera.lookAt(look); } },
    setCountdown: drawCountdown,
    isBusy: () => state !== 'idle',
    phase: () => ({ state, door: doorL.rotation.y }),
    open(done) { if (state !== 'idle') return; state = 'unlock'; t0 = clock; onDone = done; resetSparkles(); },
    update(dt) {
      clock += dt;
      queue.forEach((c, i) => { animateChibi(c, clock + i, 0); c.userData.head.rotation.y = Math.sin(clock * 0.7 + i * 1.7) * 0.35; });
      if (state === 'idle') {
        camera.position.set(camHome.x + Math.sin(clock * 0.25) * 0.25, camHome.y + Math.sin(clock * 0.31) * 0.06, camHome.z);
        camera.lookAt(look);
        return;
      }
      const t = clock - t0;
      if (state === 'unlock') { // lock shakes, drops
        lock.rotation.z = Math.sin(t * 40) * 0.12 * Math.max(0, 1 - t / 0.5);
        if (t > 0.5) { lock.position.y -= dt * (t - 0.5) * 14; lock.rotation.x += dt * 3; }
        if (t > 0.9) { lock.visible = false; state = 'doors'; t0 = clock; }
      } else if (state === 'doors') { // doors swing inward, light pours out
        const k = ease(Math.min(1, t / 1.5));
        doorL.rotation.y = k * 1.75; doorR.rotation.y = -k * 1.75;
        glowMat.opacity = k * 0.85; backdrop.material.opacity = k; gateLight.intensity = k * 30;
        sparkles.material.opacity = Math.min(1, t * 2);
        if (t >= 1.5) { state = 'fly'; t0 = clock; }
      } else if (state === 'fly') { // camera passes through the gate
        const k = ease(Math.min(1, t / 2));
        camera.position.set(0, THREE.MathUtils.lerp(camHome.y, CY, k), THREE.MathUtils.lerp(camHome.z, -1.6, k));
        camera.lookAt(0, CY, -6);
        glowMat.opacity = 0.85 + k * 0.15;
        if (t > 1.4 && onDone) { const f = onDone; onDone = null; f(); }
        if (t >= 2) state = 'done';
      }
      if (state !== 'idle') {
        for (let i = 0; i < SP; i++) {
          spPos[i * 3] += spVel[i * 3] * dt; spPos[i * 3 + 1] += spVel[i * 3 + 1] * dt; spPos[i * 3 + 2] += spVel[i * 3 + 2] * dt;
          if (spPos[i * 3 + 2] > 6) { spPos[i * 3 + 2] = -0.3; spPos[i * 3] *= 0.3; spPos[i * 3 + 1] = CY + (spPos[i * 3 + 1] - CY) * 0.3; }
        }
        spGeo.attributes.position.needsUpdate = true;
      }
    },
  };
}
