/* العب الموقف ده: نفس وضع التمرين، بس ضد البوت — البوت بيدافع وإنت بتحاول تقفلها */
import { Board } from './board.js';
import { Chess, BLACK, WHITE, colorOf } from './engine.js';
import { botMove } from './sf.js';
import { modal } from './ui.js';
import { store } from './store.js';

/* إحصائيات «العب الموقف ده»: كل موقف له عدّاد محلي (بدون أي أرقام مزيفة) */
const STATS = 'playposStats';
const keyOf = (fen) => String(fen || '').trim().split(/\s+/).slice(0, 2).join(' ');

function statsOf(fen) {
  const all = store.get(STATS, {}) || {};
  return Object.assign({ p: 0, w: 0, d: 0 }, all[keyOf(fen)] || {});
}

const cnt = (n) => (n === 1 ? 'مرة' : n === 2 ? 'مرتين' : n <= 10 ? n + ' مرات' : n + ' مرة');

export function playStatsText(fen) {
  const s = statsOf(fen);
  if (!s.p) return '';
  return 'لعبت الموقف ده ' + cnt(s.p) + (s.w ? ' — كسبت ' + cnt(s.w) : '') + (s.d ? ' — وتعادلت ' + cnt(s.d) : '') + '.';
}

export function playWon(fen) { return statsOf(fen).w > 0; }

export function playStatsLine(fen) {
  const t = playStatsText(fen);
  return '<p class="sh-small sh-muted pi-stats" data-pistats="' + keyOf(fen) + '" style="margin:.45rem 0 0"' + (t ? '' : ' hidden') + '>' + t + '</p>';
}

function refresh(fen) {
  const k = keyOf(fen);
  const t = playStatsText(fen);
  document.querySelectorAll('[data-pistats]').forEach((el) => {
    if (el.dataset.pistats !== k) return;
    el.textContent = t;
    el.hidden = !t;
  });
}

function bump(fen, field) {
  const all = store.get(STATS, {}) || {};
  const k = keyOf(fen);
  const row = Object.assign({ p: 0, w: 0, d: 0 }, all[k] || {});
  row[field] = (row[field] || 0) + 1;
  all[k] = row;
  store.set(STATS, all);
  refresh(fen);
}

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
  const onClose = typeof opts.onClose === 'function' ? opts.onClose : null;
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
  let moved = false, settled = false, promoted = false;
  const setStatus = (t, cls) => { statusEl.textContent = t; statusEl.className = 'sh-small ' + (cls || ''); };
  const board = new Board(host, {
    game,
    playerColor: 'w',
    onMove: (mv) => {
      moved = true;
      /* ترقية البيدق = النهاية دي كسبانة، مش لازم توصل مات */
      if (mv && colorOf(mv.piece) === WHITE && (mv.promo || mv.flag === 'promo')) promoted = true;
      after();
    },
  });

  function after() {
    const st = game.status();
    if (st.over) {
      board.setInteractive(false);
      if (!settled) {
        settled = true;
        const drawish = st.reason === 'stalemate' || st.reason === 'material' || st.reason === 'fifty' || st.reason === 'repetition';
        bump(fen0, 'p');
        bump(fen0, st.reason === 'checkmate' || (promoted && !drawish) ? 'w' : 'd');
      }
      if (st.reason === 'checkmate') setStatus('كش مات. خلصتها.', 'good');
      else if (st.reason === 'stalemate') setStatus('الملك اتسد ومفيش كش — تعادل. جرّب تاني.', 'bad');
      else setStatus('الموقف اتقفل بالتعادل. جرّب تاني من الأول.', 'bad');
      return;
    }
    if (promoted && !settled) {
      settled = true;
      bump(fen0, 'p');
      bump(fen0, 'w');
      setStatus('البيدق رقّى. الموقف ده كسبان — تقدر تكمل مات لو حابب.', 'good');
    }
    if (game.turn === BLACK) botTurn();
    else if (promoted) setStatus('البيدق رقّى. الموقف ده كسبان — تقدر تكمل مات لو حابب.', 'good');
    else setStatus('دورك.', '');
  }

  function botTurn() {
    const fen = game.fen();
    if (!promoted) setStatus('البوت بيفكر…', 'sh-muted');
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
    moved = false; settled = false; promoted = false;
    game.load(fen0);
    board.setGame(game);
    board.lastMove = null;
    board.render();
    board.setInteractive(true);
    setStatus('دورك.', '');
  });
  const finish = () => { if (moved && !settled) bump(fen0, 'p'); };
  m.el.querySelector('#piClose').addEventListener('click', () => { dead = true; finish(); m.close(); if (onClose) onClose(); });
  m.el.addEventListener('click', (e) => {
    if (e.target === m.el || (e.target.closest && e.target.closest('.sh-modal-x'))) { dead = true; finish(); if (onClose) onClose(); }
  }, true);
  return null;
}
