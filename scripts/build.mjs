// Builds the storefront into dist/. Input: site/site_data/catalog.json + web/. No dependencies.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, normalize } from './lib/catalog.mjs';
import { applyOverlay, parseOverlay } from './lib/prices.mjs';
import * as T from '../web/templates.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => join(ROOT, ...p);
const out = async (path, data) => { const f = at('dist', path); await mkdir(dirname(f), { recursive: true }); await writeFile(f, data); };
const read = (...p) => readFile(at(...p), 'utf8');

await rm(at('dist'), { recursive: true, force: true });

// details.json: specifications, price units and descriptions with their tables (scripts/import-details.mjs).
const details = JSON.parse(await read('site', 'site_data', 'details.json').catch(() => '{"texts":[],"items":{}}'));
const detailsOf = (raw) => { const d = details.items[/^p(\d+)/.exec(String(raw.id))?.[1]]; return d && { unit: d.u ?? '', attrs: d.a ?? [], blocks: details.texts[d.t] ?? null }; };
const products = JSON.parse(await read('site', 'site_data', 'catalog.json')).map((raw) => normalize(raw, detailsOf(raw)));
// Service prices under 1000 ₴ are per-metre rates; shown alone they mislead, so they become "price on calculation".
for (const p of products) if (p.cat === 'poslugy' && p.price < 1000 && !p.unit) p.price = 0;
// Prices and stock changed through the Excel page (/admin/) lie over the catalogue.
const overlayText = await read('site', 'site_data', 'prices.json').catch(() => '');
applyOverlay(products, parseOverlay(overlayText));
const slugs = new Set(products.map((p) => p.slug));
if (slugs.size !== products.length) throw new Error('Two products share one address (slug)');
const listed = [...products].sort((a, b) => (a.cat === 'poslugy') - (b.cat === 'poslugy') || b.inStock - a.inStock || !!b.price - !!a.price);

// Static files get a content hash in the name, so they can be cached for a year.
const hashed = async (name, data) => { const [, base, ext] = /^(.+)\.(\w+)$/.exec(name); const url = `/assets/${base}.${createHash('sha256').update(data).digest('hex').slice(0, 10)}.${ext}`; await out(url, data); return url; };
const assets = {
  css: await hashed('styles.css', await read('web', 'static', 'styles.css')),
  logo: await hashed('logo.svg', await read('web', 'static', 'logo.svg')),
  og: await hashed('og.png', await readFile(at('web', 'static', 'og.png')).catch(() => read('web', 'static', 'logo.svg'))),
  catalog: await hashed('catalog.json', JSON.stringify(listed.map((p) => [p.id, p.slug, p.title, p.price, p.inStock ? 1 : 0, p.photos[0][0], p.photos[0][1], p.cat, p.sub, p.brand, p.code, p.room, p.inverter ? 1 : 0, p.unit]))),
};
const module = async (name, deps = {}) => { let code = await read('web', 'static', name); for (const [from, to] of Object.entries(deps)) code = code.replaceAll(`'./${from}'`, `'${to}'`); return hashed(name, code); };
assets.app = await module('app.js');
const calc = await module('calc.js'), mesh = await module('mesh.js'), furnish = await module('furnish.js', { 'mesh.js': mesh });
const room3d = await module('room3d.js', { 'mesh.js': mesh, 'furnish.js': furnish });
assets.home = await module('home.js', { 'app.js': assets.app, 'calc.js': calc, 'room3d.js': room3d });
assets.catalogJs = await module('catalog.js', { 'app.js': assets.app });
assets.cartJs = await module('cart.js', { 'app.js': assets.app });

await out('data/prices.json', JSON.stringify(Object.fromEntries(products.map((p) => [p.id, [p.title, p.price]]))));

const urls = [];
const page = async (path, html, index = true) => { await out(path === '/' ? 'index.html' : `${path.slice(1)}.html`, html); if (index) urls.push(path); };
const reviews = JSON.parse(await read('web', 'reviews.json'));

