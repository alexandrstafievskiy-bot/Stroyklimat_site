// Page templates. Plain functions that return HTML strings; no framework.
import { CATEGORIES, photoUrl, ROOM_STEPS, roomStep } from '../scripts/lib/catalog.mjs';
import { chimneyTables, rectTable, roundTable } from './tables.mjs';
import { calculate, ROOMS } from './static/calc.js';
import { building } from './building.mjs';

export const SITE = 'https://stroyklimat.com';
export const SHOP = {
  legal: 'ТОВ «БІС 7»', phone: '+380509735955', phoneText: '050 973-59-55', email: 'denis_bis@ukr.net',
  street: 'проспект Відрадний, 95Г, офіс 428', zip: '03068', hours: 'Пн–Пт 9:00–18:00, Сб 10:00–18:00',
};
const SHORT = { kondytsionery: 'Кондиціонери', ustanovky: 'Установки', ventylyatory: 'Вентилятори', povitrovody: 'Повітроводи', dymohody: 'Димоходи', 'shum-filtry': 'Шумоглушники', opalennya: 'Опалення', volohist: 'Осушення' };
const MENU = [['/catalog', 'Каталог'], ['/catalog/poslugy', 'Послуги'], ['/rozrahunok', 'Розрахунок повітря'], ['/delivery', 'Доставка і оплата'], ['/about', 'Про нас'], ['/contacts', 'Контакти']];
const INFO = [['/delivery', 'Доставка і оплата'], ['/returns', 'Повернення та гарантія'], ['/testimonials', 'Відгуки'], ['/about', 'Про нас'], ['/contacts', 'Контакти'], ['/privacy', 'Конфіденційність']];

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (n) => `${n.toLocaleString('uk-UA')} ₴`;
export const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };
const goodsWord = (n, service) => `${n.toLocaleString('uk-UA')} ${service ? plural(n, 'послуга', 'послуги', 'послуг') : plural(n, 'товар', 'товари', 'товарів')}`;
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S3.5 15 3.5 9A4.7 4.7 0 0 1 12 6.3 4.7 4.7 0 0 1 20.5 9C20.5 15 12 20 12 20z"/></svg>';

const LINE = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"';
const ICON = { heart: `<svg ${LINE}><path d="M12 20S3.5 15 3.5 9A4.7 4.7 0 0 1 12 6.3 4.7 4.7 0 0 1 20.5 9C20.5 15 12 20 12 20z"/></svg>`, look: `<svg ${LINE}><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L21 21"/></svg>`, cart: `<svg ${LINE}><path d="M3 4h2.5l2 11h10.5l2-8H6.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/></svg>` };
export const priceHtml = (p) => (p.price ? `<span class="price num">${p.cat === 'poslugy' ? 'від ' : ''}${money(p.price)}${p.unit ? `<small>/${esc(p.unit)}</small>` : ''}</span>` : `<span class="price ask">${p.cat === 'poslugy' ? 'Ціна за розрахунком' : 'Ціна за запитом'}</span>`);
const stateHtml = (p) => `<p class="state">${p.cat === 'poslugy' ? '<span>Послуга</span>' : `<b${p.inStock ? '' : ' class="wait"'}>${p.inStock ? 'В наявності' : 'Під замовлення'}</b>`}<span class="num">Код ${p.code}</span></p>`;
export const specLine = (p) => [p.room && `на кімнату ${p.room} м²`, p.inverter && 'інвертор'].filter(Boolean).join(', ');
const buyable = (p) => p.price > 0 && p.cat !== 'poslugy';
const buyButton = (p) => (buyable(p)
  ? `<button class="btn" type="button" data-add="${esc(p.id)}">В кошик</button>`
  : `<button class="btn" type="button" data-ask="${esc(p.id)}" data-title="${esc(p.title)}">${p.cat === 'poslugy' ? 'Замовити' : 'Запитати'}</button>`);

export const card = (p, lazy = true) => `<li class="good"><button class="heart" type="button" data-fav="${esc(p.id)}" aria-pressed="false" aria-label="Додати в обране: ${esc(p.title)}">${HEART}</button><div class="pic"><img src="${photoUrl(p.photos[0], 300)}" alt="" width="300" height="300"${lazy ? ' loading="lazy"' : ''}></div>${stateHtml(p)}<h3><a href="/product/${p.slug}">${esc(p.title)}</a></h3>${specLine(p) ? `<p class="spec">${specLine(p)}</p>` : ''}<div class="buy">${priceHtml(p)}${buyButton(p)}</div></li>`;

