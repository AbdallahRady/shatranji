/* رقعة تفاعلية: ضغط للتحريك + سحب وإفلات، تمييز الحركات، ترقية، أنميشن موحد، أصوات.
   الرقعة = طبقة مربعات (ألوان وتمييز) + طبقة قطع ثابتة العناصر بتتحرك بـ transform.
   القواعد في engine.js، والأصوات في sounds.js. */
import { Chess, WHITE, BLACK, QUEEN, ROOK, BISHOP, KNIGHT, colorOf, typeOf, fileOf, rankOf, sqOf } from './engine.js';
import { pieceSVG } from './pieces.js';
import { sounds } from './sounds.js';
import { animScale } from './boardprefs.js';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const DRAG_PX = 3;

export class Board {
  constructor(root, opts = {}) {
    this.root = root;
    this.game = opts.game || new Chess();
    this.orientation = opts.orientation || 'w';
    this.playerColor = opts.playerColor ?? 'w';
    this.interactive = opts.interactive !== false;
    this.showCoords = opts.showCoords !== false;
    this.onMove = opts.onMove || (() => {});
    this.guard = opts.guard || null;
    this.premoveOn = !!opts.premove;
    this.premove = null;
    this._preSel = false;
    this.onIllegal = opts.onIllegal || (() => {});
    this.selected = null;
    this.moves = [];
    this.lastMove = null;
    this.hintMove = null;
    this.markSq = null;
    this.badges = {};
    this.drag = null;
    this.soundOn = true;
    this.animate = opts.animate !== false;
    this.pieces = new Map();   // مربع المحرك -> { el, code }
    this.dying = new Set();
    this._hint = null;
    this._modal = null;
    this.build();
    this.render();
  }

  /* ---------- البناء ---------- */

