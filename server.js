// ═══════════════════════════════════════════════════════════
//  РУЛАР ШАЙҚАСЫ — TikTok Live battle server
//  Overlay:  http://localhost:3000/overlay.html
//  Admin:    http://localhost:3000/admin.html
// ═══════════════════════════════════════════════════════════
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const STATE_FILE = process.env.STATE_FILE || path.join(__dirname, 'data', 'state.json');

// ── Барлық қазақ рулары ────────────────────────────────────
// [id, атауы, жүз, таңба (public/tamga.js), түсі]
// Таңбалар: Википедия «Казахские рода» кестесіндегі атаулар бойынша; көрсетілмегендері — 'oyu' (админде өзгертуге болады)
const CLAN_LIST = [
  // Орта жүз
  ['argyn', 'Арғын', 'Орта жүз', 'koz', '#2f7dd1'],
  ['naiman', 'Найман', 'Орта жүз', 'shomish', '#e0a526'],
  ['qongyrat', 'Қоңырат', 'Орта жүз', 'bosaga', '#c8323c'],
  ['qypshaq', 'Қыпшақ', 'Орта жүз', 'qosalip', '#1fa37a'],
  ['kerei', 'Керей', 'Орта жүз', 'ashamai', '#7b4fd6'],
  ['uaq', 'Уақ', 'Орта жүз', 'ai', '#d1622f'],
  ['tarakty', 'Тарақты', 'Орта жүз', 'tarak', '#3b8ea5'],
  // Ұлы жүз
  ['uisin', 'Үйсін', 'Ұлы жүз', 'oyu', '#3aa335'],
  ['dulat', 'Дулат', 'Ұлы жүз', 'dongelek', '#13a3c4'],
  ['albant', 'Албан', 'Ұлы жүз', 'oyu', '#d4367f'],
  ['suan', 'Суан', 'Ұлы жүз', 'oyu', '#8e5bd1'],
  ['saryuisin', 'Сарыүйсін', 'Ұлы жүз', 'abak', '#c9a227'],
  ['shapyrashty', 'Шапырашты', 'Ұлы жүз', 'ai', '#e0663a'],
  ['ysty', 'Ысты', 'Ұлы жүз', 'koseu', '#2a9d8f'],
  ['oshaqty', 'Ошақты', 'Ұлы жүз', 'tumar', '#b5523b'],
  ['sirgeli', 'Сіргелі', 'Ұлы жүз', 'sirga', '#5a7bd8'],
  ['shanyshqyly', 'Шанышқылы', 'Ұлы жүз', 'oyu', '#a3a335'],
  ['qangly', 'Қаңлы', 'Ұлы жүз', 'shylbyr', '#4b6fae'],
  ['zhalair', 'Жалайыр', 'Ұлы жүз', 'tarak', '#8a6b2d'],
  // Кіші жүз — Әлімұлы
  ['alimuly', 'Әлімұлы', 'Кіші жүз', 'oyu', '#b7472a'],
  ['shekti', 'Шекті', 'Кіші жүз', 'oyu', '#c0392b'],
  ['shomekei', 'Шөмекей', 'Кіші жүз', 'oyu', '#16a085'],
  ['qarakesek', 'Қаракесек', 'Кіші жүз', 'oyu', '#6d4c9f'],
  ['tortqara', 'Төртқара', 'Кіші жүз', 'oyu', '#2c7a7b'],
  ['kete', 'Кете', 'Кіші жүз', 'oyu', '#b8860b'],
  ['qarasaqal', 'Қарасақал', 'Кіші жүз', 'oyu', '#7f8c8d'],
  // Кіші жүз — Байұлы
  ['baiuly', 'Байұлы', 'Кіші жүз', 'oyu', '#2a8f8f'],
  ['adai', 'Адай', 'Кіші жүз', 'sadak', '#d35400'],
  ['berish', 'Беріш', 'Кіші жүз', 'oyu', '#2e86c1'],
  ['esentemir', 'Есентемір', 'Кіші жүз', 'oyu', '#7d3c98'],
  ['zhappas', 'Жаппас', 'Кіші жүз', 'tuiemoiyn', '#a04000'],
  ['alasha', 'Алаша', 'Кіші жүз', 'oyu', '#1e8449'],
  ['baibaqty', 'Байбақты', 'Кіші жүз', 'oyu', '#b03a2e'],
  ['masqar', 'Масқар', 'Кіші жүз', 'oyu', '#5d6d7e'],
  ['tana', 'Тана', 'Кіші жүз', 'alip', '#af601a'],
  ['qyzylqurt', 'Қызылқұрт', 'Кіші жүз', 'oyu', '#cb4335'],
  ['sherkesh', 'Шеркеш', 'Кіші жүз', 'oyu', '#1f618d'],
  ['ysyq', 'Ысық', 'Кіші жүз', 'oyu', '#9a7d0a'],
  ['taz', 'Таз', 'Кіші жүз', 'oyu', '#6c3483'],
  // Кіші жүз — Жетіру
  ['zhetiru', 'Жетіру', 'Кіші жүз', 'oyu', '#9c8a1e'],
  ['tabyn', 'Табын', 'Кіші жүз', 'tarak', '#117a65'],
  ['tama', 'Тама', 'Кіші жүз', 'qosalip', '#a93226'],
  ['kerderi', 'Кердері', 'Кіші жүз', 'tostagan', '#2874a6'],
  ['zhagalbaily', 'Жағалбайлы', 'Кіші жүз', 'balta', '#7b7d29'],
  ['teleu', 'Телеу', 'Кіші жүз', 'shylbyr', '#ca6f1e'],
  ['kerait', 'Кереит', 'Кіші жүз', 'shylbyr', '#5b2c6f'],
  ['ramadan', 'Рамадан', 'Кіші жүз', 'shomish', '#148f77'],
  // Ақсүйек және басқалар
  ['tore', 'Төре', 'Ақсүйек', 'arqar', '#c9a227'],
  ['qozha', 'Қожа', 'Ақсүйек', 'alip', '#5d8f3e'],
  ['tolengit', 'Төлеңгіт', 'Жүзге кірмейтін', 'tarak', '#76448a'],
];
// Тым қысқа / жай сөзге ұқсайтын атаулар — тек жеке сөз болып жазылса ғана қосамыз (мыс. «уақыт», «кетеміз», «тамаша» ру емес)
const EXACT_ONLY = new Set(['уақ', 'уак', 'uaq', 'uak', 'кете', 'kete', 'таз', 'taz', 'тама', 'tama', 'тана', 'tana', 'ысық', 'ысык', 'ysyq', 'ysyk', 'суан', 'suan', 'төре', 'торе', 'tore', 'қожа', 'кожа', 'qozha', 'kozha']);