export function layout({ path, title, description, body, assets, image, schema = [], noindex, script, attrs = '' }) {
  const under = (href) => path === href || path.startsWith(`${href}/`);
  const here = (href) => (under(href) && !(href === '/catalog' && under('/catalog/poslugy')) ? ' aria-current="page"' : '');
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
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Arsenal:wght@700&family=Fira+Sans+Condensed:wght@400;700&family=Fira+Sans:wght@400;500;700&family=STIX+Two+Text:wght@400;500;600&display=swap">
<link rel="stylesheet" href="${assets.css}">
<script type="module" src="${assets.app}"></script>
${script ? `<script type="module" src="${script}"></script>` : ''}
${schema.map(ld).join('\n')}
</head>
<body${attrs}>
<a class="skip" href="#main">До змісту</a>
<header class="top"><div class="wrap top-row">
  <a class="logo" href="/"><img src="${assets.logo}" alt="" width="38" height="38">STROYKLIMAT</a>
  <nav class="menu" aria-label="Головне меню"><ul>${MENU.map(([h, n]) => `<li><a href="${h}"${here(h)}>${n}</a></li>`).join('')}<li class="phone-only"><a href="/favorites">Обране</a></li></ul></nav>
  <a class="call num" href="tel:${SHOP.phone}">${SHOP.phoneText}</a>
  <div class="tools"><a class="look" href="/catalog" data-look>${ICON.look}<span class="sr">Пошук</span></a><a class="liked" href="/favorites">${ICON.heart}<span class="sr">Обране</span><i data-count="fav" hidden></i></a><a href="/cart">${ICON.cart}<span>Кошик</span><i data-count="cart" hidden></i></a></div>
</div><div class="sub"><div class="wrap sub-row">
  <ul class="cats">${Object.entries(SHORT).map(([id, n]) => `<li><a href="/catalog/${id}"${here(`/catalog/${id}`)}>${n}</a></li>`).join('')}</ul>
  <div class="find"><form action="/catalog" role="search"><label class="sr" for="q">Пошук товарів</label><input class="input" id="q" name="q" type="search" placeholder="Назва, модель або код товару" autocomplete="off" maxlength="80"><button>Знайти</button></form><div class="suggest" hidden></div></div>
</div></div></header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap">
  <div><a class="tel num" href="tel:${SHOP.phone}">${SHOP.phoneText}</a><p>${SHOP.hours}</p><p><a href="mailto:${SHOP.email}">${SHOP.email}</a></p><p>${SHOP.legal}, ЄДРПОУ 35730555<br>Київ, ${SHOP.street}</p></div>
  <ul>${CATEGORIES.slice(0, 5).map((c) => `<li><a href="/catalog/${c.id}">${c.name}</a></li>`).join('')}</ul>
  <ul>${CATEGORIES.slice(5, 10).map((c) => `<li><a href="/catalog/${c.id}">${c.name}</a></li>`).join('')}<li><a href="/rozrahunok">Розрахунок повітря</a></li></ul>
  <ul>${INFO.map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul>
  <p class="legal">© ${new Date().getFullYear()} STROYKLIMAT</p>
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
  ${comment ? '<label class="field"><span>Що потрібно</span><textarea class="input" name="comment" maxlength="1000" placeholder="Витяжка для кухні 40 м², піцерія, Позняки"></textarea></label>' : ''}
  <label class="trap" aria-hidden="true">Сайт<input name="website" tabindex="-1" autocomplete="off"></label>
  <button class="btn btn-wide">${button}</button>
  <p class="hint">Надсилаючи форму, ви погоджуєтесь з <a href="/privacy">політикою конфіденційності</a>.</p>
  <div role="status" data-status></div>
</form>`;

const roomPicks = Object.entries(ROOMS).map(([id, r]) => `<label><input type="radio" name="room" value="${id}"${id === 'cafe' ? ' checked' : ''}><span class="chip">${r.name}</span></label>`).join('');
const sliders = '<div class="slides"><label><span class="slide-head">Площа <output data-out="area"></output></span><input type="range" name="area" min="10" max="400" step="5" value="80"></label><label><span class="slide-head">Висота стелі <output data-out="height"></output></span><input type="range" name="height" min="2.4" max="6" step="0.1" value="3"></label></div>';

const said = (r) => `<figure><blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.name)}, ${esc(r.date)}${r.goods ? `. ${esc(r.goods)}` : ''}</figcaption></figure>`;

/** The home page: the building in section is the menu, then air norms, stages of work, goods. */
export function home({ products, assets, reviews }) {
  const service = (code) => { const p = products.find((x) => String(x.code) === String(code)); if (!p) throw new Error(`Home page: no service ${code}`); return p; };
  const from = (p) => (p.price ? `від ${money(p.price)}` : 'за розрахунком');
  const zone = (name, code) => { const p = service(code); return { name, href: `/product/${p.slug}`, price: from(p) }; };
  const zones = { office: zone('Офіс', 2542763897), clinic: zone('Клініка', 2542763901), gym: zone('Фітнес-клуб', 2542763903), kitchen: zone('Кухня', 2542763932), cafe: zone('Ресторан', 2542763880), parking: zone('Паркінг', 2542763899), pool: zone('Басейн', 2542763907), hall: zone('Цех', 2542763898) };
  const steps = [['Проект', 'Рахуємо повітря, підбираємо переріз повітроводів і готуємо креслення.', 'Проект вентиляції промислової кухні', 2844114291], ['Обладнання', 'Постачаємо установки, вентилятори, кондиціонери й повітроводи з власного каталогу.', 'Підбір установки з рекуперацією', 2542763905], ['Монтаж', 'Працюють власні монтажні бригади, у Києві та області.', 'Монтаж припливно-витяжної установки', 2542763893], ['Запуск', 'Налаштовуємо витрату повітря й автоматику.', 'Пусконалагодження', 2542763934], ['Сервіс', 'Міняємо фільтри, обслуговуємо установки й вентилятори.', 'Сервіс установки', 2542763896]];
  const goods = CATEGORIES.filter((c) => c.id !== 'poslugy' && c.id !== 'inshe').map((c) => ({ c, list: products.filter((p) => p.cat === c.id) })).filter((x) => x.list.length);
  const face = { kondytsionery: 'cassette', volohist: 'clean', opalennya: 'curtain', ventylyatory: 'duct', dymohody: 'tee', 'shum-filtry': 'filter', avtomatyka: 'drive' };
  const shot = ({ c, list }) => photoUrl((list.find((p) => p.sub === face[c.id] && p.price) ?? list[0]).photos[0], 300);
  const total = products.filter((p) => p.cat !== 'poslugy').length;
  const body = `<section class="cut"><div class="wrap"><h1>Проектуємо й&nbsp;монтуємо вентиляцію будівель</h1><p>З 2008 року, понад 500 об’єктів. Натисніть на приміщення, щоб побачити рішення й ціну.</p></div>
