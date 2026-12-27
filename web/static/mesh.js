// Small mesh builder for the room miniature: boxes with soft edges, cylinders, spheres, hoods.
// Units are metres, y is up. Colours are given as 0xRRGGBB. No graphics calls here, so it runs in tests too.
export const STRIDE = 11; // position 3, normal 3, colour 3, material, pattern coordinate
export const MAT = { matte: 0, duct: 1, steel: 2, glow: 3, wood: 10, tile: 11, carpet: 12, rubber: 13, concrete: 14, walltile: 15 };

const linear = new Map();
const rgb = (h) => { let c = linear.get(h); if (!c) { c = [16, 8, 0].map((s) => (((h >> s) & 255) / 255) ** 2.2); linear.set(h, c); } return c; };

export class Mesh {
  constructor() { this.v = new Float32Array(1 << 19); this.i = new Uint32Array(1 << 19); this.n = 0; this.k = 0; this.f = { x: 0, y: 0, z: 0, c: 1, s: 0, m: 1 }; }

  reset() { this.n = 0; this.k = 0; return this; }

  /** Everything drawn inside fn is placed at x, y, z and turned by rot around the vertical. */
  at(x, y, z, rot, fn, m = 1) {
    const f = this.f, c = Math.cos(rot), s = Math.sin(rot);
    this.f = { x: f.x + (x * f.c + z * f.s) * f.m, y: f.y + y * f.m, z: f.z + (-x * f.s + z * f.c) * f.m, c: c * f.c - s * f.s, s: s * f.c + c * f.s, m: f.m * m };
    fn(); this.f = f;
  }

  vert(x, y, z, nx, ny, nz, col, mat = 0, u = 0) {
    let o = this.n * STRIDE;
    if (o + STRIDE > this.v.length) { const v = new Float32Array(this.v.length * 2); v.set(this.v); this.v = v; }
    const f = this.f, v = this.v;
    v[o++] = f.x + (x * f.c + z * f.s) * f.m; v[o++] = f.y + y * f.m; v[o++] = f.z + (-x * f.s + z * f.c) * f.m;
    v[o++] = nx * f.c + nz * f.s; v[o++] = ny; v[o++] = -nx * f.s + nz * f.c;
    v[o++] = col[0]; v[o++] = col[1]; v[o++] = col[2]; v[o++] = mat; v[o] = u;
    return this.n++;
  }

