import { $, api, el, money, logout } from './common.js';
import { isNative, storeBuy, storeRestore, canShare, shareFile } from './native.js';

const TIPS = {
  person: 'نصيحة: صورة وجه واضحة، إضاءة نهارية، بدون نظارات شمسية أو فلاتر.',
  product: 'نصيحة: صوّر المنتج كامل على خلفية بسيطة وبإضاءة جيدة.',
  car: 'نصيحة: صوّر السيارة كاملة من زاوية جانبية أمامية وبإضاءة نهارية.'
};
let tool = 'edit', aspect = '4:5', motion = 'natural', duration = 5, scale = 2;
let me, catalog, subject = 'person', styleId = null, styleLabel = '', sceneSel = null, file = null, poll = null;

try { me = await api('/me'); } catch { location.href = '/login.html'; }
catalog = await api('/catalog');

const q = new URLSearchParams(location.search);
if (q.has('paid')) showBanner('تم الدفع بنجاح، رصيدك ينضاف خلال ثواني.');
if (q.has('canceled')) showBanner('تم إلغاء الدفع.');
if (q.size) history.replaceState(null, '', '/app.html');

function showBanner(t) { $('banner').textContent = t; $('banner').classList.remove('hide'); }

async function refreshMe() {
  me = await api('/me');
  $('credits').textContent = me.credits;
  $('adminLink').classList.toggle('hide', !me.isAdmin);
  $('vbar').classList.toggle('hide', me.emailVerified || me.credits > 0);
  updateGen();
}

// ===== الباقات =====
$('plans').replaceChildren(...catalog.plans.map(p => el('div', { class: 'card plan' + (p.hot ? ' hot' : '') },
  el('div', { class: 'tag' }, p.hot ? 'الأكثر طلباً' : ''),
  el('h3', {}, p.name),
  el('div', { class: 'price' }, money(p.price, catalog.currency), ' ', el('small', {}, p.mode === 'subscription' ? 'شهرياً' : 'مرة واحدة')),
  el('p', { class: 'mut' }, p.desc),
  el('button', { class: p.hot ? 'btn' : 'btn o', type: 'button', onclick: e => buy(p.id, e.currentTarget) }, p.mode === 'subscription' ? 'اشترك' : 'اشترِ')
)));

