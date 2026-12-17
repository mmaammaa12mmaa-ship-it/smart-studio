// ربط الذكاء الاصطناعي عبر Replicate. المفتاح يبقى على السيرفر فقط.
import fs from 'node:fs';
import { config, findStyle } from './config.js';
import { db, now } from './db.js';
import sharp from 'sharp';
import { saveImage, saveVideo, filePath, detectImage, detectVideo } from './files.js';
import { TOOLS, MOTIONS } from './tools.js';

const API = 'https://api.replicate.com/v1';
const MAX_IMAGE = 40 * 1024 * 1024;
const MAX_VIDEO = 300 * 1024 * 1024;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function rq(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { Authorization: `Bearer ${config.ai.token}`, ...(opts.headers || {}) },
    signal: AbortSignal.timeout(120_000)
  });
  if (!res.ok) throw new Error(`AI API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

// رفع صورة العميل إلى Replicate للحصول على رابط مؤقت
async function uploadInput(full, mime) {
  const form = new FormData();
  form.append('content', new Blob([fs.readFileSync(full)], { type: mime }), 'input');
  const f = await rq(`${API}/files`, { method: 'POST', body: form });
  return f.urls.get;
}

// تشغيل أي نموذج: "owner/name" للنماذج الرسمية، أو "owner/name:version" للنماذج المجتمعية
async function runModel(model, input, timeoutMin = 5) {
  const [name, version] = model.split(':');
  const url = version ? `${API}/predictions` : `${API}/models/${name}/predictions`;
  let p = await rq(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Prefer: 'wait=60' },
    body: JSON.stringify(version ? { version, input } : { input })
  });
  const deadline = Date.now() + timeoutMin * 60_000;
  while (!['succeeded', 'failed', 'canceled'].includes(p.status)) {
    if (Date.now() > deadline) throw new Error('AI timeout');
    await sleep(3000);
    p = await rq(p.urls.get);
  }
  if (p.status !== 'succeeded') throw new Error(`AI ${p.status}: ${String(p.error || '').slice(0, 200)}`);
  const out = Array.isArray(p.output) ? p.output[0] : (p.output?.url || p.output);
  if (typeof out !== 'string') throw new Error('AI returned no file');
  return out;
}

// تحميل النتيجة من نطاقات موثوقة فقط وبحجم محدود، والتحقق من نوعها الحقيقي
async function downloadOutput(url, kind = 'image') {
  const u = new URL(url);
  if (u.protocol !== 'https:' || !config.ai.outputHosts.some(h => u.hostname === h || u.hostname.endsWith('.' + h)))
    throw new Error('untrusted output host');
  const max = kind === 'video' ? MAX_VIDEO : MAX_IMAGE;
  const res = await fetch(u, { redirect: 'error', signal: AbortSignal.timeout(kind === 'video' ? 300_000 : 60_000) });
  if (!res.ok) throw new Error(`download ${res.status}`);
  if (Number(res.headers.get('content-length') || 0) > max) throw new Error('output too large');
  const buf = Buffer.from(await res.arrayBuffer());
  const ok = kind === 'video' ? detectVideo(buf) : detectImage(buf);
  if (buf.length > max || !ok) throw new Error('invalid output');
  return buf;
}

// تعديل صورة بوصف (تستخدمه أداة صور العرض)
export async function generate(full, mime, prompt) {
  if (!config.ai.token) throw new Error('REPLICATE_API_TOKEN missing');
  const imageUrl = await uploadInput(full, mime);
  return downloadOutput(await runModel(TOOLS.edit.model, TOOLS.edit.input({ imageUrl, prompt })));
}

// ===== طابور بسيط يحدد عدد المعالجات في نفس الوقت =====
const queue = [];
let running = 0;

export function enqueue(jobId) { queue.push(jobId); pump(); }
export const queueFull = () => queue.length >= 500;

function pump() {
  while (running < config.ai.concurrency && queue.length) {
    const id = queue.shift();
    running++;
    process_(id).finally(() => { running--; pump(); });
  }
}

const setJob = db.prepare('UPDATE jobs SET status = ?, output_file = ?, error = ?, updated_at = ? WHERE id = ?');
const refund = db.prepare('UPDATE users SET credits = credits + ? WHERE id = ?');
const refundFree = db.prepare('UPDATE users SET free_used = MAX(free_used - 1, 0) WHERE id = ?');

// نسخة معاينة: دقة أقل + علامة مائية متكررة
const MARK = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180"><g transform="rotate(-24 150 90)" font-family="DejaVu Sans, Arial, sans-serif" font-weight="700" text-anchor="middle"><text x="150" y="88" font-size="26" fill="#ffffff" fill-opacity=".55" stroke="#000" stroke-opacity=".35" stroke-width="1">SMART STUDIO</text><text x="150" y="118" font-size="16" fill="#ffffff" fill-opacity=".5" stroke="#000" stroke-opacity=".3" stroke-width=".8">PREVIEW</text></g><path d="M0 180L300 0" stroke="#fff" stroke-opacity=".12" stroke-width="2"/></svg>`);
export async function makePreview(buf) {
  const base = sharp(buf).rotate().resize(720, 720, { fit: 'inside', withoutEnlargement: true });
  const meta = await base.clone().toBuffer({ resolveWithObject: true });
  return sharp(meta.data).flatten({ background: '#ffffff' })
    .composite([{ input: MARK, tile: true, blend: 'over' }])
    .jpeg({ quality: 70 }).toBuffer();
}
const setPreview = db.prepare('UPDATE jobs SET preview_file = ? WHERE id = ?');

