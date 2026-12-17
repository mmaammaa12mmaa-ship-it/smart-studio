import { $, api } from './common.js';
$('f').addEventListener('submit', async e => {
  e.preventDefault(); $('go').disabled = true;
  try {
    await api('/password/forgot', { method: 'POST', body: { email: $('email').value } });
    $('msg').className = 'msg ok';
    $('msg').textContent = 'إذا الإيميل مسجّل عندنا، وصلك رابط تغيير كلمة المرور. شوف صندوق الوارد والرسائل غير المرغوبة (Spam).';
  } catch (err) { $('msg').className = 'msg'; $('msg').textContent = err.message; }
  finally { $('go').disabled = false; }
});
