/* الكويز: سؤال ورا سؤال، رد فوري وشرح، وشاشة نتيجة في الآخر */
import { quizById } from '../../../data/quizzes.js';
import { store } from '../store.js';
import { toast, arabicNumber } from '../ui.js';
import { sounds } from '../sounds.js';

export function render(root, ctx) {
  const id = ((ctx.path || '').match(/^\/quiz\/([\w-]+)$/) || [])[1] || 'q1';
  const quiz = quizById(id);
  let i = 0;
  let score = 0;
  const wrong = [];
  let answered = false;

  root.innerHTML = `
    <div class="qz-wrap">
      <div class="sh-between qz-top">
        <a class="sh-small sh-muted" href="#/courses">→ الكورسات</a>
        <div class="qz-count sh-small sh-muted" id="qzCount"></div>
      </div>
      <h1 class="qz-h">${quiz.title}</h1>
      <div class="sh-bar qz-bar"><span id="qzProg" style="width:0%"></span></div>
      <div id="qzBody"></div>
    </div>
  `;

  const body = root.querySelector('#qzBody');
  const count = root.querySelector('#qzCount');
  const prog = root.querySelector('#qzProg');

  function paintQuestion() {
    answered = false;
    const q = quiz.questions[i];
    count.innerHTML = `سؤال <b>${arabicNumber(i + 1)}</b> من <b>${arabicNumber(quiz.questions.length)}</b>`;
    prog.style.width = `${(i / quiz.questions.length) * 100}%`;
    body.innerHTML = `
      <div class="sh-card qz-card">
        <div class="qz-q">${q.q}</div>
        <div class="qz-opts">
          ${q.options.map((o, oi) => `<button class="qz-opt" data-o="${oi}">${o}</button>`).join('')}
        </div>
        <div class="qz-fb" id="qzFb"></div>
      </div>
    `;
    body.querySelectorAll('.qz-opt').forEach((btn) => {
      btn.addEventListener('click', () => pick(Number(btn.dataset.o)));
    });
  }

  function pick(oi) {
    if (answered) return;
    answered = true;
    const q = quiz.questions[i];
    const ok = oi === q.a;
    if (ok) { score++; sounds.success && sounds.success(); } else { wrong.push(i); sounds.error && sounds.error(); }
    body.querySelectorAll('.qz-opt').forEach((btn) => {
      const n = Number(btn.dataset.o);
      btn.classList.add('locked');
      if (n === q.a) btn.classList.add('right');
      if (n === oi && !ok) btn.classList.add('bad');
    });
    const fb = body.querySelector('#qzFb');
    fb.className = `qz-fb show ${ok ? 'ok' : 'no'}`;
    fb.innerHTML = `<b>${ok ? 'صح' : 'غلط'}</b>، ${q.why}
      <div style="margin-top:.6rem"><button class="sh-btn sh-btn-sm sh-btn-primary" id="qzNext">
        ${i === quiz.questions.length - 1 ? 'النتيجة' : 'السؤال اللي بعده'}
      </button></div>`;
    fb.querySelector('#qzNext').addEventListener('click', next);
  }

  function next() {
    if (i < quiz.questions.length - 1) { i++; paintQuestion(); return; }
    finish();
  }

  function finish() {
    prog.style.width = '100%';
    const total = quiz.questions.length;
    const first = store.markDone('quizzes', quiz.id);
    count.textContent = 'خلصت';
    body.innerHTML = `
      <div class="sh-card qz-result">
        <div class="qz-score">${arabicNumber(score)} من ${arabicNumber(total)}</div>
        <p class="sh-muted">${score === total ? 'كامل. الأسئلة دي بقت تحت السيطرة.' : score >= total - 1 ? 'قريب جدًا. راجع السؤال اللي فات.' : 'محتاج مراجعة سريعة قبل ما تكمل.'}</p>
        ${wrong.length ? `<div class="qz-wronglist">${wrong.map((wi) => `<div class="qz-wrongrow"><b>${quiz.questions[wi].q}</b><span>${quiz.questions[wi].options[quiz.questions[wi].a]}</span></div>`).join('')}</div>` : ''}
        <div class="sh-row" style="gap:.5rem;margin-top:.8rem;flex-wrap:wrap">
          <button class="sh-btn sh-btn-sm sh-btn-primary" id="qzAgain">أعد الكويز</button>
          <a class="sh-btn sh-btn-sm" href="#/courses">الكورسات</a>
        </div>
      </div>
    `;
    body.querySelector('#qzAgain').addEventListener('click', () => {
      i = 0; score = 0; wrong.length = 0;
      paintQuestion();
    });
    if (first) toast('+١٠ نقاط', 'success');
  }

  paintQuestion();
  return null;
}
