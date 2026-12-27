// Page templates. Plain functions that return HTML strings; no framework.
import { CATEGORIES, photoUrl } from '../scripts/lib/catalog.mjs';
import { ROOMS } from './static/calc.js';

export const SITE = 'https://stroyklimat.com';
export const SHOP = {
  legal: 'ТОВ «БІС 7»', phone: '+380509735955', phoneText: '050 973-59-55', email: 'denis_bis@ukr.net',
  street: 'проспект Відрадний, 95Г, офіс 428', zip: '03068', hours: 'Пн–Пт 9:00–18:00, Сб 10:00–18:00',
};
const SHORT = { kondytsionery: 'Кондиціонери', ustanovky: 'Установки', ventylyatory: 'Вентилятори', povitrovody: 'Повітроводи', dymohody: 'Димоходи', opalennya: 'Опалення', poslugy: 'Послуги' };
const INFO = [['/delivery', 'Доставка і оплата'], ['/testimonials', 'Відгуки'], ['/about', 'Про нас'], ['/contacts', 'Контакти']];

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (n) => `${n.toLocaleString('uk-UA')} ₴`;
export const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };
const goodsWord = (n, service) => `${n.toLocaleString('uk-UA')} ${service ? plural(n, 'послуга', 'послуги', 'послуг') : plural(n, 'товар', 'товари', 'товарів')}`;
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const icon = {
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S3.5 15 3.5 9A4.7 4.7 0 0 1 12 6.3 4.7 4.7 0 0 1 20.5 9C20.5 15 12 20 12 20z"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 4h2.5l2 11h10.5l2-8H6.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/></svg>',
  phone: '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 3h3l1.5 5-2 1.500a12 12 0 0 0 6 6l1.5-2 5 1.500v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z"/></svg>',
};

export const priceHtml = (p) => (p.price ? `<span class="price num">${p.cat === 'poslugy' ? 'від ' : ''}${money(p.price)}</span>` : `<span class="price ask">${p.cat === 'poslugy' ? 'Ціна за розрахунком' : 'Ціна за запитом'}</span>`);
const stockHtml = (p) => (p.cat === 'poslugy' ? '' : `<p class="stock${p.inStock ? '' : ' wait'}">${p.inStock ? 'В наявності' : 'Під замовлення'}</p>`);
const buyable = (p) => p.price > 0 && p.cat !== 'poslugy';
const buyButton = (p, big) => (buyable(p)
  ? `<button class="btn${big ? ' btn-wide' : ''}" type="button" data-add="${esc(p.id)}">В кошик</button>`
  : `<button class="btn${big ? ' btn-wide' : ''}" type="button" data-ask="${esc(p.id)}" data-title="${esc(p.title)}">${p.cat === 'poslugy' ? 'Замовити' : 'Запитати'}</button>`);

export const card = (p, lazy = true) => `<li class="good"><button class="heart" type="button" data-fav="${esc(p.id)}" aria-pressed="false" aria-label="Додати в обране: ${esc(p.title)}">${icon.heart}</button><div class="pic"><img src="${photoUrl(p.photos[0], 300)}" alt="" width="300" height="300"${lazy ? ' loading="lazy"' : ''}></div><h3><a href="/product/${p.slug}">${esc(p.title)}</a></h3>${stockHtml(p)}<div class="buy">${priceHtml(p)}${buyButton(p)}</div></li>`;

