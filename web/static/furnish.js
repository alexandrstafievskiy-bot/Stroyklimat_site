// What stands in each room of the calculator. Real sizes in metres, so a bigger room holds more, not bigger, furniture.
import { MAT } from './mesh.js';

const INK = 0x16323c, PETROL = 0x1b6076, YELLOW = 0xf6b91a, OAK = 0xc79a63, WALNUT = 0x7f5636, WHITE = 0xf3f3ee, STEEL = 0xc9d1d4, DARK = 0x2a3439, GREEN = 0x4f7d4a, SKIN = [0xe6b793, 0xcf9a72, 0xf0c8a6], HAIR = [0x2b211c, 0x6a4527, 0x1c1c1f, 0xa8834f];
const SHIRTS = [0x1b6076, 0xf6b91a, 0xc95f43, 0x7f9ea9, 0xf3f3ee, 0x3f7a62, 0x5b4f7a];
const GOODS = [0xc95f43, 0xf6b91a, 0x1b6076, 0x4f9d7a, 0xf3f3ee, 0x8a5a9a, 0xe08a2e, 0x6fa8c7];

/** The same room always looks the same: a small seeded random. */
export const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function person(m, r, { pose = 'stand', shirt, trousers = 0x34454d, hat, apron } = {}) {
  const pick = (l) => l[Math.floor(r() * l.length)], skin = pick(SKIN), top = shirt ?? pick(SHIRTS), hair = pick(HAIR);
  const sit = pose === 'sit', hip = sit ? 0.52 : pose === 'run' ? 0.92 : 0.88;
  for (const s of [-1, 1]) {
    const x = s * 0.09;
    if (sit) { m.limb([x, hip, 0], [x, hip - 0.02, 0.4], 0.075, trousers, 0.06); m.limb([x, hip - 0.02, 0.4], [x, 0.1, 0.42], 0.055, trousers, 0.045); m.box(x, 0, 0.47, 0.09, 0.07, 0.24, DARK, 0.03); } else if (pose === 'run') { const k = s * 0.26; m.limb([x, hip, 0], [x, 0.52, k + 0.08], 0.08, trousers, 0.06); m.limb([x, 0.52, k + 0.08], [x, s > 0 ? 0.24 : 0.2, s > 0 ? 0.3 : -0.52], 0.055, skin, 0.042); m.box(x, s > 0 ? 0.16 : 0.14, s > 0 ? 0.36 : -0.54, 0.09, 0.07, 0.24, WHITE, 0.03); } else { m.limb([x, hip, 0], [x, 0.1, 0.01], 0.08, trousers, 0.05); m.box(x, 0, 0.05, 0.095, 0.07, 0.26, DARK, 0.03); }
  }
  const lean = pose === 'run' ? 0.06 : 0;
  m.at(0, hip, lean, 0, () => {
    m.box(0, -0.06, 0, 0.32, 0.2, 0.21, trousers, 0.08); m.box(0, 0.06, 0, 0.36, 0.5, 0.22, top, 0.1);
    if (apron) m.box(0, -0.2, 0.115, 0.3, 0.6, 0.02, apron, 0.01);
    for (const s of [-1, 1]) {
      const e = pose === 'stand' ? [s * 0.25, 0.24, 0.03] : [s * 0.25, 0.26, pose === 'run' ? s * -0.16 : 0.1], h = pose === 'stand' ? [s * 0.24, -0.02, 0.1] : pose === 'run' ? [s * 0.2, 0.36, s * -0.16 + 0.2] : [s * 0.17, 0.2, 0.36];
      m.limb([s * 0.2, 0.5, 0], e, 0.055, top, 0.045); m.limb(e, h, 0.04, skin, 0.035);
    }
    m.rod([0, 0.54, 0], [0, 0.64, 0], 0.05, 0.05, skin, { seg: 8, caps: false }); m.ball(0, 0.72, 0.01, 0.105, skin, { sy: 1.15 });
    if (hat === 'chef') { m.rod([0, 0.76, 0], [0, 0.93, 0], 0.1, 0.12, WHITE); m.ball(0, 0.94, 0, 0.135, WHITE, { sy: 0.6 }); } else if (hat === 'helmet') { m.ball(0, 0.75, 0, 0.13, YELLOW, { from: 0.5 }); m.rod([0, 0.745, 0.02], [0, 0.76, 0.02], 0.155, 0.15, YELLOW); } else m.ball(0, 0.755, -0.02, 0.112, hair, { sy: 1.02, from: 0.36 });
  });
}

