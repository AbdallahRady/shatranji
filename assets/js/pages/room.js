/* غرفة لعب خاص: مباراة بين لاعبين على جهازين عن طريق لينك، من غير حساب */
import { Board } from '../board.js';
import { mountMoveHistory } from '../movehistory.js';
import { newKey, importChatKey, encryptChat, decryptChat } from '../chatcrypto.js';
import { boardSettingsHTML, bindBoardSettings } from '../boardprefs.js';
import { Chess, sqName } from '../engine.js';
import { Link } from '../net.js';
import { icon } from '../icons.js';
import { toast } from '../ui.js';
import { parsePgn } from '../analysis.js';
import { evalGame, lightRows, summarizeGame, summaryHTML } from '../gamestats.js';

const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
const PROMO = { 5: 'q', 4: 'r', 3: 'b', 2: 'n' };

const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

const RESULT = {
  checkmate: 'كش مات',
  stalemate: 'تعادل: الملك اتسد',
  material: 'تعادل: قطع مش كفاية',
  fifty: 'تعادل: قاعدة الخمسين',
  repetition: 'تعادل: تكرار الوضع',
  resign: 'استسلام',
  time: 'خلص الوقت',
};

function rndCode(n) {
  const a = new Uint32Array(n);
  try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 1e9); }
  let s = '';
  for (let i = 0; i < n; i++) s += ALPHA[a[i] % ALPHA.length];
  return s;
}