export function layout({ path, title, description, body, assets, image, schema = [], noindex, script, attrs = '' }) {
  const here = (href) => (path === href || (href !== '/' && path.startsWith(`${href}/`)) ? ' aria-current="page"' : '');
  return `<!doctype html>
<html lang="uk" data-catalog="${assets.catalog}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${path}">`}
<meta name="theme-color" content="#11495a">
<meta property="og:type" content="website"><meta property="og:site_name" content="STROYKLIMAT"><meta property="og:locale" content="uk_UA">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${SITE}${path}"><meta property="og:image" content="${image ?? `${SITE}${assets.og}`}">
<link rel="icon" type="image/svg+xml" href="${assets.logo}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fira+Sans+Extra+Condensed:wght@700;800&family=Fira+Sans:wght@400;600;700&display=swap">
<link rel="stylesheet" href="${assets.css}">
<script type="module" src="${assets.app}"></script>
${script ? `<script type="module" src="${script}"></script>` : ''}
${schema.map(ld).join('\n')}
</head>
<body${attrs}>
<a class="skip" href="#main">До змісту</a>
<header class="top">
  <div class="wrap top-row">
    <a class="logo" href="/"><img src="${assets.logo}" alt="" width="38" height="38">STROYKLIMAT</a>
    <div class="find"><form action="/catalog" role="search"><label class="sr" for="q">Пошук товарів</label><input class="input" id="q" name="q" type="search" placeholder="Модель або назва, наприклад труба 315" autocomplete="off" maxlength="80"><button>Знайти</button></form><div class="suggest" hidden></div></div>
    <a class="call" href="tel:${SHOP.phone}" aria-label="Подзвонити: ${SHOP.phoneText}">${icon.phone}<b class="num">${SHOP.phoneText}</b><span>${SHOP.hours}</span></a>
    <div class="tools"><a class="tool" href="/favorites">${icon.heart.replace('<svg', '<svg fill="none" stroke="currentColor" stroke-width="1.8"')}Обране<i data-count="fav" hidden></i></a><a class="tool" href="/cart">${icon.cart}Кошик<i data-count="cart" hidden></i></a></div>
  </div>
  <nav class="nav" aria-label="Головне меню"><div class="wrap"><ul><li><a href="/catalog"${path === '/catalog' ? ' aria-current="page"' : ''}>Каталог</a></li>${Object.entries(SHORT).map(([id, n]) => `<li><a href="/catalog/${id}"${here(`/catalog/${id}`)}>${n}</a></li>`).join('')}</ul><ul class="info">${INFO.map(([h, n]) => `<li><a href="${h}"${here(h)}>${n}</a></li>`).join('')}</ul></div></nav>