  build() {
    this.root.classList.add('sh-board');
    if (this.kb === undefined) this.kb = null;
    this.root.setAttribute('tabindex', '0');
    if (!this.root.getAttribute('aria-label')) this.root.setAttribute('aria-label', 'لوحة الشطرنج');
    this.root.innerHTML = '';
    this.cells = [];
    this.cellBySq = new Map();
    for (let i = 0; i < 64; i++) {
      const cell = document.createElement('div');
      cell.className = 'sq';
      this.root.appendChild(cell);
      this.cells.push(cell);
    }
    this._ori = this.orientation;
    this.layoutCells();
    const layer = document.createElement('div');
    layer.className = 'sh-pcs';
    this.root.appendChild(layer);
    this.pieceLayer = layer;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'sh-arrows');
    svg.setAttribute('preserveAspectRatio', 'none');
    this.root.appendChild(svg);
    this.arrowLayer = svg;
    this.bindEvents();
  }

  /* بيحط رقم المربع والإحداثيات على كل خلية حسب اتجاه الرقعة (بيتنده عند البناء والقلب بس) */
  layoutCells() {
    this.cellBySq.clear();
    for (let i = 0; i < 64; i++) {
      const cell = this.cells[i];
      const sq = this.squareAt(i);
      const f = fileOf(sq), r = rankOf(sq);
      cell.dataset.sq = String(sq);
      this.cellBySq.set(sq, cell);
      const bottomRow = this.orientation === 'w' ? r === 0 : r === 7;
      const leftCol = this.orientation === 'w' ? f === 0 : f === 7;
      let html = '<span class="dot"></span><span class="ring"></span>';
      if (this.showCoords && bottomRow) html += `<span class="coord coord-b">${FILES[f]}</span>`;
      if (this.showCoords && leftCol) html += `<span class="coord coord-l">${r + 1}</span>`;
      cell.innerHTML = html;
      cell._badge = null;
    }
  }

  squareAt(displayIndex) {
    const row = Math.floor(displayIndex / 8);
    const col = displayIndex % 8;
    if (this.orientation === 'w') return sqOf(col, 7 - row);
    return sqOf(7 - col, row);
  }

  cellFor(sq) { return this.cellBySq.get(sq) || null; }

  /* موضع المربع على الشاشة: عمود وصف من 0 لـ7 */
  displayPos(sq) {
    const f = fileOf(sq), r = rankOf(sq);
    return this.orientation === 'w' ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
  }

  /* ---------- الحالة العامة ---------- */

  setPosition(fen) {
    if (this._realGame) this.endPreview();
    this.game.load(fen);
    this.resetView();
    this.render(false);
  }

  setGame(game) {
    this._realGame = null;
    this._previewGame = null;
    this.game = game;
    this.resetView(true);
    this.render(false);
  }

  resetView(keepLast) {
    this.cancelDrag();
    this.selected = null;
    this.moves = [];
    this.markSq = null;
    this.badges = {};
    this._hint = null;
    if (!keepLast) { this.lastMove = null; this.hintMove = null; }
    this.clearBadgeEls();
  }

  setInteractive(v) { this.interactive = v; if (!v) this.cancelDrag(); }

  /* علامة الكش مات على ملك الخصم (مختلفة عن حلقة الكش) */
  paintMate() {
    for (const c of this.cells) c.classList.remove('mate');
    if (this._mateEl) { this._mateEl.remove(); this._mateEl = null; }
    if (this.playerColor === 'none') return;
    const st = this.game.status();
    if (!st || !st.over || st.reason !== 'checkmate') return;
    const sq = this.game.kingSquare(this.game.turn);
    const cell = this.cellFor(sq);
    if (cell) cell.classList.add('mate');
    const pos = this.displayPos(sq);
    const el = document.createElement('div');
    el.className = 'matex';
    el.style.transform = 'translate(' + pos.x * 100 + '%, ' + pos.y * 100 + '%)';
    el.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">'
      + '<path d="M26 26 L74 74 M74 26 L26 74" stroke="#ffffff" stroke-width="18" stroke-linecap="round" opacity="0.9"/>'
      + '<path d="M26 26 L74 74 M74 26 L26 74" stroke="#e5484d" stroke-width="11" stroke-linecap="round"/>'
      + '</svg>';
    this.pieceLayer.appendChild(el);
    this._mateEl = el;
  }

  /* ---------- مراجعة النقلات (عرض بس) ---------- */
  /* بيعرض وضع قديم من غير ما يلمس اللعب الحقيقي: بيحوّل this.game لوضع مؤقت
     والتحريك بيتقفل، وendPreview بيرجّع كل حاجة زي ما كانت. */
  previewFen(fen, last) {
    if (!this._realGame) { this._realGame = this.game; this._wasInteractive = this.interactive; }
    if (!this._previewGame) this._previewGame = new Chess();
    this._previewGame.load(fen);
    this.game = this._previewGame;
    this.interactive = false;
    this.cancelDrag();
    this.selected = null;
    this.moves = [];
    this.markSq = null;
    this.badges = {};
    this.clearBadgeEls();
    this.lastMove = last ? { from: last.from, to: last.to } : null;
    this.hintMove = null;
    this.render(false);
  }

  endPreview() {
    if (!this._realGame) return;
    this.game = this._realGame;
    this._realGame = null;
    this._previewGame = null;
    this.interactive = this._wasInteractive !== false;
    this.selected = null;
    this.moves = [];
    this.lastMove = null;
    this.hintMove = null;
    this.render(false);
  }

  get reviewing() { return !!this._realGame; }

  setMark(sq) { this.markSq = sq; this.paintCells(); }

  setBadge(sq, badge) {
    if (badge) this.badges[sq] = badge; else delete this.badges[sq];
    this.paintBadges();
  }

  clearBadges() { this.badges = {}; this.paintBadges(); }

  flip() {
    this.cancelDrag();
    this.orientation = this.orientation === 'w' ? 'b' : 'w';
    this._ori = this.orientation;
    this.layoutCells();
    this.paintCells();
    this.paintBadges();
    this.syncPieces(false);
    this.renderArrows();
  }

  /* ---------- الرسم ---------- */

  render(animate = true) {
    if (this._ori !== this.orientation) { this._ori = this.orientation; this.layoutCells(); animate = false; }
    this.paintCells();
    this.paintBadges();
    this.paintMate();
    this.syncPieces(animate && this.animate && animScale() > 0);
    this.renderArrows();
    this.checkPremove();
  }

  /* تمييز المربعات: بس className، من غير إعادة بناء */
  paintCells() {
    const g = this.game;
    const checkSq = g.inCheck() ? g.kingSquare(g.turn) : -1;
    const sel = this.selected !== null ? this.moves : [];
    const lm = this.lastMove, hm = this.hintMove;
    for (let i = 0; i < 64; i++) {
      const cell = this.cells[i];
      const sq = Number(cell.dataset.sq);
      const light = (fileOf(sq) + rankOf(sq)) % 2 === 1;
      let cls = 'sq ' + (light ? 'light' : 'dark');
      if (this.markSq === sq) cls += ' marksq';
      if (lm && (sq === lm.from || sq === lm.to)) cls += ' last';
      if (hm && (sq === hm.from || sq === hm.to)) cls += ' hint';
      if (this.selected === sq) cls += ' sel';
      if (this.premove && (sq === this.premove.from || sq === this.premove.to)) cls += ' pre';
      if (sq === checkSq) cls += ' check';
      for (let k = 0; k < sel.length; k++) {
        if (sel[k].to === sq) { cls += sel[k].captured || sel[k].flag === 'ep' ? ' cap' : ' dest'; break; }
      }
      if (cell.className !== cls) cell.className = cls;
    }
    this.paintKb();
  }

  /* مؤشر الكيبورد: إطار بيتحرك بالأسهم */
  paintKb() {
    if (this.kb === null || this.kb === undefined) {
      if (this._kbEl) { this._kbEl.remove(); this._kbEl = null; }
      return;
    }
    const cell = this.cellFor(this.kb);
    if (!cell) return;
    if (!this._kbEl) {
      const el = document.createElement('span');
      el.className = 'kbcur';
      el.setAttribute('aria-hidden', 'true');
      this._kbEl = el;
    }
    if (this._kbEl.parentElement !== cell) cell.appendChild(this._kbEl);
  }

  /* لوحة المفاتيح: الأسهم للتنقل، Enter للاختيار والنقل، Esc للإلغاء */
  onKey(e) {
    if (this._modal || e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (k === 'Escape') {
      if (this.kb === null && this.selected === null) return;
      this.kb = null;
      this.clearSelection();
      return;
    }
    if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
      if (this.kb === null) return;
      e.preventDefault();
      this.kbPress(this.kb);
      return;
    }
    const df = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0;
    const dr = k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0;
    if (!df && !dr) return;
    e.preventDefault();
    if (this.kb === null) { this.kb = this.kbStart(); this.paintCells(); return; }
    const flip = this.orientation === 'b' ? -1 : 1;
    const f = fileOf(this.kb) + df * flip;
    const r = rankOf(this.kb) + dr * flip;
    if (f >= 0 && f < 8 && r >= 0 && r < 8) { this.kb = sqOf(f, r); this.paintCells(); }
  }

  kbStart() {
    if (this.selected !== null) return this.selected;
    const g = this.game;
    const mine = this.canPlay() ? g.turn : this.myTurnColor();
    const ks = g.kingSquare(mine);
    return ks === null || ks === undefined ? 28 : ks;
  }

  kbPress(sq) {
    const pre = !this.canPlay() && this.canPremove();
    if (!pre && !this.canPlay()) return;
    const g = this.game;
    if (this.selected !== null) {
      const target = this.moves.filter((m) => m.to === sq);
      if (target.length) { if (pre) this.setPremove(target[0]); else this.tryPlay(target); return; }
    }
    const piece = g.board[sq];
    const mine = pre ? this.myTurnColor() : g.turn;
    if (piece && colorOf(piece) === mine) {
      if (this.selected === sq) { this.clearSelection(); return; }
      this.selected = sq;
      this.moves = pre ? this.pseudoMoves(sq) : g.legalMoves().filter((m) => m.from === sq);
      this.paintCells();
      return;
    }
    this.clearSelection();
  }

  clearBadgeEls() {
    this.cells.forEach((c) => { if (c._badge) { c._badge.remove(); c._badge = null; } });
  }

  paintBadges() {
    this.clearBadgeEls();
    for (const key of Object.keys(this.badges || {})) {
      const cell = this.cellFor(Number(key));
      const b = this.badges[key];
      if (!cell) continue;
      const s = document.createElement('span');
      s.className = 'qbadge ' + b.cls;
      s.setAttribute('aria-label', b.label);
      s.textContent = b.short;
      cell.appendChild(s);
      cell._badge = s;
    }
  }

  /* نظام الأنميشن الواحد: كل قطعة ليها عنصر ثابت، وأي تغيير بيتحوّل لحركة transform */
  syncPieces(animate) {
    const g = this.game;
    const next = new Map();
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const sq = sqOf(f, r);
      const p = g.board[sq];
      if (p) next.set(sq, (colorOf(p) === WHITE ? 'w' : 'b') + typeOf(p));
    }
    const old = this.pieces;
    const keep = new Map();
    const newOnly = [];
    const oldOnly = new Map();
    next.forEach((code, sq) => {
      const o = old.get(sq);
      if (o && o.code === code) keep.set(sq, o); else newOnly.push(sq);
    });
    old.forEach((o, sq) => { if (!keep.has(sq)) oldOnly.set(sq, o); });

    const hint = this._hint;
    this._hint = null;
    const canMove = animate && newOnly.length <= 4;
    const result = new Map(keep);
    const used = new Set();
    const moved = [];

    const take = (toSq, fromSq) => {
      const o = oldOnly.get(fromSq);
      if (!o || used.has(fromSq)) return false;
      used.add(fromSq);
      moved.push({ to: toSq, from: fromSq, o });
      return true;
    };

    const rest = [];
    for (const sq of newOnly) {
      const code = next.get(sq);
      if (!canMove) { rest.push(sq); continue; }
      // ترقية: البيدق بيتحرك للمربع الجديد وبعدين بيتبدل شكله
      if (hint && hint.promo && hint.to === sq && oldOnly.has(hint.from) && oldOnly.get(hint.from).code[1] === '1') { take(sq, hint.from); continue; }
      let best = -1, bd = 99;
      oldOnly.forEach((o, osq) => {
        if (used.has(osq) || o.code !== code) return;
        const a = this.displayPos(sq), b = this.displayPos(osq);
        const d = (hint && hint.from === osq && hint.to === sq) ? -1 : Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
        if (d < bd) { bd = d; best = osq; }
      });
      if (best >= 0) take(sq, best); else rest.push(sq);
    }

    // مربعات مأخوذة: القطع اللي اتاخدت بتخفت بسرعة
    oldOnly.forEach((o, osq) => {
      if (used.has(osq)) return;
      this.kill(o.el, animate);
    });

    for (const m of moved) {
      const code = next.get(m.to);
      const el = m.o.el;
      const dist = (() => { const a = this.displayPos(m.to), b = this.displayPos(m.from); return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); })();
      el.style.transitionDuration = ((0.1 + Math.min(dist, 7) * 0.02) * animScale()).toFixed(3) + 's';
      el.classList.remove('drag');
      el.style.zIndex = '5';
      this.place(el, m.to);
      result.set(m.to, { el, code });
      if (code !== m.o.code) {
        // ترقية: نبدل الصورة لما توصل
        setTimeout(() => { if (el.isConnected) el.firstChild.outerHTML = pieceSVG(Number(code[1]), code[0]); }, 140);
      }
      setTimeout(() => { if (el.isConnected) el.style.zIndex = ''; }, 260);
    }
    for (const sq of rest) {
      const code = next.get(sq);
      const el = this.makePiece(code);
      this.place(el, sq, true);
      this.pieceLayer.appendChild(el);
      result.set(sq, { el, code });
    }
    // القطع اللي فضلت في مكانها بس اتقلبت الرقعة
    keep.forEach((o, sq) => this.place(o.el, sq, !animate));
    this.pieces = result;
  }

  makePiece(code) {
    const el = document.createElement('div');
    el.className = 'pcw';
    el.innerHTML = pieceSVG(Number(code[1]), code[0]);
    return el;
  }

  /* بيحط عنصر القطعة على مربع بالنسب المئوية، فمفيش حاجة بتتكسر مع تغيير المقاس */
  place(el, sq, instant) {
    const p = this.displayPos(sq);
    if (instant) { el.style.transition = 'none'; }
    el.style.transform = `translate(${p.x * 100}%, ${p.y * 100}%)`;
    if (instant) { void el.offsetWidth; el.style.transition = ''; }
  }

  kill(el, animate) {
    if (!animate) { el.remove(); return; }
    this.dying.add(el);
    el.style.zIndex = '1';
    el.classList.add('dying');
    setTimeout(() => { el.remove(); this.dying.delete(el); }, 150);
  }

  /* أسهم فوق الرقعة: [{ from, to, color }] بمربعات المحرك */
  setArrows(list) {
    this.arrows = (list || []).filter((a) => a && a.from != null && a.to != null);
    this.renderArrows();
  }

  clearArrows() {
    this.arrows = [];
    this.renderArrows();
  }

  renderArrows() {
    const svg = this.arrowLayer;
    if (!svg) return;
    svg.innerHTML = '';
    const list = (this.arrows || []).slice();
    if (this.premove) list.push({ from: this.premove.from, to: this.premove.to, color: '#3b82c4' });
    if (!list.length) return;
    const box = this.root.getBoundingClientRect();
    if (!box.width) return;
    svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
    for (const a of list) {
      const c1 = this.cellFor(a.from);
      const c2 = this.cellFor(a.to);
      if (!c1 || !c2) continue;
      const r1 = c1.getBoundingClientRect();
      const r2 = c2.getBoundingClientRect();
      const x1 = r1.left - box.left + r1.width / 2;
      const y1 = r1.top - box.top + r1.height / 2;
      const x2 = r2.left - box.left + r2.width / 2;
      const y2 = r2.top - box.top + r2.height / 2;
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const w = Math.max(6, box.width / 8 / 7);
      const head = Math.max(14, box.width / 8 / 3.2);
      const ux = dx / len, uy = dy / len;
      const ex = x2 - ux * head * 0.9, ey = y2 - uy * head * 0.9;
      const col = a.color || '#e9a03c';
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', x1 + ux * w); line.setAttribute('y1', y1 + uy * w);
      line.setAttribute('x2', ex); line.setAttribute('y2', ey);
      line.setAttribute('stroke', col); line.setAttribute('stroke-width', w);
      line.setAttribute('stroke-linecap', 'butt'); line.setAttribute('opacity', '0.9');
      svg.appendChild(line);
      const px = -uy, py = ux;
      const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      poly.setAttribute('points', [
        x2 + ',' + y2,
        (ex + px * head * 0.45) + ',' + (ey + py * head * 0.45),
        (ex - px * head * 0.45) + ',' + (ey - py * head * 0.45),
      ].join(' '));
      poly.setAttribute('fill', col);
      poly.setAttribute('opacity', '0.92');
      svg.appendChild(poly);
    }
  }

  /* ---------- التفاعل ---------- */

  bindEvents() {
    const root = this.root;
    this._h = {
      down: (e) => this.onDown(e),
      move: (e) => this.onMovePtr(e),
      up: (e) => this.onUp(e),
      cancel: (e) => this.onCancel(e),
      ctx: (e) => e.preventDefault(),
      blur: () => this.cancelDrag(true),
      sel: (e) => { if (this.drag) e.preventDefault(); },
    };
    root.addEventListener('pointerdown', this._h.down);
    root.addEventListener('pointermove', this._h.move);
    root.addEventListener('pointerup', this._h.up);
    root.addEventListener('pointercancel', this._h.cancel);
    root.addEventListener('contextmenu', this._h.ctx);
    root.addEventListener('selectstart', this._h.sel);
    root.addEventListener('dragstart', this._h.ctx);
    root.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('blur', this._h.blur);
  }

  canPlay() {
    if (!this.interactive || this._modal) return false;
    if (this.playerColor === 'both') return true;
    return this.game.turn === (this.playerColor === 'w' ? WHITE : BLACK);
  }

  /* المربع تحت المؤشر بالحساب من حدود الرقعة (من غير elementFromPoint) */
  sqFromPoint(x, y, rect) {
    const r = rect || this.root.getBoundingClientRect();
    const cx = Math.floor(((x - r.left) / r.width) * 8);
    const cy = Math.floor(((y - r.top) / r.height) * 8);
    if (cx < 0 || cx > 7 || cy < 0 || cy > 7) return null;
    return this.squareAt(cy * 8 + cx);
  }

  onDown(e) {
    if (e.pointerType === 'mouse' && e.button === 2 && this.premove) { this.clearPremove(); return; }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.drag) return;
    const pre = !this.canPlay() && this.canPremove();
    if (!pre && !this.canPlay()) return;
    this._preSel = pre;
    const rect = this.root.getBoundingClientRect();
    const sq = this.sqFromPoint(e.clientX, e.clientY, rect);
    if (sq === null) return;
    try { this.root.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    const g = this.game;
    const piece = g.board[sq];
    e.preventDefault();

    // إتمام حركة بالضغط بعد اختيار قطعة
    if (this.selected !== null) {
      const target = this.moves.filter((m) => m.to === sq);
      if (target.length) { if (pre) this.setPremove(target[0]); else this.tryPlay(target); return; }
    }
    if (pre && this.premove) this.clearPremove();

    const mine = pre ? this.myTurnColor() : g.turn;
    if (piece && colorOf(piece) === mine) {
      const wasSel = this.selected === sq;
      if (!wasSel) {
        this.selected = sq;
        this.moves = pre ? this.pseudoMoves(sq) : g.legalMoves().filter((m) => m.from === sq);
        this.paintCells();
      }
      const o = this.pieces.get(sq);
      this.drag = { sq, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false, wasSel, pre, rect, el: o ? o.el : null, raf: 0, over: null, touch: e.pointerType !== 'mouse' };
      try { this.root.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      return;
    }
    this.clearSelection();
  }

  onMovePtr(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    d.x = e.clientX; d.y = e.clientY;
    if (!d.moved) {
      if (Math.hypot(d.x - d.x0, d.y - d.y0) < DRAG_PX * (d.touch ? 2 : 1)) return;
      d.moved = true;
      if (d.el) { d.el.classList.add('drag'); d.el.style.transition = 'none'; d.el.style.zIndex = '30'; }
    }
    if (!d.raf) d.raf = requestAnimationFrame(() => this.dragFrame());
  }

  dragFrame() {
    const d = this.drag;
    if (!d) return;
    d.raf = 0;
    const r = d.rect;
    const s = r.width / 8;
    const cx = Math.max(-0.3, Math.min(7.3, (d.x - r.left) / s - 0.5));
    const cy = Math.max(-0.3, Math.min(7.3, (d.y - r.top) / s - 0.5));
    if (d.el) d.el.style.transform = `translate(${cx * 100}%, ${cy * 100}%) scale(1.08)`;
    const sq = this.sqFromPoint(d.x, d.y, r);
    const ok = sq !== null && this.moves.some((m) => m.to === sq) ? this.cellFor(sq) : null;
    if (ok !== d.over) {
      if (d.over) d.over.classList.remove('over');
      if (ok) ok.classList.add('over');
      d.over = ok;
    }
  }

  onUp(e) {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    try { this.root.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (d.raf) cancelAnimationFrame(d.raf);
    if (d.over) d.over.classList.remove('over');
    this.drag = null;
    const from = d.sq;
    if (!d.moved) {
      if (d.wasSel) this.clearSelection();   // ضغطة تانية على نفس القطعة = إلغاء الاختيار
      return;
    }
    const sq = this.sqFromPoint(e.clientX, e.clientY, d.rect);
    const target = sq === null ? [] : this.moves.filter((m) => m.to === sq);
    if (target.length && d.pre && this.canPremove()) {
      this.snapBack(d);
      this.setPremove(target[0]);
      return;
    }
    if (target.length && !d.pre && this.canPlayNow()) {
      if (d.el) { d.el.classList.remove('drag'); d.el.style.transition = ''; }
      this.tryPlay(target);
      return;
    }
    this.snapBack(d);
    if (sq !== null && sq !== from) { this.clearSelection(); this.onIllegal(from, sq); }
  }

  /* ---------- النقلة المسبقة ---------- */

  myTurnColor() { return this.playerColor === 'w' ? WHITE : BLACK; }

  canPremove() {
    if (!this.premoveOn || !this.interactive || this._modal) return false;
    if (this.playerColor === 'both') return false;
    if (this.game.turn === this.myTurnColor()) return false;
    return !this.game.status().over;
  }

  /* حركات القطعة كأن الدور علينا (من غير الـ en passant) */
  pseudoMoves(sq) {
    const g = this.game;
    const orig = g.turn;
    let list = [];
    try { g.turn = this.myTurnColor(); list = g.legalMoves().filter((m) => m.from === sq && m.flag !== 'ep'); } catch (err) { list = []; } finally { g.turn = orig; }
    return list;
  }

  setPremove(m) {
    this.premove = { from: m.from, to: m.to };
    this.selected = null; this.moves = [];
    this.paintCells(); this.renderArrows();
  }

  clearPremove() {
    if (!this.premove && this.selected === null) return;
    this.premove = null; this.selected = null; this.moves = [];
    this.paintCells(); this.renderArrows();
  }

  /* لما الدور يرجع علينا: لو النقلة المسبقة لسه قانونية بتتلعب، وإلا بتتشال */
  checkPremove() {
    const p = this.premove;
    if (!p) return;
    const g = this.game;
    if (this.playerColor === 'both' || g.status().over) { this.premove = null; this.paintCells(); this.renderArrows(); return; }
    if (g.turn !== this.myTurnColor()) return;
    this.premove = null;
    this.paintCells(); this.renderArrows();
    const cands = g.legalMoves().filter((m) => m.from === p.from && m.to === p.to);
    if (!cands.length) return;
    const pick = cands.find((m) => m.promo === QUEEN) || cands[0];
    const fen = g.fen();
    setTimeout(() => {
      if (this.game.fen() !== fen || this._modal || !this.interactive) return;
      this.play(pick);
    }, 140 * Math.max(0.3, animScale()));
  }

  canPlayNow() { return this.interactive && !this._modal; }

  /* القطعة بترجع لمكانها بحركة ناعمة */
  snapBack(d) {
    const el = d && d.el;
    if (!el || !el.isConnected) return;
    el.classList.remove('drag');
    el.style.transitionDuration = (0.14 * animScale()).toFixed(3) + 's';
    el.style.transition = '';
    this.place(el, d.sq);
    setTimeout(() => { if (el.isConnected) el.style.zIndex = ''; }, 200);
  }

  onCancel(e) {
    const d = this.drag;
    if (!d || (e && e.pointerId !== d.id)) return;
    this.cancelDrag();
  }

  cancelDrag() {
    const d = this.drag;
    if (!d) return;
    if (d.raf) cancelAnimationFrame(d.raf);
    if (d.over) d.over.classList.remove('over');
    this.drag = null;
    if (d.moved) this.snapBack(d);
  }

  clearSelection() {
    this.selected = null;
    this.moves = [];
    this.paintCells();
  }

  tryPlay(candidates) {
    if (candidates.length > 1 && candidates[0].promo) {
      this.askPromotion(candidates);
      return;
    }
    this.play(candidates[0]);
  }

  play(move) {
    if (this._realGame) this.endPreview();
    /* حارس اختياري: بيسمح للمدرب يراجع نقلة اللاعب قبل ما تتنفذ */
    if (this.guard && !move._ok && this.playerColor !== 'both' && colorOf(move.piece) === (this.playerColor === 'w' ? WHITE : BLACK)) {
      this.selected = null; this.moves = []; this.paintCells();
      this.guard(move, (go) => { if (go) { move._ok = true; this.play(move); } });
      return;
    }
    const g = this.game;
    const wasCapture = !!move.captured;
    move.san = g.moveToSan(move);
    g.makeMove(move);
    this.lastMove = { from: move.from, to: move.to };
    this.selected = null;
    this.moves = [];
    this.hintMove = null;
    this._hint = move;
    this.render(true);
    if (this.soundOn) this.soundFor(move, wasCapture);
    this.onMove(move, g);
  }

  soundFor(move, wasCapture) {
    const g = this.game;
    const st = g.status();
    if (st.over && st.reason === 'checkmate') sounds.mate();
    else if (st.over) { sounds.move(); }
    else if (g.inCheck()) sounds.check();
    else if (move.promo) sounds.promote();
    else if (move.flag === 'castleK' || move.flag === 'castleQ') sounds.castle();
    else if (wasCapture || move.flag === 'ep') sounds.capture();
    else sounds.move();
  }

  /* الترقية: الحركة بتتوقف لحد ما اللاعب يختار. مفيش اختيار تلقائي للوزير */
  askPromotion(candidates) {
    const color = colorOf(candidates[0].piece) === WHITE ? 'w' : 'b';
    const overlay = document.createElement('div');
    overlay.className = 'sh-promo';
    overlay.setAttribute('role', 'dialog');
    overlay.innerHTML = `<div class="sh-promo-box">
      <p>اختار القطعة اللي هتترقّى ليها</p>
      <div class="sh-promo-row">
        ${[QUEEN, ROOK, BISHOP, KNIGHT].map((t) => `<button data-type="${t}" type="button" aria-label="${{ 5: 'وزير', 4: 'رخ', 3: 'فيل', 2: 'حصان' }[t]}">${pieceSVG(t, color)}</button>`).join('')}
      </div>
    </div>`;
    document.body.appendChild(overlay);
    this._modal = overlay;
    const close = () => { overlay.remove(); this._modal = null; document.removeEventListener('keydown', onKey, true); };
    const onKey = (ev) => { if (ev.key === 'Escape') { close(); this.clearSelection(); } };
    document.addEventListener('keydown', onKey, true);
    overlay.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-type]');
      if (btn) {
        const type = Number(btn.dataset.type);
        const move = candidates.find((m) => m.promo === type) || candidates[0];
        close();
        this.play(move);
      } else if (e.target === overlay) {
        close();
        this.clearSelection();
      }
    });
  }

  showHint(move) {
    this.hintMove = move;
    this.paintCells();
  }

  destroy() {
    this.cancelDrag();
    const r = this.root, h = this._h;
    if (h) {
      r.removeEventListener('pointerdown', h.down);
      r.removeEventListener('pointermove', h.move);
      r.removeEventListener('pointerup', h.up);
      r.removeEventListener('pointercancel', h.cancel);
      r.removeEventListener('contextmenu', h.ctx);
      r.removeEventListener('selectstart', h.sel);
      r.removeEventListener('dragstart', h.ctx);
      window.removeEventListener('blur', h.blur);
    }
    if (this._modal) { this._modal.remove(); this._modal = null; }
    r.innerHTML = '';
    this.pieces.clear();
  }
}
