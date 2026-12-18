/* التحليل: لينك أو PGN → مراجعة المباراة على رقعة حيّة بمحرك Stockfish */
import { boardSettingsHTML, bindBoardSettings } from '../boardprefs.js';

const escA = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// رسالة الخطأ تطلع عربي مفهوم، مش نص إنجليزي من المتصفح
/* سبب الفشل بيفرق في النصيحة: «اتأكد من اللينك» غلط لما المتصفح هو اللي مانع الطلب */
function linkHint(err) {
  const raw = String((err && err.message) || err || '');
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(raw)) {
    return 'المتصفح منع الطلب من هنا، فاللينك نفسه ممكن يكون سليم. افتح المباراة على Lichess أو chess.com والصق نص الـ PGN تحت.';
  }
  if (/HTTP 404/i.test(raw)) return 'اللينك رجّع ٤٠٤، يعني المباراة مش موجودة على السيرفر. اتأكد من اللينك، أو الصق الـ PGN تحت.';
  if (/HTTP 401/i.test(raw)) return 'المباراة دي خاصة أو محتاجة تسجيل دخول. الصق الـ PGN تحت.';
  if (/HTTP 403/i.test(raw)) return 'السيرفر رفض الطلب. الصق الـ PGN تحت.';
  return `${friendlyErr(err)}. اتأكد إن اللينك صح وإن المباراة مش خاصة، أو الصق الـ PGN تحت.`;
}

function friendlyErr(err) {
  const raw = String((err && err.message) || err || '');
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(raw)) return 'المتصفح منع الوصول للينك';
  const code = raw.match(/HTTP (\d{3})/i);
  if (code) return 'اللينك رجّع كود ' + code[1];
  if (/timeout|abort/i.test(raw)) return 'اللينك خد وقت طويل وما ردّش';
  return escA(raw);
}
import { Board } from '../board.js';
import { Chess, WHITE, nameToSq, sqName, typeOf, fileOf, rankOf } from '../engine.js';
import { parsePgn } from '../analysis.js';
import { describeMove, arabicSan } from '../coach.js';
import { analyse, engineReady, toWhiteCp, stopEngine } from '../sf.js';
import { store } from '../store.js';
import { toast } from '../ui.js';
import { icon } from '../icons.js';
import { mountImageImport } from '../posedit.js';
import { openBlunderDrill, saveBlunderRows } from '../blunderdrill.js';
import { coachMove, coachPosition, pvSan, evalPhrase } from '../livecoach.js';
import { fetchChesscomGame } from '../chesscom.js';
import { CLS, winPct, lossWin, classifyLoss, summarizeGame, summaryHTML, judgePly, evalGame } from '../gamestats.js';

/* التقييم بيتكتب بأرقام عربية زي باقي الموقع، مش «+0.2» جنب «+٠٫٢» في نفس الصفحة */
function fmtEv(c) {
  if (Math.abs(c) >= 9995) return c > 0 ? '+#' : '-#';
  if (Math.abs(c) >= 9000) return (c > 0 ? '+#' : '-#') + AR(Math.max(1, Math.round((10000 - Math.abs(c)) / 10)));
  const e = c / 100;
  return (e > 0 ? '+' : '') + AR(e.toFixed(1)).replace('.', '٫');
}
const VAL = { 1: 100, 2: 320, 3: 330, 4: 500, 5: 900, 6: 0 };

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

function materialFor(game, color) {
  let sum = 0;
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) continue;
    const p = game.board[sq];
    if (!p) continue;
    if (((p >> 3) & 1) === color) sum += VAL[p & 7] || 0;
  }
  return sum;
}

/* «ذاكر ده»: سطر واحد لكل نوع غلط ظاهر في المباراة، وكل سطر بيوصل لدرس أو تدريب واحد */
function kingSquareOf(game, color) {
  for (let sq = 0; sq < 128; sq++) {
    if (sq & 0x88) continue;
    const p = game.board[sq];
    if (p && ((p >> 3) & 1) === color && (p & 7) === 6) return sqName(sq);
  }
  return null;
}

