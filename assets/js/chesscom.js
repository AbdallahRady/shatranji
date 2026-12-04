/* سحب مباراة من لينك chess.com من متصفح عادي (موقع ثابت من غير سيرفر).
   chess.com بيرجّع النقلات مشفّرة (moveList) من endpoint بتاعه، والمتصفح مش بيسمح لموقعنا يقراه مباشرة (CORS)،
   فبنجرّب وسطاء CORS عامة بالترتيب ونسجّل كل محاولة عشان المستخدم يشوف إيه اللي حصل بالظبط. */
import { Chess } from './engine.js';

const ALPHA = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?{~}(^)[_]@#$,./&-*++=';

/* فك ترميز moveList بتاع chess.com إلى نقلات UCI */
export function decodeMoveList(ml) {
  const out = [];
  for (let i = 0; i + 1 < ml.length; i += 2) {
    const f = ALPHA.indexOf(ml[i]);
    let t = ALPHA.indexOf(ml[i + 1]);
    if (f < 0 || t < 0) throw new Error('ترميز نقلات مش مفهوم');
    let promo = '';
    if (t > 63) {
      promo = 'qnrbkp'[Math.floor((t - 64) / 3)];
      t = f + (f < 16 ? -8 : 8) + ((t - 64) % 3) - 1;
    }
    const sq = (n) => 'abcdefgh'[n % 8] + (Math.floor(n / 8) + 1);
    out.push(sq(f) + sq(t) + promo);
  }
  return out;
}

export function movesToPgn(ucis, headers) {
  const g = new Chess();
  const parts = [];
  for (const u of ucis) {
    const m = g.moveFromUci(u);
    if (!m) throw new Error('نقلة مش قانونية في الترميز: ' + u);
    const s = g.moveToSan(m);
    if (g.turn === 0) parts.push(`${g.fullmove}.`);
    parts.push(s);
    g.makeMove(m);
  }
  const h = [];
  for (const k of ['Event', 'Site', 'Date', 'White', 'Black', 'Result', 'WhiteElo', 'BlackElo', 'TimeControl', 'Termination']) {
    if (headers && headers[k] != null) h.push(`[${k} "${String(headers[k]).replace(/"/g, "'")}"]`);
  }
  return h.join('\n') + (h.length ? '\n\n' : '') + parts.join(' ') + ' ' + ((headers && headers.Result) || '*');
}

function timeoutFetch(url, ms) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  return fetch(url, { signal: c.signal }).finally(() => clearTimeout(t));
}

/* الوسطاء بالترتيب. كل واحد بيرجّع نص فيه JSON بتاع chess.com */
export const ROUTES = [
  { id: 'allorigins', name: 'AllOrigins', url: (u) => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u) },
  { id: 'jina', name: 'Jina Reader', url: (u) => 'https://r.jina.ai/' + u },
  { id: 'codetabs', name: 'CodeTabs', url: (u) => 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u) },
];

function extractJson(text) {
  const i = text.indexOf('{"game"');
  if (i < 0) throw new Error('الرد مش فيه بيانات مباراة');
  let depth = 0, inStr = false, esc = false;
  for (let k = i; k < text.length; k++) {
    const ch = text[k];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) return JSON.parse(text.slice(i, k + 1)); }
  }
  throw new Error('الرد مقطوع');
}

/* بيجرّب الوسطاء ويرجّع { pgn, route, attempts } أو يرمي خطأ فيه attempts.
   onAttempt(log) بتتنادى بعد كل محاولة عشان الواجهة تعرض اللي حصل. */
export async function fetchChesscomGame(id, onAttempt) {
  const attempts = [];
  const kinds = ['live', 'daily'];
  for (const route of ROUTES) {
    for (const kind of kinds) {
      const target = `https://www.chess.com/callback/${kind}/game/${id}`;
      const started = Date.now();
      try {
        const res = await timeoutFetch(route.url(target), 14000);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = extractJson(await res.text());
        const g = data.game;
        if (!g || !g.moveList) throw new Error('المباراة مفيهاش نقلات');
        const ucis = decodeMoveList(g.moveList);
        const hd = Object.assign({}, g.pgnHeaders || {});
        if (g.colorOfWinner) hd.Result = g.colorOfWinner === 'white' ? '1-0' : '0-1';
        else if (g.isFinished) hd.Result = '1/2-1/2';
        else hd.Result = '*';
        const pgn = movesToPgn(ucis, hd);
        attempts.push({ route: route.name, kind, ok: true, ms: Date.now() - started });
        if (onAttempt) onAttempt(attempts.slice());
        return { pgn, route: route.name, attempts, plies: ucis.length };
      } catch (e) {
        const why = e && e.name === 'AbortError' ? 'اتأخر أكتر من ١٤ ثانية' : (e && e.message === 'Failed to fetch' ? 'الوسيط رفض أو مش شغال' : String((e && e.message) || e));
        attempts.push({ route: route.name, kind, ok: false, why, ms: Date.now() - started });
        if (onAttempt) onAttempt(attempts.slice());
        // لو الوسيط شغال بس المباراة مش من النوع ده (live/daily)، نجرّب النوع التاني، غير كده نروح للوسيط اللي بعده
        if (!/المباراة|بيانات مباراة|HTTP 404/.test(why)) break;
      }
    }
  }
  const err = new Error('كل الطرق فشلت');
  err.attempts = attempts;
  throw err;
}
