// Three draft home pages to choose from. They live only on the design branch and are not indexed.
import { CATEGORIES, photoUrl, ROOM_STEPS, roomStep } from '../../scripts/lib/catalog.mjs';
import { esc, ICON, leadForm, money, plural, SHOP } from '../templates.mjs';
import { calculate, ROOMS } from '../static/calc.js';
import { building } from './building.mjs';

const prom = (name) => `https://images.prom.ua/${name}`;
const sized = (name, s) => prom(name.replace('_', `_w${s}_h${s}_`));
const NAMES = ['Об’єкти', 'Каталог', 'Бюро'];
const FONTS = [
  'family=Arsenal:wght@400;700&family=Fira+Sans:wght@400;500;700',
  'family=Golos+Text:wght@400;500;600;700',
  'family=STIX+Two+Text:wght@400;500;600&family=Fira+Sans:wght@400;500;700',
];
const find = (ph) => `<div class="find"><form action="/catalog" role="search"><label class="sr" for="q">Пошук товарів</label><input class="input" id="q" name="q" type="search" placeholder="${ph}" autocomplete="off" maxlength="80"><button>Знайти</button></form><div class="suggest" hidden></div></div>`;
const cartLink = `<a class="v-cart" href="/cart">${ICON.cart}<span>Кошик</span><i data-count="cart" hidden></i></a>`;
const call = `<a class="v-call num" href="tel:${SHOP.phone}">${SHOP.phoneText}</a>`;
const MENU = [['/catalog', 'Каталог'], ['/catalog/poslugy', 'Послуги'], ['/rozrahunok', 'Розрахунок повітря'], ['/delivery', 'Доставка і оплата'], ['/about', 'Про нас'], ['/contacts', 'Контакти']];
const menu = (from = 0) => `<ul class="v-menu">${MENU.slice(from).map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul>`;
const MARK = '<svg class="v-mark" viewBox="-121 -121 242 242" aria-hidden="true"><circle r="112.5" fill="none" stroke="currentColor" stroke-width="17"/><path d="M-42 -50.5L20 -75L76 -17L50.5 42ZM42 50.5L-20 75L-76 17L-50.5 -42Z" fill="currentColor"/></svg>';
const logo = `<a class="v-logo" href="/">${MARK}STROYKLIMAT</a>`;

function shell({ n, header, body, assets, css, title }) {
  return `<!doctype html>
<html lang="uk" data-catalog="${assets.catalog}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="Чернетка головної сторінки, варіант ${n}"><meta name="robots" content="noindex"><meta name="theme-color" content="#11495a">
<link rel="icon" type="image/svg+xml" href="${assets.logo}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${FONTS[n - 1].replaceAll('&', '&amp;')}&amp;display=swap">
<link rel="stylesheet" href="${assets.css}"><link rel="stylesheet" href="${css}">
<script type="module" src="${assets.app}"></script>
</head>
<body class="v v${n}">
<a class="skip" href="#main">До змісту</a>
<nav class="v-switch" aria-label="Варианты дизайна"><b>Вариант</b>${NAMES.map((t, i) => `<a href="/v${i + 1}"${i + 1 === n ? ' aria-current="page"' : ''}>${i + 1}. ${t}</a>`).join('')}</nav>
${header}
<main id="main">
${body}
</main>
<footer class="v-foot"><div class="wrap">
  <div>${logo}<p>${SHOP.legal}, ЄДРПОУ 35730555<br>Київ, ${SHOP.street}<br>${SHOP.hours}</p></div>
  <ul>${CATEGORIES.slice(0, 5).map((c) => `<li><a href="/catalog/${c.id}">${c.name}</a></li>`).join('')}</ul>
  <ul>${CATEGORIES.slice(5, 10).map((c) => `<li><a href="/catalog/${c.id}">${c.name}</a></li>`).join('')}</ul>
  <ul>${[['/delivery', 'Доставка і оплата'], ['/returns', 'Повернення та гарантія'], ['/testimonials', 'Відгуки'], ['/about', 'Про нас'], ['/privacy', 'Конфіденційність']].map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul>
</div></footer>
</body>
</html>`;
}