const RU = { 'ә': 'а', 'ғ': 'г', 'қ': 'к', 'ң': 'н', 'ө': 'о', 'ұ': 'у', 'ү': 'у', 'һ': 'х', 'і': 'и' };
const LAT = { 'а': 'a', 'ә': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'ғ': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'i', 'к': 'k', 'қ': 'q', 'л': 'l', 'м': 'm',
  'н': 'n', 'ң': 'ng', 'о': 'o', 'ө': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ұ': 'u', 'ү': 'u', 'ф': 'f', 'х': 'h', 'һ': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh',
  'щ': 'sh', 'ъ': '', 'ы': 'y', 'і': 'i', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya' };
function keywordsFor(name, extra = []) {
  const l = name.toLowerCase();
  const ru = l.replace(/[әғқңөұүһі]/g, c => RU[c]);
  const lat = [...l].map(c => LAT[c] ?? c).join('');
  const latRu = [...ru].map(c => LAT[c] ?? c).join('');
  return [...new Set([l, ru, lat, latRu, ...extra.map(x => x.toLowerCase())])].filter(Boolean);
}
const CLAN_CATALOG = {};
for (const [id, name, zhuz, tamga, color] of CLAN_LIST) CLAN_CATALOG[id] = { name, zhuz, tamga, color, keywords: keywordsFor(name) };
CLAN_CATALOG.qypshaq.keywords.push('kipchak', 'kypchak');
CLAN_CATALOG.alimuly.keywords.push('әлім', 'алим');
const BUILTIN_IDS = new Set(Object.keys(CLAN_CATALOG));

// Бұл сыйлықтар тізімде мүлде көрсетілмейді
const HIDDEN_GIFTS = new Set(['heart me']);
const GIFTS_FILE = path.join(path.dirname(STATE_FILE), 'gifts.json');

// ── Әдепкі баптаулар ───────────────────────────────────────
const DEFAULT_SETTINGS = {
  username: '',
  apiKey: '',
  activeClans: ['argyn', 'naiman', 'qongyrat', 'qypshaq'],
  title: 'РУЛАР ШАЙҚАСЫ',
  v: 2,
  clanGift: {},                // ру → оның сыйлығы. Матч алдында админнен өзің таңдайсың
  giftDecidesClan: true,       // рудың сыйлығын жіберсе — монета сол руға түседі (жіберушінің руына қарамай)
  autoAssign: false,           // руы да, сыйлығы да жоқ болса — ең әлсіз руға
  pointsPerDiamond: 1,
  likesPerPoint: 10,           // әр N лайк = руға 1 монета (0 = өшірулі)
  commentPoints: 1,            // руы бар адам коммент жазса +N монета (0 = өшірулі)
  commentCooldown: 3,          // бір адам коммент үшін N секундта бір рет қана монета алады
  likeGoalStep: 1000,
  roundSeconds: 300,
  finalBoostSeconds: 60,
  boostMultiplier: 2,
  allowSwitch: true,           // чатқа басқа ру жазса — сол руға ауысады
  sfxOn: true,                 // сыйлық дыбыстары (барабан, керней)
  sfxVolume: 70,
  customClans: {},             // админнен қосылған рулар
  tamgaOverride: {},           // ру → таңба (админде өзгертілген)
  music: { order: [], volume: 60, where: 'admin' },
};

// ── State ──────────────────────────────────────────────────
function freshRound() {
  return { scores: {}, donors: {}, clanLikes: {}, supporters: {}, likes: 0, likeGoal: 0, gifts: 0, comments: 0, startedAt: null, endsAt: null, running: false, winner: null };
}
let settings = { ...DEFAULT_SETTINGS };
let members = {};   // userId → { clan, nickname, uniqueId, avatar }
let round = freshRound();

function load() {
  try {
    const s = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    settings = { ...DEFAULT_SETTINGS, ...s.settings };
    for (const k of ['likePoints', 'voiceOn', 'voiceName', 'voiceMinCoins', 'voiceJoin', 'voiceVolume']) delete settings[k];
    members = s.members || {};
    round = { ...freshRound(), ...s.round, running: false };
    // ескі нұсқадан көшу
    if (s.settings && !(s.settings.v >= 2)) {
      Object.assign(settings, { v: 2, autoAssign: false, allowSwitch: true, commentCooldown: Math.min(3, settings.commentCooldown) });
    }
    delete settings.giftClanMap;
  } catch { /* first run */ }
  round.likeGoal = round.likeGoal || settings.likeGoalStep;
  rebuildCatalog();
}
function rebuildCatalog() {
  for (const id of Object.keys(CLAN_CATALOG)) if (!BUILTIN_IDS.has(id)) delete CLAN_CATALOG[id];
  for (const [id, c] of Object.entries(settings.customClans || {})) CLAN_CATALOG[id] = { zhuz: 'Өз руларым', tamga: 'oyu', ...c };
  for (const [id, c] of Object.entries(CLAN_CATALOG)) c.tamgaView = settings.tamgaOverride?.[id] || c.tamga;
  settings.activeClans = settings.activeClans.filter(id => CLAN_CATALOG[id]);
  cleanClanGifts();
  catalogVersion++;
}
let catalogVersion = 0;
// Әр сыйлық тек бір руда болады; жасырылған сыйлықтар алынады
function cleanClanGifts() {
  settings.clanGift = settings.clanGift || {};
  for (const [id, g] of Object.entries(settings.clanGift)) if (!g || HIDDEN_GIFTS.has(normGift(g))) delete settings.clanGift[id];
  const used = new Set();
  for (const id of settings.activeClans) {
    const k = normGift(settings.clanGift[id]);
    if (!k) continue;
    if (used.has(k)) delete settings.clanGift[id]; else used.add(k);
  }
}

// ── Сыйлық атаулары ──
// TikTok атауларды ағылшынша жібереді. Үлкен-кіші әріп, бос орын маңызды емес; қазақша/орысша атаулар да жарайды.
const GIFT_ALIASES = {
  'раушан': 'rose', 'роза': 'rose', 'розочка': 'rose', 'гүл': 'rose',
  'подмигивание': 'wink', 'көз қысу': 'wink', 'подмигнуть': 'wink',
  'саусақ жүрек': 'finger heart', 'сердечко пальцами': 'finger heart',
  'балмұздақ': 'ice cream cone', 'мороженое': 'ice cream cone', 'пончик': 'doughnut', 'арыстан': 'lion', 'лев': 'lion',
  'тикток': 'tiktok', 'корги': 'corgi', 'гг': 'gg',
};
function normGift(n) { const k = String(n || '').toLowerCase().replace(/\s+/g, ' ').trim(); return GIFT_ALIASES[k] || k; }
function clanForGift(name) {
  const k = normGift(name);
  if (!k) return null;
  for (const id of settings.activeClans) if (normGift(settings.clanGift[id]) === k) return id;
  return null;
}
// Белгілі сыйлықтар тізімі: танымалдары + эфирден келгендері
const POPULAR_GIFTS = [['Rose', 1], ['TikTok', 1], ['GG', 1], ['Wink', 1], ['Ice Cream Cone', 1], ['Finger Heart', 5], ['Rosa', 10], ['Perfume', 20], ['Doughnut', 30],
  ['Hand Hearts', 100], ['Confetti', 100], ['Paper Crane', 99], ['Corgi', 299], ['Money Gun', 500], ['Galaxy', 1000], ['Lion', 29999], ['Universe', 34999]];
const knownGifts = new Map(POPULAR_GIFTS.map(([n, c]) => [n, { name: n, coins: c, image: '' }]));
let giftsVersion = 0;
try { for (const g of JSON.parse(fs.readFileSync(GIFTS_FILE, 'utf8'))) if (g?.name && !HIDDEN_GIFTS.has(normGift(g.name))) knownGifts.set(g.name, g); } catch {}
let giftsTimer = null;
function saveGifts() {
  if (giftsTimer) return;
  giftsTimer = setTimeout(() => { giftsTimer = null; try { fs.mkdirSync(path.dirname(GIFTS_FILE), { recursive: true }); fs.writeFileSync(GIFTS_FILE, JSON.stringify([...knownGifts.values()])); } catch (e) { console.error('Сыйлық тізімі сақталмады:', e.message); } }, 3000);
}
function rememberGift(name, coins, image) {
  if (!name || name.startsWith('Gift#') || HIDDEN_GIFTS.has(normGift(name))) return;
  const g = knownGifts.get(name);
  if (!g || (image && !g.image) || g.coins !== coins) { knownGifts.set(name, { name, coins, image: image || g?.image || '' }); giftsVersion++; saveGifts(); sendMeta(); }
}
function ingestRoomGifts(data) {
  const seen = new Set(); let n = 0;
  (function walk(o, d) {
    if (!o || typeof o !== 'object' || d > 6 || seen.has(o)) return; seen.add(o);
    if (Array.isArray(o)) { o.forEach(x => walk(x, d + 1)); return; }
    const name = o.name, coins = o.diamond_count ?? o.diamondCount;
    if (typeof name === 'string' && typeof coins === 'number' && !HIDDEN_GIFTS.has(normGift(name))) {
      const img = o.image?.url_list?.[0] || o.image?.urlList?.[0] || o.icon?.url_list?.[0] || '';
      knownGifts.set(name, { name, coins, image: img }); n++;
    }
    for (const v of Object.values(o)) walk(v, d + 1);
  })(data, 0);
  if (n) { giftsVersion++; saveGifts(); log('sys', `🎁 Эфирдегі ${n} сыйлық тізімі алынды`); sendMeta(); broadcast(); }
}

// ── Сақтау: 5 секундта бір реттен жиі емес (OneDrive мен дискіні қинамау үшін) ──
let saveTimer = null, lastSave = 0;
function save() {
  if (saveTimer) return;
  const wait = Math.max(0, 5000 - (Date.now() - lastSave));
  saveTimer = setTimeout(saveNow, wait);
}
function saveNow() {
  clearTimeout(saveTimer); saveTimer = null; lastSave = Date.now();
  // руы бар адамдарды ғана сақтаймыз — файл үлкеймесін
  const keep = {};
  for (const [id, m] of Object.entries(members)) if (m.clan) keep[id] = { clan: m.clan, nickname: m.nickname, uniqueId: m.uniqueId, avatar: m.avatar };
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    const tmp = STATE_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ settings, members: keep, round }));
    fs.renameSync(tmp, STATE_FILE);
  } catch (e) { console.error('Сақтау қатесі:', e.message); }
}
load();

