/* قراءة رقعة شطرنج من صورة (لقطة شاشة) بالمتصفح، من غير سيرفر ولا مكتبة.
   الطريقة: نلاقي مربع الرقعة، نقسمه ٦٤ خانة، كل خانة نستخرج منها شكل القطعة (silhouette)
   ونقارنه بأشكال القطع الستة. النتيجة تخمين، ولازم المستخدم يراجعها قبل التحليل. */
import { PIECE_URI } from './pieces.js';

const N = 48; // حجم الخانة بعد التصغير
const TYPES = ['P', 'N', 'B', 'R', 'Q', 'K'];

/* ---------- تحميل الصورة ---------- */
export function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { resolve({ img, url }); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('الصورة دي مش مفهومة. جرّب PNG أو JPG.')); };
    img.src = url;
  });
}

export function imageToCanvas(img, maxSide = 1800) {
  const s = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(8, Math.round(img.naturalWidth * s));
  c.height = Math.max(8, Math.round(img.naturalHeight * s));
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/* ---------- لقاء الرقعة تلقائي ---------- */
export function detectBoard(canvas) {
  const sc = Math.min(1, 420 / Math.max(canvas.width, canvas.height));
  const w = Math.max(8, Math.round(canvas.width * sc));
  const h = Math.max(8, Math.round(canvas.height * sc));
  const t = document.createElement('canvas');
  t.width = w; t.height = h;
  const tx = t.getContext('2d', { willReadFrequently: true });
  tx.drawImage(canvas, 0, 0, w, h);
  const d = tx.getImageData(0, 0, w, h).data;

  const bins = new Map();
  for (let i = 0; i < d.length; i += 4) {
    const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
    let b = bins.get(k);
    if (!b) { b = { k, n: 0, r: 0, g: 0, b: 0 }; bins.set(k, b); }
    b.n++; b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2];
  }
  const top = [...bins.values()].sort((a, z) => z.n - a.n).slice(0, 8)
    .map((b) => ({ n: b.n, c: [b.r / b.n, b.g / b.n, b.b / b.n] }));
  const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

  let best = null;
  for (let i = 0; i < top.length; i++) {
    for (let j = i + 1; j < top.length; j++) {
      const A = top[i].c, B = top[j].c;
      if (Math.abs(lum(A) - lum(B)) < 14 && dist(A, B) < 40) continue;
      const rows = new Float32Array(h), cols = new Float32Array(w);
      let cnt = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = (y * w + x) * 4;
          const c = [d[p], d[p + 1], d[p + 2]];
          if (dist(c, A) < 36 || dist(c, B) < 36) { rows[y]++; cols[x]++; cnt++; }
        }
      }
      if (cnt < w * h * 0.08) continue;
      const mr = Math.max(...rows), mc = Math.max(...cols);
      let y0 = 0, y1 = h - 1, x0 = 0, x1 = w - 1;
      while (y0 < h && rows[y0] < mr * 0.5) y0++;
      while (y1 > 0 && rows[y1] < mr * 0.5) y1--;
      while (x0 < w && cols[x0] < mc * 0.5) x0++;
      while (x1 > 0 && cols[x1] < mc * 0.5) x1--;
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      if (bw < 40 || bh < 40) continue;
      const ratio = bw / bh;
      if (ratio < 0.9 || ratio > 1.1) continue;
      const fill = cnt / (bw * bh);
      if (fill < 0.5) continue;
      // فحص الشطرنج: الخانات المتبادلة
      const cell = ((bw + bh) / 2) / 8;
      let ok = 0, tot = 0;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const px = Math.round(x0 + (c + 0.5) * cell + cell * 0.38);
          const py = Math.round(y0 + (r + 0.5) * cell + cell * 0.38);
          const pxx = Math.min(w - 1, px), pyy = Math.min(h - 1, py);
          const p = (pyy * w + pxx) * 4;
          const col = [d[p], d[p + 1], d[p + 2]];
          const dA = dist(col, A), dB = dist(col, B);
          if (Math.min(dA, dB) > 40) continue;
          tot++;
          const wantA = (r + c) % 2 === 0;
          if ((dA < dB) === wantA || (dB < dA) === !wantA) ok++;
        }
      }
      // تطابق إما بالترتيب ده أو العكس
      const frac = tot ? Math.max(ok, tot - ok) / tot : 0;
      if (tot < 20 || frac < 0.85) continue;
      const score = bw * bh * frac;
      if (!best || score > best.score) best = { score, x: x0, y: y0, w: bw, h: bh, frac };
    }
  }
  if (!best) return null;
  const size = Math.round(((best.w + best.h) / 2) / sc);
  return { x: Math.round(best.x / sc), y: Math.round(best.y / sc), size, auto: true };
}

