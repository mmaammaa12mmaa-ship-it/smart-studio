// ===== برنامج التسويق بالعمولة =====
// المسوّق يحصل على رابط: https://موقعك/?ref=CODE
// أي شخص يسجّل خلال 30 يوماً من فتح الرابط يُحسب عليه، ويأخذ المسوّق نسبة من كل دفعة يدفعها.
import crypto from 'node:crypto';
import { db, now, tx } from './db.js';
import { config } from './config.js';
import { readCookie } from './auth.js';

const env = process.env;
export const AFF = {
  rate: Math.min(90, Math.max(0, Number(env.AFFILIATE_RATE ?? 20))) / 100,      // 20% افتراضياً
  holdDays: Math.max(0, Number(env.AFFILIATE_HOLD_DAYS ?? 30)),                 // مدة الانتظار قبل السحب (لحماية من الاسترجاع)
  minPayout: Math.max(100, Number(env.AFFILIATE_MIN_PAYOUT ?? 2000)),          // أقل مبلغ للسحب بالسنت (2000 = 20$)
  recurringMonths: Math.max(0, Number(env.AFFILIATE_RECURRING_MONTHS ?? 12)),   // كم شهر يأخذ عمولة على تجديدات المشترك (0 = للأبد)
  cookieDays: 30
};
export const REF_COOKIE = 'ref';
export const METHODS = { bank: 'تحويل بنكي', wallet: 'محفظة إلكترونية', paypal: 'PayPal', other: 'طريقة أخرى' };

const CODE_RE = /^[A-Z0-9]{4,16}$/;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomCode = () => Array.from(crypto.randomBytes(8), b => ALPHABET[b % ALPHABET.length]).join('');

// ===== قاعدة البيانات =====
const cols = t => db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name);
if (!cols('users').includes('ref_code')) db.exec('ALTER TABLE users ADD COLUMN ref_code TEXT');
if (!cols('users').includes('referred_by')) db.exec('ALTER TABLE users ADD COLUMN referred_by INTEGER REFERENCES users(id)');
if (!cols('users').includes('ref_clicks')) db.exec('ALTER TABLE users ADD COLUMN ref_clicks INTEGER NOT NULL DEFAULT 0');
if (!cols('payments').includes('ext_ref')) db.exec('ALTER TABLE payments ADD COLUMN ext_ref TEXT');
db.exec(`
CREATE UNIQUE INDEX IF NOT EXISTS users_ref_code ON users(ref_code);
CREATE INDEX IF NOT EXISTS payments_ext ON payments(ext_ref);

CREATE TABLE IF NOT EXISTS commissions (
  id INTEGER PRIMARY KEY,
  affiliate_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  payment_ref TEXT NOT NULL UNIQUE,      -- دفعة واحدة = عمولة واحدة فقط
  amount INTEGER NOT NULL,               -- بالسنت
  status TEXT NOT NULL,                  -- pending | requested | paid | reversed
  available_at INTEGER NOT NULL,
  payout_id INTEGER REFERENCES payouts(id),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS commissions_aff ON commissions(affiliate_id, status);

CREATE TABLE IF NOT EXISTS payouts (
  id INTEGER PRIMARY KEY,
  affiliate_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  method TEXT NOT NULL,
  details_enc TEXT NOT NULL,             -- بيانات الحساب مشفرة
  status TEXT NOT NULL,                  -- requested | paid | rejected
  note TEXT,
  created_at INTEGER NOT NULL,
  processed_at INTEGER
);
`);

// ===== تشفير بيانات حساب السحب (AES-256-GCM) =====
function encKey() {
  const k = Buffer.from(env.PAYOUT_ENC_KEY || '', 'base64');
  if (k.length !== 32) throw new Error('PAYOUT_ENC_KEY must be 32 bytes base64');
  return k;
}
export function encrypt(text) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', encKey(), iv);
  const data = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), data].map(b => b.toString('base64')).join('.');
}
export function decrypt(blob) {
  try {
    const [iv, tag, data] = String(blob).split('.').map(s => Buffer.from(s, 'base64'));
    const d = crypto.createDecipheriv('aes-256-gcm', encKey(), iv); d.setAuthTag(tag);
    return Buffer.concat([d.update(data), d.final()]).toString('utf8');
  } catch { return '(تعذّر فك التشفير)'; }
}

// ===== رمز الإحالة =====
export function ensureRefCode(userId) {
  const u = db.prepare('SELECT ref_code FROM users WHERE id = ?').get(userId);
  if (u?.ref_code) return u.ref_code;
  for (let i = 0; i < 5; i++) {
    const code = randomCode();
    try { db.prepare('UPDATE users SET ref_code = ? WHERE id = ? AND ref_code IS NULL').run(code, userId); break; } catch { /* تكرار نادر، نحاول ثانية */ }
  }
  return db.prepare('SELECT ref_code FROM users WHERE id = ?').get(userId).ref_code;
}

