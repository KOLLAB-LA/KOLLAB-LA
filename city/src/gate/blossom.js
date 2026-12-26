// Cherry blossoms for the Secret Gate: curved old trees, weeping strands, falling and floating petals.
// All flowers share one drawn texture and one instanced mesh, so the whole garden stays a few draw calls.
import * as THREE from 'three';
import { canvasTex, rng, mat, C } from '../common.js';

const r = rng(41);
const rand = (a, b) => a + r() * (b - a);

// A cluster of five-petal cherry flowers on a transparent square.
function clusterTex() {
  const q = rng(5);
  return canvasTex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    const cols = ['#ffc4d8', '#ffd5e3', '#ffb1cb', '#ffe6ee', '#f99fbf', '#fff3f7'];
    for (let i = 0; i < 34; i++) {
      const a = q() * Math.PI * 2, d = Math.sqrt(q()) * 92, s = 17 + q() * 11;
      g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(q() * 6.3); g.scale(1, 0.72 + q() * 0.28);
      const c = cols[Math.min(cols.length - 1, (i / 34 * 4 + q() * 2) | 0)];
      for (let k = 0; k < 5; k++) {
        g.save(); g.rotate(k * Math.PI * 0.4);
        g.fillStyle = c; g.beginPath(); g.moveTo(0, 0);
        g.bezierCurveTo(s * 0.62, -s * 0.35, s * 0.5, -s * 1.05, s * 0.12, -s * 1.02); g.lineTo(0, -s * 0.86); g.lineTo(-s * 0.12, -s * 1.02);
        g.bezierCurveTo(-s * 0.5, -s * 1.05, -s * 0.62, -s * 0.35, 0, 0); g.fill();
        g.strokeStyle = 'rgba(214,84,128,.28)'; g.lineWidth = 1; g.stroke(); g.restore();
      }
      g.fillStyle = '#d9427a'; g.beginPath(); g.arc(0, 0, s * 0.15, 0, 7); g.fill();
      g.fillStyle = '#ffe9a8'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(Math.cos(k * 1.26) * s * 0.27, Math.sin(k * 1.26) * s * 0.27, s * 0.05, 0, 7); g.fill(); }
      g.restore();
    }
  });
}

export function petalTex() {
  return canvasTex(64, 64, (g) => {
    const gr = g.createLinearGradient(0, 6, 0, 58); gr.addColorStop(0, '#fff1f5'); gr.addColorStop(1, '#ffa9c6');
    g.fillStyle = gr; g.beginPath(); g.moveTo(32, 58); g.bezierCurveTo(4, 40, 10, 6, 27, 6); g.lineTo(32, 13); g.lineTo(37, 6); g.bezierCurveTo(54, 6, 60, 40, 32, 58); g.fill();
  });
}

