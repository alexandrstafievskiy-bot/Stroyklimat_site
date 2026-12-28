// A small reader and writer of .xlsx files: one sheet of plain cells, no libraries.
// An .xlsx file is a zip archive with XML inside. Works in the browser and in Node (tests).

const enc = new TextEncoder(), dec = new TextDecoder();
const xml = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const unxml = (s) => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, num, name) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : num ? String.fromCodePoint(Number(num)) : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[name] ?? all)));

/** 0 → A, 25 → Z, 26 → AA */
export const columnName = (i) => { let s = ''; for (let n = i + 1; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
const columnIndex = (ref) => [...ref].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

/* ---------- zip ---------- */
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

function zip(files) {
  const chunks = [], central = []; let offset = 0;
  for (const [name, text] of files) {
    const n = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const head = (sig, size) => { const v = new DataView(new ArrayBuffer(size)); v.setUint32(0, sig, true); return v; };
    const local = head(0x04034b50, 30), dir = head(0x02014b50, 46);
    const common = (v, at) => { v.setUint16(at, 20, true); v.setUint16(at + 2, 0x0800, true); v.setUint16(at + 8, 0x21, true); v.setUint32(at + 10, crc, true); v.setUint32(at + 14, data.length, true); v.setUint32(at + 18, data.length, true); v.setUint16(at + 22, n.length, true); };
    common(local, 4); dir.setUint16(4, 20, true); common(dir, 6); dir.setUint32(42, offset, true);
    chunks.push(new Uint8Array(local.buffer), n, data); central.push(new Uint8Array(dir.buffer), n);
    offset += 30 + n.length + data.length;
  }
  const size = central.reduce((s, c) => s + c.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, offset, true);
  const all = [...chunks, ...central, new Uint8Array(end.buffer)], out = new Uint8Array(all.reduce((s, c) => s + c.length, 0));
  let at = 0; for (const c of all) { out.set(c, at); at += c.length; }
  return out;
}

const MAX_UNPACKED = 40_000_000; // a price list is far below this; stops a broken or hostile archive
async function unzip(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let e = bytes.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not-xlsx');
  const files = new Map(); let at = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    if (v.getUint32(at, true) !== 0x02014b50) throw new Error('not-xlsx');
    const n = v.getUint16(at + 28, true), name = dec.decode(bytes.subarray(at + 46, at + 46 + n));
    files.set(name, { method: v.getUint16(at + 10, true), packed: v.getUint32(at + 20, true), size: v.getUint32(at + 24, true), local: v.getUint32(at + 42, true) });
    at += 46 + n + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return async (name) => {
    const f = files.get(name); if (!f) return null;
    if (f.size > MAX_UNPACKED) throw new Error('too-big');
    const start = f.local + 30 + v.getUint16(f.local + 26, true) + v.getUint16(f.local + 28, true), data = bytes.subarray(start, start + f.packed);
    if (f.method === 0) return dec.decode(data);
    if (f.method !== 8) throw new Error('not-xlsx');
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
}

/* ---------- writing ---------- */
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF5D7681"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0D2C36"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDBE8FB"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFC9D4D8"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/><xf numFmtId="164" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/**
 * columns: [{ name, width, kind: 'info' | 'number' | 'choice', options?, hidden? }], rows: arrays of values.
 * 'info' cells are grey, the two others sit on a pale blue ground: these are the ones to edit.
 */
export function writeXlsx({ sheet, columns, rows }) {
  const style = { info: 2, number: 3, choice: 4 }, last = columnName(columns.length - 1), end = rows.length + 1;
  const cell = (v, c, r, s) => { const ref = `${columnName(c)}${r}`; return v === null || v === undefined || v === '' ? `<c r="${ref}" s="${s}"/>` : typeof v === 'number' ? `<c r="${ref}" s="${s}"><v>${v}</v></c>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`; };
  const choices = columns.map((c, i) => [c, i]).filter(([c]) => c.options);
  const data = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${last}${end}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${columns.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width}" customWidth="1"${c.hidden ? ' hidden="1"' : ''}/>`).join('')}</cols><sheetData><row r="1">${columns.map((c, i) => cell(c.name, i, 1, 1)).join('')}</row>${rows.map((row, r) => `<row r="${r + 2}">${row.map((v, c) => cell(v, c, r + 2, style[columns[c].kind])).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${last}${end}"/>${choices.length ? `<dataValidations count="${choices.length}">${choices.map(([c, i]) => `<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${columnName(i)}2:${columnName(i)}${end}"><formula1>"${xml(c.options.join(','))}"</formula1></dataValidation>`).join('')}</dataValidations>` : ''}<ignoredErrors><ignoredError sqref="A2:A${end}" numberStoredAsText="1"/></ignoredErrors></worksheet>`;
  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PKG = 'http://schemas.openxmlformats.org/package/2006', TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  return zip([
    ['[Content_Types].xml', `${H}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${TYPE}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${TYPE}.styles+xml"/></Types>`],
    ['_rels/.rels', `${H}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}"><sheets><sheet name="${xml(sheet)}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${xml(sheet)}'!$A$1:$${last}$${end}</definedName></definedNames></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ['xl/worksheets/sheet1.xml', data],
  ]);
}

/* ---------- reading ---------- */
// Programs differ: Excel keeps texts in a shared list, others write them in the cell, some add a prefix to every tag.
const tag = (name, flags = 'g') => new RegExp(`<(?:\\w+:)?${name}\\b([^>]*?)(?:/>|>([\\s\\S]*?)</(?:\\w+:)?${name}>)`, flags);
const attr = (s, name) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(s)?.[1];
const plain = (s) => unxml([...String(s ?? '').replace(tag('rPh'), '').matchAll(tag('t'))].map((m) => m[2] ?? '').join(''));

/** All sheets as arrays of rows; a cell is a string, a number, a boolean, null (empty) or { error }. */
export async function readXlsx(bytes) {
  const open = await unzip(bytes), book = await open('xl/workbook.xml');
  if (!book) throw new Error('not-xlsx');
  const targets = new Map([...((await open('xl/_rels/workbook.xml.rels')) ?? '').matchAll(tag('Relationship'))].map((m) => [attr(m[1], 'Id'), attr(m[1], 'Target')]));
  const shared = [...((await open('xl/sharedStrings.xml')) ?? '').matchAll(tag('si'))].map((m) => plain(m[2]));
  const sheets = [];
  for (const m of book.matchAll(tag('sheet'))) {
    const target = targets.get(attr(m[1], 'r:id') ?? attr(m[1], '\\w+:id'));
    const body = target && await open(target.startsWith('/') ? target.slice(1) : `xl/${target}`);
    if (!body) continue;
    const rows = []; let r = -1;
    for (const row of body.matchAll(tag('row'))) {
      r = Number(attr(row[1], 'r') ?? r + 2) - 1; const cells = []; let c = -1;
      for (const x of (row[2] ?? '').matchAll(tag('c'))) {
        const ref = /^[A-Z]+/.exec(attr(x[1], 'r') ?? ''); c = ref ? columnIndex(ref[0]) : c + 1;
        const type = attr(x[1], 't') ?? 'n', v = tag('v', '').exec(x[2] ?? '')?.[2];
        cells[c] = type === 'inlineStr' ? plain(tag('is', '').exec(x[2] ?? '')?.[2]) : v === undefined ? (/<(?:\w+:)?f\b/.test(x[2] ?? '') ? { error: 'formula' } : null) : type === 's' ? shared[Number(v)] ?? null : type === 'str' ? unxml(v) : type === 'b' ? v === '1' : type === 'e' ? { error: unxml(v) } : Number(v);
      }
      rows[r] = Array.from(cells, (v) => v ?? null);
    }
    sheets.push({ name: unxml(attr(m[1], 'name') ?? ''), rows: Array.from(rows, (x) => x ?? []) });
  }
  return sheets;
}
