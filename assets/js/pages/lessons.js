/* الدروس: قائمة + صفحة درس تفاعلي */
import { LESSONS } from '../../../data/lessons.js';
import { COACHES } from '../../../data/coaches.js';
import { store } from '../store.js';
import { toast, modal } from '../ui.js';
import { icon, em } from '../icons.js';
import { DEEP } from '../../../data/lessons_deep.js';
import { DEEP2 } from '../../../data/lessons_deep2.js';
import { LESSON_QUIZ } from '../../../data/lesson_quiz.js';

const DEEPALL = Object.assign({}, DEEP, DEEP2);
import { diagram, plate, ornament, arNum } from '../art.js';
import { createTrainer } from '../trainer.js';
import { Board } from '../board.js';
import { Chess, WHITE, BLACK } from '../engine.js';
import { botMove } from '../sf.js';
import { mountNotes } from '../notes.js';

const PLATE_KIND = { pawn: 'p', knight: 'n', bishop: 'b', queen: 'q', capture: 'r', check: 'k', mate: 'k', draw: 'k', basicmate: 'r', ladder: 'r', opposition: 'k', castle: 'r', enpassant: 'p', promotion: 'p', fork: 'n', pin: 'b', backrank: 'r', discovered: 'n', smother: 'n', opening: 'p' };

