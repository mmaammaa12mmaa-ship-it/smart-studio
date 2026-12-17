// بوابة Stripe: صفحة الدفع مستضافة عند Stripe، فأرقام البطاقات لا تمر على سيرفرك أبداً.
import Stripe from 'stripe';
import { config } from '../config.js';

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const need = () => { if (!stripe) throw new Error('STRIPE_SECRET_KEY missing'); };

export async function createCheckout({ user, plan }) {
  need();
  const price_data = {
    currency: config.currency,
    unit_amount: plan.price,
    product_data: { name: plan.name, description: plan.desc },
    ...(plan.mode === 'subscription' ? { recurring: { interval: 'month' } } : {})
  };
  const meta = { userId: String(user.id), planId: plan.id };
  const session = await stripe.checkout.sessions.create({
    mode: plan.mode,
    line_items: [{ price_data, quantity: 1 }],
    customer_email: user.email,
    client_reference_id: String(user.id),
    metadata: meta,
    ...(plan.mode === 'subscription' ? { subscription_data: { metadata: meta } } : {}),
    success_url: `${config.appUrl}/app.html?paid=1`,
    cancel_url: `${config.appUrl}/app.html?canceled=1`
  });
  return { url: session.url };
}

// إلغاء اشتراك فوراً (عند حذف الحساب)
export async function cancelSubscription(subRef) {
  need();
  try { await stripe.subscriptions.cancel(subRef); } catch (e) { console.error('[stripe cancel]', e.message); }
}

// يرجع قائمة أحداث موحدة يفهمها التطبيق:
// { kind: 'grant', ref, userId, planId, amount }  إضافة رصيد
// { kind: 'sub', subRef, userId, planId, status } تحديث حالة اشتراك
export function parseWebhook(rawBody, headers) {
  need();
  // التحقق من التوقيع: يمنع أي شخص من تزوير إشعار دفع
  const event = stripe.webhooks.constructEvent(rawBody, headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
  const o = event.data.object;
  const out = [];

  // الدفع الفوري، والدفع المتأخر (بعض طرق الدفع البنكية تتأكد بعد ساعات)
  if ((event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') && o.payment_status === 'paid') {
    out.push({ kind: 'grant', ref: `stripe:cs:${o.id}`, extRef: o.payment_intent || o.invoice || null, userId: Number(o.metadata?.userId), planId: o.metadata?.planId, amount: o.amount_total });
    if (o.mode === 'subscription' && o.subscription)
      out.push({ kind: 'sub', subRef: String(o.subscription), userId: Number(o.metadata?.userId), planId: o.metadata?.planId, status: 'active' });
  }

  // تجديد الاشتراك كل شهر
  if (event.type === 'invoice.paid' && o.billing_reason === 'subscription_cycle') {
    const subId = o.subscription || o.parent?.subscription_details?.subscription;
    const md = o.parent?.subscription_details?.metadata || o.subscription_details?.metadata || {};
    if (subId) out.push({ kind: 'grant', ref: `stripe:in:${o.id}`, extRef: o.payment_intent || o.id, subRef: String(subId), userId: Number(md.userId) || null, planId: md.planId || null, amount: o.amount_paid });
  }

  // استرجاع مبلغ: نلغي عمولة المسوّق المرتبطة
  if (event.type === 'charge.refunded') {
    if (o.payment_intent) out.push({ kind: 'refund', extRef: String(o.payment_intent) });
    if (o.invoice) out.push({ kind: 'refund', extRef: String(o.invoice) });
  }

  if (event.type === 'customer.subscription.deleted' || event.type === 'customer.subscription.updated')
    out.push({ kind: 'sub', subRef: o.id, status: o.status });

  return out;
}
