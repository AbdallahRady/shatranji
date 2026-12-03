/* =========================================================================
   محرك الشطرنج — shatranji/engine.js
   قواعد كاملة: الحركات، التبييت، الأكل بالتجاوز (en passant)، الترقية،
   كش مات، تعادل، تكرار، وقاعدة الخمسين نقلة. وفوقهم دالة تقييم وبحث.
   مكتوب من الصفر بدون أي مكتبات خارجية.
   ========================================================================= */

export const WHITE = 0;
export const BLACK = 1;

export const EMPTY = 0, PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const colorOf = (p) => (p >> 3) & 1;
export const typeOf = (p) => p & 7;
export const sqOf = (file, rank) => rank * 16 + file;
export const fileOf = (sq) => sq & 7;
export const rankOf = (sq) => sq >> 4;
export const onBoard = (sq) => (sq & 0x88) === 0;
export const sqName = (sq) => 'abcdefgh'[fileOf(sq)] + (rankOf(sq) + 1);
export const nameToSq = (n) => sqOf('abcdefgh'.indexOf(n[0]), parseInt(n[1], 10) - 1);

const KNIGHT_D = [33, 31, 18, 14, -14, -18, -31, -33];
const KING_D = [1, 16, 17, 15, -1, -16, -17, -15];
const BISHOP_D = [17, 15, -15, -17];
const ROOK_D = [1, 16, -1, -16];

const WK = 1, WQ = 2, BK = 4, BQ = 8;

const FEN_PIECES = { p: PAWN, n: KNIGHT, b: BISHOP, r: ROOK, q: QUEEN, k: KING };
const FEN_CHARS = ['', 'p', 'n', 'b', 'r', 'q', 'k'];

export class Chess {
  constructor(fen = START_FEN) {
    this.board = new Int8Array(128);
    this.history = [];
    this.load(fen);
  }

  /* ---------- تحميل وقراءة الوضع ---------- */

  load(fen = START_FEN) {
    this.board.fill(0);
    const parts = fen.trim().split(/\s+/);
    const rows = parts[0].split('/');
    for (let r = 0; r < 8; r++) {
      let file = 0;
      const rank = 7 - r;
      for (const ch of rows[r]) {
        if (/\d/.test(ch)) {
          file += parseInt(ch, 10);
        } else {
          const type = FEN_PIECES[ch.toLowerCase()];
          const color = ch === ch.toUpperCase() ? WHITE : BLACK;
          this.board[sqOf(file, rank)] = type | (color << 3);
          file++;
        }
      }
    }
    this.turn = parts[1] === 'b' ? BLACK : WHITE;
    this.castling = 0;
    if (parts[2] && parts[2] !== '-') {
      if (parts[2].includes('K')) this.castling |= WK;
      if (parts[2].includes('Q')) this.castling |= WQ;
      if (parts[2].includes('k')) this.castling |= BK;
      if (parts[2].includes('q')) this.castling |= BQ;
    }
    this.ep = parts[3] && parts[3] !== '-' ? nameToSq(parts[3]) : -1;
    this.halfmove = parts[4] ? parseInt(parts[4], 10) : 0;
    this.fullmove = parts[5] ? parseInt(parts[5], 10) : 1;
    this.history = [];
    return this;
  }

  fen() {
    let out = '';
    for (let rank = 7; rank >= 0; rank--) {
      let empty = 0;
      for (let file = 0; file < 8; file++) {
        const p = this.board[sqOf(file, rank)];
        if (!p) { empty++; continue; }
        if (empty) { out += empty; empty = 0; }
        const ch = FEN_CHARS[typeOf(p)];
        out += colorOf(p) === WHITE ? ch.toUpperCase() : ch;
      }
      if (empty) out += empty;
      if (rank) out += '/';
    }
    let cas = '';
    if (this.castling & WK) cas += 'K';
    if (this.castling & WQ) cas += 'Q';
    if (this.castling & BK) cas += 'k';
    if (this.castling & BQ) cas += 'q';
    return [out, this.turn === WHITE ? 'w' : 'b', cas || '-', this.ep >= 0 ? sqName(this.ep) : '-', this.halfmove, this.fullmove].join(' ');
  }

  clone() {
    return new Chess(this.fen());
  }

  /* ---------- أدوات ---------- */

  pieceAt(sq) { return this.board[sq]; }
  colorAt(sq) { return this.board[sq] ? colorOf(this.board[sq]) : -1; }

