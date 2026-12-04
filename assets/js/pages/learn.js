/* المكتبة (كتب مشروحة) + الافتتاحيات + مدرّب الافتتاحية */
import { Board } from '../board.js';
import { Chess } from '../engine.js';
import { stepsHTML, mountTries, quizHTML, mountQuiz } from '../pages/lessons.js';
import { plate, ornament } from '../art.js';
const BOOK_PLATE = { fundamentals: 'k', strategy: 'b', mate3: 'q', code: 'x' };
import { BOOKS, LIBRARY_NOTE, bookById } from '../../../data/library.js';
import { OPENINGS, OPENING_PATH } from '../../../data/openings.js';
import { COACHES } from '../../../data/coaches.js';
import { store } from '../store.js';
import { toast } from '../ui.js';
import { sounds } from '../sounds.js';
import { icon, em } from '../icons.js';

const coach = (id) => COACHES.find((c) => c.id === id) || COACHES[0];

/* ============================ المكتبة ============================ */

export function libraryPage(root, ctx) {
  const m = ctx.path.match(/^\/book\/([\w-]+)(?:\/([\w-]+))?$/);
  if (m && m[2]) return chapterView(root, m[1], m[2]);
  if (m) return bookView(root, m[1]);
  return libraryList(root);
}

function libraryList(root) {
  root.innerHTML = `
    <h1>المكتبة</h1>
    <p class="sh-muted">
      الكتب القديمة من <b>الملك العام (Project Gutenberg)</b>، وكل كتاب بيشرحه مدرب بالعربي بكلامنا. أما الكتب الحديثة المحمية بحقوق النشر فبنقدّم عنها سلسلة أصلية مُستوحاة منها ومكتوب عليها المصدر، من غير ما ننقل منها أي نص أو موقع.
    </p>
    <div class="sh-grid sh-grid-2">
      ${BOOKS.map((b) => {
        const c = coach(b.coach);
        const doneCount = Object.keys((store.get('books', {}) || {})[b.id] || {}).length;
        return `<a class="sh-book" href="#/book/${b.id}" style="text-decoration:none;color:inherit">
          <div class="sh-book-cover">${plate(b.plate || BOOK_PLATE[b.id])}</div>
          <div class="sh-book-info">
            <h3>${b.title}</h3>
            <div class="author">${b.author} · ${b.year}</div>
            <div class="sh-row" style="gap:.3rem;margin-bottom:.4rem">
              <span class="sh-chip">${b.level}</span>
              <span class="sh-chip">${b.chapters.length} فصل</span>
              <span class="sh-chip brand">${em(c.emoji)} ${c.name}</span>
            </div>
            <p class="sh-small sh-muted" style="margin:0">${b.why}</p>
            <div class="sh-bar" style="margin-top:.5rem"><span style="width:${(doneCount / b.chapters.length) * 100}%"></span></div>
          </div>
        </a>`;
      }).join('')}
    </div>
    <div class="sh-card" style="margin-top:1.2rem">
      <b>عن المصادر والرخص</b>
      <p class="sh-small sh-muted" style="margin:.4rem 0 0">${LIBRARY_NOTE}</p>
      <ul class="sh-small sh-muted" style="margin:.5rem 0 0">
        ${BOOKS.filter((b) => b.source.url).map((b) => `<li>${b.title} — <a href="${b.source.url}" target="_blank" rel="noopener">${b.source.name}</a> — ${b.source.license}</li>`).join('')}
      </ul>
    </div>`;
  return null;
}

