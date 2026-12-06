/* رسومات الموقع: رقعة توضيحية ثابتة، لوحات (plates) للدروس والكتب، وفواصل.
   كلها SVG مولَّد بالكود. القطع من طقم cburnett (CC BY-SA 3.0). */
import { pieceURI } from './pieces.js';

const FILES = 'abcdefgh';
const TYPE_OF = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };

export function parseFen(fen) {
  const board = {};
  const rows = fen.split(' ')[0].split('/');
  rows.forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { f += +ch; continue; }
      const color = ch === ch.toUpperCase() ? 'w' : 'b';
      board[FILES[f] + (8 - i)] = { t: ch.toLowerCase(), c: color };
      f++;
    }
  });
  return board;
}

const STEPS = {
  n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]],
  k: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
};
const SLIDE = {
  b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  q: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
};
const sqName = (f, r) => FILES[f] + (r + 1);
const inside = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;

/* المربعات اللي القطعة بتوصلها (من غير كش): نقط للحركة وحلقات للأكل */
export function reach(board, sq) {
  const p = board[sq];
  const out = { dots: [], rings: [] };
  if (!p) return out;
  const f0 = FILES.indexOf(sq[0]), r0 = +sq[1] - 1;
  const add = (f, r) => {
    if (!inside(f, r)) return false;
    const n = sqName(f, r), q = board[n];
    if (!q) { out.dots.push(n); return true; }
    if (q.c !== p.c) out.rings.push(n);
    return false;
  };
  if (p.t === 'p') {
    const d = p.c === 'w' ? 1 : -1;
    const start = p.c === 'w' ? 1 : 6;
    if (inside(f0, r0 + d) && !board[sqName(f0, r0 + d)]) {
      out.dots.push(sqName(f0, r0 + d));
      if (r0 === start && !board[sqName(f0, r0 + 2 * d)]) out.dots.push(sqName(f0, r0 + 2 * d));
    }
    for (const df of [-1, 1]) {
      const f = f0 + df, r = r0 + d;
      if (inside(f, r)) { const q = board[sqName(f, r)]; if (q && q.c !== p.c) out.rings.push(sqName(f, r)); }
    }
  } else if (STEPS[p.t]) {
    for (const [df, dr] of STEPS[p.t]) add(f0 + df, r0 + dr);
  } else {
    for (const [df, dr] of SLIDE[p.t]) {
      let f = f0 + df, r = r0 + dr;
      while (inside(f, r)) { if (!add(f, r)) break; f += df; r += dr; }
    }
  }
  return out;
}

/* هل المربع مهاجَم من قطع اللون ده؟ (كش على الملك) */
function attackedBy(board, sq, color) {
  const f0 = FILES.indexOf(sq[0]), r0 = +sq[1] - 1;
  const own = (q) => !!q && q.c === color;
  const pd = color === 'w' ? -1 : 1;
  for (const df of [-1, 1]) {
    const q = board[sqName(f0 + df, r0 + pd)];
    if (own(q) && q.t === 'p') return true;
  }
  for (const [df, dr] of STEPS.n) { const q = board[sqName(f0 + df, r0 + dr)]; if (own(q) && q.t === 'n') return true; }
  for (const [df, dr] of STEPS.k) { const q = board[sqName(f0 + df, r0 + dr)]; if (own(q) && q.t === 'k') return true; }
  for (const [pt, dirs] of [['b', SLIDE.b], ['r', SLIDE.r]]) {
    for (const [df, dr] of dirs) {
      let f = f0 + df, r = r0 + dr;
      while (inside(f, r)) {
        const q = board[sqName(f, r)];
        if (q) { if (own(q) && (q.t === pt || q.t === 'q')) return true; break; }
        f += df; r += dr;
      }
    }
  }
  return false;
}

const S = 50, M = 16;

function xy(sq, flip) {
  let f = FILES.indexOf(sq[0]), r = +sq[1] - 1;
  if (flip) { f = 7 - f; r = 7 - r; }
  return [M + f * S, M + (7 - r) * S];
}

/* diagram({ fen, reach:'e4', marks:[{sq,t}], arrows:[['e2','e4']], coords, flip })
   t: dot | ring | fill | no */
