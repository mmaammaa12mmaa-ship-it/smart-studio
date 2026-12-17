import express from 'express';
import crypto from 'node:crypto';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { db, now, tx, secret } from './db.js';
import { issueToken, consumeToken } from './tokens.js';
import { sendReset, sendVerify, sendPasswordChanged } from './mailer.js';
import { PLANS, STYLES, findPlan, findStyle, config } from './config.js';
import { publicCatalog } from './catalog.js';
import { TOOLS, ASPECTS, MOTIONS, promptProblem, publicTools } from './tools.js';
import { publicStore } from './payments/store.js';
import { hashPassword, verifyPassword, fakeVerify, createSession, destroySession, requireUser, requireAdmin } from './auth.js';
import { saveUpload, filePath, removeFile } from './files.js';
import { enqueue, queueFull } from './ai.js';
import { gateway } from './payments/index.js';
import { attachReferral, summary, requestPayout, processPayout, adminPayouts, topAffiliates, setCustomCode, METHODS, AFF } from './affiliate.js';

export const api = express.Router();

const fail = (res, status, msg) => res.status(status).json({ error: msg });
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;

// ===== حدود عدد الطلبات (ضد التخمين والإغراق) =====
const clean = s => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim();
// حد إضافي لكل إيميل: يمنع تخمين كلمة مرور حساب معين حتى لو غيّر المهاجم عنوان IP
const emailLimit = rateLimit({ windowMs: 15 * 60_000, limit: 8, keyGenerator: req => 'e:' + String(req.body?.email || '').trim().toLowerCase().slice(0, 254), message: { error: 'محاولات كثيرة على هذا الحساب، حاول بعد ربع ساعة' } });
const authLimit = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'محاولات كثيرة، حاول بعد ربع ساعة' } });
const genLimit = rateLimit({ windowMs: 60 * 60_000, limit: 40, keyGenerator: req => `u${req.user?.id}`, message: { error: 'وصلت الحد المسموح بالساعة، حاول لاحقاً' } });
const payLimit = rateLimit({ windowMs: 60 * 60_000, limit: 20, keyGenerator: req => `u${req.user?.id}`, message: { error: 'محاولات دفع كثيرة' } });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 15, fieldSize: 8000 }
});

// ===== عام =====
api.get('/catalog', (_req, res) => res.json({
  currency: config.currency,
  plans: PLANS.map(({ id, name, mode, price, credits, desc, hot }) => ({ id, name, mode, price, credits, desc, hot: !!hot })),
  featured: STYLES.map(({ id, subject, label }) => ({ id, subject, label })),
  library: publicCatalog,
  ...publicTools(),
  ...publicStore()
}));

// ===== الحساب =====
api.post('/register', authLimit, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const name = clean(req.body?.name).slice(0, 80);
  const password = String(req.body?.password || '');
  if (!EMAIL.test(email)) return fail(res, 400, 'الإيميل غير صحيح');
  if (name.length < 2) return fail(res, 400, 'اكتب اسمك');
  if (password.length < 8 || password.length > 200) return fail(res, 400, 'كلمة المرور لازم تكون 8 أحرف على الأقل');
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) return fail(res, 409, 'هذا الإيميل مسجّل، سجّل دخول');
  let r;
  try { r = db.prepare('INSERT INTO users (email, name, pass_hash, created_at) VALUES (?, ?, ?, ?)').run(email, name, await hashPassword(password), now()); }
  catch { return fail(res, 409, 'هذا الإيميل مسجّل، سجّل دخول'); }
  const uid = Number(r.lastInsertRowid);
  createSession(req, res, uid);
  attachReferral(req, res, uid);
  sendVerify(email, name, issueToken(uid, 'verify')).catch(e => console.error('[mail]', e.message));
  res.json({ ok: true });
});

