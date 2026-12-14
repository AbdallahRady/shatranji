/* الكورسات: مسارات مرتّبة (دروس + تمارين + كويزات) */
import { COURSES, courseById } from '../../../data/courses.js';
import { LESSONS } from '../../../data/lessons.js';
import { PUZZLES } from '../../../data/puzzles.js';
import { QUIZZES } from '../../../data/quizzes.js';
import { BOOKS } from '../../../data/library.js';
import { store } from '../store.js';
import { arabicNumber } from '../ui.js';

const lessonTitle = (id) => (LESSONS.find((l) => l.id === id) || {}).title || id;
const puzzleTitle = (id) => (PUZZLES.find((p) => p.id === id) || {}).title || id;
const quizTitle = (id) => (QUIZZES.find((q) => q.id === id) || {}).title || id;
const bookOf = (id) => BOOKS.find((b) => b.id === id) || null;

export function itemTitle(it) {
  if (it.t === 'lesson') return lessonTitle(it.id);
  if (it.t === 'puzzle') return puzzleTitle(it.id);
  if (it.t === 'quiz') return quizTitle(it.id);
  if (it.t === 'book') return bookOf(it.id) ? bookOf(it.id).title : it.id;
  return it.title || '';
}

export function itemHref(it) {
  if (it.t === 'lesson') return `#/lesson/${it.id}`;
  if (it.t === 'puzzle') return `#/puzzles?p=${it.id}`;
  if (it.t === 'quiz') return `#/quiz/${it.id}`;
  if (it.t === 'book') return `#/book/${it.id}`;
  return it.href || '#/';
}

export function itemDone(it) {
  if (it.t === 'lesson') return store.isDone('lessons', it.id);
  if (it.t === 'puzzle') return store.isDone('puzzles', it.id);
  if (it.t === 'quiz') return store.isDone('quizzes', it.id);
  if (it.t === 'book') {
    const b = bookOf(it.id);
    if (!b) return false;
    const ch = Object.keys((store.get('books', {}) || {})[it.id] || {}).length;
    return ch >= b.chapters.length;
  }
  /* عناصر «خطوة» هي لينكات للتحليل أو المحرك، مفيش علامة إنجاز ليها، فبنعتبرها متخطّية
     عشان المسار يقدر يوصل ١٠٠٪ والزرار ما يعلّقش عليها */
  if (it.t === 'link') return true;
  return false;
}

const KIND = { lesson: 'درس', puzzle: 'تمرين', quiz: 'كويز', book: 'كتاب', link: 'خطوة' };

export function courseProgress(c) {
  const items = c.units.flatMap((u) => u.items);
  const done = items.filter(itemDone).length;
  return { done, total: items.length, pct: items.length ? Math.round((done / items.length) * 100) : 0 };
}

export function nextItem(c) {
  for (const u of c.units) for (const it of u.items) if (!itemDone(it)) return it;
  return null;
}

export function render(root, ctx) {
  const m = (ctx.path || '').match(/^\/course\/([\w-]+)$/);
  if (m) return courseView(root, m[1]);
  return courseList(root);
}

function courseList(root) {
  root.innerHTML = `
    <h1>الكورسات</h1>
    <p class="sh-muted">مسار مرتّب بدل ما تلف على الدروس. كل وحدة فيها شرح على الرقعة، تمارين بإيدك، وكويز في الآخر. خلّص وحدة وانتقل للي بعدها.</p>
    <div class="sh-grid sh-grid-2 cr-list">
      ${COURSES.map((c) => {
        const p = courseProgress(c);
        const nxt = nextItem(c);
        return `<div class="sh-card cr-card">
          <div class="cr-head">
            <span class="sh-chip brand">${c.level}</span>
            <span class="sh-chip">${arabicNumber(c.units.length)} وحدات</span>
            <span class="sh-chip">~${arabicNumber(c.minutes)} دقيقة</span>
          </div>
          <h3>${c.title}</h3>
          <p class="sh-small sh-muted">${c.blurb}</p>
          <div class="sh-bar"><span style="width:${p.pct}%"></span></div>
          <div class="sh-between" style="margin-top:.5rem;gap:.5rem;flex-wrap:wrap">
            <small class="sh-muted">${p.done > 0 ? `خلصت ${arabicNumber(p.done)} من ${arabicNumber(p.total)}` : 'لسه ما بدأتش'}</small>
            <a class="sh-btn sh-btn-sm ${p.done ? '' : 'sh-btn-primary'}" href="#/course/${c.id}">
              ${p.done === 0 ? 'ابدأ المسار' : p.done === p.total ? 'راجع المسار' : 'كمّل'}
            </a>
          </div>
          ${nxt ? `<div class="cr-next sh-small sh-muted">الجاي: ${itemTitle(nxt)}</div>` : ''}
        </div>`;
      }).join('')}
    </div>
  `;
}

function courseView(root, id) {
  const c = courseById(id);
  const p = courseProgress(c);
  const nxt = nextItem(c);
  root.innerHTML = `
    <a class="sh-small sh-muted" href="#/courses">→ كل الكورسات</a>
    <h1 style="margin:.4rem 0 .2rem">${c.title}</h1>
    <div class="sh-row" style="gap:.35rem;flex-wrap:wrap;margin-bottom:.5rem">
      <span class="sh-chip brand">${c.level}</span>
      <span class="sh-chip">${arabicNumber(c.units.length)} وحدات</span>
      <span class="sh-chip">${arabicNumber(p.done)} من ${arabicNumber(p.total)}</span>
    </div>
    <p class="sh-muted">${c.blurb}</p>
    <div class="sh-bar" style="margin-bottom:1.2rem"><span style="width:${p.pct}%"></span></div>
    ${c.units.map((u, ui) => {
      const udone = u.items.filter(itemDone).length;
      return `<section class="cr-unit">
        <div class="cr-unit-head">
          <b>${arabicNumber(ui + 1)}. ${u.title}</b>
          <small class="sh-muted">${arabicNumber(udone)}/${arabicNumber(u.items.length)}</small>
        </div>
        <p class="sh-small sh-muted" style="margin:.1rem 0 .5rem">${u.note}</p>
        <div class="cr-items">
          ${u.items.map((it) => {
            const done = itemDone(it);
            const here = nxt && itemHref(nxt) === itemHref(it) && itemTitle(nxt) === itemTitle(it);
            return `<a class="cr-item ${done ? 'done' : ''} ${here ? 'here' : ''}" href="${itemHref(it)}">
              <span class="cr-kind">${KIND[it.t] || 'خطوة'}</span>
              <span class="cr-title">${itemTitle(it)}</span>
              ${it.note ? `<span class="sh-small sh-muted cr-note">${it.note}</span>` : ''}
              <span class="cr-mark">${done ? '✓' : here ? 'كمّل من هنا' : ''}</span>
            </a>`;
          }).join('')}
        </div>
      </section>`;
    }).join('')}
    ${nxt ? `<a class="sh-btn sh-btn-primary" href="${itemHref(nxt)}" style="margin-top:1rem">كمّل من: ${itemTitle(nxt)}</a>` : `<div class="sh-card" style="margin-top:1rem"><b>خلّصت المسار كله.</b> <span class="sh-small sh-muted">جرّب مسار تاني، أو العب مباراة وراجعها.</span></div>`}
  `;
}
