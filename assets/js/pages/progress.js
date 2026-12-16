/* تقدّمي: النقاط، الإنجازات، وإحصاءات */
import { store } from '../store.js';
import { LESSONS } from '../../../data/lessons.js';
import { PUZZLES } from '../../../data/puzzles.js';
import { BOOKS } from '../../../data/library.js';
import { ring, arabicNumber as arN } from '../ui.js';
import { icon } from '../icons.js';
import { allNotes } from '../notes.js';
import { COURSES } from '../../../data/courses.js';
import { openBlunderDrill, loadBlunderRows } from '../blunderdrill.js';

const cnt = (o) => Object.keys(o || {}).length;
const chaptersDone = (d) => Object.values(d.books || {}).reduce((a, b) => a + cnt(b), 0);
const booksComplete = (d) => BOOKS.filter((bk) => cnt((d.books || {})[bk.id]) >= bk.chapters.length).length;
const gamesPlayed = (d) => (d.games || []).length;
const gamesWon = (d) => (d.games || []).filter((g) => (g.result === '1-0' && g.playerColor === 'w') || (g.result === '0-1' && g.playerColor === 'b')).length;
const roundsDone = (d) => Object.values(d.train || {}).reduce((a, t) => a + ((t.rounds && t.rounds.n) || 0), 0);
const dailyStreak = (d) => (d.daily || {}).streak || 0;
const notesCount = (d) => cnt(d.notes);
/* نفس منطق «خلصت العنصر ده؟» اللي في صفحة الكورسات، من غير استيراد بين الصفحات */
const itemDone = (it) => {
  if (it.t === 'lesson') return !!(store.get('lessons', {}) || {})[it.id];
  if (it.t === 'puzzle') return !!(store.get('puzzles', {}) || {})[it.id];
  if (it.t === 'quiz') return !!(store.get('quizzes', {}) || {})[it.id];
  if (it.t === 'book') {
    const b = BOOKS.find((x) => x.id === it.id);
    return b ? Object.keys((store.get('books', {}) || {})[it.id] || {}).length >= b.chapters.length : false;
  }
  if (it.t === 'link') return true;
  return false;
};
const coursesComplete = () => COURSES.filter((c) => c.units.flatMap((u) => u.items).every(itemDone)).length;
const unitsComplete = () => COURSES.reduce((a, c) => a + c.units.filter((u) => u.items.every(itemDone)).length, 0);

