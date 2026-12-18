/* المكتبة (كتب مشروحة) + الافتتاحيات + مدرّب الافتتاحية */
import { Board } from '../board.js';
import { Chess } from '../engine.js';
import { stepsHTML, mountTries, quizHTML, mountQuiz } from '../pages/lessons.js';
import { plate, ornament, diagram } from '../art.js';
import { createTrainer } from '../trainer.js';
import { mountNotes } from '../notes.js';
import { startDrill, itemsFromChapter } from '../drill.js';
import { openPlayPos, playGoal, playStatsLine } from '../playpos.js';
import { roundInfo, fmtTime } from '../training.js';
const BOOK_PLATE = { fundamentals: 'k', strategy: 'b', mate3: 'q', code: 'x', tactics: 'n' };
import { BOOKS, bookById, resolveBook } from '../../../data/library.js';
import { OPENINGS, OPENING_PATH } from '../../../data/openings.js';
import { COACHES } from '../../../data/coaches.js';
import { store } from '../store.js';
import { toast, arabicNumber } from '../ui.js';
import { sounds } from '../sounds.js';
import { icon, em } from '../icons.js';

const coach = (id) => COACHES.find((c) => c.id === id) || null;

const credit = (b) => (b.series === 'كلاسيكيات' && b.author !== 'إعداد موقع شطرنجي'
  ? `مرجع: ${b.author}${b.year ? '، ' + arabicNumber(b.year) : ''}`
  : b.author);

/* ============================ المكتبة ============================ */

export function libraryPage(root, ctx) {
  const m = ctx.path.match(/^\/book\/([\w-]+)(?:\/([\w-]+))?$/);
  if (m && m[2]) return chapterView(root, m[1], m[2]);
  if (m) return bookView(root, m[1]);
  return libraryList(root);
}

