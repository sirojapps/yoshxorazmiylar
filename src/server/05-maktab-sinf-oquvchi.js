'use strict';
// MODUL: 05-maktab-sinf-oquvchi. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const { db } = require('./00-bosh');
const { all, chg, log, migrate, now, one, run, tx } = require('./01-baza-sxema');
const { bad, can, clsName, fixName, gradeOf, isTeam, need, ownsSchool, phone9, schoolOfClass, schoolOfStudent, str } = require('./02-yordamchi');
const { cleanW, defW, finished, gradeLocked, keyFor, rescoreTest, varOf } = require('./03-imtihon-bali');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const bankUsed = (...a) => require('./08-imtihon-pin-jamoa-tarix').bankUsed(...a);
const checkPhone = (...a) => require('./09-ota-ona-sozlama').checkPhone(...a);
const kidsOfPhone = (...a) => require('./09-ota-ona-sozlama').kidsOfPhone(...a);
const mkNum = (...a) => require('./11-telegram-bot').mkNum(...a);
const rxFixRaqam = (...a) => require('./11-telegram-bot').rxFixRaqam(...a);
const rxSchool = (...a) => require('./11-telegram-bot').rxSchool(...a);
const demoIds = (...a) => require('./14-tuman-namuna-kabinet').demoIds(...a);
const jvQaytar = (...a) => require('./17-javoblar-daftari').jvQaytar(...a);
const jvYashir = (...a) => require('./17-javoblar-daftari').jvYashir(...a);
// ---------------------------------------------------------------- actions
const A = {};
// ---------------------------------------------------------------- avatarlar: tayyor rasm ('p:kalit') yoki o'z rasmi (kichik JPEG/PNG)
const kidPh = v => v && v.startsWith('data:') ? 'ph:' + v.length : ''; // bola surati alohida yuklanadi
function cleanAvatar(v, allowPhoto) {
  const s = String(v || ''); if (!s) return '';
  if (/^p:[a-z0-9_]{2,12}$/.test(s)) return s;
  if (allowPhoto && /^data:image\/(png|jpeg|webp);base64,/.test(s) && s.length <= 160000) return s;
  bad('Rasm juda katta yoki noto‘g‘ri');
}
// profil surati (01.11.2026 qarori): har kim faqat O'ZIGA, o'z xohishi bilan surat qo'ya oladi (ixtiyoriy); bolalarga (o'quvchilarga) surat qo'yilmaydi
// (o'quvchiga surat qo'yadigan amal yo'q — avval qo'yilganlari bir marta tozalanadi)
migrate('2026-11-17-02-oquvchi-surati', () => ({ oquvchi: chg("UPDATE students SET avatar='' WHERE avatar<>''") }));
try { db.exec("ALTER TABLE users ADD COLUMN avatar_consent_at TEXT"); } catch (e) { }
// Kelajak matematikasi: o'quvchi misoldagi xato haqida xabar beradi; jamoa "Xabarlar"da ko'radi (yangi / ko'rildi / tuzatildi)
db.exec("CREATE TABLE IF NOT EXISTS kj_xato(id INTEGER PRIMARY KEY, user_id INTEGER, who TEXT DEFAULT '', item TEXT DEFAULT '', q TEXT DEFAULT '', kind INTEGER DEFAULT 0, note TEXT DEFAULT '', st INTEGER DEFAULT 0, at TEXT)");
A['kj.xato'] = (u, b) => {
  const s = (v, n) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, n);
  const item = s(b.id, 80); if (!/^[a-z]+\/[a-z_]+\/[2-4]\/\d+$/.test(item)) bad('Noto‘g‘ri misol');
  if (one("SELECT count(*) n FROM kj_xato WHERE user_id=? AND at>?", u.id, new Date(Date.now() - 864e5).toISOString()).n >= 30) bad('Bugun juda ko‘p xabar yuborildi');
  run('INSERT INTO kj_xato(user_id,who,item,q,kind,note,st,at) VALUES(?,?,?,?,?,?,0,?)', u.id, s(b.who, 80), item, s(b.q, 200), Math.max(0, Math.min(4, +b.t || 0)), s(b.w, 200), now());
  return {};
};
A['kj.list'] = u => { need(isTeam(u)); return { rows: all('SELECT id,who,item,q,kind,note,st,at FROM kj_xato ORDER BY id DESC LIMIT 300') }; };
A['kj.st'] = (u, b) => { need(isTeam(u)); run('UPDATE kj_xato SET st=? WHERE id=?', Math.max(0, Math.min(2, +b.st || 0)), +b.id); return {}; };
// sinf rahbarining har bola haqidagi shaxsiy eslatmasi: faqat o'zi ko'radi (jamoa ham ko'rmaydi)
db.exec("CREATE TABLE IF NOT EXISTS rnotes(student_id INTEGER NOT NULL, user_id INTEGER NOT NULL, text TEXT DEFAULT '', at TEXT, PRIMARY KEY(student_id,user_id))");
A['rnote.save'] = (u, b) => {
  need(u.role === 'rahbar'); const st = one('SELECT id,class_id FROM students WHERE id=? AND active=1', +b.student_id);
  need(st && st.class_id === u.class_id, 'Faqat o‘z sinfingizdagi bola');
  const text = String(b.text ?? '').trim().slice(0, 2000);
  if (!text) run('DELETE FROM rnotes WHERE student_id=? AND user_id=?', st.id, u.id);
  else run('INSERT INTO rnotes(student_id,user_id,text,at) VALUES(?,?,?,?) ON CONFLICT(student_id,user_id) DO UPDATE SET text=excluded.text,at=excluded.at', st.id, u.id, text, now());
  return {};
};
A['me.avatar'] = (u, b) => { const v = cleanAvatar(b.avatar, true);
  if (v && !u.avatar_consent_at && !b.consent) bad('Avval rozilik belgisini qo‘ying');
  if (v && b.consent) run('UPDATE users SET avatar_consent_at=COALESCE(avatar_consent_at,?) WHERE id=?', now(), u.id);
  run('UPDATE users SET avatar=? WHERE id=?', v, u.id); log(u.id, v ? 'surat.qoyish' : 'surat.olish', v ? { rozilik: true } : {}); return {}; };
A['student.avatar'] = () => bad('Profil surati qo‘yish o‘chirilgan');
A['consent'] = u => { run('UPDATE users SET consent_at=? WHERE id=?', now(), u.id); log(u.id, 'rozilik', {}); return {}; };