function savedMoves(id) {
  try {
    const raw = window.localStorage.getItem('shatranji.room.' + id);
    const arr = raw ? JSON.parse(raw) : null;
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
}

function saveMoves(id, moves) {
  try { window.localStorage.setItem('shatranji.room.' + id, JSON.stringify(moves)); } catch (e) { /* تجاهل */ }
}

function colorName(c) { return c === 'w' ? 'الأبيض' : 'الأسود'; }

/* ---------------- اللوبي ---------------- */

function lobby(root, ctx) {
  root.innerHTML = `
  <div class="sh-page-h">
    <h2>لعب مع صاحبك</h2>
    <p class="sh-muted">غرفة بلينك، من غير حساب ولا تسجيل. تبعت اللينك لصاحبك، يفتحه من موبايله، وتلعبوا على طول.</p>
  </div>
  <div class="sh-grid-2">
    <div class="sh-card">
      <h3 style="margin-top:0">اعمل غرفة</h3>
      <p class="sh-small sh-muted">انت الأبيض. هتاخد لينك تبعته لصاحبك، وأول ما يفتحه تبدأوا.</p>
      <button class="sh-btn sh-btn-primary" id="mkBtn" style="width:auto;min-width:220px">${icon('handshake')} اعمل غرفة جديدة</button>
    </div>
    <div class="sh-card">
      <h3 style="margin-top:0">ادخل بكود</h3>
      <p class="sh-small sh-muted">لو صاحبك باعتلك كود من ٦ حروف.</p>
      <div class="sh-row" style="gap:.4rem">
        <input class="sh-input" id="codeIn" maxlength="10" placeholder="الكود" style="flex:1">
        <button class="sh-btn sh-btn-primary" id="goBtn">ادخل</button>
      </div>
    </div>
  </div>
  <div class="sh-card" style="margin-top:.8rem">
    <b class="sh-small">إزاي بتشتغل</b>
    <ul class="sh-small sh-muted" style="margin:.4rem 0 0;padding-inline-start:1.1rem;line-height:1.9">
      <li>الغرفة عبارة عن لينك فيه كود عشوائي، مفيش قايمة عامة ولا ترتيب ولا تقييم.</li>
      <li>اللي بيعمل الغرفة بيلعب بالأبيض، واللي بيفتح اللينك بيلعب بالأسود.</li>
      <li>النقلات بتوصل بين الجهازين في أقل من ثانية عادةً، ولو النت فصل بتحاول ترجع لوحدها.</li>
      <li>اللينك خاص بيك، بس الغرفة للعب بس، متبعتش فيها حاجة شخصية.</li>
    </ul>
  </div>`;

  root.querySelector('#mkBtn').addEventListener('click', () => {
    const id = rndCode(6);
    ctx.navigate('/room/' + id + '?host=1&k=' + newKey());
  });
  const go = () => {
    const v = (root.querySelector('#codeIn').value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    if (v.length < 4) { toast('الكود قصير'); return; }
    ctx.navigate('/room/' + v);
  };
  root.querySelector('#goBtn').addEventListener('click', go);
  root.querySelector('#codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  return null;
}

/* ---------------- الغرفة ---------------- */

function room(root, ctx, id) {
  const host = ctx.params.get('host') === '1';
  let myColor = host ? 'w' : 'b';
  const me = 'p' + rndCode(10);
  /* المفتاح جاي في اللينك. صاحب الغرفة لو فتحها بلينك قديم من غير مفتاح، بنعمل واحد
     ونحدّث اللينك في العنوان عشان زرار النسخ يبعت اللينك الكامل. */
  let keyRaw = ctx.params.get('k') || '';
  if (!keyRaw && host) {
    keyRaw = newKey();
    try { history.replaceState(null, '', location.pathname + location.search + '#/room/' + id + '?host=1&k=' + keyRaw); } catch (e) { /* تجاهل */ }
  }
  const shareUrl = location.origin + location.pathname + '#/room/' + id + (keyRaw ? '?k=' + keyRaw : '');

  const st = {
    game: new Chess(),
    moves: [],
    sans: [],
    over: null,
    remote: false,
    oppPresent: false,
    oppSeen: 0,
    oppColor: host ? 'b' : 'w',
    switched: false,
    req: false,
    theirs: false,
    closed: false,
    key: null,
  };

  root.innerHTML = `
  <div class="sh-page-h">
    <h2>غرفة ${id}</h2>
    <p class="sh-muted">اللي بيعمل الغرفة بيلعب بالأبيض. ابعت اللينك لصاحبك وابدأوا.</p>
  </div>
  <div class="sh-play">
    <div class="sh-play-board">
      <div class="sh-player" id="pTop"></div>
      <div id="boardHost" class="sh-board-wrap" style="margin:.6rem 0"></div>
      <div class="sh-player" id="pBot"></div>
      <div class="sh-row" style="justify-content:center;margin-top:.6rem;gap:.4rem">
        <span class="sh-chip" id="turnChip">دور الأبيض</span>
        <span class="sh-chip" id="netChip">بيوصل…</span>
      </div>
    </div>
    <div class="sh-side">
      <div class="sh-card">
        <div class="sh-between" style="margin-bottom:.4rem">
          <b class="sh-small">لينك الغرفة</b>
          <span class="sh-chip" id="codeChip">${id}</span>
        </div>
        <input class="sh-input" id="linkBox" readonly value="${shareUrl}" style="font-size:.78rem">
        <div class="sh-row" style="margin-top:.5rem;gap:.4rem">
          <button class="sh-btn sh-btn-primary" id="copyBtn" style="flex:1">انسخ اللينك</button>
          <button class="sh-btn sh-btn-ghost" id="shareBtn" style="display:none">شارك</button>
        </div>
        <p class="sh-small sh-muted" id="waitLine" style="margin:.55rem 0 0">مستني صاحبك يفتح اللينك…</p>
      </div>
      <div class="sh-card" style="padding:.6rem">
        <div class="sh-between" style="margin-bottom:.4rem">
          <b class="sh-small">النقلات</b>
          <span class="sh-small sh-muted" id="moveCount">٠</span>
        </div>
        <div class="sh-moves" id="moves"><div class="sh-empty sh-small">لسه مفيش نقلات</div></div>
      </div>
      <div class="sh-card" style="padding:.6rem">
        <div class="sh-between" style="margin-bottom:.4rem">
          <b class="sh-small">شات الغرفة</b>
          <span class="sh-small sh-muted" id="chatHint">مستني الخصم</span>
        </div>
        <div class="sh-chat" id="chatLog"><div class="sh-empty sh-small">لسه مفيش كلام</div></div>
        <div class="sh-row" style="gap:.4rem;margin-top:.45rem">
          <input class="sh-input" id="chatIn" maxlength="200" placeholder="اكتب رسالة…" style="flex:1">
          <button class="sh-btn sh-btn-primary" id="chatSend">ابعت</button>
        </div>
        <p class="sh-small sh-muted" style="margin:.45rem 0 0">الرسايل بتتشفر على جهازك قبل ما تطلع، والمفتاح جوه اللينك اللي بعتّه للخصم. اللي معاه اللينك كامل يقدر يقرا، والبروكر العام بيشوف تشفير بس. مش بيتحفظ بعد ما تقفل الصفحة.</p>
      </div>
      <div class="sh-card" id="resultCard" style="display:none"></div>
      <div class="sh-controls">
        <button class="sh-btn sh-btn-ghost" id="flipBtn">${icon('refresh')} اقلب</button>
        <button class="sh-btn sh-btn-ghost" id="newBtn">${icon('dice')} مباراة جديدة</button>
        <button class="sh-btn sh-btn-ghost" id="resignBtn">${icon('flag')} استسلم</button>
        ${host ? '<button class="sh-btn sh-btn-ghost" id="closeBtn">اقفل الغرفة</button>' : ''}
      </div>
      ${boardSettingsHTML()}

      <div class="sh-card" style="padding:.7rem">
        <b class="sh-small">ملاحظة</b>
        <p class="sh-small sh-muted" style="margin:.3rem 0 0">الغرفة بتفضل شغالة طول ما الصفحة مفتوحة. لو قفلت الصفحة النقلات بتتحفظ على جهازك وترجع لما تفتح نفس اللينك تاني.</p>
      </div>
    </div>
  </div>`;

  bindBoardSettings(root);
  const boardHost = root.querySelector('#boardHost');
  const movesEl = root.querySelector('#moves');
  const turnChip = root.querySelector('#turnChip');
  const netChip = root.querySelector('#netChip');
  const waitLine = root.querySelector('#waitLine');
  const topP = root.querySelector('#pTop');
  const botP = root.querySelector('#pBot');
  const resultCard = root.querySelector('#resultCard');
  const chatLog = root.querySelector('#chatLog');
  const chatIn = root.querySelector('#chatIn');
  const chatSendBtn = root.querySelector('#chatSend');
  const chatHint = root.querySelector('#chatHint');

  st.board = new Board(boardHost, {
    game: st.game,
    orientation: myColor,
    playerColor: myColor,
    premove: true,
    onMove: (move) => localMove(move),
  });

  let hist = null;
  hist = mountMoveHistory(st.board, () => st.game, boardHost);

  const net = new Link({
    topic: 'shatranji/v1/' + id,
    clientId: me,
    onState: (s) => setNet(s),
    onMessage: (m) => {
      if (!m || m.from === me) return;
      onMsg(m);
    },
  });

  function send(obj) {
    net.publish(Object.assign({ from: me, c: myColor }, obj));
  }

  function addChat(who, text) {
    const empty = chatLog.querySelector('.sh-empty');
    if (empty) empty.remove();
    const d = document.createElement('div');
    d.className = 'sh-chat-m' + (who === 'me' ? ' me' : '');
    d.textContent = text;
    chatLog.appendChild(d);
    while (chatLog.children.length > 60) chatLog.removeChild(chatLog.firstChild);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  async function sendChat() {
    const t = String(chatIn.value || '').trim().slice(0, 200);
    if (!t) return;
    if (!st.key) { toast('الشات مقفول: اللينك اللي معاك ناقص المفتاح.'); return; }
    if (!st.oppPresent) { toast('الخصم لسه مجاش. ابعتله لينك الغرفة الأول.'); return; }
    const env = await encryptChat(st.key, t);
    if (!env) { toast('مش قادر يشفّر الرسالة دلوقتي.'); return; }
    send({ t: 'chat', e: env });
    addChat('me', t);
    chatIn.value = '';
  }

  importChatKey(keyRaw).then((k) => {
    st.key = k;
    if (!k) {
      chatIn.disabled = true;
      chatSendBtn.disabled = true;
      chatIn.placeholder = 'الشات مقفول';
      chatLog.innerHTML = '<div class="sh-empty sh-small">الشات مقفول لأن اللينك اللي فتحت بيه الغرفة ناقص المفتاح. اطلب من اللي عمل الغرفة يبعتلك اللينك كامل من زرار «انسخ اللينك»، وبعدها الشات بيفتح لوحده من غير أي خطوة زيادة.</div>';
    }
    paintPlayers();
  });

  chatSendBtn.addEventListener('click', sendChat);
  chatIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); sendChat(); }
  });

  function setNet(s) {
    if (s === 'online') {
      netChip.textContent = 'متصل';
      send({ t: 'hello' });
    } else if (s === 'connecting') {
      netChip.textContent = 'بيوصل…';
    } else if (s === 'reconnect') {
      netChip.textContent = 'بنحاول نرجع…';
    } else {
      netChip.textContent = 'مفيش اتصال';
    }
  }

  function paintPlayers() {
    const mine = `<div class="sh-avatar">${icon('user')}</div>
      <div class="sh-player-info"><b>إنت</b><span>${colorName(myColor)}</span></div>`;
    const opp = st.oppPresent
      ? `<div class="sh-avatar">${icon('user')}</div>
         <div class="sh-player-info"><b>خصمك</b><span>${colorName(st.oppColor)}</span></div>`
      : `<div class="sh-avatar">${icon('clock')}</div>
         <div class="sh-player-info"><b>مستني الخصم…</b><span>ابعتله اللينك</span></div>`;
    const mineIsBottom = st.board.orientation === myColor;
    if (mineIsBottom) { botP.innerHTML = mine; topP.innerHTML = opp; }
    else { topP.innerHTML = mine; botP.innerHTML = opp; }
    if (st.closed) chatHint.textContent = 'الغرفة اتقفلت';
    else if (!st.key) chatHint.textContent = 'الشات مقفول: اللينك ناقص المفتاح';
    else chatHint.textContent = st.oppPresent ? 'الخصم معاك' : 'مستني الخصم';
    waitLine.textContent = st.oppPresent
      ? 'الخصم معاك. لو قفل الصفحة النقلات بتتحفظ على جهازك.'
      : 'مستني صاحبك يفتح اللينك…';
  }

  function paintMoves() {
    if (!st.sans.length) {
      movesEl.innerHTML = '<div class="sh-empty sh-small">لسه مفيش نقلات</div>';
      root.querySelector('#moveCount').textContent = '٠';
      return;
    }
    const rows = [];
    for (let i = 0; i < st.sans.length; i += 2) {
      rows.push(`<div class="sh-move-row"><span class="sh-small sh-muted">${AR(i / 2 + 1)}.</span><b>${st.sans[i] || ''}</b><b>${st.sans[i + 1] || ''}</b></div>`);
    }
    movesEl.innerHTML = rows.join('');
    root.querySelector('#moveCount').textContent = AR(st.sans.length);
  }

  function paintTurn() {
    const turn = st.game.turn === 0 ? 'w' : 'b';
    if (st.over) turnChip.textContent = 'خلصت';
    else if (turn === myColor) turnChip.textContent = 'دورك';
    else turnChip.textContent = 'دور الخصم';
  }

  function paint() {
    if (hist) hist.refresh();
    paintPlayers();
    paintMoves();
    paintTurn();
    const s = st.game.status();
    if (s.over && !st.over) finish(s.reason);
    st.board.setInteractive(!st.over && !st.closed);
  }

  function finish(reason, winner = null) {
    if (st.over) return;
    st.over = reason;
    const turn = st.game.turn === 0 ? 'w' : 'b';
    let verdict = 'خلصت';
    const win = winner || (reason === 'checkmate' ? (turn === 'w' ? 'b' : 'w') : null);
    if (win) verdict = win === myColor ? 'إنت كسبت' : 'الخصم كسب';
    else if (reason !== 'resign') verdict = 'تعادل';
    else verdict = 'خلصت بالاستسلام';
    resultCard.style.display = 'block';
    resultCard.innerHTML = `<div class="sh-between" style="margin-bottom:.4rem">
        <b>خلصت المباراة</b><span class="sh-chip">${RESULT[reason] || 'خلصت'}</span>
      </div>
      <p style="margin:.2rem 0 .5rem;font-weight:700">${verdict}</p>
      <button class="sh-btn sh-btn-primary" id="rmAsk" style="margin-top:.1rem">مباراة تانية</button>
      <p class="sh-small sh-muted" style="margin:.45rem 0 0">لو الاتنين وافقوا، الألوان بتتبدل.</p>`;
    const rm = resultCard.querySelector('#rmAsk');
    if (rm) rm.addEventListener('click', () => askRematch());
    paintTurn();
    toast('خلصت: ' + (RESULT[reason] || ''));
    roomAccuracy();
  }

  /* دقة المباراة بنفس حساب صفحة التحليل (Stockfish محلي في المتصفح) */
  async function roomAccuracy() {
    let pgn = '';
    (st.sans || []).forEach((san, i) => { if (i % 2 === 0) pgn += `${i / 2 + 1}. `; pgn += san + ' '; });
    pgn = pgn.trim();
    const host = document.createElement('div');
    host.className = 'acc-host';
    host.style.marginTop = '.7rem';
    resultCard.appendChild(host);
    let parsed = null;
    try { parsed = parsePgn(pgn); } catch (e) { parsed = null; }
    if (!parsed || parsed.moves.length < 4) { host.innerHTML = '<p class="sh-small sh-muted">المباراة قصيرة قوي، مفيش دقة تتحسب.</p>'; return; }
    host.innerHTML = '<p class="sh-small sh-muted" id="rmAccMsg">بنحسب دقة المباراة بـ Stockfish…</p><div class="sh-bar"><span id="rmAccBar" style="width:0%"></span></div>';
    try {
      const ev = await evalGame(parsed, 12, {
        pgn,
        cancelled: () => !host.isConnected,
        onProgress: (d, all) => {
          const bar = host.querySelector('#rmAccBar'); const msg = host.querySelector('#rmAccMsg');
          if (bar) bar.style.width = Math.round((d / all) * 100) + '%';
          if (msg) msg.textContent = `بنحسب دقة المباراة… ${d} من ${all}`;
        },
      });
      if (!ev || !host.isConnected) return;
      const sum = summarizeGame(lightRows(parsed, ev));
      host.innerHTML = summaryHTML(sum, { w: myColor === 'w' ? 'إنت' : 'الخصم', b: myColor === 'b' ? 'إنت' : 'الخصم' }, myColor);
    } catch (e) {
      host.innerHTML = `<div class="sh-alert is-warn">
        <span class="sh-alert-icon" aria-hidden="true">!</span>
        <div class="sh-alert-body">
          <p class="sh-alert-title">الدقة مش جاهزة دلوقتي</p>
          <p class="sh-small sh-muted">المحرك مش جاهز، فمقدرناش نحسب الدقة.</p>
        </div>
      </div>`;
    }
  }

  /* مباراة تانية: لازم الطرفين يوافقوا، وبعدها الألوان بتتبدل */
  function askRematch() {
    if (st.closed) return;
    st.req = true;
    send({ t: 'rematch' });
    if (st.theirs) { startRematch(); return; }
    askCard();
  }

  function startRematch() {
    st.req = false;
    st.theirs = false;
    myColor = myColor === 'w' ? 'b' : 'w';
    st.oppColor = myColor === 'w' ? 'b' : 'w';
    st.board.playerColor = myColor;
    if (st.board.orientation !== myColor) st.board.flip();
    reset();
    paintPlayers();
    toast('مباراة جديدة، والألوان اتبدلت');
  }

  function askCard() {
    resultCard.style.display = 'block';
    resultCard.innerHTML = `<div class="sh-between" style="margin-bottom:.4rem"><b>مباراة تانية</b><span class="sh-chip">${st.req ? 'مستني الخصم' : 'الخصم طالب'}</span></div>
      <p class="sh-small sh-muted" style="margin:.2rem 0 .5rem">${st.req ? 'طلبك وصل. لو الخصم وافق، الألوان هتتبدل.' : 'الخصم عايز يلعب تاني. لو موافق، الألوان هتتبدل.'}</p>
      ${st.req ? '' : '<button class="sh-btn sh-btn-primary" id="rmOk">موافق، العب تاني</button>'}`;
    const ok = resultCard.querySelector('#rmOk');
    if (ok) ok.addEventListener('click', () => { send({ t: 'rematch' }); startRematch(); });
  }

  /* صاحب الغرفة يقفلها للطرفين */
  function closeRoom(msg) {
    st.closed = true;
    st.over = 'closed';
    st.board.setInteractive(false);
    chatIn.disabled = true;
    chatSendBtn.disabled = true;
    resultCard.style.display = 'block';
    resultCard.innerHTML = `<div class="sh-between" style="margin-bottom:.4rem"><b>الغرفة اتقفلت</b></div>
      <p class="sh-small sh-muted" style="margin:.2rem 0 .5rem">${msg}</p>
      <button class="sh-btn sh-btn-primary" id="backLobby">ارجع للوبي</button>`;
    resultCard.querySelector('#backLobby').addEventListener('click', () => ctx.navigate('/room'));
    paintTurn();
  }

  function reset() {
    st.game.load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    st.moves = [];
    st.sans = [];
    st.over = null;
    st.board.setPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    resultCard.style.display = 'none';
    resultCard.innerHTML = '';
    saveMoves(id, []);
    paint();
  }

  function localMove(move) {
    if (st.remote) return;
    if (st.over) return;
    const uci = sqName(move.from) + sqName(move.to) + (PROMO[move.promo] || '');
    st.moves.push(uci);
    st.sans.push(move.san || '');
    saveMoves(id, st.moves);
    send({ t: 'mv', uci });
    paint();
  }

  function applyRemote(uci) {
    const move = st.game.moveFromUci(String(uci || ''));
    if (!move) return false;
    st.remote = true;
    st.board.play(move);
    st.remote = false;
    st.moves.push(uci);
    st.sans.push(move.san || '');
    saveMoves(id, st.moves);
    paint();
    return true;
  }

  function onMsg(m) {
    if (m.t === 'hello') {
      st.oppSeen = Date.now();
      st.oppPresent = true;
      st.oppColor = m.c === 'w' ? 'b' : 'w';
      if (m.c === myColor) {
        if (!st.switched && me > String(m.from || '')) {
          st.switched = true;
          location.hash = '#/room/' + id;
          return;
        }
        toast('الرابط مفتوح من الطرفين بنفس الدور');
      }
      send({ t: 'hi' });
      if (st.moves.length) send({ t: 'sync', moves: st.moves });
      paintPlayers();
      return;
    }
    if (m.t === 'hi' || m.t === 'p') {
      st.oppSeen = Date.now();
      if (!st.oppPresent) { st.oppPresent = true; paintPlayers(); }
      return;
    }
    if (m.t === 'bye') {
      st.oppPresent = false;
      paintPlayers();
      return;
    }
    if (m.t === 'want') {
      if (st.moves.length) send({ t: 'sync', moves: st.moves });
      return;
    }
    if (m.t === 'sync') {
      if (!Array.isArray(m.moves)) return;
      st.game.load('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
      st.board.setPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
      st.moves = [];
      st.sans = [];
      st.over = null;
      resultCard.style.display = 'none';
      resultCard.innerHTML = '';
      for (const u of m.moves) if (!applyRemote(u)) break;
      paint();
      return;
    }
    if (m.t === 'mv') {
      st.oppSeen = Date.now();
      applyRemote(m.uci);
      return;
    }
    if (m.t === 'chat') {
      st.oppSeen = Date.now();
      if (!st.oppPresent) { st.oppPresent = true; paintPlayers(); }
      if (!st.key || !m.e) return;
      decryptChat(st.key, m.e).then((x) => { const t = String(x || '').slice(0, 200); if (t) addChat('opp', t); });
      return;
    }
    if (m.t === 'over') {
      finish(m.r || 'resign', m.c === 'w' ? 'b' : 'w');
      return;
    }
    if (m.t === 'rematch') {
      if (st.req) { startRematch(); } else { st.theirs = true; askCard(); }
      return;
    }
    if (m.t === 'close') {
      closeRoom('صاحب الغرفة قفل الغرفة. لو عايز تلعب تاني اعمل غرفة جديدة.');
      return;
    }
  }

  /* اللينك والزرار */
  const copyBtn = root.querySelector('#copyBtn');
  copyBtn.addEventListener('click', async () => {
    const box = root.querySelector('#linkBox');
    box.select();
    let ok = false;
    try { await navigator.clipboard.writeText(shareUrl); ok = true; } catch (e) { ok = false; }
    if (!ok) { try { ok = document.execCommand('copy'); } catch (e) { ok = false; } }
    toast(ok ? 'اللينك اتنسخ' : 'انسخ اللينك من الخانة');
  });
  const shareBtn = root.querySelector('#shareBtn');
  if (navigator.share) {
    shareBtn.style.display = 'inline-flex';
    shareBtn.addEventListener('click', () => {
      navigator.share({ title: 'شطرنجي', text: 'تعالى نلعب شطرنج', url: shareUrl }).catch(() => {});
    });
  }
  root.querySelector('#flipBtn').addEventListener('click', () => {
    st.board.flip();
    paintPlayers();
  });
  root.querySelector('#newBtn').addEventListener('click', () => askRematch());
  const closeBtn = root.querySelector('#closeBtn');
  if (closeBtn) closeBtn.addEventListener('click', () => {
    send({ t: 'close' });
    closeRoom('قفلتها. الخصم هيتقفل عنده كمان، ولو عايز تلعب تاني اعمل غرفة جديدة.');
  });
  root.querySelector('#resignBtn').addEventListener('click', () => {
    if (st.over) return;
    send({ t: 'over', r: 'resign' });
    finish('resign', st.oppColor);
  });

  window.addEventListener('beforeunload', bye);
  function bye() { send({ t: 'bye' }); }

  const restored = savedMoves(id);
  if (restored.length) {
    for (const u of restored) {
      const move = st.game.moveFromUci(u);
      if (!move) break;
      st.remote = true;
      st.board.play(move);
      st.remote = false;
      st.moves.push(u);
      st.sans.push(move.san || '');
    }
  }

  paint();
  net.start();

  const beat = setInterval(() => {
    send({ t: 'p' });
    if (st.oppPresent && Date.now() - st.oppSeen > 22000) {
      st.oppPresent = false;
      paintPlayers();
    }
  }, 6000);

  setTimeout(() => { if (!st.oppPresent) send({ t: 'want' }); }, 2500);

  return () => {
    clearInterval(beat);
    window.removeEventListener('beforeunload', bye);
    send({ t: 'bye' });
    net.close();
  };
}

export function render(root, ctx) {
  const path = ctx.path || '/room';
  const id = path.startsWith('/room/') ? path.slice(6).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
  if (!id) return lobby(root, ctx);
  return room(root, ctx, id);
}