function chair(m, color = OAK) {
  for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.17]) m.post(x, 0, z, 0.016, 0.44, DARK, { seg: 6, caps: false });
  m.box(0, 0.44, 0, 0.42, 0.045, 0.42, color, 0.02); m.box(0, 0.6, -0.2, 0.4, 0.3, 0.03, color, 0.014);
  for (const x of [-0.16, 0.16]) m.post(x, 0.46, -0.2, 0.013, 0.2, DARK, { seg: 6, caps: false });
}
function officeChair(m, color = DARK) {
  for (let i = 0; i < 5; i += 1) { const t = (i / 5) * Math.PI * 2; m.limb([0, 0.08, 0], [Math.cos(t) * 0.28, 0.05, Math.sin(t) * 0.28], 0.022, DARK); }
  m.post(0, 0.08, 0, 0.028, 0.34, STEEL, { seg: 8 }); m.box(0, 0.42, 0, 0.48, 0.09, 0.46, color, 0.04); m.box(0, 0.6, -0.22, 0.44, 0.52, 0.07, color, 0.035);
}
function plant(m, s = 1) {
  m.at(0, 0, 0, 0, () => { m.rod([0, 0, 0], [0, 0.34, 0], 0.13, 0.18, WHITE); for (const [x, y, z, r, c] of [[0, 0.72, 0, 0.26, GREEN], [0.15, 0.95, 0.05, 0.2, 0x5f9154], [-0.13, 0.98, -0.06, 0.21, 0x44703f], [0.02, 1.18, 0.02, 0.17, 0x6da05f]]) m.ball(x, y, z, r, c, { seg: 9, rings: 6 }); m.post(0, 0.3, 0, 0.025, 0.5, WALNUT, { seg: 6 }); }, s);
}
function monitor(m, w = 0.56) { m.box(0, 0, 0, 0.22, 0.015, 0.16, STEEL, 0.005); m.post(0, 0.01, -0.02, 0.014, 0.18, STEEL, { seg: 6 }); m.box(0, 0.13, 0, w, 0.34, 0.03, DARK, 0.01); m.box(0, 0.145, 0.0165, w - 0.03, 0.31, 0.002, 0x9fd0e6, 0, MAT.glow); }
function shelfGoods(m, r, w, y, z, d, hmax) { let x = -w / 2; while (x < w / 2 - 0.08) { const k = Math.min(w / 2 - x, 0.09 + r() * 0.13), h = hmax * (0.45 + r() * 0.45); m.box(x + k / 2, y, z, k * 0.9, h, d, GOODS[Math.floor(r() * GOODS.length)], 0.012); x += k; } }
function bookcase(m, r, w = 1, h = 1.9) { m.box(0, 0, -0.15, w, h, 0.02, OAK, 0.004); for (const x of [-w / 2, w / 2]) m.box(x, 0, 0, 0.03, h, 0.32, OAK, 0.006); for (let y = 0.05; y < h; y += 0.36) { m.box(0, y, 0, w, 0.025, 0.32, OAK, 0.005); if (y + 0.34 < h) shelfGoods(m, r, w - 0.1, y + 0.025, 0, 0.2, 0.3); } }
function lamp(m) { m.rod([0, 0, 0], [0, 0.03, 0], 0.15, 0.14, DARK); m.post(0, 0.03, 0, 0.012, 1.35, DARK, { seg: 6 }); m.rod([0, 1.32, 0], [0, 1.6, 0], 0.2, 0.12, 0xfbe6b4, { seg: 14 }); }
function sofa(m, color, w = 1.9) { m.box(0, 0.08, 0, w, 0.3, 0.86, color, 0.06); m.box(0, 0.3, -0.34, w, 0.5, 0.22, color, 0.08); for (const s of [-1, 1]) { m.box(s * (w / 2 - 0.1), 0.2, 0, 0.2, 0.4, 0.86, color, 0.07); m.box(s * (w / 4 - 0.05), 0.36, 0.06, w / 2 - 0.22, 0.14, 0.62, color, 0.05); } m.at(-w / 2 + 0.42, 0.5, -0.14, 0.2, () => m.box(0, 0, 0, 0.4, 0.36, 0.12, YELLOW, 0.05)); }

