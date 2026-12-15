/* ماتشاتي: كل ماتشات اللاعب من chess.com (من الـ API العام)، تحليل بالدور، وملخص من التحليل الفعلي بس */
import { fetchArchives, fetchMonthGames, tcLabel } from '../chesscom.js';
import { parsePgn } from '../analysis.js';
import { analyse, engineReady } from '../sf.js';
import { evalGame, lightRows, summarizeGame } from '../gamestats.js';

const ARN = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const LS_USER = 'shatranji.cc.user';
const LS_RES = 'shatranji.cc.results';
const LS_MS = 'shatranji.cc.msper';
const DEPTH = 12;
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const OUT = { win: 'فوز', lose: 'خسارة', draw: 'تعادل' };
const ymLabel = (ym) => { const [y, m] = ym.split('/'); return `${MONTHS[Number(m) - 1]} ${ARN(y)}`; };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dateOf = (end) => { const d = new Date(end * 1000); return `${ARN(d.getDate())}/${ARN(d.getMonth() + 1)}`; };

function loadRes(user) { try { return (JSON.parse(localStorage.getItem(LS_RES) || '{}')[user]) || {}; } catch (e) { return {}; } }
function saveRes(user, res) {
  try { const all = JSON.parse(localStorage.getItem(LS_RES) || '{}'); all[user] = res; localStorage.setItem(LS_RES, JSON.stringify(all)); return true; } catch (e) { return false; }
}
function fmtDur(sec) {
  if (sec < 60) return 'أقل من دقيقة';
  const m = Math.round(sec / 60);
  if (m < 60) return m === 1 ? 'حوالي دقيقة' : m === 2 ? 'حوالي دقيقتين' : `حوالي ${ARN(m)} دقيقة`;
  const h = Math.floor(m / 60), r = m % 60;
  return `حوالي ${ARN(h)} ساعة${r ? ' و' + ARN(r) + ' دقيقة' : ''}`;
}