</header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap">
  <div><a class="tel num" href="tel:${SHOP.phone}">${SHOP.phoneText}</a><p><a href="mailto:${SHOP.email}">${SHOP.email}</a></p><p>Київ, ${SHOP.street}</p><p>${SHOP.hours}, неділя вихідний</p></div>
  <div><h2>Каталог</h2><ul>${CATEGORIES.slice(0, 5).map((c) => `<li><a href="/catalog/${c.id}">${c.name}</a></li>`).join('')}<li><a href="/catalog">Усі розділи</a></li></ul></div>
  <div><h2>Покупцю</h2><ul>${[...INFO, ['/returns', 'Повернення та гарантія'], ['/privacy', 'Конфіденційність']].map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul></div>
  <p class="legal">© ${new Date().getFullYear()} STROYKLIMAT, ${SHOP.legal}</p>
</div></footer>
</body>
</html>`;
}

const business = { '@context': 'https://schema.org', '@type': 'HVACBusiness', name: 'STROYKLIMAT', legalName: 'ТОВ «БІС 7»', url: SITE, telephone: SHOP.phone, email: SHOP.email, address: { '@type': 'PostalAddress', streetAddress: SHOP.street, postalCode: SHOP.zip, addressLocality: 'Київ', addressCountry: 'UA' }, areaServed: { '@type': 'Country', name: 'Україна' }, openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '18:00' }, { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '10:00', closes: '18:00' }] };

const crumbs = (list) => `<nav class="crumbs wrap" aria-label="Шлях"><ol><li><a href="/">Головна</a></li>${list.map(([h, n], i) => `<li>${i === list.length - 1 ? `<span aria-current="page">${esc(n)}</span>` : `<a href="${h}">${esc(n)}</a>`}</li>`).join('')}</ol></nav>`;
const crumbsLd = (list) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['/', 'Головна'], ...list].map(([h, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + h })) });

const leadForm = (type, { comment = true, button = 'Передзвоніть мені' } = {}) => `<form class="form" data-lead="${type}" novalidate>
  <label class="field"><span>Телефон</span><input class="input" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="050 123 45 67" required></label>
  <label class="field"><span>Ім’я</span><input class="input" name="name" autocomplete="name" maxlength="80"></label>
  ${comment ? '<label class="field"><span>Що потрібно</span><textarea class="input" name="comment" maxlength="1000" placeholder="Наприклад: вентиляція кафе 120 м²"></textarea></label>' : ''}
  <label class="trap" aria-hidden="true">Сайт<input name="website" tabindex="-1" autocomplete="off"></label>
  <button class="btn btn-wide">${button}</button>
  <p class="hint">Надсилаючи форму, ви погоджуєтесь з <a href="/privacy">політикою конфіденційності</a>.</p>
  <div role="status" data-status></div>
</form>`;

export function home({ products, assets, reviews }) {
  const inCat = (id, sub) => products.filter((p) => p.cat === id && (!sub || p.sub === sub));
  const spread = (list, n) => { // one per brand first, so the shelf is not eight of the same
    const seen = {}; return [...list].map((p) => [seen[p.brand] = (seen[p.brand] ?? 0) + 1, p]).sort((x, y) => x[0] - y[0]).slice(0, n).map(([, p]) => p);
  };
  const splits = spread(inCat('kondytsionery', 'split').filter((p) => p.inStock && p.price > 12000 && p.price < 45000 && p.brand), 8);
  const units = spread(inCat('ustanovky').filter((p) => p.inStock && p.price && p.brand), 4);
  const sites = ['restoranov', 'fitnes', 'parkingov', 'shkol', 'proizvodstvennyh', 'ofisnyh'].map((k) => products.find((p) => p.cat === 'poslugy' && p.slug.includes(k))).filter(Boolean);
  const body = `<section class="hero" data-hero><div class="wrap">
  <h1>Вентиляція та&nbsp;кондиціонери з&nbsp;монтажем</h1>
  <form class="calc" aria-label="Розрахунок повітря для приміщення">
    <fieldset class="rooms"><legend>Скільки повітря потрібно вашому приміщенню?</legend>${Object.entries(ROOMS).map(([id, r]) => `<label><input type="radio" name="room" value="${id}"${id === 'cafe' ? ' checked' : ''}><span>${r.name}</span></label>`).join('')}</fieldset>
    <div class="slides"><label><span class="slide-head">Площа <output data-out="area"></output></span><input type="range" name="area" min="10" max="400" step="5" value="80"></label><label><span class="slide-head">Стеля <output data-out="height"></output></span><input type="range" name="height" min="2.4" max="6" step="0.1" value="3"></label></div>
  </form>
  <div class="plan"></div>
  <dl class="out"><div class="air"><dt>Повітря, приплив і витяжка</dt><dd class="num"><span data-out="air"></span> <small>м³/год</small></dd></div><div><dt>Магістральний повітровід</dt><dd class="num"><span data-out="duct"></span> <small>мм</small></dd></div><div><dt>Охолодження</dt><dd class="num"><span data-out="cold"></span> <small>кВт</small></dd></div><button class="btn" type="button" data-calc>Підібрати обладнання</button><p data-out="rule"></p></dl>
</div></section>

<section class="section"><div class="wrap"><div class="head"><h2>${goodsWord(products.filter((p) => p.cat !== 'poslugy').length)} і монтаж</h2><a href="/catalog">Відкрити весь каталог</a></div>
<ul class="dir">${CATEGORIES.map((c) => { const list = inCat(c.id); if (!list.length) return ''; const subs = Object.entries(c.subs).map(([s, n]) => [s, n, list.filter((p) => p.sub === s).length]).filter((x) => x[2]).sort((x, y) => y[2] - x[2]).slice(0, 4); return `<li><img src="${photoUrl(list.find((p) => p.sub === subs[0]?.[0] && p.price)?.photos[0] ?? list[0].photos[0], 200)}" alt="" width="92" height="92" loading="lazy"><h3><a href="/catalog/${c.id}">${c.name}</a></h3><span class="count num">${list.length}</span><p>${subs.map(([s, n]) => `<a href="/catalog/${c.id}/${s}">${n}</a>`).join(', ')}</p></li>`; }).join('')}</ul></div></section>

<section class="section section-zinc"><div class="wrap"><div class="head"><h2>Кондиціонери в наявності</h2><a href="/catalog/kondytsionery">Усі кондиціонери</a></div><ul class="goods">${splits.map((p) => card(p)).join('')}</ul></div></section>

<section class="section"><div class="wrap"><div class="head"><h2>Рішення для об’єктів</h2><a href="/catalog/poslugy">Усі послуги</a></div><ul class="sites">${sites.map((p) => `<li><a href="/product/${p.slug}"><img src="${photoUrl(p.photos[0], 640)}" alt="" width="640" height="480" loading="lazy"><h3>${esc(p.title)}</h3></a></li>`).join('')}</ul></div></section>

<section class="section work"><div class="wrap"><div><h2>Від дзвінка до готової системи</h2><ol class="steps">
<li><h3>Розмова і завдання</h3><p>З’ясовуємо, що за приміщення і який результат потрібен. Технічне завдання пишемо самі.</p></li>
<li><h3>Проект</h3><p>Рахуємо повітря і холод, показуємо варіанти з плюсами та мінусами кожного.</p></li>
<li><h3>Обладнання</h3><p>Комплектуємо зі свого каталогу: від установки до останнього відводу.</p></li>
<li><h3>Монтаж і пуск</h3><p>Встановлюємо, запускаємо й налаштовуємо автоматику.</p></li>
<li><h3>Сервіс</h3><p>Гарантійне та післягарантійне обслуговування, заміна фільтрів.</p></li></ol></div>
<div class="panel"><h2 style="font-size:38px;margin-bottom:18px">Розкажіть про об’єкт</h2>${leadForm('callback')}</div></div></section>

<section class="section"><div class="wrap"><div class="head"><h2>Припливно-витяжні установки</h2><a href="/catalog/ustanovky">Усі установки</a></div><ul class="goods">${units.map((p) => card(p)).join('')}</ul></div></section>

<section class="section section-zinc"><div class="wrap"><div class="head"><h2>Що кажуть покупці</h2><a href="/testimonials">Усі відгуки</a></div><div class="said">${reviews.filter((r) => r.home).map(reviewHtml).join('')}</div></div></section>`;
  return layout({ path: '/', title: 'Вентиляція та кондиціонери: продаж, проектування, монтаж | STROYKLIMAT', description: 'Кондиціонери, припливно-витяжні установки, вентилятори, повітроводи й димоходи. Проектування та монтаж під ключ, доставка по Україні. Розрахуйте повітря для свого приміщення онлайн.', body, assets, schema: [business, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'STROYKLIMAT', url: SITE }], script: assets.home });
}

const reviewHtml = (r) => `<figure><blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.name)}, ${esc(r.date)}${r.goods ? `<br>${esc(r.goods)}` : ''}</figcaption></figure>`;

export const PAGE = 24;
export function listing({ products, all, cat, sub, assets }) {
  const name = sub ? cat.subs[sub] : cat ? cat.name : 'Каталог';
  const path = `/catalog${cat ? `/${cat.id}` : ''}${sub ? `/${sub}` : ''}`;
  const count = (f) => all.filter(f).length;
  const trail = [['/catalog', 'Каталог'], ...(cat ? [[`/catalog/${cat.id}`, cat.name]] : []), ...(sub ? [[path, name]] : [])];
  const brands = Object.entries(products.reduce((m, p) => { if (p.brand) m[p.brand] = (m[p.brand] ?? 0) + 1; return m; }, {})).sort((x, y) => y[1] - x[1]);
  const service = cat?.id === 'poslugy';
  const full = sub && !service ? `${cat.name}: ${name.toLowerCase()}` : name;
  const priced = products.filter((p) => p.price).map((p) => p.price);
  const body = `${crumbs(trail)}<div class="wrap page-head"><h1>${esc(full)}</h1></div>
