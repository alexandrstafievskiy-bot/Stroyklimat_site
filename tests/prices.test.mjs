import test from 'node:test';
import assert from 'node:assert/strict';
import { applyOverlay, formatOverlay, mergeOverlay, parseOverlay } from '../scripts/lib/prices.mjs';
import { COLUMNS, compare, readPrice, readStock, tableRows } from '../web/admin/compare.js';
import { columnName, readXlsx, writeXlsx } from '../web/admin/xlsx.js';
import worker from '../worker/index.mjs';

const ITEMS = [
  { code: '2542764048', title: 'Труба d200 L 1(м) "спіральна" <оцинкована> & К°', section: 'Повітроводи: круглі труби', price: 345, stock: 1 },
  { code: '2542764049', title: 'Труба d250', section: 'Повітроводи: круглі труби', price: 432, stock: 1 },
  { code: '2542763928', title: 'Монтаж вентиляції', section: 'Послуги та рішення: монтаж', price: 12000, stock: 1 },
  { code: '2542763879', title: 'Проектування', section: 'Послуги та рішення: проектування', price: 0, stock: 1 },
];
const sheet = (rows = tableRows(ITEMS)) => [{ name: 'Ціни', rows: [COLUMNS.map((c) => c.name), ...rows] }];
const edited = (fn) => { const rows = tableRows(ITEMS); fn(rows); return compare(sheet(rows), ITEMS); };

test('a written table reads back cell for cell', async () => {
  const [s] = await readXlsx(writeXlsx({ sheet: 'Ціни', columns: COLUMNS, rows: tableRows(ITEMS) }));
  assert.equal(s.name, 'Ціни'); assert.deepEqual(s.rows, sheet()[0].rows);
  assert.deepEqual([0, 25, 26, 701, 702].map(columnName), ['A', 'Z', 'AA', 'ZZ', 'AAA']);
});
test('a file that is not a table is refused', async () => {
  await assert.rejects(readXlsx(new TextEncoder().encode('Код;Ціна')), /not-xlsx/);
  await assert.rejects(readXlsx(new Uint8Array(0)));
});
test('prices are read the way people type them', () => {
  for (const [v, n] of [[360, 360], ['360', 360], ['1 200 грн', 1200], ['1\u00a0200', 1200], ['1.200', 1200], ['12,300', 12300], ['1200,50', 1201], ['від 4000 ₴', 4000], [99.4, 99], ['0', 0]]) assert.deepEqual(readPrice(v), { value: n }, String(v));
  for (const v of [null, '', '  ']) assert.deepEqual(readPrice(v), { empty: true });
  for (const v of ['дзвоніть', -5, 1e9, NaN, true, { error: '#REF!' }, '12-15']) assert.ok(readPrice(v).error, String(v));
  assert.deepEqual([readStock('Так'), readStock('нет'), readStock(1), readStock('')], [{ value: 1 }, { value: 0 }, { value: 1 }, { empty: true }]);
  assert.ok(readStock('може').error);
});
test('an untouched table changes nothing', () => {
  const r = compare(sheet(), ITEMS); assert.deepEqual([r.changes, r.problems, r.same], [[], [], 4]);
});
test('changed price and stock are found, the rest stays', () => {
  const r = edited((x) => { x[0][3] = 360; x[1][4] = 'ні'; });
  assert.deepEqual(r.changes.map((c) => [c.code, c.price, c.stock, c.sharp]), [['2542764048', 360, null, false], ['2542764049', null, 0, false]]);
});
test('sorted, shortened tables and extra columns are fine', () => {
  const rows = tableRows(ITEMS).reverse().slice(0, 3); rows[2][3] = 500;
  const wide = [[], ['Прайс'], ['№', ...COLUMNS.map((c) => c.name)], ...rows.map((r, i) => [i + 1, ...r])];
  assert.deepEqual(compare([{ name: 'x', rows: [] }, { name: 'y', rows: wide }], ITEMS).changes.map((c) => [c.code, c.price]), [['2542764049', 500]]);
});
test('codes typed as numbers match', () => assert.equal(edited((x) => { x[0][0] = 2542764048; x[0][3] = 361; }).changes[0].code, '2542764048'));
test('mistakes are listed with their row and are not published', () => {
  const r = edited((x) => { x[0][3] = 'скоро'; x[1][0] = '111'; x[2][4] = 'мабуть'; x.push([null, '', '', 5]); });
  assert.deepEqual(r.problems.map((p) => p.row), [2, 3, 4, 6]); assert.deepEqual(r.changes, []);
});
test('a code met twice with different prices is reported', () => {
  const r = edited((x) => { x[0][3] = 350; x.push([...x[0]]); x[4][3] = 390; });
  assert.deepEqual(r.changes.map((c) => c.price), [350]); assert.equal(r.problems.length, 1);
});
test('an empty price means "leave it"', () => assert.deepEqual(edited((x) => { x[0][3] = null; }).changes, []));
test('sharp changes are marked', () => {
  const r = edited((x) => { x[0][3] = 3450; x[1][3] = 0; x[2][3] = 13000; x[3][3] = 900; });
  assert.deepEqual(r.changes.map((c) => c.sharp), [true, true, false, false]);
});
test('an old table does not bring old prices back', () => {
  const now = ITEMS.map((x) => (x.code === '2542764049' ? { ...x, price: 470 } : x)), rows = tableRows(ITEMS); rows[0][3] = 350;
  assert.deepEqual(compare(sheet(rows), now).changes.map((c) => [c.code, c.price]), [['2542764048', 350]]);
  rows[1][3] = 480; const r = compare(sheet(rows), now); assert.equal(r.conflicts, 1); assert.equal(r.changes[1].from, 470);
});
test('a table without our columns is refused', () => {
  assert.ok(compare([{ name: 'x', rows: [['Артикул', 'Price'], ['1', 2]] }], ITEMS).error); assert.ok(compare(sheet([]), ITEMS).error);
});

