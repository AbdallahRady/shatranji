/* المدرب الذكي: يشرح الحركة والوضع بالعربي اعتمادًا على خصائص حقيقية في الرقعة */
import { WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, colorOf, typeOf, fileOf, rankOf, sqName } from './engine.js';

const NAMES = { 1: 'بيدق', 2: 'حصان', 3: 'فيل', 4: 'رخ', 5: 'وزير', 6: 'ملك' };
const CENTER = new Set(['d4', 'e4', 'd5', 'e5']);
const EXTENDED = new Set(['c3', 'c4', 'c5', 'c6', 'd3', 'd6', 'e3', 'e6', 'f3', 'f4', 'f5', 'f6']);

export function pieceName(p) { return NAMES[typeOf(p)] || 'قطعة'; }
export function sideName(color) { return color === WHITE ? 'الأبيض' : 'الأسود'; }

function attackedBy(game, sq, color) { return game.isAttacked(sq, color); }

function hangingPieces(game, color) {
  const out = [];
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) continue;
    const p = game.board[sq];
    if (!p || colorOf(p) !== color) continue;
    if (typeOf(p) === KING) continue;
    if (attackedBy(game, sq, color ^ 1)) out.push({ sq, piece: p });
  }
  return out;
}

/* وصف حركة واحدة */
export function describeMove(before, move) {
  const parts = [];
  const t = typeOf(move.piece);
  const color = colorOf(move.piece);
  const dest = sqName(move.to);

  if (move.flag === 'castleK') parts.push('تبييت قصير: الملك في أمان والرخ بيشارك في اللعب.');
  else if (move.flag === 'castleQ') parts.push('تبييت طويل: الملك اتحمى والرخ جه في عمود نشط.');
  else if (move.flag === 'promo') parts.push(`ترقية بيدق إلى ${pieceName(move.promo)}.`);
  else if (move.flag === 'ep') parts.push('أكل بالتجاوز (en passant).');

  if (move.captured && move.flag !== 'ep') {
    parts.push(`أكل ${pieceName(move.captured)} على ${dest}.`);
  } else if (!move.captured && move.flag !== 'promo') {
    parts.push(`تحريك ${pieceName(t)} إلى ${dest}.`);
  }

  if (CENTER.has(dest) && t !== KING) parts.push('ده بيكسب مساحة في وسط الرقعة.');
  else if (EXTENDED.has(dest) && t === PAWN) parts.push('بيحضر بيدق للمركز ويفتح طريق لقطعك.');

  const backRank = color === WHITE ? 0 : 7;
  if ((t === KNIGHT || t === BISHOP) && rankOf(move.from) === backRank) {
    parts.push('تطوير قطعة من مكانها الأساسي.');
  }

  // هل الحركة بتهدد حاجة؟
  const after = before.clone();
  after.makeMove(move);
  const threats = [];
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) continue;
    const p = after.board[sq];
    if (!p || colorOf(p) === color || typeOf(p) === KING) continue;
    if (after.isAttacked(sq, color)) threats.push(pieceName(p));
  }
  if (after.inCheck()) parts.push('كش على الملك.');
  else if (threats.length) parts.push(`بتهدد ${[...new Set(threats)].join(' و')}.`);

  const loose = hangingPieces(after, color);
  if (loose.length) parts.push(`خد بالك: ${pieceName(loose[0].piece)} عندك على ${sqName(loose[0].sq)} مكشوف.`);

  return parts.join(' ');
}

