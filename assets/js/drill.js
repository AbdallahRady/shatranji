/* جولة تدريب: سلسلة تمارين ورا بعض، بمؤقت وسلسلة نجاح وشاشة نتيجة */
import { createTrainer } from './trainer.js';
import { setStats, completeRound, roundInfo, fmtTime, daysLabel } from './training.js';
import { sounds } from './sounds.js';
import { icon } from './icons.js';
import { toast } from './ui.js';

export function startDrill(opts) {
  const items = opts.items || [];
  if (!items.length) { toast('مفيش تمارين في المجموعة دي.', 'info'); return null; }
  const setId = opts.setId || 'drill';
  const before = roundInfo(setId);

  const wrap = document.createElement('div');
  wrap.className = 'drill';
  wrap.innerHTML = `
    <div class="drill-box" role="dialog" aria-modal="true">
      <header class="drill-head">
        <b class="drill-title">${opts.title || 'جولة تدريب'}</b>
        <div class="drill-stats">
          <span class="drill-stat" data-s="idx">٠ / ${items.length}</span>
          <span class="drill-stat" data-s="time">0:00</span>
          <span class="drill-stat drill-streak" data-s="streak">سلسلة: ولا واحدة</span>
          <button type="button" class="drill-close" aria-label="اقفل">×</button>
        </div>
      </header>
      <div class="drill-bar"><span></span></div>
      <div class="drill-body"></div>
      <div class="drill-foot">
        <span class="sh-small sh-muted drill-hintline">${opts.note || 'حل التمارين بالترتيب. الغلط مش بيوقف الجولة.'}</span>
        <button type="button" class="sh-btn sh-btn-ghost sh-btn-sm drill-skip">تخطي ${icon('arrowLeft')}</button>
      </div>
    </div>`;
  document.body.appendChild(wrap);

  const body = wrap.querySelector('.drill-body');
  const bar = wrap.querySelector('.drill-bar span');
  const idxEl = wrap.querySelector('[data-s="idx"]');
  const timeEl = wrap.querySelector('[data-s="time"]');
  const streakEl = wrap.querySelector('[data-s="streak"]');
  const skipBtn = wrap.querySelector('.drill-skip');

  const st = { i: 0, solved: 0, tries: 0, streak: 0, bestStreak: 0, t0: Date.now(), timer: null, trainer: null, done: false };
  const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

  function paint() {
    idxEl.textContent = `${ar(Math.min(st.i + 1, items.length))} من ${ar(items.length)}`;
    bar.style.width = `${Math.round((st.i / items.length) * 100)}%`;
    /* «سلسلة ٠» كانت بتحط الصفر لوحده جنب كلمة */
    streakEl.textContent = st.streak ? `سلسلة ${ar(st.streak)}` : 'سلسلة: ولا واحدة';
    streakEl.classList.toggle('hot', st.streak >= 3);
    timeEl.textContent = fmtTime((Date.now() - st.t0) / 1000);
  }

  st.timer = setInterval(() => {
    if (st.done) return;
    timeEl.textContent = fmtTime((Date.now() - st.t0) / 1000);
  }, 500);

  function mount(i) {
    st.i = i;
    paint();
    if (i >= items.length) { finish(); return; }
    const it = items[i];
    body.innerHTML = `<div class="drill-item"></div>`;
    st.trainer = createTrainer(body.querySelector('.drill-item'), {
      ...it,
      setId,
      onAttempt: (ok) => {
        if (ok) {
          /* بلاغ للصفحة إن العنصر ده اتحل (مراجعة الغلطات بتشيله من القايمة) */
          if (opts.onItemSolved) { try { opts.onItemSolved(i, it); } catch (e) {} }
          st.solved += 1;
          st.streak += 1;
          st.bestStreak = Math.max(st.bestStreak, st.streak);
          if (st.streak > 0 && st.streak % 3 === 0) sounds.streak();
        } else {
          st.tries += 1;
          st.streak = 0;
        }
        paint();
      },
      onSolved: () => {
        setTimeout(() => { if (!st.done) mount(st.i + 1); }, 900);
      },
    });
  }

  function finish() {
    if (st.done) return;
    st.done = true;
    clearInterval(st.timer);
    const secs = Math.round((Date.now() - st.t0) / 1000);
    const prevBest = setStats(setId).bestTime;
    const total = items.length;
    const acc = st.solved + st.tries > 0 ? Math.round((st.solved / (st.solved + st.tries)) * 100) : 0;
    const round = completeRound(setId, secs);
    sounds.finish();
    bar.style.width = '100%';
    skipBtn.style.display = 'none';
    const stars = acc >= 90 ? 3 : acc >= 70 ? 2 : 1;
    body.innerHTML = `
      <div class="drill-result">
        <div class="drill-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
        <h3>خلصت الجولة</h3>
        <div class="drill-grid">
          <div><b>${st.solved === 0 ? 'ولا مسألة' : `${ar(st.solved)} من ${ar(total)}`}</b><span>${st.solved === 0 ? 'محلولة' : 'محلول'}</span></div>
          <div><b>${acc === 0 ? 'ولا مسألة' : `${ar(acc)}٪`}</b><span>${acc === 0 ? 'صح' : 'دقة'}</span></div>
          <div><b>${fmtTime(secs)}</b><span>الوقت</span></div>
          <div><b>${st.bestStreak ? `${ar(st.bestStreak)} يوم` : 'ولا يوم'}</b><span>أطول سلسلة</span></div>
        </div>
        <p class="sh-small sh-muted">دي الدورة رقم ${ar(round.n)}. الدورة الجاية بعد ${daysLabel(round.daysLeft || round.nextGap)}${prevBest && secs < prevBest ? '، ده أحسن وقت ليك!' : ''}.</p>
        <div class="sh-row" style="justify-content:center;margin-top:.8rem">
          <button type="button" class="sh-btn sh-btn-primary drill-again">دورة تانية</button>
          <button type="button" class="sh-btn sh-btn-ghost drill-exit">اقفل</button>
        </div>
      </div>`;
    body.querySelector('.drill-again').addEventListener('click', () => {
      st.done = false; st.i = 0; st.solved = 0; st.tries = 0; st.streak = 0; st.bestStreak = 0; st.t0 = Date.now();
      skipBtn.style.display = '';
      st.timer = setInterval(() => { if (st.done) return; timeEl.textContent = fmtTime((Date.now() - st.t0) / 1000); }, 500);
      mount(0);
    });
    body.querySelector('.drill-exit').addEventListener('click', close);
    if (opts.onFinish) opts.onFinish({ solved: st.solved, total, secs, acc, round });
  }

  function close() {
    st.done = true;
    clearInterval(st.timer);
    if (st.trainer && st.trainer.destroy) st.trainer.destroy();
    wrap.remove();
    document.removeEventListener('keydown', onKey);
    if (opts.onClose) opts.onClose();
  }

  function onKey(e) { if (e.key === 'Escape') close(); }

  wrap.querySelector('.drill-close').addEventListener('click', close);
  skipBtn.addEventListener('click', () => { st.streak = 0; st.tries += 1; mount(st.i + 1); });
  document.addEventListener('keydown', onKey);

  mount(0);
  return { close, stats: st };
}

/* بناء عناصر جولة من بيانات كتاب أو درس */
export function itemsFromChapter(ch) {
  const out = [];
  (ch.sections || []).forEach((sec, i) => {
    if (!sec.try) return;
    out.push({
      fen: sec.try.fen,
      line: sec.try.solution || [],
      alternatives: sec.try.alternatives || [],
      prompt: sec.try.prompt,
      hint: sec.try.hint,
      success: sec.try.success,
      explain: sec.try.explain || {},
      label: `تمرين ${i + 1}`,
    });
  });
  if (ch.task) {
    out.push({
      fen: ch.task.fen,
      line: ch.task.solution || [],
      alternatives: ch.task.alternatives || [],
      prompt: ch.task.prompt,
      hint: ch.task.hint,
      success: ch.task.success,
      explain: ch.task.explain || {},
      label: 'التمرين الأخير',
    });
  }
  return out;
}
