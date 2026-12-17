import { config, findPlan } from '../config.js';
import { db, now, tx } from '../db.js';
import { commissionFor, reverseByExtRef } from '../affiliate.js';
import * as stripe from './stripe.js';
import * as local from './local.js';

const providers = { stripe, local };
export const gateway = providers[config.paymentProvider];
if (!gateway) throw new Error(`Unknown PAYMENT_PROVIDER: ${config.paymentProvider}`);

// تطبيق أحداث الدفع على قاعدة البيانات. آمن لو وصل نفس الإشعار أكثر من مرة.
export function applyEvents(events) {
  for (const ev of events) {
    if (ev.kind === 'sub') {
      if (ev.userId && ev.planId)
        db.prepare(`INSERT INTO subscriptions (sub_ref, user_id, plan_id, status, created_at) VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT(sub_ref) DO UPDATE SET status = excluded.status`).run(ev.subRef, ev.userId, ev.planId, ev.status, now());
      else
        db.prepare('UPDATE subscriptions SET status = ? WHERE sub_ref = ?').run(ev.status, ev.subRef);
      continue;
    }
    if (ev.kind === 'refund') { if (ev.extRef) reverseByExtRef(String(ev.extRef)); continue; }
    if (ev.kind !== 'grant') continue;

    let { userId, planId } = ev;
    if ((!userId || !planId) && ev.subRef) {
      const s = db.prepare('SELECT user_id, plan_id FROM subscriptions WHERE sub_ref = ?').get(ev.subRef);
      if (s) { userId = s.user_id; planId = s.plan_id; }
    }
    const plan = findPlan(planId);
    const user = userId && db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
    if (!plan || !user) { console.error('[payment] unmatched event', ev.ref); continue; }
    // لا نضيف رصيداً إذا كان المبلغ المدفوع أقل من سعر الباقة
    if (!ev.skipCheck && ev.amount != null && ev.amount < plan.price) { console.error('[payment] amount too low', ev.ref); continue; }

    tx(() => {
      const amount = ev.amount ?? (ev.skipCheck ? 0 : plan.price);
      const r = db.prepare(`INSERT OR IGNORE INTO payments (ref, user_id, plan_id, amount, credits, provider, created_at, ext_ref)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(ev.ref, user.id, plan.id, amount, plan.credits, ev.provider || config.paymentProvider, now(), ev.extRef ? String(ev.extRef) : null);
      if (r.changes) {
        db.prepare('UPDATE users SET credits = credits + ? WHERE id = ?').run(plan.credits, user.id);
        commissionFor({ ref: ev.ref, user_id: user.id, amount }); // عمولة المسوّق إن وُجد
      }
    });
  }
}
