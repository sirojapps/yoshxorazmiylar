'use strict';
// MODUL: 13-sertifikat-xabar. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const { db } = require('./00-bosh');
const { all, log, now, one, run, tx } = require('./01-baza-sxema');
const { bad, can, isTeam, need, perms, phone9, schoolOfClass } = require('./02-yordamchi');
const { sardorIds } = require('./03-imtihon-bali');
const { giftedIds } = require('./04-holat');
const { A, inList } = require('./05-maktab-sinf-oquvchi');
const { bolaRaqamlari, ceoId, directorsOf, kidInSchool, kidsOfPhone, otalarRaqamda, rahbarsOf, rahbarsOfSchool, studentInfo } = require('./09-ota-ona-sozlama');
const { mkNum } = require('./11-telegram-bot');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const demoIds = (...a) => require('./14-tuman-namuna-kabinet').demoIds(...a);
// ---------------------------------------------------------------- certificates
// BERILGAN SERTIFIKATLAR DAFTARI (cert_log). Qoidalar:
//  1) Bir marta berilgan sertifikat daftardan HECH QACHON o'chmaydi — maktab, sinf, bola, sinov o'chirilsa ham, savat tozalansa ham.
//  2) Sertifikat faqat BEKOR QILINISHI mumkin (sababi bilan) — QR "Bekor qilingan" deb ko'rsatadi; yoki ALMASHTIRILADI — yangi raqam beriladi.
//  3) Berilgandan keyin matni tahrirlanmaydi. Raqamlar qayta ishlatilmaydi.
//  4) Daftarda berilgan paytdagi ma'lumot (ism, maktab, sinf, sinov, natija) saqlanadi — QR shuni ko'rsatadi.
db.exec("CREATE TABLE IF NOT EXISTS cert_log(code TEXT PRIMARY KEY, manual INTEGER DEFAULT 0, name TEXT DEFAULT '', school TEXT DEFAULT '', cls TEXT DEFAULT '', test TEXT DEFAULT '', natija TEXT DEFAULT '', ribbon TEXT DEFAULT '', date TEXT DEFAULT '', status TEXT DEFAULT '', status_at TEXT DEFAULT '', reason TEXT DEFAULT '', new_code TEXT DEFAULT '', status_by INTEGER, at TEXT)");
for (const c of ['sch', 'cls', 'test', 'natija']) { try { db.exec(`ALTER TABLE mcerts ADD COLUMN ${c} TEXT DEFAULT ''`); } catch (e) { } }
const fmtNum = x => String(Math.round(x * 100) / 100).replace('.', ',');
function natijaOf(r) { // sertifikatdagi bilan bir xil yozuv
  if (!r || r.absent || r.score == null) return '';
  if (r.qn === 100) return `100 balldan ${fmtNum(r.score)} ball`;
  return `${r.qn} ta savoldan ${r.score} tasi to‘g‘ri (${Math.round(r.score / r.qn * 100)}%)`;
}
function logCert(code) { // berilgan paytdagi ma'lumotni daftarga yozish (holati o'zgarmaydi)
  const m = one('SELECT * FROM mcerts WHERE code=?', code);
  if (m) return run("INSERT INTO cert_log(code,manual,name,school,cls,test,natija,ribbon,date,at) VALUES(?,1,?,?,?,?,?,?,?,?) ON CONFLICT(code) DO NOTHING",
    m.code, m.name, m.sch || '', m.cls || '', m.test || '', m.natija || '', m.ribbon, m.issued || (m.at || '').slice(0, 10), now());
  const c = one('SELECT * FROM certificates WHERE code=?', code); if (!c) return;
  const st = studentInfo(c.student_id), t = one('SELECT name,date FROM tests WHERE id=?', c.test_id); if (!st) return;
  const r = one('SELECT * FROM results WHERE test_id=? AND student_id=?', c.test_id, c.student_id);
  run("INSERT INTO cert_log(code,manual,name,school,cls,test,natija,date,at) VALUES(?,0,?,?,?,?,?,?,?) ON CONFLICT(code) DO UPDATE SET date=excluded.date WHERE cert_log.status=''",
    c.code, st.name, String(st.num), st.cls, t?.name || '', natijaOf(r), c.issued || (c.at || '').slice(0, 10) || t?.date || '', now());
}
try { for (const r of all('SELECT code FROM certificates WHERE code NOT IN (SELECT code FROM cert_log)').concat(all('SELECT code FROM mcerts WHERE code NOT IN (SELECT code FROM cert_log)'))) logCert(r.code); } catch (e) { console.error('cert_log', e); }
db.exec("CREATE TABLE IF NOT EXISTS cert_purged(code TEXT PRIMARY KEY, test_id INTEGER, student_id INTEGER, by INTEGER, at TEXT)"); // butunlay o'chirilgan sertifikat raqamlari: raqam qayta ishlatilmaydi, o'sha bolaga o'zi qayta berilmaydi
const nextCertSeq = pre => Math.max(...['cert_log', 'certificates', 'mcerts', 'cert_purged'].map(t => one(`SELECT max(CAST(substr(code,-4) AS INTEGER)) n FROM ${t} WHERE code LIKE ?`, pre + '%').n || 0)) + 1;
const canCert = u => u.role === 'ceo' || can(u, 'sertifikat');
function assignCerts(testId, schoolId) {
  if (schoolId && schoolId === demoIds().school) return 0; // namuna maktabga haqiqiy sertifikat berilmaydi
  const t = one('SELECT * FROM tests WHERE id=?', testId); if (!t) return 0;
  const year = (t.date || now()).slice(0, 4); let n = 0;
  for (const sid of giftedIds(t, schoolId)) {
    if (one('SELECT 1 FROM certificates WHERE test_id=? AND student_id=?', testId, sid) || one('SELECT 1 FROM cert_purged WHERE test_id=? AND student_id=?', testId, sid)) continue;
    const code = `YX-${year}-${String(nextCertSeq(`YX-${year}-`)).padStart(4, '0')}`;
    run('INSERT INTO certificates(code,test_id,student_id,at) VALUES(?,?,?,?)', code, testId, sid, now()); logCert(code); n++;
  }
  if (n) { const sc = schoolId && one('SELECT num FROM schools WHERE id=?', schoolId); run('INSERT INTO audit(at,user_id,action,detail) VALUES(?,?,?,?)', now(), 0, 'sertifikat.berildi', JSON.stringify({ soni: n, test_id: testId, num: sc?.num, auto: 1 })); }
  return n;
}
// "Berilgan sana": tanlangan sertifikatlar uchun (bo'sh = e'lon qilingan kun)
A['certs.date'] = (u, b) => {
  need(u.role === 'ceo');
  const d = String(b?.date || ''); if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) bad('Sana noto‘g‘ri');
  const codes = (Array.isArray(b?.codes) ? b.codes : []).map(String).slice(0, 5000); if (!codes.length) bad('Sertifikat tanlanmagan');
  let n = 0; for (const c of codes) { const k = run('UPDATE certificates SET issued=? WHERE code=?', d, c).changes; if (k) logCert(c); n += k; }
  return { n };
};
// ---- qo'lda beriladigan sertifikatlar — CEO yoki "Sertifikat berish" huquqi berilgan jamoa a'zosi
const mtxt = (x, n) => String(x ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
A['mcerts.list'] = u => { need(canCert(u)); return { rows: all('SELECT m.code,m.name,m.award,m.ribbon,m.body,m.wish,m.issued,m.at,m.sch,m.cls,m.test,m.natija,l.status,l.reason,l.status_at,l.new_code FROM mcerts m LEFT JOIN cert_log l ON l.code=m.code ORDER BY m.id DESC') }; };
A['mcerts.save'] = (u, b) => {
  need(canCert(u), 'Sertifikat berish huquqingiz yo‘q');
  if (b?.code) bad('Berilgan sertifikat o‘zgartirilmaydi. Xato bo‘lsa — uni almashtiring');
  const f = { name: mtxt(b?.name, 80), award: mtxt(b?.award, 120), ribbon: mtxt(b?.ribbon, 90), body: mtxt(b?.body, 600), wish: mtxt(b?.wish, 220), issued: String(b?.issued || ''),
    sch: mtxt(b?.sch, 10), cls: mtxt(b?.cls, 12), test: mtxt(b?.test, 120), natija: mtxt(b?.natija, 120) };
  if (!f.name) bad('Ism familiyani yozing'); if (!f.body) bad('Asosiy matnni yozing');
  if (f.issued && !/^\d{4}-\d{2}-\d{2}$/.test(f.issued)) bad('Sana noto‘g‘ri');
  const old = b?.replaces ? one('SELECT * FROM cert_log WHERE code=?', String(b.replaces)) : null;
  if (b?.replaces && (!old || old.status)) bad('Almashtiriladigan sertifikat topilmadi yoki allaqachon bekor qilingan');
  const year = (f.issued || now()).slice(0, 4);
  return tx(() => {
    const code = `YXQ-${year}-${String(nextCertSeq(`YXQ-${year}-`)).padStart(4, '0')}`;
    run('INSERT INTO mcerts(code,name,award,ribbon,body,wish,issued,sch,cls,test,natija,by,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)', code, f.name, f.award, f.ribbon, f.body, f.wish, f.issued, f.sch, f.cls, f.test, f.natija, u.id, now());
    logCert(code);
    if (old) { run("UPDATE cert_log SET status='almashtirildi',status_at=?,reason=?,new_code=?,status_by=? WHERE code=?", now(), mtxt(b.reason, 300), code, u.id, old.code);
      log(u.id, 'sertifikat.almashtirildi', { code: old.code, new_code: code, name: old.name, reason: mtxt(b.reason, 300) }); }
    else log(u.id, 'sertifikat.berildi', { code, name: f.name, num: f.sch, cls: f.cls, natija: f.natija });
    return { code };
  });
};
// bekor qilish: har qanday sertifikat (avtomatik yoki qo'lda berilgan) — sababi bilan; daftarda qoladi, QR "Bekor qilingan" deydi
A['certs.revoke'] = (u, b) => {
  need(canCert(u), 'Sertifikatni bekor qilish huquqingiz yo‘q');
  const g = one('SELECT * FROM cert_log WHERE code=?', String(b?.code || '')); if (!g) bad('Sertifikat topilmadi');
  if (g.status) bad('Bu sertifikat allaqachon ' + (g.status === 'bekor' ? 'bekor qilingan' : 'almashtirilgan'));
  const reason = mtxt(b?.reason, 300); if (reason.length < 3) bad('Bekor qilish sababini yozing');
  run("UPDATE cert_log SET status='bekor',status_at=?,reason=?,status_by=? WHERE code=?", now(), reason, u.id, g.code);
  log(u.id, 'sertifikat.bekor', { code: g.code, name: g.name, num: g.school, cls: g.cls, reason }); return {};
};
// Butunlay o'chirish — faqat CEO: daftardan ham, ro'yxatdan ham ketadi; QR tekshiruvi "topilmadi" deydi. Tarixga yoziladi.
A['certs.purge'] = (u, b) => {
  need(u.role === 'ceo' && !u._demo, 'Sertifikatni butunlay o‘chirishni faqat CEO qiladi');
  const k = String(b?.code || '').toUpperCase(); if (b?.confirm !== true) bad('Tasdiqlash kerak');
  const g = one('SELECT * FROM cert_log WHERE code=?', k), c = one('SELECT * FROM certificates WHERE code=?', k), m = one('SELECT * FROM mcerts WHERE code=?', k);
  if (!g && !c && !m) bad('Sertifikat topilmadi');
  return tx(() => {
    run('DELETE FROM cert_log WHERE code=?', k); run('DELETE FROM certificates WHERE code=?', k); run('DELETE FROM mcerts WHERE code=?', k);
    run('INSERT OR REPLACE INTO cert_purged(code,test_id,student_id,by,at) VALUES(?,?,?,?,?)', k, c?.test_id ?? null, c?.student_id ?? null, u.id, now());
    log(u.id, 'sertifikat.ochirildi', { code: k, name: g?.name || m?.name || '', num: g?.school || m?.sch || '', cls: g?.cls || m?.cls || '', test: g?.test || m?.test || '' }); return {};
  });
};
// Egasi (o'quvchi, maktab yoki imtihon) o'chirilgan, lekin daftarda turgan imtihon sertifikatlari — ro'yxatda ko'rinib turadi
A['certs.yetim'] = u => { need(canCert(u)); return { rows: all('SELECT code,name,school,cls,test,natija,date,status,reason FROM cert_log WHERE manual=0 AND code NOT IN (SELECT code FROM certificates) ORDER BY code DESC') }; };
A['certs.assign'] = (u, b) => { need(u.role === 'ceo'); const t = one("SELECT id FROM tests WHERE id=?", +b?.test_id); return { n: t ? assignCerts(t.id) : 0 }; };
function verifyCert(code) {
  const k = String(code || '').toUpperCase();
  let g = one('SELECT * FROM cert_log WHERE code=?', k);
  if (!g && (one('SELECT 1 FROM certificates WHERE code=?', k) || one('SELECT 1 FROM mcerts WHERE code=?', k))) { logCert(k); g = one('SELECT * FROM cert_log WHERE code=?', k); }
  if (!g) return { ok: false };
  const info = { code: g.code, manual: !!g.manual, name: g.name, school: g.school, cls: g.cls, test: g.test, natija: g.natija, ribbon: g.ribbon, date: g.date };
  if (g.status) return { ok: false, revoked: true, status: g.status, reason: g.reason, status_at: (g.status_at || '').slice(0, 10), new_code: g.new_code, ...info };
  return { ok: true, ...info };
}

// ---------------------------------------------------------------- messages
// maktab ichidagi yozishmalar (sinf rahbari ↔ ota-ona, direktor ↔ sinf rahbari/ota-ona) shaxsiy:
// ularni faqat qatnashchilar ko'radi — CEO va jamoa ham o'qiy olmaydi
const PRIVATE_KINDS = ['ota', 'sinf', 'drh', 'drhs', 'dota', 'dotalar'];
function threadAccess(u, t) {
  const P = perms(u);
  if ((u.role === 'ceo' || P.sardor) && !PRIVATE_KINDS.includes(t.kind)) return { see: true, reply: true };
  if (t.kind === 'chat') return { see: isTeam(u), reply: isTeam(u) };
  if (t.kind === 'jamoa') { const mine = t.user_id === u.id; return { see: mine || (u.role === 'jamoa' && P.xabar), reply: mine || (u.role === 'jamoa' && P.xabar) }; }
  if (t.kind === 'ota') { const ok = t.user_id === u.id || (u.role === 'rahbar' && u.class_id === t.class_id); return { see: ok, reply: ok }; }
  // direktor yozishmalari: drh — direktor ↔ bitta sinf rahbari, drhs — direktor va maktabdagi hamma sinf rahbarlari guruhi,
  // dota — direktor ↔ bitta ota-ona, dotalar — direktordan ota-onalarga e'lon (ota-onalar faqat o'qiydi)
  if (t.kind === 'drh') { const ok = (u.role === 'direktor' && u.id === t.user_id) || (u.role === 'rahbar' && u.class_id === t.class_id); return { see: ok, reply: ok }; }
  if (t.kind === 'drhs') { const ok = (u.role === 'direktor' && u.school_id === t.school_id) || (u.role === 'rahbar' && one('SELECT school_id FROM classes WHERE id=?', u.class_id)?.school_id === t.school_id); return { see: ok, reply: ok }; }
  if (t.kind === 'dota') { const ok = u.id === t.user_id || (u.role === 'direktor' && u.school_id === t.school_id); return { see: ok, reply: ok }; }
  if (t.kind === 'dotalar') { if (u.role === 'direktor' && u.school_id === t.school_id) return { see: true, reply: true }; if (u.role === 'ota') return { see: kidInSchool(u, t.school_id, t.class_id), reply: false }; if (u.role === 'rahbar' && (!t.class_id || u.class_id === t.class_id) && one('SELECT school_id FROM classes WHERE id=?', u.class_id)?.school_id === t.school_id) return { see: true, reply: false }; return { see: false, reply: false }; }
  if (t.kind === 'sinf') {
    if (u.role === 'rahbar' && u.class_id === t.class_id) return { see: true, reply: true };
    if (u.role === 'ota') { const k = kidsOfPhone(phone9(u.phone)); const ok = k.some(id => one('SELECT class_id FROM students WHERE id=?', id)?.class_id === t.class_id); return { see: ok, reply: false }; }
  }
  return { see: false, reply: false };
}
function visibleThreads(u) {
  let rows;
  if (u.role === 'ota') { const kids = kidsOfPhone(phone9(u.phone)); const cls = [...new Set(kids.map(id => one('SELECT class_id FROM students WHERE id=?', id)?.class_id).filter(Boolean))]; const sch = [...new Set(cls.map(schoolOfClass))];
    rows = all(`SELECT * FROM threads WHERE user_id=? OR (kind IN ('sinf','dotalar') AND (class_id IN (${inList(cls)}) OR (class_id IS NULL AND school_id IN (${inList(sch)})))) ORDER BY updated_at DESC LIMIT 500`, u.id, ...cls, ...sch); }
  else if (u.role === 'rahbar') { const sid = schoolOfClass(u.class_id); rows = all('SELECT * FROM threads WHERE user_id=? OR class_id=? OR (kind IN (\'drhs\',\'dotalar\') AND school_id=?) ORDER BY updated_at DESC LIMIT 1000', u.id, u.class_id, sid); }
  else if (u.role === 'direktor') rows = all('SELECT * FROM threads WHERE user_id=? OR school_id=? ORDER BY updated_at DESC LIMIT 1000', u.id, u.school_id);
  else rows = all(`SELECT * FROM threads WHERE kind NOT IN (${inList(PRIVATE_KINDS)}) ORDER BY updated_at DESC LIMIT 1000`, ...PRIVATE_KINDS);
  rows = rows.filter(t => threadAccess(u, t).see);
  if (!u._demo) { const D = demoIds(); rows = rows.filter(t => !D.set.has(t.user_id) && !(D.school && t.school_id === D.school)); } // namuna kabinet xabarlari haqiqiy ro'yxatga chiqmaydi
  return rows.map(t => {
    const r = one('SELECT at FROM reads WHERE thread_id=? AND user_id=?', t.id, u.id)?.at || '';
    const last = one("SELECT user_id,text,image,audio<>'' AS audio,at FROM messages WHERE thread_id=? AND id NOT IN (SELECT msg_id FROM msg_hidden WHERE user_id=?) ORDER BY id DESC LIMIT 1", t.id, u.id);
    const unread = one('SELECT count(*) n FROM messages WHERE thread_id=? AND user_id!=? AND at>?', t.id, u.id, r).n;
    return { ...t, last, unread };
  });
}
function threadTitle(t, u) {
  const s = t.student_id ? studentInfo(t.student_id) : null;
  const who = one('SELECT name,role FROM users WHERE id=?', t.user_id);
  if (t.kind === 'chat') return 'Jamoa chati';
  if (t.kind === 'jamoa' && t.user_id === u?.id && u.role !== 'jamoa') return 'Loyiha jamoasi' + (s ? ' · ' + s.name : '');
  if (t.kind === 'drh') { const c = one('SELECT name,teacher_name FROM classes WHERE id=?', t.class_id); return u?.role === 'rahbar' ? `Direktor · ${who?.name || ''}` : `${c?.teacher_name || 'Sinf rahbari'} · ${c?.name || ''} sinf`; }
  if (t.kind === 'drhs') return 'Sinf rahbarlari guruhi (direktor bilan)';
  if (t.kind === 'dota') { if (u?.role === 'ota') return `Maktab direktori${s ? ' · ' + (s.name.split(' ')[1] || s.name) : ''}`; return s ? `${s.name.split(' ')[1] || s.name}ning ota-onasi · ${s.cls}` : 'Ota-ona'; }
  if (t.kind === 'dotalar') { const c = t.class_id ? one('SELECT name FROM classes WHERE id=?', t.class_id) : null; return `Direktordan e’lon · ${c ? c.name + ' sinf ota-onalari' : 'butun maktab ota-onalari'}`; }
  if (t.kind === 'sinf') { const c = one('SELECT c.name,s.num FROM classes c JOIN schools s ON s.id=c.school_id WHERE c.id=?', t.class_id); return `${mkNum(c?.num)} ${c?.name} — butun sinfga`; }
  if (t.kind === 'ota' && u?.role === 'ota') { const c = one('SELECT teacher_name FROM classes WHERE id=?', t.class_id); return `${c?.teacher_name || 'Sinf rahbari'} · ${s ? s.name.split(' ')[1] || s.name : ''}`; }
  if (t.kind === 'ota') return s ? `${s.name.split(' ')[1] || s.name}ning ota-onasi · ${mkNum(s.num)} ${s.cls}` : 'Ota-ona';
  return (who?.name || '') + (s ? ' · ' + s.name : '');
}
function recipients(t, fromId) {
  let ids = [];
  const leaders = [ceoId(), ...sardorIds()];
  if (t.kind === 'jamoa') ids = [...leaders, t.user_id, ...all("SELECT id,role,perms FROM users WHERE role='jamoa' AND active=1").filter(x => perms(x).xabar).map(x => x.id)];
  if (t.kind === 'ota') ids = [t.user_id, ...rahbarsOf(t.class_id).map(r => r.id)];
  if (t.kind === 'sinf') ids = otalarRaqamda(bolaRaqamlari(t.class_id)).map(x => x.id); // sinfdagi biror bolaning raqamiga ega ota-onalar
  if (t.kind === 'chat') ids = all("SELECT id FROM users WHERE role IN ('ceo','jamoa') AND active=1").map(x => x.id);
  if (t.kind === 'drh') ids = [t.user_id, ...rahbarsOf(t.class_id).map(r => r.id)];
  if (t.kind === 'drhs') ids = [...directorsOf(t.school_id).map(r => r.id), ...rahbarsOfSchool(t.school_id).map(r => r.id)];
  if (t.kind === 'dota') ids = [t.user_id, ...directorsOf(t.school_id).map(r => r.id)];
  if (t.kind === 'dotalar') ids = otalarRaqamda(t.class_id ? bolaRaqamlari(t.class_id) : bolaRaqamlari(0, t.school_id)).filter(x => kidInSchool(x, t.school_id, t.class_id)).map(x => x.id);
  return [...new Set(ids)].filter(id => id !== fromId);
}

module.exports = { PRIVATE_KINDS, assignCerts, logCert, recipients, threadAccess, threadTitle, verifyCert, visibleThreads };
