// Cherry blossoms and azaleas for the Secret Gate: branches, flower clouds, falling and fallen petals.
// Every flower is a small picture card (tex/gate_cherry.webp, tex/gate_azalea.webp: four pictures each) in one instanced mesh.
import * as THREE from 'three';
import { canvasTex, rng } from '../common.js';

const r = rng(41);
const rand = (a, b) => a + r() * (b - a);

const sheets = {};
function sheet(url) {
  if (!sheets[url]) { const t = (sheets[url] = new THREE.TextureLoader().load(url)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
  return sheets[url];
}

export function petalTex() {
  return canvasTex(64, 64, (g) => {
    const gr = g.createLinearGradient(0, 6, 0, 58); gr.addColorStop(0, '#fff6f8'); gr.addColorStop(1, '#ffc3d3');
    g.fillStyle = gr; g.beginPath(); g.moveTo(32, 58); g.bezierCurveTo(4, 40, 10, 6, 27, 6); g.lineTo(32, 13); g.lineTo(37, 6); g.bezierCurveTo(54, 6, 60, 40, 32, 58); g.fill();
  });
}

// Many cards in one mesh. items: [x, y, z, size, shade 0..1, sway, picture 0..3, rx, ry, rz]
export function cards(parent, items, url, { dark, light = 0xffffff, glow = 0, base = 0, shade = true }) {
  const time = { value: 0 }, gust = { value: 0 }, map = sheet(url);
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow });
  const pic = (s) => {
    s.uniforms.uT = time; s.uniforms.uG = gust;
    s.vertexShader = 'uniform float uT, uG; attribute vec2 aCell; attribute float aSway;\n' + s.vertexShader
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_MAP
          vMapUv = (uv + aCell) * 0.5;
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv = (uv + aCell) * 0.5;
        #endif`)
      // every card is lit as if it faces up and out, so a cluster reads as one soft volume
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(-0.3, 0.62, 0.72, 0.0)).xyz);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 ip = instanceMatrix[3]; float w = uT * 1.1 + ip.x * 0.7 + ip.z * 0.5 + ip.y * 0.35;
        vec3 off = vec3(sin(w), sin(w * 1.7) * 0.35, cos(w * 0.8) * 0.6) * (0.03 + uG * 0.14) * aSway * (${base ? 'uv.y' : '1.0'});`)
      .replace('#include <project_vertex>', `
        vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); mvPosition.xyz += off;
        mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
  };
  m.onBeforeCompile = pic; m.customProgramCacheKey = () => 'gate-cards' + base;
  const geo = new THREE.PlaneGeometry(1, 1); if (base) geo.translate(0, 0.5, 0);
  const im = new THREE.InstancedMesh(geo, m, items.length), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const sway = new Float32Array(items.length), cell = new Float32Array(items.length * 2), col = new THREE.Color(), dk = new THREE.Color(dark), lt = new THREE.Color(light);
  items.forEach(([x, y, z, sz, tone, sw, n, rx, ry, rz], i) => {
    q.setFromEuler(e.set(rx, ry, rz)); im.setMatrixAt(i, mtx.compose(p.set(x, y, z), q, s.setScalar(sz)));
    im.setColorAt(i, col.copy(dk).lerp(lt, tone)); sway[i] = sw; cell[i * 2] = n % 2; cell[i * 2 + 1] = n < 2 ? 1 : 0;
  });
  geo.setAttribute('aSway', new THREE.InstancedBufferAttribute(sway, 1)); geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2));
  im.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42 });
  im.customDepthMaterial.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute vec2 aCell;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = (uv + aCell) * 0.5;\n#endif'); };
  im.castShadow = true; im.receiveShadow = shade; im.frustumCulled = false; parent.add(im);
  return { mesh: im, update(t, g = 0) { time.value = t; gust.value = g; } };
}

