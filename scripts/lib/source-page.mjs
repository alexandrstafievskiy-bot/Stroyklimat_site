// Reads one product page of the old shop (stroyklimat.net): price, stock, specifications and the description
// with its real structure. The first export lost the tables: every cell became a line of plain text.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', deg: '°', sup2: '²', sup3: '³', plusmn: '±', times: '×', ndash: '–', mdash: '—', laquo: '«', raquo: '»', bull: '•', hellip: '…', divide: '÷', oslash: 'ø', Oslash: 'Ø', micro: 'µ', middot: '·', minus: '−', le: '≤', ge: '≥', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', reg: '®', trade: '™', copy: '©', frac12: '½', shy: '', ordm: 'º', asymp: '≈', Delta: 'Δ', Omega: 'Ω', alpha: 'α', eta: 'η' };
export const decode = (s) => s.replace(/&(#x[\da-f]+|#\d+|[a-z\d]+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENTITIES[e] ?? m));
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³' };
const tidy = (s) => decode(s).replace(/[\s\u00a0\u200b]+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();

const HIDDEN = new Set(['script', 'style', 'iframe', 'noscript', 'object']);
const BREAKS = new Set(['p', 'div', 'br', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'section', 'article', 'blockquote', 'hr', 'dl', 'dt', 'dd', 'center', 'pre', 'form', 'figure']);

/** Blocks: { h } heading, { p } paragraph, { l: [] } list, { t: [[cell]] } table; cell = [text, colspan, rowspan, isHeader]. */
export function blocks(markup) {
  const out = [];
  const tables = []; // open tables; a nested one is folded into the cell of the outer one
  let text = '', heading = 0, item = 0, hidden = 0, bold = 0, plain = 0;
  const cell = () => tables.at(-1)?.cell;
  const flush = () => {
    const line = tidy(text); text = '';
    const allBold = bold === 1 && plain === 0; bold = 0; plain = 0;
    if (!line) return;
    if (item) { const last = out.at(-1); const clean = line.replace(/^[•·\-–—*]\s*/, ''); if (last?.l && last.open) last.l.push(clean); else out.push({ l: [clean], open: true }); return; }
    if (/^[•·]\s*\S/.test(line)) { const last = out.at(-1); const clean = line.replace(/^[•·]\s*/, ''); if (last?.l) last.l.push(clean); else out.push({ l: [clean] }); return; }
    if (heading || (allBold && line.length < 90 && !/[.;,]$/.test(line))) out.push({ h: line.replace(/:$/, '') }); else out.push({ p: line });
  };
  const add = (s) => { if (cell()) cell().text += s; else { text += s; if (s.trim()) { if (strong) bold = 1; else plain += 1; } } };
  let strong = 0;
  for (const [, comment, close, name, attrs, chars] of markup.matchAll(/(<!--[\s\S]*?-->)|<(\/?)([a-z][a-z\d]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|([^<]+|<)/gi)) {
    if (comment) continue;
    const tag = name?.toLowerCase();
    if (!tag) { if (!hidden) add(chars); continue; }
    if (HIDDEN.has(tag)) { hidden += close ? -1 : 1; if (hidden < 0) hidden = 0; continue; }
    if (hidden) continue;
    if (tag === 'strong' || tag === 'b') { strong = Math.max(0, strong + (close ? -1 : 1)); continue; }
    if (tag === 'sup' || tag === 'sub') { if (tag === 'sup') (close ? endSup : startSup)(); continue; }
    if (tag === 'table') {
      if (!close) { if (!tables.length) flush(); tables.push({ rows: [], cell: null }); continue; }
      const t = tables.pop(); if (!t) continue;
      const rows = t.rows.map((r) => r.map((c) => [tidy(c.text), c.cs, c.rs, c.th]));
      const spans = rows.some((r) => r.some((c) => c[2] > 1)); // an empty line may be held open by a cell above it
      if (!spans) rows.splice(0, rows.length, ...rows.filter((r) => r.some((c) => c[0])));
      if (tables.length) { if (cell()) cell().text += ` ${rows.map((r) => r.map((c) => c[0]).join(' ')).join('; ')} `; } else if (rows.some((r) => r.some((c) => c[0]))) out.push({ t: rows });
      continue;
    }
    if (tables.length) {
      const t = tables.at(-1);
      if (tag === 'tr') { t.cell = null; if (!close) t.rows.push([]); }
      else if (tag === 'td' || tag === 'th') {
        if (close) t.cell = null;
        else { if (!t.rows.length) t.rows.push([]); const n = (k) => Math.min(40, Math.max(1, parseInt(new RegExp(`${k}\\s*=\\s*["']?(\\d+)`, 'i').exec(attrs)?.[1] ?? '1', 10))); t.cell = { text: '', cs: n('colspan'), rs: n('rowspan'), th: tag === 'th' ? 1 : 0 }; t.rows.at(-1).push(t.cell); }
      } else if (BREAKS.has(tag) && t.cell) t.cell.text += ' ';
      continue;
    }
    if (BREAKS.has(tag)) {
      flush();
      if (/^h[1-6]$/.test(tag)) heading = close ? 0 : 1;
      if (tag === 'li') item = close ? 0 : 1;
      if (tag === 'ul' || tag === 'ol') { const last = out.at(-1); if (last?.l) last.open = false; item = 0; }
    }
  }
  flush();
  for (const b of out) delete b.open;
  return out;

  function startSup() { add('\u0001'); }
  function endSup() {
    const fix = (s) => s.replace(/\s*\u0001([^\u0001]*)$/, (m, v) => (/^\s*[0-3]\s*$/.test(v) ? SUP[v.trim()] : ` ${v}`));
    if (cell()) cell().text = fix(cell().text); else text = fix(text);
  }
}

const inner = (s, open, tag) => { // the content of the element that starts at `open`
  const from = s.indexOf('>', open) + 1; let depth = 1;
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi'); re.lastIndex = from;
  for (let m; (m = re.exec(s));) { depth += m[1] ? -1 : 1; if (!depth) return s.slice(from, m.index); }
  return s.slice(from);
};

export function readPage(html) {
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return {}; } }).find((x) => x['@type'] === 'Product');
  const priceText = /data-qaid="product_price"[^>]*>([^<]*)</.exec(html)?.[1];
  const price = priceText ? Number(decode(priceText).replace(/[^\d,.]/g, '').replace(',', '.')) || 0 : 0;
  const attrs = [];
  const at = html.indexOf('data-qaid="characteristics_block"');
  if (at > 0) {
    const table = inner(html, html.lastIndexOf('<table', at), 'table');
    for (const row of table.split(/<tr\b/).slice(1)) {
      const name = /data-qaid="attribute_name"[^>]*>([\s\S]*?)<\/td>/.exec(row)?.[1], value = /data-qaid="attribute_value"[^>]*>([\s\S]*?)<\/td>/.exec(row)?.[1];
      if (name && value) attrs.push([tidy(name.replace(/<[^>]+>/g, ' ')), tidy(value.replace(/<[^>]+>/g, ' '))]);
    }
  }
  const d = html.indexOf('data-qaid="product_description"');
  return { name: ld?.name ? tidy(ld.name) : '', price, priceText: priceText ? tidy(priceText) : '', stock: tidy(/data-qaid="presence_data"[^>]*>([^<]*)</.exec(html)?.[1] ?? ''), attrs, desc: d > 0 ? blocks(inner(html, html.lastIndexOf('<div', d), 'div')) : [] };
}
