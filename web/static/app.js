// Shared behaviour: basket, favourites, search suggestions, lead forms, analytics consent.
const PHONE = { href: 'tel:+380509735955', text: '050 973-59-55' }, EMAIL = 'denis_bis@ukr.net', GA = 'G-EZJ03HCTPB';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (n) => `${n.toLocaleString('uk-UA')} ₴`;
export const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };

// Same keys as the previous site, so existing baskets survive the update.
const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: the basket lives until reload */ } sync(); };
export const cart = {
  all: () => read('cart').filter((i) => i && i.id).map((i) => ({ id: String(i.id), qty: Math.max(1, Math.trunc(Number(i.qty)) || 1) })),
  add(id, qty = 1) { const c = cart.all(), hit = c.find((i) => i.id === id); if (hit) hit.qty += qty; else c.push({ id, qty }); write('cart', c); },
  set(id, qty) { write('cart', cart.all().map((i) => (i.id === id ? { ...i, qty: Math.min(9999, Math.max(1, qty)) } : i))); },
  drop(id) { write('cart', cart.all().filter((i) => i.id !== id)); },
  clear() { write('cart', []); },
};
export const favs = { all: () => read('fav').map(String), toggle(id) { const f = favs.all(); write('fav', f.includes(id) ? f.filter((x) => x !== id) : [...f, id]); } };

function sync() {
  const counts = { cart: cart.all().reduce((s, i) => s + i.qty, 0), fav: favs.all().length };
  $$('[data-count]').forEach((el) => { const n = counts[el.dataset.count]; el.textContent = n; el.hidden = !n; });
  const liked = new Set(favs.all());
  $$('[data-fav]').forEach((b) => b.setAttribute('aria-pressed', liked.has(b.dataset.fav)));
  syncTables();
}

// Price tables by size: a cell that is in the basket shows its quantity and a minus button.
function syncTables() {
  const tables = $$('[data-sizes]');
  if (!tables.length) return;
  const inCart = new Map(cart.all().map((i) => [i.id, i.qty]));
  for (const t of tables) {
    let n = 0, sum = 0;
    for (const b of $$('[data-cell]', t)) {
      const qty = inCart.get(b.dataset.cell) ?? 0, td = b.parentElement;
      n += qty; sum += qty * Number(b.dataset.price);
      if (!qty && !td.classList.contains('has')) continue;
      td.classList.toggle('has', qty > 0);
      let box = $('.in', td);
      if (!qty) { box?.remove(); continue; }
      if (!box) { box = document.createElement('span'); box.className = 'in'; box.innerHTML = '<button class="less" type="button" aria-label="Прибрати одну">−</button><span class="qty-n"></span>'; td.prepend(box); }
      $('.qty-n', box).textContent = `${qty} шт`; b.dataset.n = qty;
    }
    const tally = $('[data-tally]', t);
    tally.hidden = !n; $('span', tally).textContent = `Вибрано ${n} шт на ${money(sum)}`;
  }
}

// Catalog: ~1250 short rows, loaded once and only when a page needs it.
let pending;
export function catalog() {
  pending ??= fetch(document.documentElement.dataset.catalog).then((r) => { if (!r.ok) throw new Error(`catalog: HTTP ${r.status}`); return r.json(); })
    .then((rows) => rows.map(([id, slug, title, price, inStock, photo, file, cat, sub, brand, code, room, inverter, unit]) => ({ id, slug, title, price, inStock: !!inStock, photo, file, cat, sub, brand, code, room, inverter: !!inverter, unit, key: fold(`${title} ${brand} ${code}`) })))
    .catch((e) => { pending = undefined; throw e; });
  return pending;
}
export const photo = (p, size) => `https://images.prom.ua/${p.photo}_w${size}_h${size}_${p.file}`;

