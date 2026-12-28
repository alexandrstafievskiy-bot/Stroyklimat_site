// Saving prices from the Excel page. The changes become a commit in the repository, Cloudflare rebuilds the site from it.
//   GET  /admin/api/state    current changes, their history
//   POST /admin/api/prices   { base, changes: [[code, price | null, stock | null]] }
//   POST /admin/api/undo     { base }  takes back the last change
import { formatOverlay, mergeOverlay, parseOverlay, PRICES_FILE, validPrice, validStock } from '../scripts/lib/prices.mjs';

const MAX_BODY = 200_000;
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const fail = (status, code, message) => json({ ok: false, code, message }, status);
class Refusal extends Error { constructor(status, code, message) { super(message); Object.assign(this, { status, code }); } }

const toBase64 = (s) => { let b = ''; for (const x of new TextEncoder().encode(s)) b += String.fromCharCode(x); return btoa(b); };
const fromBase64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

function github(env) {
  const root = `${env.GITHUB_API ?? 'https://api.github.com'}/repos/${env.GITHUB_REPO}`;
  return async (path, init = {}) => {
    let res;
    try {
      res = await fetch(`${root}${path}`, { ...init, headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'price-list-page', ...(init.body ? { 'content-type': 'application/json' } : {}) }, signal: AbortSignal.timeout(15_000) });
    } catch (err) { console.error('github unreachable:', err?.name); throw new Refusal(502, 'github', 'GitHub не відповідає. Спробуйте за кілька хвилин, ціни не змінено.'); }
    if (res.status === 401) throw new Refusal(502, 'key', 'Ключ GitHub недійсний або закінчився. Потрібно ввести новий, ціни не змінено.');
    if (res.status === 403) throw new Refusal(502, 'key', 'Ключ GitHub не має права змінювати файли сайту. Ціни не змінено.');
    if (res.status === 409 || res.status === 422) throw new Refusal(409, 'stale', 'Поки ви працювали, ціни вже змінили. Оновіть сторінку й завантажте таблицю ще раз.');
    if (res.status === 404) return null;
    if (!res.ok) { console.error('github: HTTP', res.status); throw new Refusal(502, 'github', 'GitHub відповів помилкою. Ціни не змінено.'); }
    return res.json();
  };
}

const fileAt = async (gh, ref) => { const f = await gh(`/contents/${PRICES_FILE}?ref=${encodeURIComponent(ref)}`); return { sha: f?.sha ?? null, overlay: parseOverlay(f ? fromBase64(f.content) : '') }; };
const commit = (gh, branch, message, overlay, sha) => gh(`/contents/${PRICES_FILE}`, { method: 'PUT', body: JSON.stringify({ message, branch, content: toBase64(formatOverlay(overlay)), ...(sha ? { sha } : {}) }) });

/** Only what this page saved: other commits to the file are not the owner's business. Undo is offered for the newest commit alone. */
const history = (commits) => (commits ?? []).map((c, i) => ({ date: c.commit.committer.date, text: c.commit.message.split('\n')[0], undo: i === 0 })).filter((h) => h.text.startsWith('Ціни'));

const asset = async (env, url, path) => { const r = await env.ASSETS.fetch(new Request(new URL(path, url))); if (!r.ok) throw new Error(`asset ${path}: HTTP ${r.status}`); return r.json(); };

async function body(request, url) {
  // The browser sends the password by itself, so a request made by another site must not pass.
  if (request.headers.get('origin') !== url.origin || !/^application\/json\b/.test(request.headers.get('content-type') ?? '')) throw new Refusal(403, 'origin', 'Запит відхилено');
  const raw = await request.text();
  if (raw.length > MAX_BODY) throw new Refusal(413, 'too_big', 'Забагато змін за один раз');
  try { return JSON.parse(raw); } catch { throw new Refusal(400, 'bad_json', 'Некоректний запит'); }
}

export async function handlePrices(request, env) {
  const url = new URL(request.url), path = url.pathname.slice('/admin/api/'.length);
  try {
    const { branch } = await asset(env, url, '/data/version.json');
    const ready = Boolean(env.GITHUB_TOKEN && env.GITHUB_REPO && branch);
    if (path === 'state' && request.method === 'GET') {
      if (!ready) return json({ ok: true, ready, overlay: null, sha: null, history: [] });
      const gh = github(env);
      const [file, commits] = await Promise.all([fileAt(gh, branch), gh(`/commits?path=${encodeURIComponent(PRICES_FILE)}&sha=${encodeURIComponent(branch)}&per_page=10`)]);
      return json({ ok: true, ready, branch, ...file, history: history(commits) });
    }
    if (request.method !== 'POST' || !['prices', 'undo'].includes(path)) return fail(404, 'not_found', 'Немає такого методу');
    const data = await body(request, url);
    if (!ready) return fail(503, 'not_ready', 'Публікацію ще не підключено: немає ключа GitHub.');
    const gh = github(env), now = await fileAt(gh, branch);
    if ((data?.base ?? null) !== now.sha) throw new Refusal(409, 'stale', 'Поки ви працювали, ціни вже змінили. Оновіть сторінку й завантажте таблицю ще раз.');

    if (path === 'undo') {
      const [last] = (await gh(`/commits?path=${encodeURIComponent(PRICES_FILE)}&sha=${encodeURIComponent(branch)}&per_page=1`)) ?? [];
      const parent = last?.parents?.[0]?.sha;
      if (!parent) return fail(400, 'nothing', 'Немає змін, які можна скасувати');
      const before = await fileAt(gh, parent);
      if (formatOverlay(before.overlay) === formatOverlay(now.overlay)) return fail(400, 'nothing', 'Немає змін, які можна скасувати');
      const done = await commit(gh, branch, 'Ціни: скасовано останню зміну', before.overlay, now.sha);
      return json({ ok: true, sha: done.content.sha, overlay: before.overlay });
    }

    const items = await asset(env, url, '/admin/data.json');
    const base = new Map(items.map(([code, , , price, stock]) => [code, { price, stock }]));
    const seen = new Set();
    const good = Array.isArray(data.changes) && data.changes.length > 0 && data.changes.every((c) => Array.isArray(c) && c.length === 3 && base.has(c[0]) && !seen.has(c[0]) && seen.add(c[0]) && (c[1] === null || validPrice(c[1])) && (c[2] === null || validStock(c[2])) && (c[1] !== null || c[2] !== null));
    if (!good) return fail(400, 'bad_changes', 'У змінах є помилка. Оновіть сторінку й завантажте таблицю ще раз.');
    const next = mergeOverlay(now.overlay, data.changes, base);
    if (formatOverlay(next) === formatOverlay(now.overlay)) return fail(400, 'same', 'Ці ціни вже на сайті');
    const done = await commit(gh, branch, `Ціни через Excel, змін: ${data.changes.length}`, next, now.sha);
    return json({ ok: true, sha: done.content.sha, overlay: next });
  } catch (err) {
    if (err instanceof Refusal) return fail(err.status, err.code, err.message);
    console.error('prices:', err?.stack ?? err);
    return fail(500, 'server', 'Помилка сервера. Ціни не змінено.');
  }
}
