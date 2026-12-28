// STROYKLIMAT backend (Cloudflare Worker).
//   POST /api/lead   order / callback / selection request → email and, if connected, Telegram
//   /admin/*         price page (Excel), behind a server-side password; saving is in prices.mjs
//   /product?id=…    old product links → permanent redirect to the new URL
// Everything else is a static file from dist/.
import { slugFromId } from '../scripts/lib/catalog.mjs';
import { handlePrices } from './prices.mjs';

const MAX_BODY = 64_000;
const MAX_ITEMS = 300;
const TYPES = { order: 'Замовлення', quick: 'Замовлення в 1 клік', callback: 'Передзвоніть мені', selection: 'Підбір обладнання' };
const DELIVERY = { np: 'Нова Пошта', meest: 'Meest ПОШТА', pickup: 'Самовивіз, Київ', kyiv: 'Доставка по Києву' };
const PAYMENT = { prepay: 'Передоплата', cod: 'Післяплата', invoice: 'Безготівковий рахунок' };

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const fail = (status, code, message) => json({ ok: false, code, message }, status);

const text = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uah = (n) => `${Math.round(n).toLocaleString('uk-UA')} грн`;

/** Ukrainian numbers become +380XXXXXXXXX; other international numbers must start with +. */
export function normalizePhone(raw) {
  const s = String(raw ?? '');
  const d = s.replace(/\D/g, '');
  if (/^0\d{9}$/.test(d)) return `+38${d}`;
  if (/^380\d{9}$/.test(d)) return `+${d}`;
  if (/^80\d{9}$/.test(d)) return `+3${d}`;
  if (s.trim().startsWith('+') && !d.startsWith('380') && d.length >= 9 && d.length <= 15) return `+${d}`;
  return null;
}

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(size); let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.byteLength; }
  try { const v = JSON.parse(new TextDecoder().decode(all)); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}

async function priceList(env, request) {
  const res = await env.ASSETS.fetch(new Request(new URL('/data/prices.json', request.url)));
  if (!res.ok) throw new Error(`prices.json: HTTP ${res.status}`);
  return res.json();
}

export function buildMessage(lead, number) {
  const lines = [`${TYPES[lead.type]} ${number}`, '', `Ім’я: ${lead.name || 'не вказано'}`, `Телефон: ${lead.phone}`];
  if (lead.city) lines.push(`Місто, відділення: ${lead.city}`);
  if (lead.delivery) lines.push(`Доставка: ${DELIVERY[lead.delivery]}`);
  if (lead.payment) lines.push(`Оплата: ${PAYMENT[lead.payment]}`);
  if (lead.company) lines.push(`Компанія: ${lead.company}`);
  if (lead.install) lines.push('Потрібен монтаж');
  if (lead.items.length) {
    lines.push('', 'Товари:');
    lead.items.forEach((i, n) => lines.push(`${n + 1}. ${i.title}${i.code ? `, код ${i.code}` : ''}`, `   ${i.qty} × ${i.price ? `${uah(i.price)}${i.qty > 1 ? ` = ${uah(i.price * i.qty)}` : ''}` : 'ціна за запитом'}`));
    lines.push('', `Разом: ${uah(lead.total)}${lead.items.some((i) => !i.price) ? ' + позиції за запитом' : ''}`);
  }
  if (lead.calc) lines.push('', `Розрахунок: ${lead.calc}`);
  if (lead.comment) lines.push('', `Коментар: ${lead.comment}`);
  if (lead.page) lines.push('', `Сторінка: ${lead.page}`);
  return lines.join('\n');
}

/** Telegram takes 4096 characters per message: a long order goes out as several, cut between lines. */
export function parts(message, limit = 4000) {
  const out = [''];
  for (const line of message.split('\n')) {
    if (out.at(-1).length + line.length + 1 > limit) out.push('');
    out[out.length - 1] += `${out.at(-1) ? '\n' : ''}${line}`;
  }
  return out;
}

