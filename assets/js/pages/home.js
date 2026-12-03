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
  <section class="tb-hero">
    <div class="tb-glow"></div>
    <div>
      <h1>اجلس على<br>الطاولة،<br><span>وابدأ.</span></h1>
      <p class="tb-sub">منهج عربي كامل: رقعة تفاعلية، بوتات، تحليل مبارياتك، ومكتبة كلاسيكية مشروحة.</p>
      <div class="tb-actions">
        <a class="sh-btn sh-btn-primary" href="#/play">العب ضد بوت</a>
        <a class="sh-btn" href="#/lessons">شوف الدروس</a>
        <a class="sh-btn" href="#/library">المكتبة</a>
      </div>
    </div>
    <div class="tb-stage">
      <span class="tb-tag">مباراة الأوبرا · مورفي ١٨٥٨</span>
      <div id="heroBoard"></div>
      <div class="tb-cap">بتتلعب لوحدها</div>
    </div>
  </section>
  <div class="tb-marquee"><span>${LESSONS.length} درسًا تفاعليًا</span><b>${PUZZLES.length} تمرينًا</b><span>${BOTS.length} بوتات</span><b>${BOOKS.length} كتب مشروحة</b><span>${COACHES.length} مدربين</span></div>

  <div class="sh-section-title" style="margin-top:2.2rem"><h2>اللي هتلاقيه جوه</h2></div>
  <div class="tb-row">
    <a class="tb-c" href="#/play"><div class="tb-num">01</div><h3>بوتات بمزاج</h3><p>ستة خصوم من المبتدئ للأستاذ، كل واحد بيضغط على نقطة ضعف مختلفة فيك.</p></a>
    <a class="tb-c" href="#/lessons"><div class="tb-num">02</div><h3>دروس على الرقعة</h3><p>شرح قصير وتمرين حقيقي. مش هتقرأ بس، هتلعب.</p></a>
    <a class="tb-c" href="#/analyze"><div class="tb-num">03</div><h3>تحليل مبارياتك</h3><p>الصق PGN من chess.com وشوف كل غلطة وسببها بالعربي.</p></a>
    <a class="tb-c" href="#/library"><div class="tb-num">04</div><h3>كتب على الطاولة</h3><p>Capablanca وLasker مشروحين، والمصدر والترخيص مكتوبين.</p></a>
    <a class="tb-c" href="#/puzzles"><div class="tb-num">05</div><h3>تمارين محسوبة</h3><p>${PUZZLES.length} مسألة متحقق منها بالمحرك.</p></a>
    <a class="tb-c" href="#/engine"><div class="tb-num">06</div><h3>غرفة المحرك</h3><p>غيّر أرقام التقييم وشوف البوت بيفكر إزاي.</p></a>
  </div>

  <div class="sh-section-title" style="margin-top:2.2rem"><h2>مسار ٤ أسابيع</h2></div>
  <div class="tb-path">
    <div><small>الأسبوع ١</small><h3>الأساسيات</h3><p>الرقعة، حركة القطع، الأكل، الكش.</p></div>
    <div><small>الأسبوع ٢</small><h3>النهايات</h3><p>كش مات بالوزير والرخ، الترقية.</p></div>
    <div><small>الأسبوع ٣</small><h3>التكتيك</h3><p>الشوكة، التثبيت، الكش المكشوف.</p></div>
    <div><small>الأسبوع ٤</small><h3>الخطط</h3><p>الافتتاحيات وهيكل البيادق.</p></div>
  </div>

  <div class="sh-section-title" style="margin-top:2.2rem"><h2>تقدّمك</h2></div>
  <div class="sh-card">
    <div class="sh-between">
      <div>
        <h3 style="margin:0">${xp} نقطة</h3>
        <p class="sh-small sh-muted" style="margin:.2rem 0 0">${doneLessons} من ${LESSONS.length} درس · ${donePuzzles} من ${PUZZLES.length} تمرين</p>
      </div>
      <div class="sh-row">
        <a class="sh-btn sh-btn-sm" href="#/lessons">كمّل الدروس</a>
        <a class="sh-btn sh-btn-sm" href="#/puzzles">حل تمرين</a>
      </div>
    </div>
    <div class="sh-bar" style="margin-top:.8rem"><span style="width:${Math.min(100, Math.round(((doneLessons + donePuzzles) / (LESSONS.length + PUZZLES.length)) * 100))}%"></span></div>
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