// ── HTTP + socket ──────────────────────────────────────────
const app = express();
app.use(express.static(path.join(__dirname, 'public'), { maxAge: 0 }));
app.get('/', (_, res) => res.redirect('/admin.html'));
const server = http.createServer(app);
const io = new Server(server, { perMessageDeflate: false, transports: ['websocket', 'polling'] });

function memberCounts() {
  const counts = {};
  for (const m of Object.values(members)) if (m.clan) counts[m.clan] = (counts[m.clan] || 0) + 1;
  return counts;
}
function clansView(counts = memberCounts()) {
  return settings.activeClans.map(id => {
    const c = CLAN_CATALOG[id];
    const donors = Object.entries(round.donors[id] || {})
      .sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([uid, pts]) => { const m = members[uid] || {}; return { nickname: m.nickname || m.uniqueId || '?', avatar: m.avatar || '', pts }; });
    const giftName = settings.clanGift[id] || '';
    const g = giftName && (knownGifts.get(giftName) || [...knownGifts.values()].find(x => normGift(x.name) === normGift(giftName)));
    return { id, name: c.name, zhuz: c.zhuz, color: c.color, tamga: c.tamgaView || c.tamga,
      score: round.scores[id] || 0, likes: round.clanLikes?.[id] || 0, donors, memberCount: counts[id] || 0,
      gift: giftName ? { name: g?.name || giftName, coins: g?.coins ?? null, image: g?.image || '' } : null };
  });
}
function publicState() {
  return {
    title: settings.title,
    clans: clansView(),
    likes: round.likes, likeGoal: round.likeGoal, likeGoalStep: settings.likeGoalStep,
    gifts: round.gifts, comments: round.comments || 0, top: topSupporters(5),
    rules: { likesPerPoint: settings.likesPerPoint, commentPoints: settings.commentPoints, pointsPerDiamond: settings.pointsPerDiamond },
    running: round.running, endsAt: round.endsAt, roundSeconds: settings.roundSeconds,
    finalBoostSeconds: settings.finalBoostSeconds, boostMultiplier: settings.boostMultiplier,
    winner: round.winner,
    serverNow: Date.now(),
    connection: connState,
    sound: { sfxOn: settings.sfxOn, sfxVolume: settings.sfxVolume },
  };
}
function sup(u) {
  return (round.supporters[u.userId] = round.supporters[u.userId] || { coins: 0, likes: 0 });
}
function topSupporters(n) {
  return Object.entries(round.supporters || {})
    .filter(([, v]) => v.coins > 0 || v.likes > 0)
    .sort((a, b) => b[1].coins - a[1].coins || b[1].likes - a[1].likes).slice(0, n)
    .map(([uid, v]) => { const m = members[uid] || {}; const c = m.clan && CLAN_CATALOG[m.clan];
      return { nickname: m.nickname || m.uniqueId || '?', avatar: m.avatar || '', coins: v.coins, likes: v.likes, clan: c ? c.name : null, color: c ? c.color : '#4b6fae' }; });
}
function adminState() {
  return { ...publicState(), settings, memberTotal: Object.keys(members).length, catalogVersion, giftsVersion };
}
// Сирек өзгеретін үлкен деректер — тек өзгергенде жіберіледі
function metaPayload() {
  return { catalog: CLAN_CATALOG, builtin: [...BUILTIN_IDS], giftList: [...knownGifts.values()], catalogVersion, giftsVersion };
}
let metaTimer = null;
function sendMeta() { if (metaTimer) return; metaTimer = setTimeout(() => { metaTimer = null; io.to('admin').emit('meta', metaPayload()); }, 300); }

