// تعيين مدير: npm run make-admin -- you@example.com
// يُشغَّل فقط من السيرفر نفسه، فلا يستطيع أحد من الإنترنت منح نفسه صلاحية المدير.
import { db } from '../src/db.js';

const email = String(process.argv[2] || '').trim().toLowerCase();
const revoke = process.argv.includes('--revoke');
if (!email) { console.error('اكتب الإيميل: npm run make-admin -- you@example.com'); process.exit(1); }
const r = db.prepare('UPDATE users SET is_admin = ? WHERE email = ?').run(revoke ? 0 : 1, email);
if (!r.changes) { console.error('ما في حساب بهذا الإيميل. سجّل الحساب من الموقع أولاً.'); process.exit(1); }
console.log(revoke ? `تم سحب صلاحية المدير من ${email}` : `صار ${email} مديراً. سجّل خروج ودخول من جديد.`);
