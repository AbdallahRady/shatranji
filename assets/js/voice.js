/* قراءة الشرح بصوت عربي: بتستخدم صوت المتصفح نفسه (من غير مفتاح ولا تكلفة). الاختيار بيتحفظ مع إعدادات الرقعة. */
import { getPrefs, setPref } from './boardprefs.js';
import { icon } from './icons.js';

const TARGETS = '.tr-fb, .an-coach, #teacherBox, #coachText, .st-text, .st-lead, .tbox-inner';
const RATES = { 0.8: 'بطيئة', 1: 'عادية', 1.2: 'سريعة' };

const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') ? window.speechSynthesis : null;
const norm = (l) => String(l || '').replace('_', '-').toLowerCase();
const isAr = (v) => /^ar(-|$)/.test(norm(v.lang));

export function voArabicVoices() {
  const s = synth(); if (!s) return [];
  const all = (s.getVoices() || []).filter(isAr);
  const rank = (v) => { const l = norm(v.lang); return l === 'ar-eg' ? 0 : l === 'ar-sa' ? 1 : 2; };
  return all.map((v, i) => [v, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
}

export function voPickVoice() {
  const list = voArabicVoices(); if (!list.length) return null;
  const want = getPrefs().voice;
  return (want && want !== 'auto' && list.find((v) => v.name === want)) || list[0];
}

/* نص مناسب للقراءة: رموز الكش والمات بتتقرا بالعربي، والأسطر بتتحول لجمل */
const PIECE_AR = { K: 'ملك', Q: 'وزير', R: 'رخ', B: 'فيل', N: 'حصان' };
const FILE_AR = { a: 'ألف', b: 'بي', c: 'سي', d: 'دي', e: 'إي', f: 'إف', g: 'جي', h: 'إتش' };

/* نقلات زي Qd8# أو exd5 أو O-O بتتحول لكلام عربي يتنطق صح */
export function voMoveWords(t) {
  return String(t)
    .replace(/(^|[^A-Za-z0-9])O-O-O(?![A-Za-z0-9])/g, '$1تبييت طويل')
    .replace(/(^|[^A-Za-z0-9])O-O(?![A-Za-z0-9-])/g, '$1تبييت قصير')
    .replace(/(^|[^A-Za-z0-9])([KQRBN])?([a-h])?(x)?([a-h])([1-8])(?:=([QRBN]))?([+#])?(?![A-Za-z0-9])/g, (m, pre, pc, from, cap, f, r, promo, chk) => {
      if (!pc && !from && !cap && !promo && !chk && !/^$|[\s(،.:و]$/.test(pre)) return m;
      const w = [];
      if (pc) w.push(PIECE_AR[pc]);
      if (from) w.push(FILE_AR[from]);
      if (cap) w.push('ياخد');
      w.push(FILE_AR[f], r);
      if (promo) w.push('ويترقى ' + PIECE_AR[promo]);
      if (chk === '#') w.push('كش مات'); else if (chk === '+') w.push('كش');
      return pre + w.join(' ');
    });
}

/* نص مناسب للقراءة: رموز الكش والمات بتتقرا بالعربي، والأسطر بتتحول لجمل */
export function voCleanText(t) {
  return voMoveWords(String(t || ''))
    .replace(/[\u2014\u2013]/g, '، ')
    .replace(/[⏮◀▶]/g, ' ')
    .replace(/\s*\n+\s*/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function chunks(text) {
  const parts = text.split(/(?<=[.!؟?،:])\s+/).filter(Boolean), out = []; let cur = '';
  for (const p of parts) { if ((cur + ' ' + p).length > 180 && cur) { out.push(cur); cur = p; } else cur = cur ? cur + ' ' + p : p; }
  if (cur) out.push(cur); return out;
}

let token = 0, activeBar = null, mode = 'idle'; /* idle | playing | paused */

/* شريط الصوت: زرار واحد بيبدّل بين التشغيل والإيقاف المؤقت، وزرار إيقاف نهائي جنبه */
function setBar(bar, m) {
  if (!bar) return;
  const word = bar.dataset.word || 'الدرس';
  const sig = m + '|' + word + '|' + (bar.dataset.scope || '');
  if (bar.dataset.sig === sig) return; /* نفس الحالة: مفيش داعي نلمس الـDOM (المراقب بيلف على الفاضي) */
  bar.dataset.sig = sig;
  const p = bar.querySelector('.vo-play');
  const st = bar.querySelector('.vo-stop');
  const on = m !== 'idle';
  const idle = bar.dataset.scope === 'whole' ? 'اسمع ' + word + ' كله' : 'اسمع الشرح';
  if (p) {
    p.classList.toggle('on', on);
    p.setAttribute('aria-pressed', String(m === 'playing'));
    p.innerHTML = icon(m === 'playing' ? 'pause' : on ? 'play' : 'sound') +
      ' <span class="vo-lbl">' + (m === 'playing' ? 'إيقاف مؤقت' : m === 'paused' ? 'كمّل القراءة' : idle) + '</span>';
  }
  if (st) st.hidden = !on;
}

const applyBar = (bar) => setBar(bar, activeBar === bar ? mode : 'idle');
const say = (bar, msg) => { const m = bar.querySelector('.vo-msg'); if (m) { m.textContent = msg || ''; m.hidden = !msg; } };

export function voStop() {
  token++;
  const s = synth(); try { s && s.cancel(); } catch (e) { /* ignore */ }
  const bar = activeBar; activeBar = null; mode = 'idle';
  if (bar) { setBar(bar, 'idle'); say(bar, ''); }
}

/* إيقاف مؤقت وكمّل من نفس المكان (المتصفح بيرجع من النص اللي وقف عنده) */
export function voPauseResume(bar) {
  const s = synth(); if (!s || activeBar !== bar) return;
  if (mode === 'playing') {
    try { s.pause(); } catch (e) { return; }
    mode = 'paused'; setBar(bar, 'paused');
  } else if (mode === 'paused') {
    try { s.resume(); } catch (e) { return; }
    mode = 'playing'; setBar(bar, 'playing');
  }
}

export function voSpeak(bar, text) {
  say(bar, '');
  const s = synth();
  if (!s) { say(bar, 'المتصفح ده مش بيدعم القراءة بالصوت.'); return false; }
  const voice = voPickVoice();
  if (!voice) { say(bar, 'مفيش صوت عربي على الجهاز ده، فمش هقرأ بصوت أجنبي. ضيف صوت عربي من إعدادات الجهاز (القراءة الصوتية) وجرّب تاني.'); return false; }
  const clean = voCleanText(text);
  if (!clean) return false;
  voStop();
  const my = token; activeBar = bar; mode = 'playing'; setBar(bar, 'playing');
  const q = chunks(clean);
  const next = () => {
    if (my !== token) return;
    const part = q.shift();
    if (!part) { activeBar = null; mode = 'idle'; setBar(bar, 'idle'); return; }
    let u;
    try { u = new window.SpeechSynthesisUtterance(part); } catch (e) { voStop(); return; }
    u.voice = voice; u.lang = voice.lang || 'ar'; u.rate = Number(getPrefs().rate) || 1;
    u.onend = () => setTimeout(next, 120);
    u.onerror = (ev) => {
      if (my !== token) return;
      const err = ev && ev.error;
      if (err === 'canceled' || err === 'interrupted') return;
      voStop();
      if (err === 'not-allowed') say(bar, 'المتصفح منع الصوت. اضغط الزرار تاني.');
      else if (err === 'audio-busy') say(bar, 'الصوت مشغول في حاجة تانية. جرّب تاني.');
    };
    try { s.speak(u); } catch (e) { voStop(); }
  };
  try { s.resume && s.resume(); } catch (e) { /* ignore */ }
  next(); return true;
}

function voiceOptions() {
  const p = getPrefs();
  const list = voArabicVoices();
  return list.length
    ? [`<option value="auto"${(!p.voice || p.voice === 'auto') ? ' selected' : ''}>تلقائي</option>`].concat(list.map((v) => `<option value="${v.name.replace(/"/g, '&quot;')}"${p.voice === v.name ? ' selected' : ''}>${v.name} (${v.lang})</option>`)).join('')
    : '<option value="auto">مفيش أصوات عربية</option>';
}

function barHTML() {
  const p = getPrefs();
  const opts = voiceOptions();
  const rates = Object.entries(RATES).map(([k, n]) => `<option value="${k}"${Number(p.rate || 1) === Number(k) ? ' selected' : ''}>${n}</option>`).join('');
  return `<button type="button" class="sh-btn sh-btn-ghost sh-btn-sm vo-play" aria-pressed="false">${icon('sound')} <span class="vo-lbl">اسمع الشرح</span></button>
    <button type="button" class="sh-btn sh-btn-ghost sh-btn-sm vo-stop" hidden title="إيقاف القراءة">${icon('stop')} <span class="vo-lbl">إيقاف</span></button>
    <details class="vo-set"><summary>إعدادات الصوت</summary>
      <label class="sh-small">الصوت <select class="vo-voice">${opts}</select></label>
      <label class="sh-small">السرعة <select class="vo-rate">${rates}</select></label>
    </details>
    <p class="sh-small vo-msg" role="status" hidden></p>`;
}

/* نص الدرس كله بالترتيب: المقدمة، وبعدين كل خطوة بعنوانها، وبعدين الخلاصة */
const TEXT_SEL = '.st-lead, .sh-prose p, .st h2, .st .st-text p, .st-fig figcaption, .sh-prose li, .qz-q > p, .qz-o .qz-b, .sh-coach p';

export function lessonText() {
  const out = [];
  const push = (t) => { const v = String(t || '').replace(/\s+/g, ' ').trim(); if (v) out.push(v); };
  const view = document.querySelector('.sh-lesson-view') || document;
  view.querySelectorAll(TEXT_SEL).forEach((el) => push(el.textContent));
  return out.join('. ');
}

const readable = (target) => voCleanText(target.innerText || target.textContent || '').length > 12;

/* الشريط: scope = block (نص بلوك واحد) أو whole (الدرس/الفصل كله) */
function wire(bar, scope) {
  bar.dataset.scope = scope;
  bar.querySelector('.vo-play').addEventListener('click', () => {
    if (activeBar === bar) { voPauseResume(bar); return; }
    if (scope === 'whole') { voSpeak(bar, lessonText()); return; }
    const prev = bar.previousElementSibling;
    voSpeak(bar, (prev ? (prev.innerText || prev.textContent) : '').replace(/^\s*\d{1,2}\s*\n/, ''));
  });
  bar.querySelector('.vo-stop').addEventListener('click', () => { if (activeBar === bar) voStop(); });
  const det = bar.querySelector('details');
  det.addEventListener('toggle', () => { if (det.open) bar.querySelector('.vo-voice').innerHTML = voiceOptions(); });
  bar.querySelector('.vo-voice').addEventListener('change', (e) => { setPref('voice', e.target.value); voStop(); });
  bar.querySelector('.vo-rate').addEventListener('change', (e) => { setPref('rate', Number(e.target.value)); });
}

function ensureBar(target) {
  let bar = target.nextElementSibling && target.nextElementSibling.classList.contains('vo-bar') ? target.nextElementSibling : null;
  if (!bar) {
    bar = document.createElement('div'); bar.className = 'vo-bar'; bar.innerHTML = barHTML();
    target.insertAdjacentElement('afterend', bar);
    wire(bar, 'block');
  }
  bar.hidden = !(readable(target) && getComputedStyle(target).display !== 'none');
  return bar;
}

/* شريط «اسمع الدرس/الفصل كله» بيتحط تحت عنوان الدرس أو الفصل */
function wholeBar(root) {
  const view = root.querySelector('.sh-lesson-view');
  const h1 = view ? view.querySelector('h1') : null;
  if (!h1) return null;
  let bar = h1.nextElementSibling && h1.nextElementSibling.classList.contains('vo-bar') ? h1.nextElementSibling : null;
  if (!bar) {
    bar = document.createElement('div'); bar.className = 'vo-bar vo-bar-whole'; bar.innerHTML = barHTML();
    h1.insertAdjacentElement('afterend', bar);
    wire(bar, 'whole');
  }
  return bar;
}

/* زرار «اسمع الدرس/الفصل كله» بيتحط على أول شريط صوت جوه صفحة الدرس أو الفصل */
function markWhole(root) {
  const word = String(location.hash || '').startsWith('#/book/') ? 'الفصل' : 'الدرس';
  const head = wholeBar(root);
  root.querySelectorAll('.vo-bar').forEach((bar) => {
    bar.dataset.word = word;
    applyBar(bar);
  });
  if (head) { head.hidden = !synth(); applyBar(head); }
}

function sweep() {
  const root = document.getElementById('app'); if (!root) return;
  root.querySelectorAll(TARGETS).forEach((t) => {
    if (t.closest('.vo-bar')) return;
    if (t.matches('.st-lead') && t.closest('.st-text')) return;
    if (t.matches('.tbox-inner') && t.closest('#teacherBox')) return;
    if (t.querySelector('.an-coach, .tr-fb') ) return;
    ensureBar(t);
  });
  markWhole(root);
}

function refreshSelects() {
  const p = getPrefs();
  document.querySelectorAll('.vo-bar').forEach((bar) => {
    const v = bar.querySelector('.vo-voice'), r = bar.querySelector('.vo-rate');
    if (v && v.value !== (p.voice || 'auto') && [...v.options].some((o) => o.value === (p.voice || 'auto'))) v.value = p.voice || 'auto';
    if (r) r.value = String(Number(p.rate || 1));
  });
}

let started = false, raf = 0;
export function voStart() {
  if (started || typeof document === 'undefined') return; started = true;
  const root = document.getElementById('app'); if (!root) return;
  const kick = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; try { sweep(); } catch (e) { /* ignore */ } }); };
  new MutationObserver(kick).observe(root, { childList: true, subtree: true, characterData: true });
  window.addEventListener('hashchange', () => voStop());
  window.addEventListener('pagehide', () => voStop());
  window.addEventListener('sh:boardprefs', refreshSelects);
  const s = synth();
  if (s && s.addEventListener) s.addEventListener('voiceschanged', () => { document.querySelectorAll('.vo-bar').forEach((b) => b.remove()); kick(); });
  kick();
}
