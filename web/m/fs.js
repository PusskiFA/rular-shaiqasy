// Файлдар орнына: настройкалар localStorage-та, музыка IndexedDB-да
const K = (p) => 'rular:' + p.split('/').slice(-2).join('/');
const inDir = (p, d) => p.includes('/' + d + '/');
export default {
  readFileSync(p) { const v = localStorage.getItem(K(p)); if (v === null) throw new Error('ENOENT'); return v; },
  writeFileSync(p, data) { if (inDir(p, 'music')) window.__host.musicPut(p.split('/').pop(), data); else localStorage.setItem(K(p), data); },
  renameSync(a, b) { const v = localStorage.getItem(K(a)); if (v !== null) { localStorage.setItem(K(b), v); localStorage.removeItem(K(a)); } },
  mkdirSync() {},
  readdirSync(p) { return p.endsWith('/music') ? [...window.__host.musicNames] : []; },
  unlinkSync(p) { window.__host.musicDel(p.split('/').pop()); },
};
