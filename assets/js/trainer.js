/* مدرّب موضع واحد: تغذية راجعة فورية، تلميحات متدرجة، إعادة بدون تصفير،
   ردود الخصم في التمارين المتعددة، وحل خطوة بخطوة. */
import { describeMove } from './coach.js';
import { Board } from './board.js';
import { mountMoveHistory } from './movehistory.js';
import { Chess, searchBestMove, typeOf, colorOf, WHITE, BLACK } from './engine.js';
import { sounds } from './sounds.js';
import { recordAttempt } from './training.js';
import { icon } from './icons.js';

const VAL = [0, 100, 320, 330, 500, 900, 0];

function sameMove(a, b) {
  return a && b && a.from === b.from && a.to === b.to && (a.promo || 0) === (b.promo || 0);
}

/* سبب عربي قصير للنقلة الغلط — محسوب من المحرك، مش تخمين */
function whyWrong(before, move) {
  const after = before.clone();
  after.makeMove(move);
  if (after.isCheckmate()) return '';
  const reply = searchBestMove(after, { depth: 2, timeMs: 120 });
  if (reply.move) {
    const g2 = after.clone();
    g2.makeMove(reply.move);
    if (g2.isCheckmate()) return 'كده الخصم عنده كش مات في النقلة الجاية.';
  }
  const target = move.to;
  const cheapAttacker = after.legalMoves().some((r) => r.to === target && VAL[typeOf(r.piece)] < VAL[typeOf(move.piece)] - 30);
  if (cheapAttacker) return 'القطعة اللي حرّكتها بقت في مرمى الخصم.';

  const best = searchBestMove(before, { depth: 2, timeMs: 140 });
  const afterReply = searchBestMove(after, { depth: 2, timeMs: 140 });
  const loss = Math.round(best.score - (-afterReply.score));
  if (loss > 320) return 'الحركة دي بتضيّع قطعة.';
  if (loss > 120) return 'الحركة دي بتضعّف موقفك.';
  return 'قريبة، بس فيه نقلة أقوى.';
}

