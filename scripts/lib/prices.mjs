// Prices and stock changed through the Excel page live apart from the catalogue, in site/site_data/prices.json:
//   { "2542764048": { "price": 360 }, "2542763882": { "price": 45500, "stock": 0 } }
// The key is the product code. Only these two fields can be changed this way: titles, photos and texts cannot.
export const PRICES_FILE = 'site/site_data/prices.json';
export const MAX_PRICE = 10_000_000;

export const validPrice = (v) => Number.isInteger(v) && v >= 0 && v <= MAX_PRICE;
export const validStock = (v) => v === 0 || v === 1;

export function parseOverlay(text) {
  const data = JSON.parse(text || '{}');
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('prices.json: an object is expected');
  for (const [code, x] of Object.entries(data)) {
    if (!/^\d+$/.test(code) || !x || typeof x !== 'object') throw new Error(`prices.json: bad entry ${code}`);
    if ('price' in x && !validPrice(x.price)) throw new Error(`prices.json: bad price of ${code}`);
    if ('stock' in x && !validStock(x.stock)) throw new Error(`prices.json: bad stock of ${code}`);
  }
  return data;
}

/** One product per line, sorted by code: the history of the file stays readable. */
export const formatOverlay = (data) => { const keys = Object.keys(data).sort(); return keys.length ? `{\n${keys.map((k) => `${JSON.stringify(k)}: ${JSON.stringify(data[k])}`).join(',\n')}\n}\n` : '{}\n'; };

/** Puts changed prices over the catalogue. Each product keeps `base`: what the catalogue itself says. */
export function applyOverlay(products, overlay) {
  for (const p of products) {
    p.base = { price: p.price, stock: p.inStock ? 1 : 0 };
    const x = overlay[p.code];
    if (x && 'price' in x) p.price = x.price;
    if (x && 'stock' in x) p.inStock = x.stock === 1;
  }
  return products;
}

/** changes: [[code, price | null, stock | null]]. base: Map code → { price, stock }. Values equal to the catalogue are dropped. */
export function mergeOverlay(overlay, changes, base) {
  const next = structuredClone(overlay);
  for (const [code, price, stock] of changes) {
    const own = base.get(code), x = { ...next[code] };
    if (price !== null) { if (price === own.price) delete x.price; else x.price = price; }
    if (stock !== null) { if (stock === own.stock) delete x.stock; else x.stock = stock; }
    if (Object.keys(x).length) next[code] = x; else delete next[code];
  }
  return next;
}
