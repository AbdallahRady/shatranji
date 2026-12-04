/* التحليل: لينك مباراة أو PGN → شرح مصوّر لكل نقلة، وتمرير على الرقعة */
import { Chess, WHITE, typeOf, sqName } from '../engine.js';
import { searchBestMove } from '../engine.js';
import { parsePgn, quickEval } from '../analysis.js';
import { classify, describeMove, arabicSan } from '../coach.js';
import { store } from '../store.js';
import { toast, ring } from '../ui.js';
import { icon } from '../icons.js';
import { diagram } from '../art.js';

/* ---------------- قراءة اللينك ---------------- */

function detectLink(text) {
  const t = (text || '').trim();
  if (!t) return null;
  if (!/^https?:\/\//i.test(t) && /\s/.test(t)) return null;
  const lich = t.match(/lichess\.org\/(?:game\/)?([A-Za-z0-9]{8,12})/i);
  if (lich) return { kind: 'lichess', id: lich[1], url: t };
  const cc = t.match(/chess\.com\/(?:[a-z-]+\/)*(\d{6,})/i);
  if (cc) return { kind: 'chesscom', id: cc[1], url: t };
  if (/^https?:\/\//i.test(t)) return { kind: 'other', url: t };
  return null;
}

function lichessUrl(id) { return 'https://lichess.org/game/export/' + id + '.pgn'; }

async function fetchLichessPgn(id) {
  const res = await fetch(lichessUrl(id), { headers: { Accept: 'application/x-chess-pgn' } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const txt = await res.text();
  if (!txt || txt.length < 20) throw new Error('ملف فاضي');
  return txt;
}

/* ---------------- الصفحة ---------------- */

export function render(root, ctx) {
  const last = store.lastGame();
  const preset = ctx.params.get('p') || '';
  const presetLink = ctx.params.get('g') || '';

  root.innerHTML = `
    <h1>تحليل المباراة</h1>
    <p class="sh-muted">حط لينك المباراة (Lichess) أو الصق PGN من chess.com، والموقع هيشرحلك كل نقلة برسم للوضع وأفضل نقلة كانت إيه.</p>

    <div class="sh-card">
      <label class="sh-small sh-muted">لينك المباراة</label>
      <div class="sh-row" style="gap:.4rem;margin:.25rem 0 .7rem">
        <input class="sh-input" id="linkIn" style="flex:1" placeholder="https://lichess.org/xxxxxxxx" value="${presetLink ? 'https://lichess.org/' + presetLink : ''}">
        <button class="sh-btn sh-btn-primary" id="linkBtn">${icon('search')} حلّل اللينك</button>
      </div>
      <details id="pgnBox" ${preset ? 'open' : ''}>
        <summary class="sh-small sh-muted" style="cursor:pointer">أو الصق PGN</summary>
        <textarea class="sh-textarea" id="pgn" placeholder='[Event "Game"]&#10;1. e4 e5 2. Nf3 Nc6 3. Bb5 ...'>${preset}</textarea>
        <div class="sh-row" style="margin-top:.5rem">
          <button class="sh-btn sh-btn-primary" id="runBtn">${icon('search')} حلّل النص</button>
          <button class="sh-btn sh-btn-ghost" id="pasteBtn">الصق من الحافظة</button>
          ${last && last.pgn ? '<button class="sh-btn sh-btn-ghost" id="lastBtn">حلّل آخر مباراة</button>' : ''}
          <span class="sh-small sh-muted" id="status"></span>
        </div>
        ${last && last.pgn ? `<p class="sh-small sh-muted" style="margin:.5rem 0 0">آخر مباراة: ضد ${last.bot} — ${last.result}</p>` : ''}
      </details>
      <p class="sh-small sh-muted" id="linkNote" style="margin:.6rem 0 0"></p>
    </div>

    <div id="results"></div>`;

  const linkEl = root.querySelector('#linkIn');
  const pgnEl = root.querySelector('#pgn');
  const statusEl = root.querySelector('#status');
  const noteEl = root.querySelector('#linkNote');
  const results = root.querySelector('#results');
  const state = { cancelled: false, rows: [], idx: 0, timer: null, pgn: '' };

  if (last && last.pgn) {
    pgnEl.value = preset || last.pgn;
    root.querySelector('#lastBtn').addEventListener('click', () => { pgnEl.value = last.pgn; startFromText(); });
  }
  root.querySelector('#runBtn').addEventListener('click', startFromText);
  root.querySelector('#linkBtn').addEventListener('click', startFromLink);
  root.querySelector('#pasteBtn').addEventListener('click', async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (!t || !t.trim()) { toast('الحافظة فاضية', 'bad'); return; }
      pgnEl.value = t;
      toast('اتلصق. دوس «حلّل النص»');
    } catch (e) {
      toast('المتصفح مش سامح باللصق لوحده — الصق بإيدك في الخانة', 'bad');
    }
  });
  linkEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') startFromLink(); });

  function startFromText() {
    const txt = (pgnEl.value || '').trim();
    if (!txt) { toast('مفيش نص. الصق PGN أو حط لينك.', 'bad'); return; }
    const link = detectLink(txt);
    if (link && !/\d\.\s*[a-hKQRBNO]/.test(txt)) { resolveLink(link); return; }
    runAnalysis(txt);
  }

  function startFromLink() {
    const txt = (linkEl.value || '').trim();
    if (!txt) { toast('حط لينك المباراة الأول', 'bad'); return; }
    const link = detectLink(txt);
    if (!link) { noteEl.textContent = 'اللينك مش مفهوم. جرّب لينك مباراة من Lichess، أو الصق PGN.'; return; }
    resolveLink(link);
  }

  async function resolveLink(link) {
    noteEl.textContent = '';
    if (link.kind === 'lichess') {
      results.innerHTML = `<div class="sh-card" style="margin-top:1rem"><b>بنجيب المباراة من Lichess…</b></div>`;
      try {
        const pgn = await fetchLichessPgn(link.id);
        pgnEl.value = pgn;
        runAnalysis(pgn);
      } catch (err) {
        results.innerHTML = '';
        noteEl.innerHTML = `مقدرتش أجيب المباراة من اللينك (${String(err.message || err)}). اتأكد إن اللينك صح وإن المباراة مش خاصة، أو الصق الـ PGN.`;
      }
      return;
    }
    if (link.kind === 'chesscom') {
      const url = link.url || ('https://www.chess.com/game/live/' + link.id);
      results.innerHTML = `
        <div class="sh-card" style="margin-top:1rem">
          <div class="sh-between" style="margin-bottom:.4rem">
            <b>لينك chess.com</b><span class="sh-chip">خطوة واحدة زيادة</span>
          </div>
          <p class="sh-small" style="margin:.2rem 0 .5rem">chess.com مش بيسمح لأي موقع تاني يقرا مباراة من اللينك — ده حاجز عندهم مش مشكلة في الموقع، وجربناه في متصفح حقيقي واترفض. الخطوات دي بتاخد ٣ لمسات:</p>
          <ol class="sh-small sh-muted" style="padding-inline-start:1.1rem;line-height:1.9;margin:0 0 .6rem">
            <li>افتح المباراة من الزرار اللي تحت.</li>
            <li>دوس <b>Share</b> ← <b>PGN</b> ← <b>Copy</b>.</li>
            <li>ارجع هنا، دوس «الصق من الحافظة»، وبعدين «حلّل النص».</li>
          </ol>
          <div class="sh-row" style="gap:.4rem">
            <a class="sh-btn sh-btn-primary" href="${url}" target="_blank" rel="noopener">افتح المباراة على chess.com</a>
            <button class="sh-btn sh-btn-ghost" id="openPgn">${icon('book')} الصق PGN</button>
          </div>
        </div>`;
      const b = results.querySelector('#openPgn');
      if (b) b.addEventListener('click', () => {
        root.querySelector('#pgnBox').open = true;
        pgnEl.focus();
        pgnEl.scrollIntoView({ block: 'center' });
      });
      return;
    }
    noteEl.textContent = 'اللينك ده مش من Lichess ولا chess.com. الصق الـ PGN من الموقع اللي لعبت عليه.';
  }

  function runAnalysis(text) {
    const parsed = parsePgn(text);
    if (!parsed.moves.length) {
      toast('مفيش نقلات مفهومة في النص. تأكد من صيغة PGN.', 'bad');
      return;
    }
    state.pgn = text;
    state.cancelled = false;
    results.innerHTML = `
      <div class="sh-card" style="margin-top:1rem">
        <div class="sh-between"><b>بيتم التحليل…</b><span class="sh-small sh-muted" id="progText">٠٪</span></div>
        <div class="sh-bar" style="margin-top:.6rem"><span id="progBar" style="width:0%"></span></div>
        <p class="sh-small sh-muted" style="margin:.6rem 0 0">بنقيّم كل موضع بالمحرك. المباريات الطويلة بتاخد وقت أطول.</p>
      </div>`;
    statusEl.textContent = '';

    const moves = parsed.moves;
    const rows = [];
    let i = 0;

    function step() {
      if (state.cancelled) return;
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
        from: sqName(item.move.from),
        to: sqName(item.move.to),
        bestFrom: best.move ? sqName(best.move.from) : null,
        bestTo: best.move ? sqName(best.move.to) : null,
        explain: describeMove(game, item.move),
        fen: played.fen(),
      });
      i++;
      const pct = Math.round((i / moves.length) * 100);
      const bar = document.getElementById('progBar');
      const txt = document.getElementById('progText');
      if (bar) bar.style.width = pct + '%';
      if (txt) txt.textContent = ar(pct) + '٪';
      setTimeout(step, 0);
    }
    step();
  }

  function finish(rows, parsed) {
    state.rows = rows;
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
        <div class="sh-between" style="margin-bottom:.6rem">
          <b>شرح النقلات بالصور</b>
          <button class="sh-btn sh-btn-ghost sh-btn-sm" id="shareBtn">${icon('handshake')} لينك التحليل</button>
        </div>
        <div class="an-vis">
          <div id="visBoard"></div>
          <div class="an-vis-side">
            <div class="sh-row" style="gap:.35rem;margin-bottom:.5rem">
              <span class="sh-chip" id="visNum">—</span>
              <span class="sh-chip" id="visCls">—</span>
            </div>
            <div id="visMove" style="font-size:1.15rem;font-weight:800;margin-bottom:.3rem">—</div>
            <p class="sh-small" id="visExplain" style="margin:.1rem 0 .5rem;line-height:1.8">—</p>
            <p class="sh-small" id="visBest" style="margin:0 0 .6rem;color:var(--brand-2)"></p>
            <div class="sh-row" style="gap:.35rem;flex-wrap:wrap">
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="firstBtn">⏮ الأول</button>
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="prevBtn">◀ اللي قبله</button>
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="playBtn">▶ تشغيل</button>
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="nextBtn">اللي بعده ▶</button>
            </div>
            <p class="sh-small sh-muted" style="margin:.6rem 0 0">السهم = النقلة اللي اتلعبت. المربع المعلّم = مكانها. في «أهم اللحظات» تحت فيه رسم للنقلة الصح.</p>
          </div>
        </div>
      </div>

      <div class="sh-card" style="margin-top:1rem">
        <div class="sh-grid sh-grid-3">
          <div style="text-align:center">
            ${ring(accW, 92)}
            <div class="sh-small sh-muted">دقة الأبيض</div>
            <b>${ar(accW)}٪</b>
          </div>
          <div style="text-align:center">
            ${ring(accB, 92)}
            <div class="sh-small sh-muted">دقة الأسود</div>
            <b>${ar(accB)}٪</b>
          </div>
          <div>
            <div class="sh-small sh-muted">إحصائية المباراة (${ar(n)} نقلة)</div>
            <p class="sh-small" style="margin:.3rem 0 0">
              <span class="cls-blunder">${ar(counts.blunder)}</span> خطأ فادح ·
              <span class="cls-bad">${ar(counts.mistake)}</span> خطأ ·
              <span class="cls-warn">${ar(counts.inaccuracy)}</span> غير دقيق
            </p>
          </div>
        </div>
      </div>

      <div class="sh-card" style="margin-top:1rem">
        <b>تقييم المباراة نقلة بنقلة</b>
        <div class="sh-small sh-muted" style="margin-bottom:.4rem">فوق الخط = الأبيض أحسن، تحت = الأسود أحسن</div>
        ${evalGraph(rows)}
      </div>

      <div class="sh-card" style="margin-top:1rem">
        <b>أهم ٣ لحظات</b>
        ${worst.map((r) => `
          <div class="an-moment">
            <div>${diagram({ fen: r.fen, arrows: r.bestFrom ? [[r.bestFrom, r.bestTo]] : [], marks: [{ sq: r.to, t: 'ring' }], coords: false })}</div>
            <div>
              <span class="sh-chip danger">${r.arSan}</span>
              <span class="sh-small cls-${r.cls.color}">${r.cls.label}</span>
              <p class="sh-small" style="margin:.3rem 0 0;line-height:1.8">${r.explain}</p>
              ${r.bestArSan ? `<p class="sh-small" style="margin:.25rem 0 0;color:var(--brand-2)">الأفضل كان: ${r.bestArSan}</p>` : ''}
            </div>
          </div>`).join('')}
      </div>

      <div class="sh-card" style="margin-top:1rem">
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
      </div>`;

    const visBoard = results.querySelector('#visBoard');
    const visNum = results.querySelector('#visNum');
    const visCls = results.querySelector('#visCls');
    const visMove = results.querySelector('#visMove');
    const visExplain = results.querySelector('#visExplain');
    const visBest = results.querySelector('#visBest');

    function show(i) {
      if (!rows.length) return;
      state.idx = Math.max(0, Math.min(rows.length - 1, i));
      const r = rows[state.idx];
      visBoard.innerHTML = diagram({
        fen: r.fen,
        arrows: [[r.from, r.to]],
        marks: [{ sq: r.to, t: 'ring' }],
        coords: true,
      });
      visNum.textContent = `${ar(r.number)}${r.color === 'w' ? '.' : '…'} — ${r.color === 'w' ? 'الأبيض' : 'الأسود'}`;
      visCls.textContent = `${r.cls.icon} ${r.cls.label}`;
      visCls.className = 'sh-chip cls-' + r.cls.color;
      visMove.textContent = r.arSan;
      visExplain.textContent = r.explain;
      visBest.textContent = r.bestArSan && (r.cls.key === 'mistake' || r.cls.key === 'blunder' || r.cls.key === 'inaccuracy')
        ? 'الأفضل كان: ' + r.bestArSan : '';
      results.querySelectorAll('tr[data-row]').forEach((tr) => {
        tr.classList.toggle('an-on', Number(tr.dataset.row) === state.idx);
      });
    }

    function stopPlay() {
      clearInterval(state.timer);
      state.timer = null;
      const btn = results.querySelector('#playBtn');
      if (btn) btn.textContent = '▶ تشغيل';
    }

    results.querySelectorAll('tr[data-row]').forEach((tr) => {
      tr.addEventListener('click', () => { stopPlay(); show(Number(tr.dataset.row)); });
    });
    results.querySelector('#firstBtn').addEventListener('click', () => { stopPlay(); show(0); });
    results.querySelector('#prevBtn').addEventListener('click', () => { stopPlay(); show(state.idx - 1); });
    results.querySelector('#nextBtn').addEventListener('click', () => { stopPlay(); show(state.idx + 1); });
    results.querySelector('#playBtn').addEventListener('click', (e) => {
      if (state.timer) { stopPlay(); return; }
      e.currentTarget.textContent = '⏸ وقف';
      state.timer = setInterval(() => {
        if (state.idx >= rows.length - 1) { stopPlay(); return; }
        show(state.idx + 1);
      }, 1400);
    });
    const shareBtn = results.querySelector('#shareBtn');
    if (shareBtn) shareBtn.addEventListener('click', async () => {
      const url = location.origin + location.pathname + '#/analyze?p=' + encodeURIComponent(state.pgn.slice(0, 4000));
      let ok = false;
      try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { ok = false; }
      toast(ok ? 'لينك التحليل اتنسخ — أي حد يفتحه يشوف نفس الشرح' : 'مقدرتش أنسخ اللينك', ok ? 'good' : 'bad');
    });

    show(0);
    results.scrollIntoView({ block: 'start' });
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
      <polygon points="${area}" fill="rgba(233,160,60,.18)" />
      <polyline points="${pts.join(' ')}" fill="none" stroke="#e9a03c" stroke-width="2" />
      <line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke="rgba(255,255,255,.25)" stroke-dasharray="4 4" />
    </svg>`;
  }

  if (preset) setTimeout(() => runAnalysis(preset), 60);
  else if (presetLink) setTimeout(() => resolveLink({ kind: 'lichess', id: presetLink }), 60);

  return () => { state.cancelled = true; clearInterval(state.timer); };
}

function ar(n) {
  return String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
}
