/* إحصائيات التدريب: سلاسل، نتائج، وجدول تكرار متباعد (spaced repetition) */
import { store } from './store.js';

/* فواصل الدورات بالأيام — بتطول كل دورة */
export const REP_DAYS = [0, 1, 3, 7, 16, 30, 60, 120];

const DAY = 86400000;

function all() {
  return store.get('train', {}) || {};
}

function save(data) {
  store.set('train', data);
}

export function setStats(setId) {
  const t = all()[setId] || {};
  return {
    attempts: t.attempts || 0,
    solved: t.solved || 0,
    streak: t.streak || 0,
    bestStreak: t.bestStreak || 0,
    bestTime: t.bestTime || 0,
    rounds: t.rounds || { n: 0, due: 0, lastTime: 0, history: [] },
  };
}

export function recordAttempt(setId, ok) {
  const data = all();
  const t = data[setId] || {};
  t.attempts = (t.attempts || 0) + 1;
  if (ok) {
    t.solved = (t.solved || 0) + 1;
    t.streak = (t.streak || 0) + 1;
    t.bestStreak = Math.max(t.bestStreak || 0, t.streak);
  } else {
    t.streak = 0;
  }
  data[setId] = t;
  save(data);
  return setStats(setId);
}

export function resetStreak(setId) {
  const data = all();
  const t = data[setId] || {};
  t.streak = 0;
  data[setId] = t;
  save(data);
}

/* دورة تكرار: كل ما تخلص الدورة، الدورة الجاية بتستنى فترة أطول */
export function roundInfo(setId) {
  const s = setStats(setId);
  const r = s.rounds;
  const n = r.n || 0;
  const due = r.due || 0;
  const now = Date.now();
  const daysLeft = due ? Math.ceil((due - now) / DAY) : 0;
  return {
    n,
    due,
    daysLeft: Math.max(0, daysLeft),
    ready: !due || due <= now,
    nextGap: REP_DAYS[Math.min(n, REP_DAYS.length - 1)],
    lastTime: r.lastTime || 0,
    bestTime: s.bestTime || 0,
    history: r.history || [],
  };
}

export function completeRound(setId, seconds) {
  const data = all();
  const t = data[setId] || {};
  const r = t.rounds || { n: 0, due: 0, lastTime: 0, history: [] };
  r.n = (r.n || 0) + 1;
  r.lastTime = seconds;
  r.history = (r.history || []).concat([{ n: r.n, seconds, at: Date.now() }]).slice(-20);
  const gap = REP_DAYS[Math.min(r.n, REP_DAYS.length - 1)];
  r.due = Date.now() + gap * DAY;
  t.rounds = r;
  if (!t.bestTime || seconds < t.bestTime) t.bestTime = seconds;
  data[setId] = t;
  save(data);
  return roundInfo(setId);
}

/* صيغة عربية سليمة لعدد الأيام */
export function daysLabel(n) {
  const d = String(n).replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[Number(x)]);
  if (n === 1) return 'يوم واحد';
  if (n === 2) return 'يومين';
  if (n <= 10) return d + ' أيام';
  return d + ' يوم';
}

export function fmtTime(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rest = String(s % 60).padStart(2, '0');
  return m + ':' + rest;
}