// ── Home: rooms of a flat ──
const HOME = [
  (m, r) => { m.box(0, 0.002, 0.25, 2.5, 0.014, 1.8, 0x9db8c1, 0.004); m.at(0, 0, -0.7, 0, () => { sofa(m, PETROL); m.at(0.35, 0.02, 0.02, 0, () => person(m, r, { pose: 'sit' })); }); m.box(0, 0.36, 0.45, 1, 0.045, 0.55, OAK, 0.015); for (const x of [-0.42, 0.42]) m.box(x, 0, 0.45, 0.04, 0.36, 0.5, DARK, 0.006); m.rod([0.2, 0.4, 0.4], [0.2, 0.48, 0.4], 0.04, 0.045, WHITE); m.at(1.35, 0, -0.75, 0, () => lamp(m)); m.at(-1.4, 0, 0.35, Math.PI / 2, () => { m.box(0, 0, 0, 1.3, 0.4, 0.36, OAK, 0.012); m.at(0, 0.4, 0, 0, () => monitor(m, 1.05)); }); },
  (m, r) => { m.at(0, 0, -1.02, 0, () => { m.box(-0.35, 0, 0, 2, 0.86, 0.58, WHITE, 0.01); m.box(-0.35, 0.86, 0.01, 2.04, 0.04, 0.62, OAK, 0.008); for (const x of [-1.02, -0.52, -0.02]) { m.box(x, 0.1, 0.295, 0.46, 0.68, 0.012, 0xe2e7e6, 0.006); m.box(x, 0.7, 0.31, 0.2, 0.016, 0.016, DARK, 0.004); } m.box(-0.02, 0.9, 0.02, 0.5, 0.01, 0.44, DARK, 0.004); for (const [x, z] of [[-0.13, -0.08], [0.09, 0.12]]) m.rod([x, 0.91, z], [x, 0.99, z], 0.08, 0.08, STEEL, { mat: MAT.steel }); m.box(-0.85, 0.885, 0.02, 0.5, 0.02, 0.36, STEEL, 0.004, MAT.steel); m.box(1.05, 0, 0.02, 0.62, 1.85, 0.64, 0xd5dcde, 0.03, MAT.steel); m.box(0.8, 0.95, 0.35, 0.02, 0.5, 0.025, DARK, 0.006); m.box(-0.35, 1.45, -0.12, 2, 0.55, 0.32, PETROL, 0.012); }); m.at(-0.1, 0, 0.55, 0, () => { m.box(0, 0.71, 0, 1.3, 0.04, 0.78, OAK, 0.015); for (const x of [-0.56, 0.56]) for (const z of [-0.3, 0.3]) m.post(x, 0, z, 0.022, 0.71, DARK, { seg: 6 }); for (const [x, z, t] of [[-0.32, -0.56, 0], [0.32, -0.56, 0], [-0.32, 0.56, Math.PI], [0.32, 0.56, Math.PI]]) m.at(x, 0, z, t, () => chair(m, WHITE)); m.ball(0, 0.79, 0, 0.09, YELLOW, { sy: 0.7 }); m.at(0.32, 0, -0.52, 0, () => person(m, r, { pose: 'sit' })); }); },
  (m, r) => { m.box(0, 0.002, 0.15, 2.4, 0.014, 2.1, 0xd9cdb8, 0.004); m.at(0, 0, 0, 0, () => { m.box(0, 0, -1.08, 1.75, 1.05, 0.08, WALNUT, 0.03); m.box(0, 0.1, 0, 1.65, 0.2, 2.05, WALNUT, 0.02); m.box(0, 0.28, 0.02, 1.6, 0.24, 2, WHITE, 0.07); m.box(0, 0.34, 0.36, 1.66, 0.22, 1.36, 0x6f9aa8, 0.08); m.box(0, 0.5, -0.24, 1.66, 0.07, 0.3, WHITE, 0.03); for (const x of [-0.4, 0.4]) m.box(x, 0.5, -0.74, 0.62, 0.15, 0.4, 0xffffff, 0.07); }); for (const s of [-1, 1]) { m.box(s * 1.1, 0, -0.92, 0.42, 0.46, 0.38, OAK, 0.015); m.post(s * 1.1, 0.46, -0.92, 0.02, 0.16, DARK, { seg: 6 }); m.rod([s * 1.1, 0.6, -0.92], [s * 1.1, 0.78, -0.92], 0.13, 0.08, 0xfbe6b4); } m.at(-1.48, 0, 0.32, Math.PI / 2, () => { m.box(0, 0, 0, 1.3, 2, 0.5, WHITE, 0.012); m.box(0, 0.04, 0.252, 0.012, 1.9, 0.01, DARK, 0.002); }); },
  (m, r) => { m.at(-0.3, 0, -0.75, 0, () => { m.box(0, 0.71, 0, 1.4, 0.035, 0.65, OAK, 0.01); for (const x of [-0.65, 0.65]) m.box(x, 0, 0, 0.04, 0.71, 0.6, WHITE, 0.006); m.at(0, 0.745, -0.14, 0, () => monitor(m)); }); m.at(-0.3, 0, 0.05, Math.PI, () => { officeChair(m, PETROL); m.at(0, 0, 0, 0, () => person(m, r, { pose: 'sit' })); }); m.at(1.2, 0, -0.95, 0, () => bookcase(m, r, 0.9)); m.at(1.2, 0, 0.6, 0, () => plant(m)); },
];

// ── Office ──
function desk(m, r, i) {
  m.box(0, 0.71, 0, 1.4, 0.032, 0.72, i % 3 === 1 ? OAK : WHITE, 0.008); for (const x of [-0.66, 0.66]) { m.box(x, 0, 0, 0.035, 0.71, 0.6, STEEL, 0.006); }
  m.box(0, 0.4, 0.33, 1.28, 0.3, 0.018, i % 2 ? PETROL : 0xb8c8ce, 0.004); // privacy panel towards the viewer
  m.at(0.05, 0.742, 0.17, Math.PI, () => monitor(m)); m.box(0.05, 0.742, -0.14, 0.42, 0.014, 0.14, DARK, 0.004); m.box(-0.48, 0.742, -0.08, 0.24, 0.012 + r() * 0.05, 0.31, WHITE, 0.003); m.rod([0.55, 0.742, 0.02], [0.55, 0.84, 0.02], 0.035, 0.04, YELLOW);
  m.box(0.45, 0, -0.05, 0.36, 0.56, 0.46, 0xdfe5e6, 0.012);
  m.at(-0.05, 0, -0.68, 0, () => { officeChair(m); if (r() > 0.28) person(m, r, { pose: 'sit' }); });
}
function meeting(m, r) { m.box(0, 0.7, 0, 1.9, 0.045, 0.95, WALNUT, 0.02); for (const x of [-0.6, 0.6]) m.box(x, 0, 0, 0.08, 0.7, 0.6, DARK, 0.01); for (const [x, z, t] of [[-0.6, -0.75, 0], [0.05, -0.75, 0], [0.65, -0.75, 0], [-0.4, 0.75, Math.PI], [0.4, 0.75, Math.PI]]) m.at(x, 0, z, t, () => { officeChair(m, PETROL); if (r() > 0.45) person(m, r, { pose: 'sit' }); }); m.box(-0.2, 0.745, 0, 0.3, 0.012, 0.21, WHITE, 0.002); }