function libraryList(root) {
  const groups = [];
  BOOKS.forEach((b) => {
    const key = b.series || 'كتب';
    let g = groups.find((x) => x.name === key);
    if (!g) { g = { name: key, books: [] }; groups.push(g); }
    g.books.push(b);
  });
  const hay = (b) => [b.title, b.titleEn, b.about, b.why, b.level, b.series, b.chapters.map((ch) => ch.title).join(' ')].join(' ').toLowerCase();
  const card = (b) => {
    const c = coach(b.coach);
    const doneCount = Object.keys((store.get('books', {}) || {})[b.id] || {}).length;
    return `<a class="sh-book" data-book="${b.id}" data-lvl="${b.level}" data-hay="${hay(b).replace(/"/g, '')}" href="#/book/${b.id}" style="text-decoration:none;color:inherit">
      <div class="sh-book-cover">${plate(b.plate || BOOK_PLATE[b.id])}</div>
      <div class="sh-book-info">
        <h3>${b.title}</h3>
        <div class="author">${credit(b)}</div>
        <div class="sh-row" style="gap:.3rem;margin-bottom:.4rem">
          <span class="sh-chip">${b.level}</span>
          ${b.fresh ? '<span class="sh-chip new">جديد</span>' : ''}
          <span class="sh-chip">${arabicNumber(b.chapters.length)} فصل</span>
          ${c ? `<span class="sh-chip brand">${em(c.emoji)} ${c.name}</span>` : ''}
        </div>
        <p class="sh-small sh-muted" style="margin:0">${b.why}</p>
        <div class="sh-bar" style="margin-top:.5rem"><span style="width:${(doneCount / b.chapters.length) * 100}%"></span></div>
      </div>
    </a>`;
  };
  root.innerHTML = `
    <h1>المكتبة</h1>
    <p class="sh-muted">
      كل كتاب هنا بيشرحه مدرب بالعربي: فصول قصيرة، رسم على الرقعة، تمرين بتنفّذه بإيدك، وكويز في آخر الفصل. الكتب مرتبة في سلاسل، ابدأ بالسلسلة اللي على مستواك.
      <br>الدروس دي مكتوبة بالكامل عندنا. الكتب اللي تحت مراجع بنستلهم منها، مش ترجمة ولا إعادة نشر.
    </p>
    <div class="lib-search">
      <input class="sh-input" id="libSearch" type="search" placeholder="دور على كتاب أو موضوع" />
      <span class="sh-small sh-muted" id="libCount"></span>
    </div>
    <div class="lib-ex" id="libEx" hidden>
      <span class="sh-small sh-muted">جرّب:</span>
      ${['الحصان', 'التبادل', 'التثبيت', 'النهايات', 'الشوكة'].map((t) => `<button class="sh-chip" type="button" data-ex="${t}">${t}</button>`).join('')}
    </div>
    <div class="lib-levels" id="libLevels">
      ${['الكل', 'مبتدئ', 'متوسط', 'متقدم'].map((L, i) => `<button class="sh-chip${i === 0 ? ' on' : ''}" type="button" data-lvl="${i === 0 ? 'all' : L}">${L}</button>`).join('')}
    </div>
    <div id="libChapters"></div>
    ${groups.map((g) => `
      <section class="lib-series" data-series="${g.name}">
        <div class="sh-section-title">
          <h2>${g.name}</h2>
          <span class="sh-chip" data-total="${g.books.length}">${arabicNumber(g.books.length)} ${g.books.length === 1 ? 'كتاب' : 'كتب'}</span>
        </div>
        <div class="sh-grid sh-grid-2">${g.books.map(card).join('')}</div>
      </section>`).join('')}
    <p class="sh-empty sh-small" id="libEmpty" hidden>مفيش كتاب بالاسم ده. جرّب كلمة تانية زي «نهايات» أو «شوكة».</p>
`;
  const input = root.querySelector('#libSearch');
  const exEl = root.querySelector('#libEx');
  const countEl = root.querySelector('#libCount');
  const emptyEl = root.querySelector('#libEmpty');
  const chEl = root.querySelector('#libChapters');
  let lvl = 'all';
  try { lvl = localStorage.getItem('shatranji.libLvl') || 'all'; } catch (e) { lvl = 'all'; }
  if (!['all', 'مبتدئ', 'متوسط', 'متقدم'].includes(lvl)) lvl = 'all';
  const markLvl = () => root.querySelectorAll('#libLevels [data-lvl]').forEach((x) => x.classList.toggle('on', x.dataset.lvl === lvl));
  markLvl();
  root.querySelectorAll('#libLevels [data-lvl]').forEach((btn) => btn.addEventListener('click', () => {
    lvl = btn.dataset.lvl;
    try { localStorage.setItem('shatranji.libLvl', lvl); } catch (e) { /* التخزين مش متاح */ }
    markLvl();
    filter();
  }));
  const escQ = (t) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function filter() {
    const q = (input.value || '').trim().toLowerCase();
    let shown = 0;
    root.querySelectorAll('[data-book]').forEach((el) => {
      const okQ = !q || (el.dataset.hay || '').includes(q);
      const okL = lvl === 'all' || (el.dataset.lvl || '').startsWith(lvl);
      const ok = okQ && okL;
      el.hidden = !ok;
      if (ok) shown++;
    });
    root.querySelectorAll('[data-series]').forEach((sec) => {
      const shownInSec = sec.querySelectorAll('[data-book]:not([hidden])').length;
      sec.hidden = shownInSec === 0;
      const chip = sec.querySelector('.sh-chip');
      const total = Number(chip.dataset.total || 0);
      const filtering = Boolean(q) || lvl !== 'all';
      chip.textContent = filtering
        ? `${arabicNumber(shownInSec)} من ${arabicNumber(total)} ${total === 1 ? 'كتاب' : 'كتب'}`
        : `${arabicNumber(total)} ${total === 1 ? 'كتاب' : 'كتب'}`;
    });
    const lvlTxt = lvl === 'all' ? '' : ` · ${lvl}`;
    countEl.textContent = (q || lvl !== 'all') ? `${arabicNumber(shown)} من ${arabicNumber(BOOKS.length)} كتاب${lvlTxt}` : `${arabicNumber(BOOKS.length)} كتاب في ${arabicNumber(groups.length)} سلاسل`;
    emptyEl.hidden = !((q || lvl !== 'all') && shown === 0);
    if (q) {
      const hits = [];
      BOOKS.forEach((b) => b.chapters.forEach((ch) => {
        if (ch.title.toLowerCase().includes(q)) hits.push({ b, ch });
      }));
      chEl.innerHTML = hits.length ? `
        <div class="sh-card" style="margin-bottom:1rem">
          <b class="sh-small">فصول فيها «${escQ(input.value.trim())}»</b>
          <div class="sh-row" style="gap:.35rem;flex-wrap:wrap;margin-top:.4rem">
            ${hits.slice(0, 10).map((h) => `<a class="sh-btn sh-btn-ghost sh-btn-sm" href="#/book/${h.b.id}/${h.ch.id}">${h.ch.title} · ${h.b.title}</a>`).join('')}
          </div>
        </div>` : '';
    } else {
      chEl.innerHTML = '';
    }
  }
  const syncEx = () => { exEl.hidden = !(document.activeElement === input || (input.value || '').trim()); };
  root.querySelectorAll('#libEx [data-ex]').forEach((btn) => btn.addEventListener('click', () => {
    input.value = btn.dataset.ex;
    filter();
    syncEx();
    input.focus();
  }));
  input.addEventListener('input', () => { filter(); syncEx(); });
  input.addEventListener('focus', syncEx);
  input.addEventListener('blur', () => { setTimeout(syncEx, 120); });
  filter();
  syncEx();
  return null;
}

