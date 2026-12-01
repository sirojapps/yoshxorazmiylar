// BAZA TEKSHIRUVI (01.12.2026): bog'lanishlar, indekslar, migratsiyalar.
// Tekshiriladi: 1) baza butun, e'lon qilingan bog'lanishlar buzilmagan; 2) har mantiqiy bog'lanish ustunida indeks bor;
// 3) maktab / sinf / o'quvchi / imtihon o'chirilganda va savatdan qaytarilganda «egasiz» yozuv qolmaydi;
// 4) qayta ishga tushganda migratsiyalar qaytadan bajarilmaydi va baza tuzilishi o'zgarmaydi; 5) baza holatini faqat CEO ko'radi.
//   node tekshiruv/baza.js
'use strict';
const { spawn } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'); const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-bz-')), PORT = 6800 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const post = async (a, b, ck = '') => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) }); let j = {}; try { j = await r.json(); } catch { }
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; return { s: r.status, j, yx: (sc.find(x => /^yx=/.test(x)) || '').split(';')[0] }; };
let P = null, LOG = '';
const DBF = path.join(DIR, 'data', 'yx.db');
const tuzilish = () => { const d = new DatabaseSync(DBF, { readOnly: true }); const r = { sx: JSON.stringify(d.prepare("SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name").all()), mg: JSON.stringify(d.prepare('SELECT id,at FROM migrations ORDER BY id').all()) }; d.close(); return r; };
(async () => {
  try {
    fs.mkdirSync(path.join(DIR, 'public'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js')); fs.writeFileSync(path.join(DIR, 'public', 'index.html'), '<title>x</title>');
    const env = { ...process.env, DATA_DIR: path.join(DIR, 'data'), PORT: String(PORT), NO_BOT: '1' };
    const start = async () => { LOG = ''; P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env }); P.stdout.on('data', d => LOG += d); P.stderr.on('data', d => LOG += d);
      for (let i = 0; i < 100; i++) { await wait(150); if (P.exitCode !== null) throw new Error('server ishga tushmadi: ' + LOG.slice(-400)); try { const r = await fetch(B + '/api/me', { method: 'POST' }); if (r.status) return; } catch { } } throw new Error('server javob bermadi'); };
    const stop = async () => { if (!P || P.exitCode !== null) return; const e = new Promise(r => P.once('exit', r)); P.kill(); await Promise.race([e, wait(10000)]); };
    await start(); const log1 = LOG; await stop();
    const t1 = tuzilish();
    ok(/Migratsiya bajarildi/.test(log1), 'birinchi ishga tushishda migratsiyalar bajarildi');
    // to'ldirish: 2 maktab, sinflar, o'quvchilar va ularga bog'liq hamma narsa
    { const d = new DatabaseSync(DBF); d.exec('PRAGMA foreign_keys=OFF; BEGIN'); const now = new Date().toISOString(); let sid = 0;
      for (let m = 1; m <= 2; m++) { d.prepare('INSERT INTO schools(id,num,name) VALUES(?,?,?)').run(m, 100 + m, 'Maktab ' + m);
        for (let c = 1; c <= 2; c++) { const cid = m * 10 + c; d.prepare('INSERT INTO classes(id,school_id,name,grade,teacher_name,teacher_phone) VALUES(?,?,?,?,?,?)').run(cid, m, (c + 1) + '-A', c + 1, 'Ustoz ' + cid, '9077700' + cid);
          for (let k = 0; k < 5; k++) { sid++; d.prepare('INSERT INTO students(id,class_id,name,phone,active,created_at) VALUES(?,?,?,?,1,?)').run(sid, cid, 'Bola ' + sid, '90' + (1000000 + sid), now);
            d.prepare('INSERT INTO student_phones(student_id,phone) VALUES(?,?)').run(sid, '91' + (1000000 + sid));
            d.prepare("INSERT INTO yol_prog(student_id,data,at) VALUES(?,'{}',?)").run(sid, now); } } }
      for (const t of [1, 2]) { d.prepare('INSERT INTO tests(id,name,status) VALUES(?,?,?)').run(t, 'Imtihon ' + t, 'tekshiruv'); d.prepare("INSERT INTO keys(test_id,grade,key) VALUES(?,2,'ABCDA')").run(t);
        for (let s = 1; s <= sid; s++) d.prepare('INSERT INTO results(test_id,student_id,absent,mode,answers,bits,score,qn,at) VALUES(?,?,0,?,?,?,?,?,?)').run(t, s, 'harf', 'ABCDA', '10101', 3, 5, now);
        for (let s = 1; s <= 6; s++) d.prepare('INSERT INTO certificates(code,test_id,student_id,at) VALUES(?,?,?,?)').run('YX-' + t + '-' + s, t, s, now); }
      d.exec('COMMIT'); d.close(); }
    await start(); const log2 = LOG;
    ok(!/Migratsiya bajarildi/.test(log2), 'ikkinchi ishga tushishda migratsiyalar QAYTA bajarilmadi');
    const t2 = tuzilish(); ok(t2.sx === t1.sx && t2.mg === t1.mg, 'qayta ishga tushganda baza tuzilishi va migratsiya daftari o‘zgarmadi');
    const PIN = fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim(); const ceo = (await post('login', { phone: '909999999', pin: PIN })).yx;
    const rp = (await post('pin.issue', { kind: 'rahbar', ref: 11 }, ceo)).j.pin, rah = (await post('login', { phone: '907770011', pin: rp })).yx;
    ok(ceo && rah && (await post('baza.tekshir', {}, rah)).s === 403 && (await post('baza.tekshir', {})).s === 401, 'baza holatini faqat CEO ko‘radi (boshqalarga 403, kirmaganga 401)');
    const kor = async nom => { const h = (await post('baza.tekshir', {}, ceo)).j; ok(h.butun && h.fk_buzilgan === 0 && h.egasiz.length === 0, nom + (h.egasiz.length ? ': ' + JSON.stringify(h.egasiz) : '')); return h; };
    const h0 = await kor('boshida: baza butun, egasiz yozuv yo‘q');
    ok(h0.fk_yoqilgan && h0.jurnal === 'wal', 'bog‘lanish nazorati yoqilgan, jurnal WAL rejimida');
    ok(h0.indekssiz.length === 0, 'har bog‘lanish ustunida indeks bor' + (h0.indekssiz.length ? ': yo‘q — ' + h0.indekssiz.join(', ') : ''));
    ok(h0.bog >= 40 && h0.migratsiyalar.length >= 17 && h0.jadvallar >= 60, `ro‘yxatda ${h0.bog} bog‘lanish, ${h0.migratsiyalar.length} migratsiya, ${h0.jadvallar} jadval, ${h0.indekslar} indeks`);
    ok(!/"(name|phone|ism|telefon)"/.test(JSON.stringify(h0)), 'javobda ism va telefon yo‘q (faqat sonlar)');
    // o'chirish va qaytarish
    await post('student.delete', { id: 1 }, ceo); await kor('o‘quvchi savatga tushdi: egasiz yozuv yo‘q');
    let tr = (await post('trash.list', {}, ceo)).j.rows; await post('trash.purge', { id: tr.find(r => r.kind === 'student').id }, ceo); await kor('o‘quvchi butunlay o‘chirildi: natija, sertifikat, raqam, yo‘l yozuvlari egasiz qolmadi');
    ok((await post('class.delete', { id: 12, confirm: '3-A' }, ceo)).s === 200, 'sinf o‘chirildi'); await kor('sinf o‘chirildi: egasiz yozuv yo‘q');
    tr = (await post('trash.list', {}, ceo)).j.rows; ok((await post('trash.restore', { id: tr.find(r => r.kind === 'class').id }, ceo)).s === 200, 'sinf savatdan qaytarildi'); const h1 = await kor('sinf qaytdi: egasiz yozuv yo‘q');
    { const d = new DatabaseSync(DBF, { readOnly: true }); ok(d.prepare('SELECT count(*) n FROM students WHERE class_id=12').get().n === 5 && d.prepare('SELECT count(*) n FROM results WHERE student_id IN (SELECT id FROM students WHERE class_id=12)').get().n === 10, 'qaytgan sinfning 5 o‘quvchisi va 10 natijasi joyida'); d.close(); }
    ok((await post('school.delete', { id: 2, confirm: '102' }, ceo)).s === 200, 'maktab o‘chirildi'); await kor('maktab o‘chirildi: egasiz yozuv yo‘q');
    tr = (await post('trash.list', {}, ceo)).j.rows; ok((await post('trash.restore', { id: tr.find(r => r.kind === 'school').id }, ceo)).s === 200, 'maktab savatdan qaytarildi'); await kor('maktab qaytdi: egasiz yozuv yo‘q');
    ok((await post('test.delete', { id: 2, confirm: 'o‘chirish' }, ceo)).s === 200, 'imtihon o‘chirildi'); await kor('imtihon o‘chirildi: egasiz yozuv yo‘q');
    tr = (await post('trash.list', {}, ceo)).j.rows; ok((await post('trash.restore', { id: tr.find(r => r.kind === 'test').id }, ceo)).s === 200, 'imtihon savatdan qaytarildi'); await kor('imtihon qaytdi: egasiz yozuv yo‘q');
    { const d = new DatabaseSync(DBF, { readOnly: true }); ok(d.prepare('SELECT count(*) n FROM results').get().n === 38 && d.prepare('SELECT count(*) n FROM certificates').get().n === 10, 'hamma qaytarishdan keyin: 38 natija va 10 sertifikat (faqat butunlay o‘chirilgan 1 bolaniki yo‘q)'); d.close(); }
    // egasiz yozuv paydo bo'lsa — tekshiruv uni ko'rsatadi (tekshiruvning o'zi ishlashi)
    await stop(); { const d = new DatabaseSync(DBF); d.exec('PRAGMA foreign_keys=OFF'); d.prepare("INSERT INTO student_phones(student_id,phone) VALUES(99999,'900000000')").run(); d.close(); } await start();
    const c2 = (await post('login', { phone: '909999999', pin: PIN })).yx || ceo; const h2 = (await post('baza.tekshir', {}, c2)).j;
    ok(h2.egasiz.length === 1 && h2.egasiz[0].jadval === 'student_phones' && h2.egasiz[0].son === 1, 'ataylab qo‘yilgan egasiz yozuvni tekshiruv topdi');
  } catch (e) { xato++; console.log('  XATO (istisno): ' + (e && e.stack || e)); }
  finally { try { if (P && P.exitCode === null) P.kill(); } catch { } try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } }
  console.log(xato ? `NATIJA: ${xato} ta xato` : 'NATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