// ── Shop ──
function gondola(m, r) { m.box(0, 0, 0, 2, 0.14, 0.86, 0xb9c6cb, 0.01); m.box(0, 0.14, 0, 2, 1.42, 0.03, 0xe6ebec, 0.004); for (const x of [-1, 1]) m.box(x, 0, 0, 0.03, 1.6, 0.5, PETROL, 0.006); for (const z of [-1, 1]) for (const [y, d] of [[0.14, 0.4], [0.52, 0.34], [0.88, 0.3], [1.22, 0.26]]) { m.box(0, y, z * (d / 2 + 0.015), 1.96, 0.022, d, 0xf3f6f6, 0.004); m.box(0, y - 0.012, z * (d + 0.016), 1.96, 0.045, 0.01, YELLOW, 0.002); shelfGoods(m, r, 1.84, y + 0.022, z * (d / 2 + 0.03), d * 0.7, 0.28); } }
function fridge(m, r) { m.box(0, 0, 0, 1.2, 2, 0.62, 0xdde3e5, 0.02); m.box(0, 0.16, 0.312, 1.1, 1.62, 0.004, 0xe9f7fb, 0, MAT.glow); for (let y = 0.2; y < 1.6; y += 0.38) { m.box(0, y, 0.33, 1.08, 0.012, 0.05, STEEL, 0.002); for (let x = -0.48; x < 0.5; x += 0.12) m.rod([x, y + 0.012, 0.345], [x, y + 0.24, 0.345], 0.036, 0.022, GOODS[Math.floor(r() * GOODS.length)], { seg: 7 }); } m.box(0, 1.8, 0.315, 1.1, 0.16, 0.012, PETROL, 0.004); }
function till(m, r) { m.box(0, 0, 0, 1.7, 0.86, 0.6, PETROL, 0.02); m.box(0, 0.86, 0, 1.76, 0.04, 0.66, OAK, 0.01); m.box(-0.35, 0.9, 0.02, 0.9, 0.012, 0.36, DARK, 0.004); m.at(0.5, 0.9, 0, Math.PI, () => monitor(m, 0.36)); shelfGoods(m, r, 0.5, 0.912, 0.05, 0.16, 0.2); m.at(0.2, 0, -0.62, 0, () => person(m, r, { shirt: YELLOW })); }

// ── Café ──
function cafeTable(m, r, i) {
  const round = i % 3 !== 2, seats = round ? [[0, -0.62, 0], [0, 0.62, Math.PI], ...(i % 2 ? [[-0.62, 0, Math.PI / 2], [0.62, 0, -Math.PI / 2]] : [])] : [[-0.28, -0.62, 0], [0.28, -0.62, 0], [-0.28, 0.62, Math.PI], [0.28, 0.62, Math.PI]];
  if (round) { m.rod([0, 0.71, 0], [0, 0.745, 0], 0.4, 0.4, OAK, { seg: 24 }); m.rod([0, 0, 0], [0, 0.03, 0], 0.24, 0.22, DARK, { seg: 16 }); m.post(0, 0.03, 0, 0.035, 0.68, DARK, { seg: 8 }); } else { m.box(0, 0.71, 0, 1.15, 0.04, 0.72, WALNUT, 0.012); for (const x of [-0.42, 0.42]) { m.box(x, 0, 0, 0.06, 0.71, 0.08, DARK, 0.01); m.box(x, 0, 0, 0.07, 0.03, 0.56, DARK, 0.01); } }
  let taken = 0;
  for (const [x, z, t] of seats) m.at(x, 0, z, t, () => {
    chair(m, i % 2 ? PETROL : OAK); if (r() > 0.42) { m.at(0, 0, 0.02, 0, () => person(m, r, { pose: 'sit' })); taken += 1; }
    m.rod([0, 0.75, 0.4], [0, 0.76, 0.4], 0.07, 0.11, WHITE, { seg: 14 }); m.rod([0.15, 0.75, 0.36], [0.15, 0.83, 0.36], 0.028, 0.036, WHITE, { seg: 8 });
  });
  if (!taken) m.ball(0, 0.8, 0, 0.05, YELLOW);
}
function bar(m, r, w) {
  m.box(0, 0, 0.35, w, 1.02, 0.5, PETROL, 0.02); for (let x = -w / 2 + 0.12; x < w / 2; x += 0.16) m.box(x, 0.08, 0.605, 0.1, 0.88, 0.012, 0x17536a, 0.005); m.box(0, 1.02, 0.36, w + 0.08, 0.05, 0.62, OAK, 0.012);
  m.box(-w * 0.28, 1.07, 0.3, 0.66, 0.42, 0.4, STEEL, 0.04, MAT.steel); m.box(-w * 0.28, 1.14, 0.505, 0.5, 0.12, 0.02, DARK, 0.006); for (const k of [-0.13, 0.13]) m.rod([-w * 0.28 + k, 1.2, 0.5], [-w * 0.28 + k, 1.2, 0.62], 0.018, 0.018, DARK, { seg: 6 }); for (let k = 0; k < 4; k += 1) m.rod([-w * 0.28 - 0.22 + k * 0.14, 1.49, 0.3], [-w * 0.28 - 0.22 + k * 0.14, 1.56, 0.3], 0.03, 0.04, WHITE, { seg: 8 });
  m.box(w * 0.22, 1.07, 0.34, 0.8, 0.3, 0.4, 0xd4ecf2, 0.02, MAT.glow); for (let k = 0; k < 5; k += 1) m.ball(w * 0.22 - 0.3 + k * 0.15, 1.13, 0.55, 0.05, k % 2 ? 0xd9a25a : 0x8a4b2a, { sy: 0.7, seg: 8, rings: 5 });
  for (const y of [1.45, 1.85]) { m.box(0, y, -0.32, w * 0.8, 0.03, 0.22, OAK, 0.006); for (let x = -w * 0.37; x < w * 0.37; x += 0.13) if (r() > 0.18) { const c = GOODS[Math.floor(r() * GOODS.length)]; m.rod([x, y + 0.03, -0.32], [x, y + 0.2, -0.32], 0.036, 0.036, c, { seg: 8 }); m.rod([x, y + 0.2, -0.32], [x, y + 0.29, -0.32], 0.03, 0.013, c, { seg: 8 }); } }
  m.at(0, 0, -0.08, 0, () => person(m, r, { shirt: WHITE, apron: DARK }));
}

