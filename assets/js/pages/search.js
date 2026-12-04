/* بحث عام: كتب، فصول، كورسات، دروس، افتتاحيات، وتمارين في مكان واحد */
import { BOOKS } from '../../../data/library.js';
import { COURSES } from '../../../data/courses.js';
import { LESSONS } from '../../../data/lessons.js';
import { PUZZLES } from '../../../data/puzzles.js';
import { OPENINGS } from '../../../data/openings.js';
import { arabicNumber as arN } from '../ui.js';

const HIT_LIMIT = 6;
const low = (s) => String(s || '').toLowerCase();

function group(title, hits, render) {
  if (!hits.length) return '';
  const shown = hits.slice(0, HIT_LIMIT);
  return `<div class="sh-card" style="margin-bottom:.8rem">
    <div class="sh-row" style="justify-content:space-between;align-items:baseline;gap:.5rem">
      <b class="sh-small">${title}</b>
      <span class="sh-small sh-muted">${arN(hits.length)} ${hits.length === 1 ? 'نتيجة' : 'نتايج'}</span>
    </div>
    <div class="sr-list">${shown.map(render).join('')}</div>
    ${hits.length > HIT_LIMIT ? `<p class="sh-small sh-muted" style="margin:.4rem 0 0">وفيه ${arN(hits.length - HIT_LIMIT)} كمان — ضيّق البحث بكلمة زيادة.</p>` : ''}
  </div>`;
}

function item(href, title, meta) {
  return `<a class="sr-item" href="${href}"><b>${title}</b><span class="sh-small sh-muted">${meta}</span></a>`;
}

export function render(root, ctx = {}) {
  const params = ctx.params || new URLSearchParams();
  const start = (params.get('q') || '').trim();
  root.innerHTML = `
    <h1>بحث</h1>
    <p class="sh-muted">دوّر في كل حاجة على الموقع: كتاب، فصل، كورس، درس، افتتاحية، أو تمرين.</p>
    <div class="lib-search">
      <input class="sh-input" id="srInput" type="search" placeholder="اكتب كلمة… مثال: الحصان، التثبيت، التحصين، النهايات" />
      <span class="sh-small sh-muted" id="srCount"></span>
    </div>
    <div id="srOut"></div>
  `;
  const input = root.querySelector('#srInput');
  const out = root.querySelector('#srOut');
  const count = root.querySelector('#srCount');

  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function run() {
    const q = low(input.value.trim());
    if (q.length < 2) {
      count.textContent = '';
      out.innerHTML = `<div class="sh-card">
        <b class="sh-small">ابدأ من هنا</b>
        <div class="sr-list">
          ${item('#/library', 'المكتبة', '٢٧ كتاب مشروح بالعربي')}
          ${item('#/courses', 'الكورسات', 'مسارات مرتبة من المبتدئ للمتقدم')}
          ${item('#/puzzles', 'التمارين', 'مسائل بتتحل على الرقعة')}
          ${item('#/openings', 'الافتتاحيات', 'نقلات الافتتاح والخطة ورا كل واحدة')}
        </div>
        <p class="sh-small sh-muted" style="margin:.5rem 0 0">اكتب حرفين على الأقل عشان البحث يشتغل.</p>
      </div>`;
      return;
    }

    const books = BOOKS.filter((b) => low([b.title, b.titleEn, b.about, b.why, b.series, b.level].join(' ')).includes(q));
    const chapters = [];
    BOOKS.forEach((b) => b.chapters.forEach((ch) => {
      if (low([ch.title, ch.titleEn, ch.question].join(' ')).includes(q)) chapters.push({ b, ch });
    }));
    const courses = COURSES.filter((c) => low([c.title, c.tag, c.blurb, c.level].join(' ')).includes(q));
    const lessons = LESSONS.filter((l) => low([l.title, (l.intro || []).join(' '), (l.points || []).join(' ')].join(' ')).includes(q));
    const openings = OPENINGS.filter((o) => low([o.name, o.eco, o.idea, (o.plans || []).join(' ')].join(' ')).includes(q));
    const puzzles = PUZZLES.filter((p) => low([p.title, p.theme].join(' ')).includes(q));

    const total = books.length + chapters.length + courses.length + lessons.length + openings.length + puzzles.length;
    count.textContent = total ? `${arN(total)} نتيجة` : 'مفيش نتايج';

    out.innerHTML = [
      group('كتب', books, (b) => item(`#/book/${b.id}`, esc(b.title), `${esc(b.series)} · ${esc(b.level)} · ${arN(b.chapters.length)} فصل`)),
      group('فصول', chapters, (h) => item(`#/book/${h.b.id}/${h.ch.id}`, esc(h.ch.title), `من كتاب ${esc(h.b.title)}`)),
      group('كورسات', courses, (c) => item(`#/course/${c.id}`, esc(c.title), `${esc(c.level)} · ${arN(c.units.length)} وحدات`)),
      group('دروس', lessons, (l) => item(`#/lesson/${l.id}`, esc(l.title), `${esc(l.level)} · ${arN(l.minutes)} دقايق`)),
      group('افتتاحيات', openings, (o) => item(`#/opening/${o.id}`, esc(o.name), `${esc(o.eco)} · ${esc(o.level)}`)),
      group('تمارين', puzzles, (p) => item('#/puzzles', esc(p.title), `${esc(p.theme)} · مستوى ${arN(p.level)}`)),
    ].join('') || `<div class="sh-card"><p class="sh-muted" style="margin:0">مفيش حاجة بالاسم ده. جرّب كلمة تانية زي «الحصان» أو «التحصين» أو «النهايات».</p></div>`;
  }

  input.addEventListener('input', run);
  input.value = start;
  run();
  if (!start) { try { input.focus(); } catch (e) { /* مش مشكلة */ } }
  return null;
}
