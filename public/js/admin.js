import { $, api, el, money } from './common.js';

let s;
try { s = await api('/admin/stats'); } catch { location.href = '/app.html'; }
const d = t => new Date(t).toLocaleDateString('ar');
const m = c => money(c, s.currency);

$('stats').replaceChildren(...[
  ['إيراد آخر 30 يوم', m(s.revenueMonth)], ['إجمالي الإيرادات', m(s.revenueTotal)],
  ['اشتراكات فعّالة', s.activeSubs], ['كل العملاء', s.users], ['عملاء جدد (30 يوم)', s.usersMonth],
  ['صور اليوم', s.jobsDay], ['فشلت اليوم', s.failedDay]
].map(([t, v]) => el('div', { class: 'card stat' }, el('b', {}, v), el('span', { class: 'mut' }, t))));

$('pay').replaceChildren(...s.payments.map(p => el('tr', {}, el('td', {}, d(p.created_at)), el('td', {}, p.email), el('td', {}, p.plan_id), el('td', {}, m(p.amount)))));
$('users').replaceChildren(...s.recentUsers.map(u => el('tr', {}, el('td', {}, u.name), el('td', {}, u.email), el('td', {}, u.credits), el('td', {}, d(u.created_at)))));

// ===== العمولات =====
const ST = { requested: 'بانتظار التحويل', paid: 'تم الدفع', rejected: 'مرفوض' };
async function loadAff() {
  const r = await api('/admin/payouts');
  const mm = c => money(c, r.currency);
  $('payouts').replaceChildren(...(r.payouts.length ? r.payouts.map(p => {
    const note = el('input', { placeholder: 'ملاحظة (اختياري)', 'aria-label': 'ملاحظة' });
    const act = action => async () => {
      try { await api('/admin/payouts/' + p.id, { method: 'POST', body: { action, note: note.value } }); loadAff(); }
      catch (e) { $('amsg').textContent = e.message; }
    };
    return el('tr', {}, el('td', {}, d(p.created_at)), el('td', {}, `${p.name} (${p.email})`), el('td', {}, mm(p.amount)),
      el('td', {}, el('b', {}, p.method), el('br'), p.details), el('td', {}, ST[p.status] + (p.note ? ` - ${p.note}` : '')),
      el('td', {}, p.status === 'requested' ? el('div', { class: 'actions' }, note,
        el('button', { class: 'btn s', type: 'button', onclick: act('paid') }, 'حوّلت المبلغ'),
        el('button', { class: 'btn o s', type: 'button', onclick: act('rejected') }, 'رفض')) : ''));
  }) : [el('tr', {}, el('td', { colspan: 6, class: 'mut' }, 'ما في طلبات'))]));
  $('affs').replaceChildren(...r.affiliates.map(x => el('tr', {}, el('td', {}, x.name), el('td', {}, x.email), el('td', {}, x.ref_code || ''),
    el('td', {}, x.clicks), el('td', {}, x.signups), el('td', {}, mm(x.earned)))));
}
$('cf').addEventListener('submit', async e => {
  e.preventDefault();
  try { await api('/admin/ref-code', { method: 'POST', body: { email: $('cfEmail').value, code: $('cfCode').value } });
    $('cfmsg').className = 'msg ok'; $('cfmsg').textContent = 'تم حفظ الرمز'; loadAff(); }
  catch (err) { $('cfmsg').className = 'msg'; $('cfmsg').textContent = err.message; }
});
loadAff();