function bookView(root, id) {
  const book = resolveBook(id).book;
  if (!book) { root.innerHTML = '<div class="sh-card">الكتاب مش موجود.</div>'; return null; }
  const c = coach(book.coach);
  const done = (store.get('books', {}) || {})[book.id] || {};
  root.innerHTML = `
    <a class="sh-btn sh-btn-ghost sh-btn-sm" href="#/library" style="margin-bottom:1rem">${icon('arrowRight')} المكتبة</a>
    <div class="sh-split sh-split-book">
      <div class="sh-book-cover" style="width:100%;height:250px">${plate(book.plate || BOOK_PLATE[book.id])}</div>
      <div>
        <h1 style="margin-bottom:.2rem">${book.title}</h1>
        <p class="sh-muted" style="margin:0 0 .5rem">${credit(book)}</p>
        <p>${book.about}</p>
        ${c ? `<div class="sh-coach">
          <div class="sh-avatar">${em(c.emoji)}</div>
          <div><b class="sh-small">${c.name}، بيشرح الكتاب ده</b><p>${c.quote}</p></div>
        </div>` : ''}
      </div>
    </div>

    <h2 style="margin-top:1.6rem">الفصول</h2>
    <div class="sh-grid" style="gap:.6rem">
      ${book.chapters.map((ch, i) => `
        <a class="sh-chapter ${done[ch.id] ? 'done' : ''}" href="#/book/${book.id}/${ch.id}" style="text-decoration:none;color:inherit">
          <span class="n">${arabicNumber(i + 1)}</span>
          <div style="flex:1">
            <b>${ch.title}</b>
            <div class="sh-small sh-muted">${arabicNumber(ch.minutes)} دقايق</div>
          </div>
          ${done[ch.id] ? `<span class="sh-chip brand">${icon('check')}</span>` : '<span class="sh-chip">ابدأ</span>'}
        </a>`).join('')}
    </div>

    ${repRows(book).length ? `
    <h2 style="margin-top:1.6rem">دورات التكرار</h2>
    <p class="sh-muted sh-small">نفس تمارين الفصل بترجعلك على فترات: بعد يوم، ٣ أيام، أسبوع… كل دورة أسرع من اللي قبلها.</p>
    <div class="rep-list">
      ${repRows(book).map((r) => `
        <div class="rep-item">
          <div style="flex:1">
            <b class="sh-small">${r.title}</b>
            <div class="sh-small sh-muted">${r.info.n ? `دورة ${r.info.n} · ${r.info.ready ? 'جاهزة' : `بعد ${r.info.daysLeft} يوم`}` : 'لسه ما بدأتش'}${r.info.bestTime ? ` · أحسن وقت ${fmtTime(r.info.bestTime)}` : ''}</div>
          </div>
          <button type="button" class="sh-btn sh-btn-sm ${r.info.ready ? 'sh-btn-primary' : 'sh-btn-ghost'}" data-rep="${r.ch.id}" ${r.items.length ? '' : 'disabled'}>ابدأ دورة</button>
        </div>`).join('')}
    </div>` : ''}`;

  root.querySelectorAll('[data-rep]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ch = book.chapters.find((x) => x.id === btn.dataset.rep);
      if (!ch) return;
      startDrill({
        title: `تكرار: ${ch.title}`,
        setId: `book:${book.id}:${ch.id}`,
        note: 'جولة تكرار سريعة على تمارين الفصل.',
        items: itemsFromChapter(ch),
        onFinish: () => { const n = roundInfo(`book:${book.id}:${ch.id}`); btn.textContent = `دورة ${n.n + 1}`; },
      });
    });
  });
  return null;
}

function repRows(book) {
  return book.chapters
    .map((ch) => ({ ch, title: ch.title, items: itemsFromChapter(ch), info: roundInfo(`book:${book.id}:${ch.id}`) }))
    .filter((r) => r.items.length);
}