// ── Commercial kitchen ──
const S = MAT.steel;
function pot(m, x, y, z, r, h) { m.rod([x, y, z], [x, y + h, z], r, r, STEEL, { seg: 16, mat: S }); m.rod([x, y + h, z], [x, y + h + 0.012, z], r * 1.04, r * 0.9, 0xb4bec2, { seg: 16, mat: S }); m.rod([x, y + h + 0.01, z], [x, y + h + 0.04, z], 0.018, 0.018, DARK, { seg: 6 }); for (const s of [-1, 1]) m.box(x + s * (r + 0.02), y + h * 0.7, z, 0.05, 0.016, 0.07, DARK, 0.005); }
function range(m, r) { m.box(0, 0.12, 0, 0.88, 0.75, 0.8, STEEL, 0.012, S); for (const x of [-0.38, 0.38]) for (const z of [-0.33, 0.33]) m.post(x, 0, z, 0.025, 0.12, DARK, { seg: 6 }); m.box(0, 0.87, 0, 0.88, 0.03, 0.8, DARK, 0.006); m.box(0, 0.2, 0.405, 0.74, 0.42, 0.015, 0x1c2529, 0.01); m.box(0, 0.64, 0.43, 0.66, 0.02, 0.02, STEEL, 0.006, S); for (let k = 0; k < 4; k += 1) m.rod([-0.3 + k * 0.2, 0.77, 0.4], [-0.3 + k * 0.2, 0.77, 0.44], 0.026, 0.022, k ? DARK : 0xc0392b, { seg: 8 }); for (const [x, z] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.2], [0.2, 0.2]]) { m.rod([x, 0.9, z], [x, 0.915, z], 0.14, 0.14, 0x3c484d, { seg: 14 }); m.rod([x, 0.915, z], [x, 0.92, z], 0.07, 0.07, 0xe06a2c, { seg: 12 }); if (r() > 0.4) pot(m, x, 0.92, z, 0.11 + r() * 0.03, 0.1 + r() * 0.14); } }
function prep(m, r, w = 1.5) { m.box(0, 0.85, 0, w, 0.04, 0.72, STEEL, 0.008, S); m.box(0, 0.24, 0, w - 0.1, 0.025, 0.6, STEEL, 0.006, S); for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) for (const z of [-0.3, 0.3]) m.post(x, 0, z, 0.02, 0.85, STEEL, { seg: 6, mat: S }); m.box(-0.25, 0.89, 0.02, 0.5, 0.025, 0.32, OAK, 0.008); for (let k = 0; k < 6; k += 1) m.ball(-0.42 + r() * 0.36, 0.945, -0.08 + r() * 0.2, 0.028 + r() * 0.02, [0xc0392b, 0x5f9a3e, 0xe58e26][k % 3], { seg: 7, rings: 5 }); m.rod([0.35, 0.89, 0], [0.35, 0.99, 0], 0.09, 0.16, STEEL, { seg: 16, mat: S }); pot(m, 0.3, 0.265, 0, 0.14, 0.2); pot(m, -0.25, 0.265, 0, 0.12, 0.16); }
function sink(m) { m.box(0, 0.1, 0, 0.9, 0.78, 0.7, STEEL, 0.01, S); m.box(0, 0.86, 0.02, 0.66, 0.025, 0.46, 0x6e7c82, 0.01); m.rod([0, 0.88, -0.27], [0, 1.2, -0.27], 0.016, 0.016, STEEL, { mat: S, seg: 8 }); m.rod([0, 1.2, -0.27], [0, 1.17, -0.04], 0.016, 0.014, STEEL, { mat: S, seg: 8 }); }
function coldRoom(m) { m.box(0, 0.08, 0, 1.3, 1.95, 0.8, 0xd3dadd, 0.02, S); for (const s of [-1, 1]) { m.box(s * 0.32, 0.2, 0.405, 0.6, 1.62, 0.015, 0xdfe5e7, 0.01, S); m.box(s * 0.06, 0.9, 0.43, 0.024, 0.4, 0.03, DARK, 0.008); } m.box(0, 1.86, 0.41, 0.4, 0.08, 0.01, 0x9fd0e6, 0, MAT.glow); }
const cook = (m, r) => person(m, r, { shirt: WHITE, trousers: 0x46565d, hat: 'chef', apron: r() > 0.5 ? PETROL : WHITE });

