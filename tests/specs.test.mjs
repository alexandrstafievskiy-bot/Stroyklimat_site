import test from 'node:test';
import assert from 'node:assert/strict';
import { ownColumn, sameModel } from '../scripts/lib/specs.mjs';
import { blocks, readPage } from '../scripts/lib/source-page.mjs';
import { coolingOf } from '../scripts/lib/catalog.mjs';

test('a model matches only itself', () => {
  assert.ok(sameModel('Кондиціонер Gree серії Bora Inverter GWH24AAD-K6DNA5A/WIFI R-32', 'GWH24AAD-K6DNA5A/WIFI'));
  assert.ok(sameModel('Вентилятор витяжний VKS 800x500-4 L3', '800×500-4 L3'));
  for (const [title, cell] of [['Вентилятор VKS 800x500-4 L3', '800×500-4'], ['Кондиціонер MSZ-LN25VGW', 'MSZ-LN25VG'], ['Вентс ТТ 1500', 'ТТ 150'], ['Вентилятор VKS 800x500-4', '800x500-4 L3'], ['Спліт GS-18D', 'GS-18DW'], ['Труба 200', '200']]) assert.equal(sameModel(title, cell), 0, `${title} / ${cell}`);
});

const table = (html) => blocks(html).find((b) => b.t).t;
test('the column of the model is read with units and sections', () => {
  const t = table('<table><tr><th colspan="2">Модель</th><th>GWH09A</th><th>GWH12A</th></tr><tr><td colspan="4">Зовнішній блок</td></tr><tr><td>Холод</td><td>кВт</td><td>2.5</td><td>3.2</td></tr><tr><td>Витрата</td><td>м<sup>3</sup>/год</td><td colspan="2">550</td></tr></table>');
  assert.deepEqual(ownColumn('Кондиціонер Gree GWH12A', t).rows, [['Зовнішній блок'], ['Холод, кВт', '3.2'], ['Витрата, м³/год', '550']]);
  assert.equal(ownColumn('Кондиціонер Gree GWH18A', t), null);
});

test('the line of the model is read under a two-storey header, empty lines do not shift it', () => {
  const t = table('<table><tr><td rowspan="3">Тип</td><td rowspan="2">Потужність</td><td rowspan="2">Струм</td></tr><tr></tr><tr><td>кВт</td><td>А</td></tr><tr><td>800x500-4</td><td>1,1</td><td>2</td></tr><tr><td>800x500-4 L3</td><td>4,7</td><td>8,1</td></tr></table>');
  assert.deepEqual(ownColumn('Вентилятор VKS 800x500-4 L3', t).rows, [['Потужність, кВт', '4,7'], ['Струм, А', '8,1']]);
});

test('two columns with the same model name give nothing: no guessing', () => {
  const t = table('<table><tr><td>Модель</td><td>GWH12A</td><td>GWH12A</td></tr><tr><td>Холод, кВт</td><td>3.2</td><td>3.5</td></tr><tr><td>Вага, кг</td><td>8</td><td>9</td></tr></table>');
  assert.equal(ownColumn('Кондиціонер GWH12A', t), null);
});

test('cooling capacity is not mixed up with input power', () => {
  assert.equal(coolingOf([['Споживана потужність (холод), Вт', '1760'], ['Продуктивність (холод), кВт', '6.2']]), 6.2);
  assert.equal(coolingOf([['Холодопродуктивність, Вт', '2500']]), 2.5);
  assert.equal(coolingOf([['Рівень шуму (холод), дБ', '24'], ['Споживана потужність охолодження, кВт', '1,1']]), null);
});

test('price, unit, stock and fields are read from a page', () => {
  const page = readPage('<span data-qaid="product_price">1 345,50 ₴/м</span><li data-qaid="presence_data">В наявності</li><table class="x" data-qaid="characteristics_block"><tr><td data-qaid="attribute_name">Виробник</td><td data-qaid="attribute_value">Gree</td></tr></table><div class="b" data-qaid="product_description"><p>Опис &amp; <b>текст</b></p><script>bad()</script><ul><li>один</li><li>два</li></ul></div>');
  assert.equal(page.price, 1345.5); assert.equal(page.stock, 'В наявності'); assert.deepEqual(page.attrs, [['Виробник', 'Gree']]);
  assert.deepEqual(page.desc, [{ p: 'Опис & текст' }, { l: ['один', 'два'] }]);
});