<div class="draw">${building(zones, 'wide')}${building(zones, 'tall')}</div>
<p class="wrap key"><span class="in">Свіже повітря</span><span class="ex">Витяжка</span></p></section>

<section class="wrap norms"><div><h2>Скільки повітря потрібно</h2><p>Орієнтир для приміщення 100 м² зі стелею 3 м. Точні значення дає проект.</p><p><a class="btn" href="/rozrahunok">Порахувати своє</a></p></div>
<table><thead><tr><th scope="col">Приміщення</th><th scope="col">Обмінів на годину</th><th scope="col">Повітря, м³/год</th><th scope="col">Повітровід</th></tr></thead><tbody>${Object.entries(ROOMS).map(([id, r]) => { const c = calculate(id, 100, 3); return `<tr><th scope="row">${r.name}</th><td class="num">${r.rate}</td><td class="num">${c.air.toLocaleString('uk-UA')}</td><td class="num">ø${c.duct}</td></tr>`; }).join('')}</tbody></table></section>

<section class="wrap path"><h2>Від проекту до сервісу</h2><ol>${steps.map(([t, d, n, c]) => { const p = service(c); return `<li><h3>${t}</h3><p>${d}</p><p class="ex-pr"><a href="/product/${p.slug}">${n}</a> <span class="num">${from(p)}</span></p></li>`; }).join('')}</ol></section>

<section class="views"><figure><img src="https://images.prom.ua/6554121233_montazh-povitrovodiv-kiyiv.jpg" alt="Венткамера з круглими повітроводами" width="1280" height="626" loading="lazy"></figure><figure><img src="https://images.prom.ua/2368909628_2368909628.jpg" alt="Зовнішні блоки мультизональної системи на даху" width="1931" height="806" loading="lazy"></figure></section>

