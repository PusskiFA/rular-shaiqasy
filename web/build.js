// Vercel нұсқасы: статикалық сайт. server.js браузердің ішінде жұмыс істейді.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const cp = (from, to) => fs.cpSync(path.join(root, from), path.join(out, to), { recursive: true });
fs.rmSync(out, { recursive: true, force: true });
cp('public', '.');
cp('web/m', 'web/m');
cp('server.js', 'web/server.js');
cp('web/shim.js', 'socket.io/socket.io.js'); // беттер socket.io орнына осыны жүктейді
fs.writeFileSync(path.join(out, 'index.html'), '<!doctype html><meta http-equiv="refresh" content="0;url=/admin.html">');
console.log('dist дайын');