// Overlay: 100 мс сайын, админ: 400 мс сайын (ноутбукты қинамау үшін)
let ovTimer = null, adTimer = null;
function broadcast() {
  if (!ovTimer) ovTimer = setTimeout(() => { ovTimer = null; io.to('overlay').emit('state', publicState()); }, 100);
  if (!adTimer) adTimer = setTimeout(() => { adTimer = null; io.to('admin').emit('admin-state', adminState()); }, 400);
}
function fx(type, payload) {
  const snd = customSound(type, payload);
  io.emit('fx', { type, ...payload, ...(snd ? { sound: snd } : {}), t: Date.now() });
}

// Өз дыбыстарың: public/sounds/rose.mp3, follow.mp3, winner.mp3 ...
const SOUNDS_DIR = path.join(__dirname, 'public', 'sounds');
let soundFiles = new Map();
function scanSounds() {
  try { soundFiles = new Map(fs.readdirSync(SOUNDS_DIR).filter(f => /\.(mp3|wav|ogg)$/i.test(f)).map(f => [f.replace(/\.[^.]+$/, '').toLowerCase(), f])); } catch { soundFiles = new Map(); }
}
scanSounds(); setInterval(scanSounds, 30000).unref?.();
function customSound(type, p) {
  if (!settings.sfxOn || !soundFiles.size) return null;
  const key = type === 'gift' ? normGift(p.gift?.name).replace(/\s+/g, '-') : type;
  const f = soundFiles.get(key) || (type === 'gift' ? soundFiles.get('gift') : null);
  return f ? '/sounds/' + encodeURIComponent(f) : null;
}

const logBuf = [];
function log(kind, text) {
  const e = { kind, text, t: Date.now() };
  logBuf.push(e); if (logBuf.length > 200) logBuf.shift();
  if (kind !== 'gift' && kind !== 'join') console.log(`[${new Date(e.t).toLocaleTimeString('ru-RU')}] ${text}`);
  io.to('admin').emit('log', e);
}
// Терминалға минутына бір рет қысқа есеп (әр оқиғаны жазу Windows-та серверді баяулатады)
const stats = { gift: 0, like: 0, chat: 0, follow: 0 };
setInterval(() => {
  if (stats.gift + stats.like + stats.chat + stats.follow === 0) return;
  console.log(`[${new Date().toLocaleTimeString('ru-RU')}] Соңғы минутта: 🎁 ${stats.gift} · ❤️ ${stats.like} · 💬 ${stats.chat} · ➕ ${stats.follow}`);
  stats.gift = stats.like = stats.chat = stats.follow = 0;
}, 60000).unref?.();

// ── Game logic ─────────────────────────────────────────────
function leaderId() {
  let best = null, bestScore = 0;
  for (const id of settings.activeClans) { const s = round.scores[id] || 0; if (s > bestScore) { best = id; bestScore = s; } }
  return best;
}
function inBoost() {
  return round.running && round.endsAt && (round.endsAt - Date.now()) <= settings.finalBoostSeconds * 1000;
}
// Сөз соңындағы жалғаулар: «наймандармыз», «арғынмын», «қыпшақпыз» т.б.
const SUFFIX = '(?:лар|лер|дар|дер|тар|тер|мын|мін|пын|пін|бын|бін|мыз|міз|пыз|піз|быз|біз|ның|нің|дың|дің|тың|тің|ға|ге|қа|ке|ым|ім|ың|ің|сың|сің|ы|і|тан|тен|дан|ден|нан|нен|man|myn|pyn|lar|dar|tar|mun)';
const SUFFIX_RE = new RegExp(`^${SUFFIX}?${SUFFIX}?$`);
function findClanInText(text) {
  const words = String(text || '').toLowerCase().split(/[^a-zа-яёәғқңөұүһі]+/).filter(Boolean);
  if (!words.length) return null;
  for (const id of settings.activeClans) {
    const c = CLAN_CATALOG[id];
    for (const k of c.keywords) {
      for (const w of words) {
        if (w === k) return id;
        if (!EXACT_ONLY.has(k) && w.startsWith(k) && SUFFIX_RE.test(w.slice(k.length))) return id;
      }
    }
  }
  return null;
}
function weakestClan() {
  const counts = memberCounts();
  return [...settings.activeClans].sort((a, b) => (round.scores[a] || 0) - (round.scores[b] || 0) || (counts[a] || 0) - (counts[b] || 0))[0];
}
function upsertMember(u) {
  const m = members[u.userId] || { clan: null };
  m.nickname = u.nickname || m.nickname; m.uniqueId = u.uniqueId || m.uniqueId; m.avatar = u.avatar || m.avatar;
  members[u.userId] = m;
  return m;
}
const clanInfo = (id) => id && CLAN_CATALOG[id] ? { id, name: CLAN_CATALOG[id].name, color: CLAN_CATALOG[id].color, tamga: CLAN_CATALOG[id].tamgaView } : null;
const activeClanOf = (uid) => { const c = members[uid]?.clan; return c && settings.activeClans.includes(c) ? c : null; };
function joinClan(u, clanId, reason) {
  const m = upsertMember(u);
  if (m.clan === clanId) return false;
  if (m.clan && !settings.allowSwitch && settings.activeClans.includes(m.clan)) return false;
  m.clan = clanId;
  log('join', `${u.nickname} → ${CLAN_CATALOG[clanId].name} (${reason})`);
  fx('join', { user: u, clan: clanInfo(clanId) });
  save(); broadcast();
  return true;
}
function addPoints(clanId, pts, user) {
  if (!CLAN_CATALOG[clanId]) return;
  const before = leaderId();
  round.scores[clanId] = Math.max(0, (round.scores[clanId] || 0) + pts);
  if (user && pts > 0) {
    round.donors[clanId] = round.donors[clanId] || {};
    round.donors[clanId][user.userId] = (round.donors[clanId][user.userId] || 0) + pts;
  }
  const after = leaderId();
  if (after && before && after !== before) {
    fx('overtake', { clan: clanInfo(after), prev: CLAN_CATALOG[before]?.name });
    log('hook', `${CLAN_CATALOG[after].name} алға шықты!`);
  }
  save(); broadcast();
}

