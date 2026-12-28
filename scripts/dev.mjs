// Local server: runs the real Worker code over dist/, the way Cloudflare does. Secrets come from .dev.vars.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize as clean } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../worker/index.mjs';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = Number(process.env.PORT) || 8788;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const csp = /Content-Security-Policy: (.+)/.exec(await readFile(join(DIST, '_headers'), 'utf8'))[1];

export const ASSETS = { async fetch(req) {
  const url = new URL(req.url), path = clean(decodeURIComponent(url.pathname));
  if (path !== '/' && /\.html$/.test(path)) return Response.redirect(new URL(path.replace(/(\/index)?\.html$/, '') || '/', url).href, 307);
  for (const f of path.endsWith('/') ? [`${path}index.html`] : extname(path) ? [path, `${path}.html`] : [`${path}.html`]) {
    try { return new Response(await readFile(join(DIST, f)), { headers: { 'content-type': MIME[extname(f)] ?? 'application/octet-stream', ...(path.startsWith('/admin') ? {} : { 'content-security-policy': csp }) } }); } catch { /* try the next name */ }
  }
  if (path === '/admin') return Response.redirect(new URL('/admin/', url).href, 307);
  return new Response(await readFile(join(DIST, '404.html')), { status: 404, headers: { 'content-type': MIME['.html'] } });
} };

const vars = Object.fromEntries((await readFile(join(DIST, '..', '.dev.vars'), 'utf8').catch(() => '')).split('\n').map((l) => /^(\w+)\s*=\s*"?(.*?)"?\s*$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]));

// PRINT_LEADS=1: leads are printed here instead of being sent, to try the checkout safely.
if (process.env.PRINT_LEADS) vars.LEAD_EMAIL_TO = 'local';
const EMAIL = { send: async (m) => { console.log(`\n--- email: ${m.subject} ---\n${m.text}\n`); return { messageId: 'local' }; } };

for (const k of ['ADMIN_PASSWORD', 'TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID', 'GITHUB_TOKEN', 'GITHUB_REPO', 'GITHUB_API']) if (process.env[k]) vars[k] = process.env[k];

createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const request = new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined });
  const r = await worker.fetch(request, { ...vars, ASSETS, EMAIL });
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