/* كل إنجاز ليه هدف ورقم حالي — كده نقدر نقول للاعب باقي كام بالظبط */
const ACHIEVEMENTS = [
  { id: 'first_lesson', title: 'أول خطوة', desc: 'خلص أول درس', icon: 'sprout', goal: 1, now: (d) => cnt(d.lessons) },
  { id: 'five_lessons', title: 'طالب مجتهد', desc: 'خلص ٥ دروس', icon: 'book', goal: 5, now: (d) => cnt(d.lessons) },
  { id: 'all_lessons', title: 'أساس متين', desc: 'خلص كل الدروس', icon: 'cap', goal: LESSONS.length, now: (d) => cnt(d.lessons) },
  { id: 'first_puzzle', title: 'عين تكتيكية', desc: 'حل أول تمرين', icon: 'puzzle', goal: 1, now: (d) => cnt(d.puzzles) },
  { id: 'ten_puzzles', title: 'صائد المسائل', desc: 'حل ١٠ تمارين', icon: 'target', goal: 10, now: (d) => cnt(d.puzzles) },
  { id: 'fifty_puzzles', title: 'عين الصقر', desc: 'حل ٥٠ تمرين', icon: 'bolt', goal: 50, now: (d) => cnt(d.puzzles) },
  { id: 'first_book', title: 'قارئ', desc: 'خلص أول فصل من كتاب', icon: 'book', goal: 1, now: chaptersDone },
  { id: 'book_done', title: 'كتاب كامل', desc: 'خلص كتاب لآخره', icon: 'chart', goal: 1, now: booksComplete },
  { id: 'books_three', title: 'مكتبة صغيرة', desc: 'خلص ٣ كتب كاملة', icon: 'trophy', goal: 3, now: booksComplete },
  { id: 'course_done', title: 'مسار كامل', desc: 'خلّص مسار كورس لآخره', icon: 'cap', goal: 1, now: coursesComplete },
  { id: 'units_five', title: 'خمس وحدات', desc: 'خلّص ٥ وحدات كاملة', icon: 'chart', goal: 5, now: unitsComplete },
  { id: 'books_five', title: 'خمس كتب', desc: 'خلّص ٥ كتب كاملة', icon: 'medal', goal: 5, now: booksComplete },
  { id: 'books_seven', title: 'سبع كتب', desc: 'خلّص ٧ كتب كاملة', icon: 'crown', goal: 7, now: booksComplete },
  { id: 'courses_two', title: 'مسارين', desc: 'خلّص مسارين كورس لآخرهم', icon: 'chart', goal: 2, now: coursesComplete },
  { id: 'books_nine', title: 'تسع كتب', desc: 'خلّص ٩ كتب كاملة', icon: 'trophy', goal: 9, now: booksComplete },
  { id: 'courses_three', title: 'تلات مسارات', desc: 'خلّص ٣ مسارات كورس لآخرهم', icon: 'cap', goal: 3, now: coursesComplete },
  { id: 'books_eleven', title: 'حداشر كتاب', desc: 'خلّص ١١ كتاب كاملة', icon: 'medal', goal: 11, now: booksComplete },
  { id: 'courses_four', title: 'أربع مسارات', desc: 'خلّص ٤ مسارات كورس لآخرهم', icon: 'star', goal: 4, now: coursesComplete },
  { id: 'books_thirteen', title: 'تلاتاشر كتاب', desc: 'خلّص ١٣ كتاب كاملة', icon: 'flame', goal: 13, now: booksComplete },
  { id: 'courses_five', title: 'خمس مسارات', desc: 'خلّص ٥ مسارات كورس لآخرهم', icon: 'bolt', goal: 5, now: coursesComplete },
  { id: 'books_fifteen', title: 'خمستاشر كتاب', desc: 'خلّص ١٥ كتاب كاملة', icon: 'target', goal: 15, now: booksComplete },
  { id: 'courses_six', title: 'ست مسارات', desc: 'خلّص ٦ مسارات كورس لآخرهم', icon: 'refresh', goal: 6, now: coursesComplete },
  { id: 'books_seventeen', title: 'سبعتاشر كتاب', desc: 'خلّص ١٧ كتاب كاملة', icon: 'book', goal: 17, now: booksComplete },
  { id: 'courses_seven', title: 'سبع مسارات', desc: 'خلّص ٧ مسارات كورس لآخرهم', icon: 'chart', goal: 7, now: coursesComplete },
  { id: 'books_nineteen', title: 'تسعتاشر كتاب', desc: 'خلّص ١٩ كتاب كاملة', icon: 'cap', goal: 19, now: booksComplete },
  { id: 'courses_eight', title: 'تمانية مسارات', desc: 'خلّص ٨ مسارات كورس لآخرهم', icon: 'trophy', goal: 8, now: coursesComplete },
  { id: 'books_twenty', title: 'عشرين كتاب', desc: 'خلّص ٢٠ كتاب كاملة', icon: 'book', goal: 20, now: booksComplete },
  { id: 'courses_nine', title: 'تسع مسارات', desc: 'خلّص ٩ مسارات كورس لآخرهم', icon: 'bolt', goal: 9, now: coursesComplete },
  { id: 'books_twentyone', title: 'واحد وعشرين كتاب', desc: 'خلّص ٢١ كتاب كاملة', icon: 'medal', goal: 21, now: booksComplete },
  { id: 'courses_ten', title: 'عشر مسارات', desc: 'خلّص ١٠ مسارات كورس لآخرهم', icon: 'star', goal: 10, now: coursesComplete },
  { id: 'books_twentytwo', title: 'اتنين وعشرين كتاب', desc: 'خلّص ٢٢ كتاب كاملة', icon: 'crown', goal: 22, now: booksComplete },
  { id: 'courses_eleven', title: 'حداشر مسار', desc: 'خلّص ١١ مسار كورس لآخرهم', icon: 'trophy', goal: 11, now: coursesComplete },
  { id: 'books_twentythree', title: 'تلاتة وعشرين كتاب', desc: 'خلّص ٢٣ كتاب كاملة', icon: 'book', goal: 23, now: booksComplete },
  { id: 'courses_twelve', title: 'اتناشر مسار', desc: 'خلّص ١٢ مسار كورس لآخرهم', icon: 'medal', goal: 12, now: coursesComplete },
  { id: 'books_twentyfour', title: 'أربعة وعشرين كتاب', desc: 'خلّص ٢٤ كتاب كاملة', icon: 'book', goal: 24, now: booksComplete },
  { id: 'courses_thirteen', title: 'تلاتاشر مسار', desc: 'خلّص ١٣ مسار كورس لآخرهم', icon: 'medal', goal: 13, now: coursesComplete },
  { id: 'books_twentyfive', title: 'خمسة وعشرين كتاب', desc: 'خلّص ٢٥ كتاب كاملة', icon: 'book', goal: 25, now: booksComplete },
  { id: 'courses_fourteen', title: 'أربعتاشر مسار', desc: 'خلّص ١٤ مسار كورس لآخرهم', icon: 'medal', goal: 14, now: coursesComplete },
  { id: 'books_twentysix', title: 'ستة وعشرين كتاب', desc: 'خلّص ٢٦ كتاب كاملة', icon: 'book', goal: 26, now: booksComplete },
  { id: 'courses_fifteen', title: 'خمستاشر مسار', desc: 'خلّص ١٥ مسار كورس لآخرهم', icon: 'medal', goal: 15, now: coursesComplete },
  { id: 'books_twentyseven', title: 'سبعة وعشرين كتاب', desc: 'خلّص ٢٧ كتاب كاملة', icon: 'book', goal: 27, now: booksComplete },
  { id: 'books_twentyeight', title: 'تمانية وعشرين كتاب', desc: 'خلّص ٢٨ كتاب كاملة', icon: 'crown', goal: 28, now: booksComplete },
  { id: 'books_twentynine', title: 'تسعة وعشرين كتاب', desc: 'خلّص ٢٩ كتاب كاملة', icon: 'crown', goal: 29, now: booksComplete },
  { id: 'books_thirty', title: 'تلاتين كتاب', desc: 'خلّص ٣٠ كتاب كاملة', icon: 'crown', goal: 30, now: booksComplete },
  { id: 'books_thirtyone', title: 'واحد وتلاتين كتاب', desc: 'خلّص ٣١ كتاب كاملة', icon: 'crown', goal: 31, now: booksComplete },
  { id: 'books_thirtytwo', title: 'اتنين وتلاتين كتاب', desc: 'خلّص ٣٢ كتاب كاملة', icon: 'crown', goal: 32, now: booksComplete },
  { id: 'courses_sixteen', title: 'ستاشر مسار', desc: 'خلّص ١٦ مسار كورس لآخرهم', icon: 'medal', goal: 16, now: coursesComplete },
  { id: 'courses_seventeen', title: 'سبعتاشر مسار', desc: 'خلّص ١٧ مسار كورس لآخرهم', icon: 'trophy', goal: 17, now: coursesComplete },
  { id: 'courses_eighteen', title: 'تمانتاشر مسار', desc: 'خلّص ١٨ مسار كورس لآخرهم', icon: 'trophy', goal: 18, now: coursesComplete },
  { id: 'courses_nineteen', title: 'تسعتاشر مسار', desc: 'خلّص ١٩ مسار كورس لآخرهم', icon: 'trophy', goal: 19, now: coursesComplete },
  { id: 'courses_twenty', title: 'عشرين مسار', desc: 'خلّص ٢٠ مسار كورس لآخرهم', icon: 'trophy', goal: 20, now: coursesComplete },
  { id: 'courses_twentyone', title: 'واحد وعشرين مسار', desc: 'خلّص ٢١ مسار كورس لآخرهم', icon: 'trophy', goal: 21, now: coursesComplete },
  { id: 'first_game', title: 'أول مباراة', desc: 'العب مباراة كاملة', icon: 'play', goal: 1, now: gamesPlayed },
  { id: 'win_game', title: 'أول فوز', desc: 'اكسب مباراة', icon: 'flag', goal: 1, now: gamesWon },
  { id: 'ten_games', title: 'لاعب منتظم', desc: 'العب ١٠ مباريات', icon: 'dice', goal: 10, now: gamesPlayed },
  { id: 'five_wins', title: 'خمسة فوز', desc: 'اكسب ٥ مباريات', icon: 'crown', goal: 5, now: gamesWon },
  { id: 'drills_ten', title: 'مدمن تدريب', desc: 'خلص ١٠ جولات تدريب', icon: 'refresh', goal: 10, now: roundsDone },
  { id: 'notes_five', title: 'دفتر ملاحظات', desc: 'اكتب ٥ ملاحظات على دروسك', icon: 'book', goal: 5, now: notesCount },
  { id: 'review_fifty', title: 'مراجع ناصح', desc: 'راجع ٥٠ فكرة من كتبك', icon: 'refresh', goal: 50, now: (d) => Object.keys(((d.review || {}).known) || {}).length },
  { id: 'exam_first', title: 'امتحان', desc: 'خلّص أول اختبار مختلط', icon: 'flag', goal: 1, now: (d) => ((d.exam || {}).taken || 0) },
  { id: 'exam_perfect', title: 'عشرة من عشرة', desc: 'جبت ١٠ من ١٠ في اختبار مختلط', icon: 'crown', goal: 10, now: (d) => ((d.exam || {}).best || 0) },
  { id: 'daily_three', title: 'روتين يومي', desc: 'حل تمرين النهاردة ٣ أيام ورا بعض', icon: 'clock', goal: 3, now: dailyStreak },
  { id: 'daily_week', title: 'أسبوع كامل', desc: 'حل تمرين النهاردة ٧ أيام ورا بعض', icon: 'clock', goal: 7, now: dailyStreak },
  { id: 'weekly_first', title: 'تمرين الأسبوع', desc: 'حل تمرين الأسبوع', icon: 'flag', goal: 1, now: (d) => ((d.weekly || {}).total || 0) },
  { id: 'xp100', title: '١٠٠ نقطة', desc: 'اجمع ١٠٠ نقطة', icon: 'flame', goal: 100, now: (d) => d.xp || 0 },
  { id: 'xp500', title: '٥٠٠ نقطة', desc: 'اجمع ٥٠٠ نقطة', icon: 'star', goal: 500, now: (d) => d.xp || 0 },
  { id: 'xp1500', title: '١٥٠٠ نقطة', desc: 'اجمع ١٥٠٠ نقطة', icon: 'medal', goal: 1500, now: (d) => d.xp || 0 },
];