api.post('/login', authLimit, emailLimit, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '').slice(0, 200);
  const u = db.prepare('SELECT id, pass_hash FROM users WHERE email = ?').get(email);
  const ok = u ? await verifyPassword(password, u.pass_hash) : await fakeVerify(password);
  if (!ok) return fail(res, 401, 'الإيميل أو كلمة المرور غير صحيحة');
  createSession(req, res, u.id);
  res.json({ ok: true });
});

api.post('/logout', (req, res) => { destroySession(req, res); res.json({ ok: true }); });

api.get('/me', requireUser, (req, res) => {
  const sub = db.prepare("SELECT plan_id, status FROM subscriptions WHERE user_id = ? AND status IN ('active','trialing','past_due') ORDER BY created_at DESC").get(req.user.id);
  const freeUsed = db.prepare('SELECT free_used n FROM users WHERE id = ?').get(req.user.id).n;
  const verified = db.prepare('SELECT email_verified v FROM users WHERE id = ?').get(req.user.id).v === 1;
  res.json({ uid: 'u' + req.user.id, name: req.user.name, email: req.user.email, credits: req.user.credits, isAdmin: req.user.isAdmin, subscription: sub || null, freeLeft: Math.max(0, config.freePreviews - freeUsed), emailVerified: verified });
});

