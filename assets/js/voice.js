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

let token = 0, activeBar = null;
export function voStop() {
  token++; const s = synth(); try { s && s.cancel(); } catch (e) { /* ignore */ }
  if (activeBar) { setBusy(activeBar, false); activeBar = null; }
}

function setBusy(bar, on) {
  const b = bar.querySelector('.vo-play');
  if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.querySelector('.vo-lbl').textContent = on ? 'إيقاف القراءة' : 'اسمع الشرح'; }
  const a = bar.querySelector('.vo-all');
  if (a && !a.hidden) { const w = a.dataset.whole || 'الدرس'; a.classList.toggle('on', on); a.setAttribute('aria-pressed', String(on)); a.querySelector('.vo-lbl').textContent = on ? 'إيقاف ' + w : 'اسمع ' + w + ' كله'; }
}
const say = (bar, msg) => { const m = bar.querySelector('.vo-msg'); if (m) { m.textContent = msg || ''; m.hidden = !msg; } };

export function voSpeak(bar, text) {
  say(bar, '');
  const s = synth();
  if (!s) { say(bar, 'المتصفح ده مش بيدعم القراءة بالصوت.'); return false; }
  const voice = voPickVoice();
  if (!voice) { say(bar, 'مفيش صوت عربي على الجهاز ده، فمش هقرأ بصوت أجنبي. ضيف صوت عربي من إعدادات الجهاز (القراءة الصوتية) وجرّب تاني.'); return false; }
  const clean = voCleanText(text);
  if (!clean) return false;
  voStop();
  const my = token; activeBar = bar; setBusy(bar, true);
  const q = chunks(clean);
  const next = () => {
    if (my !== token) return;
    const part = q.shift();
    if (!part) { setBusy(bar, false); if (activeBar === bar) activeBar = null; return; }
    let u;
    try { u = new window.SpeechSynthesisUtterance(part); } catch (e) { voStop(); return; }
    u.voice = voice; u.lang = voice.lang || 'ar'; u.rate = Number(getPrefs().rate) || 1;
    u.onend = () => setTimeout(next, 120);
    u.onerror = (ev) => { if (my !== token) return; const err = ev && ev.error; if (err === 'canceled' || err === 'interrupted') return; voStop(); if (err === 'not-allowed') say(bar, 'المتصفح منع الصوت. اضغط الزرار تاني.'); };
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
    <button type="button" class="sh-btn sh-btn-ghost sh-btn-sm vo-all" aria-pressed="false" hidden>${icon('sound')} <span class="vo-lbl">اسمع الدرس كله</span></button>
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

function ensureBar(target) {
  let bar = target.nextElementSibling && target.nextElementSibling.classList.contains('vo-bar') ? target.nextElementSibling : null;
  if (!bar) {
    bar = document.createElement('div'); bar.className = 'vo-bar'; bar.innerHTML = barHTML();
    target.insertAdjacentElement('afterend', bar);
    bar.querySelector('.vo-play').addEventListener('click', () => {
      if (activeBar === bar) { voStop(); return; }
      voSpeak(bar, (bar.previousElementSibling ? (bar.previousElementSibling.innerText || bar.previousElementSibling.textContent) : '').replace(/^\s*\d{1,2}\s*\n/, ''));
    });
    bar.querySelector('.vo-all').addEventListener('click', () => {
      if (activeBar === bar) { voStop(); return; }
      voSpeak(bar, lessonText());
    });
    const det = bar.querySelector('details');
    det.addEventListener('toggle', () => { if (det.open) bar.querySelector('.vo-voice').innerHTML = voiceOptions(); });
    bar.querySelector('.vo-voice').addEventListener('change', (e) => { setPref('voice', e.target.value); voStop(); });
    bar.querySelector('.vo-rate').addEventListener('change', (e) => { setPref('rate', Number(e.target.value)); });
  }
  bar.hidden = !(readable(target) && getComputedStyle(target).display !== 'none');
  return bar;
}

/* زرار «اسمع الدرس/الفصل كله» بيتحط على أول شريط صوت جوه صفحة الدرس أو الفصل */
function markWhole(root) {
  const view = root.querySelector('.sh-lesson-view');
  const bars = view ? Array.from(view.querySelectorAll('.vo-bar')).filter((b) => !b.hidden) : [];
  const word = String(location.hash || '').startsWith('#/book/') ? 'الفصل' : 'الدرس';
  const first = (bars.length && (view.querySelector('.st') || view.querySelector('.sh-prose'))) ? bars[0] : null;
  const keep = first ? first.querySelector('.vo-all') : null;
  root.querySelectorAll('.vo-all').forEach((btn) => { if (btn !== keep) btn.hidden = true; });
  if (!keep) return;
  keep.hidden = false;
  keep.dataset.whole = word;
  if (activeBar !== first) {
    keep.classList.remove('on'); keep.setAttribute('aria-pressed', 'false');
    keep.querySelector('.vo-lbl').textContent = 'اسمع ' + word + ' كله';
  }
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
