/* الدروس: قائمة + صفحة درس تفاعلي */
import { Board } from '../board.js';
import { Chess, WHITE, BLACK } from '../engine.js';
import { LESSONS } from '../../../data/lessons.js';
import { COACHES } from '../../../data/coaches.js';
import { store } from '../store.js';
import { toast } from '../ui.js';
import { sounds } from '../sounds.js';
import { icon, em } from '../icons.js';
import { DEEP } from '../../../data/lessons_deep.js';
import { diagram, plate, ornament, arNum } from '../art.js';

const PLATE_KIND = { pawn: 'p', knight: 'n', bishop: 'b', queen: 'q', capture: 'r', check: 'k', mate: 'k', castle: 'r', promotion: 'p', fork: 'n', opening: 'p' };

function mountTry(host, spec) {
  const game = new Chess(spec.fen);
  const all = spec.solution.concat(spec.alternatives || []).map((san) => new Chess(spec.fen).sanToMove(san)).filter(Boolean);
  const fb = host.querySelector('.try-fb');
  const board = new Board(host.querySelector('.try-board'), {
    game, playerColor: 'both', showCoords: false,
    onMove: (move) => {
      const ok = all.some((w) => w.from === move.from && w.to === move.to && (w.promo || 0) === (move.promo || 0));
      if (ok) {
        sounds.win();
        fb.innerHTML = `<b class="good">${icon('check')} صح.</b> ${spec.success}`;
        host.classList.add('solved');
        board.setInteractive(false);
      } else {
        sounds.error();
        game.undoMove(); board.lastMove = null; board.render();
        fb.innerHTML = '<b class="bad">مش دي.</b> جرّب تاني أو خد تلميح.';
      }
    },
  });
  host.querySelector('.try-hint').addEventListener('click', () => {
    fb.innerHTML = `${icon('bulb')} ${spec.hint}`;
    const w = all[0];
    const hm = game.legalMoves().find((mv) => w && mv.from === w.from && mv.to === w.to);
    if (hm) board.showHint(hm);
  });
  host.querySelector('.try-reset').addEventListener('click', () => {
    game.load(spec.fen); board.lastMove = null; board.hintMove = null; board.setInteractive(true); board.render();
    host.classList.remove('solved'); fb.textContent = '';
  });
}


export function stepsHTML(steps) {
  return steps.map((st, i) => `
        <section class="st">
          <div class="st-text">
            <div class="st-n">${String(i + 1).padStart(2, '0')}</div>
            <h2>${st.h}</h2>
            ${st.p.map((t) => `<p>${t}</p>`).join('')}
          </div>
          <figure class="st-fig">
            ${diagram(st.fig)}
            <figcaption>${st.fig.cap || ''}</figcaption>
            ${st.try ? `<div class="st-try" data-i="${i}">
              <div class="st-try-h">${icon('target')} جرّب: ${st.try.prompt}</div>
              <div class="try-board"></div>
              <div class="try-fb sh-small"></div>
              <div class="sh-row" style="margin-top:.4rem">
                <button class="sh-btn sh-btn-ghost sh-btn-sm try-hint">${icon('bulb')} تلميح</button>
                <button class="sh-btn sh-btn-ghost sh-btn-sm try-reset">${icon('undo')} من الأول</button>
              </div>
            </div>` : ''}
          </figure>
        </section>`).join('');
}

export function mountTries(root, steps) {
  root.querySelectorAll('.st-try').forEach((h) => mountTry(h, steps[+h.dataset.i].try));
}

export function quizHTML(quiz) {
  if (!quiz || !quiz.length) return '';
  return `<div class="qz"><h3>كويز سريع</h3>${quiz.map((q, i) => `
    <div class="qz-q" data-i="${i}">
      <p><b>${i + 1}. ${q.q}</b></p>
      <div class="qz-o">${q.o.map((o, j) => `<button type="button" class="qz-b" data-j="${j}">${o}</button>`).join('')}</div>
      <div class="qz-w sh-small"></div>
    </div>`).join('')}</div>`;
}

export function mountQuiz(root, quiz) {
  root.querySelectorAll('.qz-q').forEach((el) => {
    const q = quiz[+el.dataset.i];
    el.querySelectorAll('.qz-b').forEach((btn) => btn.addEventListener('click', () => {
      if (el.classList.contains('answered')) return;
      el.classList.add('answered');
      const j = +btn.dataset.j;
      el.querySelectorAll('.qz-b').forEach((x) => { if (+x.dataset.j === q.a) x.classList.add('right'); });
      if (j !== q.a) btn.classList.add('wrong');
      el.querySelector('.qz-w').innerHTML = `${j === q.a ? '<b class="good">صح.</b>' : '<b class="bad">لأ.</b>'} ${q.why}`;
    }));
  });
}

