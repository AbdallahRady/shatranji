/* تشفير شات الغرفة: AES-GCM بمفتاح في اللينك نفسه (بعد #)، فالبروكر والسيرفر
   مابيشوفوش غير تشفير. اللي معاه اللينك كامل (بالمفتاح) هو اللي بيقدر يقرا. */
const B64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const UNB64 = (s) => {
  const t = String(s).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(t + '==='.slice((t.length + 3) % 4));
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
};

export function newKey() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return B64(b);
}

export async function importChatKey(b64) {
  try {
    if (!b64 || !window.crypto || !crypto.subtle) return null;
    return await crypto.subtle.importKey('raw', UNB64(b64), 'AES-GCM', false, ['encrypt', 'decrypt']);
  } catch (e) { return null; }
}

export async function encryptChat(key, text) {
  try {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(String(text)));
    return { i: B64(iv), c: B64(ct) };
  } catch (e) { return null; }
}

export async function decryptChat(key, env) {
  try {
    if (!env || !env.i || !env.c) return '';
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: UNB64(env.i) }, key, UNB64(env.c));
    return new TextDecoder().decode(pt);
  } catch (e) { return ''; }
}
