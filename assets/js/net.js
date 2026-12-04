/* وصلة بين لاعبين: WebSocket مباشر على خدمة نقل عامة مجانية (MQTT فوق WebSocket).
   مفيش سيرفر بنشتريه ومفيش حساب — الرسايل بتمشي على موضوع (topic) فيه كود الغرفة. */

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];

const enc = new TextEncoder();
const dec = new TextDecoder();

function mstr(s) {
  const b = enc.encode(s);
  return [b.length >> 8, b.length & 255, ...b];
}

function vint(n) {
  const out = [];
  do {
    let d = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) d |= 128;
    out.push(d);
  } while (n > 0);
  return out;
}

function pkt(type, flags, body) {
  return new Uint8Array([(type << 4) | flags, ...vint(body.length), ...body]);
}

export class Link {
  constructor(opts = {}) {
    this.topic = opts.topic;
    this.clientId = opts.clientId;
    this.onMessage = opts.onMessage || (() => {});
    this.onState = opts.onState || (() => {});
    this.ws = null;
    this.buf = new Uint8Array(0);
    this.alive = true;
    this.opened = false;
    this.pingTimer = null;
    this.retryTimer = null;
    this.tries = 0;
  }

  start() {
    this.connectNext(0);
  }

  connectNext(i) {
    if (!this.alive) return;
    if (i >= BROKERS.length) {
      this.onState('offline');
      this.retryTimer = setTimeout(() => this.connectNext(0), 9000);
      return;
    }
    this.onState('connecting');
    let ws;
    try {
      ws = new WebSocket(BROKERS[i], 'mqtt');
    } catch (e) {
      this.connectNext(i + 1);
      return;
    }
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    let settled = false;
    const timer = setTimeout(() => {
      if (!this.alive || this.opened) return;
      if (!settled) {
        settled = true;
        try { ws.close(); } catch (e) { /* تجاهل */ }
        this.connectNext(i + 1);
      }
    }, 7000);

    ws.onopen = () => {
      if (!this.alive) return;
      this.send(pkt(1, 0, [...mstr('MQTT'), 4, 0x02, 0x00, 0x3c, ...mstr(this.clientId)]));
    };
    ws.onmessage = (ev) => {
      if (ev.data) this.feed(new Uint8Array(ev.data));
    };
    ws.onerror = () => { /* onclose هيتولى */ };
    ws.onclose = () => {
      clearTimeout(timer);
      if (!this.alive) return;
      clearInterval(this.pingTimer);
      const wasOpen = this.opened;
      this.opened = false;
      if (!settled && !wasOpen) {
        settled = true;
        this.connectNext(i + 1);
        return;
      }
      this.onState('reconnect');
      this.retryTimer = setTimeout(() => this.connectNext(0), 2500);
    };
  }

  feed(chunk) {
    const merged = new Uint8Array(this.buf.length + chunk.length);
    merged.set(this.buf);
    merged.set(chunk, this.buf.length);
    this.buf = merged;
    for (;;) {
      if (this.buf.length < 2) return;
      let mult = 1;
      let len = 0;
      let i = 1;
      let x;
      do {
        if (i >= this.buf.length) return;
        x = this.buf[i++];
        len += (x & 127) * mult;
        mult *= 128;
      } while (x & 128);
      if (this.buf.length < i + len) return;
      const type = this.buf[0] >> 4;
      const body = this.buf.slice(i, i + len);
      this.buf = this.buf.slice(i + len);
      this.handle(type, body);
    }
  }

  handle(type, body) {
    if (type === 2) {
      if (body[1] !== 0) return;
      this.opened = true;
      this.subscribe();
      this.onState('online');
      clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => this.send(pkt(12, 0, [])), 40000);
      return;
    }
    if (type === 3) {
      const tl = (body[0] << 8) | body[1];
      const topic = dec.decode(body.slice(2, 2 + tl));
      if (topic !== this.topic) return;
      const rest = body.slice(2 + tl);
      let msg = null;
      try { msg = JSON.parse(dec.decode(rest)); } catch (e) { return; }
      if (msg && typeof msg === 'object') this.onMessage(msg);
    }
  }

  subscribe() {
    const id = 1;
    this.send(pkt(8, 2, [id >> 8, id & 255, ...mstr(this.topic), 0]));
  }

  send(bytes) {
    if (!this.ws || this.ws.readyState !== 1) return false;
    try { this.ws.send(bytes); return true; } catch (e) { return false; }
  }

  publish(obj) {
    if (!this.opened) return false;
    return this.send(pkt(3, 0, [...mstr(this.topic), ...enc.encode(JSON.stringify(obj))]));
  }

  close() {
    this.alive = false;
    clearInterval(this.pingTimer);
    clearTimeout(this.retryTimer);
    try { if (this.ws) this.ws.close(); } catch (e) { /* تجاهل */ }
    this.ws = null;
  }
}
