import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { FILES_DIR, db } from './db.js';
import sharp from 'sharp';
import { config } from './config.js';

sharp.cache(false);
sharp.concurrency(1);

// نتعرف على نوع الصورة من محتواها الحقيقي (Magic bytes) وليس من الاسم أو ما يدّعيه المتصفح
export function detectImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  return null;
}

const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4' };

// فيديو MP4: يحتوي "ftyp" في البايت الرابع
export function detectVideo(buf) {
  return !!buf && buf.length > 12 && buf.toString('ascii', 4, 8) === 'ftyp';
}

export function saveVideo(buf) {
  if (!detectVideo(buf)) throw new Error('bad video');
  const name = `${crypto.randomBytes(16).toString('hex')}.mp4`;
  fs.writeFileSync(path.join(FILES_DIR, name), buf, { mode: 0o600 });
  return name;
}

// أسماء عشوائية فقط، ولا نستخدم أي اسم يأتي من المستخدم
export function saveImage(buf) {
  const type = detectImage(buf);
  if (!type) throw Object.assign(new Error('bad image'), { status: 400, public: 'الملف ليس صورة مدعومة (JPG أو PNG أو WEBP)' });
  const name = `${crypto.randomBytes(16).toString('hex')}.${type.ext}`;
  fs.writeFileSync(path.join(FILES_DIR, name), buf, { mode: 0o600 });
  return name;
}

// صور العملاء: نتحقق من النوع، ثم نعيد ترميزها كـ JPEG نظيف
// - يحذف كل الميتاداتا (ومنها موقع GPS للتصوير)
// - يرفض الصور العملاقة (Decompression bomb) ويصغّرها لحد معقول
// - يصحح اتجاه صور الموبايل
export async function saveUpload(buf) {
  if (!detectImage(buf)) throw Object.assign(new Error('bad image'), { status: 400, public: 'الملف ليس صورة مدعومة (JPG أو PNG أو WEBP)' });
  let out;
  try {
    out = await sharp(buf, { limitInputPixels: 50_000_000, failOn: 'error' })
      .rotate()
      .resize(2048, 2048, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer();
  } catch {
    throw Object.assign(new Error('bad image'), { status: 400, public: 'الصورة تالفة أو كبيرة جداً، جرّب صورة ثانية' });
  }
  return saveImage(out);
}

// يرجع مسار الملف فقط إذا كان الاسم بصيغتنا (يمنع Path traversal)
export function filePath(name) {
  if (!/^[a-f0-9]{32}\.(jpg|png|webp|mp4)$/.test(name || '')) return null;
  return { full: path.join(FILES_DIR, name), mime: MIME[name.split('.').pop()] };
}

export function removeFile(name) {
  const f = filePath(name);
  if (f) fs.rm(f.full, { force: true }, () => {});
}

// حذف صور العملاء القديمة تلقائياً حسب RETENTION_DAYS
export function purgeOldFiles() {
  const cutoff = Date.now() - config.retentionDays * 864e5;
  const old = db.prepare('SELECT id, input_file, output_file, preview_file FROM jobs WHERE created_at < ? AND (input_file IS NOT NULL OR output_file IS NOT NULL OR preview_file IS NOT NULL)').all(cutoff);
  const clear = db.prepare("UPDATE jobs SET input_file = NULL, output_file = NULL, preview_file = NULL, status = CASE WHEN status = 'done' THEN 'expired' ELSE status END WHERE id = ?");
  for (const j of old) { removeFile(j.input_file); removeFile(j.output_file); removeFile(j.preview_file); clear.run(j.id); }
}
