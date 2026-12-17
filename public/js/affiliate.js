import { $, api, el, money } from './common.js';

let a;
try { a = await api('/affiliate'); } catch { location.href = '/login.html'; }
const m = c => money(c, a.currency);
const d = t => new Date(t).toLocaleDateString('ar');
const STATUS = { pending: 'معلّقة', available: 'متاحة للسحب', requested: 'قيد السحب', paid: 'مدفوعة', reversed: 'ملغاة (استرجاع)', rejected: 'مرفوض' };

function render() {
  $('intro').textContent = `شارك رابطك، وخذ ${a.rate}% من كل دفعة يدفعها أي شخص يسجّل عن طريقك${a.recurringMonths ? `، وتشمل تجديدات الاشتراك لمدة ${a.recurringMonths} شهر` : '، وتشمل كل تجديدات الاشتراك'}.`;
  $('link').value = a.link;
  $('code').textContent = a.code;
  $('stats').replaceChildren(...[
    ['متاح للسحب', m(a.available)], ['معلّق (فترة الانتظار)', m(a.pending)], ['قيد السحب', m(a.requested)], ['تم سحبه', m(a.paid)],
    ['زيارات رابطك', a.clicks], ['تسجيلات', a.signups], ['عملاء دفعوا', a.customers]
  ].map(([t, v]) => el('div', { class: 'card stat' }, el('b', {}, v), el('span', { class: 'mut' }, t))));
  $('payNote').textContent = `أقل مبلغ للسحب ${m(a.minPayout)}. نراجع الطلب ونحوّل المبلغ خلال أيام عمل.`;
  $('payBtn').disabled = a.available < a.minPayout || a.payouts.some(p => p.status === 'requested');
  $('payouts').replaceChildren(...(a.payouts.length ? a.payouts.map(p => el('tr', {},
    el('td', {}, d(p.created_at)), el('td', {}, m(p.amount)), el('td', {}, a.methods[p.method] || p.method),
    el('td', {}, STATUS[p.status] + (p.note ? ` (${p.note})` : '')))) : [el('tr', {}, el('td', { colspan: 4, class: 'mut' }, 'ما في طلبات بعد'))]));
  const now = Date.now();
  $('comms').replaceChildren(...(a.commissions.length ? a.commissions.map(c => {
    const st = c.status === 'pending' && c.available_at <= now ? 'available' : c.status;
    return el('tr', {}, el('td', {}, d(c.created_at)), el('td', {}, m(c.amount)),
      el('td', {}, STATUS[st] + (st === 'pending' ? ` حتى ${d(c.available_at)}` : '')));
  }) : [el('tr', {}, el('td', { colspan: 3, class: 'mut' }, 'لما يشترك أحد عن طريقك، تظهر عمولتك هنا'))]));
  $('terms').replaceChildren(...[
    `العمولة ${a.rate}% من المبلغ المدفوع فعلاً.`,
    `تصير العمولة قابلة للسحب بعد ${a.holdDays} يوماً من الدفع، وتُلغى إذا استرجع العميل مبلغه.`,
    'يُحسب العميل لأول رابط فتحه، وخلال 30 يوماً من فتحه.',
    'ممنوع التسجيل عن طريق رابطك لنفسك، أو بحسابات وهمية، أو الإعلان بشكل مضلل. أي مخالفة تلغي العمولات.',
    'ممنوع إرسال رسائل مزعجة (سبام) بالرابط.'
  ].map(t => el('li', {}, t)));
}

$('method').replaceChildren(...Object.entries(a.methods).map(([k, v]) => el('option', { value: k }, v)));
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(a.link); $('copied').textContent = 'تم نسخ الرابط'; }
  catch { $('link').select(); $('copied').textContent = 'حدد الرابط وانسخه'; }
});
$('pf').addEventListener('submit', async e => {
  e.preventDefault(); $('pmsg').textContent = ''; $('payBtn').disabled = true;
  try {
    const r = await api('/affiliate/payout', { method: 'POST', body: { method: $('method').value, details: $('details').value } });
    $('pmsg').className = 'msg ok'; $('pmsg').textContent = `تم إرسال طلب سحب ${m(r.amount)}`;
    $('details').value = ''; a = await api('/affiliate'); render();
  } catch (err) { $('pmsg').className = 'msg'; $('pmsg').textContent = err.message; render(); }
});
render();
