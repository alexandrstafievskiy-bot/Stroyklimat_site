// Air-exchange calculator with a live axonometric drawing.
// Everything in the drawing is to scale: room, ceiling height, person and duct diameter.
// Rates are orientation values for a first estimate; the project engineer sets the final ones.
export const ROOMS = {
  home:    { name: 'Квартира, будинок', rate: 1,  heat: 35, item: [2, .9, .75, 4, 3.4] },
  office:  { name: 'Офіс',              rate: 3,  heat: 40, item: [1.6, .8, .75, 3, 2.6] },
  shop:    { name: 'Магазин',           rate: 3,  heat: 40, item: [3, .8, 1.6, 4.4, 2.8] },
  cafe:    { name: 'Кафе, ресторан',    rate: 8,  heat: 50, item: [.9, .9, .75, 2.4, 2.4] },
  kitchen: { name: 'Кухня закладу',     rate: 20, heat: 60, item: [2.4, .8, .9, 3.6, 2.4] },
  gym:     { name: 'Спортзал',          rate: 6,  heat: 50, item: [1.8, .8, 1.1, 3.4, 3] },
  store:   { name: 'Склад, цех',        rate: 2,  heat: 30, item: [4, 1.1, 2.2, 6, 4] },
};
export const DUCTS = [100, 125, 160, 200, 250, 315, 355, 400, 450, 500, 560, 630, 710, 800, 900, 1000, 1250];
const AIR_SPEED = 5; // m/s, main duct

export function calculate(room, area, height) {
  const r = ROOMS[room];
  const volume = area * height;
  const air = Math.max(10, Math.round((volume * r.rate) / 10) * 10);
  const flowThrough = (d) => ((Math.PI * (d / 1000) ** 2) / 4) * AIR_SPEED * 3600;
  let systems = 1;
  while (air / systems > flowThrough(DUCTS.at(-1))) systems++;
  const duct = DUCTS.find((d) => flowThrough(d) >= air / systems);
  return { air, duct, systems, cold: Math.round((volume * r.heat) / 100) / 10, rate: r.rate };
}

const fmt = (n) => n.toLocaleString('uk-UA');