function mountTry(host, spec) {
  const fb = host.querySelector('.try-fb');
  const tr = createTrainer(host.querySelector('.try-board'), {
    setId: spec.setId || 'lessons',
    fen: spec.fen,
    line: spec.solution,
    alternatives: spec.alternatives || [],
    prompt: spec.prompt,
    hint: spec.hint,
    explain: spec.explain || {},
    success: spec.success,
    done: 'صح',
    onSolved: () => { host.classList.add('solved'); fb.textContent = ''; },
  });
  return tr;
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
              <div class="try-board"></div>
              <div class="try-fb sh-small"></div>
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
      ${quizHTML(LESSON_QUIZ[lesson.id] || [])}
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
      <div class="sh-chip brand">${doneCount} من ${LESSONS.length} مكتمل</div>
    </div>
    <div class="sh-bar" style="margin-bottom:1.2rem"><span style="width:${(doneCount / LESSONS.length) * 100}%"></span></div>
    <div class="sh-grid sh-grid-3">
      ${LESSONS.map((l, i) => `
        <a class="sh-lesson ${done[l.id] ? 'done' : ''}" href="#/lesson/${l.id}">
          <div class="top">
            <h3>${i + 1}. ${l.title}</h3>
          </div>
          <div class="card-plate">${plate(PLATE_KIND[l.id], String(i + 1).padStart(2, '0'))}</div>
          <div class="meta"><span>${l.level}</span><span>${l.minutes + (DEEPALL[l.id] ? DEEPALL[l.id].steps.length * 2 : 0)} دقيقة</span>${DEEPALL[l.id] ? '<span class="deep-tag">شرح موسّع</span>' : ''}<span>${coachOf(l.coach).name}</span></div>
          <p class="sh-small sh-muted" style="margin:0">${l.summary || (l.intro && l.intro[0].slice(0, 80) + '…') || ''}</p>
        </a>`).join('')}
    </div>`;
  return null;
}

/* العب الموقف ده: نفس وضع التمرين، بس ضد البوت — البوت بيدافع وإنت بتحاول تقفلها */
function openPlayIt(lesson) {
  const fen0 = lesson.task.fen;
  const m = modal(`
    <h3 style="margin:0 0 .3rem">العب الموقف ده</h3>
    <p class="sh-small sh-muted" style="margin:0 0 .6rem">${lesson.title} — إنت الأبيض والبوت بيدافع. الهدف: كش مات.</p>
    <div id="piBoard"></div>
    <p class="sh-small" id="piStatus" role="status" style="margin:.5rem 0 0">دورك.</p>
    <div class="sh-row" style="margin-top:.6rem">
      <button class="sh-btn sh-btn-ghost sh-btn-sm" id="piReset">من الأول</button>
      <button class="sh-btn sh-btn-primary sh-btn-sm" id="piClose" style="margin-inline-start:auto">اقفل</button>
    </div>`);
  const host = m.el.querySelector('#piBoard');
  const statusEl = m.el.querySelector('#piStatus');
  const game = new Chess(fen0);
  let dead = false;
  const setStatus = (t, cls) => { statusEl.textContent = t; statusEl.className = 'sh-small ' + (cls || ''); };
  const board = new Board(host, { game, playerColor: 'w', onMove: () => { after(); } });

  function after() {
    const st = game.status();
    if (st.over) {
      board.setInteractive(false);
      if (st.reason === 'checkmate') setStatus('كش مات. خلصتها.', 'good');
      else if (st.reason === 'stalemate') setStatus('الملك اتسد ومفيش كش — تعادل. جرّب تاني.', 'bad');
      else setStatus('الموقف اتقفل بالتعادل. جرّب تاني من الأول.', 'bad');
      return;
    }
    if (game.turn === BLACK) botTurn(); else setStatus('دورك.', '');
  }

  function botTurn() {
    const fen = game.fen();
    setStatus('البوت بيفكر…', 'sh-muted');
    board.setInteractive(false);
    const playMove = (mv) => {
      if (dead || game.fen() !== fen || !mv) return;
      board.setInteractive(true);
      board.play(mv);
    };
    botMove(fen, { skill: 2, depth: 4, movetime: 300 })
      .then((r) => playMove(r && r.best ? game.moveFromUci(r.best) : null))
      .catch(() => {
        const list = game.legalMoves();
        playMove(list.length ? list[Math.floor(Math.random() * list.length)] : null);
        setStatus('المحرك مش جاهز، فالبوت بيلعب عشوائي.', 'sh-muted');
      });
  }

  m.el.querySelector('#piReset').addEventListener('click', () => {
    dead = false;
    game.load(fen0);
    board.setGame(game);
    board.lastMove = null;
    board.render();
    board.setInteractive(true);
    setStatus('دورك.', '');
  });
  m.el.querySelector('#piClose').addEventListener('click', () => { dead = true; m.close(); });
  const x = m.el.querySelector('.sh-modal-x');
  if (x) x.addEventListener('click', () => { dead = true; });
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
      ${DEEPALL[lesson.id] ? `<div>${deepArticle(lesson, DEEPALL[lesson.id], idx, coach)}</div>` : `      <div>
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
          ${lesson.task ? '' : '<p class="sh-small sh-muted" style="margin:.6rem 0 0">الدرس ده شرح بدون تمرين.</p>'}
          <div class="sh-row" style="margin-top:.4rem">
            <button class="sh-btn sh-btn-primary sh-btn-sm" id="doneBtn" style="margin-inline-start:auto">${icon('check')} علّم كمكتمل</button>
          </div>
          ${lesson.task ? `<button class="sh-btn sh-btn-ghost sh-btn-sm" id="playItBtn" style="margin-top:.5rem;width:100%">${icon('target')} العب الموقف ده ضد البوت</button>` : ''}
        </div>
        <div class="sh-card" style="padding:.8rem;margin-top:.8rem"><div id="lessonNotes"></div></div>
        ${next ? `<a class="sh-btn sh-btn-ghost" style="margin-top:.7rem;width:100%" href="#/lesson/${next.id}">الدرس التالي: ${next.title} ${icon('arrowLeft')}</a>` : `<a class="sh-btn sh-btn-primary" style="margin-top:.7rem;width:100%" href="#/puzzles">كمّل للتمارين ${icon('arrowLeft')}</a>`}
      </div>
    </div>`;

  if (DEEPALL[lesson.id]) mountTries(root, DEEPALL[lesson.id].steps);
  const lq = LESSON_QUIZ[lesson.id];
  if (lq) mountQuiz(root, lq);

  if (lesson.task) {
    const taskHost = root.querySelector('#taskBoard');
    taskHost.classList.add('sh-task-trainer');
    const tr = createTrainer(taskHost, {
      setId: 'lesson:' + lesson.id,
      fen: lesson.task.fen,
      line: lesson.task.solution,
      alternatives: lesson.task.alternatives || [],
      prompt: lesson.task.prompt,
      hint: lesson.task.hint,
      explain: lesson.task.explain || {},
      success: lesson.task.success,
      done: 'صح',
      onSolved: () => {
        if (store.markDone('lessons', lesson.id)) {
          window.dispatchEvent(new Event('sh:xp'));
          toast('+10 نقاط', 'good', 1600);
        }
      },
    });
  }

  const piBtn = root.querySelector('#playItBtn');
  if (piBtn && lesson.task) piBtn.addEventListener('click', () => openPlayIt(lesson));

  const notesHost = root.querySelector('#lessonNotes');
  if (notesHost) mountNotes(notesHost, 'lesson:' + lesson.id, 'ملاحظاتي على الدرس');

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
