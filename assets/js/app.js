/* التطبيق: التوجيه، الشريط العلوي، والإعدادات */
import { store } from './store.js';
import { sounds } from './sounds.js';
import { toast, arabicNumber, closeAllModals } from './ui.js';
import { icon } from './icons.js';
import { Chess } from './engine.js';
import { Board } from './board.js';
import { voStart } from './voice.js';

import * as home from './pages/home.js';
import * as play from './pages/play.js';
import * as lessons from './pages/lessons.js';
import * as puzzles from './pages/puzzles.js';
import * as analyze from './pages/analyze.js';
import * as learn from './pages/learn.js';
import * as coaches from './pages/coaches.js';
import * as engineLab from './pages/enginelab.js';
import * as progress from './pages/progress.js';
import * as courses from './pages/courses.js';
import * as quiz from './pages/quiz.js';
import * as search from './pages/search.js';
import * as review from './pages/review.js';
import * as exam from './pages/exam.js';
import * as room from './pages/room.js';
import * as games from './pages/games.js';

const ROUTES = [
  { path: '/', title: 'الرئيسية', page: home },
  { path: '/play', title: 'العب', page: play },
  { path: '/room', title: 'غرفة', page: room },
  { path: '/courses', title: 'الكورسات', page: courses },
  { path: '/lessons', title: 'الدروس', page: lessons },
  { path: '/puzzles', title: 'التمارين', page: puzzles },
  { path: '/analyze', title: 'التحليل', page: analyze },
  { path: '/games', title: 'ماتشاتي', page: games },
  { path: '/openings', title: 'الافتتاحيات', page: { render: learn.openingsPage } },
  { path: '/library', title: 'المكتبة', page: { render: learn.libraryPage } },
  { path: '/review', title: 'مراجعة', page: review },
  { path: '/exam', title: 'اختبار', page: exam },
  { path: '/coaches', title: 'المدربون', page: coaches },
  { path: '/engine', title: 'المحرك', page: engineLab },
  { path: '/progress', title: 'تقدّمي', page: progress },
  { path: '/search', title: 'بحث', page: search },
];

const app = document.getElementById('app');
let cleanup = null;

/* التنقل: ٨ عناصر أساسية في الشريط والباقي في قائمة «المزيد» عشان الشريط ميزحمش */
const NAV_MAIN = ['/', '/play', '/room', '/courses', '/lessons', '/puzzles', '/library', '/progress'];
const navLink = (r) => `<a href="#${r.path}" data-path="${r.path}">${r.title}</a>`;

function buildNav() {
  const nav = document.getElementById('nav');
  const main = ROUTES.filter((r) => NAV_MAIN.includes(r.path));
  const more = ROUTES.filter((r) => !NAV_MAIN.includes(r.path));
  nav.innerHTML = main.map(navLink).join('') +
    `<div class="sh-nav-more">
      <button type="button" class="sh-nav-more-btn" aria-expanded="false" aria-controls="navMore">المزيد
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      <div class="sh-nav-more-list" id="navMore">${more.map(navLink).join('')}</div>
    </div>`;
  const moreBox = nav.querySelector('.sh-nav-more');
  const moreBtn = nav.querySelector('.sh-nav-more-btn');
  const setMore = (o) => { if (!moreBox || !moreBtn) return; moreBox.classList.toggle('open', o); moreBtn.setAttribute('aria-expanded', String(o)); };
  if (moreBtn) {
    moreBtn.addEventListener('click', (e) => { e.stopPropagation(); setMore(!moreBox.classList.contains('open')); });
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMore(false); });
    document.addEventListener('click', (e) => { if (!e.target.closest('.sh-nav-more')) setMore(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMore(false); });
    window.addEventListener('hashchange', () => setMore(false));
  }
  const acts = document.querySelector('.sh-top-actions');
  if (acts && !document.getElementById('navBtn')) {
    const btn = document.createElement('button');
    btn.id = 'navBtn'; btn.type = 'button'; btn.className = 'sh-icon-btn sh-nav-btn';
    btn.setAttribute('aria-controls', 'nav'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>القايمة</span>';
    acts.insertBefore(btn, acts.firstChild);
    const setOpen = (o) => { document.body.classList.toggle('nav-open', o); btn.setAttribute('aria-expanded', String(o)); };
    btn.addEventListener('click', () => setOpen(!document.body.classList.contains('nav-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    document.addEventListener('click', (e) => { if (document.body.classList.contains('nav-open') && !e.target.closest('#nav, #navBtn')) setOpen(false); });
    window.addEventListener('hashchange', () => setOpen(false));
  }
}

function setActive(path) {
  document.querySelectorAll('#nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.path === path);
    if (a.dataset.path === path) { try { const n = a.parentElement; n.scrollLeft += a.getBoundingClientRect().left + a.offsetWidth / 2 - (n.getBoundingClientRect().left + n.clientWidth / 2); } catch (e) {} }
  });
  const moreBtn = document.querySelector('.sh-nav-more-btn');
  if (moreBtn) moreBtn.classList.toggle('active', !!document.querySelector('#nav .sh-nav-more-list a.active'));
}

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, query] = raw.split('?');
  const params = new URLSearchParams(query || '');
  return { path, params };
}