// One spelling for Ukrainian and Russian queries: "кондиционер" finds "кондиціонер".
export const fold = (s) => String(s).toLowerCase().replace(/[’'ʼ`ьъ]/g, '').replace(/[іїый]/g, 'и').replace(/[єэё]/g, 'е').replace(/ґ/g, 'г').replace(/[×*]/g, 'х').replace(/(\d)\s*[хx]\s*(?=\d)/g, '$1х');
const SAME = { воздуховод: 'повитр', повитровид: 'повитр', повитропровид: 'повитр', глушител: 'глушник', осушител: 'осушувач', увлажнител: 'зволож', очистител: 'очи', решетка: 'решитк', отвод: 'видвид', тройник: 'трийник', колено: 'колино', дымоход: 'димар', димоход: 'димар', обогревател: 'нагривач', насос: 'насос', завеса: 'завис', приточн: 'припливн', вытяжн: 'витяжн', витяжк: 'витяжн' };
const FOLDED = Object.entries(SAME).map(([k, v]) => [fold(k), fold(v)]);
export function matcher(query) {
  const words = fold(query).split(/[\s,;/]+/).filter(Boolean).map((w) => FOLDED.find(([k]) => w.startsWith(k))?.[1] ?? (w.length > 5 && /^[а-я]+$/.test(w) ? w.slice(0, -1) : w));
  return (p) => words.every((w) => p.key.includes(w));
}

const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S3.5 15 3.5 9A4.7 4.7 0 0 1 12 6.3 4.7 4.7 0 0 1 20.5 9C20.5 15 12 20 12 20z"/></svg>';
export function card(p) {
  const service = p.cat === 'poslugy', buy = p.price && !service, spec = [p.room && `на кімнату ${p.room} м²`, p.inverter && 'інвертор'].filter(Boolean).join(', ');
  return `<li class="good"><button class="heart" type="button" data-fav="${esc(p.id)}" aria-pressed="${favs.all().includes(p.id)}" aria-label="Додати в обране: ${esc(p.title)}">${HEART}</button><div class="pic"><img src="${esc(photo(p, 300))}" alt="" width="300" height="300" loading="lazy"></div><p class="state">${service ? '<span>Послуга</span>' : `<b${p.inStock ? '' : ' class="wait"'}>${p.inStock ? 'В наявності' : 'Під замовлення'}</b>`}<span class="num">Код ${esc(p.code)}</span></p><h3><a href="/product/${esc(p.slug)}">${esc(p.title)}</a></h3>${spec ? `<p class="spec">${spec}</p>` : ''}<div class="buy">${p.price ? `<span class="price num">${service ? 'від ' : ''}${money(p.price)}${p.unit ? `<small>/${esc(p.unit)}</small>` : ''}</span>` : `<span class="price ask">${service ? 'Ціна за розрахунком' : 'Ціна за запитом'}</span>`}${buy ? `<button class="btn" type="button" data-add="${esc(p.id)}">В кошик</button>` : `<button class="btn" type="button" data-ask="${esc(p.id)}" data-title="${esc(p.title)}">${service ? 'Замовити' : 'Запитати'}</button>`}</div></li>`;
}

// Leads
export const phoneOk = (v) => { const d = v.replace(/\D/g, ''); return /^(0\d{9}|380\d{9}|80\d{9})$/.test(d) || (v.trim().startsWith('+') && !d.startsWith('380') && d.length >= 9 && d.length <= 15); };
function letter(data, extra) {
  const lines = [`Ім’я: ${data.name || ''}`, `Телефон: ${data.phone || ''}`, data.city && `Місто, відділення: ${data.city}`, extra, data.calc && `Розрахунок: ${data.calc}`, data.comment && `Коментар: ${data.comment}`];
  return `mailto:${EMAIL}?subject=${encodeURIComponent('Заявка з сайту STROYKLIMAT')}&body=${encodeURIComponent(lines.filter(Boolean).join('\n'))}`;
}
export function wireLead(form, { payload = () => ({}), summary = () => '', done } = {}) {
  const status = $('[data-status]', form), phone = form.elements.phone;
  const say = (kind, html) => { status.innerHTML = `<div class="note ${kind}">${html}</div>`; };
  phone.addEventListener('input', () => { if (phone.hasAttribute('aria-invalid')) { phone.removeAttribute('aria-invalid'); status.textContent = ''; } });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!phoneOk(phone.value)) { phone.setAttribute('aria-invalid', 'true'); phone.focus(); say('bad', 'Перевірте номер: потрібні 10 цифр, наприклад 050 123 45 67.'); return; }
    const data = { ...Object.fromEntries(new FormData(form)), type: form.dataset.lead, page: location.pathname, ...payload() };
    const button = $('button:not([type="button"])', form), label = button.textContent;
    button.disabled = true; button.textContent = 'Надсилаємо…';
    let res;
    try { const r = await fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout?.(25000) }); res = await r.json(); } catch { res = { ok: false, message: 'Немає зв’язку з сервером. Зателефонуйте або надішліть заявку листом.' }; }
    button.disabled = false; button.textContent = label;
    if (res.code === 'not_configured' || res.code === 'delivery') { // could not be sent from here: the visitor's own mail app still can
      say('step', `<p>${esc(res.message)}</p><a class="btn btn-wide" href="${esc(letter(data, summary()))}">Відкрити готовий лист</a><p>Або зателефонуйте: <a href="${PHONE.href}">${PHONE.text}</a></p>`);
      return;
    }
    if (!res.ok) { say('bad', `${esc(res.message)}<br><a href="${PHONE.href}">${PHONE.text}</a> або <a href="${esc(letter(data, summary()))}">надіслати листом</a>`); return; }
    window.gtag?.('event', 'generate_lead', { lead_type: data.type });
    form.reset();
    if (done) done(res); else say('good', `Заявку ${esc(res.number)} прийнято. Менеджер зателефонує в робочий час.`);
  });
}