export function diagram(spec) {
  const board = parseFen(spec.fen);
  const flip = !!spec.flip;
  const marks = [...(spec.marks || [])];
  if (spec.reach) {
    const r = reach(board, spec.reach);
    r.dots.forEach((sq) => marks.push({ sq, t: 'dot' }));
    r.rings.forEach((sq) => marks.push({ sq, t: 'ring' }));
    marks.push({ sq: spec.reach, t: 'from' });
  }
  // علامة الكش أوتوماتيك: أي ملك مربعه مهاجَم بياخد حلقة، ومن غير تكرار علامة يدوية
  for (const [sq, p] of Object.entries(board)) {
    if (p.t !== 'k') continue;
    if (!attackedBy(board, sq, p.c === 'w' ? 'b' : 'w')) continue;
    if (marks.some((m) => m.sq === sq && m.t === 'ring')) continue;
    marks.push({ sq, t: 'ring' });
  }
  const W = M * 2 + S * 8;
  let s = `<svg class="dg" viewBox="0 0 ${W} ${W}" role="img" aria-label="${spec.label || 'رقعة توضيحية'}" xmlns="http://www.w3.org/2000/svg">`;
  s += `<defs>
    <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#000" stroke-opacity=".16" stroke-width="1.2"/></pattern>
    <marker id="ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#e9a03c"/></marker>
  </defs>`;
  s += `<rect x="${M - 3}" y="${M - 3}" width="${S * 8 + 6}" height="${S * 8 + 6}" fill="none" stroke="var(--line-2)" stroke-width="1"/>`;
  for (let f = 0; f < 8; f++) {
    for (let r = 0; r < 8; r++) {
      const df = flip ? 7 - f : f, dr = flip ? 7 - r : r;
      const light = (f + r) % 2 === 1;
      const x = M + df * S, y = M + (7 - dr) * S;
      s += `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${light ? 'var(--sq-light)' : 'var(--sq-dark)'}"/>`;
      // بدون تهشير: ألوان مسطحة
    }
  }
  for (const m of marks) {
    if (!m.sq) continue;
    const [x, y] = xy(m.sq, flip);
    if (m.t === 'fill') s += `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="#e9a03c" fill-opacity=".55"/>`;
    else if (m.t === 'from') s += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${S - 3}" height="${S - 3}" fill="none" stroke="#e9a03c" stroke-width="3"/>`;
    else if (m.t === 'no') s += `<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="#7a2e3a" fill-opacity=".62"/><path d="M${x + 14} ${y + 14}L${x + S - 14} ${y + S - 14}M${x + S - 14} ${y + 14}L${x + 14} ${y + S - 14}" stroke="#f1e0d8" stroke-width="3" stroke-linecap="square"/>`;
    else if (m.t === 'ring') s += `<circle cx="${x + S / 2}" cy="${y + S / 2}" r="${S / 2 - 4}" fill="none" stroke="#e9a03c" stroke-width="4"/>`;
    else s += `<circle cx="${x + S / 2}" cy="${y + S / 2}" r="7" fill="#e9a03c" fill-opacity=".95"/>`;
  }
  if (spec.coords !== false) {
    for (let i = 0; i < 8; i++) {
      const fl = flip ? FILES[7 - i] : FILES[i];
      const rk = flip ? i + 1 : 8 - i;
      s += `<text x="${M + i * S + S / 2}" y="${W - 3}" text-anchor="middle" font-size="10" fill="var(--muted)" font-family="monospace">${fl}</text>`;
      s += `<text x="${M - 8}" y="${M + i * S + S / 2 + 3.5}" text-anchor="middle" font-size="10" fill="var(--muted)" font-family="monospace">${rk}</text>`;
    }
  }
  for (const [sq, p] of Object.entries(board)) {
    const [x, y] = xy(sq, flip);
    s += `<image href="${pieceURI(TYPE_OF[p.t], p.c)}" x="${x + 1}" y="${y + 1}" width="${S - 2}" height="${S - 2}"/>`;
  }
  for (const a of spec.arrows || []) {
    const [x1, y1] = xy(a[0], flip), [x2, y2] = xy(a[1], flip);
    const cx1 = x1 + S / 2, cy1 = y1 + S / 2, cx2 = x2 + S / 2, cy2 = y2 + S / 2;
    const dx = cx2 - cx1, dy = cy2 - cy1, len = Math.hypot(dx, dy) || 1;
    const sh = 9;
    s += `<line x1="${cx1 + (dx / len) * 8}" y1="${cy1 + (dy / len) * 8}" x2="${cx2 - (dx / len) * sh}" y2="${cy2 - (dy / len) * sh}" stroke="#e9a03c" stroke-width="6" stroke-linecap="butt" marker-end="url(#ah)" stroke-opacity=".92"/>`;
  }
  s += '</svg>';
  return s;
}