// رمز مخصص للمؤثرين (من لوحة المدير)، مثل AHMED
export function setCustomCode(userId, code) {
  code = String(code || '').trim().toUpperCase();
  if (!CODE_RE.test(code)) return 'الرمز لازم يكون من 4 إلى 16 حرف إنجليزي أو رقم';
  const taken = db.prepare('SELECT id FROM users WHERE ref_code = ?').get(code);
  if (taken && taken.id !== userId) return 'الرمز مستخدم';
  db.prepare('UPDATE users SET ref_code = ? WHERE id = ?').run(code, userId);
  return null;
}

// ===== تتبع الزيارة من رابط الإحالة =====
// أول رابط فتحه الزائر هو الذي يُحسب (First click)، ولا يتغير بفتح روابط أخرى
export function captureRef(req, res, next) {
  const code = String(req.query?.ref || '').trim().toUpperCase();
  if (req.method === 'GET' && CODE_RE.test(code) && !readCookie(req, REF_COOKIE)) {
    const aff = db.prepare('SELECT id FROM users WHERE ref_code = ?').get(code);
    if (aff) {
      res.cookie(REF_COOKIE, code, { httpOnly: true, secure: config.prod, sameSite: 'lax', path: '/', maxAge: AFF.cookieDays * 864e5 });
      db.prepare('UPDATE users SET ref_clicks = ref_clicks + 1 WHERE id = ?').run(aff.id);
    }
  }
  next();
}

// عند التسجيل: نربط العميل الجديد بالمسوّق
export function attachReferral(req, res, userId) {
  const code = String(readCookie(req, REF_COOKIE) || '').toUpperCase();
  if (!CODE_RE.test(code)) return;
  const aff = db.prepare('SELECT id FROM users WHERE ref_code = ?').get(code);
  if (aff && aff.id !== userId) db.prepare('UPDATE users SET referred_by = ? WHERE id = ? AND referred_by IS NULL').run(aff.id, userId);
  res.clearCookie(REF_COOKIE, { path: '/' });
}

// ===== إنشاء العمولة عند كل دفعة (تُستدعى داخل نفس عملية حفظ الدفعة) =====
export function commissionFor(payment) {
  const cust = db.prepare('SELECT referred_by FROM users WHERE id = ?').get(payment.user_id);
  if (!cust?.referred_by || cust.referred_by === payment.user_id || AFF.rate <= 0) return;
  if (AFF.recurringMonths > 0) {
    const first = db.prepare('SELECT MIN(created_at) t FROM payments WHERE user_id = ?').get(payment.user_id).t ?? now();
    if (now() - first > AFF.recurringMonths * 30 * 864e5) return;
  }
  const amount = Math.floor(payment.amount * AFF.rate);
  if (amount <= 0) return;
  db.prepare(`INSERT OR IGNORE INTO commissions (affiliate_id, customer_id, payment_ref, amount, status, available_at, created_at)
              VALUES (?, ?, ?, ?, 'pending', ?, ?)`).run(cust.referred_by, payment.user_id, payment.ref, amount, now() + AFF.holdDays * 864e5, now());
}

// عند استرجاع المبلغ للعميل: تُلغى العمولة إذا لم تُصرف بعد
export function reverseByExtRef(extRef) {
  const p = db.prepare('SELECT ref FROM payments WHERE ext_ref = ?').get(extRef);
  if (!p) return;
  const r = db.prepare("UPDATE commissions SET status = 'reversed' WHERE payment_ref = ? AND status = 'pending'").run(p.ref);
  if (!r.changes) console.warn('[affiliate] refund after commission was requested/paid:', p.ref);
}