// One cherry bough: limb() draws the wood, along() and puff() collect flowers, finish() turns them into one mesh.
export function createBough(parent, { density = 1 } = {}) {
  const items = [], bark = new THREE.MeshStandardMaterial({ color: 0x5b4038, roughness: 0.95 });
  function limb(points, r0, r1) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const seg = Math.max(8, points.length * 7), rad = r0 > 0.12 ? 10 : 6;
    const geo = new THREE.TubeGeometry(curve, seg, 1, rad), p = geo.attributes.position, c = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      curve.getPointAt(i / seg, c);
      const k = i / seg, w = (r0 + (r1 - r0) * Math.pow(k, 0.7)) * (1 + 0.09 * Math.sin(i * 1.9));
      for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j, kn = w * (1 + 0.12 * Math.sin((j % rad) * 2.4 + i * 0.6)); p.setXYZ(n, c.x + (p.getX(n) - c.x) * kn, c.y + (p.getY(n) - c.y) * kn, c.z + (p.getZ(n) - c.z) * kn); }
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, bark); m.castShadow = m.receiveShadow = true; parent.add(m);
    return curve;
  }
  function puff(x, y, z, rad, n, sway = 1) {
    for (let i = 0; i < n * density; i++) {
      const a = r() * 6.283, b = Math.acos(2 * r() - 1), d = rad * Math.pow(r(), 0.45), dy = Math.cos(b) * d * 0.7;
      items.push([x + Math.sin(b) * Math.cos(a) * d, y + dy, z + Math.sin(b) * Math.sin(a) * d * 0.7, rand(0.55, 0.95), THREE.MathUtils.clamp(0.62 + dy / rad * 0.5 + rand(-0.15, 0.15), 0.1, 1), sway, (r() * 4) | 0, rand(-0.7, 0.6), rand(-0.8, 0.8), rand(0, 6.28)]);
    }
  }
  function along(curve, from, to, n, rad, per) {
    for (let i = 0; i < n; i++) { const p = curve.getPointAt(from + (to - from) * (i / Math.max(1, n - 1))); puff(p.x + rand(-0.15, 0.15), p.y + rand(-0.1, 0.2), p.z + rand(-0.2, 0.25), rad * rand(0.75, 1.15), per); }
  }
  return { limb, puff, along, finish: () => cards(parent, items, '/tex/gate_cherry.webp', { dark: 0xf0a9be, light: 0xfff6f8, glow: 0.3, shade: false }) };
}

// Falling petals: everything happens in the vertex shader. `blow` pushes them away from the opening door (at `from`).
export function createPetals(n, tex) {
  const geo = new THREE.InstancedBufferGeometry(); const base = new THREE.PlaneGeometry(1, 1.15);
  geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv);
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a.set([r(), r(), r(), r()], i * 4); b.set([rand(0.07, 0.14), rand(0.45, 1), rand(-1, 1), rand(-1, 1)], i * 4); }
  geo.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); geo.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4)); geo.instanceCount = n;
  const u = { map: { value: tex }, uT: { value: 0 }, blow: { value: 0 }, from: { value: new THREE.Vector3() }, room: { value: new THREE.Vector2(30, 11) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `uniform float uT, blow; uniform vec3 from; uniform vec2 room; attribute vec4 aA, aB; varying vec2 vUv; varying float vA, vS;
      mat3 rx(float a){float s=sin(a),c=cos(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);} mat3 rz(float a){float s=sin(a),c=cos(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);} mat3 ry(float a){float s=sin(a),c=cos(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
      void main(){ vUv = uv; float t = uT * aB.y, H = room.y, W = room.x;
        vec3 p; p.y = H - mod(aA.y * H + t * 0.62, H);
        p.x = mod(aA.x * W + t * 0.55 + sin(t * 0.9 + aA.w * 6.28) * 0.9, W) - W * 0.5;
        p.z = aA.z * 9.0 - 0.6 + cos(t * 0.7 + aA.w * 9.0) * 0.7;
        vec3 d = p - from; float l = length(d); p += normalize(d) * blow * 6.0 / (0.6 + l * 0.35);
        mat3 R = rz(aA.w * 6.28 + t) * rx(t * 1.7 + aA.x * 6.28) * ry(t * aB.z);
        vS = abs((R * vec3(0.0, 0.0, 1.0)).y); vA = smoothstep(0.0, 0.5, p.y) * smoothstep(H, H - 1.0, p.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + R * (position * aB.x), 1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vA, vS;
      void main(){ vec4 c = texture2D(map, vUv); if (c.a * vA < 0.05) discard;
        gl_FragColor = vec4(c.rgb * mix(0.86, 1.04, vS), c.a * vA * 0.95);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 3;
  return { mesh, u };
}

// Petals lying on the stone. spots: [x, y, z]
export function fallenPetals(spots, tex) {
  const geo = new THREE.PlaneGeometry(1, 1.15); geo.rotateX(-Math.PI / 2);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 }), spots.length);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  spots.forEach(([x, y, z], i) => { e.set(rand(-0.12, 0.12), rand(0, 6.28), rand(-0.12, 0.12)); im.setMatrixAt(i, mtx.compose(p.set(x, y, z), q.setFromEuler(e), s.setScalar(rand(0.08, 0.15)))); });
  im.receiveShadow = true; im.frustumCulled = false;
  return im;
}