// ===== نافذة الباقات: تظهر فقط عند الحاجة للدفع =====
let pendingUnlock = null;
function openPlans(why, job) {
  pendingUnlock = job?.id || null;
  $('buyTitle').textContent = job ? 'صورتك جاهزة!' : 'اشحن رصيدك';
  $('buyWhy').textContent = why || 'اختر الباقة المناسبة لك.';
  const t = $('buyThumb');
  if (job) { t.src = `/api/files/${encodeURIComponent(job.id)}/out`; t.classList.remove('hide'); } else t.classList.add('hide');
  $('buy').classList.remove('hide');
  $('buyClose').focus();
}
const closePlans = () => $('buy').classList.add('hide');
$('buyClose').addEventListener('click', closePlans);
$('buy').addEventListener('click', e => { if (e.target === $('buy')) closePlans(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closePlans(); });
$('creditsBtn').addEventListener('click', () => openPlans());

async function buy(planId, btn) {
  try { if (pendingUnlock) sessionStorage.setItem('unlockAfterPay', pendingUnlock); } catch {}
  btn.disabled = true;
  // داخل تطبيق الآيفون/الأندرويد: الدفع عبر أبل أو جوجل (شرط المتاجر)
  if (isNative) {
    try {
      const done = await storeBuy(catalog.storeProducts[planId], me.uid, catalog.rcKeys);
      if (done) { closePlans(); $('msg').className = 'msg ok'; $('msg').textContent = 'تم الشراء، رصيدك ينضاف خلال ثواني.'; await afterPay(); }
    } catch (e) { $('buyWhy').textContent = e.message; }
    btn.disabled = false; return;
  }
  try { const { url } = await api('/checkout', { method: 'POST', body: { planId } }); location.href = url; }
  catch (e) { $('buyWhy').textContent = e.message; btn.disabled = false; }
}

// ===== اختيار الستايل: مختارة + مكتبة كبيرة =====
const lib = catalog.library;
const norm = t => t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
const groupsFor = () => lib.groups.filter(g => g.subjects.includes(subject));
const countFor = () => groupsFor().reduce((n, g) => n + g.scenes.length, 0) * lib.variants.length;

$('grp').addEventListener('change', drawScenes);
$('q').addEventListener('input', drawScenes);

function choose(id, label) { styleId = id; styleLabel = label; $('sel').textContent = label ? 'الستايل المختار: ' + label : ''; updateGen(); }

function drawSubjects() {
  $('subj').replaceChildren(...lib.subjects.map(s => el('button', { type: 'button', 'aria-pressed': s.id === subject,
    onclick: () => { subject = s.id; sceneSel = null; choose(null, ''); drawAll(); } }, s.label)));
}
function drawFeatured() {
  const list = catalog.featured.filter(f => f.subject === subject);
  $('featured').replaceChildren(...(list.length ? list.map(f => el('button', { type: 'button', 'aria-pressed': f.id === styleId,
    onclick: () => { sceneSel = null; choose(f.id, f.label); drawAll(); } }, f.label)) : [el('span', { class: 'mut' }, 'اختار من المكتبة تحت')]));
}
function drawGroups() {
  const cur = $('grp').value;
  $('grp').replaceChildren(el('option', { value: '' }, 'كل الأقسام'), ...groupsFor().map(g => el('option', { value: g.id }, g.label)));
  if (groupsFor().some(g => g.id === cur)) $('grp').value = cur;
  $('libCount').textContent = `(${countFor().toLocaleString('ar')} ستايل)`;
}
function drawScenes() {
  const q = norm($('q').value.trim()), gid = $('grp').value, out = [];
  for (const g of groupsFor()) {
    if (gid && g.id !== gid) continue;
    const hit = g.scenes.filter(([, ar]) => !q || norm(ar).includes(q) || norm(g.label).includes(q));
    if (!hit.length) continue;
    out.push(el('div', { class: 'g' }, g.label));
    for (const [id, ar] of hit) out.push(el('button', { type: 'button', 'aria-pressed': sceneSel?.id === id,
      onclick: () => { sceneSel = { id, ar }; choose(null, ''); drawScenes(); drawVariants(); drawFeatured(); } }, ar));
  }
  $('scenes').replaceChildren(...(out.length ? out : [el('span', { class: 'mut' }, 'ما لقينا نتائج، جرّب كلمة ثانية')]));
}
function drawVariants() {
  $('varWrap').classList.toggle('hide', !sceneSel);
  if (!sceneSel) return;
  $('variants').replaceChildren(...lib.variants.map(([vid, ar]) => {
    const id = `g:${subject}:${sceneSel.id}:${vid}`;
    return el('button', { type: 'button', 'aria-pressed': id === styleId, onclick: () => { choose(id, `${sceneSel.ar} · ${ar}`); drawVariants(); } }, ar);
  }));
}
function drawAll() { drawSubjects(); drawFeatured(); drawGroups(); drawScenes(); drawVariants(); if (tool === 'edit') $('tip').textContent = TIPS[subject]; updateGen(); }

// ===== رفع الصورة =====
function setFile(f) {
  $('msg').textContent = '';
  if (!f) return;
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { $('msg').textContent = /hei[cf]/i.test(f.type + f.name) ? 'صيغة HEIC غير مدعومة. من إعدادات الكاميرا اختر "الأكثر توافقاً" أو ارفع الصورة من المعرض.' : 'الملف لازم يكون صورة JPG أو PNG أو WEBP'; return; }
  if (f.size > 10 * 1024 * 1024) { $('msg').textContent = 'حجم الصورة أكبر من 10 ميغا'; return; }
  file = f;
  const p = $('preview');
  if (p.src) URL.revokeObjectURL(p.src);
  p.src = URL.createObjectURL(f); p.classList.remove('hide');
  $('dropText').classList.add('hide');
  drawTool();
}
$('photo').addEventListener('change', e => setFile(e.target.files[0]));
const drop = $('drop');
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); setFile(e.dataTransfer.files[0]); });