// ===== الدفع =====
api.post('/checkout', requireUser, payLimit, async (req, res) => {
  const plan = findPlan(String(req.body?.planId || ''));
  if (!plan) return fail(res, 400, 'باقة غير موجودة');
  try {
    const { url } = await gateway.createCheckout({ user: req.user, plan });
    if (!/^https:\/\//.test(url || '')) throw new Error('bad checkout url');
    res.json({ url });
  } catch (e) {
    console.error('[checkout]', e.message);
    fail(res, 502, 'تعذّر فتح صفحة الدفع، حاول بعد قليل');
  }
});

// ===== تعديل الصور =====
api.post('/jobs', requireUser, genLimit, upload.single('photo'), async (req, res) => {
  const b = req.body || {};
  const toolId = String(b.tool || 'edit');
  const tool = TOOLS[toolId];
  if (!tool) return fail(res, 400, 'أداة غير معروفة');

  // ===== التحقق من المدخلات لكل أداة =====
  const params = {};
  let styleId = 'tool:' + toolId;
  if (toolId === 'edit') {
    if (String(b.styleId || '').length > 80 || !findStyle(String(b.styleId || ''))) return fail(res, 400, 'اختر ستايل');
    styleId = String(b.styleId);
  }
  if (toolId === 'create' || toolId === 'animate') {
    params.prompt = clean(b.prompt).slice(0, 1500);
    const bad = promptProblem(params.prompt);
    if (bad) return fail(res, 400, bad);
  }
  if (toolId === 'create') {
    if (params.prompt.length < 3) return fail(res, 400, 'اكتب وصف الصورة اللي تريدها');
    params.aspect = ASPECTS.includes(b.aspect) || (b.aspect === 'match' && req.file) ? b.aspect : '1:1';
    params.enhance = b.enhance === '1';
  }
  if (toolId === 'animate') {
    params.duration = b.duration === '10' ? 10 : 5;
    params.audio = b.audio === '1';
    params.motion = MOTIONS.some(m => m[0] === b.motion) ? b.motion : 'natural';
  }
  if (toolId === 'upscale') { params.scale = b.scale === '4' ? 4 : 2; params.face = b.face === '1'; }
  if (tool.needsImage && !req.file) return fail(res, 400, 'ارفع صورة');
  if ((toolId === 'animate' || toolId === 'edit' || toolId === 'create') && req.file && b.consent !== '1')
    return fail(res, 400, 'أكّد أن لديك حق استخدام الصورة');

  const busy = db.prepare("SELECT COUNT(*) n FROM jobs WHERE user_id = ? AND status IN ('queued','processing')").get(req.user.id).n;
  if (busy >= 3) return fail(res, 429, 'عندك 3 طلبات قيد التجهيز، انتظر تخلص');
  if (queueFull()) return fail(res, 503, 'الضغط عالي الآن، حاول بعد دقائق');

  // نعيد ترميز الصورة: يحذف بيانات الموقع (GPS) والميتاداتا، ويمنع الصور الخبيثة أو العملاقة
  const input = req.file ? await saveUpload(req.file.buffer) : null;
  const cost = tool.cost(params);
  // خصم الرصيد بشكل ذري: ما يصير الرصيد سالب حتى لو أرسل طلبين بنفس اللحظة
  let locked = 0;
  const r = db.prepare('UPDATE users SET credits = credits - ? WHERE id = ? AND credits >= ?').run(cost, req.user.id, cost);
  if (!r.changes) {
    // ما عنده رصيد: نعطيه معاينة مجانية بعلامة مائية (عدا الفيديو)، ويدفع بعد ما يشوف النتيجة
    const verified = db.prepare('SELECT email_verified v FROM users WHERE id = ?').get(req.user.id).v === 1;
    if (tool.output !== 'video' && verified && useFreePreview(req)) locked = 1;
    else {
      if (input) removeFile(input);
      // عنده معاينات مجانية لكن ما أكّد إيميله بعد
      const freeLeft = config.freePreviews - db.prepare('SELECT free_used n FROM users WHERE id = ?').get(req.user.id).n;
      if (tool.output !== 'video' && !verified && freeLeft > 0) return res.status(403).json({ error: 'أكّد إيميلك أولاً حتى تحصل على معايناتك المجانية. أرسلنا لك رابط التأكيد.', needVerify: true });
      return res.status(402).json({ error: `هذي العملية تحتاج ${cost} رصيد`, needCredits: cost });
    }
  }

  const id = crypto.randomUUID();
  db.prepare("INSERT INTO jobs (id, user_id, style_id, status, input_file, created_at, updated_at, tool, params, cost, locked) VALUES (?, ?, ?, 'queued', ?, ?, ?, ?, ?, ?, ?)")
    .run(id, req.user.id, styleId, input, now(), now(), toolId, JSON.stringify(params), cost, locked);
  enqueue(id);
  res.json({ id, cost, preview: !!locked });
});

// معاينة مجانية: حد لكل حساب + حد يومي لكل IP (نخزن بصمة مشفرة للـIP وليس العنوان نفسه)
const ipKey = req => crypto.createHmac('sha256', secret('ip_salt')).update(String(req.ip)).digest('hex').slice(0, 32);
function useFreePreview(req) {
  return tx(() => {
    const u = db.prepare('UPDATE users SET free_used = free_used + 1 WHERE id = ? AND free_used < ?').run(req.user.id, config.freePreviews);
    if (!u.changes) return false;
    const day = new Date().toISOString().slice(0, 10), ip = ipKey(req);
    const row = db.prepare('SELECT n FROM free_usage WHERE ip = ? AND day = ?').get(ip, day);
    if ((row?.n || 0) >= config.freePerIpDay) { db.prepare('UPDATE users SET free_used = free_used - 1 WHERE id = ?').run(req.user.id); return false; }
    db.prepare('INSERT INTO free_usage (ip, day, n) VALUES (?, ?, 1) ON CONFLICT(ip, day) DO UPDATE SET n = n + 1').run(ip, day);
    return true;
  });
}

// فتح النتيجة بجودة كاملة بعد المعاينة
api.post('/jobs/:jobId/unlock', requireUser, (req, res) => {
  const j = db.prepare("SELECT id, cost, preview_file FROM jobs WHERE id = ? AND user_id = ? AND locked = 1 AND status = 'done'").get(String(req.params.jobId), req.user.id);
  if (!j) return fail(res, 404, 'غير موجود');
  const ok = tx(() => {
    const r = db.prepare('UPDATE users SET credits = credits - ? WHERE id = ? AND credits >= ?').run(j.cost, req.user.id, j.cost);
    if (!r.changes) return false;
    db.prepare('UPDATE jobs SET locked = 0, preview_file = NULL WHERE id = ?').run(j.id);
    return true;
  });
  if (!ok) return res.status(402).json({ error: `تحتاج ${j.cost} رصيد لفتح الصورة بجودة كاملة`, needCredits: j.cost });
  removeFile(j.preview_file);
  res.json({ ok: true });
});

api.get('/jobs', requireUser, (req, res) => {
  const rows = db.prepare('SELECT id, style_id, tool, status, error, created_at, output_file, locked, cost, input_file IS NOT NULL has_in FROM jobs WHERE user_id = ? ORDER BY created_at DESC LIMIT 60').all(req.user.id);
  res.json(rows.map(j => ({
    id: j.id, tool: j.tool, status: j.status, error: j.error, createdAt: j.created_at, hasIn: !!j.has_in,
    style: j.tool === 'edit' ? (findStyle(j.style_id)?.label || '') : (TOOLS[j.tool]?.label || ''),
    locked: !!j.locked, cost: j.cost,
    hasOut: !!j.output_file, kind: j.output_file?.endsWith('.mp4') ? 'video' : (j.output_file?.endsWith('.png') ? 'png' : 'image')
  })));
});

// الصور تُعرض لصاحبها فقط (أو المدير)
api.get('/files/:jobId/:kind', requireUser, (req, res) => {
  const j = db.prepare('SELECT user_id, input_file, output_file, locked, preview_file FROM jobs WHERE id = ?').get(String(req.params.jobId));
  if (!j || (j.user_id !== req.user.id && !req.user.isAdmin)) return fail(res, 404, 'غير موجود');
  // النتيجة المقفلة: نعرض نسخة المعاينة بالعلامة المائية فقط
  const out = j.locked ? j.preview_file : j.output_file;
  const f = filePath(req.params.kind === 'out' ? out : req.params.kind === 'in' ? j.input_file : null);
  if (!f) return fail(res, 404, 'غير موجود');
  res.set({ 'Content-Type': f.mime, 'Cache-Control': 'private, max-age=3600', 'Content-Disposition': 'inline' });
  res.sendFile(f.full, { dotfiles: 'deny' });
});

api.delete('/jobs/:jobId', requireUser, (req, res) => {
  const j = db.prepare('SELECT id, input_file, output_file, preview_file, status FROM jobs WHERE id = ? AND user_id = ?').get(String(req.params.jobId), req.user.id);
  if (!j) return fail(res, 404, 'غير موجود');
  if (j.status === 'processing' || j.status === 'queued') return fail(res, 409, 'الصورة قيد التجهيز');
  removeFile(j.input_file); removeFile(j.output_file); removeFile(j.preview_file);
  db.prepare('DELETE FROM jobs WHERE id = ?').run(j.id);
  res.json({ ok: true });
});

// ===== نسيت كلمة المرور =====
const forgotLimit = rateLimit({ windowMs: 60 * 60_000, limit: 5, keyGenerator: req => 'f:' + String(req.body?.email || '').trim().toLowerCase().slice(0, 254), message: { error: 'طلبات كثيرة، حاول بعد ساعة' } });
api.post('/password/forgot', authLimit, forgotLimit, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const u = EMAIL.test(email) && db.prepare('SELECT id, name, email FROM users WHERE email = ? AND deleted_at IS NULL').get(email);
  if (u) sendReset(u.email, u.name, issueToken(u.id, 'reset')).catch(e => console.error('[mail]', e.message));
  // نفس الرد دائماً، حتى ما يعرف أحد إذا الإيميل مسجّل أو لا
  res.json({ ok: true });
});

