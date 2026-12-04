/* رقعة تفاعلية: سحب وإفلات، ضغط للتحريك، تمييز الحركات، ترقية، أصوات */
import { Chess, WHITE, BLACK, KING, QUEEN, ROOK, BISHOP, KNIGHT, colorOf, typeOf, fileOf, rankOf, sqOf, sqName } from './engine.js';
import { pieceSVG } from './pieces.js';
import { sounds } from './sounds.js';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export class Board {
  constructor(root, opts = {}) {
    this.root = root;
    this.game = opts.game || new Chess();
    this.orientation = opts.orientation || 'w';
    this.playerColor = opts.playerColor ?? 'w';
    this.interactive = opts.interactive !== false;
    this.showCoords = opts.showCoords !== false;
    this.onMove = opts.onMove || (() => {});
    this.onIllegal = opts.onIllegal || (() => {});
    this.selected = null;
    this.moves = [];
    this.lastMove = null;
    this.hintMove = null;
    this.markSq = null;
    this.badges = {};
    this.drag = null;
    this.soundOn = true;
    this.build();
    this.render();
  }

  build() {
    this.root.classList.add('sh-board');
    this.root.innerHTML = '';
    this.cells = [];
    for (let i = 0; i < 64; i++) {
      const cell = document.createElement('div');
      cell.className = 'sq';
      cell.innerHTML = '<span class="dot"></span><span class="ring"></span><span class="lbl"></span>';
      this.root.appendChild(cell);
      this.cells.push(cell);
    }
    this.bindEvents();
  }

  squareAt(displayIndex) {
    const row = Math.floor(displayIndex / 8);
    const col = displayIndex % 8;
    if (this.orientation === 'w') return sqOf(col, 7 - row);
    return sqOf(7 - col, row);
  }

  cellFor(sq) {
    for (let i = 0; i < 64; i++) if (this.squareAt(i) === sq) return this.cells[i];
    return null;
  }

  setPosition(fen) {
    this.game.load(fen);
    this.selected = null;
    this.moves = [];
    this.lastMove = null;
    this.hintMove = null;
    this.markSq = null;
    this.badges = {};
    this.render();
  }

  setGame(game) {
    this.game = game;
    this.selected = null;
    this.moves = [];
    this.markSq = null;
    this.badges = {};
    this.render();
  }

  setInteractive(v) { this.interactive = v; }

  /* تمييز مربع واحد (تلميح القطعة) */
  setMark(sq) { this.markSq = sq; this.render(); }

  /* شارة جودة نقلة على مربع الوصول */
  setBadge(sq, badge) {
    if (badge) this.badges[sq] = badge; else delete this.badges[sq];
    this.render();
  }

  clearBadges() { this.badges = {}; this.render(); }

  flip() {
    this.orientation = this.orientation === 'w' ? 'b' : 'w';
    this.render();
  }

  render() {
    const g = this.game;
    const checkSq = g.inCheck() ? g.kingSquare(g.turn) : -1;
    const selectedMoves = this.selected !== null ? this.moves : [];

    for (let i = 0; i < 64; i++) {
      const cell = this.cells[i];
      const sq = this.squareAt(i);
      const f = fileOf(sq), r = rankOf(sq);
      const light = (f + r) % 2 === 1;
      cell.className = 'sq ' + (light ? 'light' : 'dark');
      cell.dataset.sq = String(sq);
      const piece = g.board[sq];

      let html = '<span class="dot"></span><span class="ring"></span>';
      if (piece) {
        html += pieceSVG(typeOf(piece), colorOf(piece) === WHITE ? 'w' : 'b');
      }
      // تسميات الإحداثيات
      const bottomRow = this.orientation === 'w' ? r === 0 : r === 7;
      const leftCol = this.orientation === 'w' ? f === 0 : f === 7;
      if (this.showCoords && bottomRow) html += `<span class="coord coord-b">${FILES[f]}</span>`;
      if (this.showCoords && leftCol) html += `<span class="coord coord-l">${r + 1}</span>`;
      cell.innerHTML = html;

      if (this.badges && this.badges[sq]) {
        const b = this.badges[sq];
        html += `<span class="qbadge ${b.cls}" aria-label="${b.label}">${b.short}</span>`;
        cell.innerHTML = html;
      }
      if (this.markSq === sq) cell.classList.add('marksq');
      if (this.lastMove && (sq === this.lastMove.from || sq === this.lastMove.to)) cell.classList.add('last');
      if (this.hintMove && (sq === this.hintMove.from || sq === this.hintMove.to)) cell.classList.add('hint');
      if (this.selected === sq) cell.classList.add('sel');
      if (sq === checkSq) cell.classList.add('check');

      const target = selectedMoves.find((m) => m.to === sq);
      if (target) cell.classList.add(target.captured || target.flag === 'ep' ? 'cap' : 'dest');
    }
  }

  /* ---------- التفاعل ---------- */

  bindEvents() {
    const root = this.root;
    root.addEventListener('pointerdown', (e) => this.onDown(e));
    root.addEventListener('pointermove', (e) => this.onMovePtr(e));
    root.addEventListener('pointerup', (e) => this.onUp(e));
    root.addEventListener('pointercancel', () => this.cancelDrag());
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  canPlay() {
    if (!this.interactive) return false;
    if (this.playerColor === 'both') return true;
    return this.game.turn === (this.playerColor === 'w' ? WHITE : BLACK);
  }

  sqFromEvent(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cell = el && el.closest ? el.closest('.sq') : null;
    if (!cell || !this.root.contains(cell)) return null;
    return Number(cell.dataset.sq);
  }

  onDown(e) {
    if (!this.canPlay()) return;
    const sq = this.sqFromEvent(e);
    if (sq === null) return;
    const piece = this.game.board[sq];
    const g = this.game;

    // إتمام حركة بعد اختيار
    if (this.selected !== null) {
      const target = this.moves.filter((m) => m.to === sq);
      if (target.length) {
        e.preventDefault();
        this.tryPlay(target);
        return;
      }
    }

    if (piece && colorOf(piece) === g.turn) {
      e.preventDefault();
      this.selected = sq;
      this.moves = g.legalMoves().filter((m) => m.from === sq);
      this.render();
      this.startDrag(e, sq);
      return;
    }
    this.clearSelection();
  }

  startDrag(e, sq) {
    const cell = this.cellFor(sq);
    if (!cell) return;
    const rect = cell.getBoundingClientRect();
    this.drag = { sq, startX: e.clientX, startY: e.clientY, moved: false, rect };
    this.root.setPointerCapture?.(e.pointerId);
  }

  onMovePtr(e) {
    if (!this.drag) return;
    const dx = e.clientX - this.drag.startX;
    const dy = e.clientY - this.drag.startY;
    if (!this.drag.moved && Math.hypot(dx, dy) < 5) return;
    if (!this.drag.moved) {
      this.drag.moved = true;
      const cell = this.cellFor(this.drag.sq);
      const pieceEl = cell.querySelector('.pc');
      if (pieceEl) {
        const ghost = pieceEl.cloneNode(true);
        ghost.classList.add('ghost');
        const r = this.drag.rect;
        ghost.style.width = r.width + 'px';
        ghost.style.height = r.height + 'px';
        document.body.appendChild(ghost);
        this.drag.ghost = ghost;
        this.drag.offsetX = r.width / 2;
        this.drag.offsetY = r.height / 2;
        pieceEl.style.opacity = '0.25';
      }
    }
    if (this.drag.ghost) {
      this.drag.ghost.style.left = e.clientX - this.drag.offsetX + 'px';
      this.drag.ghost.style.top = e.clientY - this.drag.offsetY + 'px';
    }
  }

  onUp(e) {
    if (!this.drag) return;
    const wasDrag = this.drag.moved;
    const from = this.drag.sq;
    this.cancelDrag();
    if (!wasDrag) return;
    const sq = this.sqFromEvent(e);
    if (sq === null || sq === from) {
      this.clearSelection();
      return;
    }
    const target = this.moves.filter((m) => m.to === sq);
    if (target.length) this.tryPlay(target);
    else {
      this.clearSelection();
      sounds.error();
    }
  }

  cancelDrag() {
    if (this.drag) {
      if (this.drag.ghost) this.drag.ghost.remove();
      const cell = this.cellFor(this.drag.sq);
      const pieceEl = cell && cell.querySelector('.pc');
      if (pieceEl) pieceEl.style.opacity = '';
    }
    this.drag = null;
  }

  clearSelection() {
    this.selected = null;
    this.moves = [];
    this.render();
  }

  tryPlay(candidates) {
    if (candidates.length > 1 && candidates[0].promo) {
      this.askPromotion(candidates);
      return;
    }
    this.play(candidates[0]);
  }

  play(move) {
    const g = this.game;
    const wasCapture = !!move.captured;
    move.san = g.moveToSan(move);
    g.makeMove(move);
    this.lastMove = { from: move.from, to: move.to };
    this.selected = null;
    this.moves = [];
    this.hintMove = null;
    this.render();

    if (this.soundOn) {
      const st = g.status();
      if (st.over && st.reason === 'checkmate') sounds.mate();
      else if (g.inCheck()) sounds.check();
      else if (move.promo) sounds.promote();
      else if (move.flag === 'castleK' || move.flag === 'castleQ') sounds.castle();
      else if (wasCapture) sounds.capture();
      else sounds.move();
    }
    this.onMove(move, g);
  }

  askPromotion(candidates) {
    const color = colorOf(candidates[0].piece) === WHITE ? 'w' : 'b';
    const overlay = document.createElement('div');
    overlay.className = 'sh-promo';
    overlay.innerHTML = `<div class="sh-promo-box">
      <p>اختر قطعة الترقية</p>
      <div class="sh-promo-row">
        ${[QUEEN, ROOK, BISHOP, KNIGHT].map((t) => `<button data-type="${t}" type="button">${pieceSVG(t, color)}</button>`).join('')}
      </div>
    </div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-type]');
      if (btn) {
        const type = Number(btn.dataset.type);
        const move = candidates.find((m) => m.promo === type) || candidates[0];
        overlay.remove();
        this.play(move);
      } else if (e.target === overlay) {
        overlay.remove();
        this.clearSelection();
      }
    });
  }

  showHint(move) {
    this.hintMove = move;
    this.render();
  }

  destroy() { this.root.innerHTML = ''; }
}
