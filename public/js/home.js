import { $, api, el, money } from './common.js';

// عرض متحرك: صورة أصلية واحدة تتحول لعدة ستايلات
// إذا وُجدت صور حقيقية من أداة make-demo (public/img/demo/demo.json) تُعرض بدل الرسم
{
  const root = document.getElementById('demo');
  if (root) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tag = root.querySelector('.tag'), dots = root.querySelector('.dots');
    let wipe = root.querySelector('.wipe');
    let frames = [...root.querySelectorAll('.frame')], origs = [...root.querySelectorAll('.ofr')];
    let FR = [
      ['رسمي ببدلة · مكتب', 0], ['حجاب رسمي · استوديو', 1], ['ثوب وشماغ · دبي ليلاً', 0],
      ['حجاب · مطبخ رخام', 1], ['عطر · مشهد فاخر', 2], ['سيارة · طريق صحراوي', 3]
    ];
    let i = 0, timer = null, paused = false;

    function buildDots() {
      dots.replaceChildren(...FR.map(([label], n) => {
        const b = document.createElement('button');
        b.type = 'button'; b.setAttribute('aria-label', label);
        b.addEventListener('click', () => { show(n); restart(); });
        return b;
      }));
    }
    function show(n) {
      i = (n + FR.length) % FR.length;
      frames.forEach((f, k) => f.classList.toggle('on', k === i));
      origs.forEach((o, k) => o.classList.toggle('on', k === FR[i][1]));
      tag.textContent = FR[i][0];
      dots.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-current', k === i));
      if (!still && wipe) { wipe.classList.remove('run'); void wipe.getBoundingClientRect(); wipe.classList.add('run'); }
    }
    function restart() {
      clearInterval(timer);
      if (!still && !paused) timer = setInterval(() => show(i + 1), 3000);
    }

    // صور حقيقية من التطبيق
    async function tryReal() {
      try {
        const r = await fetch('/img/demo/demo.json', { cache: 'no-cache' });
        if (!r.ok) return;
        const list = ((await r.json()).frames || []).filter(f => /^\/img\/demo\/[\w.-]+\.jpg$/.test(f.img) && /^\/img\/demo\/[\w.-]+\.jpg$/.test(f.orig));
        if (!list.length) return;
        const origList = [...new Set(list.map(f => f.orig))];
        const mk = (src, cls) => { const im = document.createElement('img'); im.src = src; im.alt = ''; im.className = cls; im.decoding = 'async'; return im; };
        const stage = document.createElement('div'); stage.className = 'stage';
        frames = list.map(f => stage.appendChild(mk(f.img, 'frame')));
        const ow = root.querySelector('.orig'); ow.querySelector('svg')?.remove();
        origs = origList.map(src => ow.insertBefore(mk(src, 'ofr'), ow.firstChild));
        const w = document.createElement('div'); w.className = 'wipe'; stage.append(w);
        root.querySelector('.main').replaceWith(stage);
        FR = list.map(f => [f.label, origList.indexOf(f.orig)]);
        root.classList.add('real');
        return w;
      } catch { /* نبقى على الرسم */ }
    }

    root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { paused = true; restart(); } });
    root.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { paused = false; restart(); } });
    document.addEventListener('visibilitychange', () => { paused = document.hidden; restart(); });

    buildDots(); show(0); restart();
    tryReal().then(w => { if (w) { wipe = w; buildDots(); show(0); restart(); } });
  }
}


api('/affiliate/terms').then(t => {
  $('partnersRate').textContent = t.rate + '%';
}).catch(() => {});
