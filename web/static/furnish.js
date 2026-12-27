// Furniture of the calculator room, as on an architect's model: plain shapes, two quiet tones, no people.
// Real sizes in metres, so a bigger room holds more of the same furniture.
import { MAT } from './mesh.js';

const PALE = 0xe3eaec, GREY = 0xbccad0, DEEP = 0x8fa3ac, WOOD = 0xdccfbc;

function legs(m, w, d, h, color = DEEP) { for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) m.box(x, 0, z, 0.045, h, 0.045, color, 0.008); }
function table(m, w, d) { m.box(0, 0.7, 0, w, 0.05, d, WOOD, 0.014); legs(m, w - 0.14, d - 0.14, 0.7); }
function chair(m) { m.box(0, 0.4, 0, 0.42, 0.06, 0.42, GREY, 0.018); m.box(0, 0.46, -0.19, 0.42, 0.4, 0.045, GREY, 0.018); legs(m, 0.34, 0.34, 0.4); }
function seats(m, list) { for (const [x, z, t] of list) m.at(x, 0, z, t, () => chair(m)); }

const HOME = [
  (m) => { m.at(0, 0, -0.75, 0, () => { m.box(0, 0.06, 0, 2, 0.36, 0.86, GREY, 0.05); m.box(0, 0.36, -0.33, 2, 0.42, 0.2, GREY, 0.06); for (const s of [-0.9, 0.9]) m.box(s, 0.2, 0, 0.2, 0.36, 0.86, GREY, 0.05); }); m.box(0, 0.3, 0.45, 1, 0.06, 0.55, WOOD, 0.014); legs(m, 0, 0, 0); m.box(0, 0, 0.45, 0.8, 0.3, 0.36, PALE, 0.01); },
  (m) => { m.box(-0.2, 0, -1.02, 2.4, 0.88, 0.6, PALE, 0.012); m.box(-0.2, 0.88, -1.02, 2.44, 0.04, 0.63, WOOD, 0.008); m.box(1.36, 0, -1.02, 0.62, 1.85, 0.62, PALE, 0.02); m.at(-0.1, 0, 0.5, 0, () => { table(m, 1.3, 0.8); seats(m, [[-0.32, -0.62, 0], [0.32, -0.62, 0], [-0.32, 0.62, Math.PI], [0.32, 0.62, Math.PI]]); }); },
  (m) => { m.box(0, 0, -1.06, 1.76, 0.95, 0.08, WOOD, 0.02); m.box(0, 0.08, 0, 1.66, 0.24, 2.04, WOOD, 0.02); m.box(0, 0.3, 0.02, 1.6, 0.22, 1.98, PALE, 0.06); m.box(0, 0.36, 0.34, 1.66, 0.2, 1.34, GREY, 0.07); for (const x of [-0.4, 0.4]) m.box(x, 0.5, -0.74, 0.62, 0.12, 0.4, 0xf6f8f8, 0.05); m.box(-1.5, 0, 0.1, 0.55, 2, 1.3, PALE, 0.015); },
  (m) => { m.at(-0.2, 0, -0.75, 0, () => { table(m, 1.4, 0.65); m.box(0, 0.9, -0.12, 0.6, 0.34, 0.03, DEEP, 0.008); m.box(0, 0.75, -0.13, 0.05, 0.16, 0.03, DEEP, 0.004); }); m.at(-0.2, 0, -0.05, Math.PI, () => chair(m)); m.box(1.25, 0, -0.95, 0.9, 1.8, 0.36, PALE, 0.012); },
];

