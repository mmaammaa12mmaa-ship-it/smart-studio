import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { db, now } from './db.js';
import { config } from './config.js';

const scrypt = promisify(crypto.scrypt);
const SESSION_DAYS = 14;
export const COOKIE = config.prod ? '__Host-sid' : 'sid';

// ===== كلمات المرور: scrypt مع salt عشوائي =====
export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(pw, stored) {
  const [alg, s, k] = String(stored).split('$');
  if (alg !== 'scrypt' || !s || !k) return false;
  const expected = Buffer.from(k, 'base64');
  const key = await scrypt(pw, Buffer.from(s, 'base64'), expected.length, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(key, expected);
}

// هاش وهمي لمنع كشف وجود الإيميل من فرق التوقيت
let dummyHash = null;
export async function fakeVerify(pw) {
  dummyHash ??= await hashPassword('dummy-password-for-timing');
  await verifyPassword(pw, dummyHash);
  return false;
}

// ===== الجلسات: نخزن هاش التوكن فقط، وليس التوكن نفسه =====
const sha = t => crypto.createHash('sha256').update(t).digest('hex');

export function createSession(req, res, userId) {
  // تدوير الجلسة: نلغي أي جلسة قديمة على هذا المتصفح (حماية من Session fixation)
  const old = readCookie(req, COOKIE);
  if (old) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(old));
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = now() + SESSION_DAYS * 864e5;
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(sha(token), userId, expires);
  res.cookie(COOKIE, token, {
    httpOnly: true,
    secure: config.prod,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 864e5
  });
}

export function destroySession(req, res) {
  const t = readCookie(req, COOKIE);
  if (t) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(t));
  res.clearCookie(COOKIE, { path: '/', secure: config.prod, httpOnly: true, sameSite: 'lax' });
}

export function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function loadUser(req, _res, next) {
  req.user = null;
  const t = readCookie(req, COOKIE);
  if (t && t.length < 100) {
    const row = db.prepare(`SELECT u.id, u.email, u.name, u.credits, u.is_admin FROM sessions s JOIN users u ON u.id = s.user_id
                            WHERE s.token_hash = ? AND s.expires_at > ?`).get(sha(t), now());
    if (row) req.user = { id: row.id, email: row.email, name: row.name, credits: row.credits, isAdmin: row.is_admin === 1 };
  }
  next();
}

export const requireUser = (req, res, next) =>
  req.user ? next() : res.status(401).json({ error: 'سجّل الدخول أولاً' });

export const requireAdmin = (req, res, next) =>
  req.user?.isAdmin ? next() : res.status(404).json({ error: 'غير موجود' });

export function purgeExpiredSessions() {
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now());
}
