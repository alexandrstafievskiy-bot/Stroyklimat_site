// Connects a Telegram bot to the shop: checks the token, finds the chat, saves both as Cloudflare secrets.
// The token is never printed or written to disk. Creates undeployed versions only: the live site does not change.
//   node scripts/setup-telegram.mjs [--dry-run]
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

const API = process.env.TELEGRAM_API ?? 'https://api.telegram.org';
const DRY = process.argv.includes('--dry-run');
const WAIT_SECONDS = 180;

let muted = false;
const output = new Writable({ write(chunk, enc, done) { if (!muted) process.stdout.write(chunk, enc); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
const ask = (q) => rl.question(q);
async function askHidden(q) {
  process.stdout.write(q);
  muted = true;
  const v = (await rl.question('')).trim();
  muted = false;
  process.stdout.write(`(получено символов: ${v.length})\n`);
  return v;
}

async function telegram(token, method, params = {}) {
  try {
    const res = await fetch(`${API}/bot${token}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params), signal: AbortSignal.timeout(20_000) });
    return await res.json();
  } catch { return { ok: false, description: 'нет связи с Telegram' }; } // never surface the URL: it contains the token
}

const save = (name, value) => new Promise((resolve, reject) => {
  if (DRY) { console.log(`[dry-run] ${name}: ${value.length} символов`); resolve(); return; }
  const p = spawn('npx', ['--yes', 'wrangler@4.177.0', 'versions', 'secret', 'put', name, '--name', 'stroyklimat'], { stdio: ['pipe', 'ignore', 'pipe'], env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' } });
  let err = ''; p.stderr.on('data', (d) => { err += d; });
  p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`Cloudflare не сохранил ${name}: ${err.trim().slice(0, 400)}`))));
  p.stdin.end(value);
});

async function getBot() {
  for (;;) {
    const token = await askHidden('\n1. Вставьте токен бота от @BotFather (символы не видны) и нажмите Enter: ');
    if (!/^\d{6,12}:[\w-]{30,}$/.test(token)) { console.log('   Это не похоже на токен. Он выглядит так: 1234567890:AAE... и содержит около 45 символов.'); continue; }
    const me = await telegram(token, 'getMe');
    if (me.ok) { console.log(`   Токен работает. Бот: @${me.result.username}`); return { token, name: me.result.username }; }
    console.log(`   Telegram не принял токен: ${me.description}`);
  }
}

async function getChat({ token, name }) {
  console.log(`\n2. Откройте в Telegram https://t.me/${name} , нажмите «Старт» и отправьте боту любое сообщение.\n   Нужна группа? Добавьте бота в неё и напишите там /start. Жду...`);
  const refused = new Set(); let offset;
  const until = Date.now() + WAIT_SECONDS * 1000;
  while (Date.now() < until) {
    const r = await telegram(token, 'getUpdates', { timeout: 10, offset, allowed_updates: ['message', 'my_chat_member'] });
    if (!r.ok) { console.log(`   Telegram ответил: ${r.description}`); break; }
    for (const u of r.result) {
      offset = u.update_id + 1;
      const chat = (u.message ?? u.my_chat_member)?.chat;
      if (!chat || refused.has(chat.id)) continue;
      const title = chat.title || [chat.first_name, chat.last_name].filter(Boolean).join(' ') || chat.username || String(chat.id);
      if (/^(д|да|y|yes|)$/i.test((await ask(`   Присылать заявки в «${title}»? [Да/нет]: `)).trim())) return String(chat.id);
      refused.add(chat.id);
    }
  }
  for (;;) {
    const id = (await ask('   Чат не найден. Введите его номер вручную: ')).trim();
    if (/^-?\d{5,20}$/.test(id)) return id;
    console.log('   Номер чата состоит только из цифр, у групп впереди минус.');
  }
}

try {
  const bot = await getBot();
  const chat = await getChat(bot);
  console.log('\n3. Сохраняю в Cloudflare, это займёт несколько секунд...');
  await save('TELEGRAM_BOT_TOKEN', bot.token);
  await save('TELEGRAM_CHAT_ID', chat);
  console.log('\n=== ГОТОВО: Telegram подключён ===');
} catch (e) {
  console.error(`\nОшибка: ${e.message}`);
  process.exitCode = 1;
} finally { rl.close(); }
