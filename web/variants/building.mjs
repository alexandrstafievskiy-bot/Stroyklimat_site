// A building cut in section, drawn the way it is on an engineering sheet: heavy lines where the knife passes,
// thin lines for what stands behind. About 36 units to a metre. Blue is supply air, red is exhaust.
const r = (n) => Math.round(n * 10) / 10;
const box = (x, y, w, h, c = 'f', rx = 0) => `<rect class="${c}" x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}"${rx ? ` rx="${rx}"` : ''}/>`;
const path = (d, c = 'f') => `<path class="${c}" d="${d}"/>`;
const ring = (x, y, q, c = 'f') => `<circle class="${c}" cx="${r(x)}" cy="${r(y)}" r="${q}"/>`;
const at = (x, y, s, flip) => `<g transform="translate(${r(x)} ${r(y)})${flip ? ' scale(-1 1)' : ''}">${s}</g>`;

/* Furniture. Every piece stands on y = 0 and starts at x = 0. */
const chair = path('M2 0V-16H16V0M2 -16V-33');
const swivel = path('M9 0V-13M1 0H17M1 -13H18') + path('M1 -15C-1 -22 -1 -28 1 -34');
const desk = box(0, -27, 62, 3) + path('M4 -24V0M58 -24V0') + box(40, -24, 14, 17) + box(17, -49, 27, 17) + path('M30 -32V-27M24 -27H37');
const cabinet = box(0, -64, 34, 64) + path('M17 -64V0M13 -34V-28M21 -34V-28');
const plant = path('M4 0L2 -14H18L16 0Z') + path('M10 -14C10 -26 4 -32 -2 -34M10 -14C10 -30 10 -38 12 -46M10 -14C11 -26 18 -30 23 -31M10 -18C6 -26 4 -34 3 -42');
const meet = box(0, -27, 120, 4) + path('M14 -23V0M106 -23V0');
const bed = path('M0 -20H92M8 -20V-5M84 -20V-5') + path('M4 -20V-29H58L88 -46L93 -40L66 -20') + ring(9, -4, 4) + ring(83, -4, 4) + path('M0 -14V-36');
const drip = path('M0 0H16M8 0V-70M2 -70H14') + box(10, -68, 7, 14);
const monitor = box(0, 0, 32, 22) + path('M4 12H10L13 5L17 17L20 12H28');
const curtain = path('M0 -74V-8C3 -12 5 -12 8 -8V-74M8 -8C11 -12 13 -12 16 -8V-74M16 -8C19 -12 21 -12 24 -8V-74');
const treadmill = path('M0 -4L64 -9V-3L0 0Z') + path('M56 -9L62 -50L52 -54M58 -30L40 -34');
const bike = ring(14, -13, 13) + path('M8 0H60M14 -13L32 -14L50 -44M32 -14L26 -38M19 -38H33M50 -44L42 -50M50 -44L54 0M32 -14L30 0');
const rack = path('M2 0V-46M66 0V-46M0 -12H68M0 -28H68M0 -44H68') + [10, 24, 38, 52].map((x) => ring(x, -17, 4.4) + ring(x, -33, 4.4) + ring(x, -48.6, 4)).join('');
const stove = box(0, -32, 78, 32) + box(6, -24, 28, 18) + box(42, -24, 28, 18) + box(8, -46, 24, 14) + path('M32 -42H40') + box(48, -42, 18, 10) + path('M46 -42H68');
const hood = path('M-8 0L10 -20H68L86 0Z') + path('M-8 0V5H86V0') + path('M4 0L16 -14M20 0L32 -14M36 0L48 -14M52 0L64 -14');
const fridge = box(0, -72, 40, 72) + path('M20 -72V-6M0 -6H40M16 -44V-30M24 -44V-30');
const counter = box(0, -32, 88, 4) + path('M4 -28V0M84 -28V0M4 -10H84') + box(14, -20, 20, 10) + box(42, -18, 26, 8) + path('M58 -32V-46C58 -52 68 -52 68 -46V-42');
const table = path('M0 -27H36M18 -27V-2M8 0H28') + path('M10 -27V-33H15V-27M23 -27V-36');
const set = at(0, 0, chair) + at(22, 0, table) + at(80, 0, chair, true);
const bar = box(0, -38, 116, 38) + path('M-4 -38H120M0 -30H116') + box(12, -58, 32, 20) + path('M16 -50H40') + [60, 70, 80, 92, 102].map((x, i) => path(`M${x} -38V-${50 + (i % 2) * 5}H${x + 5}V-38`)).join('');
const car = path('M4 -10V-19C4 -24 10 -26 22 -28L40 -41C45 -45 50 -46 58 -46H92C100 -46 104 -44 110 -39L123 -28C138 -26 147 -24 147 -17V-10Z') + path('M46 -28L56 -40H75V-28ZM80 -40H94C98 -40 101 -39 104 -36L113 -28H80Z') + ring(34, -10, 10) + ring(34, -10, 5) + ring(117, -10, 10) + ring(117, -10, 5) + path('M77 -28V-12M66 -23H72');
const lounger = path('M0 -9H46L64 -28M8 -9V0M42 -9V0M46 -9L52 0');
const palm = path('M4 0L1 -18H23L20 0Z') + path('M12 -18C11 -34 12 -44 14 -52M14 -52C4 -58 -4 -56 -10 -48M14 -52C6 -64 -2 -66 -8 -64M14 -52C22 -62 30 -62 36 -58M14 -52C24 -54 32 -50 36 -42M14 -52C14 -62 16 -68 20 -72');
const lathe = path('M0 0V-14H18V0M92 0V-14H110V0') + box(0, -24, 110, 10) + box(0, -50, 34, 26) + ring(40, -37, 6) + path('M46 -37H78') + box(78, -44, 20, 20) + box(6, -44, 14, 10);
const press = box(0, -8, 60, 8) + path('M6 -8V-84H54V-8') + box(16, -76, 28, 16) + path('M30 -60V-42M20 -42H40V-36H20Z') + box(14, -22, 32, 14);
const pallet = box(0, -6, 54, 6) + box(3, -28, 23, 22) + box(28, -28, 23, 22) + box(14, -48, 23, 20);
const vrf = box(0, -58, 46, 58) + path('M5 -48H41M5 -42H41M5 -36H41M5 -30H41M5 -24H41M5 -18H41M5 -12H41') + box(6, -64, 34, 6) + path('M4 0V4M42 0V4');
const tree = path('M22 0V-46M22 -24L32 -36M22 -32L13 -42') + path('M22 -46C2 -44 -6 -62 4 -74C0 -92 16 -104 26 -98C42 -100 52 -84 44 -72C52 -58 40 -44 22 -46Z', 'f thin');
const lamp = path('M0 0V-150C0 -160 6 -164 16 -164H30M22 -164V-160H36V-166H22');

