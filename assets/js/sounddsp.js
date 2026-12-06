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

/* الضربة الخشبية: نقر قصير + جسم الخشب (نغمتين مخمدتين) — زي قطعة بتتحط على الرقعة */
function wood({ dur = 0.055, body = 200, body2 = 430, tone = 0.68, bright = 2300, noiseDecay = 300, bodyDecay = 42, seed = 1, peak = 0.3 }) {
  const n = Math.floor(SR * dur);
  const r = rng(seed);
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i++) raw[i] = r() * Math.exp((-i / SR) * noiseDecay);
  const nz = highpass(lowpass(raw, bright), 110);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const knock = Math.sin(2 * Math.PI * body * t) * Math.exp(-t * bodyDecay);
    const ring = Math.sin(2 * Math.PI * body2 * t) * Math.exp(-t * bodyDecay * 2.2) * 0.42;
    out[i] = nz[i] * 0.85 + (knock + ring) * tone;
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
    case 'move': return wood({ dur: 0.055, body: 200, body2: 440, tone: 0.5, bright: 2300, noiseDecay: 300, bodyDecay: 46, seed: 11, peak: 0.34 });
    case 'capture': return wood({ dur: 0.095, body: 130, body2: 300, tone: 0.62, bright: 1500, noiseDecay: 230, bodyDecay: 30, seed: 23, peak: 0.44 });
    case 'castle': return shape(mix([[wood({ dur: 0.055, body: 200, body2: 440, tone: 0.5, bright: 2300, noiseDecay: 300, bodyDecay: 46, seed: 31, peak: 0.32 }), 0], [wood({ dur: 0.055, body: 180, body2: 400, tone: 0.5, bright: 2100, noiseDecay: 300, bodyDecay: 46, seed: 37, peak: 0.32 }), 0.1]]), 0.36);
    case 'promote': return shape(mix([[wood({ dur: 0.06, body: 210, body2: 450, tone: 0.45, bright: 2200, noiseDecay: 290, bodyDecay: 44, seed: 41, peak: 0.3 }), 0], [tone([784], 0.16, 0.18), 0.06]]), 0.34);
    case 'check': return shape(mix([[wood({ dur: 0.06, body: 240, body2: 520, tone: 0.45, bright: 2400, noiseDecay: 290, bodyDecay: 46, seed: 51, peak: 0.3 }), 0], [tone([1046, 1397], 0.16, 0.2, 0.07), 0.05]]), 0.34);
    case 'mate': return shape(mix([[wood({ dur: 0.09, body: 130, body2: 280, tone: 0.6, bright: 1300, noiseDecay: 240, bodyDecay: 30, seed: 61, peak: 0.4 }), 0], [wood({ dur: 0.09, body: 105, body2: 240, tone: 0.6, bright: 1100, noiseDecay: 240, bodyDecay: 26, seed: 67, peak: 0.38 }), 0.12]]), 0.42);
    case 'start': return shape(mix([[wood({ dur: 0.055, body: 195, body2: 430, tone: 0.45, bright: 2200, noiseDecay: 300, bodyDecay: 46, seed: 71, peak: 0.26 }), 0], [wood({ dur: 0.055, body: 215, body2: 470, tone: 0.45, bright: 2300, noiseDecay: 300, bodyDecay: 46, seed: 73, peak: 0.26 }), 0.1]]), 0.3);
    case 'end': return tone([392, 330], 0.34, 0.2, 0.12);
    case 'win': return tone([523, 659, 784], 0.32, 0.22, 0.09);
    case 'lose': return tone([392, 311], 0.34, 0.2, 0.12);
    case 'illegal': return wood({ dur: 0.04, body: 110, body2: 200, tone: 0.55, bright: 900, noiseDecay: 320, bodyDecay: 55, seed: 81, peak: 0.14 });
    case 'error': return tone([330, 262], 0.24, 0.18, 0.09);
    case 'success': return tone([784, 1047], 0.22, 0.18, 0.08);
    case 'streak': return tone([659, 784, 988], 0.24, 0.18, 0.07);
    case 'finish': return tone([523, 659, 784], 0.4, 0.2, 0.05);
    case 'click': return wood({ dur: 0.03, body: 460, body2: 900, tone: 0.35, bright: 2600, noiseDecay: 380, bodyDecay: 90, seed: 91, peak: 0.16 });
    case 'tick': return wood({ dur: 0.024, body: 720, body2: 1200, tone: 0.3, bright: 3000, noiseDecay: 460, bodyDecay: 120, seed: 93, peak: 0.12 });
    default: return null;
  }
}

export const NAMES = ['move', 'capture', 'castle', 'promote', 'check', 'mate', 'start', 'end', 'win', 'lose', 'illegal', 'error', 'success', 'streak', 'finish', 'click', 'tick'];