export function draw(room, area, height, res) {
  const W = 760, H = 560, a = Math.sqrt(area * 1.45), b = area / a, h = height;
  const s = Math.min(720 / ((a + b) * .866), 505 / ((a + b) * .5 + h));
  const ox = W / 2 - ((a - b) * .866 * s) / 2, oy = 34 + h * s;
  const P = (x, y, z) => [ox + (x - y) * .866 * s, oy + ((x + y) * .5 - z) * s];
  const pt = (...p) => P(...p).map((v) => v.toFixed(1)).join(',');
  const poly = (cls, ...ps) => `<polygon class="${cls}" points="${ps.map((p) => pt(...p)).join(' ')}"/>`;
  const line = (cls, ...ps) => `<polyline class="${cls}" points="${ps.map((p) => pt(...p)).join(' ')}"/>`;
  const box = (x, y, w, d, t) => poly('d-top', [x, y, t], [x + w, y, t], [x + w, y + d, t], [x, y + d, t]) + poly('d-left', [x, y + d, 0], [x + w, y + d, 0], [x + w, y + d, t], [x, y + d, t]) + poly('d-right', [x + w, y, 0], [x + w, y + d, 0], [x + w, y + d, t], [x + w, y, t]);

  let g = poly('d-floor', [0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0]) + poly('d-wall', [0, 0, 0], [a, 0, 0], [a, 0, h], [0, 0, h]) + poly('d-wall2', [0, 0, 0], [0, b, 0], [0, b, h], [0, 0, h]);
  g += line('d-edge', [0, b, 0], [0, b, h], [0, 0, h], [a, 0, h], [a, 0, 0]) + line('d-edge', [0, 0, h], [0, 0, 0]) + line('d-edge', [0, 0, 0], [a, 0, 0], [a, b, 0], [0, b, 0], [0, 0, 0]);

  // Furniture keeps its real size, so a bigger room reads as bigger.
  const [w, d, t, dx, dy] = ROOMS[room].item;
  const nx = Math.max(1, Math.min(9, Math.floor((a - .8) / dx))), ny = Math.max(1, Math.min(7, Math.floor((b - .8) / dy)));
  const mx = (a - ((nx - 1) * dx + w)) / 2, my = (b - ((ny - 1) * dy + d)) / 2;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g += box(mx + i * dx, my + j * dy, w, d, Math.min(t, h - .8));

  // A person, 1.75 m, near the front corner.
  const [px, py] = P(a - .45, b - .45, 0), m = 1.75 * s;
  g += `<g class="d-man"><circle cx="${px}" cy="${py - m * .92}" r="${m * .075}"/><path d="M${px - m * .12} ${py - m * .81}h${m * .24}l${m * .02} ${m * .38}h${-m * .06}l${-m * .02} ${m * .43}h${-m * .12}l${-m * .02} ${-m * .43}h${-m * .06}z"/></g>`;

  const dia = res.duct / 1000, thick = Math.max(9, dia * s), z = h - dia / 2 - .06;
  const run = (y, kind) => {
    const from = pt(0, y, z), to = pt(a * .9, y, z), n = Math.max(2, Math.min(5, Math.round(a / 3)));
    let out = '';
    for (let i = 0; i < n; i++) {
      const x = a * (.16 + (.68 * i) / (n - 1)), r = Math.min(1.1, a / n / 2.4), low = Math.min(1.5, h * .5);
      for (const k of [-1, 0, 1]) {
        const top = P(x, y, z - dia / 2), end = P(x + k * r * .9, y + k * r * .25, z - dia / 2 - low + Math.abs(k) * .25), c = P(x + k * r * .2, y, z - dia / 2 - low * .6);
        const [p, q] = kind === 'in' ? [top, end] : [end, top];
        out += `<path class="flow ${kind}" d="M${p.map((v) => v.toFixed(1))} Q${c.map((v) => v.toFixed(1))} ${q.map((v) => v.toFixed(1))}"/>`;
      }
    }
    // Spiral-wound galvanised duct: outline, body, highlight, then the lock seams.
    const l = (color, width, extra = '') => `<path class="d-duct" d="M${from}L${to}" stroke="${color}" stroke-width="${width.toFixed(1)}" ${extra}/>`;
    const [cx, cy] = P(a * .9, y, z);
    out += l('#0d2c36', thick + 2.6) + l('#aebdc4', thick) + l('#e9eff1', thick * .42) + l('#6f8790', thick, `stroke-dasharray="1 ${Math.max(5, thick * .34).toFixed(1)}"`);
    out += `<ellipse cx="${cx}" cy="${cy}" rx="${thick * .36}" ry="${thick * .56}" fill="${kind === 'in' ? 'var(--supply)' : 'var(--exhaust)'}" stroke="#0d2c36" stroke-width="1.3" transform="rotate(-30 ${cx} ${cy})"/>`;
    return out;
  };
  g += run(b * .26, 'in') + run(b * .74, 'ex');
  g += line('d-front', [a, 0, h], [a, b, h], [0, b, h]) + line('d-front', [a, b, h], [a, b, 0]);

  g += marks(res, [['ex', ...P(a * .1, b * .74, z)], ['in', ...P(a * .8, b * .26, z)]]);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${caption(area, res)}" style="--pace:${(1.9 - Math.min(1.2, res.rate * .08)).toFixed(2)}s">${g}</svg>`;
}

const caption = (area, res) => `Схема приміщення ${area} м² з припливним і витяжним повітроводами діаметром ${res.duct} мм`;

