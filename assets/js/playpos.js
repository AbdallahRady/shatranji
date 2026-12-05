/* العب الموقف ده: نفس وضع التمرين، بس ضد البوت — البوت بيدافع وإنت بتحاول تقفلها */
import { Board } from './board.js';
import { Chess, BLACK } from './engine.js';
import { botMove } from './sf.js';
import { modal } from './ui.js';

/* الهدف: لو الحل فيه مات بنقول كش مات، وإلا بنقول نفّذ فكرة الدرس */
export function playGoal(solution) {
  return (solution || []).some((m) => String(m).includes('#'))
    ? 'إنت الأبيض والبوت بيدافع. الهدف: كش مات.'
    : 'إنت الأبيض والبوت بيدافع. نفّذ فكرة الدرس وبعدها كمّل المباراة.';
}

export function openPlayPos(opts = {}) {
  const fen0 = opts.fen;
  if (!fen0) return null;
  const title = opts.title || 'الموقف';
  const goal = opts.goal || 'إنت الأبيض والبوت بيدافع. الهدف: كش مات.';
  const m = modal(`
    <h3 style="margin:0 0 .3rem">العب الموقف ده</h3>
    <p class="sh-small sh-muted" style="margin:0 0 .6rem">${title} — ${goal}</p>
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