// gift: { name, diamonds, count, image, total?, streakKey?, streakEnd? }
function handleGift(u, gift) {
  stats.gift++;
  upsertMember(u);
  const giftClan = clanForGift(gift.name);
  let clan = activeClanOf(u.userId);
  if (!clan) {
    if (giftClan) { joinClan(u, giftClan, `сыйлық: ${gift.name}`); clan = giftClan; }
    else if (settings.autoAssign) { const w = weakestClan(); if (w) { joinClan(u, w, 'авто'); clan = w; } }
  }
  // Рудың өз сыйлығы жіберілсе — монета сол руға (мыс. Rose = Арғын)
  const target = (settings.giftDecidesClan && giftClan) ? giftClan : clan;
  round.gifts += gift.count;
  rememberGift(gift.name, gift.diamonds, /^https?:/.test(gift.image) ? gift.image : '');
  const coins = gift.diamonds * gift.count;
  const sp = sup(u); sp.coins += coins;
  if (!target) { log('gift', `${u.nickname}: ${gift.name} ×${gift.count} (руы жоқ)`); save(); broadcast(); return; }
  const mult = inBoost() ? settings.boostMultiplier : 1;
  const pts = Math.max(1, Math.round(coins * settings.pointsPerDiamond * mult));
  fx('gift', { user: u, gift, pts, coins, userCoins: sp.coins, boosted: mult > 1, clan: clanInfo(target) });
  if (!gift.streakKey || gift.streakEnd || gift.total === gift.count)
    log('gift', `${u.nickname} → ${CLAN_CATALOG[target].name}: ${gift.name} ×${gift.total || gift.count} (+${pts}${mult > 1 ? ' ×' + mult : ''})`);
  addPoints(target, pts, u);
}

// TikTok комбо сыйлықтары: әр қадамда айырманы бірден санаймыз — экран кешікпейді
const streaks = new Map();
setInterval(() => { const now = Date.now(); for (const [k, v] of streaks) if (now - v.t > 120000) streaks.delete(k); }, 30000).unref?.();
function processGiftEvent(u, info, ev) {
  if (ev.giftType !== 1) { handleGift(u, { ...info, count: ev.repeatCount || 1 }); return; }
  const key = `${u.userId}:${ev.giftId}:${ev.groupId || ''}`;
  const prev = streaks.get(key)?.count || 0;
  const total = ev.repeatCount || 1;
  const delta = total - prev;
  if (ev.repeatEnd) streaks.delete(key); else streaks.set(key, { count: total, t: Date.now() });
  if (delta <= 0) return;
  handleGift(u, { ...info, count: delta, total, streakKey: key, streakEnd: !!ev.repeatEnd });
}

// Лайк: TikTok-тың нақты жалпы санын (totalLikeCount) қолданамыз — «по факту»
const likeRes = {};
let likeBase = null;   // раунд басындағы эфир лайктары
function handleLikes(u, count, totalLikeCount) {
  stats.like += count;
  // totalLikeCount — эфирдегі жалпы лайк. TikTok кей оқиғаны жібермесе де, санақ осы арқылы дұрыс қалады
  if (totalLikeCount > 0) {
    if (likeBase === null) likeBase = totalLikeCount - round.likes - count;
    round.likes = Math.max(round.likes, totalLikeCount - likeBase);
  } else round.likes += count;
  const clan = u ? activeClanOf(u.userId) : null;
  const sl = u ? sup(u) : null; if (sl) sl.likes += count;
  let pts = 0;
  if (clan) {
    round.clanLikes[clan] = (round.clanLikes[clan] || 0) + count;
    if (settings.likesPerPoint > 0) {
      likeRes[u.userId] = (likeRes[u.userId] || 0) + count;
      pts = Math.floor(likeRes[u.userId] / settings.likesPerPoint);
      likeRes[u.userId] -= pts * settings.likesPerPoint;
    }
  }
  let guard = 0;
  while (round.likes >= round.likeGoal && guard++ < 20) {
    fx('likegoal', { goal: round.likeGoal });
    log('hook', `🎉 ${round.likeGoal} лайк мақсаты орындалды!`);
    round.likeGoal += settings.likeGoalStep;
  }
  if (round.likes >= round.likeGoal) round.likeGoal = (Math.floor(round.likes / settings.likeGoalStep) + 1) * settings.likeGoalStep;
  queueLikeFx(u, count, sl?.likes || count, clan, pts);
  if (pts > 0) addPoints(clan, pts, u); else { save(); broadcast(); }
}

// Лайк эффекттерін топтап жібереміз (секундына ондаған оқиға экранды қатырмасын)
const likeFx = new Map();
function queueLikeFx(u, count, total, clan, pts) {
  const k = u?.userId || 'anon';
  const e = likeFx.get(k) || { user: u, count: 0, pts: 0 };
  e.count += count; e.pts += pts; e.total = total; e.clan = clanInfo(clan);
  likeFx.set(k, e);
}
setInterval(() => { if (!likeFx.size) return; for (const e of likeFx.values()) fx('like', e); likeFx.clear(); }, 300).unref?.();

const lastComment = new Map();
setInterval(() => { const now = Date.now(); for (const [k, t] of lastComment) if (now - t > 60000 && now - t > settings.commentCooldown * 1000) lastComment.delete(k); }, 60000).unref?.();
function handleChat(u, text) {
  text = String(text || '');
  stats.chat++;
  round.comments = (round.comments || 0) + 1;
  upsertMember(u);
  const found = findClanInText(text);
  if (found) joinClan(u, found, 'чат');
  // Ру атын жазса — ұпай дәл сол руға
  const clan = found || activeClanOf(u.userId);
  let pts = 0;
  // Кідіріс әр адамға, әр руға бөлек
  const ck = u.userId + ':' + clan;
  if (clan && settings.commentPoints > 0 && Date.now() - (lastComment.get(ck) || 0) >= settings.commentCooldown * 1000) {
    lastComment.set(ck, Date.now());
    pts = settings.commentPoints;
  }
  const payload = { user: u, text: text.slice(0, 90), clan: clanInfo(clan), pts };
  fx('chat', payload);
  if (pts > 0) addPoints(clan, pts, u); else broadcast();
}

// ── Round timer ────────────────────────────────────────────
let tick = null, boostAnnounced = false;
function startRound(seconds) {
  round.running = true; round.winner = null;
  round.startedAt = Date.now();
  round.endsAt = Date.now() + (Number(seconds) || settings.roundSeconds) * 1000;
  boostAnnounced = false;
  fx('start', {});
  log('hook', '⚔️ Шайқас басталды!');
  clearInterval(tick);
  tick = setInterval(() => {
    const left = round.endsAt - Date.now();
    if (!boostAnnounced && settings.finalBoostSeconds > 0 && left <= settings.finalBoostSeconds * 1000) {
      boostAnnounced = true;
      fx('boost', { mult: settings.boostMultiplier, seconds: settings.finalBoostSeconds });
      log('hook', `🔥 Соңғы ${settings.finalBoostSeconds} сек — монета ×${settings.boostMultiplier}!`);
    }
    if (left <= 0) endRound();
  }, 500);
  save(); broadcast();
}
function endRound() {
  clearInterval(tick);
  round.running = false;
  const top = clansView().sort((a, b) => b.score - a.score)[0];
  round.winner = top && top.score > 0 ? { id: top.id, name: top.name, color: top.color, tamga: top.tamga, score: top.score, donors: top.donors } : null;
  fx('winner', { winner: round.winner });
  log('hook', round.winner ? `🏆 Жеңімпаз: ${round.winner.name}` : 'Раунд аяқталды');
  saveNow(); broadcast();
}

