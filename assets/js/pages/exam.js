/* الاختبار المختلط: ١٠ أسئلة عشوائية من كل كويزات الموقع — كتب ودروس — في جلسة واحدة */
import { store } from '../store.js';
import { QUIZZES } from '../../../data/quizzes.js';
import { BOOKS } from '../../../data/library.js';
import { toast, arabicNumber } from '../ui.js';
import { sounds } from '../sounds.js';
import { icon } from '../icons.js';

const COUNT = 10;

/* «اختبارات: ٠» بيقرا كنقطة جنب كلمة، فالصفر بيتقال بالكلام */
function takenLabel(n) {
  const v = Number(n) || 0;
  return v > 0 ? `اختبارات: ${arabicNumber(v)}` : 'اختبارات: ولا واحد';
}

/* كل الأسئلة من كل المصادر بشكل واحد: {q, options, a, why, src} */
function pool() {
  const out = [];
  for (const qz of QUIZZES) {
    for (const q of qz.questions || []) {
      if (!q || !Array.isArray(q.options) || q.options.length < 2) continue;
      if (typeof q.a !== 'number' || q.a < 0 || q.a >= q.options.length) continue;
      out.push({ q: q.q, options: q.options, a: q.a, why: q.why || '', src: qz.title });
    }
  }
  for (const b of BOOKS) {
    for (const ch of b.chapters) {
      for (const q of ch.quiz || []) {
        if (!q || !Array.isArray(q.o) || q.o.length < 2) continue;
        if (typeof q.a !== 'number' || q.a < 0 || q.a >= q.o.length) continue;
        out.push({ q: q.q, options: q.o, a: q.a, why: q.why || '', src: `${b.title} · ${ch.title}` });
      }
    }
  }
  return out;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* عينة من غير أسئلة مكررة، وبنحاول ناخد من كتب مختلفة */
function pickQuestions(all) {
  const seen = new Set();
  const out = [];
  for (const q of shuffle(all)) {
    const key = q.q.trim();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(q);
    if (out.length >= COUNT) break;
  }
  return out;
}

const stateOf = () => store.get('exam', {}) || {};

export function render(root, ctx) {
  const all = pool();
  const st = stateOf();
  let list = [];
  let i = 0;
  let score = 0;
  let wrong = [];
  let answered = false;

  root.innerHTML = `
    <div class="qz-wrap">
      <div class="sh-between qz-top">
        <a class="sh-small sh-muted" href="#/review">→ مراجعة الأفكار</a>
        <div class="qz-count sh-small sh-muted" id="exCount"></div>
      </div>
      <div class="sh-between" style="align-items:flex-end;gap:.6rem;flex-wrap:wrap">
        <div>
          <h1 class="qz-h">اختبار مختلط</h1>
          <p class="sh-muted sh-small" style="margin:.2rem 0 .6rem">${arabicNumber(COUNT)} أسئلة عشوائية من كل كويزات الموقع: كتب ودروس. كل مرة غير اللي قبلها.</p>
        </div>
        <div class="sh-row" style="gap:.35rem">
          <span class="sh-chip" id="exBest">أحسن نتيجة: ${st.best ? arabicNumber(st.best) + ' من ' + arabicNumber(COUNT) : 'لسه'}</span>
          <span class="sh-chip" id="exTaken">${takenLabel(st.taken)}</span>
        </div>
      </div>
      <div class="sh-bar qz-bar"><span id="exProg" style="width:0%"></span></div>
      <div id="exBody"></div>
    </div>`;

  const body = root.querySelector('#exBody');
  const count = root.querySelector('#exCount');
  const prog = root.querySelector('#exProg');

  function start() {
    list = pickQuestions(all);
    i = 0; score = 0; wrong = []; answered = false;
    paint();
  }

  function paint() {
    if (!list.length) {
      count.textContent = '';
      prog.style.width = '0%';
      body.innerHTML = `<div class="sh-card">مفيش أسئلة جاهزة.</div>`;
      return;
    }
    answered = false;
    const q = list[i];
    count.innerHTML = `سؤال <b>${arabicNumber(i + 1)}</b> من <b>${arabicNumber(list.length)}</b>`;
    prog.style.width = `${(i / list.length) * 100}%`;
    body.innerHTML = `
      <div class="sh-card qz-card">
        <div class="sh-small sh-muted" style="margin-bottom:.4rem">${q.src}</div>
        <div class="qz-q">${q.q}</div>
        <div class="qz-opts">
          ${q.options.map((o, oi) => `<button class="qz-opt" data-o="${oi}">${o}</button>`).join('')}
        </div>
        <div class="qz-fb" id="exFb"></div>
      </div>`;
    body.querySelectorAll('.qz-opt').forEach((btn) => {
      btn.addEventListener('click', () => pick(Number(btn.dataset.o)));
    });
  }

  function pick(oi) {
    if (answered) return;
    answered = true;
    const q = list[i];
    const ok = oi === q.a;
    if (ok) { score++; sounds.success && sounds.success(); } else { wrong.push(i); sounds.error && sounds.error(); }
    body.querySelectorAll('.qz-opt').forEach((btn) => {
      const n = Number(btn.dataset.o);
      btn.classList.add('locked');
      if (n === q.a) btn.classList.add('right');
      if (n === oi && !ok) btn.classList.add('bad');
    });
    const fb = body.querySelector('#exFb');
    fb.className = `qz-fb show ${ok ? 'ok' : 'no'}`;
    fb.innerHTML = `<b>${ok ? 'صح' : 'غلط'}</b>، ${q.why}
      <div style="margin-top:.6rem"><button class="sh-btn sh-btn-sm sh-btn-primary" id="exNext">
        ${i === list.length - 1 ? 'النتيجة' : 'السؤال اللي بعده'}
      </button></div>`;
    fb.querySelector('#exNext').addEventListener('click', () => {
      if (i < list.length - 1) { i++; paint(); } else finish();
    });
  }

  function finish() {
    prog.style.width = '100%';
    count.textContent = 'خلصت';
    const prev = stateOf();
    const best = Math.max(prev.best || 0, score);
    store.set('exam', { taken: (prev.taken || 0) + 1, best });
    const bestEl = root.querySelector('#exBest');
    const takenEl = root.querySelector('#exTaken');
    if (bestEl) bestEl.textContent = `أحسن نتيجة: ${arabicNumber(best)} من ${arabicNumber(COUNT)}`;
    if (takenEl) takenEl.textContent = takenLabel((prev.taken || 0) + 1);
    const passed = score >= 7;
    if (passed) {
      store.addXp(10);
      window.dispatchEvent(new Event('sh:xp'));
      toast('+١٠ نقاط، نجحت في الاختبار', 'good', 2000);
    }
    /* الكلام لازم يطابق النتيجة: «٦ من ١٠» مش «نص ونص» */
    const line = score === list.length ? 'كامل. الأسئلة دي كلها تحت السيطرة.'
      : score >= 8 ? 'نجحت. فيه كام واحدة محتاجة مراجعة سريعة.'
        : score >= 6 ? 'قريب. راجع اللي غلطت فيه وبعدها جرّب تاني.'
          : score >= 4 ? 'نص ونص. راجع الأفكار اللي غلطت فيها.'
            : 'محتاج مراجعة. ابدأ ببطاقات الأفكار وبعدها ارجع للاختبار.';
    body.innerHTML = `
      <div class="sh-card qz-result">
        <div class="qz-score">${arabicNumber(score)} من ${arabicNumber(list.length)}</div>
        <p class="sh-muted">${line}</p>
        ${wrong.length ? `<div class="qz-wronglist">${wrong.map((wi) => `<div class="qz-wrongrow"><b>${list[wi].q}</b><span>${list[wi].options[list[wi].a]}</span><i class="sh-small sh-muted">${list[wi].src}</i></div>`).join('')}</div>` : ''}
        <div class="sh-row" style="gap:.5rem;margin-top:.8rem;flex-wrap:wrap">
          <button class="sh-btn sh-btn-sm sh-btn-primary" id="exAgain">${icon('refresh')} اختبار جديد</button>
          <a class="sh-btn sh-btn-sm" href="#/review">راجع الأفكار</a>
          <a class="sh-btn sh-btn-sm" href="#/progress">تقدّمي</a>
        </div>
      </div>`;
    body.querySelector('#exAgain').addEventListener('click', start);
  }

  start();
  return null;
}
