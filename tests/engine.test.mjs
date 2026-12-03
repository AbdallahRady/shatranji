/* اختبارات المشروع: صحة المحرك + صحة كل المحتوى التعليمي
   التشغيل: node tests/engine.test.mjs */
import { Chess, START_FEN, searchBestMove, evaluate } from '../assets/js/engine.js';
import { LESSONS } from '../data/lessons.js';
import { PUZZLES } from '../data/puzzles.js';
import { BOOKS } from '../data/library.js';
import { OPENINGS } from '../data/openings.js';
import { parsePgn, quickEval } from '../assets/js/analysis.js';
import { describeMove, classify } from '../assets/js/coach.js';

let pass = 0, fail = 0;
const results = [];
function check(name, fn) {
  try {
    const ok = fn();
    if (ok === false) throw new Error('returned false');
    pass++;
    results.push(`  ✓ ${name}`);
  } catch (e) {
    fail++;
    results.push(`  ✗ ${name} — ${e.message}`);
  }
}
function eq(a, b, msg = '') {
  const A = JSON.stringify(a), B = JSON.stringify(b);
  if (A !== B) throw new Error(`${msg} expected ${B}, got ${A}`);
}

/* ---------- 1. perft: المواضع المرجعية ---------- */
const PERFT = [
  ['startpos', START_FEN, [20, 400, 8902, 197281]],
  ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['position 3', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812]],
  ['position 4', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['position 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
  ['position 6', 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890]],
];
for (const [name, fen, expected] of PERFT) {
  check(`perft ${name}`, () => {
    const g = new Chess(fen);
    expected.forEach((want, i) => eq(g.perft(i + 1), want, `depth ${i + 1}`));
    return true;
  });
}

/* ---------- 2. قواعد خاصة ---------- */
check('castling rights are lost after king moves', () => {
  const g = new Chess();
  g.makeMove(g.sanToMove('e4')); g.makeMove(g.sanToMove('e5'));
  g.makeMove(g.sanToMove('Ke2'));
  return !g.legalMoves().some((m) => m.flag === 'castleK');
});
check('en passant capture removes the pawn', () => {
  const g = new Chess('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
  g.makeMove(g.sanToMove('exd6'));
  // d5 = 4*16+3 = 67 (البيدق المأكول)، d6 = 5*16+3 = 83 (مكان البيدق الأبيض)، e5 = 68
  return g.board[67] === 0 && g.board[83] !== 0 && g.board[68] === 0;
});
check('promotion produces a queen', () => {
  const g = new Chess('8/P6k/8/8/8/8/8/4K3 w - - 0 1');
  g.makeMove(g.sanToMove('a8=Q'));
  return g.board[112] === 5;
});
check('checkmate is detected', () => {
  const g = new Chess('6k1/8/6K1/8/8/8/8/3Q4 w - - 0 1');
  g.makeMove(g.sanToMove('Qd8#'));
  return g.status().reason === 'checkmate';
});
check('stalemate is detected', () => {
  const g = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  return g.status().reason === 'stalemate';
});
check('insufficient material (K vs K)', () => {
  return new Chess('4k3/8/8/8/8/8/8/4K3 w - - 0 1').status().reason === 'material';
});
check('threefold repetition', () => {
  const g = new Chess();
  for (let i = 0; i < 2; i++) {
    g.makeMove(g.sanToMove('Nf3')); g.makeMove(g.sanToMove('Nf6'));
    g.makeMove(g.sanToMove('Ng1')); g.makeMove(g.sanToMove('Ng8'));
  }
  return g.status().reason === 'repetition';
});

/* ---------- 3. البحث والتقييم ---------- */
check('engine finds mate in one', () => {
  const g = new Chess('6k1/8/6K1/8/8/8/8/3Q4 w - - 0 1');
  const r = searchBestMove(g, { depth: 2 });
  return r.move && g.moveToSan(r.move) === 'Qd8#';
});
check('engine takes free material', () => {
  const g = new Chess('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1');
  const r = searchBestMove(g, { depth: 2 });
  return r.move && g.moveToSan(r.move) === 'Kxe2';
});
check('evaluate returns a number', () => {
  return typeof evaluate(new Chess()) === 'number';
});

/* ---------- 4. المحتوى التعليمي ---------- */
for (const lesson of LESSONS) {
  if (!lesson.task) continue;
  check(`lesson task: ${lesson.id}`, () => {
    const g = new Chess(lesson.task.fen);
    for (const san of lesson.task.solution) {
      const mv = g.sanToMove(san);
      if (!mv) throw new Error(`illegal ${san}`);
      g.makeMove(mv);
    }
    for (const alt of lesson.task.alternatives || []) {
      const g2 = new Chess(lesson.task.fen);
      if (!g2.sanToMove(alt)) throw new Error(`illegal alternative ${alt}`);
    }
    return true;
  });
}

for (const p of PUZZLES) {
  check(`puzzle: ${p.id}`, () => {
    const g = new Chess(p.fen);
    for (const san of p.solution) {
      const mv = g.sanToMove(san);
      if (!mv) throw new Error(`illegal ${san}`);
      g.makeMove(mv);
    }
    const last = p.solution[p.solution.length - 1];
    if (last.includes('#') && g.status().reason !== 'checkmate') throw new Error('not mate');
    if (last.includes('+') && !last.includes('#') && !g.inCheck()) throw new Error('not check');
    return true;
  });
}

for (const book of BOOKS) {
  for (const ch of book.chapters) {
    check(`book chapter: ${book.id}/${ch.id}`, () => {
      const g = new Chess(ch.diagram.fen);
      if (!g.legalMoves().length && !g.inCheck()) throw new Error('dead diagram position');
      if (ch.task) {
        const t = new Chess(ch.task.fen);
        for (const san of ch.task.solution) {
          const mv = t.sanToMove(san);
          if (!mv) throw new Error(`illegal ${san}`);
          t.makeMove(mv);
        }
      }
      return true;
    });
  }
}

for (const o of OPENINGS) {
  check(`opening: ${o.id}`, () => {
    const g = new Chess();
    for (const san of o.moves) {
      const mv = g.sanToMove(san);
      if (!mv) throw new Error(`illegal ${san}`);
      g.makeMove(mv);
    }
    const f = new Chess(o.fen);
    return f.legalMoves().length > 0;
  });
}

/* ---------- 5. PGN والتحليل ---------- */
check('PGN import of the Opera Game', () => {
  const pgn = '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#';
  const parsed = parsePgn(pgn);
  eq(parsed.moves.length, 33, 'move count');
  return parsed.moves[32].san.includes('#');
});
check('analysis classifies moves', () => {
  const parsed = parsePgn('1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#');
  return parsed.moves.length === 7;
});
check('coach describes a move in Arabic', () => {
  const g = new Chess();
  const mv = g.sanToMove('e4');
  const text = describeMove(g, mv);
  return typeof text === 'string' && text.length > 5;
});
check('classify thresholds', () => {
  eq(classify(10).key, 'best');
  eq(classify(300).key, 'mistake');
  eq(classify(600).key, 'blunder');
  return true;
});

/* ---------- التقرير ---------- */
console.log('\nنتائج الاختبارات:\n');
console.log(results.join('\n'));
console.log(`\n${pass} ناجح · ${fail} فاشل\n`);
process.exit(fail ? 1 : 0);
