/* أصوات مولّدة بالكامل بـ WebAudio — مفيش أي ملف صوتي خارجي ولا نسخ من أي موقع.
   كل صوت بيتكوّن من نغمة + ضربة ضوضاء مفلترة، عشان يبان خشبي مش إلكتروني. */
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
  g.gain.linearRampToValueAtTime(gain, t0 + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/* ضربة ضوضاء قصيرة: بتدي إحساس الخشب لما قطعة بتتحرك على الرقعة */
function knock(dur = 0.05, gain = 0.09, freq = 900, when = 0, q = 1.2) {
  const ac = audio();
  if (!ac || !enabled) return;
  const t0 = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const decay = Math.pow(1 - i / len, 2.4);
    data[i] = (Math.random() * 2 - 1) * decay;
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = freq;
  bp.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(bp).connect(g).connect(ac.destination);
  src.start(t0);
}

/* وتر قصير: أكتر من نغمة مع بعض */
function chord(freqs, dur = 0.3, type = 'sine', gain = 0.07, when = 0) {
  freqs.forEach((f) => tone(f, dur, type, gain, when));
}

export const sounds = {
  setEnabled(v) { enabled = v; },
  isEnabled() { return enabled; },

  /* نقلات */
  move() { knock(0.045, 0.1, 1100); tone(210, 0.05, 'triangle', 0.05, 0.005); },
  capture() { knock(0.075, 0.14, 520); tone(120, 0.1, 'square', 0.06, 0.01); },
  castle() { knock(0.04, 0.1, 1000); knock(0.05, 0.1, 800, 0.11); },
  promote() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'triangle', 0.06, i * 0.055)); },

  /* كش وكش مات */
  check() { tone(880, 0.075, 'triangle', 0.09); tone(1180, 0.1, 'triangle', 0.07, 0.075); },
  mate() {
    knock(0.12, 0.16, 380);
    tone(196, 0.5, 'sawtooth', 0.07);
    [392, 330, 262].forEach((f, i) => tone(f, 0.22, 'sine', 0.08, 0.06 + i * 0.13));
  },

  /* نتيجة */
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'sine', 0.1, i * 0.11)); },
  lose() { [440, 370, 294].forEach((f, i) => tone(f, 0.26, 'sine', 0.09, i * 0.13)); },

  /* تدريب */
  success() { tone(784, 0.09, 'sine', 0.09); tone(1047, 0.12, 'sine', 0.08, 0.08); },
  streak() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.12, 'triangle', 0.07, i * 0.06)); },
  error() { tone(170, 0.11, 'sawtooth', 0.06); },
  click() { tone(420, 0.04, 'sine', 0.05); },
  tick() { tone(1400, 0.02, 'square', 0.025); },
  finish() { chord([523, 659, 784], 0.45, 'triangle', 0.06); tone(1047, 0.4, 'sine', 0.08, 0.1); },
};
