/* التمارين: مسائل متحقق منها بالمحرك، مع مدرّب تفاعلي وجولة سريعة */
import { createTrainer } from '../trainer.js';
import { startDrill } from '../drill.js';
import { setStats, roundInfo, fmtTime } from '../training.js';
import { PUZZLES } from '../../../data/puzzles.js';
import { store } from '../store.js';
import { toast, arabicNumber } from '../ui.js';
import { dailyPuzzle, dailyIndex, markDailySolved, isDailySolvedToday, dailyState, ar, weeklyPuzzle, weeklyIndex, markWeeklySolved, isWeeklySolved, weekKey } from '../daily.js';
import { icon } from '../icons.js';

/* عدد المسائل المحتاجة مراجعة بصياغة سليمة: واحد واتنين بالكلام */
function wrongPhrase(n) {
  if (n === 1) return 'مسألة محتاجة مراجعة';
  if (n === 2) return 'مسألتين محتاجين مراجعة';
  if (n <= 10) return `${arabicNumber(n)} مسائل محتاجة مراجعة`;
  return `${arabicNumber(n)} مسألة محتاجة مراجعة`;
}

const wrongMap = () => store.get('pzWrong', {}) || {};
function setWrong(id, on) {
  const w = wrongMap();
  if (on) w[id] = true; else delete w[id];
  store.set('pzWrong', w);
  return Object.keys(w).length;
}

