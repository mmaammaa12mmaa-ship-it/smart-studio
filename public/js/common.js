// أدوات مشتركة للواجهات
export const $ = id => document.getElementById(id);

export async function api(path, { method = 'GET', body, form } = {}) {
  const opts = { method, credentials: 'same-origin', headers: { 'X-Requested-With': 'studio' } };
  if (form) opts.body = form;
  else if (body) { opts.body = JSON.stringify(body); opts.headers['Content-Type'] = 'application/json'; }
  const res = await fetch('/api' + path, opts);
  let data = {};
  try { data = await res.json(); } catch {}
  if (!res.ok) throw Object.assign(new Error(data.error || 'صار خطأ'), { status: res.status });
  return data;
}

export const money = (cents, cur = 'usd') => {
  if (cur.toLowerCase() === 'usd') return '$' + (cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100));
  return new Intl.NumberFormat('ar', { style: 'currency', currency: cur.toUpperCase(), currencyDisplay: 'narrowSymbol', maximumFractionDigits: 2 }).format(cents / 100);
};

export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k.startsWith('aria-')) e.setAttribute(k, String(v));
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return e;
}

export async function logout() {
  try { await api('/logout', { method: 'POST' }); } catch {}
  location.href = '/';
}
