/* إعدادات الرقعة: ألوان، إحداثيات، سرعة الحركة، طقم القطع. بتتحفظ في المتصفح وبتطبّق على كل الرقع. */
const KEY = 'shatranji.board.v1';
export const THEMES = {
  green: { name: 'أخضر', light: null, dark: null, sw: ['#eef3e2', '#81b64c'] },
  olive: { name: 'زيتي', light: '#eaf0dc', dark: '#7d9b52', sw: ['#eaf0dc', '#7d9b52'] },
  brown: { name: 'بني', light: '#f0d9b5', dark: '#b58863', sw: ['#f0d9b5', '#b58863'] },
  wood: { name: 'خشبي', light: '#ecd3ad', dark: '#a97a4e', sw: ['#ecd3ad', '#a97a4e'] },
  blue: { name: 'أزرق', light: '#dee3e6', dark: '#7f9bab', sw: ['#dee3e6', '#7f9bab'] },
  gray: { name: 'رمادي', light: '#e9e9e7', dark: '#8f9390', sw: ['#e9e9e7', '#8f9390'] },
};
export const SPEEDS = { fast: { name: 'سريعة', k: 0.65 }, normal: { name: 'عادية', k: 1 }, slow: { name: 'بطيئة', k: 1.7 }, off: { name: 'من غير حركة', k: 0 } };
export const SETS = { classic: 'كلاسيك', flat: 'مسطّح', warm: 'دافئ' };

const defaults = { theme: 'green', coords: true, speed: 'normal', set: 'classic', voice: 'auto', rate: 1 };
let prefs = Object.assign({}, defaults);
try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ }

export function getPrefs() { return Object.assign({}, prefs); }
export function animScale() { return (SPEEDS[prefs.speed] || SPEEDS.normal).k; }
export function pieceSet() { return prefs.set; }

export function applyPrefs() {
  const root = document.documentElement;
  const t = THEMES[prefs.theme] || THEMES.green;
  if (t.light) { root.style.setProperty('--sq-light', t.light); root.style.setProperty('--sq-dark', t.dark); }
  else { root.style.removeProperty('--sq-light'); root.style.removeProperty('--sq-dark'); }
  root.dataset.coords = prefs.coords ? 'on' : 'off';
}

export function setPref(key, value) {
  prefs[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* ignore */ }
  applyPrefs();
  window.dispatchEvent(new Event('sh:boardprefs'));
}

const optBtns = (key, map, cur) => Object.entries(map).map(([k, v]) => `<button type="button" class="sh-chip bp-opt${k === cur ? ' on' : ''}" data-bp="${key}" data-v="${k}" aria-pressed="${k === cur}">${typeof v === 'string' ? v : v.name}</button>`).join('');

/* ثيمات بألوان مصغّرة بدل نص: مربّع بنصين لون زي الرقعة نفسها */
const themeBtns = (map, cur) => Object.entries(map).map(([k, v]) => `<button type="button" class="sh-chip bp-opt bp-sw${k === cur ? ' on' : ''}" data-bp="theme" data-v="${k}" aria-pressed="${k === cur}" aria-label="${v.name}" title="${v.name}"><span class="bp-sw-box" style="--a:${v.sw[0]};--b:${v.sw[1]}"></span></button>`).join('');

const setBtns = (map, cur) => Object.entries(map).map(([k, v]) => `<button type="button" class="sh-chip bp-opt bp-set${k === cur ? ' on' : ''}" data-bp="set" data-v="${k}" aria-pressed="${k === cur}"><span class="bp-glyph">♞</span> ${v}</button>`).join('');

export function boardSettingsHTML() {
  const p = prefs;
  return `<div class="sh-card bp-card" style="padding:.7rem">
    <b class="sh-small">شكل الرقعة</b>
    <div class="bp-row"><span class="sh-small sh-muted">الألوان</span><div class="bp-opts">${themeBtns(THEMES, p.theme)}</div></div>
    <div class="bp-row"><span class="sh-small sh-muted">القطع</span><div class="bp-opts">${setBtns(SETS, p.set)}</div></div>
    <div class="bp-row"><span class="sh-small sh-muted">حركة القطع</span><div class="bp-opts">${optBtns('speed', SPEEDS, p.speed)}</div></div>
    <label class="sh-check"><input type="checkbox" class="bp-coords" ${p.coords ? 'checked' : ''}> <span>إظهار الأرقام والحروف</span></label>
    <p class="sh-small sh-muted" style="margin:.5rem 0 0">القطع الكلاسيك من طقم cburnett (CC BY-SA 3.0)، والباقي إعداد الموقع. الاختيار بيتحفظ على جهازك.</p>
  </div>`;
}

export function bindBoardSettings(root) {
  root.querySelectorAll('.bp-opt').forEach((b) => b.addEventListener('click', () => {
    setPref(b.dataset.bp, b.dataset.v);
    root.querySelectorAll(`.bp-opt[data-bp="${b.dataset.bp}"]`).forEach((x) => { const on = x.dataset.v === b.dataset.v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
  }));
  const c = root.querySelector('.bp-coords');
  if (c) c.addEventListener('change', () => setPref('coords', c.checked));
}

applyPrefs();
