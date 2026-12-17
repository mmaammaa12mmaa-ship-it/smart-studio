// ===== أدوات التطبيق =====
// كل أداة: النموذج المستخدم (قابل للتغيير من .env)، تكلفتها بالرصيد، وكيف نبني مدخلات النموذج.
// إذا غيّرت نموذجاً، راجع صفحة النموذج على Replicate (تبويب API) وعدّل دالة input إذا اختلفت أسماء الحقول.

const env = process.env;
const n = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v)) : d);

export const ASPECTS = ['1:1', '4:5', '3:4', '9:16', '16:9'];

export const TOOLS = {
  // تعديل صورة بستايل (الموجود سابقاً)
  edit: {
    label: 'تعديل بستايل', needsImage: true, output: 'image',
    model: env.AI_MODEL || 'black-forest-labs/flux-kontext-pro',
    cost: () => n(env.CREDITS_EDIT, 1),
    input: ({ imageUrl, prompt }) => ({ prompt, input_image: imageUrl, output_format: 'jpg', safety_tolerance: 2 })
  },
  // إنشاء صورة جديدة من وصف نصي (مع صورة مرجعية اختيارية)
  create: {
    label: 'إنشاء من وصف', needsImage: false, output: 'image',
    model: env.T2I_MODEL || 'black-forest-labs/flux-2-pro',
    cost: () => n(env.CREDITS_CREATE, 1),
    input: ({ imageUrl, prompt, aspect, enhance }) => ({
      prompt,
      input_images: imageUrl ? [imageUrl] : [],
      aspect_ratio: imageUrl && aspect === 'match' ? 'match_input_image' : aspect,
      resolution: '1 MP',
      output_format: 'jpg',
      output_quality: 92,
      safety_tolerance: 2,
      prompt_upsampling: !!enhance
    })
  },
  // تحويل صورة إلى فيديو متحرك
  animate: {
    label: 'تحريك صورة (فيديو)', needsImage: true, output: 'video',
    model: env.VIDEO_MODEL || 'bytedance/seedance-2.0',
    cost: ({ duration }) => (duration >= 10 ? n(env.CREDITS_VIDEO_10S, 18) : n(env.CREDITS_VIDEO_5S, 10)),
    input: ({ imageUrl, prompt, duration, audio }) => ({
      prompt: prompt || 'Subtle natural motion, gentle slow camera push-in, cinematic, realistic.',
      image: imageUrl,
      duration,
      resolution: '720p',
      aspect_ratio: 'adaptive',
      generate_audio: !!audio
    })
  },
  // رفع دقة الصورة وتحسين الوجوه
  upscale: {
    label: 'تكبير الدقة (HD)', needsImage: true, output: 'image',
    // نموذج مجتمعي: يُشغّل برقم الإصدار
    model: env.UPSCALE_MODEL || 'nightmareai/real-esrgan:350d32041630ffbe63c8352783a26d94126809164e54085352f8326e53999085',
    cost: () => n(env.CREDITS_UPSCALE, 1),
    input: ({ imageUrl, scale, face }) => ({ image: imageUrl, scale, face_enhance: !!face })
  },
  // إزالة الخلفية (صورة PNG شفافة)
  removebg: {
    label: 'إزالة الخلفية', needsImage: true, output: 'image',
    model: env.BG_MODEL || 'recraft-ai/recraft-remove-background',
    cost: () => n(env.CREDITS_REMOVEBG, 1),
    input: ({ imageUrl }) => ({ image: imageUrl })
  }
};

// حركات جاهزة للفيديو (الوصف الإنجليزي هو ما يُرسل للنموذج)
export const MOTIONS = [
  ['natural', 'حركة طبيعية خفيفة', 'Subtle natural motion, gentle breathing and blinking, slow camera push-in, cinematic and realistic.'],
  ['smile', 'ابتسامة ونظرة للكاميرا', 'The person smiles warmly and looks at the camera naturally, soft head movement, realistic.'],
  ['orbit', 'دوران الكاميرا حول المنتج', 'Smooth slow camera orbit around the product, elegant studio lighting reflections, premium commercial.'],
  ['zoom', 'تقريب سينمائي', 'Slow cinematic zoom in, shallow depth of field, soft light flares.'],
  ['car_drive', 'السيارة تتحرك', 'The car drives forward smoothly on the road, wheels turning, realistic motion blur in the background.'],
  ['wind', 'نسيم وحركة قماش', 'Gentle breeze moving fabric and hair naturally, soft ambient motion.'],
  ['ambient', 'حياة في الخلفية', 'Background comes alive with subtle ambient motion, lights flicker softly, people pass blurred in the distance.']
];

// ===== فلتر أولي للأوصاف (النماذج نفسها عندها فلتر أمان إضافي) =====
const BLOCK = [
  /\bnud(e|ity)\b/i, /\bnaked\b/i, /\bporn/i, /\bsex(ual|y)?\b/i, /\bnsfw\b/i, /\blingerie\b/i, /\bundress/i,
  /\bgore\b/i, /\bbehead/i, /\bchild\s*(abuse|porn)/i, /\bminor\b.*\b(sexy|nude)/i, /\bdeep\s*fake\b/i,
  /عار[يٍ]ة?\b/, /عري\b/, /اباحي/, /إباحي/, /جنس/, /مثير[ةه]?\b/, /ملابس داخلية/, /قطع رأس/, /دماء/
];
export function promptProblem(p) {
  p = String(p || '');
  if (p.length > 1500) return 'الوصف طويل جداً';
  if (BLOCK.some(r => r.test(p))) return 'الوصف فيه محتوى غير مسموح';
  return null;
}

export function publicTools() {
  return {
    tools: Object.fromEntries(Object.entries(TOOLS).map(([id, t]) => [id, {
      label: t.label, needsImage: t.needsImage, output: t.output,
      cost: id === 'animate' ? { 5: t.cost({ duration: 5 }), 10: t.cost({ duration: 10 }) } : t.cost({})
    }])),
    aspects: ASPECTS,
    motions: MOTIONS.map(([id, ar]) => [id, ar])
  };
}