api.post('/password/reset', authLimit, async (req, res) => {
  const password = String(req.body?.password || '');
  if (password.length < 8 || password.length > 200) return fail(res, 400, 'كلمة المرور لازم تكون 8 أحرف على الأقل');
  const uid = consumeToken(String(req.body?.token || ''), 'reset');
  if (!uid) return fail(res, 400, 'الرابط غير صالح أو انتهت صلاحيته. اطلب رابطاً جديداً.');
  const hash = await hashPassword(password);
  const u = tx(() => {
    db.prepare('UPDATE users SET pass_hash = ?, email_verified = 1 WHERE id = ?').run(hash, uid); // فتح الرابط من الإيميل يثبت ملكيته
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(uid); // تسجيل خروج من كل الأجهزة
    return db.prepare('SELECT email, name FROM users WHERE id = ?').get(uid);
  });
  createSession(req, res, uid);
  sendPasswordChanged(u.email, u.name).catch(e => console.error('[mail]', e.message));
  res.json({ ok: true });
});

// تغيير كلمة المرور من داخل الحساب
api.post('/password/change', requireUser, authLimit, async (req, res) => {
  const current = String(req.body?.current || '').slice(0, 200), next = String(req.body?.password || '');
  if (next.length < 8 || next.length > 200) return fail(res, 400, 'كلمة المرور الجديدة لازم تكون 8 أحرف على الأقل');
  const u = db.prepare('SELECT id, email, name, pass_hash FROM users WHERE id = ?').get(req.user.id);
  if (!(await verifyPassword(current, u.pass_hash))) return fail(res, 401, 'كلمة المرور الحالية غير صحيحة');
  const hash = await hashPassword(next);
  tx(() => {
    db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').run(hash, u.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id);
  });
  createSession(req, res, u.id);
  sendPasswordChanged(u.email, u.name).catch(e => console.error('[mail]', e.message));
  res.json({ ok: true });
});