async function handleLead(request, env) {
  if (request.method !== 'POST') return fail(405, 'method', 'Дозволено лише POST');
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return fail(403, 'origin', 'Запит з іншого сайту відхилено');
  if (!(request.headers.get('content-type') ?? '').startsWith('application/json')) return fail(415, 'type', 'Очікується JSON');

  if (env.LEAD_LIMIT) {
    const { success } = await env.LEAD_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? 'unknown' });
    if (!success) return fail(429, 'rate', 'Забагато заявок поспіль. Спробуйте за хвилину або зателефонуйте.');
  }

  const body = await readBody(request);
  if (!body) return fail(400, 'body', 'Не вдалося прочитати заявку');
  // Bots fill the hidden field. Answer as usual so they do not adapt.
  if (body.website) return json({ ok: true, number: 'SK-0' });

  if (!Object.hasOwn(TYPES, body.type)) return fail(400, 'type', 'Невідомий тип заявки');
  const phone = normalizePhone(body.phone);
  if (!phone) return fail(422, 'phone', 'Перевірте номер телефону: потрібні 10 цифр, наприклад 050 123 45 67');

  const wanted = Array.isArray(body.items) ? body.items : [];
  if (wanted.length > MAX_ITEMS) return fail(422, 'items', `У замовленні понад ${MAX_ITEMS} позицій. Надішліть кошторис листом на denis_bis@ukr.net або розділіть замовлення.`);
  if ((body.type === 'order' || body.type === 'quick') && !wanted.length) return fail(422, 'items', 'У замовленні немає товарів');

  // Titles and prices come from our own list, never from the browser.
  let items = [];
  if (wanted.length) {
    const prices = await priceList(env, request);
    items = wanted.filter((i) => i && Object.hasOwn(prices, String(i.id))).map((i) => {
      const [title, price] = prices[String(i.id)];
      return { code: /^p(\d+)/.exec(String(i.id))?.[1], title, price, qty: Math.min(9999, Math.max(1, Math.trunc(Number(i.qty)) || 1)) };
    });
    if (!items.length) return fail(422, 'items', 'Цих товарів уже немає в каталозі. Оновіть кошик.');
  }

  const pick = (v, map) => (Object.hasOwn(map, String(v)) ? v : null);
  const lead = {
    type: body.type, phone, items,
    name: text(body.name, 80), city: text(body.city, 160), comment: text(body.comment, 1000),
    calc: text(body.calc, 300), page: text(body.page, 200),
    delivery: pick(body.delivery, DELIVERY), payment: pick(body.payment, PAYMENT),
    company: body.payment === 'invoice' ? text(body.company, 160) : '',
    install: body.install === '1' || body.install === true,
    total: items.reduce((s, i) => s + i.price * i.qty, 0),
  };

  const kyivDate = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', day: '2-digit', month: '2-digit' }).format(new Date()).replace('/', '');
  const number = `SK-${kyivDate}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`;
  const channels = [emailChannel(env), telegramChannel(env)].filter(Boolean);
  if (!channels.length) {
    console.error('lead not sent: neither email nor Telegram is configured');
    return fail(503, 'not_configured', 'Залишився один крок: надішліть нам готовий лист. Контакти й деталі в ньому вже вписані.');
  }
  // One channel that worked is enough: the manager has the lead.
  const results = await Promise.all(channels.map((deliver) => deliver(lead, number)));
  if (!results.includes(true)) return fail(502, 'delivery', 'Не вдалося передати заявку автоматично. Надішліть готовий лист: контакти й деталі в ньому вже вписані.');
  return json({ ok: true, number });
}

