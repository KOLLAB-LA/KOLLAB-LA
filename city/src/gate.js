// Secret Gate: at violet dusk, a stone path over still water leads to the red KOLLAB moon gate. The doors stand
// slightly open, so Seongsu shines through the gap, and the other villages float far behind the wall.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { C, mat, mesh, box, cyl, ball, canvasTex, brickTex, loadTex, roundRect, realTex, rng, chibi, animateChibi } from './common.js';
import { skyDome } from './seongsu/sky.js';
import { createBlossoms, createPetals, fallenPetals, petalTex } from './gate/blossom.js';
import { createIslands } from './gate/islands.js';

const R = 1.9, CY = 2.2, HALF = 21;
const AJAR = 0.68, WIDE = 1.75; // door angles: resting (a gap to peek through) and fully open
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
// The wall rises in one soft wave over the gate.
const bump = (x) => { const k = Math.min(1, Math.abs(x) / 5.9); return 0.5 * (1 + Math.cos(Math.PI * k)); };
const wallTop = (x) => 3.7 + 3.4 * bump(x);

function radial(stops, size = 128) {
  return canvasTex(size, size, (g) => { const h = size / 2, gr = g.createRadialGradient(h, h, 0, h, h, h); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, size, size); });
}
const add = (map, color, opacity, extra = {}) => new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, ...extra });

