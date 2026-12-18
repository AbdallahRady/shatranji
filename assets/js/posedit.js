/* استيراد رقعة من صورة + محرر الموضع. القراءة تخمين، فلازم المستخدم يراجع قبل ما نحلّل. */
import { loadImageFile, imageToCanvas, detectBoard, scanBoard, rotate180, guessWhiteAtBottom, gridToFen, suggestCastling } from './boardscan.js';
import { pieceSVG } from './pieces.js';
import { Chess, WHITE } from './engine.js';

const TYPE_NUM = { P: 1, N: 2, B: 3, R: 4, Q: 5, K: 6 };
const NAME_AR = { P: 'بيدق', N: 'حصان', B: 'فيل', R: 'رخ', Q: 'وزير', K: 'ملك' };
const AR_D = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/\d/g, (d) => AR_D[d]);

function emptyGrid() { return Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => ({ p: null, low: false }))); }
function startGrid() {
  const g = emptyGrid();
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    g[0][c].p = 'b' + back[c]; g[1][c].p = 'bP'; g[6][c].p = 'wP'; g[7][c].p = 'w' + back[c];
  }
  return g;
}
function fenToGrid(fen) {
  const g = emptyGrid();
  const rows = fen.split(' ')[0].split('/');
  rows.forEach((row, r) => {
    let c = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { c += Number(ch); continue; }
      g[r][c].p = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase();
      c++;
    }
  });
  return g;
}

// رسالة الخطأ للمستخدم عربي بس؛ أي نص تقني إنجليزي بيتسجل في الكونسول
function errLine(err) {
  const raw = String((err && err.message) || err || '');
  return /[\u0600-\u06FF]/.test(raw) ? raw : 'حصلت مشكلة في قراءة الصورة';
}

export function validateFen(fen) {
  const errs = [];
  let g;
  const rows = fen.split(' ')[0].split('/');
  const count = (ch) => (fen.split(' ')[0].match(new RegExp(ch, 'g')) || []).length;
  if (count('K') !== 1) errs.push(count('K') === 0 ? 'مفيش ملك أبيض على الرقعة.' : 'فيه أكتر من ملك أبيض.');
  if (count('k') !== 1) errs.push(count('k') === 0 ? 'مفيش ملك أسود على الرقعة.' : 'فيه أكتر من ملك أسود.');
  if (/P/.test(rows[0] + rows[7]) || /p/.test(rows[0] + rows[7])) errs.push('فيه بيدق في الصف الأول أو الأخير، وده مستحيل.');
  if (count('P') > 8) errs.push('أكتر من ٨ بيادق بيضا.');
  if (count('p') > 8) errs.push('أكتر من ٨ بيادق سودا.');
  if (!errs.length) {
    try {
      g = new Chess(fen);
      const turn = g.turn;
      if (g.inCheck(turn ^ 1)) errs.push('الملك اللي مش دوره في كش، وده موضع مستحيل. غيّر الدور أو صحّح القطع.');
      else if (!g.hasLegalMoves()) errs.push(g.inCheck(turn) ? 'الموضع ده مات أصلًا، مفيش حاجة تتحلّل.' : 'الموضع ده تعادل (ستيل مات)، مفيش نقلات.');
    } catch (e) { errs.push('الموضع مش مفهوم.'); }
  }
  return errs;
}