/* لوحة مطبوعة: قطعة كبيرة مع ظل بلون العنابي مزاح، وخلفية خطوط */
const PATTERNS = {
  p: (c) => hatchLines(c, 0),
  n: (c) => rays(c),
  b: (c) => hatchLines(c, 45),
  r: (c) => grid(c),
  q: (c) => rays(c, 16),
  k: (c) => rings(c),
  default: (c) => hatchLines(c, 20),
};
function hatchLines(c, a) {
  let s = '';
  for (let i = -300; i < 600; i += 9) s += `<line x1="${i}" y1="0" x2="${i + 180}" y2="180" stroke="${c}" stroke-width="1"/>`;
  return `<g transform="rotate(${a - 45} 150 90)" opacity=".35">${s}</g>`;
}
function rays(c, n = 24) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    s += `<line x1="150" y1="90" x2="${150 + Math.cos(a) * 340}" y2="${90 + Math.sin(a) * 340}" stroke="${c}" stroke-width="1"/>`;
  }
  return `<g opacity=".4">${s}</g>`;
}
function grid(c) {
  let s = '';
  for (let i = 0; i <= 300; i += 20) s += `<line x1="${i}" y1="0" x2="${i}" y2="180" stroke="${c}" stroke-width="1"/>`;
  for (let j = 0; j <= 180; j += 20) s += `<line x1="0" y1="${j}" x2="300" y2="${j}" stroke="${c}" stroke-width="1"/>`;
  return `<g opacity=".35">${s}</g>`;
}
function rings(c) {
  let s = '';
  for (let r = 14; r < 260; r += 14) s += `<circle cx="150" cy="90" r="${r}" fill="none" stroke="${c}" stroke-width="1"/>`;
  return `<g opacity=".4">${s}</g>`;
}

let plateId = 0;
export function plate(kind, label) {
  const id = ++plateId;
  const t = TYPE_OF[kind] ? kind : null;
  const uri = t ? pieceURI(TYPE_OF[t], 'w') : null;
  const bg = (PATTERNS[kind] || PATTERNS.default)('#e9a03c');
  return `<svg class="plate" viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs><filter id="wn${id}" color-interpolation-filters="sRGB" x="-10%" y="-10%" width="130%" height="130%"><feColorMatrix type="matrix" values="0 0 0 0 .48  0 0 0 0 .18  0 0 0 0 .23  0 0 0 1 0"/></filter></defs>
    <rect width="300" height="180" fill="var(--card-2)"/>
    ${bg}
    <rect x="9" y="9" width="282" height="162" fill="none" stroke="var(--brand)" stroke-width="1"/>
    <rect x="14" y="14" width="272" height="152" fill="none" stroke="var(--brand)" stroke-width=".5" stroke-opacity=".6"/>
    ${uri ? `<image href="${uri}" x="95" y="22" width="130" height="130"/>` : ''}
    ${label ? `<text x="24" y="40" font-size="22" font-weight="900" fill="var(--brand)" font-family="Cairo,Tajawal,sans-serif">${label}</text>` : ''}
  </svg>`;
}

export const ornament = () => `<svg class="orn" viewBox="0 0 240 14" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M0 7H100M140 7H240" stroke="var(--line-2)" stroke-width="1"/><path d="M120 1L127 7L120 13L113 7z" fill="var(--brand)"/><path d="M104 7L107 4.5L110 7L107 9.5zM130 7L133 4.5L136 7L133 9.5z" fill="none" stroke="var(--brand)" stroke-width="1"/></svg>`;

const AR_NUM = '٠١٢٣٤٥٦٧٨٩';
export const arNum = (n) => String(n).split('').map((d) => AR_NUM[+d]).join('');