export function createBlossoms(scene, { density = 1 } = {}) {
  const items = []; // [x, y, z, size, shade 0..1, sway]
  const bark = new THREE.MeshStandardMaterial({ color: 0x3d2b33, roughness: 0.95 });

  function limb(points, r0, r1) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const seg = Math.max(8, points.length * 7), rad = r0 > 0.15 ? 10 : 6;
    const geo = new THREE.TubeGeometry(curve, seg, 1, rad), p = geo.attributes.position, c = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      curve.getPointAt(i / seg, c);
      const k = i / seg, w = (r0 + (r1 - r0) * Math.pow(k, 0.7)) * (1 + 0.09 * Math.sin(i * 1.9));
      for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j; const kn = w * (1 + 0.12 * Math.sin(j * 2.4 + i * 0.6)); p.setXYZ(n, c.x + (p.getX(n) - c.x) * kn, c.y + (p.getY(n) - c.y) * kn, c.z + (p.getZ(n) - c.z) * kn); }
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, bark); m.castShadow = m.receiveShadow = true; scene.add(m);
    return curve;
  }
  // A soft cloud of flowers around a point
  function puff(x, y, z, rad, n, sway = 0.5, size = 1) {
    for (let i = 0; i < n * density; i++) {
      const a = r() * 6.283, b = Math.acos(2 * r() - 1), d = rad * Math.pow(r(), 0.45);
      const dy = Math.cos(b) * d * 0.62;
      items.push([x + Math.sin(b) * Math.cos(a) * d, y + dy, z + Math.sin(b) * Math.sin(a) * d * 0.8, rand(0.42, 0.78) * size, THREE.MathUtils.clamp(0.52 + dy / rad * 0.6 + rand(-0.15, 0.15), 0, 1), sway]);
    }
  }
  // Weeping branch: a thin string of flowers hanging down
  function strand(x, y, z, len) {
    const n = Math.ceil(len / 0.2), bend = rand(-0.16, 0.16);
    for (let i = 0; i < n; i++) { const k = i / n; items.push([x + bend * k * k * len + rand(-0.05, 0.05), y - k * len, z + rand(-0.05, 0.05), rand(0.24, 0.36) * (1 - k * 0.4), 0.75 - k * 0.2, 0.4 + k * 2.2]); }
  }
  function along(curve, from, to, n, rad, per, hang = 0) {
    for (let i = 0; i < n; i++) {
      const p = curve.getPointAt(from + (to - from) * (i / Math.max(1, n - 1)));
      puff(p.x + rand(-0.25, 0.25), p.y + rand(-0.05, 0.35), p.z + rand(-0.35, 0.35), rad * rand(0.75, 1.15), per);
      if (hang && r() < 0.85) for (let k = 0; k < 2; k++) strand(p.x + rand(-0.5, 0.5), p.y - 0.15, p.z + rand(-0.4, 0.5), hang * rand(0.45, 1));
    }
  }
  return {
    limb, puff, strand, along,
    // Turn the collected flowers into one mesh
    finish() {
      const map = clusterTex();
      const time = { value: 0 }, gust = { value: 0 };
      const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, emissive: 0xff8fb8, emissiveMap: map, emissiveIntensity: 0.2 });
      m.onBeforeCompile = (s) => {
        s.uniforms.uT = time; s.uniforms.uG = gust;
        s.vertexShader = 'uniform float uT, uG; attribute float aSway;\n' + s.vertexShader.replace('#include <project_vertex>', `
          vec4 ip = instanceMatrix[3];
          float w = uT * 1.1 + ip.x * 0.7 + ip.z * 0.5 + ip.y * 0.35;
          vec3 off = vec3(sin(w), sin(w * 1.7) * 0.35, cos(w * 0.8) * 0.6) * (0.035 + uG * 0.16) * aSway;
          vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); mvPosition.xyz += off;
          mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
      };
      const geo = new THREE.PlaneGeometry(1, 1);
      // light every flower as if it faces up and out, so the clusters read as soft volumes
      const nor = geo.attributes.normal; for (let i = 0; i < nor.count; i++) nor.setXYZ(i, 0, 0.55, 0.83);
      const im = new THREE.InstancedMesh(geo, m, items.length), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
      const sway = new Float32Array(items.length), col = new THREE.Color(), dark = new THREE.Color(0xb76a9c), light = new THREE.Color(0xffffff);
      items.forEach(([x, y, z, sz, shade, sw], i) => {
        e.set(rand(-0.9, 0.7), rand(-0.95, 0.95), rand(0, 6.28)); q.setFromEuler(e); p.set(x, y, z); s.setScalar(sz);
        im.setMatrixAt(i, mtx.compose(p, q, s)); im.setColorAt(i, col.copy(dark).lerp(light, 0.25 + shade * 0.75)); sway[i] = sw;
      });
      geo.setAttribute('aSway', new THREE.InstancedBufferAttribute(sway, 1));
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
      return { mesh: im, count: items.length, update(t, g = 0) { time.value = t; gust.value = g; } };
    },
  };
}

// Falling petals: everything happens in the vertex shader. `blow` pushes them away from the opening door.
export function createPetals(n, tex) {
  const geo = new THREE.InstancedBufferGeometry(); const base = new THREE.PlaneGeometry(1, 1.15);
  geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv);
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a.set([r(), r(), r(), r()], i * 4); b.set([rand(0.09, 0.17), rand(0.45, 1), rand(-1, 1), rand(-1, 1)], i * 4); }
  geo.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); geo.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 4)); geo.instanceCount = n;
  const u = { map: { value: tex }, uT: { value: 0 }, blow: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    vertexShader: `uniform float uT, blow; attribute vec4 aA, aB; varying vec2 vUv; varying float vL, vA;
      mat3 rx(float a){float s=sin(a),c=cos(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);} mat3 rz(float a){float s=sin(a),c=cos(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);} mat3 ry(float a){float s=sin(a),c=cos(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
      void main(){ vUv = uv; float t = uT * aB.y;
        vec3 p; p.y = 11.0 - mod(aA.y * 11.0 + t * 0.62, 11.0);
        p.x = mod(aA.x * 30.0 + t * 0.55 + sin(t * 0.9 + aA.w * 6.28) * 0.9, 30.0) - 15.0;
        p.z = aA.z * 9.5 - 0.6 + cos(t * 0.7 + aA.w * 9.0) * 0.7;
        vec3 d = p - vec3(0.0, 2.1, -0.5); float l = length(d); p += normalize(d) * blow * 7.0 / (0.6 + l * 0.35);
        vec3 q = rz(aA.w * 6.28 + t) * rx(t * 1.7 + aA.x * 6.28) * ry(t * aB.z) * (position * aB.x);
        vL = clamp(1.0 - l * 0.13, 0.0, 1.0); vA = smoothstep(0.0, 0.5, p.y) * smoothstep(11.0, 10.0, p.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vL, vA;
      void main(){ vec4 c = texture2D(map, vUv); if (c.a * vA < 0.05) discard;
        vec3 k = c.rgb * mix(vec3(0.92, 0.78, 1.0), vec3(1.25, 1.08, 0.86), vL);
        gl_FragColor = vec4(k, c.a * vA * 0.95);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 3;
  return { mesh, u };
}

// Petals lying on the water and on the path. spots: [x, y, z]
export function fallenPetals(spots, tex) {
  const geo = new THREE.PlaneGeometry(1, 1.15); geo.rotateX(-Math.PI / 2);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide, emissive: 0xff9fc0, emissiveMap: tex, emissiveIntensity: 0.18 }), spots.length);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  spots.forEach(([x, y, z], i) => { e.set(rand(-0.12, 0.12), rand(0, 6.28), rand(-0.12, 0.12)); im.setMatrixAt(i, mtx.compose(p.set(x, y, z), q.setFromEuler(e), s.setScalar(rand(0.1, 0.19)))); });
  im.receiveShadow = true; im.frustumCulled = false;
  return im;
}