function chapterView(root, bookId, chapterId) {
  const res = resolveBook(bookId);
  const book = res.book;
  const wanted = (res.chapters && res.chapters[chapterId]) || chapterId;
  const ch = book && book.chapters.find((x) => x.id === wanted);
  if (!ch) { root.innerHTML = '<div class="sh-card">الفصل مش موجود.</div>'; return null; }
  const c = coach(book.coach);
  const idx = book.chapters.indexOf(ch);
  const next = book.chapters[idx + 1];

  root.innerHTML = `
    <a class="sh-btn sh-btn-ghost sh-btn-sm" href="#/book/${book.id}" style="margin-bottom:1rem">${icon('arrowRight')} ${book.title}</a>
    <div class="sh-lesson-view">
      <div>
        <div class="sh-row" style="margin-bottom:.4rem">
          <span class="sh-chip brand">فصل ${arabicNumber(idx + 1)}</span>
          <span class="sh-chip">${arabicNumber(ch.minutes)} دقايق</span>
          <span class="sh-chip">${book.author}</span>
        </div>
        <h1>${ch.title}</h1>
        ${book.series === 'كلاسيكيات' && book.author !== 'إعداد موقع شطرنجي' ? '<p class="sh-small sh-muted" style="margin:.15rem 0 .5rem">الفصل ده مكتوب عندنا بالكامل. الكتاب مرجع، مش مصدر النص.</p>' : ''}
        ${idx === 0 && !store.isDone('lessons', 'notation') ? `<a class="sh-small" href="#/lesson/notation" style="display:inline-block;margin:.1rem 0 .4rem">مش عارف تقرا الرموز؟ ابدأ بدرس قراءة النوتة</a>` : ''}
        ${c ? `<div class="sh-coach" style="margin:.8rem 0">
          <div class="sh-avatar">${em(c.emoji)}</div>
          <div><b class="sh-small">${c.name}</b><p>${ch.coachLine}</p></div>
        </div>` : ''}
        ${ch.question ? `<p class="st-lead">${ch.question}</p>` : ''}
        <div class="sh-prose">
          <p><b>${ch.summary}</b></p>
          ${(ch.body || []).map((p) => `<p>${p}</p>`).join('')}
        </div>
        ${ch.sections ? stepsHTML(ch.sections) + ornament() : ''}
        <div class="sh-prose">
          <h3>أهم النقاط</h3>
          <ul>${ch.ideas.map((i) => `<li>${i}</li>`).join('')}</ul>
        </div>
        ${quizHTML(ch.quiz)}
      </div>
      <div>
        <div class="sh-card" style="padding:.8rem">
          ${ch.task ? '<div id="bookTask"></div>' : `<div id="bookBoard"></div><div class="sh-small sh-muted" style="margin-top:.5rem">${ch.diagram.caption}</div>`}
          <div class="sh-row" style="margin-top:.4rem">
            <button class="sh-btn ${chapterDone() ? 'sh-btn-ghost' : 'sh-btn-primary'} sh-btn-sm" id="bookDone" style="margin-inline-start:auto">${icon('check')} ${chapterDone() ? 'متعلّم كمقروء' : 'علّم كمقروء'}</button>
          </div>
          ${ch.task ? `<button class="sh-btn sh-btn-ghost sh-btn-sm" id="bookPlayBtn" style="margin-top:.5rem;width:100%">${icon('target')} العب الموقف ده ضد البوت</button>${playStatsLine(ch.task.fen)}` : ''}
        </div>
        <div class="sh-card" style="padding:.8rem;margin-top:.8rem">
          <div id="chNotes"></div>
        </div>
        ${next ? `<a class="sh-btn sh-btn-ghost" style="margin-top:.7rem;width:100%" href="#/book/${book.id}/${next.id}">الفصل التالي: ${next.title} ${icon('arrowLeft')}</a>` : `<a class="sh-btn sh-btn-primary" style="margin-top:.7rem;width:100%" href="#/library">خلصت الكتاب ${icon('trophy')}</a>`}

      </div>
    </div>`;

  if (ch.sections) mountTries(root, ch.sections);
  if (ch.quiz) mountQuiz(root, ch.quiz);
  mountNotes(root.querySelector('#chNotes'), `book:${book.id}:${ch.id}`, 'ملاحظاتي على الفصل');
  if (ch.task) {
    createTrainer(root.querySelector('#bookTask'), {
      setId: `book:${book.id}:${ch.id}`,
      fen: ch.task.fen,
      line: ch.task.solution,
      alternatives: ch.task.alternatives || [],
      prompt: ch.task.prompt,
      hint: ch.task.hint,
      explain: ch.task.explain || {},
      success: ch.task.success,
      done: 'صح',
      onSolved: markDone,
    });
  } else {
    new Board(root.querySelector('#bookBoard'), {
      game: new Chess(ch.diagram.fen),
      playerColor: 'none',
      interactive: false,
      showCoords: false,
    });
  }

  /* هل الفصل متعلّم مقروء أصلاً؟ الزرار كان بيفضل شكله زي ما هو بعد التعليم */
  function chapterDone() {
    const books = store.all().books || {};
    return !!((books[book.id] || {})[ch.id]);
  }

  function markDone() {
    const data = store.all();
    const bucket = data.books || {};
    bucket[book.id] = bucket[book.id] || {};
    if (!bucket[book.id][ch.id]) {
      bucket[book.id][ch.id] = true;
      store.set('books', bucket);
      store.addXp(10);
      window.dispatchEvent(new Event('sh:xp'));
      toast(`+${arabicNumber(10)} نقاط`, 'good', 1500);
    }
    const btn = root.querySelector('#bookDone');
    if (btn) {
      btn.classList.remove('sh-btn-primary');
      btn.classList.add('sh-btn-ghost');
      btn.innerHTML = `${icon('check')} متعلّم كمقروء`;
    }
  }
  root.querySelector('#bookDone').addEventListener('click', markDone);
  const bpBtn = root.querySelector('#bookPlayBtn');
  if (bpBtn && ch.task) bpBtn.addEventListener('click', () => openPlayPos({ fen: ch.task.fen, title: ch.title, goal: playGoal(ch.task.solution) }));

  return null;
}