// ── Gym ──
const GYM = [
  (m, r) => { m.box(0, 0.05, 0, 0.8, 0.14, 1.75, DARK, 0.04); m.box(0, 0.19, 0.05, 0.52, 0.008, 1.5, 0x11181b, 0.002); for (const x of [-0.36, 0.36]) { m.box(x, 0.18, 0, 0.07, 0.03, 1.6, STEEL, 0.01, S); m.limb([x, 0.2, 0.66], [x, 1.18, 0.78], 0.03, STEEL); m.limb([x, 0.98, 0.76], [x, 0.98, 0.3], 0.022, DARK); } m.box(0, 1.12, 0.8, 0.78, 0.26, 0.06, DARK, 0.03); m.box(0, 1.16, 0.765, 0.4, 0.17, 0.004, 0x9fd0e6, 0, MAT.glow); if (r() > 0.25) m.at(0, 0.2, -0.05, 0, () => person(m, r, { pose: 'run', trousers: DARK })); },
  (m, r) => { m.box(0, 0.4, 0.05, 0.3, 0.09, 1.25, 0xc95f43, 0.035); for (const z of [-0.45, 0.5]) { m.box(0, 0.04, z, 0.07, 0.38, 0.07, DARK, 0.01); m.box(0, 0, z, 0.5, 0.05, 0.08, DARK, 0.015); } for (const x of [-0.55, 0.55]) { m.box(x, 0, -0.5, 0.07, 1.15, 0.07, DARK, 0.01); m.box(x, 0, -0.4, 0.08, 0.05, 0.6, DARK, 0.015); } m.rod([-1.02, 1.12, -0.44], [1.02, 1.12, -0.44], 0.015, 0.015, STEEL, { seg: 8, mat: S }); for (const s of [-1, 1]) [[0.72, 0.22, PETROL], [0.79, 0.22, YELLOW], [0.85, 0.16, 0xc95f43]].forEach(([x, q, c]) => m.rod([s * x, 1.12, -0.44], [s * (x + 0.045), 1.12, -0.44], q, q, c, { seg: 20 })); if (r() > 0.5) m.at(0, 0, -0.95, 0, () => person(m, r, { trousers: DARK })); },
  (m, r) => { m.rod([-0.05, 0.36, 0.42], [0.05, 0.36, 0.42], 0.27, 0.27, DARK, { seg: 22 }); m.rod([-0.06, 0.36, 0.42], [0.06, 0.36, 0.42], 0.12, 0.12, YELLOW, { seg: 16 }); m.box(0, 0, 0.55, 0.5, 0.05, 0.08, DARK, 0.015); m.box(0, 0, -0.45, 0.5, 0.05, 0.08, DARK, 0.015); m.limb([0, 0.08, -0.45], [0, 0.45, 0.05], 0.035, PETROL); m.limb([0, 0.3, 0.45], [0, 1, 0.42], 0.032, PETROL); m.limb([0, 0.4, 0], [0, 0.86, -0.2], 0.03, PETROL); m.box(0, 0.86, -0.22, 0.2, 0.07, 0.28, DARK, 0.03); m.limb([-0.2, 1.04, 0.36], [0.2, 1.04, 0.36], 0.02, DARK); if (r() > 0.35) m.at(0, 0.4, -0.2, 0, () => person(m, r, { pose: 'sit', trousers: DARK })); },
  (m, r) => { m.box(0, 0.002, 0, 0.7, 0.02, 1.8, 0x4f9d8a, 0.01); m.ball(0.62, 0.3, 0.3, 0.3, YELLOW, { seg: 18, rings: 12 }); for (const z of [-0.5, -0.25]) { m.rod([-0.62, 0.07, z], [-0.4, 0.07, z], 0.016, 0.016, STEEL, { seg: 6 }); for (const x of [-0.64, -0.38]) m.rod([x - 0.04, 0.07, z], [x + 0.04, 0.07, z], 0.065, 0.065, DARK, { seg: 10 }); } m.at(0, 0.02, -0.1, 0, () => person(m, r, { trousers: DARK })); },
];
function weights(m, r, w = 2) { for (const x of [-w / 2, w / 2]) m.box(x, 0, 0, 0.06, 0.95, 0.45, DARK, 0.012); for (const [y, z] of [[0.3, 0.08], [0.6, 0], [0.88, -0.08]]) { m.box(0, y, z, w, 0.03, 0.26, STEEL, 0.008, S); for (let x = -w / 2 + 0.16; x < w / 2 - 0.08; x += 0.24) { m.rod([x, y + 0.09, z - 0.12], [x, y + 0.09, z + 0.12], 0.015, 0.015, STEEL, { seg: 6 }); for (const k of [-0.1, 0.1]) m.rod([x, y + 0.09, z + k - 0.03], [x, y + 0.09, z + k + 0.03], 0.055, 0.055, r() > 0.8 ? YELLOW : 0x37444a, { seg: 9 }); } } }