// ── TikTok connection (+ автоматты қайта қосылу) ───────────
let tiktok = null, wantConnected = false, retryTimer = null, retryN = 0;
let connState = { status: 'disconnected', username: '', roomId: null, viewers: 0, error: null };
const setConn = (patch) => { connState = { ...connState, ...patch }; broadcast(); };

function normUser(raw) {
  const u = raw || {};
  const id = u.userId || u.id || u.uniqueId || u.displayId;
  return {
    userId: String(id || 'anon'),
    uniqueId: u.uniqueId || u.displayId || '',
    nickname: u.nickname || u.uniqueId || u.displayId || 'Қонақ',
    avatar: u.profilePicture?.url?.[0] || u.avatarThumb?.urlList?.[0] || u.avatarMedium?.urlList?.[0] || '',
  };
}
// TikTok хабарламаларының өрістері (tiktok-live-proto v3): gift, content, count, total
function onGift(d) {
  const det = d.gift || d.giftDetails || {};
  const ext = d.extendedGiftInfo || {};
  processGiftEvent(normUser(d.user), {
    name: det.name || ext.name || `Gift#${d.giftId}`,
    diamonds: det.diamondCount || ext.diamond_count || ext.diamondCount || 1,
    image: det.image?.urlList?.[0] || det.icon?.urlList?.[0] || ext.image?.url_list?.[0] || ext.icon?.url_list?.[0] || '',
  }, { giftType: det.type ?? ext.type, repeatCount: Number(d.repeatCount) || 1, repeatEnd: !!d.repeatEnd, giftId: d.giftId, groupId: d.groupId });
}
function onChat(d) { handleChat(normUser(d.user), d.content ?? d.comment); }
function onLike(d) { handleLikes(normUser(d.user), Number(d.count ?? d.likeCount) || 1, Number(d.total ?? d.totalLikeCount) || 0); }
let lastEnter = 0;

function scheduleReconnect(reason) {
  if (!wantConnected || retryTimer) return;
  retryN++;
  const delay = Math.min(30000, 2000 * retryN);
  setConn({ status: 'connecting', error: `${reason} — ${Math.round(delay / 1000)} сек кейін қайта қосыламын (${retryN})` });
  log('sys', `🔄 ${reason}. ${Math.round(delay / 1000)} сек кейін қайта қосыламын...`);
  retryTimer = setTimeout(() => { retryTimer = null; openConnection(connState.username).catch(() => {}); }, delay);
}
async function closeConn() {
  const c = tiktok; tiktok = null;
  if (c) { try { c.removeAllListeners(); await c.disconnect(); } catch {} }
}
async function openConnection(username) {
  await closeConn();
  const opts = { enableExtendedGiftInfo: true, processInitialData: false };
  if (settings.apiKey) opts.apiKey = settings.apiKey;
  const conn = new TikTokLiveConnection(username, opts);
  tiktok = conn;
  const mine = (fn) => (...a) => { if (tiktok === conn) fn(...a); };

  conn.on(WebcastEvent.GIFT, mine(onGift));
  conn.on(WebcastEvent.CHAT, mine(onChat));
  conn.on(WebcastEvent.LIKE, mine(onLike));
  conn.on(WebcastEvent.MEMBER, mine((d) => { if (Date.now() - lastEnter < 1500) return; lastEnter = Date.now(); fx('enter', { user: normUser(d.user) }); }));
  conn.on(WebcastEvent.FOLLOW, mine((d) => { stats.follow++; const u = normUser(d.user); fx('follow', { user: u }); log('hook', `${u.nickname} жазылды ❤️`); }));
  conn.on(WebcastEvent.SHARE, mine((d) => { const u = normUser(d.user); fx('share', { user: u }); log('hook', `${u.nickname} бөлісті 🔁`); }));
  // Көрермен саны: TikTok өрісі — total (бұрын қате өріс оқылатын, сондықтан 0 көрсететін)
  conn.on(WebcastEvent.ROOM_USER, mine((d) => { const v = Number(d.total ?? d.totalUser ?? d.viewerCount ?? 0); if (v !== connState.viewers) setConn({ viewers: v }); }));
  conn.on(WebcastEvent.STREAM_END, mine(() => { wantConnected = false; log('sys', '⏹ Эфир аяқталды'); setConn({ status: 'disconnected', roomId: null }); }));
  conn.on(ControlEvent.DISCONNECTED, mine(() => { setConn({ status: 'disconnected' }); scheduleReconnect('Байланыс үзілді'); }));
  let lastErr = 0;
  conn.on(ControlEvent.ERROR, mine((e) => { if (Date.now() - lastErr > 5000) { lastErr = Date.now(); log('err', String(e?.info || e?.message || e).slice(0, 200)); } }));

  try {
    const st = await conn.connect();
    if (tiktok !== conn) return;
    retryN = 0;
    setConn({ status: 'connected', roomId: st.roomId, error: null });
    log('sys', `✅ Қосылды! @${username}, roomId ${st.roomId}`);
    try { if (conn.availableGifts) ingestRoomGifts(conn.availableGifts); else conn.fetchAvailableGifts().then(ingestRoomGifts).catch(() => {}); } catch {}
  } catch (e) {
    if (tiktok !== conn) return;
    const msg = e?.message || String(e);
    tiktok = null;
    if (/online|offline|live/i.test(msg) && retryN === 0) {
      wantConnected = false;
      setConn({ status: 'error', error: msg });
      log('err', `Қосылмады: ${msg}`);
    } else {
      setConn({ status: 'error', error: msg });
      scheduleReconnect(`Қосылмады: ${msg.slice(0, 80)}`);
    }
  }
}
async function connectTikTok(username) {
  username = String(username || '').replace(/^@/, '').trim();
  if (!username) throw new Error('Ник жоқ');
  clearTimeout(retryTimer); retryTimer = null; retryN = 0;
  wantConnected = true; likeBase = null;
  settings.username = username; save();
  setConn({ status: 'connecting', username, error: null });
  log('sys', `@${username} эфиріне қосылуда...`);
  await openConnection(username);
}
async function disconnectTikTok() {
  wantConnected = false; clearTimeout(retryTimer); retryTimer = null; retryN = 0;
  await closeConn();
  setConn({ status: 'disconnected', roomId: null, viewers: 0, error: null });
}