<div class="wrap shop"><aside class="side" id="filters">
  <nav class="tree" aria-label="Розділи каталогу"><h2>Розділи</h2><ul style="padding:0;border:0;margin:0">${CATEGORIES.map((c) => { const n = count((p) => p.cat === c.id); if (!n) return ''; const open = cat?.id === c.id; return `<li><a href="/catalog/${c.id}"${open && !sub ? ' aria-current="page"' : ''}>${c.name}<span class="num">${n}</span></a>${open ? `<ul>${Object.entries(c.subs).map(([s, t]) => { const m = count((p) => p.cat === c.id && p.sub === s); return m ? `<li><a href="/catalog/${c.id}/${s}"${sub === s ? ' aria-current="page"' : ''}>${t}<span class="num">${m}</span></a></li>` : ''; }).join('')}</ul>` : ''}</li>`; }).join('')}</ul></nav>
  <form class="side" data-filters>
    <div><h2>Ціна, ₴</h2><div class="pair"><label><span class="sr">Ціна від</span><input class="input num" name="min" inputmode="numeric" placeholder="${priced.length ? Math.min(...priced) : 0}"></label><label><span class="sr">Ціна до</span><input class="input num" name="max" inputmode="numeric" placeholder="${priced.length ? Math.max(...priced) : 0}"></label></div></div>
    ${service ? '' : '<label class="check"><input type="checkbox" name="stock" value="1">Тільки в наявності</label>'}
    ${brands.length > 1 ? `<div><h2>Бренд</h2><div class="checks">${brands.map(([b, n]) => `<label class="check"><input type="checkbox" name="brand" value="${esc(b)}">${esc(b)}<small class="num">${n}</small></label>`).join('')}</div></div>` : ''}
    <button class="btn btn-line" type="reset">Скинути фільтри</button>
  </form></aside>
