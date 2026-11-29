// TASHQI ZAXIRA SINOVI (29.11.2026, AUDIT.md C1).
// Server vaqtinchalik papkada ishga tushadi, Telegram o'rniga shu kompyuterdagi soxta qabul qiluvchi turadi. Tekshiriladi:
//  1) parol o'rnatilmaguncha nusxa yuborilmaydi; parol bazaga yozilmaydi (alohida faylda, faqat egasi o'qiydi);
//  2) yuborilgan arxiv noto'g'ri parol bilan ochilmaydi, to'g'ri parol bilan ochiladi;
//  3) ichidagi baza butun, sonlari jonli baza bilan bir xil, kirish belgilari (sessions) yo'q, PIN kaliti bor;
//  4) HAQIQIY TIKLASH: arxivdan olingan baza + kalit bilan YANGI server ishga tushadi va CEO o'sha PIN bilan kira oladi;
//  5) arxiv katta bo'lsa qismlarga bo'linadi va qismlardan ochiladi;
//  6) Telegram rad etsa — xato aniq aytiladi, holatga yoziladi, vaqtinchalik fayllar qolmaydi;
//  7) CEO bo'lmagan odam bu amalni bajara olmaydi.
//   node tekshiruv/zaxira.js      (7-Zip kerak: apt install p7zip-full)
'use strict';
const { spawn, spawnSync } = require('node:child_process');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { DatabaseSync } = require('node:sqlite');
const SRV = path.join(__dirname, '..', 'server.js');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-zaxira-'));
const PORT = 5300 + Math.floor(Math.random() * 300), TGP = PORT + 1000, B = 'http://127.0.0.1:' + PORT;
const PW = 'Zaxira-Sinov-2026', TEL = '909999999';
let xato = 0; const ok = (shart, nima) => { if (shart) console.log('  ✓ ' + nima); else { xato++; console.log('  XATO: ' + nima); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
if (spawnSync('7z', ['i']).error) { console.log('7-Zip o‘rnatilmagan — sinov o‘tkazib bo‘lmaydi'); process.exit(1); }

// ---- soxta Telegram: sendDocument dagi faylni saqlaydi; RAD=1 bo'lsa rad etadi
const kelgan = []; let RAD = false;
const bolak = (buf, chegara) => { // multipart: {nom: {fayl, data}}
  const o = {}, d = Buffer.from('--' + chegara); let i = buf.indexOf(d);
  while (i >= 0) { const j = buf.indexOf(d, i + d.length); if (j < 0) break; const p = buf.subarray(i + d.length + 2, j - 2), h = p.indexOf('\r\n\r\n');
    const bosh = p.subarray(0, h).toString('utf8'), nom = (/name="([^"]+)"/.exec(bosh) || [])[1]; if (nom) o[nom] = { fayl: (/filename="([^"]+)"/.exec(bosh) || [])[1] || '', data: p.subarray(h + 4) }; i = j; }
  return o;
};
const tgSrv = http.createServer((req, res) => { const parts = []; req.on('data', c => parts.push(c)); req.on('end', () => {
  const javob = o => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (!/\/sendDocument$/.test(req.url)) return javob({ ok: true, result: [] });
  if (RAD) return javob({ ok: false, description: 'Bad Request: chat not found' });
  const m = bolak(Buffer.concat(parts), (/boundary=(.+)$/.exec(req.headers['content-type'] || '') || [])[1] || 'x');
  kelgan.push({ chat: m.chat_id && m.chat_id.data.toString(), izoh: m.caption && m.caption.data.toString('utf8'), fayl: m.document && m.document.fayl, data: m.document && m.document.data });
  javob({ ok: true, result: {} }); }); }).listen(TGP, '127.0.0.1');

function boot(dir, port, env = {}) {
  fs.mkdirSync(path.join(dir, 'public'), { recursive: true }); fs.copyFileSync(SRV, path.join(dir, 'server.js'));
  fs.writeFileSync(path.join(dir, 'public', 'index.html'), '<!doctype html><title>YOSH XORAZMIYLAR</title>');
  const p = spawn(process.execPath, ['--no-warnings', path.join(dir, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(dir, 'data'), BACKUP_DIR: path.join(dir, 'backups'), PORT: String(port), NO_BOT: '1', YX_TEST: '', TG_API: 'http://127.0.0.1:' + TGP, ...env } });
  let log = ''; p.stdout.on('data', d => log += d); p.stderr.on('data', d => log += d); return { p, log: () => log };
}
const tayyor = async S => { for (let i = 0; i < 60 && !/http:\/\/127/.test(S.log()); i++) await wait(250); if (!/http:\/\/127/.test(S.log())) { console.log(S.log()); throw new Error('server ishga tushmadi'); } };
const mk = base => { let ck = ''; return async (a, b) => { const r = await fetch(base + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) });
  const sc = r.headers.get('set-cookie'); if (sc && /^yx=/.test(sc)) ck = sc.split(';')[0]; let j = null; try { j = await r.json(); } catch { } return { s: r.status, j: j || {} }; }; };
