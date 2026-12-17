import { $, api, el } from './common.js';
const token = location.hash.slice(1);
history.replaceState(null, '', '/verify.html');
try {
  await api('/email/verify', { method: 'POST', body: { token } });
  $('box').replaceChildren(el('h2', {}, 'تم تأكيد إيميلك'), el('p', { class: 'mut' }, 'معايناتك المجانية جاهزة. جرّب الآن!'), el('a', { class: 'btn', href: '/app.html' }, 'افتح الاستوديو'));
} catch (err) {
  $('box').replaceChildren(el('h2', {}, 'ما قدرنا نأكد الإيميل'), el('p', { class: 'mut' }, err.message + '. سجّل دخولك واطلب رابطاً جديداً من الاستوديو.'), el('a', { class: 'btn', href: '/app.html' }, 'افتح الاستوديو'));
}