const service = (products, code) => { const p = products.find((x) => x.code === String(code) || x.code === code); if (!p) throw new Error(`No service ${code}`); return p; };
const from = (p) => `від ${money(p.price)}`;
const said = (r) => `<figure><blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.name)}, ${esc(r.date)}${r.goods ? `. ${esc(r.goods)}` : ''}</figcaption></figure>`;
const goodsCount = (products) => products.filter((p) => p.cat !== 'poslugy').length;

/* ---------- 1. Objects: photographs first, the way a contractor shows the work ---------- */
export function v1({ products, assets, reviews, css }) {
  const s = (c) => service(products, c);
  const objects = [
    ['Паркінг', 2542763899, '6554121732_ventilyatsiya-parkingiv-avtostoyanok.jpg', 900],
    ['Ресторан', 2542763880, '6961939250_montazh-ventilyatsii-promislovoyi.jpg', 900],
    ['Виробничий цех', 2542763898, '6554121233_montazh-povitrovodiv-kiyiv.jpg', 1000],
    ['Офіс', 2542763897, '6554124847_montazh-kasetnih-konditsionerivkiyiv.jpg', 800],
    ['Спортзал, школа', 2542763900, '6554121735_ventilyatsiya-shkil-i.jpg', 900],
    ['Фітнес-клуб', 2542763903, '6554123331_ventilyatsiya-fitnes-klubu.jpg', 700],
    ['Клініка', 2542763901, '6554121737_ventilyatsiya-i-konditsionuvannya.jpg', 728],
    ['Басейн', 2542763907, '6554124840_priplivno-vityazhna-ventilyatsiya-basejnukiyiv.jpg', 888],
  ];
  const works = [['Проект вентиляції промислової кухні', 2844114291], ['Проект і монтаж мультизональної системи', 2542763908], ['Монтаж припливно-витяжної установки', 2542763893], ['Монтаж вентиляції', 2542763928], ['Монтаж канального кондиціонера', 2542763941], ['Пусконалагодження припливно-витяжної системи', 2542763934], ['Сервіс припливно-витяжної установки', 2542763896], ['Заміна фільтрів', 2542766142]];
  const header = `<header class="v-top"><div class="wrap">${logo}${menu()}${call}${cartLink}</div></header>`;
  const body = `<section class="open"><img class="open-pic" src="${prom('1833138565_1833138565.jpg')}" alt="Оцинковані повітроводи під стелею цеху" width="1600" height="562" fetchpriority="high">
<div class="open-text"><div class="wrap"><h1>Вентиляція паркінгів, ресторанів, цехів та&nbsp;офісів</h1><div><p>Проектуємо, постачаємо обладнання й монтуємо з 2008 року. За цей час здали понад 500 об’єктів.</p><p class="acts"><a class="btn" href="#zapyt">Розповісти про об’єкт</a>${call}</p></div></div></div></section>

<section class="wrap objs"><h2>Що ви будуєте?</h2><ul>${objects.map(([name, code, pic, w]) => { const p = s(code); return `<li><a href="/product/${p.slug}"><span class="nm">${name}</span><span class="pr num">${from(p)}</span><span class="im"><img src="${w > 1000 ? prom(pic) : sized(pic, 1280)}" alt="" loading="lazy"></span></a></li>`; }).join('')}</ul></section>

<section class="works"><div class="wrap"><div><h2>Роботи й&nbsp;ціни</h2><p>Остаточну суму називаємо після розрахунку. Рахунок для компаній, з ПДВ або без.</p><p><a href="/catalog/poslugy">Усі послуги</a></p></div>
<table><caption class="sr">Ціни на роботи</caption><tbody>${works.map(([name, code]) => { const p = s(code); return `<tr><th scope="row"><a href="/product/${p.slug}">${name}</a></th><td class="num">${from(p)}</td></tr>`; }).join('')}</tbody></table></div></section>

<figure class="wide"><img src="${prom('2368909628_2368909628.jpg')}" alt="Зовнішні блоки мультизональної системи на даху" width="1931" height="806" loading="lazy"></figure>

<section class="wrap goods-list"><div><h2>Обладнання постачаємо самі</h2><p>${goodsCount(products).toLocaleString('uk-UA')} товарів у каталозі: для вашого об’єкта або для самостійного монтажу.</p>${find('Назва, модель або код товару')}</div><ul>${CATEGORIES.filter((c) => c.id !== 'poslugy' && c.id !== 'inshe').map((c) => `<li><a href="/catalog/${c.id}">${c.name}</a> <span class="num">${products.filter((p) => p.cat === c.id).length}</span></li>`).join('')}</ul></section>

<section class="wrap quotes"><h2 class="sr">Відгуки</h2>${reviews.slice(0, 2).map(said).join('')}<p><a href="/testimonials">Більше відгуків</a></p></section>

<section class="ask" id="zapyt"><div class="wrap"><div><h2>Розкажіть про об’єкт</h2><p>Площа, призначення, адреса. Якщо є план або креслення, надішліть на <a href="mailto:${SHOP.email}">${SHOP.email}</a>.</p><p>${call}<br>Денис, ${SHOP.hours}</p></div><div>${leadForm('callback')}</div></div></section>`;
  return shell({ n: 1, header, body, assets, css, title: 'Варіант 1. Об’єкти | STROYKLIMAT' });
}