// ── Test simulation ────────────────────────────────────────
const FAKE_NAMES = ['Айбек', 'Дана', 'Ерлан', 'Әсел', 'Нұрсұлтан', 'Аружан', 'Бауыржан', 'Мадина', 'Темірлан', 'Жансая', 'Қайрат', 'Томирис'];
const FAKE_GIFTS = [
  { name: 'Rose', diamonds: 1, image: '🌹' }, { name: 'TikTok', diamonds: 1, image: '🎵' }, { name: 'Wink', diamonds: 1, image: '😉' },
  { name: 'GG', diamonds: 1, image: '🎮' }, { name: 'Ice Cream Cone', diamonds: 1, image: '🍦' },
  { name: 'Finger Heart', diamonds: 5, image: '🫰' }, { name: 'Doughnut', diamonds: 30, image: '🍩' }, { name: 'Hand Hearts', diamonds: 100, image: '🤲' },
  { name: 'Corgi', diamonds: 299, image: '🐕' }, { name: 'Lion', diamonds: 29999, image: '🦁' },
];
function fakeUser(i) {
  const n = Number.isInteger(i) && i >= 0 ? i : Math.floor(Math.random() * FAKE_NAMES.length);
  return { userId: 'test_' + n, uniqueId: 'test_' + n, nickname: FAKE_NAMES[n % FAKE_NAMES.length], avatar: '' };
}
let simLikes = 0;
function simulate(kind, opt = {}) {
  if (kind === 'gift') {
    let g = opt.gift ? FAKE_GIFTS.find(x => normGift(x.name) === normGift(opt.gift)) : null;
    if (!g && opt.gift) { const k = knownGifts.get(opt.gift); g = { name: opt.gift, diamonds: k?.coins || 1, image: k?.image || '🎁' }; }
    g = g || FAKE_GIFTS[Math.floor(Math.random() * 5)];
    const u = fakeUser(opt.user);
    if (opt.clan) { const m = upsertMember(u); if (m.clan !== opt.clan) { m.clan = null; joinClan(u, opt.clan, 'тест'); } }
    if (opt.combo) {
      const n = Math.min(50, opt.combo), gid = String(Date.now());
      for (let i = 1; i <= n; i++) setTimeout(() => processGiftEvent(u, g, { giftType: 1, repeatCount: i, repeatEnd: false, giftId: g.name, groupId: gid }), i * 250);
      setTimeout(() => processGiftEvent(u, g, { giftType: 1, repeatCount: n, repeatEnd: true, giftId: g.name, groupId: gid }), n * 250 + 300);
    } else handleGift(u, { ...g, count: opt.count || 1 });
  } else if (kind === 'like') { const c = opt.count || 50; simLikes += c; handleLikes(fakeUser(opt.user), c, 0); }
  else if (kind === 'chat') {
    const u = fakeUser(opt.user);
    const texts = ['Сәлем! 👋', 'Алға! 🔥', 'Керемет эфир!', 'Біздің ру жеңеді!', 'Жарайсың! 💪'];
    const rnd = CLAN_CATALOG[settings.activeClans[Math.floor(Math.random() * settings.activeClans.length)]];
    handleChat(u, opt.text || (members[u.userId]?.clan ? texts[Math.floor(Math.random() * texts.length)] : rnd.name));
  } else if (kind === 'join') {
    const u = fakeUser(opt.user); const m = upsertMember(u);
    if (opt.clan && m.clan !== opt.clan) { m.clan = null; joinClan(u, opt.clan, 'тест'); }
  } else if (kind === 'follow') fx('follow', { user: fakeUser() });
  else if (kind === 'share') fx('share', { user: fakeUser() });
  else if (kind === 'enter') fx('enter', { user: fakeUser() });
}

// ── Socket handlers ────────────────────────────────────────
const ALLOWED_SETTINGS = new Set(['title', 'activeClans', 'giftDecidesClan', 'autoAssign', 'pointsPerDiamond', 'likesPerPoint',
  'commentPoints', 'commentCooldown', 'likeGoalStep', 'roundSeconds', 'finalBoostSeconds', 'boostMultiplier', 'allowSwitch', 'tamgaOverride', 'sfxOn', 'sfxVolume']);
