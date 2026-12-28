// The price page: gives out the table, reads it back, shows the difference, publishes after a confirmation.
import { COLUMNS, compare, tableRows } from './compare.js';
import { readXlsx, writeXlsx } from './xlsx.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };
const money = (n) => (n ? `${n.toLocaleString('uk-UA')} ₴` : 'за запитом');
const changesWord = (n) => `${n.toLocaleString('uk-UA')} ${plural(n, 'зміну', 'зміни', 'змін')}`;
const top = $('[data-top]'), result = $('[data-result]'), past = $('[data-history]'), file = $('[data-file]'), drop = $('[data-drop]'), save = $('[data-save]');
const note = (kind, html) => `<div class="note ${kind}">${html}</div>`;

let base = [], state = null, items = [], busy = false;

async function call(path, body) {
  let res;
  try { res = await fetch(`/admin/api/${path}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' }); } catch { throw new Error('Немає зв’язку. Перевірте інтернет і спробуйте ще раз.'); }
  const data = await res.json().catch(() => null);
  if (!data?.ok) throw new Error(data?.message ?? `Сервер відповів помилкою ${res.status}`);
  return data;
}
/** Prices as they are saved now: the catalogue plus everything changed through this page. */
const current = (overlay) => base.map(([code, title, section, price, stock]) => ({ code, title, section, price: overlay?.[code]?.price ?? price, stock: overlay?.[code]?.stock ?? stock }));

const live = async () => (await fetch('/data/version.json', { cache: 'no-store' })).json();
let watching = 0;
async function watch(sha, started = Date.now()) {
  const mine = ++watching;
  while (mine === watching) {
    const v = await live().catch(() => null);
    if (v?.prices === sha) { top.innerHTML = note('good', '<p>Готово. Нові ціни вже на сайті.</p>'); return; }
    const minutes = (Date.now() - started) / 60000;
    top.innerHTML = note('step', minutes < 8 ? '<p>Зміни збережено. Сайт оновлюється, зазвичай це 1–3 хвилини. Сторінку можна закрити.</p>' : '<p>Зміни збережено, але сайт досі не оновився. Спробуйте відкрити цю сторінку пізніше. Якщо нічого не зміниться, збірку сайту треба перевірити в Cloudflare.</p>');
    await new Promise((r) => { setTimeout(r, 8000); });
  }
}

function showHistory() {
  const list = state.history ?? [];
  past.hidden = !list.length;
  past.innerHTML = `<h2>Останні зміни</h2><div class="scroll"><table class="tbl"><tbody>${list.map((h) => `<tr><td>${esc(new Date(h.date).toLocaleString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</td><td>${esc(h.text)}</td><td class="n">${h.undo ? '<button class="btn btn-line" type="button" data-undo>Повернути як було</button>' : ''}</td></tr>`).join('')}</tbody></table></div><div role="status" data-ask></div>`;
}

async function load() {
  try {
    const [data, s] = await Promise.all([fetch('/admin/data.json', { cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error('Не вдалося прочитати каталог. Оновіть сторінку.'); return r.json(); }), call('state')]);
    base = data; state = s; items = current(state.overlay);
    save.disabled = false; file.disabled = false; showHistory();
    if (!state.ready) top.innerHTML = note('step', '<p>Публікацію ще не підключено: немає ключа GitHub. Таблицю вже можна завантажити й перевірити.</p>');
    else if (state.sha && (await live().catch(() => null))?.prices !== state.sha) watch(state.sha);
  } catch (e) { top.innerHTML = note('bad', `<p>${esc(e.message)}</p>`); }
}

save.addEventListener('click', () => {
  const bytes = writeXlsx({ sheet: 'Ціни', columns: COLUMNS, rows: tableRows(items) }), day = new Date().toLocaleDateString('sv-SE');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = `stroyklimat-ciny-${day}.xlsx`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
});

const percent = (c) => { if (!c.from || !c.price) return ''; const p = Math.round((c.price / c.from - 1) * 100); return p ? `<span class="${p > 0 ? 'up' : 'down'}">${p > 0 ? '+' : '−'}${Math.abs(p)}%</span>` : ''; };
const row = (c) => `<tr><td class="code">${esc(c.code)}</td><td>${esc(c.title)}${c.conflict ? '<br><small>Після завантаження таблиці цю ціну вже змінили на сайті, ваша її замінить</small>' : ''}</td><td class="n">${c.price === null ? money(c.from) : `<s>${money(c.from)}</s>`}</td><td class="n">${c.price === null ? '' : `<b>${money(c.price)}</b>`}</td><td class="n">${c.price === null ? '' : percent(c)}</td><td class="n">${c.stock === null ? '' : `<b>${c.stock ? 'в наявності' : 'під замовлення'}</b>`}</td></tr>`;
const table = (list) => `<div class="scroll${list.length > 12 ? ' tall' : ''}"><table class="tbl"><thead><tr><th class="code">Код</th><th>Назва</th><th class="n">Зараз</th><th class="n">Буде</th><th class="n">Різниця</th><th class="n">Наявність</th></tr></thead><tbody>${list.map(row).join('')}</tbody></table></div>`;

let ready = null;
function show(name, r) {
  result.hidden = false; ready = null;
  if (r.error) { result.innerHTML = `<h2>${esc(name)}</h2>${note('bad', `<p>${esc(r.error)}</p>`)}`; return; }
  const sharp = r.changes.filter((c) => c.sharp), rest = r.changes.filter((c) => !c.sharp), n = r.changes.length;
  ready = r.changes;
  result.innerHTML = `<h2>${n ? `Буде ${changesWord(n)}` : 'Змін немає'}</h2><p class="soft">${esc(name)}: ${r.total.toLocaleString('uk-UA')} ${plural(r.total, 'рядок', 'рядки', 'рядків')}, без змін ${r.same.toLocaleString('uk-UA')}.</p>
${r.problems.length ? `<h3>Не зрозуміли, ці рядки не зміняться</h3><div class="scroll${r.problems.length > 12 ? ' tall' : ''}"><table class="tbl"><thead><tr><th>Рядок</th><th>Код</th><th>Назва</th><th>Що не так</th></tr></thead><tbody>${r.problems.map((p) => `<tr><td>${p.row}</td><td>${esc(p.code)}</td><td>${esc(p.title)}</td><td><b>${esc(p.text)}</b></td></tr>`).join('')}</tbody></table></div>` : ''}
${sharp.length ? `<h3>Різкі зміни, перевірте уважно</h3>${table(sharp)}` : ''}${rest.length ? `<h3>${sharp.length ? 'Решта змін' : 'Що зміниться'}</h3>${table(rest)}` : ''}
${n ? `<div class="acts">${sharp.length ? `<label class="check"><input type="checkbox" data-sure>Різкі зміни правильні</label>` : ''}<button class="btn" type="button" data-publish${sharp.length || !state.ready ? ' disabled' : ''}>Опублікувати ${changesWord(n)}</button><button class="btn btn-line" type="button" data-cancel>Скасувати</button><div role="status" data-said></div></div>` : ''}`;
  result.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

async function take(f) {
  if (!f || busy) return;
  busy = true;
  try {
    if (!/\.xlsx$/i.test(f.name)) { show(f.name, { error: /\.(xls|csv|numbers|ods)$/i.test(f.name) ? 'Потрібен файл .xlsx. Відкрийте таблицю й збережіть її як «Книга Excel (.xlsx)».' : 'Це не таблиця Excel. Потрібен файл .xlsx.' }); return; }
    if (f.size > 15_000_000) { show(f.name, { error: 'Файл завеликий для таблиці цін.' }); return; }
    const sheets = await readXlsx(new Uint8Array(await f.arrayBuffer()));
    if (state.ready) { const fresh = await call('state'); state = { ...state, ...fresh }; items = current(state.overlay); }
    show(f.name, compare(sheets, items));
  } catch (e) { show(f.name, { error: /^(not-xlsx|too-big)$/.test(e.message) || e instanceof RangeError || e instanceof TypeError ? 'Не вдалося прочитати файл. Відкрийте його в Excel, збережіть ще раз як .xlsx і повторіть.' : e.message }); } finally { busy = false; file.value = ''; }
}
file.addEventListener('change', () => take(file.files[0]));
for (const t of ['dragover', 'dragleave', 'drop']) document.addEventListener(t, (e) => { e.preventDefault(); drop.classList.toggle('over', t === 'dragover'); if (t === 'drop' && !file.disabled) take(e.dataTransfer.files[0]); });

result.addEventListener('change', (e) => { if (e.target.matches('[data-sure]')) $('[data-publish]', result).disabled = !e.target.checked || !state.ready; });
result.addEventListener('click', async (e) => {
  if (e.target.closest('[data-cancel]')) { result.hidden = true; ready = null; return; }
  const b = e.target.closest('[data-publish]'); if (!b || !ready || busy) return;
  busy = true; b.disabled = true; const said = $('[data-said]', result); said.innerHTML = '<p>Зберігаємо…</p>';
  try {
    const done = await call('prices', { base: state.sha, changes: ready.map((c) => [c.code, c.price, c.stock]) });
    state = { ...state, sha: done.sha, overlay: done.overlay }; items = current(state.overlay); ready = null; result.hidden = true; result.innerHTML = '';
    window.scrollTo({ top: 0 }); watch(done.sha); state.history = (await call('state').catch(() => state)).history; showHistory();
  } catch (err) { said.innerHTML = note('bad', `<p>${esc(err.message)}</p>`); b.disabled = false; } finally { busy = false; }
});
past.addEventListener('click', async (e) => {
  const ask = $('[data-ask]', past);
  if (e.target.closest('[data-undo-no]')) { ask.innerHTML = ''; $('[data-undo]', past)?.focus(); return; }
  if (busy) return;
  if (e.target.closest('[data-undo]')) {
    ask.innerHTML = note('step', '<p><b>Повернути ціни, які були до останньої публікації?</b> Поки що нічого не змінено.</p><p class="yesno"><button class="btn" type="button" data-undo-yes>Так, повернути</button> <button class="btn btn-line" type="button" data-undo-no>Ні</button></p>');
    $('[data-undo-yes]', ask).focus(); ask.scrollIntoView({ block: 'nearest' }); return;
  }
  if (!e.target.closest('[data-undo-yes]')) return;
  busy = true; ask.innerHTML = note('step', '<p>Повертаємо…</p>');
  try {
    const done = await call('undo', { base: state.sha });
    state = { ...state, sha: done.sha, overlay: done.overlay }; items = current(state.overlay); result.hidden = true; ready = null; ask.innerHTML = '';
    window.scrollTo({ top: 0 }); watch(done.sha); state.history = (await call('state').catch(() => state)).history; showHistory();
  } catch (err) { ask.innerHTML = note('bad', `<p>${esc(err.message)}</p>`); } finally { busy = false; }
});
load();
