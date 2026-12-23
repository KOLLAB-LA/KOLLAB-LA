// Six flower clumps (about 0.6-0.9 m) made of curved petals and leaves. Everything uses one picture sheet and vertex colours,
// so each clump is a single mesh.
import * as THREE from 'three';
import { rng } from '/src/common.js';
import { CELLS, GRID } from './cards.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  uv(cell, u, v) { const k = CELLS[cell], m = 0.006; return [((k % GRID) + m + u * (1 - 2 * m)) / GRID, 1 - ((k / GRID | 0) + 1 - (m + v * (1 - 2 * m))) / GRID]; }
  // Curved sheet growing along +y of matrix M, facing +z. bend = total curl (radians), cup = sideways hollow.
  sheet(M, { L, W, nu = 2, nv = 3, bend = 0, bend0 = 0, cup = 0, ruffle = 0, ph = 0, cell, c0, c1, ao0 = 1, round = 0 }) {
    const g = this.p.length / 3, a = new THREE.Color(c0), b = new THREE.Color(c1), c = new THREE.Color(), pts = [], ctr = V(0, L * 0.4, -L * 0.9);
    let y = 0, z = 0;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv, ang = bend0 + bend * v;
      for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1; pts.push(V(u * W / 2, y, z + cup * u * u * W / 2 + ruffle * v * Math.sin(u * 3.1 + ph + v * 2) * W)); }
      y += Math.cos(ang) * L / nv; z += Math.sin(ang) * L / nv;
    }
    const N = pts.map(() => V(0, 0, 0)), W1 = nu + 1, e1 = V(0, 0, 0), e2 = V(0, 0, 0);
    const tri = (q, r, s) => { e1.subVectors(pts[r], pts[q]); e2.subVectors(pts[s], pts[q]); const n = e1.clone().cross(e2); N[q].add(n); N[r].add(n); N[s].add(n); this.i.push(g + q, g + r, g + s); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * W1 + i; tri(k, k + 1, k + W1); tri(k + 1, k + W1 + 1, k + W1); }
    const nm = new THREE.Matrix3().getNormalMatrix(M);
    pts.forEach((q, k) => {
      const v = (k / W1 | 0) / nv, u = (k % W1) / nu;
      const n = N[k].normalize(); if (round) n.lerp(q.clone().sub(ctr).normalize(), round).normalize();
      n.applyMatrix3(nm).normalize(); const w = q.clone().applyMatrix4(M);
      this.p.push(w.x, w.y, w.z); this.n.push(n.x, n.y, n.z); this.u.push(...this.uv(cell, u, v));
      c.copy(a).lerp(b, v).multiplyScalar(ao0 + (1 - ao0) * v); this.c.push(c.r, c.g, c.b);
    });
  }
  tube(a, b, r0, r1, col, sag = 0, seg = 3) {
    const g = this.p.length / 3, c = new THREE.Color(col), d = b.clone().sub(a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, d), rows = 3, [u0, v0] = this.uv('solid', 0.5, 0.5);
    for (let j = 0; j < rows; j++) { const t = j / (rows - 1), o = a.clone().lerp(b, t); o.x += Math.sin(Math.PI * t) * sag; for (let i = 0; i <= seg; i++) { const an = i / seg * 6.2832, n = V(Math.cos(an), 0, Math.sin(an)).applyQuaternion(q), w = o.clone().addScaledVector(n, r0 + (r1 - r0) * t); this.p.push(w.x, w.y, w.z); this.n.push(n.x, n.y, n.z); this.u.push(u0, v0); const k = 0.55 + 0.45 * t; this.c.push(c.r * k, c.g * k, c.b * k); } }
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < seg; i++) { const k = g + j * (seg + 1) + i; this.i.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2); }
  }
  dome(M, r, col, cell = 'stamens') { // little flower centre
    const g = this.p.length / 3, c = new THREE.Color(col), nm = new THREE.Matrix3().getNormalMatrix(M), S = 7;
    const add = (x, y, z, u, v) => { const n = V(x, y, z + 0.4 * r).normalize().applyMatrix3(nm).normalize(), w = V(x, y, z).applyMatrix4(M); this.p.push(w.x, w.y, w.z); this.n.push(n.x, n.y, n.z); this.u.push(...this.uv(cell, u, v)); this.c.push(c.r, c.g, c.b); };
    add(0, 0, r * 0.55, 0.5, 0.5); for (let i = 0; i < S; i++) { const a = i / S * 6.2832; add(Math.cos(a) * r, Math.sin(a) * r, 0, 0.5 + Math.cos(a) * 0.4, 0.5 + Math.sin(a) * 0.4); }
    for (let i = 0; i < S; i++) this.i.push(g, g + 1 + i, g + 1 + (i + 1) % S);
  }
  build() { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); o.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); o.setIndex(this.i); return o; }
}
// matrix whose +z looks along `dir` (the face of a flower), rolled by `roll`
const facing = (pos, dir, roll = 0, s = 1) => { const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), roll)); return new THREE.Matrix4().compose(pos, q, V(s, s, s)); };
const rx = (a) => new THREE.Matrix4().makeRotationX(a), rz = (a) => new THREE.Matrix4().makeRotationZ(a), tr = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
// a leaf at `pos` pointing to azimuth a, raised by `el` radians, blade facing up
const leafAt = (pos, a, el, roll = 0) => new THREE.Matrix4().makeTranslation(pos.x, pos.y, pos.z).multiply(new THREE.Matrix4().makeRotationY(-a - Math.PI / 2)).multiply(rx(-Math.PI / 2 + el)).multiply(new THREE.Matrix4().makeRotationY(roll));
const tint = (r, base, dl = 0.08, dh = 0.015) => '#' + new THREE.Color(base).offsetHSL((r() - 0.5) * 2 * dh, 0, (r() - 0.5) * 2 * dl).getHexString();