export function createGate({ touch = false } = {}) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xa878b4, 24, 92);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 700);
  const r = rng(17), rand = (a, b) => a + r() * (b - a);
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- sky ----------
  const sky = skyDome();
  sky.uniforms.top.value.set('#2f2f7c'); sky.uniforms.mid.value.set('#8d5fb4'); sky.uniforms.horizon.value.set('#ffa9b4'); sky.uniforms.cloudCol.value.set('#e79bc4');
  scene.add(sky.dome);
  const soft = radial([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]);
  const starPos = []; for (let i = 0; i < 420; i++) { const a = rand(-1.5, 1.5), e = rand(0.16, 1.2); starPos.push(Math.sin(a) * Math.cos(e) * 260, Math.sin(e) * 260, -Math.cos(a) * Math.cos(e) * 260); }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 2.6, map: soft, color: 0xfff2dc, transparent: true, opacity: 0.85, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  scene.add(stars);
  const moon = new THREE.Group(); scene.add(moon);
  const moonT = canvasTex(256, 256, (g) => {
    const gr = g.createRadialGradient(110, 104, 10, 128, 128, 126); gr.addColorStop(0, '#fffdf4'); gr.addColorStop(0.8, '#ffeccf'); gr.addColorStop(1, '#ffd9c4');
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.fillStyle = 'rgba(214,160,170,.2)';
    [[90, 96, 26], [150, 80, 16], [160, 150, 32], [96, 168, 18], [124, 128, 12]].forEach(([x, y, s]) => { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); });
  });
  mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: moonT, transparent: true, fog: false, depthWrite: false, toneMapped: false }), { cast: false, receive: false, parent: moon });
  mesh(new THREE.PlaneGeometry(4.2, 4.2), add(soft, 0xffc9b8, 0.42), { z: -0.02, cast: false, receive: false, parent: moon });

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight(0xb7a8f0, 0x7a4a72, 1.25));
  const key = new THREE.DirectionalLight(0xffd3d6, 2.1); key.position.set(-7, 13, 13); key.castShadow = true;
  key.shadow.mapSize.setScalar(touch ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 12, bottom: -9, near: 1, far: 40 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.radius = 4; key.shadow.autoUpdate = false; key.shadow.needsUpdate = true;
  scene.add(key);
  const inner = new THREE.PointLight(0xffb878, 9, 13, 1.6); inner.position.set(0, CY - 1.1, 2.3); scene.add(inner);

  // ---------- wall ----------
  const shape = new THREE.Shape(); shape.moveTo(-HALF, -0.6); shape.lineTo(HALF, -0.6);
  for (let i = 0; i <= 120; i++) { const x = HALF - i * (2 * HALF / 120); shape.lineTo(x, wallTop(x)); } shape.closePath();
  const hole = new THREE.Path(); hole.absarc(0, CY, R, 0, Math.PI * 2, true); shape.holes.push(hole);
  const wallGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false, curveSegments: 56 }); wallGeo.translate(0, 0, -0.3);
  const bt = brickTex(); bt.repeat.set(0.55, 0.55);
  mesh(wallGeo, new THREE.MeshStandardMaterial({ map: bt, bumpMap: bt, bumpScale: 3, roughness: 0.8, color: 0xd8cdf0 }), { parent: scene });
  const st = realTex('stone'); st.repeat.set(9, 0.8);
  [-1, 1].forEach((sd) => { const w = HALF - 2.2; box(w, 0.95, 0.78, mat(0x8f88a8, { map: st, roughness: 0.95 }), { x: sd * (2.2 + w / 2), y: 0.32, parent: scene }); });

  roof(scene);

  // ---------- red KOLLAB moon gate ----------
  const red = new THREE.MeshPhysicalMaterial({ color: C.red, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25, emissive: 0x5a0508, emissiveIntensity: 0.55 });
  mesh(new THREE.TorusGeometry(R + 0.1, 0.21, 20, 84), red, { y: CY, z: 0.34, parent: scene });
  mesh(new THREE.TorusGeometry(R + 0.1, 0.21, 12, 60), red, { y: CY, z: -0.34, parent: scene });
  const gold = mat(0xe9c37a, { metalness: 0.9, roughness: 0.25, emissive: 0x6a4210, emissiveIntensity: 0.5 });
  mesh(new THREE.TorusGeometry(R + 0.36, 0.035, 10, 96), gold, { y: CY, z: 0.34, parent: scene });
  const lining = new THREE.CylinderGeometry(R, R, 0.72, 64, 1, true); lining.rotateX(Math.PI / 2);
  mesh(lining, mat(0xffc27a, { side: THREE.BackSide, roughness: 0.6, emissive: 0xff7a3a, emissiveIntensity: 0.3 }), { y: CY, parent: scene });

  const plankT = canvasTex(512, 512, (g, w, h) => {
    const q = rng(9); g.fillStyle = '#b3151b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const x = i * w / 6; g.fillStyle = ['#c61d23', '#cf2128', '#bd1a20'][i % 3]; g.fillRect(x + 3, 0, w / 6 - 6, h);
      for (let k = 0; k < 16; k++) { g.strokeStyle = `rgba(70,0,4,${0.06 + q() * 0.12})`; g.lineWidth = 1 + q() * 2; const lx = x + 6 + q() * (w / 6 - 12); g.beginPath(); g.moveTo(lx, 0); g.bezierCurveTo(lx + 5, h * 0.3, lx - 5, h * 0.6, lx, h); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 2, 0, 4, h);
    }
  }, { repeat: [0.42, 0.42] });
  const doorMat = new THREE.MeshPhysicalMaterial({ map: plankT, color: 0xd8c4cc, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35 });
  const pickables = [];
  function door(side) { // side -1 = left, 1 = right
    const s = new THREE.Shape(), dr = R - 0.01;
    if (side < 0) { s.moveTo(dr, dr); s.absarc(dr, 0, dr, Math.PI / 2, Math.PI * 1.5, false); } else { s.moveTo(-dr, -dr); s.absarc(-dr, 0, dr, -Math.PI / 2, Math.PI / 2, false); }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: false, curveSegments: 40 }); geo.translate(0, 0, -0.065);
    const pivot = new THREE.Group(); pivot.position.set(side * dr, CY, 0.12); scene.add(pivot);
    pickables.push(mesh(geo, doorMat, { parent: pivot }));
    const edge = -side * dr;
    // brass bands, studs and a round handle
    for (const y of [-0.95, 0.95]) { const w = Math.sqrt(dr * dr - y * y) - 0.06; box(w, 0.1, 0.03, gold, { x: edge + side * w / 2, y, z: 0.075, parent: pivot, cast: false }); for (let k = 0; k < 4; k++) ball(0.045, gold, { x: edge + side * (0.16 + k * (w - 0.3) / 3), y, z: 0.1, parent: pivot, cast: false }, 8); }
    cyl(0.23, 0.23, 0.04, gold, { x: edge + side * 0.38, y: 0, z: 0.085, rx: Math.PI / 2, parent: pivot, cast: false }, 28);
    mesh(new THREE.TorusGeometry(0.17, 0.03, 10, 28), gold, { x: edge + side * 0.38, y: -0.1, z: 0.13, rx: -0.12, parent: pivot, cast: false });
    return pivot;
  }
  const doorL = door(-1), doorR = door(1);
  const setDoors = (a) => { doorL.rotation.y = a; doorR.rotation.y = -a; };
  setDoors(AJAR);

  // ---------- Seongsu behind the doors ----------
  const beyondTex = loadTex('/tex/gate_seongsu.webp');
  const beyondMat = new THREE.MeshBasicMaterial({ map: beyondTex, color: 0xffdccb, fog: false, toneMapped: false });
  mesh(new THREE.PlaneGeometry(9.8, 5.5), beyondMat, { y: CY + 0.2, z: -5.2, cast: false, receive: false, parent: scene });
  const cobble = realTex('paver_grey'); cobble.repeat.set(1.4, 2.4);
  mesh(new THREE.PlaneGeometry(4.4, 4.9), new THREE.MeshBasicMaterial({ map: cobble, color: 0xffe3cf, fog: false }), { rx: -Math.PI / 2, y: 0.2, z: -2.75, cast: false, receive: false, parent: scene });
  // light pouring through the gap
  const halo = mesh(new THREE.PlaneGeometry(6.4, 6.4), add(soft, 0xffa060, 0.3), { y: CY, z: 0.62, cast: false, receive: false, parent: scene });
  const beamT = canvasTex(128, 256, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y / h, half = 0.1 + v * 0.36, d = Math.abs(x / w - 0.5) / half, a = Math.max(0, 1 - d * d) * Math.pow(1 - v, 1.15); const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; }
    g.putImageData(im, 0, 0);
  });
  const beam = mesh(new THREE.PlaneGeometry(4.2, 9), add(beamT, 0xffb070, 0.4), { rx: -Math.PI / 2, y: 0.245, z: 4.85, cast: false, receive: false, parent: scene });
  const rays = [-0.34, 0, 0.34].map((a, i) => { const g = new THREE.PlaneGeometry(1.7, 5.4); g.translate(0, -2.7, 0); return mesh(g, add(beamT, 0xffcf96, 0.16), { y: CY + 0.7, z: 0.4 + i * 0.03, rx: -1.0, rz: a, cast: false, receive: false, parent: scene }); });

  // ---------- KOLLAB sign and countdown ----------
  const sign = new THREE.Group(); sign.position.set(0, CY + 3.66, 0.42); sign.rotation.x = 0.07; scene.add(sign);
  box(2.34, 0.72, 0.1, gold, { parent: sign }); box(2.24, 0.62, 0.12, mat(0x0a0a0a, { roughness: 0.35 }), { parent: sign });
  mesh(new THREE.PlaneGeometry(2.1, 0.52), new THREE.MeshBasicMaterial({ map: loadTex('/brand/logo-white-on-black.png'), fog: false }), { z: 0.065, cast: false, receive: false, parent: sign });

  // One digital clock over the door: red seven-segment digits, days then hours:minutes:seconds, with the date under them.
  const silver = mat(0xd3d3d3, { metalness: 0.85, roughness: 0.28 });
  const clockBox = new THREE.Group(); clockBox.position.set(0, CY + 2.84, 0.4); scene.add(clockBox);
  box(3.36, 0.92, 0.12, silver, { parent: clockBox }); box(3.22, 0.78, 0.15, mat(0x0a0a0a, { roughness: 0.4 }), { parent: clockBox });
  const cdCanvas = document.createElement('canvas'); cdCanvas.width = 1280; cdCanvas.height = 300;
  const cdTex = new THREE.CanvasTexture(cdCanvas); cdTex.colorSpace = THREE.SRGBColorSpace; cdTex.anisotropy = 8;
  mesh(new THREE.PlaneGeometry(3.14, 0.736), new THREE.MeshBasicMaterial({ map: cdTex, fog: false, toneMapped: false }), { z: 0.08, cast: false, receive: false, parent: clockBox });
  mesh(new THREE.PlaneGeometry(5.4, 2.4), add(soft, 0xff3a30, 0.2), { z: -0.07, cast: false, receive: false, parent: clockBox });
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

  // ---------- people in line behind the velvet rope ----------
  const line = [
    { backpack: 0x3d7bd9, seed: 11, shirt: 0xff8fb1 },
    { cap: 0xff7a2f, backpack: 0xf3cf63, seed: 12, shirt: 0x3d7bd9 },
    { headphones: true, seed: 13, shirt: 0x2f9e8f },
    { long: true, seed: 14, shirt: 0xc7a0e8, hair: 0xe0b45e },
    { cap: 0x7a62c9, seed: 15, shirt: 0xf3cf63 },
  ].map((o, i) => { const c = chibi(o); c.scale.setScalar(1.12); c.rotation.y = -Math.PI / 2 + (i % 2 ? 0.45 : 0.2); scene.add(c); return c; });
  const rope = mat(C.red, { roughness: 0.6 }), posts = [-7.4, -5.2, -3.0, 2.2, 4.4, 6.6, 8.8], RZ = 2.12;
  posts.forEach((x, i) => {
    cyl(0.2, 0.24, 0.06, gold, { x, y: 0.18, z: RZ, parent: scene }, 20); cyl(0.045, 0.05, 1.0, gold, { x, y: 0.68, z: RZ, parent: scene }, 12); ball(0.085, gold, { x, y: 1.23, z: RZ, parent: scene }, 14);
    if (i === posts.length - 1 || x === -3.0) return;
    const a = new THREE.Vector3(x, 1.12, RZ), b = new THREE.Vector3(posts[i + 1], 1.12, RZ), mid = a.clone().lerp(b, 0.5); mid.y -= 0.36;
    mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 16, 0.04, 8), rope, { parent: scene });
  });

  // ---------- still water and the stone path ----------
  const mirror = new Reflector(new THREE.PlaneGeometry(2 * HALF, 26), { textureWidth: touch ? 512 : 1280, textureHeight: touch ? 512 : 1024, clipBias: 0.003, multisample: touch ? 0 : 4,
    shader: {
      name: 'GatePond',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uN: { value: null }, uT: { value: 0 }, uGlow: { value: 0.5 } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vP; varying vec3 vW; void main(){ vP = textureMatrix * vec4(position,1.0); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D tDiffuse, uN; uniform float uT, uGlow; varying vec4 vP; varying vec3 vW;
        void main(){ vec2 a = texture2D(uN, vW.xz * 0.11 + vec2(uT * 0.010, uT * 0.014)).xy - 0.5, b = texture2D(uN, vW.xz * 0.23 - vec2(uT * 0.013, uT * 0.006)).xy - 0.5;
          vec2 n = a + b; vec4 p = vP; p.xy += n * 0.05 * p.w; vec3 c = texture2DProj(tDiffuse, p).rgb;
          float f = pow(1.0 - clamp(normalize(cameraPosition - vW).y, 0.0, 1.0), 2.2);
          vec3 deep = vec3(0.055, 0.045, 0.16);
          c = mix(deep, c, 0.42 + 0.5 * f) + vec3(1.0, 0.55, 0.25) * uGlow * 0.10 * exp(-dot(vW.xz, vW.xz) * 0.03);
          c += smoothstep(0.30, 0.46, n.x + n.y) * vec3(1.0, 0.8, 0.9) * 0.16;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    } });
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(0, -0.06, 13.3); scene.add(mirror);
  const wn = new THREE.TextureLoader().load('/tex/waternormals.jpg'); wn.wrapS = wn.wrapT = THREE.RepeatWrapping; mirror.material.uniforms.uN.value = wn;
  // the picture in the water is refreshed every other frame on phones
  const shoot = mirror.onBeforeRender; let tick = 0;
  mirror.onBeforeRender = function (...a) { if (!touch || tick++ % 2 === 0) shoot.apply(this, a); };

  const slabT = realTex('plaster'); slabT.repeat.set(0.7, 0.7);
  const slab = mat(0x9c92b4, { map: slabT, roughness: 0.85 });
  box(2 * HALF, 0.36, 2.3, slab, { y: -0.03, z: 1.43, parent: scene }); // the bank along the wall, where people wait
  box(4.2, 0.2, 1.0, slab, { y: 0.1, z: 0.85, parent: scene });
  const spots = [];
  for (let i = 0; i < 12; i++) {
    const z = 3.12 + i * 1.12, w = 2.5 + rand(-0.2, 0.2), x = rand(-0.07, 0.07), s = new THREE.Shape(), d = 1.0, c = 0.13;
    s.moveTo(-w / 2 + c, -d / 2); s.lineTo(w / 2 - c, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + c); s.lineTo(w / 2, d / 2 - c); s.quadraticCurveTo(w / 2, d / 2, w / 2 - c, d / 2); s.lineTo(-w / 2 + c, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - c); s.lineTo(-w / 2, -d / 2 + c); s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + c, -d / 2);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); g.rotateX(-Math.PI / 2);
    mesh(g, slab, { x, y: -0.05, z, ry: rand(-0.025, 0.025), parent: scene });
    for (let k = 0; k < 11; k++) { const e = r() < 0.5 ? -1 : 1; spots.push([x + e * w / 2 * Math.pow(r(), 0.45) * 0.95, 0.2, z + rand(-0.45, 0.45)]); }
  }

  // stone lanterns with a warm light, two pairs along the path
  const stone = mat(0xa9a2bb, { map: slabT, roughness: 0.9 }), lit = new THREE.MeshBasicMaterial({ color: 0xffd896, fog: false, toneMapped: false }), glows = [];
  [[-1.95, 3.7], [1.95, 3.7], [-1.95, 6.9], [1.95, 6.9]].forEach(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, -0.05, z); g.scale.setScalar(0.68); scene.add(g);
    cyl(0.36, 0.42, 0.24, stone, { y: 0.1, parent: g }, 8); cyl(0.1, 0.14, 0.72, stone, { y: 0.56, parent: g }, 8); cyl(0.3, 0.16, 0.16, stone, { y: 0.98, parent: g }, 8);
    cyl(0.2, 0.2, 0.3, lit, { y: 1.21, parent: g, cast: false }, 8); for (let i = 0; i < 4; i++) box(0.07, 0.32, 0.07, stone, { x: Math.cos(i * 1.571 + 0.785) * 0.2, z: Math.sin(i * 1.571 + 0.785) * 0.2, y: 1.21, parent: g });
    mesh(new THREE.ConeGeometry(0.46, 0.26, 8), stone, { y: 1.49, parent: g }); ball(0.08, stone, { y: 1.67, parent: g }, 10);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: 0xffa95a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(2.1); s.position.y = 1.2; g.add(s); glows.push(s);
  });

  // ---------- cherry trees ----------
  const bl = createBlossoms(scene, { density: touch ? 0.62 : 1 });
  [-1, 1].forEach((sd) => { // two old trees leaning over the gate
    const X = (x) => sd * (x + (sd > 0 ? 1.75 : 1.15)), dz = sd < 0 ? 0 : 0.35;
    bl.limb([[X(6.7), -0.2, 1.5 + dz], [X(6.1), 1.3, 1.6 + dz], [X(6.75), 2.9, 1.5 + dz], [X(6.0), 4.5, 1.7 + dz]], 0.5, 0.3);
    const a = bl.limb([[X(6.05), 4.4, 1.7 + dz], [X(5.6), 5.3, 2.1 + dz], ...(touch ? [[X(3.6), 6.6, 2.4 + dz], [X(1.7), 7.3, 2.6 + dz]] : [[X(4.5), 6.2, 2.4 + dz], [X(3.0), 6.7, 2.6 + dz]])], 0.27, 0.06);
    const b = bl.limb([[X(6.2), 4.2, 1.7 + dz], [X(7.2), 5.4, 1.4 + dz], [X(8.8), 6.0, 1.2 + dz], [X(10.4), 5.9, 1.2 + dz]], 0.26, 0.06);
    const c = bl.limb([[X(6.5), 3.2, 1.6 + dz], [X(5.6), 3.9, 2.4 + dz], [X(5.0), 4.4, 3.1 + dz]], 0.15, 0.04);
    bl.along(a, 0.2, 1, 7, 0.86, 56, 1.8); bl.along(b, 0.2, 1, 7, 1.05, 60, 1.9); bl.along(c, 0.5, 1, 3, 0.5, 24, 1.0);
    const mound = ball(1, mat(0x5d5470, { roughness: 1, flatShading: true }), { x: X(6.7), y: -0.15, z: 1.7 + dz, parent: scene }, 9); mound.scale.set(1.5, 0.42, 0.95);
    for (let i = 0; i < 9; i++) bl.puff(X(6.7) + Math.cos(i * 0.7) * 1.25, 0.12, 1.7 + dz + Math.sin(i * 0.7) * 0.8, 0.3, 9, 0.2);
    // small trees further out along the wall
    const t2 = bl.limb([[X(12.4), 0, 0.9], [X(12.1), 2, 1.0], [X(12.6), 4.4, 1.0]], 0.3, 0.12); bl.along(t2, 0.75, 1, 5, 1.7, 80, 1.2);
    // blossoms spilling over the wall
    for (let i = 0; i < 6; i++) { const x = 4.4 + i * 1.5; bl.puff(X(x), wallTop(x) + 0.75, -0.7, 0.75, 26, 0.4); }
  });
  
  // flowers climbing the red ring on one side, and at the foot of the wall
  for (let i = 0; i < 34; i++) { const a = THREE.MathUtils.degToRad(158 + i * 3.3), rr = R + 0.24 + rand(-0.12, 0.2); bl.puff(Math.cos(a) * rr, CY + Math.sin(a) * rr, 0.5, 0.15 + 0.13 * Math.sin(i / 33 * Math.PI), 5 + 13 * Math.sin(i / 33 * Math.PI), 0.15, 0.55); }
  [-1, 1].forEach((sd) => { for (let i = 0; i < 13; i++) bl.puff(sd * (2.9 + i * 0.95 + rand(-0.2, 0.2)), 0.36 + rand(0, 0.12), 0.72 + rand(-0.1, 0.12), 0.36, 13, 0.2); });
  const flowers = bl.finish();

  // ---------- petals, fireflies, mist ----------
  const pTex = petalTex();
  const petals = createPetals(touch ? 300 : 620, pTex); scene.add(petals.mesh);
  for (let i = 0; i < (touch ? 260 : 520); i++) { const x = (r() < 0.5 ? -1 : 1) * (1.4 + Math.pow(r(), 1.5) * 13); spots.push([x, -0.04, rand(2.7, 15)]); }
  scene.add(fallenPetals(spots, pTex));
  const FN = touch ? 34 : 64, fBase = [], fGeo = new THREE.BufferGeometry(), fPos = new Float32Array(FN * 3), fCol = new Float32Array(FN * 3);
  for (let i = 0; i < FN; i++) fBase.push([rand(-9, 9), rand(0.4, 6), rand(0.8, 10), rand(0, 6.28), rand(0.4, 1.2)]);
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3)); fGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
  const flies = new THREE.Points(fGeo, new THREE.PointsMaterial({ size: 0.24, map: soft, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); flies.frustumCulled = false; scene.add(flies);
  const mists = [[-6, 0.7, 1.9, 11, 2.6], [6.5, 0.6, 2.4, 12, 2.4], [-3, 9, -13, 34, 7], [8, 7.4, -12.5, 32, 6]].map(([x, y, z, w, h], i) => { const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: soft, color: i < 2 ? 0xe8b8e0 : 0xf0a8cc, transparent: true, opacity: i < 2 ? 0.2 : 0.42, depthWrite: false, fog: false }), { x, y, z, cast: false, receive: false, parent: scene }); m.userData.x = x; return m; });

  const islands = createIslands(scene);

  // the whole gate opening can be tapped
  pickables.push(mesh(new THREE.CircleGeometry(R + 0.35, 32), new THREE.MeshBasicMaterial({ visible: false }), { y: CY, z: 0.7, cast: false, receive: false, parent: scene }));

  // ---------- behaviour ----------
  let state = 'idle', t0 = 0, clock = 0, onDone = null, aspect = 1, intro = calm ? 1 : 0;
  const home = new THREE.Vector3(0, 2.5, 14.5), look = new THREE.Vector3(0, 3.3, 0), sway = new THREE.Vector2(), aim = new THREE.Vector2();
  if (!touch) addEventListener('pointermove', (e) => aim.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1));

  function frame() {
    const tall = aspect < 1, half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    home.z = tall ? Math.max(14.5, 4.25 / (half * aspect)) : Math.max(15.2, 8.6 / (half * aspect));
    home.y = tall ? 3.0 : 2.5; look.y = tall ? 4.1 : 4.25;
    const top = look.y + home.z * half; // highest point seen on the gate's plane
    line.forEach((c, i) => c.position.set(tall ? 2.62 + i * 0.66 : 2.85 + i * 0.96, 0.15, tall ? 1.3 + (i % 2) * 0.3 : 1.45)); // phones are narrow: the line stands closer together
    if (tall) { islands.place([[-2.3, top - 2.5, 0.56], [2.5, top - 3.6, 0.54], [-2.75, top - 4.75, 0.46], [1.75, top - 1.45, 0.46]], home); moon.position.set(0.6, 3 + (top - 6.2) * 4.6, -60); moon.scale.setScalar(6.5); }
    else { const w = home.z * half * aspect; islands.place([[-w * 0.76, top - 1.75, 0.6], [-w * 0.37, top - 1.3, 0.5], [w * 0.36, top - 1.35, 0.5], [w * 0.77, top - 1.7, 0.6]], home); moon.position.set(-w * 0.1 * 4.5, 3 + (top - 4.4) * 4.6, -60); moon.scale.setScalar(9); }
  }
  const flyTo = CY + 0.25;

  return {
    scene, camera, pickables, setCountdown,
    // a moving picture of Seongsu can replace the still one behind the doors
    beyond: beyondMat,
    resize(w, h) { aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix(); frame(); if (state === 'idle') { camera.position.copy(home); camera.lookAt(look); } },
    isBusy: () => state !== 'idle',
    phase: () => ({ state, door: doorL.rotation.y }),
    skipIntro() { intro = 1; },
    open(done) { if (state !== 'idle') return; state = 'doors'; t0 = clock; onDone = done; key.shadow.autoUpdate = true; },
    dispose() { mirror.dispose(); key.shadow.dispose(); scene.traverse((o) => { if (o.isMesh || o.isPoints) { o.geometry.dispose(); for (const m of [].concat(o.material)) { if (m.map) m.map.dispose(); m.dispose(); } } }); },
    update(dt) {
      clock += dt; const t = clock, k = t - t0;
      let open = 0, blow = 0;
      if (state === 'idle') {
        intro = Math.min(1, intro + dt / 3.4); const q = 1 - Math.pow(1 - intro, 3);
        sway.lerp(aim, Math.min(1, dt * 2.5));
        camera.position.set(home.x + Math.sin(t * 0.22) * 0.22 + sway.x * 0.5, home.y + Math.sin(t * 0.29) * 0.07 - sway.y * 0.2 + (1 - q) * 1.1, home.z + (1 - q) * 5);
        camera.lookAt(look.x + sway.x * 0.15, look.y, look.z);
        setDoors(AJAR + (calm ? 0 : Math.sin(t * 0.7) * 0.03));
      } else if (state === 'doors') { // the light swells, then the doors swing open and petals rush out
        open = ease(Math.min(1, Math.max(0, k - 0.35) / 1.7)); blow = Math.sin(Math.min(1, k / 2.2) * Math.PI);
        setDoors(AJAR + (WIDE - AJAR) * open);
        if (k >= 2.0) { state = 'fly'; t0 = clock; }
      } else { // the camera glides over the path and through the gate
        const q = ease(Math.min(1, k / 2.2)); open = 1; blow = 0.25 * (1 - q); setDoors(WIDE);
        camera.position.set(THREE.MathUtils.lerp(camera.position.x, 0, 0.08), THREE.MathUtils.lerp(home.y, flyTo, q), THREE.MathUtils.lerp(home.z, -1.4, q));
        camera.lookAt(0, THREE.MathUtils.lerp(look.y, flyTo, q), -6);
        if (k > 1.55 && onDone) { const f = onDone; onDone = null; f(); }
      }
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.3);
      halo.material.opacity = 0.16 + pulse * 0.07 + open * 0.4; beam.material.opacity = 0.34 + pulse * 0.1 + open * 0.12; beam.scale.x = 1 + open * 1.1;
      rays.forEach((m, i) => { m.material.opacity = 0.1 + 0.07 * Math.sin(t * 0.8 + i * 2) + open * 0.2; });
      inner.intensity = 8 + pulse * 2.5 + open * 34;
      mirror.material.uniforms.uT.value = t; mirror.material.uniforms.uGlow.value = 0.6 + open;
      flowers.update(t, blow); petals.u.uT.value = t + 40; petals.u.blow.value = blow;
      sky.uniforms.shift.value = t * 0.0011; stars.material.opacity = 0.72 + 0.16 * Math.sin(t * 1.9);
      glows.forEach((s, i) => { s.material.opacity = 0.5 + 0.07 * Math.sin(t * 3.1 + i * 2) + 0.03 * Math.sin(t * 11 + i); });
      mists.forEach((m, i) => { m.position.x = m.userData.x + Math.sin(t * 0.1 + i * 2) * 1.6; });
      for (let i = 0; i < FN; i++) {
        const [x, y, z, a, s] = fBase[i]; fPos[i * 3] = x + Math.sin(t * 0.35 * s + a) * 0.9; fPos[i * 3 + 1] = y + Math.sin(t * 0.5 * s + a * 2) * 0.5; fPos[i * 3 + 2] = z + Math.cos(t * 0.3 * s + a) * 0.7;
        const g = Math.pow(0.5 + 0.5 * Math.sin(t * 1.6 * s + a * 3), 3); fCol[i * 3] = g; fCol[i * 3 + 1] = g * 0.84; fCol[i * 3 + 2] = g * 0.5;
      }
      fGeo.attributes.position.needsUpdate = fGeo.attributes.color.needsUpdate = true;
      line.forEach((c, i) => { animateChibi(c, t + i, 0); c.userData.head.rotation.y = Math.sin(t * 0.7 + i * 1.7) * 0.35; });
      islands.update(t);
    },
  };
}

