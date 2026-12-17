// ===== أداة صور العرض الحقيقية =====
// تولّد صور العرض المتحرك في الصفحة الرئيسية بنفس الذكاء الاصطناعي الذي يستخدمه التطبيق.
//
// الاستخدام:
//   npm run make-demo -- --man ./man.jpg --woman ./woman.jpg --product ./perfume.jpg --car ./car.jpg
// كل الصور اختيارية، أعطِ ما عندك فقط.
//
// ⚠️ استخدم صورتك أنت، أو صور أشخاص أخذت موافقتهم المكتوبة على نشرها في موقعك.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { findStyle } from '../src/config.js';
import { generate } from '../src/ai.js';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'img', 'demo');

// كل صورة أصلية ← عدة ستايلات من مكتبة التطبيق نفسها
const PLAN = {
  man:     ['formal_suit', 'g:person:dubai:night', 'shemagh', 'g:person:ceo_office:luxury'],
  woman:   ['hijab_formal', 'g:person:marble_kitchen:day', 'g:person:cozy_cafe:golden', 'graduation'],
  product: ['perfume_oud', 'white_bg', 'g:product:marble_surface:luxury', 'ramadan'],
  car:     ['g:car:desert_road:golden', 'g:car:car_showroom:luxury', 'g:car:city_night:night', 'g:car:coastal_road:sunny']
};

const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean)
  .map(s => s.trim().split(/\s+(.+)/)).map(([k, v]) => [k, v]));
const kinds = Object.keys(PLAN).filter(k => args[k]);
if (!kinds.length) { console.error('أعطِ صورة واحدة على الأقل: npm run make-demo -- --man ./man.jpg'); process.exit(1); }

fs.mkdirSync(OUT, { recursive: true });
const frames = [];
const tmp = path.join(OUT, '.input.jpg');

for (const kind of kinds) {
  const src = path.resolve(args[kind]);
  if (!fs.existsSync(src)) { console.error('الملف غير موجود:', src); continue; }
  // الأصل: نحذف الميتاداتا ونقص بنسبة 4:5
  const origName = `${kind}-original.jpg`;
  await sharp(src).rotate().resize(800, 1000, { fit: 'cover' }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(OUT, origName));
  await sharp(src).rotate().resize(1536, 1536, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 90 }).toFile(tmp);

  for (const styleId of PLAN[kind]) {
    const style = findStyle(styleId);
    if (!style) { console.warn('ستايل غير موجود:', styleId); continue; }
    process.stdout.write(`⏳ ${kind} ← ${style.label} ... `);
    try {
      const buf = await generate(tmp, 'image/jpeg', style.prompt);
      const name = `${kind}-${styleId.replace(/[^a-z0-9_]+/gi, '-')}.jpg`;
      await sharp(buf).resize(800, 1000, { fit: 'cover' }).jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(OUT, name));
      frames.push({ label: style.label, img: `/img/demo/${name}`, orig: `/img/demo/${origName}` });
      console.log('✅');
    } catch (e) { console.log('❌', e.message); }
  }
}
fs.rmSync(tmp, { force: true });

if (!frames.length) { console.error('ما انصنعت أي صورة.'); process.exit(1); }
fs.writeFileSync(path.join(OUT, 'demo.json'), JSON.stringify({ frames }, null, 2));
console.log(`\nتم: ${frames.length} صورة في public/img/demo/. افتح الصفحة الرئيسية وشوف النتيجة.`);
console.log('إذا ما عجبتك صورة، احذفها من demo.json أو أعد تشغيل الأداة.');
