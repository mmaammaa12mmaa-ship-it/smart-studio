// ===== إرسال الإيميلات (عبر بريد Hostinger أو أي خدمة SMTP) =====
// إذا ما ضبطت SMTP، الرسائل تُطبع في سجل السيرفر بدل إرسالها (للتجربة فقط).
import { config } from './config.js';

const env = process.env;
const configured = !!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
let transport = null;

async function getTransport() {
  if (transport) return transport;
  const nodemailer = (await import('nodemailer')).default;
  const port = Number(env.SMTP_PORT || 465);
  transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    requireTLS: port !== 465
  });
  return transport;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function layout(title, body, button, link) {
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><body style="margin:0;background:#f7f6f3;font-family:Tahoma,Arial,sans-serif;color:#1b1b1b">
<div style="max-width:520px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2ded6">
<div style="background:#1e2124;color:#f2f0ec;padding:18px 24px;font-size:20px;font-weight:700">استوديو ذكي</div>
<div style="padding:24px;line-height:1.8;font-size:16px"><h2 style="margin:0 0 12px;font-size:20px">${esc(title)}</h2>${body}
<p style="text-align:center;margin:28px 0"><a href="${esc(link)}" style="background:#1f6b86;color:#fff;text-decoration:none;padding:14px 28px;border-radius:999px;font-weight:700;display:inline-block">${esc(button)}</a></p>
<p style="font-size:13px;color:#66625c">إذا الزر ما يشتغل، انسخ هذا الرابط في المتصفح:<br><span style="direction:ltr;unicode-bidi:embed;word-break:break-all">${esc(link)}</span></p></div></div></body></html>`;
}

async function send(to, subject, html, text) {
  if (!configured) {
    console.log(`\n[mail:not-configured] إلى: ${to}\nالعنوان: ${subject}\n${text}\n`);
    return;
  }
  const t = await getTransport();
  await t.sendMail({ from: env.MAIL_FROM || `استوديو ذكي <${env.SMTP_USER}>`, to, subject, html, text });
}

export function sendReset(to, name, token) {
  const link = `${config.appUrl}/reset.html#${token}`;
  return send(to, 'استعادة كلمة المرور - استوديو ذكي',
    layout('استعادة كلمة المرور', `<p>مرحباً ${esc(name)}،</p><p>وصلنا طلب لتغيير كلمة مرور حسابك. الرابط صالح لمدة ساعة واحدة، ويُستخدم مرة واحدة فقط.</p><p>إذا ما طلبت هذا، تجاهل الرسالة، وحسابك بأمان.</p>`, 'غيّر كلمة المرور', link),
    `مرحباً ${name}، لتغيير كلمة مرورك افتح هذا الرابط (صالح لساعة واحدة): ${link}\nإذا ما طلبت هذا تجاهل الرسالة.`);
}

export function sendVerify(to, name, token) {
  const link = `${config.appUrl}/verify.html#${token}`;
  return send(to, 'أكّد بريدك - استوديو ذكي',
    layout('أكّد بريدك الإلكتروني', `<p>أهلاً ${esc(name)}، شكراً لتسجيلك في استوديو ذكي.</p><p>أكّد بريدك لتحصل على معايناتك المجانية وتحمي حسابك.</p>`, 'أكّد بريدي', link),
    `أهلاً ${name}، أكّد بريدك بفتح هذا الرابط: ${link}`);
}

export function sendPasswordChanged(to, name) {
  return send(to, 'تم تغيير كلمة المرور - استوديو ذكي',
    layout('تم تغيير كلمة مرورك', `<p>مرحباً ${esc(name)}، تم تغيير كلمة مرور حسابك وتسجيل الخروج من كل الأجهزة.</p><p>إذا ما كنت أنت، غيّر كلمة المرور فوراً من صفحة "نسيت كلمة المرور".</p>`, 'افتح الموقع', `${config.appUrl}/login.html`),
    `مرحباً ${name}، تم تغيير كلمة مرور حسابك. إذا ما كنت أنت، استعد حسابك من: ${config.appUrl}/forgot.html`);
}

export const mailConfigured = configured;