export function render(root, ctx) {
  const st = {
    user: localStorage.getItem(LS_USER) || '',
    months: [], loaded: {}, games: [], res: {}, sel: new Set(),
    running: false, stop: false, pauseAfter: false, msPer: Number(localStorage.getItem(LS_MS)) || 0,
    cur: null, err: null, loading: false,
  };
  let alive = true;

  root.innerHTML = `
    <h1>ماتشاتي من chess.com</h1>
    <p class="sh-muted">اكتب اسم المستخدم على chess.com (حسابك أو أي حساب). بنسحب الماتشات من الـ API العام، وتحلل اللي تختاره بـ Stockfish جوه المتصفح، ويطلعلك ملخص من التحليل الفعلي بس: الدقة، الأخطاء الكبيرة، الافتتاحيات وأسوأ الماتشات.</p>
    <div class="sh-card">
      <label class="sh-small sh-muted">اسم المستخدم على chess.com</label>
      <div class="sh-row" style="gap:.4rem;margin:.25rem 0 .2rem">
        <input class="sh-input" id="ccUser" style="flex:1" dir="ltr" autocapitalize="off" autocomplete="off" placeholder="مثلًا: a79708" value="${esc(st.user)}">
        <button class="sh-btn sh-btn-primary" id="ccGo">هات ماتشاتي</button>
      </div>
      <div id="ccStatus" class="sh-small sh-muted"></div>
    </div>
    <div id="ccBody"></div>`;
  const $ = (s) => root.querySelector(s);
  const statusEl = $('#ccStatus');
  const body = $('#ccBody');

  function setStatus(html) { statusEl.innerHTML = html; }

  function errBox(e) {
    const att = (e.attempts || []).map((a) => `${a.route}: ${a.ok ? 'تمام' : a.why}`).join(' · ');
    let msg;
    if (e.kind === 'notfound') msg = 'اليوزر ده مش موجود على chess.com. اتأكد من الإملاء.';
    else if (e.kind === 'rate') msg = 'chess.com طلب نهدّى شوية (كتير طلبات). جرّب تاني بعد دقيقة.';
    else msg = 'مقدرناش نوصل لـ chess.com دلوقتي. المتصفح مش بيسمح بالوصول المباشر، فبنستخدم وسطاء عامين، وكلهم فشلوا. ممكن يكون وسيط واقع أو النت ضعيف.';
    return `<div class="gm-err sh-alert is-error">
      <span class="sh-alert-icon" aria-hidden="true">!</span>
      <div class="sh-alert-body">
        <p class="sh-alert-title">${msg}</p>
        ${att ? `<p class="sh-small sh-muted">اللي حصل: ${esc(att)}</p>` : ''}
        <div class="sh-alert-actions"><button class="sh-btn sh-btn-primary sh-btn-sm" id="ccRetry">جرّب تاني</button></div>
      </div>
    </div>`;
  }

  async function loadUser() {
    const u = $('#ccUser').value.trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9_-]{2,40}$/.test(u)) { setStatus('<span class="cls-bad">اسم المستخدم مش مظبوط.</span>'); return; }
    st.user = u.toLowerCase();
    localStorage.setItem(LS_USER, st.user);
    st.months = []; st.loaded = {}; st.games = []; st.sel = new Set(); st.err = null; st.res = loadRes(st.user);
    st.loading = true; body.innerHTML = '';
    setStatus('بنسأل chess.com عن الشهور…');
    try {
      st.months = await fetchArchives(st.user, (a) => setStatus('بنسأل chess.com… ' + esc(a[a.length - 1].route) + (a[a.length - 1].ok ? '' : ' (فشل، بنجرب غيره)')));
      if (!alive) return;
      if (!st.months.length) { st.loading = false; setStatus(''); body.innerHTML = '<div class="gm-err"><b>اليوزر موجود بس مفيش ماتشات عادية في الأرشيف.</b></div>'; return; }
      await loadMonth(st.months[0]);
      if (st.months[1] && st.games.length < 15) await loadMonth(st.months[1]);
      if (!alive) return;
      defaultSelect();
      st.loading = false;
      setStatus(`تم. ${ARN(st.games.length)} ماتش من ${ARN(Object.keys(st.loaded).length)} شهر. الأرشيف كله ${ARN(st.months.length)} شهر، وبنحمّل الأحدث بس.`);
      draw();
      measureSpeed();
    } catch (e) {
      st.loading = false; st.err = e; setStatus(''); body.innerHTML = errBox(e);
    }
  }

  async function loadMonth(ym) {
    setStatus('بنحمّل ماتشات ' + ymLabel(ym) + '…');
    const games = await fetchMonthGames(st.user, ym, (a) => setStatus('بنحمّل ' + ymLabel(ym) + '… ' + esc(a[a.length - 1].route) + (a[a.length - 1].ok ? '' : ' (فشل، بنجرب غيره)')));
    for (const g of games) { try { g.plies = parsePgn(g.pgn).moves.length; } catch (e) { g.plies = 0; } g.ym = ym; }
    st.loaded[ym] = games;
    st.games = Object.keys(st.loaded).sort().reverse().flatMap((k) => st.loaded[k]);
  }

  function defaultSelect() {
    st.sel = new Set(st.games.filter((g) => g.plies >= 4 && !st.res[g.id]).slice(0, 10).map((g) => g.id));
  }

  /* قياس سرعة الجهاز: ٣ مواضع بعمق ١٢ */
  async function measureSpeed() {
    if (st.msPer || st.measuring) return;
    st.measuring = true;
    try {
      await engineReady();
      const fens = ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 3 3', 'r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 0 9'];
      const t0 = performance.now();
      for (const f of fens) await analyse(f, { depth: DEPTH });
      st.msPer = Math.round((performance.now() - t0) / fens.length);
      localStorage.setItem(LS_MS, String(st.msPer));
    } catch (e) { /* المحرك مش شغال */ }
    st.measuring = false;
    if (alive && !st.running) updateEstimate();
  }

  function estimate() {
    const todo = st.games.filter((g) => st.sel.has(g.id) && !st.res[g.id]);
    const pos = todo.reduce((a, g) => a + g.plies + 1, 0);
    return { n: todo.length, pos, sec: st.msPer ? (pos * st.msPer) / 1000 : 0 };
  }

  function updateEstimate() {
    const el = $('#ccEst'); if (!el) return;
    const e = estimate();
    if (!e.n) { el.textContent = 'مفيش ماتشات جديدة مختارة للتحليل.'; return; }
    el.textContent = st.msPer
      ? `${ARN(e.n)} ماتش (${ARN(e.pos)} موضع). الوقت المتوقع ${fmtDur(e.sec)} على جهازك (قيس ${ARN(st.msPer)} مللي ثانية للموضع). الأرقام اللي اتحللت قبل كده بتتخطى.`
      : `${ARN(e.n)} ماتش (${ARN(e.pos)} موضع). بنحسب الوقت المتوقع…`;
  }

  function resultTag(g) { return `<span class="gm-out gm-${g.outcome}">${OUT[g.outcome]}</span>`; }

  function rowHTML(g) {
    const r = st.res[g.id];
    const acc = r ? `<span class="gm-acc" title="دقة صاحب الحساب في الماتش">${ARN(r.acc[g.color])}٪</span>` : '';
    const cur = st.cur === g.id ? '<span class="sh-chip">بيتحلل…</span>' : '';
    return `<div class="gm-row">
      <label class="gm-sel"><input type="checkbox" data-sel="${g.id}" ${st.sel.has(g.id) ? 'checked' : ''} ${r ? 'disabled' : ''}></label>
      <div class="gm-main">
        <div class="gm-top"><b dir="ltr">${esc(g.oppName)}</b> <span class="sh-small sh-muted">${g.oppRating ? ARN(g.oppRating) : ''}</span> ${resultTag(g)} ${acc} ${cur}</div>
        <div class="sh-small sh-muted">${dateOf(g.end)} · ${g.color === 'w' ? 'أبيض' : 'أسود'} · ${tcLabel(g.tc, g.cls)} · ${ARN(Math.ceil(g.plies / 2))} نقلة${g.opening ? ' · ' + esc(g.opening) : ''}</div>
      </div>
      <a class="sh-btn sh-btn-ghost sh-btn-sm" href="#/analyze?p=${encodeURIComponent(g.pgn)}">افتح التحليل</a>
    </div>`;
  }

  function draw() {
    const months = Object.keys(st.loaded).sort().reverse();
    const older = st.months.find((m) => !st.loaded[m]);
    body.innerHTML = `
      <div class="sh-card" style="margin-top:1rem">
        <div class="sh-between" style="flex-wrap:wrap;gap:.4rem"><b>اختار الماتشات للتحليل</b>
          <span class="sh-row" style="gap:.3rem">
            <button class="sh-btn sh-btn-ghost sh-btn-sm" id="ccLast10">آخر ١٠ جداد</button>
            <button class="sh-btn sh-btn-ghost sh-btn-sm" id="ccAll">كل المحمّل</button>
            <button class="sh-btn sh-btn-ghost sh-btn-sm" id="ccNone">مسح</button>
          </span></div>
        <p class="sh-small sh-muted" id="ccEst" style="margin:.5rem 0 0"></p>
        <div class="sh-row" style="gap:.4rem;margin:.6rem 0 0">
          <button class="sh-btn sh-btn-primary" id="ccStart">${st.running ? 'شغّال…' : 'حلّل المختار'}</button>
          <button class="sh-btn sh-btn-ghost" id="ccPause" ${st.running ? '' : 'disabled'}>${st.pauseAfter ? 'هيقف بعد الماتش ده' : 'إيقاف مؤقت'}</button>
          <button class="sh-btn sh-btn-ghost" id="ccStop" ${st.running ? '' : 'disabled'}>إيقاف</button>
        </div>
        <div id="ccProg" style="margin-top:.6rem"></div>
      </div>
      <div id="ccSummary"></div>
      <div class="sh-card" style="margin-top:1rem">
        ${months.map((ym) => `<div class="gm-month"><b>${ymLabel(ym)}</b> <span class="sh-small sh-muted">${ARN(st.loaded[ym].length)} ماتش</span></div>` + (st.loaded[ym].length ? st.loaded[ym].map(rowHTML).join('') : '<div class="sh-small sh-muted" style="padding:.4rem 0">مفيش ماتشات عادية الشهر ده.</div>')).join('')}
        ${older ? `<div style="margin-top:.8rem"><button class="sh-btn sh-btn-ghost" id="ccOlder">حمّل ${ymLabel(older)}</button></div>` : '<p class="sh-small sh-muted" style="margin:.8rem 0 0">ده كل الأرشيف.</p>'}
      </div>`;
    updateEstimate();
    drawSummary();
  }

  /* ===== الملخص: من نتايج التحليل المحفوظة بس ===== */
  function drawSummary() {
    const host = $('#ccSummary'); if (!host) return;
    const list = Object.values(st.res).sort((a, b) => a.end - b.end);
    if (!list.length) { host.innerHTML = '<div class="sh-card" style="margin-top:1rem"><b>الملخص</b><p class="sh-small sh-muted" style="margin:.4rem 0 0">لسه مفيش ماتش اتحلل. اختار ماتشات واضغط «حلّل المختار»، والملخص هيتبني من اللي يخلص.</p></div>'; return; }
    const mine = (r) => r.acc[r.color];
    const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0);
    const n = list.length;
    const accs = list.map(mine);
    const bl = list.reduce((a, r) => a + r.cnt[r.color].blunder, 0);
    const ms = list.reduce((a, r) => a + r.cnt[r.color].mistake, 0);
    const w = list.filter((r) => r.color === 'w'), b = list.filter((r) => r.color === 'b');
    let trend = 'محتاجين ٦ ماتشات على الأقل عشان نقارن بداية بآخر.';
    if (n >= 6) {
      const h = Math.floor(n / 2);
      const a1 = avg(accs.slice(0, h)), a2 = avg(accs.slice(h));
      trend = a2 === a1 ? `الدقة ثابتة: ${ARN(a1)}٪ في أول النص و${ARN(a2)}٪ في التاني.` : `الدقة ${a2 > a1 ? 'زادت' : 'قلّت'} من ${ARN(a1)}٪ (أول ${ARN(h)} ماتش) لـ ${ARN(a2)}٪ (آخر ${ARN(n - h)}).`;
    }
    const op = {};
    for (const r of list) { const k = r.opening || r.eco || 'غير معروفة'; (op[k] = op[k] || []).push(r); }
    const ops = Object.entries(op).sort((x, y) => y[1].length - x[1].length).slice(0, 5);
    const band = { a: 0, b: 0, c: 0 };
    for (const r of list) for (const x of r.bad) { if (x[0] <= 10) band.a++; else if (x[0] <= 25) band.b++; else band.c++; }
    const bandTot = band.a + band.b + band.c;
    const worst = list.slice().sort((x, y) => mine(x) - mine(y)).slice(0, 3);
    host.innerHTML = `<div class="sh-card" style="margin-top:1rem">
      <div class="sh-between"><b>ملخص ${ARN(n)} ماتش اتحللوا</b><span class="sh-small sh-muted">${esc(st.user)}</span></div>
      <div class="gm-stats">
        <div><b>${ARN(avg(accs))}٪</b><span>متوسط الدقة</span></div>
        <div><b>${ARN((bl / n).toFixed(1)).replace('.', '٫')}</b><span>خطأ فادح في الماتش</span></div>
        <div><b>${ARN((ms / n).toFixed(1)).replace('.', '٫')}</b><span>خطأ في الماتش</span></div>
        <div><b>${w.length ? ARN(avg(w.map(mine))) + '٪' : 'لسه'}</b><span>الدقة بالأبيض (${ARN(w.length)})</span></div>
        <div><b>${b.length ? ARN(avg(b.map(mine))) + '٪' : 'لسه'}</b><span>الدقة بالأسود (${ARN(b.length)})</span></div>
      </div>
      <div class="gm-h">الدقة ماتش ورا ماتش</div>
      ${accs.length > 1 ? sparkline(accs) : '<p class="sh-small sh-muted">محتاجين ماتشين على الأقل للرسم.</p>'}
      <p class="sh-small" style="margin:.3rem 0 0">${trend}</p>
      <div class="gm-h">الافتتاحيات</div>
      ${ops.map(([k, rs]) => `<div class="gm-op"><span>${esc(k)}</span><span class="sh-small sh-muted">${ARN(rs.length)} ماتش · ${ARN(rs.filter((r) => r.outcome === 'win').length)} كسب / ${ARN(rs.filter((r) => r.outcome === 'draw').length)} تعادل / ${ARN(rs.filter((r) => r.outcome === 'lose').length)} خسارة · دقة ${ARN(avg(rs.map(mine)))}٪</span></div>`).join('')}
      <p class="sh-small sh-muted" style="margin:.3rem 0 0">الاسم من تصنيف chess.com للماتش نفسه.</p>
      <div class="gm-h">فين الغلطات (خطأ أو خطأ فادح)</div>
      ${bandTot ? `<p class="sh-small" style="margin:0">أول ١٠ نقلات: ${ARN(band.a)} · من ١١ لـ ٢٥: ${ARN(band.b)} · بعد ٢٥: ${ARN(band.c)} (من ${ARN(bandTot)} غلطة).</p>` : '<p class="sh-small sh-muted">مفيش أخطاء كبيرة في الماتشات دي.</p>'}
      <div class="gm-h">أسوأ الماتشات</div>
      ${worst.map((r) => `<div class="gm-op"><span>${dateOf(r.end)} ضد <b dir="ltr">${esc(r.opp)}</b> ${OUT[r.outcome]}</span><span class="sh-small sh-muted">دقة ${ARN(mine(r))}٪ · ${ARN(r.cnt[r.color].blunder)} فادح · <a href="#/analyze?p=${encodeURIComponent(r.pgn)}">افتح</a></span></div>`).join('')}
      <p class="sh-small sh-muted" style="margin:.6rem 0 0">كل الأرقام من تحليل Stockfish ${ARN(DEPTH)} على الماتشات اللي اتحللت بس، ومتخزنة في متصفحك. مش مقارنة برقم chess.com.</p>
    </div>`;
  }

  function sparkline(v) {
    const W = 560, H = 110, P = 8, n = v.length;
    const x = (i) => P + (i * (W - 2 * P)) / Math.max(1, n - 1);
    const y = (a) => H - P - (a / 100) * (H - 2 * P);
    const pts = v.map((a, i) => `${x(i).toFixed(1)},${y(a).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" class="gm-spark" preserveAspectRatio="none" role="img"><line x1="${P}" x2="${W - P}" y1="${y(50)}" y2="${y(50)}" class="gm-grid"/><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${v.map((a, i) => `<circle cx="${x(i)}" cy="${y(a)}" r="3" fill="var(--accent)"/>`).join('')}</svg>`;
  }

  /* ===== طابور التحليل ===== */
  async function runQueue() {
    if (st.running) return;
    const todo = st.games.filter((g) => st.sel.has(g.id) && !st.res[g.id]);
    if (!todo.length) { updateEstimate(); return; }
    st.running = true; st.stop = false; st.pauseAfter = false;
    draw();
    const t0 = Date.now();
    let done = 0, posDone = 0;
    const posAll = todo.reduce((a, g) => a + g.plies + 1, 0);
    try { await engineReady(); } catch (e) { st.running = false; $('#ccProg').innerHTML = '<span class="cls-bad">المحرك مش راضي يشتغل في المتصفح ده.</span>'; draw(); return; }
    for (const g of todo) {
      if (st.stop || !alive) break;
      st.cur = g.id;
      let parsed;
      try { parsed = parsePgn(g.pgn); } catch (e) { continue; }
      const prog = $('#ccProg');
      const ev = await evalGame(parsed, DEPTH, {
        pgn: g.pgn,
        cancelled: () => st.stop || !alive,
        onProgress: (d, all) => {
          const p = $('#ccProg'); if (!p) return;
          const cur = posDone + d;
          const frac = cur / posAll;
          const el = (Date.now() - t0) / 1000;
          const left = frac > 0.03 ? el * (1 - frac) / frac : 0;
          p.innerHTML = `<div class="sh-between"><span class="sh-small">ماتش ${ARN(done + 1)} من ${ARN(todo.length)} · موضع ${ARN(d)} من ${ARN(all)}</span><span class="sh-small sh-muted">${left ? 'فاضل ' + fmtDur(left) : ''}</span></div><div class="sh-bar" style="margin-top:.3rem"><span style="width:${Math.round(frac * 100)}%"></span></div>`;
        },
      });
      if (!ev) break;
      posDone += g.plies + 1;
      const rows = lightRows(parsed, ev);
      const sum = summarizeGame(rows);
      const mineBad = rows.filter((r) => r.color === g.color && (r.key === 'mistake' || r.key === 'blunder')).map((r) => [r.number, r.color, r.san, r.key]);
      st.res[g.id] = { id: g.id, end: g.end, color: g.color, outcome: g.outcome, opp: g.oppName, opening: g.opening, eco: g.eco, plies: g.plies, acc: { w: sum.w.acc, b: sum.b.acc }, cnt: { w: sum.w, b: sum.b }, bad: mineBad, pgn: g.pgn };
      const ok = saveRes(st.user, st.res);
      done++;
      st.sel.delete(g.id);
      if (st.msPer && done === 1) { /* نحدّث السرعة من القياس الحقيقي */ const real = ((Date.now() - t0) / posDone); if (real > 0) { st.msPer = Math.round(real); localStorage.setItem(LS_MS, String(st.msPer)); } }
      if (!ok) setStatus('<span class="cls-warn">مساحة التخزين في المتصفح خلصت. النتايج الجديدة هتفضل لحد ما تقفل الصفحة بس.</span>');
      st.cur = null;
      const sel = $('#ccBody'); if (sel) { draw(); }
      if (st.pauseAfter) break;
    }
    st.cur = null; st.running = false;
    const wasPause = st.pauseAfter; st.pauseAfter = false;
    if (!alive) return;
    draw();
    $('#ccProg').innerHTML = `<span class="sh-small ${st.stop ? 'cls-warn' : 'sh-muted'}">${st.stop ? 'اتوقف. اللي خلص اتحفظ.' : wasPause ? 'وقفنا مؤقتًا بعد الماتش الحالي. اضغط «حلّل المختار» تكمل.' : `خلص تحليل ${ARN(done)} ماتش في ${fmtDur((Date.now() - t0) / 1000)}.`}</span>`;
  }

  root.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.id === 'ccGo' || t.id === 'ccRetry') { loadUser(); return; }
    if (t.id === 'ccLast10') { defaultSelect(); draw(); return; }
    if (t.id === 'ccAll') { st.sel = new Set(st.games.filter((g) => g.plies >= 4 && !st.res[g.id]).map((g) => g.id)); draw(); return; }
    if (t.id === 'ccNone') { st.sel = new Set(); draw(); return; }
    if (t.id === 'ccStart') { runQueue(); return; }
    if (t.id === 'ccPause') { st.pauseAfter = true; t.textContent = 'هيقف بعد الماتش ده'; return; }
    if (t.id === 'ccStop') { st.stop = true; return; }
    if (t.id === 'ccOlder') {
      const older = st.months.find((m) => !st.loaded[m]);
      if (!older) return;
      t.disabled = true;
      try { await loadMonth(older); setStatus(`حمّلنا ${ymLabel(older)}.`); draw(); } catch (er) { setStatus(errBox(er)); t.disabled = false; }
    }
  });
  root.addEventListener('change', (e) => {
    const id = e.target.dataset && e.target.dataset.sel;
    if (!id) return;
    if (e.target.checked) st.sel.add(id); else st.sel.delete(id);
    updateEstimate();
  });
  $('#ccUser').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadUser(); });

  if (st.user) { st.res = loadRes(st.user); if (Object.keys(st.res).length) setStatus(`فيه ${ARN(Object.keys(st.res).length)} ماتش متحللين ومحفوظين على الجهاز ده. دوس «هات ماتشاتي» عشان تكمل.`); }
  if (ctx.params && ctx.params.get('u')) { $('#ccUser').value = ctx.params.get('u'); loadUser(); }

  return () => { alive = false; st.stop = true; };
}