/* ---------- 2. Catalogue: a supplier's shelf, prices and sizes first ---------- */
export function v2({ products, assets, reviews, css }) {
  const cat = (id) => products.filter((p) => p.cat === id);
  const least = (id) => Math.min(...cat(id).filter((p) => p.price && p.inStock && (id !== 'kondytsionery' || p.sub === 'split')).map((p) => p.price));
  const shelf = [
    ['povitrovody', 'a', '6960688089_spiralno-navivnye-vozduhovody.jpg'], ['kondytsionery', 'b', '6966018935_multi-split.jpg'], ['ustanovky', 'c', '6960721142_pritochno-vytyazhnye-ustanovki-s.jpg'],
    ['ventylyatory', 'd', '6554129197_vents-tt-100.jpg'], ['dymohody', 'e', '6554144306_trojnik-f100f160-87.jpg'], ['shum-filtry', 'f', '6554145749_karmannyj-filtr-vents.jpg'],
    ['opalennya', 'g', '6554126348_volcano-vr3-es.jpg'], ['volohist', 'h', '6554146951_vozduhoochistitel-panasonic-f-vxl40r-s.jpg'], ['avtomatyka', 'i', '6888117695_regulyator-skorosti-rs-1-400.jpg'],
  ];
  const nameOf = (id) => CATEGORIES.find((c) => c.id === id).name;
  const round = products.filter((p) => p.size?.table === 'round' && p.price && p.size.thick !== 0.7);
  const PARTS = [['pipe1', 'Труба, 1 м'], ['pipe2', 'Труба, 2 м'], ['pipe3', 'Труба, 3 м'], ['bend', 'Відвід 90°'], ['damper', 'Дросель-клапан'], ['silencer', 'Шумоглушник, 0,9 м'], ['cowl', 'Дефлектор']];
  const ds = [100, 125, 150, 200, 250, 315, 355, 400];
  const partsOf = (d) => PARTS.map(([k, name]) => [name, round.find((p) => p.size.d === d && p.size.part === k)]).filter((x) => x[1]);
  const rooms = ROOM_STEPS.map((step) => { const list = products.filter((p) => p.sub === 'split' && roomStep(p.room) === step); return { step, n: list.length, best: list.filter((p) => p.inStock && p.price && p.brand).sort((a, b) => a.price - b.price)[0] }; }).filter((r) => r.best);
  const brands = Object.entries(products.reduce((m, p) => { if (p.brand && p.cat !== 'poslugy') m[p.brand] = (m[p.brand] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 14);
  const works = [[2542763928, 'Монтаж вентиляції'], [2542764978, 'Монтаж настінного кондиціонера'], [2542763893, 'Монтаж припливно-витяжної установки'], [2542763908, 'Проект і монтаж мультизональної системи']];
  const header = `<header class="v-top"><div class="wrap">${logo}${find('Назва, модель або код товару')}${call}${cartLink}</div><div class="wrap">${menu(1)}</div></header>`;
  const body = `<section class="shelf"><div class="wrap"><h1>Вентиляція та кондиціонери: ${goodsCount(products).toLocaleString('uk-UA')} товарів з&nbsp;цінами</h1><ul>${shelf.map(([id, k, pic]) => `<li class="s-${k}"><a href="/catalog/${id}"><span class="nm">${nameOf(id)}</span><span class="pr num">${cat(id).length} ${plural(cat(id).length, 'товар', 'товари', 'товарів')}, <span class="nb">від ${money(least(id))}</span></span><img src="${sized(pic, 1280)}" alt="" ${'abc'.includes(k) ? 'fetchpriority="high"' : 'loading="lazy"'}></a></li>`).join('')}</ul></div></section>

<section class="wrap dia"><h2>Виберіть діаметр повітроводу</h2><fieldset><legend class="sr">Діаметр, мм</legend>${ds.map((d) => `<label style="--d:${d}"><input type="radio" name="d" value="${d}"${d === 200 ? ' checked' : ''}><i></i><span class="num">${d}</span></label>`).join('')}</fieldset>
${ds.map((d) => `<ul class="parts" data-d="${d}">${partsOf(d).map(([name, p]) => `<li><img src="${photoUrl(p.photos[0], 300)}" alt="" width="150" height="120" loading="lazy"><h3><a href="/product/${p.slug}">${name}</a></h3><p class="num">${money(p.price)}</p><button class="btn" type="button" data-add="${esc(p.id)}" aria-label="${esc(p.title)}: додати в кошик">В кошик</button></li>`).join('')}</ul>`).join('')}
<p class="all"><a href="/catalog/povitrovody">Уся таблиця цін, до ø1250</a></p></section>

<section class="cool"><div class="wrap"><h2>Кондиціонер за площею кімнати</h2><table><caption class="sr">Найдоступніший кондиціонер у наявності для кожної площі</caption><tbody>${rooms.map(({ step, n, best }) => `<tr><th scope="row" class="num">${step} м²</th><td class="im"><img src="${photoUrl(best.photos[0], 300)}" alt="" width="120" height="80" loading="lazy"></td><td class="ti"><a href="/product/${best.slug}">${esc(best.title)}</a></td><td class="mo"><a href="/catalog/kondytsionery/split?room=${step}">${n > 1 ? `ще ${n - 1} ${plural(n - 1, 'модель', 'моделі', 'моделей')}` : ''}</a></td><td class="pr num">${money(best.price)}</td><td class="bu"><button class="btn" type="button" data-add="${esc(best.id)}">В кошик</button></td></tr>`).join('')}</tbody></table></div></section>

<section class="wrap brands"><h2>Марки в каталозі</h2><ul>${brands.map(([b, n]) => `<li><a href="/catalog?q=${encodeURIComponent(b)}">${esc(b)}</a> <span class="num">${n}</span></li>`).join('')}</ul></section>

<section class="fit"><div class="wrap"><img src="${prom('6554121227_proektuvannya-ta-montazh.jpg')}" alt="Монтаж зовнішніх блоків на даху" width="1280" height="960" loading="lazy"><div><h2>Привеземо, змонтуємо, запустимо</h2><p>Монтажники працюють у Києві та області. Обладнання відправляємо по всій Україні.</p><ul>${works.map(([c, name]) => { const p = service(products, c); return `<li><a href="/product/${p.slug}">${name}</a><span class="num">${from(p)}</span></li>`; }).join('')}</ul></div></div></section>

<section class="wrap deal"><div><h2>Умови для компаній і приватних покупців</h2><dl><div><dt>Рахунок</dt><dd>Для компаній, з ПДВ або без</dd></div><div><dt>Відправка</dt><dd>1–2 робочі дні після оплати</dd></div><div><dt>Самовивіз</dt><dd>Київ, просп. Відрадний, 95Г</dd></div><div><dt>Повернення</dt><dd>14 днів</dd></div></dl>${said(reviews.find((r) => r.date === '18 вересня 2020'))}</div><div class="panel"><h2>Надішліть список, порахуємо</h2>${leadForm('callback')}</div></section>`;
  return shell({ n: 2, header, body, assets, css, title: 'Варіант 2. Каталог | STROYKLIMAT' });
}

/* ---------- 3. Bureau: the building in section is the menu ---------- */
export function v3({ products, assets, reviews, css }) {
  const s = (c) => service(products, c);
  const zone = (name, code) => { const p = s(code); return { name, href: `/product/${p.slug}`, price: from(p) }; };
  const zones = { office: zone('Офіс', 2542763897), clinic: zone('Клініка', 2542763901), gym: zone('Фітнес-клуб', 2542763903), kitchen: zone('Кухня', 2542763932), cafe: zone('Ресторан', 2542763880), parking: zone('Паркінг', 2542763899), pool: zone('Басейн', 2542763907), hall: zone('Цех', 2542763898) };
  const steps = [['Проект', 'Рахуємо повітря, підбираємо переріз повітроводів і готуємо креслення.', 'Проект вентиляції промислової кухні', 2844114291], ['Обладнання', 'Постачаємо установки, вентилятори, кондиціонери й повітроводи з власного каталогу.', 'Підбір установки з рекуперацією', 2542763905], ['Монтаж', 'Працюють власні монтажні бригади, у Києві та області.', 'Монтаж припливно-витяжної установки', 2542763893], ['Запуск', 'Налаштовуємо витрату повітря й автоматику.', 'Пусконалагодження', 2542763934], ['Сервіс', 'Міняємо фільтри, обслуговуємо установки й вентилятори.', 'Сервіс установки', 2542763896]];
  const header = `<header class="v-top"><div class="wrap">${logo}${menu()}${call}${cartLink}</div></header>`;
  const body = `<section class="cut"><div class="wrap"><h1>Проектуємо й&nbsp;монтуємо вентиляцію будівель</h1><p>З 2008 року, понад 500 об’єктів. Натисніть на приміщення, щоб побачити рішення й ціну.</p></div>
<div class="draw">${building(zones, 'wide')}${building(zones, 'tall')}</div>
<p class="wrap key"><span class="in">Свіже повітря</span><span class="ex">Витяжка</span></p></section>

<section class="wrap norms"><div><h2>Скільки повітря потрібно</h2><p>Орієнтир для приміщення 100 м² зі стелею 3 м. Точні значення дає проект.</p><p><a class="btn" href="/rozrahunok">Порахувати своє</a></p></div>
<table><thead><tr><th scope="col">Приміщення</th><th scope="col">Обмінів на годину</th><th scope="col">Повітря, м³/год</th><th scope="col">Повітровід</th></tr></thead><tbody>${Object.entries(ROOMS).map(([id, r]) => { const c = calculate(id, 100, 3); return `<tr><th scope="row">${r.name}</th><td class="num">${r.rate}</td><td class="num">${c.air.toLocaleString('uk-UA')}</td><td class="num">ø${c.duct}</td></tr>`; }).join('')}</tbody></table></section>

<section class="wrap path"><h2>Від проекту до сервісу</h2><ol>${steps.map(([t, d, n, c]) => { const p = s(c); return `<li><h3>${t}</h3><p>${d}</p><p class="ex-pr"><a href="/product/${p.slug}">${n}</a> <span class="num">${from(p)}</span></p></li>`; }).join('')}</ol></section>

<section class="pair"><figure><img src="${prom('6554121233_montazh-povitrovodiv-kiyiv.jpg')}" alt="Венткамера з круглими повітроводами" width="1280" height="626" loading="lazy"></figure><figure><img src="${prom('2368909628_2368909628.jpg')}" alt="Зовнішні блоки мультизональної системи на даху" width="1931" height="806" loading="lazy"></figure></section>

<section class="wrap stock"><div class="stock-head"><h2>Каталог обладнання</h2>${find('Назва, модель або код товару')}</div><ul>${CATEGORIES.filter((c) => c.id !== 'poslugy' && c.id !== 'inshe').map((c) => { const list = products.filter((p) => p.cat === c.id); return `<li><h3><a href="/catalog/${c.id}">${c.name}</a></h3><p>${Object.entries(c.subs).filter(([k]) => list.some((p) => p.sub === k)).slice(0, 4).map(([k, n]) => `<a href="/catalog/${c.id}/${k}">${n}</a>`).join(', ')}</p></li>`; }).join('')}</ul></section>

<section class="wrap quotes"><h2 class="sr">Відгуки</h2>${said(reviews[1])}</section>

<section class="ask"><div class="wrap"><div><h2>Надішліть план приміщення</h2><p>Пошта для планів і креслень <a href="mailto:${SHOP.email}">${SHOP.email}</a>. Або залиште телефон, і ми передзвонимо.</p><p>${call}<br>Денис, ${SHOP.hours}</p></div><div>${leadForm('callback')}</div></div></section>`;
  return shell({ n: 3, header, body, assets, css, title: 'Варіант 3. Бюро | STROYKLIMAT' });
}
