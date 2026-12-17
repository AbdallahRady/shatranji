/* أدوات واجهة صغيرة مشتركة */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function el(tag, attrs = {}, html) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== null && v !== undefined) node.setAttribute(k, v);
  }
  if (html !== undefined) node.innerHTML = html;
  return node;
}

export function toast(message, kind = 'info', ms = 2600) {
  let host = document.querySelector('.sh-toasts');
  if (!host) {
    host = el('div', { class: 'sh-toasts' });
    document.body.appendChild(host);
  }
  const node = el('div', { class: `sh-toast sh-toast-${kind}` }, message);
  host.appendChild(node);
  setTimeout(() => { node.classList.add('out'); setTimeout(() => node.remove(), 350); }, ms);
}

const OPEN_MODALS = new Set();

/* أي مودال مفتوح بيتقفل لما الصفحة تتغيّر، عشان مايفضلش عائم فوق صفحة تانية */
export function closeAllModals() {
  document.querySelectorAll('body > .sh-modal').forEach((ov) => {
    const x = ov.querySelector('.sh-modal-x');
    if (x) x.click(); else ov.remove();
  });
  document.querySelectorAll('body > .sh-promo').forEach((e) => e.remove());
  OPEN_MODALS.clear();
}

export function modal(innerHTML, opts = {}) {
  const overlay = el('div', { class: 'sh-modal' });
  overlay.innerHTML = `<div class="sh-modal-box">${opts.close === false ? '' : '<button class="sh-modal-x" type="button" aria-label="إغلاق">×</button>'}${innerHTML}</div>`;
  document.body.appendChild(overlay);
  const close = () => { OPEN_MODALS.delete(close); overlay.remove(); };
  OPEN_MODALS.add(close);
  const x = overlay.querySelector('.sh-modal-x');
  if (x) x.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  return { el: overlay, close };
}

export function bar(value, max, cls = '') {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return `<div class="sh-bar ${cls}"><span style="width:${pct}%"></span></div>`;
}

export function ring(pct, size = 64) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  return `<svg class="sh-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="track"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="fill"
      stroke-dasharray="${c}" stroke-dashoffset="${c - (c * pct) / 100}"/>
  </svg>`;
}

export function arabicNumber(n) { return String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]); }
