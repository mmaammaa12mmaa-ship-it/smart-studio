// تفعيل التثبيت على الشاشة الرئيسية (آيفون وأندرويد)
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
