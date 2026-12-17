// ===== مشتريات أبل وجوجل داخل التطبيق (عبر RevenueCat) =====
// RevenueCat يتحقق من عمليات الشراء مع أبل وجوجل، ويرسل لنا إشعاراً (Webhook) بعد كل عملية.
// الإعداد في README و STORE_GUIDE_AR.md
import crypto from 'node:crypto';
import { PLANS } from '../config.js';

const env = process.env;
const AUTH = env.REVENUECAT_WEBHOOK_AUTH || '';
const FEE = Math.min(0.5, Math.max(0, Number(env.STORE_FEE_RATE ?? 0.15))); // عمولة المتجر، تُخصم قبل حساب عمولة المسوّق

// رقم كل منتج في المتاجر ← باقة في التطبيق. الافتراضي: smartstudio_basic ...
export const STORE_PRODUCTS = Object.fromEntries(PLANS.map(p => [p.id, `smartstudio_${p.id}`]));
for (const pair of String(env.STORE_PRODUCTS || '').split(',')) {
  const [plan, product] = pair.split('=').map(s => s?.trim());
  if (plan && product && STORE_PRODUCTS[plan]) STORE_PRODUCTS[plan] = product;
}
const planOf = productId => Object.entries(STORE_PRODUCTS).find(([, pid]) => pid === productId)?.[0];

export const publicStore = () => ({
  storeProducts: STORE_PRODUCTS,
  rcKeys: { ios: env.RC_IOS_KEY || '', android: env.RC_ANDROID_KEY || '' } // مفاتيح RevenueCat العامة (مسموح ظهورها)
});

export function parseStoreWebhook(rawBody, headers) {
  const got = String(headers.authorization || '');
  if (!AUTH || got.length !== AUTH.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(AUTH))) throw new Error('bad auth');
  const e = JSON.parse(rawBody.toString('utf8')).event || {};
  const userId = Number(String(e.app_user_id || '').replace(/^u/, '')) || null;
  const tx = String(e.transaction_id || e.id || '');
  if (!tx) return [];

  if (['INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE'].includes(e.type)) {
    const planId = planOf(e.product_id);
    if (!planId || !userId) { console.error('[store] unmatched', e.type, e.product_id, e.app_user_id); return []; }
    const price = Number(e.price ?? e.price_in_purchased_currency ?? 0); // بالدولار
    return [{
      kind: 'grant', ref: `store:${tx}`, extRef: tx, userId, planId,
      amount: price > 0 ? Math.round(price * 100 * (1 - FEE)) : null,
      provider: `store-${String(e.store || '').toLowerCase()}`, skipCheck: true
    }];
  }
  // استرجاع المبلغ من أبل أو جوجل
  if (e.type === 'CANCELLATION' && e.cancel_reason === 'CUSTOMER_SUPPORT') return [{ kind: 'refund', extRef: tx }];
  return [];
}