/* Air: a duct is a filled strip with flanges every 1.2 m. */
function duct(x0, x1, y, h, kind) {
  const [a, b] = x0 < x1 ? [x0, x1] : [x1, x0]; let f = '';
  for (let x = a + 43; x < b - 8; x += 43) f += `M${r(x)} ${y - 1.5}V${y + h + 1.5}`;
  return box(a, y, b - a, h, kind) + (f ? path(f, `${kind} fl`) : '');
}
const riser = (x, w, y0, y1, kind) => { let f = ''; for (let y = y0 + 43; y < y1 - 8; y += 43) f += `M${x - 1.5} ${y}H${x + w + 1.5}`; return box(x, y0, w, y1 - y0, kind) + path(f, `${kind} fl`); };
const outlet = (x, y) => path(`M${r(x - 5)} ${y}V${y + 5}L${r(x - 9)} ${y + 9}H${r(x + 9)}L${r(x + 5)} ${y + 5}V${y}Z`, 'su') + path(`M${r(x - 7)} ${y + 13}L${r(x - 11)} ${y + 21}M${r(x)} ${y + 13}V${y + 23}M${r(x + 7)} ${y + 13}L${r(x + 11)} ${y + 21}`, 'su jet');
const intake = (x, y) => box(x - 9, y, 18, 5, 'ex') + path(`M${r(x - 5)} ${y}V${y + 5}M${r(x)} ${y}V${y + 5}M${r(x + 5)} ${y}V${y + 5}`, 'ex fl');

