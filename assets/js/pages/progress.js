/* تقدّمي: النقاط، الإنجازات، وإحصاءات */
import { store } from '../store.js';
import { LESSONS } from '../../../data/lessons.js';
import { PUZZLES } from '../../../data/puzzles.js';
import { BOOKS } from '../../../data/library.js';
import { ring } from '../ui.js';
import { icon } from '../icons.js';

const ACHIEVEMENTS = [
  { id: 'first_lesson', title: 'أول خطوة', desc: 'خلص أول درس', icon: 'sprout', check: (d) => Object.keys(d.lessons || {}).length >= 1 },
  { id: 'five_lessons', title: 'طالب مجتهد', desc: 'خلص 5 دروس', icon: 'book', check: (d) => Object.keys(d.lessons || {}).length >= 5 },
  { id: 'all_lessons', title: 'أساس متين', desc: 'خلص كل الدروس', icon: 'cap', check: (d) => Object.keys(d.lessons || {}).length >= LESSONS.length },
  { id: 'first_puzzle', title: 'عين تكتيكية', desc: 'حل أول تمرين', icon: 'puzzle', check: (d) => Object.keys(d.puzzles || {}).length >= 1 },
  { id: 'ten_puzzles', title: 'صائد المسائل', desc: 'حل 10 تمارين', icon: 'target', check: (d) => Object.keys(d.puzzles || {}).length >= 10 },
  { id: 'first_book', title: 'قارئ', desc: 'خلص أول فصل من كتاب', icon: 'book', check: (d) => Object.values(d.books || {}).some((b) => Object.keys(b).length >= 1) },
  { id: 'first_game', title: 'أول مباراة', desc: 'العب مباراة كاملة', icon: 'play', check: (d) => (d.games || []).length >= 1 },
  { id: 'win_game', title: 'أول فوز', desc: 'اكسب مباراة', icon: 'trophy', check: (d) => (d.games || []).some((g) => (g.result === '1-0' && g.playerColor === 'w') || (g.result === '0-1' && g.playerColor === 'b')) },
  { id: 'xp100', title: '100 نقطة', desc: 'اجمع 100 نقطة', icon: 'flame', check: (d) => (d.xp || 0) >= 100 },
  { id: 'xp500', title: '500 نقطة', desc: 'اجمع 500 نقطة', icon: 'star', check: (d) => (d.xp || 0) >= 500 },
];

export function render(root, ctx) {
  const data = store.all();
  const lessonsDone = Object.keys(data.lessons || {}).length;
  const puzzlesDone = Object.keys(data.puzzles || {}).length;
  const booksDone = Object.values(data.books || {}).reduce((a, b) => a + Object.keys(b).length, 0);
  const chaptersTotal = BOOKS.reduce((a, b) => a + b.chapters.length, 0);
  const games = data.games || [];
  const wins = games.filter((g) => (g.result === '1-0' && g.playerColor === 'w') || (g.result === '0-1' && g.playerColor === 'b')).length;
  const unlocked = ACHIEVEMENTS.filter((a) => { try { return a.check(data); } catch (e) { return false; } });

  root.innerHTML = `
    <h1>تقدّمي</h1>
    <div class="sh-grid sh-grid-4">
      <div class="sh-card" style="text-align:center">
        ${ring(Math.min(100, Math.round((lessonsDone / LESSONS.length) * 100)), 84)}
        <div class="sh-small sh-muted">الدروس</div><b>${lessonsDone} / ${LESSONS.length}</b>
      </div>
      <div class="sh-card" style="text-align:center">
        ${ring(Math.min(100, Math.round((puzzlesDone / PUZZLES.length) * 100)), 84)}
        <div class="sh-small sh-muted">التمارين</div><b>${puzzlesDone} / ${PUZZLES.length}</b>
      </div>
      <div class="sh-card" style="text-align:center">
        ${ring(Math.min(100, Math.round((booksDone / chaptersTotal) * 100)), 84)}
        <div class="sh-small sh-muted">فصول الكتب</div><b>${booksDone} / ${chaptersTotal}</b>
      </div>
      <div class="sh-card" style="text-align:center">
        <div class="sh-card-ico" style="margin:0 auto .4rem">${icon('medal')}</div>
        <div class="sh-small sh-muted">نقاطك</div><b>${data.xp || 0}</b>
      </div>
    </div>

    <div class="sh-card" style="margin-top:1rem">
      <div class="sh-between">
        <b>الإنجازات (${unlocked.length} / ${ACHIEVEMENTS.length})</b>
        <span class="sh-small sh-muted">${games.length} مباراة · ${wins} فوز</span>
      </div>
      <div class="sh-grid sh-grid-4" style="margin-top:.7rem">
        ${ACHIEVEMENTS.map((a) => {
          const has = unlocked.includes(a);
          return `<div style="text-align:center;opacity:${has ? 1 : 0.4}">
            <div class="sh-card-ico" style="margin:0 auto .4rem">${icon(a.icon)}</div>
            <b class="sh-small">${a.title}</b>
            <div class="sh-small sh-muted">${a.desc}</div>
          </div>`;
        }).join('')}
      </div>
    </div>

    <div class="sh-card" style="margin-top:1rem">
      <b>آخر مبارياتك</b>
      ${games.length ? `<div class="sh-grid" style="gap:.4rem;margin-top:.5rem">
        ${games.slice(0, 8).map((g) => `<div class="sh-between sh-small" style="padding:.35rem 0;border-bottom:1px solid var(--line)">
          <span>ضد ${g.bot}</span>
          <span class="sh-chip ${g.result === '1/2-1/2' ? '' : 'brand'}">${g.result}</span>
          <span class="sh-muted">${new Date(g.date).toLocaleDateString('ar-EG')}</span>
        </div>`).join('')}
      </div>` : '<p class="sh-small sh-muted" style="margin:.4rem 0 0">لسه مفيش مباريات. <a href="#/play">ابدأ مباراة</a>.</p>'}
    </div>`;
  return null;
}