let dialog;
export function ask({ type, title, text, payload, summary, button }) {
  dialog?.remove();
  dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', 'ask-title');
  dialog.innerHTML = `<button class="shut" type="button" aria-label="Закрити">×</button><form class="form" data-lead="${type}" novalidate><h2 id="ask-title">${esc(title)}</h2><p>${esc(text)}</p><label class="field"><span>Телефон</span><input class="input" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="050 123 45 67" required></label><label class="field"><span>Ім’я</span><input class="input" name="name" autocomplete="name" maxlength="80"></label><label class="field"><span>Коментар</span><textarea class="input" name="comment" maxlength="1000"></textarea></label><label class="trap" aria-hidden="true">Сайт<input name="website" tabindex="-1" autocomplete="off"></label><button class="btn btn-wide">${esc(button)}</button><p class="hint">Надсилаючи форму, ви погоджуєтесь з <a href="/privacy">політикою конфіденційності</a>.</p><div role="status" data-status></div></form>`;
  document.body.append(dialog);
  $('.shut', dialog).onclick = () => dialog.close();
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  wireLead($('form', dialog), { payload, summary });
  dialog.showModal();
}

document.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]'), fav = e.target.closest('[data-fav]'), q = e.target.closest('[data-ask]'), pic = e.target.closest('[data-photo]'), step = e.target.closest('.deal [data-step]');
  if (add) {
    if (add.dataset.added) { location.href = '/cart'; return; }
    const input = add.closest('.deal')?.querySelector('[name="qty"]');
    cart.add(add.dataset.add, Math.max(1, Math.trunc(Number(input?.value)) || 1));
    add.dataset.added = '1'; add.textContent = 'У кошику';
    window.gtag?.('event', 'add_to_cart');
  }
  const cell = e.target.closest('[data-cell]'), less = e.target.closest('.less'), all = e.target.closest('[data-all-sizes]');
  if (cell) cart.add(cell.dataset.cell);
  if (less) { const id = less.closest('td').querySelector('[data-cell]').dataset.cell, now = cart.all().find((i) => i.id === id)?.qty ?? 0; if (now > 1) cart.set(id, now - 1); else cart.drop(id); }
  if (all) { $$('tr[hidden]', all.closest('[data-sizes]')).forEach((r) => { r.hidden = false; }); all.parentElement.remove(); }
  if (fav) favs.toggle(fav.dataset.fav);
  if (q) ask({ type: 'quick', title: 'Замовити', text: q.dataset.title, button: 'Надіслати заявку', payload: () => ({ items: [{ id: q.dataset.ask, qty: q.closest('.deal')?.querySelector('[name="qty"]')?.value ?? 1 }] }), summary: () => q.dataset.title });
  if (step) { const i = $('.deal [name="qty"]'); i.value = Math.max(1, (Number(i.value) || 1) + Number(step.dataset.step)); }
  if (pic) { $('[data-main]').src = pic.dataset.photo; $$('[data-photo]').forEach((b) => b.setAttribute('aria-pressed', b === pic)); }
});

