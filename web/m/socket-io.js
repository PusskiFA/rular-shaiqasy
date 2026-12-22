export class Server {
  on(event, fn) { if (event === 'connection') window.__host.connection(fn); }
  emit(e, d) { window.__host.emit(null, e, d); }
  to(room) { return { emit: (e, d) => window.__host.emit(room, e, d) }; }
}