await page('/', T.home({ products: listed, assets, reviews }));
await page('/catalog', T.listing({ products: listed, all: products, assets }));
for (const cat of CATEGORIES) {
  const inCat = listed.filter((p) => p.cat === cat.id);
  if (!inCat.length) continue;
  await page(`/catalog/${cat.id}`, T.listing({ products: inCat, all: products, cat, assets }));
  for (const sub of Object.keys(cat.subs)) {
    const list = inCat.filter((p) => p.sub === sub);
    if (list.length) await page(`/catalog/${cat.id}/${sub}`, T.listing({ products: list, all: products, cat, sub, assets }));
  }
}
for (const p of products) {
  const near = (x) => Math.abs(Math.log((x.price || 1) / (p.price || 1)));
  const similar = listed.filter((x) => x !== p && x.cat === p.cat && x.sub === p.sub).sort((a, b) => near(a) - near(b)).slice(0, 5);
  const z = p.size, fits = z ? listed.filter((x) => x.size && x !== p && x.size.table === z.table && x.size.part !== z.part && (z.d ? x.size.d === z.d && x.size.outer === z.outer && x.size.steel === z.steel : x.size.a === z.a && x.size.b === z.b)).slice(0, 5) : [];
  const family = p.size && products.filter((x) => x.size && x.size.table === p.size.table && x.size.part === p.size.part && x.size.steel === p.size.steel && (p.size.table !== 'round' || x.size.d !== 400 || x === p || x.size.thick !== p.size.thick)).sort((a, b) => (a.size.d ?? a.size.a) - (b.size.d ?? b.size.a) || (a.size.b ?? 0) - (b.size.b ?? 0));
  await page(`/product/${p.slug}`, T.product({ p, similar, sizes: family, fits, assets }));
}
const text = [['about', 'Про компанію', 'ТОВ «БІС 7»: проектування, постачання та монтаж вентиляції й кондиціонування з 2008 року.'], ['delivery', 'Доставка і оплата', 'Доставка Новою Поштою та Meest по Україні, самовивіз у Києві. Передоплата, післяплата, безготівковий рахунок.'], ['returns', 'Повернення та гарантія', 'Повернення й обмін протягом 14 днів, офіційна гарантія виробника.'], ['privacy', 'Політика конфіденційності', 'Які дані збирає STROYKLIMAT і як їх використовує.']];
for (const [id, title, description] of text) await page(`/${id}`, T.textPage({ path: `/${id}`, title, description, html: await read('web', 'pages', `${id}.html`), assets }));
await page('/rozrahunok', T.airPage({ assets }));
await page('/contacts', T.contactsPage({ html: await read('web', 'pages', 'contacts.html'), assets }));
await page('/testimonials', T.reviewsPage({ reviews, products, assets }));
await page('/cart', T.appPage({ path: '/cart', title: 'Кошик', mount: 'cart', assets, script: assets.cartJs }), false);
await page('/favorites', T.appPage({ path: '/favorites', title: 'Обране', mount: 'fav', assets, script: assets.cartJs }), false);
await page('/404', T.notFound({ assets }), false);

await out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${T.SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
await out('robots.txt', `User-agent: *\nDisallow: /admin/\nDisallow: /api/\nDisallow: /cart\nDisallow: /favorites\nSitemap: ${T.SITE}/sitemap.xml\n`);

const csp = ["default-src 'self'", "script-src 'self' https://www.googletagmanager.com https://static.cloudflareinsights.com", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com', "img-src 'self' data: https://images.prom.ua https://*.google-analytics.com https://*.googletagmanager.com", "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://cloudflareinsights.com", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"].join('; ');
await out('_headers', `/*\n  Content-Security-Policy: ${csp}\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/admin/*\n  ! Content-Security-Policy\n  X-Frame-Options: DENY\n`);

// The price page. The Worker asks for the password before serving anything under /admin/.
const sectionOf = (p) => { const c = CATEGORIES.find((x) => x.id === p.cat); return p.sub ? `${c.name}: ${c.subs[p.sub].toLowerCase()}` : c.name; };
await out('admin/index.html', (await read('web', 'admin', 'index.html')).replaceAll('{css}', assets.css).replaceAll('{logo}', assets.logo));
for (const f of ['prices.js', 'compare.js', 'xlsx.js', 'admin.css']) await out(`admin/${f}`, await read('web', 'admin', f));
await out('admin/data.json', JSON.stringify([...products].sort((a, b) => CATEGORIES.findIndex((c) => c.id === a.cat) - CATEGORIES.findIndex((c) => c.id === b.cat) || sectionOf(a).localeCompare(sectionOf(b), 'uk') || a.title.localeCompare(b.title, 'uk', { numeric: true })).map((p) => [p.code, p.title, sectionOf(p), p.base.price, p.base.stock])));
if (new Set(products.map((p) => p.code)).size !== products.length) throw new Error('Two products share one code');
// Which commit this build is made of. `prices` is the git name of prices.json: the price page compares it to see that its change is live.
const blob = Buffer.from(overlayText);
await out('data/version.json', JSON.stringify({ branch: process.env.WORKERS_CI_BRANCH || null, commit: process.env.WORKERS_CI_COMMIT_SHA || null, prices: createHash('sha1').update(`blob ${blob.length}\0`).update(blob).digest('hex') }));

// The first admin panel: it only ever saved to the browser it was opened in. Kept for its drafts.
await out('admin/old/index.html', await read('site', 'admin.html'));
await out('admin/old/js/admin.js', await read('site', 'js', 'admin.js'));
await out('admin/old/js/app.js', await read('site', 'js', 'app.js'));
await cp(at('site', 'assets'), at('dist', 'admin', 'old', 'assets'), { recursive: true });
await out('admin/old/site_data/catalog.json', await read('site', 'site_data', 'catalog.json'));

console.log(`dist/: ${products.length} products, ${urls.length} pages in sitemap`);
