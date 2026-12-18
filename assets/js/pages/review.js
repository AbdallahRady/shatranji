/* المراجعة: أفكار الكتب كبطاقات قصيرة — بتراجع اللي قريته في دقايق */
import { store } from '../store.js';
import { BOOKS } from '../../../data/library.js';
import { toast, arabicNumber } from '../ui.js';
import { icon } from '../icons.js';

const KEY = 'review';

/* كل فكرة في كل فصل في المكتبة بتبقى بطاقة */
function allCards() {
  const out = [];
  for (const b of BOOKS) {
    for (const ch of b.chapters) {
      (ch.ideas || []).forEach((idea, i) => {
        out.push({
          id: `${b.id}:${ch.id}:${i}`,
          idea,
          book: b.title,
          bookId: b.id,
          chapter: ch.title,
          chapterId: ch.id,
        });
      });
    }
  }
  return out;
}

const knownMap = () => (store.get(KEY, {}) || {}).known || {};
const setKnown = (id, on) => {
  const data = store.get(KEY, {}) || {};
  const known = data.known || {};
  if (on) known[id] = true; else delete known[id];
  store.set(KEY, { ...data, known });
  return Object.keys(known).length;
};

export function render(root) {
  const cards = allCards();
  const known = knownMap();
  const knownCount = cards.filter((c) => known[c.id]).length;
  let filter = 'todo'; // todo | all
  let index = 0;

  root.innerHTML = `
    <div class="sh-between" style="margin-bottom:1rem">
      <div>
        <h1 style="margin-bottom:.2rem">مراجعة الأفكار</h1>
        <p class="sh-muted sh-small" style="margin:0">كل فكرة من كل كتاب في المكتبة بقت بطاقة. راجعها في دقايق، وعلّم اللي عرفته.</p>
      </div>
      <div class="sh-row" style="gap:.35rem">
        <span class="sh-chip brand" id="rvCount">${arabicNumber(knownCount)} من ${arabicNumber(cards.length)} عرفتها</span>
        <button class="sh-btn sh-btn-ghost sh-btn-sm" id="rvReset">${icon('undo')} ابدأ من الأول</button>
        <a class="sh-btn sh-btn-sm sh-btn-ghost" href="#/exam">${icon('target')} اختبار مختلط</a>
      </div>
    </div>

    <div class="sh-split">
      <div>
        <div class="sh-card" id="rvCard">
          <div class="sh-between" style="margin-bottom:.6rem">
            <span class="sh-chip" id="rvSource"></span>
            <span class="sh-small sh-muted" id="rvPos"></span>
          </div>
          <p class="st-lead" id="rvIdea" style="min-height:4.5rem;margin:.2rem 0 .6rem"></p>
          <div class="sh-row" style="gap:.4rem;flex-wrap:wrap">
            <button class="sh-btn sh-btn-primary sh-btn-sm" id="rvKnow">${icon('check')} عرفتها</button>
            <button class="sh-btn sh-btn-ghost sh-btn-sm" id="rvLater">${icon('refresh')} راجعها بعدين</button>
            <a class="sh-btn sh-btn-ghost sh-btn-sm" id="rvOpen" href="#" style="margin-inline-start:auto">افتح الفصل ${icon('arrowLeft')}</a>
          </div>
        </div>
        <div class="sh-card" style="margin-top:.8rem">
          <div class="sh-between" style="margin-bottom:.5rem">
            <b class="sh-small">الفلتر</b>
            <div class="pz-filter" id="rvFilter">
              <button class="pz-f is-on" data-f="todo">اللي لسه</button>
              <button class="pz-f" data-f="all">كل الأفكار</button>
            </div>
          </div>
          <div class="sh-bar"><span id="rvBar" style="width:${cards.length ? Math.round((knownCount / cards.length) * 100) : 0}%"></span></div>
          <div class="sh-small sh-muted" style="margin-top:.5rem" id="rvLine"></div>
        </div>
      </div>

      <div>
        <div class="sh-card">
          <h3>إزاي تراجع صح؟</h3>
          <ul class="sh-small sh-muted">
            <li>اقرا الفكرة وحاول تفتكر مثال عليها من الكتاب.</li>
            <li>لو عرفتها من غير ما ترجع للفصل، دوس «عرفتها».</li>
            <li>لو مش متأكد، دوس «راجعها بعدين» وافتح الفصل واقرا التمرين.</li>
            <li>المراجعة السريعة دي أحسن من إعادة قراءة الكتاب كله.</li>
          </ul>
        </div>
        <div class="sh-card" style="margin-top:.8rem">
          <h3>الأفكار حسب الكتاب</h3>
          <div class="sh-small sh-muted" id="rvByBook"></div>
        </div>
      </div>
    </div>`;

  const el = (s) => root.querySelector(s);
  const visible = () => (filter === 'todo' ? cards.filter((c) => !knownMap()[c.id]) : cards);

  function paint() {
    const list = visible();
    const km = knownMap();
    if (!list.length) {
      el('#rvSource').textContent = 'خلصت';
      el('#rvIdea').textContent = filter === 'todo'
        ? 'عرفت كل الأفكار الموجودة. جرّب فلتر «كل الأفكار» لو عايز تراجع تاني.'
        : 'مفيش أفكار في المكتبة لسه.';
      el('#rvPos').textContent = '';
      el('#rvOpen').setAttribute('href', '#/library');
      el('#rvKnow').disabled = true;
      el('#rvLater').disabled = true;
      paintFooter();
      return;
    }
    if (index >= list.length) index = 0;
    const c = list[index];
    el('#rvKnow').disabled = false;
    el('#rvLater').disabled = false;
    el('#rvSource').textContent = `${c.book} · ${c.chapter}`;
    el('#rvIdea').textContent = c.idea;
    el('#rvPos').textContent = `${arabicNumber(index + 1)} من ${arabicNumber(list.length)}`;
    el('#rvOpen').setAttribute('href', `#/book/${c.bookId}/${c.chapterId}`);
    el('#rvOpen').textContent = '';
    el('#rvOpen').insertAdjacentHTML('beforeend', `افتح الفصل ${icon('arrowLeft')}`);
    paintFooter();
  }

  function paintFooter() {
    const km = knownMap();
    const n = cards.filter((c) => km[c.id]).length;
    el('#rvCount').textContent = `${arabicNumber(n)} من ${arabicNumber(cards.length)} عرفتها`;
    el('#rvBar').style.width = `${cards.length ? Math.round((n / cards.length) * 100) : 0}%`;
    const left = cards.length - n;
    el('#rvLine').textContent = left
      ? (n
        ? `فاضل ${arabicNumber(left)} فكرة، عرفت منها ${arabicNumber(n)}.`
        : `فاضل ${arabicNumber(left)} فكرة، ولسه ما عرفتش ولا فكرة.`)
      : 'عرفت كل الأفكار. تمام.';
    const byBook = new Map();
    for (const c of cards) {
      const cur = byBook.get(c.book) || { total: 0, known: 0 };
      cur.total++;
      if (km[c.id]) cur.known++;
      byBook.set(c.book, cur);
    }
    el('#rvByBook').innerHTML = [...byBook.entries()]
      .filter(([, v]) => v.known > 0)
      .sort((a, b) => b[1].known - a[1].known)
      .slice(0, 8)
      .map(([title, v]) => `<div class="sh-between" style="margin-bottom:.25rem"><span>${title}</span><b>${arabicNumber(v.known)} من ${arabicNumber(v.total)}</b></div>`)
      .join('') || 'لسه ما علمتش أي فكرة. ابدأ بالبطاقة اللي قصادك.';
  }

  function step(dir) {
    const list = visible();
    if (!list.length) return;
    index = (index + dir + list.length) % list.length;
    paint();
  }

  el('#rvKnow').addEventListener('click', () => {
    const list = visible();
    const c = list[index];
    if (!c) return;
    const n = setKnown(c.id, true);
    if (n % 10 === 0) {
      store.addXp(10);
      window.dispatchEvent(new Event('sh:xp'));
      toast(`+${arabicNumber(10)} نقاط، ${arabicNumber(n)} فكرة عرفتها`, 'good', 1800);
    }
    paint();
  });

  el('#rvLater').addEventListener('click', () => step(1));

  el('#rvFilter').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]');
    if (!b) return;
    filter = b.dataset.f;
    index = 0;
    root.querySelectorAll('#rvFilter .pz-f').forEach((x) => x.classList.toggle('is-on', x === b));
    paint();
  });

  el('#rvReset').addEventListener('click', () => {
    store.set(KEY, { known: {} });
    index = 0;
    toast('مسحت المراجعة. ابدأ من الأول.', 'info', 1600);
    paint();
  });

  document.addEventListener('keydown', onKey);
  function onKey(e) {
    if (e.key === 'ArrowLeft') step(1);
    else if (e.key === 'ArrowRight') step(-1);
    else if (e.key === 'Enter' && !el('#rvKnow').disabled) el('#rvKnow').click();
  }

  paint();
  return () => document.removeEventListener('keydown', onKey);
}
