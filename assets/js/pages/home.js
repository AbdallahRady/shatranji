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
import { QUIZZES } from '../../../data/quizzes.js';

const DEMO = ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Bg4', 'dxe5', 'Bxf3', 'Qxf3', 'dxe5',
  'Bc4', 'Nf6', 'Qb3', 'Qe7', 'Nc3', 'c6', 'Bg5', 'b5', 'Nxb5', 'cxb5',
  'Bxb5+', 'Nbd7', 'O-O-O', 'Rd8', 'Rxd7', 'Rxd7', 'Rd1', 'Qe6', 'Bxd7+', 'Nxd7',
  'Qb8+', 'Nxb8', 'Rd8#'];

/* كمّل من حيث وقفت: نفس منطق الكورسات بس محلي، عشان الصفحات ما تستوردش من بعضها */
const bookOf = (id) => BOOKS.find((b) => b.id === id) || null;
function itDone(it) {
  if (it.t === 'lesson') return store.isDone('lessons', it.id);
  if (it.t === 'puzzle') return store.isDone('puzzles', it.id);
  if (it.t === 'quiz') return store.isDone('quizzes', it.id);
  if (it.t === 'book') {
    const b = bookOf(it.id);
    if (!b) return false;
    return Object.keys((store.get('books', {}) || {})[it.id] || {}).length >= b.chapters.length;
  }
  return it.t === 'link';
}
function itHref(it) {
  if (it.t === 'lesson') return `#/lesson/${it.id}`;
  if (it.t === 'puzzle') return `#/puzzles?p=${it.id}`;
  if (it.t === 'quiz') return `#/quiz/${it.id}`;
  if (it.t === 'book') return `#/book/${it.id}`;
  return it.href || '#/';
}
function itTitle(it) {
  if (it.t === 'lesson') return (LESSONS.find((l) => l.id === it.id) || {}).title || it.id;
  if (it.t === 'puzzle') return (PUZZLES.find((p) => p.id === it.id) || {}).title || it.id;
  if (it.t === 'quiz') return (QUIZZES.find((q) => q.id === it.id) || {}).title || 'كويز';
  if (it.t === 'book') { const b = bookOf(it.id); return b ? b.title : it.id; }
  return it.title || '';
}
function resumeInfo() {
  /* عناصر «خطوة» مش إنجاز حقيقي، فبنستبعدها من العدّ هنا عشان الكارت ما يقولش «خلصت ٢» لحد لسه ما بدأش */
  let best = null;
  let fallback = null;
  for (const c of COURSES) {
    const items = c.units.flatMap((u) => u.items).filter((it) => it.t !== 'link');
    if (!items.length) continue;
    const done = items.filter(itDone).length;
    const nxt = items.find((it) => !itDone(it));
    if (!nxt) continue;
    if (!fallback) fallback = { c, nxt, done, total: items.length };
    if (done > 0 && (!best || done > best.done)) best = { c, nxt, done, total: items.length };
  }
  return best || fallback;
}

export function render(root, ctx) {
  const doneLessons = Object.keys(store.get('lessons', {}) || {}).length;
  const donePuzzles = Object.keys(store.get('puzzles', {}) || {}).length;
  const xp = store.get('xp', 0) || 0;

  const nextLesson = LESSONS.find((l) => !(store.get('lessons', {}) || {})[l.id]) || LESSONS[0];
  const pct = Math.min(100, Math.round(((doneLessons + donePuzzles) / (LESSONS.length + PUZZLES.length)) * 100));
  const idx = [
    ['#/courses', 'الكورسات', `${ar(COURSES.length)} مسارات من الصفر للمتقدم`],
    ['#/play', 'العب', `${ar(BOTS.length)} بوتات من ${ar(BOTS[0].elo)} إلى ${ar(BOTS[BOTS.length - 1].elo)}`],
    ['#/lessons', 'الدروس', `${ar(LESSONS.length)} درس على الرقعة`],
    ['#/puzzles', 'التمارين', `${ar(PUZZLES.length)} مسألة`],
    ['#/openings', 'الافتتاحيات', 'ثماني افتتاحيات بخطط'],
    ['#/analyze', 'التحليل', 'الصق PGN وشوف الغلطات'],
    ['#/library', 'المكتبة', `${ar(BOOKS.length)} كتب مشروحة بالعربي`],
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
  const resume = resumeInfo();
  const chaptersTotal = BOOKS.reduce((a, b) => a + b.chapters.length, 0);
  root.innerHTML = `
  <div class="tb-home">
    <section class="tb-main">
      <div class="tb-stage">
        <span class="tb-tag">مباراة الأوبرا، مورفي ١٨٥٨</span>
        <div id="heroBoard"></div>
        <div class="tb-cap"><span>مورفي ضد أندرسن</span><span class="tb-cap-dots">·</span><span>باريس ١٨٥٨</span><span class="tb-cap-dots">·</span><span>إعادة المباراة نقلات متتابعة</span></div>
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
          ${(dstate.streak || 0) ? `<span class="sh-chip">سلسلة ${ar(dstate.streak)} يوم</span>` : ''}
        </div>
      </div>
      ${resume ? `<div class="tb-resume">
        <small>كمّل من حيث وقفت</small>
        <a class="tb-resume-card" href="${itHref(resume.nxt)}">
          <span class="tb-resume-kind">${resume.c.title}</span>
          <b>${itTitle(resume.nxt)}</b>
          <span class="tb-resume-meta">${resume.done ? `${ar(resume.done)} من ${ar(resume.total)} خلصت` : `${ar(resume.total)} عنصر، ابدأ دلوقتي`}</span>
          <span class="tb-resume-go">${resume.done ? 'كمّل ←' : 'ابدأ ←'}</span>
        </a>
        <div class="sh-bar"><span style="width:${Math.round((resume.done / resume.total) * 100)}%"></span></div>
      </div>` : ''}
      <div class="tb-next">
        <small>الدرس الجاي</small>
        <a href="#/lesson/${nextLesson.id}">${nextLesson.title}</a>
        <div class="sh-bar"><span style="width:${pct}%"></span></div>
        <small class="tb-next-stats"><span>${ar(doneLessons)} من ${ar(LESSONS.length)} درس</span><span>${ar(donePuzzles)} من ${ar(PUZZLES.length)} تمرين</span><span>${xp > 0 ? ar(xp) + ' نقطة' : 'ولا نقطة'}</span></small>
      </div>
      ${dueItems.length ? `<div class="tb-due">
        <small>مستني مراجعة</small>
        ${dueItems.slice(0, 3).map((d) => `<a href="${d.href}"><b>${d.title}</b><span>${d.kind}</span></a>`).join('')}
      </div>` : ''}
      <nav class="tb-index">
        ${idx.map((r) => `<a href="${r[0]}"><b>${r[1]}</b><span>${r[2]}</span></a>`).join('')}
      </nav>
      <div class="tb-stats">
        <span><b>${ar(COURSES.length)}</b> مسار</span>
        <span><b>${ar(BOOKS.length)}</b> كتاب</span>
        <span><b>${ar(chaptersTotal)}</b> فصل</span>
        <span><b>${ar(LESSONS.length)}</b> درس</span>
        <span><b>${ar(PUZZLES.length)}</b> مسألة</span>
      </div>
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