<section aria-label="Товари"><div class="bar"><p data-found role="status">${goodsWord(products.length, service)}</p><button class="btn btn-line filters-toggle" type="button" aria-expanded="false" aria-controls="filters">Розділи та фільтри</button><label>Сортувати <select class="input" name="sort" data-sort><option value="">Спершу в наявності</option><option value="cheap">Від дешевих</option><option value="dear">Від дорогих</option><option value="name">За назвою</option></select></label></div>
<ul class="goods" data-goods>${products.slice(0, PAGE).map((p, i) => card(p, i > 3)).join('')}</ul>
<div class="more"><button class="btn btn-line" type="button" data-more${products.length > PAGE ? '' : ' hidden'}>Показати ще</button></div></section></div>`;
  return layout({ path, title: `${full}: ${service ? 'Київ та область' : 'купити в Києві, доставка по Україні'} | STROYKLIMAT`, description: `${full}: ${goodsWord(products.length, service)}${priced.length ? `, ціни від ${money(Math.min(...priced))}` : ''}. Підбір, доставка по Україні та монтаж від STROYKLIMAT.`, body, assets, schema: [crumbsLd(trail)], script: assets.catalogJs, attrs: ` data-cat="${cat?.id ?? ''}" data-sub="${sub ?? ''}"` });
}

function describe(lines) {
  // Long lines are prose; short ones are leftovers of a spec table, joined so they do not fill the page.
  const out = []; let run = [];
  const flush = () => { if (run.length) out.push(`<p class="spec">${run.map(esc).join('; ')}</p>`); run = []; };
  for (const l of lines) { if (l.length < 48 && !/[.:!?]$/.test(l)) run.push(l); else { flush(); out.push(`<p>${esc(l)}</p>`); } }
  flush();
  if (out.length <= 6) return out.join('');
  return `${out.slice(0, 5).join('')}<details><summary>Показати повний опис</summary>${out.slice(5).join('')}</details>`;
}

export function product({ p, similar, assets }) {
  const cat = CATEGORIES.find((c) => c.id === p.cat), path = `/product/${p.slug}`, service = p.cat === 'poslugy';
  const trail = [['/catalog', 'Каталог'], [`/catalog/${cat.id}`, cat.name], ...(p.sub ? [[`/catalog/${cat.id}/${p.sub}`, cat.subs[p.sub]]] : []), [path, p.title]];
  const lead = p.description.find((l) => l.length > 60) ?? '';
  const about = `${p.title}${p.price ? `, ${service ? 'від ' : ''}${money(p.price)}` : ''}. ${lead}`.slice(0, 158).replace(/\s+\S*$/, '');
  const goodsLd = { '@context': 'https://schema.org', '@type': service ? 'Service' : 'Product', name: p.title, image: p.photos.map((x) => photoUrl(x, 640)), description: (lead || p.title).slice(0, 500), ...(p.brand && !service ? { brand: { '@type': 'Brand', name: p.brand } } : {}), ...(p.price && !service ? { sku: p.id.split('_')[0], offers: { '@type': 'Offer', url: SITE + path, price: p.price, priceCurrency: 'UAH', availability: `https://schema.org/${p.inStock ? 'InStock' : 'BackOrder'}`, seller: { '@type': 'Organization', name: 'STROYKLIMAT' } } } : {}) };
  const body = `${crumbs(trail)}<article class="wrap item"><div><div class="shot"><img data-main src="${photoUrl(p.photos[0], 640)}" alt="${esc(p.title)}" width="640" height="512" fetchpriority="high"></div>${p.photos.length > 1 ? `<div class="thumbs">${p.photos.map((x, i) => `<button type="button" data-photo="${photoUrl(x, 640)}" aria-pressed="${i === 0}" aria-label="Фото ${i + 1}"><img src="${photoUrl(x, 200)}" alt="" width="72" height="72" loading="lazy"></button>`).join('')}</div>` : ''}</div>
<div><h1>${esc(p.title)}</h1>${stockHtml(p)}<div class="deal">${priceHtml(p)}${buyable(p) ? `<div class="deal-row"><div class="qty"><button type="button" data-step="-1" aria-label="Менше">−</button><input name="qty" type="number" min="1" max="9999" value="1" aria-label="Кількість"><button type="button" data-step="1" aria-label="Більше">+</button></div>${buyButton(p, true)}</div><button class="btn btn-line" type="button" data-ask="${esc(p.id)}" data-title="${esc(p.title)}">Замовити за телефоном</button>` : buyButton(p, true)}</div>
<dl class="facts">${p.brand ? `<div><dt>Бренд</dt><dd>${esc(p.brand)}</dd></div>` : ''}${service ? '<div><dt>Де працюємо</dt><dd>Київ та область, інші міста за домовленістю</dd></div>' : `<div><dt>Доставка</dt><dd>Нова Пошта або Meest за тарифами перевізника, самовивіз у Києві безкоштовно</dd></div><div><dt>Оплата</dt><dd>На картку, післяплата, рахунок для юридичних осіб</dd></div><div><dt>Гарантія</dt><dd>Офіційна гарантія виробника, <a href="/returns">повернення 14 днів</a></dd></div>`}<div><dt>Питання</dt><dd><a href="tel:${SHOP.phone}">${SHOP.phoneText}</a>, ${SHOP.hours}</dd></div></dl></div>
${p.description.length ? `<div class="about"><h2>Опис</h2>${describe(p.description)}</div>` : ''}</article>
${similar.length ? `<section class="section section-zinc"><div class="wrap"><div class="head"><h2>${service ? 'Інші послуги' : 'Схожі товари'}</h2><a href="/catalog/${cat.id}${p.sub ? `/${p.sub}` : ''}">${p.sub ? cat.subs[p.sub] : cat.name}</a></div><ul class="goods">${similar.map((x) => card(x)).join('')}</ul></div></section>` : ''}`;
  return layout({ path, title: `${p.title}${p.price && !service ? `: ціна ${money(p.price)}` : ''} | STROYKLIMAT`, description: about, body, assets, image: photoUrl(p.photos[0], 640), schema: [goodsLd, crumbsLd(trail)] });
}