function desk(m) { table(m, 1.4, 0.72); m.box(0, 0.36, 0.33, 1.26, 0.34, 0.025, PALE, 0.005); m.box(0, 0.9, 0.16, 0.6, 0.34, 0.03, DEEP, 0.008); m.box(0, 0.75, 0.17, 0.05, 0.16, 0.03, DEEP, 0.004); m.at(0, 0, -0.62, 0, () => chair(m)); }
function meeting(m) { table(m, 2, 0.95); seats(m, [[-0.62, -0.72, 0], [0, -0.72, 0], [0.62, -0.72, 0], [-0.62, 0.72, Math.PI], [0, 0.72, Math.PI], [0.62, 0.72, Math.PI]]); }
function gondola(m) { m.box(0, 0, 0, 2, 0.14, 0.86, GREY, 0.01); m.box(0, 0.14, 0, 2, 1.4, 0.05, PALE, 0.005); for (const x of [-1, 1]) m.box(x, 0, 0, 0.04, 1.56, 0.5, DEEP, 0.006); for (const z of [-1, 1]) for (const [y, d] of [[0.14, 0.4], [0.58, 0.34], [1.02, 0.28]]) { m.box(0, y, z * (d / 2 + 0.02), 1.94, 0.03, d, PALE, 0.004); m.box(0, y + 0.03, z * (d / 2 + 0.02), 1.86, 0.27, d * 0.72, WOOD, 0.012); } }
function counter(m, w) { m.box(0, 0, 0, w, 1, 0.6, PALE, 0.016); m.box(0, 1, 0, w + 0.08, 0.05, 0.68, WOOD, 0.012); }
function cafeTable(m, i) {
  if (i % 3 === 2) { table(m, 1.2, 0.74); seats(m, [[-0.3, -0.6, 0], [0.3, -0.6, 0], [-0.3, 0.6, Math.PI], [0.3, 0.6, Math.PI]]); return; }
  m.rod([0, 0.71, 0], [0, 0.755, 0], 0.4, 0.4, WOOD, { seg: 28 }); m.rod([0, 0, 0], [0, 0.03, 0], 0.24, 0.24, DEEP, { seg: 20 }); m.post(0, 0.03, 0, 0.035, 0.68, DEEP, { seg: 10 });
  seats(m, i % 2 ? [[0, -0.6, 0], [0, 0.6, Math.PI], [-0.6, 0, Math.PI / 2], [0.6, 0, -Math.PI / 2]] : [[0, -0.6, 0], [0, 0.6, Math.PI]]);
}
function range(m) { m.box(0, 0, 0, 0.9, 0.86, 0.8, PALE, 0.014); m.box(0, 0.86, 0, 0.9, 0.035, 0.8, DEEP, 0.006); m.box(0, 0.16, 0.405, 0.72, 0.42, 0.012, GREY, 0.006); for (const x of [-0.2, 0.2]) for (const z of [-0.19, 0.19]) m.rod([x, 0.895, z], [x, 0.91, z], 0.13, 0.13, 0x6d828c, { seg: 20 }); }
function bench(m, w) { m.box(0, 0.84, 0, w, 0.05, 0.72, PALE, 0.008); m.box(0, 0.24, 0, w - 0.1, 0.03, 0.6, PALE, 0.006); legs(m, w - 0.1, 0.6, 0.84); }
const GYM = [
  (m) => { m.box(0, 0.05, 0, 0.8, 0.15, 1.75, DEEP, 0.04); m.box(0, 0.2, 0.05, 0.54, 0.008, 1.5, 0x5f737c, 0.002); for (const x of [-0.36, 0.36]) m.limb([x, 0.2, 0.66], [x, 1.16, 0.78], 0.032, GREY); m.box(0, 1.1, 0.79, 0.8, 0.26, 0.06, PALE, 0.02); },
  (m) => { m.box(0, 0.4, 0.05, 0.32, 0.09, 1.25, GREY, 0.03); for (const z of [-0.45, 0.5]) m.box(0, 0, z, 0.5, 0.4, 0.07, DEEP, 0.012); for (const x of [-0.55, 0.55]) m.box(x, 0, -0.5, 0.07, 1.12, 0.07, DEEP, 0.01); m.rod([-1, 1.12, -0.44], [1, 1.12, -0.44], 0.016, 0.016, DEEP, { seg: 8 }); for (const s of [-0.8, 0.8]) m.rod([s - 0.05, 1.12, -0.44], [s + 0.05, 1.12, -0.44], 0.22, 0.22, GREY, { seg: 24 }); },
  (m) => { m.rod([-0.05, 0.36, 0.42], [0.05, 0.36, 0.42], 0.27, 0.27, GREY, { seg: 26 }); for (const z of [0.55, -0.45]) m.box(0, 0, z, 0.5, 0.06, 0.08, DEEP, 0.015); m.limb([0, 0.08, -0.45], [0, 0.46, 0.1], 0.04, DEEP); m.limb([0, 0.3, 0.45], [0, 1, 0.42], 0.035, DEEP); m.limb([0, 0.4, 0], [0, 0.86, -0.2], 0.035, DEEP); m.box(0, 0.86, -0.22, 0.2, 0.07, 0.28, GREY, 0.03); m.limb([-0.2, 1.04, 0.36], [0.2, 1.04, 0.36], 0.022, DEEP); },
];
function rack(m, top) {
  const step = 1.35, levels = Math.max(1, Math.min(4, Math.floor(top / step))), h = levels * step + 0.05;
  for (const x of [-1.35, 0, 1.35]) for (const z of [-0.45, 0.45]) m.box(x, 0, z, 0.08, h, 0.08, DEEP, 0.008);
  for (let l = 0; l < levels; l += 1) { if (l) for (const z of [-0.45, 0.45]) m.box(0, l * step - 0.1, z, 2.7, 0.1, 0.05, DEEP, 0.008); for (const x of [-0.68, 0.68]) { m.box(x, l * step, 0, 1.12, 0.12, 0.9, GREY, 0.01); m.box(x, l * step + 0.12, 0, 1.06, 0.82, 0.86, WOOD, 0.02); } }
}