// ===== الأرصدة =====
export function summary(userId) {
  const q = (sql, ...a) => db.prepare(sql).get(...a).n;
  const t = now();
  return {
    code: ensureRefCode(userId),
    link: `${config.appUrl}/?ref=${ensureRefCode(userId)}`,
    rate: Math.round(AFF.rate * 100),
    holdDays: AFF.holdDays,
    minPayout: AFF.minPayout,
    recurringMonths: AFF.recurringMonths,
    currency: config.currency,
    clicks: q('SELECT ref_clicks n FROM users WHERE id = ?', userId),
    signups: q('SELECT COUNT(*) n FROM users WHERE referred_by = ?', userId),
    customers: q('SELECT COUNT(DISTINCT customer_id) n FROM commissions WHERE affiliate_id = ?', userId),
    pending: q("SELECT COALESCE(SUM(amount),0) n FROM commissions WHERE affiliate_id = ? AND status = 'pending' AND available_at > ?", userId, t),
    available: q("SELECT COALESCE(SUM(amount),0) n FROM commissions WHERE affiliate_id = ? AND status = 'pending' AND available_at <= ?", userId, t),
    requested: q("SELECT COALESCE(SUM(amount),0) n FROM commissions WHERE affiliate_id = ? AND status = 'requested'", userId),
    paid: q("SELECT COALESCE(SUM(amount),0) n FROM commissions WHERE affiliate_id = ? AND status = 'paid'", userId),
    commissions: db.prepare(`SELECT amount, status, available_at, created_at FROM commissions WHERE affiliate_id = ? ORDER BY created_at DESC LIMIT 50`).all(userId),
    payouts: db.prepare('SELECT id, amount, method, status, note, created_at, processed_at FROM payouts WHERE affiliate_id = ? ORDER BY created_at DESC LIMIT 30').all(userId)
  };
}

// ===== طلب سحب =====
export function requestPayout(userId, method, details) {
  if (!METHODS[method]) return { error: 'اختر طريقة السحب' };
  details = String(details || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();
  if (details.length < 5 || details.length > 500) return { error: 'اكتب بيانات الحساب كاملة (رقم الحساب أو المحفظة والاسم)' };
  return tx(() => {
    if (db.prepare("SELECT 1 FROM payouts WHERE affiliate_id = ? AND status = 'requested'").get(userId)) return { error: 'عندك طلب سحب قيد المراجعة' };
    const t = now();
    const ids = db.prepare("SELECT id, amount FROM commissions WHERE affiliate_id = ? AND status = 'pending' AND available_at <= ?").all(userId, t);
    const total = ids.reduce((s, c) => s + c.amount, 0);
    if (total < AFF.minPayout) return { error: 'رصيدك المتاح أقل من الحد الأدنى للسحب' };
    const p = db.prepare("INSERT INTO payouts (affiliate_id, amount, method, details_enc, status, created_at) VALUES (?, ?, ?, ?, 'requested', ?)")
      .run(userId, total, method, encrypt(details), t);
    const pid = Number(p.lastInsertRowid);
    const mark = db.prepare("UPDATE commissions SET status = 'requested', payout_id = ? WHERE id = ? AND status = 'pending'");
    for (const c of ids) mark.run(pid, c.id);
    return { ok: true, amount: total };
  });
}

// ===== المدير: تنفيذ أو رفض السحب =====
export function processPayout(id, action, note) {
  note = String(note || '').slice(0, 300);
  return tx(() => {
    const p = db.prepare("SELECT id FROM payouts WHERE id = ? AND status = 'requested'").get(id);
    if (!p) return 'الطلب غير موجود أو تمت معالجته';
    if (action === 'paid') {
      db.prepare("UPDATE payouts SET status = 'paid', note = ?, processed_at = ? WHERE id = ?").run(note, now(), id);
      db.prepare("UPDATE commissions SET status = 'paid' WHERE payout_id = ?").run(id);
    } else if (action === 'rejected') {
      db.prepare("UPDATE payouts SET status = 'rejected', note = ?, processed_at = ? WHERE id = ?").run(note, now(), id);
      db.prepare("UPDATE commissions SET status = 'pending', payout_id = NULL WHERE payout_id = ?").run(id);
    } else return 'إجراء غير صالح';
    return null;
  });
}

export function adminPayouts() {
  return db.prepare(`SELECT p.id, p.amount, p.method, p.details_enc, p.status, p.note, p.created_at, u.email, u.name, u.ref_code
                     FROM payouts p JOIN users u ON u.id = p.affiliate_id ORDER BY (p.status = 'requested') DESC, p.created_at DESC LIMIT 100`).all()
    .map(({ details_enc, ...p }) => ({ ...p, method: METHODS[p.method] || p.method, details: decrypt(details_enc) }));
}

export function topAffiliates() {
  return db.prepare(`SELECT u.name, u.email, u.ref_code, u.ref_clicks clicks,
                       (SELECT COUNT(*) FROM users r WHERE r.referred_by = u.id) signups,
                       (SELECT COALESCE(SUM(amount),0) FROM commissions c WHERE c.affiliate_id = u.id AND c.status != 'reversed') earned
                     FROM users u WHERE u.ref_clicks > 0 OR EXISTS (SELECT 1 FROM users r WHERE r.referred_by = u.id)
                     ORDER BY earned DESC LIMIT 50`).all();
}