// ── Warehouse ──
function pallet(m, r, w = 1.1, h = 0.9) { m.box(0, 0, 0, w, 0.13, 0.9, 0xb98f5c, 0.01); const n = 2 + Math.floor(r() * 2); for (let i = 0; i < n; i += 1) for (let j = 0; j < 2; j += 1) { let y = 0.13; const k = 1 + Math.floor(r() * 2.6); for (let q = 0; q < k && y < h - 0.2; q += 1) { const t = (h - 0.16) / 2.6; m.box(-w / 2 + (w / n) * (i + 0.5), y, -0.22 + j * 0.44, w / n - 0.03, t, 0.42, [0xc9a06a, 0xbd9158, 0xd3ad79, 0x7fa3b0][Math.floor(r() * 4)], 0.012); y += t; } } }
function rack(m, r, top) { const step = 1.35, levels = Math.max(1, Math.min(4, Math.floor(top / step))), h = levels * step + 0.1; for (const x of [-1.35, 0, 1.35]) for (const z of [-0.45, 0.45]) m.box(x, 0, z, 0.08, h, 0.08, 0x1d5fa8, 0.008); for (const x of [-1.35, 0, 1.35]) for (let y = 0.4; y < h - 0.4; y += 0.7) m.limb([x, y, -0.42], [x, y + 0.45, 0.42], 0.014, 0x1d5fa8); for (let l = 0; l < levels; l += 1) { if (l) for (const z of [-0.45, 0.45]) m.box(0, l * step - 0.1, z, 2.7, 0.1, 0.05, 0xe5762a, 0.008); for (const x of [-0.68, 0.68]) if (r() > 0.14) m.at(x, l * step, 0, 0, () => pallet(m, r, 1.12, 1.05)); } }
function forklift(m, r) { m.box(0, 0.22, -0.3, 1, 0.5, 1.5, YELLOW, 0.08); m.box(0, 0.6, -0.85, 0.96, 0.5, 0.46, 0x3a464b, 0.08); for (const x of [-0.46, 0.46]) { for (const z of [0.25, -0.82]) m.rod([x - 0.09, 0.24, z], [x + 0.09, 0.24, z], 0.24, 0.24, 0x1d2528, { seg: 18 }); m.limb([x * 0.92, 0.72, 0.3], [x * 0.86, 2, 0.1], 0.03, DARK); m.limb([x * 0.92, 1.05, -0.8], [x * 0.86, 2, -0.65], 0.03, DARK); m.box(x * 0.55, 0, 0.62, 0.08, 2.1, 0.08, 0x3a464b, 0.01); m.box(x * 0.55, 0.06, 1.2, 0.11, 0.045, 1.1, 0x4a575c, 0.01); } m.box(0, 1.98, -0.28, 0.95, 0.05, 0.95, DARK, 0.02); m.at(0, 0.3, -0.35, 0, () => person(m, r, { pose: 'sit', shirt: 0xe5762a, hat: 'helmet' })); m.at(0, 0.1, 1.25, 0, () => pallet(m, r, 1, 1)); }
const worker = (m, r) => person(m, r, { shirt: 0xe5762a, hat: 'helmet' });

/** Evenly spread places for modules of about px × pz metres inside the free part of the floor. */
function grid(x0, x1, z0, z1, px, pz, mx, mz) {
  const nx = Math.max(1, Math.min(mx, Math.floor((x1 - x0) / px + 0.15))), nz = Math.max(1, Math.min(mz, Math.floor((z1 - z0) / pz + 0.15))), out = [];
  for (let iz = 0; iz < nz; iz += 1) for (let ix = 0; ix < nx; ix += 1) out.push({ x: x0 + ((ix + 0.5) * (x1 - x0)) / nx, z: z0 + ((iz + 0.5) * (z1 - z0)) / nz, ix, iz, i: iz * nx + ix, nx, nz });
  return out;
}

export const FLOOR = { home: ['wood', 0xc9a070], office: ['carpet', 0x8fa3aa], shop: ['tile', 0xe3e7e7], cafe: ['wood', 0xa9774a], kitchen: ['tile', 0xcfd6d8], gym: ['rubber', 0x4a585e], store: ['concrete', 0xb9bfc0] };
export const WALL = { home: 0xf1ece2, office: 0xeaf0f2, shop: 0xf1f4f4, cafe: 0xe9dfcf, kitchen: 0xf4f7f7, gym: 0xdfe6e9, store: 0xe4e8e8 };

