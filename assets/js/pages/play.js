/* صفحة اللعب: بورد + بوت + ساعة + قائمة نقلات + مدرب */
import { Board } from '../board.js';
import { mountMoveHistory } from '../movehistory.js';
import { boardSettingsHTML, bindBoardSettings } from '../boardprefs.js';
import { Chess, START_FEN, WHITE, BLACK, searchBestMove, typeOf, colorOf, sqName } from '../engine.js';
import { icon, em } from '../icons.js';
import { BOTS } from '../../../data/bots.js';
import { describeMove } from '../coach.js';
import { store } from '../store.js';
import { toast, modal, arabicNumber } from '../ui.js';
import { sounds } from '../sounds.js';
import { classifyMove } from '../quality.js';
import { botMove, botPick, analyse, toWhiteCp } from '../sf.js';
import { coachMove, coachPosition, threatened, evalPhrase } from '../livecoach.js';
import { judgePly, evalGame, lightRows, summarizeGame, summaryHTML, CLS } from '../gamestats.js';
import { parsePgn } from '../analysis.js';
import { pieceName } from '../coach.js';
import { pieceSVG } from '../pieces.js';
import { openPlayPos, playStatsLine, playWon } from '../playpos.js';

/* تدريب النهايات: أوضاع صغيرة تتلعب ضد البوت، والعدّاد من playposStats */
const PRACTICE = [
  { title: 'ملك ووزير ضد ملك', fen: '8/8/8/4k3/8/8/8/K5Q1 w - - 0 1', goal: 'الهدف: كش مات. قرّب ملكك من ملك البوت، والوزير بيغطي.' },
  { title: 'ملك ورخ ضد ملك', fen: '8/8/8/4k3/8/8/8/K6R w - - 0 1', goal: 'الهدف: كش مات بالرخ مع ملكك.' },
  { title: 'ملك وبيدقين ضد ملك', fen: '8/8/8/4k3/8/8/P6P/K7 w - - 0 1', goal: 'الهدف: رقّي بيدق.' },
  { title: 'ملك وبيدق ضد ملك', fen: '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1', goal: 'الهدف: رقّي البيدق.' },
  { title: 'ملك وفيلين ضد ملك', fen: '8/8/8/4k3/8/8/8/K1B2B2 w - - 0 1', goal: 'الهدف: كش مات بالفيلين. مشي الفيلين جنب بعض عشان يزحزحوا الملك.' },
  { title: 'ملك ورخين ضد ملك', fen: '8/8/8/4k3/8/8/8/K5RR w - - 0 1', goal: 'الهدف: كش مات بالرخين. رخ بيقص صف ورخ بيدّي الكش.' },
  { title: 'بيدق على باب الترقية', fen: '8/1P6/8/8/8/8/8/K6k w - - 0 1', goal: 'الهدف: رقّي البيدق. الوزير أسهل طريق، والترقية لوحدها كسبانة.' },
  { title: 'رخ ضد بيدق', fen: '8/8/8/3k4/8/1p6/8/K6R w - - 0 1', goal: 'الهدف: بيدق الأسود على b3 وملكه بعيد. رخك بيمنع البيدق من الترقية، وبعدها ملكك بيمشي وياخده.' },
  { title: 'بيدقين ضد بيدق', fen: '8/p7/8/1PP5/8/8/8/K6k w - - 0 1', goal: 'الهدف: بيدقين متجاورين ضد بيدق واحد. البيدق اللي على b بيسند اللي على c، والترقية جاية.' },
  { title: 'ملك وبيدق ضد ملك وبيدق', fen: '8/1p4k1/8/1P2K3/8/8/8/8 w - - 0 1', goal: 'الهدف: بيدقين متقابلين وملكك أقرب. امشي بملكك ناحية بيدق الأسود وكوله قبل ما يترقى.' },
  { title: 'ملك وفيل وحصان ضد ملك', fen: '8/8/8/4k3/8/8/8/K1B1N3 w - - 0 1', goal: 'الهدف: كش مات بالفيل والحصان. أصعب مات. ملكك لازم يمشي معاهم ويضيّق على ملك البوت.' },
  { title: 'رخ وبيدق ضد رخ', fen: '6rk/1P6/2K5/8/8/8/8/2R5 w - - 0 1', goal: 'الهدف: رقّي البيدق. بيدقك على b7، ورخ الأسود قافل الصف التامن. رخك بيشتغل على نفس الصف ويبعد ملكه، ولما الطريق يتفتح البيدق يترقى.' },
  { title: 'اكسب الفيل المحبوس', fen: '1b4k1/ppp2ppp/8/4N3/8/8/PPP3PP/2R1K3 w - - 0 1', goal: 'الهدف: فيل الأسود على b8 محبوس ورا بيادقه a7 وc7 ومش لاقي ولا مربع يتحرك فيه. رخك يطلع للصف التامن وياخده.' },
];

