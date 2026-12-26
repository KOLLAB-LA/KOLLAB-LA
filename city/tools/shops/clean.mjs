// Fresh paint for the Euljiro houses (Dec 26 2026). The image-to-3D models came with peeling plaster, drip marks and stained
// name boards. This repaints those parts of a model's picture and leaves windows, doors, awnings, plants and pipes alone.
// It works from the finished house: every pixel of the picture knows where it sits on the building (metres, as in photo-specs.js).
const WIDTH = 5.2; // of a normal shop

// clean.json, per shop: wall = which colours count as this wall, paint = its new colour, trim = [[bottom, top, colour]] for stone bands, sides = only these,
// brick = colour of the bricks (only the grey patches are taken off), front = height where the wall above the shop window starts, to = top of
// the wall, keep = areas that stay as they are, [side, from, bottom, to, top] (1 front 2 left 3 right 4 back; from/to is x, or z on the sides).
// plain = on the sides and the back everything outside `keep` is painted, cables included; high = height from where the front may stick out
// (parapets); back = where the back wall is (some houses have an awning there too); soot = lighten dark smoke marks on the bricks;
// bands = [[bottom, top, colour, tile width, tile height, joint colour]] tiled stripes on the front, laid new; no joint colour = one smooth stripe; smooth = [bottom, top]: between these heights
// the whole front is painted, cracks and all; board = [left, right, half height] of the name board around the sign, which every shop listed gets clean and white.
export const CLEAN = JSON.parse((await import('node:fs')).readFileSync(new URL('./clean.json', import.meta.url), 'utf8'));

const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;

// Where on the house is every pixel? Returns position (x, y, z) and the direction it faces, 0 = not used by the model.
export function locate(doc, f, size, w = WIDTH) {
  const P = new Float32Array(size * size * 3), S = new Uint8Array(size * size), k = w / f.width; // S: 1 front 2 left 3 right 4 back 5 up/down
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const pos = p.getAttribute('POSITION'), uv = p.getAttribute('TEXCOORD_0'), ix = p.getIndices().getArray();
    for (let t = 0; t < ix.length; t += 3) {
      const a = [0, 1, 2].map((c) => { const q = pos.getElement(ix[t + c], []), u = uv.getElement(ix[t + c], []); return [(q[0] - f.x) * k, (q[1] - f.ground) * k, (q[2] - f.front) * k, u[0] * size, u[1] * size]; });
      const [A, B, C] = a, ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const side = Math.abs(ny) > 0.6 ? 5 : Math.abs(nz) >= Math.abs(nx) ? (nz > 0 ? 1 : 4) : nx < 0 ? 2 : 3;
      const d = (B[3] - A[3]) * (C[4] - A[4]) - (C[3] - A[3]) * (B[4] - A[4]); if (Math.abs(d) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(A[3], B[3], C[3]) - 1)), x1 = Math.min(size - 1, Math.ceil(Math.max(A[3], B[3], C[3]) + 1));
      const y0 = Math.max(0, Math.floor(Math.min(A[4], B[4], C[4]) - 1)), y1 = Math.min(size - 1, Math.ceil(Math.max(A[4], B[4], C[4]) + 1));
      const e = 1.6 * Math.max(Math.hypot(B[3] - A[3], B[4] - A[4]), Math.hypot(C[3] - A[3], C[4] - A[4]), Math.hypot(C[3] - B[3], C[4] - B[4])) / Math.abs(d); // a little over the edge
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - A[3], py = y + 0.5 - A[4], v = (px * (C[4] - A[4]) - (C[3] - A[3]) * py) / d, w2 = ((B[3] - A[3]) * py - px * (B[4] - A[4])) / d, u = 1 - v - w2;
        const inside = u >= 0 && v >= 0 && w2 >= 0, i = y * size + x;
        if (!inside && (S[i] || u < -e || v < -e || w2 < -e)) continue;
        S[i] = side; for (let c = 0; c < 3; c++) P[i * 3 + c] = A[c] * u + B[c] * v + C[c] * w2;
      }
    }
  }
  return { P, S };
}