test('the overlay keeps only what differs from the catalogue', () => {
  const base = new Map([['1', { price: 100, stock: 1 }], ['2', { price: 50, stock: 0 }]]);
  const a = mergeOverlay({}, [['1', 120, null], ['2', null, 1]], base); assert.deepEqual(a, { 1: { price: 120 }, 2: { stock: 1 } });
  assert.deepEqual(mergeOverlay(a, [['1', 100, 0]], base), { 1: { stock: 0 }, 2: { stock: 1 } });
  assert.deepEqual(parseOverlay(formatOverlay(a)), a); assert.deepEqual(parseOverlay(formatOverlay({})), {});
  for (const bad of ['[]', '{"x":{"price":1}}', '{"1":{"price":-1}}', '{"1":{"price":1.5}}', '{"1":{"stock":2}}', '{"1":5}']) assert.throws(() => parseOverlay(bad), bad);
});
test('the overlay changes price and stock and nothing else', () => {
  const p = { code: '1', title: 'Труба', price: 100, inStock: true, photos: ['x'] }; applyOverlay([p], { 1: { price: 0, stock: 0 } });
  assert.deepEqual(p, { code: '1', title: 'Труба', price: 0, inStock: false, photos: ['x'], base: { price: 100, stock: 1 } });
});

/* ---------- the server part, against a pretended GitHub ---------- */
function setup({ status, ready = true } = {}) {
  const versions = [{ sha: 'c0', text: '{}\n' }], calls = [];
  const b64 = (s) => Buffer.from(s).toString('base64');
  const fakeFetch = async (url, init = {}) => {
    const u = new URL(url), method = init.method ?? 'GET'; calls.push(`${method} ${u.pathname}`);
    assert.equal(init.headers.authorization, 'Bearer key');
    if (status) return new Response('{}', { status });
    const last = versions.at(-1);
    if (u.pathname.endsWith('/commits')) return Response.json(versions.slice(1).reverse().slice(0, Number(u.searchParams.get('per_page'))).map((v) => ({ commit: { message: v.message, committer: { date: '2026-12-28T10:00:00Z' } }, parents: [{ sha: versions[versions.indexOf(v) - 1].sha }] })));
    if (method === 'GET') { const v = versions.find((x) => x.sha === u.searchParams.get('ref')) ?? last; return Response.json({ sha: `f-${v.sha}`, content: b64(v.text) }); }
    const b = JSON.parse(init.body); assert.equal(b.branch, 'main');
    if (b.sha !== `f-${last.sha}`) return new Response('{}', { status: 409 });
    const v = { sha: `c${versions.length}`, text: Buffer.from(b.content, 'base64').toString(), message: b.message }; versions.push(v);
    return Response.json({ content: { sha: `f-${v.sha}` } });
  };
  const files = { '/data/version.json': { branch: ready ? 'main' : null }, '/admin/data.json': ITEMS.map((x) => [x.code, x.title, x.section, x.price, x.stock]) };
  const env = { ADMIN_PASSWORD: 'слово', GITHUB_TOKEN: 'key', GITHUB_REPO: 'o/r', ASSETS: { fetch: async (r) => { const f = files[new URL(r.url).pathname]; return f ? Response.json(f) : new Response('page'); } } };
  const ask = async (path, body, { password = 'слово', origin = 'https://shop.test', type = 'application/json' } = {}) => {
    const real = globalThis.fetch; globalThis.fetch = fakeFetch;
    try {
      const r = await worker.fetch(new Request(`https://shop.test/admin/api/${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Basic ${b64(`a:${password}`)}`, ...(body ? { origin, 'content-type': type } : {}) }, body: body && JSON.stringify(body) }), env);
      return { ...(await r.json().catch(() => ({}))), status: r.status };
    } finally { globalThis.fetch = real; }
  };
  return { ask, versions, calls, env };
}
test('prices are saved, shown in the history and can be taken back', async () => {
  const { ask, versions } = setup(), s = await ask('state'); assert.deepEqual([s.ready, s.sha, s.history.length], [true, 'f-c0', 0]);
  const a = await ask('prices', { base: s.sha, changes: [['2542764048', 360, null], ['2542764049', null, 0]] });
  assert.deepEqual([a.status, a.overlay], [200, { 2542764048: { price: 360 }, 2542764049: { stock: 0 } }]);
  assert.equal(versions.at(-1).text, '{\n"2542764048": {"price":360},\n"2542764049": {"stock":0}\n}\n');
  const b = await ask('prices', { base: a.sha, changes: [['2542764048', 370, null]] }); assert.equal((await ask('state')).history.length, 2);
  const u = await ask('undo', { base: b.sha }); assert.deepEqual(u.overlay, a.overlay);
});
test('the history lists only publications of prices, undo belongs to the newest commit', async () => {
  const { ask, versions } = setup(); versions.push({ sha: 'c1', text: '{}\n', message: 'feat: something in code' });
  assert.deepEqual((await ask('state')).history, []);
  await ask('prices', { base: 'f-c1', changes: [['2542764048', 360, null]] });
  assert.deepEqual((await ask('state')).history.map((h) => [h.text, h.undo]), [['Ціни через Excel, змін: 1', true]]);
  versions.push({ sha: 'c3', text: versions.at(-1).text, message: 'fix: by hand' });
  assert.deepEqual((await ask('state')).history.map((h) => h.undo), [false]);
});
test('a stale page cannot overwrite newer prices', async () => {
  const { ask, versions } = setup(); await ask('prices', { base: 'f-c0', changes: [['2542764048', 360, null]] });
  const r = await ask('prices', { base: 'f-c0', changes: [['2542764048', 1, null]] }); assert.deepEqual([r.status, r.code, versions.length], [409, 'stale', 2]);
});
test('nothing wrong gets through the server', async () => {
  const { ask, versions } = setup(), c = '2542764048';
  for (const changes of [[], [[c, -1, null]], [[c, 1.5, null]], [[c, '360', null]], [['999', 5, null]], [[c, null, null]], [[c, 5, 2]], [[c, 5, null], [c, 6, null]], 'x', [[c, 5]]]) assert.equal((await ask('prices', { base: 'f-c0', changes })).code, 'bad_changes', JSON.stringify(changes));
  assert.equal((await ask('prices', { base: 'f-c0', changes: [[c, 345, null]] })).code, 'same');
  assert.equal((await ask('undo', { base: 'f-c0' })).code, 'nothing'); assert.equal(versions.length, 1);
});
test('another site or a wrong password cannot change prices', async () => {
  const { ask, versions, calls } = setup(), body = { base: 'f-c0', changes: [['2542764048', 1, null]] };
  assert.equal((await ask('prices', body, { password: 'no' })).status, 401); assert.equal((await ask('state', null, { password: 'no' })).status, 401);
  assert.equal((await ask('prices', body, { origin: 'https://evil.test' })).status, 403); assert.equal((await ask('prices', body, { type: 'text/plain' })).status, 403);
  assert.deepEqual([versions.length, calls.length], [1, 0]);
});
test('troubles with GitHub are told plainly and change nothing', async () => {
  for (const [status, code] of [[401, 'key'], [403, 'key'], [500, 'github']]) { const r = await setup({ status }).ask('state'); assert.equal(r.code, code); assert.match(r.message, /не змінено/i); }
  const off = setup({ ready: false }); assert.equal((await off.ask('state')).ready, false);
  assert.equal((await off.ask('prices', { base: null, changes: [['2542764048', 5, null]] })).code, 'not_ready');
});
test('password guessing is slowed down', async () => {
  const { ask, env } = setup(); let n = 0; env.ADMIN_LIMIT = { limit: async () => ({ success: ++n <= 3 }) };
  const got = []; for (let i = 0; i < 5; i++) got.push((await ask('state', null, { password: `p${i}` })).status);
  assert.deepEqual(got, [401, 401, 401, 429, 429]);
});
