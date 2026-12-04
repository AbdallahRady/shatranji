/* تمرين النهاردة: مسألة واحدة بتتغيّر كل يوم، بنفس الترتيب لكل الناس، من غير سيرفر */
import { PUZZLES } from '../../data/puzzles.js';
import { store } from './store.js';

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* تمرين اليوم من السهل والمتوسط، وتمرين الأسبوع من الصعب */
const POOL_D = PUZZLES.map((x, i) => (x.level <= 2 ? i : -1)).filter((i) => i >= 0);
const POOL_W = PUZZLES.map((x, i) => (x.level >= 3 ? i : -1)).filter((i) => i >= 0);

export function dailyIndex(d = new Date()) {
  const days = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const pool = POOL_D.length ? POOL_D : PUZZLES.map((x, i) => i);
  return pool[((days * 7 + 3) % pool.length + pool.length) % pool.length];
}

export function dailyPuzzle(d = new Date()) {
  return PUZZLES[dailyIndex(d)];
}

export function dailyState() {
  return store.get('daily', {}) || {};
}

export function isDailySolvedToday() {
  return dailyState().last === dayKey();
}

export function markDailySolved() {
  const k = dayKey();
  const s = dailyState();
  if (s.last === k) return s;
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  const streak = s.last === yesterday ? (s.streak || 0) + 1 : 1;
  const next = {
    last: k,
    streak,
    best: Math.max(s.best || 0, streak),
    total: (s.total || 0) + 1,
  };
  store.set('daily', next);
  return next;
}

export function ar(n) {
  return String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
}

/* ---------- تمرين الأسبوع: مسألة واحدة بتتغيّر كل يوم اثنين، بنفس الترتيب لكل الناس ---------- */
export function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function weeklyIndex(d = new Date()) {
  /* بناخد مسألة يوم الاثنين بتاع الأسبوع ده ونبعد عنها ٨ مسائل:
     مسائل النهاردة في الأسبوع كله ٧ ورا بعض، فـ+٨ بتضمن إن تمرين الأسبوع
     ما يتكررش مع أي يوم في نفس الأسبوع */
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = t.getDay() || 7;
  t.setDate(t.getDate() - (day - 1));
  const pool = POOL_W.length ? POOL_W : PUZZLES.map((x, i) => i);
  const days = Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 86400000);
  return pool[(Math.floor(days / 7) * 5 + 2) % pool.length];
}

export function weeklyPuzzle(d = new Date()) {
  return PUZZLES[weeklyIndex(d)];
}

export function weeklyState() {
  return store.get('weekly', {}) || {};
}

export function isWeeklySolved() {
  return weeklyState().last === weekKey();
}

export function markWeeklySolved() {
  const k = weekKey();
  const s = weeklyState();
  if (s.last === k) return s;
  const next = { last: k, total: (s.total || 0) + 1 };
  store.set('weekly', next);
  return next;
}
