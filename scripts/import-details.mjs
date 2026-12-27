// Turns saved product pages of the old shop (stroyklimat.net) into site/site_data/details.json.
// Usage: node scripts/import-details.mjs <folder with <product code>.html files>
// Products that share one description text share the parsed block, so pages missing from the folder are covered too.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readPage } from './lib/source-page.mjs';

const folder = process.argv[2];
if (!folder) { console.error('Usage: node scripts/import-details.mjs <folder>'); process.exit(1); }
const root = new URL('../site/site_data/', import.meta.url);
const list = JSON.parse(await readFile(new URL('catalog.json', root), 'utf8'));
const have = new Set((await readdir(folder)).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)));
const codeOf = (x) => /^p(\d+)/.exec(String(x.id))?.[1];

const texts = [], index = new Map(), byText = new Map(), items = {}, diff = [];
const keep = (blocks) => { const key = JSON.stringify(blocks); if (!index.has(key)) index.set(key, texts.push(blocks) - 1); return index.get(key); };
for (const x of list) {
  const code = codeOf(x);
  if (!have.has(code)) continue;
  const page = readPage(await readFile(join(folder, `${code}.html`), 'utf8'));
  const unit = /₴\s*\/\s*(.+)$/.exec(page.priceText)?.[1]?.trim() ?? '';
  const t = page.desc.length ? keep(page.desc) : undefined;
  items[code] = { ...(unit && unit !== 'шт.' && unit !== 'послуга' ? { u: unit } : {}), ...(page.attrs.length ? { a: page.attrs } : {}), ...(t === undefined ? {} : { t }) };
  if (t !== undefined && !byText.has(x.description)) byText.set(x.description, t);
  const stock = page.stock ? (/в наявності|готово/i.test(page.stock) ? 'in_stock' : 'other') : '';
  if (Math.abs(page.price - (Number(x.price_uah) || 0)) > 1 || (stock === 'in_stock') !== (x.stock === 'in_stock')) diff.push([code, x.title, x.price_uah, page.priceText, x.stock, page.stock]);
}
let shared = 0;
for (const x of list) { const code = codeOf(x); if (!items[code] && byText.has(x.description)) { items[code] = { t: byText.get(x.description) }; shared += 1; } }
await writeFile(new URL('details.json', root), `${JSON.stringify({ texts, items })}\n`);
console.log(`${Object.keys(items).length} of ${list.length} products (${shared} by the same text), ${texts.length} texts, ${texts.flat().filter((b) => b.t).length} tables`);
if (diff.length) console.log(`Price or stock differs from catalog.json: ${diff.length}\n${diff.map((d) => d.join(' | ')).join('\n')}`);
