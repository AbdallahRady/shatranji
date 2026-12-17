import { Chess, WHITE, sqName } from './engine.js';
import { analyse, engineReady, toWhiteCp } from './sf.js';

/* حسابات الجودة والدقة: مكان واحد بتستخدمه صفحة التحليل وشاشة نهاية المباراة، فالرقمين مبيختلفوش أبدًا */
export const CLS = {
  brilliant: { label: 'جريئة', icon: '!!', color: 'best' },
  best: { label: 'أفضل نقلة', icon: '★', color: 'best' },
  excellent: { label: 'ممتاز', icon: '✓', color: 'ok' },
  good: { label: 'جيد', icon: '·', color: 'ok' },
  inaccuracy: { label: 'غير دقيق', icon: '?!', color: 'warn' },
  mistake: { label: 'خطأ', icon: '?', color: 'bad' },
  blunder: { label: 'خطأ فادح', icon: '??', color: 'blunder' },
};

/* نسبة الفوز من التقييم (نفس منحنى Lichess)، من وجهة نظر الأبيض. cp من وجهة نظر الأبيض */
export function winPct(cp) {
  if (cp >= 9000) return 100;
  if (cp <= -9000) return 0;
  const c = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
}

/* نقص نسبة الفوز بسبب نقلة اللاعب (٠ أو أكتر) */
export function lossWin(moverIsWhite, cpBefore, cpAfter) {
  const wb = winPct(cpBefore), wa = winPct(cpAfter);
  return Math.max(0, moverIsWhite ? wb - wa : wa - wb);
}

export function classifyLoss(isBest, lossW, sacrifice) {
  if (isBest) return sacrifice ? 'brilliant' : 'best';
  if (lossW < 1.5) return 'excellent';
  if (lossW < 5) return 'good';
  if (lossW < 10) return 'inaccuracy';
  if (lossW < 20) return 'mistake';
  return 'blunder';
}

export const moveAccuracy = (lossW) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * lossW) - 3.1669));

/* rows: [{color:'w'|'b', lossW, key}] */
export function summarizeGame(rows) {
  const side = (c) => {
    const list = rows.filter((r) => r.color === c);
    const acc = list.length ? Math.round(list.reduce((a, r) => a + moveAccuracy(r.lossW), 0) / list.length) : 100;
    return {
      moves: list.length,
      acc,
      inaccuracy: list.filter((r) => r.key === 'inaccuracy').length,
      mistake: list.filter((r) => r.key === 'mistake').length,
      blunder: list.filter((r) => r.key === 'blunder').length,
    };
  };
  return { w: side('w'), b: side('b') };
}

const ARN = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

/* نفس الكارت في صفحة التحليل وفي شاشة نهاية المباراة. names: {w, b} أسماء الجنبين */
/* صياغة العدّ: الصفر والواحد والاتنين بالكلام (مفيش «٠» لوحدها جنب كلمة)، ومن ٣ لفوق رقم + الجمع المناسب */
const FORMS = {
  blunder: { zero: 'ولا خطأ فادح', one: 'خطأ فادح واحد', two: 'خطأين فادحين', few: 'أخطاء فادحة', many: 'خطأ فادح' },
  mistake: { zero: 'ولا خطأ', one: 'خطأ واحد', two: 'خطأين', few: 'أخطاء', many: 'خطأ' },
  inacc: { zero: 'ولا نقلة غير دقيقة', one: 'نقلة واحدة غير دقيقة', two: 'نقلتين غير دقيقتين', few: 'نقلات غير دقيقة', many: 'نقلة غير دقيقة' },
  moves: { zero: 'ولا نقلة', one: 'نقلة واحدة', two: 'نقلتين', few: 'نقلات', many: 'نقلة' },
};
const countCell = (cls, n, f) => (n <= 2
  ? `<span class="gs-word">${n === 0 ? f.zero : n === 1 ? f.one : f.two}</span>`
  : `<span><i class="${cls}">${ARN(n)}</i> ${n <= 10 ? f.few : f.many}</span>`);
const movesText = (n) => (n <= 2
  ? (n === 0 ? FORMS.moves.zero : n === 1 ? FORMS.moves.one : FORMS.moves.two)
  : `${ARN(n)} ${n <= 10 ? FORMS.moves.few : FORMS.moves.many}`);

