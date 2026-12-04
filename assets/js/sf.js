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
        const cp = line.match(/score cp (-?\d+)/);
        const mate = line.match(/score mate (-?\d+)/);
        const d = line.match(/ depth (\d+)/);
        const pv = line.match(/ pv (.+)$/);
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

function run(fen, depth) {
  return new Promise((resolve, reject) => {
    if (!worker) { reject(new Error('المحرك مش جاهز')); return; }
    const id = ++seq;
    current = { id, resolve, score: null, depth: 0, pv: [] };
    worker.postMessage('position fen ' + fen);
    worker.postMessage('go depth ' + depth);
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