/* ---------- استخراج شكل القطعة من خانة ---------- */
function maskOfCell(data) {
  // data: RGBA بحجم N×N
  const ring = [];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (x < 2 || y < 2 || x >= N - 2 || y >= N - 2) ring.push((y * N + x) * 4);
    }
  }
  const med = (ch) => {
    const v = ring.map((p) => data[p + ch]).sort((a, b) => a - b);
    return v[v.length >> 1];
  };
  const bg = [med(0), med(1), med(2)];
  const like = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const p = i * 4;
    like[i] = Math.abs(data[p] - bg[0]) + Math.abs(data[p + 1] - bg[1]) + Math.abs(data[p + 2] - bg[2]) < 54 ? 1 : 0;
  }
  const reached = new Uint8Array(N * N);
  const stack = [];
  const push = (i) => { if (like[i] && !reached[i]) { reached[i] = 1; stack.push(i); } };
  for (let k = 0; k < N; k++) { push(k); push((N - 1) * N + k); push(k * N); push(k * N + N - 1); }
  while (stack.length) {
    const i = stack.pop();
    const x = i % N, y = (i / N) | 0;
    if (x > 0) push(i - 1);
    if (x < N - 1) push(i + 1);
    if (y > 0) push(i - N);
    if (y < N - 1) push(i + N);
  }
  const mask = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) mask[i] = reached[i] ? 0 : 1;
  // أكبر مكوّن متصل (٨ اتجاهات)
  const lab = new Int16Array(N * N);
  let best = { id: 0, n: 0 }, id = 0;
  for (let s = 0; s < N * N; s++) {
    if (!mask[s] || lab[s]) continue;
    id++;
    let n = 0;
    const st = [s]; lab[s] = id;
    while (st.length) {
      const i = st.pop(); n++;
      const x = i % N, y = (i / N) | 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
          const j = ny * N + nx;
          if (mask[j] && !lab[j]) { lab[j] = id; st.push(j); }
        }
      }
    }
    if (n > best.n) best = { id, n };
  }
  const out = new Uint8Array(N * N);
  let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let i = 0; i < N * N; i++) {
    if (lab[i] === best.id && best.n) {
      out[i] = 1;
      const x = i % N, y = (i / N) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  // لون القطعة: نقشّر ٣ بيكسل من الحافة (الإطار الأسود) ونحسب الفاتح مقابل الغامق في الداخل
  let inner = out;
  for (let pass = 0; pass < 3; pass++) {
    const nx = new Uint8Array(N * N);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      if (inner[i] && inner[i - 1] && inner[i + 1] && inner[i - N] && inner[i + N]) nx[i] = 1;
    }
    inner = nx;
  }
  let light = 0, dark = 0;
  const ls = [];
  for (let i = 0; i < N * N; i++) {
    if (!inner[i]) continue;
    const p = i * 4;
    const L = 0.3 * data[p] + 0.59 * data[p + 1] + 0.11 * data[p + 2];
    ls.push(L);
    if (L > 140) light++; else if (L < 90) dark++;
  }
  ls.sort((a, b) => a - b);
  const il = ls.length ? ls[ls.length >> 1] : 128;
  const ratio = light + dark ? light / (light + dark) : 0.5;
  return {
    mask: out, area: best.n, bbox: best.n ? [x0, y0, x1, y1] : null,
    ratio, il, bg,
  };
}

