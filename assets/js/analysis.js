/* تحليل المباريات: قراءة PGN، تقييم كل نقلة، حساب الدقة، واستخراج الأخطاء */
import { Chess, WHITE, BLACK, typeOf } from './engine.js';
import { searchBestMove, evaluate } from './engine.js';
import { classify, describeMove, arabicSan } from './coach.js';

/* تحويل نص PGN إلى نقلات */
export function parsePgn(text) {
  const clean = text
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/;[^\n]*/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\$\d+/g, ' ')
    .replace(/\r/g, ' ');
  const headers = {};
  clean.replace(/\[(\w+)\s+"([^"]*)"\]/g, (m, k, v) => { headers[k] = v; return ''; });
  const body = clean.replace(/\[[^\]]*\]/g, ' ');
  const tokens = body.split(/\s+/).filter(Boolean);
  let game;
  try { game = headers.FEN && headers.SetUp !== '0' ? new Chess(headers.FEN) : new Chess(); } catch (e) { game = new Chess(); }
  const moves = [];
  for (const raw of tokens) {
    if (/^\d+\.+$/.test(raw)) continue;
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(raw)) { headers.Result = raw; continue; }
    const token = raw.replace(/^\d+\.+/, '');
    if (!token) continue;
    const move = game.sanToMove(token);
    if (!move) continue;
    const san = game.moveToSan(move);
    const before = game.clone();
    game.makeMove(move);
    moves.push({ san, move, before, fenBefore: before.fen(), pieceType: typeOf(move.piece) });
  }
  return { headers, moves, finalFen: game.fen() };
}

/* تقييم سريع لموضع (من وجهة نظر الأبيض) */
export function quickEval(game, depth = 2) {
  const r = searchBestMove(game, { depth });
  if (!r.move) return game.inCheck() ? (game.turn === WHITE ? -100000 : 100000) : 0;
  const sign = game.turn === WHITE ? 1 : -1;
  return Math.round(r.score * sign);
}

/**
 * تحليل كامل للمباراة.
 * @returns {{moves:Array, accuracy:{white:number,black:number}, summary:object}}
 */
export function analyzeGame(moves, depth = 2, onProgress) {
  const rows = [];
  let prevEval = 0;
  let whiteLoss = 0, blackLoss = 0, whiteMoves = 0, blackMoves = 0;

  for (let i = 0; i < moves.length; i++) {
    const item = moves[i];
    const game = new Chess(item.fenBefore);
    const mover = game.turn;

    const best = searchBestMove(game, { depth });
    const bestScoreWhite = Math.round(best.score * (mover === WHITE ? 1 : -1));
    const played = game.clone();
    played.makeMove(item.move);
    const afterEval = quickEval(played, Math.max(1, depth - 1));

    // الخسارة من وجهة نظر اللاعب اللي حرّك
    const beforeForMover = bestScoreWhite * (mover === WHITE ? 1 : -1);
    const afterForMover = afterEval * (mover === WHITE ? 1 : -1);
    const loss = Math.max(0, beforeForMover - afterForMover);
    const cls = classify(loss);

    const bestSan = best.move ? game.moveToSan(best.move) : null;
    if (mover === WHITE) { whiteLoss += loss; whiteMoves++; } else { blackLoss += loss; blackMoves++; }

    rows.push({
      index: i,
      number: Math.floor(i / 2) + 1,
      color: mover === WHITE ? 'w' : 'b',
      san: item.san,
      arSan: arabicSan(item.san, item.pieceType),
      eval: afterEval,
      evalBefore: bestScoreWhite,
      loss,
      cls,
      bestSan,
      bestArSan: bestSan ? arabicSan(bestSan, typeOf(best.move.piece)) : null,
      explain: describeMove(game, item.move),
      fen: played.fen(),
    });
    if (onProgress) onProgress(i + 1, moves.length);
  }

  const acc = (loss, n) => (n === 0 ? 100 : Math.max(0, Math.min(100, 100 - loss / (n * 2.2))));
  const blunders = rows.filter((r) => r.cls.key === 'blunder').length;
  const mistakes = rows.filter((r) => r.cls.key === 'mistake').length;
  const inaccuracies = rows.filter((r) => r.cls.key === 'inaccuracy').length;

  return {
    rows,
    accuracy: { white: Math.round(acc(whiteLoss, whiteMoves)), black: Math.round(acc(blackLoss, blackMoves)) },
    summary: { blunders, mistakes, inaccuracies, count: rows.length },
  };
}

/* اختصار وصف النقلة للقوائم */
export function shortExplain(row) {
  if (row.cls.key === 'blunder' || row.cls.key === 'mistake') {
    return row.bestArSan ? `كان أفضل: ${row.bestArSan}` : row.explain;
  }
  return row.explain;
}
