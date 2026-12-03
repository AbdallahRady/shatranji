/* التمارين: مسائل متحقق منها بالمحرك */
import { Board } from '../board.js';
import { Chess } from '../engine.js';
import { PUZZLES } from '../../../data/puzzles.js';
import { store } from '../store.js';
import { toast } from '../ui.js';
import { sounds } from '../sounds.js';
import { icon } from '../icons.js';

export function render(root, ctx) {
  const done = store.get('puzzles', {}) || {};
  const doneCount = Object.keys(done).length;

  root.innerHTML = `
    <div class="sh-between" style="margin-bottom:1rem">
      <div>
        <h1 style="margin-bottom:.2rem">التمارين والمسائل</h1>
        <p class="sh-muted sh-small" style="margin:0">كل حل متحقق منه بالمحرك. الهدف تبني عين تشوف النمط بسرعة.</p>
      </div>
      <div class="sh-chip brand">${doneCount} / ${PUZZLES.length} محلولة</div>
    </div>

    <div class="sh-grid" style="grid-template-columns:minmax(0,1fr) 380px;align-items:start">
      <div>
        <div class="sh-card" style="padding:.8rem">
          <div class="sh-between" style="margin-bottom:.5rem">
            <div class="sh-row">
              <span class="sh-chip" id="pTheme"></span>
              <span class="sh-chip" id="pLevel"></span>
            </div>
            <span class="sh-small sh-muted" id="pIndex"></span>
          </div>
          <div id="puzzleBoard"></div>
          <div class="sh-row" style="margin-top:.6rem">
            <button class="sh-btn sh-btn-ghost sh-btn-sm" id="hintBtn">${icon('bulb')} تلميح</button>
            <button class="sh-btn sh-btn-ghost sh-btn-sm" id="retryBtn">${icon('undo')} من الأول</button>
            <button class="sh-btn sh-btn-ghost sh-btn-sm" id="showBtn">${icon('eye')} اعرض الحل</button>
            <button class="sh-btn sh-btn-primary sh-btn-sm" id="nextBtn" style="margin-inline-start:auto">التمرين التالي ${icon('arrowLeft')}</button>
          </div>
          <div id="pFeedback" class="sh-small" style="margin-top:.6rem;min-height:2.4rem;color:var(--muted)">دورك: نفّذ الحل على الرقعة.</div>
        </div>

        <div class="sh-card" style="margin-top:.8rem">
          <b class="sh-small">التمارين</b>
          <div class="sh-row" style="margin-top:.5rem;gap:.35rem">
            ${PUZZLES.map((p, i) => `<button class="sh-btn sh-btn-sm ${done[p.id] ? 'sh-btn-primary' : 'sh-btn-ghost'}" data-jump="${i}">${i + 1}</button>`).join('')}
          </div>
        </div>
      </div>

      <div class="sh-card">
        <h3>إزاي تستفيد من التمارين؟</h3>
        <ul class="sh-small sh-muted">
          <li>اقرا المطلوب: كش مات، ولا مكسب مادة.</li>
          <li>عدّ قطع الخصم ومربعات الهروب قبل أي حركة.</li>
          <li>لو مش لاقي، خد تلميح بدل الحل.</li>
          <li>راجع التمرين تاني بعد يوم — التكرار هو اللي بيثبّت.</li>
        </ul>
        <hr class="sh-hr" />
        <div class="sh-small sh-muted">
          المسائل مبنية على أنماط كلاسيكية، وكل حل متحقق منه بمحرك الموقع قبل النشر.
        </div>
      </div>
    </div>`;

  const host = root.querySelector('#puzzleBoard');
  const fb = root.querySelector('#pFeedback');
  let index = 0;
  let board = null;
  let game = null;

  function load(i) {
    index = (i + PUZZLES.length) % PUZZLES.length;
    const p = PUZZLES[index];
    game = new Chess(p.fen);
    root.querySelector('#pTheme').textContent = p.theme;
    root.querySelector('#pLevel').textContent = p.level === 1 ? 'سهل' : p.level === 2 ? 'متوسط' : 'صعب';
    root.querySelector('#pIndex').textContent = `${index + 1} من ${PUZZLES.length}`;
    fb.textContent = 'دورك: نفّذ الحل على الرقعة.';
    fb.style.color = 'var(--muted)';

    const wanted = p.solution.map((san) => { const g = new Chess(p.fen); return g.sanToMove(san); })
      .filter(Boolean).map((mv) => ({ from: mv.from, to: mv.to, promo: mv.promo || 0 }));

    if (!board) {
      board = new Board(host, {
        game,
        playerColor: 'both',
        showCoords: false,
        onMove: (move) => {
          const ok = wanted.length > 0 && wanted[0].from === move.from && wanted[0].to === move.to && (wanted[0].promo || 0) === (move.promo || 0);
          if (ok) {
            sounds.win();
            fb.innerHTML = `<span style="color:var(--good);font-weight:700">${icon('check')} صح! </span>${p.hint}`;
            if (store.markDone('puzzles', p.id)) {
              window.dispatchEvent(new Event('sh:xp'));
              toast('+10 نقاط', 'good', 1500);
            }
            board.setInteractive(false);
          } else {
            sounds.error();
            game.undoMove();
            board.lastMove = null;
            board.render();
            fb.innerHTML = '<span style="color:var(--danger);font-weight:700">مش دي. </span>فكر في التهديدات والكش الأول.';
          }
        },
      });
    } else {
      board.setGame(game);
      board.setInteractive(true);
      board.lastMove = null;
      board.hintMove = null;
      board.render();
    }
  }

  root.querySelector('#hintBtn').addEventListener('click', () => {
    const p = PUZZLES[index];
    fb.innerHTML = `${icon('bulb')} ${p.hint}`;
    const g = new Chess(p.fen);
    const mv = g.sanToMove(p.solution[0]);
    if (mv) board.showHint(mv);
  });
  root.querySelector('#retryBtn').addEventListener('click', () => load(index));
  root.querySelector('#showBtn').addEventListener('click', () => {
    const p = PUZZLES[index];
    game.load(p.fen);
    board.lastMove = null;
    board.render();
    const g = new Chess(p.fen);
    for (const san of p.solution) {
      const mv = g.sanToMove(san);
      if (!mv) break;
      g.makeMove(mv);
      board.game = g.clone();
      board.lastMove = { from: mv.from, to: mv.to };
      board.render();
    }
    fb.innerHTML = `<span style="color:var(--gold);font-weight:700">الحل: </span>${p.solution.join(' ')} — ${p.hint}`;
    board.setInteractive(false);
  });
  root.querySelector('#nextBtn').addEventListener('click', () => load(index + 1));
  root.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => load(Number(btn.dataset.jump)));
  });

  load(0);
  return null;
}