const G = 24;
function sigCell(mask) {
  const s = new Uint8Array(G * G), f = N / G;
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    let n = 0;
    for (let yy = 0; yy < f; yy++) for (let xx = 0; xx < f; xx++) n += mask[(y * f + yy) * N + x * f + xx];
    s[y * G + x] = n >= f * f / 2 ? 1 : 0;
  }
  return s;
}
function sigBox(mask, bb) {
  const s = new Uint8Array(G * G);
  const bw = bb[2] - bb[0] + 1, bh = bb[3] - bb[1] + 1;
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const sx = bb[0] + Math.min(bw - 1, Math.floor(((x + 0.5) / G) * bw));
    const sy = bb[1] + Math.min(bh - 1, Math.floor(((y + 0.5) / G) * bh));
    s[y * G + x] = mask[sy * N + sx];
  }
  return s;
}
function iou(a, b) {
  let i = 0, u = 0;
  for (let k = 0; k < a.length; k++) { if (a[k] && b[k]) i++; if (a[k] || b[k]) u++; }
  return u ? i / u : 0;
}
function shift(sig, dx, dy) {
  const o = new Uint8Array(G * G);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const nx = x + dx, ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < G && ny < G) o[ny * G + nx] = sig[y * G + x];
  }
  return o;
}
function flipH(sig) {
  const o = new Uint8Array(G * G);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) o[y * G + (G - 1 - x)] = sig[y * G + x];
  return o;
}

/* ---------- قوالب القطع (من طقم الموقع) ---------- */
let TEMPLATES = null;
async function templates() {
  if (TEMPLATES) return TEMPLATES;
  const out = [];
  const c = document.createElement('canvas');
  c.width = N; c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true });
  for (const t of TYPES) {
    const img = new Image();
    img.src = PIECE_URI['w' + t];
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    for (const bgc of ['#e8e6d0', '#7c9d68']) {
      x.fillStyle = bgc; x.fillRect(0, 0, N, N);
      x.drawImage(img, 0, 0, N, N);
      const m = maskOfCell(x.getImageData(0, 0, N, N).data);
      if (!m.bbox) continue;
      const cell = sigCell(m.mask), box = sigBox(m.mask, m.bbox);
      const h = (m.bbox[3] - m.bbox[1] + 1) / N, wd = (m.bbox[2] - m.bbox[0] + 1) / N;
      out.push({ t, cell, box, h, wd });
      if (t === 'N') out.push({ t, cell: flipH(cell), box: flipH(box), h, wd });
    }
  }
  TEMPLATES = out;
  return out;
}

export const W = { a: 0.5, b: 0.5, ph: 1, pw: 0 };
function classify(m, tpls) {
  const cell = sigCell(m.mask), box = sigBox(m.mask, m.bbox);
  const h = (m.bbox[3] - m.bbox[1] + 1) / N, wd = (m.bbox[2] - m.bbox[0] + 1) / N;
  const sc = {};
  for (const T of TYPES) sc[T] = 0;
  for (const tp of tpls) {
    let bc = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const v = iou(dx || dy ? shift(cell, dx, dy) : cell, tp.cell);
      if (v > bc) bc = v;
    }
    const bb = iou(box, tp.box);
    const s = W.a * bc + W.b * bb - (Math.abs(h - tp.h) * W.ph + Math.abs(wd - tp.wd) * W.pw);
    if (s > sc[tp.t]) sc[tp.t] = s;
  }
  const rank = TYPES.map((T) => [T, sc[T]]).sort((a, b) => b[1] - a[1]);
  return { type: rank[0][0], score: rank[0][1], second: rank[1][0], margin: rank[0][1] - rank[1][1], rank };
}