export function render(root, ctx) {
  const themes = [...new Set(PUZZLES.map((p) => p.theme))];
  const done = store.get('puzzles', {}) || {};
  const doneCount = Object.keys(done).length;
  const stats = setStats('puzzles');
  const round = roundInfo('puzzles');

  root.innerHTML = `
    <div class="sh-between" style="margin-bottom:1rem">
      <div>
        <h1 style="margin-bottom:.2rem">التمارين والمسائل</h1>
        <p class="sh-muted sh-small" style="margin:0">كل حل متحقق منه بالمحرك. بتلعب على الرقعة، وبتاخد رد فعل فوري على كل نقلة.</p>
      </div>
      <div class="sh-row" style="gap:.35rem">
        <span class="sh-chip" id="pzStreak">${stats.streak ? `سلسلة المسائل ${arabicNumber(stats.streak)}` : 'سلسلة المسائل: لسه ما بدأتش'}</span>
      </div>
    </div>

    <div class="sh-split">
      <div>
        <div class="sh-card sh-daily" style="padding:.7rem .8rem;margin-bottom:.8rem">
          <div class="sh-between" style="gap:.6rem;flex-wrap:wrap">
            <div>
              <b class="sh-small">تمرين النهاردة</b>
              <div class="sh-small sh-muted" id="dailyLine"></div>
            </div>
            <div class="sh-row" style="gap:.35rem">
              <span class="sh-chip" id="dailyStreak">${(dailyState().streak || 0) ? `سلسلة التدريب ${ar(dailyState().streak || 0)} يوم` : 'سلسلة التدريب: لسه ما بدأتش'}</span>
              <button class="sh-btn sh-btn-sm sh-btn-primary" id="dailyBtn">${isDailySolvedToday() ? 'حلّيته، راجعه' : 'حل تمرين النهاردة'}</button>
            </div>
          </div>
        </div>
        <div class="sh-card sh-daily" style="padding:.7rem .8rem;margin-bottom:.8rem">
          <div class="sh-between" style="gap:.6rem;flex-wrap:wrap">
            <div>
              <b class="sh-small">تمرين الأسبوع</b>
              <div class="sh-small sh-muted" id="weekLine"></div>
            </div>
            <div class="sh-row" style="gap:.35rem">
              <span class="sh-chip" id="weekNum"></span>
              <span class="sh-chip" id="weekTag"></span>
              <button class="sh-btn sh-btn-sm sh-btn-ghost" id="weekBtn">${isWeeklySolved() ? 'حلّيته، راجعه' : 'افتح تمرين الأسبوع'}</button>
            </div>
          </div>
        </div>
        <div class="sh-section-title" style="margin:1.4rem 0 .4rem">
          <h2 style="font-size:1.05rem">مسائل للتمرين</h2>
        </div>
        <p class="sh-small sh-muted" id="pzBrowseLabel" style="margin:0 0 .6rem"></p>
        <div class="sh-card" style="padding:.8rem">
          <div class="pz-bar">
            <div class="sh-row">
              <span class="sh-chip" id="pTheme"></span>
              <span class="sh-chip" id="pLevel"></span>
            </div>
            <div class="sh-row pz-pager">
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="prevBtn">${icon('arrowRight')} تمرين قبله</button>
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="randomBtn">${icon('dice')} عشوائي</button>
              <button class="sh-btn sh-btn-primary sh-btn-sm" id="nextBtn">تمرين بعده ${icon('arrowLeft')}</button>
            </div>
          </div>
          <div id="pzTrainer"></div>
        </div>

        <div class="sh-card" style="margin-top:.8rem">
          <div class="sh-between" style="margin-bottom:.5rem">
            <b class="sh-small">كل التمارين</b>
            <div class="sh-row pz-round-bar">
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="wrongBtn">راجع غلطاتك</button>
              <button class="sh-btn sh-btn-ghost sh-btn-sm" id="filterRoundBtn">${icon('refresh')} <span id="frLabel">جولة على الظاهر</span></button>
              <button class="sh-btn sh-btn-primary sh-btn-sm" id="roundBtn">${icon('target')} جولة سريعة</button>
            </div>
          </div>
          <div class="pz-filter">
            <button class="pz-f is-on" data-lv="0">الكل</button>
            <button class="pz-f" data-lv="1">سهل</button>
            <button class="pz-f" data-lv="2">متوسط</button>
            <button class="pz-f" data-lv="3">صعب</button>
            <button class="pz-f" data-lv="x" id="onlyWrong">اللي غلطت فيه</button>
          </div>
          <div class="pz-filter" id="pzThemes">
            <button class="pz-f is-on" data-th="">كل الأنواع</button>
            ${themes.map((t) => `<button class="pz-f" data-th="${t}" title="${arabicNumber(PUZZLES.filter((p) => p.theme === t).length)} تمرين">${t} <span class="pz-n">${arabicNumber(PUZZLES.filter((p) => p.theme === t).length)}</span></button>`).join('')}
          </div>
          <div class="sh-row pz-grid" id="pzGrid">
            ${PUZZLES.map((p, i) => `<button class="sh-btn sh-btn-sm ${done[p.id] ? 'sh-btn-primary' : 'sh-btn-ghost'}" data-jump="${i}" data-lvl="${p.level}" data-theme="${p.theme}" title="${p.title}">${arabicNumber(i + 1)}</button>`).join('')}
          </div>
          <div class="sh-small sh-muted" id="pzCount" style="margin-top:.5rem"></div>
          <div id="pzEmpty" hidden></div>
        </div>
      </div>

      <div>
        <div class="sh-card">
          <h3>إزاي تستفيد؟</h3>
          <ul class="sh-small sh-muted">
            <li>اقرا المطلوب: كش مات، ولا مكسب مادة.</li>
            <li>الغلط مش بيصفّر التمرين، بترجع لنفس الوضع وتجرّب تاني.</li>
            <li>التلميح بيتدرّج: كلام، بعدين القطعة، بعدين المربع.</li>
            <li>لو وقفت، «اعرض الحل» بيلعبها خطوة خطوة مع السبب.</li>
          </ul>
          <hr class="sh-hr" />
          <div class="sh-small sh-muted">
            ${stats.attempts ? `أطول سلسلة صح: <b>${arabicNumber(stats.bestStreak)}</b> · الدقة: <b>${arabicNumber(Math.round((stats.solved / stats.attempts) * 100))}٪</b>` : 'لسه ما حلّيتش ولا تمرين'}
            ${stats.bestTime ? ` · أحسن وقت جولة: <b>${fmtTime(stats.bestTime)}</b>` : ''}
          </div>
        </div>

        <div class="sh-card" style="margin-top:.8rem">
          <h3>تقدّمك حسب النوع</h3>
          <p class="sh-small sh-muted" style="margin:.3rem 0 .5rem">مرتّب من الأقل حلّاً. دوس على النوع عشان تتمرّن عليه.</p>
          <div id="pzThemeStats"></div>
        </div>

        <div class="sh-card" style="margin-top:.8rem">
          <h3>دورات التكرار</h3>
          <p class="sh-small sh-muted" style="margin:.3rem 0 .5rem">نفس المجموعة بترجعلك على فترات: بعد يوم، ٣ أيام، أسبوع… لحد ما تشوف الحل من غير حساب.</p>
          <div class="rep-rows">
            <div class="rep-row"><span>الدورات اللي خلصتها</span><b>${round.n ? arabicNumber(round.n) : 'ولا دورة'}</b></div>
            <div class="rep-row"><span>الدورة الجاية</span><b>${round.n === 0 ? 'ابدأ دلوقتي' : (round.ready ? 'جاهزة' : `بعد ${round.daysLeft} يوم`)}</b></div>
            <div class="rep-row"><span>أحسن وقت</span><b>${round.bestTime ? fmtTime(round.bestTime) : 'لسه'}</b></div>
          </div>
        </div>
      </div>
    </div>`;

  const host = root.querySelector('#pzTrainer');
  let index = 0;
  let trainer = null;

  function spec(i) {
    const p = PUZZLES[i];
    return {
      setId: 'puzzles',
      fen: p.fen,
      line: p.solution,
      alternatives: p.alternatives || [],
      prompt: p.hint,
      hint: p.hint,
      explain: p.explain || {},
      success: p.type === 'mate2' ? 'السلسلة كاملة صح.' : 'تمام، ده الحل.',
      done: p.title,
      onAttempt: (ok) => {
        if (!ok) { setWrong(p.id, true); paintFilter(); }
      },
      onSolved: () => {
        setWrong(p.id, false);
        if (p.id === dailyPuzzle().id) {
          markDailySolved();
          paintDaily();
        }
        if (p.id === weeklyPuzzle().id) {
          markWeeklySolved();
          paintWeek();
        }
        if (store.markDone('puzzles', p.id)) {
          window.dispatchEvent(new Event('sh:xp'));
          toast(`+${arabicNumber(10)} نقاط`, 'good', 1500);
        }
        refreshChips();
        clearTimeout(autoNext);
        autoNext = setTimeout(() => { if (index === i && !root.querySelector('.tr-walk')) step(1); }, 1500);
      },
    };
  }

  let autoNext = null;

  /* عنوان المسألة المولّدة بيكون «<النوع> <رقم>»، فطبع النوع بعده كان بيكرّر نفسه */
  const themeSuffix = (title, theme) => {
    const norm = (x) => String(x || '').replace(/\s*[0-9\u0660-\u0669]+\s*$/, '').trim();
    const t = norm(title), th = norm(theme);
    if (!th) return '';
    /* لو النوع نفسه موجود جوه العنوان، طبعه تاني بيبقى تكرار */
    return t.includes(th) ? '' : ` · ${theme}`;
  };

  function paintDaily() {
    const d = dailyPuzzle();
    const line = root.querySelector('#dailyLine');
    if (line) line.textContent = `${d.title}${themeSuffix(d.title, d.theme)}${isDailySolvedToday() ? ' · خلصته النهاردة' : ''}`;
    const st = root.querySelector('#dailyStreak');
    if (st) st.textContent = (dailyState().streak || 0) ? `سلسلة التدريب ${ar(dailyState().streak || 0)} يوم` : 'سلسلة التدريب: لسه ما بدأتش';
    const btn = root.querySelector('#dailyBtn');
    if (btn) btn.textContent = isDailySolvedToday() ? 'حلّيته، راجعه' : 'حل تمرين النهاردة';
  }

  function paintWeek() {
    const w = weeklyPuzzle();
    const line = root.querySelector('#weekLine');
    const m = String(w.title || '').match(/^(.*?)\s*([0-9٠-٩]+)\s*$/);
    const base = m ? m[1] : (w.title || '');
    const num = m ? m[2] : '';
    if (line) line.textContent = `${base}${themeSuffix(base, w.theme)}${isWeeklySolved() ? ' · خلصته الأسبوع ده' : ''}`;
    const numEl = root.querySelector('#weekNum');
    if (numEl) { numEl.textContent = num ? `مسألة ${ar(num)}` : ''; numEl.hidden = !num; }
    const tag = root.querySelector('#weekTag');
    if (tag) tag.textContent = `أسبوع ${ar(weekKey().split('-W')[1])}`;
    const btn = root.querySelector('#weekBtn');
    if (btn) btn.textContent = isWeeklySolved() ? 'حلّيته، راجعه' : 'افتح تمرين الأسبوع';
  }

  function go(i) {
    if (!root.querySelector('#pTheme')) return;   // الصفحة اتغيّرت
    clearTimeout(autoNext);
    index = (i + PUZZLES.length) % PUZZLES.length;
    const p = PUZZLES[index];
    root.querySelector('#pTheme').textContent = p.theme;
    root.querySelector('#pLevel').textContent = p.level === 1 ? 'سهل' : p.level === 2 ? 'متوسط' : 'صعب';
    const pIdx = root.querySelector('#pIndex');
    if (pIdx) pIdx.textContent = `${arabicNumber(index + 1)} من ${arabicNumber(PUZZLES.length)}`;
    const browseLabel = root.querySelector('#pzBrowseLabel');
    if (browseLabel) browseLabel.textContent = `من قائمة المسائل · المسألة ${arabicNumber(index + 1)} من ${arabicNumber(PUZZLES.length)}`;
    if (trainer) trainer.destroy();
    trainer = createTrainer(host, spec(index));
  }

  /* تقدّم كل نوع: كام اتحل من كام، والأقل حلّاً الأول */
  function paintThemeStats() {
    const host2 = root.querySelector('#pzThemeStats');
    if (!host2) return;
    const d = store.get('puzzles', {}) || {};
    const rows = themes.map((t) => {
      const items = PUZZLES.filter((p) => p.theme === t);
      const got = items.filter((p) => d[p.id]).length;
      return { t, total: items.length, got, pct: items.length ? Math.round((got / items.length) * 100) : 0 };
    }).sort((a, b) => (a.got / a.total) - (b.got / b.total) || b.total - a.total);
    host2.innerHTML = rows.map((r) => `<button type="button" class="pz-th-row" data-th="${r.t}" title="${arabicNumber(r.got)} من ${arabicNumber(r.total)}"><span class="pz-th-name">${r.t}</span><span class="pz-th-bar"><i style="width:${r.pct}%"></i></span><span class="pz-th-n">${arabicNumber(r.got)}/${arabicNumber(r.total)}</span></button>`).join('');
  }

  function refreshChips() {
    const d = store.get('puzzles', {}) || {};
    const s = setStats('puzzles');
    const solvedEl = root.querySelector('#pzSolved');
    if (solvedEl) solvedEl.textContent = `${arabicNumber(Object.keys(d).length)} من ${arabicNumber(PUZZLES.length)} محلولة`;
    const streakEl = root.querySelector('#pzStreak');
    if (streakEl) streakEl.textContent = s.streak ? `سلسلة المسائل ${arabicNumber(s.streak)}` : 'سلسلة المسائل: لسه ما بدأتش';
    root.querySelectorAll('[data-jump]').forEach((b) => {
      const p = PUZZLES[Number(b.dataset.jump)];
      b.className = 'sh-btn sh-btn-sm ' + (d[p.id] ? 'sh-btn-primary' : 'sh-btn-ghost');
    });
    paintFilter();
    paintThemeStats();
  }

  root.querySelector('#nextBtn').addEventListener('click', () => step(1));
  root.querySelector('#randomBtn').addEventListener('click', () => {
    const list = visibleList();
    if (list.length < 2) { toast('محتاج فلتر فيه أكتر من تمرين واحد.', 'info'); return; }
    const d = store.get('puzzles', {}) || {};
    const pool = list.filter((i) => i !== index);
    const fresh = pool.filter((i) => !d[PUZZLES[i].id]);
    const arr = fresh.length ? fresh : pool;
    go(arr[Math.floor(Math.random() * arr.length)]);
  });
  root.querySelector('#pzThemeStats').addEventListener('click', (e) => {
    const btn = e.target.closest ? e.target.closest('[data-th]') : null;
    if (!btn) return;
    filterTheme = btn.dataset.th || '';
    filterWrong = false;
    root.querySelector('#onlyWrong').classList.remove('is-on');
    root.querySelectorAll('#pzThemes [data-th]').forEach((b) => b.classList.toggle('is-on', b.dataset.th === filterTheme));
    paintFilter();
    const list = visibleList();
    if (list.length) go(list.indexOf(index) >= 0 ? index : list[0]);
    if (host && host.scrollIntoView) host.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
  root.querySelector('#prevBtn').addEventListener('click', () => step(-1));
  root.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => go(Number(btn.dataset.jump)));
  });
  root.querySelector('#roundBtn').addEventListener('click', () => {
    /* «جولة سريعة» كانت بتفتح الـ٥٤٢ مسألة كلهم — بقت ٨ مسائل عشوائية من الظاهر */
    const pool = visibleList().slice();
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const pick = pool.slice(0, 8);
    if (!pick.length) { toast('مفيش تمارين بالفلاتر دي.', 'info'); return; }
    startDrill({
      title: `جولة سريعة · ${arabicNumber(pick.length)} مسائل`,
      setId: 'puzzles',
      note: `${arabicNumber(pick.length)} مسائل عشوائية من اللي ظاهر. الوقت بيتسجل، والغلط مش بيوقف الجولة.`,
      items: pick.map((i) => ({
        fen: PUZZLES[i].fen,
        line: PUZZLES[i].solution,
        alternatives: PUZZLES[i].alternatives || [],
        prompt: PUZZLES[i].hint,
        hint: PUZZLES[i].hint,
        explain: PUZZLES[i].explain || {},
        success: 'تمام.',
        done: PUZZLES[i].title,
      })),
      onFinish: () => { refreshChips(); go(index); },
    });
  });

  let filterLv = 0;
  let filterWrong = false;
  let filterTheme = '';

  /* قايمة الأرقام الظاهرة حسب الفلاتر — التنقل (التالي/السابق) بيمشي عليها */
  function visibleList() {
    const w = wrongMap();
    return PUZZLES.map((p, i) => i).filter((i) => {
      const p = PUZZLES[i];
      if (filterLv && p.level !== filterLv) return false;
      if (filterTheme && p.theme !== filterTheme) return false;
      if (filterWrong && !w[p.id]) return false;
      return true;
    });
  }

  function step(dir) {
    const list = visibleList();
    if (!list.length) { toast('مفيش تمارين بالفلاتر دي. غيّر الفلتر.', 'info'); return; }
    const at = list.indexOf(index);
    if (at < 0) {
      /* التمرين الحالي مش في الفلتر: نروح لأقرب واحد في اتجاه التنقل بدل ما نرجع لأول واحد كل مرة */
      const next = dir > 0 ? list.find((i) => i > index) : list.slice().reverse().find((i) => i < index);
      go(next !== undefined ? next : (dir > 0 ? list[0] : list[list.length - 1]));
      return;
    }
    go(list[(at + dir + list.length) % list.length]);
  }
  function paintFilter() {
    const w = wrongMap();
    let shown = 0;
    root.querySelectorAll('[data-jump]').forEach((b) => {
      const p = PUZZLES[Number(b.dataset.jump)];
      const ok = (!filterLv || p.level === filterLv) && (!filterTheme || p.theme === filterTheme) && (!filterWrong || w[p.id]);
      b.hidden = !ok;
      if (ok) shown++;
    });
    const c = root.querySelector('#pzCount');
    if (c) c.textContent = shown === 0
      ? `مفيش ولا مسألة بالفلاتر دي من ${arabicNumber(PUZZLES.length)}`
      : `${arabicNumber(shown)} من ${arabicNumber(PUZZLES.length)} ظاهرين${filterTheme ? ` · ${filterTheme}` : ''}${Object.keys(w).length ? ` · ${wrongPhrase(Object.keys(w).length)}` : ''}`;
    /* شبكة فاضية من غير أي كلام كانت بتسيب مساحة مقفولة من غير تفسير */
    const em = root.querySelector('#pzEmpty');
    if (em) {
      em.hidden = shown !== 0;
      em.innerHTML = shown === 0
        ? `<div class="sh-empty pz-empty"><p style="margin:0 0 .5rem">مفيش مسائل بالفلاتر دي. جرّب مستوى تاني، أو شيل فلتر النوع.</p><button class="sh-btn sh-btn-sm sh-btn-ghost" id="pzClear" type="button">شيل الفلاتر</button></div>`
        : '';
    }
    const fl = root.querySelector('#frLabel');
    const fb = root.querySelector('#filterRoundBtn');
    if (fl) fl.textContent = `جولة على الظاهر (${arabicNumber(shown)})`;
    if (fb) fb.disabled = shown === 0;
    const wb = root.querySelector('#wrongBtn');
    if (wb) {
      const n = Object.keys(w).length;
      wb.textContent = n ? `راجع غلطاتك (${arabicNumber(n)})` : 'مفيش غلطات';
      wb.disabled = !n;
    }
  }
  root.querySelectorAll('.pz-f[data-lv]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.lv;
      if (v === 'x') {
        filterWrong = !filterWrong;
        if (filterWrong) filterLv = 0;
        btn.classList.toggle('is-on', filterWrong);
        root.querySelectorAll('.pz-f[data-lv]:not(#onlyWrong)').forEach((b) => b.classList.toggle('is-on', filterWrong ? b.dataset.lv === '0' : b.dataset.lv === String(filterLv)));
      }
      else {
        filterLv = Number(v); filterWrong = false;
        root.querySelectorAll('.pz-f[data-lv]').forEach((b) => b.classList.toggle('is-on', b === btn));
        root.querySelector('#onlyWrong').classList.remove('is-on');
      }
      paintFilter();
    });
  });
  root.querySelectorAll('#pzThemes [data-th]').forEach((btn) => {
    btn.addEventListener('click', () => {
      filterTheme = btn.dataset.th || '';
      root.querySelectorAll('#pzThemes [data-th]').forEach((b) => b.classList.toggle('is-on', b === btn));
      paintFilter();
    });
  });
  root.querySelector('#pzEmpty').addEventListener('click', (e) => {
    if (!e.target.closest('#pzClear')) return;
    filterLv = 0; filterTheme = ''; filterWrong = false;
    root.querySelectorAll('.pz-f[data-lv]').forEach((b) => b.classList.toggle('is-on', b.dataset.lv === '0'));
    root.querySelectorAll('#pzThemes [data-th]').forEach((b) => b.classList.toggle('is-on', !b.dataset.th));
    paintFilter();
  });
  root.querySelector('#filterRoundBtn').addEventListener('click', () => {
    const list = visibleList();
    if (!list.length) { toast('مفيش تمارين بالفلاتر دي.', 'info'); return; }
    const bits = [filterTheme || 'كل الأنواع'];
    if (filterLv) bits.push(['', 'سهل', 'متوسط', 'صعب'][filterLv]);
    if (filterWrong) bits.push('غلطاتك');
    startDrill({
      title: `جولة: ${bits.join(' · ')}`,
      setId: 'puzzles',
      note: 'المسائل الظاهرة بس، بالفلتر اللي انت مختاره.',
      items: list.map((i) => {
        const p = PUZZLES[i];
        return {
          fen: p.fen, line: p.solution, alternatives: p.alternatives || [],
          prompt: p.hint, hint: p.hint, explain: p.explain || {},
          success: 'تمام.', done: p.title,
        };
      }),
      onFinish: () => { paintFilter(); refreshChips(); go(index); },
    });
  });

  root.querySelector('#wrongBtn').addEventListener('click', () => {
    const w = wrongMap();
    const items = PUZZLES.filter((p) => w[p.id]);
    if (!items.length) { toast('مفيش غلطات محفوظة. كمّل تمارين.', 'info'); return; }
    startDrill({
      title: 'مراجعة الغلطات',
      setId: 'puzzles',
      note: 'التمارين اللي غلطت فيها. لو حليتها، بتخرج من القايمة.',
      items: items.map((p) => ({
        id: p.id,
        fen: p.fen, line: p.solution, alternatives: p.alternatives || [],
        prompt: p.hint, hint: p.hint, explain: p.explain || {},
        success: 'تمام.', done: p.title,
      })),
      /* الوعد كان «لو حليتها بتخرج من القايمة» وكانت بتفضل فيها */
      onItemSolved: (i, it) => { if (it && it.id) setWrong(it.id, false); },
      onFinish: () => { paintFilter(); refreshChips(); go(index); },
    });
  });

  root.querySelector('#dailyBtn').addEventListener('click', () => go(dailyIndex()));
  root.querySelector('#weekBtn').addEventListener('click', () => go(weeklyIndex()));
  const wantP = ctx && ctx.params && ctx.params.get('p');
  const wantT = ctx && ctx.params ? ctx.params.get('t') : null;
  const wantIdx = wantP ? PUZZLES.findIndex((x) => x.id === wantP) : -1;
  /* ?t=<النوع> بيفتح الصفحة على نوع معيّن، عشان لينكات «اللي محتاج شغل» توصل للتمرين الصح */
  if (wantT && themes.includes(wantT)) {
    filterTheme = wantT;
    root.querySelectorAll('#pzThemes [data-th]').forEach((b) => b.classList.toggle('is-on', b.dataset.th === filterTheme));
    const first = visibleList()[0];
    go(wantIdx >= 0 ? wantIdx : first != null ? first : 0);
  } else {
    go(wantIdx >= 0 ? wantIdx : ctx && ctx.params && ctx.params.get('d') === 'today' ? dailyIndex() : 0);
  }
  paintDaily();
  paintWeek();
  paintFilter();
  paintThemeStats();
  return null;
}