/* ملخص الوضع الحالي */
export function summarize(game, evalCp = 0) {
  const lines = [];
  const pawns = { [WHITE]: 0, [BLACK]: 0 };
  let material = { [WHITE]: 0, [BLACK]: 0 };
  const values = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 0 };
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) continue;
    const p = game.board[sq];
    if (!p) continue;
    material[colorOf(p)] += values[typeOf(p)];
  }
  const diff = material[WHITE] - material[BLACK];
  if (Math.abs(diff) < 1) lines.push('المادة متكافئة بين الطرفين.');
  else lines.push(`${sideName(diff > 0 ? WHITE : BLACK)} متقدم بـ ${Math.abs(diff)} نقطة مادة.`);

  const check = game.inCheck();
  if (check) lines.push(`الملك ${sideName(game.turn)} في كش دلوقتي، ولازم تتعامل معاه.`);

  if (Math.abs(evalCp) < 50) lines.push('التقييم متوازن، واللي بيلعب أدق بياخد الأفضلية.');
  else lines.push(`المحرك شايف إن ${sideName(evalCp > 0 ? WHITE : BLACK)} أحسن بفرق ${(Math.abs(evalCp) / 100).toFixed(1)} بيدق.`);

  const loose = hangingPieces(game, game.turn);
  if (loose.length) lines.push(`فيه ${loose.length} قطعة من قطعك مهددة، بص عليها قبل أي حركة.`);

  return lines;
}

/* نصيحة تكتيكية حسب المرحلة */
export function planFor(game) {
  const moveNo = game.fullmove;
  const ideas = [];
  if (moveNo <= 10) {
    ideas.push('ركّز على تطوير الأحصنة والفيلة، وبيّت في أول 10 نقلات.');
    ideas.push('حاول تسيطر على d4 و e4 (أو d5 و e5 لو بتلعب بالأسود).');
    ideas.push('متحركش نفس القطعة مرتين في الافتتاحية من غير سبب.');
  } else if (moveNo <= 30) {
    ideas.push('دوّر على أكل مجاني أو كش يكسب قطعة قبل أي خطة كبيرة.');
    ideas.push('حسّن أسوأ قطعة عندك: هي غالبًا اللي بتخسر المباراة.');
    ideas.push('افتح عمود للرخ وحطه فيه.');
  } else {
    ideas.push('في نهاية المباراة الملك بيبقى قطعة قتالية، قدّمه.');
    ideas.push('البيدق الحر أقوى من قطعة واقفة. عدّي بيدق.');
    ideas.push('لو مادة متقدمة، بدّل القطع وقلّل التعقيد.');
  }
  return ideas;
}

/* تصنيف خسارة التقييم */
export function classify(lossCp) {
  const l = Math.abs(lossCp);
  if (l < 20) return { key: 'best', label: 'ممتاز', color: 'good', icon: '★' };
  if (l < 60) return { key: 'good', label: 'جيد', color: 'ok', icon: '✓' };
  if (l < 140) return { key: 'inaccuracy', label: 'غير دقيق', color: 'warn', icon: '?!' };
  if (l < 350) return { key: 'mistake', label: 'خطأ', color: 'bad', icon: '?' };
  return { key: 'blunder', label: 'خطأ فادح', color: 'blunder', icon: '??' };
}

/* ترميز عربي مبسط للنقلات */
const AR_FULL = { N: 'حصان', B: 'فيل', R: 'رخ', Q: 'وزير', K: 'ملك' };

/* التدوين العربي: القطع باسمها الكامل بعدين المربع («وزير على e7»)، والبيدق بالتدوين لوحده.
   ممنوع نلزق حرف عربي في تدوين إنجليزي زي «وزe7». */
export function arabicSan(san) {
  const s = String(san || '').trim();
  if (!s) return '';
  if (s.startsWith('O-O-O')) return 'تبييت طويل';
  if (s.startsWith('O-O')) return 'تبييت قصير';
  const head = s[0];
  const sq = (s.match(/([a-h][1-8])/) || [])[1] || '';
  if (!AR_FULL[head] || !sq) return s.replace(/x/g, '×');
  const cap = s.includes('x');
  const tail = s.endsWith('#') ? ' مات' : s.endsWith('+') ? ' كش' : '';
  return AR_FULL[head] + (cap ? ' يأكل على ' : ' على ') + sq + tail;
}
