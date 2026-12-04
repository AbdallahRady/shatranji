/* محرك Stockfish جوه المتصفح: تحليل حقيقي من غير سيرفر ولا مفتاح */

let worker = null;
let booting = null;
let chain = Promise.resolve();
let current = null;
let seq = 0;

function baseUrl() {
  const href = location.href.split('#')[0].split('?')[0];
  return href.replace(/[^/]*$/, '');
}

function boot() {
  if (booting) return booting;
  booting = new Promise((resolve, reject) => {
    let w;
    try {
      w = new Worker(baseUrl() + 'assets/engine/stockfish-nnue-16-single.js');
    } catch (e) {
      reject(e);
      return;
    }
    let settled = false;
    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };
    const timer = setTimeout(() => fail(new Error('المحرك اتأخر في التحميل')), 25000);
    w.onerror = () => fail(new Error('المحرك مش راضي يشتغل في المتصفح ده'));
    w.onmessage = (ev) => {
      const line = typeof ev.data === 'string' ? ev.data : (ev.data && ev.data.data) || '';
      if (!line) return;
      if (line === 'uciok') {
        w.postMessage('setoption name Hash value 32');
        w.postMessage('setoption name Threads value 1');
        w.postMessage('ucinewgame');
        w.postMessage('isready');
        return;
      }
      if (line === 'readyok' && !settled) {
        settled = true;
        clearTimeout(timer);
        worker = w;
        resolve(true);
        return;
      }
      if (line.startsWith('info') && current) {
        if (/ (lowerbound|upperbound)/.test(line)) return;
        const cp = line.match(/score cp (-?\d+)/);
        const mate = line.match(/score mate (-?\d+)/);
        const d = line.match(/ depth (\d+)/);
        const pv = line.match(/ pv (.+)$/);
        const mp = line.match(/ multipv (\d+)/);
        if ((cp || mate) && mp && current.multi) {
          current.multi[Number(mp[1])] = { score: mate ? { mate: Number(mate[1]) } : { cp: Number(cp[1]) }, pv: pv ? pv[1].trim().split(/\s+/) : [], depth: d ? Number(d[1]) : 0 };
          if (Number(mp[1]) !== 1) return;
        }
        if (cp || mate) {
          current.score = mate ? { mate: Number(mate[1]) } : { cp: Number(cp[1]) };
          current.depth = d ? Number(d[1]) : current.depth;
          current.pv = pv ? pv[1].trim().split(/\s+/) : [];
        }
        return;
      }
      if (line.startsWith('bestmove') && current) {
        const mv = line.split(/\s+/)[1];
        const job = current;
        current = null;
        job.resolve({
          best: mv && mv !== '(none)' ? mv : null,
          score: job.score || { cp: 0 },
          pv: job.pv || [],
          depth: job.depth || 0,
          multi: job.multi ? Object.keys(job.multi).sort((a, b) => a - b).map((k) => job.multi[k]) : null,
        });
      }
    };
    w.postMessage('uci');
  });
  return booting;
}

export function engineReady() {
  return boot().catch((e) => { booting = null; throw e; });
}

function run(fen, depth, movetime, multi) {
  return new Promise((resolve, reject) => {
    if (!worker) { reject(new Error('المحرك مش جاهز')); return; }
    const id = ++seq;
    current = { id, resolve, score: null, depth: 0, pv: [], multi: multi ? {} : null };
    worker.postMessage('position fen ' + fen);
    worker.postMessage(movetime ? `go depth ${depth} movetime ${movetime}` : 'go depth ' + depth);
  });
}

/* تحليل موضع واحد. score بترجع من وجهة نظر اللي عليه الدور. */
export function analyse(fen, opts = {}) {
  const depth = opts.depth || 12;
  const p = chain.then(() => engineReady()).then(() => run(fen, depth));
  chain = p.catch(() => {});
  return p;
}

