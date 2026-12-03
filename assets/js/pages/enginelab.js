/* غرفة المحرك: شرح الكود + تجربة أوزان التقييم */
import { Board } from '../board.js';
import { Chess, searchBestMove, setWeights } from '../engine.js';
import { toast } from '../ui.js';
import { icon } from '../icons.js';

const POSITIONS = [
  { name: 'الوضع الابتدائي', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
  { name: 'وسط المباراة', fen: 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10' },
  { name: 'ملك في خطر', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 1' },
  { name: 'نهاية المباراة', fen: '8/5ppk/8/8/8/6P1/5P1P/6K1 w - - 0 1' },
];

const CODE = `<span class="c">// دالة التقييم: بتحوّل الرقعة لرقم واحد</span>
<span class="k">function</span> evaluate(game) {
  <span class="k">let</span> score = 0;
  <span class="k">for</span> (<span class="k">const</span> piece <span class="k">of</span> game.board) {
    <span class="k">const</span> v = VALUE[piece] * w.material    <span class="c">// قيمة المادة</span>
            + PST[piece][square] * w.position; <span class="c">// مكان القطعة</span>
    score += color === WHITE ? v : -v;
  }
  <span class="k">return</span> score; <span class="c">// موجب = الأبيض أحسن</span>
}`;

export function render(root, ctx) {
  root.innerHTML = `
    <h1>غرفة المحرك</h1>
    <p class="sh-muted">
      هنا بتشوف إزاي برنامج بيلعب شطرنج. المحرك اللي على الموقع ده مكتوب بالكامل بـ JavaScript،
      ومفتوح المصدر — تقدر تقرا كوده وتعدّله.
    </p>

    <div class="sh-grid" style="grid-template-columns:minmax(0,1fr) 400px;align-items:start">
      <div>
        <div class="sh-card" style="padding:.8rem">
          <div class="sh-between" style="margin-bottom:.5rem">
            <select class="sh-input" id="posSel" style="max-width:260px">
              ${POSITIONS.map((p, i) => `<option value="${i}">${p.name}</option>`).join('')}
            </select>
            <button class="sh-btn sh-btn-primary sh-btn-sm" id="thinkBtn">${icon('bot')} فكّر</button>
          </div>
          <div id="labBoard"></div>
          <div class="sh-small sh-muted" id="labStatus" style="margin-top:.5rem">اختار وضع، وبعدين اضغط «فكّر».</div>
        </div>

        <div class="sh-card" style="margin-top:.8rem">
          <b>أفضل النقلات حسب المحرك</b>
          <div id="ranked" class="sh-small sh-muted" style="margin-top:.5rem">لسه مفيش حساب.</div>
        </div>
      </div>

      <div>
        <div class="sh-card">
          <b>أوزان التقييم</b>
          <p class="sh-small sh-muted">غيّر الأرقام وشوف البوت بيتغير. ده أبسط شكل من أشكال «تدريب» محرك.</p>
          <div class="sh-slider"><label>المادة</label><input type="range" id="wMaterial" min="0" max="2" step="0.1" value="1" /><b id="vMaterial">1</b></div>
          <div class="sh-slider"><label>المكان</label><input type="range" id="wPosition" min="0" max="3" step="0.1" value="1" /><b id="vPosition">1</b></div>
          <div class="sh-slider"><label>أمان الملك</label><input type="range" id="wKing" min="0" max="3" step="0.1" value="1" /><b id="vKing">1</b></div>
          <div class="sh-slider"><label>حرية الحركة</label><input type="range" id="wMobility" min="0" max="3" step="0.1" value="1" /><b id="vMobility">1</b></div>
          <button class="sh-btn sh-btn-ghost sh-btn-sm" id="resetW" style="margin-top:.3rem">رجّع الأوزان الأصلية</button>
        </div>

        <div class="sh-card" style="margin-top:.8rem">
          <b>الكود</b>
          <pre class="sh-code" style="margin-top:.5rem">${CODE}</pre>
          <p class="sh-small sh-muted" style="margin-top:.5rem">
            الملف الكامل: <code>assets/js/engine.js</code>. التقييم بيرجع رقم بالسنتيباون (100 = بيدق واحد).
          </p>
        </div>
      </div>
    </div>`;

  let current = 0;
  const game = new Chess(POSITIONS[0].fen);
  const board = new Board(root.querySelector('#labBoard'), {
    game, interactive: false, playerColor: 'none', showCoords: false,
  });
  const status = root.querySelector('#labStatus');
  const ranked = root.querySelector('#ranked');

  root.querySelector('#posSel').addEventListener('change', (e) => {
    current = Number(e.target.value);
    game.load(POSITIONS[current].fen);
    board.setGame(game);
    board.lastMove = null;
    board.render();
    status.textContent = 'وضع جديد. اضغط «فكّر» عشان تشوف اختيار المحرك.';
    ranked.textContent = 'لسه مفيش حساب.';
  });

  ['Material', 'Position', 'King', 'Mobility'].forEach((key) => {
    const input = root.querySelector('#w' + key);
    const out = root.querySelector('#v' + key);
    input.addEventListener('input', () => {
      out.textContent = input.value;
      applyWeights();
    });
  });

  function applyWeights() {
    setWeights({
      material: Number(root.querySelector('#wMaterial').value),
      position: Number(root.querySelector('#wPosition').value),
      kingSafety: Number(root.querySelector('#wKing').value),
      mobility: Number(root.querySelector('#wMobility').value),
    });
  }

  root.querySelector('#resetW').addEventListener('click', () => {
    ['Material', 'Position', 'King', 'Mobility'].forEach((key) => {
      root.querySelector('#w' + key).value = 1;
      root.querySelector('#v' + key).textContent = '1';
    });
    applyWeights();
    toast('الأوزان رجعت لأصلها', 'info', 1500);
  });

  root.querySelector('#thinkBtn').addEventListener('click', () => {
    applyWeights();
    status.textContent = 'المحرك بيفكر...';
    setTimeout(() => {
      const res = searchBestMove(game, { depth: 3, timeMs: 2500 });
      if (!res.move) { status.textContent = 'مفيش نقلات متاحة في الوضع ده.'; return; }
      const list = (res.ranked || []).slice(0, 6);
      ranked.innerHTML = list.map((r, i) => {
        const san = game.moveToSan(r.move);
        const score = (r.score / 100).toFixed(2);
        return `<div class="sh-between" style="padding:.25rem 0;border-bottom:1px solid var(--line)">
          <span><b>${i + 1}.</b> ${san}</span>
          <span class="${r.score > 50 ? 'cls-best' : r.score < -50 ? 'cls-blunder' : ''}">${score}</span>
        </div>`;
      }).join('');
      status.textContent = `أفضل نقلة: ${game.moveToSan(res.move)} · العمق 3 · ${res.nodes} موضع اتقيّم · ${res.ms || 0} مللي ثانية`;
      board.showHint(res.move);
    }, 30);
  });

  return () => setWeights({});
}