/* ============================ الافتتاحيات ============================ */


/* رسم مصغّر لآخر نقلة في الافتتاحية */
function openingFig(o) {
  const g = new Chess();
  for (let i = 0; i < o.moves.length - 1; i++) {
    const mv = g.sanToMove(o.moves[i]);
    if (!mv) break;
    g.makeMove(mv);
  }
  const last = g.sanToMove(o.moves[o.moves.length - 1]);
  const arrows = [];
  const marks = [];
  if (last) {
    const from = 'abcdefgh'[last.from & 7] + ((last.from >> 4) + 1);
    const to = 'abcdefgh'[last.to & 7] + ((last.to >> 4) + 1);
    arrows.push([from, to]);
    marks.push({ sq: to, t: 'ring' });
  }
  return diagram({ fen: o.fen, arrows, marks, coords: false, cap: '' });
}

export function openingsPage(root, ctx) {
  const m = ctx.path.match(/^\/opening\/([\w-]+)$/);
  if (m) return openingView(root, m[1]);
  return openingsList(root);
}

function openingsList(root) {
  root.innerHTML = `
    <h1>الافتتاحيات</h1>
    <p class="sh-muted">مش حفظ نقلات. كل افتتاحية هنا ليها ٣ أفكار وخطط واضحة، وفيه مدرّب تشغّل عليه الافتتاحية من ذاكرتك.</p>
    <div class="sh-grid sh-grid-2">
      ${OPENINGS.map((o) => `
        <a class="sh-card op-card" href="#/opening/${o.id}" style="text-decoration:none;color:inherit">
          <div class="op-fig">${openingFig(o)}</div>
          <div class="op-body">
            <div class="sh-between">
              <h3 style="margin:0">${o.name}</h3>
              <span class="sh-chip">${o.level}</span>
            </div>
            <p class="sh-small sh-muted" style="margin:.4rem 0">${o.moves.join(' ')}</p>
            <p class="sh-small" style="margin:0">${o.idea}</p>
          </div>
        </a>`).join('')}
    </div>
    <div class="sh-card" style="margin-top:1.2rem">
      <b>مسار تعلّم الافتتاحيات</b>
      <div class="sh-grid sh-grid-4" style="margin-top:.6rem">
        ${OPENING_PATH.map((p) => `<div><span class="sh-chip brand">${p.stage}</span><b class="sh-small" style="display:block;margin-top:.4rem">${p.title}</b><span class="sh-small sh-muted">${p.detail}</span></div>`).join('')}
      </div>
    </div>`;
  return null;
}