function route() {
  const { path, params } = parseHash();
  const match = ROUTES.find((r) => r.path === path) ||
    (path.startsWith('/lesson/') ? { page: lessons, path: '/lessons' } : null) ||
    (path.startsWith('/course/') ? { page: courses, path: '/courses' } : null) ||
    (path.startsWith('/quiz/') ? { page: quiz, path: '/courses' } : null) ||
    (path.startsWith('/room/') ? { page: room, path: '/room' } : null) ||
    (path.startsWith('/book/') ? { page: { render: learn.libraryPage }, path: '/library' } : null) ||
    (path.startsWith('/opening/') ? { page: { render: learn.openingsPage }, path: '/openings' } : null) ||
    { page: home, path: '/' };

  closeAllModals();
  if (typeof cleanup === 'function') { try { cleanup(); } catch (e) {} }
  cleanup = null;
  app.innerHTML = '';
  setActive(match.path);
  window.scrollTo({ top: 0, behavior: 'instant' });
  try {
    cleanup = match.page.render(app, { path, params, navigate });
  } catch (err) {
    console.error(err);
    app.innerHTML = `<div class="sh-card"><div class="sh-alert is-error">
      <span class="sh-alert-icon" aria-hidden="true">!</span>
      <div class="sh-alert-body">
        <p class="sh-alert-title">حصل خطأ والصفحة ما اشتغلتش</p>
        <p class="sh-muted">مشكلة من عندنا مش منك. جرّب تاني، ولو فضلت حدّث الصفحة. باقي الموقع شغال عادي.</p>
        <div class="sh-alert-actions">
          <button class="sh-btn sh-btn-primary sh-btn-sm" id="errRetry" type="button">جرّب تاني</button>
          <a class="sh-btn sh-btn-sm" href="#/">الرئيسية</a>
        </div>
      </div>
    </div></div>`;
    const errRetry = app.querySelector('#errRetry');
    if (errRetry) errRetry.addEventListener('click', () => route());
  }
}

export function navigate(to) {
  if (location.hash === '#' + to) route();
  else location.hash = to;
}

function applyTheme() {
  const theme = store.get('settings.theme', 'light');
  document.documentElement.dataset.theme = theme;
  document.getElementById('themeBtn').innerHTML = theme === 'dark' ? icon('moon') : icon('sun');
}

function applySound() {
  const on = sounds.isEnabled();
  document.getElementById('soundBtn').innerHTML = on ? icon('sound') : icon('mute');
}

function updateXp() {
  const xp = store.get('xp', 0) || 0;
  const btn = document.getElementById('xpBtn');
  btn.innerHTML = xp > 0 ? `${icon('medal')}<span>${arabicNumber(xp)}</span>` : icon('medal');
  btn.title = xp > 0 ? `نقاطك: ${arabicNumber(xp)}` : 'نقاطك: لسه ما جمعتش ولا نقطة';
}

document.getElementById('themeBtn').addEventListener('click', () => {
  const next = store.get('settings.theme', 'light') === 'dark' ? 'light' : 'dark';
  store.set('settings.theme', next);
  applyTheme();
});

document.getElementById('soundBtn').addEventListener('click', () => {
  const next = !sounds.isEnabled();
  sounds.setEnabled(next);
  applySound();
  if (next) sounds.click();
});

document.getElementById('xpBtn').addEventListener('click', () => {
  const xp = store.get('xp', 0) || 0;
  const lessonsDone = Object.keys(store.get('lessons', {}) || {}).length;
  const puzzlesDone = Object.keys(store.get('puzzles', {}) || {}).length;
  const bits = [xp > 0 ? `نقاطك ${arabicNumber(xp)}` : 'لسه ما جمعتش نقط'];
  if (lessonsDone > 0) bits.push(`دروس ${arabicNumber(lessonsDone)}`);
  if (puzzlesDone > 0) bits.push(`تمارين ${arabicNumber(puzzlesDone)}`);
  toast(bits.join(' · '), 'info', 3200);
});

window.addEventListener('hashchange', route);
voStart();
window.addEventListener('sh:xp', updateXp);
window.addEventListener('sh:sound', applySound);

buildNav();
applyTheme();
applySound();
updateXp();
route();

/* أدوات مشتركة للصفحات */
export function makeBoard(container, opts = {}) {
  return new Board(container, opts);
}
export function newGame(fen) { return new Chess(fen); }