function deepArticle(lesson, deep, idx, coach) {
  return `
    <article class="st-article">
      <div class="st-plate">${plate(PLATE_KIND[lesson.id], String(idx + 1).padStart(2, '0'))}</div>
      <div class="sh-row" style="margin:.8rem 0 .3rem">
        <span class="sh-chip brand">${lesson.level}</span>
        <span class="sh-chip">${deep.steps.length} خطوات</span>
        <span class="sh-chip">${lesson.minutes + deep.steps.length * 2} دقيقة تقريبًا</span>
      </div>
      <h1>${lesson.title}</h1>
      <p class="st-lead">${deep.lead}</p>
      ${stepsHTML(deep.steps)}
      ${ornament()}
      <div class="sh-prose">
        <h3>الخلاصة</h3>
        <ul>${lesson.points.map((p) => `<li>${p}</li>`).join('')}</ul>
      </div>
      <div class="sh-coach" style="margin-top:1rem">
        <div class="sh-avatar">${em(coach.emoji)}</div>
        <div><b class="sh-small">${coach.name}</b><p>${lesson.task ? 'خلصت الشرح. التمرين الأخير على الرقعة اللي جنب: ' + lesson.task.prompt : 'اقرأ الشرح، وبعدين جرّب التمرين.'}</p></div>
      </div>
    </article>`;
}

function coachOf(id) { return COACHES.find((c) => c.id === id) || COACHES[0]; }

export function render(root, ctx) {
  const m = ctx.path.match(/^\/lesson\/([\w-]+)$/);
  if (m) return renderLesson(root, m[1], ctx);
  return renderList(root, ctx);
}

function renderList(root) {
  const done = store.get('lessons', {}) || {};
  const doneCount = Object.keys(done).length;
  root.innerHTML = `
    <div class="sh-between" style="margin-bottom:1rem">
      <div>
        <h1 style="margin-bottom:.2rem">الدروس التفاعلية</h1>
        <p class="sh-muted sh-small" style="margin:0">${LESSONS.length} درس · كل درس شرح قصير وتمرين على رقعة حقيقية</p>
      </div>
      <div class="sh-chip brand">${doneCount} / ${LESSONS.length} مكتمل</div>
    </div>
    <div class="sh-bar" style="margin-bottom:1.2rem"><span style="width:${(doneCount / LESSONS.length) * 100}%"></span></div>
    <div class="sh-grid sh-grid-3">
      ${LESSONS.map((l, i) => `
        <a class="sh-lesson ${done[l.id] ? 'done' : ''}" href="#/lesson/${l.id}">
          <div class="top">
            <h3>${i + 1}. ${l.title}</h3>
          </div>
          <div class="card-plate">${plate(PLATE_KIND[l.id], String(i + 1).padStart(2, '0'))}</div>
          <div class="meta"><span>${l.level}</span><span>${l.minutes + (DEEP[l.id] ? DEEP[l.id].steps.length * 2 : 0)} دقيقة</span>${DEEP[l.id] ? '<span class="deep-tag">شرح موسّع</span>' : ''}<span>${coachOf(l.coach).name}</span></div>
          <p class="sh-small sh-muted" style="margin:0">${l.summary || (l.intro && l.intro[0].slice(0, 80) + '…') || ''}</p>
        </a>`).join('')}
    </div>`;
  return null;
}