export function summaryHTML(sum, names = { w: 'الأبيض', b: 'الأسود' }, mark = null) {
  const col = (c) => {
    const x = sum[c];
    return `<div class="gs-col${mark === c ? ' me' : ''}">
      <div class="gs-name">${names[c]}</div>
      <div class="gs-acc"><b>${ARN(x.acc)}٪</b><span>دقة</span></div>
      <div class="gs-counts">
        ${countCell('cls-blunder', x.blunder, FORMS.blunder)}
        ${countCell('cls-bad', x.mistake, FORMS.mistake)}
        ${countCell('cls-warn', x.inaccuracy, FORMS.inacc)}
      </div>
      <div class="sh-small sh-muted">${movesText(x.moves)}</div>
    </div>`;
  };
  return `<div class="gs-box">${col('w')}${col('b')}</div>
    <p class="sh-small sh-muted gs-note">الدقة من تقييم Stockfish لكل نقلة (مقارنة نسبة الفوز قبل النقلة وبعدها). مش نفس رقم chess.com بالظبط.</p>`;
}


const VALM = { 1: 100, 2: 320, 3: 330, 4: 500, 5: 900, 6: 0 };
function materialFor(game, color) {
  let sum = 0;
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) continue;
    const p = game.board[sq];
    if (!p) continue;
    if (((p >> 3) & 1) === color) sum += VALM[p & 7] || 0;
  }
  return sum;
}

/* حكم على نقلة واحدة. before/after تقييم الأبيض بالسنتيبون. نفس الدالة في التحليل وفي نهاية المباراة */
export function judgePly(fenBefore, move, bestUci, before, after) {
  const g = new Chess(fenBefore);
  const mover = g.turn;
  const uci = sqName(move.from) + sqName(move.to) + ({ 5: 'q', 4: 'r', 3: 'b', 2: 'n' }[move.promo] || '');
  let sacrifice = false;
  if (uci === bestUci) {
    const opp = mover === WHITE ? 1 : 0;
    const matBefore = materialFor(g, mover) - materialFor(g, opp);
    const a2 = g.clone();
    a2.makeMove(move);
    const matAfter = materialFor(a2, mover) - materialFor(a2, opp);
    sacrifice = matBefore - matAfter >= 150 && Math.abs(after) < 700;
  }
  const lossW = lossWin(mover === WHITE, before, after);
  return { uci, mover, lossW, sacrifice, key: classifyLoss(!!uci && uci === bestUci, lossW, sacrifice) };
}

function hashStr(t) {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36) + t.length;
}
const cacheKey = (pgn, depth) => 'sh_eval_' + depth + '_' + hashStr(pgn);
export function loadEvalCache(pgn, depth) {
  try { return JSON.parse(localStorage.getItem(cacheKey(pgn, depth)) || 'null'); } catch (e) { return null; }
}
function saveEvalCache(pgn, depth, data) {
  const slim = { evals: data.evals, bests: data.bests, pvs: data.pvs.map((p) => (p || []).slice(0, 6)) };
  try { localStorage.setItem(cacheKey(pgn, depth), JSON.stringify(slim)); } catch (e) { /* مفيش مساحة */ }
}

/* تحليل كل مواضع المباراة بالمحرك. هي الدالة الوحيدة اللي بتحلل. بترجّع {evals,bests,pvs} أو null لو اتلغت */
export async function evalGame(parsed, depth, { pgn = '', onProgress = null, cancelled = () => false } = {}) {
  if (pgn) {
    const c = loadEvalCache(pgn, depth);
    if (c && c.evals && c.evals.length === parsed.moves.length + 1) { if (onProgress) onProgress(1, 1); return c; }
  }
  await engineReady();
  const fens = parsed.moves.map((m) => m.fenBefore).concat([parsed.finalFen]);
  const evals = [], bests = [], pvs = [];
  for (let i = 0; i < fens.length; i++) {
    if (cancelled()) return null;
    const turnWhite = new Chess(fens[i]).turn === WHITE;
    let res = null;
    try { res = await analyse(fens[i], { depth }); } catch (e) { res = null; }
    evals.push(res ? toWhiteCp(res.score, turnWhite) : 0);
    bests.push(res ? res.best : null);
    pvs.push(res ? res.pv : []);
    if (onProgress) onProgress(i + 1, fens.length);
  }
  const out = { evals, bests, pvs };
  if (pgn) saveEvalCache(pgn, depth, out);
  return out;
}

/* صفوف خفيفة للإحصاء من نتيجة evalGame */
export function lightRows(parsed, ev) {
  return parsed.moves.map((item, i) => {
    const j = judgePly(item.fenBefore, item.move, ev.bests[i], ev.evals[i], ev.evals[i + 1]);
    return { i, color: j.mover === WHITE ? 'w' : 'b', lossW: j.lossW, key: j.key, san: item.san, number: new Chess(item.fenBefore).fullmove, evalAfter: ev.evals[i + 1] };
  });
}
