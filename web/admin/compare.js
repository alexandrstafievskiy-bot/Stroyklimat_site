// Turns the current prices into a table and an edited table back into a list of changes. No page code here: it is tested on its own.
export const COLUMNS = [
  { name: 'Код', width: 14, kind: 'info' },
  { name: 'Назва', width: 70, kind: 'info' },
  { name: 'Розділ', width: 44, kind: 'info' },
  { name: 'Ціна, ₴', width: 14, kind: 'number' },
  { name: 'В наявності', width: 14, kind: 'choice', options: ['так', 'ні'] },
  { name: 'Ціна до змін', width: 14, kind: 'info', hidden: true },
  { name: 'Наявність до змін', width: 14, kind: 'info', hidden: true },
];
const yes = (stock) => (stock ? 'так' : 'ні');
/** items: [{ code, title, section, price, stock }] */
export const tableRows = (items) => items.map((x) => [x.code, x.title, x.section, x.price, yes(x.stock), x.price, yes(x.stock)]);

export const MAX_PRICE = 10_000_000;
/** → { value } | { empty: true } | { error } ; "1 200 грн", "1200,50" and "від 4000" are understood */
export function readPrice(v) {
  if (v === null || v === undefined || (typeof v === 'string' && !v.trim())) return { empty: true };
  if (typeof v === 'object') return { error: 'у клітинці помилка формули' };
  let n = v;
  if (typeof v === 'string') {
    const s = v.toLowerCase().replace(/[\s\u00a0\u202f']/g, '').replace(/^від/, '').replace(/(грн|uah|₴)\.?$/, '');
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) n = Number(s.replace(/[.,]/g, ''));
    else if (/^\d+([.,]\d{1,2})?$/.test(s)) n = Number(s.replace(',', '.'));
    else return { error: `не схоже на ціну: «${v.trim().slice(0, 30)}»` };
  }
  if (typeof n !== 'number' || !Number.isFinite(n)) return { error: 'не схоже на ціну' };
  if (n < 0) return { error: 'ціна менша за нуль' };
  if (n > MAX_PRICE) return { error: 'ціна завелика' };
  return { value: Math.round(n) };
}
export function readStock(v) {
  if (v === null || v === undefined || (typeof v === 'string' && !v.trim())) return { empty: true };
  const s = String(v).trim().toLowerCase();
  if (['так', 'є', 'да', 'есть', 'yes', '1', '+', 'true', 'в наявності'].includes(s)) return { value: 1 };
  if (['ні', 'немає', 'нет', 'no', '0', '-', 'false', 'під замовлення'].includes(s)) return { value: 0 };
  return { error: `наявність має бути «так» або «ні», а не «${s.slice(0, 20)}»` };
}
const readCode = (v) => (typeof v === 'number' ? String(Math.round(v)) : String(v ?? '').replace(/[\s\u00a0']/g, ''));

const norm = (v) => String(v ?? '').toLowerCase().replace(/[\s\u00a0]+/g, ' ').trim();
/** The header row may be moved and columns may be added; the ones we need are found by name. */
function findHeader(sheets) {
  for (const s of sheets) for (let r = 0; r < Math.min(s.rows.length, 30); r++) {
    const names = (s.rows[r] ?? []).map(norm), at = (f) => names.findIndex(f);
    const code = at((n) => n === 'код'), price = at((n) => /^ціна(,|$)/.test(n));
    if (code >= 0 && price >= 0) return { rows: s.rows, start: r + 1, code, price, stock: at((n) => n === 'в наявності'), wasPrice: at((n) => n === 'ціна до змін'), wasStock: at((n) => n === 'наявність до змін') };
  }
  return null;
}

/** A price that grows or falls by more than half, or disappears, is shown apart and must be confirmed. */
export const isSharp = (from, to) => from > 0 && (to === 0 || to / from > 1.5 || to / from < 0.5);

export function compare(sheets, items) {
  const head = findHeader(sheets);
  if (!head) return { error: 'У файлі немає колонок «Код» і «Ціна, ₴». Завантажте таблицю з цієї сторінки й змінюйте її.' };
  const now = new Map(items.map((x) => [x.code, x])), seen = new Map();
  const out = { changes: [], problems: [], conflicts: 0, same: 0, total: 0 };
  for (let r = head.start; r < head.rows.length; r++) {
    const row = head.rows[r] ?? [], code = readCode(row[head.code]);
    if (!code) { if (row[head.price] !== null && row[head.price] !== undefined && row[head.price] !== '') out.problems.push({ row: r + 1, code: '', title: '', text: 'немає коду товару' }); continue; }
    out.total++;
    const item = now.get(code), say = (text) => out.problems.push({ row: r + 1, code, title: item?.title ?? '', text });
    if (!item) { say('такого коду на сайті немає'); continue; }
    const price = readPrice(row[head.price]), stock = head.stock < 0 ? { empty: true } : readStock(row[head.stock]);
    if (price.error) say(price.error); if (stock.error) say(stock.error);
    if (price.error || stock.error) continue;
    const was = head.wasPrice < 0 ? {} : readPrice(row[head.wasPrice]), wasStock = head.wasStock < 0 ? {} : readStock(row[head.wasStock]);
    // What the person has not touched stays as it is on the site now, even if the table is an old one.
    const touched = (x, before, current) => x.value !== undefined && x.value !== (before.value ?? current) && x.value !== current;
    const newPrice = touched(price, was, item.price) ? price.value : null, newStock = touched(stock, wasStock, item.stock) ? stock.value : null;
    const before = seen.get(code), key = `${newPrice}|${newStock}`;
    if (before !== undefined) { if (before !== key) say('цей код є в таблиці двічі з різними значеннями, взято перше'); continue; }
    seen.set(code, key);
    if (newPrice === null && newStock === null) { out.same++; continue; }
    const conflict = newPrice !== null && was.value !== undefined && was.value !== item.price;
    if (conflict) out.conflicts++;
    out.changes.push({ code, title: item.title, from: item.price, price: newPrice, stockFrom: item.stock, stock: newStock, sharp: newPrice !== null && isSharp(item.price, newPrice), conflict });
  }
  if (!out.total) return { error: 'У таблиці немає жодного товару.' };
  return out;
}