/* One room: clickable, with its own branch of supply and exhaust running to the shaft. */
function room(z, { x0, x1, top, floor, shaft, things, text = 'left', main = true, outs }) {
  const w = x1 - x0, right = shaft > x0 + w / 2, far = right ? x0 + 22 : x1 - 22, len = Math.abs(shaft - far);
  const toward = (k) => (right ? shaft - len * k : shaft + len * k);
  const n = outs ?? Math.max(2, Math.round(len / 120));
  let air = '';
  if (main) {
    air += duct(toward(0), toward(.72), top + 27, 11, 'ex') + Array.from({ length: Math.max(1, n - 1) }, (_, i) => intake(toward(.2 + (i * .5) / Math.max(1, n - 1.4)), top + 38)).join('');
    air += duct(toward(0), toward(1), top + 9, 14, 'su') + Array.from({ length: n }, (_, i) => toward(.86 - (i * .72) / n)).filter((x) => right ? x < toward(.74) || true : true).map((x, i) => (i === 0 ? outlet(toward(.94), top + 23) : '')).join('');
  }
  const tx = text === 'left' ? x0 + 20 : x1 - 20;
  return `<a href="${z.href}" class="rm"><title>${z.name}, ${z.price}</title>${box(x0, top, w, floor - top, 'bg')}${things}${air}<text class="nm" x="${tx}" y="${top + 67}"${text === 'left' ? '' : ' text-anchor="end"'}>${z.name}</text><text class="pr" x="${tx}" y="${top + 88}"${text === 'left' ? '' : ' text-anchor="end"'}>${z.price}</text></a>`;
}

function airHandler(x, y, w) { // stands on y
  const h = 50, k = w / 5;
  return box(x, y - h, w, h, 'f mid') + path(`M${r(x + k)} ${y - h}V${y}M${r(x + 2 * k)} ${y - h}V${y}M${r(x + 3 * k)} ${y - h}V${y}M${r(x + 4 * k)} ${y - h}V${y}`, 'f mid')
    + path(`M${r(x + 6)} ${y - h + 8}L${r(x + k - 6)} ${y - h + 16}L${r(x + 6)} ${y - h + 24}L${r(x + k - 6)} ${y - h + 32}L${r(x + 6)} ${y - h + 40}`)
    + path(`M${r(x + 1.5 * k)} ${y - h + 6}L${r(x + 2 * k - 5)} ${y - h / 2}L${r(x + 1.5 * k)} ${y - 6}L${r(x + k + 5)} ${y - h / 2}Z`)
    + ring(x + 2.5 * k, y - h / 2, 17) + ring(x + 2.5 * k, y - h / 2, 5) + path(`M${r(x + 2.5 * k)} ${y - h / 2 - 17}H${r(x + 3 * k)}`)
    + ring(x + 3.5 * k, y - h / 2, 17) + ring(x + 3.5 * k, y - h / 2, 5) + path(`M${r(x + 4 * k + 8)} ${y - h + 8}V${y - 8}M${r(x + 4 * k + 16)} ${y - h + 8}V${y - 8}M${r(x + 4 * k + 24)} ${y - h + 8}V${y - 8}`)
    + path(`M${r(x + w)} ${y - h + 6}L${r(x + w + 20)} ${y - h - 6}V${y - 22}L${r(x + w)} ${y - 14}`) + path(`M${x} ${y - h + 6}L${x - 20} ${y - h - 6}V${y - 22}L${x} ${y - 14}`);
}
const deflector = (x, y) => path(`M${x} ${y}V${y - 26}H${x + 12}V${y}`, 'ex') + path(`M${x - 6} ${y - 24}L${x - 2} ${y - 40}H${x + 14}L${x + 18} ${y - 24}Z`, 'ex') + path(`M${x - 8} ${y - 44}L${x + 6} ${y - 52}L${x + 20} ${y - 44}Z`, 'ex');