  tri(a, b, c) {
    if (this.k + 3 > this.i.length) { const i = new Uint32Array(this.i.length * 2); i.set(this.i); this.i = i; }
    this.i[this.k++] = a; this.i[this.k++] = b; this.i[this.k++] = c;
  }

  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }

  /** Box standing on y; x and z are its centre; r is the soft edge. */
  box(x, y, z, w, h, d, color, r = 0.012, mat = 0) {
    const col = rgb(color), hx = w / 2, hy = h / 2, hz = d / 2, cy = y + hy; r = Math.min(r, hx * 0.95, hy * 0.95, hz * 0.95);
    const X = [], Y = [], Z = [];
    for (let i = 0; i < 8; i += 1) {
      const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, sz = i & 4 ? 1 : -1;
      X.push(this.vert(x + sx * hx, cy + sy * (hy - r), z + sz * (hz - r), sx, 0, 0, col, mat));
      Y.push(this.vert(x + sx * (hx - r), cy + sy * hy, z + sz * (hz - r), 0, sy, 0, col, mat));
      Z.push(this.vert(x + sx * (hx - r), cy + sy * (hy - r), z + sz * hz, 0, 0, sz, col, mat));
    }
    for (const s of [0, 1]) { this.quad(X[s], X[2 + s], X[6 + s], X[4 + s]); this.quad(Y[2 * s], Y[1 + 2 * s], Y[5 + 2 * s], Y[4 + 2 * s]); this.quad(Z[4 * s], Z[1 + 4 * s], Z[3 + 4 * s], Z[2 + 4 * s]); }
    if (r <= 0) return;
    for (let i = 0; i < 8; i += 1) {
      this.tri(X[i], Y[i], Z[i]);
      if (!(i & 1)) this.quad(Y[i], Y[i ^ 1], Z[i ^ 1], Z[i]);
      if (!(i & 2)) this.quad(X[i], X[i ^ 2], Z[i ^ 2], Z[i]);
      if (!(i & 4)) this.quad(X[i], X[i ^ 4], Y[i ^ 4], Y[i]);
    }
  }

  /** Cylinder or cone between two points. pitch makes the spiral seam of a wound duct. */
  rod(p, q, r0, r1, color, { seg = 12, caps = true, mat = 0, pitch = 0 } = {}) {
    const col = rgb(color), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], len = Math.hypot(...d) || 1e-6, a = d.map((v) => v / len);
    const up = Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let e = [a[1] * up[2] - a[2] * up[1], a[2] * up[0] - a[0] * up[2], a[0] * up[1] - a[1] * up[0]]; const l = Math.hypot(...e); e = e.map((v) => v / l);
    const g = [a[1] * e[2] - a[2] * e[1], a[2] * e[0] - a[0] * e[2], a[0] * e[1] - a[1] * e[0]], k = (r0 - r1) / len, kn = Math.hypot(1, k);
    let last;
    for (let s = 0; s <= seg; s += 1) {
      const t = (s / seg) * Math.PI * 2, n = [0, 1, 2].map((j) => e[j] * Math.cos(t) + g[j] * Math.sin(t)), m = [0, 1, 2].map((j) => (n[j] + a[j] * k) / kn);
      const lo = this.vert(p[0] + n[0] * r0, p[1] + n[1] * r0, p[2] + n[2] * r0, ...m, col, mat, pitch ? s / seg : 0);
      const hi = this.vert(q[0] + n[0] * r1, q[1] + n[1] * r1, q[2] + n[2] * r1, ...m, col, mat, pitch ? len / pitch + s / seg : 0);
      if (last) this.quad(last[0], last[1], hi, lo); last = [lo, hi];
    }
    if (caps) for (const [c, r, sign] of [[p, r0, -1], [q, r1, 1]]) if (r > 0.001) this.disc(c, a.map((v) => v * sign), e, g, r, col, seg);
  }

  disc(c, n, e, g, r, col, seg, mat = 0) {
    const o = this.vert(...c, ...n, col, mat); let last;
    for (let s = 0; s <= seg; s += 1) { const t = (s / seg) * Math.PI * 2, v = this.vert(...[0, 1, 2].map((j) => c[j] + (e[j] * Math.cos(t) + g[j] * Math.sin(t)) * r), ...n, col, mat); if (last !== undefined) this.tri(o, last, v); last = v; }
  }

  post(x, y, z, r, h, color, o) { this.rod([x, y, z], [x, y + h, z], r, r, color, o); }

  ball(x, y, z, r, color, { sy = 1, seg = 12, rings = 8, from = 0 } = {}) {
    const col = rgb(color); let prev;
    for (let j = 0; j <= rings; j += 1) {
      const p = -Math.PI / 2 + from * Math.PI + (j / rings) * Math.PI * (1 - from), row = [];
      for (let s = 0; s <= seg; s += 1) { const t = (s / seg) * Math.PI * 2, n = [Math.cos(p) * Math.cos(t), Math.sin(p), Math.cos(p) * Math.sin(t)]; row.push(this.vert(x + n[0] * r, y + n[1] * r * sy, z + n[2] * r, ...n, col)); }
      if (prev) for (let s = 0; s < seg; s += 1) this.quad(prev[s], prev[s + 1], row[s + 1], row[s]);
      prev = row;
    }
  }

  /** Limb: a rod with round ends. */
  limb(p, q, r, color, r1 = r) { this.rod(p, q, r, r1, color, { seg: 8, caps: false }); this.ball(...p, r, color, { seg: 8, rings: 4 }); this.ball(...q, r1, color, { seg: 8, rings: 4 }); }

  /** Canopy hood: a box that narrows to the top. */
  hood(x, y, z, w0, d0, w1, d1, h, color, mat = MAT.steel) {
    const col = rgb(color), P = (w, d, yy) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (i * w) / 2, yy, z + (j * d) / 2]), lo = P(w0, d0, y), hi = P(w1, d1, y + h);
    [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]].forEach((n, s) => {
      const t = (s + 1) % 4, lean = (n[0] ? w0 - w1 : d0 - d1) / 2 / h, l = Math.hypot(1, lean), m = [n[0] / l, lean / l, n[2] / l];
      this.quad(this.vert(...lo[s], ...m, col, mat), this.vert(...lo[t], ...m, col, mat), this.vert(...hi[t], ...m, col, mat), this.vert(...hi[s], ...m, col, mat));
    });
    for (const [q, n] of [[lo, -1], [hi, 1]]) this.quad(...q.map((c) => this.vert(...c, 0, n, 0, col, mat)));
  }

  /** Flat sheet lying on the floor. */
  sheet(x0, z0, x1, z1, y, color, mat) { const col = rgb(color); this.quad(...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => this.vert(x, y, z, 0, 1, 0, col, mat))); }
}