// Share of marked pixels in the (2r+1) square around each pixel.
function share(mask, size, r) {
  const sum = new Uint32Array((size + 1) * (size + 1)), out = new Float32Array(size * size), W = size + 1;
  for (let y = 0; y < size; y++) for (let x = 0, row = 0; x < size; x++) { row += mask[y * size + x]; sum[(y + 1) * W + x + 1] = sum[y * W + x + 1] + row; }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = Math.max(0, x - r), b = Math.min(size, x + r + 1), c = Math.max(0, y - r), d = Math.min(size, y + r + 1);
    out[y * size + x] = (sum[d * W + b] - sum[c * W + b] - sum[d * W + a] + sum[c * W + a]) / ((b - a) * (d - c));
  }
  return out;
}

const RULES = {
  pink: (r, g, b) => r >= b - 4 && r >= g - 4 && !(r - g > 95), // pink paint, grey patches, drip marks
  white: (r, g, b) => Math.abs(r - b) < 75 && b < r + 14,
  leafy: (r, g, b) => Math.abs(r - b) < 55 && b < r + 14 && g < r + 6, // white wall with climbing plants
  yellow: (r, g, b) => r >= g - 3 && r >= b - 4,
  grey: (r, g, b) => Math.abs(r - b) < 60 && b < r + 22,
};

// The cracks of some fronts are part of the shape. This presses the open wall between the `smooth` heights flat (all but the windows, `keep` and the name board).
export function flatten(doc, f, spec, id, w = WIDTH) {
  const c = CLEAN[id], k = w / f.width; if (!c?.smooth) return;
  const [bl, br, bh] = c.board, q = [], hits = [], out = (x, y, [a, b, d, e], m) => x < a - m || x > d + m || y < b - m || y > e + m;
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const pos = p.getAttribute('POSITION');
    for (let i = 0; i < pos.getCount(); i++) {
      pos.getElement(i, q); const x = (q[0] - f.x) * k, y = (q[1] - f.ground) * k, z = (q[2] - f.front) * k;
      if (y > c.smooth[0] + 0.1 && y < c.smooth[1] - 0.9 && Math.abs(x) < 2.42 && Math.abs(z) < 0.13 && spec.win.every((r) => out(x, y, r, 0.1)) && (c.keep || []).every((r) => r[0] !== 1 || out(x, y, r.slice(1), 0.04))
        && out(x, y, [bl, spec.sign.y - bh, br, spec.sign.y + bh], 0.06)) hits.push([pos, i, z]);
    }
  }
  const zs = hits.map((h) => h[2]).sort((a, b) => a - b), wall = zs[zs.length >> 1];
  for (const [pos, i] of hits) { pos.getElement(i, q); q[2] = wall / k + f.front; pos.setElement(i, q); }
}