function renderLesson(root, id, ctx) {
  const idx = LESSONS.findIndex((l) => l.id === id);
  const lesson = LESSONS[idx];
  if (!lesson) {
    root.innerHTML = '<div class="sh-card"><p>الدرس مش موجود.</p><a class="sh-btn sh-btn-ghost" href="#/lessons">رجوع للدروس</a></div>';
    return null;
  }
  const coach = coachOf(lesson.coach);
  const next = LESSONS[idx + 1];

  root.innerHTML = `
    <a class="sh-btn sh-btn-ghost sh-btn-sm" href="#/lessons" style="margin-bottom:1rem">${icon('arrowRight')} كل الدروس</a>
    <div class="sh-lesson-view">
      ${DEEP[lesson.id] ? `<div>${deepArticle(lesson, DEEP[lesson.id], idx, coach)}</div>` : `      <div>
        <div class="sh-row" style="margin-bottom:.4rem">
          <span class="sh-chip brand">${lesson.level}</span>
          <span class="sh-chip">${lesson.minutes} دقايق</span>
          <span class="sh-chip">درس ${idx + 1} من ${LESSONS.length}</span>
        </div>
        <h1>${em(lesson.icon)} ${lesson.title}</h1>
        <div class="sh-prose">
          ${lesson.intro.map((p) => `<p>${p}</p>`).join('')}
          <h3>النقاط المهمة</h3>
          <ul>${lesson.points.map((p) => `<li>${p}</li>`).join('')}</ul>
        </div>
        <div class="sh-coach" style="margin-top:1rem">
          <div class="sh-avatar">${em(coach.emoji)}</div>
          <div><b class="sh-small">${coach.name}</b><p>${lesson.task ? lesson.task.prompt : 'اقرأ الشرح، وبعدين جرّب التمرين.'}</p></div>
        </div>
      </div>

`}

      <div>
        <div class="sh-card" style="padding:.8rem">
          <div id="taskBoard"></div>
          <div id="taskFeedback" class="sh-small" style="margin-top:.6rem;min-height:2.4rem;color:var(--muted)">
            ${lesson.task ? 'دورك: نفّذ المطلوب على الرقعة.' : 'الدرس ده شرح بدون تمرين.'}
          </div>
          <div class="sh-row" style="margin-top:.4rem">
            ${lesson.task ? `<button class="sh-btn sh-btn-ghost sh-btn-sm" id="hintBtn">${icon('bulb')} تلميح</button>` : ''}
            ${lesson.task ? `<button class="sh-btn sh-btn-ghost sh-btn-sm" id="retryBtn">${icon('undo')} من الأول</button>` : ''}
            <button class="sh-btn sh-btn-primary sh-btn-sm" id="doneBtn" style="margin-inline-start:auto">${icon('check')} علّم كمكتمل</button>
          </div>
        </div>
        ${next ? `<a class="sh-btn sh-btn-ghost" style="margin-top:.7rem;width:100%" href="#/lesson/${next.id}">الدرس التالي: ${next.title} ${icon('arrowLeft')}</a>` : `<a class="sh-btn sh-btn-primary" style="margin-top:.7rem;width:100%" href="#/puzzles">كمّل للتمارين ${icon('arrowLeft')}</a>`}
      </div>
    </div>`;

  if (DEEP[lesson.id]) mountTries(root, DEEP[lesson.id].steps);
  const fb = root.querySelector('#taskFeedback');
  let board = null;
  let solved = false;

  if (lesson.task) {
    const startFen = lesson.task.fen;
    const game = new Chess(startFen);
    const wanted = lesson.task.solution
      .map((san) => { const g = new Chess(startFen); return g.sanToMove(san); })
      .filter(Boolean)
      .map((mv) => ({ from: mv.from, to: mv.to, promo: mv.promo || 0 }));
    const alts = (lesson.task.alternatives || []).map((san) => { const g = new Chess(startFen); return g.sanToMove(san); })
      .filter(Boolean).map((mv) => ({ from: mv.from, to: mv.to, promo: mv.promo || 0 }));
    const all = wanted.concat(alts);

    board = new Board(root.querySelector('#taskBoard'), {
      game,
      playerColor: 'both',
      showCoords: false,
      onMove: (move) => {
        const ok = all.some((w) => w.from === move.from && w.to === move.to && (w.promo || 0) === (move.promo || 0));
        if (ok) {
          solved = true;
          sounds.win();
          fb.innerHTML = `<span style="color:var(--good);font-weight:700">${icon('check')} صح! </span>${lesson.task.success}`;
          if (store.markDone('lessons', lesson.id)) {
            window.dispatchEvent(new Event('sh:xp'));
            toast('+10 نقاط', 'good', 1600);
          }
          board.setInteractive(false);
        } else {
          sounds.error();
          game.undoMove();
          board.lastMove = null;
          board.render();
          fb.innerHTML = '<span style="color:var(--danger);font-weight:700">مش دي الحركة. </span>جرّب تاني، أو خد تلميح.';
        }
      },
    });

    root.querySelector('#hintBtn').addEventListener('click', () => {
      fb.innerHTML = `${icon('bulb')} ${lesson.task.hint}`;
      const hintMove = game.legalMoves().find((mv) => mv.from === wanted[0].from && mv.to === wanted[0].to);
      if (hintMove) board.showHint(hintMove);
    });
    root.querySelector('#retryBtn').addEventListener('click', () => {
      game.load(startFen);
      board.lastMove = null;
      board.hintMove = null;
      board.setInteractive(true);
      board.render();
      solved = false;
      fb.textContent = 'من الأول. جرب تاني.';
    });
  }

  root.querySelector('#doneBtn').addEventListener('click', () => {
    if (store.markDone('lessons', lesson.id)) {
      window.dispatchEvent(new Event('sh:xp'));
      toast('الدرس اتسجل كمكتمل (+10)', 'good');
    } else {
      toast('الدرس ده متسجل قبل كده', 'info');
    }
  });

  return null;
}