function studyCard(rows) {
  const bad = rows.filter((r) => r.key === 'blunder' || r.key === 'mistake');
  if (!bad.length) return '';
  const n = { opening: 0, king: 0, endgame: 0, middle: 0 };
  for (const r of bad) {
    const g = new Chess(r.fenBefore);
    const total = materialFor(g, WHITE) + materialFor(g, 1);
    const home = r.color === 'w' ? 'e1' : 'e8';
    if (r.number <= 10) n.opening++;
    else if (total <= 1600) n.endgame++;
    else if (kingSquareOf(g, r.color === 'w' ? WHITE : 1) === home) n.king++;
    else n.middle++;
  }
  const rowsOut = [
    { k: 'opening', href: '#/lesson/opening', title: 'مبادئ الافتتاحية', why: 'في أول عشر نقلات.' },
    { k: 'king', href: '#/lesson/castle', title: 'التبييت', why: 'وملكك كان لسه في نص الرقعة، والتبييت بيحميه.' },
    { k: 'middle', href: '#/puzzles', title: 'التمارين', why: 'في وسط المباراة، والتمارين بتدرّبك تشوف التهديد بدري.' },
    { k: 'endgame', href: '#/play', title: 'تدريب النهايات', why: 'بعد ما القطع خلصت، وتدريب النهايات بيفرق.' },
  ].filter((x) => n[x.k] > 0).sort((a, b) => n[b.k] - n[a.k]);
  if (!rowsOut.length) return '';
  const count = (c) => (c === 1 ? 'غلطة واحدة' : c === 2 ? 'غلطتين' : `${AR(c)} غلطات`);
  return `<div class="sh-card" style="margin-top:1rem">
    <b>ذاكر ده</b>
    <p class="sh-small sh-muted" style="margin:.2rem 0 .6rem">الغلطات اللي في المباراة دي بترجع لأسباب محدودة. كل سبب ليه درس واحد. ابدأ بالأكبر.</p>
    ${rowsOut.map((x) => `<div style="margin:.55rem 0">
      <a href="${x.href}" style="font-weight:800;text-decoration:underline;text-underline-offset:3px">ذاكر ده: ${x.title}</a>
      <p class="sh-small sh-muted" style="margin:.15rem 0 0;line-height:1.7">${count(n[x.k])} ${x.why}</p>
    </div>`).join('')}
  </div>`;
}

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