// Points spread over a flattened dome: where blooms sit on a bush
function domePts(n, R, H, r, y0 = 0.12) { const out = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = 1 - t * 0.86, rr = Math.sqrt(1 - y * y), a = i * 2.39996 + r() * 0.4; out.push([V(Math.cos(a) * rr * R, y0 + y * (H - y0), Math.sin(a) * rr * R), V(Math.cos(a) * rr, y * 0.9 + 0.12, Math.sin(a) * rr).normalize()]); } return out; }
function bushLeaves(g, n, R, H, r, cell, size, cols, wide = 0.75) {
  for (let i = 0; i < n; i++) {
    const inner = i < n * 0.35, y = r(), rr = Math.sqrt(Math.max(0, 1 - y * y)) * (inner ? 0.62 : 0.8 + r() * 0.2), a = i * 2.39996 + r(), L = size * (0.75 + r() * 0.5), k = (inner ? 0.42 : 0.62) + 0.38 * y;
    const c = new THREE.Color(cols[r() * cols.length | 0]).multiplyScalar(k);
    g.sheet(leafAt(V(Math.cos(a) * rr * R * 0.8, y * H * 0.92 + 0.02, Math.sin(a) * rr * R * 0.8), a + (r() - 0.5) * 0.9, 0.25 + y * 0.5 + (r() - 0.5) * 0.5, (r() - 0.5) * 0.8), { L, W: L * wide, nu: 2, nv: 2, bend: 0.9, bend0: -0.15, cup: 0.25, cell, c0: c, c1: c.clone().multiplyScalar(1.12), round: 0.35 });
  }
}
const GREEN = ['#ffffff', '#eef6de', '#d9e8c8', '#f7ffe8'];

