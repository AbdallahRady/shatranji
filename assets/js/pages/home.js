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

const DEMO = ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Bg4', 'dxe5', 'Bxf3', 'Qxf3', 'dxe5',
  'Bc4', 'Nf6', 'Qb3', 'Qe7', 'Nc3', 'c6', 'Bg5', 'b5', 'Nxb5', 'cxb5',
  'Bxb5+', 'Nbd7', 'O-O-O', 'Rd8', 'Rxd7', 'Rxd7', 'Rd1', 'Qe6', 'Bxd7+', 'Nxd7',
  'Qb8+', 'Nxb8', 'Rd8#'];

export function render(root, ctx) {
  const doneLessons = Object.keys(store.get('lessons', {}) || {}).length;
  const donePuzzles = Object.keys(store.get('puzzles', {}) || {}).length;
  const xp = store.get('xp', 0) || 0;

  root.innerHTML = `
  <section class="sh-hero">
    <div>
      <span class="sh-chip brand">منصة عربية بالكامل · مجانية</span>
      <h1>اتعلّم الشطرنج<br/>من أول حركة لحد أول فوز</h1>
      <p class="lead">
        بورد سلس زي اللي متعوّد عليه، بوتات بمستويات مختلفة، دروس تفاعلية، تمارين محسوبة،
        تحليل لمبارياتك، ومكتبة كتب شطرنج مشروحة بالعربي — كل ده في مكان واحد.
      </p>
      <div class="sh-hero-actions">
        <a class="sh-btn sh-btn-primary" href="#/play">${icon('play')} العب دلوقتي</a>
        <a class="sh-btn sh-btn-ghost" href="#/lessons">${icon('cap')} ابدأ من الدرس الأول</a>
        <a class="sh-btn sh-btn-ghost" href="#/library">${icon('book')} المكتبة</a>
      </div>
      <div class="sh-stats">
        <div class="sh-stat"><b>${LESSONS.length}</b><span>درس تفاعلي</span></div>
        <div class="sh-stat"><b>${PUZZLES.length}</b><span>تمرين محسوب</span></div>
        <div class="sh-stat"><b>${BOOKS.length}</b><span>كتاب مشروح</span></div>
        <div class="sh-stat"><b>${BOTS.length}</b><span>بوت</span></div>
        <div class="sh-stat"><b>${COACHES.length}</b><span>مدرب</span></div>
      </div>
    </div>
    <div class="sh-hero-board">
      <div id="heroBoard"></div>
      <div class="sh-small sh-muted" style="text-align:center;margin-top:.5rem">
        مباراة الأوبرا — مورفي ١٨٥٨ · بتتلعب لوحدها
      </div>
    </div>
  </section>

  <div class="sh-section-title"><h2>ابدأ من هنا</h2></div>
  <div class="sh-grid sh-grid-3">
    <a class="sh-card" href="#/play" style="text-decoration:none;color:inherit">
      <div class="sh-card-ico">${icon('play')}</div>
      <h3>العب ضد بوت</h3>
      <p class="sh-muted sh-small">6 بوتات من مستوى المبتدئ لحد الأستاذ. كل بوت بيعلّمك حاجة مختلفة.</p>
    </a>
    <a class="sh-card" href="#/lessons" style="text-decoration:none;color:inherit">
      <div class="sh-card-ico">${icon('cap')}</div>
      <h3>الدروس التفاعلية</h3>
      <p class="sh-muted sh-small">كل درس شرح قصير + تمرين على رقعة حقيقية. مش هتقرأ بس، هتلعب.</p>
    </a>
    <a class="sh-card" href="#/analyze" style="text-decoration:none;color:inherit">
      <div class="sh-card-ico">${icon('chart')}</div>
      <h3>حلّل مبارياتك</h3>
      <p class="sh-muted sh-small">الصق PGN من chess.com أو ارفع مباراتك من الموقع، وشوف كل غلطة وسببها.</p>
    </a>
    <a class="sh-card" href="#/library" style="text-decoration:none;color:inherit">
      <div class="sh-card-ico">${icon('book')}</div>
      <h3>المكتبة</h3>
      <p class="sh-muted sh-small">كتب شطرنج كلاسيكية من الملك العام، مشروحة بالعربي على يد مدربين.</p>
    </a>
    <a class="sh-card" href="#/puzzles" style="text-decoration:none;color:inherit">
      <div class="sh-card-ico">${icon('puzzle')}</div>
      <h3>التمارين</h3>
      <p class="sh-muted sh-small">${PUZZLES.length} مسألة متحقق منها بالمحرك. كل مسألة بتبني نمط في دماغك.</p>
    </a>
    <a class="sh-card" href="#/engine" style="text-decoration:none;color:inherit">
      <div class="sh-card-ico">${icon('bot')}</div>
      <h3>غرفة المحرك</h3>
      <p class="sh-muted sh-small">شوف الكود اللي بيخلي البوت يفكر، وغيّر أرقام التقييم وشوفه بيتغير.</p>
    </a>
  </div>

  <div class="sh-section-title"><h2>مسار التعلّم المقترح</h2><span class="sh-chip">4 أسابيع</span></div>
  <div class="sh-grid sh-grid-4">
    <div class="sh-card"><span class="sh-chip brand">الأسبوع 1</span><h3 style="margin-top:.5rem">الأساسيات</h3><p class="sh-small sh-muted">الرقعة، حركة كل قطعة، الأكل، الكش. دروس 1 لـ 8.</p></div>
    <div class="sh-card"><span class="sh-chip brand">الأسبوع 2</span><h3 style="margin-top:.5rem">النهايات</h3><p class="sh-small sh-muted">كش مات بالوزير والرخ، الترقية، ونهايات البيادق.</p></div>
    <div class="sh-card"><span class="sh-chip brand">الأسبوع 3</span><h3 style="margin-top:.5rem">التكتيك</h3><p class="sh-small sh-muted">الشوكة، التثبيت، الكش المكشوف، وتمارين محسوبة.</p></div>
    <div class="sh-card"><span class="sh-chip brand">الأسبوع 4</span><h3 style="margin-top:.5rem">الخطط</h3><p class="sh-small sh-muted">الافتتاحيات، هيكل البيادق، وتحليل مبارياتك.</p></div>
  </div>

  <div class="sh-section-title"><h2>تقدّمك</h2></div>
  <div class="sh-card">
    <div class="sh-between">
      <div>
        <h3 style="margin:0">${xp} نقطة</h3>
        <p class="sh-small sh-muted" style="margin:.2rem 0 0">
          ${doneLessons} من ${LESSONS.length} درس · ${donePuzzles} من ${PUZZLES.length} تمرين
        </p>
      </div>
      <div class="sh-row">
        <a class="sh-btn sh-btn-sm sh-btn-ghost" href="#/lessons">كمّل الدروس</a>
        <a class="sh-btn sh-btn-sm sh-btn-ghost" href="#/puzzles">حل تمرين</a>
      </div>
    </div>
    <div class="sh-bar" style="margin-top:.8rem">
      <span style="width:${Math.min(100, Math.round(((doneLessons + donePuzzles) / (LESSONS.length + PUZZLES.length)) * 100))}%"></span>
    </div>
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
