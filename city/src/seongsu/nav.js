// Tiny grid path finder so the avatar walks along paths and around buildings, fountains and flower beds.
export class NavGrid {
  constructor(x0, z0, x1, z1, cell = 0.5) {
    this.x0 = x0; this.z0 = z0; this.cell = cell;
    this.w = Math.ceil((x1 - x0) / cell); this.h = Math.ceil((z1 - z0) / cell);
    this.blocked = new Uint8Array(this.w * this.h).fill(1); // start closed, open walkable areas
  }
  idx(x, z) { const i = Math.floor((x - this.x0) / this.cell), j = Math.floor((z - this.z0) / this.cell); return (i < 0 || j < 0 || i >= this.w || j >= this.h) ? -1 : j * this.w + i; }
  center(k) { return [this.x0 + (k % this.w + 0.5) * this.cell, this.z0 + ((k / this.w | 0) + 0.5) * this.cell]; }
  forEach(fn) { for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const k = j * this.w + i; const [x, z] = this.center(k); fn(k, x, z); } }
  rect(x0, z0, x1, z1, v) { this.forEach((k, x, z) => { if (x >= x0 && x <= x1 && z >= z0 && z <= z1) this.blocked[k] = v; }); }
  // oriented rectangle (centre, half sizes, rotation y)
  orect(cx, cz, hw, hd, ry, v) {
    const c = Math.cos(ry), s = Math.sin(ry);
    this.forEach((k, x, z) => { const dx = x - cx, dz = z - cz; const lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) <= hw && Math.abs(lz) <= hd) this.blocked[k] = v; });
  }
  disc(cx, cz, r, v) { this.forEach((k, x, z) => { if ((x - cx) ** 2 + (z - cz) ** 2 <= r * r) this.blocked[k] = v; }); }
  free(x, z) { const k = this.idx(x, z); return k >= 0 && !this.blocked[k]; }
  nearestFree(x, z) {
    if (this.free(x, z)) return [x, z];
    for (let r = this.cell; r < 6; r += this.cell) for (let a = 0; a < 16; a++) { const px = x + Math.cos(a / 16 * 6.283) * r, pz = z + Math.sin(a / 16 * 6.283) * r; if (this.free(px, pz)) return [px, pz]; }
    return [x, z];
  }
  line(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.cell * 0.5));
    for (let i = 1; i < n; i++) if (!this.free(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false;
    return true;
  }
  find(ax, az, bx, bz) {
    [ax, az] = this.nearestFree(ax, az); [bx, bz] = this.nearestFree(bx, bz);
    const start = this.idx(ax, az), goal = this.idx(bx, bz);
    if (start < 0 || goal < 0) return [[bx, bz]];
    const W = this.w, N = this.w * this.h;
    const g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const [gx, gz] = this.center(goal);
    const heap = [];
    const push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    g[start] = 0; push(start, 0);
    const nb = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    while (heap.length) {
      const [, k] = pop();
      if (closed[k]) continue; closed[k] = 1;
      if (k === goal) break;
      const i = k % W, j = (k / W) | 0;
      for (const [di, dj, c] of nb) {
        const ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= W || nj >= this.h) continue;
        const nk = nj * W + ni;
        if (this.blocked[nk] || closed[nk]) continue;
        if (di && dj && (this.blocked[j * W + ni] || this.blocked[nj * W + i])) continue;
        const ng = g[k] + c;
        if (ng < g[nk]) { g[nk] = ng; from[nk] = k; const [x, z] = this.center(nk); push(nk, ng + Math.hypot(x - gx, z - gz) / this.cell); }
      }
    }
    if (from[goal] < 0 && goal !== start) return [[bx, bz]];
    const cells = [];
    for (let k = goal; k >= 0; k = from[k]) cells.push(this.center(k));
    cells.reverse(); cells[0] = [ax, az]; cells[cells.length - 1] = [bx, bz];
    // string pulling
    const out = [cells[0]];
    let a = 0;
    while (a < cells.length - 1) {
      let b = cells.length - 1;
      while (b > a + 1 && !this.line(cells[a][0], cells[a][1], cells[b][0], cells[b][1])) b--;
      out.push(cells[b]); a = b;
    }
    return out;
  }
}