<section class="wrap stock"><div class="block-head"><h2>Каталог обладнання</h2><a href="/catalog">Усі ${goodsWord(total)}</a></div><ul>${goods.map((x) => `<li><span class="im"><img src="${shot(x)}" alt="" width="104" height="104" loading="lazy"></span><div><h3><a href="/catalog/${x.c.id}">${x.c.name}</a></h3><p>${Object.entries(x.c.subs).filter(([k]) => x.list.some((p) => p.sub === k)).slice(0, 4).map(([k, n]) => `<a href="/catalog/${x.c.id}/${k}">${n}</a>`).join(', ')}</p></div></li>`).join('')}</ul></section>

<section class="wrap quote"><h2 class="sr">Відгук</h2>${said(reviews.find((r) => r.home && /роект/.test(r.goods)) ?? reviews[0])}<p><a href="/testimonials">Більше відгуків</a></p></section>

<section class="reach"><div class="wrap"><div><h2>Надішліть план приміщення</h2><p>Пошта для планів і креслень <a href="mailto:${SHOP.email}">${SHOP.email}</a>. Або залиште телефон, і ми передзвонимо.</p><p><a class="tel num" href="tel:${SHOP.phone}">${SHOP.phoneText}</a><br>Денис, ${SHOP.hours}</p></div><div>${leadForm('callback')}</div></div></section>`;
  return layout({ path: '/', title: 'Вентиляція та кондиціонери в Києві: проект, обладнання, монтаж | STROYKLIMAT', description: 'Проектуємо й монтуємо вентиляцію офісів, ресторанів, паркінгів і цехів. Повітроводи, установки, кондиціонери та вентилятори з цінами, доставка по Україні.', body, assets, schema: [business, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'STROYKLIMAT', url: SITE }], attrs: ' class="home"' });
}

export const airPage = ({ assets }) => layout({ path: '/rozrahunok', title: 'Розрахунок повітря для приміщення онлайн | STROYKLIMAT', description: 'Скільки повітря потрібно кафе, офісу, кухні чи складу, який діаметр повітроводу й скільки холоду. Безкоштовний розрахунок за площею та висотою стелі.', assets, script: assets.home, schema: [crumbsLd([['/rozrahunok', 'Розрахунок повітря']])], body: `${crumbs([['/rozrahunok', 'Розрахунок повітря']])}<div class="wrap page-head"><h1>Скільки повітря потрібно приміщенню</h1></div>
<div class="wrap air" data-hero><form class="calc"><fieldset class="pick"><legend>Приміщення</legend>${roomPicks}</fieldset>
${sliders}
<dl class="facts"><div><dt>Повітря</dt><dd><b class="num"><span data-out="air"></span> м³/год</b> на приплив і стільки ж на витяжку</dd></div><div><dt>Магістраль</dt><dd><b class="num"><span data-out="duct"></span> мм</b>, <a data-duct href="/catalog/povitrovody/round">ціни на труби</a></dd></div><div><dt>Охолодження</dt><dd><b class="num"><span data-out="cold"></span> кВт</b></dd></div></dl>
<p class="hint" data-out="rule"></p><button class="btn" type="button" data-calc>Надіслати розрахунок інженеру</button></form><div class="plan"></div></div>` });

const reviewHtml = (r, products = []) => { const p = r.match && products.find((x) => x.title.includes(r.match)); return `<figure>${p ? `<span class="im"><img src="${photoUrl(p.photos[0], 200)}" alt="" width="84" height="84" loading="lazy"></span>` : ''}<div><blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.name)}, ${esc(r.date)}${r.goods ? `<br>${p ? `<a href="/product/${p.slug}">${esc(r.goods)}</a>` : esc(r.goods)}` : ''}</figcaption></div></figure>`; };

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
  const cooling = cat?.id === 'kondytsionery' && (!sub || sub === 'split');
  const table = cat?.id === 'povitrovody' && (!sub || ['round', 'bend', 'damper'].includes(sub)) ? `<h2>Ціни за діаметром</h2>${roundTable(all)}` : cat?.id === 'povitrovody' && sub === 'rect' ? `<h2>Ціни за перерізом</h2>${rectTable(all)}` : cat?.id === 'dymohody' ? chimneyTables(all) : '';
  const body = `${crumbs(trail)}<div class="wrap page-head"><h1>${esc(full)}</h1><p class="soft num">${goodsWord(products.length, service)}</p></div>