export function stopEngine() {
  try { if (worker) worker.terminate(); } catch (e) { /* تجاهل */ }
  worker = null;
  booting = null;
  current = null;
}

/* تحويل نتيجة المحرك لرقم سنتيبون من وجهة نظر الأبيض */
export function toWhiteCp(score, turnWhite) {
  if (!score) return 0;
  const sign = turnWhite ? 1 : -1;
  if (score.mate != null) {
    const v = score.mate > 0 ? 10000 - Math.abs(score.mate) * 10 : -10000 + Math.abs(score.mate) * 10;
    return v * sign;
  }
  return (score.cp || 0) * sign;
}


/* نقلة بوت بقوة محددة. المستويات الضعيفة بـ Skill Level، ومن ١٣٢٠ فوق بـ UCI_Elo.
   cfg: { skill?: 0..20, elo?: 1320..3190, depth, movetime }. بيرجّع الإعدادات للوضع الكامل بعد النقلة. */
export function botMove(fen, cfg) {
  const p = chain.then(() => engineReady()).then(async () => {
    const send = (o, v) => worker.postMessage(`setoption name ${o} value ${v}`);
    if (cfg.elo) { send('UCI_LimitStrength', 'true'); send('UCI_Elo', cfg.elo); send('Skill Level', 20); }
    else { send('UCI_LimitStrength', 'false'); send('Skill Level', cfg.skill == null ? 20 : cfg.skill); }
    if (cfg.multi) send('MultiPV', cfg.multi);
    try {
      return await run(fen, cfg.depth || 20, cfg.movetime || 0, !!cfg.multi);
    } finally {
      send('UCI_LimitStrength', 'false'); send('Skill Level', 20);
      if (cfg.multi) send('MultiPV', 1);
    }
  });
  chain = p.catch(() => {});
  return p;
}

const wp = (sc) => {
  const cp = sc.mate != null ? (sc.mate > 0 ? 10000 : -10000) : sc.cp;
  if (cp >= 9000) return 100;
  if (cp <= -9000) return 0;
  const c = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
};

/* بوت مبتدئ/متعلم: Stockfish بيدّي أحسن كذا نقلة بتقييمها، واحنا بنختار منهم بخطأ محسوب.
   tol: أكبر خسارة نسبة فوز (٪) مسموحة في الاختيار العادي. blunderP: احتمال إنه يختار نقلة أضعف، لحد blunderW.
   مفيش نقلة بتخسّر المباراة بالكامل إلا لو كل النقلات كده. */
export function botPick(fen, cfg, rnd = Math.random) {
  return botMove(fen, { multi: cfg.multi, depth: cfg.depth, skill: 20 }).then((r) => {
    const c = (r.multi || []).filter((x) => x && x.pv && x.pv[0]);
    if (!c.length) return { best: r.best, why: 'only' };
    const w0 = wp(c[0].score);
    const list = c.map((x, i) => ({ uci: x.pv[0], loss: w0 - wp(x.score), i }));
    const safe = list.filter((x) => wp(c[x.i].score) > 8 || x.i === 0);
    const pool = safe.length ? safe : list;
    let pick;
    const worse = pool.filter((x) => x.i > 0 && x.loss <= cfg.blunderW);
    if (worse.length && rnd() < cfg.blunderP) { pick = worse[Math.floor(rnd() * worse.length)]; pick.kind = 'slip'; }
    else {
      const ok = pool.filter((x) => x.loss <= cfg.tol);
      const wts = ok.map((x) => Math.exp(-x.loss / Math.max(1, cfg.tol / 2)));
      let t = rnd() * wts.reduce((a, b) => a + b, 0);
      pick = ok[0];
      for (let k = 0; k < ok.length; k++) { t -= wts[k]; if (t <= 0) { pick = ok[k]; break; } }
      pick.kind = pick.i === 0 ? 'best' : 'ok';
    }
    return { best: pick.uci, why: pick.kind, loss: pick.loss };
  });
}
