/* اتدرّب على غلطاتك: نفس المواضع اللي المحرك شاف فيها نقلة أحسن، تلعبها إنت */
import { Board } from './board.js';
import { Chess, sqName } from './engine.js';
import { modal } from './ui.js';
import { store } from './store.js';

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* المربعات جنب التدوين، معزولة LTR عشان متتقلبش جوه سطر عربي */
const squaresTag = (r) => (r && r.bestFrom != null && r.bestTo != null
  ? ` <bdi dir="ltr" style="unicode-bidi:isolate;white-space:nowrap">(${sqName(r.bestFrom)} → ${sqName(r.bestTo)})</bdi>`
  : '');
const AR = (n) => String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const BEST = '#4F8A2E';
const MAX = 8;

function uciOf(mv) {
  return sqName(mv.from) + sqName(mv.to) + ({ 5: 'q', 4: 'r', 3: 'b', 2: 'n' }[mv.promo] || '');
}

export const BD_KEY = 'bdLast';

/* بنحفظ آخر مواضع من تحليل المستخدم عشان التدريب يبقى متاح بعد ما يسيب صفحة التحليل */
export function saveBlunderRows(rows) {
  const list = (rows || [])
    .filter((r) => r && r.fenBefore && r.bestUci && r.bestFrom != null && r.bestTo != null)
    .sort((a, b) => (b.lossW || 0) - (a.lossW || 0))
    .slice(0, MAX)
    .map((r) => ({
      fenBefore: r.fenBefore, bestUci: r.bestUci, bestFrom: r.bestFrom, bestTo: r.bestTo,
      bestSan: r.bestSan || null, bestArSan: r.bestArSan || null,
      san: r.san || null, arSan: r.arSan || null,
      number: r.number || 0, color: r.color === 'b' ? 'b' : 'w', lossW: r.lossW || 0,
    }));
  try { store.set(BD_KEY, list); } catch (e) { /* التخزين ممكن يكون مقفول */ }
  return list.length;
}

export function loadBlunderRows() {
  const list = store.get(BD_KEY, []) || [];
  return Array.isArray(list) ? list : [];
}

