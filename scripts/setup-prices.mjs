// Connects the price page (/admin/) to GitHub: checks the key, saves it as a Cloudflare secret.
// The key is never printed or written to disk. Creates an undeployed version only: the live site does not change.
//   node scripts/setup-prices.mjs [--dry-run]
import { spawn } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

const API = process.env.GITHUB_API ?? 'https://api.github.com';
const REPO = 'alexandrstafievskiy-bot/Stroyklimat_site';
// GitHub fills the form from the address: name, owner, a year, the right to save files.
const NEW_KEY = `https://github.com/settings/personal-access-tokens/new?name=stroyklimat-prices&target_name=${REPO.split('/')[0]}&expires_in=365&contents=write`;
const DRY = process.argv.includes('--dry-run');

/** Wrangler needs Node 22.19 or newer. Returns the folder of a suitable one: this Node, or the newest installed with nvm. */
async function nodeFolder() {
  const parts = (v) => v.replace(/^v/, '').split('.').map(Number);
  const fits = ([major, minor]) => major > 22 || (major === 22 && minor >= 19);
  if (fits(parts(process.version))) return dirname(process.execPath);
  const root = join(process.env.NVM_DIR ?? join(homedir(), '.nvm'), 'versions', 'node');
  const found = (await readdir(root).catch(() => [])).filter((v) => /^v\d+\.\d+\.\d+$/.test(v) && fits(parts(v)))
    .sort((a, b) => { const [x, y] = [parts(a), parts(b)]; return y[0] - x[0] || y[1] - x[1] || y[2] - x[2]; });
  return found.length ? join(root, found[0], 'bin') : null;
}
const bin = await nodeFolder();
if (!bin) { console.error('Нужен Node 22.19 или новее. Скачайте его на https://nodejs.org и запустите команду ещё раз.'); process.exit(1); }

let muted = false;
const output = new Writable({ write(chunk, enc, done) { if (!muted) process.stdout.write(chunk, enc); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
async function askHidden(q) {
  process.stdout.write(q);
  muted = true;
  const v = (await rl.question('')).trim();
  muted = false;
  process.stdout.write(`(получено символов: ${v.length})\n`);
  return v;
}

async function github(key, path, init = {}) {
  try {
    return await fetch(`${API}/repos/${REPO}${path}`, { ...init, headers: { authorization: `Bearer ${key}`, accept: 'application/vnd.github+json', 'user-agent': 'price-list-setup' }, signal: AbortSignal.timeout(20_000) });
  } catch { return null; }
}

/** Asks GitHub to create a file object. It belongs to no branch, so nothing changes, but it needs the same right as saving prices. */
async function check(key) {
  const repo = await github(key, '');
  if (!repo) return 'нет связи с GitHub. Проверьте интернет и попробуйте ещё раз.';
  if (repo.status === 401) return 'GitHub не принял ключ. Скопируйте его ещё раз целиком.';
  if (!repo.ok) return `ключ не видит репозиторий ${REPO}. При создании ключа выберите именно его.`;
  const write = await github(key, '/git/blobs', { method: 'POST', body: JSON.stringify({ content: '{}\n', encoding: 'utf-8' }) });
  return write?.ok ? '' : 'ключ может только читать. В настройках ключа поставьте Contents: Read and write.';
}

const save = (name, value) => new Promise((resolve, reject) => {
  if (DRY) { console.log(`[dry-run] ${name}: ${value.length} символов`); resolve(); return; }
  const p = spawn('npx', ['--yes', 'wrangler@4.177.0', 'versions', 'secret', 'put', name, '--name', 'stroyklimat'], { stdio: ['pipe', 'ignore', 'pipe'], env: { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH}`, WRANGLER_HIDE_BANNER: 'true', WRANGLER_SEND_METRICS: 'false' } });
  let err = ''; p.stderr.on('data', (d) => { err += d; });
  p.on('error', (e) => reject(new Error(`не удалось запустить wrangler: ${e.message}`)));
  p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`Cloudflare не сохранил ${name}: ${err.trim().slice(0, 400)}`))));
  p.stdin.end(value);
});

try {
  console.log(`\nКлюч нужен, чтобы страница цен могла сохранять изменения.

  1. Войдите на github.com как ${REPO.split('/')[0]} и откройте ссылку, почти всё в ней уже заполнено:
     ${NEW_KEY}
  2. Repository access: Only select repositories, выберите ${REPO.split('/')[1]}.
  3. Внизу Generate token, скопируйте ключ. GitHub покажет его один раз.`);
  let key;
  for (;;) {
    key = await askHidden('\nВставьте ключ (символы не видны) и нажмите Enter: ');
    if (!/^(github_pat_|ghp_)\w{30,}$/.test(key)) { console.log('   Это не похоже на ключ GitHub. Он начинается с github_pat_'); continue; }
    const trouble = await check(key);
    if (!trouble) break;
    console.log(`   Не подходит: ${trouble}`);
  }
  console.log('   Ключ подходит. Сохраняю в Cloudflare, это займёт несколько секунд...');
  await save('GITHUB_TOKEN', key);
  console.log('\n=== ГОТОВО: ключ сохранён ===\nНапишите об этом Claude: сайт нужно собрать ещё раз, чтобы он увидел ключ.');
} catch (e) {
  console.error(`\nОшибка: ${e.message}`);
  process.exitCode = 1;
} finally { rl.close(); }