/** Evenly spread places for modules of about px × pz metres inside the free part of the floor. */
function grid(x0, x1, z0, z1, px, pz) {
  const nx = Math.max(1, Math.floor((x1 - x0) / px + 0.12)), nz = Math.max(1, Math.floor((z1 - z0) / pz + 0.12)), out = [];
  for (let iz = 0; iz < nz; iz += 1) for (let ix = 0; ix < nx; ix += 1) out.push({ x: x0 + ((ix + 0.5) * (x1 - x0)) / nx, z: z0 + ((iz + 0.5) * (z1 - z0)) / nz, ix, iz, i: iz * nx + ix, nx, nz });
  return out;
}

/** a × b is the floor, h the ceiling, clear is the height under the ducts. */
export function furnish(m, room, a, b, h, clear) {
  const deep = b > 4.6, put = (list, fn) => list.forEach((c) => m.at(c.x, 0, c.z, 0, () => fn(c)));

  if (room === 'home') {
    const cells = grid(0.15, a - 0.15, 0.12, b - 0.1, 3.6, 3), order = [0, 1, 2, 3, 2, 0], { nx, nz } = cells[0], w = (a - 0.3) / nx, d = (b - 0.22) / nz;
    put(cells, (c) => HOME[order[c.i % order.length]](m));
    for (let i = 1; i < nx; i += 1) for (let j = 0; j < nz; j += 1) m.box(0.15 + i * w, 0, 0.12 + (j + 0.29) * d, 0.1, 1.1, d * 0.56, 0xf2f5f6, 0.006);
    for (let j = 1; j < nz; j += 1) for (let i = 0; i < nx; i += 1) m.box(0.15 + (i + 0.3) * w, 0, 0.12 + j * d, w * 0.58, 1.1, 0.1, 0xf2f5f6, 0.006);
  }
  if (room === 'office') put(grid(0.4, a - 0.4, 0.7, b - 0.3, 2.3, 2.3), (c) => { if (c.nx > 3 && c.nz > 1 && c.iz === c.nz - 1 && c.ix < 2) { if (!c.ix) m.at((a - 0.8) / c.nx / 2, 0, 0, 0, () => meeting(m)); } else desk(m); });
  if (room === 'shop') {
    if (deep) m.box(a / 2, 0, 0.35, a - 1.2, 1.9, 0.6, PALE, 0.02);
    put(grid(0.6, a - 0.5, deep ? 1.1 : 0.2, b - (b > 5.5 ? 1.6 : 0.2), 2.9, 2.2), () => gondola(m));
    if (b > 5.5) for (let k = 0; k < Math.max(1, Math.floor(a / 9)); k += 1) m.at(a - 1.4 - k * 2.8, 0, b - 0.7, 0, () => counter(m, 1.7));
  }
  if (room === 'cafe') {
    const w = Math.min(a - 1.2, 2.4 + a * 0.18); if (deep) m.at(0.5 + w / 2, 0, 0.95, 0, () => counter(m, w)); if (deep) m.box(0.5 + w / 2, 0, 0.2, w, 1.9, 0.34, PALE, 0.012);
    put(grid(0.25, a - 0.25, deep ? 1.9 : 0.1, b - 0.2, 2.3, 2.15), (c) => cafeTable(m, c.i));
  }
  if (room === 'kitchen') {
    const top = Math.min(clear - 0.02, 2.5), n = Math.max(1, Math.floor((a - 0.7) / 0.95)), step = (a - 0.8) / n;
    for (let i = 0; i < n; i += 1) m.at(0.4 + (i + 0.5) * step, 0, 0.5, 0, () => range(m));
    for (let i = 0; i < n; i += 3) { const k = Math.min(3, n - i), w = k * step - 0.12, x = 0.4 + (i + k / 2) * step; m.hood(x, 1.9, 0.55, w, 1.05, w * 0.6, 0.42, Math.max(0.2, top - 1.9), 0xc6d0d4); m.box(x, 1.86, 0.55, w, 0.05, 1.05, 0xaab8be, 0.008); m.rod([x, top, 0.5], [x, h - 0.02, 0.5], 0.14, 0.14, 0xc3ced3, { mat: MAT.duct, pitch: 0.12, seg: 20 }); }
    if (b > 3) put(grid(0.4, a - 0.4, 1.8, b - 0.3, 2.4, 2.1), (c) => (c.i % 4 === 3 ? [-0.46, 0.46].forEach((s) => m.at(s, 0, 0, 0, () => range(m))) : bench(m, 1.7)));
  }
  if (room === 'gym') put(grid(0.4, a - 0.4, 0.3, b - 0.3, 2.6, 2.6), (c) => GYM[(c.ix + c.iz) % 3](m));
  if (room === 'store') { const lane = a > 7 && b > 5.5 ? 2.4 : 0.4; put(grid(0.3, a - 0.3, 0.2, b - lane, 3, 2.7), () => rack(m, clear - 0.1)); }
}