// ===== الأدوات =====
const DESC = {
  edit: 'حوّل صورتك لأي ستايل من آلاف الستايلات الجاهزة.',
  create: 'اكتب وصفاً، والذكاء الاصطناعي يرسم لك صورة احترافية جديدة.',
  animate: 'حوّل أي صورة إلى فيديو قصير متحرك وواقعي.',
  upscale: 'كبّر دقة الصورة ونقّيها، وحسّن الوجوه.',
  removebg: 'شيل خلفية الصورة بدقة، حتى الشعر والتفاصيل الصغيرة.'
};
const T = () => catalog.tools[tool];
const costNow = () => tool === 'animate' ? T().cost[duration] : T().cost;
const seg = (id, items, cur, set) => $(id).replaceChildren(...items.map(([v, l]) =>
  el('button', { type: 'button', 'aria-pressed': String(v) === String(cur), onclick: () => { set(v); drawTool(); } }, l)));

function drawTool() {
  $('tools').replaceChildren(...Object.entries(catalog.tools).map(([id, t]) =>
    el('button', { type: 'button', role: 'tab', 'aria-selected': id === tool, 'aria-pressed': id === tool,
      onclick: () => { tool = id; $('msg').textContent = ''; drawTool(); } }, t.label)));
  $('toolDesc').textContent = DESC[tool];
  for (const id of Object.keys(catalog.tools)) $('box-' + id).classList.toggle('hide', id !== tool);
  $('drop').classList.toggle('hide', false);
  $('dropText').firstChild.textContent = tool === 'create' ? 'صورة مرجعية (اختياري)' : 'اضغط أو اسحب صورة هنا';
  seg('aspects', [...catalog.aspects.map(a => [a, a]), ...(file ? [['match', 'نفس الصورة']] : [])], aspect, v => aspect = v);
  seg('motions', catalog.motions, motion, v => motion = v);
  seg('durations', [[5, `5 ثواني · ${catalog.tools.animate.cost[5]} رصيد`], [10, `10 ثواني · ${catalog.tools.animate.cost[10]} رصيد`]], duration, v => duration = Number(v));
  seg('scales', [[2, '×2'], [4, '×4 (أعلى دقة)']], scale, v => scale = Number(v));
  $('consentWrap').classList.toggle('hide', !(file && ['edit', 'create', 'animate'].includes(tool)));
  $('tip').textContent = tool === 'edit' ? TIPS[subject] : '';
  updateGen();
}

function updateGen() {
  const b = $('gen'); if (!catalog?.tools) return;
  const cost = costNow();
  const ready = tool === 'edit' ? file && styleId
    : tool === 'create' ? $('cPrompt').value.trim().length >= 3
    : !!file;
  const needConsent = file && ['edit', 'create', 'animate'].includes(tool);
  const free = me && me.credits < cost && me.freeLeft > 0 && tool !== 'animate' && me.emailVerified;
  b.disabled = !ready || !me || (needConsent && !$('consent').checked);
  const verb = { edit: 'عدّل الصورة', create: 'أنشئ الصورة', animate: 'حرّك الصورة', upscale: 'كبّر الدقة', removebg: 'شيل الخلفية' }[tool];
  b.textContent = !me ? verb : free ? `${verb} · معاينة مجانية` : me.credits < cost ? `${verb} (${cost} رصيد)` : `${verb} (${cost} رصيد)`;
}
for (const id of ['cPrompt', 'consent', 'cEnhance', 'aAudio', 'uFace', 'aPrompt']) $(id).addEventListener('input', updateGen);

