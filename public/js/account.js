import { $, api, el } from './common.js';

let me = null;
try { me = await api('/me'); } catch { }
if (me) $('info').replaceChildren(el('p', {}, 'الاسم: ', el('b', {}, me.name)), el('p', {}, 'البريد: ', el('b', {}, me.email)), el('p', {}, 'الرصيد: ', el('b', {}, me.credits), ' صورة'));
else { $('cf').classList.add('hide'); $('info').replaceChildren(el('p', {}, 'سجّل دخولك لإدارة حسابك أو حذفه. ', el('a', { href: '/login.html' }, 'تسجيل الدخول'))); $('df').classList.add('hide'); }

const upd = () => { $('dbtn').disabled = !$('dsure').checked || $('dpass').value.length < 1; };
$('dsure').addEventListener('change', upd); $('dpass').addEventListener('input', upd);
$('df').addEventListener('submit', async e => {
  e.preventDefault(); $('dbtn').disabled = true; $('dmsg').textContent = '';
  try {
    await api('/account/delete', { method: 'POST', body: { password: $('dpass').value } });
    document.querySelector('.doc').replaceChildren(el('h2', {}, 'تم حذف حسابك'), el('p', {}, 'حذفنا بياناتك وصورك. شكراً لاستخدامك استوديو ذكي.'), el('a', { class: 'btn', href: '/' }, 'الصفحة الرئيسية'));
  } catch (err) { $('dmsg').textContent = err.message; upd(); }
});

$('cf').addEventListener('submit', async e => {
  e.preventDefault(); $('cmsg').textContent = '';
  try {
    await api('/password/change', { method: 'POST', body: { current: $('cur').value, password: $('np').value } });
    $('cmsg').className = 'msg ok'; $('cmsg').textContent = 'تم تغيير كلمة المرور، وسجّلنا خروجك من الأجهزة الأخرى.';
    $('cur').value = $('np').value = '';
  } catch (err) { $('cmsg').className = 'msg'; $('cmsg').textContent = err.message; }
});
