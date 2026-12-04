/* المدرب اللايف: بيشرح كل نقلة بالعربي من حاجات حقيقية: تقييم المحرك، أحسن نقلة، الرد المتوقع، والقطع المهددة على الرقعة.
   مفيش نص جاهز مفروض: كل جملة بتتبني من أرقام ونقلات المحرك وقواعد الرقعة. */
import { Chess, WHITE, KING, colorOf, typeOf, sqName } from './engine.js';
import { pieceName, arabicSan } from './coach.js';

const VAL = { 1: 1, 2: 3, 3: 3, 4: 5, 5: 9, 6: 100 };
const AR_D = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/\d/g, (d) => AR_D[d]);
const side = (c) => (c === WHITE ? 'الأبيض' : 'الأسود');

function uciOf(m) {
  return sqName(m.from) + sqName(m.to) + ({ 5: 'q', 4: 'r', 3: 'b', 2: 'n' }[m.promo] || '');
}

export function evalPhrase(cp) {
  if (Math.abs(cp) >= 9000) {
    const n = Math.max(1, Math.round((10000 - Math.abs(cp)) / 10));
    return cp > 0 ? `مات للأبيض في ${ar(n)}` : `مات للأسود في ${ar(n)}`;
  }
  const v = cp / 100;
  const a = Math.abs(v);
  const num = (v > 0 ? '+' : v < 0 ? '−' : '') + ar(a.toFixed(1)).replace('.', '٫');
  if (a < 0.3) return `${num} (متعادل تقريبًا)`;
  const who = v > 0 ? 'الأبيض' : 'الأسود';
  if (a < 0.9) return `${num} (أفضلية بسيطة لـ${who})`;
  if (a < 2) return `${num} (${who} واضح إنه أحسن)`;
  if (a < 4) return `${num} (${who} كسبان بفارق كبير)`;
  return `${num} (${who} على وشك الحسم)`;
}

/* قطع لون معيّن بيهاجمها الخصم وهي سايبة (من غير حماية) أو بيهاجمها بقطعة أرخص */
export function threatened(game, color) {
  const out = [];
  const opp = color ^ 1;
  const g = game.clone();
  g.turn = opp;
  let caps = [];
  try { caps = g.generateMoves(false).filter((m) => m.captured); } catch (e) { caps = []; }
  for (let sq = 0; sq < 120; sq++) {
    if (sq & 0x88) continue;
    const p = game.board[sq];
    if (!p || colorOf(p) !== color || typeOf(p) === KING) continue;
    const attackers = caps.filter((m) => m.to === sq).map((m) => typeOf(m.piece));
    if (!attackers.length) continue;
    const minAtt = Math.min(...attackers.map((t) => VAL[t]));
    const defended = game.isAttacked(sq, color);
    const v = VAL[typeOf(p)];
    if (!defended || minAtt < v) out.push({ sq, piece: p, defended, minAtt, value: v });
  }
  return out.sort((a, b) => b.value - a.value);
}

function sanOf(g, uci) {
  if (!uci) return null;
  const m = g.moveFromUci(uci);
  if (!m) return null;
  const s = g.moveToSan(m);
  return { m, san: s, ar: arabicSan(s, typeOf(m.piece)) };
}

/* خط المحرك (PV) كنقلات مكتوبة */
export function pvSan(fen, pv, max = 5) {
  const g = new Chess(fen);
  const out = [];
  let first = true;
  for (const u of (pv || []).slice(0, max)) {
    const m = g.moveFromUci(u);
    if (!m) break;
    const s = g.moveToSan(m);
    const white = g.turn === WHITE;
    const n = g.fullmove || 1;
    out.push((white ? `${ar(n)}. ` : (first ? `${ar(n)}… ` : '')) + arabicSan(s, typeOf(m.piece)));
    first = false;
    g.makeMove(m);
  }
  return out.join(' ');
}

function names(list) {
  return list.map((x) => `${pieceName(x.piece)} على ${sqName(x.sq)}`);
}

/* شرح نقلة في مباراة.
   ctx: { fenBefore, move, key, loss, evalBefore, evalAfter (من وجهة الأبيض), bestUci, pvBefore, replyUci, depth } */
