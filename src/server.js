import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { loadUser, purgeExpiredSessions } from './auth.js';
import { api } from './routes.js';
import { gateway, applyEvents } from './payments/index.js';
import { parseStoreWebhook } from './payments/store.js';
import { resumeJobs } from './ai.js';
import { purgeOldFiles } from './files.js';
import { captureRef } from './affiliate.js';
import { purgeTokens } from './tokens.js';
import { mailConfigured } from './mailer.js';

const app = express();
const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const APP_ORIGIN = new URL(config.appUrl).origin;

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);

// ===== ترويسات الحماية =====
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'"],
      'style-src': ["'self'", 'https://fonts.googleapis.com'],
      'font-src': ["'self'", 'https://fonts.gstatic.com'],
      'img-src': ["'self'", 'data:', 'blob:'],
      'connect-src': ["'self'"],
      'frame-ancestors': ["'none'"],
      'form-action': ["'self'"],
      'object-src': ["'none'"],
      'base-uri': ["'self'"],
      'upgrade-insecure-requests': config.prod ? [] : null
    }
  },
  strictTransportSecurity: config.prod ? { maxAge: 31536000, includeSubDomains: true } : false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  crossOriginEmbedderPolicy: false
}));
app.use((_req, res, next) => { res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()'); next(); });

// ===== إشعارات الدفع: تحتاج النص الخام للتحقق من التوقيع، لذلك قبل express.json =====
app.post('/api/webhooks/payment', rateLimit({ windowMs: 60_000, limit: 120 }), express.raw({ type: '*/*', limit: '1mb' }), (req, res) => {
  try {
    applyEvents(gateway.parseWebhook(req.body, req.headers));
    res.json({ received: true });
  } catch (e) {
    console.error('[webhook]', e.message);
    res.status(400).json({ error: 'invalid' });
  }
});

// إشعارات مشتريات أبل وجوجل (من RevenueCat)
app.post('/api/webhooks/store', rateLimit({ windowMs: 60_000, limit: 300 }), express.raw({ type: '*/*', limit: '1mb' }), (req, res) => {
  try { applyEvents(parseStoreWebhook(req.body, req.headers)); res.json({ received: true }); }
  catch (e) { console.error('[store webhook]', e.message); res.status(400).json({ error: 'invalid' }); }
});

app.use(express.json({ limit: '20kb' }));
app.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }));

// ===== حماية CSRF: أي طلب يغيّر بيانات لازم يجي من موقعك نفسه =====
app.use('/api', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin !== APP_ORIGIN || req.get('x-requested-with') !== 'studio')
    return res.status(403).json({ error: 'طلب مرفوض' });
  next();
});

app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use(loadUser);
app.use('/api', api);
app.use('/api', (_req, res) => res.status(404).json({ error: 'غير موجود' }));

app.use(captureRef);
app.use(express.static(PUBLIC, { index: 'index.html', dotfiles: 'deny', extensions: ['html'], maxAge: config.prod ? '1h' : 0 }));

// ===== معالجة الأخطاء: لا نكشف أي تفاصيل داخلية للعميل =====
app.use((err, _req, res, _next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'حجم الصورة أكبر من 10 ميغا' });
  if (err?.status && err.public) return res.status(err.status).json({ error: err.public });
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'الطلب كبير جداً' });
  console.error('[error]', err);
  res.status(500).json({ error: 'صار خطأ، حاول مرة ثانية' });
});

// ===== مهام دورية =====
if (!process.env.PAYOUT_ENC_KEY) console.warn('⚠️  PAYOUT_ENC_KEY غير موجود: طلبات سحب العمولات لن تعمل. راجع README_AR.md');
if (!mailConfigured) console.warn('⚠️  SMTP غير مضبوط: رسائل استعادة كلمة المرور وتأكيد الإيميل لن تُرسل. راجع README_AR.md');
const hourly = () => { try { purgeExpiredSessions(); purgeOldFiles(); purgeTokens(); } catch (e) { console.error('[cleanup]', e); } };
hourly();
setInterval(hourly, 60 * 60_000).unref();
resumeJobs();

app.listen(config.port, () => console.log(`استوديو ذكي يعمل على المنفذ ${config.port} (${config.appUrl})`));
