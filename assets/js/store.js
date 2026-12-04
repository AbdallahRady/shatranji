/* تخزين محلي آمن: يتعامل مع المتصفحات التي تمنع localStorage */
const KEY = 'shatranji.v1';
const memory = {};

function readRaw() {
  try {
    const s = window.localStorage.getItem(KEY);
    if (s) return JSON.parse(s);
  } catch (e) { /* التخزين ممنوع */ }
  return memory[KEY] ? JSON.parse(memory[KEY]) : {};
}

function writeRaw(data) {
  const s = JSON.stringify(data);
  memory[KEY] = s;
  try { window.localStorage.setItem(KEY, s); } catch (e) { /* تجاهل */ }
}

const defaults = {
  settings: { theme: 'light', sound: true, coords: true, boardTheme: 'green', animate: true },
  lessons: {},      // id → true
  puzzles: {},      // id → true
  books: {},        // bookId → { chapterId: true }
  games: [],        // آخر المباريات
  streak: { days: 0, last: null },
  rating: 800,
  xp: 0,
};

export const store = {
  all() {
    const data = Object.assign({}, defaults, readRaw());
    data.settings = Object.assign({}, defaults.settings, data.settings || {});
    return data;
  },
  get(path, fallback = null) {
    const parts = path.split('.');
    let cur = this.all();
    for (const p of parts) {
      if (cur == null) return fallback;
      cur = cur[p];
    }
    return cur === undefined ? fallback : cur;
  },
  set(path, value) {
    const data = this.all();
    const parts = path.split('.');
    let cur = data;
    for (let i = 0; i < parts.length - 1; i++) {
      if (typeof cur[parts[i]] !== 'object' || cur[parts[i]] === null) cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
    writeRaw(data);
    return value;
  },
  addXp(n) {
    const xp = (this.get('xp', 0) || 0) + n;
    this.set('xp', xp);
    return xp;
  },
  markDone(kind, id) {
    const data = this.all();
    const bucket = data[kind] || {};
    if (!bucket[id]) {
      bucket[id] = true;
      data[kind] = bucket;
      writeRaw(data);
      this.addXp(10);
      return true;
    }
    return false;
  },
  isDone(kind, id) {
    return !!(this.get(kind, {}) || {})[id];
  },
  saveGame(record) {
    const games = this.get('games', []) || [];
    games.unshift(record);
    this.set('games', games.slice(0, 30));
  },
  lastGame() {
    return (this.get('games', []) || [])[0] || null;
  },
  reset() { writeRaw({}); },
};