// single blooms: M places them, the face looks along +z
function roseHead(g, M, R, base, r) {
  const deep = '#' + new THREE.Color(base).offsetHSL(-0.012, 0.06, -0.13).getHexString();
  // tight centre, then rings that open outwards
  [[3, 0.2, 0.05, 0.62], [4, 0.42, 0.12, 0.72], [5, 0.66, 0.42, 0.86], [6, 0.86, 0.85, 1.0], [6, 1.0, 1.25, 1.05]].forEach(([n, rad, open, sz], k) => {
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + k * 0.7 + r() * 0.25, L = R * 1.55 * sz, W = R * (1.25 + rad * 0.75) * sz;
      // petal base near the middle, rising along +z and leaning out by `open`
      const m = M.clone().multiply(rz(a)).multiply(tr(0, R * rad * 0.42, -R * 0.2 * k * 0.4)).multiply(rx(Math.PI / 2 - open));
      g.sheet(m, { L, W, nu: 2, nv: 3, bend0: 0.32, bend: k < 2 ? 0.5 : -0.75 - r() * 0.5, cup: k < 2 ? 1.0 : 0.55, ruffle: 0.03, ph: r() * 6, cell: 'petalRound', c0: tint(r, deep, 0.02), c1: tint(r, base, 0.04), ao0: 0.62 });
    }
  });
}
function peonyHead(g, M, R, base, r) {
  const deep = '#' + new THREE.Color(base).offsetHSL(-0.01, 0.1, -0.13).getHexString();
  [[6, 0.12, 0.05, 0.62], [8, 0.3, 0.3, 0.72], [9, 0.5, 0.6, 0.82], [9, 0.72, 0.95, 0.92], [8, 0.9, 1.28, 1.05]].forEach(([n, rad, open, sz], k) => {
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + k * 0.5 + r() * 0.35; g.sheet(M.clone().multiply(rz(a)).multiply(tr(0, R * rad * 0.34, -R * 0.07 * k)).multiply(rx(Math.PI / 2 - open - (r() - 0.5) * 0.25)), { L: R * 1.2 * sz, W: R * (0.85 + rad * 0.5) * sz, nu: 2, nv: 2, bend0: 0.4, bend: k < 3 ? 0.9 : 0.35, cup: 0.6, ruffle: 0.09, ph: r() * 6, cell: 'petalRound', c0: tint(r, deep, 0.03), c1: tint(r, base, 0.05), ao0: 0.6 }); }
  });
}
function cosmosHead(g, M, base, r) {
  const deep = '#' + new THREE.Color(base).offsetHSL(-0.01, 0.05, -0.16).getHexString();
  for (let k = 0; k < 8; k++) g.sheet(M.clone().multiply(rz(k / 8 * 6.283)).multiply(tr(0, 0.006, (k % 2) * 0.002)).multiply(rx(0.24 + r() * 0.12)), { L: 0.047, W: 0.035, nu: 2, nv: 2, bend: -0.35, cup: 0.25, cell: 'petalCosmos', c0: deep, c1: tint(r, base, 0.03) });
  g.dome(M.clone().multiply(tr(0, 0, 0.004)), 0.011, '#ffffff');
}

