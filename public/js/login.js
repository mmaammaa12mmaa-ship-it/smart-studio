import { $, api } from './common.js';

let mode = location.hash === '#register' ? 'register' : 'login';
function setMode(m) {
  mode = m;
  $('tLogin').setAttribute('aria-pressed', m === 'login');
  $('tReg').setAttribute('aria-pressed', m === 'register');
  $('nameWrap').classList.toggle('hide', m === 'login');
  $('go').textContent = m === 'login' ? 'دخول' : 'إنشاء الحساب';
  $('password').autocomplete = m === 'login' ? 'current-password' : 'new-password';
  $('msg').textContent = '';
}
$('tLogin').onclick = () => setMode('login');
$('tReg').onclick = () => setMode('register');
setMode(mode);

$('f').addEventListener('submit', async e => {
  e.preventDefault();
  $('go').disabled = true; $('msg').textContent = '';
  try {
    await api('/' + mode, { method: 'POST', body: { name: $('name').value, email: $('email').value, password: $('password').value } });
    location.href = '/app.html';
  } catch (err) {
    $('msg').textContent = err.message;
  } finally { $('go').disabled = false; }
});
