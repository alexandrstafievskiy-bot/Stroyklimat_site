import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import worker, { normalizePhone } from '../worker/index.mjs';

const PRICES = { p1_fan_html: ['Вентилятор', 2647], p2_ask_html: ['Кондиціонер GREE', 0] };
const ASSETS = { fetch: async (r) => (new URL(r.url).pathname === '/data/prices.json' ? Response.json(PRICES) : new Response(`file ${new URL(r.url).pathname}`)) };
const env = { ASSETS, TELEGRAM_BOT_TOKEN: `1234567890:${'A'.repeat(35)}`, TELEGRAM_CHAT_ID: '111222333', ADMIN_PASSWORD: 'пароль:1' };
const realFetch = globalThis.fetch;
let sent, telegram;
beforeEach(() => { sent = []; telegram = () => Response.json({ ok: true }); globalThis.fetch = async (url, init) => { sent.push({ url, body: JSON.parse(init.body) }); return telegram(); }; });
afterEach(() => { globalThis.fetch = realFetch; });

const post = (body, headers = {}, e = env) => worker.fetch(new Request('https://stroyklimat.com/api/lead', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }), e);
const order = { type: 'order', phone: '050 123-45-67', name: 'Олена', items: [{ id: 'p1_fan_html', qty: 2, price: 1, title: 'підміна' }] };

test('phones are normalised, nonsense is refused', () => {
  for (const v of ['050 123 45 67', '+38 (050) 123-45-67', '80501234567', '380501234567']) assert.equal(normalizePhone(v), '+380501234567');
  assert.equal(normalizePhone('+48 600 700 800'), '+48600700800');
  for (const v of ['', '12345', '+380 50 123', 'abc', null]) assert.equal(normalizePhone(v), null);
});

test('an order reaches Telegram with our prices, not the ones from the browser', async () => {
  const res = await post(order), data = await res.json();
  assert.equal(res.status, 200); assert.match(data.number, /^SK-\d{4}-[0-9A-F]{4}$/);
  const { text } = sent[0].body;
  assert.match(text, /Вентилятор/); assert.match(text, /\+380501234567/); assert.match(text.replace(/\s/g, ' '), /Разом: 5 294 грн/); assert.doesNotMatch(text, /підміна/);
});

test('the installation tick reaches the manager', async () => {
  await post({ ...order, install: '1' }); assert.match(sent[0].body.text, /Потрібен монтаж/);
  await post(order); assert.doesNotMatch(sent[1].body.text, /монтаж/);
});

test('"price on request" goods are marked', async () => {
  await post({ ...order, items: [{ id: 'p1_fan_html', qty: 1 }, { id: 'p2_ask_html', qty: 1 }] });
  assert.match(sent[0].body.text, /ціна за запитом[\s\S]*\+ позиції за запитом/);
});

