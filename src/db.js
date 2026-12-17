import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from './config.js';

const DATA = path.resolve(config.dataDir);
fs.mkdirSync(DATA, { recursive: true, mode: 0o700 });
export const FILES_DIR = path.join(DATA, 'files');
fs.mkdirSync(FILES_DIR, { recursive: true, mode: 0o700 });

export const db = new DatabaseSync(path.join(DATA, 'app.db'));
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  pass_hash TEXT NOT NULL,
  credits INTEGER NOT NULL DEFAULT 0 CHECK (credits >= 0),
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  style_id TEXT NOT NULL,
  status TEXT NOT NULL,            -- queued | processing | done | failed
  input_file TEXT,
  output_file TEXT,
  error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS jobs_user ON jobs(user_id, created_at);

CREATE TABLE IF NOT EXISTS payments (
  ref TEXT PRIMARY KEY,            -- رقم العملية من البوابة (يمنع احتساب الدفعة مرتين)
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  credits INTEGER NOT NULL,
  provider TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
  sub_ref TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
`);

// صلاحية المدير محفوظة في قاعدة البيانات وتُمنح فقط من السيرفر (scripts/make-admin.js)
if (!db.prepare('PRAGMA table_info(users)').all().some(c => c.name === 'is_admin'))
  db.exec('ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0');

if (!db.prepare('PRAGMA table_info(users)').all().some(c => c.name === 'deleted_at'))
  db.exec('ALTER TABLE users ADD COLUMN deleted_at INTEGER');

// المعاينات المجانية (ادفع بعد ما تشوف النتيجة)
if (!db.prepare('PRAGMA table_info(users)').all().some(c => c.name === 'free_used'))
  db.exec('ALTER TABLE users ADD COLUMN free_used INTEGER NOT NULL DEFAULT 0');
for (const [c, def] of [['locked', 'INTEGER NOT NULL DEFAULT 0'], ['preview_file', 'TEXT']])
  if (!db.prepare('PRAGMA table_info(jobs)').all().some(x => x.name === c)) db.exec(`ALTER TABLE jobs ADD COLUMN ${c} ${def}`);
db.exec('CREATE TABLE IF NOT EXISTS free_usage (ip TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (ip, day))');

// تأكيد الإيميل واستعادة كلمة المرور
if (!db.prepare('PRAGMA table_info(users)').all().some(c => c.name === 'email_verified'))
  db.exec('ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0');
db.exec(`CREATE TABLE IF NOT EXISTS email_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,                -- reset | verify
  expires_at INTEGER NOT NULL,
  used INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);`);

// أسرار داخلية تُنشأ تلقائياً مرة واحدة وتُحفظ في قاعدة البيانات
export function secret(name) {
  const row = db.prepare('SELECT v FROM meta WHERE k = ?').get('secret:' + name);
  if (row) return row.v;
  const v = crypto.randomBytes(32).toString('base64url');
  db.prepare('INSERT OR IGNORE INTO meta (k, v) VALUES (?, ?)').run('secret:' + name, v);
  return db.prepare('SELECT v FROM meta WHERE k = ?').get('secret:' + name).v;
}

// أعمدة الأدوات الجديدة
for (const [c, def] of [['tool', "TEXT NOT NULL DEFAULT 'edit'"], ['params', 'TEXT'], ['cost', 'INTEGER NOT NULL DEFAULT 1']])
  if (!db.prepare('PRAGMA table_info(jobs)').all().some(x => x.name === c)) db.exec(`ALTER TABLE jobs ADD COLUMN ${c} ${def}`);

export const now = () => Date.now();

// تنفيذ عدة أوامر كوحدة واحدة
export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}