/* ---------- مسح الرقعة ---------- */
/* بترجّع شبكة ٨×٨ بترتيب الصورة (الصف ٠ = أعلى الصورة): كل خانة {p:'wK'|null, low:bool} */
export async function scanBoard(canvas, rect) {
  const tpls = await templates();
  const cell = rect.size / 8;
  const t = document.createElement('canvas');
  t.width = N; t.height = N;
  const x = t.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  const grid = [];
  for (let r = 0; r < 8; r++) {
    const row = [];
    for (let c = 0; c < 8; c++) {
      x.clearRect(0, 0, N, N);
      x.drawImage(canvas, rect.x + c * cell, rect.y + r * cell, cell, cell, 0, 0, N, N);
      const m = maskOfCell(x.getImageData(0, 0, N, N).data);
      const frac = m.area / (N * N);
      let bh = 0;
      if (m.bbox) bh = (m.bbox[3] - m.bbox[1] + 1) / N;
      if (frac < 0.07 || bh < 0.3) {
        row.push({ p: null, low: frac > 0.04 && frac < 0.07 });
        continue;
      }
      const cl = classify(m, tpls);
      row.push({
        p: 'x' + cl.type, il: m.il, ratio: m.ratio,
        low: cl.score < 0.45 || cl.margin < 0.04,
        score: cl.score, rank: cl.rank, ratio: m.ratio, bbox: m.bbox, area: m.area,
      });
    }
    grid.push(row);
  }
  // اللون: نقسم الخانات المشغولة لمجموعتين (فاتح/غامق) حسب سطوع داخل القطعة، فيتظبط على طقم القطع نفسه
  const occ = [];
  grid.forEach((row) => row.forEach((s) => { if (s.p) occ.push(s); }));
  if (occ.length) {
    let lo = Math.min(...occ.map((s) => s.il)), hi = Math.max(...occ.map((s) => s.il));
    for (let it = 0; it < 12; it++) {
      const A = occ.filter((s) => Math.abs(s.il - lo) <= Math.abs(s.il - hi));
      const B = occ.filter((s) => Math.abs(s.il - lo) > Math.abs(s.il - hi));
      if (A.length) lo = A.reduce((a, s) => a + s.il, 0) / A.length;
      if (B.length) hi = B.reduce((a, s) => a + s.il, 0) / B.length;
    }
    const split = hi - lo > 45;
    occ.forEach((s) => {
      const white = split ? Math.abs(s.il - hi) < Math.abs(s.il - lo) : s.ratio > 0.4;
      s.p = (white ? 'w' : 'b') + s.p[1];
      if (split && Math.abs(Math.abs(s.il - hi) - Math.abs(s.il - lo)) < 25) s.low = true;
    });
  } else { /* لا قطع */ }
  // ملك واحد لكل لون: لو فيه أكتر من واحد، نحوّل الأضعف للتاني في الترتيب
  for (const col of ['w', 'b']) {
    const kings = [];
    grid.forEach((row, r) => row.forEach((s, c) => { if (s.p === col + 'K') kings.push({ r, c, s }); }));
    if (kings.length > 1) {
      kings.sort((a, b) => b.s.score - a.s.score);
      kings.slice(1).forEach(({ s }) => {
        const alt = (s.rank || []).find((q) => q[0] !== 'K');
        if (alt) { s.p = col + alt[0]; }
        s.low = true;
      });
    }
  }
  return grid;
}

/* لو الصورة معكوسة (الأسود تحت)، نلفّ الشبكة ١٨٠° */
export function rotate180(grid) {
  return grid.slice().reverse().map((row) => row.slice().reverse());
}

/* تخمين الاتجاه: القطع البيضا الأكتر في النص التحتاني؟ */
export function guessWhiteAtBottom(grid) {
  let bottom = 0, top = 0;
  grid.forEach((row, r) => row.forEach((s) => {
    if (s.p && s.p[0] === 'w') { if (r >= 4) bottom++; else top++; }
  }));
  return bottom >= top;
}

/* شبكة (رتبة ٨ فوق) → FEN مع الدور والتبييت */
export function gridToFen(grid, turn = 'w', castling = '') {
  const rows = grid.map((row) => {
    let s = '', e = 0;
    for (const sq of row) {
      if (!sq.p) { e++; continue; }
      if (e) { s += e; e = 0; }
      s += sq.p[0] === 'w' ? sq.p[1] : sq.p[1].toLowerCase();
    }
    if (e) s += e;
    return s;
  });
  return `${rows.join('/')} ${turn} ${castling || '-'} - 0 1`;
}

export function suggestCastling(grid) {
  const at = (r, c) => (grid[r][c] && grid[r][c].p) || '';
  let s = '';
  if (at(7, 4) === 'wK') { if (at(7, 7) === 'wR') s += 'K'; if (at(7, 0) === 'wR') s += 'Q'; }
  if (at(0, 4) === 'bK') { if (at(0, 7) === 'bR') s += 'k'; if (at(0, 0) === 'bR') s += 'q'; }
  return s;
}
export const _templates = templates;
