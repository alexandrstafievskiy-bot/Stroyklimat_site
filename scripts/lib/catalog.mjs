// Turns the raw prom.ua export into clean storefront data.
// Pure functions only: no file access, so everything here is unit-tested.

export const CATEGORIES = [
  { id: 'kondytsionery', name: 'Кондиціонери', subs: { split: 'Настінні спліт-системи', multi: 'Мультиспліт-системи', duct: 'Канальні', cassette: 'Касетні', floor: 'Підлогово-стельові', vrf: 'Блоки та мультизональні' } },
  { id: 'ustanovky', name: 'Припливно-витяжні установки', subs: { hrv: 'З рекуперацією тепла', supply: 'Припливні', room: 'Кімнатні провітрювачі' } },
  { id: 'ventylyatory', name: 'Вентилятори', subs: { kitchen: 'Кухонні', duct: 'Канальні', radial: 'Відцентрові', axial: 'Осьові та побутові', roof: 'Дахові' } },
  { id: 'povitrovody', name: 'Повітроводи та фасонні частини', subs: { round: 'Круглі труби', rect: 'Прямокутні повітроводи', bend: 'Відводи', fit: 'Трійники, переходи, з’єднання', damper: 'Клапани та дроселі', grille: 'Решітки та дефлектори' } },
  { id: 'dymohody', name: 'Димоходи', subs: { pipe: 'Труби', elbow: 'Коліна', tee: 'Трійники', other: 'Комплектуючі' } },
  { id: 'shum-filtry', name: 'Шумоглушники та фільтри', subs: { silencer: 'Шумоглушники', filter: 'Фільтри' } },
  { id: 'opalennya', name: 'Опалення та теплові насоси', subs: { pump: 'Теплові насоси', heater: 'Нагрівачі', curtain: 'Теплові завіси та тепловентилятори' } },
  { id: 'volohist', name: 'Осушення, зволоження, туман', subs: { dry: 'Осушувачі', fog: 'Туманоутворення та зволоження', clean: 'Очищення повітря' } },
  { id: 'avtomatyka', name: 'Автоматика та приводи', subs: { drive: 'Частотні перетворювачі', control: 'Регулятори та пульти' } },
  { id: 'poslugy', name: 'Послуги та рішення', subs: { design: 'Проектування', mount: 'Монтаж', service: 'Сервіс', object: 'Рішення для об’єктів' } },
  { id: 'inshe', name: 'Інше обладнання', subs: {} },
];

const BRANDS = ['Mitsubishi Electric', 'Mitsubishi Heavy', 'Cooper&Hunter', 'Daikin', 'Gree', 'Panasonic', 'Toshiba', 'Fujitsu', 'Tosot', 'Neoclima', 'Leberg', 'Lanzkraft', 'Olmo', 'Airwell', 'Electrolux', 'Samsung', 'Hitachi', 'Midea', 'Haier', 'Sensei', 'Salda', 'Systemair', 'Ruck', 'Aerostar', 'Danfoss', 'Volcano', 'Wallstar', 'Polaris', 'NIBE', 'Turbo', 'Lossnay', 'Вентс', 'Icooling', 'MyFOG'];

// Machine-translation slips and leftovers in Russian that customers see in titles.
const FIXES = [
  [/^(Прип?линно|Припл[іи]вно|Приточно|Пристойно)(?=[\s-])/i, 'Припливно'],
  [/^Припливно-витяжне встановлення з рекуперацій/i, 'Припливно-витяжна установка з рекуперацією'],
  [/^Приточн[аоы][яй]?(?=\s)/i, 'Припливна'],
  [/приточно-вытяжные установки с пластинчатым рекуператором/i, 'Припливно-витяжна установка з пластинчастим рекуператором'],
  [/^Наружная решётка/i, 'Зовнішня решітка'],
  [/^Умоглушитель/i, 'Шумоглушник'],
  [/^Канальный кондиционер/i, 'Канальний кондиціонер'],
  [/Кондиционер/gi, 'Кондиціонер'],
  [/Сплит([\s-])систем/gi, 'Спліт$1систем'],
  [/^Тепловой насос/i, 'Тепловий насос'],
  [/^Конмдиціонер/i, 'Кондиціонер'],
  [/^Фільт\s/i, 'Фільтр '],
  [/навивная/gi, 'навивна'],
  [/СЕРИИ/g, 'серії'],
  [/Комфо КОМФО/g, 'Комфо'],
  [/туманообразування/gi, 'туманоутворення'],
  [/Э(?=\d|[А-ЯA-Z]|\s|$)/g, 'Е'],
];