function bookView(root, id) {
  const book = bookById(id);
  if (!book) { root.innerHTML = '<div class="sh-card">الكتاب مش موجود.</div>'; return null; }
  const c = coach(book.coach);
  const done = (store.get('books', {}) || {})[id] || {};
  root.innerHTML = `
    <a class="sh-btn sh-btn-ghost sh-btn-sm" href="#/library" style="margin-bottom:1rem">${icon('arrowRight')} المكتبة</a>
    <div class="sh-split sh-split-book">
      <div class="sh-book-cover" style="width:100%;height:250px">${plate(book.plate || BOOK_PLATE[book.id])}</div>
      <div>
        <h1 style="margin-bottom:.2rem">${book.title}</h1>
        <p class="sh-muted" style="margin:0 0 .5rem">${book.titleEn} · ${book.author} · ${book.year}</p>
        <p>${book.about}</p>
        <div class="sh-coach">
          <div class="sh-avatar">${em(c.emoji)}</div>
          <div><b class="sh-small">${c.name} — بيشرح الكتاب ده</b><p>${c.quote}</p></div>
        </div>
        <p class="sh-small sh-muted" style="margin-top:.7rem">
          المصدر: <a href="${book.source.url}" target="_blank" rel="noopener">${book.source.name}</a> — ${book.source.license}
        </p>
      </div>
    </div>

    <h2 style="margin-top:1.6rem">الفصول</h2>
    <div class="sh-grid" style="gap:.6rem">
      ${book.chapters.map((ch, i) => `
        <a class="sh-chapter ${done[ch.id] ? 'done' : ''}" href="#/book/${book.id}/${ch.id}" style="text-decoration:none;color:inherit">
          <span class="n">${i + 1}</span>
          <div style="flex:1">
            <b>${ch.title}</b>
            <div class="sh-small sh-muted">${ch.titleEn} · ${ch.minutes} دقايق</div>
          </div>
          ${done[ch.id] ? `<span class="sh-chip brand">${icon('check')}</span>` : '<span class="sh-chip">ابدأ</span>'}
        </a>`).join('')}
    </div>`;
  return null;
}