// Dark hanok tiles that follow the wave of the wall, front and back.
function roof(scene) {
  const D = 1.35, RISE = 0.72, TR = 0.13, N = 900, NZ = 10;
  const xs = [], arc = [0]; for (let i = 0; i <= N; i++) xs.push(-HALF + 2 * HALF * i / N);
  for (let i = 1; i <= N; i++) arc.push(arc[i - 1] + Math.hypot(xs[i] - xs[i - 1], wallTop(xs[i]) - wallTop(xs[i - 1])));
  const pitch = TR * 2.15, ribs = Math.round(arc[N] / pitch), tileM = mat(0x474a5a, { roughness: 0.42, metalness: 0.2, side: THREE.DoubleSide }), darkM = mat(0x2c2d3a, { roughness: 0.45, metalness: 0.2 });
  const y = (i, v) => wallTop(xs[i]) - 0.12 + RISE * Math.pow(1 - v, 1.5) + TR * 0.75 * Math.abs(Math.sin(Math.PI * arc[i] / arc[N] * ribs));
  for (const sd of [1, -1]) {
    const pos = new Float32Array((N + 1) * (NZ + 1) * 3), idx = []; let k = 0;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= N; i++) { const v = j / NZ; pos[k++] = xs[i]; pos[k++] = y(i, v); pos[k++] = sd * v * D; }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, c = a + N + 1; sd > 0 ? idx.push(a, c, a + 1, a + 1, c, c + 1) : idx.push(a, a + 1, c, a + 1, c + 1, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); mesh(geo, tileM, { parent: scene });
    if (sd < 0) break;
    // round end tiles along the edge, with a small flower pressed into each one
    const capT = canvasTex(64, 64, (g) => { g.fillStyle = '#5a5d70'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#30313f'; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.stroke(); g.fillStyle = '#8a8da2'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(32 + Math.cos(i * 1.257 - 1.57) * 11, 32 + Math.sin(i * 1.257 - 1.57) * 11, 7.5, 0, 7); g.fill(); } g.fillStyle = '#30313f'; g.beginPath(); g.arc(32, 32, 4, 0, 7); g.fill(); });
    const cg = new THREE.CylinderGeometry(TR, TR, 0.1, 16); cg.rotateX(Math.PI / 2);
    const caps = new THREE.InstancedMesh(cg, [darkM, mat(0xffffff, { map: capT, roughness: 0.6 }), darkM], ribs), m = new THREE.Matrix4();
    let i = 0; for (let n = 0; n < ribs; n++) { const at = (n + 0.5) / ribs * arc[N]; while (i < N && arc[i] < at) i++; m.setPosition(xs[i], y(i, 1) - TR * 0.55, D + 0.02); caps.setMatrixAt(n, m); }
    caps.castShadow = true; caps.frustumCulled = false; scene.add(caps);
  }
  class Top extends THREE.Curve { constructor(dy, z) { super(); this.dy = dy; this.z = z; } getPoint(t, p = new THREE.Vector3()) { const x = -HALF + 2 * HALF * t; return p.set(x, wallTop(x) + this.dy, this.z); } }
  mesh(new THREE.TubeGeometry(new Top(RISE + 0.06, 0), 260, 0.2, 8), darkM, { parent: scene });
  mesh(new THREE.TubeGeometry(new Top(RISE + 0.24, 0), 260, 0.12, 8), tileM, { parent: scene });
  mesh(new THREE.TubeGeometry(new Top(-0.3, 0.62), 260, 0.16, 6), mat(C.woodDark), { parent: scene });
  // a red beam under the eaves, like a painted palace roof
  mesh(new THREE.TubeGeometry(new Top(-0.34, 0.92), 260, 0.075, 6), mat(C.redDeep), { parent: scene });
}
