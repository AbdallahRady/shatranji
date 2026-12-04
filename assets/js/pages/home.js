/* الصفحة الرئيسية */
import { Board } from '../board.js';
import { Chess, START_FEN } from '../engine.js';
import { store } from '../store.js';
import { LESSONS } from '../../../data/lessons.js';
import { PUZZLES } from '../../../data/puzzles.js';
import { BOOKS } from '../../../data/library.js';
import { BOTS } from '../../../data/bots.js';
import { COACHES } from '../../../data/coaches.js';
import { icon } from '../icons.js';
import { COURSES } from '../../../data/courses.js';
import { dailyPuzzle, dailyState, isDailySolvedToday, ar } from '../daily.js';
import { roundInfo } from '../training.js';

const DEMO = ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Bg4', 'dxe5', 'Bxf3', 'Qxf3', 'dxe5',
  'Bc4', 'Nf6', 'Qb3', 'Qe7', 'Nc3', 'c6', 'Bg5', 'b5', 'Nxb5', 'cxb5',
  'Bxb5+', 'Nbd7', 'O-O-O', 'Rd8', 'Rxd7', 'Rxd7', 'Rd1', 'Qe6', 'Bxd7+', 'Nxd7',
  'Qb8+', 'Nxb8', 'Rd8#'];

export function render(root, ctx) {
  const doneLessons = Object.keys(store.get('lessons', {}) || {}).length;
  const donePuzzles = Object.keys(store.get('puzzles', {}) || {}).length;
  const xp = store.get('xp', 0) || 0;

  const nextLesson = LESSONS.find((l) => !(store.get('lessons', {}) || {})[l.id]) || LESSONS[0];
  const pct = Math.min(100, Math.round(((doneLessons + donePuzzles) / (LESSONS.length + PUZZLES.length)) * 100));
  const idx = [
    ['#/courses', 'الكورسات', `${COURSES.length} مسارات من الصفر للمتقدم`],
    ['#/play', 'العب', `${BOTS.length} بوتات من ${BOTS[0].elo} إلى ${BOTS[BOTS.length - 1].elo}`],
    ['#/lessons', 'الدروس', `${LESSONS.length} درس على الرقعة`],
    ['#/puzzles', 'التمارين', `${PUZZLES.length} مسألة`],
    ['#/openings', 'الافتتاحيات', 'ثماني افتتاحيات بخطط'],
    ['#/analyze', 'التحليل', 'الصق PGN وشوف الغلطات'],
    ['#/library', 'المكتبة', `${BOOKS.length} كتب مشروحة بالعربي`],
    ['#/engine', 'المحرك', 'التقييم والبحث بالتفصيل'],
  ];
  // المراجعة: مجموعات التكرار اللي دورها النهاردة
  const dueItems = [];
  const pzRound = roundInfo('puzzles');
  if (pzRound.n > 0 && pzRound.ready) dueItems.push({ title: 'التمارين', href: '#/puzzles', kind: 'جولة تمارين' });
  Object.entries(store.get('books', {}) || {}).forEach(([bid, chs]) => {
    const book = BOOKS.find((b) => b.id === bid);
    if (!book) return;
    Object.keys(chs || {}).forEach((cid) => {
      const r = roundInfo(`book:${bid}:${cid}`);
      if (r.n > 0 && r.ready) {
        const ch = book.chapters.find((c) => c.id === cid);
        dueItems.push({ title: ch ? ch.title : cid, href: `#/book/${bid}/${cid}`, kind: book.title });
      }
    });
  });

  const daily = dailyPuzzle();
  const dstate = dailyState();
  const dailyDone = isDailySolvedToday();
  root.innerHTML = `
  <div class="tb-home">
    <section class="tb-main">
      <div class="tb-stage">
        <span class="tb-tag">مباراة الأوبرا، مورفي ١٨٥٨</span>
        <div id="heroBoard"></div>
        <div class="tb-cap"><span>مورفي — أندرسن</span><span class="tb-cap-dots">·</span><span>باريس ١٨٥٨</span><span class="tb-cap-dots">·</span><span>إعادة المباراة نقلات متتابعة</span></div>
      </div>
    </section>
    <aside class="tb-side">
      <h1 class="tb-h1">شطرنجي</h1>
      <p class="tb-sub">تعلّم الشطرنج بالعربي: العب، حل، حلّل.</p>
      <div class="tb-actions">
        <a class="sh-btn sh-btn-primary" href="#/play">مباراة جديدة</a>
        <a class="sh-btn" href="#/puzzles">تمرين</a>
      </div>
      <div class="tb-daily">
        <div class="tb-daily-txt">
          <small>تمرين النهاردة</small>
          <a href="#/puzzles?d=today">${daily.title}</a>
          <span class="sh-small sh-muted">${daily.theme} · ${daily.level === 1 ? 'سهل' : daily.level === 2 ? 'متوسط' : 'صعب'}</span>
        </div>
        <div class="tb-daily-row">
          <span class="sh-chip ${dailyDone ? 'brand' : ''}">${dailyDone ? 'حلّيته النهاردة' : 'لسه محلّتوش'}</span>
          <span class="sh-chip">سلسلة ${ar(dstate.streak || 0)} يوم</span>
        </div>
      </div>
      <div class="tb-next">
        <small>الدرس الجاي</small>
        <a href="#/lesson/${nextLesson.id}">${nextLesson.title}</a>
        <div class="sh-bar"><span style="width:${pct}%"></span></div>
        <small>${doneLessons} من ${LESSONS.length} درس · ${donePuzzles} من ${PUZZLES.length} تمرين · ${xp} نقطة</small>
      </div>
      ${dueItems.length ? `<div class="tb-due">
        <small>مستني مراجعة</small>
        ${dueItems.slice(0, 3).map((d) => `<a href="${d.href}"><b>${d.title}</b><span>${d.kind}</span></a>`).join('')}
      </div>` : ''}
      <nav class="tb-index">
        ${idx.map((r) => `<a href="${r[0]}"><b>${r[1]}</b><span>${r[2]}</span></a>`).join('')}
      </nav>
    </aside>
  </div>
  `;

  // رقعة العرض
  const host = root.querySelector('#heroBoard');
  const game = new Chess();
  const board = new Board(host, { game, interactive: false, playerColor: 'none', showCoords: false });
  let i = 0;
  const playNext = () => {
    if (i >= DEMO.length) {
      i = 0;
      game.load(START_FEN);
      board.lastMove = null;
      board.render();
      return;
    }
    const mv = game.sanToMove(DEMO[i]);
    if (!mv) { i = DEMO.length; return; }
    game.makeMove(mv);
    board.lastMove = { from: mv.from, to: mv.to };
    board.render();
    i++;
  };
  const timer = setInterval(playNext, 1500);
  return () => clearInterval(timer);
}
