import os from 'node:os';
import path from 'node:path';
// إعدادات المشروع: الباقات والستايلات. عدّل هنا بدون لمس باقي الكود.

const env = process.env;

export const config = {
  appUrl: (env.APP_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  port: Number(env.PORT || 3000),
  prod: env.NODE_ENV === 'production',
  trustProxy: env.TRUST_PROXY === '1' ? 1 : false,
  // في الإنتاج نحفظ البيانات خارج مجلد التطبيق، حتى لا تنحذف عند كل تحديث (مهم في Hostinger)
  dataDir: env.DATA_DIR || (env.NODE_ENV === 'production' ? path.join(os.homedir(), 'smart-studio-data') : './data'),
  retentionDays: Math.max(1, Number(env.RETENTION_DAYS || 30)),
  currency: (env.CURRENCY || 'usd').toLowerCase(),
  paymentProvider: env.PAYMENT_PROVIDER || 'stripe',
  // عدد المعاينات المجانية لكل حساب جديد، وحد يومي لكل عنوان IP (يمنع استغلالها بحسابات كثيرة)
  freePreviews: Math.max(0, Number(env.FREE_PREVIEWS ?? 2)),
  freePerIpDay: Math.max(0, Number(env.FREE_PER_IP_DAY ?? 4)),
  ai: {
    token: env.REPLICATE_API_TOKEN || '',
    model: env.AI_MODEL || 'black-forest-labs/flux-kontext-pro',
    concurrency: Math.max(1, Number(env.AI_CONCURRENCY || 3)),
    // نطاقات مسموح تحميل النتائج منها فقط (حماية من SSRF)
    outputHosts: ['replicate.delivery', 'pbxt.replicate.delivery']
  }
};

// الرصيد: كل صورة ناتجة = رصيد واحد
// mode: payment = دفعة واحدة، subscription = اشتراك شهري يتجدد تلقائياً
// price بالسنت (1000 = 10.00)
export const PLANS = [
  { id: 'basic',   name: 'باقة أساسية',   mode: 'payment',      price: 999,  credits: 23,  desc: '23 صورة' },
  { id: 'pro',     name: 'باقة مميزة',    mode: 'payment',      price: 3000, credits: 78,  desc: '78 صورة', hot: true },
  { id: 'monthly', name: 'اشتراك شهري',   mode: 'subscription', price: 4900, credits: 250, desc: '250 صورة كل شهر للمحلات والشركات' }
];

// الستايلات: النص الإنجليزي هو التعليمات التي تُرسل للذكاء الاصطناعي
const KEEP_FACE = 'Keep the exact same person, same face, same identity and facial features. Photorealistic, high detail, natural skin texture.';
const KEEP_PRODUCT = 'Keep the exact same product: same shape, colors, logo, label and text. Do not add or change any text or features on the product. Photorealistic.';

export const STYLES = [
  // ===== صور شخصية: رسمي وعمل =====
  { id: 'formal_suit',  cat: 'personal', label: 'رسمي ببدلة',        prompt: `Turn this into a professional corporate headshot. The person wears a well-fitted dark navy business suit with a crisp white shirt. Soft three-point studio lighting, clean neutral grey backdrop, shallow depth of field, shot on an 85mm lens. ${KEEP_FACE}` },
  { id: 'hijab_formal', cat: 'personal', label: 'حجاب رسمي',         prompt: `Turn this into a professional corporate headshot of a woman wearing an elegant modest hijab fully covering the hair and neck, with a modest tailored professional blazer. Soft studio lighting, clean neutral backdrop, shallow depth of field. ${KEEP_FACE}` },
  { id: 'hijab_color',  cat: 'personal', label: 'حجاب ملوّن ناعم',    prompt: `Turn this into a warm professional portrait of a woman wearing a soft pastel-colored modest hijab fully covering the hair and neck, with a modest cream blouse. Soft natural window light, light beige backdrop, gentle and elegant mood. ${KEEP_FACE}` },
  { id: 'thobe',        cat: 'personal', label: 'دشداشة / ثوب',       prompt: `Turn this into a professional headshot. The man wears a clean, perfectly pressed white traditional Gulf thobe. Soft studio lighting, elegant neutral backdrop, sharp focus. ${KEEP_FACE}` },
  { id: 'shemagh',      cat: 'personal', label: 'ثوب وشماغ',          prompt: `Turn this into a dignified professional portrait. The man wears a white traditional thobe with a neatly arranged red and white shemagh and black agal. Soft studio lighting, warm neutral backdrop. ${KEEP_FACE}` },
  { id: 'abaya',        cat: 'personal', label: 'عباية أنيقة',        prompt: `Turn this into an elegant professional portrait of a woman wearing a refined black abaya with subtle embroidery and a modest hijab. Soft studio lighting, refined neutral backdrop. ${KEEP_FACE}` },
  { id: 'office',       cat: 'personal', label: 'خلفية مكتب',         prompt: `Turn this into a professional headshot with smart business attire, standing in a bright modern office with glass walls softly blurred behind. Natural daylight. ${KEEP_FACE}` },
  { id: 'executive',    cat: 'personal', label: 'مدير تنفيذي',        prompt: `Turn this into a confident executive portrait with premium tailored business attire, arms relaxed, in an upscale boardroom softly blurred behind, dramatic but soft studio lighting, magazine-quality business photo. ${KEEP_FACE}` },
  { id: 'doctor',       cat: 'personal', label: 'طبيب / طبيبة',       prompt: `Turn this into a professional medical portrait wearing a clean white doctor's coat over modest professional clothing, stethoscope around the neck, bright clinic background softly blurred. If the person wears a hijab, keep a modest hijab. ${KEEP_FACE}` },
  { id: 'engineer',     cat: 'personal', label: 'مهندس / مهندسة',     prompt: `Turn this into a professional engineer portrait wearing a modest work shirt and a white safety helmet held under the arm, modern construction site softly blurred behind, golden hour light. If the person wears a hijab, keep a modest hijab. ${KEEP_FACE}` },
  { id: 'graduation',   cat: 'personal', label: 'صورة تخرج',          prompt: `Turn this into a graduation portrait wearing a black graduation gown and cap, university campus softly blurred in the background, warm sunny light, proud and happy expression kept natural. If the person wears a hijab, keep a modest hijab under the cap. ${KEEP_FACE}` },
  { id: 'casual',       cat: 'personal', label: 'كاجوال',             prompt: `Turn this into a friendly professional profile photo with smart casual clothing, natural daylight, softly blurred green park background. ${KEEP_FACE}` },
  { id: 'cafe',         cat: 'personal', label: 'كافيه عصري',         prompt: `Turn this into a relaxed lifestyle portrait with smart casual modest clothing, sitting in a stylish modern cafe with warm lights softly blurred behind, social media profile photo. ${KEEP_FACE}` },
  { id: 'bw_classic',   cat: 'personal', label: 'أبيض وأسود كلاسيك',  prompt: `Turn this into a timeless black and white studio portrait with dark elegant clothing, dramatic Rembrandt lighting, dark backdrop, fine art photography. ${KEEP_FACE}` },
  { id: 'ramadan_p',    cat: 'personal', label: 'رمضان (شخصية)',      prompt: `Turn this into a warm festive portrait with elegant modest traditional clothing, in a cozy Ramadan setting with glowing lanterns and soft golden fairy lights blurred behind. ${KEEP_FACE}` },
  { id: 'eid_p',        cat: 'personal', label: 'العيد (شخصية)',      prompt: `Turn this into a joyful Eid portrait with elegant festive modest clothing, soft pastel balloons and golden decorations softly blurred behind, bright cheerful lighting. ${KEEP_FACE}` },

  // ===== منتجات =====
  { id: 'white_bg',     cat: 'products', label: 'خلفية بيضاء',        prompt: `Place this product on a pure white seamless studio background with a soft realistic contact shadow, centered, e-commerce catalog photo, evenly lit. ${KEEP_PRODUCT}` },
  { id: 'luxury',       cat: 'products', label: 'مشهد فاخر',          prompt: `Place this product on a polished white marble surface with warm elegant lighting and soft gold accents, premium advertising photo, shallow depth of field. ${KEEP_PRODUCT}` },
  { id: 'perfume_oud',  cat: 'products', label: 'عطور وعود',          prompt: `Place this product in an Arabian luxury scene with dark wood, a brass incense burner with gentle oud smoke, rose petals and warm amber light, high-end perfume advertising photo. ${KEEP_PRODUCT}` },
  { id: 'nature',       cat: 'products', label: 'طبيعة',              prompt: `Place this product outdoors on a natural stone surface with soft green leaves and morning sunlight, fresh lifestyle advertising photo. ${KEEP_PRODUCT}` },
  { id: 'pastel',       cat: 'products', label: 'باستيل (مكياج وعناية)', prompt: `Place this product on a soft pastel pink podium with simple geometric shapes and gentle shadows, clean modern beauty and skincare advertising photo. ${KEEP_PRODUCT}` },
  { id: 'jewelry',      cat: 'products', label: 'مجوهرات',            prompt: `Place this product on dark velvet with sparkling soft spotlight highlights and subtle bokeh, luxury jewelry advertising macro photo. ${KEEP_PRODUCT}` },
  { id: 'food',         cat: 'products', label: 'أكل ومطاعم',         prompt: `Present this dish or food product on a rustic wooden table with fresh ingredients around it, warm natural light, appetizing restaurant menu photo, slight steam if hot. Keep the exact same food and packaging. Photorealistic.` },
  { id: 'dates_coffee', cat: 'products', label: 'تمور وقهوة عربية',   prompt: `Place this product beside a traditional Arabic coffee pot (dallah), small cups and dates on an elegant tray, warm hospitable lighting, Middle Eastern lifestyle advertising photo. ${KEEP_PRODUCT}` },
  { id: 'flat_lay',     cat: 'products', label: 'تصوير من الأعلى',    prompt: `Show this product in a clean styled flat lay from directly above on a light textured background with a few minimal complementary props, Instagram-style product photo. ${KEEP_PRODUCT}` },
  { id: 'ad_space',     cat: 'products', label: 'إعلان بمساحة للنص',  prompt: `Place this product on one side of a clean solid-color background that matches its colors, leaving generous empty space on the other side for advertising text, bold modern social media ad photo. Do not add any text. ${KEEP_PRODUCT}` },
  { id: 'tech_desk',    cat: 'products', label: 'إلكترونيات',         prompt: `Place this product on a sleek dark desk with subtle blue and purple neon rim lighting, modern technology advertising photo. ${KEEP_PRODUCT}` },
  { id: 'home_decor',   cat: 'products', label: 'ديكور منزلي',        prompt: `Place this product naturally in a bright modern living room with soft daylight, cozy interior lifestyle photo. ${KEEP_PRODUCT}` },
  { id: 'kids',         cat: 'products', label: 'ألعاب وأطفال',       prompt: `Place this product in a cheerful bright playroom setting with soft colorful shapes, playful kids product photo, no people. ${KEEP_PRODUCT}` },
  { id: 'ramadan',      cat: 'products', label: 'رمضان والعيد',       prompt: `Place this product in an elegant Ramadan and Eid scene with soft glowing lanterns, warm golden lights and subtle crescent decorations, festive advertising photo. ${KEEP_PRODUCT}` },
  { id: 'on_model',     cat: 'products', label: 'على موديل (ملابس)',  prompt: `Show this exact clothing item worn by a modest professional fashion model in a clean bright studio, full outfit visible, fashion catalog photo. Keep the exact same garment design, colors and pattern. Photorealistic.` },
  { id: 'abaya_model',  cat: 'products', label: 'عباية على موديل',    prompt: `Show this exact abaya worn by a model with a modest hijab in an elegant minimal studio with soft beige tones, full length fashion catalog photo. Keep the exact same abaya design, fabric, embroidery and colors. Photorealistic.` }
];

// الستايلات المختارة أعلاه + مكتبة الستايلات الكبيرة (src/catalog.js)
import { buildStyle } from './catalog.js';
const SUBJECT_OF = { personal: 'person', products: 'product' };
for (const s of STYLES) s.subject = SUBJECT_OF[s.cat];

export const findPlan = id => PLANS.find(p => p.id === id);
export const findStyle = id => STYLES.find(s => s.id === id) || buildStyle(id);
