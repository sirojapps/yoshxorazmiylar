// KIRISH BELGISI VA SO'ROV CHEGARASI SINOVI (30.11.2026).
//  1) bazada kirish belgisi faqat xesh ko'rinishida; eski (xeshlanmagan) yozuv bilan ham odam chiqib ketmaydi va yozuv xeshga o'tadi; chiqish ishlaydi.
//  2) bitta IP dan daqiqasiga chegaradan ortiq /api/ so'rovi — 429; boshqa IP va server ichidagi so'rovlar tegilmaydi.
//   node tekshiruv/sessiya.js
'use strict';
const { spawn } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto'); const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-ss-')), PORT = 6700 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const post = async (a, b, h = {}) => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(b || {}) }); let j = {}; try { j = await r.json(); } catch { }
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; return { s: r.status, j, yx: (sc.find(x => /^yx=/.test(x)) || '').split(';')[0] }; };
let P = null;
(async () => {
  try {
    fs.mkdirSync(path.join(DIR, 'public'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js')); fs.writeFileSync(path.join(DIR, 'public', 'index.html'), '<title>x</title>');
    const start = async () => { P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), PORT: String(PORT), NO_BOT: '1', YX_API_CHEGARA: '20' } }); let l = ''; P.stdout.on('data', d => l += d); P.stderr.on('data', d => l += d); for (let i = 0; i < 80 && !/http:\/\/127/.test(l); i++) await wait(250); };
    await start(); const PIN = fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim();
    const r = await post('login', { phone: '909999999', pin: PIN }); const raw = r.yx.slice(3);
    const db = () => new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true });
    { const d = db(); const t = d.prepare('SELECT token FROM sessions').all().map(x => x.token); d.close(); ok(t.length === 1 && t[0].startsWith('h$') && !t.some(x => x.includes(raw)), 'bazada kirish belgisi faqat xesh ko‘rinishida'); }
    ok((await post('state', {}, { Cookie: r.yx })).s === 200, 'belgi bilan kabinet ochiladi');
    ok((await post('state', {}, { Cookie: 'yx=h$' + crypto.createHash('sha256').update(raw).digest('hex') })).s === 401, 'bazadagi xeshni cookie qilib yuborsa — kira olmaydi');
    // migratsiya: server to'xtagan paytda xeshsiz yozuv qo'yilsa, ishga tushganda xeshlanadi
    { const e = new Promise(r => P.once('exit', r)); P.kill(); await Promise.race([e, wait(10000)]); } const eski2 = crypto.randomBytes(32).toString('hex');
    { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); const u = d.prepare("SELECT user_id FROM sessions").get().user_id; d.prepare("DELETE FROM migrations WHERE id='2026-11-30-01-sessiya-xesh'").run(); d.prepare('INSERT INTO sessions(token,user_id,expires,seen) VALUES(?,?,?,?)').run(eski2, u, new Date(Date.now() + 864e5).toISOString(), new Date().toISOString()); d.close(); }
    await start(); { const d = db(); const t = d.prepare('SELECT token FROM sessions').all().map(x => x.token); d.close(); ok(t.length >= 2 && t.every(x => x.startsWith('h$')), 'ishga tushishda hamma eski yozuvlar xeshlandi'); }
    ok((await post('state', {}, { Cookie: 'yx=' + eski2 })).s === 200, 'migratsiyadan keyin ham odam kirgan holda qoladi');
    await post('logout', {}, { Cookie: r.yx }); ok((await post('state', {}, { Cookie: r.yx })).s === 401, 'chiqish (logout) ishlaydi');
    // so'rov chegarasi (sinovda 20)
    let s = []; for (let i = 0; i < 22; i++) s.push((await post('ver', {}, { 'X-Real-IP': '10.0.0.1' })).s);
    ok(s.slice(0, 20).every(x => x !== 429) && s[20] === 429 && s[21] === 429, 'bitta IP dan chegaradan ortiq so‘rov — 429');
    ok((await post('ver', {}, { 'X-Real-IP': '10.0.0.2' })).s !== 429, 'boshqa IP ga ta‘sir qilmaydi');
    let t = []; for (let i = 0; i < 30; i++) t.push((await post('ver', {})).s); ok(t.every(x => x !== 429), 'server ichidagi (nginx siz) so‘rovlarga chegara yo‘q');
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + e.stack); }
  finally { if (P) P.kill(); await wait(300); fs.rmSync(DIR, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