// ===== تأكيد الإيميل =====
api.post('/email/verify', authLimit, (req, res) => {
  const uid = consumeToken(String(req.body?.token || ''), 'verify');
  if (!uid) return fail(res, 400, 'الرابط غير صالح أو انتهت صلاحيته');
  db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(uid);
  res.json({ ok: true });
});
const resendLimit = rateLimit({ windowMs: 60 * 60_000, limit: 3, keyGenerator: req => `r${req.user?.id}`, message: { error: 'أرسلنا لك رسائل كثيرة، حاول بعد ساعة' } });
api.post('/email/resend', requireUser, resendLimit, (req, res) => {
  const u = db.prepare('SELECT email, name, email_verified FROM users WHERE id = ?').get(req.user.id);
  if (u.email_verified) return res.json({ ok: true, already: true });
  sendVerify(u.email, u.name, issueToken(req.user.id, 'verify')).catch(e => console.error('[mail]', e.message));
  res.json({ ok: true });
});

// ===== حذف الحساب (مطلوب من أبل وجوجل) =====
// نحذف كل البيانات الشخصية والصور فوراً. نُبقي سجل المدفوعات مجهول الهوية لأن القانون والمحاسبة يتطلبانه.
api.post('/account/delete', requireUser, authLimit, async (req, res) => {
  const u = db.prepare('SELECT id, pass_hash FROM users WHERE id = ?').get(req.user.id);
  if (!u || !(await verifyPassword(String(req.body?.password || '').slice(0, 200), u.pass_hash)))
    return fail(res, 401, 'كلمة المرور غير صحيحة');
  for (const s of db.prepare("SELECT sub_ref FROM subscriptions WHERE user_id = ? AND status IN ('active','trialing','past_due')").all(u.id))
    await gateway.cancelSubscription?.(s.sub_ref);
  const files = db.prepare('SELECT input_file, output_file, preview_file FROM jobs WHERE user_id = ?').all(u.id);
  tx(() => {
    db.prepare("UPDATE subscriptions SET status = 'canceled' WHERE user_id = ?").run(u.id);
    db.prepare('DELETE FROM jobs WHERE user_id = ?').run(u.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id);
    db.prepare("UPDATE payouts SET details_enc = '', status = CASE WHEN status = 'requested' THEN 'rejected' ELSE status END, note = COALESCE(note, 'حُذف الحساب') WHERE affiliate_id = ?").run(u.id);
    db.prepare("UPDATE commissions SET status = 'reversed' WHERE affiliate_id = ? AND status IN ('pending','requested')").run(u.id);
    db.prepare('UPDATE users SET referred_by = NULL WHERE referred_by = ?').run(u.id);
    db.prepare(`UPDATE users SET email = ?, name = 'حساب محذوف', pass_hash = '!', credits = 0, is_admin = 0, ref_code = NULL,
                referred_by = NULL, ref_clicks = 0, deleted_at = ? WHERE id = ?`).run(`deleted-${u.id}-${crypto.randomBytes(4).toString('hex')}@deleted.invalid`, now(), u.id);
  });
  for (const f of files) { removeFile(f.input_file); removeFile(f.output_file); removeFile(f.preview_file); }
  destroySession(req, res);
  res.json({ ok: true });
});