const schName = v => str(v).replace(/[<>]/g, '');
A['school.save'] = (u, b) => {
  if (!can(u, 'maktab')) { // direktor: faqat o'z maktabi nomi va direktor ismi
    need(u.role === 'direktor' && +b.id === u.school_id);
    const old = one('SELECT * FROM schools WHERE id=?', u.school_id);
    run('UPDATE schools SET name=?,director_name=? WHERE id=?', schName(b.name), fixName(b.director_name), u.school_id);
    log(u.id, 'maktab.tahrir', { old, new: { name: schName(b.name), director_name: fixName(b.director_name) } }); return { id: u.school_id };
  }
  const num = parseInt(b.num, 10) || 0;
  const old = b.id ? one('SELECT * FROM schools WHERE id=?', b.id) : null; if (b.id && !old) bad('Maktab topilmadi');
  // Boshqa tumanlar maktabi (ichki kod 100001…): ichki kodga tegilmaydi, odam ko'radigan raqam — raqam ustunida
  if (old && old.num >= 100000) {
    if (num >= 100000) bad('Maktab raqami juda katta');
    if (!num && !schName(b.name)) bad('Maktab raqamini yoki nomini yozing');
    if (num && one('SELECT 1 FROM schools WHERE viloyat=? AND tuman=? AND raqam=? AND id<>?', old.viloyat, old.tuman, num, old.id)) bad(`${old.tuman}da ${num}-maktab allaqachon bor`);
    const g = [num || null, schName(b.name), fixName(b.director_name), phone9(b.director_phone), b.test ? 1 : 0];
    run('UPDATE schools SET raqam=?,name=?,director_name=?,director_phone=?,test=? WHERE id=?', ...g, old.id); log(u.id, 'maktab.tahrir', { old, new: g }); return { id: old.id };
  }
  if (!num) bad('Maktab raqamini yozing'); if (num >= 100000) bad('Maktab raqami juda katta');
  const f = [num, schName(b.name), fixName(b.director_name), phone9(b.director_phone), b.test ? 1 : 0];
  if (old) {
    if (one('SELECT 1 FROM schools WHERE num=? AND id<>?', num, old.id)) bad(num + '-maktab allaqachon bor');
    run('UPDATE schools SET num=?,name=?,director_name=?,director_phone=?,test=?,raqam=NULL WHERE id=?', ...f, old.id); rxFixRaqam();
    log(u.id, 'maktab.tahrir', { old, new: f }); return { id: old.id };
  }
  if (one('SELECT 1 FROM schools WHERE num=?', num)) bad(num + '-maktab allaqachon bor');
  const r = run('INSERT INTO schools(num,name,director_name,director_phone,test,created_at) VALUES(?,?,?,?,?,?)', ...f, now());
  log(u.id, 'maktab.qoshish', { num, test: f[4] }); return { id: Number(r.lastInsertRowid) };
};
A['class.save'] = (u, b) => {
  if (u.role === 'direktor') b.school_id = u.school_id;
  need(ownsSchool(u, b.id ? schoolOfClass(b.id) : +b.school_id));
  const name = clsName(b.name); if (!name) bad('Sinf nomi noto‘g‘ri. Masalan: 3-A');
  const f = [name, gradeOf(name), fixName(b.teacher_name), phone9(b.teacher_phone)];
  if (b.id) { const old = one('SELECT * FROM classes WHERE id=?', b.id); run('UPDATE classes SET name=?,grade=?,teacher_name=?,teacher_phone=? WHERE id=?', ...f, b.id); log(u.id, 'sinf.tahrir', { old, new: f }); return { id: b.id }; }
  if (one('SELECT 1 FROM classes WHERE school_id=? AND name=?', b.school_id, name)) bad(name + ' sinfi allaqachon bor');
  const r = run('INSERT INTO classes(school_id,name,grade,teacher_name,teacher_phone) VALUES(?,?,?,?,?)', b.school_id, ...f);
  log(u.id, 'sinf.qoshish', { school_id: b.school_id, name }); return { id: Number(r.lastInsertRowid) };
};
A['student.save'] = (u, b) => {
  const dir = u.role === 'direktor';
  if (dir) need(ownsSchool(u, schoolOfClass(b.class_id)) && (!b.id || ownsSchool(u, schoolOfStudent(b.id))));
  else need(can(u, 'maktab') || can(u, 'kiritish'));
  const name = fixName(b.name, 120); if (name.split(' ').length < 2) bad('Familiya va ismni yozing');
  checkPhone(phone9(b.phone), b.id ? +b.id : 0);
  // bir sinfda bir xil familiya-ism ikki marta bo'lmasin
  const twin = all('SELECT id,name FROM students WHERE class_id=? AND active=1 AND id<>?', b.class_id, +b.id || 0).find(x => nameKey(x.name) === nameKey(name));
  if (twin) bad(`Bu sinfda «${twin.name}» allaqachon bor. Ro’yxatdan o’sha bolani toping`);
  if (phone9(b.phone) && b.id) run('DELETE FROM phone_hints WHERE student_id=?', +b.id);
  if (b.id) {
    if (!dir) need(can(u, 'maktab'));
    const old = one('SELECT * FROM students WHERE id=?', b.id);
    run('UPDATE students SET class_id=?,name=?,phone=? WHERE id=?', b.class_id, name, phone9(b.phone), b.id);
    if (b.patronymic !== undefined) run('UPDATE students SET patronymic=? WHERE id=?', fixName(b.patronymic, 120), b.id); // otasining ismi
    log(u.id, 'oquvchi.tahrir', { id: b.id, old, new: { class_id: b.class_id, name, phone: phone9(b.phone) } });
    return { id: b.id };
  }
  const r = run('INSERT INTO students(class_id,name,patronymic,phone,created_at) VALUES(?,?,?,?,?)', b.class_id, name, fixName(b.patronymic || '', 120), phone9(b.phone), now());
  log(u.id, 'oquvchi.qoshish', { id: Number(r.lastInsertRowid), name, class_id: b.class_id }); return { id: Number(r.lastInsertRowid) };
};
// boshqa sinfga ko'chirish: jamoa (maktab huquqi) istalgan sinfga; sinf rahbari o'z sinfidan shu maktabdagi parallel sinfga
A['student.move'] = (u, b) => {
  const st = one('SELECT s.id,s.name,s.class_id,c.school_id,c.grade,c.name cname FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=? AND s.active=1', +b.id); if (!st) bad('O‘quvchi topilmadi');
  const to = one('SELECT id,school_id,grade,name FROM classes WHERE id=?', +b.class_id); if (!to) bad('Sinf topilmadi');
  if (to.id === st.class_id) bad('Bola allaqachon shu sinfda');
  if (u.role === 'direktor') need(st.school_id === u.school_id && to.school_id === u.school_id, 'Faqat o‘z maktabingiz ichida ko‘chira olasiz');
  else if (!can(u, 'maktab')) need(u.role === 'rahbar' && u.class_id === st.class_id && to.school_id === st.school_id && to.grade === st.grade, 'Faqat o‘z sinfingizdagi bolani shu maktabdagi parallel sinfga ko‘chira olasiz');
  const twin = all('SELECT id,name FROM students WHERE class_id=? AND active=1', to.id).find(x => nameKey(x.name) === nameKey(st.name));
  if (twin) bad(`${to.name} sinfida «${twin.name}» allaqachon bor. Bu ortiqcha nusxa bo‘lsa, uni o‘chiring`);
  run('UPDATE students SET class_id=? WHERE id=?', to.id, st.id);
  log(u.id, 'oquvchi.kochirish', { id: st.id, name: st.name, from: st.cname, to: to.name, from_class: st.class_id, to_class: to.id });
  return {};
};
// takroriy nusxani asosiy nusxaga qo'shib, keyin o'chirish (telefon, tug'ilgan yil, manzil yo'qolmaydi)
A['students.merge'] = (u, b) => {
  need(can(u, 'maktab') || u.role === 'direktor');
  const pairs = Array.isArray(b.pairs) ? b.pairs : []; let n = 0;
  tx(() => {
    for (const [keepId, dropId] of pairs) {
      const k = one('SELECT * FROM students WHERE id=? AND active=1', +keepId), d = one('SELECT * FROM students WHERE id=? AND active=1', +dropId);
      if (!k || !d || k.id === d.id || k.class_id !== d.class_id || nameKey(k.name) !== nameKey(d.name)) continue;
      if (!ownsSchool(u, schoolOfClass(k.class_id))) continue;
      const kr = all('SELECT test_id FROM results WHERE student_id=? AND absent=0', d.id); if (kr.length) continue; // ikkinchisida ham ball bo'lsa, qo'lda hal qilinadi
      run('UPDATE students SET phone=CASE WHEN phone IS NULL OR phone=\'\' THEN ? ELSE phone END WHERE id=?', d.phone || '', k.id);
      run('INSERT OR IGNORE INTO student_phones(student_id,phone) SELECT ?,phone FROM student_phones WHERE student_id=?', k.id, d.id);
      run('UPDATE OR IGNORE javoblar SET student_id=? WHERE student_id=?', k.id, d.id); try { run('UPDATE OR IGNORE dars_voqea SET student_id=? WHERE student_id=?', k.id, d.id); } catch (e) { } // javoblar daftari qoladigan yozuvga o'tadi
      run('INSERT OR IGNORE INTO phone_hints(student_id,phone) SELECT ?,phone FROM phone_hints WHERE student_id=?', k.id, d.id);
      run('INSERT OR IGNORE INTO results(test_id,student_id,absent,mode,answers,bits,score,qn,entered_by,at,variant) SELECT test_id,?,absent,mode,answers,bits,score,qn,entered_by,at,variant FROM results WHERE student_id=?', k.id, d.id);
      run('DELETE FROM results WHERE student_id=?', d.id); run('DELETE FROM phone_hints WHERE student_id=?', d.id); run('DELETE FROM student_phones WHERE student_id=?', d.id);
      run('UPDATE students SET active=0 WHERE id=?', d.id);
      log(u.id, 'oquvchi.birlashtirish', { keep: k.id, drop: d.id, name: k.name }); n++;
    }
  });
  return { n };
};
A['student.delete'] = (u, b) => {
  need(ownsSchool(u, schoolOfStudent(b.id)));
  const s = one('SELECT s.id,s.name,c.name cls,sc.num,sc.id sid FROM students s JOIN classes c ON c.id=s.class_id JOIN schools sc ON sc.id=c.school_id WHERE s.id=? AND s.active=1', +b.id); if (!s) return {};
  tx(() => { run('UPDATE students SET active=0 WHERE id=?', s.id); run('INSERT INTO trash(kind,ref_id,label,info,school_id,by,at) VALUES(?,?,?,?,?,?,?)', 'student', s.id, s.name, `${mkNum(s.num)} · ${s.cls}`, s.sid, u.id, now()); });
  log(u.id, 'oquvchi.ochirish', { id: s.id, name: s.name }); return {};
};
A['student.restore'] = (u, b) => { need(ownsSchool(u, schoolOfStudent(b.id))); run('UPDATE students SET active=1 WHERE id=?', b.id); run("DELETE FROM trash WHERE kind='student' AND ref_id=?", +b.id); log(u.id, 'oquvchi.qaytarish', { id: b.id }); return {}; };