  kingSquare(color) {
    const k = KING | (color << 3);
    for (let sq = 0; sq < 120; sq++) {
      if ((sq & 0x88) === 0 && this.board[sq] === k) return sq;
    }
    return -1;
  }

  /* هل المربع sq مهاجَم من قِبل اللاعب by؟ */
  isAttacked(sq, by) {
    const b = this.board;
    // البيادق
    const pawn = PAWN | (by << 3);
    const pawnFrom = by === WHITE ? [-17, -15] : [17, 15];
    for (const d of pawnFrom) {
      const s = sq + d;
      if (onBoard(s) && b[s] === pawn) return true;
    }
    // الأحصنة
    const knight = KNIGHT | (by << 3);
    for (const d of KNIGHT_D) {
      const s = sq + d;
      if (onBoard(s) && b[s] === knight) return true;
    }
    // الملك
    const king = KING | (by << 3);
    for (const d of KING_D) {
      const s = sq + d;
      if (onBoard(s) && b[s] === king) return true;
    }
    // القطع المنزلقة
    for (const d of BISHOP_D) {
      let s = sq + d;
      while (onBoard(s)) {
        const p = b[s];
        if (p) {
          if (colorOf(p) === by && (typeOf(p) === BISHOP || typeOf(p) === QUEEN)) return true;
          break;
        }
        s += d;
      }
    }
    for (const d of ROOK_D) {
      let s = sq + d;
      while (onBoard(s)) {
        const p = b[s];
        if (p) {
          if (colorOf(p) === by && (typeOf(p) === ROOK || typeOf(p) === QUEEN)) return true;
          break;
        }
        s += d;
      }
    }
    return false;
  }

  inCheck(color = this.turn) {
    const k = this.kingSquare(color);
    return k >= 0 && this.isAttacked(k, color ^ 1);
  }

  /* ---------- توليد الحركات ---------- */

  generateMoves(legalOnly = true) {
    const moves = [];
    const b = this.board;
    const us = this.turn;
    const them = us ^ 1;
    const dir = us === WHITE ? 16 : -16;
    const startRank = us === WHITE ? 1 : 6;
    const promoRank = us === WHITE ? 7 : 0;

    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) continue;
      const p = b[sq];
      if (!p || colorOf(p) !== us) continue;
      const t = typeOf(p);