// ===== التسويق بالعمولة =====
api.get('/affiliate/terms', (_req, res) => res.json({ rate: Math.round(AFF.rate * 100), holdDays: AFF.holdDays, minPayout: AFF.minPayout, recurringMonths: AFF.recurringMonths, currency: config.currency }));
api.get('/affiliate', requireUser, (req, res) => res.json({ ...summary(req.user.id), methods: METHODS }));
api.post('/affiliate/payout', requireUser, payLimit, (req, res) => {
  const r = requestPayout(req.user.id, String(req.body?.method || ''), req.body?.details);
  if (r.error) return fail(res, 400, r.error);
  res.json(r);
});

// ===== لوحة التحكم =====
api.get('/admin/payouts', requireUser, requireAdmin, (_req, res) => res.json({ payouts: adminPayouts(), affiliates: topAffiliates(), currency: config.currency }));
api.post('/admin/payouts/:id', requireUser, requireAdmin, (req, res) => {
  const err = processPayout(Number(req.params.id), String(req.body?.action || ''), req.body?.note);
  if (err) return fail(res, 400, err);
  res.json({ ok: true });
});
api.post('/admin/ref-code', requireUser, requireAdmin, (req, res) => {
  const u = db.prepare('SELECT id FROM users WHERE email = ?').get(String(req.body?.email || '').trim().toLowerCase());
  if (!u) return fail(res, 404, 'ما في حساب بهذا الإيميل');
  const err = setCustomCode(u.id, req.body?.code);
  if (err) return fail(res, 400, err);
  res.json({ ok: true });
});
api.get('/admin/stats', requireUser, requireAdmin, (_req, res) => {
  const day = now() - 864e5, month = now() - 30 * 864e5;
  const q = (sql, ...a) => db.prepare(sql).get(...a);
  res.json({
    users: q('SELECT COUNT(*) n FROM users').n,
    usersMonth: q('SELECT COUNT(*) n FROM users WHERE created_at > ?', month).n,
    revenueMonth: q('SELECT COALESCE(SUM(amount),0) n FROM payments WHERE created_at > ?', month).n,
    revenueTotal: q('SELECT COALESCE(SUM(amount),0) n FROM payments').n,
    jobsDay: q('SELECT COUNT(*) n FROM jobs WHERE created_at > ?', day).n,
    failedDay: q("SELECT COUNT(*) n FROM jobs WHERE created_at > ? AND status = 'failed'", day).n,
    activeSubs: q("SELECT COUNT(*) n FROM subscriptions WHERE status = 'active'").n,
    currency: config.currency,
    payments: db.prepare(`SELECT p.created_at, p.amount, p.plan_id, u.email FROM payments p JOIN users u ON u.id = p.user_id ORDER BY p.created_at DESC LIMIT 50`).all(),
    recentUsers: db.prepare('SELECT name, email, credits, created_at FROM users ORDER BY created_at DESC LIMIT 50').all()
  });
});
