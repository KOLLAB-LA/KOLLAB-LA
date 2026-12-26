// Secret Gate: a sunny spring day in Seoul. Six big letters spell KOLLAB in front of a hanok wall, and the O is the
// red door. Its two leaves stand slightly open, so Seongsu shows through the gap. Namsan and N Seoul Tower rise behind.
// That is the wide version. On upright phones the same door sits in one big boarding pass instead (gate/ticket.js).
import * as THREE from 'three';
import { C, mat, mesh, box, cyl, ball, canvasTex, loadTex, chibi, animateChibi, rng } from './common.js';
import { cards, createBough, createPetals, fallenPetals, petalTex } from './gate/blossom.js';
import { letter } from './gate/letters.js';
import { createTicket, TICKET } from './gate/ticket.js';
import { graniteTex, hanokWall, paving } from './gate/stone.js';

const HALF = 22, WALL = -1.75, CAP = 3; // half the wall's length, its front face, the letters' height
const RING = 1.53, TUBE = 0.3, OPEN = RING - TUBE + 0.03, DOOR = RING + TUBE; // the red O: ring, thickness, opening, height of its centre
const PASS = { x: -0.1, y: 2.27, size: 1.15 }; // the door in the boarding pass
const AJAR = 0.72, WIDE = 1.42; // door angles: resting (a gap to peek through) and fully open
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function createGate({ touch = false } = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 400);
  const r = rng(17), rand = (a, b) => a + r() * (b - a);
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- sky with Namsan and N Seoul Tower ----------
  // One picture; past its sides the outer slopes repeat as a mirror image (never the tower) and its sky fades into a plain gradient above.
  const viewTex = loadTex('/tex/gate_namsan.webp');
  const cloudT = canvasTex(1024, 256, (g, w, h) => {
    const q = rng(77);
    for (const [cx, cy, s] of [[210, 150, 74], [640, 120, 52], [860, 165, 80]]) for (let k = 0; k < 46; k++) {
      const u = q() * 2 - 1, x = cx + u * s * 1.9, rr = s * (0.2 + q() * 0.42) * (1 - Math.abs(u) * 0.55), y = cy - Math.pow(q(), 1.5) * s * 0.75 * (1 - Math.abs(u) * 0.8) + 18;
      const gr = g.createRadialGradient(x, y - rr * 0.2, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(0.6, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
  }); cloudT.wrapS = THREE.RepeatWrapping;
  const view = { map: { value: viewTex }, clouds: { value: cloudT }, at: { value: new THREE.Vector4() }, shift: { value: 0 }, ready: { value: 0 } }; // ready = 1 once the picture has arrived; until then plain blue sky
  const sky = mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: view, depthWrite: false,
    vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }',
    // at = picture centre x, bottom y, width, height
    fragmentShader: `uniform sampler2D map, clouds; uniform vec4 at; uniform float shift, ready; varying vec2 vP;
      float fold(float x){ float t = mod(x, 0.5); return min(t, 0.5 - t); }
      void main(){ vec2 u = vec2((vP.x - at.x) / at.z + 0.5, (vP.y - at.y) / at.w);
        float h = clamp((u.y - 0.55) / 1.5, 0.0, 1.0);
        vec3 plain = pow(mix(vec3(0.71, 0.86, 0.96), vec3(0.40, 0.67, 0.90), h), vec3(2.2));
        float px = u.x < 0.0 ? fold(-u.x) : u.x > 1.0 ? 1.0 - fold(u.x - 1.0) : u.x;
        vec3 c = texture2D(map, vec2(px, clamp(u.y, 0.002, 0.998))).rgb;
        c = mix(c * vec3(1.06, 1.09, 1.06), plain, max(1.0 - ready, smoothstep(0.62, 0.8, u.y)));
        vec4 k = texture2D(clouds, vec2(u.x * 0.55 + shift + 0.36, (u.y - 0.32) / 0.40));
        float inside = step(0.32, u.y) * step(u.y, 0.72), blue = smoothstep(0.02, 0.10, c.b - c.r); // clouds stay behind the hill and the tower
        c = mix(c, vec3(1.0, 0.985, 0.975), k.a * inside * blue * 0.92);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }), { z: -60, cast: false, receive: false, parent: scene });
  sky.scale.set(260, 200, 1); sky.renderOrder = -1;

  // ---------- light: morning sun from the upper left ----------
  scene.add(new THREE.HemisphereLight(0xdcecff, 0xd8c8b8, 0.95));
  const sun = new THREE.DirectionalLight(0xfff1de, 2.75); sun.position.set(-9, 13, 14); sun.target.position.set(0, 2.5, 0); scene.add(sun.target); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -9, near: 1, far: 42 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5; sun.shadow.autoUpdate = false;
  scene.add(sun);

  // ---------- hanok wall and paving ----------
  const granite = graniteTex(); granite.anisotropy = 8;
  const { stone } = hanokWall(scene, { half: HALF, Z: WALL, granite });
  paving(scene, stone, { half: HALF, Z: WALL });
  const step = new THREE.Group(); scene.add(step); // the low step that leads to the door
  const slab = mat(0xcfc7bd, { map: granite, roughness: 0.92 });
  box(3.1, 0.17, 1.5, slab, { y: -0.255, z: 3.0, parent: step }); box(2.7, 0.03, 1.9, slab, { y: 0.012, z: 1.35, parent: step });

  // ---------- azaleas between the letters and the wall ----------
  const curb = mat(0xb9b2a9, { map: granite, roughness: 0.92 });
  box(HALF * 2, 0.24, 0.16, curb, { y: 0.12, z: WALL + 0.98, parent: scene }); box(HALF * 2, 0.16, 0.9, mat(0x6d5747, { roughness: 1 }), { y: 0.08, z: WALL + 0.45, parent: scene });
  const bushes = [];
  for (let row = 0; row < 3; row++) for (let x = -HALF + rand(0, 0.5); x < HALF; x += rand(0.42, 0.62)) {
    if (Math.sin(x * 1.3 + 1) + Math.sin(x * 0.47) < -0.95) continue; // a few gaps, so the stone wall shows
    bushes.push([x, rand(0.05, 0.14) - row * 0.04, WALL + 0.22 + row * 0.27, rand(0.95, 1.4) - row * 0.16, rand(0.55, 1), 0.5, r() < 0.72 ? (r() * 2) | 0 : 2 + ((r() * 2) | 0), -0.05 - row * 0.06, rand(-0.4, 0.4), rand(-0.1, 0.1)]);
  }
  const azaleas = cards(scene, bushes, '/tex/gate_azalea.webp', { dark: 0x7f8f78, light: 0xffffff, glow: 0.14, base: 0.02 });

  // ---------- the letters ----------
  const white = new THREE.MeshPhysicalMaterial({ color: 0xfbfaf8, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.22 });
  const letters = [...'KLLAB'].map((ch) => { const { geo, w } = letter(ch, CAP, 0.8), m = mesh(geo, white, { parent: scene }); m.userData.w = w; return m; });

  // ---------- the red O: a round door ----------
  const door = new THREE.Group(); scene.add(door); // its origin is the middle of the ring
  const red = new THREE.MeshPhysicalMaterial({ color: C.red, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const ring = mesh(new THREE.TorusGeometry(RING, TUBE, 32, 110), red, { parent: door }); ring.scale.z = 1.35;
  // What is seen through the ring is drawn only inside its opening (stencil), so nothing of it shows between the letters.
  const inside = (m) => { m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.EqualStencilFunc; return m; };
  const hole = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp });
  mesh(new THREE.CircleGeometry(OPEN + 0.02, 64), hole, { cast: false, receive: false, parent: door }).renderOrder = 1;
  const beyondMat = inside(new THREE.MeshBasicMaterial({ map: loadTex('/tex/gate_seongsu.webp'), color: 0xffffff, toneMapped: false, depthFunc: THREE.AlwaysDepth }));
  const street = mesh(new THREE.PlaneGeometry(8.9, 5.0), beyondMat, { x: 0.35, y: 0.35, z: -5.2, cast: false, receive: false, parent: door }); street.renderOrder = 2;
  const leafM = inside(new THREE.MeshPhysicalMaterial({ color: 0xd01c22, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 })), edgeM = inside(new THREE.MeshStandardMaterial({ color: 0xa9141a, roughness: 0.6 }));
  const steel = inside(new THREE.MeshStandardMaterial({ color: 0xe2e2e2, metalness: 0.85, roughness: 0.25 }));
  const leaf = (side) => { // side -1 = left, 1 = right; hinged at the ring, swinging away from the visitor
    const s = new THREE.Shape(), d = OPEN;
    if (side < 0) { s.moveTo(d, d); s.absarc(d, 0, d, Math.PI / 2, Math.PI * 1.5, false); } else { s.moveTo(-d, -d); s.absarc(-d, 0, d, -Math.PI / 2, Math.PI / 2, false); }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelOffset: -0.012, bevelSegments: 2, curveSegments: 40 }); g.translate(0, 0, -0.05);
    const pivot = new THREE.Group(); pivot.position.set(side * d, 0, -0.06); door.add(pivot);
    const m = mesh(g, [leafM, edgeM], { cast: false, parent: pivot }); m.renderOrder = 3;
    const h = new THREE.Group(); h.position.set(-side * (d - 0.17), -0.05, 0.13); pivot.add(h); // a slim steel handle
    mesh(new THREE.CapsuleGeometry(0.028, 0.52, 6, 14), steel, { cast: false, parent: h }).renderOrder = 4;
    for (const y of [-0.2, 0.2]) mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.08, 10), steel, { y, z: -0.04, rx: Math.PI / 2, cast: false, parent: h }).renderOrder = 4;
    return { pivot, m };
  };
  const leaves = [leaf(-1), leaf(1)];
  const setDoors = (a) => { leaves[0].pivot.rotation.y = a; leaves[1].pivot.rotation.y = -a; };
  setDoors(AJAR);
  const soft = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const halo = mesh(new THREE.PlaneGeometry(5.4, 5.4), new THREE.MeshBasicMaterial({ map: soft, color: 0xfff3d8, opacity: 0, transparent: true, depthWrite: false, toneMapped: false }), { z: 0.6, cast: false, receive: false, parent: door });
  const ticket = createTicket(scene, { x: PASS.x, y: PASS.y, r: (OPEN + 0.06) * PASS.size });
  // the whole O can be tapped, and on phones the whole boarding pass
  const pickables = [ring, mesh(new THREE.CircleGeometry(RING + 0.3, 32), new THREE.MeshBasicMaterial({ visible: false }), { z: 0.7, cast: false, receive: false, parent: door })];

  // ---------- countdown ----------
  // One digital clock: red seven-segment digits, days then hours:minutes:seconds, with the date under them.
  const silver = mat(0xd9d9d9, { metalness: 0.75, roughness: 0.3 });
  const clockBox = new THREE.Group(); scene.add(clockBox);
  box(3.36, 0.92, 0.2, silver, { parent: clockBox }); box(3.2, 0.76, 0.215, mat(0x0a0a0a, { roughness: 0.4 }), { parent: clockBox });
  const cdCanvas = document.createElement('canvas'); cdCanvas.width = 1280; cdCanvas.height = 300;
  const cdTex = new THREE.CanvasTexture(cdCanvas); cdTex.colorSpace = THREE.SRGBColorSpace; cdTex.anisotropy = 8;
  mesh(new THREE.PlaneGeometry(3.14, 0.736), new THREE.MeshBasicMaterial({ map: cdTex, toneMapped: false }), { z: 0.11, cast: false, receive: false, parent: clockBox });
  const SEG = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011']; // top, left-up, right-up, middle, left-low, right-low, bottom
  function digit(g, n, x, y, w, h) {
    const k = 21, m = h / 2, bar = (on, pts) => { g.fillStyle = on ? '#ff3b30' : 'rgba(255,59,48,.10)'; g.shadowBlur = on ? 22 : 0; g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a, y + b)); g.closePath(); g.fill(); };
    const flat = (cy) => [[k * 0.6, cy], [k * 1.1, cy - k / 2], [w - k * 1.1, cy - k / 2], [w - k * 0.6, cy], [w - k * 1.1, cy + k / 2], [k * 1.1, cy + k / 2]];
    const up = (cx, y0, y1) => [[cx, y0 + 3], [cx + k / 2, y0 + k * 0.6], [cx + k / 2, y1 - k * 0.6], [cx, y1 - 3], [cx - k / 2, y1 - k * 0.6], [cx - k / 2, y0 + k * 0.6]];
    const c = SEG[n], q = k / 2;
    [flat(q), up(q, q, m), up(w - q, q, m), flat(m), up(q, m, h - q), up(w - q, m, h - q), flat(h - q)].forEach((pts, i) => bar(c[i] === '1', pts));
  }
  let lastArgs = ['', '', null];
  // parts = { d, h, m, s } while counting down; otherwise the short text is shown in the same clock.
  function setCountdown(text, sub, parts = null) {
    lastArgs = [text, sub, parts];
    const g = cdCanvas.getContext('2d'); g.shadowBlur = 0; g.fillStyle = '#120507'; g.fillRect(0, 0, 1280, 300); g.shadowColor = '#ff3b30'; g.textBaseline = 'middle';
    if (parts) {
      const two = (n) => String(n).padStart(2, '0'), W = 96, H = 178, G = 18, y = 26, cells = [...String(parts.d).padStart(2, '0'), 'D', ...two(parts.h), ':', ...two(parts.m), ':', ...two(parts.s)];
      const wide = (c) => (c === 'D' ? 150 : c === ':' ? 34 : W), total = cells.reduce((n, c) => n + wide(c) + G, -G); let x = (1280 - total) / 2;
      for (const c of cells) {
        if (c === 'D') { g.shadowBlur = 14; g.fillStyle = '#ff3b30'; g.textAlign = 'left'; g.font = '900 52px NanumSquare, Nunito, sans-serif'; g.fillText(parts.d === 1 ? 'DAY' : 'DAYS', x, y + H - 24, 146); }
        else if (c === ':') { g.shadowBlur = 20; g.fillStyle = '#ff3b30'; for (const k of [0.32, 0.68]) { g.beginPath(); g.arc(x + 17, y + H * k, 12, 0, 7); g.fill(); } }
        else digit(g, +c, x, y, W, H);
        x += wide(c) + G;
      }
    } else { g.shadowBlur = 24; g.fillStyle = '#ff3b30'; g.textAlign = 'center'; g.font = '900 150px NanumSquare, Nunito, sans-serif'; g.fillText(text, 640, 122, 1180); }
    g.shadowBlur = 0; g.textAlign = 'center'; g.fillStyle = '#ffc9c2'; g.font = '800 46px NanumSquare, Nunito, sans-serif'; g.fillText(sub, 640, 254, 1200);
    cdTex.needsUpdate = true;
  }
  document.fonts?.ready?.then(() => setCountdown(...lastArgs));

  // ---------- people in line behind the red rope ----------
  const line = [
    { backpack: 0x3d7bd9, seed: 11, shirt: 0xff8fb1 },
    { cap: 0xff7a2f, backpack: 0xf3cf63, seed: 12, shirt: 0x3d7bd9 },
    { headphones: true, seed: 13, shirt: 0x2f9e8f },
    { long: true, seed: 14, shirt: 0xc7a0e8, hair: 0xe0b45e },
    { cap: 0x7a62c9, seed: 15, shirt: 0xf3cf63 },
  ].map((o, i) => { const c = chibi(o); c.scale.setScalar(1.08); c.rotation.y = -Math.PI / 2 + (i % 2 ? 0.55 : 0.3); scene.add(c); return c; });
  const gold = mat(0xd9a94e, { metalness: 0.85, roughness: 0.28 }), rope = mat(C.red, { roughness: 0.55 });
  const ropes = [[2.05, 4.25, 6.45, 8.65, 10.85], [0.34, 1.66, 2.98, 4.3, 5.62]].map((xs) => { // wide screens, phones
    const g = new THREE.Group(); scene.add(g);
    xs.forEach((x, i) => {
      cyl(0.19, 0.22, 0.06, gold, { x, y: 0.03, z: 1.95, parent: g }, 22); cyl(0.042, 0.046, 0.98, gold, { x, y: 0.53, z: 1.95, parent: g }, 12); ball(0.08, gold, { x, y: 1.06, z: 1.95, parent: g }, 14);
      if (i === xs.length - 1) return;
      const a = new THREE.Vector3(x, 0.94, 1.95), b = new THREE.Vector3(xs[i + 1], 0.94, 1.95), mid = a.clone().lerp(b, 0.5); mid.y -= 0.34;
      mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 16, 0.036, 8), rope, { parent: g });
    });
    return g;
  });

  // ---------- cherry boughs in the two upper corners ----------
  // Their origin is the corner of the picture, so they frame the gate on every screen.
  const boughs = [-1, 1].map((sd) => {
    const g = new THREE.Group(); scene.add(g); const b = createBough(g, { density: touch ? 0.6 : 1 }), X = (x) => -sd * x, f = sd > 0 ? 1 : 0;
    const a1 = b.limb([[X(-2.2), -2.7, 0], [X(-0.6), -2.0, 0.2], [X(0.8), -1.75, 0.3], [X(2.3), -1.95 - f * 0.3, 0.4]], 0.2, 0.035);
    const a2 = b.limb([[X(-0.9), -2.1, 0.1], [X(0.3), -1.2, 0.1], [X(1.8), -0.6, 0], [X(3.6), -0.45 + f * 0.1, 0]], 0.13, 0.03);
    const a3 = b.limb([[X(-1.4), -2.4, 0.1], [X(-0.3), -2.9, 0.4], [X(0.7), -3.3 - f * 0.4, 0.5], [X(1.2), -3.8 - f * 0.5, 0.5]], 0.11, 0.025);
    const a4 = b.limb([[X(-0.8), -1.1, 0], [X(0.8), 0.1, -0.2], [X(2.6), 0.35, -0.2]], 0.1, 0.03);
    b.along(a1, 0.3, 1, 6, 0.56, 20); b.along(a2, 0.25, 1, 7, 0.52, 20); b.along(a3, 0.2, 1, 6, 0.4, 14); b.along(a4, 0.1, 1, 5, 0.52, 18);
    return { g, flowers: b.finish() };
  });

  // ---------- petals ----------
  const pTex = petalTex(), petals = createPetals(touch ? 130 : 240, pTex); scene.add(petals.mesh);
  const spots = []; for (let i = 0; i < (touch ? 240 : 460); i++) { const up = r() < 0.4, x = (r() < 0.5 ? -1 : 1) * Math.pow(r(), 0.7) * 13; spots.push([x, up ? 0.03 : -0.31, up ? rand(0.6, 2.2) : rand(2.4, 11)]); }
  scene.add(fallenPetals(spots, pTex));

  // ---------- behaviour ----------
  let state = 'idle', t0 = 0, clock = 0, onDone = null, aspect = 1, low = 0, intro = calm ? 1 : 0;
  const home = new THREE.Vector3(), look = new THREE.Vector3(), from = new THREE.Vector3(), sway = new THREE.Vector2(), aim = new THREE.Vector2();
  if (!touch) addEventListener('pointermove', (e) => aim.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1));

  // Put everything in its place for this screen shape.
  function frame() {
    const tall = aspect < 1, half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    home.set(0, tall ? 3.2 : 2.3, tall ? Math.max(26, 4.55 / (half * aspect)) : Math.max(16.2, 8.6 / (half * aspect)));
    const H = home.z * half, W = H * aspect; // half the height and width seen at the letters
    look.set(0, tall ? H - Math.max(2.4, H * 0.36) : H - 1.4 - low, 0);
    const [K, L1, L2, A, B] = letters;
    const put = (m, x, y) => m.position.set(x, y, 0);
    letters.forEach((m) => (m.visible = !tall)); ticket.group.visible = tall;
    pickables.length = 2; if (tall) pickables.push(ticket.face);
    door.scale.setScalar(tall ? PASS.size : 1);
    if (tall) door.position.set(PASS.x, PASS.y, 0);
    else { put(K, -6.05, 0); put(L1, -0.36, 0); put(L2, 1.6, 0); put(A, 3.98, 0); put(B, 6.52, 0); door.position.set(-3.2, DOOR, 0); }
    step.position.x = door.position.x;
    clockBox.position.set(tall ? 0 : 0.2, tall ? TICKET.clock + TICKET.lift : 4.45, tall ? 0.06 : WALL + 0.98); clockBox.scale.setScalar(tall ? 1.2 : 1);
    line.forEach((c, i) => c.position.set(tall ? 0.8 + i * 0.63 : 2.75 + i * 0.96, tall ? -0.34 : 0, tall ? 3.5 + (i % 2) * 0.12 : 1.35));
    ropes[0].visible = !tall; ropes[1].visible = tall; ropes[1].position.set(0, -0.34, 2.15);
    // things far away or close by are placed by where they should appear at the letters' distance
    const seen = (x, y, z) => { const k = (home.z - z) / home.z; return [home.x + (x - home.x) * k, home.y + (y - home.y) * k, k]; };
    const size = tall ? 10.5 : 8.4, [cx, cy, k] = seen(tall ? 1.75 : 2.7, tall ? 5.2 : 2.9, -60), h = size * k; view.at.value.set(cx, cy, h * 1.77, h);
    boughs.forEach(({ g }, i) => { const sd = i ? 1 : -1, z = 3.2, [x, y, q] = seen(sd * W, look.y + H, z); g.position.set(x, y, z); g.scale.setScalar((tall ? 0.8 : 1) * q); });
    petals.u.room.value.set(tall ? 14 : 30, look.y + H + 1); petals.u.from.value.copy(door.position);
    sun.shadow.needsUpdate = true;
  }

  return {
    scene, camera, pickables, setCountdown,
    // a moving picture of Seongsu can replace the still one behind the doors
    beyond: beyondMat,
    resize(w, h) { aspect = w / h; low = h < 480 ? 0.55 : 0; // short screens: leave room for the button under the letters
      camera.aspect = aspect; camera.updateProjectionMatrix(); frame(); if (state === 'idle') { camera.position.copy(home); camera.lookAt(look); } },
    isBusy: () => state !== 'idle',
    phase: () => ({ state, door: leaves[0].pivot.rotation.y }),
    skipIntro() { intro = 1; },
    open(done) { if (state !== 'idle') return; state = 'doors'; t0 = clock; onDone = done; },
    dispose() { sun.shadow.dispose(); scene.traverse((o) => { if (o.isMesh || o.isPoints) { o.geometry.dispose(); for (const m of [].concat(o.material)) { if (m.map) m.map.dispose(); m.dispose(); } } }); viewTex.dispose(); cloudT.dispose(); },
    update(dt) {
      clock += dt; const t = clock, k = t - t0;
      let open = 0, blow = 0;
      if (state === 'idle') {
        intro = Math.min(1, intro + dt / 3.0); const q = 1 - Math.pow(1 - intro, 3);
        sway.lerp(aim, Math.min(1, dt * 2.5));
        camera.position.set(home.x + Math.sin(t * 0.22) * 0.18 + sway.x * 0.55, home.y + Math.sin(t * 0.29) * 0.05 - sway.y * 0.18 + (1 - q) * 0.5, home.z + (1 - q) * 3);
        camera.lookAt(look.x + sway.x * 0.15, look.y, look.z);
        setDoors(AJAR + (calm ? 0 : Math.sin(t * 0.7) * 0.03));
      } else if (state === 'doors') { // the doors swing open and petals rush out
        open = ease(Math.min(1, Math.max(0, k - 0.2) / 1.5)); blow = Math.sin(Math.min(1, k / 2.2) * Math.PI);
        setDoors(AJAR + (WIDE - AJAR) * open);
        if (k >= 1.6) { state = 'fly'; t0 = clock; from.copy(camera.position); }
      } else { // the camera glides up to the red O and into the light
        const q = ease(Math.min(1, k / 2.2)); open = 1; blow = 0.25 * (1 - q); setDoors(WIDE);
        const d = door.position, a = ease(Math.min(1, k / 1.5));
        camera.position.set(THREE.MathUtils.lerp(from.x, d.x, a), THREE.MathUtils.lerp(from.y, d.y, a), THREE.MathUtils.lerp(from.z, 0.75, q));
        camera.lookAt(THREE.MathUtils.lerp(look.x, d.x, a), THREE.MathUtils.lerp(look.y, d.y, a), -2 * a);
        if (k > 1.55 && onDone) { const f = onDone; onDone = null; f(); }
      }
      halo.material.opacity = open * 0.42;
      boughs.forEach(({ flowers }) => flowers.update(t, blow)); azaleas.update(t, blow); petals.u.uT.value = t + 40; petals.u.blow.value = blow;
      view.shift.value = t * 0.0006; view.ready.value = viewTex.image?.width ? 1 : 0; street.visible = !!beyondMat.map?.image;
      line.forEach((c, i) => { animateChibi(c, t + i, 0); c.userData.head.rotation.y = Math.sin(t * 0.7 + i * 1.7) * 0.35; });
    },
  };
}
