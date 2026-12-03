/* أصوات مولّدة بـ WebAudio — بدون أي ملفات صوتية خارجية */
let ctx = null;
let enabled = true;

function audio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  const ac = audio();
  if (!ac || !enabled) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sounds = {
  setEnabled(v) { enabled = v; },
  isEnabled() { return enabled; },
  move() { tone(300, 0.08, 'triangle', 0.1); tone(180, 0.06, 'sine', 0.06, 0.01); },
  capture() { tone(140, 0.14, 'square', 0.09); tone(90, 0.16, 'sine', 0.09, 0.02); },
  castle() { tone(240, 0.07, 'triangle', 0.1); tone(320, 0.08, 'triangle', 0.1, 0.07); },
  check() { tone(660, 0.1, 'sine', 0.11); tone(880, 0.12, 'sine', 0.1, 0.09); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'sine', 0.1, i * 0.11)); },
  lose() { [440, 370, 294].forEach((f, i) => tone(f, 0.26, 'sine', 0.09, i * 0.13)); },
  error() { tone(180, 0.12, 'sawtooth', 0.07); },
  click() { tone(420, 0.04, 'sine', 0.05); },
};