export function createTrainer(host, spec) {
  const startFen = spec.fen;
  const line = (spec.line || spec.solution || []).slice();
  const alts = (spec.alternatives || []).slice();
  const startSide = spec.side || (new Chess(startFen).turn === WHITE ? 'w' : 'b');

  host.innerHTML = `
    <div class="tr">
      <div class="tr-head">
        <span class="tr-prompt">${spec.prompt || 'نفّذ الحل على الرقعة.'}</span>
        <span class="tr-step sh-small"></span>
      </div>
      <div class="tr-board"></div>
      <div class="tr-fb" role="status"></div>
      <div class="tr-actions">
        <button type="button" class="sh-btn sh-btn-ghost sh-btn-sm tr-hint">${icon('bulb')} تلميح</button>
        <button type="button" class="sh-btn sh-btn-ghost sh-btn-sm tr-retry">${icon('undo')} من الأول</button>
        <button type="button" class="sh-btn sh-btn-ghost sh-btn-sm tr-show">${icon('eye')} اعرض الحل</button>
      </div>
    </div>`;

  const fb = host.querySelector('.tr-fb');
  const stepEl = host.querySelector('.tr-step');
  const hintBtn = host.querySelector('.tr-hint');

  /* خطة النقلات محسوبة من الوضع الابتدائي قبل أي لعب */
  const plan = [];
  const altMoves = [];
  {
    const g = new Chess(startFen);
    for (const san of line) {
      const mv = g.sanToMove(san);
      if (!mv) break;
      plan.push({ san, move: { from: mv.from, to: mv.to, promo: mv.promo || 0 } });
      g.makeMove(mv);
    }
    for (const a of alts) {
      const am = new Chess(startFen).sanToMove(a);
      if (am) altMoves.push({ san: a, move: { from: am.from, to: am.to, promo: am.promo || 0 } });
    }
  }

  let game = new Chess(startFen);
  const board = new Board(host.querySelector('.tr-board'), {
    game,
    playerColor: startSide,
    orientation: startSide,
    showCoords: spec.coords !== false,
    onMove: (move) => onPlayerMove(move),
  });
  const hist = mountMoveHistory(board, () => game, host.querySelector('.tr-board'));

  const state = { step: 0, tries: 0, hint: 0, solved: false, shown: false, busy: false, playing: false };

  function expected() {
    const item = plan[state.step];
    if (!item) return [];
    return state.step === 0 ? [item.move].concat(altMoves.map((a) => a.move)) : [item.move];
  }

  function setFb(html, kind) {
    fb.className = 'tr-fb ' + (kind || '');
    fb.innerHTML = html;
  }

  function progress() {
    const total = Math.ceil(line.length / 2);
    const done = Math.floor(state.step / 2);
    stepEl.textContent = total > 1 ? `${Math.min(done + 1, total)} من ${total}` : '';
    hist.refresh();
  }

  function onPlayerMove(move) {
    if (state.busy || state.solved || state.playing) return;
    // نقلات الخصم بتمر من نفس المسار؛ نتجاهلها هنا
    if (colorOf(move.piece) !== (startSide === 'w' ? WHITE : BLACK)) return;
    const want = expected();
    const ok = want.some((w) => sameMove(w, move));
    if (ok) {
      const san = line[state.step];
      state.step += 1;
      state.hint = 0;
      hintBtn.innerHTML = `${icon('bulb')} تلميح`;
      sounds.success();
      const why = (spec.explain && (spec.explain[san] || spec.explain[state.step - 1])) || '';
      setFb(`<b class="good">${icon('check')} صح.</b> ${why || spec.success || ''}`, 'ok');
      if (spec.setId) recordAttempt(spec.setId, true);
      if (spec.onAttempt) spec.onAttempt(true, san);
      progress();
      if (state.step < line.length) {
        opponentReply();
      } else {
        finish(true);
      }
    } else {
      state.tries += 1;
      sounds.error();
      const reason = whyWrong(game.clone(), move) || '';
      game.undoMove();
      board.lastMove = null;
      board.render();
      setFb(`<b class="bad">مش دي.</b> ${reason} جرّب تاني${state.hint ? '' : '، أو خد تلميح'}.`, 'bad');
      if (spec.setId) recordAttempt(spec.setId, false);
      if (spec.onAttempt) spec.onAttempt(false, null);
    }
  }

  function opponentReply() {
    state.busy = true;
    board.setInteractive(false);
    const san = line[state.step];
    setFb(`<span class="sh-muted">الخصم بيلعب…</span>`, '');
    setTimeout(() => {
      const mv = game.sanToMove(san);
      if (!mv) { state.busy = false; finish(true); return; }
      board.play(mv);
      state.step += 1;
      state.busy = false;
      board.setInteractive(true);
      const why = (spec.explain && spec.explain[san]) || '';
      setFb(why ? `<span class="sh-muted">${why}</span>` : `<span class="sh-muted">كمّل: دورك تاني.</span>`, '');
      progress();
      if (state.step >= line.length) finish(true);
    }, spec.replyDelay ?? 520);
  }

  /* شرح الحل خطوة خطوة بالعربي من الرقعة نفسها */
  function walkthrough() {
    if (spec.walk === false || line.length > 8) return '';
    try {
      const g = new Chess(startFen);
      const items = [];
      for (let i = 0; i < line.length; i++) {
        const m = g.sanToMove(line[i]);
        if (!m) return '';
        const mine = i % 2 === 0;
        const sents = describeMove(g, m).split(/(?<=\.)\s+/).filter((x) => x && !x.startsWith('خد بالك'));
        let d = mine
          ? sents.filter((x) => !/بيكسب مساحة|تطوير قطعة|بيحضر بيدق/.test(x)).join(' ')
          : sents[0] || '';
        g.makeMove(m);
        if (g.isCheckmate()) d = d.replace('كش على الملك.', '').trim() + ' وكده كش مات.';
        items.push(`<li class="${mine ? 'mine' : 'opp'}"><bdi dir="ltr">${line[i]}</bdi> <span>${mine ? '' : 'رد الخصم: '}${d}</span></li>`);
      }
      return `<ol class="tr-walk">${items.join('')}</ol>`;
    } catch (e) { return ''; }
  }

  function finish(solved) {
    state.solved = !!solved;
    if (solved) {
      board.setInteractive(false);
      const tail = spec.done && spec.success ? '، ' : '';
      setFb(`<b class="good">${icon('check')} ${spec.done || 'صح'}</b>${tail}${spec.success || ''}${walkthrough()}`, 'ok');
      if (spec.onSolved) spec.onSolved({ tries: state.tries, hints: state.hint });
    }
  }

  /* ---------- الأزرار ---------- */
  hintBtn.addEventListener('click', () => {
    if (state.solved) return;
    state.hint = Math.min(3, state.hint + 1);
    hintBtn.innerHTML = `${icon('bulb')} تلميح ${state.hint}/3`;
    const want = expected()[0];
    if (state.hint === 1) {
      setFb(`${icon('bulb')} ${spec.hint || 'دوّر على أقوى نقلة: كش، أكل، أو تهديد.'}`, 'hint');
      sounds.click();
    } else if (state.hint === 2 && want) {
      board.setMark(want.from);
      setFb(`${icon('bulb')} القطعة اللي المفروض تتحرك متميّزة على الرقعة.`, 'hint');
      sounds.click();
    } else if (want) {
      board.setMark(null);
      board.showHint(want);
      const sanNow = (plan[state.step] && plan[state.step].san) || '';
      setFb(`${icon('bulb')} النقلة هي <b>${sanNow}</b>.`, 'hint');
      sounds.click();
    }
  });

  host.querySelector('.tr-retry').addEventListener('click', () => {
    reset();
    setFb('من الأول. نفس الوضع، جرّب تاني.', '');
  });

  host.querySelector('.tr-show').addEventListener('click', () => {
    if (state.solved || state.busy) return;
    state.shown = true;
    state.playing = true;
    board.setInteractive(false);
    showStep();
  });

  function showStep() {
    if (state.step >= line.length) { finish(true); return; }
    const san = line[state.step];
    const mv = game.sanToMove(san);
    if (!mv) { finish(true); return; }
    board.play(mv);
    state.step += 1;
    const why = (spec.explain && spec.explain[san]) || '';
    const who = state.step % 2 === 1 ? 'إنت' : 'الخصم';
    setFb(`<span class="sh-muted">${who}: <b>${san}</b>${why ? '، ' + why : ''}</span>`, '');
    progress();
    setTimeout(showStep, 1100);
  }

  function reset() {
    game = new Chess(startFen);
    board.setGame(game);
    board.playerColor = startSide;
    board.setInteractive(true);
    board.lastMove = null;
    board.hintMove = null;
    board.setMark(null);
    board.render();
    state.step = 0;
    state.tries = 0;
    state.hint = 0;
    state.solved = false;
    state.shown = false;
    state.busy = false;
    state.playing = false;
    hintBtn.innerHTML = `${icon('bulb')} تلميح`;
    progress();
  }

  progress();
  setFb(`<span class="sh-muted">دورك: نفّذ المطلوب على الرقعة.</span>`, '');

  return {
    reset,
    board,
    isSolved: () => state.solved,
    wasShown: () => state.shown,
    destroy: () => board.destroy(),
    element: host,
  };
}
