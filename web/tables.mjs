// Price tables by size: one row per diameter, one column per part, every price is a button that adds the part.
import { photoUrl } from '../scripts/lib/catalog.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function table({ items, columns, rowOf, rowHead, corner, limit, caption }) {
  const used = columns.filter(([part]) => items.some((p) => p.size.part === part));
  const rows = new Map();
  for (const p of items) {
    if (!p.price) continue;
    const key = rowOf(p.size);
    if (!rows.has(key)) rows.set(key, { size: p.size, cells: {} });
    rows.get(key).cells[p.size.part] ??= p; // the export has a few duplicated titles: the first one wins
    if (p.size.thick) rows.get(key).thick ??= p.size.thick;
  }
  const list = [...rows.values()].sort((x, y) => (x.size.d ?? x.size.a) - (y.size.d ?? y.size.a) || (x.size.b ?? 0) - (y.size.b ?? 0) || (x.thick ?? 0) - (y.thick ?? 0));
  const first = new Set(list.filter((r) => Object.keys(r.cells).length > 2).slice(0, limit)); // short version: only the sizes with a full set
  const cell = (p) => (p ? `<td><button class="cell${p.inStock ? '' : ' wait'}" type="button" data-cell="${esc(p.id)}" data-price="${p.price}" aria-label="${esc(p.title)}, ${p.price} грн, додати в кошик">${p.price.toLocaleString('uk-UA')}</button></td>` : '<td></td>');
  const shotOf = (part) => items.find((x) => x.size.part === part).photos[0];
  const pic = (part, i) => (i && String(shotOf(used[i - 1][0])) === String(shotOf(part)) ? '' : `<img src="${photoUrl(shotOf(part), 200)}" alt="" width="92" height="70" loading="lazy">`);
  return `<div data-sizes><div class="sizes"><table style="--cols:${used.length}"><caption class="sr">${caption}</caption><thead><tr><th scope="col">${corner}</th>${used.map(([part, name], i) => `<th scope="col">${pic(part, i)}${name}</th>`).join('')}</tr></thead><tbody>${list.map((r) => `<tr${limit && !first.has(r) ? ' hidden' : ''}><th scope="row">${rowHead(r)}</th>${used.map(([part]) => cell(r.cells[part])).join('')}</tr>`).join('')}</tbody></table></div>${limit && list.length > limit ? `<p class="sizes-more"><button class="btn btn-line" type="button" data-all-sizes>Показати до ø${list.at(-1).size.d}</button></p>` : ''}<p class="tally" data-tally hidden><span></span><a class="btn" href="/cart">Оформити замовлення</a></p><p class="hint" style="margin-top:10px">Ціни в гривнях за штуку.${items.some((p) => !p.inStock) ? ' Сірі ціни: під замовлення.' : ''}</p></div>`;
}

const mm = (v) => `${String(v).replace('.', ',')} мм`;

export const roundTable = (products, { limit } = {}) => table({
  items: products.filter((p) => p.size?.table === 'round'), limit, corner: 'Діаметр', caption: 'Ціни на круглі повітроводи та фасонні частини',
  columns: [['pipe1', 'Труба 1 м'], ['pipe2', 'Труба 2 м'], ['pipe3', 'Труба 3 м'], ['bend', 'Відвід 90°'], ['damper', 'Дросель-клапан'], ['silencer', 'Шумоглушник 0,9 м'], ['cowl', 'Дефлектор']],
  rowOf: (z) => (z.d === 400 && z.thick === 0.7 ? '400b' : String(z.d)),
  rowHead: (r) => `ø${r.size.d}${r.thick ? ` <small>${mm(r.thick)}</small>` : ''}`,
});

export const rectTable = (products) => table({
  items: products.filter((p) => p.size?.table === 'rect'), corner: 'Переріз, мм', caption: 'Ціни на прямокутні повітроводи та відводи',
  columns: [['duct0.55', 'Повітровід 0,55 мм'], ['duct0.7', 'Повітровід 0,7 мм'], ['bend0.55', 'Відвід 90°, 0,55 мм'], ['bend0.7', 'Відвід 90°, 0,7 мм']],
  rowOf: (z) => [z.a, z.b].sort((x, y) => x - y).join('x'),
  rowHead: (r) => `${Math.min(r.size.a, r.size.b)}×${Math.max(r.size.a, r.size.b)}`,
});

export const chimneyTables = (products) => [['inox', 'Нержавійка в нержавійці'], ['zinc', 'Нержавійка в оцинковці']].map(([steel, name]) => `<h2>${name}</h2>${table({
  items: products.filter((p) => p.size?.table === 'chimney' && p.size.steel === steel), corner: 'Діаметр', caption: `Димоходи: ${name.toLowerCase()}`,
  columns: [['pipe', 'Труба'], ['pipe-08', 'Труба 0,8 мм'], ['stack', 'Димар'], ['stack-08', 'Димар 0,8 мм'], ['elbow', 'Коліно 90°'], ['tee87', 'Трійник 87°'], ['tee45', 'Трійник 45°'], ['tee45-08', 'Трійник 45°, 0,8 мм']],
  rowOf: (z) => `${z.d}/${z.outer}`, rowHead: (r) => `${r.size.d}/${r.size.outer}`,
})}`).join('<div style="height:34px"></div>');
