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
    const env = { ...process.env, DATA_DIR: path.join(DIR, 'data'), PORT: String(PORT), NO_BOT: '1', YX_BOG: '', YX_TEST: '', YX_MIG_SINOV: '' }; // avval qoidalarsiz (hozirgi asosiy sayt tartibi); qoidalar pastda alohida yoqiladi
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

    console.log('Bog‘lanish qoidalari bazaning o‘zida (sinov muhitida yoqilgan)');
    const sinab = sql => { const d = new DatabaseSync(DBF); try { d.prepare(sql).run(); return 'yozildi'; } catch (e) { return String(e.message); } finally { d.close(); } };
    await stop(); env.YX_BOG = '1'; env.YX_MIG_SINOV = '1'; await start();
    let c3 = (await post('login', { phone: '909999999', pin: PIN })).yx, h3 = (await post('baza.tekshir', {}, c3)).j;
    ok(h3.bog_qattiq === true && h3.bog_qoida === h3.bog * 2 && h3.bog >= 40, 'har bog‘lanishga bazada ikki qoida qo‘yilgan (' + h3.bog_qoida + ' ta qoida, ' + h3.bog + ' ta bog‘lanish)');
    ok(/bog‘lanish buzildi: student_phones\.student_id/.test(sinab("INSERT INTO student_phones(student_id,phone) VALUES(88888,'900000001')")), 'egasiz yozuv qo‘shib bo‘lmaydi: baza rad etadi');
    ok(/bog‘lanish buzildi: results\.student_id/.test(sinab('UPDATE results SET student_id=77777 WHERE id=(SELECT min(id) FROM results)')), 'mavjud yozuvni yo‘q o‘quvchiga bog‘lab bo‘lmaydi');
    ok(sinab("INSERT INTO student_phones(student_id,phone) VALUES((SELECT min(id) FROM students),'900000002')") === 'yozildi', 'to‘g‘ri bog‘langan yozuv odatdagidek qo‘shiladi');
    const m3 = (await post('school.save', { num: 55, name: 'Qoida maktab', director_name: 'Aliyev Direktor', director_phone: '905550001' }, c3)), k3 = (await post('class.save', { school_id: m3.j.id, name: '3-A', teacher_name: 'Aliyeva Ustoz', teacher_phone: '905550002' }, c3));
    ok(m3.s === 200 && k3.s === 200 && (await post('student.save', { class_id: k3.j.id, name: 'Qoidayev Bola', phone: '905550003' }, c3)).s === 200, 'sayt amallari qoidalar bilan ham ishlaydi (maktab, sinf, o‘quvchi qo‘shildi)');

    console.log('Ruxsat kutadigan migratsiya (asosiy sayt tartibi)');
    const MID = '0000-00-00-sinov-ruxsat', bormi = () => { const d = new DatabaseSync(DBF, { readOnly: true }); const r = { m: !!d.prepare('SELECT 1 FROM migrations WHERE id=?').get(MID), s: !!d.prepare("SELECT 1 FROM settings WHERE key='mig_sinov'").get(), rad: d.prepare("SELECT count(*) n FROM audit WHERE action='migratsiya.rad'").get().n, ok: d.prepare("SELECT count(*) n FROM audit WHERE action='migratsiya.ruxsat'").get().n }; d.close(); return r; };
    ok(h3.kutmoqda.length === 1 && h3.kutmoqda[0].id === MID && !bormi().m && !bormi().s && /ruxsat kutmoqda/.test(LOG), 'ma’lumotni o‘zgartiradigan migratsiya asosiy saytda o‘zi BAJARILMAYDI: ruxsat kutadi');
    ok((await post('migratsiya.ruxsat', { id: MID, confirm: MID, sir: PIN })).s === 401, 'saytga kirmagan odam ruxsat bera olmaydi');
    ok((await post('migratsiya.ruxsat', { id: MID, confirm: 'ha', sir: PIN }, c3)).s === 400 && (await post('migratsiya.ruxsat', { id: MID, confirm: MID }, c3)).s === 400 && !bormi().m, 'nomi aynan yozilmasa yoki parol qayta kiritilmasa bajarilmaydi');
    ok((await post('migratsiya.ruxsat', { id: MID, confirm: MID, sir: '000000' }, c3)).s === 400 && !bormi().m && bormi().rad === 1, 'noto‘g‘ri PIN bilan bajarilmaydi; urinish tarixga yoziladi');
    const nOld = fs.readdirSync(path.join(DIR, 'backups')).filter(x => x.startsWith('oldin-')).length, r3 = await post('migratsiya.ruxsat', { id: MID, confirm: MID, sir: PIN }, c3);
    ok(r3.s === 200 && bormi().m && bormi().s && bormi().ok === 1 && fs.readdirSync(path.join(DIR, 'backups')).filter(x => x.startsWith('oldin-')).length === nOld + 1 && fs.existsSync(path.join(DIR, 'backups', r3.j.nusxa)), 'CEO ruxsati bilan bajarildi: oldin nusxa olindi, jurnalga va tarixga yozildi');
    ok((await post('migratsiya.ruxsat', { id: MID, confirm: MID, sir: PIN }, c3)).s === 400 && (await post('baza.tekshir', {}, c3)).j.kutmoqda.length === 0, 'bajarilgan migratsiya ikkinchi marta bajarilmaydi');
    await stop(); { const d = new DatabaseSync(DBF); d.prepare('DELETE FROM migrations WHERE id=?').run(MID); d.prepare("DELETE FROM settings WHERE key='mig_sinov'").run(); d.close(); } env.YX_TEST = '1'; await start();
    ok(/Migratsiya bajarildi: 0000-00-00-sinov-ruxsat/.test(LOG) && bormi().m && bormi().s, 'sinov saytida (YX_TEST=1) shu migratsiya o‘zi bajariladi — asosiy saytdan oldin sinab ko‘riladi');
    await stop(); delete env.YX_TEST; delete env.YX_BOG; delete env.YX_MIG_SINOV; await start();
    { const d = new DatabaseSync(DBF, { readOnly: true }); ok(d.prepare("SELECT count(*) n FROM sqlite_master WHERE type='trigger' AND name LIKE 'bog%'").get().n === 0, 'qoidalar o‘chirilgan muhitda (hozirgi asosiy sayt tartibi) bazadan olib tashlanadi'); d.close(); }
  } catch (e) { xato++; console.log('  XATO (istisno): ' + (e && e.stack || e)); }
  finally { try { if (P && P.exitCode === null) P.kill(); } catch { } try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } }
  console.log(xato ? `NATIJA: ${xato} ta xato` : 'NATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