function wide(z) {
  const L = 150, S0 = 530, S1 = 590, R = 960, H = 1310, roof = 150, f3 = 290, f2 = 430, g = 570, b = 728, T = 9;
  const su = 538, ex = 564, W = 16;
  let s = `<defs><pattern id="soil" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" class="soil"/></pattern></defs>`;
  s += `<path fill="url(#soil)" d="M20 ${g}H${L}V${b + T}H${H + 9}V${g}H1385V${g + 26}H${H + 34}V${b + 40}H${L - 26}V${g + 26}H20Z"/>`;
  s += at(52, g, tree) + at(1336, g, tree);
  // rooms
  const mid = (a, c) => (a + c) / 2;
  s += room(z.office, { x0: L, x1: S0, top: roof + T, floor: f3, shaft: su, things: at(L + 150, f3, desk) + at(L + 222, f3, swivel, true) + at(L + 254, f3, desk) + at(L + 326, f3, swivel, true) + at(L + 338, f3, cabinet) });
  s += `<a href="${z.office.href}" class="rm" tabindex="-1" aria-hidden="true">${box(S1, roof + T, R - S1, f3 - roof - T, 'bg')}${at(S1 + 96, f3, meet)}${at(S1 + 74, f3, swivel)}${at(S1 + 238, f3, swivel, true)}${box(S1 + 122, f3 - 92, 68, 40)}${at(S1 + 262, f3, desk)}${at(S1 + 338, f3, swivel, true)}${at(S1 + 24, f3, plant)}${duct(ex + W, S1 + 260, roof + T + 27, 11, 'ex')}${intake(S1 + 60, roof + T + 38)}${intake(S1 + 230, roof + T + 38)}${duct(ex + W, R - 22, roof + T + 9, 14, 'su')}${outlet(R - 50, roof + T + 23)}</a>`;
  s += room(z.clinic, { x0: L, x1: S0, top: f3 + T, floor: f2, shaft: su, things: at(L + 138, f2, curtain) + at(L + 176, f2, bed) + at(L + 276, f2, drip) + at(L + 214, f2 - 88, monitor) + at(L + 316, f2, cabinet) });
  s += room(z.gym, { x0: S1, x1: R, top: f3 + T, floor: f2, shaft: ex + W, text: 'right', things: at(S1 + 20, f2, treadmill) + at(S1 + 94, f2, treadmill) + at(S1 + 172, f2, rack) });
  s += room(z.kitchen, { x0: L, x1: S0, top: f2 + T, floor: g, shaft: su, things: at(L + 120, g, counter) + at(L + 236, g, stove) + riser(L + 268, 14, f2 + T + 38, f2 + T + 58, 'ex') + at(L + 236, f2 + T + 78, hood) + at(L + 332, g, fridge) });
  s += room(z.cafe, { x0: S1, x1: R, top: f2 + T, floor: g, shaft: ex + W, text: 'right', things: at(S1 + 24, g, bar) + at(S1 + 158, g, set) + at(S1 + 262, g, set) });
  s += room(z.parking, { x0: L, x1: S0, top: g + T, floor: b, shaft: su, things: at(L + 24, b, car) + at(L + 206, b, car) });
  const px = S1 + 210;
  s += room(z.pool, { x0: S1, x1: H, top: g + T, floor: b, shaft: ex + W, outs: 4, things: at(S1 + 26, b, palm) + at(S1 + 84, b, lounger) + at(S1 + 152 - 6, b, lounger) + path(`M${px + 20} ${b - 4}V${b - 34}C${px + 20} ${b - 44} ${px + 34} ${b - 44} ${px + 34} ${b - 34}V${b + 14}`) + at(H - 84, b, lounger), text: 'right' });
  // hall
  const ht = 300, n = 3, tw = (H - R) / n; let teeth = `M${R + 4} ${ht}`; for (let i = 0; i < n; i++) teeth += `L${r(R + i * tw + (i ? 0 : 4))} ${ht - 52}L${r(R + (i + 1) * tw)} ${ht}`;
  s += `<a href="${z.hall.href}" class="rm"><title>${z.hall.name}, ${z.hall.price}</title>${path(`${teeth}V${g}H${R}Z`, 'bg')}${path(`M${R + 10} ${ht + 92}H${H - 8}M${R + 10} ${ht + 100}H${H - 8}`)}${box(R + 190, ht + 84, 48, 16)}${path(`M${R + 214} ${ht + 100}V${ht + 142}M${R + 207} ${ht + 142}H${R + 221}V${ht + 150}H${R + 207}ZM${R + 214} ${ht + 150}C${R + 214} ${ht + 160} ${R + 224} ${ht + 160} ${R + 223} ${ht + 153}`)}${at(R + 26, g, lathe)}${at(R + 166, g, press)}${at(R + 256, g, pallet)}${duct(R + 22, H - 20, ht + 14, 24, 'su')}${outlet(R + 60, ht + 38)}${outlet(R + 300, ht + 38)}<text class="nm" x="${R + 22}" y="${ht + 136}">${z.hall.name}</text><text class="pr" x="${R + 22}" y="${ht + 158}">${z.hall.price}</text></a>`;
  // pool basin, cut into the slab
  s += path(`M${px + 26} ${b}H${H - 110}V${b + 34}H${px + 90}L${px + 26} ${b + 22}Z`, 'water') + path(`M${px + 40} ${b + 9}H${px + 86}M${px + 150} ${b + 13}H${px + 220}M${px + 300} ${b + 8}H${px + 352}`, 'wave');
  // structure cut by the section: walls, slabs, shaft
  const cut = [[L - 9, roof, R - L + 18, T], [L, f3, S0 - L, T], [S1, f3, R - S1, T], [L, f2, S0 - L, T], [S1, f2, R - S1, T], [L, g, S0 - L, T], [S1, g, H - S1, T], [L - 9, b, px + 26 - L + 9, T], [H - 110, b, 119, T],
    [L - 9, roof, 9, b - roof + T], [R - 0, roof, 9, g - roof], [H, ht, 9, b - ht + T], [S0, roof, 5, b - roof], [S1 - 5, roof, 5, b - roof], [L - 9, roof - 16, 9, 18], [R, roof - 16, 9, 18]];
  s += cut.map((c) => box(...c, 'cut')).join('') + path(teeth, 'cutline') + path(`M${px + 26} ${b}V${b + 24}L${px + 90} ${b + 38}H${H - 110}V${b}`, 'cutline');
  s += [f3, f2].map((y) => [0, 1, 2].map((i) => '').join('')).join('');
  // shaft
  s += riser(ex, W, roof - 22, g + 58, 'ex') + riser(su, W, roof - 22, g + 58, 'su');
  s += box(ex + W, roof + T + 27, 12, 11, 'ex') + [f3, f2, g].map((y) => box(ex + W, y + T + 27, 12, 11, 'ex')).join('');
  // roof
  s += airHandler(460, roof - 20, 220) + path(`M470 ${roof - 20}V${roof}M670 ${roof - 20}V${roof}`, 'f mid') + [0, 1, 2, 3].map((i) => at(740 + i * 52, roof - 4, vrf)).join('') + path(`M722 ${roof - 8}H948`) + deflector(230, roof) + deflector(330, roof);
  s += path(`M20 ${g}H${L - 9}M${H + 9} ${g}H1385`, 'cutline');
  return ['0 62 1400 718', s];
}