<div class="wrap shop"><aside class="side" id="filters">
  <nav class="tree" aria-label="Розділи каталогу"><h2>Розділи</h2><ul>${CATEGORIES.map((c) => { const n = count((p) => p.cat === c.id); if (!n) return ''; const open = cat?.id === c.id; return `<li><a href="/catalog/${c.id}"${open && !sub ? ' aria-current="page"' : ''}>${c.name}<span class="num">${n}</span></a>${open ? `<ul>${Object.entries(c.subs).map(([s, t]) => { const m = count((p) => p.cat === c.id && p.sub === s); return m ? `<li><a href="/catalog/${c.id}/${s}"${sub === s ? ' aria-current="page"' : ''}>${t}<span class="num">${m}</span></a></li>` : ''; }).join('')}</ul>` : ''}</li>`; }).join('')}</ul></nav>
  <form class="filters" data-filters>
    <div><h2>Ціна, ₴</h2><div class="pair"><label><span class="sr">Ціна від</span><input class="input num" name="min" inputmode="numeric" placeholder="${priced.length ? Math.min(...priced) : 0}"></label><label><span class="sr">Ціна до</span><input class="input num" name="max" inputmode="numeric" placeholder="${priced.length ? Math.max(...priced) : 0}"></label></div></div>
    ${service ? '' : '<label class="check"><input type="checkbox" name="stock" value="1">Тільки в наявності</label>'}
    ${cooling ? `<div><h2>Кімната</h2><div class="checks">${ROOM_STEPS.map((r) => `<label class="check"><input type="checkbox" name="room" value="${r}">${{ 20: 'до 22', 25: '25', 35: '35–45', 50: '50–65', 70: 'від 70' }[r]} м²<small class="num">${products.filter((p) => roomStep(p.room) === r).length}</small></label>`).join('')}</div></div>` : ''}
    ${brands.length > 1 ? `<div><h2>Бренд</h2><div class="checks">${brands.map(([b, n]) => `<label class="check"><input type="checkbox" name="brand" value="${esc(b)}">${esc(b)}<small class="num">${n}</small></label>`).join('')}</div></div>` : ''}
    <button class="btn btn-line" type="reset">Скинути фільтри</button>
  </form></aside>