/** Dimension line with end ticks and the size in metres. */
function measure([x1, y1], [x2, y2], metres, side) {
  const l = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / l, uy = (y2 - y1) / l, tick = (x, y) => `M${(x - uy * 5).toFixed(1)} ${(y + ux * 5).toFixed(1)}L${(x + uy * 5).toFixed(1)} ${(y - ux * 5).toFixed(1)}`;
  const [dx, dy, an] = side === 'left' ? [-9, 5, 'end'] : side === 'right' ? [12, 18, 'start'] : [-12, 18, 'end'];
  return `<path class="d-size" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}${tick(x1, y1)}${tick(x2, y2)}"/><text class="d-num" x="${((x1 + x2) / 2 + dx).toFixed(1)}" y="${((y1 + y2) / 2 + dy).toFixed(1)}" text-anchor="${an}">${fmt(Math.round(metres * 10) / 10)} м</text>`;
}

/** Call-outs on shelves, the way ducts are marked on a real drawing. Points are in the 760 × 560 frame. */
function marks(res, points) {
  const W = 760, size = `ø${res.duct} мм`, flow = `${fmt(res.air)} м³/год${res.systems > 1 ? `, ${res.systems} системи` : ''}`;
  const tag = (mark, kind, [x, y], left) => {
    const sx = left ? 8 : W - 8, shelf = res.systems > 1 ? 330 : 214, ex = left ? shelf : W - shelf, an = left ? 'start' : 'end';
    return `<path class="d-lead" d="M${sx} 44H${ex}L${x.toFixed(1)} ${y.toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="var(--ink)"/><text class="d-text" x="${sx}" y="32" text-anchor="${an}"><tspan class="d-mark" fill="var(--${kind})">${mark}</tspan> ${size}</text><text class="d-text" x="${sx}" y="71" text-anchor="${an}">${flow}</text>`;
  };
  return points.map(([kind, x, y]) => (kind === 'ex' ? tag('Витяжка', 'exhaust', [x, y], true) : tag('Приплив', 'supply', [x, y], false))).join('');
}

/** scene3d (from room3d.js) is optional: without it, or without WebGL, the flat drawing is shown. */
export function mount(root, scene3d) {
  const form = root.querySelector('.calc'), plan = root.querySelector('.plan');
  const put = (k, v) => root.querySelectorAll(`[data-out="${k}"]`).forEach((el) => { el.textContent = v; });
  const read = () => [form.elements.room.value, Number(form.elements.area.value), Number(form.elements.height.value)];
  let scene = null;
  if (scene3d) {
    const stage = document.createElement('div'); stage.className = 'stage'; stage.innerHTML = '<svg class="marks" viewBox="0 0 760 560" aria-hidden="true"></svg>';
    const over = stage.firstChild, flat = () => { scene = null; stage.remove(); update(); };
    scene = scene3d(stage, (view) => { const px = ([x, y]) => [x * 760, y * 560]; over.innerHTML = view.sizes.map(([p, q, v, side]) => measure(px(p), px(q), v, side)).join('') + marks(calculate(...read()), [['ex', ...px(view.ex)], ['in', ...px(view.in)]]); }, flat);
    if (scene) { plan.replaceChildren(stage); scene.canvas.setAttribute('role', 'img'); }
  }
  function update() {
    const [room, area, height] = read();
    const res = calculate(room, area, height);
    if (scene) { scene.set(room, area, height, res); scene.canvas.setAttribute('aria-label', caption(area, res)); } else plan.innerHTML = draw(room, area, height, res);
    put('area', `${fmt(area)} м²`); put('height', `${fmt(height)} м`);
    put('air', fmt(res.air)); put('duct', `ø${res.duct}`); put('cold', fmt(res.cold));
    put('rule', `${fmt(area)} м² × ${fmt(height)} м × ${res.rate} ${res.rate === 1 ? 'обмін' : res.rate < 5 ? 'обміни' : 'обмінів'} повітря на годину. ${res.systems > 1 ? `Потрібно кілька систем: ${res.systems}. ` : ''}Орієнтовний розрахунок: точні значення дає проект.`);
    root.querySelector('[data-calc]').dataset.calc = `${ROOMS[room].name}, ${area} м², стеля ${height} м: ${res.air} м³/год, ø${res.duct}${res.systems > 1 ? ` × ${res.systems}` : ''}, холод ${res.cold} кВт`;
  }
  form.addEventListener('input', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  update();
}