// ---------------------------------------------------------------- savat: o'chirilganlar 30 kun saqlanadi
// Maktab, sinf, sinov, ichki sinov o'chirilganda bog'liq hamma qatorlar nusxasi saqlanadi va qaytarish mumkin
const inList = a => a.length ? a.map(() => '?').join(',') : 'NULL';
function snapStudents(ids, d) {
  const L = inList(ids);
  d.students = all(`SELECT * FROM students WHERE id IN (${L})`, ...ids);
  for (const t of ['results', 'student_phones', 'phone_hints', 'certificates', 'ex_answers', 'notes', 'iresults', 'rnotes', 'yol_prog', 'kj_prog']) d[t] = (d[t] || []).concat(all(`SELECT * FROM ${t} WHERE student_id IN (${L})`, ...ids));
}
function dropStudents(ids) {
  const L = inList(ids);
  for (const t of ['results', 'student_phones', 'phone_hints', 'certificates', 'ex_answers', 'notes', 'iresults', 'rnotes', 'yol_prog', 'kj_prog']) run(`DELETE FROM ${t} WHERE student_id IN (${L})`, ...ids);
  jvYashir(ids); // javoblar daftari: savatdagi muddat davomida saqlanadi
  run(`DELETE FROM students WHERE id IN (${L})`, ...ids);
}
const ORDER = ['schools', 'tbank', 'tests', 'tlinks', 'wts', 'classes', 'students', 'keys', 'vkeys', 'results', 'approvals', 'announcements', 'student_phones', 'phone_hints', 'certificates', 'ex_answers', 'notes', 'itests', 'iresults', 'mcerts', 'rnotes', 'yol_prog', 'kj_prog', 'utests', 'threads', 'messages', 'reads', 'msg_hidden'];
function putBack(d) {
  for (const t of ORDER) for (const r of d[t] || []) { const k = Object.keys(r); run(`INSERT INTO ${t}(${k.join(',')}) VALUES(${k.map(() => '?').join(',')})`, ...k.map(x => r[x])); }
  if ((d.users || []).length) run(`UPDATE users SET active=1 WHERE id IN (${inList(d.users)})`, ...d.users);
  jvQaytar((d.students || []).map(r => r.id));
}
function toTrash(u, kind, ref, label, info, schoolId, d) { run('INSERT INTO trash(kind,ref_id,label,info,school_id,by,at,data) VALUES(?,?,?,?,?,?,?,?)', kind, ref, label, info, schoolId || null, u.id, now(), JSON.stringify(d)); }
function offUsers(where, ...a) { const ids = all(`SELECT id FROM users WHERE active=1 AND ${where}`, ...a).map(r => r.id); if (ids.length) { run(`UPDATE users SET active=0 WHERE id IN (${inList(ids)})`, ...ids); run(`DELETE FROM sessions WHERE user_id IN (${inList(ids)})`, ...ids); } return ids; }
A['school.delete'] = (u, b) => {
  need(u.role === 'ceo', 'Maktabni faqat CEO o‘chiradi');
  const sc = one('SELECT * FROM schools WHERE id=?', +b.id); if (!sc) bad('Maktab topilmadi');
  const tasdiq = String(sc.num >= 100000 && sc.raqam ? sc.raqam : sc.num);
  if (String(b.confirm || '').trim() !== tasdiq) bad(`Tasdiqlash uchun maktab raqamini (${tasdiq}) yozing`);
  return tx(() => {
    const cls = all('SELECT * FROM classes WHERE school_id=?', sc.id); const cids = cls.map(c => c.id);
    const sids = all(`SELECT id FROM students WHERE class_id IN (${inList(cids)})`, ...cids).map(r => r.id);
    const d = { schools: [sc], classes: cls }; snapStudents(sids, d);
    d.itests = all('SELECT * FROM itests WHERE school_id=?', sc.id); const its = d.itests.map(t => t.id);
    d.iresults = (d.iresults || []).filter(r => !its.includes(r.itest_id)).concat(all(`SELECT * FROM iresults WHERE itest_id IN (${inList(its)})`, ...its));
    d.approvals = all('SELECT * FROM approvals WHERE school_id=?', sc.id); d.announcements = all('SELECT * FROM announcements WHERE school_id=?', sc.id);
    // Siroj qoidasi (17.11.2026): maktab o'chsa unga tegishli hammasi o'chadi — kirishlar (direktor, sinf rahbarlari, boshqa farzandi qolmaydigan ota-onalar),
    // yozishmalar, o'qituvchi testlari, bolalar kabinetidagi natijalar. Hammasi savatda 30 kun turadi va qaytarilsa tiklanadi. Sertifikatlar daftari (cert_log) o'chmaydi.
    const sidSet = new Set(sids), phones = new Set(all(`SELECT phone FROM students WHERE id IN (${inList(sids)})`, ...sids).concat(all(`SELECT phone FROM student_phones WHERE student_id IN (${inList(sids)})`, ...sids)).map(r => phone9(r.phone)).filter(Boolean));
    const otaIds = all("SELECT id,phone FROM users WHERE role='ota' AND active=1").filter(o => { const p = phone9(o.phone); return p && phones.has(p) && !kidsOfPhone(p).some(id => !sidSet.has(id)); }).map(o => o.id);
    d.users = offUsers(`(role='direktor' AND school_id=?) OR (role='rahbar' AND class_id IN (${inList(cids)})) OR id IN (${inList(otaIds)})`, sc.id, ...cids, ...otaIds);
    const thCols = all('PRAGMA table_info(threads)').map(c => c.name), UL = inList(d.users);
    d.threads = all(`SELECT * FROM threads WHERE class_id IN (${inList(cids)}) OR student_id IN (${inList(sids)}) OR user_id IN (${UL})${thCols.includes('school_id') ? ' OR school_id=' + sc.id : ''}`, ...cids, ...sids, ...d.users);
    const ths = d.threads.map(t => t.id), TL = inList(ths);
    d.messages = all(`SELECT * FROM messages WHERE thread_id IN (${TL})`, ...ths); const mids = d.messages.map(m => m.id), ML = inList(mids);
    d.reads = all(`SELECT * FROM reads WHERE thread_id IN (${TL})`, ...ths); d.msg_hidden = all(`SELECT * FROM msg_hidden WHERE msg_id IN (${ML})`, ...mids);
    d.utests = all(`SELECT * FROM utests WHERE class_id IN (${inList(cids)})`, ...cids);
    run(`DELETE FROM msg_hidden WHERE msg_id IN (${ML})`, ...mids); run(`DELETE FROM messages WHERE thread_id IN (${TL})`, ...ths); run(`DELETE FROM reads WHERE thread_id IN (${TL})`, ...ths); run(`DELETE FROM threads WHERE id IN (${TL})`, ...ths);
    run(`DELETE FROM utests WHERE class_id IN (${inList(cids)})`, ...cids);
    run(`DELETE FROM iresults WHERE itest_id IN (${inList(its)})`, ...its); run('DELETE FROM itests WHERE school_id=?', sc.id);
    dropStudents(sids); run('DELETE FROM approvals WHERE school_id=?', sc.id); run('DELETE FROM announcements WHERE school_id=?', sc.id);
    run('DELETE FROM classes WHERE school_id=?', sc.id); run('DELETE FROM schools WHERE id=?', sc.id);
    toTrash(u, 'school', sc.id, `${mkNum(sc.num)}`, `${cls.length} sinf · ${sids.length} o‘quvchi`, sc.id, d);
    log(u.id, 'maktab.ochirish', { num: sc.num, sinf: cls.length, oquvchi: sids.length }); return {};
  });
};
// Sinov uchun ochilgan (soxta) maktabni IZSIZ o'chirish: savatga tushmaydi, botdagi so'rovnomalar va ota-ona PINlari ham ketadi.
// look:true — faqat nima o'chishini sanaydi.
A['school.wipe'] = (u, b) => {
  need(u.role === 'ceo' && !u._demo, 'Buni faqat CEO qiladi');
  const sc = one('SELECT * FROM schools WHERE id=?', +b.id); if (!sc) bad('Maktab topilmadi');
  if (!sc.test || sc.id === demoIds().school) bad('Bu tugma faqat «Sinov uchun maktab» deb belgilangan maktabda ishlaydi');
  const cls = all('SELECT * FROM classes WHERE school_id=?', sc.id), cids = cls.map(c => c.id), C = inList(cids);
  const studs = all(`SELECT id,phone FROM students WHERE class_id IN (${C})`, ...cids), sids = studs.map(s => s.id), SL = inList(sids);
  const phones = new Set([sc.director_phone, ...cls.map(c => c.teacher_phone), ...studs.map(s => s.phone), ...all(`SELECT phone FROM student_phones WHERE student_id IN (${SL})`, ...sids).map(r => r.phone)].map(phone9).filter(Boolean));
  const rx = all('SELECT * FROM royxat').filter(r => { try { return rxSchool(r, false)?.id === sc.id; } catch { return false; } }); for (const r of rx) { const p = phone9(r.phone); if (p) phones.add(p); }
  const sidSet = new Set(sids);
  // kirishlar: shu maktab direktori, shu sinflar rahbarlari va boshqa (qoladigan) farzandi yo'q ota-onalar
  const users = all(`SELECT id,role,phone FROM users WHERE (role='direktor' AND school_id=?) OR (role='rahbar' AND class_id IN (${C}))`, sc.id, ...cids);
  for (const o of all("SELECT id,role,phone FROM users WHERE role='ota'")) { const p = phone9(o.phone); if (p && phones.has(p) && !kidsOfPhone(p).some(id => !sidSet.has(id))) users.push(o); }
  const uids = users.map(x => x.id), UL = inList(uids);
  const n = { sinf: cls.length, oquvchi: sids.length, kirish: uids.length, sorovnoma: rx.length, test: one(`SELECT count(*) n FROM utests WHERE class_id IN (${C})`, ...cids).n + one('SELECT count(*) n FROM itests WHERE school_id=?', sc.id).n };
  if (b.look) return { n, nom: mkNum(sc.num) };
  const nom = mkNum(sc.num);
  tx(() => {
    const ths = all(`SELECT id FROM threads WHERE school_id=? OR class_id IN (${C}) OR student_id IN (${SL}) OR user_id IN (${UL})`, sc.id, ...cids, ...sids, ...uids).map(r => r.id), TL = inList(ths);
    const mids = all(`SELECT id FROM messages WHERE thread_id IN (${TL}) OR user_id IN (${UL})`, ...ths, ...uids).map(r => r.id), ML = inList(mids);
    run(`DELETE FROM msg_hidden WHERE msg_id IN (${ML}) OR user_id IN (${UL})`, ...mids, ...uids); run(`DELETE FROM messages WHERE id IN (${ML})`, ...mids);
    run(`DELETE FROM reads WHERE thread_id IN (${TL}) OR user_id IN (${UL})`, ...ths, ...uids); run(`DELETE FROM threads WHERE id IN (${TL})`, ...ths);
    const its = all(`SELECT id FROM itests WHERE school_id=? OR class_id IN (${C})`, sc.id, ...cids).map(r => r.id);
    run(`DELETE FROM iresults WHERE itest_id IN (${inList(its)})`, ...its); run(`DELETE FROM itests WHERE id IN (${inList(its)})`, ...its);
    for (const t of ['rnotes', 'yol_prog', 'kj_prog', 'tg_requests']) run(`DELETE FROM ${t} WHERE student_id IN (${SL})`, ...sids);
    jvYashir(sids);
    run(`DELETE FROM tg_requests WHERE class_id IN (${C})`, ...cids); run(`DELETE FROM utests WHERE class_id IN (${C})`, ...cids);
    dropStudents(sids);
    for (const t of ['approvals', 'announcements', 'trash']) run(`DELETE FROM ${t} WHERE school_id=?`, sc.id);
    run(`DELETE FROM ex_answers WHERE exercise_id IN (SELECT id FROM exercises WHERE user_id IN (${UL}))`, ...uids);
    for (const t of ['sessions', 'push_subs', 'visits', 'notes', 'rnotes', 'kj_xato', 'exercises', 'approvals', 'audit']) run(`DELETE FROM ${t} WHERE user_id IN (${UL})`, ...uids);
    run(`DELETE FROM users WHERE id IN (${UL})`, ...uids);
    run(`DELETE FROM royxat WHERE id IN (${inList(rx.map(r => r.id))})`, ...rx.map(r => r.id));
    run('DELETE FROM classes WHERE school_id=?', sc.id); run('DELETE FROM schools WHERE id=?', sc.id);
    // Telegram bog'lanishi: saytda boshqa kirishi qolmagan raqamlar unutiladi (botda yangidan boshlaydi)
    for (const p of phones) if (!all('SELECT phone FROM users').some(x => phone9(x.phone) === p) && !kidsOfPhone(p).length) { run('DELETE FROM tg_users WHERE phone=?', p); run('DELETE FROM tg_requests WHERE phone=?', p); }
  });
  log(u.id, 'maktab.izsiz_ochirish', { nom, ...n }); return { ok: true, n };
};
A['class.delete'] = (u, b) => {
  need(u.role === 'ceo', 'Sinfni faqat CEO o‘chiradi');
  const c = one('SELECT c.*,s.num FROM classes c JOIN schools s ON s.id=c.school_id WHERE c.id=?', +b.id); if (!c) bad('Sinf topilmadi');
  if (String(b.confirm || '').trim().toUpperCase() !== c.name.toUpperCase()) bad(`Tasdiqlash uchun sinf nomini (${c.name}) yozing`);
  return tx(() => {
    const sids = all('SELECT id FROM students WHERE class_id=?', c.id).map(r => r.id);
    const { num, ...row } = c; const d = { classes: [row] }; snapStudents(sids, d);
    d.itests = all('SELECT * FROM itests WHERE class_id=?', c.id); const its = d.itests.map(t => t.id);
    d.iresults = (d.iresults || []).filter(r => !its.includes(r.itest_id)).concat(all(`SELECT * FROM iresults WHERE itest_id IN (${inList(its)})`, ...its));
    d.users = offUsers("role='rahbar' AND class_id=?", c.id);
    run(`DELETE FROM iresults WHERE itest_id IN (${inList(its)})`, ...its); run('DELETE FROM itests WHERE class_id=?', c.id);
    dropStudents(sids); run('DELETE FROM classes WHERE id=?', c.id);
    toTrash(u, 'class', c.id, `${mkNum(c.num)} · ${c.name} sinf`, `${sids.length} o‘quvchi`, c.school_id, d);
    log(u.id, 'sinf.ochirish', { name: `${mkNum(c.num)} ${c.name}`, oquvchi: sids.length }); return {};
  });
};
A['test.delete'] = (u, b) => {
  need(u.role === 'ceo', 'Sinovni faqat CEO o‘chiradi');
  const t = one('SELECT * FROM tests WHERE id=?', +b.id); if (!t) bad('Sinov topilmadi');
  if (String(b.confirm || '').trim().toLowerCase() !== 'o‘chirish' && String(b.confirm || '').trim().toLowerCase().replace(/['`’ʻ]/g, '‘') !== 'o‘chirish') bad('Tasdiqlash uchun “o‘chirish” deb yozing');
  return tx(() => {
    const d = { tests: [t] };
    for (const x of ['results', 'keys', 'vkeys', 'tlinks', 'wts', 'approvals', 'announcements', 'certificates']) d[x] = all(`SELECT * FROM ${x} WHERE test_id=?`, t.id);
    for (const x of ['results', 'keys', 'vkeys', 'tlinks', 'wts', 'approvals', 'announcements', 'certificates']) run(`DELETE FROM ${x} WHERE test_id=?`, t.id);
    run('DELETE FROM tests WHERE id=?', t.id);
    toTrash(u, 'test', t.id, t.name, `${d.results.length} ta natija`, null, d);
    log(u.id, 'sinov.ochirish', { name: t.name, natija: d.results.length }); return {};
  });
};
A['trash.list'] = u => {
  const DT = demoIds(); const rows = all('SELECT id,kind,ref_id,label,info,school_id,by,at FROM trash ORDER BY id DESC').filter(r => (u.role === 'ceo' && !u._demo) || r.by === u.id).filter(r => u._demo || !(DT.school && r.school_id === DT.school) && !DT.set.has(r.by));
  const names = {}; for (const r of rows) if (!(r.by in names)) { const x = one('SELECT name,role FROM users WHERE id=?', r.by); names[r.by] = x ? (x.role === 'ceo' ? 'CEO' : x.name) : '—'; }
  return { rows: rows.map(r => ({ ...r, who: names[r.by] })) };
};
A['trash.restore'] = (u, b) => {
  const r = one('SELECT * FROM trash WHERE id=?', +b.id); if (!r) bad('Topilmadi');
  need(u.role === 'ceo' || r.by === u.id);
  return tx(() => {
    if (r.kind === 'student') { if (!one('SELECT 1 FROM students WHERE id=?', r.ref_id)) bad('Bu o‘quvchi butunlay o‘chirilgan'); run('UPDATE students SET active=1 WHERE id=?', r.ref_id); }
    else if (r.kind === 'probs') { const ids = JSON.parse(r.data || '{}').ids || []; run(`UPDATE probs SET active=1 WHERE id IN (${inList(ids)})`, ...ids); }
    else {
      const d = JSON.parse(r.data || '{}');
      if (r.kind === 'school' && one('SELECT 1 FROM schools WHERE num=?', d.schools[0].num)) bad(`${d.schools[0].num}-maktab hozir bor. Avval uni o‘chiring yoki raqamini o‘zgartiring`);
      if (r.kind === 'class') { if (!one('SELECT 1 FROM schools WHERE id=?', d.classes[0].school_id)) bad('Bu sinfning maktabi o‘chirilgan. Avval maktabni qaytaring'); if (one('SELECT 1 FROM classes WHERE school_id=? AND name=?', d.classes[0].school_id, d.classes[0].name)) bad(`${d.classes[0].name} sinfi hozir bor`); }
      if (r.kind === 'itest' && !one('SELECT 1 FROM schools WHERE id=?', d.itests[0].school_id)) bad('Bu sinovning maktabi o‘chirilgan');
      try { putBack(d); } catch (e) { bad('Qaytarib bo‘lmadi: ' + e.message); }
    }
    run('DELETE FROM trash WHERE id=?', r.id); log(u.id, 'savat.qaytarish', { name: r.label, kind: r.kind }); return {};
  });
};
// ---------------------------------------------------------------- izsiz o'chirish (02.12.2026, Siroj): butunlay o'chirilgan odamdan bazada hech narsa qolmaydi —
// kirishi (ota-ona), Telegram bog'lanishi, botdagi ro'yxati, yozishmalari ham ketadi. To'lov yozuvlari (obunalar) va sertifikatlar daftari qoladi.
const tr = (q, ...a) => { try { run(q, ...a); } catch (e) { } }; // keyinroq yaratiladigan jadval hali bo'lmasligi mumkin
const phoneBand = p => !!(one('SELECT 1 x FROM students WHERE phone=?', p) || one('SELECT 1 x FROM student_phones WHERE phone=?', p)); // savatdagi (active=0) bola ham hisob
const usersOfPhone = p => all('SELECT id,role,phone FROM users WHERE phone LIKE ?', '%' + p).filter(x => phone9(x.phone) === p);
function userYoq(uids) {
  uids = uids.filter(id => !demoIds().set.has(+id)); if (!uids.length) return 0; const UL = inList(uids);
  const ths = all(`SELECT id FROM threads WHERE user_id IN (${UL})`, ...uids).map(r => r.id), TL = inList(ths);
  const mids = all(`SELECT id FROM messages WHERE thread_id IN (${TL}) OR user_id IN (${UL})`, ...ths, ...uids).map(r => r.id), ML = inList(mids);
  tr(`DELETE FROM msg_hidden WHERE msg_id IN (${ML}) OR user_id IN (${UL})`, ...mids, ...uids); tr(`DELETE FROM messages WHERE id IN (${ML})`, ...mids);
  tr(`DELETE FROM reads WHERE thread_id IN (${TL}) OR user_id IN (${UL})`, ...ths, ...uids); tr(`DELETE FROM threads WHERE id IN (${TL})`, ...ths);
  tr(`DELETE FROM ex_answers WHERE exercise_id IN (SELECT id FROM exercises WHERE user_id IN (${UL}))`, ...uids);
  for (const t of ['sessions', 'push_subs', 'visits', 'notes', 'rnotes', 'kj_xato', 'exercises', 'approvals', 'audit', 'user_til', 'obuna_sorov']) tr(`DELETE FROM ${t} WHERE user_id IN (${UL})`, ...uids);
  run(`DELETE FROM users WHERE id IN (${UL})`, ...uids); return uids.length;
}
// raqamni unutish: shu raqamda bola qolmagan bo'lsa ota-ona kirishi o'chadi; saytda boshqa kirishi ham qolmasa Telegram bog'lanishi va botdagi ro'yxati ham
function telTozala(phones) {
  const n = { kirish: 0, telegram: 0, royxat: 0 };
  for (const p of new Set([...phones].map(phone9).filter(Boolean))) {
    if (phoneBand(p)) continue;
    n.kirish += userYoq(usersOfPhone(p).filter(x => x.role === 'ota').map(x => x.id));
    if (usersOfPhone(p).length) continue;
    for (const r of all('SELECT chat_id,phone FROM tg_users WHERE phone LIKE ?', '%' + p)) if (phone9(r.phone) === p) { run('DELETE FROM tg_users WHERE chat_id=?', r.chat_id); n.telegram++; }
    for (const r of all('SELECT id,phone FROM tg_requests WHERE phone LIKE ?', '%' + p)) if (phone9(r.phone) === p) run('DELETE FROM tg_requests WHERE id=?', r.id);
    for (const r of all('SELECT id,phone FROM royxat WHERE phone LIKE ?', '%' + p)) if (phone9(r.phone) === p) { tr('DELETE FROM royxat WHERE id=?', r.id); n.royxat++; }
  }
  return n;
}
function studentIzsiz(sids) {
  if (!sids.length) return; const SL = inList(sids);
  const phones = all(`SELECT phone FROM students WHERE id IN (${SL})`, ...sids).concat(all(`SELECT phone FROM student_phones WHERE student_id IN (${SL})`, ...sids)).map(r => r.phone);
  const ths = all(`SELECT id FROM threads WHERE student_id IN (${SL})`, ...sids).map(r => r.id), TL = inList(ths), mids = all(`SELECT id FROM messages WHERE thread_id IN (${TL})`, ...ths).map(r => r.id);
  tr(`DELETE FROM msg_hidden WHERE msg_id IN (${inList(mids)})`, ...mids); tr(`DELETE FROM messages WHERE thread_id IN (${TL})`, ...ths); tr(`DELETE FROM reads WHERE thread_id IN (${TL})`, ...ths); tr(`DELETE FROM threads WHERE id IN (${TL})`, ...ths);
  for (const t of ['tg_requests', 'dars_voqea', 'obuna_sorov']) tr(`DELETE FROM ${t} WHERE student_id IN (${SL})`, ...sids);
  tr(`UPDATE royxat SET boglash=NULL WHERE boglash IN (${SL})`, ...sids);
  dropStudents(sids); telTozala(phones);
}
// savatdan butunlay chiqayotgan maktab/sinf: o'chirilgan kirishlar va raqamlar ham unutiladi (qaytarib bo'lmaydigan paytda)
function savatIzsiz(r) {
  let d = {}; try { d = JSON.parse(r.data || '{}') || {}; } catch (e) { }
  const off = (d.users || []).filter(id => one('SELECT 1 x FROM users WHERE id=? AND active=0', id));
  const phones = (d.students || []).concat(d.student_phones || []).map(x => x.phone).concat(off.map(id => (one('SELECT phone FROM users WHERE id=?', id) || {}).phone));
  userYoq(off); telTozala(phones);
}
// qoldiqlar: egasi qolmagan yozuvlar (farzandi yo'q ota-ona, maktabi/sinfi yo'q kirish, botdagi eski ro'yxat, Telegram bog'lanishi). Savatdagi narsaga tegishlilari kirmaydi.
function qoldiqTop() {
  const DT = demoIds(), tU = new Set(), tP = new Set(), out = [], uPh = new Set();
  for (const r of all('SELECT data FROM trash WHERE data IS NOT NULL')) { try { const d = JSON.parse(r.data || '{}') || {}; (d.users || []).forEach(i => tU.add(+i)); for (const x of (d.students || []).concat(d.student_phones || [])) tP.add(phone9(x.phone)); } catch (e) { } }
  const sch = new Set(all('SELECT id FROM schools').map(r => r.id)), cls = new Set(all('SELECT id FROM classes').map(r => r.id));
  const bosh = p => !p || (!phoneBand(p) && !tP.has(p));
  for (const x of all('SELECT id,role,name,phone,school_id,class_id FROM users')) {
    const p = phone9(x.phone); let why = '';
    if (!DT.set.has(x.id) && !tU.has(x.id)) {
      if (x.role === 'ota' && bosh(p)) why = 'Ota-ona kirishi: farzandi qolmagan';
      else if (x.role === 'direktor' && x.school_id && !sch.has(x.school_id)) why = 'Direktor kirishi: maktabi o‘chirilgan';
      else if (x.role === 'rahbar' && x.class_id && !cls.has(x.class_id)) why = 'Sinf rahbari kirishi: sinfi o‘chirilgan';
    }
    if (why) out.push({ t: 'u', id: x.id, nom: x.name || '', tel: p, info: why }); else if (p) uPh.add(p);
  }
  for (const x of all("SELECT s.id,s.name FROM students s WHERE s.active=0 AND NOT EXISTS (SELECT 1 FROM trash t WHERE t.kind='student' AND t.ref_id=s.id)")) out.push({ t: 's', id: x.id, nom: x.name || '', tel: '', info: 'Yashirin o‘quvchi yozuvi: birlashtirilgan takror yoki eski o‘chirilgan, savatda yo‘q' });
  const kut = new Set(); let rx = []; try { rx = all('SELECT id,phone,rol,fam,ism,maktab_num,maktab_nom,tuman,status FROM royxat'); } catch (e) { }
  for (const r of rx) { const p = phone9(r.phone); if (r.status === 'yangi') { kut.add(p); continue; }
    if (!uPh.has(p) && bosh(p)) out.push({ t: 'r', id: r.id, nom: `${r.fam || ''} ${r.ism || ''}`.trim(), tel: p, info: `Botdagi ro‘yxat: ${r.rol || ''}, ${r.tuman || ''} ${r.maktab_num || r.maktab_nom || ''}`.trim() }); }
  for (const r of all("SELECT phone FROM tg_requests WHERE status='kutilmoqda'")) kut.add(phone9(r.phone));
  const kecha = new Date(Date.now() - 864e5).toISOString();
  for (const r of all('SELECT chat_id,phone,at FROM tg_users')) { const p = phone9(r.phone); if (p && !uPh.has(p) && !kut.has(p) && bosh(p) && (r.at || '') < kecha) out.push({ t: 't', id: r.chat_id, nom: '', tel: p, info: 'Telegram bog‘lanishi (bot raqamni eslab qolgan)' }); }
  return out;
}
A['qoldiq.list'] = u => { need(u.role === 'ceo' && !u._demo, 'Buni faqat CEO ko‘radi'); return { rows: qoldiqTop() }; };
A['qoldiq.tozala'] = u => {
  need(u.role === 'ceo' && !u._demo, 'Buni faqat CEO qiladi');
  let n = 0;
  tx(() => { for (let i = 0; i < 3; i++) { // yashirin bola o'chgach uning ota-onasi ham egasiz qolishi mumkin — shuning uchun qayta qaraladi
    const l = qoldiqTop(); if (!l.length) break; n += l.length;
    studentIzsiz(l.filter(x => x.t === 's').map(x => x.id));
    userYoq(l.filter(x => x.t === 'u').map(x => x.id));
    for (const x of l) { if (x.t === 'r') tr('DELETE FROM royxat WHERE id=?', x.id); if (x.t === 't') run('DELETE FROM tg_users WHERE chat_id=?', x.id); }
    telTozala(l.map(x => x.tel));
  } });
  if (n) log(u.id, 'qoldiq.tozalash', { name: `Qoldiqlar tozalandi (${n} ta)`, soni: n }); return { n };
};
function purgeTrash(id) {
  const r = one('SELECT * FROM trash WHERE id=?', id); if (!r) return;
  tx(() => { if (r.kind === 'student' && one('SELECT 1 FROM students WHERE id=? AND active=0', r.ref_id)) studentIzsiz([r.ref_id]);
    if (r.kind === 'school' || r.kind === 'class') savatIzsiz(r);
    if (r.kind === 'probs') { const ids = JSON.parse(r.data || '{}').ids || []; run(`DELETE FROM probs WHERE active=0 AND id IN (${inList(ids)})`, ...ids); } run('DELETE FROM trash WHERE id=?', r.id); });
}
// savatni bir yo'la tozalash — faqat CEO; sertifikatlar daftariga tegmaydi (berilgan sertifikatlar QR'da baribir ko'rinadi)
A['trash.purgeAll'] = u => {
  need(u.role === 'ceo', 'Savatni faqat CEO tozalaydi');
  const rows = all('SELECT id FROM trash'); for (const r of rows) purgeTrash(r.id);
  if (rows.length) log(u.id, 'savat.tozalash', { name: `Savat to‘liq tozalandi (${rows.length} ta)`, soni: rows.length }); return { n: rows.length };
};
A['trash.purge'] = (u, b) => { need(u.role === 'ceo', 'Butunlay o‘chirishni faqat CEO qiladi'); const r = one('SELECT label FROM trash WHERE id=?', +b.id); purgeTrash(+b.id); log(u.id, 'savat.tozalash', { name: r?.label }); return {}; };
setInterval(() => { try { const lim = new Date(Date.now() - 30 * 864e5).toISOString(); for (const r of all('SELECT id FROM trash WHERE at<?', lim)) purgeTrash(r.id); } catch (e) { } }, 6 * 36e5);
const nameKey = n => String(n || '').toLowerCase().replace(/[`‘’'ʻʼ´]/g, "'").replace(/\s+/g, ' ').trim();
A['students.import'] = (u, b) => {
  need(can(u, 'maktab'));
  const num = parseInt(b.school_num, 10); if (!num) bad('Maktab raqamini yozing');
  const rows = Array.isArray(b.rows) ? b.rows : []; if (!rows.length) bad('Faylda o‘quvchi topilmadi');
  return tx(() => {
    let sc = one('SELECT id FROM schools WHERE num=?', num);
    if (!sc) sc = { id: Number(run('INSERT INTO schools(num,created_at) VALUES(?,?)', num, now()).lastInsertRowid) };
    let added = 0, skipped = 0, newCls = 0, results = 0, absents = 0; const bad_ = [];
    const t = b.test_id ? one('SELECT id FROM tests WHERE id=?', b.test_id) : null;
    const withScore = (sid, r) => { const v = String(r.score ?? '').trim(); if (!t || v === '') return;
      if (!can(u, 'kiritish')) return;
      const abs = /^(kelmadi|yo.?q|-)$/i.test(v); try { A['result.save'](u, abs ? { test_id: t.id, student_id: sid, absent: 1 } : { test_id: t.id, student_id: sid, mode: 'ball', score: v }); if (abs) absents++; else results++; } catch (e) { bad_.push(r.name + ': ' + e.message); } };
    for (const r of rows) {
      const name = fixName(r.name, 120).split(' ').slice(0, 2).join(' '); const cn = clsName(r.cls);
      if (name.split(' ').length < 2 || !cn) { skipped++; continue; }
      let c = one('SELECT id FROM classes WHERE school_id=? AND name=?', sc.id, cn);
      if (!c) { c = { id: Number(run('INSERT INTO classes(school_id,name,grade) VALUES(?,?,?)', sc.id, cn, gradeOf(cn)).lastInsertRowid) }; newCls++; }
      const ex = all('SELECT id,phone,name FROM students WHERE class_id=? AND active=1', c.id).find(x => nameKey(x.name) === nameKey(name));
      if (ex) { skipped++; withScore(ex.id, r); continue; }
      const sid = Number(run('INSERT INTO students(class_id,name,phone,created_at) VALUES(?,?,?,?)', c.id, name, '', now()).lastInsertRowid); added++;
      withScore(sid, r);
    }
    log(u.id, 'royxat.import', { num, added, skipped, newCls, results, absents });
    return { added, skipped, newCls, results, absents, errors: bad_ };
  });
};

A['test.save'] = (u, b) => {
  need(can(u, 'maktab'));
  const name = str(b.name); if (!name) bad('Sinov nomini yozing');
  const st = ['tayyor', 'otkazildi', 'tekshiruv', 'yakunlandi'].includes(b.status) ? b.status : 'tayyor';
  const f = [name, str(b.date, 20), st, Math.min(100, Math.max(1, +b.gifted_top || 10)), Math.min(100, Math.max(0, +b.gifted_min || 70))];
  // qamrov: qaysi maktab/sinflarda o'tadi ({s:[maktab], c:[sinf]}; bo'sh — hamma maktablar)
  if (b.scope !== undefined) {
    const sc = b.scope || {}, ss = [...new Set((sc.s || []).map(Number).filter(x => one('SELECT 1 FROM schools WHERE id=?', x)))], cc = [...new Set((sc.c || []).map(Number).filter(x => one('SELECT 1 FROM classes WHERE id=?', x)))];
    const js = ss.length || cc.length ? JSON.stringify({ s: ss, c: cc }) : '';
    if (b.id) run('UPDATE tests SET scope=? WHERE id=?', js, b.id); else b._scope = js;
  }
  if (b.id) { const old = one('SELECT * FROM tests WHERE id=?', b.id); if (st === 'yakunlandi' && !finished(b.id)) bad('Sinovni yakunlash uchun avval “Yakunlash”ni tasdiqlang'); run('UPDATE tests SET name=?,date=?,status=?,gifted_top=?,gifted_min=? WHERE id=?', ...f, b.id); log(u.id, 'sinov.tahrir', { old, new: f }); return { id: b.id }; }
  const r = run('INSERT INTO tests(name,date,status,gifted_top,gifted_min,created_at,scope,scoring) VALUES(?,?,?,?,?,?,?,?)', ...f, now(), b._scope || '', '100');
  log(u.id, 'sinov.qoshish', { name }); return { id: Number(r.lastInsertRowid) };
};
const canKey = u => u.role === 'ceo' || (can(u, 'maktab') && can(u, 'kalit'));
function putKey(testId, g, v, key) {
  if (v && v !== 'A') run('INSERT INTO vkeys(test_id,grade,variant,key) VALUES(?,?,?,?) ON CONFLICT(test_id,grade,variant) DO UPDATE SET key=excluded.key', testId, g, v, key);
  else run('INSERT INTO keys(test_id,grade,key) VALUES(?,?,?) ON CONFLICT(test_id,grade) DO UPDATE SET key=excluded.key', testId, g, key);
}
A['key.save'] = (u, b) => {
  need(canKey(u), 'Kalitni faqat CEO yoki ruxsati bor a‘zo kiritadi');
  const key = String(b.key || '').toUpperCase().replace(/[^A-E]/g, '');
  const g = parseInt(b.grade, 10); if (!g) bad('Sinfni tanlang');
  const v = varOf(b.variant) || 'A';
  if (key.length < 5) bad('Kalit to‘liq emas');
  if (v !== 'A' && !keyFor(b.test_id, g, 'A')) bad('Avval A variant kalitini kiriting');
  if (!one('SELECT 1 FROM tests WHERE id=?', +b.test_id)) bad('Sinov topilmadi');
  if (one('SELECT 1 FROM tlinks WHERE test_id=? AND grade=?', b.test_id, g)) bad('Bu sinfning kaliti bazadagi testdan olingan. Testni almashtirish uchun “Test tanlash”dan foydalaning');
  const old = keyFor(b.test_id, g, v);
  if (old && old !== key && gradeLocked(b.test_id, g)) { // natijalar bor: e'lon qilingan bo'lsa — kalit o'zgarmaydi
    if (finished(b.test_id) || one('SELECT 1 FROM announcements a JOIN results r ON r.test_id=a.test_id JOIN students s ON s.id=r.student_id JOIN classes c ON c.id=s.class_id AND c.school_id=a.school_id WHERE a.test_id=? AND c.grade=? LIMIT 1', b.test_id, g))
      bad(`${g}-sinf natijalari e‘lon qilingan — kalitni endi o‘zgartirib bo‘lmaydi`);
    need(can(u, 'tuzatish'), 'Natijalar kiritilgan. Kalitni o‘zgartirish uchun tuzatish huquqi kerak');
  }
  return tx(() => {
    putKey(b.test_id, g, v, key);
    const n = rescoreTest(b.test_id);
    log(u.id, old ? 'kalit.tuzatish' : 'kalit.kiritish', { test_id: b.test_id, grade: g, variant: v, old, new: key, qayta_hisoblandi: n });
    return { rescored: n };
  });
};
// ---------------- testlar bazasi: test nomi bilan saqlanadi, hech bir imtihonga o'zi tegmaydi
function cleanSections(secs) {
  const clean = [];
  for (const sec of secs) {
    const g = parseInt(sec.grade, 10), v = varOf(sec.variant);
    if (!(g >= 1 && g <= 11)) bad('Sinf noto‘g‘ri: ' + sec.grade); if (!v) bad(`${g}-sinf: variant harfi noto‘g‘ri`);
    if (clean.some(x => x.g === g && x.v === v)) bad(`${g}-sinf ${v} variant faylda ikki marta bor`);
    const qs = (Array.isArray(sec.qs) ? sec.qs : []).map((q, i) => {
      const o = (Array.isArray(q.o) ? q.o : []).map(x => str(x, 300));
      const a = String(q.a || '').toUpperCase();
      if (!str(q.q, 2000)) bad(`${g}-sinf ${v}: ${i + 1}-savol matni yo‘q`);
      if (o.length < 2 || o.length > 5 || o.some(x => !x)) bad(`${g}-sinf ${v}: ${i + 1}-savolda javob variantlari to‘liq emas`);
      const ai = 'ABCDE'.indexOf(a); if (ai < 0 || ai >= o.length) bad(`${g}-sinf ${v}: ${i + 1}-savolning to‘g‘ri javobi ko‘rsatilmagan`);
      return { q: String(q.q).trim().slice(0, 2000), o, a };
    });
    if (qs.length < 5 || qs.length > 50) bad(`${g}-sinf ${v}: savollar soni 5 tadan 50 tagacha bo‘lishi kerak (${qs.length} ta)`);
    clean.push({ g, v, qs });
  }
  for (const g of new Set(clean.map(x => x.g))) {
    const vs = clean.filter(x => x.g === g); if (!vs.some(x => x.v === 'A')) bad(`${g}-sinf: A variant bo‘lishi shart`);
    if (new Set(vs.map(x => x.qs.length)).size > 1) bad(`${g}-sinf: hamma variantlarda savollar soni bir xil bo‘lishi kerak`);
  }
  return clean;
}
A['bank.upload'] = (u, b) => {
  need(canKey(u), 'Testni faqat CEO yoki kalit huquqi bor a‘zo yuklaydi');
  const name = str(b.name, 120); if (!name) bad('Test nomini yozing');
  const clean = cleanSections(Array.isArray(b.sections) ? b.sections : []); if (!clean.length) bad('Faylda test topilmadi');
  return tx(() => {
    const ids = [];
    for (const g of [...new Set(clean.map(x => x.g))].sort((a, c) => a - c)) {
      const vs = clean.filter(x => x.g === g).sort((a, c) => a.v.localeCompare(c.v));
      const data = Object.fromEntries(vs.map(x => [x.v, { qs: x.qs }])), keys = Object.fromEntries(vs.map(x => [x.v, x.qs.map(q => q.a).join('')]));
      const nopt = Math.max(4, ...vs.flatMap(x => x.qs.map(q => q.o.length)));
      const r = run('INSERT INTO tbank(name,grade,qn,nopt,data,keys,by,at) VALUES(?,?,?,?,?,?,?,?)', name, g, vs[0].qs.length, nopt, JSON.stringify(data), JSON.stringify(keys), u.id, now());
      ids.push({ id: Number(r.lastInsertRowid), grade: g, variants: vs.map(x => x.v), qn: vs[0].qs.length });
      log(u.id, 'test.bazaga', { name, grade: g, variantlar: vs.map(x => x.v).join(','), savol: vs[0].qs.length });
    }
    return { ok: ids };
  });
};
function bankList() {
  const used = {}; for (const l of all('SELECT l.bank_id,l.test_id,t.name FROM tlinks l JOIN tests t ON t.id=l.test_id')) (used[l.bank_id] ||= []).push({ id: l.test_id, name: l.name });
  return all('SELECT id,name,grade,qn,nopt,keys,at,kind,w FROM tbank ORDER BY grade,id DESC').map(r => ({ id: r.id, name: r.name, grade: r.grade, qn: r.qn, nopt: r.nopt, kind: r.kind || 'matn', w: (() => { try { return cleanW(JSON.parse(r.w || 'null'), r.qn); } catch (e) { return null; } })() || defW(r.qn), variants: Object.keys(JSON.parse(r.keys)), at: r.at, used: used[r.id] || [] }));
}
// test savollari (kitobcha uchun) — kalit kabi maxfiy
A['bank.get'] = (u, b) => {
  need(canKey(u), 'Test savollarini faqat CEO yoki kalit huquqi bor a‘zo ko‘radi');
  const r = one('SELECT * FROM tbank WHERE id=?', +b.id); if (!r) bad('Test topilmadi');
  return { id: r.id, name: r.name, grade: r.grade, qn: r.qn, nopt: r.nopt, kind: r.kind || 'matn', data: JSON.parse(r.data), keys: JSON.parse(r.keys), used: bankUsed(r.id) };
};
A['bank.delete'] = (u, b) => {
  need(canKey(u));
  const r = one('SELECT * FROM tbank WHERE id=?', +b.id); if (!r) bad('Test topilmadi');
  if (one('SELECT 1 FROM tlinks WHERE bank_id=?', r.id)) bad('Bu test imtihonga berilgan. Avval imtihondan olib tashlang');
  return tx(() => { run('DELETE FROM tbank WHERE id=?', r.id); toTrash(u, 'bank', r.id, r.name, `${r.grade}-sinf · ${r.qn} savol`, null, { tbank: [r] }); log(u.id, 'test.bazadan_ochirish', { name: r.name, grade: r.grade }); return {}; });
};
// imtihonga bazadan test berish: kalitlar shu imtihonga yoziladi. Natija kiritilgan bo'lsa — qulf, hech narsa o'zgarmaydi
A['test.useBank'] = (u, b) => {
  need(canKey(u), 'Testni faqat CEO yoki kalit huquqi bor a‘zo tanlaydi');
  const t = one('SELECT * FROM tests WHERE id=?', +b.test_id); if (!t) bad('Imtihon topilmadi');
  const g = parseInt(b.grade, 10); if (!(g >= 1 && g <= 11)) bad('Sinfni tanlang');
  if (gradeLocked(t.id, g)) bad(`Bu imtihonda ${g}-sinf natijalari kiritilgan — testi qulflangan, almashtirib bo‘lmaydi`);
  const bk = b.bank_id ? one('SELECT * FROM tbank WHERE id=?', +b.bank_id) : null;
  if (b.bank_id && !bk) bad('Test topilmadi'); if (bk && bk.grade !== g) bad(`Bu test ${bk.grade}-sinf uchun`);
  const old = one('SELECT bank_id FROM tlinks WHERE test_id=? AND grade=?', t.id, g);
  return tx(() => {
    run('DELETE FROM vkeys WHERE test_id=? AND grade=?', t.id, g); run('DELETE FROM keys WHERE test_id=? AND grade=?', t.id, g); run('DELETE FROM tlinks WHERE test_id=? AND grade=?', t.id, g); run('DELETE FROM wts WHERE test_id=? AND grade=?', t.id, g);
    if (bk) { let w = null; try { w = cleanW(JSON.parse(bk.w || 'null'), bk.qn); } catch (e) { } run('INSERT INTO wts(test_id,grade,w) VALUES(?,?,?)', t.id, g, JSON.stringify(w || defW(bk.qn)));
      for (const [v, key] of Object.entries(JSON.parse(bk.keys))) putKey(t.id, g, v, key);
      run('INSERT INTO tlinks(test_id,grade,bank_id,by,at) VALUES(?,?,?,?,?)', t.id, g, bk.id, u.id, now());
    }
    log(u.id, 'imtihon.test', { test_id: t.id, imtihon: t.name, grade: g, eski: old?.bank_id || null, yangi: bk ? bk.name : null });
    return {};
  });
};

module.exports = { A, bankList, canKey, inList, kidPh, nameKey, toTrash };