/** Furniture and people. a × b is the floor, clear is the height under the ducts. */
export function furnish(m, room, a, b, h, clear) {
  const r = dice(room.length * 977 + room.charCodeAt(0));
  const deep = b > 4.6, walk = b > 5.5 ? 0.9 : 0.25; // a free strip at the front for walking
  const guest = (o, x = a - 0.65, z = b - 0.5, t = Math.PI * 0.2) => { if (b > 3.4) m.at(x, 0, z, t, () => person(m, r, o)); };

  if (room === 'home') {
    const cells = grid(0.15, a - 0.15, 0.12, b - 0.1, 3.5, 2.9, 5, 4), order = [0, 1, 2, 3, 2, 0, 3, 1];
    for (const c of cells) m.at(c.x, 0, c.z, 0, () => HOME[order[c.i % order.length]](m, r));
    const { nx, nz } = cells[0], w = (a - 0.3) / nx, d = (b - 0.22) / nz, low = 1.15; // cut-away partitions
    for (let i = 1; i < nx; i += 1) for (let j = 0; j < nz; j += 1) m.box(0.15 + i * w, 0, 0.12 + (j + 0.29) * d, 0.09, low, d * 0.56, 0xf6f3ec, 0.006);
    for (let j = 1; j < nz; j += 1) for (let i = 0; i < nx; i += 1) m.box(0.15 + (i + 0.3) * w, 0, 0.12 + j * d, w * 0.58, low, 0.09, 0xf6f3ec, 0.006);
  }
  if (room === 'office') {
    const z0 = deep ? 0.9 : 0.3;
    if (deep) for (let x = 0.9; x < a - 0.8; x += 2.4) m.at(x, 0, 0.24, 0, () => (Math.round(x) % 5 === 3 ? m.at(0, 0, 0.1, 0, () => plant(m)) : bookcase(m, r, 1.1, 1.75)));
    for (const c of grid(0.4, a - 0.35, z0 + 0.35, b - walk + 0.25, 1.95, 1.95, 11, 7)) if (c.nx > 3 && c.nz > 1 && c.iz === c.nz - 1 && c.ix < 2) { if (!c.ix) m.at(c.x + (a - 0.75) / c.nx / 2, 0, c.z, 0, () => meeting(m, r)); } else m.at(c.x, 0, c.z, 0, () => desk(m, r, c.i));
    guest();
  }
  if (room === 'shop') {
    if (deep) for (let x = 1.2; x < a - 1.7; x += 1.24) m.at(x, 0, 0.35, 0, () => fridge(m, r));
    const cells = grid(0.6, a - 0.5, deep ? 1.1 : 0.2, b - (b > 5.5 ? 1.6 : 0.2), 2.7, 2.05, 8, 7);
    for (const c of cells) { m.at(c.x, 0, c.z, 0, () => gondola(m, r)); if (c.i % 3 === 1) m.at(c.x + 0.4, 0, c.z + 0.95, Math.PI, () => person(m, r)); }
    if (b > 5.5) { m.at(a - 1.4, 0, b - 0.75, 0, () => till(m, r)); m.at(a - 2.9, 0, b - 0.55, Math.PI / 2, () => person(m, r)); if (a > 12) m.at(a - 4.4, 0, b - 0.75, 0, () => till(m, r)); }
  }
  if (room === 'cafe') {
    const w = Math.min(4.2, a - 1.6); if (deep) m.at(0.5 + w / 2 + (a > 9 ? 0.6 : 0), 0, 0.48, 0, () => bar(m, r, w));
    if (deep && a - w > 3) m.at(a - 0.55, 0, 0.5, 0, () => plant(m, 1.15));
    for (const c of grid(0.25, a - 0.25, deep ? 1.75 : 0.1, b - walk * 0.6, 2.05, 1.95, 11, 7)) m.at(c.x, 0, c.z, 0, () => cafeTable(m, r, c.i));
    if (b > 5.5) m.at(a * 0.45, 0, b - 0.42, Math.PI / 2, () => person(m, r, { shirt: WHITE, apron: DARK }));
  }
  if (room === 'kitchen') {
    const top = Math.min(clear - 0.02, 2.55), n = Math.max(1, Math.floor((a - 0.7) / 0.95));
    for (let i = 0; i < n; i += 1) m.at(0.6 + (i + 0.5) * ((a - 0.8) / n), 0, 0.5, 0, () => (i === n - 1 && n > 3 ? sink(m) : range(m, r)));
    for (let i = 0; i + 1 < n || i === 0; i += 3) { const k = Math.min(3, Math.max(1, n - 1 - i)), w = k * 0.95, x = 0.6 + (i + k / 2) * ((a - 0.8) / n); m.hood(x, 1.92, 0.58, w, 1.1, w * 0.62, 0.42, Math.max(0.2, top - 1.92), STEEL); m.box(x, 1.88, 0.58, w, 0.05, 1.1, 0xb4bec2, 0.008, S); m.rod([x, top, 0.5], [x, h - 0.02, 0.5], 0.14, 0.14, STEEL, { mat: MAT.duct, pitch: 0.09, seg: 16 }); }
    if (b > 3) for (const c of grid(0.4, a - 0.4, 1.75, b - 0.35, 2.05, 1.95, 10, 7)) m.at(c.x, 0, c.z, 0, () => { if (c.i % 7 === 6) coldRoom(m); else if (c.i % 5 === 3) for (const s of [-0.45, 0.45]) m.at(s, 0, 0, 0, () => range(m, r)); else prep(m, r, 1.6); if (c.i % 3 !== 2) m.at(c.i % 2 ? 0.35 : -0.35, 0, -0.68, 0, () => cook(m, r)); });
    m.at(a * 0.35, 0, 1.25, Math.PI, () => cook(m, r));
  }
  if (room === 'gym') {
    if (deep) { for (let x = 1.5; x < a - 1.2; x += 2.5) m.at(x, 0, 0.35, 0, () => weights(m, r, 2.1)); for (let x = 1.5; x < a - 1.2; x += 2.5) m.box(x, 1.1, 0.012, 2.3, Math.min(1.1, h - 1.4), 0.015, 0xc5e0ea, 0.004, MAT.glow); }
    for (const c of grid(0.4, a - 0.4, deep ? 1.35 : 0.2, b - 0.3, 2.3, 2.3, 9, 6)) m.at(c.x, 0, c.z, c.iz % 2 ? 0 : 0, () => GYM[(c.ix + c.iz * 2) % 4](m, r));
  }
  if (room === 'store') {
    const lift = a > 7 && b > 5.5;
    for (const c of grid(0.3, a - 0.3, 0.2, b - (lift ? 2.6 : 0.5), 3, 2.5, 7, 5)) m.at(c.x, 0, c.z, 0, () => rack(m, r, clear - 0.15));
    if (lift) { m.at(a * 0.42, 0, b - 1.25, Math.PI / 2, () => forklift(m, r)); m.at(a * 0.12, 0, b - 1.1, 0.1, () => pallet(m, r, 1.2, 1.1)); m.at(a * 0.72, 0, b - 1.2, -0.7, () => worker(m, r)); }
    guest({ shirt: 0xe5762a, hat: 'helmet' });
  }
}
