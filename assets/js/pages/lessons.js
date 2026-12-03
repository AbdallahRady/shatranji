/* الدروس: قائمة + صفحة درس تفاعلي */
import { Board } from '../board.js';
import { Chess, WHITE, BLACK } from '../engine.js';
import { LESSONS } from '../../../data/lessons.js';
import { COACHES } from '../../../data/coaches.js';
import { store } from '../store.js';
import { toast } from '../ui.js';
import { sounds } from '../sounds.js';
import { icon, em } from '../icons.js';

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
            <span class="ico">${em(l.icon)}</span>
            <h3>${i + 1}. ${l.title}</h3>
          </div>
          <div class="meta"><span>${l.level}</span><span>${l.minutes} دقايق</span><span>${coachOf(l.coach).name}</span></div>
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
      <div>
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