export function render(root, ctx) {
  const last = store.lastGame();
  const preset = ctx.params.get('p') || '';
  const presetLink = ctx.params.get('g') || '';

  root.innerHTML = `
    <h1>تحليل المباراة</h1>
    <p class="sh-muted">حلّل مباراة كاملة على رقعة حيّة، ومعاك مدرب بيشرح كل نقلة. تقييم بمحرك Stockfish جوه المتصفح، وتصنيف كل نقلة، وأفضل نقلة كانت إيه مع سهم على الرقعة. المباراة تيجي من لينك Lichess أو chess.com، أو PGN، أو صورة رقعة.</p>

    <div class="sh-card">
      <label class="sh-small sh-muted">لينك المباراة</label>
      <div class="sh-row" style="gap:.4rem;margin:.25rem 0 .7rem">
        <input class="sh-input" id="linkIn" style="flex:1" placeholder="لينك من Lichess أو chess.com" value="${presetLink ? 'https://lichess.org/' + presetLink : ''}">
        <button class="sh-btn sh-btn-primary" id="linkBtn">${icon('search')} حلّل اللينك</button>
      </div>
      <p class="sh-small sh-muted" style="margin:-.35rem 0 .7rem">اللينك بيعدّي على خدمة وسيطة عشان المتصفح يسمح بجلبه. لو مش عايز كده، الصق الـPGN على طول، والتحليل بيفضل على جهازك.</p>
      <details id="pgnBox" ${preset ? 'open' : ''}>
        <summary class="sh-small sh-muted" style="cursor:pointer">أو الصق PGN / حمّل ملف</summary>
        <textarea class="sh-textarea" id="pgn" placeholder='[Event "Game"]&#10;1. e4 e5 2. Nf3 Nc6 3. Bb5 ...'>${preset}</textarea>
        <div class="sh-row" style="margin-top:.5rem;gap:.4rem;flex-wrap:wrap">
          <button class="sh-btn sh-btn-primary" id="runBtn">${icon('search')} حلّل النص</button>
          <button class="sh-btn sh-btn-ghost" id="pasteBtn">الصق من الحافظة</button>
          <label class="sh-btn sh-btn-ghost" style="cursor:pointer">ملف PGN<input type="file" id="fileIn" accept=".pgn,.txt" style="display:none"></label>
          ${last && last.pgn ? '<button class="sh-btn sh-btn-ghost" id="lastBtn">حلّل آخر مباراة</button>' : ''}
        </div>
        ${last && last.pgn ? `<p class="sh-small sh-muted" style="margin:.5rem 0 0">آخر مباراة: ضد ${last.bot}، ${last.result}</p>` : ''}
      </details>
      <div class="sh-row" style="gap:.5rem;margin-top:.6rem;flex-wrap:wrap">
        <span class="sh-small sh-muted">قوة التحليل:</span>
        <select class="sh-input" id="depthSel" style="width:auto;padding:.3rem .5rem">
          <option value="10">سريع (عمق ١٠)</option>
          <option value="12" selected>متوازن (عمق ١٢)</option>
          <option value="14">دقيق (عمق ١٤)</option>
        </select>
        <span class="sh-small sh-muted" id="engState">المحرك: لسه</span>
      </div>
      <div class="sh-small sh-muted" id="linkNote" style="margin:.6rem 0 0" role="status"></div>
    </div>

    <div class="sh-card" id="imgCard" style="margin-top:1rem"></div>

    <div id="results"></div>`;

  const linkEl = root.querySelector('#linkIn');
  const pgnEl = root.querySelector('#pgn');
  const noteEl = root.querySelector('#linkNote');
  const engEl = root.querySelector('#engState');
  const depthSel = root.querySelector('#depthSel');
  const results = root.querySelector('#results');
  const state = { cancelled: false, rows: [], idx: 0, timer: null, pgn: '', board: null };

  const imp = mountImageImport(root.querySelector('#imgCard'), { onAnalyse: (fen) => analysePositionFen(fen) });

  engineReady()
    .then(() => { engEl.textContent = 'المحرك: جاهز (Stockfish 16)'; engEl.classList.remove('is-busy'); })
    .catch(() => { engEl.textContent = 'المحرك: مش راضي يشتغل هنا'; });

  root.querySelector('#runBtn').addEventListener('click', startFromText);
  root.querySelector('#linkBtn').addEventListener('click', startFromLink);
  linkEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') startFromLink(); });
  root.querySelector('#pasteBtn').addEventListener('click', async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (!t || !t.trim()) { toast('الحافظة فاضية', 'bad'); return; }
      pgnEl.value = t;
      toast('اتلصق. دوس «حلّل النص»');
    } catch (e) {
      toast('المتصفح مش سامح باللصق لوحده، الصق بإيدك في الخانة', 'bad');
    }
  });
  root.querySelector('#fileIn').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => { pgnEl.value = String(fr.result || ''); root.querySelector('#pgnBox').open = true; startFromText(); };
    fr.readAsText(f);
  });
  if (last && last.pgn) root.querySelector('#lastBtn').addEventListener('click', () => { pgnEl.value = last.pgn; startFromText(); });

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
      results.innerHTML = `<div class="sh-card" style="margin-top:1rem"><div class="sh-loading">بنجيب المباراة من Lichess…</div></div>`;
      try {
        const res = await fetch('https://lichess.org/game/export/' + link.id + '.pgn', { headers: { Accept: 'application/x-chess-pgn' } });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const pgn = await res.text();
        if (!pgn || pgn.length < 20) throw new Error('ملف فاضي');
        pgnEl.value = pgn;
        runAnalysis(pgn);
      } catch (err) {
        results.innerHTML = '';
        noteEl.innerHTML = `<div class="sh-alert is-error">
          <span class="sh-alert-icon" aria-hidden="true">!</span>
          <div class="sh-alert-body">
            <p class="sh-alert-title">مقدرتش أجيب المباراة من اللينك</p>
            <p class="sh-muted">${linkHint(err)}</p>
            <div class="sh-alert-actions">
              <button class="sh-btn sh-btn-sm" id="lkRetry" type="button">جرّب تاني</button>
            </div>
          </div>
        </div>`;
        const lkRetry = noteEl.querySelector('#lkRetry');
        if (lkRetry) lkRetry.addEventListener('click', () => resolveLink(link));
      }
      return;
    }
    if (link.kind === 'chesscom') {
      const url = link.url || ('https://www.chess.com/game/live/' + link.id);
      results.innerHTML = '';
      const logHtml = (att) => att.map((a) => `<li class="${a.ok ? 'ok' : 'bad'}">${a.ok ? '✓' : '✕'} ${a.route} (${a.kind === 'live' ? 'لايف' : 'يومي'}): ${a.ok ? 'اشتغل في ' + AR((a.ms / 1000).toFixed(1)).replace('.', '٫') + ' ثانية' : a.why}</li>`).join('');
      noteEl.innerHTML = '<div class="sh-loading">بنجيب المباراة من chess.com…</div><ul class="cc-log" id="ccLog"></ul>';
      try {
        const got = await fetchChesscomGame(link.id, (att) => { const ul = noteEl.querySelector('#ccLog'); if (ul) ul.innerHTML = logHtml(att); });
        noteEl.innerHTML = `<b>جبناها من chess.com عن طريق ${got.route}</b> (${AR(got.plies)} نصف نقلة).<ul class="cc-log">${logHtml(got.attempts)}</ul>`;
        pgnEl.value = got.pgn;
        runAnalysis(got.pgn);
      } catch (err) {
        const att = (err && err.attempts) || [];
        noteEl.innerHTML = '';
        results.innerHTML = `
          <div class="sh-card" style="margin-top:1rem">
            <div class="sh-between" style="margin-bottom:.4rem">
              <b>معرفناش نسحب المباراة من لينك chess.com</b><span class="sh-chip">خطوة زيادة</span>
            </div>
            <p class="sh-small" style="margin:.2rem 0 .4rem">chess.com بيمنع المواقع التانية من قراءة المباريات مباشرة، فجربنا الوسطاء العامة واحد واحد وده اللي حصل:</p>
            <ul class="cc-log">${logHtml(att)}</ul>
            <p class="sh-small" style="margin:.5rem 0 .4rem">الطريقة اللي بتشتغل دايمًا، ٣ لمسات:</p>
            <ol class="sh-small sh-muted" style="padding-inline-start:1.1rem;line-height:1.9;margin:0 0 .6rem">
              <li>افتح المباراة من الزرار اللي تحت.</li>
              <li>دوس <b>Share</b> ← <b>PGN</b> ← <b>Copy</b>.</li>
              <li>ارجع هنا، دوس «الصق من الحافظة»، وبعدين «حلّل النص».</li>
            </ol>
            <div class="sh-row" style="gap:.4rem;flex-wrap:wrap">
              <button class="sh-btn" id="ccRetry">جرّب تاني</button>
              <a class="sh-btn sh-btn-primary" href="${url}" target="_blank" rel="noopener">افتح المباراة على chess.com</a>
              <button class="sh-btn" id="openPgn">الصق PGN</button>
            </div>
          </div>`;
        const b = results.querySelector('#openPgn');
        if (b) b.addEventListener('click', () => {
          root.querySelector('#pgnBox').open = true;
          pgnEl.focus();
          pgnEl.scrollIntoView({ block: 'center' });
        });
        const rt = results.querySelector('#ccRetry');
        if (rt) rt.addEventListener('click', () => resolveLink(link));
      }
      return;
    }
    noteEl.textContent = 'اللينك ده مش من Lichess ولا chess.com. الصق الـ PGN من الموقع اللي لعبت عليه.';
  }

  async function runAnalysis(text) {
    const parsed = parsePgn(text);
    if (!parsed.moves.length) { toast('مفيش نقلات مفهومة في النص. تأكد من صيغة PGN.', 'bad'); return; }
    state.pgn = text;
    state.cancelled = false;
    const depth = Number(depthSel.value) || 12;
    const moves = parsed.moves;
    const total = moves.length;

    results.innerHTML = `
      <div class="sh-card" style="margin-top:1rem">
        <div class="sh-between"><b>المحرك بيحلّل المباراة…</b><span class="sh-small sh-muted" id="progText">٠٪</span></div>
        <div class="sh-bar" style="margin-top:.6rem"><span id="progBar" style="width:0%"></span></div>
        <p class="sh-small sh-muted" style="margin:.6rem 0 0" id="progLine">بنشغّل المحرك…</p>
      </div>`;

    try {
      await engineReady();
    } catch (e) {
      results.innerHTML = `<div class="sh-card" style="margin-top:1rem"><b>المحرك مش راضي يشتغل في المتصفح ده</b>
        <p class="sh-small sh-muted" style="margin:.4rem 0 0">جرّب تحديث الصفحة أو متصفح تاني (Chrome أو Safari جديد). التحليل محتاج WebAssembly.</p></div>`;
      return;
    }
    engEl.textContent = 'المحرك: بيحلّل…'; engEl.classList.add('is-busy');

    const ev = await evalGame(parsed, depth, {
      pgn: text,
      cancelled: () => state.cancelled,
      onProgress: (done, all) => {
        const pct = Math.round((done / all) * 100);
        const bar = document.getElementById('progBar');
        const txt = document.getElementById('progText');
        const line = document.getElementById('progLine');
        if (bar) bar.style.width = pct + '%';
        if (txt) txt.textContent = AR(pct) + '٪';
        if (line) line.textContent = 'بيحلّل الموضع ' + AR(done) + ' من ' + AR(all);
      },
    });
    if (!ev) return;
    const { evals, bests, pvs } = ev;
    if (state.cancelled) return;
    engEl.textContent = 'المحرك: جاهز (Stockfish 16)'; engEl.classList.remove('is-busy');
    build(parsed, evals, bests, depth, pvs);
  }

  function build(parsed, evals, bests, depth, pvs) {
    const moves = parsed.moves;
    const rows = moves.map((item, i) => {
      const g = new Chess(item.fenBefore);
      const mover = g.turn;
      const uci = sqName(item.move.from) + sqName(item.move.to) + ({ 5: 'q', 4: 'r', 3: 'b', 2: 'n' }[item.move.promo] || '');
      const bestUci = bests[i];
      const before = evals[i];
      const after = evals[i + 1];
      const loss = Math.max(0, Math.round(mover === WHITE ? before - after : after - before));
      const { lossW, key } = judgePly(item.fenBefore, item.move, bestUci, before, after);
      const cls = CLS[key];
      const bestMove = bestUci ? g.moveFromUci(bestUci) : null;
      const bestSan = bestMove ? g.moveToSan(bestMove) : null;
      return {
        i,
        number: g.fullmove,
        lossW,
        color: mover === WHITE ? 'w' : 'b',
        san: item.san,
        arSan: arabicSan(item.san, item.pieceType),
        uci,
        from: item.move.from,
        to: item.move.to,
        bestUci,
        bestSan,
        bestArSan: bestSan ? arabicSan(bestSan, typeOf(bestMove.piece)) : null,
        bestFrom: bestMove ? bestMove.from : null,
        bestTo: bestMove ? bestMove.to : null,
        eval: after,
        loss,
        key,
        cls,
        explain: describeMove(g, item.move),
        evalBefore: before,
        pvBefore: pvs[i] || [],
        replyUci: bests[i + 1] || null,
        fenBefore: item.fenBefore,
        mv: item.move,
        depth,
        fen: after2Fen(item, parsed),
      };
    });

    function after2Fen(item, p) { const gg = new Chess(item.fenBefore); gg.makeMove(item.move); return gg.fen(); }

    state.rows = rows;
    const sum = summarizeGame(rows);
    const accW = sum.w.acc;
    const accB = sum.b.acc;
    const bad = rows.filter((r) => r.key === 'blunder' || r.key === 'mistake');
    saveBlunderRows(bad);
    const counts = {
      brilliant: rows.filter((r) => r.key === 'brilliant').length,
      blunder: rows.filter((r) => r.key === 'blunder').length,
      mistake: rows.filter((r) => r.key === 'mistake').length,
      inaccuracy: rows.filter((r) => r.key === 'inaccuracy').length,
    };

    results.innerHTML = `
      <div class="sh-card" style="margin-top:1rem">
        <div class="sh-between" style="margin-bottom:.6rem">
          <b>مراجعة المباراة</b>
          <div class="sh-row" style="gap:.35rem">
            <span class="sh-chip">عمق ${AR(depth)}</span>
            <button class="sh-btn sh-btn-ghost sh-btn-sm" id="shareBtn">${icon('handshake')} لينك التحليل</button>
          </div>
        </div>
        <div class="an-vis">
          <div>
            <div id="liveBoard"></div>
          </div>
          <div class="an-vis-side">
            <div class="sh-row" style="gap:.35rem;margin-bottom:.4rem;flex-wrap:wrap">
              <span class="sh-chip" id="visNum"></span>
              <span class="sh-chip" id="visCls"></span>
              <span class="sh-chip" id="visEval"></span>
            </div>
            <div id="visMove" style="font-size:1.25rem;font-weight:800;margin-bottom:.25rem"></div>
            <div class="an-coach" id="visCoach" aria-live="polite"></div>
            <p class="sh-small" id="visExplain" hidden></p>
            <p class="sh-small" id="visBest" hidden></p>
            <div class="sh-row" style="gap:.35rem;flex-wrap:wrap">
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="firstBtn">⏮</button>
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="prevBtn">◀</button>
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="playBtn">▶ تشغيل</button>
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="nextBtn">▶</button>
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="flipBtn">اقلب</button>
            </div>
            <p class="sh-small sh-muted" style="margin:.5rem 0 0">السهم العنابي = النقلة اللي اتلعبت. السهم الأخضر = النقلة اللي كانت أحسن. (الأسهم في الاتجاهين على الموبايل كمان)</p>
          </div>
        </div>
      </div>

      <div class="sh-card" style="margin-top:1rem">
        ${summaryHTML(sum)}
      </div>

      ${studyCard(rows)}

      <div class="sh-card" style="margin-top:1rem">
        <b>تقييم المباراة نقلة بنقلة</b>
        <div class="sh-small sh-muted" style="margin-bottom:.4rem">فوق الخط = الأبيض أحسن، تحت = الأسود أحسن</div>
        ${evalGraph(rows)}
      </div>

      ${bad.length ? `<div class="sh-card" style="margin-top:1rem">
        <div class="sh-between" style="margin-bottom:.4rem;gap:.5rem;flex-wrap:wrap">
          <b>أخطائي في المباراة (${AR(bad.length)})</b>
          <button class="sh-btn sh-btn-primary sh-btn-sm" id="drillBad" type="button">${icon('target')} اتدرّب عليها</button>
        </div>
        <div id="badList">${bad.map((r) => `
          <div class="an-moment" data-jump="${r.i}" style="cursor:pointer">
            <div><span class="sh-chip cls-${r.cls.color}">${r.cls.icon}</span></div>
            <div>
              <b>${AR(r.number)}${r.color === 'w' ? '.' : '…'} ${r.arSan}</b>
              <span class="sh-small sh-muted">· ${r.cls.label}</span>
              <p class="sh-small" style="margin:.2rem 0 0;line-height:1.7">${r.explain}</p>
              ${r.bestArSan ? `<p class="sh-small" style="margin:.2rem 0 0;color:var(--brand-2)">الأفضل كان: ${r.bestArSan}</p>` : ''}
            </div>
          </div>`).join('')}</div>
      </div>` : ''}

      <div class="sh-card" style="margin-top:1rem">
        <b>النقلات</b>
        <div style="max-height:400px;overflow-y:auto;margin-top:.5rem">
          <table class="sh-move-table">
            <thead><tr><th>#</th><th>النقلة</th><th>التقييم</th><th>التصنيف</th><th>الأفضل كان</th></tr></thead>
            <tbody>
              ${rows.map((r) => `<tr data-row="${r.i}">
                <td>${r.color === 'w' ? AR(r.number) + '.' : ''}</td>
                <td>${r.arSan}</td>
                <td><span class="an-ev">${fmtEv(r.eval)}</span></td>
                <td class="cls-${r.cls.color}">${r.cls.icon} ${r.cls.label}</td>
                <td>${r.key === 'best' || r.key === 'excellent' || r.key === 'brilliant' ? 'مفيش' : (r.bestArSan || 'مفيش')}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    { const bpHost = document.createElement('div'); bpHost.style.marginTop = '.6rem'; bpHost.innerHTML = boardSettingsHTML(); results.querySelector('.sh-card').appendChild(bpHost); bindBoardSettings(bpHost); }

    const game = new Chess(rows[0] ? rows[0].fen : parsed.finalFen);
    const board = new Board(results.querySelector('#liveBoard'), {
      game,
      interactive: false,
      playerColor: 'none',
      showCoords: true,
    });
    state.board = board;

    const visNum = results.querySelector('#visNum');
    const visCls = results.querySelector('#visCls');
    const visEval = results.querySelector('#visEval');
    const visMove = results.querySelector('#visMove');
    const visExplain = results.querySelector('#visExplain');
    const visBest = results.querySelector('#visBest');

    const coachEl = results.querySelector('#visCoach');
    function renderCoach(r) {
      let lines;
      try {
        lines = coachMove({ fenBefore: r.fenBefore, move: r.mv, key: r.key, loss: r.loss, evalBefore: r.evalBefore, evalAfter: r.eval, bestUci: r.bestUci, pvBefore: r.pvBefore, replyUci: r.replyUci, depth: r.depth });
      } catch (e) { lines = [{ tone: 'info', text: r.explain }]; }
      coachEl.innerHTML = `<div class="co-h"><span class="co-dot"></span><b>المدرب</b><span class="sh-small sh-muted">بيشرح النقلة دي</span></div>` +
        lines.map((l) => `<p class="co-l co-${l.tone}">${l.text}</p>`).join('');
    }

    function show(i) {
      if (!rows.length) return;
      state.idx = Math.max(0, Math.min(rows.length - 1, i));
      const r = rows[state.idx];
      board.setPosition(r.fen);
      const arrows = [{ from: r.from, to: r.to, color: '#c9506a' }];
      if (r.bestFrom != null && r.bestUci !== r.uci) arrows.push({ from: r.bestFrom, to: r.bestTo, color: '#7fa650' });
      board.setArrows(arrows);
      visNum.textContent = `${AR(r.number)}${r.color === 'w' ? '.' : '…'} ${r.color === 'w' ? 'الأبيض' : 'الأسود'}`;
      visCls.textContent = `${r.cls.icon} ${r.cls.label}`;
      visCls.className = 'sh-chip cls-' + r.cls.color;
      visEval.textContent = fmtEv(r.eval);
      visMove.textContent = r.arSan;
      visExplain.textContent = r.explain;
      visBest.textContent = r.bestArSan && r.bestUci !== r.uci ? 'الأفضل كان: ' + r.bestArSan : '';
      renderCoach(r);
      results.querySelectorAll('tr[data-row]').forEach((tr) => tr.classList.toggle('an-on', Number(tr.dataset.row) === state.idx));
    }

    function stopPlay() {
      clearInterval(state.timer);
      state.timer = null;
      const b = results.querySelector('#playBtn');
      if (b) b.textContent = '▶ تشغيل';
    }

    const drillBad = results.querySelector('#drillBad');
    if (drillBad) drillBad.addEventListener('click', () => openBlunderDrill(bad, {}));
    results.querySelectorAll('tr[data-row]').forEach((tr) => tr.addEventListener('click', () => { stopPlay(); show(Number(tr.dataset.row)); }));
    results.querySelectorAll('[data-jump]').forEach((el) => el.addEventListener('click', () => {
      stopPlay();
      show(Number(el.dataset.jump));
      results.scrollIntoView({ block: 'start' });
    }));
    results.querySelector('#firstBtn').addEventListener('click', () => { stopPlay(); show(0); });
    results.querySelector('#prevBtn').addEventListener('click', () => { stopPlay(); show(state.idx - 1); });
    results.querySelector('#nextBtn').addEventListener('click', () => { stopPlay(); show(state.idx + 1); });
    results.querySelector('#flipBtn').addEventListener('click', () => { board.flip(); board.setArrows(board.arrows || []); });
    results.querySelector('#playBtn').addEventListener('click', (e) => {
      if (state.timer) { stopPlay(); return; }
      e.currentTarget.textContent = '⏸ وقف';
      state.timer = setInterval(() => {
        if (state.idx >= rows.length - 1) { stopPlay(); return; }
        show(state.idx + 1);
      }, 1200);
    });
    results.querySelector('#shareBtn').addEventListener('click', async () => {
      const url = location.origin + location.pathname + '#/analyze?p=' + encodeURIComponent(state.pgn.slice(0, 4000));
      let ok = false;
      try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { ok = false; }
      toast(ok ? 'لينك التحليل اتنسخ، أي حد يفتحه يشوف نفس الشرح' : 'مقدرتش أنسخ اللينك', ok ? 'good' : 'bad');
    });

    state.onKey = onKey;
    document.addEventListener('keydown', onKey);
    function onKey(e) {
      if (e.key === 'ArrowLeft') { stopPlay(); show(state.idx + 1); }
      else if (e.key === 'ArrowRight') { stopPlay(); show(state.idx - 1); }
    }
    show(0);
    results.scrollIntoView({ block: 'start' });
  }

  async function analysePositionFen(fen) {
    state.cancelled = false;
    const depth = Number(depthSel.value) || 12;
    results.innerHTML = `<div class="sh-card" style="margin-top:1rem"><b>المحرك بيحلّل الموضع…</b><div class="sh-bar" style="margin-top:.6rem"><span style="width:60%"></span></div></div>`;
    let res;
    try {
      await engineReady();
      engEl.textContent = 'المحرك: بيحلّل…'; engEl.classList.add('is-busy');
      res = await analyse(fen, { depth: Math.max(depth, 14) });
      engEl.textContent = 'المحرك: جاهز (Stockfish 16)'; engEl.classList.remove('is-busy');
    } catch (e) {
      results.innerHTML = `<div class="sh-card" style="margin-top:1rem"><b>المحرك مش راضي يشتغل في المتصفح ده</b><p class="sh-small sh-muted" style="margin:.4rem 0 0">جرّب تحديث الصفحة أو متصفح تاني.</p></div>`;
      return;
    }
    if (state.cancelled) return;
    const g0 = new Chess(fen);
    const evalWhite = toWhiteCp(res.score, g0.turn === WHITE);
    const seq = [{ fen, from: null, to: null, label: 'الموضع الحالي' }];
    const gg = new Chess(fen);
    (res.pv || []).slice(0, 8).forEach((u) => {
      const m = gg.moveFromUci(u);
      if (!m) return;
      const sn = arabicSan(gg.moveToSan(m), typeOf(m.piece));
      gg.makeMove(m);
      seq.push({ fen: gg.fen(), from: m.from, to: m.to, label: sn });
    });
    const best = res.best ? g0.moveFromUci(res.best) : null;
    const lines = coachPosition({ fen, evalWhite, bestUci: res.best, pv: res.pv, depth: res.depth || depth });
    results.innerHTML = `
      <div class="sh-card" style="margin-top:1rem">
        <div class="sh-between" style="margin-bottom:.6rem">
          <b>تحليل الموضع</b>
          <div class="sh-row" style="gap:.35rem"><span class="sh-chip">عمق ${AR(res.depth || depth)}</span><span class="sh-chip" id="pvEval">${fmtEv(evalWhite)}</span></div>
        </div>
        <div class="an-vis">
          <div><div id="liveBoard"></div></div>
          <div class="an-vis-side">
            <div class="an-coach" aria-live="polite">
              <div class="co-h"><span class="co-dot"></span><b>المدرب</b><span class="sh-small sh-muted">شرح الموضع</span></div>
              ${lines.map((l) => `<p class="co-l co-${l.tone}">${l.text}</p>`).join('')}
            </div>
            <div class="sh-small" id="pvLine" style="margin:.4rem 0"></div>
            <div class="sh-row" style="gap:.35rem;flex-wrap:wrap">
              <button class="sh-btn sh-btn-sm" id="pvPrev">◀ رجوع</button>
              <button class="sh-btn sh-btn-sm" id="pvNext">الخط الأفضل ▶</button>
              <button class="sh-btn sh-btn-sm" id="flipBtn">اقلب</button>
            </div>
          </div>
        </div>
      </div>`;
    { const bpHost = document.createElement('div'); bpHost.style.marginTop = '.6rem'; bpHost.innerHTML = boardSettingsHTML(); results.querySelector('.sh-card').appendChild(bpHost); bindBoardSettings(bpHost); }
    const board = new Board(results.querySelector('#liveBoard'), { game: new Chess(fen), interactive: false, playerColor: 'none', showCoords: true });
    state.board = board;
    let k = 0;
    const line = results.querySelector('#pvLine');
    const showStep = (i) => {
      k = Math.max(0, Math.min(seq.length - 1, i));
      board.setPosition(seq[k].fen);
      if (k === 0) board.setArrows(best ? [{ from: best.from, to: best.to, color: '#4F8A2E' }] : []);
      else board.setArrows([{ from: seq[k].from, to: seq[k].to, color: '#4F8A2E' }]);
      line.textContent = k === 0 ? 'السهم الأخضر هو أحسن نقلة. دوس «الخط الأفضل» عشان تشوف المحرك شايف إيه بعدها.' : `الخط الأفضل: النقلة ${AR(k)} من ${AR(seq.length - 1)}، ${seq[k].label}`;
    };
    results.querySelector('#pvPrev').addEventListener('click', () => showStep(k - 1));
    results.querySelector('#pvNext').addEventListener('click', () => showStep(k + 1));
    results.querySelector('#flipBtn').addEventListener('click', () => { board.flip(); showStep(k); });
    state.onKey = (e) => { if (e.key === 'ArrowLeft') showStep(k + 1); else if (e.key === 'ArrowRight') showStep(k - 1); };
    document.addEventListener('keydown', state.onKey);
    showStep(0);
    results.scrollIntoView({ block: 'start' });
  }

  function evalGraph(rows) {
    const n = rows.length;
    if (!n) return '';
    const w = 600, h = 120;
    const clamp = (v) => Math.max(-600, Math.min(600, v));
    const pts = rows.map((r, i) => {
      const x = ((i + 1) / n) * w;
      const y = h / 2 - (clamp(r.eval) / 600) * (h / 2 - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const area = `0,${h / 2} ${pts.join(' ')} ${w},${h / 2}`;
    return `<svg class="sh-eval-graph" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <polygon points="${area}" fill="rgba(129,182,76,.22)" />
      <polyline points="${pts.join(' ')}" fill="none" stroke="#4F8A2E" stroke-width="2" />
      <line x1="0" y1="${h / 2}" x2="${w}" y2="${h / 2}" stroke="rgba(120,130,120,.5)" stroke-dasharray="4 4" />
    </svg>`;
  }

  if (preset) setTimeout(() => runAnalysis(preset), 60);
  else if (presetLink) setTimeout(() => resolveLink({ kind: 'lichess', id: presetLink }), 60);

  return () => {
    state.cancelled = true;
    clearInterval(state.timer);
    if (state.onKey) document.removeEventListener('keydown', state.onKey);
    if (imp && imp.destroy) imp.destroy();
    stopEngine();
  };
}
