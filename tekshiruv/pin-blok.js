// PIN URINISHLARI BLOKI SINOVI (29.11.2026, AUDIT Y3): bitta raqamga 5 marta xato PIN → 15 daqiqa blok;
// server QAYTA ISHGA TUSHSA HAM blok saqlanadi; bazada telefon raqami va IP ochiq yozilmaydi; boshqa raqam ishlayveradi.
//   node tekshiruv/pin-blok.js
'use strict';
const { spawn } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'); const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-pin-')), PORT = 5900 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const post = async (a, b, ck = '') => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck, 'X-Forwarded-For': b._ip || '' }, body: JSON.stringify(b) }); let j = {}; try { j = await r.json(); } catch { } return { s: r.status, j, ck: (r.headers.get('set-cookie') || '').split(';')[0] }; };
let P = null;
const start = async () => { P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: path.join(DIR, 'bk'), PORT: String(PORT), NO_BOT: '1', YX_TEST: '' } });
  let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d); for (let i = 0; i < 60 && !/http:\/\/127/.test(log); i++) await wait(250); if (!/http:\/\/127/.test(log)) throw new Error('server: ' + log.slice(0, 300)); };
const stop = async () => { if (P) { P.kill(); await new Promise(r => P.on('exit', r)); P = null; } };
(async () => {
  try {
    fs.mkdirSync(path.join(DIR, 'public'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js')); fs.writeFileSync(path.join(DIR, 'public', 'index.html'), '<title>x</title>');
    await start();
    const c = await post('login', { phone: '909999999', pin: fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim() }); const ck = c.ck;
    const sA = (await post('school.save', { num: 101, name: 'Alfa', director_name: 'A D', director_phone: '901000001' }, ck)).j.id;
    const cA = (await post('class.save', { school_id: sA, name: '2-A', teacher_name: 'A U', teacher_phone: '901000002' }, ck)).j.id;
    await post('student.save', { class_id: cA, name: 'Aliyev Bola', phone: '901234567' }, ck); await post('student.save', { class_id: cA, name: 'Boboyev Bola', phone: '907654321' }, ck);
    const pin = (await post('pin.issue', { kind: 'ota', ref: '901234567' }, ck)).j.pin, pin2 = (await post('pin.issue', { kind: 'ota', ref: '907654321' }, ck)).j.pin;
    const yomon = String((+pin + 1) % 1e6).padStart(6, '0');
    let s = []; for (let i = 0; i < 5; i++) s.push((await post('login', { phone: '901234567', pin: yomon })).s);
    ok(s.slice(0, 4).every(x => x === 401) && (await post('login', { phone: '901234567', pin })).s === 429, '5 ta xatodan keyin to‘g‘ri PIN bilan ham 15 daqiqa kirib bo‘lmaydi');
    await stop(); await start();
    ok((await post('login', { phone: '901234567', pin })).s === 429, 'server qayta ishga tushdi — blok saqlandi');
    ok((await post('login', { phone: '907654321', pin: pin2 })).s === 200, 'boshqa raqam bemalol kiradi');
    { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); const t = JSON.stringify(d.prepare('SELECT * FROM pin_urinish').all()); d.close();
      ok(t.length > 10 && !t.includes('901234567') && !t.includes('127.0.0.1'), 'bazada telefon raqami va IP ochiq yozilmagan'); }
    { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); d.exec('PRAGMA busy_timeout=5000'); d.prepare('UPDATE pin_urinish SET first=first-?, until=until-?').run(20 * 60e3, 20 * 60e3); d.close(); }
    await stop(); await start();
    ok((await post('login', { phone: '901234567', pin })).s === 200, '15 daqiqa o‘tgach (qayta ishga tushgandan keyin ham) to‘g‘ri PIN bilan kiradi');
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + e.message); }
  finally { await stop(); fs.rmSync(DIR, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
