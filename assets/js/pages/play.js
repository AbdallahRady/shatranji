/* صفحة اللعب: بورد + بوت + ساعة + قائمة نقلات + مدرب */
import { Board } from '../board.js';
import { Chess, START_FEN, WHITE, BLACK, searchBestMove, typeOf, colorOf } from '../engine.js';
import { icon, em } from '../icons.js';
import { BOTS } from '../../../data/bots.js';
import { describeMove, summarize } from '../coach.js';
import { store } from '../store.js';
import { toast, modal } from '../ui.js';
import { sounds } from '../sounds.js';
import { classifyMove } from '../quality.js';

const RESULT_TEXT = {
  checkmate: 'كش مات',
  stalemate: 'تعادل: ملك مسدود',
  material: 'تعادل: مادة غير كافية',
  fifty: 'تعادل: قاعدة الخمسين',
  repetition: 'تعادل: تكرار الوضع',
  resign: 'استسلام',
  time: 'انتهى الوقت',
};

export function render(root, ctx) {
  const state = {
    game: new Chess(),
    bot: BOTS[2],
    playerColor: 'w',
    board: null,
    over: false,
    thinking: false,
    clockOn: true,
    time: { w: 600, b: 600 },
    tick: null,
    botTimer: null,
    moveRows: [],
    sans: [],
    quals: [],
    lastQual: null,
    prevFen: START_FEN,
    coachText: 'أهلاً بيك. أنا هنا أشرح كل نقلة تلعبها. ابدأ لما تحب.',
    started: false,
  };

  root.innerHTML = `
  <div class="sh-play">
    <div class="sh-play-board">
      <div class="sh-player" id="topPlayer"></div>
      <div id="boardHost" class="sh-board-wrap" style="margin:.6rem 0"></div>
      <div class="sh-player" id="bottomPlayer"></div>
      <div class="sh-row" style="margin-top:.6rem;justify-content:center">
        <span class="sh-chip" id="turnChip">دور الأبيض</span>
        <span class="sh-chip" id="evalChip">التقييم: متوازن</span>
        <span class="sh-chip" id="qualChip" style="display:none"></span>
      </div>
    </div>

    <div class="sh-side">
      <div class="sh-card">
        <div class="sh-between" style="margin-bottom:.6rem">
          <h3 style="margin:0">المباراة</h3>
          <span class="sh-chip" id="botElo">${state.bot.elo}</span>
        </div>
        <label class="sh-small sh-muted">اختار البوت</label>
        <select class="sh-input" id="botSel" style="margin:.25rem 0 .7rem">
          ${BOTS.map((b) => `<option value="${b.id}" ${b.id === state.bot.id ? 'selected' : ''}>${b.name} — ${b.elo}</option>`).join('')}
        </select>
        <div class="sh-row" style="gap:.4rem">
          <button class="sh-btn sh-btn-primary" id="newBtn" style="flex:1">مباراة جديدة</button>
          <button class="sh-btn sh-btn-ghost" id="sideBtn" title="ابدأ بالأسود">${icon('dice')}</button>
        </div>
        <p class="sh-small sh-muted" id="botDesc" style="margin:.6rem 0 0">${state.bot.desc}</p>
      </div>

      <div class="sh-card" style="padding:.6rem">
        <div class="sh-between" style="margin-bottom:.4rem">
          <b class="sh-small">النقلات</b>
          <span class="sh-small sh-muted" id="moveCount">0</span>
        </div>
        <div class="sh-moves" id="moves"><div class="sh-empty sh-small">لسه مفيش نقلات</div></div>
      </div>

      <div class="sh-card" style="padding:.6rem">
        <b class="sh-small">شارات النقلات</b>
        <div class="qlegend">
          <span><i class="qmini q-brilliant">!!</i> عبقرية</span>
          <span><i class="qmini q-book">▤</i> كتاب</span>
          <span><i class="qmini q-best">★</i> ممتاز</span>
          <span><i class="qmini q-excellent">✓</i> جيد جدًا</span>
          <span><i class="qmini q-good">·</i> جيد</span>
          <span><i class="qmini q-inaccuracy">?!</i> غير دقيق</span>
          <span><i class="qmini q-mistake">?</i> خطأ</span>
          <span><i class="qmini q-blunder">??</i> خطأ فادح</span>
        </div>
        <p class="sh-small sh-muted" style="margin:.4rem 0 0">التقييم بيتحسب بمحرك الموقع بعد كل نقلة ليك.</p>
      </div>

      <div class="sh-controls">
        <button class="sh-btn sh-btn-ghost" id="undoBtn"><i>${icon('undo')}</i>تراجع</button>
        <button class="sh-btn sh-btn-ghost" id="hintBtn"><i>${icon('bulb')}</i>تلميح</button>
        <button class="sh-btn sh-btn-ghost" id="flipBtn"><i>${icon('refresh')}</i>اقلب</button>
        <button class="sh-btn sh-btn-ghost" id="resignBtn"><i>${icon('flag')}</i>استسلم</button>
      </div>

      <div class="sh-coach">
        <div class="sh-avatar">${icon('crown')}</div>
        <div>
          <b class="sh-small">مدرب الأساسيات</b>
          <p id="coachText">${state.coachText}</p>
        </div>
      </div>
    </div>
  </div>`;

  const boardHost = root.querySelector('#boardHost');
  const movesEl = root.querySelector('#moves');
  const coachEl = root.querySelector('#coachText');
  const turnChip = root.querySelector('#turnChip');
  const evalChip = root.querySelector('#evalChip');

  state.board = new Board(boardHost, {
    game: state.game,
    orientation: state.playerColor,
    playerColor: state.playerColor,
    onMove: (move) => handleMove(move),
  });

  function playerLabel(color, isBot) {
    if (isBot) {
      return `<div class="sh-avatar">${em(state.bot.emoji)}</div>
        <div class="sh-player-info"><b>${state.bot.name}</b><span>${state.bot.tag} · ${state.bot.elo} إيلو</span></div>
        <div class="sh-clock" data-clock="${color}">10:00</div>`;
    }
    return `<div class="sh-avatar">${icon('user')}</div>
      <div class="sh-player-info"><b>أنت</b><span>${color === 'w' ? 'الأبيض' : 'الأسود'}</span></div>
      <div class="sh-clock" data-clock="${color}">10:00</div>`;
  }

  function refreshPlayers() {
    const botColor = state.playerColor === 'w' ? 'b' : 'w';
    root.querySelector('#topPlayer').innerHTML = playerLabel(botColor, true);
    root.querySelector('#bottomPlayer').innerHTML = playerLabel(state.playerColor, false);
  }

  function updateClocks() {
    document.querySelectorAll('[data-clock]').forEach((el) => {
      const c = el.dataset.clock;
      const t = state.time[c];
      const m = Math.floor(t / 60);
      const s = t % 60;
      el.textContent = `${m}:${String(s).padStart(2, '0')}`;
      el.classList.toggle('low', t <= 30);
      el.classList.toggle('active', state.game.turn === (c === 'w' ? WHITE : BLACK) && !state.over);
    });
  }

  function startClock() {
    if (state.tick || !state.clockOn) return;
    state.tick = setInterval(() => {
      if (state.over) return;
      const c = state.game.turn === WHITE ? 'w' : 'b';
      state.time[c] = Math.max(0, state.time[c] - 1);
      updateClocks();
      if (state.time[c] === 0) endGame('time', state.game.turn === WHITE ? '0-1' : '1-0');
    }, 1000);
  }

  function rebuildRows() {
    const rows = [];
    for (let i = 0; i < state.sans.length; i += 2) rows.push({ n: i / 2 + 1, w: state.sans[i], b: state.sans[i + 1] || '' });
    state.moveRows = rows;
  }

  function updateMoves(move) {
    if (move && move.san) state.sans.push(move.san);
    rebuildRows();
    root.querySelector('#moveCount').textContent = state.moveRows.length;
    if (!state.moveRows.length) {
      movesEl.innerHTML = '<div class="sh-empty sh-small">لسه مفيش نقلات</div>';
      return;
    }
    const badge = (i) => {
      const q = state.quals[i];
      return q ? `<span class="qmini ${q.cls}" title="${q.label}">${q.short}</span>` : '';
    };
    movesEl.innerHTML = state.moveRows.map((r, idx) => `
      <div class="sh-move-row">
        <span class="num">${r.n}.</span>
        <span class="mv ${idx === state.moveRows.length - 1 && !r.b ? 'current' : ''}">${r.w}${badge(idx * 2)}</span>
        <span class="mv ${idx === state.moveRows.length - 1 && r.b ? 'current' : ''}">${r.b || ''}${badge(idx * 2 + 1)}</span>
      </div>`).join('');
    movesEl.scrollTop = movesEl.scrollHeight;
  }

  function updateStatus() {
    const turn = state.game.turn === WHITE ? 'الأبيض' : 'الأسود';
    turnChip.textContent = state.over ? 'انتهت المباراة' : (state.thinking ? 'البوت بيفكر' : `دور ${turn}`);
    turnChip.classList.toggle('thinking', !!state.thinking && !state.over);
    root.querySelector('#topPlayer').classList.toggle('thinking', !!state.thinking && !state.over);
    if (state.over) return;
    const ev = searchBestMove(state.game, { depth: 1, timeMs: 80 });
    const cp = Math.round(ev.score * (state.game.turn === WHITE ? 1 : -1));
    const txt = Math.abs(cp) < 40 ? 'متوازن' : `${cp > 0 ? 'الأبيض' : 'الأسود'} +${(Math.abs(cp) / 100).toFixed(1)}`;
    evalChip.textContent = `التقييم: ${txt}`;
  }

  /* جودة النقلة: بتتحسب في الخلفية بعد ما النقلة تظهر، عشان اللعب ما يتأخرش */
  function judgeMove(fenBefore, san, toSq, index) {
    setTimeout(() => {
      let q = null;
      try { q = classifyMove(fenBefore, san, { depth: 3, timeMs: 350 }); } catch (e) { q = null; }
      if (!q) return;
      state.quals[index] = q;
      state.lastQual = q;
      if (index === state.sans.length - 1) {
        state.board.clearBadges();
        state.board.setBadge(toSq, q);
        const qChip = root.querySelector('#qualChip');
        if (qChip) {
          qChip.className = 'sh-chip ' + q.cls;
          qChip.textContent = q.label;
          qChip.style.display = '';
        }
      }
      updateMoves(null);
    }, 0);
  }

  function handleMove(move) {
    const fenBefore = state.prevFen || START_FEN;
    state.prevFen = state.game.fen();
    const mine = colorOf(move.piece) === (state.playerColor === 'w' ? WHITE : BLACK);
    updateMoves(move);
    updateStatus();
    if (mine && move.san) judgeMove(fenBefore, move.san, move.to, state.sans.length - 1);
    const st = state.game.status();
    if (st.over) {
      endGame(st.reason, st.result);
      return;
    }
    if (state.game.turn !== (state.playerColor === 'w' ? WHITE : BLACK)) {
      scheduleBot();
    }
  }

  function cancelBot() {
    clearTimeout(state.botTimer);
    state.botTimer = null;
    state.thinking = false;
  }

  function scheduleBot() {
    if (state.over) return;
    cancelBot();
    state.thinking = true;
    updateStatus();
    coachEl.textContent = `${state.bot.name} بيفكر...`;
    // وقت تفكير طبيعي: من 0.8 لـ 2.5 ثانية، أطول شوية لو الوضع معقد
    const n = state.game.legalMoves().length;
    const delay = Math.min(2500, 800 + Math.random() * 900 + Math.max(0, n - 20) * 22);
    const fenAtStart = state.game.fen();
    state.botTimer = setTimeout(() => {
      state.botTimer = null;
      if (state.over || state.game.fen() !== fenAtStart) { state.thinking = false; updateStatus(); return; }
      const res = searchBestMove(state.game, {
        depth: state.bot.depth,
        noise: state.bot.noise,
        timeMs: state.bot.timeMs,
      });
      state.thinking = false;
      if (!res.move) { updateStatus(); return; }
      const before = state.game.clone();
      state.board.play(res.move);
      coachEl.textContent = `${state.bot.name}: ${describeMove(before, res.move)}`;
    }, delay);
  }

  /* مراجعة سريعة: بنعد نقلات اللاعب بس من شارات الجودة اللي اتحسبت في الخلفية */
  function reviewMine() {
    const out = { total: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0, worst: null };
    const mineIsWhite = state.playerColor === 'w';
    for (let i = 0; i < state.quals.length; i++) {
      const q = state.quals[i];
      if (!q) continue;
      const isWhiteMove = i % 2 === 0;
      if (isWhiteMove !== mineIsWhite) continue;
      out.total++;
      if (q.key === 'blunder') { out.blunder++; if (!out.worst || q.loss > (out.worst.loss || 0)) out.worst = { n: Math.floor(i / 2) + 1, san: state.sans[i], label: q.label, loss: q.loss }; }
      else if (q.key === 'mistake') { out.mistake++; if (!out.worst) out.worst = { n: Math.floor(i / 2) + 1, san: state.sans[i], label: q.label, loss: q.loss }; }
      else if (q.key === 'inaccuracy') { out.inaccuracy++; }
      else out.good++;
    }
    return out;
  }

  function endGame(reason, result) {
    if (state.over) return;
    state.over = true;
    cancelBot();
    updateStatus();
    state.board.setInteractive(false);
    clearInterval(state.tick);
    state.tick = null;
    const playerResult = result === '1/2-1/2' ? 'draw' : ((result === '1-0' && state.playerColor === 'w') || (result === '0-1' && state.playerColor === 'b') ? 'win' : 'lose');
    if (playerResult === 'win') sounds.win();
    else if (playerResult === 'lose') sounds.lose();

    const record = {
      date: new Date().toISOString(),
      bot: state.bot.name,
      botId: state.bot.id,
      result,
      reason,
      moves: state.moveRows,
      playerColor: state.playerColor,
      pgn: buildPgn(),
    };
    store.saveGame(record);

    const title = playerResult === 'win' ? 'كسبت!' : playerResult === 'draw' ? 'تعادل' : 'خسرت';
    const rev = reviewMine();
    const m = modal(`
      <h2 style="margin-bottom:.2rem">${title}</h2>
      <p class="sh-muted">${RESULT_TEXT[reason] || reason} · ضد ${state.bot.name}</p>
      ${rev.total ? `<div class="rev-box">
        <div class="sh-between"><b class="sh-small">مراجعة سريعة لنقلاتك</b><span class="sh-chip">${rev.total === 1 ? 'نقلة واحدة' : rev.total === 2 ? 'نقلتين' : rev.total + ' نقلات'}</span></div>
        <div class="rev-rows">
          <div><span>ممتازة أو جيدة</span><b>${rev.good}</b></div>
          <div><span>غير دقيقة</span><b>${rev.inaccuracy}</b></div>
          <div><span>خطأ</span><b>${rev.mistake}</b></div>
          <div><span>خطأ فادح</span><b>${rev.blunder}</b></div>
        </div>
        ${rev.worst ? `<p class="sh-small sh-muted" style="margin:.5rem 0 0">أكبر غلطة: نقلة ${rev.worst.n} — ${rev.worst.san} (${rev.worst.label}).</p>` : '<p class="sh-small sh-muted" style="margin:.5rem 0 0">مفيش غلطات كبيرة. مباراة نظيفة.</p>'}
      </div>` : ''}
      <div class="sh-row" style="margin-top:1rem">
        <button class="sh-btn sh-btn-primary" id="againBtn">مباراة جديدة</button>
        <button class="sh-btn sh-btn-ghost" id="analyzeBtn">حلّل المباراة</button>
      </div>
    `);
    m.el.querySelector('#againBtn').addEventListener('click', () => { m.close(); newGame(); });
    m.el.querySelector('#analyzeBtn').addEventListener('click', () => { m.close(); location.hash = '#/analyze'; });
  }

  function buildPgn() {
    const moves = [];
    const g = new Chess();
    for (const row of state.moveRows) {
      if (row.w && row.w !== '…') {
        const mv = g.sanToMove(row.w);
        if (mv) { moves.push(g.moveToSan(mv)); g.makeMove(mv); }
      }
      if (row.b) {
        const mv = g.sanToMove(row.b);
        if (mv) { moves.push(g.moveToSan(mv)); g.makeMove(mv); }
      }
    }
    let out = '';
    moves.forEach((san, i) => {
      if (i % 2 === 0) out += `${i / 2 + 1}. `;
      out += san + ' ';
    });
    return out.trim();
  }

  function newGame(color) {
    clearInterval(state.tick);
    cancelBot();
    state.sans = [];
    state.tick = null;
    state.game = new Chess();
    state.over = false;
    state.thinking = false;
    state.moveRows = [];
    state.quals = [];
    state.lastQual = null;
    state.prevFen = START_FEN;
    state.time = { w: 600, b: 600 };
    if (color === 'random') color = Math.random() < 0.5 ? 'w' : 'b';
    if (color) state.playerColor = color;
    state.board.setGame(state.game);
    state.board.setInteractive(true);
    state.board.orientation = state.playerColor;
    state.board.playerColor = state.playerColor;
    state.board.lastMove = null;
    state.board.render();
    refreshPlayers();
    updateMoves(null);
    updateClocks();
    updateStatus();
    coachEl.textContent = 'مباراة جديدة. ركّز في المركز وطوّر قطعك.';
    startClock();
    if (state.playerColor === 'b') scheduleBot();
  }

  /* الأحداث */
  root.querySelector('#botSel').addEventListener('change', (e) => {
    state.bot = BOTS.find((b) => b.id === e.target.value) || BOTS[0];
    root.querySelector('#botElo').textContent = state.bot.elo;
    root.querySelector('#botDesc').textContent = state.bot.desc;
    refreshPlayers();
    toast(`البوت: ${state.bot.name}`, 'info', 1600);
  });
  root.querySelector('#newBtn').addEventListener('click', () => newGame());
  root.querySelector('#sideBtn').addEventListener('click', () => newGame('random'));
  root.querySelector('#flipBtn').addEventListener('click', () => state.board.flip());
  root.querySelector('#undoBtn').addEventListener('click', () => {
    if (state.over) return;
    const target = state.playerColor === 'w' ? WHITE : BLACK;
    cancelBot();
    let guard = 0;
    while (state.game.history.length && guard < 4) {
      state.game.undoMove();
      state.sans.pop();
      guard++;
      if (state.game.turn === target) break;
    }
    state.board.lastMove = null;
    state.board.hintMove = null;
    state.board.selected = null;
    state.board.moves = [];
    state.board.render();
    state.quals = state.quals.slice(0, state.sans.length);
    state.prevFen = state.game.fen();
    state.board.clearBadges();
    const qc = root.querySelector('#qualChip');
    if (qc) qc.style.display = 'none';
    updateMoves(null);
    updateStatus();
    coachEl.textContent = 'رجّعنا نقلة. فكر تاني قبل ما تلعب.';
    if (state.game.turn !== target) scheduleBot();
  });
  root.querySelector('#hintBtn').addEventListener('click', () => {
    if (state.over) return;
    const res = searchBestMove(state.game, { depth: 2, timeMs: 900 });
    if (res.move) {
      state.board.showHint(res.move);
      coachEl.textContent = `أنا شايف ${state.game.moveToSan(res.move)}. فكر ليه قبل ما تلعبها.`;
      sounds.click();
    }
  });
  root.querySelector('#resignBtn').addEventListener('click', () => {
    if (state.over) return;
    endGame('resign', state.playerColor === 'w' ? '0-1' : '1-0');
  });

  refreshPlayers();
  updateClocks();
  updateStatus();
  startClock();

  return () => {
    clearInterval(state.tick);
    cancelBot();
  };
}
