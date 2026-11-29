// KUZATUV SINOVI (29.11.2026, AUDIT O9 / 2.8). Soxta Telegram bilan:
//  A) sayt o'zi: disk chegaradan oshsa va kunlik zaxira 26 soatdan eski bo'lsa — CEO'ga xabar; qayta ishga tushganda takrorlanmaydi.
//  B) serverdagi qorovul (install.sh ichidagi yx-kuzat): sayt 3 marta ketma-ket ochilmasa — qayta ishga tushiradi va xabar beradi;
//     tiklanmasa — "yordam bermadi" xabari, keyin tiklansa — "yana ishlayapti"; bir martalik uzilishda jim; yangilanish paytida tegmaydi.
//   node tekshiruv/kuzatuv.js
'use strict';
const { spawn, execFile } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), http = require('node:http'); const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-kz-'));
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const MSG = []; const tg = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { if (/sendMessage/.test(q.url)) { let t = ''; try { t = JSON.parse(b).text; } catch { t = new URLSearchParams(b).get('text'); } MSG.push(t); } r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify({ ok: true, result: /getUpdates/.test(q.url) ? [] : {} })); }); });
let SAYT = true; const site = http.createServer((q, r) => { if (!SAYT) { r.writeHead(502); return r.end(); } r.writeHead(200); r.end('{"v":1}'); });
const tayyorDB = f => { const d = new DatabaseSync(f); d.exec('PRAGMA busy_timeout=5000'); d.prepare("INSERT OR REPLACE INTO settings(key,value) VALUES('bot_token','1:s')").run(); d.prepare("INSERT OR REPLACE INTO settings(key,value) VALUES('ceo_phone','+998 90 999 99 99')").run(); d.prepare("INSERT INTO tg_users(chat_id,phone,at) VALUES('77','909999999','x')").run(); d.close(); };
(async () => {
  await new Promise(r => tg.listen(0, '127.0.0.1', r)); await new Promise(r => site.listen(0, '127.0.0.1', r));
  const TGU = 'http://127.0.0.1:' + tg.address().port; let P = null;
  try {
    console.log('A) Sayt: disk va kunlik zaxira');
    const S = path.join(D, 'sayt'); fs.mkdirSync(path.join(S, 'public'), { recursive: true }); fs.mkdirSync(path.join(S, 'backups')); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(S, 'server.js')); fs.writeFileSync(path.join(S, 'public', 'index.html'), '<title>x</title>');
    const env = { ...process.env, DATA_DIR: path.join(S, 'data'), PORT: String(6100 + Math.floor(Math.random() * 90)), NO_BOT: '', YX_TEST: '', TG_API: TGU, YX_DISK_FOIZ: '1', YX_KUZAT_MS: '1500' };
    const start = async () => { P = spawn(process.execPath, ['--no-warnings', path.join(S, 'server.js')], { env }); let l = ''; P.stdout.on('data', d => l += d); P.stderr.on('data', d => l += d); for (let i = 0; i < 60 && !/http:\/\/127/.test(l); i++) await wait(250); };
    await start(); P.kill(); await wait(500); tayyorDB(path.join(S, 'data', 'yx.db'));
    const bk = path.join(S, 'backups', 'yx-2026-11-01.db'); fs.writeFileSync(bk, 'x'); const eski = (Date.now() - 30 * 3600e3) / 1000; fs.utimesSync(bk, eski, eski);
    await start(); await wait(3500);
    ok(MSG.some(m => /diski \d+% to'ldi/.test(m)), 'disk chegaradan oshdi — xabar keldi');
    ok(MSG.some(m => /kunlik zaxira nusxa 30 soatdan beri/.test(m)), 'zaxira 30 soat eski — xabar keldi');
    const n0 = MSG.length; P.kill(); await wait(500); await start(); await wait(3500); P.kill(); P = null;
    ok(MSG.length === n0, 'qayta ishga tushganda xabar takrorlanmadi');
    ok(MSG.some(m => /haftalik tekshiruvda oxirgi zaxira nusxa .* ochilmadi/.test(m)), 'haftalik tiklash sinovi: buzuq nusxa — xabar keldi');
    { // yaroqli nusxa: sinov o'tadi, xabar yo'q
      const d = new DatabaseSync(path.join(S, 'data', 'yx.db')); d.exec(`VACUUM INTO '${path.join(S, 'backups', 'yx-2026-11-02.db')}'`); d.prepare("DELETE FROM settings WHERE key IN ('zaxira_sinov','kuzat_zaxira_buzuq')").run(); d.close();
      const n1 = MSG.length; await start(); await wait(4500); P.kill(); P = null; await wait(400);
      const e = new DatabaseSync(path.join(S, 'data', 'yx.db')); let h = {}; try { h = JSON.parse(e.prepare("SELECT value FROM settings WHERE key='zaxira_sinov'").get()?.value || '{}'); } catch { } e.close();
      ok(h.ok === true && h.ic === 'ok' && h.fayl === 'yx-2026-11-02.db' && !MSG.slice(n1).some(m => /haftalik/.test(m)), 'haftalik tiklash sinovi: yaroqli nusxa ochildi, butun, xabar yo‘q'); }

    console.log('B) Qorovul (yx-kuzat)');
    const ins = fs.readFileSync(path.join(ROOT, 'install.sh'), 'utf8'); const m = /cat > \/usr\/local\/bin\/yx-kuzat\.new <<'KZT'\n([\s\S]*?)\nKZT\n/.exec(ins);
    if (!m) throw new Error('yx-kuzat install.sh ichida topilmadi');
    const Q = path.join(D, 'q'); for (const x of ['opt/yx/data', 'var/lib', 'var/log', 'run', 'bin']) fs.mkdirSync(path.join(Q, x), { recursive: true });
    fs.copyFileSync(path.join(S, 'data', 'yx.db'), path.join(Q, 'opt/yx/data/yx.db'));
    const SP = site.address().port;
    let sc = m[1].replaceAll('/opt/yx', Q + '/opt/yx').replaceAll('/var/lib/', Q + '/var/lib/').replaceAll('/var/log/', Q + '/var/log/').replaceAll('/run/', Q + '/run/')
      .replaceAll('http://127.0.0.1:3000/api/ver', `http://127.0.0.1:${SP}/api/ver`).replaceAll('--resolve $DOMAIN:443:127.0.0.1 https://$DOMAIN/api/ver', `http://127.0.0.1:${SP}/api/ver`).replace('sleep 20', 'sleep 0');
    ok(!/https:\/\/\$DOMAIN|127\.0\.0\.1:3000/.test(sc), 'sinovda haqiqiy sayt manziliga murojaat yo‘q');
    fs.writeFileSync(path.join(Q, 'kz.sh'), sc);
    // soxta systemctl: chaqirilganini yozadi; TUZAL fayli bo'lsa saytni "tuzatadi"
    fs.writeFileSync(path.join(Q, 'bin/systemctl'), `#!/bin/bash\necho "$@" >> "${Q}/systemctl.log"\n[ -f "${Q}/TUZAL" ] && curl -s -o /dev/null "http://127.0.0.1:${SP}/tuzal"\nexit 0\n`); fs.chmodSync(path.join(Q, 'bin/systemctl'), 0o755);
    site.removeAllListeners('request'); site.on('request', (q, r) => { if (q.url === '/tuzal') SAYT = true; if (!SAYT && q.url !== '/tuzal') { r.writeHead(502); return r.end(); } r.writeHead(200); r.end('{"v":1}'); });
    const run = () => new Promise((res, rej) => execFile('bash', [path.join(Q, 'kz.sh')], { env: { ...process.env, PATH: path.join(Q, 'bin') + ':' + process.env.PATH, YX_TG_API: TGU }, timeout: 60000 }, (e, o, er) => e ? rej(new Error(er || e.message)) : res()));
    const rs = () => { try { return fs.readFileSync(path.join(Q, 'systemctl.log'), 'utf8').trim().split('\n').filter(Boolean).length; } catch { return 0; } };
    let n1 = MSG.length; await run(); await run(); ok(MSG.length === n1 && rs() === 0, 'sayt ishlayapti — jim');
    SAYT = false; await run(); SAYT = true; await run(); ok(MSG.length === n1 && rs() === 0, 'bir martalik uzilish — jim, qayta ishga tushirmadi');
    SAYT = false; fs.writeFileSync(path.join(Q, 'TUZAL'), ''); await run(); await run(); ok(rs() === 0, '2 marta ochilmadi — hali kutadi'); await run(); await wait(300);
    ok(rs() === 1 && SAYT && MSG.slice(n1).some(x => /6 daqiqa ochilmadi.*qayta ishga tushirdi/s.test(x)), '3-marta: qayta ishga tushirdi, sayt tiklandi, CEO‘ga xabar ketdi');
    fs.unlinkSync(path.join(Q, 'TUZAL')); n1 = MSG.length; SAYT = false; await run(); await run(); await run(); await wait(300);
    ok(MSG.slice(n1).some(x => /yordam bermadi/.test(x)), 'qayta ishga tushirish yordam bermadi — "dasturchiga yuboring" xabari');
    const n2 = MSG.length; await run(); await run(); ok(MSG.length === n2 && rs() === 2, 'sayt hali yopiq — xabar va qayta ishga tushirish takrorlanmaydi');
    SAYT = true; await run(); await wait(300); ok(MSG.slice(n2).some(x => /yana ishlayapti/.test(x)), 'sayt tiklandi — "yana ishlayapti" xabari');
    const n3 = MSG.length; SAYT = false; const lk = spawn('flock', [path.join(Q, 'run/yx-update.lock'), 'sleep', '5']); await wait(300);
    await run(); await run(); await run(); ok(rs() === 2 && MSG.length === n3, 'yangilanish ketayotganda tegmaydi'); lk.kill(); SAYT = true;
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + e.message); }
  finally { if (P) P.kill(); tg.close(); site.close(); await wait(300); fs.rmSync(D, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