      if (t === PAWN) {
        const one = sq + dir;
        if (onBoard(one) && !b[one]) {
          if (rankOf(one) === promoRank) {
            for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT]) moves.push({ from: sq, to: one, piece: p, promo: pr, flag: 'promo' });
          } else {
            moves.push({ from: sq, to: one, piece: p, flag: 'normal' });
            const two = sq + dir * 2;
            if (rankOf(sq) === startRank && !b[two]) moves.push({ from: sq, to: two, piece: p, flag: 'double' });
          }
        }
        for (const d of [dir - 1, dir + 1]) {
          const to = sq + d;
          if (!onBoard(to)) continue;
          const target = b[to];
          if (target && colorOf(target) === them) {
            if (rankOf(to) === promoRank) {
              for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT]) moves.push({ from: sq, to, piece: p, captured: target, promo: pr, flag: 'promo' });
            } else {
              moves.push({ from: sq, to, piece: p, captured: target, flag: 'normal' });
            }
          } else if (!target && to === this.ep) {
            const capSq = to - dir;
            moves.push({ from: sq, to, piece: p, captured: b[capSq], flag: 'ep' });
          }
        }
        continue;
      }

      if (t === KNIGHT || t === KING) {
        const dirs = t === KNIGHT ? KNIGHT_D : KING_D;
        for (const d of dirs) {
          const to = sq + d;
          if (!onBoard(to)) continue;
          const target = b[to];
          if (target && colorOf(target) === us) continue;
          moves.push({ from: sq, to, piece: p, captured: target || 0, flag: 'normal' });
        }
        continue;
      }

      const dirs = t === BISHOP ? BISHOP_D : t === ROOK ? ROOK_D : KING_D;
      for (const d of dirs) {
        let to = sq + d;
        while (onBoard(to)) {
          const target = b[to];
          if (target) {
            if (colorOf(target) === them) moves.push({ from: sq, to, piece: p, captured: target, flag: 'normal' });
            break;
          }
          moves.push({ from: sq, to, piece: p, flag: 'normal' });
          to += d;
        }
      }
    }

    // التبييت
    if (us === WHITE) {
      if ((this.castling & WK) && !b[5] && !b[6] && b[4] === (KING | (WHITE << 3)) && b[7] === (ROOK | (WHITE << 3))
        && !this.isAttacked(4, BLACK) && !this.isAttacked(5, BLACK) && !this.isAttacked(6, BLACK)) {
        moves.push({ from: 4, to: 6, piece: b[4], flag: 'castleK' });
      }
      if ((this.castling & WQ) && !b[3] && !b[2] && !b[1] && b[4] === (KING | (WHITE << 3)) && b[0] === (ROOK | (WHITE << 3))
        && !this.isAttacked(4, BLACK) && !this.isAttacked(3, BLACK) && !this.isAttacked(2, BLACK)) {
        moves.push({ from: 4, to: 2, piece: b[4], flag: 'castleQ' });
      }
    } else {
      if ((this.castling & BK) && !b[117] && !b[118] && b[116] === (KING | (BLACK << 3)) && b[119] === (ROOK | (BLACK << 3))
        && !this.isAttacked(116, WHITE) && !this.isAttacked(117, WHITE) && !this.isAttacked(118, WHITE)) {
        moves.push({ from: 116, to: 118, piece: b[116], flag: 'castleK' });
      }
      if ((this.castling & BQ) && !b[115] && !b[114] && !b[113] && b[116] === (KING | (BLACK << 3)) && b[112] === (ROOK | (BLACK << 3))
        && !this.isAttacked(116, WHITE) && !this.isAttacked(115, WHITE) && !this.isAttacked(114, WHITE)) {
        moves.push({ from: 116, to: 114, piece: b[116], flag: 'castleQ' });
      }
    }

    if (!legalOnly) return moves;

    const legal = [];
    for (const m of moves) {
      this.makeMove(m);
      if (!this.inCheck(us)) legal.push(m);
      this.undoMove();
    }
    return legal;
  }

  legalMoves() { return this.generateMoves(true); }

  /* ---------- تنفيذ الحركة والرجوع عنها ---------- */

  makeMove(m) {
    const b = this.board;
    const st = {
      move: m,
      castling: this.castling,
      ep: this.ep,
      halfmove: this.halfmove,
      fullmove: this.fullmove,
      captured: 0,
      capturedSq: -1,
    };
    const piece = b[m.from];
    const us = colorOf(piece);
    const dir = us === WHITE ? 16 : -16;

    b[m.from] = 0;

    if (m.flag === 'ep') {
      const capSq = m.to - dir;
      st.captured = b[capSq];
      st.capturedSq = capSq;
      b[capSq] = 0;
      b[m.to] = piece;
    } else if (m.flag === 'castleK' || m.flag === 'castleQ') {
      b[m.to] = piece;
      const rookFrom = m.flag === 'castleK' ? m.to + 1 : m.to - 2;
      const rookTo = m.flag === 'castleK' ? m.to - 1 : m.to + 1;
      b[rookTo] = b[rookFrom];
      b[rookFrom] = 0;
    } else {
      if (m.captured) {
        st.captured = m.captured;
        st.capturedSq = m.to;
      }
      b[m.to] = m.promo ? (m.promo | (us << 3)) : piece;
    }

    // حقوق التبييت
    const from = m.from, to = m.to;
    if (from === 4 || to === 4) this.castling &= ~(WK | WQ);
    if (from === 116 || to === 116) this.castling &= ~(BK | BQ);
    if (from === 0 || to === 0) this.castling &= ~WQ;
    if (from === 7 || to === 7) this.castling &= ~WK;
    if (from === 112 || to === 112) this.castling &= ~BQ;
    if (from === 119 || to === 119) this.castling &= ~BK;

    // مربع التجاوز
    this.ep = m.flag === 'double' ? m.from + dir : -1;

    // عدادات
    if (typeOf(piece) === PAWN || st.captured) this.halfmove = 0;
    else this.halfmove++;
    if (us === BLACK) this.fullmove++;

    this.turn = us ^ 1;
    this.history.push(st);
    return this;
  }

  undoMove() {
    const st = this.history.pop();
    if (!st) return this;
    const m = st.move;
    const b = this.board;
    this.turn = colorOf(m.piece);

    b[m.from] = m.piece;
    b[m.to] = 0;

    if (m.flag === 'ep') {
      b[st.capturedSq] = st.captured;
    } else if (m.flag === 'castleK' || m.flag === 'castleQ') {
      const rookFrom = m.flag === 'castleK' ? m.to + 1 : m.to - 2;
      const rookTo = m.flag === 'castleK' ? m.to - 1 : m.to + 1;
      b[rookFrom] = b[rookTo];
      b[rookTo] = 0;
      if (st.captured) b[m.to] = st.captured;
    } else if (st.captured) {
      b[m.to] = st.captured;
    }

    this.castling = st.castling;
    this.ep = st.ep;
    this.halfmove = st.halfmove;
    this.fullmove = st.fullmove;
    return this;
  }

  /* ---------- حالة المباراة ---------- */

  hasLegalMoves() { return this.legalMoves().length > 0; }

  isCheckmate() { return this.inCheck() && !this.hasLegalMoves(); }
  isStalemate() { return !this.inCheck() && !this.hasLegalMoves(); }

  insufficientMaterial() {
    const counts = {};
    let total = 0;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) continue;
      const p = this.board[sq];
      if (!p) continue;
      total++;
      const key = colorOf(p) + ':' + typeOf(p);
      counts[key] = (counts[key] || 0) + 1;
    }
    if (total === 2) return true;
    if (total === 3) {
      return Object.keys(counts).some((k) => k.endsWith(':' + KNIGHT) || k.endsWith(':' + BISHOP));
    }
    if (total === 4) {
      const bishops = Object.keys(counts).filter((k) => k.endsWith(':' + BISHOP));
      if (bishops.length === 2 && bishops.every((k) => counts[k] === 1)) {
        const squares = [];
        for (let sq = 0; sq < 120; sq++) {
          if ((sq & 0x88) === 0 && typeOf(this.board[sq]) === BISHOP) squares.push((fileOf(sq) + rankOf(sq)) & 1);
        }
        if (squares.length === 2 && squares[0] === squares[1]) return true;
      }
    }
    return false;
  }

  isThreefold() {
    const key = this.fen().split(' ').slice(0, 4).join(' ');
    let count = 1;
    const undone = [];
    while (this.history.length) {
      undone.push(this.history[this.history.length - 1].move);
      this.undoMove();
      if (this.fen().split(' ').slice(0, 4).join(' ') === key) count++;
    }
    for (let i = undone.length - 1; i >= 0; i--) this.makeMove(undone[i]);
    return count >= 3;
  }

  status() {
    const moves = this.legalMoves();
    if (!moves.length) {
      if (this.inCheck()) return { over: true, result: this.turn === WHITE ? '0-1' : '1-0', reason: 'checkmate' };
      return { over: true, result: '1/2-1/2', reason: 'stalemate' };
    }
    if (this.insufficientMaterial()) return { over: true, result: '1/2-1/2', reason: 'material' };
    if (this.halfmove >= 100) return { over: true, result: '1/2-1/2', reason: 'fifty' };
    if (this.history.length >= 8 && this.isThreefold()) return { over: true, result: '1/2-1/2', reason: 'repetition' };
    return { over: false, check: this.inCheck() };
  }

  /* ---------- الترميز ---------- */

  moveToSan(m) {
    if (m.flag === 'castleK') return this.addCheckSuffix(m, 'O-O');
    if (m.flag === 'castleQ') return this.addCheckSuffix(m, 'O-O-O');

    const t = typeOf(m.piece);
    const letters = { [KING]: 'K', [QUEEN]: 'Q', [ROOK]: 'R', [BISHOP]: 'B', [KNIGHT]: 'N', [PAWN]: '' };
    let san = letters[t];

    if (t !== PAWN) {
      const others = this.legalMoves().filter((o) => o.to === m.to && o.from !== m.from && typeOf(o.piece) === t);
      if (others.length) {
        const sameFile = others.some((o) => fileOf(o.from) === fileOf(m.from));
        const sameRank = others.some((o) => rankOf(o.from) === rankOf(m.from));
        if (!sameFile) san += 'abcdefgh'[fileOf(m.from)];
        else if (!sameRank) san += rankOf(m.from) + 1;
        else san += sqName(m.from);
      }
    } else if (m.captured) {
      san += 'abcdefgh'[fileOf(m.from)];
    }

    if (m.captured) san += 'x';
    san += sqName(m.to);
    if (m.promo) san += '=' + letters[m.promo];
    return this.addCheckSuffix(m, san);
  }

  addCheckSuffix(m, san) {
    this.makeMove(m);
    let suffix = '';
    if (this.inCheck()) suffix = this.hasLegalMoves() ? '+' : '#';
    this.undoMove();
    return san + suffix;
  }

  sanToMove(san) {
    const clean = (s) => s.replace(/[+#!?]+/g, '').replace(/0/g, 'O').replace(/\s+/g, '').replace(/[x×:]/g, 'x');
    const target = clean(san);
    const moves = this.legalMoves();
    for (const m of moves) {
      if (clean(this.moveToSan(m)) === target) return m;
    }
    // محاولة متسامحة: نهاية الترميز
    for (const m of moves) {
      const s = clean(this.moveToSan(m));
      if (s.endsWith(target) || target.endsWith(s)) return m;
    }
    return null;
  }

  moveFromUci(uci) {
    const from = nameToSq(uci.slice(0, 2));
    const to = nameToSq(uci.slice(2, 4));
    const promoChar = uci[4];
    const promo = promoChar ? { q: QUEEN, r: ROOK, b: BISHOP, n: KNIGHT }[promoChar] : 0;
    return this.legalMoves().find((m) => m.from === from && m.to === to && (!promo || m.promo === promo)) || null;
  }

  /* ---------- perft للاختبار ---------- */

  perft(depth) {
    if (depth === 0) return 1;
    const moves = this.legalMoves();
    if (depth === 1) return moves.length;
    let nodes = 0;
    for (const m of moves) {
      this.makeMove(m);
      nodes += this.perft(depth - 1);
      this.undoMove();
    }
    return nodes;
  }
}

/* =========================================================================
   التقييم
   ========================================================================= */

const VALUE = [0, 100, 320, 330, 500, 900, 0];

const PST_PAWN = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5, 5, 10, 25, 25, 10, 5, 5,
  0, 0, 0, 20, 20, 0, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const PST_KNIGHT = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 10, 15, 15, 10, 0, -30,
  -30, 5, 15, 20, 20, 15, 5, -30,
  -30, 0, 15, 20, 20, 15, 0, -30,
  -30, 5, 10, 15, 15, 10, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const PST_BISHOP = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 10, 10, 5, 0, -10,
  -10, 5, 5, 10, 10, 5, 5, -10,
  -10, 0, 10, 10, 10, 10, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 5, 0, 0, 0, 0, 5, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const PST_ROOK = [
  0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 0, 5, 5, 0, 0, 0,
];

const PST_QUEEN = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const PST_KING_MID = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 30, 10, 0, 0, 10, 30, 20,
];