function openingView(root, id) {
  const o = OPENINGS.find((x) => x.id === id);
  if (!o) { root.innerHTML = '<div class="sh-card">الافتتاحية مش موجودة.</div>'; return null; }

  root.innerHTML = `
    <a class="sh-btn sh-btn-ghost sh-btn-sm" href="#/openings" style="margin-bottom:1rem">${icon('arrowRight')} كل الافتتاحيات</a>
    <div class="sh-lesson-view">
      <div>
        <div class="sh-row" style="margin-bottom:.4rem">
          <span class="sh-chip brand">${o.eco}</span>
          <span class="sh-chip">${o.level}</span>
        </div>
        <h1>${o.name}</h1>
        <p>${o.idea}</p>
        <h3>الخطط</h3>
        <ul>${o.plans.map((p) => `<li>${p}</li>`).join('')}</ul>
        <div class="sh-coach">
          <div class="sh-avatar">${icon('book')}</div>
          <div><b class="sh-small">مدرب الافتتاحيات</b><p>${o.trap}</p></div>
        </div>
      </div>
      <div>
        <div class="sh-card" style="padding:.8rem">
          <div id="opBoard"></div>
          <div class="sh-row" style="margin-top:.6rem">
            <button class="sh-btn sh-btn-ghost sh-btn-sm" id="playBtn">${icon('play')} شغّل النقلات</button>
            <button class="sh-btn sh-btn-primary sh-btn-sm" id="trainBtn">${icon('target')} درّبني</button>
            <button class="sh-btn sh-btn-ghost sh-btn-sm" id="resetBtn">${icon('undo')} من الأول</button>
          </div>
          <div id="opFeedback" class="sh-small" style="margin-top:.6rem;min-height:2.4rem;color:var(--muted)">
            النقلات: ${o.moves.join(' ')}
          </div>
          <div class="op-static">
            ${openingFig(o)}
            <span class="sh-small sh-muted">الوضع بعد آخر نقلة، والسهم على النقلة الأخيرة.</span>
          </div>
        </div>
      </div>
    </div>`;

  const game = new Chess();
  const board = new Board(root.querySelector('#opBoard'), {
    game, playerColor: 'none', interactive: false, showCoords: false,
  });
  const fb = root.querySelector('#opFeedback');
  let timer = null;

  function reset() {
    clearInterval(timer);
    game.load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    board.setGame(game);
    board.lastMove = null;
    board.setInteractive(false);
    board.playerColor = 'none';
    board.render();
    fb.textContent = `النقلات: ${o.moves.join(' ')}`;
  }

  root.querySelector('#playBtn').addEventListener('click', () => {
    reset();
    let i = 0;
    timer = setInterval(() => {
      if (i >= o.moves.length) { clearInterval(timer); return; }
      const mv = game.sanToMove(o.moves[i]);
      if (!mv) { clearInterval(timer); return; }
      game.makeMove(mv);
      board.lastMove = { from: mv.from, to: mv.to };
      board.render();
      i++;
    }, 900);
  });

  root.querySelector('#trainBtn').addEventListener('click', () => {
    reset();
    board.playerColor = 'both';
    board.setInteractive(true);
    let step = 0;
    const expected = () => {
      const g = new Chess();
      for (let i = 0; i < step; i++) {
        const mv = g.sanToMove(o.moves[i]);
        if (!mv) return null;
        g.makeMove(mv);
      }
      return g.sanToMove(o.moves[step]);
    };
    board.onMove = (move) => {
      const target = expected();
      if (target && move.from === target.from && move.to === target.to && (target.promo || 0) === (move.promo || 0)) {
        step++;
        if (step >= o.moves.length) {
          sounds.win();
          fb.innerHTML = `<span style="color:var(--good);font-weight:700">${icon('check')} حفظت الافتتاحية! </span>دلوقتي العبها في مباراة حقيقية.`;
          board.setInteractive(false);
          store.addXp(10);
          window.dispatchEvent(new Event('sh:xp'));
        } else {
          fb.textContent = `صح. النقلة ${arabicNumber(step)} من ${arabicNumber(o.moves.length)}. كمّل.`;
        }
      } else {
        sounds.error();
        game.undoMove();
        board.lastMove = null;
        board.render();
        fb.innerHTML = `<span style="color:var(--danger);font-weight:700">مش دي. </span>النقلة الصح رقم ${arabicNumber(step + 1)}.`;
      }
    };
    fb.textContent = 'دورك: العب النقلة الأولى من الافتتاحية.';
  });

  root.querySelector('#resetBtn').addEventListener('click', reset);

  return () => clearInterval(timer);
}
