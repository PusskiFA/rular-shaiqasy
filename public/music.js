// ═══ Өз музыкаларың: рет-ретімен ойнайды ═══
// role: 'admin' немесе 'overlay' — админде таңдалған жерде ғана ойнайды
window.setupMusic = function (sock, role, onBlocked) {
  const a = new Audio();
  let key = '', current = null;
  sock.on('music', (m) => {
    a.volume = m.volume / 100;
    if (!m.current || m.where !== role) { a.pause(); if (!m.current) { key = ''; a.removeAttribute('src'); } return; }
    const k = m.current + '#' + m.seq;
    if (k !== key) { key = k; current = m.current; a.src = '/music/' + encodeURIComponent(m.current); }
    if (m.playing) a.play().then(() => onBlocked?.(false)).catch((e) => { if (e.name === 'NotAllowedError') onBlocked?.(true); });
    else a.pause();
  });
  a.onended = () => sock.emit('music-ended', current);
  // бұзық файл болса — келесісіне өтеміз
  a.onerror = () => { const f = current; setTimeout(() => sock.emit('music-ended', f), 2000); };
  return { audio: a, retry: () => { if (a.src && a.paused) a.play().then(() => onBlocked?.(false)).catch(() => {}); } };
};
