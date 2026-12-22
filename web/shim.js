// ═══ Vercel (браузер) нұсқасы ═══
// Админ бет — «сервер»: server.js осы бетте жұмыс істейді.
// Эфир экраны сол браузердегі админге BroadcastChannel арқылы қосылады.
(function () {
  const isHost = /admin(\.html)?$/.test(location.pathname) || location.pathname === '/';
  const bc = new BroadcastChannel('rular');
  const clone = (x) => (x === undefined ? x : structuredClone(x));

  // ── Музыка файлдары: IndexedDB ──
  const db = new Promise((res, rej) => { const r = indexedDB.open('rular', 1); r.onupgradeneeded = () => r.result.createObjectStore('music'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const idb = async (mode, fn) => { const d = await db; return new Promise((res, rej) => { const t = d.transaction('music', mode); const q = fn(t.objectStore('music')); t.oncomplete = () => res(q.result); t.onerror = () => rej(t.error); }); };
  const urls = new Map();
  window.musicUrl = async (name) => {
    if (!urls.has(name)) { const blob = await idb('readonly', (s) => s.get(name)); if (!blob) return ''; urls.set(name, URL.createObjectURL(blob)); }
    return urls.get(name);
  };

  function emitter() {
    const h = {};
    return { on: (e, f) => (h[e] = h[e] || []).push(f), fire: (e, ...a) => (h[e] || []).forEach((f) => { try { f(...a); } catch (err) { console.error(err); } }) };
  }

  if (!isHost) {
    // ── Эфир экраны (клиент) ──
    const id = Math.random().toString(36).slice(2);
    const ev = emitter();
    const join = () => bc.postMessage({ to: 'host', id, type: 'join' });
    bc.onmessage = ({ data: m }) => {
      if (m.type === 'hostup') return join();
      if (m.to !== id) return;
      if (m.type === 'joined') ev.fire('connect'); else if (m.type === 'ev') ev.fire(m.event, m.data);
    };
    addEventListener('pagehide', () => bc.postMessage({ to: 'host', id, type: 'leave' }));
    window.io = () => { setTimeout(join, 0); return { on: ev.on, emit: (event, data) => bc.postMessage({ to: 'host', id, type: 'ev', event, data: clone(data) }) }; };
    return;
  }

  // ── Фондағы бетте таймерлер баяуламасын: Worker таймері ──
  try {
    const w = new Worker(URL.createObjectURL(new Blob([`const t={};onmessage=({data:m})=>{if(m.clear){clearTimeout(t[m.id]);clearInterval(t[m.id]);delete t[m.id];return}t[m.id]=(m.rep?setInterval:setTimeout)(()=>postMessage(m.id),m.ms)}`], { type: 'text/javascript' })));
    const cbs = new Map(); let n = 0;
    w.onmessage = ({ data: id }) => { const c = cbs.get(id); if (!c) return; if (!c.rep) cbs.delete(id); c.fn(...c.args); };
    const add = (rep) => (fn, ms = 0, ...args) => { const id = ++n; cbs.set(id, { fn, args, rep }); w.postMessage({ id, ms, rep }); return id; };
    const clear = (id) => { if (cbs.delete(id)) w.postMessage({ id, clear: true }); };
    window.setTimeout = add(false); window.setInterval = add(true); window.clearTimeout = window.clearInterval = clear;
  } catch { /* Worker жоқ болса — кәдімгі таймер */ }

  // ── Админ: сокет пен серверді осы бетте байланыстыру ──
  const server = emitter();           // server.js-тегі io
  const sockets = new Map();          // id → сервер жағындағы сокет
  function makeSocket(id, deliver) {
    const h = emitter(); const rooms = new Set();
    return { id, rooms, join: (r) => rooms.add(r), on: h.on, fire: h.fire, emit: (e, d) => deliver(e, clone(d)) };
  }
  function attach(id, deliver) { const s = makeSocket(id, deliver); sockets.set(id, s); server.fire('connection', s); return s; }
  const page = emitter(); const queue = []; let local = null;
  window.io = () => ({ on: page.on, emit: (event, data) => (local ? local.fire(event, clone(data)) : queue.push([event, data])) });

  const posts = {};
  window.__host = {
    posts,
    connection: (fn) => server.on('connection', fn),
    emit: (room, e, d) => { for (const s of sockets.values()) if (!room || s.rooms.has(room)) s.emit(e, d); },
    musicNames: [],
    musicPut: (name, bytes) => { urls.delete(name); idb('readwrite', (s) => s.put(new Blob([bytes]), name)); if (!window.__host.musicNames.includes(name)) window.__host.musicNames.push(name); },
    musicDel: (name) => { urls.delete(name); idb('readwrite', (s) => s.delete(name)); window.__host.musicNames = window.__host.musicNames.filter((x) => x !== name); },
    ready() {
      local = attach('admin', (e, d) => queueMicrotask(() => page.fire(e, d)));
      bc.onmessage = ({ data: m }) => {
        if (m.to !== 'host') return;
        if (m.type === 'join') { sockets.delete(m.id); attach(m.id, (event, data) => bc.postMessage({ to: m.id, type: 'ev', event, data })); bc.postMessage({ to: m.id, type: 'joined' }); }
        else if (m.type === 'leave') sockets.delete(m.id);
        else sockets.get(m.id)?.fire(m.event, m.data);
      };
      bc.postMessage({ type: 'hostup' });
      page.fire('connect');
      for (const [e, d] of queue.splice(0)) local.fire(e, clone(d));
    },
  };

  // Музыка жүктеу сұранысын server.js өңдегішіне бағыттау
  const realFetch = window.fetch.bind(window);
  window.fetch = async (url, opts) => {
    const u = new URL(url, location.href);
    if (u.pathname !== '/music/upload' || !posts[u.pathname]) return realFetch(url, opts);
    let status = 500;
    const body = new Uint8Array(await opts.body.arrayBuffer());
    posts[u.pathname]({ query: { name: u.searchParams.get('name') }, body }, { sendStatus: (s) => (status = s) });
    return { ok: status === 200, status };
  };

  // ── process / Buffer және импорт картасы ──
  const hooks = {};
  window.process = { env: { STATE_FILE: '/data/state.json' }, on: (e, f) => (hooks[e] = f), exit() {} };
  window.Buffer = { isBuffer: (x) => x instanceof Uint8Array };
  addEventListener('pagehide', () => hooks.SIGINT?.());
  const map = document.createElement('script'); map.type = 'importmap';
  map.textContent = JSON.stringify({ imports: { express: '/web/m/express.js', 'node:http': '/web/m/http.js', 'node:fs': '/web/m/fs.js', 'node:path': '/web/m/path.js', 'node:url': '/web/m/url.js', 'socket.io': '/web/m/socket-io.js', 'tiktok-live-connector': '/web/m/tiktok.js' } });
  document.head.appendChild(map);

  function note(text, bad) {
    const d = document.createElement('div');
    d.style.cssText = `margin:10px 14px;padding:12px 16px;border-radius:12px;font-weight:700;background:${bad ? '#6b1620' : '#3a2c08'};border:2px solid ${bad ? '#ff6b6b' : '#f2c14e'};color:#fff`;
    d.innerHTML = text; document.querySelector('header')?.after(d) ?? document.body.prepend(d);
  }
  addEventListener('DOMContentLoaded', () => {
    navigator.locks.request('rular-host', { ifAvailable: true }, async (lock) => {
      if (!lock) return note('⚠️ Админ панель басқа қойындыда ашық тұр. Біреуін ғана қалдырып, бетті жаңартыңыз.', true);
      note('🌐 <b>Интернет нұсқасы.</b> TikTok-қа қосылу үшін <a style="color:#ffd36b" href="https://www.eulerstream.com" target="_blank" rel="noopener">eulerstream.com</a> сайтынан тегін API кілт алып, «API кілт» жолына қойыңыз. Эфир экранын <a style="color:#ffd36b" href="/overlay.html" target="rular-overlay">осы браузерде ашып</a>, TikTok Live Studio-да «Window capture» арқылы алыңыз. Бұл админ бетті жаппаңыз.');
      try {
        window.__host.musicNames = await idb('readonly', (s) => s.getAllKeys());
        await import('/web/server.js');
        window.__host.ready();
        const det = document.getElementById('apiKey')?.closest('details');
        if (det) { det.open = true; det.querySelector('summary').textContent = 'Euler Stream API кілт (бұл нұсқада міндетті)'; }
      } catch (e) { console.error(e); note('⚠️ Іске қосылмады: ' + String(e.message).replace(/</g, '&lt;'), true); }
      await new Promise(() => {}); // құлыпты бет жабылғанша ұстаймыз
    });
  });
})();
