/* مدير الأصوات: عينات خشبية قصيرة بتتولّد مرة واحدة (أصلية، من غير أي ملف خارجي).
   كل صوت = ضربة ضوضاء مفلترة + جسم رنّان بيخمد بسرعة. مفيش صدى ولا موجات حادة.
   الإعدادات بتتحفظ في المتصفح: تشغيل، مستوى الصوت، أصوات النقلات، أصوات التنبيهات. */
const KEY = 'shatranji.sound.v2';
const defaults = { on: true, volume: 0.7, moves: true, notify: true };
let cfg = Object.assign({}, defaults);
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ }

let ctx = null;
let master = null;
let buffers = null;
const listeners = new Set();
const SR = 44100;

function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* ignore */ } }
function emit() { listeners.forEach((f) => { try { f(getSettings()); } catch (e) { /* ignore */ } }); }

/* مولّد أرقام ثابت: نفس الصوت في كل مرة */
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 * 2 - 1; }; }

/* مرشح تمرير نطاق بسيط (biquad) على مصفوفة */
function bandpass(x, freq, q) {
  const w = 2 * Math.PI * freq / SR, al = Math.sin(w) / (2 * q), c = Math.cos(w);
  const b0 = al, b2 = -al, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}

/* ضربة خشب: ضوضاء مفلترة + جسم رنّان. kind بيحدد اللون */
function thock({ dur = 0.09, body = 230, noiseF = 1400, noiseQ = 0.9, noiseG = 1, bodyG = 0.7, decay = 45, seed = 1, gain = 0.8 } = {}) {
  const n = Math.floor(SR * dur), r = rng(seed);
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i++) raw[i] = r() * Math.exp(-i / SR * 130);
  const nz = bandpass(raw, noiseF, noiseQ);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const attack = Math.min(1, t / 0.0008);
    out[i] = attack * (nz[i] * noiseG * 3 + Math.sin(2 * Math.PI * body * t) * Math.exp(-t * decay) * bodyG + Math.sin(2 * Math.PI * body * 2.3 * t) * Math.exp(-t * decay * 1.7) * bodyG * 0.25);
  }
  return normalize(out, gain);
}

/* نغمة ناعمة (جيب فقط) بتبدأ وتنتهي بنعومة */
function chime(freqs, dur, gain, step = 0) {
  const total = dur + step * (freqs.length - 1);
  const n = Math.floor(SR * total);
  const out = new Float32Array(n);
  freqs.forEach((f, k) => {
    const start = Math.floor(SR * step * k);
    for (let i = 0; i + start < n; i++) {
      const t = i / SR;
      const env = Math.min(1, t / 0.006) * Math.exp(-t * (5 / dur));
      out[i + start] += Math.sin(2 * Math.PI * f * t) * env * 0.5 + Math.sin(2 * Math.PI * f * 2 * t) * env * 0.08;
    }
  });
  return normalize(out, gain);
}

function mix(parts) {
  const n = Math.max(...parts.map(([a, off]) => a.length + Math.floor(SR * off)));
  const out = new Float32Array(n);
  parts.forEach(([a, off]) => { const s = Math.floor(SR * off); for (let i = 0; i < a.length; i++) out[i + s] += a[i]; });
  return out;
}

function normalize(a, peak) {
  let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i]));
  const k = m ? peak / m : 1;
  const out = new Float32Array(a.length);
  const fade = Math.min(a.length, Math.floor(SR * 0.004));
  for (let i = 0; i < a.length; i++) {
    const tail = a.length - i < fade ? (a.length - i) / fade : 1;
    out[i] = a[i] * k * tail;
  }
  return out;
}