$('gen').addEventListener('click', async () => {
  const fd = new FormData();
  fd.append('tool', tool);
  if (tool === 'edit') fd.append('styleId', styleId);
  if (tool === 'create') { fd.append('prompt', $('cPrompt').value); fd.append('aspect', aspect); fd.append('enhance', $('cEnhance').checked ? '1' : '0'); }
  if (tool === 'animate') { fd.append('prompt', $('aPrompt').value); fd.append('motion', motion); fd.append('duration', String(duration)); fd.append('audio', $('aAudio').checked ? '1' : '0'); }
  if (tool === 'upscale') { fd.append('scale', String(scale)); fd.append('face', $('uFace').checked ? '1' : '0'); }
  if (file && $('consent').checked) fd.append('consent', '1');
  if (file) fd.append('photo', file);
  $('gen').disabled = true; $('msg').textContent = '';
  try {
    const r = await api('/jobs', { method: 'POST', form: fd });
    $('msg').className = 'msg ok';
    $('msg').textContent = r.preview ? 'بدأنا نجهز معاينتك المجانية، تطلع خلال دقيقة تقريباً.'
      : tool === 'animate' ? 'بدأنا نجهز الفيديو، يأخذ عادة من دقيقة إلى 5 دقائق.' : 'بدأنا التجهيز، تطلع النتيجة خلال دقيقة تقريباً.';
    await refreshMe(); await loadJobs();
  } catch (e) {
    $('msg').className = 'msg'; $('msg').textContent = e.message;
    if (e.status === 403) { $('vbar').classList.remove('hide'); $('vbar').scrollIntoView({ behavior: 'smooth' }); }
    if (e.status === 402) openPlans(tool === 'animate' ? 'الفيديو يحتاج رصيد قبل التجهيز. اختر باقة وبعدها حرّك صورتك.' : 'خلصت معايناتك المجانية. اختر باقة وكمّل.');
    updateGen();
  }
});

// ===== المعرض =====
const STATUS = { queued: 'بالانتظار…', processing: 'يتم التجهيز…', failed: 'تعذّر التجهيز', expired: 'انحذفت تلقائياً' };

async function loadJobs() {
  const jobs = await api('/jobs'); lastJobs = jobs;
  // أول ما تجهز معاينة كان ينتظرها، نعرض له الباقات مع صورته
  const ready = jobs.find(j => watching.has(j.id) && j.status === 'done' && j.locked);
  for (const j of jobs) if (['queued', 'processing'].includes(j.status)) watching.add(j.id); else watching.delete(j.id);
  if (ready) setTimeout(() => openPlans(`عجبتك؟ اختر باقة لتحميلها بجودة كاملة وبدون علامة مائية (${ready.cost} رصيد).`, ready), 600);
  $('empty').classList.toggle('hide', jobs.length > 0);
  $('gal').replaceChildren(...jobs.map(j => {
    const src = `/api/files/${encodeURIComponent(j.id)}/out`;
    const done = j.status === 'done' && j.hasOut;
    const im = !done
      ? el('div', {}, ['queued', 'processing'].includes(j.status) ? el('div', { class: 'spin' }) : null, el('div', {}, j.error || STATUS[j.status] || ''))
      : j.kind === 'video'
        ? el('video', { src, controls: true, playsinline: true, muted: true, loop: true, preload: 'metadata', 'aria-label': 'فيديو ' + j.style })
        : el('img', { src, alt: 'نتيجة ' + j.style, loading: 'lazy' });
    return el('div', { class: 'job' },
      el('div', { class: 'im' + (done && j.kind === 'png' && !j.locked ? ' png' : '') }, im,
        j.kind === 'video' && done ? el('span', { class: 'badge' }, 'فيديو') : null,
        done && j.locked ? el('span', { class: 'wm' }, 'معاينة') : null),
      done && j.locked ? el('button', { class: 'btn unlock', type: 'button', onclick: () => unlock(j) }, `افتح بجودة كاملة (${j.cost} رصيد)`) : null,
      el('div', { class: 'meta' }, el('span', {}, j.style),
        done && !j.locked ? el('a', { href: src, target: '_blank', rel: 'noopener' }, 'فتح') : null,
        done && !j.locked && canShare() ? el('button', { type: 'button', onclick: () => shareFile(src, `studio-${j.id.slice(0, 8)}.${j.kind === 'video' ? 'mp4' : j.kind === 'png' ? 'png' : 'jpg'}`).catch(() => {}) }, 'مشاركة / حفظ') : null,
        !['queued', 'processing'].includes(j.status) ? el('button', { type: 'button', onclick: () => del(j.id) }, 'حذف') : null));
  }));
  clearTimeout(poll);
  if (jobs.some(j => ['queued', 'processing'].includes(j.status))) poll = setTimeout(async () => { await loadJobs(); await refreshMe(); }, 4000);
}