io.on('connection', (s) => {
  s.on('hello', (role) => {
    s.join(role === 'admin' ? 'admin' : 'overlay');
    if (role === 'admin') { s.emit('meta', metaPayload()); s.emit('admin-state', adminState()); s.emit('logs', logBuf); }
    else s.emit('state', publicState());
    s.emit('music', musicState());
  });
  s.on('connect-tiktok', ({ username, apiKey } = {}) => { if (typeof apiKey === 'string') settings.apiKey = apiKey; connectTikTok(username).catch(e => log('err', e.message)); });
  s.on('disconnect-tiktok', () => { disconnectTikTok(); log('sys', 'Ажыратылды'); });
  s.on('update-settings', (patch = {}) => {
    const clean = Object.fromEntries(Object.entries(patch).filter(([k]) => ALLOWED_SETTINGS.has(k)));
    if (Array.isArray(clean.activeClans)) clean.activeClans = [...new Set(clean.activeClans.filter(id => CLAN_CATALOG[id]))];
    settings = { ...settings, ...clean };
    if ('activeClans' in clean || 'tamgaOverride' in clean) { rebuildCatalog(); sendMeta(); }
    if (!round.running) round.likeGoal = Math.max(settings.likeGoalStep, (Math.floor(round.likes / settings.likeGoalStep) + 1) * settings.likeGoalStep);
    log('sys', 'Баптаулар сақталды'); save(); broadcast();
  });
  s.on('add-clan', ({ name, color, keywords, tamga } = {}) => {
    name = String(name || '').trim().slice(0, 20); if (!name) return;
    const extra = String(keywords || '').split(',').map(x => x.trim()).filter(Boolean);
    const id = 'c_' + Date.now().toString(36);
    settings.customClans = { ...(settings.customClans || {}), [id]: { name, color: /^#[0-9a-f]{6}$/i.test(color) ? color : '#2f7dd1', tamga: String(tamga || 'oyu'), keywords: keywordsFor(name, extra) } };
    settings.activeClans.push(id);
    rebuildCatalog(); sendMeta();
    log('sys', `➕ Жаңа ру қосылды: ${name}`); save(); broadcast();
  });
  s.on('remove-clan', (id) => {
    if (!settings.customClans?.[id]) return;
    const name = settings.customClans[id].name;
    const { [id]: _, ...rest } = settings.customClans; settings.customClans = rest;
    rebuildCatalog();
    if (settings.activeClans.length < 2) { settings.activeClans = [...new Set([...settings.activeClans, 'argyn', 'naiman'])].slice(0, 2); rebuildCatalog(); }
    sendMeta(); log('sys', `🗑 Ру өшірілді: ${name}`); save(); broadcast();
  });
  s.on('start-round', (sec) => startRound(sec));
  s.on('end-round', () => endRound());
  s.on('add-time', (sec) => {
    if (!round.running) return;
    round.endsAt += (Number(sec) || 60) * 1000;
    if (round.endsAt - Date.now() > settings.finalBoostSeconds * 1000) boostAnnounced = false;
    log('sys', `+${sec} сек қосылды`); save(); broadcast();
  });
  s.on('reset-round', () => {
    clearInterval(tick); round = freshRound(); round.likeGoal = settings.likeGoalStep; likeBase = null;
    for (const k of Object.keys(likeRes)) delete likeRes[k];
    log('sys', 'Монеталар нөлденді'); fx('reset', {}); saveNow(); broadcast();
  });
  s.on('reset-members', () => { members = {}; log('sys', 'Ру мүшелері тазаланды'); saveNow(); broadcast(); });
  s.on('adjust', ({ clan, pts } = {}) => { if (CLAN_CATALOG[clan]) { addPoints(clan, Number(pts) || 0, null); log('sys', `${CLAN_CATALOG[clan].name}: ${pts > 0 ? '+' : ''}${pts} (қолмен)`); } });
  s.on('simulate', ({ kind, ...opt } = {}) => simulate(kind, opt));
  s.on('announce', (text) => fx('announce', { text: String(text || '').slice(0, 80) }));
  // Рудың сыйлығы: бір сыйлық тек бір руда (басқа руда тұрса — сол жақтан алынады)
  s.on('set-gift', ({ clan, gift } = {}) => {
    if (!CLAN_CATALOG[clan]) return;
    gift = String(gift || '').trim().slice(0, 40);
    if (gift) for (const [id, g] of Object.entries(settings.clanGift)) if (id !== clan && normGift(g) === normGift(gift)) delete settings.clanGift[id];
    if (gift) settings.clanGift[clan] = gift; else delete settings.clanGift[clan];
    rebuildCatalog(); sendMeta();
    log('sys', `🎁 ${CLAN_CATALOG[clan].name}: ${gift || 'сыйлық алынды'}`); save(); broadcast();
  });
  s.on('music', (cmd = {}) => musicCommand(cmd));
  s.on('music-ended', (file) => { if (music.playing && file === music.current) musicStep(1); });
  // Тек тест режимінде: TikTok пішініндегі шикі хабарламаны тексеру
  if (process.env.RULAR_TEST) s.on('raw', ({ type, data } = {}) => ({ gift: onGift, chat: onChat, like: onLike })[type]?.(data));
});

// ── Музыка (public/music) ──
const MUSIC_DIR = path.join(__dirname, 'public', 'music');
const MUSIC_EXT = /\.(mp3|wav|ogg|m4a|aac)$/i;
fs.mkdirSync(MUSIC_DIR, { recursive: true });
const music = { playing: false, current: null, seq: 0 };
function musicList() {
  let files = [];
  try { files = fs.readdirSync(MUSIC_DIR).filter(f => MUSIC_EXT.test(f)); } catch {}
  const order = settings.music.order.filter(f => files.includes(f));
  return [...order, ...files.filter(f => !order.includes(f)).sort((a, b) => a.localeCompare(b, 'kk', { numeric: true }))];
}
function musicState() { return { list: musicList(), current: music.current, playing: music.playing, seq: music.seq, volume: settings.music.volume, where: settings.music.where }; }
const sendMusic = () => io.emit('music', musicState());
function musicPick(file) { music.current = file; music.seq++; music.playing = !!file; }
function musicStep(dir) {
  const list = musicList();
  if (!list.length) { music.current = null; music.playing = false; }
  else { const i = list.indexOf(music.current); musicPick(list[i < 0 ? 0 : (i + dir + list.length) % list.length]); }
  sendMusic();
}
function musicCommand({ action, file, value }) {
  const list = musicList();
  if (action === 'next') return musicStep(1);
  if (action === 'prev') return musicStep(-1);
  if (action === 'play') { if (list.includes(music.current)) music.playing = true; else musicPick(list[0] || null); }
  else if (action === 'pause') music.playing = false;
  else if (action === 'select' && list.includes(file)) musicPick(file);
  else if (action === 'volume') { settings.music.volume = Math.max(0, Math.min(100, Number(value) || 0)); save(); }
  else if (action === 'where' && ['admin', 'overlay'].includes(value)) { settings.music.where = value; save(); }
  else if (action === 'move' && list.includes(file)) {
    const i = list.indexOf(file), j = i + (value > 0 ? 1 : -1);
    if (j >= 0 && j < list.length) { [list[i], list[j]] = [list[j], list[i]]; settings.music.order = list; save(); }
  } else if (action === 'remove' && list.includes(file)) {
    if (music.current === file) { music.current = null; music.playing = false; }
    try { fs.unlinkSync(path.join(MUSIC_DIR, file)); } catch (e) { log('err', `Өшпеді: ${e.message}`); }
  }
  sendMusic();
}
// Файл жүктеу — тек осы компьютерден
app.post('/music/upload', (req, res, next) => {
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) || !req.is('application/octet-stream')) return res.sendStatus(403);
  next();
}, express.raw({ type: 'application/octet-stream', limit: '60mb' }), (req, res) => {
  const name = path.basename(String(req.query.name || '')).replace(/[<>:"\/\\|?*#%\x00-\x1f]/g, '_').slice(-80);
  if (!MUSIC_EXT.test(name) || !Buffer.isBuffer(req.body) || !req.body.length) return res.sendStatus(400);
  fs.writeFileSync(path.join(MUSIC_DIR, name), req.body);
  if (!settings.music.order.includes(name)) settings.music.order = [...musicList().filter(f => f !== name), name];
  save(); sendMusic(); res.sendStatus(200);
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`\n  ⚠️  ${PORT}-порт бос емес: сервер бұрыннан қосулы тұр.\n  Ашық тұрған басқа қара терминал терезесін жап, немесе браузерде http://localhost:${PORT}/admin.html аш.\n`);
  } else console.error(e);
  process.exit(1);
});
// Жабылғанда деректерді сақтау
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { saveNow(); process.exit(0); });
process.on('uncaughtException', (e) => { console.error('Қате:', e?.message || e); });
process.on('unhandledRejection', (e) => { console.error('Қате:', e?.message || e); });

server.listen(PORT, () => {
  console.log(`\n  ⚔️  РУЛАР ШАЙҚАСЫ іске қосылды`);
  console.log(`  Админ:   http://localhost:${PORT}/admin.html`);
  console.log(`  Overlay: http://localhost:${PORT}/overlay.html\n`);
  if (settings.username) log('sys', `Соңғы ник: @${settings.username}`);
});
