// Day (bright spring) and evening (golden-hour sunset) looks, with a smooth blend between them.
import * as THREE from 'three';
import { canvasTex, rng } from '../common.js';

export const LOOKS = {
  day: {
    top: '#7fbde8', mid: '#cfe7f7', horizon: '#fff3e6', cloud: '#ffffff', fog: '#e6f0f6',
    hemiSky: '#e3f1ff', hemiGround: '#b7d3a4', hemi: 0.55,
    sun: '#fff1dc', sunI: 2.6, sunPos: [-30, 42, 26],
    exposure: 0.92, env: 0.32, water: '#6fb0c6',
    interior: 0.3, signs: 0.45, lamp: 0.15, bulbs: 0.12, screens: 1.0, petals: 0.5, iridescence: 0.3, trainWin: 0.05,
  },
  evening: {
    top: '#c98fbf', mid: '#f2a9bd', horizon: '#ffc99a', cloud: '#ffd0cf', fog: '#f6c4bf',
    hemiSky: '#ffc6d6', hemiGround: '#d6a0a6', hemi: 0.95,
    sun: '#ffb07c', sunI: 2.1, sunPos: [-46, 20, -22],
    exposure: 1.0, env: 0.3, water: '#d9a9c0',
    interior: 1.3, signs: 1.5, lamp: 2.4, bulbs: 2.6, screens: 1.15, petals: 0.95, iridescence: 1.0, trainWin: 1.2,
  },
};

function cloudTex() {
  const r = rng(77);
  return canvasTex(1024, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const cx = r() * w, cy = h * (0.35 + r() * 0.45), s = 30 + r() * 60;
      for (let k = 0; k < 6; k++) {
        const x = cx + (r() - 0.5) * s * 2.4, y = cy + (r() - 0.5) * s * 0.5, rr = s * (0.5 + r() * 0.6);
        const gr = g.createRadialGradient(x, y, 0, x, y, rr);
        gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
      }
    }
  });
}

export function skyDome() {
  const uniforms = {
    top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, cloudCol: { value: new THREE.Color() },
    clouds: { value: cloudTex() }, shift: { value: 0 },
  };
  uniforms.clouds.value.wrapS = THREE.RepeatWrapping;
  const m = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; varying vec2 vUv; void main(){ vP = normalize(position); vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, mid, horizon, cloudCol; uniform sampler2D clouds; uniform float shift; varying vec3 vP; varying vec2 vUv;
      void main(){ float h = clamp(abs(vP.y) * 1.4, 0.0, 1.0);
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.22, h)); c = mix(c, top, smoothstep(0.22, 0.75, h));
        vec2 cu = vec2(vUv.x * 3.0 + shift, (h - 0.02) / 0.35);
        float a = (cu.y > 0.0 && cu.y < 1.0) ? texture2D(clouds, cu).a : 0.0;
        c = mix(c, cloudCol, a * 0.9);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 16), m);
  dome.userData.keep = true;
  return { dome, uniforms };
}

function petalSprite() {
  return canvasTex(64, 64, (g) => {
    g.translate(32, 32); g.rotate(0.6);
    const gr = g.createLinearGradient(-20, 0, 20, 0); gr.addColorStop(0, '#ffd6e2'); gr.addColorStop(1, '#f6a3bd');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -26); g.bezierCurveTo(22, -16, 18, 18, 0, 26); g.bezierCurveTo(-18, 18, -22, -16, 0, -26); g.fill();
  });
}

export function petals(n = 520) {
  const r = rng(31), pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (r() - 0.5) * 60; pos[i * 3 + 1] = r() * 14; pos[i * 3 + 2] = -22 + r() * 42; seed[i] = r(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ map: petalSprite(), size: 0.22, transparent: true, depthWrite: false, opacity: 0.6, sizeAttenuation: true, color: 0xffffff });
  const pts = new THREE.Points(geo, m); pts.frustumCulled = false; pts.userData.keep = true;
  return {
    points: pts, material: m,
    update(dt, t) {
      for (let i = 0; i < n; i++) {
        const k = seed[i];
        pos[i * 3 + 1] -= dt * (0.5 + k * 0.6);
        pos[i * 3] += dt * (0.5 + Math.sin(t * (0.7 + k) + k * 9) * 0.6);
        pos[i * 3 + 2] += dt * Math.cos(t * 0.6 + k * 5) * 0.3;
        if (pos[i * 3 + 1] < 0.02) { pos[i * 3 + 1] = 10 + k * 4; pos[i * 3] = (r() - 0.5) * 60; pos[i * 3 + 2] = -22 + r() * 42; }
        if (pos[i * 3] > 32) pos[i * 3] -= 64;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// Linear blend of two looks: k = 0 day, 1 evening.
const ca = new THREE.Color(), cb = new THREE.Color();
export function blendLook(k) {
  const a = LOOKS.day, b = LOOKS.evening, out = {};
  for (const key of Object.keys(a)) {
    const va = a[key], vb = b[key];
    if (typeof va === 'number') out[key] = va + (vb - va) * k;
    else if (Array.isArray(va)) out[key] = va.map((v, i) => v + (vb[i] - v) * k);
    else out[key] = ca.set(va).clone().lerp(cb.set(vb), k);
  }
  return out;
}
