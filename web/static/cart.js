// Basket with checkout, and the favourites page.
import { $, cart, favs, catalog, card, esc, money, photo, wireLead } from './app.js';
const root = $('[data-mount]');
const empty = (title, text) => `<div class="empty"><h2>${title}</h2><p>${text}</p><a class="btn" href="/catalog">Відкрити каталог</a></div>`;

function favourites(all) {
  const byId = new Map(all.map((p) => [p.id, p]));
  const draw = () => { const list = favs.all().map((id) => byId.get(id)).filter(Boolean); root.innerHTML = list.length ? `<ul class="goods">${list.map(card).join('')}</ul>` : empty('Тут поки порожньо', 'Натискайте на серце біля товару, щоб повернутися до нього пізніше.'); };
  draw();
  root.addEventListener('click', (e) => { if (e.target.closest('[data-fav]')) setTimeout(draw); });
}

function basket(all) {
  const byId = new Map(all.map((p) => [p.id, p]));
  const items = () => cart.all().map((i) => ({ ...i, p: byId.get(i.id) })).filter((i) => i.p);
  const total = (list) => list.reduce((s, i) => s + i.p.price * i.qty, 0);
  if (!items().length) { root.innerHTML = empty('У кошику порожньо', 'Додайте товари з каталогу, а якщо не певні, що саме потрібно, зателефонуйте: 050 973-59-55.'); return; }

  root.className = 'wrap cart';
  root.innerHTML = `<div><ul class="lines"></ul><p class="total"><span>Разом без доставки</span><span class="price num" data-total></span></p></div>
  <form class="panel form" data-lead="order" novalidate><h2>Оформлення</h2>
    <div class="two"><label class="field"><span>Телефон</span><input class="input" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="050 123 45 67" required></label><label class="field"><span>Ім’я</span><input class="input" name="name" autocomplete="name" maxlength="80"></label></div>
    <label class="field"><span>Доставка</span><select class="input" name="delivery"><option value="np">Нова Пошта</option><option value="meest">Meest ПОШТА</option><option value="pickup">Самовивіз, Київ, просп. Відрадний 95Г</option><option value="kyiv">Доставка по Києву</option></select></label>
    <label class="field" data-city><span>Місто і відділення або адреса</span><input class="input" name="city" autocomplete="street-address" maxlength="160"></label>
    <label class="field"><span>Оплата</span><select class="input" name="payment"><option value="prepay">Передоплата на картку</option><option value="cod">Післяплата, Нова Пошта</option><option value="invoice">Рахунок для юридичної особи</option></select></label>
    <label class="field" data-company hidden><span>Компанія і код ЄДРПОУ</span><input class="input" name="company" autocomplete="organization" maxlength="160"></label>
    <label class="check"><input type="checkbox" name="install" value="1">Потрібен монтаж, порахуйте окремо</label>
    <label class="field"><span>Коментар</span><textarea class="input" name="comment" maxlength="1000"></textarea></label>
    <label class="trap" aria-hidden="true">Сайт<input name="website" tabindex="-1" autocomplete="off"></label>
    <button class="btn btn-wide">Замовити</button><p class="hint">Менеджер зателефонує, підтвердить наявність і вартість доставки. Оплата після підтвердження. Надсилаючи форму, ви погоджуєтесь з <a href="/privacy">політикою конфіденційності</a>.</p><div role="status" data-status></div></form>`;
  const lines = $('.lines', root), form = $('form', root);
  const draw = () => {
    const list = items();
    if (!list.length) { root.className = 'wrap'; root.innerHTML = empty('У кошику порожньо', 'Усі товари прибрано.'); return; }
    lines.innerHTML = list.map(({ p, id, qty }) => `<li data-id="${esc(id)}"><img src="${esc(photo(p, 200))}" alt="" width="88" height="88"><div class="name"><a href="/product/${esc(p.slug)}">${esc(p.title)}</a><br><button class="drop" type="button">Прибрати</button></div><div class="qty"><button type="button" data-step="-1" aria-label="Менше">−</button><input type="number" min="1" max="9999" value="${qty}" aria-label="Кількість"><button type="button" data-step="1" aria-label="Більше">+</button></div><b class="sum num">${p.price ? money(p.price * qty) : 'за запитом'}</b></li>`).join('');
    $('[data-total]', root).textContent = money(total(list));
  };
  lines.addEventListener('click', (e) => { const id = e.target.closest('li')?.dataset.id, step = e.target.closest('[data-step]'); if (e.target.closest('.drop')) { cart.drop(id); draw(); } if (step) { cart.set(id, cart.all().find((i) => i.id === id).qty + Number(step.dataset.step)); draw(); $(`li[data-id="${CSS.escape(id)}"] [data-step="${step.dataset.step}"]`, lines)?.focus(); } });
  lines.addEventListener('change', (e) => { cart.set(e.target.closest('li').dataset.id, Math.trunc(Number(e.target.value)) || 1); draw(); });
  form.elements.delivery.addEventListener('change', (e) => { $('[data-city]', form).hidden = e.target.value === 'pickup'; });
  form.elements.payment.addEventListener('change', (e) => { $('[data-company]', form).hidden = e.target.value !== 'invoice'; });
  wireLead(form, {
    payload: () => ({ items: cart.all() }),
    summary: () => `Доставка: ${form.elements.delivery.selectedOptions[0].text}\nОплата: ${form.elements.payment.selectedOptions[0].text}${form.elements.payment.value === 'invoice' && form.elements.company.value ? `\nКомпанія: ${form.elements.company.value}` : ''}${form.elements.install.checked ? '\nПотрібен монтаж' : ''}\n\n${items().map((i) => `${i.p.title}: ${i.qty} × ${i.p.price ? money(i.p.price) : 'ціна за запитом'}`).join('\n')}\nРазом: ${money(total(items()))}`,
    done: (res) => { cart.clear(); root.className = 'wrap'; root.innerHTML = `<div class="empty"><h2>Замовлення ${esc(res.number)} прийнято</h2><p>Менеджер зателефонує в робочий час: Пн–Пт 9:00–18:00, Сб 10:00–18:00. Підтвердить наявність і вартість доставки.</p><a class="btn" href="/catalog">Повернутися до каталогу</a></div>`; root.scrollIntoView({ block: 'center' }); },
  });
  draw();
}

catalog().then(root.dataset.mount === 'cart' ? basket : favourites).catch(() => { root.innerHTML = '<div class="note bad">Не вдалося завантажити товари. Оновіть сторінку або зателефонуйте: <a href="tel:+380509735955">050 973-59-55</a>.</div>'; });