// Search suggestions
const q = $('#q'), box = $('.suggest');
let turn = 0;
async function suggest() {
  const text = q.value.trim(), mine = ++turn;
  if (text.length < 2) { box.hidden = true; return; }
  let list; try { list = await catalog(); } catch { return; }
  if (mine !== turn) return;
  const hits = list.filter(matcher(text)).sort((a, b) => b.inStock - a.inStock || !!b.price - !!a.price);
  box.innerHTML = hits.length ? `${hits.slice(0, 6).map((p) => `<a href="/product/${esc(p.slug)}"><img src="${esc(photo(p, 100))}" alt="" width="44" height="44"><span>${esc(p.title)}</span><b class="num">${p.price ? money(p.price) : ''}</b></a>`).join('')}<a class="all" href="/catalog?q=${encodeURIComponent(text)}">Показати всі: ${hits.length}</a>` : `<a class="all" href="${PHONE.href}">Нічого не знайшли. Зателефонуйте, підберемо: ${PHONE.text}</a>`;
  box.hidden = false;
}
q.value = new URLSearchParams(location.search).get('q') ?? '';
q.addEventListener('input', suggest);
q.addEventListener('focus', () => { catalog().catch(() => {}); if (q.value) suggest(); });
document.addEventListener('click', (e) => { if (!e.target.closest('.find')) box.hidden = true; });
$('.find').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { box.hidden = true; q.focus(); }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const links = [q, ...$$('a', box)], at = links.indexOf(document.activeElement);
  const next = links[at + (e.key === 'ArrowDown' ? 1 : -1)];
  if (next && !box.hidden) { e.preventDefault(); next.focus(); }
});

// Google Analytics loads only after a yes.
function analytics() {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date()); window.gtag('config', GA);
  const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${GA}`; document.head.append(s);
}
let consent; try { consent = localStorage.getItem('gaConsent'); } catch { consent = 'no'; }
if (consent === 'yes') analytics();
else if (consent !== 'no') {
  const bar = document.createElement('section'); bar.className = 'consent'; bar.setAttribute('aria-label', 'Аналітика');
  bar.innerHTML = '<p>Дозволити Google Analytics, щоб ми бачили, які товари шукають? <a href="/privacy">Докладніше</a></p><div><button class="btn btn-line" type="button" value="no">Ні</button><button class="btn btn-line" type="button" value="yes">Дозволити</button></div>';
  bar.addEventListener('click', (e) => { const v = e.target.closest('button')?.value; if (!v) return; localStorage.setItem('gaConsent', v); bar.remove(); if (v === 'yes') analytics(); });
  document.body.append(bar);
}

$$('main form[data-lead]').forEach((f) => { if (f.dataset.lead !== 'order') wireLead(f); });
window.addEventListener('storage', sync);
window.addEventListener('pageshow', sync);
sync();

// The home page keeps the search row folded; the magnifier opens it.
$('[data-look]')?.addEventListener('click', (e) => { e.preventDefault(); const open = document.body.classList.toggle('finding'); e.currentTarget.setAttribute('aria-expanded', open); if (open) q.focus(); });