<section aria-label="Товари">${table ? `<div class="table-first">${table}</div>` : ''}<div class="bar"><p data-found role="status">${goodsWord(products.length, service)}</p><button class="btn btn-line filters-toggle" type="button" aria-expanded="false" aria-controls="filters">Розділи та фільтри</button><label>Сортувати <select class="input" name="sort" data-sort><option value="">спершу в наявності</option><option value="cheap">від дешевих</option><option value="dear">від дорогих</option><option value="name">за назвою</option></select></label></div>
<ul class="goods" data-goods>${products.slice(0, PAGE).map((p, i) => card(p, i > 3)).join('')}</ul>
<div class="more"><button class="btn btn-line" type="button" data-more${products.length > PAGE ? '' : ' hidden'}>Показати ще</button></div></section></div>`;
  return layout({ path, title: `${full}: ${service ? 'Київ та область' : 'купити в Києві, доставка по Україні'} | STROYKLIMAT`, description: `${full}: ${goodsWord(products.length, service)}${priced.length ? `, ціни від ${money(Math.min(...priced))}` : ''}. Підбір, доставка по Україні та монтаж від STROYKLIMAT.`, body, assets, schema: [crumbsLd(trail)], script: assets.catalogJs, attrs: ` data-cat="${cat?.id ?? ''}" data-sub="${sub ?? ''}"` });
}

/** "НАЙВИЩА ЕНЕРГОЕФЕКТИВНІСТЬ" → "Найвища енергоефективність"; model codes and usual abbreviations stay. */
const KEEP = new Set(['ЄС', 'ЕС', 'ККД', 'ДУ', 'ПВХ', 'США', 'ТЕН', 'ВУТ', 'ВУЕ', 'МПА']);
const shouted = (t) => !/[а-яіїєґыэъё]/.test(t) && /[А-ЯІЇЄҐЫЭ]{4,}/.test(t);
const calm = (t) => { if (!shouted(t)) return t; const low = t.replace(/[А-ЯІЇЄҐЫЭЪЁ’']+/g, (w) => (KEEP.has(w) ? w : w.toLowerCase())); return low.charAt(0).toUpperCase() + low.slice(1); };
const isTitle = (t) => /^опис:?$/i.test(t.trim());

/** A run of short lines, a good part of them numbers: a maker's table that lost its rows and columns in the export. */
const lostTable = (run) => run.length >= 8 && run.filter((l) => /^[\d(±≤<~-][\d\s.,/()~×xх*±°%-]*$|\d.*\d/i.test(l)).length / run.length > 0.3;
function describe(lines, code) {
  const out = []; let run = [], lost = false;
  const flush = () => {
    if (lostTable(run)) lost = true; else if (run.length > 2) out.push(`<ul>${run.map((l) => `<li>${esc(l.replace(/^[•·-]\s*/, ''))}</li>`).join('')}</ul>`); else out.push(...run.map((l) => `<p>${esc(l)}</p>`));
    run = [];
  };
  for (const l of lines) { if (isTitle(l)) continue; if (shouted(l) && l.length < 90 && !/\d{2}/.test(l.replace(/°.*/, ''))) { flush(); out.push(`<h3>${esc(calm(l))}</h3>`); } else if (l.length < 60 && !/[.:!?]$/.test(l)) run.push(l); else { flush(); out.push(`<p>${esc(l)}</p>`); } }
  flush();
  const note = lost ? `<p class="note">Точні характеристики цієї моделі уточніть за телефоном: <a href="tel:${SHOP.phone}">${SHOP.phoneText}</a>, код ${code}.</p>` : '';
  return out.length <= 6 ? note + out.join('') : `${note}${out.slice(0, 5).join('')}<details><summary>Показати повний опис</summary>${out.slice(5).join('')}</details>`;
}

/** Description with its real structure; the product's own column or line in the series table is marked. */
function describeBlocks(list, own) {
  list = list.filter((b) => !isTitle(b.h ?? b.p ?? ''));
  const parts = list.map((b) => (b.h || (b.p && b.p.length < 90 && shouted(b.p)) ? `<h3>${esc(calm(b.h ?? b.p))}</h3>` : b.p ? `<p>${esc(b.p)}</p>` : b.l ? `<ul>${b.l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
    : `<div class="sheet" tabindex="0" role="region" aria-label="Таблиця характеристик серії"><table>${b.t.map((row) => `<tr>${row.map((c) => { const tag = c[3] ? 'th' : 'td'; return `<${tag}${c[1] > 1 ? ` colspan="${c[1]}"` : ''}${c[2] > 1 ? ` rowspan="${c[2]}"` : ''}${own.has(c) ? ' class="own"' : ''}>${esc(c[0])}</${tag}>`; }).join('')}</tr>`).join('')}</table></div>`));
  const size = (b) => (b.p ?? b.h ?? '').length + (b.l ?? []).join('').length + (b.t ? 400 : 0);
  let n = 0, total = 0; while (n < list.length && total < 1100) total += size(list[n++]);
  return list.length - n < 3 ? parts.join('') : `${parts.slice(0, n).join('')}<details><summary>Показати повний опис</summary>${parts.slice(n).join('')}</details>`;
}

const STEEL = { inox: 'нержавійка всередині та зовні', zinc: 'нержавійка всередині, оцинковка зовні' };
const lower = (s) => s.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim();
/** Everything known about this exact product: the shop's own fields, then its line in the maker's table. */
function specRows(p, own) {
  const base = titleRows(p), names = new Set(base.map(([k]) => lower(k)));
  const attrs = p.attrs.filter(([k, v]) => !/^(стан|виробник|вибір надаваних послуг|термін виконання)$/i.test(k) && v && !names.has(lower(k)));
  return [...base, ...attrs, ...own.flatMap((o) => o.rows)];
}
function titleRows(p) {
  const z = p.size ?? {}, mm = (v) => `${v} мм`;
  return [['Бренд', p.brand], ['Кімната', p.room && `близько ${p.room} м², з розрахунку 1 кВт на 10 м²`], ['Компресор', p.inverter && 'інверторний'], ['Діаметр', z.d && (z.outer ? `${mm(z.d)} всередині, ${mm(z.outer)} зовні` : mm(z.d))], ['Переріз', z.a && `${z.a} × ${z.b} мм`], ['Довжина', z.length && `${String(z.length).replace('.', ',')} м`], ['Кут', z.angle && `${z.angle}°`], ['Товщина сталі', z.thick && mm(String(z.thick).replace('.', ','))], ['Матеріал', z.steel ? STEEL[z.steel] : z.table === 'round' && /^pipe/.test(z.part) ? 'оцинкована сталь, спірально-навивна' : z.table === 'rect' ? 'оцинкована сталь' : null]].filter(([, v]) => v);
}

