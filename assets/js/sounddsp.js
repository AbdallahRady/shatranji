/* توليد أصوات الموقع رقميًا (مفيش أي ملف صوتي خارجي).
   الضربة الخشبية = نبضة ضوضاء قصيرة جدًا مفتوحة الفلاتر (من غير رنين معدني)
   + جسم منخفض خفيف بيخمد بسرعة. كل الأصوات بتتطبع بمستوى هادي من غير قص. */
export const SR = 44100;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return (s / 4294967296) * 2 - 1; };
}

/* مرشح تمرير منخفض من الدرجة الأولى: بيشيل الحِدّة من غير رنين */
function lowpass(x, fc) {
  const a = Math.exp((-2 * Math.PI * fc) / SR);
  const out = new Float32Array(x.length);
  let y = 0;
  for (let i = 0; i < x.length; i++) { y = (1 - a) * x[i] + a * y; out[i] = y; }
  return out;
}

/* بيشيل الاهتزاز المنخفض جدًا (DC) */
function highpass(x, fc) {
  const a = Math.exp((-2 * Math.PI * fc) / SR);
  const out = new Float32Array(x.length);
  let px = 0, py = 0;
  for (let i = 0; i < x.length; i++) {
    const y = a * (py + x[i] - px);
    px = x[i]; py = y; out[i] = y;
  }
  return out;
}

function shape(a, peak) {
  let m = 0;
  for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i]));
  const k = m ? peak / m : 1;
  const out = new Float32Array(a.length);
  const inFade = Math.max(1, Math.floor(SR * 0.0008));
  const outFade = Math.max(1, Math.floor(SR * 0.006));
  for (let i = 0; i < a.length; i++) {
    const head = Math.min(1, i / inFade);
    const tail = Math.min(1, (a.length - i) / outFade);
    out[i] = a[i] * k * head * tail;
  }
  return out;
}

/* الضربة الخشبية الأساسية */
function wood({ dur = 0.045, body = 185, tone = 0.3, bright = 2600, noiseDecay = 380, bodyDecay = 70, seed = 1, peak = 0.26 }) {
  const n = Math.floor(SR * dur);
  const r = rng(seed);
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i++) raw[i] = r() * Math.exp((-i / SR) * noiseDecay);
  const nz = highpass(lowpass(raw, bright), 90);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = nz[i] + Math.sin(2 * Math.PI * body * t) * Math.exp(-t * bodyDecay) * tone
      + Math.sin(2 * Math.PI * body * 2 * t) * Math.exp(-t * bodyDecay * 1.6) * tone * 0.12;
  }
  return shape(out, peak);
}

function mix(parts) {
  const n = Math.max(...parts.map(([a, off]) => a.length + Math.floor(SR * off)));
  const out = new Float32Array(n);
  parts.forEach(([a, off]) => { const s = Math.floor(SR * off); for (let i = 0; i < a.length; i++) out[i + s] += a[i]; });
  return out;
}

/* نغمة ناعمة للتنبيهات (جيب بس، بتبدأ وتخلص بنعومة) */
function tone(freqs, dur, peak, step = 0) {
  const total = dur + step * (freqs.length - 1);
  const n = Math.floor(SR * total);
  const out = new Float32Array(n);
  freqs.forEach((f, k) => {
    const start = Math.floor(SR * step * k);
    for (let i = 0; i + start < n; i++) {
      const t = i / SR;
      const env = Math.min(1, t / 0.008) * Math.exp((-t * 4.5) / dur);
      out[i + start] += Math.sin(2 * Math.PI * f * t) * env;
    }
  });
  return shape(out, peak);
}

export function build(name) {
  switch (name) {
    case 'move': return wood({ dur: 0.042, body: 190, tone: 0.28, bright: 2500, noiseDecay: 400, bodyDecay: 75, seed: 11, peak: 0.34 });
    case 'capture': return wood({ dur: 0.062, body: 150, tone: 0.42, bright: 1600, noiseDecay: 320, bodyDecay: 48, seed: 23, peak: 0.42 });
    case 'castle': return shape(mix([[wood({ dur: 0.042, body: 190, tone: 0.28, bright: 2500, noiseDecay: 400, bodyDecay: 75, seed: 31, peak: 0.26 }), 0], [wood({ dur: 0.042, body: 175, tone: 0.28, bright: 2200, noiseDecay: 400, bodyDecay: 75, seed: 37, peak: 0.34 }), 0.075]]), 0.36);
    case 'promote': return shape(mix([[wood({ dur: 0.05, body: 200, tone: 0.3, bright: 2400, noiseDecay: 380, bodyDecay: 70, seed: 41, peak: 0.26 }), 0], [tone([784], 0.16, 0.18), 0.05]]), 0.34);
    case 'check': return shape(mix([[wood({ dur: 0.048, body: 210, tone: 0.26, bright: 2600, noiseDecay: 380, bodyDecay: 70, seed: 51, peak: 0.26 }), 0], [tone([988], 0.13, 0.16), 0.045]]), 0.34);
    case 'mate': return shape(mix([[wood({ dur: 0.07, body: 145, tone: 0.45, bright: 1500, noiseDecay: 300, bodyDecay: 45, seed: 61, peak: 0.4 }), 0], [wood({ dur: 0.07, body: 120, tone: 0.45, bright: 1300, noiseDecay: 300, bodyDecay: 40, seed: 67, peak: 0.38 }), 0.11]]), 0.42);
    case 'start': return shape(mix([[wood({ dur: 0.042, body: 185, tone: 0.28, bright: 2400, noiseDecay: 400, bodyDecay: 75, seed: 71, peak: 0.24 }), 0], [wood({ dur: 0.042, body: 205, tone: 0.28, bright: 2600, noiseDecay: 400, bodyDecay: 75, seed: 73, peak: 0.24 }), 0.09]]), 0.26);
    case 'end': return tone([392, 330], 0.34, 0.2, 0.12);
    case 'win': return tone([523, 659, 784], 0.32, 0.22, 0.09);
    case 'lose': return tone([392, 311], 0.34, 0.2, 0.12);
    case 'illegal': return wood({ dur: 0.03, body: 120, tone: 0.4, bright: 900, noiseDecay: 500, bodyDecay: 90, seed: 81, peak: 0.12 });
    case 'error': return tone([330, 262], 0.24, 0.18, 0.09);
    case 'success': return tone([784, 1047], 0.22, 0.18, 0.08);
    case 'streak': return tone([659, 784, 988], 0.24, 0.18, 0.07);
    case 'finish': return tone([523, 659, 784], 0.4, 0.2, 0.05);
    case 'click': return wood({ dur: 0.026, body: 480, tone: 0.2, bright: 3200, noiseDecay: 520, bodyDecay: 120, seed: 91, peak: 0.14 });
    case 'tick': return wood({ dur: 0.02, body: 760, tone: 0.15, bright: 3800, noiseDecay: 600, bodyDecay: 150, seed: 93, peak: 0.1 });
    default: return null;
  }
}

export const NAMES = ['move', 'capture', 'castle', 'promote', 'check', 'mate', 'start', 'end', 'win', 'lose', 'illegal', 'error', 'success', 'streak', 'finish', 'click', 'tick'];