function tall(z) {
  const L = 14, S = 352, E = 398, T = 7, h = 118, roof = 104, su = 358, ex = 377, W = 13; let y = roof, s = '';
  const list = [
    [z.office, (f) => at(L + 150, f, desk) + at(L + 222, f, swivel, true) + at(L + 240, f, desk) + at(L + 312, f, swivel, true)],
    [z.clinic, (f) => at(L + 150, f, curtain) + at(L + 184, f, bed) + at(L + 286, f, drip)],
    [z.gym, (f) => at(L + 142, f, treadmill) + at(L + 222, f, bike)],
    [z.kitchen, (f) => at(L + 130, f, counter) + at(L + 240, f, stove) + at(L + 240, f - 58, hood)],
    [z.cafe, (f) => at(L + 128, f, set) + at(L + 230, f, set)],
    [z.hall, (f) => at(L + 134, f, lathe) + at(L + 264, f, press)],
    [z.parking, (f) => at(L + 174, f, car)],
    [z.pool, (f) => at(L + 132, f, lounger) + at(L + 212, f, lounger) + at(L + 296, f, palm)],
  ];
  const floors = []; let ground = 0;
  list.forEach(([zz, things], i) => { const f = y + h; s += room(zz, { x0: L, x1: S, top: y + T, floor: f, shaft: su, outs: 2, things: things(f) }); floors.push(y); y = f; if (i === 5) ground = y; });
  s += floors.concat(y).map((q) => box(L - 7, q, (q === roof || q === y ? E + 7 : S) - L + 7, T, 'cut')).join('') + box(L - 7, roof - 12, 7, y - roof + 12 + T, 'cut') + box(E, roof - 12, 7, y - roof + 12 + T, 'cut') + box(S, roof, 4, y - roof, 'cut');
  s += riser(ex, W, roof - 18, y - h + 46, 'ex') + riser(su, W, roof - 18, y - h + 46, 'su') + airHandler(244, roof - 14, 146) + [0, 1, 2].map((i) => at(30 + i * 52, roof - 4, vrf)).join('');
  s += path(`M0 ${ground}H${L - 7}M${E + 7} ${ground}H420`, 'cutline');
  return [`0 26 420 ${y + T - 24}`, s];
}

export function building(zones, kind) {
  const [viewBox, s] = kind === 'wide' ? wide(zones) : tall(zones);
  return `<svg class="bld ${kind}" viewBox="${viewBox}" role="group" aria-label="Будівля в розрізі: приміщення та системи вентиляції">${s}</svg>`;
}
