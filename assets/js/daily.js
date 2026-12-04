/* تمرين النهاردة: مسألة واحدة بتتغيّر كل يوم، بنفس الترتيب لكل الناس، من غير سيرفر */
import { PUZZLES } from '../../data/puzzles.js';
import { store } from './store.js';

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dailyIndex(d = new Date()) {
  const days = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return ((days * 7 + 3) % PUZZLES.length + PUZZLES.length) % PUZZLES.length;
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