/* التصنيف: move = نقلات، notify = تنبيهات */
const DEFS = {
  move:    { cat: 'moves',  make: () => thock({ dur: 0.085, body: 240, noiseF: 1500, decay: 55, seed: 11, gain: 0.55 }) },
  capture: { cat: 'moves',  make: () => thock({ dur: 0.12, body: 170, noiseF: 1000, noiseG: 1.25, bodyG: 0.9, decay: 38, seed: 23, gain: 0.8 }) },
  castle:  { cat: 'moves',  make: () => mix([[thock({ dur: 0.085, body: 250, noiseF: 1500, decay: 55, seed: 31, gain: 0.55 }), 0], [thock({ dur: 0.085, body: 200, noiseF: 1250, decay: 55, seed: 37, gain: 0.55 }), 0.12]]) },
  promote: { cat: 'notify', make: () => mix([[thock({ dur: 0.085, body: 240, noiseF: 1500, decay: 55, seed: 41, gain: 0.5 }), 0], [chime([660, 880], 0.28, 0.32, 0.07), 0.06]]) },
  check:   { cat: 'notify', make: () => mix([[thock({ dur: 0.09, body: 260, noiseF: 1700, decay: 55, seed: 51, gain: 0.55 }), 0], [chime([1175], 0.2, 0.3), 0.045]]) },
  mate:    { cat: 'notify', make: () => mix([[thock({ dur: 0.12, body: 150, noiseF: 900, bodyG: 0.9, decay: 34, seed: 61, gain: 0.7 }), 0], [chime([262, 330, 392], 0.6, 0.3, 0.09), 0.09]]) },
  start:   { cat: 'notify', make: () => mix([[thock({ dur: 0.08, body: 200, noiseF: 1200, decay: 55, seed: 71, gain: 0.45 }), 0], [thock({ dur: 0.08, body: 260, noiseF: 1500, decay: 55, seed: 73, gain: 0.5 }), 0.13]]) },
  end:     { cat: 'notify', make: () => chime([392, 330], 0.5, 0.3, 0.14) },
  win:     { cat: 'notify', make: () => chime([523, 659, 784, 1047], 0.5, 0.35, 0.1) },
  lose:    { cat: 'notify', make: () => chime([440, 370, 294], 0.5, 0.3, 0.13) },
  illegal: { cat: 'moves',  make: () => thock({ dur: 0.05, body: 120, noiseF: 600, noiseG: 0.3, bodyG: 0.8, decay: 70, seed: 81, gain: 0.16 }) },
  error:   { cat: 'notify', make: () => chime([330, 262], 0.3, 0.28, 0.09) },
  success: { cat: 'notify', make: () => chime([784, 1047], 0.3, 0.3, 0.08) },
  streak:  { cat: 'notify', make: () => chime([659, 784, 988, 1319], 0.35, 0.3, 0.06) },
  finish:  { cat: 'notify', make: () => chime([523, 659, 784], 0.7, 0.3, 0.04) },
  click:   { cat: 'moves',  make: () => thock({ dur: 0.04, body: 420, noiseF: 2200, noiseG: 0.4, decay: 90, seed: 91, gain: 0.3 }) },
  tick:    { cat: 'moves',  make: () => thock({ dur: 0.03, body: 900, noiseF: 3000, noiseG: 0.3, decay: 120, seed: 93, gain: 0.18 }) },
};

function ensure() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return null; } }
    master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.1;
    master.connect(comp).connect(ctx.destination);
    applyVolume();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (!buffers && ctx) {
    buffers = {};
    Object.keys(DEFS).forEach((k) => {
      const data = DEFS[k].make();
      const b = ctx.createBuffer(1, data.length, SR);
      b.getChannelData(0).set(data);
      buffers[k] = b;
    });
  }
  return ctx;
}

function applyVolume() { if (master) master.gain.value = Math.pow(cfg.volume, 1.6) * 0.9; }

/* فك قفل الصوت في المتصفح: أول ضغطة أو لمسة من اللاعب */
function unlock() {
  ensure();
  if (ctx && ctx.state === 'running') {
    ['pointerdown', 'touchend', 'keydown', 'click'].forEach((ev) => document.removeEventListener(ev, unlock, true));
  }
}
if (typeof document !== 'undefined') {
  ['pointerdown', 'touchend', 'keydown', 'click'].forEach((ev) => document.addEventListener(ev, unlock, true));
}

function play(name) {
  const d = DEFS[name];
  if (!d || !cfg.on) return;
  if (d.cat === 'moves' && !cfg.moves) return;
  if (d.cat === 'notify' && !cfg.notify) return;
  const ac = ensure();
  if (!ac || !buffers || ac.state !== 'running') return;
  const src = ac.createBufferSource();
  src.buffer = buffers[name];
  src.connect(master);
  src.start(0);
  if (sounds.log) sounds.log.push(name);
}

export function getSettings() { return Object.assign({}, cfg); }

export const sounds = {
  setEnabled(v) { cfg.on = !!v; save(); emit(); },
  isEnabled() { return cfg.on; },
  setVolume(v) { cfg.volume = Math.max(0, Math.min(1, Number(v))); applyVolume(); save(); emit(); },
  setCategory(cat, v) { if (cat in cfg) { cfg[cat] = !!v; save(); emit(); } },
  getSettings,
  subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
  play,
  names: Object.keys(DEFS),
};
Object.keys(DEFS).forEach((k) => { sounds[k] = () => play(k); });
sounds.mate = () => play('mate');
