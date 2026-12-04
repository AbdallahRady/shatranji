/* تقييم جودة النقلة: كتاب / ممتاز / جيد جدًا / جيد / غير دقيق / خطأ / خطأ فادح / عبقرية
   كل ده محسوب بمحرك الموقع نفسه (بحث + تقييم)، ومفيش أي أرقام من أي مصدر خارجي. */
import { Chess, WHITE, BLACK, searchBestMove, typeOf, colorOf } from './engine.js';
import { OPENINGS } from '../../data/openings.js';

/* مواضع الافتتاحيات: مفتاح الوضع → النقلات المعروفة منه */
let BOOK = null;
function bookIndex() {
  if (BOOK) return BOOK;
  BOOK = new Map();
  for (const op of OPENINGS) {
    const g = new Chess();
    for (const san of op.moves || []) {
      const mv = g.sanToMove(san);
      if (!mv) break;
      const key = posKey(g);
      if (!BOOK.has(key)) BOOK.set(key, new Set());
      BOOK.get(key).add(g.moveToSan(mv));
      g.makeMove(mv);
    }
  }
  return BOOK;
}

export function posKey(game) {
  return game.fen().split(' ').slice(0, 4).join(' ');
}

export function isBookMove(fenBefore, san) {
  const set = bookIndex().get(posKey(new Chess(fenBefore)));
  return !!(set && set.has(san));
}

const VAL = [0, 100, 320, 330, 500, 900, 0];

export const QUALITY = {
  brilliant: { key: 'brilliant', label: 'عبقرية', short: '!!', color: 'brilliant', cls: 'q-brilliant' },
  book: { key: 'book', label: 'كتاب', short: '▤', color: 'book', cls: 'q-book' },
  best: { key: 'best', label: 'ممتاز', short: '★', color: 'best', cls: 'q-best' },
  excellent: { key: 'excellent', label: 'جيد جدًا', short: '✓', color: 'excellent', cls: 'q-excellent' },
  good: { key: 'good', label: 'جيد', short: '•', color: 'good', cls: 'q-good' },
  inaccuracy: { key: 'inaccuracy', label: 'غير دقيق', short: '?!', color: 'inaccuracy', cls: 'q-inaccuracy' },
  mistake: { key: 'mistake', label: 'خطأ', short: '?', color: 'mistake', cls: 'q-mistake' },
  blunder: { key: 'blunder', label: 'خطأ فادح', short: '??', color: 'blunder', cls: 'q-blunder' },
};

function materialOf(game, color) {
  let sum = 0;
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) continue;
    const p = game.board[sq];
    if (p && colorOf(p) === color) sum += VAL[typeOf(p)];
  }
  return sum;
}

/* هل النقلة ضحّت بمادة؟ (بندفع قطعة أكبر من اللي بناخده، أو بنسيب قطعة مكشوفة) */
function isSacrifice(before, after, move, mover) {
  const gain = move.captured ? VAL[typeOf(move.captured)] : 0;
  const risk = VAL[typeOf(move.piece)];
  const matBefore = materialOf(before, mover) - materialOf(before, 1 - mover);
  const matAfter = materialOf(after, mover) - materialOf(after, 1 - mover);
  // مادة ناقصة بعد النقلة، أو قطعة كبيرة بقت في الهوا من غير مقابل
  if (matAfter < matBefore - 60) return true;
  // هل الخصم يقدر ياكل القطعة اللي لعبناها ويكسب مادة؟
  const replies = after.legalMoves();
  const target = move.to;
  for (const r of replies) {
    if (r.to !== target) continue;
    const attacker = VAL[typeOf(r.piece)];
    const defender = risk;
    if (attacker < defender - 40) return true;      // قطعة أرخص بتاخد الأغلى
    if (gain < defender - 100) return true;          // مفيش مقابل كافي
  }
  return false;
}

/**
 * تصنيف نقلة لاعب.
 * @param {string} fenBefore وضع قبل النقلة
 * @param {string} san النقلة اللي اتلعبت
 * @param {object} opts {depth, timeMs}
 * @returns {{key,label,short,cls,loss,cp}|null}
 */
export function classifyMove(fenBefore, san, opts = {}) {
  const depth = opts.depth ?? 2;
  const timeMs = opts.timeMs ?? 160;
  const before = new Chess(fenBefore);
  const move = before.sanToMove(san);
  if (!move) return null;
  const mover = before.turn;

  if (isBookMove(fenBefore, san)) return { ...QUALITY.book, loss: 0, cp: 0 };

  const best = searchBestMove(before, { depth, timeMs });
  const bestScore = best.score;

  const after = before.clone();
  after.makeMove(move);
  let playedScore;
  if (after.isCheckmate()) playedScore = 100000;
  else {
    const reply = searchBestMove(after, { depth, timeMs });
    playedScore = -reply.score;
  }
  const loss = Math.max(0, Math.round(bestScore - playedScore));

  // عبقرية: تضحية حقيقية، وهي أفضل نقلة أو قريبة جدًا منها، والوضع مش خسران
  if (loss <= 20 && isSacrifice(before, after, move, mover) && playedScore > -120) {
    return { ...QUALITY.brilliant, loss, cp: playedScore };
  }

  let q;
  if (loss <= 15) q = QUALITY.best;
  else if (loss <= 50) q = QUALITY.excellent;
  else if (loss <= 110) q = QUALITY.good;
  else if (loss <= 220) q = QUALITY.inaccuracy;
  else if (loss <= 380) q = QUALITY.mistake;
  else q = QUALITY.blunder;
  return { ...q, loss, cp: playedScore };
}
