/* التحليل: PGN أو آخر مباراة → تقييم كل نقلة + دقة + رسم بياني */
import { Board } from '../board.js';
import { Chess, WHITE, BLACK, searchBestMove, typeOf } from '../engine.js';
import { parsePgn, quickEval } from '../analysis.js';
import { classify, describeMove, arabicSan } from '../coach.js';
import { store } from '../store.js';
import { toast, ring } from '../ui.js';
import { icon } from '../icons.js';

export function render(root, ctx) {
  const last = store.lastGame();

  root.innerHTML = `
    <h1>تحليل المباراة</h1>
    <p class="sh-muted">الصق مباراة بصيغة PGN (من chess.com أو Lichess: اختار المباراة ← Share ← PGN) أو حلّل آخر مباراة لعبتها هنا.</p>

    <div class="sh-card">
      <textarea class="sh-textarea" id="pgn" placeholder='[Event "Game"]&#10;1. e4 e5 2. Nf3 Nc6 3. Bb5 ...'></textarea>
      <div class="sh-row" style="margin-top:.6rem">
        <button class="sh-btn sh-btn-primary" id="runBtn">${icon('search')} حلّل المباراة</button>
        ${last && last.pgn ? '<button class="sh-btn sh-btn-ghost" id="lastBtn">حلّل آخر مباراة</button>' : ''}
        <span class="sh-small sh-muted" id="status"></span>
      </div>
      ${last && last.pgn ? `<p class="sh-small sh-muted" style="margin:.5rem 0 0">آخر مباراة: ضد ${last.bot} — ${last.result}</p>` : ''}
    </div>

    <div id="results"></div>`;

  const pgnEl = root.querySelector('#pgn');
  const statusEl = root.querySelector('#status');
  const results = root.querySelector('#results');
  let cancelled = false;

  if (last && last.pgn) {
    pgnEl.value = last.pgn;
    root.querySelector('#lastBtn').addEventListener('click', () => { pgnEl.value = last.pgn; start(); });
  }
  root.querySelector('#runBtn').addEventListener('click', start);

  function start() {
    const parsed = parsePgn(pgnEl.value || '');
    if (!parsed.moves.length) {
      toast('مفيش نقلات مفهومة في النص. تأكد من صيغة PGN.', 'bad');
      return;
    }
    results.innerHTML = `
      <div class="sh-card">
        <div class="sh-between"><b>بيتم التحليل...</b><span class="sh-small sh-muted" id="progText">0%</span></div>
        <div class="sh-bar" style="margin-top:.6rem"><span id="progBar" style="width:0%"></span></div>
        <p class="sh-small sh-muted" style="margin:.6rem 0 0">بنقيّم كل موضع بالمحرك. المباريات الطويلة بتاخد وقت أطول.</p>
      </div>`;
    statusEl.textContent = '';

    const moves = parsed.moves;
    const rows = [];
    let i = 0;

    function step() {
      if (cancelled) return;
      if (i >= moves.length) { finish(rows, parsed); return; }
      const item = moves[i];
      const game = new Chess(item.fenBefore);
      const mover = game.turn;
      const best = searchBestMove(game, { depth: 2, timeMs: 900 });
      const bestWhite = Math.round(best.score * (mover === WHITE ? 1 : -1));
      const played = game.clone();
      played.makeMove(item.move);
      const afterEval = quickEval(played, 1);
      const beforeForMover = bestWhite * (mover === WHITE ? 1 : -1);
      const afterForMover = afterEval * (mover === WHITE ? 1 : -1);
      const loss = Math.max(0, beforeForMover - afterForMover);
      const bestSan = best.move ? game.moveToSan(best.move) : null;
      rows.push({
        number: Math.floor(i / 2) + 1,
        color: mover === WHITE ? 'w' : 'b',
        san: item.san,
        arSan: arabicSan(item.san, item.pieceType),
        eval: afterEval,
        loss,
        cls: classify(loss),
        bestSan,
        bestArSan: bestSan ? arabicSan(bestSan, typeOf(best.move.piece)) : null,
        explain: describeMove(game, item.move),
        fen: played.fen(),
      });
      i++;
      const pct = Math.round((i / moves.length) * 100);
      const bar = document.getElementById('progBar');
      const txt = document.getElementById('progText');
      if (bar) bar.style.width = pct + '%';
      if (txt) txt.textContent = pct + '%';
      setTimeout(step, 0);
    }
    step();
  }

  function finish(rows, parsed) {
    const n = rows.length;
    const wRows = rows.filter((r) => r.color === 'w');
    const bRows = rows.filter((r) => r.color === 'b');
    const acc = (list) => {
      if (!list.length) return 100;
      const loss = list.reduce((a, r) => a + r.loss, 0);
      return Math.max(0, Math.min(100, Math.round(100 - loss / (list.length * 2.2))));
    };
    const accW = acc(wRows);
    const accB = acc(bRows);
    const counts = {
      blunder: rows.filter((r) => r.cls.key === 'blunder').length,
      mistake: rows.filter((r) => r.cls.key === 'mistake').length,
      inaccuracy: rows.filter((r) => r.cls.key === 'inaccuracy').length,
    };
    const worst = rows.slice().sort((a, b) => b.loss - a.loss).slice(0, 3);

    results.innerHTML = `
      <div class="sh-card" style="margin-top:1rem">
        <div class="sh-grid sh-grid-3">
          <div style="text-align:center">
            ${ring(accW, 92)}
            <div class="sh-small sh-muted">دقة الأبيض</div>
            <b>${accW}%</b>
          </div>
          <div style="text-align:center">
            ${ring(accB, 92)}
            <div class="sh-small sh-muted">دقة الأسود</div>
            <b>${accB}%</b>
          </div>
          <div>
            <div class="sh-small sh-muted">إحصائية المباراة (${n} نقلة)</div>
            <p class="sh-small" style="margin:.3rem 0 0">
              <span class="cls-blunder">${counts.blunder}</span> خطأ فادح ·
              <span class="cls-bad">${counts.mistake}</span> خطأ ·
              <span class="cls-warn">${counts.inaccuracy}</span> غير دقيق
            </p>
          </div>
        </div>
      </div>

      <div class="sh-card" style="margin-top:1rem">
        <b>تقييم المباراة نقلة بنقلة</b>
        <div class="sh-small sh-muted" style="margin-bottom:.4rem">فوق الخط = الأبيض أحسن، تحت = الأسود أحسن</div>
        ${evalGraph(rows)}
      </div>

      <div class="sh-grid" style="grid-template-columns:minmax(0,1fr) 400px;align-items:start;margin-top:1rem">
        <div class="sh-card">
          <b>النقلات</b>
          <div style="max-height:420px;overflow-y:auto;margin-top:.5rem">
            <table class="sh-move-table">
              <thead><tr><th>#</th><th>النقلة</th><th>التقييم</th><th>التصنيف</th><th>الأفضل كان</th></tr></thead>
              <tbody>
                ${rows.map((r, idx) => `
                  <tr data-row="${idx}">
                    <td>${r.color === 'w' ? r.number + '.' : ''}</td>
                    <td>${r.arSan}</td>
                    <td>${(r.eval / 100).toFixed(1)}</td>
                    <td class="cls-${r.cls.color}">${r.cls.icon} ${r.cls.label}</td>
                    <td>${r.cls.key === 'best' || r.cls.key === 'good' ? '—' : (r.bestArSan || '—')}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <div class="sh-card" style="padding:.8rem">
            <div id="analysisBoard"></div>
            <div id="moveInfo" class="sh-small" style="margin-top:.6rem;color:var(--muted)">اضغط على أي نقلة تشوف الوضع بتاعها.</div>
          </div>
          <div class="sh-card" style="margin-top:.8rem">
            <b class="sh-small">أهم 3 لحظات</b>
            ${worst.map((r) => `
              <div style="margin-top:.5rem">
                <span class="sh-chip danger">${r.arSan}</span>
                <p class="sh-small" style="margin:.3rem 0 0">${r.explain}</p>
                ${r.bestArSan ? `<p class="sh-small" style="margin:.2rem 0 0;color:var(--brand-2)">الأفضل كان: ${r.bestArSan}</p>` : ''}
              </div>`).join('')}
          </div>
        </div>
      </div>`;

    const game = new Chess(parsed.moves[0].fenBefore);
    const board = new Board(document.getElementById('analysisBoard'), {
      game, interactive: false, playerColor: 'none', showCoords: false,
    });
    const info = document.getElementById('moveInfo');
    results.querySelectorAll('tr[data-row]').forEach((tr) => {
      tr.addEventListener('click', () => {
        const r = rows[Number(tr.dataset.row)];
        board.setPosition(r.fen);
        info.innerHTML = `<b>${r.number}${r.color === 'w' ? '.' : '...'} ${r.arSan}</b> — <span class="cls-${r.cls.color}">${r.cls.label}</span><br>${r.explain}`;
      });
    });
  }

  function evalGraph(rows) {
    const n = rows.length;
    if (!n) return '';
    const w = 600, h = 110;
    const clamp = (v) => Math.max(-500, Math.min(500, v));
    const pts = rows.map((r, i) => {
      const x = (i / Math.max(1, n - 1)) * w;
      const y = h / 2 - (clamp(r.eval) / 500) * (h / 2 - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const area = `0,${h / 2} ${pts.join(' ')} ${w},${h / 2}`;
    return `<svg class="sh-eval-graph" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <polygon points="${area}" fill="rgba(127,166,80,.22)" />
      <polyline points="${pts.join(' ')}" fill="none" stroke="#7fa650" stroke-width="2" />
      <line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke="rgba(255,255,255,.25)" stroke-dasharray="4 4" />
    </svg>`;
  }

  return () => { cancelled = true; };
}