export function cleanTitle(raw) {
  let t = String(raw ?? '').replace(/\s+/g, ' ').trim();
  // "КОНДИЦІОНЕР КАСЕТНИЙ DAIKIN" → "Кондиціонер касетний DAIKIN": only shouted Cyrillic words, model codes stay.
  const LOUD = /(?<![\p{L}\d])[А-ЯІЇЄҐЫЭ][А-ЯІЇЄҐЫЭ’']{3,}(?![\p{L}\d])/gu;
  if (LOUD.test(t.split(' ')[0]) || (t.match(LOUD) ?? []).length > 1) {
    t = t.replace(LOUD, (w) => (w === 'ВЕНТС' ? 'Вентс' : w.toLowerCase())).replace(/(?<=\s)(З|ДЛЯ|НА|І|ТА)(?=\s)/g, (w) => w.toLowerCase());
  }
  for (const [re, to] of FIXES) t = t.replace(re, to);
  t = t.replace(/ВЕНТС/g, 'Вентс');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function slugFromId(id) {
  const m = /^p(\d+)_(.+?)(?:_html)?$/.exec(String(id));
  if (!m) return String(id).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${m[2].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${m[1]}`;
}

export function classify(title) {
  const t = title.toLowerCase().replace(/[’ʼ`]/g, "'");
  const has = (re) => re.test(t);

  // Services first: they mention equipment names too.
  if (has(/^(проектування|підбір|розрахунок)/)) return ['poslugy', 'design'];
  if (has(/^(монтаж|пуско|демонтаж|встановлення)/)) return ['poslugy', 'mount'];
  if (has(/^(сервісне|заміна|обслуговування|ремонт|чищення)/)) return ['poslugy', 'service'];
  if (has(/^(вентиляція|кондиціювання|кондиціонування|мікроклімат|першокласна|краще|видалення|охолодження|системи вентиляції|системи кондиціонування|система кондиціонування$|повітряне опалення)/) || has(/^кондиціонер (приватного|для)/)) return ['poslugy', 'object'];

  if (has(/частотний перетворювач|^132[fl]\d+/)) return ['avtomatyka', 'drive'];
  if (has(/тепловий насос|теплові насоси|теплового насоса/)) return ['opalennya', 'pump'];
  if (has(/осушувач/)) return ['volohist', 'dry'];
  if (has(/^насос.*70 бар|туман|fog|зволож|icooling|форсунк/)) return ['volohist', 'fog'];
  if (has(/^очищувач|^очисник|очищення повітря|іонізатор/)) return ['volohist', 'clean'];
  if (has(/завіс|volcano|тепловентилятор|повітряно-опалювальн|wallstar/)) return ['opalennya', 'curtain'];
  if (has(/^вентс пк \d/)) return ['opalennya', 'heater'];
  if (has(/нагрівач|калорифер|обігрівач|конвектор/) && !has(/установк/)) return ['opalennya', 'heater'];

  if (has(/шумоглушник/)) return ['shum-filtry', 'silencer'];
  if (has(/фільтр|кишеньковий/) && !has(/установк|осушувач/)) return ['shum-filtry', 'filter'];

  // Double-wall sizes ("ф150/ф220") and steel codes (н/н, н/оц) are chimney parts.
  const chimney = has(/димар|димохід|димоход|комін/) || has(/н\/(н|оц)/) || (has(/^(труба|коліно|трійник|ревізія|конус|окапник|розета|старт|грибок|волпер|іскрогасник)/) && has(/ф ?\d+ ?\/ ?ф? ?\d+/));
  if (chimney) {
    if (has(/коліно/)) return ['dymohody', 'elbow'];
    if (has(/трійник/)) return ['dymohody', 'tee'];
    if (has(/^труба/)) return ['dymohody', 'pipe'];
    return ['dymohody', 'other'];
  }
  if (has(/^(труба|спірально)/)) return ['povitrovody', 'round'];
  if (has(/^(повітропров|повітровід|повітровод|виготовлення)/)) return ['povitrovody', has(/\d+х\d+|прямокут/) ? 'rect' : 'round'];
  if (has(/^(відвід|коліно)/)) return ['povitrovody', 'bend'];
  if (has(/^(трійник|перехід|ніпель|муфта|врізка|фасонні|заглушка|хомут|хрестовина|фланец|гнучка вставка|з'єднувач|редукція)/)) return ['povitrovody', 'fit'];
  if (has(/дросель|клапан|заслінк|шибер/)) return ['povitrovody', 'damper'];
  if (has(/решітк|дефлектор|дифузор|анемостат|зонт|плафон/)) return ['povitrovody', 'grille'];

  if (has(/aer-\d+\w*-r32/)) return ['kondytsionery', 'split'];
  if (has(/^припливно-витяжна вентиляція/)) return ['poslugy', 'object'];
  if (has(/^вентилятор вентс вп/)) return ['ventylyatory', 'axial'];
  if (has(/^кухонний вентилятор/)) return ['ventylyatory', 'kitchen'];
  if (has(/провітрювач|твінфреш|twinfresh|вентс мікра/)) return ['ustanovky', 'room'];
  if (has(/рекуператор|рекупераці|витяжна установк|витяжн[аі] вентиляційн|припливно-витяжн|припливно - витяжн|припливно витяжн|вут|lossnay|vam\d|\bhrv\b|smarty/)) return ['ustanovky', 'hrv'];
  if (has(/^припливн|припливна|вентс ма|вентс па|вентс вп/)) return ['ustanovky', 'supply'];

  if (has(/регулятор|пульт|контролер|термостат|датчик|автоматик|шафа керування|панель керування|частотн/)) return ['avtomatyka', 'control'];

  if (has(/mr\. slim/)) return ['kondytsionery', has(/канальн/) ? 'duct' : 'floor'];
  if (has(/^вентс тт/)) return ['ventylyatory', 'duct'];
  if (has(/мульти|(на|для) \d.{0,12}(внутрішні|блок)/)) return ['kondytsionery', has(/зональн|vrf|vrv/) ? 'vrf' : 'multi'];
  if (has(/зовнішн|внутрішн|компресорно|конденсатор|vrf|vrv|напівпромислов/) && !has(/вентилятор/)) return ['kondytsionery', 'vrf'];
  if (has(/касетн/)) return ['kondytsionery', 'cassette'];
  if (has(/канальн/) && has(/кондиціонер|спліт|сплит/)) return ['kondytsionery', 'duct'];
  if (has(/підлог|стельов|консольн/) && !has(/вентилятор/)) return ['kondytsionery', 'floor'];
  if (has(/кондиціонер|спліт|інверторн|msz|muz|ftx|cs\/cu|gwh|ras-/)) return ['kondytsionery', 'split'];

  if (has(/кухонн/)) return ['ventylyatory', 'kitchen'];
  if (has(/дахов/)) return ['ventylyatory', 'roof'];
  if (has(/канальн/)) return ['ventylyatory', 'duct'];
  if (has(/відцентров|радіальн|равлик|вцу|вц /)) return ['ventylyatory', 'radial'];
  if (has(/осьов|витяжк|витяжний|побутов|\b(вентс|vents) ?\d+/) || has(/^вентс \d+/)) return ['ventylyatory', 'axial'];
  if (has(/вентилятор/)) return ['ventylyatory', has(/вк|вкм|rv |tt|тт|вкпф|вкп/) ? 'duct' : 'axial'];
  return ['inshe', null];
}

export function brandOf(title) {
  const t = title.toLowerCase();
  const hit = BRANDS.find((b) => t.includes(b.toLowerCase()));
  if (hit) return hit === 'Lossnay' ? 'Mitsubishi Electric' : hit;
  if (/^ras-|\sras-/.test(t)) return 'Toshiba';
  if (/\b(ch-|c&h)/.test(t)) return 'Cooper&Hunter';
  return '';
}

/** Unique photos as [promId, fileSlug] pairs; the shop banner is dropped. */
export function photos(images) {
  const seen = new Map();
  for (const url of images ?? []) {
    if (!url || url.includes('tov-bis-7')) continue;
    const m = /images\.prom\.ua\/(\d+)_(?:w\d+_h\d+_)?([^/?]+)$/.exec(url.split('?')[0]);
    if (m && !seen.has(m[1])) seen.set(m[1], m[2]);
  }
  return [...seen];
}

export const photoUrl = ([id, file], size) => `https://images.prom.ua/${id}_w${size}_h${size}_${file}`;

export function cleanDescription(raw) {
  return String(raw ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

export function normalize(raw) {
  const title = cleanTitle(raw.title);
  const [cat, sub] = classify(title);
  return {
    id: String(raw.id),
    slug: slugFromId(raw.id),
    title,
    price: Math.max(0, Math.round(Number(raw.price_uah) || 0)),
    inStock: raw.stock === 'in_stock',
    cat, sub,
    brand: cat === 'poslugy' ? '' : brandOf(title),
    photos: photos(raw.images),
    description: cleanDescription(raw.description),
  };
}