// Each channel returns true only when the other side has accepted the message.
function emailChannel(env) {
  if (!env.EMAIL || !env.LEAD_EMAIL_TO) return null;
  return async (lead, number) => {
    const message = buildMessage(lead, number);
    const sum = lead.total ? `, ${uah(lead.total)}` : '';
    try {
      await env.EMAIL.send({
        to: env.LEAD_EMAIL_TO,
        from: { email: 'orders@stroyklimat.com', name: 'STROYKLIMAT, сайт' },
        subject: `${TYPES[lead.type]} ${number}${sum}`,
        text: message,
        html: `<div style="font:16px/1.5 Arial,sans-serif;color:#0d2c36">${escapeHtml(message).replaceAll(lead.phone, `<a href="tel:${lead.phone}"><b>${lead.phone}</b></a>`).replace(/ {3}/g, '&nbsp;&nbsp;&nbsp;').replace(/\n/g, '<br>')}</div>`,
      });
      return true;
    } catch (err) {
      console.error('email not sent:', err?.code ?? err?.name);
      return false;
    }
  };
}

function telegramChannel(env) {
  // The token goes into a URL on another server, so anything that is not a token (a mistyped password, say) must stay here.
  if (!/^\d{6,12}:[\w-]{30,}$/.test(env.TELEGRAM_BOT_TOKEN ?? '') || !/^(-?\d{5,20}|@\w{5,32})$/.test(env.TELEGRAM_CHAT_ID ?? '')) return null;
  return async (lead, number) => {
    try {
      for (const part of parts(buildMessage(lead, number))) {
        const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000),
          body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: part, link_preview_options: { is_disabled: true } }),
        });
        if (!res.ok) { console.error('telegram refused the lead: HTTP', res.status); return false; }
      }
      return true;
    } catch (err) {
      console.error('telegram unreachable:', err?.name);
      return false;
    }
  };
}

async function samePassword(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map((v) => crypto.subtle.digest('SHA-256', enc.encode(v))));
  const p = new Uint8Array(x), q = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < p.length; i++) diff |= p[i] ^ q[i];
  return diff === 0;
}

async function handleAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) return new Response('Not found', { status: 404 });
  const [scheme, encoded] = (request.headers.get('authorization') ?? '').split(' ');
  let password = '';
  if (scheme === 'Basic' && encoded) {
    try { password = new TextDecoder().decode(Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))).split(':').slice(1).join(':'); } catch { /* malformed header */ }
  }
  // Every try with a password counts, so it cannot be guessed at speed.
  if (encoded && env.ADMIN_LIMIT && !(await env.ADMIN_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? 'local' })).success) {
    return new Response('Забагато спроб. Зачекайте хвилину.', { status: 429, headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '60', 'cache-control': 'no-store' } });
  }
  if (!(await samePassword(password, env.ADMIN_PASSWORD))) {
    return new Response('Потрібен пароль', { status: 401, headers: { 'www-authenticate': 'Basic realm="STROYKLIMAT admin", charset="UTF-8"', 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  }
  if (new URL(request.url).pathname.startsWith('/admin/api/')) return handlePrices(request, env);
  const res = await env.ASSETS.fetch(request);
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'private, no-store');
  out.headers.set('x-robots-tag', 'noindex');
  return out;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/api/lead') return await handleLead(request, env);
      if (url.pathname.startsWith('/api/')) return fail(404, 'not_found', 'Немає такого методу');
      if (url.pathname === '/admin' || url.pathname === '/admin.html' || url.pathname.startsWith('/admin/')) {
        return await handleAdmin(url.pathname === '/admin.html' ? new Request(new URL('/admin/', url), request) : request, env);
      }
      if (url.pathname === '/product' || url.pathname === '/product.html') {
        const id = url.searchParams.get('id');
        const known = id && /^p\d+_[a-z0-9_]+$/i.test(id);
        return Response.redirect(new URL(known ? `/product/${slugFromId(id)}` : '/catalog', url).href, known ? 301 : 302);
      }
      return await env.ASSETS.fetch(request);
    } catch (err) {
      console.error('unhandled:', err?.stack ?? err);
      return url.pathname.startsWith('/api/') ? fail(500, 'server', 'Помилка сервера. Зателефонуйте нам, будь ласка.') : new Response('Server error', { status: 500 });
    }
  },
};
