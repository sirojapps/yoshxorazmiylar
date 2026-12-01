// CEO KIRISHIDA TELEGRAM KODI SINOVI (29.11.2026, AUDIT Y4). Soxta Telegram server bilan:
//  yangi qurilmadan CEO PIN to'g'ri bo'lsa ham kirmaydi — Telegram'ga kod keladi; noto'g'ri kod o'tmaydi; to'g'ri kod bilan kiradi;
//  shu qurilma 30 kun eslanadi; boshqa qurilma yana kod so'raydi; 5 xato kod — qaytadan kirish; ota-ona va boshqalarda kod yo'q;
//  CEO botga ulanmagan bo'lsa yoki favqulodda fayl bo'lsa — avvalgidek kiradi (qulflanib qolmaydi). Playwright bo'lsa — bosh sahifada ham.
//   node tekshiruv/ceo-kod.js
'use strict';
const { spawn } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), http = require('node:http'); const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-2fa-')), PORT = 7400 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const MSG = []; const tg = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { if (/sendMessage/.test(q.url)) MSG.push(JSON.parse(b || '{}')); r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify({ ok: true, result: /getUpdates/.test(q.url) ? [] : {} })); }); });
const kodi = () => { const m = MSG.filter(x => /kirish kodi/.test(x.text || '')).pop(); return m ? /(\d{6})/.exec(m.text)[1] : ''; };
const post = async (a, b, ck = '') => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b) }); let j = {}; try { j = await r.json(); } catch { }
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; return { s: r.status, j, yx: (sc.find(x => /^yx=/.test(x)) || '').split(';')[0], yxq: (sc.find(x => /^yxq=/.test(x)) || '').split(';')[0] }; };
let P = null;
(async () => {
  await new Promise(r => tg.listen(0, '127.0.0.1', r));
  try {
    fs.mkdirSync(path.join(DIR, 'public'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js')); fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(DIR, 'public', 'index.html'));
    const env = { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: path.join(DIR, 'bk'), PORT: String(PORT), NO_BOT: '', YX_TEST: '', TG_API: 'http://127.0.0.1:' + tg.address().port };
    const start = async () => { P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env }); let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d); for (let i = 0; i < 60 && !/http:\/\/127/.test(log); i++) await wait(250); };
    await start(); const PIN = fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim();
    let r = await post('login', { phone: '909999999', pin: PIN }); ok(r.s === 200 && r.yx && !r.j.kod, 'CEO botga ulanmagan — avvalgidek kodsiz kiradi (qulflanib qolmaydi)');
    const ck0 = r.yx; const sA = (await post('school.save', { num: 101, name: 'Alfa', director_name: 'A D', director_phone: '901000001' }, ck0)).j.id;
    const cA = (await post('class.save', { school_id: sA, name: '2-A', teacher_name: 'A U', teacher_phone: '901000002' }, ck0)).j.id;
    await post('student.save', { class_id: cA, name: 'Aliyev Bola', phone: '901234567' }, ck0);
    const otaPin = (await post('pin.issue', { kind: 'ota', ref: '901234567' }, ck0)).j.pin;
    { P.kill(); await wait(400); const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); d.exec('PRAGMA busy_timeout=5000');
      d.prepare("INSERT OR REPLACE INTO settings(key,value) VALUES('bot_token','1:s')").run(); d.prepare("INSERT OR REPLACE INTO settings(key,value) VALUES('ceo_phone','909999999')").run();
      d.prepare("INSERT INTO tg_users(chat_id,phone,at) VALUES('77','909999999','x')").run(); d.close(); await start(); }
    r = await post('login', { phone: '909999999', pin: PIN });
    ok(r.s === 200 && r.j.kod === 1 && r.j.t && !r.yx, 'yangi qurilma: PIN to‘g‘ri, lekin kirish ochilmadi — kod so‘raldi');
    await wait(500); const k1 = kodi(); ok(/^\d{6}$/.test(k1) && MSG.some(m => m.chat_id === '77' || m.chat_id === 77), 'kod CEO Telegramiga keldi');
    ok((await post('login', { phone: '909999999', t: r.j.t, kod: String((+k1 + 1) % 1e6).padStart(6, '0') })).s === 401, 'noto‘g‘ri kod — kirmaydi');
    ok((await post('login', { phone: '909999999', t: 'boshqa', kod: k1 })).s === 401, 'kod boshqa belgi bilan ishlamaydi');
    const r2 = await post('login', { phone: '909999999', t: r.j.t, kod: k1 });
    ok(r2.s === 200 && r2.yx && r2.yxq, 'to‘g‘ri kod — kirdi, qurilma eslab qolindi');
    ok((await post('state', {}, r2.yx)).s === 200, 'kabinet ochiladi');
    ok((await post('login', { phone: '909999999', t: r.j.t, kod: k1 })).s === 401, 'ishlatilgan kod qayta ishlamaydi');
    r = await post('login', { phone: '909999999', pin: PIN }, r2.yxq); ok(r.s === 200 && r.yx && !r.j.kod, 'shu qurilmadan keyingi safar kod so‘ralmaydi');
    r = await post('login', { phone: '909999999', pin: PIN }); ok(r.j.kod === 1, 'boshqa qurilmadan yana kod so‘raladi');
    let s = []; for (let i = 0; i < 5; i++) s.push(await post('login', { phone: '909999999', t: r.j.t, kod: '000000' })); await wait(300);
    ok(s[4].j.kodTugadi === 1 && (await post('login', { phone: '909999999', t: r.j.t, kod: kodi() })).s === 401, '5 marta xato kod — kod bekor, qaytadan kirish kerak');
    { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); const t = JSON.stringify(d.prepare('SELECT * FROM ishonchli').all()); d.close(); ok(!t.includes(r2.yxq.slice(4)), 'bazada qurilma belgisi ochiq saqlanmaydi'); }
    r = await post('login', { phone: '901234567', pin: otaPin }); ok(r.s === 200 && r.yx && !r.j.kod, 'ota-ona kod so‘ralmasdan kiradi');
    fs.writeFileSync(path.join(DIR, 'data', 'ceo-kodsiz'), ''); r = await post('login', { phone: '909999999', pin: PIN }); ok(r.s === 200 && r.yx && !r.j.kod, 'favqulodda fayl bo‘lsa kod so‘ralmaydi'); fs.unlinkSync(path.join(DIR, 'data', 'ceo-kodsiz'));
    let chromium = null; try { chromium = require('playwright').chromium; } catch { }
    if (!chromium) { console.log('  (playwright yo‘q — sahifa sinovi o‘tkazib yuborildi)'); if (process.env.CI) { xato++; console.log('  XATO: CI da brauzer bo‘lishi shart'); } }
    else {
      const br = await chromium.launch(); const pg = await (await br.newContext({ viewport: { width: 390, height: 800 } })).newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
      await pg.goto(B + '/'); await wait(1500);
      if (await pg.$('#lpIn')) { await pg.fill('#lpIn', '90 999 99 99'); await pg.click('[data-act=lpGo]'); await wait(1200); }
      for (const ch of PIN) { await pg.click(`[data-d="${ch}"]`); await wait(60); } await wait(1500);
      const kodEkran = !!(await pg.$('#tfaIn')); ok(kodEkran, 'sahifada PIN dan keyin kod oynasi chiqdi');
      if (kodEkran) { await pg.screenshot({ path: path.join(os.tmpdir(), 'yx-2fa-kod.png') }); await pg.fill('#tfaIn', '111111'); await pg.click('[data-act=tfaGo]'); await wait(900);
        ok(/Kod noto/.test(await pg.textContent('.err')), 'noto‘g‘ri kodda xato yozuvi chiqdi');
        await pg.fill('#tfaIn', kodi()); await pg.click('[data-act=tfaGo]'); await wait(3000);
        ok(!(await pg.$('#tfaIn')) && !(await pg.$('.pinbox')), 'to‘g‘ri kod bilan sahifada kirdi'); }
      ok(!errs.length, 'sahifada xato yo‘q' + (errs[0] ? ': ' + errs[0] : '')); await br.close();
    }
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + e.message); }
  finally { if (P) P.kill(); tg.close(); await wait(300); fs.rmSync(DIR, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
