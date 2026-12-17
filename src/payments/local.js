// ===== قالب ربط بوابة دفع محلية =====
// أرسل اسم بوابتكم وسأكتب هذا الملف كاملاً. أو يعبّئه مبرمجك من توثيق البوابة.
// الشرط الأمني الوحيد: العميل يدفع في صفحة البوابة نفسها (Hosted checkout)،
// ولا يُكتب أي رقم بطاقة داخل موقعك.

import crypto from 'node:crypto';
import { config } from '../config.js';

const KEY = process.env.LOCAL_GATEWAY_API_KEY;
const SECRET = process.env.LOCAL_GATEWAY_SECRET;
const BASE = process.env.LOCAL_GATEWAY_BASE_URL;

export async function createCheckout({ user, plan }) {
  if (!KEY || !BASE) throw new Error('local gateway not configured');
  // مثال عام: أغلب البوابات تطلب المبلغ، ورقم طلب، ورابط الرجوع، ورابط الإشعار (callback/webhook)
  const orderId = `${user.id}-${plan.id}-${crypto.randomBytes(6).toString('hex')}`;
  const res = await fetch(`${BASE}/REPLACE_WITH_CREATE_PAYMENT_PATH`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({
      amount: plan.price / 100,
      currency: config.currency.toUpperCase(),
      order_id: orderId,
      description: plan.name,
      customer_email: user.email,
      success_url: `${config.appUrl}/app.html?paid=1`,
      cancel_url: `${config.appUrl}/app.html?canceled=1`,
      callback_url: `${config.appUrl}/api/webhooks/payment`,
      metadata: { userId: user.id, planId: plan.id }
    }),
    signal: AbortSignal.timeout(30_000)
  });
  if (!res.ok) throw new Error(`gateway ${res.status}`);
  const data = await res.json();
  return { url: data.REPLACE_WITH_PAYMENT_URL_FIELD };
}

export async function cancelSubscription() { /* عبّئها حسب توثيق بوابتكم إذا تدعم الاشتراكات */ }

export function parseWebhook(rawBody, headers) {
  // 1) تحقق من توقيع البوابة (HMAC). لا تقبل أي إشعار بدون توقيع صحيح
  const sig = String(headers['x-signature'] || '');
  const expected = crypto.createHmac('sha256', SECRET || '').update(rawBody).digest('hex');
  if (!SECRET || sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected)))
    throw new Error('bad signature');

  const e = JSON.parse(rawBody.toString('utf8'));
  // 2) الأفضل أيضاً: استعلم من البوابة عن حالة العملية برقمها قبل إضافة الرصيد
  if (e.status !== 'PAID') return [];
  return [{ kind: 'grant', ref: `local:${e.transaction_id}`, userId: Number(e.metadata?.userId), planId: e.metadata?.planId, amount: Math.round(Number(e.amount) * 100) }];
}