// rgb: the picture (changed in place)
export function repaint(rgb, size, { P, S }, spec, id) {
  const c = CLEAN[id]; if (!c) return;
  const n = size * size, mask = new Uint8Array(n), zone = new Uint8Array(n), noise = (i) => { const h = Math.sin((i % size) * 12.9898 + (i / size | 0) * 78.233) * 43758.5453; return h - Math.floor(h) - 0.5; };
  const kept = (s, x, y, z) => {
    const q = s === 1 || s === 4 ? x : z;
    if (s === 1) for (const [a, b, d, e] of spec.win || []) if (x > a - 0.05 && x < d + 0.05 && y > b - 0.05 && y < e + 0.05) return true;
    return (c.keep || []).some(([ks, a, b, d, e]) => (ks === s || (ks === 23 && (s === 2 || s === 3))) && q > a && q < d && y > b && y < e);
  };
  const sign = spec.sign, [bl, br, bh] = c.board, kind = c.brick ? 'brick' : c.wall;
  for (let i = 0; i < n; i++) {
    const s = S[i]; if (!s) continue;
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2], L = lum(r, g, b);
    if (s === 1 && Math.abs(y - sign.y) < bh && z > sign.z - 0.1 && z < sign.z + 0.06 && x > bl && x < br && L > 105 && r - b < 90 && Math.abs(r - g) < 45) {
      const v = 1 + noise(i) * 0.012; rgb[i * 3] = 250 * v; rgb[i * 3 + 1] = 248 * v; rgb[i * 3 + 2] = 244 * v; continue;
    }
    const [sm0, sm1] = c.smooth || [1, 0];
    if (y > sm0 && y < sm1 && z > -0.12 && z < 0.1 && Math.abs(x) < 2.5 && !(Math.abs(y - sign.y) < bh + 0.02 && x > bl && x < br) && !kept(1, x, y, z)) {
      const t = (c.bands || []).find((m) => y > m[0] && y < m[1] && Math.abs(x) < 2.25), v = 1 + noise(i) * 0.03;
      for (let j = 0; j < 3; j++) rgb[i * 3 + j] = Math.min(255, (t ? t[2] : c.paint)[j] * v); continue;
    }
    const band = s === 1 && z < 0.1 && Math.abs(x) < 2.25 && (c.bands || []).find((m) => y > m[0] && y < m[1]);
    if (band && r - b > -20 && L > 60) {
      const u = (x + 9) / band[3], w = (y - band[0]) / band[4], joint = u - Math.floor(u) < 0.012 / band[3] || w - Math.floor(w) < 0.012 / band[4], h = Math.sin(Math.floor(u) * 91.7 + Math.floor(w) * 47.3) * 9631.7;
      for (let j = 0; j < 3; j++) rgb[i * 3 + j] = (joint ? band[5][j] : band[2][j] * (0.95 + 0.08 * (h - Math.floor(h)))); continue;
    }
    if (c.soot && s !== 5 && L > 24 && L < 72 && r - b > 12) { const k = Math.min(2, (80 / L) ** 0.75); for (let j = 0; j < 3; j++) rgb[i * 3 + j] = Math.min(255, rgb[i * 3 + j] * k); }
    if (!kind || s === 5 || (c.sides && !c.sides.includes(s)) || y < (c.from ?? 0.3) || y > (c.to ?? 99) || (s === 1 && (z > (y > (c.high ?? 99) ? 0.8 : 0.1) || (y < (c.front ?? 0) && Math.abs(x) < 2.2))) || (s !== 1 && (z > 0.02 || z < (c.back ?? -99) - 0.06)) || kept(s, x, y, z)) continue;
    zone[i] = 1;
    if (kind === 'brick' ? L > 88 && r - b < 52 : L > (c.dark ?? 70) && RULES[kind](r, g, b) || (c.plain && s !== 1 && !(b > r + 22 && L < 120))) mask[i] = 1;
  }
  if (!kind) return;
  const near = share(mask, size, kind === 'brick' ? 5 : 6), all = share(zone, size, kind === 'brick' ? 5 : 6);
  for (let i = 0; i < n; i++) {
    if (!zone[i]) continue;
    const q = near[i] / Math.max(all[i], 1e-3), y = P[i * 3 + 1], L0 = lum(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
    if (kind === 'brick') { // grey patch: new bricks in the size of the old ones
      const k = Math.min(1, Math.max(0, (q - 0.42) / 0.2)); if (!k || !mask[i] && q < 0.6) continue;
      const row = Math.floor(y / 0.082), u = (S[i] === 1 || S[i] === 4 ? P[i * 3] : P[i * 3 + 2]) / 0.23 + (row % 2) / 2, h = Math.sin(row * 91.7 + Math.floor(u) * 47.3) * 9631.7, mortar = y / 0.082 - row < 0.17 || u - Math.floor(u) < 0.06;
      const v = (0.9 + 0.2 * (h - Math.floor(h))) * (0.8 + 0.2 * L0 / 130) * (1 + noise(i) * 0.12);
      for (let j = 0; j < 3; j++) rgb[i * 3 + j] += (Math.min(255, c.brick[j] * v + (mortar ? [24, 42, 42][j] : 0)) - rgb[i * 3 + j]) * k;
      continue;
    }
    if (!(mask[i] && q > 0.4) && !(c.close !== false && q > 0.72)) continue;
    const t = (c.trim || []).find((m) => y > m[0] && y < m[1]), p = t ? t[2] : c.paint;
    // broad, very soft unevenness so that a big wall does not look like plastic, and a little shade at the foot
    const x = P[i * 3], z = P[i * 3 + 2], wave = Math.sin(x * 1.7 + y * 0.9) * Math.sin(z * 1.3 - y * 1.6 + 1) * 0.012;
    const v = (0.955 + 0.05 * Math.min(1.15, L0 / lum(...p)) + wave) * (1 + noise(i) * 0.035) * (0.95 + 0.05 * Math.min(1, y / 1.2));
    for (let j = 0; j < 3; j++) rgb[i * 3 + j] = Math.min(255, p[j] * v);
  }
}