function chapterView(root, bookId, chapterId) {
  const book = bookById(bookId);
  const ch = book && book.chapters.find((x) => x.id === chapterId);
  if (!ch) { root.innerHTML = '<div class="sh-card">الفصل مش موجود.</div>'; return null; }
  const c = coach(book.coach);
  const idx = book.chapters.indexOf(ch);
  const next = book.chapters[idx + 1];

  root.innerHTML = `
    <a class="sh-btn sh-btn-ghost sh-btn-sm" href="#/book/${book.id}" style="margin-bottom:1rem">${icon('arrowRight')} ${book.title}</a>
    <div class="sh-lesson-view">
      <div>
        <div class="sh-row" style="margin-bottom:.4rem">
          <span class="sh-chip brand">فصل ${idx + 1}</span>
          <span class="sh-chip">${ch.minutes} دقايق</span>
          <span class="sh-chip">${book.author}</span>
        </div>
        <h1>${ch.title}</h1>
        ${ch.titleEn ? `<p class="sh-muted sh-small" style="margin-top:-.3rem">${ch.titleEn}</p>` : ''}
        <div class="sh-coach" style="margin:.8rem 0">
          <div class="sh-avatar">${em(c.emoji)}</div>
          <div><b class="sh-small">${c.name}</b><p>${ch.coachLine}</p></div>
        </div>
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
          <div id="bookBoard"></div>
          <div class="sh-small sh-muted" style="margin-top:.5rem">${ch.diagram.caption}</div>
          <div id="bookTask" class="sh-small" style="margin-top:.6rem;min-height:2.4rem;color:var(--muted)">
            ${ch.task ? 'دورك: نفّذ المطلوب على الرقعة.' : 'اتأمل الوضع، وبعدين اقرا الفصل اللي بعده.'}
          </div>
          <div class="sh-row" style="margin-top:.4rem">
            ${ch.task ? `<button class="sh-btn sh-btn-ghost sh-btn-sm" id="bookHint">${icon('bulb')} تلميح</button>` : ''}
            <button class="sh-btn sh-btn-primary sh-btn-sm" id="bookDone" style="margin-inline-start:auto">${icon('check')} علّم كمقروء</button>
          </div>
        </div>
        ${next ? `<a class="sh-btn sh-btn-ghost" style="margin-top:.7rem;width:100%" href="#/book/${book.id}/${next.id}">الفصل التالي: ${next.title} ${icon('arrowLeft')}</a>` : `<a class="sh-btn sh-btn-primary" style="margin-top:.7rem;width:100%" href="#/library">خلصت الكتاب ${icon('trophy')}</a>`}
        <div class="sh-small sh-muted" style="margin-top:.7rem">
          المصدر: <a href="${book.source.url}" target="_blank" rel="noopener">${book.source.name}</a><br>${book.source.license}
        </div>
      </div>
    </div>`;

  if (ch.sections) mountTries(root, ch.sections);
  if (ch.quiz) mountQuiz(root, ch.quiz);
  const game = new Chess(ch.task ? ch.task.fen : ch.diagram.fen);
  const board = new Board(root.querySelector('#bookBoard'), {
    game,
    playerColor: ch.task ? 'both' : 'none',
    interactive: !!ch.task,
    showCoords: false,
  });
  const fb = root.querySelector('#bookTask');

  if (ch.task) {
    const startFen = ch.task.fen;
    const g0 = new Chess(startFen);
    const target = g0.sanToMove(ch.task.solution[0]);
    board.onMove = (move) => {
      if (target && move.from === target.from && move.to === target.to && (target.promo || 0) === (move.promo || 0)) {
        sounds.win();
        fb.innerHTML = `<span style="color:var(--good);font-weight:700">${icon('check')} صح! </span>${ch.task.success}`;
        markDone();
        board.setInteractive(false);
      } else {
        sounds.error();
        game.undoMove();
        board.lastMove = null;
        board.render();
        fb.innerHTML = '<span style="color:var(--danger);font-weight:700">مش دي. </span>جرّب تاني.';
      }
    };
    root.querySelector('#bookHint').addEventListener('click', () => {
      fb.innerHTML = `${icon('bulb')} ${ch.task.hint}`;
      if (target) board.showHint(target);
    });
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
      toast('+10 نقاط', 'good', 1500);
    }
  }
  root.querySelector('#bookDone').addEventListener('click', markDone);

  return null;
}

/* ============================ الافتتاحيات ============================ */

export function openingsPage(root, ctx) {
  const m = ctx.path.match(/^\/opening\/([\w-]+)$/);
  if (m) return openingView(root, m[1]);
  return openingsList(root);
}

function openingsList(root) {
  root.innerHTML = `
    <h1>الافتتاحيات</h1>
    <p class="sh-muted">مش حفظ نقلات. كل افتتاحية هنا ليها 3 أفكار وخطط واضحة، وفيه مدرّب تشغّل عليه الافتتاحية من ذاكرتك.</p>
    <div class="sh-grid sh-grid-2">
      ${OPENINGS.map((o) => `
        <a class="sh-card" href="#/opening/${o.id}" style="text-decoration:none;color:inherit">
          <div class="sh-between">
            <h3 style="margin:0">${o.name}</h3>
            <span class="sh-chip">${o.level}</span>
          </div>
          <p class="sh-small sh-muted" style="margin:.4rem 0">${o.moves.join(' ')}</p>
          <p class="sh-small" style="margin:0">${o.idea.slice(0, 110)}…</p>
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
          fb.textContent = `صح. النقلة ${step} من ${o.moves.length}. كمّل.`;
        }
      } else {
        sounds.error();
        game.undoMove();
        board.lastMove = null;
        board.render();
        fb.innerHTML = `<span style="color:var(--danger);font-weight:700">مش دي. </span>النقلة الصح رقم ${step + 1}.`;
      }
    };
    fb.textContent = 'دورك: العب النقلة الأولى من الافتتاحية.';
  });

  root.querySelector('#resetBtn').addEventListener('click', reset);

  return () => clearInterval(timer);
}
