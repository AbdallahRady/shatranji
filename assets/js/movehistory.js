/* شريط مراجعة النقلات: ترجع وتتقدم في النقلات اللي اتلعبت — عرض بس.
   المراجعة مش بتلمس المباراة الحقيقية: الرقعة بتتعرض على وضع قديم والتحريك
   مقفول، وأول ما توصل لآخر نقلة (أو تلعب نقلة جديدة) بترجع للوضع الحالي. */
import { Chess } from './engine.js';
import { icon } from './icons.js';

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

export function mountMoveHistory(board, getGame, afterEl) {
  const startFen = getGame().fen();
  const bar = document.createElement('div');
  bar.className = 'sh-hist';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'مراجعة النقلات');
  bar.innerHTML = `
    <button type="button" class="sh-btn sh-btn-ghost sh-btn-sm h-prev">${icon('arrowRight')} السابق</button>
    <span class="h-lbl sh-small" aria-live="polite"></span>
    <button type="button" class="sh-btn sh-btn-ghost sh-btn-sm h-next">التالي ${icon('arrowLeft')}</button>
    <button type="button" class="sh-btn sh-btn-primary sh-btn-sm h-live">الحالي</button>`;
  afterEl.insertAdjacentElement('afterend', bar);

  const lbl = bar.querySelector('.h-lbl');
  const prev = bar.querySelector('.h-prev');
  const next = bar.querySelector('.h-next');
  const live = bar.querySelector('.h-live');

  let idx = null;      // null = الوضع الحالي
  let lastLen = -1;

  const moves = () => (getGame().history || []).map((st) => st.move);

  function fenAt(i) {
    const g = new Chess(startFen);
    const ms = moves();
    for (let k = 0; k < i; k++) g.makeMove(ms[k]);
    return g.fen();
  }

  function paint() {
    const n = moves().length;
    const at = idx === null ? n : idx;
    lbl.textContent = n ? `النقلة ${AR(at)} من ${AR(n)}` : 'لسه مفيش نقلات';
    lbl.classList.toggle('is-rev', idx !== null);
    prev.disabled = at <= 0;
    next.disabled = at >= n;
    live.disabled = idx === null;
    if (idx !== null) board.previewFen(fenAt(at), at > 0 ? moves()[at - 1] : null);
  }

  function go(i) {
    const n = moves().length;
    const at = Math.max(0, Math.min(n, i));
    if (at >= n) { idx = null; board.endPreview(); } else { idx = at; }
    paint();
  }

  const here = () => (idx === null ? moves().length : idx);
  prev.addEventListener('click', () => go(here() - 1));
  next.addEventListener('click', () => go(here() + 1));
  live.addEventListener('click', () => go(moves().length));

  paint();

  return {
    /* بعد أي نقلة حقيقية: لو اتلعبت نقلة جديدة بنرجع للوضع الحالي */
    refresh() {
      const n = moves().length;
      if (n !== lastLen) {
        lastLen = n;
        if (idx !== null) { idx = null; board.endPreview(); }
      }
      paint();
    },
    destroy() { board.endPreview(); bar.remove(); },
  };
}