export function product({ p, similar, sizes, fits = [], assets }) {
  const tables = p.own, ownCells = new Set(tables.flatMap((o) => [...o.own]));
  const same = fits.length > 1, near = same ? fits : similar;
  const cat = CATEGORIES.find((c) => c.id === p.cat), path = `/product/${p.slug}`, service = p.cat === 'poslugy';
  const trail = [['/catalog', 'Каталог'], [`/catalog/${cat.id}`, cat.name], ...(p.sub ? [[`/catalog/${cat.id}/${p.sub}`, cat.subs[p.sub]]] : []), [path, p.title]];
  const lead = p.description.find((l) => l.length > 60) ?? '';
  const about = `${p.title}${p.price ? `, ${service ? 'від ' : ''}${money(p.price)}` : ''}. ${lead}`.slice(0, 158).replace(/\s+\S*$/, '');
  const goodsLd = { '@context': 'https://schema.org', '@type': service ? 'Service' : 'Product', name: p.title, image: p.photos.map((x) => photoUrl(x, 640)), description: (lead || p.title).slice(0, 500), ...(p.brand && !service ? { brand: { '@type': 'Brand', name: p.brand } } : {}), ...(p.price && !service ? { sku: p.code, offers: { '@type': 'Offer', url: SITE + path, price: p.price, priceCurrency: 'UAH', availability: `https://schema.org/${p.inStock ? 'InStock' : 'BackOrder'}`, seller: { '@type': 'Organization', name: 'STROYKLIMAT' } } } : {}) };
  const body = `${crumbs(trail)}<article class="wrap item"><div><div class="shot"><img data-main src="${photoUrl(p.photos[0], 640)}" alt="${esc(p.title)}" width="640" height="512" fetchpriority="high"></div>${p.photos.length > 1 ? `<div class="thumbs">${p.photos.map((x, i) => `<button type="button" data-photo="${photoUrl(x, 640)}" aria-pressed="${i === 0}" aria-label="Фото ${i + 1}"><img src="${photoUrl(x, 200)}" alt="" width="72" height="72" loading="lazy"></button>`).join('')}</div>` : ''}</div>
<div><h1>${esc(p.title)}</h1>${stateHtml(p)}<div class="deal">${priceHtml(p)}<div class="deal-row">${buyable(p) ? `<div class="qty"><button type="button" data-step="-1" aria-label="Менше">−</button><input name="qty" type="number" min="1" max="9999" value="1" aria-label="Кількість"><button type="button" data-step="1" aria-label="Більше">+</button></div>${buyButton(p)}<button class="btn btn-line" type="button" data-ask="${esc(p.id)}" data-title="${esc(p.title)}">Замовити дзвінком</button>` : buyButton(p)}</div></div>
${sizes?.length > 1 ? `<div class="others"><p>${p.size.table === 'rect' ? 'Інший переріз, мм' : 'Інший діаметр, мм'}</p><div class="steps-row num">${sizes.map((x) => `<a class="chip" href="/product/${x.slug}"${x === p ? ' aria-current="page"' : ''}>${x.size.a ? `${x.size.a}×${x.size.b}` : x.size.d}${x.size.d && x.size.thick && sizes.filter((y) => y.size.d === x.size.d).length > 1 ? `<small> ${String(x.size.thick).replace('.', ',')} мм</small>` : ''}</a>`).join('')}</div></div>` : ''}
<dl class="facts">${specRows(p, []).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}${service ? '<div><dt>Де працюємо</dt><dd>Київ та область, інші міста за домовленістю</dd></div>' : `<div><dt>Доставка</dt><dd>Нова Пошта або Meest за тарифом перевізника. Самовивіз у Києві безкоштовно</dd></div>${p.cat === 'kondytsionery' ? '<div><dt>Монтаж</dt><dd>Позначте в кошику «Потрібен монтаж», і ми порахуємо його разом із товаром</dd></div>' : ''}<div><dt>Гарантія</dt><dd>Офіційна від виробника. <a href="/returns">Повернення 14 днів</a></dd></div>`}<div><dt>Запитати</dt><dd><a href="tel:${SHOP.phone}">${SHOP.phoneText}</a>, назвіть код ${p.code}</dd></div></dl></div>
${tables.length ? `<div class="about"><h2>Технічні характеристики</h2><dl class="facts wide">${tables.flatMap((o) => o.rows).map(([k, v]) => (v === undefined ? `<div class="sec"><dt>${esc(k)}</dt><dd></dd></div>` : `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)).join('')}</dl></div>` : ''}${p.blocks?.length || p.description.length ? `<div class="about"><h2>Опис</h2>${p.blocks?.length ? describeBlocks(p.blocks, ownCells) : describe(p.description, p.code)}</div>` : ''}</article>
${near.length ? `<section class="wrap near"><div class="block-head"><h2>${service ? 'Інші послуги' : same ? (p.size.d ? `Ще на діаметр ${p.size.outer ? `${p.size.d}/${p.size.outer}` : p.size.d} мм` : `Ще на переріз ${p.size.a} × ${p.size.b} мм`) : 'Близькі за ціною'}</h2><a href="/catalog/${cat.id}${p.sub ? `/${p.sub}` : ''}">${p.sub ? cat.subs[p.sub] : cat.name}</a></div><ul class="goods">${near.map((x) => card(x)).join('')}</ul></section>` : ''}`;
  return layout({ path, title: `${p.title}${p.price && !service ? `: ціна ${money(p.price)}` : ''} | STROYKLIMAT`, description: about, body, assets, image: photoUrl(p.photos[0], 640), schema: [goodsLd, crumbsLd(trail)] });
}

export const textPage = ({ path, title, description, html, assets, schema }) => layout({ path, title: `${title} | STROYKLIMAT`, description, assets, schema, body: `${crumbs([[path, title]])}<div class="wrap page-head"><h1>${title}</h1></div><div class="wrap"><div class="prose">${html}</div></div>` });
export const contactsPage = ({ html, assets }) => layout({ path: '/contacts', title: 'Контакти | STROYKLIMAT', description: `STROYKLIMAT, Київ, ${SHOP.street}. Телефон ${SHOP.phoneText}, ${SHOP.hours}.`, assets, schema: [business], body: `${crumbs([['/contacts', 'Контакти']])}<div class="wrap page-head"><h1>Контакти</h1></div><div class="wrap cart"><div class="prose" style="padding:0">${html}</div><div class="panel">${leadForm('callback')}</div></div>` });
export const reviewsPage = ({ reviews, products, assets }) => layout({ path: '/testimonials', title: 'Відгуки покупців | STROYKLIMAT', description: 'Відгуки покупців STROYKLIMAT про кондиціонери, вентиляцію, доставку та монтаж.', assets, body: `${crumbs([['/testimonials', 'Відгуки']])}<div class="wrap page-head"><h1>Відгуки покупців</h1><p>Відгуки залишили на сторінці нашого магазину на Prom.ua, російськомовні ми переклали українською. <a href="https://stroyklimat.net/ua/testimonials" rel="noopener">Усі відгуки в оригіналі</a></p></div><div class="wrap"><div class="said" style="padding-bottom:64px">${reviews.map((r) => reviewHtml(r, products)).join('')}</div></div>` });
export const appPage = ({ path, title, mount, assets, script }) => layout({ path, title: `${title} | STROYKLIMAT`, description: title, assets, noindex: true, script, body: `<div class="wrap page-head" style="padding-top:22px"><h1>${title}</h1></div><div class="wrap" data-mount="${mount}"><p>Завантажуємо…</p><noscript>Для цієї сторінки потрібен JavaScript. Замовити можна за телефоном ${SHOP.phoneText}.</noscript></div><div style="height:64px"></div>` });
export const notFound = ({ assets }) => layout({ path: '/404', title: 'Сторінку не знайдено | STROYKLIMAT', description: 'Сторінку не знайдено', noindex: true, assets, body: `<div class="wrap" style="padding-block:48px"><div class="empty"><h1>Такої сторінки немає</h1><p>Можливо, товар зняли з продажу або змінилася адреса. Скористайтеся пошуком угорі або відкрийте каталог.</p><a class="btn" href="/catalog">Відкрити каталог</a></div></div>` });
