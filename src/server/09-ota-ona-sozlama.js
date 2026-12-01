'use strict';
// MODUL: 09-ota-ona-sozlama. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const fs = require('node:fs');
const path = require('node:path');
const { BACKUPS, db } = require('./00-bosh');
const { all, log, now, one, run, tx } = require('./01-baza-sxema');
const { bad, isTeam, need, ownsSchool, phone9, schoolOfStudent, str } = require('./02-yordamchi');
const { A, inList, toTrash } = require('./05-maktab-sinf-oquvchi');
const { PB_LOCKED, PB_TOPICS, pbAddSrcCounts } = require('./06-misollar-bazasi');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const mkNum = (...a) => require('./11-telegram-bot').mkNum(...a);
// ================================================================ v2: parents' phones, settings, messages, bot, certificates, exercises
const today = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10); // Toshkent vaqti
const getSet = k => one('SELECT value FROM settings WHERE key=?', k)?.value ?? '';
const setSet = (k, v) => run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', k, String(v ?? ''));
// 17.11.2026 (Siroj): bazada BIRORTA misol qolmaydi, misollar boshqatdan yoziladi; rasmlar (media) qoladi.
// Bir marta bajariladi: avval hamma misol-savollar serverdagi zaxira papkasiga alohida faylga yoziladi
// (BACKUPS/misollar-zaxira-2026-11-17.json.gz, faqat serverda), keyin bazadan o'chiriladi.
// Natijalar, ballar, kalitlar va sertifikatlar QOLADI: imtihonga berilgan testlarning faqat savol matni o'chadi, kaliti qoladi.
function misolTozalash() { try {
  if (!getSet('misollar_tozalandi_2026_11_17')) {
    const has = t => !!one("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", t);
    const linked = new Set(all('SELECT DISTINCT bank_id FROM tlinks').map(r => r.bank_id));
    const tb = all('SELECT * FROM tbank'), pdfIds = [];
    for (const r of tb) if (r.kind === 'pdf') { try { for (const v of Object.values(JSON.parse(r.data) || {})) if (v && v.pdf) pdfIds.push(String(v.pdf)); } catch (e) { } }
    const z = {
      at: now(), probs: all('SELECT * FROM probs'), probs_arxiv: has('probs_arxiv') ? all('SELECT * FROM probs_arxiv') : [],
      tbank: tb, utests: all('SELECT * FROM utests'), exercises: all('SELECT * FROM exercises'), kj_xato: all('SELECT * FROM kj_xato'),
      trash: all("SELECT * FROM trash WHERE kind IN ('probs','bank')"),
      pdf: pdfIds.length ? all(`SELECT id,type,size,by,at,data FROM media WHERE id IN (${inList(pdfIds)})`, ...pdfIds).map(m => ({ ...m, data: Buffer.from(m.data).toString('base64') })) : []
    };
    fs.mkdirSync(BACKUPS, { recursive: true });
    const zf = path.join(BACKUPS, 'misollar-zaxira-2026-11-17.json.gz');
    fs.writeFileSync(zf, require('node:zlib').gzipSync(JSON.stringify(z)), { mode: 0o600 });
    if (!fs.statSync(zf).size) throw new Error('zaxira fayli bo\'sh');
    // utests: har savolning matni va variant yozuvlari o'chadi; to'g'ri javob (ci), mavzu, daraja va xato turi qoladi — ball hisobi o'zgarmaydi
    const cut = q => q && typeof q === 'object' ? { ...q, t: 'Misol o‘chirilgan', o: Array.isArray(q.o) ? q.o.map(o => ({ e: o && o.e || '' , v: '' })) : [], img: '', sol: '' } : q;
    db.exec('BEGIN');
    try {
      for (const r of z.utests) {
        let d = null; try { d = JSON.parse(r.data); } catch (e) { } if (!d || !Array.isArray(d.qs)) continue;
        d.qs = d.qs.map(v => Array.isArray(v) ? v.map(cut) : v);
        run('UPDATE utests SET data=? WHERE id=?', JSON.stringify(d), r.id);
      }
      for (const r of tb) {
        if (!linked.has(r.id)) { run('DELETE FROM tbank WHERE id=?', r.id); continue; }
        let d = {}; try { d = JSON.parse(r.data) || {}; } catch (e) { }
        const nd = Object.fromEntries(Object.keys(d).map(v => [v, r.kind === 'pdf' ? { pdf: '' } : { qs: [] }]));
        run('UPDATE tbank SET data=? WHERE id=?', JSON.stringify(Object.keys(nd).length ? nd : { A: { qs: [] } }), r.id);
      }
      if (pdfIds.length) run(`DELETE FROM media WHERE id IN (${inList(pdfIds)})`, ...pdfIds);
      db.exec("DELETE FROM probs; DELETE FROM exercises; DELETE FROM kj_xato; DELETE FROM trash WHERE kind IN ('probs','bank')");
      if (has('probs_arxiv')) db.exec('DROP TABLE probs_arxiv');
      setSet('misollar_tozalandi_2026_11_17', JSON.stringify({ at: now(), probs: z.probs.length + z.probs_arxiv.length, tbank: tb.length, utests: z.utests.length, exercises: z.exercises.length, file: path.basename(zf) }));
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    try { db.exec('VACUUM'); } catch (e) { }
    console.log('Bazadagi hamma misollar o\'chirildi, zaxira:', zf);
  }
} catch (e) { console.error('Misollarni tozalash xatosi:', e.message); } }
const siteUrl = () => getSet('site_url') || 'https://yoshxorazmiylar.uz';
const DEFAULT_TEXTS = {
  tabrik_ota: 'Hurmatli ota-ona! Farzandingiz {ism} "Yosh Xorazmiylar" sinovida {ball} ball ({foiz}%) to‘plab, iqtidorli o‘quvchilar qatoridan joy oldi. Tabriklaymiz! Hurmat bilan, KARAKUL INTERNATIONAL SCHOOL jamoasi',
  tabrik_rahbar: 'Hurmatli ustoz! Sinfingizdan {soni} nafar o‘quvchi "Yosh Xorazmiylar" sinovida iqtidorli deb topildi. Mehnatingiz uchun rahmat! Hurmat bilan, KARAKUL INTERNATIONAL SCHOOL jamoasi',
  tabrik_direktor: 'Hurmatli direktor! Maktabingizdan {soni} nafar o‘quvchi "Yosh Xorazmiylar" sinovida iqtidorli deb topildi. Hamkorligingiz uchun rahmat! Hurmat bilan, KARAKUL INTERNATIONAL SCHOOL jamoasi',
};
const text = k => getSet(k) || DEFAULT_TEXTS[k] || '';

function kidsOfPhone(p) {
  if (!p) return [];
  const a = all('SELECT id FROM students WHERE active=1 AND phone=?', p).map(s => s.id); // telefon bazada doim 9 raqam (2026-11-24-02 migratsiyasi), indeks bilan
  const b = all('SELECT sp.student_id id FROM student_phones sp JOIN students s ON s.id=sp.student_id WHERE s.active=1 AND sp.phone=?', p).map(r => r.id);
  return [...new Set([...a, ...b])];
}
const studentInfo = id => one(`SELECT s.id,s.name,s.class_id,c.name cls,c.grade,c.school_id,sc.num FROM students s JOIN classes c ON c.id=s.class_id JOIN schools sc ON sc.id=c.school_id WHERE s.id=?`, id);
const parentsOf = sid => { // bolaning hamma raqamlari → shu raqamli ota-onalar (avval hamma ota-onalar × hamma bolalar aylanib chiqilardi)
  const s = one('SELECT phone FROM students WHERE id=? AND active=1', sid); if (!s) return [];
  const ps = [...new Set([phone9(s.phone), ...all('SELECT phone FROM student_phones WHERE student_id=?', sid).map(r => phone9(r.phone))].filter(Boolean))];
  return ps.length ? all(`SELECT * FROM users WHERE +role='ota' AND active=1 AND phone IN (${ps.map(() => '?').join(',')}) ORDER BY id`, ...ps) : []; };
const rahbarsOf = classId => all("SELECT * FROM users WHERE role='rahbar' AND active=1 AND class_id=?", classId);
const ceoId = () => one("SELECT id FROM users WHERE role='ceo'").id;
const directorsOf = schoolId => all("SELECT * FROM users WHERE role='direktor' AND active=1 AND school_id=?", schoolId);
const rahbarsOfSchool = schoolId => all("SELECT u.* FROM users u JOIN classes c ON c.id=u.class_id WHERE u.role='rahbar' AND u.active=1 AND c.school_id=?", schoolId);
// 24.11 yuklama sinovi: butun ota-onalar jadvalini o'qish o'rniga — faqat kerakli bolalarning raqamlari bo'yicha (indeks bilan, bo'laklab).
// bolaRaqamlari: sinf (yoki maktab) faol o'quvchilarining hamma raqami (asosiy + qo'shimcha), 9 raqam ko'rinishida
function bolaRaqamlari(classId, schoolId) {
  const w = classId ? 's.class_id=?' : 's.class_id IN (SELECT id FROM classes WHERE school_id=?)', v = classId || schoolId;
  return [...new Set([...all(`SELECT s.phone FROM students s WHERE s.active=1 AND ${w}`, v), ...all(`SELECT sp.phone FROM student_phones sp JOIN students s ON s.id=sp.student_id WHERE s.active=1 AND ${w}`, v)].map(r => phone9(r.phone)).filter(Boolean))];
}
function otalarRaqamda(phones, cols = 'id,phone', shart = '') { // shu raqamli faol ota-ona hisoblari
  const ps = [...new Set(phones.map(phone9).filter(Boolean))], out = [];
  for (let i = 0; i < ps.length; i += 400) { const ch = ps.slice(i, i + 400); out.push(...all(`SELECT ${cols} FROM users WHERE +role='ota' AND active=1 ${shart} AND phone IN (${ch.map(() => '?').join(',')})`, ...ch)); }
  return out;
}
const kirganOtalar = phones => new Set(otalarRaqamda(phones, 'phone', 'AND last_login IS NOT NULL').map(o => phone9(o.phone)));
const kidInSchool = (u, schoolId, classId) => kidsOfPhone(phone9(u.phone)).some(id => { const x = one('SELECT s.class_id,c.school_id FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=?', id); return x && x.school_id === schoolId && (!classId || x.class_id === classId); });
// Ro'yxatdan (Excel) kelgan ota-ona raqamlariga ishonilmaydi: ular faqat "tekshirilmagan taklif" bo'lib turadi.
// Haqiqiy raqamni sinf rahbari yoki jamoa qo'lda kiritadi (yoki sinf rahbari bot so'rovini tasdiqlaydi).
const MAX_KIDS = 4;
function checkPhone(p, sid) {
  if (!p) return;
  const k = kidsOfPhone(p).filter(id => id !== sid);
  if (k.length >= MAX_KIDS) bad(`Bu raqam allaqachon ${k.length} ta bolaga yozilgan. Bitta ota-onada bunchalik farzand kam bo‘ladi, raqamni tekshiring.`);
}
if (!getSet('phones_reset_v1')) tx(() => {
  for (const r of all("SELECT student_id,phone FROM tg_requests WHERE status='tasdiqlandi' AND student_id IS NOT NULL"))
    if (phone9(r.phone)) run('INSERT OR IGNORE INTO student_phones(student_id,phone) VALUES(?,?)', r.student_id, phone9(r.phone));
  let moved = 0;
  for (const st of all("SELECT id,phone FROM students WHERE phone IS NOT NULL AND phone!=''")) {
    const p = phone9(st.phone); if (!p) continue;
    run('INSERT OR REPLACE INTO phone_hints(student_id,phone) VALUES(?,?)', st.id, p); moved++;
  }
  run("UPDATE students SET phone=''");
  // tasdiqlanmagan raqam bilan PIN olgan ota-onalar o'chiriladi (PIN'i ishlamay qoladi)
  let off = 0;
  for (const x of all("SELECT id,phone FROM users WHERE role='ota' AND active=1"))
    if (!kidsOfPhone(phone9(x.phone)).length) { run('UPDATE users SET active=0 WHERE id=?', x.id); run('DELETE FROM sessions WHERE user_id=?', x.id); off++; }
  setSet('phones_reset_v1', now());
  log(one("SELECT id FROM users WHERE role='ceo'")?.id || 0, 'telefon.tozalash', { moved, off });
});
const hintsMap = () => Object.fromEntries(all('SELECT student_id,phone FROM phone_hints').map(r => [r.student_id, r.phone]));
const extraPhones = sid => all('SELECT phone FROM student_phones WHERE student_id=?', sid).map(r => r.phone);
// sinf rahbari (o'z sinfi) yoki jamoa ota-ona telefonini kiritadi
A['student.phone'] = (u, b) => {
  const s = one('SELECT * FROM students WHERE id=? AND active=1', +b.id); if (!s) bad('O‘quvchi topilmadi');
  need(ownsSchool(u, schoolOfStudent(s.id)) || (u.role === 'rahbar' && u.class_id === s.class_id));
  const raw = String(b.phone || '').trim(); const p = phone9(raw);
  if (raw && !p) bad('Telefon raqamini to‘liq yozing (masalan, 90 123 45 67)');
  checkPhone(p, s.id);
  run('UPDATE students SET phone=? WHERE id=?', p, s.id);
  if (b.remove_extra) run('DELETE FROM student_phones WHERE student_id=? AND phone=?', s.id, phone9(b.remove_extra));
  run('DELETE FROM phone_hints WHERE student_id=?', s.id);
  log(u.id, 'oquvchi.telefon', { id: s.id, old: s.phone, new: p });
  return {};
};

// ---------------------------------------------------------------- extras for state
// ---------------------------------------------------------------- maktab ichki sinovlari (reytingga qo'shilmaydi)
function itestsFor(u, out) {
  if (isTeam(u)) return { itests: all('SELECT * FROM itests ORDER BY day DESC,id DESC'), iresults: all('SELECT itest_id,student_id,score,absent FROM iresults') };
  const sIds = new Set((out.students || []).map(s => s.id));
  const schools = [...new Set((out.classes || []).map(c => c.school_id))];
  if (!schools.length) return { itests: [], iresults: [] };
  const its = all(`SELECT * FROM itests WHERE school_id IN (${schools.map(() => '?').join(',')}) ORDER BY day DESC,id DESC`, ...schools);
  const ids = its.map(t => t.id);
  const res = ids.length ? all(`SELECT itest_id,student_id,score,absent FROM iresults WHERE itest_id IN (${ids.map(() => '?').join(',')})`, ...ids).filter(r => sIds.has(r.student_id)) : [];
  return { itests: u.role === 'ota' ? its.filter(t => res.some(r => r.itest_id === t.id)) : its, iresults: res };
}
const canItest = (u, schoolId) => ownsSchool(u, schoolId);
A['itest.save'] = (u, b) => {
  const sid = u.role === 'direktor' ? u.school_id : +b.school_id;
  need(canItest(u, sid));
  const name = str(b.name, 120); if (!name) bad('Sinov nomini yozing');
  const qn = parseInt(b.qn, 10); if (!(qn >= 1 && qn <= 100)) bad('Savollar (yoki eng yuqori ball) soni 1 dan 100 gacha');
  const day = /^\d{4}-\d{2}-\d{2}$/.test(String(b.day)) ? b.day : now().slice(0, 10);
  let grade = parseInt(b.grade, 10) || 0; const subject = str(b.subject, 60);
  const classId = +b.class_id || null; // bitta sinf uchun sinov
  if (classId) { const c = one('SELECT school_id,grade FROM classes WHERE id=?', classId); need(c && c.school_id === sid, 'Sinf shu maktabniki emas'); grade = c.grade; }
  if (b.id) {
    const t = one('SELECT * FROM itests WHERE id=?', +b.id); if (!t) bad('Sinov topilmadi'); need(canItest(u, t.school_id));
    run('UPDATE itests SET name=?,day=?,qn=?,grade=?,subject=?,class_id=? WHERE id=?', name, day, qn, grade, subject, classId, t.id);
    log(u.id, 'ichki.tahrir', { id: t.id, name }); return { id: t.id };
  }
  const r = run('INSERT INTO itests(school_id,name,day,qn,grade,subject,class_id,by,at) VALUES(?,?,?,?,?,?,?,?,?)', sid, name, day, qn, grade, subject, classId, u.id, now());
  log(u.id, 'ichki.yaratish', { school_id: sid, name }); return { id: Number(r.lastInsertRowid) };
};
A['itest.delete'] = (u, b) => {
  const t = one('SELECT * FROM itests WHERE id=?', +b.id); if (!t) return {}; need(canItest(u, t.school_id));
  tx(() => { const d = { itests: [t], iresults: all('SELECT * FROM iresults WHERE itest_id=?', t.id) }; run('DELETE FROM iresults WHERE itest_id=?', t.id); run('DELETE FROM itests WHERE id=?', t.id);
    toTrash(u, 'itest', t.id, t.name, `${mkNum((one('SELECT num FROM schools WHERE id=?', t.school_id) || {}).num)} · ichki sinov · ${d.iresults.length} ta ball`, t.school_id, d); });
  log(u.id, 'ichki.ochirish', { id: t.id, name: t.name }); return {};
};
// ball kiritish: direktor (o'z maktabi), sinf rahbari (o'z sinfi), jamoa (maktab huquqi)
A['iresult.save'] = (u, b) => {
  const t = one('SELECT * FROM itests WHERE id=?', +b.itest_id); if (!t) bad('Sinov topilmadi');
  const st = one('SELECT s.id,s.class_id,c.school_id FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=? AND s.active=1', +b.student_id); if (!st) bad('O‘quvchi topilmadi');
  need(st.school_id === t.school_id && (canItest(u, t.school_id) || (u.role === 'rahbar' && u.class_id === st.class_id)));
  if (b.clear) { run('DELETE FROM iresults WHERE itest_id=? AND student_id=?', t.id, st.id); return {}; }
  const absent = b.absent ? 1 : 0; let score = null;
  if (!absent) { score = parseInt(b.score, 10); if (!(score >= 0 && score <= t.qn)) bad(`Ball 0 dan ${t.qn} gacha bo‘lishi kerak`); }
  run(`INSERT INTO iresults(itest_id,student_id,score,absent,by,at) VALUES(?,?,?,?,?,?) ON CONFLICT(itest_id,student_id) DO UPDATE SET score=excluded.score,absent=excluded.absent,by=excluded.by,at=excluded.at`, t.id, st.id, score, absent, u.id, now());
  return {};
};
function rahbarExtras(u, out) {
  const ex = {};
  // har bola: ota-onasida PIN bormi, saytga kirganmi (telefon raqami bo'yicha)
  // faqat shu sinf bolalarining raqamlari bo'yicha (indeks bilan) — butun ota-onalar jadvali o'qilmaydi (24.11 yuklama sinovi)
  const phs = [...new Set(out.students.flatMap(s => [s.phone, ...(s.extra || [])]).map(phone9).filter(Boolean))];
  const otaBy = new Map();
  for (let i = 0; i < phs.length; i += 400) { const ch = phs.slice(i, i + 400);
    for (const o of all(`SELECT phone,pin,last_login FROM users WHERE +role='ota' AND active=1 AND phone IN (${ch.map(() => '?').join(',')})`, ...ch)) { const k = phone9(o.phone); (otaBy.get(k) || otaBy.set(k, []).get(k)).push(o); } }
  ex.parentAcc = {};
  for (const s of out.students) {
    const us = [s.phone, ...(s.extra || [])].map(phone9).filter(Boolean).flatMap(p => otaBy.get(p) || []);
    ex.parentAcc[s.id] = { pin: us.some(o => o.pin), in: us.some(o => o.last_login) };
  }
  ex.rnotes = Object.fromEntries(all('SELECT student_id,text,at FROM rnotes WHERE user_id=?', u.id).map(r => [r.student_id, { text: r.text, at: r.at }]));
  // o'z sinfi uchun misollar bazasidagi mavzular (qulflangan bo'limlarsiz) va har mavzuda nechta misol borligi
  const g = out.classes[0]?.grade;
  const cnt = Object.fromEntries(all('SELECT topic,count(*) n FROM probs WHERE active=1 AND grade=? GROUP BY topic', g || 0).map(r => [r.topic, r.n]));
  cnt.__all = Object.fromEntries(all('SELECT topic,count(*) n FROM probs WHERE active=1 GROUP BY topic').map(r => [r.topic, r.n])); pbAddSrcCounts(g, cnt, false); delete cnt.__all;
  ex.pbTopics = (PB_TOPICS[g] || []).map(([grp, l]) => [grp, l.filter(([c]) => !PB_LOCKED(c)).map(([c, n]) => [c, n, cnt[c] || 0, !!MAVZU[c]])]).filter(([, l]) => l.length);
  return ex;
}
// Mavzular tushuntirishi (sinf rahbari va ota-ona kabinetlari uchun): t — tushuntirish, ex — yechilgan misollar, x — ko'p uchraydigan xato.
// 2-sinf 70, 3-sinf 72, 4-sinf 71 mavzu (tanqidiy fikrlash bo'limi alohida, kitob bo'yicha).
const MAVZU = {}; // 16.11.2026: mavzu tushuntirishlari olib tashlandi (Siroj qarori) — yangi umumiy baza bilan qayta yoziladi
// obuna (01.11.2026 qarori): jamoa va direktor — doim to'liq; sinf rahbari va o'quvchi/ota-ona — sinf obunasi yoqilgach to'liq, ungacha qisman.
// To'lov tizimi ulanguncha sinf obunasini CEO qo'lda yoqadi (sinf sahifasida).
try { db.exec('ALTER TABLE classes ADD COLUMN obuna INTEGER DEFAULT 0'); } catch (e) { }
A['class.obuna'] = (u, b) => { need(u.role === 'ceo', 'Obunani faqat CEO yoqadi'); const c = one('SELECT id,name FROM classes WHERE id=?', +b.id); if (!c) bad('Sinf topilmadi');
  run('UPDATE classes SET obuna=? WHERE id=?', b.on ? 1 : 0, c.id); log(u.id, b.on ? 'obuna.yoqish' : 'obuna.ochirish', { sinf: c.name }); return {}; };

module.exports = { DEFAULT_TEXTS, MAVZU, MAX_KIDS, bolaRaqamlari, ceoId, checkPhone, directorsOf, extraPhones, getSet, hintsMap, itestsFor, kidInSchool, kidsOfPhone, kirganOtalar, misolTozalash, otalarRaqamda, parentsOf, rahbarExtras, rahbarsOf, rahbarsOfSchool, setSet, siteUrl, studentInfo, text, today };
