/* التمارين: مسائل متحقق منها بالمحرك، مع مدرّب تفاعلي وجولة سريعة */
import { createTrainer } from '../trainer.js';
import { startDrill } from '../drill.js';
import { setStats, roundInfo, fmtTime } from '../training.js';
import { PUZZLES } from '../../../data/puzzles.js';
import { store } from '../store.js';
import { toast, arabicNumber } from '../ui.js';
import { dailyPuzzle, dailyIndex, markDailySolved, isDailySolvedToday, dailyState, ar } from '../daily.js';
import { icon } from '../icons.js';

export function render(root, ctx) {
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
        <span class="sh-chip brand" id="pzSolved">${arabicNumber(doneCount)} من ${arabicNumber(PUZZLES.length)} محلولة</span>
        <span class="sh-chip" id="pzStreak">سلسلة ${arabicNumber(stats.streak)}</span>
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
              <span class="sh-chip" id="dailyStreak">سلسلة ${ar(dailyState().streak || 0)} يوم</span>
              <button class="sh-btn sh-btn-sm sh-btn-primary" id="dailyBtn">${isDailySolvedToday() ? 'حلّيته — راجعه' : 'حل تمرين النهاردة'}</button>
            </div>
          </div>
        </div>
        <div class="sh-card" style="padding:.8rem">
          <div class="sh-between" style="margin-bottom:.5rem">
            <div class="sh-row">
              <span class="sh-chip" id="pTheme"></span>
              <span class="sh-chip" id="pLevel"></span>
            </div>
            <span class="sh-small sh-muted" id="pIndex"></span>
          </div>
          <div id="pzTrainer"></div>
          <div class="sh-row" style="margin-top:.6rem">
            <button class="sh-btn sh-btn-ghost sh-btn-sm" id="prevBtn">${icon('arrowRight')} السابق</button>
            <button class="sh-btn sh-btn-primary sh-btn-sm" id="nextBtn" style="margin-inline-start:auto">التمرين التالي ${icon('arrowLeft')}</button>
          </div>
        </div>

        <div class="sh-card" style="margin-top:.8rem">
          <div class="sh-between" style="margin-bottom:.5rem">
            <b class="sh-small">كل التمارين</b>
            <button class="sh-btn sh-btn-primary sh-btn-sm" id="roundBtn">${icon('target')} جولة سريعة</button>
          </div>
          <div class="sh-row" style="gap:.35rem;flex-wrap:wrap">
            ${PUZZLES.map((p, i) => `<button class="sh-btn sh-btn-sm ${done[p.id] ? 'sh-btn-primary' : 'sh-btn-ghost'}" data-jump="${i}" title="${p.title}">${i + 1}</button>`).join('')}
          </div>
        </div>
      </div>

      <div>
        <div class="sh-card">
          <h3>إزاي تستفيد؟</h3>
          <ul class="sh-small sh-muted">
            <li>اقرا المطلوب: كش مات، ولا مكسب مادة.</li>
            <li>الغلط مش بيصفّر التمرين — بترجع لنفس الوضع وتجرّب تاني.</li>
            <li>التلميح بيتدرّج: كلام، بعدين القطعة، بعدين المربع.</li>
            <li>لو وقفت، «اعرض الحل» بيلعبها خطوة خطوة مع السبب.</li>
          </ul>
          <hr class="sh-hr" />
          <div class="sh-small sh-muted">
            أطول سلسلة صح: <b>${stats.bestStreak}</b> · الدقة: <b>${stats.attempts ? Math.round((stats.solved / stats.attempts) * 100) : 0}٪</b>
            ${stats.bestTime ? ` · أحسن وقت جولة: <b>${fmtTime(stats.bestTime)}</b>` : ''}
          </div>
        </div>

        <div class="sh-card" style="margin-top:.8rem">
          <h3>دورات التكرار</h3>
          <p class="sh-small sh-muted" style="margin:.3rem 0 .5rem">نفس المجموعة بترجعلك على فترات: بعد يوم، ٣ أيام، أسبوع… لحد ما تشوف الحل من غير حساب.</p>
          <div class="rep-rows">
            <div class="rep-row"><span>الدورات اللي خلصتها</span><b>${round.n}</b></div>
            <div class="rep-row"><span>الدورة الجاية</span><b>${round.n === 0 ? 'ابدأ دلوقتي' : (round.ready ? 'جاهزة' : `بعد ${round.daysLeft} يوم`)}</b></div>
            <div class="rep-row"><span>أحسن وقت</span><b>${round.bestTime ? fmtTime(round.bestTime) : '—'}</b></div>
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
      onSolved: () => {
        if (p.id === dailyPuzzle().id) {
          markDailySolved();
          paintDaily();
        }
        if (store.markDone('puzzles', p.id)) {
          window.dispatchEvent(new Event('sh:xp'));
          toast('+10 نقاط', 'good', 1500);
        }
        refreshChips();
        clearTimeout(autoNext);
        autoNext = setTimeout(() => { if (index === i) go(i + 1); }, 1500);
      },
    };
  }

  let autoNext = null;

  function paintDaily() {
    const d = dailyPuzzle();
    const line = root.querySelector('#dailyLine');
    if (line) line.textContent = `${d.title} · ${d.theme}${isDailySolvedToday() ? ' · خلصته النهاردة' : ''}`;
    const st = root.querySelector('#dailyStreak');
    if (st) st.textContent = `سلسلة ${ar(dailyState().streak || 0)} يوم`;
    const btn = root.querySelector('#dailyBtn');
    if (btn) btn.textContent = isDailySolvedToday() ? 'حلّيته — راجعه' : 'حل تمرين النهاردة';
  }

  function go(i) {
    if (!root.querySelector('#pTheme')) return;   // الصفحة اتغيّرت
    clearTimeout(autoNext);
    index = (i + PUZZLES.length) % PUZZLES.length;
    const p = PUZZLES[index];
    root.querySelector('#pTheme').textContent = p.theme;
    root.querySelector('#pLevel').textContent = p.level === 1 ? 'سهل' : p.level === 2 ? 'متوسط' : 'صعب';
    root.querySelector('#pIndex').textContent = `${arabicNumber(index + 1)} من ${arabicNumber(PUZZLES.length)}`;
    if (trainer) trainer.destroy();
    trainer = createTrainer(host, spec(index));
  }

  function refreshChips() {
    const d = store.get('puzzles', {}) || {};
    const s = setStats('puzzles');
    root.querySelector('#pzSolved').textContent = `${arabicNumber(Object.keys(d).length)} من ${arabicNumber(PUZZLES.length)} محلولة`;
    root.querySelector('#pzStreak').textContent = `سلسلة ${arabicNumber(s.streak)}`;
    root.querySelectorAll('[data-jump]').forEach((b) => {
      const p = PUZZLES[Number(b.dataset.jump)];
      b.className = 'sh-btn sh-btn-sm ' + (d[p.id] ? 'sh-btn-primary' : 'sh-btn-ghost');
    });
  }

  root.querySelector('#nextBtn').addEventListener('click', () => go(index + 1));
  root.querySelector('#prevBtn').addEventListener('click', () => go(index - 1));
  root.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => go(Number(btn.dataset.jump)));
  });
  root.querySelector('#roundBtn').addEventListener('click', () => {
    startDrill({
      title: 'جولة التمارين',
      setId: 'puzzles',
      note: 'كل المسائل ورا بعض. الوقت بيتسجل، والغلط مش بيوقف الجولة.',
      items: PUZZLES.map((p) => ({
        fen: p.fen,
        line: p.solution,
        alternatives: p.alternatives || [],
        prompt: p.hint,
        hint: p.hint,
        explain: p.explain || {},
        success: 'تمام.',
        done: p.title,
      })),
      onFinish: () => { refreshChips(); go(index); },
    });
  });

  root.querySelector('#dailyBtn').addEventListener('click', () => go(dailyIndex()));
  const wantP = ctx && ctx.params && ctx.params.get('p');
  const wantIdx = wantP ? PUZZLES.findIndex((x) => x.id === wantP) : -1;
  go(wantIdx >= 0 ? wantIdx : ctx && ctx.params && ctx.params.get('d') === 'today' ? dailyIndex() : 0);
  paintDaily();
  return null;
}