const make = {
  // 수국
  hydrangea(r, cols) {
    const g = new Geo();
    bushLeaves(g, 62, 0.42, 0.44, r, 'leafBroad', 0.19, GREEN, 0.78);
    domePts(8, 0.33, 0.5, r, 0.2).forEach(([p, d], h) => {
      const R = 0.105 + r() * 0.025, base = cols[h % cols.length]; g.tube(V(p.x * 0.2, 0, p.z * 0.2), p, 0.007, 0.006, '#6f9a4c');
      const n = 96, q = new THREE.Quaternion().setFromUnitVectors(UP, d);
      for (let i = 0; i < n; i++) {
        const y = 1 - (i + 0.5) / n * 1.45, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, nrm = V(Math.cos(a) * rr, y, Math.sin(a) * rr).applyQuaternion(q);
        const pos = p.clone().addScaledVector(nrm, R * (0.93 + r() * 0.14)), s = 0.05 * (0.85 + r() * 0.35), deep = 0.72 + 0.28 * Math.min(1, (y + 0.45) / 0.9);
        const c = new THREE.Color(tint(r, base, 0.05, 0.03)).multiplyScalar(deep);
        nrm.add(V((r() - 0.5) * 0.5, (r() - 0.5) * 0.5, (r() - 0.5) * 0.5));
        g.sheet(facing(pos, nrm, r() * 6.28).multiply(tr(0, -s / 2, 0)), { L: s, W: s, nu: 2, nv: 2, cup: 0.35, bend: 0.5, bend0: -0.25, cell: 'floret', c0: c, c1: c, round: 0.2 });
      }
    });
    return g.build();
  },
  // 장미
  rose(r, cols) {
    const g = new Geo();
    bushLeaves(g, 120, 0.36, 0.56, r, 'leafRose', 0.105, GREEN, 0.7);
    domePts(11, 0.31, 0.62, r, 0.2).forEach(([p, d], h) => {
      const base = cols[h % cols.length], R = 0.052 + r() * 0.016;
      g.tube(V(p.x * 0.15, 0, p.z * 0.15), p, 0.006, 0.0045, '#5d7f3e', (r() - 0.5) * 0.05); d.y += 0.35;
      const M = facing(p, d, r() * 6);
      roseHead(g, M, R, base, r);
      for (let i = 0; i < 4; i++) g.sheet(M.clone().multiply(rz(i * 1.57 + 0.4)).multiply(tr(0, 0, -R * 0.45)).multiply(rx(0.25)), { L: R * 1.25, W: R * 0.45, nu: 1, nv: 2, bend: -0.4, cell: 'leafRose', c0: '#cfe0b8', c1: '#ffffff' });
    });
    return g.build();
  },
  // 튤립
  tulip(r, cols) {
    const g = new Geo();
    for (let t = 0; t < 15; t++) {
      const a = t * 2.39996, d = 0.29 * Math.sqrt((t + 0.4) / 15), x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.4 + r() * 0.13, lean = 0.12 + r() * 0.06;
      const top = V(x + Math.cos(a) * lean * h * d * 3, h, z + Math.sin(a) * lean * h * d * 3), base = cols[t % cols.length], s = 0.92 + r() * 0.25;
      g.tube(V(x, 0, z), top, 0.0065, 0.0055, '#7fa95f', (r() - 0.5) * 0.03, 4);
      const M = facing(top, V(Math.cos(a) * 0.16, 1, Math.sin(a) * 0.16), r() * 6, s), low = '#' + new THREE.Color(base).lerp(new THREE.Color('#f7f0b8'), 0.5).getHexString();
      for (let k = 0; k < 6; k++) { const inr = k % 2; g.sheet(M.clone().multiply(rz(k / 6 * 6.283)).multiply(tr(0, 0.007, 0)).multiply(rx(Math.PI / 2 - 0.95)), { L: 0.098 - inr * 0.006, W: 0.062, nu: 2, nv: 4, bend0: 0.0, bend: 1.28 + (r() - 0.5) * 0.18, cup: 0.72, cell: 'petalTulip', c0: low, c1: tint(r, base, 0.03), ao0: 0.8 }); }
      for (let k = 0; k < 3; k++) { const la = a + k * 2.1 + r(); g.sheet(leafAt(V(x, 0.0, z), la, 1.2 + r() * 0.15), { L: 0.3 + r() * 0.1, W: 0.075, nu: 2, nv: 4, bend: -0.75 - r() * 0.5, cup: 0.65, cell: 'leafLong', c0: '#b9cfb0', c1: '#ffffff', ao0: 0.55, round: 0.25 }); }
    }
    return g.build();
  },
  // 작약
  peony(r, cols) {
    const g = new Geo();
    bushLeaves(g, 84, 0.38, 0.46, r, 'leafLong', 0.19, ['#cfe6b4', '#e4f2cc', '#bcd8a4'], 0.42);
    domePts(7, 0.29, 0.56, r, 0.26).forEach(([p, d], h) => {
      const base = cols[h % cols.length], R = 0.086 + r() * 0.018;
      g.tube(V(p.x * 0.15, 0, p.z * 0.15), p, 0.007, 0.006, '#6b8f4a', (r() - 0.5) * 0.05); d.y += 0.3;
      const M = facing(p, d, r() * 6);
      peonyHead(g, M, R, base, r);
    });
    return g.build();
  },
  // 라벤더
  lavender(r) {
    const g = new Geo();
    for (let i = 0; i < 46; i++) {
      const a = i * 2.39996, t = Math.sqrt((i + 0.5) / 46), lean = t * 0.55 + (r() - 0.5) * 0.12, h = (0.6 - t * 0.12) * (0.85 + r() * 0.25), x = Math.cos(a) * t * 0.1, z = Math.sin(a) * t * 0.1;
      for (const roll of [0, Math.PI / 2]) { const M = tr(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(-a + Math.PI / 2)).multiply(rx(lean)).multiply(new THREE.Matrix4().makeRotationY(roll + a)); const c = new THREE.Color(tint(r, '#ffffff', 0.05)); g.sheet(M, { L: h, W: h, nu: 1, nv: 2, bend: roll ? 0 : 0.12, cell: 'lavender', c0: c, c1: c, ao0: 0.5, round: 0.5 }); }
    }
    for (let i = 0; i < 22; i++) { const a = i * 2.39996; g.sheet(leafAt(V(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05), a, 0.75 + r() * 0.5), { L: 0.24, W: 0.2, nu: 1, nv: 2, bend: -0.5, cell: 'tuft', c0: '#a9b8a4', c1: '#dbe6d8', ao0: 0.5, round: 0.5 }); }
    return g.build();
  },
  // 코스모스
  cosmos(r, cols) {
    const g = new Geo();
    for (let i = 0; i < 20; i++) { const a = i * 2.39996, t = Math.sqrt((i + 0.5) / 20); g.sheet(leafAt(V(Math.cos(a) * t * 0.2, 0, Math.sin(a) * t * 0.2), a, 1.15 - t * 0.35), { L: 0.4 + r() * 0.12, W: 0.34, nu: 2, nv: 2, bend: -0.5, cup: 0.3, cell: 'feather', c0: '#c9dcb8', c1: '#ffffff', ao0: 0.5, round: 0.4 }); }
    for (let t = 0; t < 15; t++) {
      const a = t * 2.39996, d = 0.3 * Math.sqrt((t + 0.5) / 15), h = 0.62 - d * 0.55 + r() * 0.1, x = Math.cos(a) * d, z = Math.sin(a) * d, top = V(x * 1.15, h, z * 1.15), base = cols[t % cols.length];
      g.tube(V(x * 0.35, 0, z * 0.35), top, 0.0045, 0.003, '#6f9a52', (r() - 0.5) * 0.06);
      const M = facing(top, V(Math.cos(a) * (0.35 + r() * 0.5), 0.9, Math.sin(a) * (0.35 + r() * 0.5)), r() * 6, 0.92 + r() * 0.25);
      cosmosHead(g, M, base, r);
    }
    return g.build();
  },
};
export const FLOWERS = [
  ['hydrangea', 11, ['#8fb0f2', '#b79cec', '#a9c6f8', '#efb3d2']], ['hydrangea_pink', 19, ['#f3a3c1', '#f7c6d8', '#fbe9ee', '#e98db4']],
  ['rose', 5, ['#f29ab0', '#f7bccb', '#ee7f9b']], ['rose_red', 6, ['#c8202f', '#d63240', '#b3141f']], ['rose_white', 7, ['#fdf6ee', '#fff9f5', '#fbe9e6']],
  ['tulip', 8, ['#f6d13c', '#ef6f93', '#ffffff', '#e2352f', '#f9a9c0']], ['peony', 9, ['#f6b4c8', '#ef8fb0', '#fbd9e2']],
  ['lavender', 10, []], ['cosmos', 12, ['#f08cb8', '#ffffff', '#d9488a', '#f7bcd6']],
];
export const buildFlower = ([name, seed, cols]) => make[name.split('_')[0]](rng(seed), cols);
// One bloom each (seen from the front, 0.2 m wide) and one leafy sprig, for the small filler flowers in beds and window boxes
export const HEADS = ['cosmos', 'white', 'yellow', 'purple', 'red', 'rose', 'peach', 'sprig'];
export function buildHead(name) {
  const g = new Geo(), r = rng(HEADS.indexOf(name) + 31), M = new THREE.Matrix4(), C = { cosmos: '#f08cb8', white: '#ffffff', yellow: '#f8cf3e', purple: '#a57be6' }[name];
  if (C) cosmosHead(g, M.makeScale(1.75, 1.75, 1.75), C, r);
  else if (name === 'red') roseHead(g, M, 0.058, '#cf2632', r);
  else if (name === 'rose') peonyHead(g, M, 0.072, '#f3a5be', r);
  else if (name === 'peach') roseHead(g, M, 0.058, '#fbd6c4', r);
  else for (let i = 0; i < 15; i++) { const a = i * 2.39996, y = i / 15, L = 0.098 * (1.1 - y * 0.35); g.sheet(leafAt(V(Math.cos(a) * 0.012, 0.01 + y * 0.12, Math.sin(a) * 0.012), a, 0.35 + y * 0.6), { L, W: L * 0.8, nu: 2, nv: 2, bend: 0.7, cup: 0.25, cell: 'leafRose', c0: new THREE.Color(0.8 + y * 0.4, 0.85 + y * 0.4, 0.75 + y * 0.3), c1: new THREE.Color(1.5, 1.6, 1.3) }); }
  return g.build();
}