export function mountImageImport(host, hooks) {
  const state = {
    canvas: null, rect: null, grid: null, scanned: null, turn: 'w', brush: null, rotated: false,
    castle: { K: true, Q: true, k: true, q: true }, castleAuto: true,
  };

  host.innerHTML = `
    <div class="pi">
      <div class="pi-drop" id="piDrop" tabindex="0" role="button" aria-label="رفع صورة رقعة">
        <b>حلّل من صورة رقعة</b>
        <span class="sh-small sh-muted">اسحب لقطة شاشة هنا، أو اختارها، أو الصقها (Ctrl+V). بنقرأ القطع من الصورة وانت بتراجعها قبل التحليل.</span>
        <div class="sh-row" style="gap:.4rem;flex-wrap:wrap;justify-content:center">
          <button class="sh-btn sh-btn-primary" id="piPick" type="button">اختار صورة</button>
          <button class="sh-btn" id="piPaste" type="button">الصق من الحافظة</button>
          <button class="sh-btn" id="piManual" type="button">رقعة فاضية (إدخال يدوي)</button>
        </div>
        <input type="file" id="piFile" accept="image/*" hidden>
      </div>
      <p class="sh-small pi-msg" id="piMsg" role="status"></p>
      <div class="pi-stage" id="piStage" hidden>
        <div class="pi-stage-h"><b>الصورة</b><span class="sh-small sh-muted">الإطار الأخضر هو الرقعة اللي اتقرت. لو مش مظبوط، ارسم بإصبعك أو الماوس مربع حوالين الرقعة بالظبط وهنقرأ تاني.</span></div>
        <div class="pi-crop" id="piCrop"></div>
      </div>
      <div class="pi-edit" id="piEdit" hidden>
        <div class="pi-edit-h"><b>الموضع اللي اتقرا</b><span class="sh-small sh-muted">القراءة من الصورة تخمين. الخانات اللي حواليها برتقالي مش متأكد منها. راجع كل خانة وصحّح قبل التحليل.</span></div>
        <div class="pi-edit-body">
          <div class="pi-board-col">
            <div class="pi-board" id="piBoard" dir="ltr"></div>
            <div class="pi-pal" id="piPal" dir="ltr"></div>
            <p class="sh-small sh-muted" id="piBrushHint" style="margin:.3rem 0 0">اختار قطعة من الشريط وبعدين دوس على الخانات اللي تحطها فيها. الممحاة بتفضّي الخانة.</p>
          </div>
          <div class="pi-side">
            <fieldset class="pi-fs"><legend>الدور على مين</legend>
              <label><input type="radio" name="piTurn" value="w" checked> الأبيض</label>
              <label><input type="radio" name="piTurn" value="b"> الأسود</label>
            </fieldset>
            <fieldset class="pi-fs"><legend>التبييت المتاح</legend>
              <label><input type="checkbox" data-cs="K"> أبيض قصير</label>
              <label><input type="checkbox" data-cs="Q"> أبيض طويل</label>
              <label><input type="checkbox" data-cs="k"> أسود قصير</label>
              <label><input type="checkbox" data-cs="q"> أسود طويل</label>
              <span class="sh-small sh-muted">متعلّمة تلقائي لو الملك والرخ في مكانهم. عدّلها لو اللعبة اتبدّلت.</span>
            </fieldset>
            <div class="sh-row" style="gap:.4rem;flex-wrap:wrap">
              <button class="sh-btn sh-btn-sm" id="piFlip" type="button">الصورة كانت الأسود تحت (لفّ الرقعة)</button>
              <button class="sh-btn sh-btn-sm" id="piReset" type="button">رجّع اللي اتقرا</button>
              <button class="sh-btn sh-btn-sm" id="piStart" type="button">الوضع الابتدائي</button>
              <button class="sh-btn sh-btn-sm" id="piClear" type="button">فضّي الرقعة</button>
            </div>
            <label class="pi-fen-l">FEN
              <input class="sh-input" id="piFen" dir="ltr" spellcheck="false">
            </label>
            <label class="pi-ok"><input type="checkbox" id="piOk"> راجعت الرقعة وهي مطابقة للصورة</label>
            <div class="pi-err sh-small" id="piErr" role="alert"></div>
            <button class="sh-btn sh-btn-primary" id="piGo" type="button" disabled>حلّل الموضع ده</button>
            <p class="sh-small sh-muted" id="piGoHint" role="status" style="margin:.4rem 0 0"></p>
          </div>
        </div>
      </div>
    </div>`;

  const $ = (s) => host.querySelector(s);
  const msg = $('#piMsg'), stage = $('#piStage'), crop = $('#piCrop'), edit = $('#piEdit');
  const boardEl = $('#piBoard'), palEl = $('#piPal'), errEl = $('#piErr'), fenEl = $('#piFen'), okEl = $('#piOk'), goBtn = $('#piGo');

  const setMsg = (t, tone) => { msg.textContent = t || ''; msg.className = 'sh-small pi-msg' + (tone ? ' ' + tone : ''); };

  /* ---------- المحرر ---------- */
  function renderPalette() {
    const items = [];
    for (const col of ['w', 'b']) for (const t of 'KQRBNP') items.push([col + t, `${col === 'w' ? 'أبيض' : 'أسود'} ${NAME_AR[t]}`]);
    items.push(['erase', 'ممحاة']);
    palEl.innerHTML = items.map(([k, label]) => `<button type="button" class="pi-pb${state.brush === k ? ' on' : ''}" data-b="${k}" aria-label="${label}" title="${label}">${k === 'erase' ? '<span>×</span>' : pieceSVG(TYPE_NUM[k[1]], k[0])}</button>`).join('');
  }
  function castleRights() {
    const s = ['K', 'Q', 'k', 'q'].filter((k) => state.castle[k]).join('');
    return s;
  }
  function currentFen() { return gridToFen(state.grid, state.turn, castleRights()); }
  function syncCastleUi() {
    const sug = suggestCastling(state.grid);
    host.querySelectorAll('[data-cs]').forEach((cb) => {
      const k = cb.dataset.cs;
      const possible = sug.includes(k);
      cb.disabled = !possible;
      if (!possible) state.castle[k] = false;
      else if (state.castleAuto) state.castle[k] = true;
      cb.checked = !!state.castle[k];
    });
  }
  function renderBoard() {
    boardEl.innerHTML = state.grid.map((row, r) => row.map((s, c) => {
      const dark = (r + c) % 2 === 1;
      const file = 'abcdefgh'[c], rank = 8 - r;
      return `<button type="button" class="pi-sq ${dark ? 'dk' : 'lt'}${s.low ? ' low' : ''}" data-r="${r}" data-c="${c}" aria-label="${file}${rank}${s.p ? ' ' + NAME_AR[s.p[1]] + (s.p[0] === 'w' ? ' أبيض' : ' أسود') : ' فاضية'}">${s.p ? pieceSVG(TYPE_NUM[s.p[1]], s.p[0]) : ''}${c === 0 ? `<i class="pi-rk">${rank}</i>` : ''}${r === 7 ? `<i class="pi-fl">${file}</i>` : ''}</button>`;
    }).join('')).join('');
  }
  function refresh() {
    syncCastleUi();
    renderBoard();
    renderPalette();
    const fen = currentFen();
    fenEl.value = fen;
    const errs = validateFen(fen);
    errEl.innerHTML = errs.length ? errs.map((e) => `<div>${e}</div>`).join('') : '';
    goBtn.disabled = !!errs.length || !okEl.checked;
    goBtn.title = errs.length ? 'صحّح الموضع الأول' : (okEl.checked ? '' : 'علّم «راجعت الرقعة» الأول');
    /* على الموبايل مفيش hover، فالسبب لازم يبان مكتوب مش في tooltip */
    const hint = $('#piGoHint');
    if (hint) hint.textContent = errs.length ? 'صحّح الموضع الأول عشان التحليل يشتغل.' : (okEl.checked ? '' : 'علّم «راجعت الرقعة» الأول عشان زرار التحليل يشتغل.');
  }
  function showEditor() { edit.hidden = false; okEl.checked = false; refresh(); }

  boardEl.addEventListener('click', (e) => {
    const b = e.target.closest('.pi-sq');
    if (!b) return;
    if (!state.brush) { $('#piBrushHint').classList.add('flash'); setTimeout(() => $('#piBrushHint').classList.remove('flash'), 900); return; }
    const r = Number(b.dataset.r), c = Number(b.dataset.c);
    state.grid[r][c] = { p: state.brush === 'erase' ? null : state.brush, low: false };
    okEl.checked = false;
    refresh();
  });
  palEl.addEventListener('click', (e) => {
    const b = e.target.closest('.pi-pb');
    if (!b) return;
    state.brush = state.brush === b.dataset.b ? null : b.dataset.b;
    renderPalette();
  });
  host.querySelectorAll('input[name=piTurn]').forEach((r) => r.addEventListener('change', () => { state.turn = r.value; okEl.checked = false; refresh(); }));
  host.querySelectorAll('[data-cs]').forEach((cb) => cb.addEventListener('change', () => { state.castleAuto = false; state.castle[cb.dataset.cs] = cb.checked; okEl.checked = false; refresh(); }));
  okEl.addEventListener('change', refresh);
  $('#piFlip').addEventListener('click', () => { state.grid = rotate180(state.grid); okEl.checked = false; refresh(); });
  $('#piReset').addEventListener('click', () => { if (state.scanned) { state.grid = JSON.parse(JSON.stringify(state.scanned)); okEl.checked = false; refresh(); } });
  $('#piStart').addEventListener('click', () => { state.grid = startGrid(); state.turn = 'w'; state.castleAuto = true; host.querySelector('input[name=piTurn][value=w]').checked = true; okEl.checked = false; refresh(); });
  $('#piClear').addEventListener('click', () => { state.grid = emptyGrid(); okEl.checked = false; state.castleAuto = true; refresh(); });
  fenEl.addEventListener('change', () => {
    const t = fenEl.value.trim();
    if (!/^([prnbqkPRNBQK1-8]+\/){7}[prnbqkPRNBQK1-8]+(\s|$)/.test(t)) { errEl.textContent = 'الـ FEN ده مش مفهوم.'; return; }
    state.grid = fenToGrid(t);
    const parts = t.split(/\s+/);
    state.turn = parts[1] === 'b' ? 'b' : 'w';
    host.querySelector(`input[name=piTurn][value=${state.turn}]`).checked = true;
    const cs = parts[2] || '-';
    state.castleAuto = false;
    ['K', 'Q', 'k', 'q'].forEach((k) => { state.castle[k] = cs.includes(k); });
    okEl.checked = false;
    refresh();
  });
  goBtn.addEventListener('click', () => {
    const fen = currentFen();
    const errs = validateFen(fen);
    if (errs.length || !okEl.checked) { refresh(); return; }
    hooks.onAnalyse(fen);
  });

  /* ---------- الصورة ---------- */
  function drawCrop() {
    crop.innerHTML = '';
    const cv = state.canvas;
    const wrap = document.createElement('div');
    wrap.className = 'pi-crop-in';
    cv.className = 'pi-cv';
    wrap.appendChild(cv);
    const box = document.createElement('div');
    box.className = 'pi-box';
    wrap.appendChild(box);
    crop.appendChild(wrap);
    const place = () => {
      const r = state.rect;
      box.style.left = (r.x / cv.width * 100) + '%';
      box.style.top = (r.y / cv.height * 100) + '%';
      box.style.width = (r.size / cv.width * 100) + '%';
      box.style.height = (r.size / cv.height * 100) + '%';
    };
    place();
    let start = null;
    const pt = (e) => {
      const b = cv.getBoundingClientRect();
      return { x: (e.clientX - b.left) / b.width * cv.width, y: (e.clientY - b.top) / b.height * cv.height };
    };
    cv.addEventListener('pointerdown', (e) => { start = pt(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
    cv.addEventListener('pointermove', (e) => {
      if (!start) return;
      const p = pt(e);
      const size = Math.max(Math.abs(p.x - start.x), Math.abs(p.y - start.y));
      const x = p.x >= start.x ? start.x : start.x - size;
      const y = p.y >= start.y ? start.y : start.y - size;
      state.rect = { x: Math.max(0, x), y: Math.max(0, y), size: Math.min(size, cv.width, cv.height) };
      place();
    });
    cv.addEventListener('pointerup', async () => {
      if (!start) return;
      start = null;
      if (state.rect.size < 80) { setMsg('المربع صغير أوي. ارسم مربع حوالين الرقعة كلها.', 'bad'); return; }
      await rescan();
    });
  }

  async function rescan() {
    setMsg('بنقرأ الرقعة…');
    try {
      let grid = await scanBoard(state.canvas, state.rect);
      if (!guessWhiteAtBottom(grid)) { grid = rotate180(grid); state.rotated = true; } else state.rotated = false;
      state.grid = grid;
      state.scanned = JSON.parse(JSON.stringify(grid));
      state.castleAuto = true;
      const n = grid.flat().filter((s) => s.p).length;
      const low = grid.flat().filter((s) => s.low).length;
      /* صياغة العدّ: مفيش «٠ قطعة»، والواحد والاتنين بالكلام */
      const pieceWord = n === 0 ? 'ولا قطعة' : n === 1 ? 'قطعة واحدة' : n === 2 ? 'قطعتين' : n <= 10 ? `${ar(n)} قطع` : `${ar(n)} قطعة`;
      const head = n === 0 ? 'مفيش قطع اتقرت من الصورة' : `قرينا ${pieceWord}`;
      setMsg(`${head}${low ? '، و' + (low === 1 ? 'خانة واحدة مش متأكدين منها' : ar(low) + ' خانات مش متأكدين منها') + ' (برتقالي)' : ''}.${state.rotated ? ' الصورة باين إن الأسود فيها تحت، فلفّينا الرقعة.' : ''} ${n === 0 ? 'جرّب صورة أوضح، أو ارسم مربع حوالين الرقعة بإيدك، أو ابدأ برقعة فاضية.' : 'راجع الرقعة تحت قبل التحليل.'}`, n === 0 ? 'bad' : low ? 'warn' : 'ok');
      showEditor();
      edit.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      setMsg('معرفتش أقرا الرقعة من الصورة دي (' + errLine(err) + '). ارسم مربع حواليها أو استخدم الإدخال اليدوي.', 'bad');
    }
  }

  async function handleFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || '')) { setMsg('الملف ده مش صورة.', 'bad'); return; }
    setMsg('بنحمّل الصورة…');
    try {
      const { img, url } = await loadImageFile(file);
      state.canvas = imageToCanvas(img);
      URL.revokeObjectURL(url);
      const det = detectBoard(state.canvas);
      if (det) { state.rect = det; setMsg('لقينا الرقعة تلقائي.'); }
      else {
        const s = Math.min(state.canvas.width, state.canvas.height);
        state.rect = { x: Math.round((state.canvas.width - s) / 2), y: Math.round((state.canvas.height - s) / 2), size: s };
        setMsg('معرفناش نحدد الرقعة تلقائي. لو الإطار مش على الرقعة، ارسم مربع حواليها وهنقرأ تاني.', 'warn');
      }
      stage.hidden = false;
      drawCrop();
      await rescan();
    } catch (err) {
      console.error(err);
      setMsg(errLine(err), 'bad');
    }
  }

  const fileIn = $('#piFile');
  $('#piPick').addEventListener('click', () => fileIn.click());
  $('#piDrop').addEventListener('click', (e) => { if (e.target.id === 'piDrop') fileIn.click(); });
  fileIn.addEventListener('change', () => { handleFile(fileIn.files[0]); fileIn.value = ''; });
  $('#piPaste').addEventListener('click', async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const it of items) {
        const t = it.types.find((x) => x.startsWith('image/'));
        if (t) { handleFile(new File([await it.getType(t)], 'paste.png', { type: t })); return; }
      }
      setMsg('الحافظة مفيهاش صورة. انسخ الصورة الأول أو اضغط Ctrl+V هنا.', 'warn');
    } catch (e) {
      setMsg('المتصفح مش راضي يقرا الحافظة. اضغط Ctrl+V (أو لصق) في أي مكان في الصفحة، أو اختار الصورة من الجهاز.', 'warn');
    }
  });
  $('#piManual').addEventListener('click', () => {
    state.grid = emptyGrid(); state.scanned = null; state.castleAuto = true;
    setMsg('رقعة فاضية: حط القطع بإيدك من الشريط.');
    showEditor();
    edit.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  const dz = $('#piDrop');
  ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; handleFile(f); });
  dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileIn.click(); } });

  const onPaste = (e) => {
    const items = (e.clipboardData && e.clipboardData.items) || [];
    for (const it of items) {
      if (it.kind === 'file' && it.type.startsWith('image/')) { handleFile(it.getAsFile()); e.preventDefault(); return; }
    }
  };
  document.addEventListener('paste', onPaste);
  state.grid = emptyGrid();
  return { destroy() { document.removeEventListener('paste', onPaste); } };
}
