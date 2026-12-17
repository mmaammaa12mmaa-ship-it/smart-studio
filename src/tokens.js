// رموز الإيميل لمرة واحدة (استعادة كلمة المرور وتأكيد الإيميل)
// نخزن بصمة الرمز فقط، فحتى لو تسربت قاعدة البيانات ما يقدر أحد يستخدم الرموز.
import crypto from 'node:crypto';
import { db, now, tx } from './db.js';

const TTL = { reset: 60 * 60_000, verify: 7 * 864e5 };
const sha = t => crypto.createHash('sha256').update(t).digest('hex');

export function issueToken(userId, kind) {
  const token = crypto.randomBytes(32).toString('base64url');
  tx(() => {
    // رمز جديد يلغي الرموز السابقة من نفس النوع
    db.prepare('UPDATE email_tokens SET used = 1 WHERE user_id = ? AND kind = ? AND used = 0').run(userId, kind);
    db.prepare('INSERT INTO email_tokens (token_hash, user_id, kind, expires_at) VALUES (?, ?, ?, ?)').run(sha(token), userId, kind, now() + TTL[kind]);
  });
  return token;
}

// يستهلك الرمز مرة واحدة فقط، ويرجع رقم المستخدم أو null
export function consumeToken(token, kind) {
  if (typeof token !== 'string' || token.length < 20 || token.length > 100) return null;
  return tx(() => {
    const row = db.prepare('SELECT user_id FROM email_tokens WHERE token_hash = ? AND kind = ? AND used = 0 AND expires_at > ?').get(sha(token), kind, now());
    if (!row) return null;
    db.prepare('UPDATE email_tokens SET used = 1 WHERE token_hash = ?').run(sha(token));
    return row.user_id;
  });
}

export function purgeTokens() {
  db.prepare('DELETE FROM email_tokens WHERE expires_at < ? OR used = 1').run(now() - 864e5);
}
