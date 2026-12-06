/* مدير الأصوات: عينات خشبية قصيرة بتتولّد مرة واحدة (أصلية، من غير أي ملف خارجي).
   كل صوت = ضربة ضوضاء مفلترة + جسم رنّان بيخمد بسرعة. مفيش صدى ولا موجات حادة.
   الإعدادات بتتحفظ في المتصفح: تشغيل، مستوى الصوت، أصوات النقلات، أصوات التنبيهات. */
import { build, SR } from './sounddsp.js';

const KEY = 'shatranji.sound.v2';
const defaults = { on: true, volume: 0.65, moves: true, notify: true };
let cfg = Object.assign({}, defaults);
try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ }

let ctx = null;
let master = null;
let buffers = null;
const listeners = new Set();

function save() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* ignore */ } }
function emit() { listeners.forEach((f) => { try { f(getSettings()); } catch (e) { /* ignore */ } }); }

/* التصنيف: move = نقلات، notify = تنبيهات */
const DEFS = {
  move:    { cat: 'moves',  make: () => build('move') },
  capture: { cat: 'moves',  make: () => build('capture') },
  castle:  { cat: 'moves',  make: () => build('castle') },
  promote: { cat: 'notify', make: () => build('promote') },
  check:   { cat: 'notify', make: () => build('check') },
  mate:    { cat: 'notify', make: () => build('mate') },
  start:   { cat: 'notify', make: () => build('start') },
  end:     { cat: 'notify', make: () => build('end') },
  win:     { cat: 'notify', make: () => build('win') },
  lose:    { cat: 'notify', make: () => build('lose') },
  illegal: { cat: 'moves',  make: () => build('illegal') },
  error:   { cat: 'notify', make: () => build('error') },
  success: { cat: 'notify', make: () => build('success') },
  streak:  { cat: 'notify', make: () => build('streak') },
  finish:  { cat: 'notify', make: () => build('finish') },
  click:   { cat: 'moves',  make: () => build('click') },
  tick:    { cat: 'moves',  make: () => build('tick') },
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
