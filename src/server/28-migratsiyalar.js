'use strict';
// MODUL: 28-migratsiyalar. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const fs = require('node:fs');
const path = require('node:path');
const { BACKUPS, DATA, PORT, db } = require('./00-bosh');
const { all, chg, log, migrate, now, one, run, tx } = require('./01-baza-sxema');
const { PERMS, clsName, fixName, gradeOf, phone9, pinH, pinOchiq } = require('./02-yordamchi');
const { nameKey } = require('./05-maktab-sinf-oquvchi');
const { getSet, kidsOfPhone, misolTozalash, setSet } = require('./09-ota-ona-sozlama');
const { botManba } = require('./11-telegram-bot');
const { bogOrnat } = require('./12-sozlama-zaxira');
const { assignCerts } = require('./13-sertifikat-xabar');
const { server } = require('./27-http-server');
setInterval(() => { try { run('DELETE FROM sessions WHERE expires<?', now()); } catch {} }, 36e5);
// e'lon qilingan maktablar uchun sertifikatlar (eski holatda faqat yakunlanganda berilardi)
try { for (const a of all('SELECT test_id,school_id FROM announcements WHERE school_id>0')) assignCerts(a.test_id, a.school_id); } catch (e) { console.error('Sertifikat berishda xato:', e.message); }
// bazadagi eski ismlarni ham bir xil yozuvga keltirish (bir marta; fixName qoidasi o'zgarsa — yangi nom bilan yana bir marta)
// Siroj qoidasi (17.11.2026): bazani o'zgartirishdan oldin zaxira nusxa olinadi — "Zaxira nusxa" sahifasida ko'rinadi
migrate('2026-11-17-06-manba', () => {
  // sinf rahbari qo'shgan bolalar tarixdan topiladi ('oquvchi.qoshish', ustoz:true). Faqat belgi qo'yiladi, hech narsa o'chmaydi.
  let n = 0; for (const r of all("SELECT detail FROM audit WHERE action='oquvchi.qoshish'")) { try { const d = JSON.parse(r.detail); if (d && d.ustoz && d.id) n += Number(run("UPDATE students SET manba='rahbar' WHERE id=? AND COALESCE(manba,'')=''", d.id).changes || 0); } catch { } }
  return { rahbar: n };
});
migrate('2026-11-17-05-tarix-toldirish', () => {
  // 15–17-noyabrda sayt yangilanishi bilan qilingan muhim ishlar tarixga yozilmagan edi (Siroj, 17.11.2026) — shu yerda yoziladi
  const ins = (at, action, d) => run('INSERT INTO audit(at,user_id,action,detail) VALUES(?,?,?,?)', at, 0, action, JSON.stringify(d));
  const n = [];
  ins('2026-11-16T11:20:00.000Z', 'baza.tozalash', { name: 'Claude tuzgan misollar, darslar va tushuntirishlar saytdan o‘chirildi (CEO buyrug‘i bilan)' }); n.push(1);
  ins('2026-11-17T00:12:00.000Z', 'baza.tozalash', { name: 'Asosiy misollar bazasi bo‘shatildi (CEO buyrug‘i bilan)' });
  ins('2026-11-17T00:30:00.000Z', 'baza.tozalash', { name: 'Bazadagi hamma misollar o‘chirildi, nusxasi serverda saqlandi (CEO buyrug‘i bilan)' });
  const m = db.prepare("SELECT at,info FROM migrations WHERE id='2026-11-17-04-jamoa-sardor'").get();
  if (m) { let i = {}; try { i = JSON.parse(m.info || '{}'); } catch { }
    if (i.chiqarildi) ins(m.at, 'jamoa.chiqarish', { name: 'Claude tekshiruv (CEO buyrug‘i bilan)' });
    if (i.sardor) ins(m.at, 'jamoa.huquq', { name: 'Abdurashidov G‘ulomjon: jamoa sardori qilindi (CEO buyrug‘i bilan)' }); }
  return { yozildi: one('SELECT count(*) n FROM audit WHERE user_id=0 AND action IN (?,?,?)', 'baza.tozalash', 'jamoa.chiqarish', 'jamoa.huquq').n };
});
let zaxiraOk = true;
try {
  if (!db.prepare('SELECT 1 FROM migrations WHERE id=?').get('2026-11-17-04-jamoa-sardor')) {
    fs.mkdirSync(BACKUPS, { recursive: true });
    const safe = path.join(BACKUPS, `oldin-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.db`); db.exec(`VACUUM INTO '${safe.replace(/'/g, "''")}'`);
  }
} catch (e) { zaxiraOk = false; console.error('Migratsiyadan oldingi zaxira olinmadi, o‘zgarish keyingi ishga tushishga qoldirildi:', e.message); }
if (zaxiraOk) migrate('2026-11-17-04-jamoa-sardor', () => {
  // Siroj 17.11.2026: Abdurashidov G‘ulomjon — jamoa sardori; «Claude tekshiruv» hisobi jamoadan chiqariladi
  const o = { sardor: 0, chiqarildi: 0 };
  for (const x of all("SELECT id,name,perms FROM users WHERE role='jamoa' AND active=1")) {
    const n = String(x.name || '').toLowerCase().replace(/[`‘’'ʻʼ]/g, '');
    if (n.includes('abdurashidov') && n.includes('gulomjon')) {
      const p = {}; for (const k of PERMS) p[k] = true;
      p.sardor = true; p.kuzatuvchi = false; run('UPDATE users SET perms=? WHERE id=?', JSON.stringify(p), x.id); o.sardor++;
    }
    if (n.replace(/\s+/g, ' ').trim() === 'claude tekshiruv') { run('UPDATE users SET active=0,pin=NULL WHERE id=?', x.id); run('DELETE FROM sessions WHERE user_id=?', x.id); o.chiqarildi++; }
  }
  return o;
});
// ---- 24.11.2026 kod auditi: PIN'lar xeshga o'tadi, telefonlar bir xil yozuvga keladi (indeks bilan qidirish uchun). Oldidan zaxira nusxa.
if (!db.prepare('SELECT 1 FROM migrations WHERE id=?').get('2026-11-24-01-pin-xesh')) {
  try { fs.mkdirSync(BACKUPS, { recursive: true }); const f = path.join(BACKUPS, `oldin-pin-xesh-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.db`); db.exec(`VACUUM INTO '${f.replace(/'/g, "''")}'`); fs.chmodSync(f, 0o600); }
  catch (e) { console.error('PIN xesh migratsiyasidan oldingi zaxira olinmadi:', e.message); }
}
migrate('2026-11-24-01-pin-xesh', () => {
  let n = 0; for (const r of all("SELECT id,pin FROM users WHERE pin IS NOT NULL")) if (pinOchiq(r.pin)) { run('UPDATE users SET pin=? WHERE id=?', pinH(r.pin), r.id); n++; }
  return { xeshlandi: n };
});
migrate('2026-11-24-02-telefon-yozuvi', () => {
  const o = {}; const fix = (tb, col, key) => { let n = 0; for (const r of all(`SELECT ${key} k,${col} v FROM ${tb} WHERE ${col} IS NOT NULL AND ${col}<>''`)) { const p = phone9(r.v); if (p && p !== r.v) { run(`UPDATE ${tb} SET ${col}=? WHERE ${key}=?`, p, r.k); n++; } } o[tb + '.' + col] = n; };
  fix('students', 'phone', 'id'); fix('users', 'phone', 'id'); fix('classes', 'teacher_phone', 'id'); fix('schools', 'director_phone', 'id');
  let n = 0; for (const r of all('SELECT rowid k,phone v FROM student_phones')) { const p = phone9(r.v); if (p && p !== r.v) { run('UPDATE OR IGNORE student_phones SET phone=? WHERE rowid=?', p, r.k); n++; } } o['student_phones.phone'] = n;
  return o;
});
for (const q of ['students(phone)', 'student_phones(phone)', 'classes(teacher_phone)', 'schools(director_phone)', 'utests(class_id)', 'itests(school_id)', 'threads(class_id)', 'threads(user_id)', 'certificates(student_id)', 'audit(action)', 'threads(student_id)', 'notes(student_id)', 'obuna_sorov(student_id)', 'tg_requests(student_id)', 'tg_requests(class_id)', 'iresults(student_id)', 'ex_answers(student_id)', 'exercises(user_id)', 'itests(class_id)', 'announcements(school_id)', 'push_subs(user_id)', 'approvals(user_id)']) // 01.12.2026: ko'p so'raladigan ustunlar (faqat tezlik; ma'lumot o'zgarmaydi)
  try { db.exec(`CREATE INDEX IF NOT EXISTS ix_${q.replace(/\W+/g, '_')} ON ${q}`); } catch (e) { }
// Siroj (25.11.2026): o'quvchi telefon raqamini biz kiritmaymiz. Excel ro'yxatdan kelgan "tekshirilmagan" raqamlar va
// Telegram botdan KELMAGAN (qo'lda yoki fayldan yozilgan) hamma raqam o'chiriladi. Botdan kelgani = ota-ona botga o'z raqamini
// tugma bilan yuborgan (tg_users). Shu bilan hech bir bolasi qolmagan ota-ona kabineti yopiladi. students.import telefon ustunini o'qimaydi.
migrate('2026-11-25-01-botdan-kelmagan-telefonlar', () => {
  const bot = new Set(all('SELECT phone FROM tg_users').map(r => phone9(r.phone)).filter(Boolean));
  const o = { taxmin: chg('DELETE FROM phone_hints'), asosiy: 0, qoshimcha: 0, ota_yopildi: 0 };
  for (const s of all("SELECT id,phone FROM students WHERE phone IS NOT NULL AND phone<>''"))
    if (!bot.has(phone9(s.phone))) { run("UPDATE students SET phone='' WHERE id=?", s.id); o.asosiy++; }
  for (const r of all('SELECT student_id,phone FROM student_phones'))
    if (!bot.has(phone9(r.phone))) { run('DELETE FROM student_phones WHERE student_id=? AND phone=?', r.student_id, r.phone); o.qoshimcha++; }
  for (const x of all("SELECT id,phone FROM users WHERE role='ota' AND active=1"))
    if (!kidsOfPhone(phone9(x.phone)).length) { run('UPDATE users SET active=0 WHERE id=?', x.id); run('DELETE FROM sessions WHERE user_id=?', x.id); o.ota_yopildi++; }
  return o;
});
migrate('2026-11-17-03-ismlar-yozuvi', () => {
  let fixed = 0;
  {
    for (const r of all('SELECT id,name FROM students')) { const n = fixName(r.name, 120); if (n !== r.name) { run('UPDATE students SET name=? WHERE id=?', n, r.id); fixed++; } }
    for (const r of all("SELECT id,teacher_name FROM classes WHERE teacher_name<>''")) { const n = fixName(r.teacher_name); if (n !== r.teacher_name) { run('UPDATE classes SET teacher_name=? WHERE id=?', n, r.id); fixed++; } }
    for (const r of all("SELECT id,director_name FROM schools WHERE director_name<>''")) { const n = fixName(r.director_name); if (n !== r.director_name) { run('UPDATE schools SET director_name=? WHERE id=?', n, r.id); fixed++; } }
    for (const r of all("SELECT id,name FROM users WHERE name<>''")) { const n = fixName(r.name, 120); if (n !== r.name) { run('UPDATE users SET name=? WHERE id=?', n, r.id); fixed++; } }
    for (const r of all("SELECT id,name FROM schools WHERE name LIKE '%<%' OR name LIKE '%>%'")) { run('UPDATE schools SET name=? WHERE id=?', r.name.replace(/[<>]/g, ''), r.id); fixed++; }
  }
  return { tuzatildi: fixed };
});
// ---- bir martalik: shu yangilanishgacha bo'lgan imtihonlar eski tizimda qoladi (natijalari o'zgarmaydi).
// Agar oldingi versiya natijalarni 100 ballikka o'tkazgan bo'lsa — ular asl holiga qaytariladi (to'g'ri javoblar soni saqlangan).
if (getSet('scoring_v2') !== '1') {
  tx(() => {
    run("UPDATE tests SET scoring='eski' WHERE scoring IS NULL OR scoring=''");
    let n = 0;
    if (getSet('ball100') === '1') {
      n += Number(run('UPDATE results SET score=ok, qn=nq WHERE qn=100 AND absent=0 AND ok IS NOT NULL AND nq IS NOT NULL').changes);
      run('UPDATE results SET qn=COALESCE(nq,20) WHERE qn=100 AND (absent=1 OR score IS NULL)');
    }
    setSet('scoring_v2', '1'); log(null, 'ball_tizimi.eski_imtihonlar', { qaytarilgan_natijalar: n });
  });
}
misolTozalash(); // hamma jadvallar yaratilgandan keyin (17.11.2026 tozalash)
try { const v = getSet('misollar_tozalandi_2026_11_17'); if (v) db.prepare('INSERT OR IGNORE INTO migrations(id,at,info) VALUES(?,?,?)').run('2026-11-17-00-misollar-tozalandi', now(), v); } catch (e) { }
// zaxiradan tiklangan bo'lsa — tarixga yozib qo'yish (tiklangan bazaning o'ziga)
try {
  const mf = path.join(DATA, 'restored.json');
  if (fs.existsSync(mf)) { const m = JSON.parse(fs.readFileSync(mf, 'utf8')); setSet('restored', JSON.stringify(m)); log(one('SELECT id FROM users WHERE id=?', m.by) ? m.by : null, 'zaxira.tiklandi', m); fs.unlinkSync(mf); }
} catch (e) { console.error('restored.json:', e.message); }
// So'rov rejalashtiruvchisi jadvallar haqida bilsin (24.11 yuklama sinovi): statistikasiz SQLite ba'zan "role" indeksini tanlab,
// 120 000 ota-onani o'qib chiqardi. analysis_limit — har jadvaldan namuna (tez, bazani o'zgartirmaydi, faqat sqlite_stat1 yoziladi).
try { db.exec('PRAGMA analysis_limit=1000; PRAGMA optimize=0x10002;'); } catch (e) { console.error('optimize', e.message); }
setInterval(() => { try { db.exec('PRAGMA optimize'); } catch (e) { } }, 6 * 36e5).unref();
// ---- 27.11.2026: kirillda yozilgan HAMMA ism lotinga o'tkaziladi (Siroj: "kirilcha degan narsa yo'q"). Eski yozuv kirill_eski jadvalida
// saqlanadi (ortga qaytarish yoki keyin boshqa alifboga o'tkazish uchun). Sinf nomi ("2-Б") faqat o'sha maktabda lotin nomli ("2-B") sinf
// bo'lmasa o'zgartiriladi; to'qnashganlari soni info'da (to'qnash_sinf) — ular qo'lda birlashtiriladi.
db.exec('CREATE TABLE IF NOT EXISTS kirill_eski(tbl TEXT, id INTEGER, col TEXT, old TEXT, at TEXT)');
migrate('2026-11-27-01-kirill-lotin', () => {
  const o = { jami: 0 }, at = now(), K = "GLOB '*[А-яЁёЎўҚқҒғҲҳ]*'";
  const ol = (t, c, max, w = '') => {
    let n = 0;
    for (const r of all(`SELECT id, ${c} v FROM ${t} WHERE ${c} ${K}${w}`)) {
      const v = fixName(r.v, max); if (v === r.v) continue;
      run(`UPDATE ${t} SET ${c}=? WHERE id=?`, v, r.id); run('INSERT INTO kirill_eski(tbl,id,col,old,at) VALUES(?,?,?,?,?)', t, r.id, c, r.v, at); n++;
    }
    if (n) o[t + '.' + c] = n; o.jami += n;
  };
  ol('students', 'name', 120); ol('students', 'patronymic', 120); ol('users', 'name', 120);
  ol('classes', 'teacher_name', 200); ol('schools', 'director_name', 200);
  ol('royxat', 'fam', 40); ol('royxat', 'ism', 40); ol('royxat', 'pat', 60); ol('tg_requests', 'child', 200); ol('obunalar', 'ism', 200);
  let sn = 0, tq = 0;
  for (const c of all(`SELECT id, school_id, name FROM classes WHERE name ${K}`)) {
    const v = clsName(c.name); if (!v || v === c.name) continue;
    if (one('SELECT 1 FROM classes WHERE school_id=? AND name=? AND id<>?', c.school_id, v, c.id)) { tq++; continue; }
    run('UPDATE classes SET name=? WHERE id=?', v, c.id); run('INSERT INTO kirill_eski(tbl,id,col,old,at) VALUES(?,?,?,?,?)', 'classes', c.id, 'name', c.name, at); sn++;
  }
  o.sinf = sn; if (tq) o.toqnash_sinf = tq;
  // namuna uchun: o'zgargan 10 ta o'quvchi ismi (eski → yangi)
  o.namuna = all("SELECT k.old, s.name FROM kirill_eski k JOIN students s ON s.id=k.id WHERE k.tbl='students' AND k.col='name' AND k.at=? LIMIT 10", at).map(r => r.old + ' → ' + r.name);
  return o;
});

// ---- 27.11.2026: kirillda yozilgani sabab bot ochib yuborgan ortiqcha sinf va ortiqcha bola (Siroj: "boshqa sinf ochilib boshqa bola bo'lgan").
// 1) "2-Б" sinfidagi hamma narsa shu maktabdagi "2-B" ga ko'chadi, bo'shagan kirill sinf o'chiriladi.
// 2) Botda o'zi yozilgan bola (ozi=1, ismi kirillda bo'lgan yoki kirill sinfda turgan) shu sinfda AYNAN shu ismli ro'yxatdagi bola bilan bitta qilinadi: raqam, otasining ismi, jinsi,
//    o'quv yo'li ro'yxatdagi bolaga o'tadi, ortiqcha nusxa yopiladi. Ro'yxatdagi bolada BOSHQA raqam bo'lsa yoki ortiqchasida ball bo'lsa — tegilmaydi (qolda).
migrate('2026-11-27-02-kirill-sinf-birlashtirish', () => {
  const o = { sinf_kochdi: 0, sinf_ochdi: 0, bola_kochdi: 0, birlashdi: 0, qolda: 0, ismlar: [] }, K = "GLOB '*[А-яЁёЎўҚқҒғҲҳ]*'";
  // faqat kirill sabab paydo bo'lganlar: ismi kirillda yozilgan yoki kirill sinfda turgan bolalar
  const kir = new Set(all("SELECT id FROM kirill_eski WHERE tbl='students' AND col='name'").map(r => r.id));
  for (const c of all(`SELECT id, school_id, name, teacher_name, teacher_phone FROM classes WHERE name ${K}`)) {
    const L = one('SELECT * FROM classes WHERE school_id=? AND name=? AND id<>?', c.school_id, clsName(c.name), c.id); if (!L) continue;
    for (const x of all('SELECT id FROM students WHERE class_id=?', c.id)) kir.add(x.id);
    o.bola_kochdi += Number(run('UPDATE students SET class_id=? WHERE class_id=?', L.id, c.id).changes);
    run('UPDATE tg_requests SET class_id=? WHERE class_id=?', L.id, c.id); run('UPDATE threads SET class_id=? WHERE class_id=?', L.id, c.id);
    if (!one("SELECT 1 FROM users WHERE role='rahbar' AND class_id=? AND active=1", L.id)) run('UPDATE users SET class_id=? WHERE class_id=?', L.id, c.id);
    if (!L.teacher_name && c.teacher_name) run('UPDATE classes SET teacher_name=?,teacher_phone=? WHERE id=?', c.teacher_name, c.teacher_phone || '', L.id);
    o.sinf_kochdi++;
    try { if (!one('SELECT 1 FROM users WHERE class_id=?', c.id)) { run('DELETE FROM classes WHERE id=?', c.id); o.sinf_ochdi++; } } catch (e) { }
  }
  for (const d of all('SELECT * FROM students WHERE ozi=1 AND active=1')) {
    if (!kir.has(d.id)) continue;
    const k = all('SELECT * FROM students WHERE class_id=? AND active=1 AND id<>? AND coalesce(ozi,0)=0', d.class_id, d.id).filter(x => nameKey(x.name) === nameKey(d.name));
    if (k.length !== 1) continue; const t = k[0];
    const tp = phone9(t.phone), dp = phone9(d.phone);
    if ((tp && dp && tp !== dp) || one('SELECT 1 FROM results WHERE student_id=? AND absent=0', d.id)) { o.qolda++; continue; }
    run("UPDATE students SET phone=CASE WHEN coalesce(phone,'')='' THEN ? ELSE phone END, patronymic=CASE WHEN coalesce(patronymic,'')='' THEN ? ELSE patronymic END, jins=CASE WHEN coalesce(jins,'')='' THEN ? ELSE jins END WHERE id=?", d.phone || '', d.patronymic || '', d.jins || '', t.id);
    run('INSERT OR IGNORE INTO student_phones(student_id,phone) SELECT ?,phone FROM student_phones WHERE student_id=?', t.id, d.id); run('DELETE FROM student_phones WHERE student_id=?', d.id);
    for (const tb of ['yol_prog', 'kj_prog']) { try { run(`UPDATE OR IGNORE ${tb} SET student_id=? WHERE student_id=?`, t.id, d.id); } catch (e) { } }
    for (const tb of ['obunalar', 'obuna_sorov', 'threads', 'tg_requests']) { try { run(`UPDATE ${tb} SET student_id=? WHERE student_id=?`, t.id, d.id); } catch (e) { } }
    run('UPDATE students SET active=0 WHERE id=?', d.id); botManba(t.id);
    log(null, 'oquvchi.birlashtirish', { keep: t.id, drop: d.id, name: t.name, sabab: 'kirill' }); o.birlashdi++; o.ismlar.push(t.name);
  }
  return o;
});

// ---- 27.11.2026 (3): 01-migratsiya kirill "2-В" ni "2-V" deb o'girgan edi, ota-ona esa "2-B" ni nazarda tutgan (Siroj). O'shanday sinflar
// endi ko'rinish bo'yicha o'giriladi; shu maktabda o'sha nomli sinf bo'lsa unga qo'shiladi, botda yozilgan bola ro'yxatdagisiga ulanadi.
migrate('2026-11-27-03-kirill-sinf-harfi', () => {
  const o = { qayta_nom: 0, qoshildi: 0, birlashdi: 0, qolda: 0, ismlar: [] }, kir = new Set();
  for (const k of all("SELECT id, old FROM kirill_eski WHERE tbl='classes' AND col='name'")) {
    const c = one('SELECT * FROM classes WHERE id=?', k.id); if (!c) continue;
    const v = clsName(k.old); if (!v || v === c.name) continue;
    const L = one('SELECT * FROM classes WHERE school_id=? AND name=? AND id<>?', c.school_id, v, c.id);
    if (!L) { run('UPDATE classes SET name=?, grade=? WHERE id=?', v, gradeOf(v), c.id); o.qayta_nom++; continue; }
    for (const x of all('SELECT id FROM students WHERE class_id=?', c.id)) kir.add(x.id);
    run('UPDATE students SET class_id=? WHERE class_id=?', L.id, c.id);
    run('UPDATE tg_requests SET class_id=? WHERE class_id=?', L.id, c.id); run('UPDATE threads SET class_id=? WHERE class_id=?', L.id, c.id);
    if (!one("SELECT 1 FROM users WHERE role='rahbar' AND class_id=? AND active=1", L.id)) run('UPDATE users SET class_id=? WHERE class_id=?', L.id, c.id);
    if (!L.teacher_name && c.teacher_name) run('UPDATE classes SET teacher_name=?,teacher_phone=? WHERE id=?', c.teacher_name, c.teacher_phone || '', L.id);
    try { if (!one('SELECT 1 FROM users WHERE class_id=?', c.id)) run('DELETE FROM classes WHERE id=?', c.id); } catch (e) { }
    o.qoshildi++;
  }
  for (const r of all("SELECT id FROM kirill_eski WHERE tbl='students' AND col='name'")) kir.add(r.id);
  for (const d of all('SELECT * FROM students WHERE ozi=1 AND active=1')) {
    if (!kir.has(d.id)) continue;
    const k = all('SELECT * FROM students WHERE class_id=? AND active=1 AND id<>? AND coalesce(ozi,0)=0', d.class_id, d.id).filter(x => nameKey(x.name) === nameKey(d.name));
    if (k.length !== 1) continue; const t = k[0];
    const tp = phone9(t.phone), dp = phone9(d.phone);
    if ((tp && dp && tp !== dp) || one('SELECT 1 FROM results WHERE student_id=? AND absent=0', d.id)) { o.qolda++; continue; }
    run("UPDATE students SET phone=CASE WHEN coalesce(phone,'')='' THEN ? ELSE phone END, patronymic=CASE WHEN coalesce(patronymic,'')='' THEN ? ELSE patronymic END, jins=CASE WHEN coalesce(jins,'')='' THEN ? ELSE jins END WHERE id=?", d.phone || '', d.patronymic || '', d.jins || '', t.id);
    run('INSERT OR IGNORE INTO student_phones(student_id,phone) SELECT ?,phone FROM student_phones WHERE student_id=?', t.id, d.id); run('DELETE FROM student_phones WHERE student_id=?', d.id);
    for (const tb of ['yol_prog', 'kj_prog']) { try { run(`UPDATE OR IGNORE ${tb} SET student_id=? WHERE student_id=?`, t.id, d.id); } catch (e) { } }
    for (const tb of ['obunalar', 'obuna_sorov', 'threads', 'tg_requests']) { try { run(`UPDATE ${tb} SET student_id=? WHERE student_id=?`, t.id, d.id); } catch (e) { } }
    run('UPDATE students SET active=0 WHERE id=?', d.id); botManba(t.id);
    log(null, 'oquvchi.birlashtirish', { keep: t.id, drop: d.id, name: t.name, sabab: 'kirill' }); o.birlashdi++; o.ismlar.push(t.name);
  }
  return o;
});

// ---- 28.11.2026 (Siroj: "kechagi bola qani?"): botda o'zi yozilib, ro'yxatdagi yozuviga ulangan bolalar (kirill birlashtirish, "Shu sizmi?",
// sinf rahbari tasdig'i) "imtihon orqali" deb sanalib, Platforma bo'limidan chiqib qolgan edi. Ularga manba='bot' qo'yiladi (faqat manbasi bo'sh bo'lsa).
migrate('2026-11-28-01-botdan-ulangan-manba', () => {
  const ids = new Set();
  for (const r of all("SELECT action, detail FROM audit WHERE action IN ('bot.boglash','bot.tasdiq','oquvchi.birlashtirish')")) {
    try { const d = JSON.parse(r.detail) || {}; const id = r.action === 'oquvchi.birlashtirish' ? (d.sabab === 'kirill' ? d.keep : 0) : d.student_id; if (+id > 0) ids.add(+id); } catch (e) { }
  }
  let n = 0; const ism = [];
  for (const id of ids) if (Number(botManba(id).changes)) { n++; const s = one('SELECT name FROM students WHERE id=?', id); if (s && ism.length < 20) ism.push(s.name); }
  return { tekshirildi: ids.size, platformaga: n, ismlar: ism };
});

// Avtomatik sinov uchun namuna (faqat YX_MIG_SINOV=1 bilan): ruxsat kutadigan migratsiya mexanizmini tekshirish (tekshiruv/baza.js)
// (01.12.2026, mustaqil audit) Javob manbasi: ilgari server tekshirgan javob `mq-` bilan boshlanadigan kodidan tanilardi. Endi alohida ustun (manba='srv').
// Eski qatorlarga belgi faqat SERVER yoza olgan ma'lumot bo'yicha qo'yiladi: `qolip` ustunini sahifa (jv.yoz) hech qachon to'ldira olmagan.
// Mavjud qiymatlar o'zgarmaydi, hech narsa o'chirilmaydi — faqat yangi (bo'sh) ustun to'ldiriladi; tarixiy test natijalari va pasport saqlanadi.
migrate('2026-12-01-01-javob-manbasi', () => { const x = run("UPDATE javoblar SET manba='srv' WHERE manba IS NULL AND cid LIKE 'mq-%' AND qolip IS NOT NULL"); return { belgilandi: Number(x && x.changes) || 0 }; });
if (process.env.YX_MIG_SINOV === '1') migrate('0000-00-00-sinov-ruxsat', () => { setSet('mig_sinov', now()); return { sinov: 1 }; }, { ruxsat: true, izoh: 'Avtomatik sinov uchun namuna' });
// Bog'lanish qoidalari hamma jadval yaratilgandan keyin qo'yiladi (yoki o'chirilgan bo'lsa olib tashlanadi)
try { const n = bogOrnat(); if (n) console.log('Bog‘lanish qoidalari bazada: ' + n + ' ta bog‘lanish'); } catch (e) { console.error('Bog‘lanish qoidalari qo‘yilmadi:', e.message); }

server.listen(PORT, '127.0.0.1', () => console.log('Yosh Xorazmiylar: http://127.0.0.1:' + PORT));