// فتح النتيجة: إذا ما عنده رصيد تظهر الباقات مع صورته
let lastJobs = [];
const watching = new Set();
async function unlock(j) {
  try { await api(`/jobs/${encodeURIComponent(j.id)}/unlock`, { method: 'POST' }); await refreshMe(); await loadJobs(); $('msg').className = 'msg ok'; $('msg').textContent = 'تم! صورتك الآن بجودة كاملة وجاهزة للتحميل.'; }
  catch (e) { if (e.status === 402) openPlans(`اختر باقة لتحميل صورتك بجودة كاملة وبدون علامة مائية (${j.cost} رصيد).`, j); else $('msg').textContent = e.message; }
}

async function del(id) {
  try { await api('/jobs/' + encodeURIComponent(id), { method: 'DELETE' }); await loadJobs(); }
  catch (e) { $('msg').textContent = e.message; }
}

$('logout').onclick = logout;
drawAll();
drawTool();
await refreshMe();
await loadJobs();
// بعد الدفع: ننتظر وصول الرصيد ونفتح الصورة التي كان يريدها تلقائياً
async function afterPay() {
  let id = pendingUnlock; try { id = sessionStorage.getItem('unlockAfterPay') || id; sessionStorage.removeItem('unlockAfterPay'); } catch {}
  for (let k = 0; k < 8; k++) {
    await new Promise(r => setTimeout(r, 2500)); await refreshMe(); await loadJobs();
    const j = id && lastJobs.find(x => x.id === id);
    if (j && j.locked && me.credits >= j.cost) { await unlock(j); break; }
    if (!id && me.credits > 0) break;
  }
}
if (q.has('paid')) afterPay();
if (isNative) {
  const r = el('button', { class: 'btn o s', type: 'button', onclick: async () => { try { await storeRestore(me.uid, catalog.rcKeys); $('buyWhy').textContent = 'تمت استعادة المشتريات.'; setTimeout(refreshMe, 3000); } catch (e) { $('buyWhy').textContent = e.message; } } }, 'استعادة المشتريات');
  document.querySelector('.sheet-card').append(r);
  document.querySelector('.sheet-card .small').textContent = 'الدفع يتم عبر حسابك في App Store أو Google Play. الاشتراك يتجدد تلقائياً، وتقدر تلغيه من إعدادات الاشتراكات في جهازك.';
}

$('resend').addEventListener('click', async () => {
  try { const r = await api('/email/resend', { method: 'POST' }); $('vbar').firstChild.textContent = r.already ? 'إيميلك مؤكد.' : 'أرسلنا الرابط مرة ثانية. شوف صندوق الوارد والرسائل غير المرغوبة.'; if (r.already) refreshMe(); }
  catch (err) { $('vbar').firstChild.textContent = err.message; }
});