const och = (fayllar, parol, qayerga) => { const d = fs.mkdtempSync(path.join(DIR, 'arx-')); for (const k of fayllar) fs.writeFileSync(path.join(d, k.fayl), k.data);
  const bosh = fayllar.map(k => k.fayl).sort()[0]; return spawnSync('7z', ['x', '-y', '-p' + parol, '-o' + qayerga, path.join(d, bosh)]).status === 0; };

(async () => {
  const procs = [];
  try {
    const S = boot(path.join(DIR, 'a'), PORT); procs.push(S.p); await tayyor(S);
    const D = path.join(DIR, 'a', 'data'), pin = fs.readFileSync(path.join(D, 'ceo-pin.txt'), 'utf8').trim();
    const ceo = mk(B); ok((await ceo('login', { phone: TEL, pin })).s === 200, 'CEO kirdi');
    const sc = (await ceo('school.save', { num: 101, name: 'Alfa maktab', director_name: 'Aliyev Direktor', director_phone: '901000001' })).j.id;
    const cl = (await ceo('class.save', { school_id: sc, name: '2-A', teacher_name: 'Aliyeva Ustoz', teacher_phone: '901000002' })).j.id;
    for (let i = 0; i < 40; i++) await ceo('student.save', { class_id: cl, name: 'Sinov Bola' + 'abcdefghijklmnopqrstuvwxyzabcdefghijklmn'[i] + i });
    const dpin = (await ceo('pin.issue', { kind: 'direktor', ref: sc })).j.pin, dir = mk(B); await dir('login', { phone: '901000001', pin: dpin });
    { const d = new DatabaseSync(path.join(D, 'yx.db')); d.exec('PRAGMA busy_timeout=5000');
      d.prepare("INSERT INTO settings(key,value) VALUES('bot_token','1:sinov') ON CONFLICT(key) DO UPDATE SET value=excluded.value").run();
      d.prepare('INSERT OR REPLACE INTO tg_users(chat_id,phone,at) VALUES(?,?,?)').run('777001', TEL, new Date().toISOString()); d.close(); }

    console.log('1) Parol');
    ok((await ceo('backup.list')).j.tashqi?.yoqilgan === false, 'boshida o‘chiq');
    { const r = await ceo('backup.tashqi', { hozir: 1 }); ok(r.s === 400 && /parol/i.test(r.j.error || '') && !kelgan.length, 'parolsiz yuborilmaydi'); }
    ok((await ceo('backup.tashqi', { pw: 'qisqa' })).s === 400, 'qisqa parol rad etiladi');
    ok((await dir('backup.tashqi', { pw: 'Begona-parol-1' })).s === 403, 'direktor parol o‘rnata olmaydi');
    ok((await mk(B)('backup.tashqi', { hozir: 1 })).s === 401, 'kirmagan odam bajara olmaydi');
    { const r = await ceo('backup.tashqi', { pw: PW }); ok(r.s === 200 && r.j.tashqi.yoqilgan && r.j.tashqi.chat && r.j.tashqi.bot, 'parol o‘rnatildi'); }
    ok((fs.statSync(path.join(D, 'zaxira-parol')).mode & 0o777) === 0o600, 'parol fayli faqat egasiga ochiq (600)');
    { const d = new DatabaseSync(path.join(D, 'yx.db'), { readOnly: true }); const bor = d.prepare('SELECT count(*) n FROM settings WHERE value LIKE ?').get('%' + PW + '%').n + d.prepare('SELECT count(*) n FROM audit WHERE detail LIKE ?').get('%' + PW + '%').n; d.close(); ok(bor === 0, 'parol bazaga yozilmagan'); }

    console.log('2) Yuborish va arxiv');
    const r1 = await ceo('backup.tashqi', { hozir: 1 }); ok(r1.s === 200 && r1.j.tashqi.ok_at && !r1.j.tashqi.xato, 'nusxa yuborildi' + (r1.s === 200 ? '' : ': ' + r1.j.error));
    ok(kelgan.length === 1 && kelgan[0].chat === '777001' && /\.zip$/.test(kelgan[0].fayl || ''), 'CEO Telegramiga bitta .zip keldi');
    ok(/40 o‘quvchi/.test(kelgan[0]?.izoh || '') && /butun/.test(kelgan[0]?.izoh || ''), 'izohda sonlar va tekshiruv natijasi bor');
    ok(!och(kelgan, 'notogri-parol', path.join(DIR, 'x0')), 'noto‘g‘ri parol bilan ochilmaydi');
    const X = path.join(DIR, 'x1'); ok(och(kelgan, PW, X), 'to‘g‘ri parol bilan ochiladi');
    const dbf = fs.readdirSync(X).find(f => f.endsWith('.db'));
    { const d = new DatabaseSync(path.join(X, dbf), { readOnly: true });
      ok(Object.values(d.prepare('PRAGMA integrity_check').get())[0] === 'ok', 'nusxadagi baza butun');
      ok(d.prepare('SELECT count(*) n FROM students').get().n === 40 && d.prepare('SELECT count(*) n FROM schools').get().n === 1, 'sonlar jonli baza bilan bir xil');
      ok(d.prepare('SELECT count(*) n FROM sessions').get().n === 0, 'kirish belgilari nusxada yo‘q'); d.close(); }
    ok(fs.readFileSync(path.join(X, 'pin-kalit'), 'utf8') === fs.readFileSync(path.join(D, 'pin-kalit'), 'utf8'), 'PIN kaliti nusxada bor');
    ok(!fs.readdirSync(D).some(f => f.startsWith('tz-')), 'vaqtinchalik fayllar tozalangan');

    console.log('3) Haqiqiy tiklash: nusxadan yangi server');
    { const N = path.join(DIR, 'b'); fs.mkdirSync(path.join(N, 'data'), { recursive: true });
      fs.copyFileSync(path.join(X, dbf), path.join(N, 'data', 'yx.db')); fs.copyFileSync(path.join(X, 'pin-kalit'), path.join(N, 'data', 'pin-kalit'));
      const S2 = boot(N, PORT + 1); procs.push(S2.p); await tayyor(S2); const c2 = mk('http://127.0.0.1:' + (PORT + 1));
      ok((await c2('login', { phone: TEL, pin })).s === 200, 'tiklangan saytga CEO o‘sha PIN bilan kirdi');
      ok((await mk('http://127.0.0.1:' + (PORT + 1))('login', { phone: '901000001', pin: dpin })).s === 200, 'direktor ham o‘sha PIN bilan kirdi');
      const st = (await c2('state')).j; ok((st.students || []).length === 40, 'tiklangan saytda 40 o‘quvchi ko‘rinadi'); S2.p.kill(); }

    console.log('4) Telegram rad etsa');
    RAD = true; const n0 = kelgan.length; const r2 = await ceo('backup.tashqi', { hozir: 1 }); RAD = false;
    ok(r2.s === 400 && /chat not found/.test(r2.j.error || '') && kelgan.length === n0, 'xato aniq aytildi');
    { const t = (await ceo('backup.list')).j.tashqi; ok(t.xato && t.xato_at && t.ok_at, 'xato holatga yozildi, oxirgi muvaffaqiyatli nusxa vaqti saqlandi'); }
    ok(!fs.readdirSync(D).some(f => f.startsWith('tz-')), 'xatodan keyin ham vaqtinchalik fayllar yo‘q');
    S.p.kill(); await wait(300);

    console.log('5) Katta arxiv: qismlarga bo‘linadi');
    { const S3 = boot(path.join(DIR, 'a'), PORT, { YX_TZ_QISM: '4k' }); procs.push(S3.p); await tayyor(S3); const c3 = mk(B); await c3('login', { phone: TEL, pin });
      kelgan.length = 0; const r = await c3('backup.tashqi', { hozir: 1 });
      ok(r.s === 200 && r.j.tashqi.qism > 1 && kelgan.length === r.j.tashqi.qism, `arxiv ${kelgan.length} qism bo‘lib keldi`);
      ok(kelgan.every(k => /\.zip\.\d{3}$/.test(k.fayl)) && /1-qism/.test(kelgan[0]?.izoh || ''), 'qismlar nomi va izohi to‘g‘ri');
      ok(och(kelgan, PW, path.join(DIR, 'x2')) && fs.readdirSync(path.join(DIR, 'x2')).some(f => f.endsWith('.db')), 'qismlardan to‘liq ochiladi');
      const r5 = await c3('backup.tashqi', { ochir: 1 }); ok(r5.s === 200 && r5.j.tashqi.yoqilgan === false && !fs.existsSync(path.join(D, 'zaxira-parol')), 'o‘chirilsa parol fayli o‘chadi'); S3.p.kill(); }

    console.log('6) Sinov sayti');
    { const S4 = boot(path.join(DIR, 'a'), PORT + 2, { YX_TEST: '1' }); procs.push(S4.p); await tayyor(S4); const c4 = mk('http://127.0.0.1:' + (PORT + 2)); await c4('login', { phone: TEL, pin });
      kelgan.length = 0; const r = await c4('backup.tashqi', { pw: PW, hozir: 1 }); ok(r.s === 400 && !kelgan.length && !fs.existsSync(path.join(D, 'zaxira-parol')), 'sinov saytida hech narsa yuborilmaydi'); S4.p.kill(); }
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + e.message); }
  finally { for (const p of procs) try { p.kill(); } catch { } tgSrv.close(); fs.rmSync(DIR, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
