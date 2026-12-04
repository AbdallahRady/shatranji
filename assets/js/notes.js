/* ملاحظات محفوظة: نص لكل درس/فصل، بيتحفظ في المتصفح */
import { store } from './store.js';

const all = () => store.get('notes', {}) || {};

export function getNote(key) {
  return all()[key] || '';
}

export function setNote(key, text) {
  const n = all();
  const t = (text || '').trim();
  if (t) n[key] = t; else delete n[key];
  store.set('notes', n);
  return Object.keys(n).length;
}

export function allNotes() {
  return all();
}

export function notesCount() {
  return Object.keys(all()).length;
}

/* كارت ملاحظات جاهز: host فيه عنصر واحد بس */
export function mountNotes(host, key, label) {
  const val = getNote(key);
  host.innerHTML = `
    <div class="sh-between" style="margin-bottom:.4rem">
      <b class="sh-small">${label || 'ملاحظاتي'}</b>
      <span class="sh-small sh-muted" id="ntState">${val ? 'محفوظة' : 'بتتحفظ لوحدها'}</span>
    </div>
    <textarea class="nt-box" id="ntBox" rows="4" placeholder="اكتب اللي فهمته بكلامك، أو النقلة اللي عايز تفتكرها…">${val}</textarea>
  `;
  const box = host.querySelector('#ntBox');
  const state = host.querySelector('#ntState');
  let t = null;
  box.addEventListener('input', () => {
    state.textContent = 'بيتحفظ…';
    clearTimeout(t);
    t = setTimeout(() => {
      setNote(key, box.value);
      state.textContent = box.value.trim() ? 'محفوظة' : 'فاضية';
    }, 500);
  });
  return null;
}