/* rows = صفوف التحليل (فيها fenBefore و bestUci)، والترتيب بأكبر خسارة الأول */
export function openBlunderDrill(rows, opts = {}) {
  const list = (rows || [])
    .filter((r) => r && r.fenBefore && r.bestUci && r.bestFrom != null && r.bestTo != null)
    .slice()
    .sort((a, b) => (b.lossW || 0) - (a.lossW || 0))
    .slice(0, MAX);
  if (!list.length) return null;

  const m = modal(`
    <h3 style="margin:0 0 .3rem">اتدرّب على غلطاتك</h3>
    <p class="sh-small sh-muted" style="margin:0 0 .6rem">دي مواضع من مباراتك إنت. المحرك شاف فيها نقلة أحسن من اللي لعبتها — جرّب تلاقيها بنفسك.</p>
    <div class="sh-row" style="gap:.35rem;margin-bottom:.4rem;flex-wrap:wrap">
      <span class="sh-chip" id="bdNum">—</span>
      <span class="sh-chip" id="bdScore">—</span>
    </div>
    <p class="sh-small sh-muted" id="bdWhere" style="margin:0 0 .5rem">—</p>
    <div id="bdWrap"></div>
    <p class="sh-small" id="bdStatus" role="status" style="margin:.5rem 0 0">دورك.</p>
    <p class="sh-small sh-muted" id="bdNote" hidden style="margin:.25rem 0 0">الإطار حوالين القطعة اللي المفروض تتحرك، والسهم بيوضّح فين تروح.</p>
    <div class="sh-row" style="margin-top:.6rem;gap:.35rem;flex-wrap:wrap">
      <button class="sh-btn sh-btn-ghost sh-btn-sm" id="bdShow" type="button">شوف الحل</button>
      <button class="sh-btn sh-btn-primary sh-btn-sm" id="bdNext" type="button" disabled>التالي</button>
      <button class="sh-btn sh-btn-ghost sh-btn-sm" id="bdClose" type="button" style="margin-inline-start:auto">اقفل</button>
    </div>`);

  const numEl = m.el.querySelector('#bdNum');
  const scoreEl = m.el.querySelector('#bdScore');
  const whereEl = m.el.querySelector('#bdWhere');
  const wrap = m.el.querySelector('#bdWrap');
  const statusEl = m.el.querySelector('#bdStatus');
  const nextBtn = m.el.querySelector('#bdNext');
  const showBtn = m.el.querySelector('#bdShow');
  const noteEl = m.el.querySelector('#bdNote');

  let idx = 0;
  let right = 0;
  let answered = false;
  let board = null;
  let dead = false;

  const setStatus = (t, cls) => { statusEl.textContent = t; statusEl.className = 'sh-small ' + (cls || ''); };
  const setStatusHtml = (html, cls) => { statusEl.innerHTML = html; statusEl.className = 'sh-small ' + (cls || ''); };

  function load() {
    answered = false;
    const r = list[idx];
    const mover = r.color === 'b' ? 'b' : 'w';
    numEl.textContent = AR(idx + 1) + ' من ' + AR(list.length);
    scoreEl.textContent = AR(right) + ' صح';
    whereEl.textContent = 'النقلة ' + AR(r.number) + (mover === 'w' ? ' للأبيض' : ' للأسود') + ' — اللي لعبتها كانت: ' + (r.arSan || r.san || '—');
    wrap.innerHTML = '<div id="bdBoard"></div>';
    const host = wrap.querySelector('#bdBoard');
    const game = new Chess(r.fenBefore);
    board = new Board(host, {
      game,
      playerColor: mover,
      orientation: mover,
      onMove: () => check(),
    });
    nextBtn.disabled = true;
    nextBtn.textContent = idx === list.length - 1 ? 'خلص' : 'التالي';
    showBtn.disabled = false;
    if (noteEl) noteEl.hidden = true;
    setStatus('دورك. إنت ' + (mover === 'w' ? 'الأبيض' : 'الأسود') + '.', '');
  }

  function check() {
    if (answered || !board) return;
    answered = true;
    const r = list[idx];
    const hist = board.game.history;
    const mv = hist.length ? hist[hist.length - 1].move : null;
    const uci = mv ? uciOf(mv) : '';
    board.setInteractive(false);
    showBtn.disabled = true;
    if (uci && uci === r.bestUci) {
      right++;
      setStatus('صح — دي النقلة اللي المحرك شافها أحسن.', 'good');
    } else {
      board.setMark(r.bestFrom);
      board.setArrows([{ from: r.bestFrom, to: r.bestTo, color: BEST }]);
      if (noteEl) noteEl.hidden = false;
      setStatusHtml('مش أحسن اختيار. المحرك كان بيفضّل ' + esc(r.bestArSan || r.bestSan || 'نقلة تانية') + squaresTag(r) + '. السهم الأخضر بيوضّح الحركة.', 'bad');
    }
    scoreEl.textContent = AR(right) + ' صح';
    nextBtn.disabled = false;
  }

  showBtn.addEventListener('click', () => {
    if (answered || !board) return;
    answered = true;
    const r = list[idx];
    board.setInteractive(false);
    board.setMark(r.bestFrom);
    board.setArrows([{ from: r.bestFrom, to: r.bestTo, color: BEST }]);
    if (noteEl) noteEl.hidden = false;
    showBtn.disabled = true;
    nextBtn.disabled = false;
    setStatusHtml('الحل: ' + esc(r.bestArSan || r.bestSan || '—') + squaresTag(r) + '. السهم الأخضر بيوضّح الحركة، ومش محسوبة عليك.', 'sh-muted');
  });

  nextBtn.addEventListener('click', () => {
    if (idx >= list.length - 1) {
      wrap.innerHTML = '';
      numEl.textContent = 'خلصت';
      scoreEl.textContent = AR(right) + ' من ' + AR(list.length) + ' صح';
      whereEl.textContent = '';
      showBtn.disabled = true;
      nextBtn.disabled = true;
      setStatus(right === list.length ? 'كل المواضع صح. تحفة.' : 'المواضع دي محتاجة مراجعة. اتعلمها من درس النهايات أو التمارين، وارجع للتحليل تاني.', right === list.length ? 'good' : '');
      if (typeof opts.onFinish === 'function') opts.onFinish({ right, total: list.length });
      return;
    }
    idx++;
    load();
  });

  m.el.querySelector('#bdClose').addEventListener('click', () => { dead = true; m.close(); });
  m.el.addEventListener('click', (e) => {
    if (e.target === m.el || (e.target.closest && e.target.closest('.sh-modal-x'))) { dead = true; if (typeof opts.onClose === 'function') opts.onClose({ right, total: list.length }); }
  }, true);

  load();
  return { list };
}
