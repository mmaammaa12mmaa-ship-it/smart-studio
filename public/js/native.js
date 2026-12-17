// ===== ميزات تطبيق الموبايل (آيفون وأندرويد عبر Capacitor) =====
// على الموقع العادي هذه الدوال ترجع للحل البديل تلقائياً.
const C = window.Capacitor;
export const isNative = !!C?.isNativePlatform?.();
export const platform = isNative ? C.getPlatform() : 'web';
const plugin = name => C?.Plugins?.[name];
if (isNative) document.documentElement.classList.add('native', 'native-' + platform);

// ===== الشراء داخل التطبيق (أبل / جوجل) عبر RevenueCat =====
let configured = false;
async function purchases(uid, keys) {
  const P = plugin('Purchases');
  if (!P) throw new Error('الشراء داخل التطبيق غير متاح في هذه النسخة، حدّث التطبيق');
  if (!configured) {
    const apiKey = platform === 'ios' ? keys.ios : keys.android;
    if (!apiKey) throw new Error('الشراء غير مفعّل حالياً');
    await P.configure({ apiKey, appUserID: uid });
    configured = true;
  }
  return P;
}

export async function storeBuy(productId, uid, keys) {
  const P = await purchases(uid, keys);
  const offerings = await P.getOfferings();
  const pkgs = Object.values(offerings?.all || {}).flatMap(o => o.availablePackages || []);
  const pkg = pkgs.find(p => p.product?.identifier === productId);
  if (!pkg) throw new Error('الباقة غير متوفرة في المتجر حالياً');
  try { await P.purchasePackage({ aPackage: pkg }); }
  catch (e) { if (e?.userCancelled || /cancel/i.test(String(e?.code || e?.message))) return false; throw new Error('ما تمت عملية الشراء'); }
  return true;
}

export async function storeRestore(uid, keys) {
  const P = await purchases(uid, keys);
  await P.restorePurchases();
}

// ===== مشاركة / حفظ النتيجة =====
export const canShare = () => isNative || (!!navigator.canShare && !!window.File);

export async function shareFile(url, name) {
  const blob = await (await fetch(url, { credentials: 'same-origin' })).blob();
  if (isNative && plugin('Filesystem') && plugin('Share')) {
    const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
    const { uri } = await plugin('Filesystem').writeFile({ path: name, data, directory: 'CACHE' });
    await plugin('Share').share({ files: [uri], title: 'استوديو ذكي' });
    return;
  }
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'استوديو ذكي' }); return; }
  window.open(url, '_blank', 'noopener');
}
