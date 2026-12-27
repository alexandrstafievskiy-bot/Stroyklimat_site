// Filters, sorting and search on listing pages. The first 24 products are already in the HTML.
import { $, $$, catalog, card, matcher, plural } from './app.js';
const PAGE = 24, { cat, sub } = document.body.dataset;
const grid = $('[data-goods]'), more = $('[data-more]'), found = $('[data-found]'), form = $('[data-filters]'), sort = $('[data-sort]'), side = $('#filters'), toggle = $('.filters-toggle');
const url = new URLSearchParams(location.search), q = url.get('q')?.trim() ?? '';
let shown = PAGE;

const step = (room) => (room ? [20, 25, 35, 50, 70].filter((s) => s <= room).at(-1) ?? 20 : null); // same steps as scripts/lib/catalog.mjs
const state = () => { const f = new FormData(form), n = (k) => Number(String(f.get(k) ?? '').replace(/\D/g, '')) || 0; return { min: n('min'), max: n('max'), stock: f.has('stock'), brand: f.getAll('brand'), room: f.getAll('room').map(Number), sort: sort.value }; };
const ORDER = { '': (a, b) => b.inStock - a.inStock || !!b.price - !!a.price, cheap: (a, b) => (a.price || Infinity) - (b.price || Infinity), dear: (a, b) => b.price - a.price, name: (a, b) => a.title.localeCompare(b.title, 'uk') };

async function render(append = false) {
  const s = state();
  let all;
  try { all = await catalog(); } catch { found.textContent = 'Не вдалося завантажити каталог. Оновіть сторінку.'; return; }
  const match = q ? matcher(q) : () => true;
  const list = all.filter((p) => (!cat || p.cat === cat) && (!sub || p.sub === sub) && match(p) && (!s.min || p.price >= s.min) && (!s.max || (p.price && p.price <= s.max)) && (!s.stock || p.inStock) && (!s.brand.length || s.brand.includes(p.brand)) && (!s.room.length || s.room.includes(step(p.room)))).sort(ORDER[s.sort] ?? ORDER['']);
  if (!append) shown = PAGE;
  grid.innerHTML = list.length ? list.slice(0, shown).map(card).join('') : '<li class="empty" style="grid-column:1/-1"><h2>Нічого не знайшли</h2><p>Скиньте фільтри або зателефонуйте: підберемо аналог або привеземо під замовлення.</p><a class="btn" href="tel:+380509735955">050 973-59-55</a></li>';
  found.textContent = `${q ? `«${q}»: ` : ''}${list.length.toLocaleString('uk-UA')} ${cat === 'poslugy' ? plural(list.length, 'послуга', 'послуги', 'послуг') : plural(list.length, 'товар', 'товари', 'товарів')}`;
  more.hidden = list.length <= shown;
  const next = new URLSearchParams();
  if (q) next.set('q', q);
  if (s.min) next.set('min', s.min); if (s.max) next.set('max', s.max); if (s.stock) next.set('stock', 1); s.brand.forEach((b) => next.append('brand', b)); s.room.forEach((r) => next.append('room', r)); if (s.sort) next.set('sort', s.sort);
  history.replaceState(null, '', location.pathname + (next.size ? `?${next}` : ''));
}

for (const k of ['min', 'max']) if (url.has(k)) form.elements[k].value = url.get(k);
if (url.has('stock') && form.elements.stock) form.elements.stock.checked = true;
$$('[name="brand"]', form).forEach((b) => { b.checked = url.getAll('brand').includes(b.value); });
$$('[name="room"]', form).forEach((b) => { b.checked = url.getAll('room').includes(b.value); });
if (ORDER[url.get('sort')]) sort.value = url.get('sort');
if (q) { $('h1').textContent = `Пошук: ${q}`; document.title = `Пошук: ${q} | STROYKLIMAT`; }

let wait;
form.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(render, 180); });
form.addEventListener('submit', (e) => { e.preventDefault(); render(); });
form.addEventListener('reset', () => setTimeout(render));
sort.addEventListener('change', () => render());
more.addEventListener('click', async () => { const at = shown; shown += PAGE; await render(true); $$('h3 a', grid)[at]?.focus({ preventScroll: true }); });
toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', side.classList.toggle('open')));
if ([...url.keys()].some((k) => ['q', 'min', 'max', 'stock', 'brand', 'room', 'sort'].includes(k))) render();