async function process_(id) {
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(id);
  if (!job || job.status !== 'queued') return;
  setJob.run('processing', null, null, now(), id);
  try {
    if (!config.ai.token) throw new Error('REPLICATE_API_TOKEN missing');
    const tool = TOOLS[job.tool || 'edit'];
    const params = JSON.parse(job.params || '{}');
    if (!tool) throw new Error('unknown tool');

    let imageUrl = null;
    if (job.input_file) {
      const f = filePath(job.input_file);
      if (!f) throw new Error('missing input');
      imageUrl = await uploadInput(f.full, f.mime);
    }
    if (tool.needsImage && !imageUrl) throw new Error('image required');

    let prompt = params.prompt || '';
    if ((job.tool || 'edit') === 'edit') {
      const style = findStyle(job.style_id);
      if (!style) throw new Error('bad style');
      prompt = style.prompt;
    }
    if (job.tool === 'animate' && params.motion) {
      const m = MOTIONS.find(x => x[0] === params.motion);
      if (m) prompt = [m[2], params.prompt].filter(Boolean).join(' ');
    }

    const outUrl = await runModel(tool.model, tool.input({ ...params, prompt, imageUrl }), tool.output === 'video' ? 15 : 5);
    const buf = await downloadOutput(outUrl, tool.output);
    const name = tool.output === 'video' ? saveVideo(buf) : saveImage(buf);
    if (job.locked) setPreview.run(saveImage(await makePreview(buf)), id);
    setJob.run('done', name, null, now(), id);
  } catch (e) {
    console.error(`[job ${id}]`, e.message);
    const msg = /safety|nsfw|sensitive|flagged/i.test(e.message)
      ? 'رفض الذكاء الاصطناعي الطلب لأسباب أمان المحتوى. رجعنا الرصيد لحسابك.'
      : 'تعذّر التجهيز، رجعنا الرصيد لحسابك. جرّب مرة ثانية أو بصورة أوضح.';
    setJob.run('failed', null, msg, now(), id);
    if (job.locked) refundFree.run(job.user_id); else refund.run(job.cost || 1, job.user_id);
  }
}

// عند تشغيل السيرفر: نكمل الطلبات التي انقطعت
export function resumeJobs() {
  db.prepare("UPDATE jobs SET status = 'queued' WHERE status = 'processing'").run();
  for (const j of db.prepare("SELECT id FROM jobs WHERE status = 'queued' ORDER BY created_at").all()) enqueue(j.id);
}