export function coachMove(ctx) {
  const lines = [];
  const g = new Chess(ctx.fenBefore);
  const mover = g.turn;
  const opp = mover ^ 1;
  const after = g.clone();
  after.makeMove(ctx.move);
  const myAr = arabicSan(g.moveToSan(ctx.move), typeOf(ctx.move.piece));

  lines.push({ tone: 'info', text: `قبل نقلتك: ${evalPhrase(ctx.evalBefore)}. بعدها: ${evalPhrase(ctx.evalAfter)}.` });

  const best = sanOf(g, ctx.bestUci);
  const same = !!ctx.bestUci && ctx.bestUci === uciOf(ctx.move);
  const lost = ctx.loss;
  const bad = ['inaccuracy', 'mistake', 'blunder'].includes(ctx.key);

  if (same) {
    lines.push({ tone: 'good', text: `${myAr} هي نقلة المحرك الأولى. ${ctx.key === 'brilliant' ? 'وفيها تضحية بمادة، بس التقييم بعدها لسه في صالحك.' : 'مفيش أحسن منها في الموضع ده.'}` });
  } else if (ctx.key === 'excellent') {
    lines.push({ tone: 'good', text: `${myAr} نقلة ممتازة، الفرق بينها وبين أحسن نقلة يكاد ما يتحسبش.` });
  } else if (ctx.key === 'good') {
    lines.push({ tone: 'info', text: `${myAr} نقلة كويسة. الأفضل شوية كان ${best ? best.ar : 'غيرها'}، بس الفرق صغير.` });
  } else {
    lines.push({ tone: ctx.key === 'blunder' ? 'bad' : 'warn', text: (Math.abs(ctx.evalAfter) >= 9000 || Math.abs(ctx.evalBefore) >= 9000) && lost > 1500 ? `${myAr} غيّرت نتيجة الموضع بالكامل.` : `${myAr} خسّرتك حوالي ${ar((lost / 100).toFixed(1)).replace('.', '٫')} بيدق من التقييم.` });
  }

  if (bad) {
    const reply = sanOf(after, ctx.replyUci);
    if (reply) {
      let why;
      if (Math.abs(ctx.evalAfter) >= 9000 && ((ctx.evalAfter > 0) === (opp === WHITE))) {
        why = `الخصم دلوقتي عنده مات إجباري، وأول نقلة فيه ${reply.ar}.`;
      } else if (reply.m.captured) {
        why = `بعدها الخصم يقدر ياخد ${pieceName(reply.m.captured)} على ${sqName(reply.m.to)} بـ${reply.ar}.`;
      } else {
        const t = after.clone(); t.makeMove(reply.m);
        why = t.inCheck() ? `الخصم يرد بـ${reply.ar} كش ويمسك المبادرة.` : `أقوى رد للخصم بقى ${reply.ar}.`;
      }
      lines.push({ tone: 'bad', text: why });
    }
    const loose = threatened(after, mover).slice(0, 2);
    if (loose.length) {
      lines.push({ tone: 'bad', text: 'القطع المكشوفة عندك بعد النقلة: ' + loose.map((x) => `${pieceName(x.piece)} على ${sqName(x.sq)}${x.defended ? ' (محمي بس متهاجم بقطعة أرخص)' : ' (من غير حماية)'}`).join('، ') + '.' });
    }
    if (best) {
      const bt = g.clone(); bt.makeMove(best.m);
      const gain = [];
      if (best.m.captured) gain.push(`ياخد ${pieceName(best.m.captured)}`);
      if (bt.inCheck()) gain.push(bt.isCheckmate() ? 'مات' : 'كش');
      const th = threatened(bt, opp).slice(0, 2);
      if (th.length) gain.push('بيهدد ' + names(th).join(' و'));
      lines.push({ tone: 'good', text: `كان الأحسن ${best.ar}${gain.length ? ' (' + gain.join('، ') + ')' : ''}. الخط اللي المحرك شايفه: ${pvSan(ctx.fenBefore, ctx.pvBefore, 5)}.` });
    }
  } else if (!same && best && ctx.key === 'good') {
    lines.push({ tone: 'info', text: `خط المحرك: ${pvSan(ctx.fenBefore, ctx.pvBefore, 4)}.` });
  }

  const hits = threatened(after, opp).slice(0, 2);
  if (hits.length && !bad) lines.push({ tone: 'good', text: 'النقلة دي بتهدد ' + names(hits).join(' و') + '.' });
  if (after.inCheck()) lines.push({ tone: 'info', text: `كش على ${side(opp)}.` });
  lines.push({ tone: 'meta', text: `التقييم من Stockfish ١٦ بعمق ${ar(ctx.depth || 12)}.` });
  return lines;
}

/* شرح موضع واحد (من صورة أو FEN) بدون نقلة لعبت */
export function coachPosition(ctx) {
  const g = new Chess(ctx.fen);
  const turn = g.turn;
  const lines = [];
  lines.push({ tone: 'info', text: `الدور على ${side(turn)}. تقييم المحرك: ${evalPhrase(ctx.evalWhite)}.` });
  const best = sanOf(g, ctx.bestUci);
  if (best) {
    const bt = g.clone(); bt.makeMove(best.m);
    const bits = [];
    if (best.m.captured) bits.push(`ياخد ${pieceName(best.m.captured)}`);
    if (bt.inCheck()) bits.push(bt.isCheckmate() ? 'مات' : 'كش');
    const th = threatened(bt, turn ^ 1).slice(0, 2);
    if (th.length) bits.push('بيهدد ' + names(th).join(' و'));
    lines.push({ tone: 'good', text: `أحسن نقلة ${best.ar}${bits.length ? ' (' + bits.join('، ') + ')' : ''}. الخط: ${pvSan(ctx.fen, ctx.pv, 6)}.` });
  }
  const mine = threatened(g, turn).slice(0, 3);
  if (mine.length) lines.push({ tone: 'warn', text: `قطع ${side(turn)} المهدَّدة دلوقتي: ${names(mine).join('، ')}.` });
  const theirs = threatened(g, turn ^ 1).slice(0, 3);
  if (theirs.length) lines.push({ tone: 'good', text: `قطع ${side(turn ^ 1)} اللي تقدر تهاجمها: ${names(theirs).join('، ')}.` });
  if (g.inCheck()) lines.push({ tone: 'warn', text: `${side(turn)} في كش.` });
  lines.push({ tone: 'meta', text: `التقييم من Stockfish ١٦ بعمق ${ar(ctx.depth || 12)}.` });
  return lines;
}
