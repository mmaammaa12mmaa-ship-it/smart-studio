// يخزن ملفات الواجهة فقط ليفتح التطبيق بسرعة. لا يخزن أي بيانات عملاء أو طلبات /api أبداً.
const CACHE = 'studio-v9';
const SHELL = ['/', '/index.html', '/app.html', '/login.html', '/css/style.css', '/js/common.js', '/js/app.js', '/js/native.js', '/js/login.js', '/js/home.js', '/affiliate.html', '/js/affiliate.js', '/img/logo.svg', '/icons/icon-192.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin')) return;
  // الشبكة أولاً (حتى تصل التحديثات فوراً)، والنسخة المخزنة عند انقطاع الإنترنت
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request)));
});
