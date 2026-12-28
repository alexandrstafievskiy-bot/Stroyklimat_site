// Compares every page in dist/ with the source catalogue. Run after a build: node scripts/audit.mjs
// Checks: price, stock, code and title of each product on its page, in prices.json and in the browser catalogue;
// structured data; every internal link; every price table cell; duplicate ids and addresses.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
const root = new URL('..', import.meta.url).pathname, dist = join(root, 'dist');
const raw = JSON.parse(await readFile(join(root, 'site/site_data/catalog.json'), 'utf8'));
const overlay = JSON.parse(await readFile(join(root, 'site/site_data/prices.json'), 'utf8').catch(() => '{}')); // changed through the Excel page
const details = JSON.parse(await readFile(join(root, 'site/site_data/details.json'), 'utf8').catch(() => '{"items":{}}'));
const files = (await readdir(dist, { recursive: true })).filter((f) => !f.startsWith('.'));
const has = new Set(files.map((f) => `/${f}`));
const bad = []; const fail = (...x) => bad.push(x.join(' | '));
const digits = (s) => Number(String(s).replace(/[^\d]/g, ''));
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

const find = (re) => files.find((f) => re.test(f));
const rowsFile = JSON.parse(await readFile(join(dist, find(/catalog[^/]*\.json$/)), 'utf8'));
const rows = new Map((Array.isArray(rowsFile) ? rowsFile : Object.values(rowsFile).find(Array.isArray)).map((r) => [r[0], r]));
const prices = JSON.parse(await readFile(join(dist, find(/prices[^/]*\.json$/)), 'utf8'));
const slugs = new Set();
const pages = new Map();
for (const f of files.filter((x) => x.endsWith('.html') && !x.startsWith('admin'))) pages.set(`/${f.replace(/\.html$/, '').replace(/(^|\/)index$/, '$1')}`.replace(/(.)\/$/, '$1'), await readFile(join(dist, f), 'utf8'));

for (const x of raw) {
  const id = String(x.id), row = rows.get(id), code = /^p(\d+)/.exec(id)[1], full = Math.max(0, Math.round(Number(x.price_uah) || 0)), inStock = 'stock' in (overlay[code] ?? {}) ? overlay[code].stock === 1 : x.stock === 'in_stock';
  const unit = details.items[/^p(\d+)/.exec(id)[1]]?.u;
  const price = overlay[code]?.price ?? (row?.[7] === 'poslugy' && full < 1000 && !unit ? 0 : full); // a small service price is hidden until its unit (m², hour) is known
  if (!row) { fail('no row in the browser catalogue', id); continue; }
  if (slugs.has(row[1])) fail('address used twice', row[1]); slugs.add(row[1]);
  if (row[3] !== price) fail('catalogue price', id, row[3], price);
  if (!!row[4] !== inStock) fail('catalogue stock', id);
  const p = prices[id]; const known = Array.isArray(p) ? p.find((v) => typeof v === 'number') : typeof p === 'object' ? p?.price ?? p?.p : p;
  if ((known ?? 0) !== price && !(price === 0 && !known)) fail('checkout price', id, JSON.stringify(p), price);
  const html = pages.get(`/product/${row[1]}`);
  if (!html) { fail('no page', row[1]); continue; }
  const service = row[7] === 'poslugy', deal = /<div class="deal">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '';
  const shown = /class="price num">([^<]*)/.exec(deal)?.[1];
  if (price ? digits(shown) !== price : shown) fail('page price', id, shown, price);
  if (price && service !== /^від /.test(shown ?? '')) fail('"from" price', id, shown);
  const state = /<p class="state">([\s\S]*?)<\/p>/.exec(html)?.[1] ?? '';
  if (!service && /В наявності/.test(state) !== inStock) fail('page stock', id, state);
  if (!state.includes(/^p(\d+)/.exec(id)[1])) fail('page code', id);
  if (unesc(/<h1>([\s\S]*?)<\/h1>/.exec(html)[1]) !== row[2]) fail('page title', id);
  if (/undefined|NaN|\[object/.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) fail('broken value on page', id);
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).flat().find((v) => v['@type'] === 'Product');
  if (ld && price && Number(ld.offers?.price) !== price) fail('structured data price', id, ld.offers?.price);
  if (ld && price && /InStock/.test(ld.offers?.availability) !== inStock) fail('structured data stock', id, ld.offers?.availability);
}
let links = 0, cells = 0; const byId = new Map(raw.map((x) => [String(x.id), x]));
for (const [path, html] of pages) {
  for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    links += 1; const to = unesc(href).split(/[?#]/)[0].replace(/(.)\/$/, '$1');
    if (!pages.has(to) && !has.has(to) && !/^\/(api|admin)/.test(to)) fail('dead link', path, href);
  }
  for (const [, id, price, text] of html.matchAll(/data-cell="([^"]+)" data-price="(\d+)"[^>]*>([^<]*)</g)) {
    cells += 1; const x = byId.get(unesc(id));
    if (!x || (overlay[/^p(\d+)/.exec(String(x.id))[1]]?.price ?? Math.round(x.price_uah)) !== +price || digits(text) !== +price) fail('table price', path, id, price, text);
  }
  if ((html.match(/<h1[ >]/g) ?? []).length !== 1) fail('h1 count', path);
  if (!/\/(404|cart|favorites)$/.test(path) && (!/<title>[^<]{10,}/.test(html) || !/<meta name="description" content="[^"]{30,}/.test(html))) fail('title or description', path);
}
console.log(`${raw.length} products, ${pages.size} pages, ${links} internal links, ${cells} table prices checked`);
if (bad.length) { const kinds = {}; for (const b of bad) (kinds[b.split(' | ')[0]] ??= []).push(b); for (const [k, l] of Object.entries(kinds)) console.log(`FAIL ${k}: ${l.length}\n  ${l.slice(0, 6).join('\n  ')}`); process.exit(1); }
console.log('OK');
