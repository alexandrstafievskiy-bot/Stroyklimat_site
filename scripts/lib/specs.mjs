// Finds the product's own column or row in the maker's table for the whole series.
// Strict on purpose: a wrong number is worse than no number, so any doubt means "no match".

const LOOKALIKE = { А: 'A', В: 'B', С: 'C', Е: 'E', Н: 'H', К: 'K', М: 'M', О: 'O', Р: 'P', Т: 'T', Х: 'X', У: 'Y', І: 'I', '×': 'X' };
const latin = (s) => s.toUpperCase().replace(/[АВСЕНКМОРТХУІ×]/g, (c) => LOOKALIKE[c]);
/** "GWH24AAD-K6 / WIFI" → words of letter and digit runs, so 150 never matches 1500 and VG never matches VGW. */
const words = (s) => latin(s).replace(/[()«»"',;*]/g, ' ').replace(/([/+])/g, ' $1 ').split(/\s+/).filter(Boolean).map((w) => (/^[/+]$/.test(w) ? w : (w.match(/\p{L}+|\d+/gu) ?? []).join(' '))).filter(Boolean);
const HARMLESS = /^(WIFI|WI FI|R 32|R 410 A?|INVERTER|INVERTOR|NEW|DC|INV|\/|\+|[А-ЯЄЇҐ]+)$/;

/** Length of the match (in characters) when `cell` names exactly the model in `title`, otherwise 0. */
export function sameModel(title, cell) {
  const t = words(title), raw = words(cell);
  const c = raw.filter((w) => !/^[/+]$/.test(w));
  const code = c.join(' ');
  if (!/\d/.test(code) || code.split(' ').length < 2 || code.length > 60) return 0;
  const tw = t.map((w, i) => [w, i]).filter(([w]) => !/^[/+]$/.test(w));
  for (let i = 0; i < tw.length; i += 1) {
    // the cell may glue or split words differently from the title: compare the joined runs
    let joined = '';
    for (let j = i; j < tw.length && joined.length < code.length; j += 1) {
      joined = joined ? `${joined} ${tw[j][0]}` : tw[j][0];
      if (joined !== code) continue;
      const next = t[tw[j][1] + 1]; // "800x500-4" must not be taken for "800x500-4 L3"
      return !next || HARMLESS.test(next) ? code.length : 0;
    }
  }
  return 0;
}

/** Rows with colspan / rowspan unfolded: every grid position holds its source cell. */
export function unfold(rows) {
  const grid = [];
  rows.forEach((row, y) => {
    grid[y] ??= []; let x = 0;
    for (const cell of row) {
      while (grid[y][x]) x += 1;
      for (let dy = 0; dy < cell[2] && y + dy < rows.length; dy += 1) for (let dx = 0; dx < cell[1]; dx += 1) (grid[y + dy] ??= [])[x + dx] = cell;
      x += cell[1];
    }
  });
  const width = Math.max(...grid.map((r) => r.length));
  return { grid: grid.map((r) => Array.from({ length: width }, (_, i) => r[i] ?? null)), width };
}

const uniq = (list) => list.filter((v, i) => v && list.indexOf(v) === i);
const blank = (v) => !v || /^[-–—.\s]*$/.test(v);

/** Rows with a section title only when something follows it. */
function done(rows, own) {
  const out = rows.filter((r, i) => r.length > 1 || rows[i + 1]?.length > 1);
  return out.filter((r) => r.length > 1).length > 1 ? { rows: out, own } : null;
}

/** { rows: [[name, value] or [section]], own: Set of source cells } for the product's model, or null. */
export function ownColumn(title, table) {
  const { grid, width } = unfold(table);
  if (grid.length < 2 || width < 2) return null;
  const hits = new Map();
  grid.forEach((row, y) => row.forEach((c, x) => { if (c && !hits.has(c)) { const len = sameModel(title, c[0]); if (len) hits.set(c, { len, y, x }); } }));
  if (!hits.size) return null;
  const best = Math.max(...[...hits.values()].map((h) => h.len));
  const top = [...hits.entries()].filter(([, h]) => h.len === best);
  if (top.length !== 1) return null;
  const [cell, { x, y }] = top[0];
  const out = [], own = new Set([cell]);
  if (x > 0 && y < 4 && grid.length - y > 2) { // models in the header, one per column
    // the model must sit in a row of models: its neighbours are codes too
    const first = grid[y].findIndex((c, i) => c && i > 0 && c !== grid[y][0] && /\d/.test(c[0]));
    if (first < 1 || first > x) return null;
    const cols = [...Array(cell[1]).keys()].map((i) => x + i);
    for (let r = y + 1; r < grid.length; r += 1) {
      const row = grid[r], seen = new Set(row.filter(Boolean));
      if (seen.size < 2) { const title = [...seen][0]?.[0]; if (title && title.length < 60) out.push([title]); continue; } // section title
      const name = uniq(row.slice(0, first).map((c) => c?.[0])).join(', ');
      const cells = cols.map((i) => row[i]);
      if (row.slice(0, first).some((c) => c && cells.includes(c))) continue;
      const vals = uniq(cells.filter((c, i) => cells.indexOf(c) === i).map((c) => c?.[0]));
      const value = vals.length < 2 ? vals[0] : cells.filter((c, i) => cells.indexOf(c) === i).map((c) => c?.[0] || '–').join(' / ');
      if (name && !blank(value)) { out.push([name, value]); cells.forEach((c) => own.add(c)); }
    }
    return done(out, own);
  }
  if (x < 2 && y > 0 && cell[2] === 1) { // models down the side, one per line
    const head = grid.findIndex((row) => row.some((c) => c && sameModelLike(c[0], cell[0]))) ;
    if (head < 1) return null;
    for (let i = x + cell[1]; i < width; i += 1) {
      const name = uniq(grid.slice(0, head).filter((row) => new Set(row.filter(Boolean)).size > 1).map((row) => row[i]?.[0])).join(', ');
      const value = grid[y][i]?.[0];
      if (name && !blank(value) && !out.some(([n]) => n === name)) { out.push([name, value]); own.add(grid[y][i]); }
    }
    return done(out, own);
  }
  return null;
}
/** Is this cell a sibling of the model cell (same pattern of letters and digits)? Used to find where the header ends. */
const shape = (s) => (words(s).join(' ').match(/\p{L}+|\d+/gu) ?? []).map((w) => (/\d/.test(w) ? '9' : 'A')).slice(0, 3).join('');
const sameModelLike = (a, b) => /\d/.test(a) && shape(a) === shape(b) && shape(a).length > 1;
