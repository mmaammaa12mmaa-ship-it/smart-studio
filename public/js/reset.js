import { $, api, el } from './common.js';
// الرمز في الجزء بعد # من الرابط، فلا يُرسل للسيرفر في سجلات الزيارات
const token = location.hash.slice(1);
history.replaceState(null, '', '/reset.html');
if (!token) $('msg').textContent = 'الرابط ناقص. افتحه من الإيميل مرة ثانية، أو اطلب رابطاً جديداً.';
$('f').addEventListener('submit', async e => {
  e.preventDefault(); $('msg').textContent = '';
  if ($('p1').value.length < 8) return void ($('msg').textContent = 'كلمة المرور لازم تكون 8 أحرف على الأقل');
  if ($('p1').value !== $('p2').value) return void ($('msg').textContent = 'كلمتا المرور غير متطابقتين');
  $('go').disabled = true;
  try {
    await api('/password/reset', { method: 'POST', body: { token, password: $('p1').value } });
    document.querySelector('.auth').replaceChildren(el('h2', {}, 'تم تغيير كلمة المرور'), el('p', { class: 'mut' }, 'سجّلنا خروجك من كل الأجهزة الأخرى لحمايتك.'), el('a', { class: 'btn', href: '/app.html' }, 'افتح الاستوديو'));
  } catch (err) {
    $('msg').replaceChildren(err.message + ' ', el('a', { href: '/forgot.html' }, 'اطلب رابطاً جديداً'));
    $('go').disabled = false;
  }
});
