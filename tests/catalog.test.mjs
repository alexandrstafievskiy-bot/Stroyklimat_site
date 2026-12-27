import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CATEGORIES, classify, cleanDescription, cleanTitle, normalize, roomOf, roomStep, sizeOf, slugFromId } from '../scripts/lib/catalog.mjs';

const raw = JSON.parse(readFileSync(new URL('../site/site_data/catalog.json', import.meta.url)));

test('titles: machine-translation slips and shouting are fixed, model codes are kept', () => {
  assert.equal(cleanTitle('Приплівно-витяжна установка Lossnay LGH-35RVX-E'), 'Припливно-витяжна установка Lossnay LGH-35RVX-E');
  assert.equal(cleanTitle('КОНДИЦІОНЕР КАСЕТНИЙ MITSUBISHI ELECTRIC SLZ-KA VAL3'), 'Кондиціонер касетний MITSUBISHI ELECTRIC SLZ-KA VAL3');
  assert.equal(cleanTitle('ПРИПЛИВНО-ВИТЯЖНЕ ВСТАНОВЛЕННЯ З РЕКУПЕРАЦІЙ ТЕПЛА ERV FHBQ-D8-K'), 'Припливно-витяжна установка з рекуперацією тепла ERV FHBQ-D8-K');
  assert.equal(cleanTitle('Кондиционер Panasonic CS/CU-TZ35TKEW'), 'Кондиціонер Panasonic CS/CU-TZ35TKEW');
});

test('classification: typical and tricky titles', () => {
  for (const [title, want] of [
    ['Спліт система Tosot GS-18D', 'kondytsionery/split'], ['Касетний кондиціонер GREE GKH18K3FI', 'kondytsionery/cassette'],
    ['Труба d315 L 1(м) оцинкована спірально-навивна', 'povitrovody/round'], ['Труба н/оц ф120/ ф180 0,8 мм', 'dymohody/pipe'],
    ['Коліно ф100/ф160 90* н/оц', 'dymohody/elbow'], ['Відвід ф100-90', 'povitrovody/bend'], ['Кухонний вентилятор Salda KF T120 250-4 L3', 'ventylyatory/kitchen'],
    ['Кухонний вентилятор Aerostar KFS-400/4,0/2-400', 'ventylyatory/kitchen'],
    ['Aerostar BASIC AER-07A-R32-IU AER-07A-R32-OU', 'kondytsionery/split'], ['Вентилятор Вентс ВП 100 ДО', 'ventylyatory/axial'],
    ['Монтаж кухонного вентилятора', 'poslugy/mount'], ['Канальний осушувач повітря Dantherm CDP 125', 'volohist/dry'], ['Вентс ТТ ПРО 150', 'ventylyatory/duct'],
  ]) assert.equal(classify(title).join('/'), want, title);
});

test('every product gets a known section, a photo and a unique address', () => {
  const all = raw.map((x) => normalize(x));
  for (const p of all) {
    const cat = CATEGORIES.find((c) => c.id === p.cat);
    assert.ok(cat && cat.id !== 'inshe' && p.sub in cat.subs, `${p.title} → ${p.cat}/${p.sub}`);
    assert.ok(p.photos.length, p.title);
  }
  assert.equal(new Set(all.map((p) => p.slug)).size, all.length);
});

test('address is derived from the old id; descriptions lose HTML', () => {
  assert.equal(slugFromId('p2542763882_konditsioner_kanalnyj_daikin_html'), 'konditsioner-kanalnyj-daikin-2542763882');
  assert.deepEqual(cleanDescription('<b>A</b><br>B <script>x</script>\n\n C'), ['A', 'B x', 'C']);
});

test('sizes are read from titles the way the price tables need them', () => {
  assert.deepEqual(sizeOf('Труба d450 L3 (м) 0,7 мм оцинкована спірально-навивна', 'povitrovody'), { table: 'round', part: 'pipe3', d: 450, thick: 0.7, length: 3 });
  assert.equal(sizeOf('Відвід ф1250-90', 'povitrovody').d, 1250);
  const tee = sizeOf('Трійник 45* ф 350/420 н/оц 0,8 мм', 'dymohody');
  assert.deepEqual([tee.part, tee.d, tee.outer, tee.steel], ['tee45-08', 350, 420, 'zinc']);
  assert.equal(sizeOf('Трійник ф150/ф220 87* н/н', 'dymohody').part, 'tee87');
  assert.equal(sizeOf('Зовнішня решітка 300х300', 'povitrovody'), null);
});

test('room size follows the capacity index of the model', () => {
  for (const [title, room] of [['Спліт система Tosot GS-18D', 50], ['Mitsubishi Electric MSZ-DM35VA/MUZ-DM35VA', 35], ['Кондиціонер GREE Bora GWH09AAA-K3NNA2A', 25], ['Кондиціонер DAIKIN FTYN60L/RYN60L', 60], ['Спліт система Toshiba RAS-167SKV-E7/RAS-167SAV-E5', 45], ['Вуличний кондиціонер', null]]) assert.equal(roomOf(title, 'split'), room, title);
  assert.equal(roomStep(60), 50); assert.equal(roomStep(15), 20); assert.equal(roomStep(null), null);
});

test('a title that says non-inverter is not marked as inverter', () => {
  const make = (title) => normalize({ id: 'p1_a', title, price_uah: 1, stock: '', images: [], description: '', breadcrumbs: ['Кондиціонери'], category: 'Кондиціонери' });
  assert.equal(make('Неінверторні кондиціонер NS/NU-07ahew Neoclima Therminator 2.0.').inverter, false);
  assert.equal(make('Кондиціонер NS/NU-12AHEIw Neoclima Therminator invertor').inverter, true);
});
