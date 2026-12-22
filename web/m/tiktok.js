// TikTok LIVE — браузерден Euler Stream бұлтты WebSocket арқылы (JSON)
export const WebcastEvent = { GIFT: 'gift', CHAT: 'chat', LIKE: 'like', MEMBER: 'member', FOLLOW: 'follow', SHARE: 'share', ROOM_USER: 'roomUser', STREAM_END: 'streamEnd' };
export const ControlEvent = { DISCONNECTED: 'disconnected', ERROR: 'error' };
const TYPES = { WebcastGiftMessage: 'gift', WebcastChatMessage: 'chat', WebcastLikeMessage: 'like', WebcastMemberMessage: 'member', WebcastRoomUserSeqMessage: 'roomUser' };
const CLOSE = {
  4404: 'Бұл ник қазір эфирде емес (offline)',
  4401: 'API кілт қате. LIVE-қа қосылу үшін eulerstream.com кілтін тексеріңіз',
  4400: 'Ник не кілт қате. LIVE никін тексеріңіз',
  4429: 'Қосылу тым көп (LIVE лимиті), сәл күтіңіз',
};

export class TikTokLiveConnection {
  constructor(username, opts = {}) { this.username = username; this.apiKey = opts.apiKey; this.h = {}; this.ws = null; }
  on(e, f) { (this.h[e] = this.h[e] || []).push(f); }
  fire(e, d) { (this.h[e] || []).forEach((f) => { try { f(d); } catch (err) { console.error(err); } }); }
  removeAllListeners() { this.h = {}; }
  async disconnect() { this.ws?.close(1000); this.ws = null; }
  async fetchAvailableGifts() { return []; }
  connect() {
    if (!this.apiKey) return Promise.reject(new Error('TikTok LIVE-қа қосылу үшін Euler Stream API кілт керек (eulerstream.com — тегін)'));
    const q = new URLSearchParams({ uniqueId: this.username, apiKey: this.apiKey, 'features.schemaVersion': 'v3', 'features.bundleEvents': 'true' });
    const ws = new WebSocket('wss://ws.eulerstream.com?' + q);
    this.ws = ws;
    return new Promise((resolve, reject) => {
      let started = false;
      const timer = setTimeout(() => { ws.close(); reject(new Error('Жауап келмеді')); }, 20000);
      let chain = Promise.resolve();
      ws.onmessage = ({ data }) => {
        chain = chain.then(async () => {
          let pack;
          try { pack = JSON.parse(typeof data === 'string' ? data : await data.text()); }
          catch { this.fire('error', new Error('Euler Stream хабарламасы оқылмады')); return; }
          if (!started) { started = true; clearTimeout(timer); resolve({ roomId: pack.messages?.[0]?.data?.roomInfo?.id || '—' }); }
          for (const m of pack.messages || [pack]) this.route(m.type, m.data || {});
        });
      };
      ws.onclose = ({ code, reason }) => {
        clearTimeout(timer);
        if (!started) return reject(new Error(CLOSE[code] || `Қосылу жабылды (${code} ${reason})`));
        if (this.ws !== ws) return;
        if (code === 4005) this.fire('streamEnd', {}); else this.fire('disconnected', { code, reason });
      };
    });
  }
  route(type, d) {
    if (type === 'WebcastSocialMessage') {
      const key = String(d.common?.displayText?.key || d.displayType || '');
      if (key.includes('follow')) this.fire('follow', d); else if (key.includes('share')) this.fire('share', d);
    } else if (TYPES[type]) this.fire(TYPES[type], d);
  }
}
