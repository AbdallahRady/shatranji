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

/* ===== API العام بتاع chess.com: لاعب ← أرشيف الشهور ← مباريات (PGN) ===== */
const API_ROUTES = [
  { id: 'jina', name: 'Jina Reader', url: (u) => 'https://r.jina.ai/' + u, ms: 25000 },
  { id: 'allorigins', name: 'AllOrigins', url: (u) => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u), ms: 20000 },
  { id: 'codetabs', name: 'CodeTabs', url: (u) => 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u), ms: 20000 },
];
let preferred = null;

function parseApiJson(text) {
  const a = text.indexOf('{');
  const z = text.lastIndexOf('}');
  if (a < 0 || z < a) throw new Error('الرد مش JSON');
  return JSON.parse(text.slice(a, z + 1));
}

/* بيجرّب الطرق بالترتيب (اللي نجحت آخر مرة الأول). بيرجّع { data, route } أو يرمي خطأ فيه kind: notfound | rate | down و attempts */
export async function chesscomApi(path, onAttempt) {
  const target = 'https://api.chess.com/pub/' + path;
  const order = API_ROUTES.slice().sort((x, y) => (x.id === preferred ? -1 : 0) - (y.id === preferred ? -1 : 0));
  const attempts = [];
  for (const r of order) {
    const t0 = Date.now();
    try {
      const res = await timeoutFetch(r.url(target), r.ms);
      const txt = await res.text();
      if (res.status === 404 || (/"code"\s*:\s*0/.test(txt.slice(0, 200)) && /not found|does not exist/i.test(txt.slice(0, 400)))) {
        const e = new Error('مش موجود'); e.kind = 'notfound'; e.attempts = attempts; throw e;
      }
      if (res.status === 429) throw new Error('chess.com بيقول كتير (HTTP 429)');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = parseApiJson(txt);
      attempts.push({ route: r.name, ok: true, ms: Date.now() - t0 });
      if (onAttempt) onAttempt(attempts.slice());
      preferred = r.id;
      return { data, route: r.name, attempts };
    } catch (e) {
      if (e.kind === 'notfound') throw e;
      const why = e && e.name === 'AbortError' ? 'اتأخر' : (e && e.message === 'Failed to fetch' ? 'رفض أو مش شغال' : String((e && e.message) || e));
      attempts.push({ route: r.name, ok: false, why, ms: Date.now() - t0 });
      if (onAttempt) onAttempt(attempts.slice());
    }
  }
  const err = new Error('كل الطرق فشلت');
  err.kind = attempts.some((a) => /429/.test(a.why || '')) ? 'rate' : 'down';
  err.attempts = attempts;
  throw err;
}

export async function fetchArchives(user, onAttempt) {
  const r = await chesscomApi(`player/${encodeURIComponent(user.toLowerCase())}/games/archives`, onAttempt);
  const list = (r.data.archives || []).map((u) => u.replace(/^.*\/games\//, '')).filter((x) => /^\d{4}\/\d{2}$/.test(x));
  return list.sort().reverse();
}

export async function fetchMonthGames(user, ym, onAttempt) {
  const r = await chesscomApi(`player/${encodeURIComponent(user.toLowerCase())}/games/${ym}`, onAttempt);
  return (r.data.games || []).filter((g) => g.pgn && (g.rules || 'chess') === 'chess').map((g) => normalizeGame(user, g)).sort((a, b) => b.end - a.end);
}

function normalizeGame(user, g) {
  const me = user.toLowerCase();
  const white = (g.white && g.white.username) || '';
  const black = (g.black && g.black.username) || '';
  const color = white.toLowerCase() === me ? 'w' : 'b';
  const mine = color === 'w' ? g.white : g.black;
  const opp = color === 'w' ? g.black : g.white;
  const res = (mine && mine.result) || '';
  const outcome = res === 'win' ? 'win' : ['agreed', 'repetition', 'stalemate', 'insufficient', 'timevsinsufficient', '50move'].includes(res) ? 'draw' : 'lose';
  const eco = (g.pgn.match(/\[ECOUrl "([^"]+)"\]/) || [])[1] || '';
  const opening = eco ? decodeURIComponent(eco.replace(/^.*\/openings\//, '')).replace(/-/g, ' ').replace(/\s*\d+\.{1,3}.*$/, '').trim() : '';
  const tcRaw = g.time_control || '';
  return { id: (g.url || '').replace(/^.*\//, ''), url: g.url, pgn: g.pgn, end: g.end_time || 0, color, outcome, oppName: (opp && opp.username) || '؟', oppRating: opp && opp.rating, myRating: mine && mine.rating, tc: tcRaw, cls: g.time_class || '', opening, eco: (g.pgn.match(/\[ECO "([^"]+)"\]/) || [])[1] || '' };
}

export function tcLabel(tc, cls) {
  const n = (x) => String(x).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  if (!tc) return '؟';
  if (tc.includes('/')) return 'بالمراسلة (' + n(Math.round(Number(tc.split('/')[1]) / 86400)) + ' يوم للنقلة)';
  const [b, inc] = tc.split('+');
  const m = Number(b) / 60;
  const base = m >= 1 ? n(Number.isInteger(m) ? m : m.toFixed(1)) + ' د' : n(b) + ' ث';
  return base + (inc ? ' + ' + n(inc) + ' ث' : '');
}