test('bad input is refused and nothing is sent', async () => {
  for (const [body, status] of [['{', 400], ['[]', 400], [{ ...order, type: 'constructor' }, 400], [{ ...order, phone: '123' }, 422], [{ ...order, items: [] }, 422], [{ ...order, items: [{ id: '__proto__' }, null] }, 422], [{ ...order, comment: 'x'.repeat(70000) }, 400]]) assert.equal((await post(body)).status, status, JSON.stringify(body).slice(0, 80));
  assert.equal((await post(order, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await post(order, { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await worker.fetch(new Request('https://stroyklimat.com/api/lead'), env)).status, 405);
  assert.equal(sent.length, 0);
});

test('bots in the hidden field get a polite answer, the manager gets nothing', async () => {
  assert.equal((await post({ ...order, website: 'http://spam' })).status, 200); assert.equal(sent.length, 0);
});

test('a lead is never reported as accepted when it was not delivered', async () => {
  telegram = () => new Response('', { status: 401 }); assert.equal((await post(order)).status, 502);
  telegram = () => { throw new Error('network'); }; assert.equal((await post(order)).status, 502);
  const res = await post(order, {}, { ASSETS }); assert.equal(res.status, 503); assert.equal((await res.json()).code, 'not_configured');
});

test('a value that is not a bot token never leaves the Worker', async () => {
  for (const bad of [{ TELEGRAM_BOT_TOKEN: 'some-password-17c' }, { TELEGRAM_CHAT_ID: 'some-password-17c' }]) {
    const res = await post(order, {}, { ...env, ...bad });
    assert.equal(res.status, 503); assert.equal((await res.json()).code, 'not_configured');
  }
  assert.equal(sent.length, 0);
});

const mailEnv = (send) => ({ ASSETS, LEAD_EMAIL_TO: 'shop@example.com', EMAIL: { send } });

test('without Telegram the lead goes to the shop by email', async () => {
  const mails = [];
  const res = await post({ ...order, name: 'Олена\r\nBcc: x@evil.example', comment: '<img src=x onerror=alert(1)>' }, {}, mailEnv(async (m) => { mails.push(m); return { messageId: '1' }; }));
  assert.equal(res.status, 200); assert.equal(mails.length, 1); assert.equal(sent.length, 0);
  const [m] = mails, { number } = await res.json();
  assert.equal(m.to, 'shop@example.com'); assert.equal(m.from.email, 'orders@stroyklimat.com');
  assert.ok(m.subject.includes(number)); assert.doesNotMatch(m.subject, /[\r\n]/);
  assert.match(m.text, /Вентилятор/); assert.match(m.html, /href="tel:\+380501234567"/); assert.doesNotMatch(m.html, /<img/);
});

test('email failure is not reported as success; one working channel is enough', async () => {
  const broken = async () => { throw Object.assign(new Error('no'), { code: 'E_SENDER_DOMAIN_NOT_AVAILABLE' }); };
  const res = await post(order, {}, mailEnv(broken)); assert.equal(res.status, 502); assert.equal((await res.json()).code, 'delivery');
  assert.equal((await post(order, {}, { ...env, ...mailEnv(broken) })).status, 200); assert.equal(sent.length, 1);
});

test('too many leads from one address are limited', async () => {
  const res = await post(order, { 'cf-connecting-ip': '1.2.3.4' }, { ...env, LEAD_LIMIT: { limit: async ({ key }) => ({ success: key !== '1.2.3.4' }) } });
  assert.equal(res.status, 429); assert.equal(sent.length, 0);
});

test('admin: closed without a secret, asks for the password, opens with it', async () => {
  const get = (path, password, e = env) => worker.fetch(new Request(`https://stroyklimat.com${path}`, password == null ? {} : { headers: { authorization: `Basic ${Buffer.from(`admin:${password}`).toString('base64')}` } }), e);
  assert.equal((await get('/admin/', 'x', { ASSETS })).status, 404);
  for (const path of ['/admin', '/admin/', '/admin.html', '/admin/js/admin.js']) { assert.equal((await get(path)).status, 401, path); assert.equal((await get(path, 'wrong')).status, 401, path); assert.equal((await get(path, 'пароль:1')).status, 200, path); }
  assert.equal((await get('/admin/', '')).status, 401);
});

test('old product links move permanently to the new address', async () => {
  const go = async (q) => { const r = await worker.fetch(new Request(`https://stroyklimat.com/product${q}`), env); return [r.status, new URL(r.headers.get('location')).pathname]; };
  assert.deepEqual(await go('?id=p2542763882_konditsioner_kanalnyj_daikin_html'), [301, '/product/konditsioner-kanalnyj-daikin-2542763882']);
  assert.deepEqual(await go('?id=//evil.example'), [302, '/catalog']); assert.deepEqual(await go(''), [302, '/catalog']);
});

test('a long estimate arrives whole: every line, by email and in Telegram', async () => {
  const prices = Object.fromEntries(Array.from({ length: 250 }, (_, i) => [`p${7000 + i}_part_html`, [`Повітровід оцинкований прямокутний, позиція №${i + 1}.`, 100 + i]]));
  const assets = { fetch: async () => Response.json(prices) }, mails = [];
  const items = Object.keys(prices).map((id) => ({ id, qty: 3 }));
  const res = await post({ ...order, items, comment: 'я'.repeat(1000) }, {}, { ...env, ASSETS: assets, LEAD_EMAIL_TO: 'shop@example.com', EMAIL: { send: async (m) => { mails.push(m); } } });
  assert.equal(res.status, 200);
  const chat = sent.map((s) => s.body.text);
  assert.ok(chat.length > 1); for (const t of chat) assert.ok(t.length <= 4096);
  for (const text of [mails[0].text, chat.join('\n')]) for (let i = 1; i <= 250; i += 1) assert.ok(text.includes(`№${i}.`), `line ${i} is missing`);
  assert.match(mails[0].text, /код 7000/);
});

test('an order that is too long is refused openly, not cut', async () => {
  const res = await post({ ...order, items: Array.from({ length: 301 }, () => ({ id: 'p1_fan_html', qty: 1 })) });
  assert.equal(res.status, 422); assert.equal((await res.json()).code, 'items'); assert.equal(sent.length, 0);
});

test('company details come with an invoice order only', async () => {
  await post({ ...order, payment: 'invoice', company: 'ТОВ «Ромашка», 12345678' }); assert.match(sent[0].body.text, /Компанія: ТОВ «Ромашка», 12345678/);
  await post({ ...order, payment: 'cod', company: 'ТОВ' }); assert.doesNotMatch(sent[1].body.text, /Компанія/);
});