export function render(root, ctx) {
  const blunderRows = loadBlunderRows();
  const data = store.all();
  const lessonsDone = cnt(data.lessons);
  const puzzlesDone = cnt(data.puzzles);
  const booksDone = chaptersDone(data);
  const chaptersTotal = BOOKS.reduce((a, b) => a + b.chapters.length, 0);
  const games = data.games || [];
  const wins = gamesWon(data);

  /* المكتبة بالسلاسل: كل سلسلة كام كتاب وكام فصل اتخلص */
  const seriesMap = new Map();
  for (const bk of BOOKS) {
    const name = bk.series || 'كتب';
    const cur = seriesMap.get(name) || { name, books: 0, booksDone: 0, ch: 0, chDone: 0 };
    cur.books++;
    cur.ch += bk.chapters.length;
    const got = Math.min(cnt((data.books || {})[bk.id]), bk.chapters.length);
    cur.chDone += got;
    if (got >= bk.chapters.length) cur.booksDone++;
    seriesMap.set(name, cur);
  }
  const seriesRows = [...seriesMap.values()].sort((a, b) => b.books - a.books);

  const rows = ACHIEVEMENTS.map((a) => {
    let n = 0;
    try { n = a.now(data) || 0; } catch (e) { n = 0; }
    const done = n >= a.goal;
    return { ...a, n: Math.min(n, a.goal), done, ratio: Math.min(1, n / a.goal) };
  });
  const unlocked = rows.filter((a) => a.done);
  const next = rows.filter((a) => !a.done).sort((x, y) => y.ratio - x.ratio)[0];

  const notes = Object.entries(allNotes()).map(([k, text]) => {
    if (k.startsWith('lesson:')) {
      const l = LESSONS.find((x) => x.id === k.slice(7));
      return { title: l ? l.title : k, href: '#/lesson/' + k.slice(7), text };
    }
    if (k.startsWith('book:')) {
      const [, bid, cid] = k.split(':');
      const bk = BOOKS.find((x) => x.id === bid);
      const ch = bk && bk.chapters.find((c) => c.id === cid);
      return { title: (bk ? bk.title : bid) + (ch ? '، ' + ch.title : ''), href: `#/book/${bid}/${cid}`, text };
    }
    return { title: k, href: '#/', text };
  });

  /* اللي محتاج شغل: أنواع التمارين اللي فيها غلطات + تدريبات النهاية اللي اتلعبت وما اتكسبتش (كله من بيانات المتصفح) */
  const wrongIds = Object.keys(store.get('pzWrong', {}) || {});
  const wrongByTheme = {};
  wrongIds.forEach((id) => {
    const pz = PUZZLES.find((x) => x.id === id);
    if (!pz) return;
    wrongByTheme[pz.theme] = (wrongByTheme[pz.theme] || 0) + 1;
  });
  const weakThemes = Object.entries(wrongByTheme).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const drillStats = store.get('playposStats', {}) || {};
  const drillsPlayed = Object.values(drillStats).filter((r) => r && r.p > 0).length;
  const drillsWon = Object.values(drillStats).filter((r) => r && r.w > 0).length;
  const drillsLeft = Math.max(0, drillsPlayed - drillsWon);

  root.innerHTML = `
    <h1>تقدّمي</h1>
    <div class="sh-stats-row">
      <div class="sh-card sh-stat-tile">
        <span class="sh-stat-num">${arN(lessonsDone)}</span>
        <span class="sh-stat-label">الدروس</span>
        <span class="sh-stat-sub">من ${arN(LESSONS.length)}</span>
        <div class="sh-bar"><span style="width:${Math.min(100, Math.round((lessonsDone / LESSONS.length) * 100))}%"></span></div>
      </div>
      <div class="sh-card sh-stat-tile">
        <span class="sh-stat-num">${arN(puzzlesDone)}</span>
        <span class="sh-stat-label">التمارين</span>
        <span class="sh-stat-sub">من ${arN(PUZZLES.length)}</span>
        <div class="sh-bar"><span style="width:${Math.min(100, Math.round((puzzlesDone / PUZZLES.length) * 100))}%"></span></div>
      </div>
      <div class="sh-card sh-stat-tile">
        <span class="sh-stat-num">${arN(booksDone)}</span>
        <span class="sh-stat-label">فصول الكتب</span>
        <span class="sh-stat-sub">من ${arN(chaptersTotal)}</span>
        <div class="sh-bar"><span style="width:${Math.min(100, Math.round((booksDone / chaptersTotal) * 100))}%"></span></div>
      </div>
      <div class="sh-card sh-stat-tile">
        ${(data.xp || 0) > 0
          ? `<span class="sh-stat-num">${arN(data.xp)}</span>
        <span class="sh-stat-label">نقاطك</span>
        <span class="sh-stat-sub">نقطة</span>`
          : `<span class="sh-stat-num sh-stat-words">ولا نقطة</span>
        <span class="sh-stat-label">نقاطك</span>`}
      </div>
    </div>

    <div class="sh-card" style="margin-top:1rem">
      <div class="sh-between" style="margin-bottom:.5rem">
        <b>اللي محتاج شغل</b>
        ${(weakThemes.length + (drillsLeft ? 1 : 0) + (blunderRows.length ? 1 : 0)) ? `<span class="sh-chip">${arN(weakThemes.length + (drillsLeft ? 1 : 0) + (blunderRows.length ? 1 : 0))}</span>` : ''}
      </div>
      ${weakThemes.length || drillsLeft || blunderRows.length ? `<div class="wk-list">
        ${weakThemes.map(([th, n]) => `<a class="wk-row" href="#/puzzles?t=${encodeURIComponent(th)}">
          <b>${th}</b>
          <span>${arN(n)} ${n === 1 ? 'مسألة غلط' : 'مسائل غلط'} في النوع ده</span>
          <span class="wk-go">راجع ←</span>
        </a>`).join('')}
        ${blunderRows.length ? `<a class="wk-row" href="#/analyze" data-bd="1">
          <b>تدريب على الغلطات</b>
          <span>${arN(blunderRows.length)} ${blunderRows.length === 1 ? 'موضع' : 'مواضع'} من آخر تحليل ليك</span>
          <span class="wk-go">اتدرّب ←</span>
        </a>` : ''}
        ${drillsLeft ? `<a class="wk-row" href="#/play">
          <b>تدريب النهايات</b>
          <span>${arN(drillsLeft)} ${drillsLeft === 1 ? 'تدريب لعبته وما كسبتوش' : 'تدريبات لعبتها وما كسبتهاش'}</span>
          <span class="wk-go">العب ←</span>
        </a>` : ''}
      </div>` : `<p class="sh-small sh-muted" style="margin:.2rem 0 0">لسه مفيش بيانات كفاية. حلّ تمارين والعب تدريب نهاية، والكارت ده هيقولك إيه اللي محتاج ترجع له.</p>`}
    </div>

    <div class="sh-card" style="margin-top:1rem">
      <div class="sh-between" style="margin-bottom:.5rem">
        <b>المكتبة بالسلاسل</b>
        <a class="sh-small" href="#/library">افتح المكتبة</a>
      </div>
      ${seriesRows.map((r) => `
        <div style="padding:.45rem 0;border-bottom:1px solid var(--line)">
          <div class="sh-between" style="gap:.5rem">
            <b class="sh-small">${r.name}</b>
            <span class="sh-small sh-muted">${arN(r.booksDone)} من ${arN(r.books)} كتاب · ${arN(r.chDone)} من ${arN(r.ch)} فصل</span>
          </div>
          <div class="sh-bar" style="margin-top:.3rem"><span style="width:${Math.round((r.chDone / Math.max(1, r.ch)) * 100)}%"></span></div>
        </div>`).join('')}
    </div>

    <div class="sh-card" style="margin-top:1rem">
      <div class="sh-between">
        <b>الإنجازات (${arN(unlocked.length)} من ${arN(ACHIEVEMENTS.length)})</b>
        <span class="sh-small sh-muted">${games.length ? `${arN(games.length)} مباراة · ${wins ? arN(wins) + ' فوز' : 'ولا فوز'}` : 'لسه ما لعبتش ولا مباراة'}</span>
      </div>
      ${next ? `
      <div class="ach-next">
        <div class="sh-card-ico">${icon(next.icon)}</div>
        <div style="flex:1">
          <div class="sh-between" style="gap:.5rem">
            <b class="sh-small">أقرب إنجاز: ${next.title}</b>
            <span class="sh-chip">باقي ${arN(next.goal - next.n)}</span>
          </div>
          <div class="sh-small sh-muted">${next.desc}</div>
          <div class="sh-bar" style="margin-top:.35rem"><span style="width:${Math.round(next.ratio * 100)}%"></span></div>
        </div>
      </div>` : '<p class="sh-small sh-muted" style="margin:.5rem 0 0">خلصت كل الإنجازات. عاش يا بطل.</p>'}
      <button type="button" class="sh-btn sh-btn-ghost sh-btn-sm ach-more" id="achToggle" aria-expanded="false" aria-controls="achAll">
        ${icon('trophy')} <span class="ach-more-t">كل الإنجازات (${arN(unlocked.length)} من ${arN(ACHIEVEMENTS.length)})</span>
      </button>
      <div class="sh-grid sh-grid-4 ach-all" id="achAll" style="margin-top:.9rem" hidden>
        ${rows.filter((a) => !next || a.id !== next.id).map((a) => `<div class="ach-tile${a.done ? '' : ' is-locked'}" style="text-align:center">
            <div class="sh-card-ico" style="margin:0 auto .4rem">${icon(a.icon)}</div>
            <b class="sh-small">${a.title}</b>
            <div class="sh-small sh-muted">${a.desc}</div>
            ${a.done ? '' : `<div class="sh-bar" style="margin-top:.35rem"><span style="width:${Math.round(a.ratio * 100)}%"></span></div>
              <div class="sh-small sh-muted">${a.n > 0 ? `${arN(a.n)} من ${arN(a.goal)}` : `الهدف ${arN(a.goal)}`}</div>`}
          </div>`).join('')}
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
    </div>

    <div class="sh-card" style="margin-top:1.2rem">
      <div class="sh-between"><b>ملاحظاتي</b>${notes.length ? `<span class="sh-chip">${arN(notes.length)}</span>` : ''}</div>
      ${notes.length ? `<div class="nt-list">${notes.map((n) => `<a href="${n.href}"><b>${n.title}</b><span>${n.text.slice(0, 90)}${n.text.length > 90 ? '…' : ''}</span></a>`).join('')}</div>` : '<p class="sh-small sh-muted" style="margin:.4rem 0 0">مفيش ملاحظات لسه. أي درس أو فصل فيه مربع «ملاحظاتي» بيتحفظ لوحده.</p>'}
    </div>`;

  const achToggle = root.querySelector('#achToggle');
  const achAll = root.querySelector('#achAll');
  if (achToggle && achAll) {
    achToggle.addEventListener('click', () => {
      const open = achAll.hasAttribute('hidden');
      if (open) achAll.removeAttribute('hidden'); else achAll.setAttribute('hidden', '');
      achToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      const lbl = achToggle.querySelector('.ach-more-t');
      if (lbl) lbl.textContent = open
        ? 'اقفل القائمة'
        : `كل الإنجازات (${arN(unlocked.length)} من ${arN(ACHIEVEMENTS.length)})`;
      if (!open) achToggle.scrollIntoView({ block: 'center' });
    });
  }

  const bdRow = root.querySelector('[data-bd]');
  if (bdRow) {
    bdRow.addEventListener('click', (e) => {
      e.preventDefault();
      openBlunderDrill(blunderRows, {});
    });
  }
}