const PST_KING_END = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50,
];

const PST = { 1: PST_PAWN, 2: PST_KNIGHT, 3: PST_BISHOP, 4: PST_ROOK, 5: PST_QUEEN };

/* أوزان التقييم القابلة للتغيير من صفحة «غرفة المحرك» */
let ACTIVE_WEIGHTS = {};
export function setWeights(w) { ACTIVE_WEIGHTS = w || {}; }
export function getWeights() { return Object.assign({ material: 1, position: 1, mobility: 1, kingSafety: 1 }, ACTIVE_WEIGHTS); }

/* التقييم من وجهة نظر الأبيض، بالنقاط المئوية (سنتيباون) */
export function evaluate(game, weights = {}) {
  const w = Object.assign({ material: 1, position: 1, mobility: 1, kingSafety: 1 }, ACTIVE_WEIGHTS, weights);
  const b = game.board;
  let score = 0;
  let material = 0;
  let whiteBishops = 0, blackBishops = 0;
  const pawnFiles = { 0: new Array(8).fill(0), 1: new Array(8).fill(0) };

  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) continue;
    const p = b[sq];
    if (!p) continue;
    const t = typeOf(p);
    const color = colorOf(p);
    if (t !== KING) material += VALUE[t];
    const f = fileOf(sq), r = rankOf(sq);
    if (t === PAWN) pawnFiles[color][f]++;
    if (t === BISHOP) color === WHITE ? whiteBishops++ : blackBishops++;
    let positional = 0;
    if (t !== KING && PST[t]) {
      positional = color === WHITE ? PST[t][(7 - r) * 8 + f] : PST[t][r * 8 + f];
    }
    const v = VALUE[t] * w.material + positional * w.position;
    score += color === WHITE ? v : -v;
  }

  const endgame = material < 2400;
  for (const color of [WHITE, BLACK]) {
    const k = game.kingSquare(color);
    if (k < 0) continue;
    const table = endgame ? PST_KING_END : PST_KING_MID;
    const r = rankOf(k), f = fileOf(k);
    const v = (color === WHITE ? table[(7 - r) * 8 + f] : table[r * 8 + f]) * w.kingSafety;
    score += color === WHITE ? v : -v;
  }

  if (whiteBishops >= 2) score += 30;
  if (blackBishops >= 2) score -= 30;

  for (const color of [WHITE, BLACK]) {
    for (let f = 0; f < 8; f++) {
      const n = pawnFiles[color][f];
      if (n > 1) score += (color === WHITE ? -1 : 1) * 15 * (n - 1);
      const left = f > 0 ? pawnFiles[color][f - 1] : 0;
      const right = f < 7 ? pawnFiles[color][f + 1] : 0;
      if (n && !left && !right) score += (color === WHITE ? -1 : 1) * 12;
    }
  }

  if (w.mobility) {
    // حرية الحركة تُقاس بعدد الحركات المتاحة للجانبين
    const side = game.turn;
    const mine = game.generateMoves(false).length;
    game.turn = side ^ 1;
    const theirs = game.generateMoves(false).length;
    game.turn = side;
    const diff = (side === WHITE ? mine - theirs : theirs - mine) * 2 * w.mobility;
    score += diff;
  }

  return score;
}