const ARD = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

const endTrainDoneText = () => {
  const done = PRACTICE.filter((p) => playWon(p.fen)).length;
  return done ? `خلصت ${ARD(done)} من ${ARD(PRACTICE.length)}` : 'لسه ما بدأتش';
};

/* أزرار التدريب: اللي خلصته بياخد علامة صح ولون أساسي، عشان تشوف فاضل إيه */
const endTrainButtons = () => PRACTICE.map((p, i) => {
  const done = playWon(p.fen);
  return `<button class="sh-btn ${done ? 'sh-btn-primary' : 'sh-btn-ghost'} sh-btn-sm" type="button" data-practice="${i}" title="${done ? 'خلصتها' : 'لسه ما خلصتهاش'}">${done ? icon('check') + ' ' : ''}${p.title}</button>`;
}).join('');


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
    teacher: !!BOTS[2].teacher,
    tPos: null,
  };

  root.innerHTML = `
  <h1 class="sh-sr">العب شطرنج</h1>
  <div class="sh-play">
    <div class="sh-play-board">
      <div class="sh-player" id="topPlayer"></div>
      <div class="sh-cap" id="capTop"></div>
      <div id="boardHost" class="sh-board-wrap" style="margin:.6rem 0"></div>
      <div class="sh-cap" id="capBottom"></div>
      <div class="sh-player" id="bottomPlayer"></div>
      <div class="sh-row" style="margin-top:.6rem;justify-content:center">
        <span class="sh-chip" id="turnChip">دور الأبيض</span>
        <span class="sh-chip" id="evalChip">التقييم: متوازن</span>
        <span class="sh-chip" id="qualChip" style="display:none"></span>
      </div>
      <p class="sh-small sh-muted" style="text-align:center;margin:.55rem 0 0">تقدر تلعب بالكيبورد: دوس على الرقعة الأول (أو Tab)، وبعدها الأسهم للتنقل، Enter للنقلة، Esc لإلغاء الاختيار.</p>
    </div>

    <div class="sh-side">
      <div class="sh-card">
        <div class="sh-between" style="margin-bottom:.6rem">
          <h3 style="margin:0">المباراة</h3>
          <span class="sh-chip" id="botElo">${arabicNumber(state.bot.elo)}</span>
        </div>
        <label class="sh-small sh-muted">اختار البوت</label>
        <select class="sh-input" id="botSel" style="margin:.25rem 0 .7rem">
          ${BOTS.map((b) => `<option value="${b.id}" ${b.id === state.bot.id ? 'selected' : ''}>${b.name} (${arabicNumber(b.elo)})</option>`).join('')}
        </select>
        <div class="sh-row" style="gap:.4rem">
          <button class="sh-btn sh-btn-primary" id="newBtn" style="flex:1">مباراة جديدة</button>
          <button class="sh-btn sh-btn-ghost" id="sideBtn" title="ابدأ بالأسود">${icon('dice')}</button>
        </div>
        <label class="sh-check" style="margin-top:.7rem"><input type="checkbox" id="teacherChk" ${state.teacher ? 'checked' : ''}> <span>وضع المدرب: يحذّرني قبل الغلطة ويشرح كل نقلة</span></label>
        <p class="sh-small sh-muted" id="botDesc" style="margin:.6rem 0 0">${state.bot.desc}</p>
        <p class="sh-small sh-muted" style="margin:.3rem 0 0">إيلو البوت تقريبي. القوة محدودة بإعدادات Stockfish، مش مقاسة على لاعبين حقيقيين.</p>
      </div>

      <div class="sh-card" style="padding:.7rem" id="endTrainCard">
        <div class="sh-between" style="margin-bottom:.2rem">
          <b class="sh-small">تدريب النهايات</b>
          <span class="sh-chip" id="endTrainDone">${endTrainDoneText()}</span>
        </div>
        <p class="sh-small sh-muted" style="margin:.3rem 0 .5rem">نهايات صغيرة تلعبها ضد البوت لحد ما تقفلها. العدّاد بيحسب اللي لعبته واللي كسبته.</p>
        <div class="sh-row" id="endTrainRow" style="gap:.4rem;flex-wrap:wrap">${endTrainButtons()}</div>
        ${PRACTICE.map((p) => playStatsLine(p.fen)).join('')}
      </div>

      <div class="sh-card tbox" id="teacherBox" style="display:none"></div>

      <div class="sh-card" style="padding:.6rem">
        <div class="sh-between" style="margin-bottom:.4rem">
          <b class="sh-small">النقلات</b>
          <span class="sh-small sh-muted" id="moveCount"></span>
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

      <div class="sh-card sh-sound" id="soundCard" style="padding:.7rem">
        <b class="sh-small">الصوت</b>
        <label class="sh-check"><input type="checkbox" id="sndOn"> <span>الأصوات شغالة</span></label>
        <label class="sh-small sh-vol">المستوى <input type="range" id="sndVol" min="0" max="100" step="5" aria-label="مستوى الصوت"></label>
        <label class="sh-check"><input type="checkbox" id="sndMoves"> <span>صوت النقلات</span></label>
        <label class="sh-check"><input type="checkbox" id="sndNotify"> <span>صوت الكش والترقية والنهاية</span></label>
      </div>

      ${boardSettingsHTML()}

      <div class="sh-coach">
        <div class="sh-avatar">${icon('crown')}</div>
        <div>
          <b class="sh-small">مدرب الأساسيات</b>
          <p id="coachText">${state.coachText}</p>
        </div>
      </div>
    </div>
  </div>`;

  bindBoardSettings(root);
  const boardHost = root.querySelector('#boardHost');
  const movesEl = root.querySelector('#moves');
  const coachEl = root.querySelector('#coachText');
  const turnChip = root.querySelector('#turnChip');
  const evalChip = root.querySelector('#evalChip');

  state.board = new Board(boardHost, {
    game: state.game,
    orientation: state.playerColor,
    playerColor: state.playerColor,
    premove: true,
    onMove: (move) => handleMove(move),
    guard: (move, commit) => teacherGuard(move, commit),
  });
  const hist = mountMoveHistory(state.board, () => state.game, boardHost);

  function playerLabel(color, isBot) {
    if (isBot) {
      return `<div class="sh-avatar">${em(state.bot.emoji)}</div>
        <div class="sh-player-info"><b>${state.bot.name}</b><span>${state.bot.tag} · ${arabicNumber(state.bot.elo)} إيلو</span></div>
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
    hist.refresh();
    root.querySelector('#moveCount').textContent = state.moveRows.length ? arabicNumber(state.moveRows.length) : '';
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
    updateCaptured();
    if (state.over) return;
    /* التقييم السريع بعد ما أنيميشن النقلة يخلص، عشان الحركة ما تتقطعش */
    const tok = state.evalTok = (state.evalTok || 0) + 1;
    clearTimeout(state.evalTimer);
    state.evalTimer = setTimeout(() => {
      if (tok !== state.evalTok || state.over) return;
      const ev = searchBestMove(state.game, { depth: 1, timeMs: 60 });
      const cp = Math.round(ev.score * (state.game.turn === WHITE ? 1 : -1));
      const txt = Math.abs(cp) < 40 ? 'متوازن' : `${cp > 0 ? 'الأبيض' : 'الأسود'} +${arabicNumber((Math.abs(cp) / 100).toFixed(1))}`;
      evalChip.textContent = `التقييم: ${txt}`;
    }, 380);
  }

  /* القطع المأخوذة والفرق في المادة */
  function updateCaptured() {
    const base = { 1: 8, 2: 2, 3: 2, 4: 2, 5: 1 };
    const val = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9 };
    const have = { w: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, b: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
    const g = state.game;
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const p = g.board[r * 16 + f];
      if (p && typeOf(p) !== 6) have[colorOf(p) === WHITE ? 'w' : 'b'][typeOf(p)]++;
    }
    const lost = { w: [], b: [] }; const mat = { w: 0, b: 0 };
    for (const c of ['w', 'b']) for (const t of [5, 4, 3, 2, 1]) {
      const n = Math.max(0, base[t] - have[c][t]);
      for (let i = 0; i < n; i++) lost[c].push(t);
      mat[c] += have[c][t] * val[t];
    }
    const diff = mat.w - mat.b;
    const html = (capturedColor, ahead) => lost[capturedColor].map((t) => pieceSVG(t, capturedColor)).join('') + (ahead > 0 ? `<span class="adv">+${ahead}</span>` : '');
    const mine = state.playerColor, theirs = mine === 'w' ? 'b' : 'w';
    const myAhead = mine === 'w' ? diff : -diff;
    const bottom = root.querySelector('#capBottom'), top = root.querySelector('#capTop');
    if (bottom) bottom.innerHTML = html(theirs, myAhead);
    if (top) top.innerHTML = html(mine, -myAhead);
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


  /* ===== المدرب ===== */
  const teacherBox = root.querySelector('#teacherBox');
  const ARN = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  const myCol = () => (state.playerColor === 'w' ? WHITE : BLACK);
  const turnWhiteOf = (fen) => fen.split(' ')[1] === 'w';

  function showTeacher(title, lines, extra = '') {
    if (!state.teacher) { teacherBox.style.display = 'none'; return; }
    teacherBox.style.display = '';
    teacherBox.innerHTML = `<div class="co-h"><span class="co-dot"></span><b>مدرب اللعب</b><span class="sh-small sh-muted">${title}</span></div>` +
      lines.map((l) => `<p class="co-l co-${l.tone}">${l.text}</p>`).join('') + extra;
  }

  /* تحليل الموضع الحالي قبل دور اللاعب: بيتخزّن عشان نقارن بيه نقلته */
  function prepTeacher() {
    if (!state.teacher || state.over) { state.tPos = null; return; }
    const g = state.game;
    if (g.turn !== myCol()) return;
    const fen = g.fen();
    showTeacher('بيراجع الموضع…', [{ tone: 'meta', text: 'بنحلّل الموضع بـ Stockfish…' }]);
    const p = analyse(fen, { depth: 12 }).then((res) => ({ fen, res, white: toWhiteCp(res.score, turnWhiteOf(fen)) }));
    state.tPos = p;
    p.then((pos) => { if (state.tPos === p && !state.over) showTeacher('فكرة الموضع', positionIdea(fen, pos)); }).catch(() => showTeacher('', [{ tone: 'warn', text: 'المحرك مش شغال دلوقتي. كمّل لعب عادي.' }]));
  }

  /* شرح فكرة الموضع من قواعد على الرقعة وتقييم المحرك. من غير ما نكشف أحسن نقلة (دي في التلميح) */
  function positionIdea(fen, pos) {
    const g = new Chess(fen);
    const me = g.turn;
    const lines = [];
    const mineWhite = me === WHITE;
    const ev = pos.white * (mineWhite ? 1 : -1);
    const a = Math.abs(ev) / 100;
    const verdict = Math.abs(pos.white) >= 9000 ? evalPhrase(pos.white) : (a < 0.3 ? 'الموضع متعادل تقريبًا' : ev > 0 ? `إنت أحسن بحوالي ${ARN(a.toFixed(1)).replace('.', '٫')} بيدق` : `الخصم أحسن بحوالي ${ARN(a.toFixed(1)).replace('.', '٫')} بيدق`);
    lines.push({ tone: ev < -80 ? 'warn' : 'info', text: `تقييم المحرك: ${verdict}.` });
    const threats = threatened(g, me).slice(0, 2);
    if (threats.length) lines.push({ tone: 'bad', text: 'انتبه، الخصم بيهدد: ' + threats.map((x) => `${pieceName(x.piece)} على ${sqNameOf(x.sq)}${x.defended ? ' (محمي بس متهاجم بقطعة أرخص)' : ' (من غير حماية)'}`).join('، ') + '.' });
    const chances = threatened(g, me ^ 1).slice(0, 2);
    if (chances.length) lines.push({ tone: 'good', text: 'تقدر تهاجم: ' + chances.map((x) => `${pieceName(x.piece)} على ${sqNameOf(x.sq)}`).join('، ') + '.' });
    if (g.inCheck()) lines.push({ tone: 'warn', text: 'ملكك في كش. لازم تتعامل معاه الأول.' });
    const n = g.fullmove || 1;
    if (n <= 10 && !threats.length) {
      const back = mineWhite ? 0 : 7;
      let undev = 0;
      for (let f = 0; f < 8; f++) { const pc = g.board[back * 16 + f]; if (pc && colorOf(pc) === me && (typeOf(pc) === 2 || typeOf(pc) === 3)) undev++; }
      if (undev >= 2) lines.push({ tone: 'info', text: `لسه ${undev === 2 ? 'قطعتين خفاف' : ARN(undev) + ' قطع خفيفة'} في مكانهم. التطوير بدري أحسن من نقلات جانبية.` });
    }
    if (!lines.some((l) => l.tone === 'bad' || l.tone === 'good') && lines.length < 3) lines.push({ tone: 'info', text: 'مفيش تهديد مباشر. اختار خطة وفكر في رد الخصم قبل ما تلعب.' });
    lines.push({ tone: 'meta', text: `من Stockfish ١٦ بعمق ${ARN(pos.res.depth || 12)}. اضغط «تلميح» لو عايز النقلة الأحسن.` });
    return lines;
  }
  const sqNameOf = (sq) => sqName(sq);

  /* حارس النقلة: بيراجعها قبل ما تتنفّذ. لو خطأ أو خطأ فادح بيوقفك ويشرح */
  function teacherGuard(move, commit) {
    if (!state.teacher) { commit(true); return; }
    const fenBefore = state.game.fen();
    const g2 = state.game.clone();
    g2.makeMove(move);
    const fenAfter = g2.fen();
    showTeacher('بيراجع نقلتك…', [{ tone: 'meta', text: 'ثانية، بنراجع النقلة قبل ما تتنفذ…' }]);
    const posP = state.tPos && state.tPos.then ? state.tPos : analyse(fenBefore, { depth: 12 }).then((res) => ({ fen: fenBefore, res, white: toWhiteCp(res.score, turnWhiteOf(fenBefore)) }));
    Promise.all([posP, analyse(fenAfter, { depth: 12 })]).then(([pos, after]) => {
      if (pos.fen !== fenBefore) throw new Error('stale');
      const afterWhite = toWhiteCp(after.score, turnWhiteOf(fenAfter));
      const j = judgePly(fenBefore, move, pos.res.best, pos.white, afterWhite);
      const rec = { fenBefore, move, key: j.key, loss: Math.max(0, Math.round(j.mover === WHITE ? pos.white - afterWhite : afterWhite - pos.white)), evalBefore: pos.white, evalAfter: afterWhite, bestUci: pos.res.best, pvBefore: pos.res.pv, replyUci: after.best, depth: pos.res.depth || 12 };
      state.tJudge = rec;
      if (j.key !== 'mistake' && j.key !== 'blunder') { commit(true); return; }
      const lines = coachMove(rec).filter((l) => l.tone !== 'meta');
      const mm = modal(`
        <h2 style="margin-bottom:.4rem">استنى، النقلة دي ${CLS[j.key].label}</h2>
        <div class="tbox-inner">${lines.map((l) => `<p class="co-l co-${l.tone}">${l.text}</p>`).join('')}</div>
        <div class="sh-row" style="margin-top:1rem">
          <button class="sh-btn sh-btn-primary" id="tgChange">غيّر النقلة</button>
          <button class="sh-btn sh-btn-ghost" id="tgGo">العبها برضو</button>
        </div>`);
      mm.el.querySelector('#tgChange').addEventListener('click', () => { mm.close(); state.tJudge = null; showTeacher('فكرة الموضع', positionIdea(fenBefore, pos)); commit(false); });
      mm.el.querySelector('#tgGo').addEventListener('click', () => { mm.close(); commit(true); });
    }).catch(() => { commit(true); });
  }

  /* تعليق المدرب بعد النقلة */
  function teacherAfterMove() {
    const rec = state.tJudge;
    state.tJudge = null;
    if (!state.teacher || !rec) return;
    const lines = coachMove(rec);
    showTeacher('على نقلتك', lines);
  }

  /* خطر الخصم بعد نقلته */
  function teacherOpponentMoved() {
    if (!state.teacher || state.over) return;
    const g = state.game;
    const th = threatened(g, myCol()).slice(0, 2);
    state.pendingThreat = th.length ? 'الخصم لعب وبقى بيهدد: ' + th.map((x) => `${pieceName(x.piece)} على ${sqNameOf(x.sq)}`).join('، ') + '.' : '';
  }

  function handleMove(move) {
    const fenBefore = state.prevFen || START_FEN;
    state.prevFen = state.game.fen();
    const mine = colorOf(move.piece) === (state.playerColor === 'w' ? WHITE : BLACK);
    updateMoves(move);
    updateStatus();
    if (mine && move.san) {
      if (state.teacher && state.tJudge) {
        const k = state.tJudge.key, c = CLS[k];
        const cm = { brilliant: ['q-brilliant', '!!'], best: ['q-best', '★'], excellent: ['q-excellent', '✓'], good: ['q-good', '·'], inaccuracy: ['q-inaccuracy', '?!'], mistake: ['q-mistake', '?'], blunder: ['q-blunder', '??'] }[k];
        const q = { cls: cm[0], short: cm[1], label: c.label, key: k, loss: state.tJudge.loss };
        state.quals[state.sans.length - 1] = q; state.lastQual = q;
        state.board.clearBadges(); state.board.setBadge(move.to, q);
        const qChip = root.querySelector('#qualChip');
        if (qChip) { qChip.className = 'sh-chip ' + q.cls; qChip.textContent = q.label; qChip.style.display = ''; }
        updateMoves(null);
        teacherAfterMove();
      } else judgeMove(fenBefore, move.san, move.to, state.sans.length - 1);
    }
    if (!mine) { teacherOpponentMoved(); setTimeout(prepTeacher, 0); }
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
    state.botTok = (state.botTok || 0) + 1;
    clearTimeout(state.botTimer);
    state.botTimer = null;
    state.thinking = false;
  }

  /* نقلة البوت: Stockfish بقوة محدودة. لو المحرك مردّش في ١٠ ثواني بنرجع للمحرك الصغير بتاع الموقع */
  async function pickBotMove(fen) {
    const g = state.game;
    if (state.bot.sf) {
      try {
        const r = await Promise.race([state.bot.sf.pick ? botPick(fen, state.bot.sf) : botMove(fen, state.bot.sf), new Promise((_, rej) => setTimeout(() => rej(new Error('t')), 10000))]);
        const mv = r && r.best ? g.moveFromUci(r.best) : null;
        if (mv) return mv;
      } catch (e) { /* نكمل بالمحرك الاحتياطي */ }
    }
    const res = searchBestMove(g, { depth: state.bot.depth || 2, noise: state.bot.noise || 0, timeMs: state.bot.timeMs || 300 });
    return res.move;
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
    const tok = state.botTok = (state.botTok || 0) + 1;
    state.botTimer = setTimeout(() => {
      state.botTimer = null;
      if (state.over || state.game.fen() !== fenAtStart) { state.thinking = false; updateStatus(); return; }
      pickBotMove(fenAtStart).then((mv) => {
        if (tok !== state.botTok) return;
        state.thinking = false;
        if (state.over || state.game.fen() !== fenAtStart) { updateStatus(); return; }
        if (!mv) { updateStatus(); return; }
        const before = state.game.clone();
        state.board.play(mv);
        coachEl.textContent = `${state.bot.name}: ${describeMove(before, mv)}`;
      });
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
    /* بعد صوت الكش مات بلحظة عشان الأصوات ما تتداخلش */
    const lateMs = reason === 'checkmate' ? 700 : 0;
    setTimeout(() => {
      if (playerResult === 'win') sounds.win();
      else if (playerResult === 'lose') sounds.lose();
      else sounds.end();
    }, lateMs);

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
    const m = modal(`
      <h2 style="margin-bottom:.2rem">${title}</h2>
      <p class="sh-muted">${RESULT_TEXT[reason] || reason} · ضد ${state.bot.name}</p>
      <div id="accHost" class="acc-host"><p class="sh-small sh-muted" id="accMsg">بنحسب دقة المباراة بـ Stockfish…</p><div class="sh-bar"><span id="accBar" style="width:0%"></span></div></div>
      <div class="sh-row" style="margin-top:1rem">
        <button class="sh-btn sh-btn-primary" id="againBtn">مباراة جديدة</button>
        <a class="sh-btn sh-btn-ghost" id="analyzeBtn" href="#/analyze?p=${encodeURIComponent(record.pgn)}">افتح التحليل الكامل</a>
      </div>
    `);
    fillAccuracy(m, record.pgn);
    m.el.querySelector('#againBtn').addEventListener('click', () => { m.close(); newGame(); });
    m.el.querySelector('#analyzeBtn').addEventListener('click', () => { m.close(); });
  }

  /* دقة المباراة: نفس التحليل ونفس الحسابات بتاعة صفحة التحليل (gamestats.js)، ونفس العمق ١٢ */
  async function fillAccuracy(m, pgn) {
    const host = m.el.querySelector('#accHost');
    let parsed;
    try { parsed = parsePgn(pgn); } catch (e) { parsed = null; }
    if (!parsed || parsed.moves.length < 2) { host.innerHTML = '<p class="sh-small sh-muted">المباراة قصيرة قوي، مفيش دقة تتحسب.</p>'; return; }
    try {
      const ev = await evalGame(parsed, 12, {
        pgn,
        cancelled: () => !host.isConnected,
        onProgress: (d, all) => {
          const bar = m.el.querySelector('#accBar'); const msg = m.el.querySelector('#accMsg');
          if (bar) bar.style.width = Math.round((d / all) * 100) + '%';
          if (msg) msg.textContent = `بنحسب دقة المباراة… موضع ${ARN(d)} من ${ARN(all)}`;
        },
      });
      if (!ev || !host.isConnected) return;
      const sum = summarizeGame(lightRows(parsed, ev));
      const mineKey = state.playerColor;
      host.innerHTML = summaryHTML(sum, { w: mineKey === 'w' ? 'إنت' : state.bot.name, b: mineKey === 'b' ? 'إنت' : state.bot.name }, mineKey);
    } catch (e) {
      host.innerHTML = `<div class="sh-alert is-warn">
        <span class="sh-alert-icon" aria-hidden="true">!</span>
        <div class="sh-alert-body">
          <p class="sh-alert-title">الدقة مش جاهزة دلوقتي</p>
          <p class="sh-small sh-muted">المحرك مش جاهز، فمقدرناش نحسب الدقة. تقدر تجرب من «افتح التحليل الكامل».</p>
        </div>
      </div>`;
    }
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
    sounds.start();
    startClock();
    if (state.playerColor === 'b') scheduleBot(); else prepTeacher();
  }

  /* الأحداث */
  root.querySelector('#botSel').addEventListener('change', (e) => {
    state.bot = BOTS.find((b) => b.id === e.target.value) || BOTS[0];
    root.querySelector('#botElo').textContent = arabicNumber(state.bot.elo);
    root.querySelector('#botDesc').textContent = state.bot.desc;
    if (state.bot.teacher) { state.teacher = true; root.querySelector('#teacherChk').checked = true; }
    refreshPlayers();
    prepTeacher();
    toast(`البوت: ${state.bot.name}`, 'info', 1600);
  });
  root.querySelector('#teacherChk').addEventListener('change', (e) => {
    state.teacher = e.target.checked;
    if (state.teacher) prepTeacher(); else { state.tPos = null; teacherBox.style.display = 'none'; }
  });
  root.querySelector('#newBtn').addEventListener('click', () => newGame());
  root.querySelector('#endTrainCard').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-practice]');
    if (!btn) return;
    const p = PRACTICE[Number(btn.dataset.practice)];
    if (!p) return;
    openPlayPos({ fen: p.fen, title: p.title, goal: p.goal, onClose: () => {
      const chip = root.querySelector('#endTrainDone');
      if (chip) chip.textContent = endTrainDoneText();
      const row = root.querySelector('#endTrainRow');
      if (row) row.innerHTML = endTrainButtons();
    } });
  });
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
    if (state.game.turn !== target) scheduleBot(); else prepTeacher();
  });
  root.querySelector('#hintBtn').addEventListener('click', async () => {
    if (state.over) return;
    /* التلميح في دور البوت: كان بيرجع ساكت والزرار شكله شغال */
    if (state.game.turn !== myCol()) { toast('استنى البوت يلعب نقلته الأول', 'info', 1600); return; }
    const fen = state.game.fen();
    coachEl.textContent = 'بنسأل Stockfish عن أحسن نقلة…';
    try {
      const res = await analyse(fen, { depth: 12 });
      if (state.game.fen() !== fen) return;
      const mv = res.best ? state.game.moveFromUci(res.best) : null;
      if (!mv) return;
      state.board.showHint(mv);
      const lines = coachPosition({ fen, evalWhite: toWhiteCp(res.score, turnWhiteOf(fen)), bestUci: res.best, pv: res.pv, depth: res.depth || 12 });
      coachEl.textContent = `أنا شايف ${state.game.moveToSan(mv)}. فكر ليه قبل ما تلعبها.`;
      if (state.teacher) showTeacher('تلميح', lines);
      sounds.click();
    } catch (e) { coachEl.textContent = 'المحرك مش جاهز دلوقتي، جرّب كمان شوية.'; }
  });
  root.querySelector('#resignBtn').addEventListener('click', () => {
    if (state.over) return;
    endGame('resign', state.playerColor === 'w' ? '0-1' : '1-0');
  });

  root.__sh = { state, updateCaptured };

  /* إعدادات الصوت (بتتحفظ في المتصفح) */
  const snd = (id) => root.querySelector(id);
  function syncSound() {
    const c = sounds.getSettings();
    snd('#sndOn').checked = c.on; snd('#sndVol').value = Math.round(c.volume * 100);
    snd('#sndMoves').checked = c.moves; snd('#sndNotify').checked = c.notify;
    ['#sndVol', '#sndMoves', '#sndNotify'].forEach((i) => { snd(i).disabled = !c.on; });
    window.dispatchEvent(new Event('sh:sound'));
  }
  snd('#sndOn').addEventListener('change', (e) => { sounds.setEnabled(e.target.checked); syncSound(); if (e.target.checked) sounds.move(); });
  snd('#sndVol').addEventListener('input', (e) => { sounds.setVolume(e.target.value / 100); });
  snd('#sndVol').addEventListener('change', () => sounds.move());
  snd('#sndMoves').addEventListener('change', (e) => { sounds.setCategory('moves', e.target.checked); if (e.target.checked) sounds.move(); });
  snd('#sndNotify').addEventListener('change', (e) => { sounds.setCategory('notify', e.target.checked); if (e.target.checked) sounds.check(); });
  syncSound();
  const offSound = sounds.subscribe(() => { if (root.isConnected) syncSound(); });

  refreshPlayers();
  updateClocks();
  updateStatus();
  startClock();
  prepTeacher();

  return () => {
    clearInterval(state.tick);
    clearTimeout(state.evalTimer);
    cancelBot();
    offSound();
    state.board.destroy();
  };
}