export const textPage = ({ path, title, description, html, assets, schema }) => layout({ path, title: `${title} | STROYKLIMAT`, description, assets, schema, body: `${crumbs([[path, title]])}<div class="wrap page-head"><h1>${title}</h1></div><div class="wrap"><div class="prose">${html}</div></div>` });
export const contactsPage = ({ html, assets }) => layout({ path: '/contacts', title: 'Контакти | STROYKLIMAT', description: `STROYKLIMAT, Київ, ${SHOP.street}. Телефон ${SHOP.phoneText}, ${SHOP.hours}.`, assets, schema: [business], body: `${crumbs([['/contacts', 'Контакти']])}<div class="wrap page-head"><h1>Контакти</h1></div><div class="wrap cart"><div class="prose" style="padding:0">${html}</div><div class="panel" style="background:var(--zinc)">${leadForm('callback')}</div></div>` });
export const reviewsPage = ({ reviews, assets }) => layout({ path: '/testimonials', title: 'Відгуки покупців | STROYKLIMAT', description: 'Відгуки покупців STROYKLIMAT про кондиціонери, вентиляцію, доставку та монтаж.', assets, body: `${crumbs([['/testimonials', 'Відгуки']])}<div class="wrap page-head"><h1>Відгуки покупців</h1></div><div class="wrap"><div class="said reviews">${reviews.map(reviewHtml).join('')}</div></div>` });
export const appPage = ({ path, title, mount, assets, script }) => layout({ path, title: `${title} | STROYKLIMAT`, description: title, assets, noindex: true, script, body: `<div class="wrap page-head" style="padding-top:36px"><h1>${title}</h1></div><div class="wrap" data-mount="${mount}"><p>Завантажуємо…</p><noscript>Для цієї сторінки потрібен JavaScript. Замовити можна за телефоном ${SHOP.phoneText}.</noscript></div><div style="height:64px"></div>` });
export const notFound = ({ assets }) => layout({ path: '/404', title: 'Сторінку не знайдено | STROYKLIMAT', description: 'Сторінку не знайдено', noindex: true, assets, body: `<div class="wrap section"><div class="empty"><h1 style="font-size:52px">Такої сторінки немає</h1><p>Можливо, товар зняли з продажу або змінилася адреса. Скористайтеся пошуком угорі або відкрийте каталог.</p><a class="btn" href="/catalog">Відкрити каталог</a></div></div>` });