/* =========================================================================
   البحث: negamax + alpha-beta + ترتيب حركات + بحث الهدوء
   ========================================================================= */

function orderMoves(moves) {
  const score = (m) => {
    let s = 0;
    if (m.captured) s += 10 * VALUE[typeOf(m.captured)] - VALUE[typeOf(m.piece)];
    if (m.promo) s += VALUE[m.promo];
    return s;
  };
  return moves.slice().sort((a, b) => score(b) - score(a));
}

function quiesce(game, alpha, beta, nodes, limit) {
  nodes.n++;
  let stand = evaluate(game) * (game.turn === WHITE ? 1 : -1);
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  if (nodes.n > limit) return alpha;

  const captures = orderMoves(game.legalMoves().filter((m) => m.captured || m.promo));
  for (const m of captures) {
    game.makeMove(m);
    const score = -quiesce(game, -beta, -alpha, nodes, limit);
    game.undoMove();
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(game, depth, alpha, beta, nodes, limit) {
  nodes.n++;
  if (nodes.n > limit) return evaluate(game) * (game.turn === WHITE ? 1 : -1);
  if (depth === 0) return quiesce(game, alpha, beta, nodes, limit);

  const moves = orderMoves(game.legalMoves());
  if (!moves.length) {
    return game.inCheck() ? -100000 + (10 - depth) : 0;
  }

  let best = -Infinity;
  for (const m of moves) {
    game.makeMove(m);
    const score = -negamax(game, depth - 1, -beta, -alpha, nodes, limit);
    game.undoMove();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

/**
 * أفضل حركة في الوضع الحالي.
 * @param {Chess} game
 * @param {{depth?:number, timeMs?:number, noise?:number, weights?:object}} opts
 */
export function searchBestMove(game, opts = {}) {
  const depth = opts.depth ?? 2;
  const noise = opts.noise ?? 0;
  const start = Date.now();
  const limit = opts.timeMs ? 1e9 : 400000;
  const nodes = { n: 0 };
  const moves = orderMoves(game.legalMoves());
  if (!moves.length) return { move: null, score: 0, nodes: 0 };

  let bestMove = moves[0];
  let bestScore = -Infinity;
  const scored = [];

  for (const m of moves) {
    game.makeMove(m);
    let score = -negamax(game, depth - 1, -Infinity, Infinity, nodes, limit);
    game.undoMove();
    if (noise) score += (Math.random() - 0.5) * noise;
    scored.push({ move: m, score });
    if (score > bestScore) { bestScore = score; bestMove = m; }
    if (opts.timeMs && Date.now() - start > opts.timeMs) break;
  }

  scored.sort((a, b) => b.score - a.score);
  return { move: bestMove, score: bestScore, nodes: nodes.n, ranked: scored, ms: Date.now() - start };
}

/* تحويل رقم التقييم إلى كلام مفهوم */
export function evalText(cp, forWhite = true) {
  const v = forWhite ? cp : -cp;
  if (Math.abs(v) > 90000) return v > 0 ? 'كش مات' : 'كش مات';
  const pawns = Math.abs(v) / 100;
  if (pawns < 0.4) return 'متوازن';
  const side = v > 0 ? 'الأبيض' : 'الأسود';
  return `${side} متقدم بحوالي ${pawns.toFixed(1)} بيدق`;
}
