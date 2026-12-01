'use strict';
// MODUL: 14-tuman-namuna-kabinet. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const crypto = require('node:crypto');
const fs = require('node:fs');
const { BACKUPS, db } = require('./00-bosh');
const { all, log, now, one, run } = require('./01-baza-sxema');
const { PERMS, bad, clsName, fixName, gradeOf, need, oldinNom, str } = require('./02-yordamchi');
const { A } = require('./05-maktab-sinf-oquvchi');
const { getSet, setSet } = require('./09-ota-ona-sozlama');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const sesT = (...a) => require('./25-kirish-sessiya').sesT(...a);
// ======== TUMAN RO'YXATI: rasmiy ro'yxatdan 1–4-sinflarni bir martada kiritish (faqat CEO) ========
// Faqat familiya, ism, otasining ismi, sinf va ID saqlanadi. JShShIR, hujjat, tug'ilgan sana, millat va telefonlar KIRITILMAYDI.
try { db.exec("ALTER TABLE students ADD COLUMN patronymic TEXT DEFAULT ''"); } catch (e) { }
try { db.exec("ALTER TABLE students ADD COLUMN ext_id TEXT DEFAULT ''"); } catch (e) { }
try { db.exec("ALTER TABLE students ADD COLUMN flag TEXT DEFAULT ''"); } catch (e) { }
try { db.exec('CREATE INDEX IF NOT EXISTS ix_students_ext ON students(ext_id)'); } catch (e) { }
const impKey = n => String(n || '').toLowerCase().replace(/[`‘’'ʻʼ´]/g, '').replace(/x/g, 'h').replace(/q/g, 'k').replace(/\s+/g, ' ').trim();
function tumanImport(u, data, dry) {
  const schools = Array.isArray(data?.schools) ? data.schools : [], rows = Array.isArray(data?.rows) ? data.rows : [], fx = data?.fixes || {};
  if (!schools.length || !rows.length) bad('Fayl noto‘g‘ri: maktablar yoki o‘quvchilar topilmadi');
  const DS = demoIds().school;
  const st = { schoolsNew: 0, classesNew: 0, added: 0, matched: 0, moved: 0, renamed: 0, merged: 0, flagged: 0, skipped: 0, bySchool: {} };
  db.exec('BEGIN');
  try {
    const sid = {};
    for (const s of schools) {
      let r = s.num ? one('SELECT id FROM schools WHERE num=?', +s.num) : one('SELECT id FROM schools WHERE lower(name)=lower(?)', String(s.name));
      if (!r) {
        let num = +s.num || 0; if (!num) { num = 101; while (one('SELECT 1 FROM schools WHERE num=?', num)) num++; }
        r = { id: Number(run('INSERT INTO schools(num,name,created_at) VALUES(?,?,?)', num, s.num ? '' : str(s.name, 120), now()).lastInsertRowid) }; st.schoolsNew++;
      }
      if (r.id === DS) bad('Namuna maktab bilan to‘qnashuv'); sid[s.key] = r.id;
    }
    const clsId = (school, name) => { const cn = clsName(name); if (!cn) return 0; let c = one('SELECT id FROM classes WHERE school_id=? AND name=?', school, cn);
      if (!c) { c = { id: Number(run('INSERT INTO classes(school_id,name,grade) VALUES(?,?,?)', school, cn, gradeOf(cn)).lastInsertRowid) }; st.classesNew++; } return c.id; };
    const findSt = (key, cls, name) => one('SELECT s.* FROM students s JOIN classes c ON c.id=s.class_id WHERE s.active=1 AND c.school_id=? AND c.name=? AND s.name=?', sid[key], clsName(cls), name);
    // 1) qo'lda aniqlangan tuzatishlar: ikki marta yozilganlarni birlashtirish, ism to'g'rilash, belgi qo'yish
    for (const m of fx.merge || []) {
      const k = findSt(m.school, m.cls, m.keep), d = findSt(m.school, m.cls, m.drop); if (!k || !d || k.id === d.id) continue;
      for (const r of all('SELECT * FROM results WHERE student_id=?', d.id)) {
        const kr = one('SELECT * FROM results WHERE test_id=? AND student_id=?', r.test_id, k.id);
        if (!kr) run('UPDATE results SET student_id=? WHERE id=?', k.id, r.id);
        else if (kr.absent && !r.absent) { run('DELETE FROM results WHERE id=?', kr.id); run('UPDATE results SET student_id=? WHERE id=?', k.id, r.id); }
        else run('DELETE FROM results WHERE id=?', r.id);
      }
      try { run('UPDATE OR IGNORE javoblar SET student_id=? WHERE student_id=?', k.id, d.id); } catch (e) { } try { run('UPDATE OR IGNORE dars_voqea SET student_id=? WHERE student_id=?', k.id, d.id); } catch (e) { }
      for (const t of ['notes', 'rnotes', 'ex_answers', 'iresults', 'certificates']) { try { run(`UPDATE OR IGNORE ${t} SET student_id=? WHERE student_id=?`, k.id, d.id); } catch (e) { } }
      run('UPDATE students SET active=0 WHERE id=?', d.id); st.merged++;
    }
    for (const m of fx.rename || []) { const s = findSt(m.school, m.cls, m.from); if (s) { run('UPDATE students SET name=? WHERE id=?', m.to, s.id); st.renamed++; } }
    for (const m of fx.flag || []) { const s = findSt(m.school, m.cls, m.name); if (s) { run('UPDATE students SET flag=? WHERE id=?', str(m.note, 200), s.id); st.flagged++; } }
    const moveTo = {}; for (const m of fx.move || []) { const s = findSt(m.school, m.cls, m.name); if (s) moveTo[m.id] = s.id; }
    // 2) asosiy ro'yxat
    const claimed = new Set();
    const pool = {}; // maktab -> saytdagi faol bolalar
    for (const key of Object.keys(sid)) pool[key] = all('SELECT s.id,s.name,s.ext_id,c.name cls FROM students s JOIN classes c ON c.id=s.class_id WHERE s.active=1 AND c.school_id=?', sid[key]);
    for (const r of rows) {
      const school = sid[r.s]; if (!school) { st.skipped++; continue; }
      const name = fixName(r.n, 120), pat = fixName(r.p || '', 120), ext = str(r.id, 40), cid = clsId(school, r.c);
      if (!cid || name.split(' ').length < 2) { st.skipped++; continue; }
      const bs = (st.bySchool[r.s] ||= { added: 0, matched: 0 });
      let ex = (ext && one('SELECT id,class_id FROM students WHERE ext_id=? AND active=1', ext)) || (moveTo[ext] ? one('SELECT id,class_id FROM students WHERE id=?', moveTo[ext]) : null);
      if (!ex) { const k = impKey(name), p = pool[r.s] || [];
        const c = p.filter(x => !claimed.has(x.id) && !x.ext_id && impKey(x.name) === k);
        const pick = c.find(x => x.cls === clsName(r.c)) || c[0]; if (pick) ex = one('SELECT id,class_id FROM students WHERE id=?', pick.id); }
      if (ex) {
        claimed.add(ex.id); if (ex.class_id !== cid) st.moved++;
        run("UPDATE students SET name=?,patronymic=?,ext_id=?,class_id=?,flag=CASE WHEN ? THEN '' ELSE flag END WHERE id=?", name, pat, ext, cid, moveTo[ext] === ex.id ? 1 : 0, ex.id);
        st.matched++; bs.matched++;
      } else {
        run('INSERT INTO students(class_id,name,patronymic,ext_id,phone,active,created_at) VALUES(?,?,?,?,?,1,?)', cid, name, pat, ext, '', now()); st.added++; bs.added++;
      }
    }
    if (dry) db.exec('ROLLBACK');
    else { db.exec('COMMIT'); log(u.id, 'royxat.import', { tuman: true, added: st.added, matched: st.matched, moved: st.moved, merged: st.merged, schools: st.schoolsNew }); }
  } catch (e) { try { db.exec('ROLLBACK'); } catch (x) { } throw e; }
  return st;
}
A['tuman.import'] = (u, b) => {
  need(u.role === 'ceo' && !u._demo, 'Tuman ro‘yxatini faqat CEO kiritadi');
  if (!b.dry) { // kiritishdan oldin butun bazaning nusxasi (Zaxira nusxa bo'limidan tiklasa bo'ladi)
    fs.mkdirSync(BACKUPS, { recursive: true });
    const safe = oldinNom(); db.exec(`VACUUM INTO '${safe.replace(/'/g, "''")}'`);
  }
  return tumanImport(u, b.data, !!b.dry);
};
// ======== NAMUNA KABINET: CEO har bir rolning kabinetini o'sha odam ko'zi bilan ko'radi ========
// Namuna ma'lumotlar (yashirin maktab, sinflar, bolalar, foydalanuvchilar) haqiqiy ro'yxat, reyting, statistika va xabarlarga qo'shilmaydi.
// Namuna foydalanuvchilar active=0 — ular bilan PIN orqali kirib bo'lmaydi, faqat CEO o'z sessiyasidan "ko'zi bilan" ochadi.
const DEMO_ROLES = { sardor: 'Jamoa sardori', jamoa: 'Jamoa a‘zosi', direktor: 'Direktor', rahbar: 'Sinf rahbari', ota: 'O‘quvchi / ota-ona' };
const DEMO_PHONE = '000000077';
function demoIds() { let u = {}; try { u = JSON.parse(getSet('demo_users') || '{}') || {}; } catch { } return { school: +getSet('demo_school') || 0, users: u, set: new Set(Object.values(u).map(Number)) }; }
const isDemoUser = id => demoIds().set.has(+id);
function demoEnsure() {
  const D = demoIds();
  if (D.school && one('SELECT 1 FROM schools WHERE id=?', D.school) && Object.keys(D.users).length === 5 && Object.values(D.users).every(id => one('SELECT 1 FROM users WHERE id=?', id))) return D;
  let num = 9000; while (one('SELECT 1 FROM schools WHERE num=?', num)) num++;
  const sid = Number(run("INSERT INTO schools(num,name,director_name,director_phone,test) VALUES(?,?,?,?,1)", num, 'Namuna maktab', 'Namuna Direktor', '').lastInsertRowid);
  // 6 ta sinf, har birida 22–28 bola; bir qismida ota-ona telefoni bor, bir qismida yo'q
  const FAM = ['Aliyev', 'Karimov', 'Rahimov', 'Tursunov', 'Qodirov', 'Ergashev', 'Nurmatov', 'Xolmatov', 'Sobirov', 'Yusupov', 'Hamidov', 'Abdullayev', 'Rustamov', 'Mirzayev', 'Ismoilov', 'Jo‘rayev', 'Saidov', 'Usmonov', 'Haydarov', 'Normatov', 'Bozorov', 'To‘xtayev', 'Murodov', 'Olimov', 'Sharipov', 'Fayzullayev', 'Qurbonov', 'Raximov', 'Xudoyberdiyev', 'Shukurov'];
  const BOY = ['Jasur', 'Bekzod', 'Sardor', 'Azizbek', 'Islom', 'Otabek', 'Doniyor', 'Behruz', 'Javohir', 'Shohruh', 'Abdulloh', 'Muhammadali', 'Ibrohim', 'Asadbek', 'Samandar', 'Diyorbek', 'Ulug‘bek', 'Firdavs', 'Amirxon', 'Sanjar'];
  const GIRL = ['Madina', 'Sevara', 'Malika', 'Dilnoza', 'Zarina', 'Nilufar', 'Shahzoda', 'Gulnoza', 'Mohinur', 'Sarvinoz', 'Robiya', 'Oydin', 'Mubina', 'Hilola', 'Durdona', 'Kamola', 'Zilola', 'Muslima', 'Asal', 'Sabina'];
  const fem = f => f.endsWith('ov') || f.endsWith('ev') ? f + 'a' : f;
  const CL = [['2-A', 2, 'Namuna O‘qituvchi'], ['2-B', 2, 'Raximova Nodira'], ['3-A', 3, 'Karimova Feruza'], ['3-B', 3, 'Toshev Anvar'], ['4-A', 4, 'Saidova Gulchehra'], ['4-B', 4, 'Olimova Barno']];
  const used = new Set(); let ph = 1000, k = 0; const cls = {};
  for (const [nm, gr, tch] of CL) {
    const cid = Number(run('INSERT INTO classes(school_id,name,grade,teacher_name) VALUES(?,?,?,?)', sid, nm, gr, tch).lastInsertRowid); cls[nm] = cid;
    const n = 22 + ((k * 7) % 7);
    for (let i = 0; i < n; i++, k++) {
      let name; do { const f = FAM[crypto.randomInt(FAM.length)], g = crypto.randomInt(2); name = g ? fem(f) + ' ' + GIRL[crypto.randomInt(GIRL.length)] : f + ' ' + BOY[crypto.randomInt(BOY.length)]; } while (used.has(name)); used.add(name);
      const phone = (nm === '2-A' && i === 0) || (nm === '4-B' && i === 0) ? DEMO_PHONE : crypto.randomInt(10) < 6 ? '00' + String(1000000 + ph++) : '';
      run('INSERT INTO students(class_id,name,phone,active) VALUES(?,?,?,1)', cid, name, phone);
    }
  }
  const c2 = cls['2-A'];
  const mk = (role, name, extra = {}) => Number(run('INSERT INTO users(role,name,phone,pin,school_id,class_id,perms,active,consent_at) VALUES(?,?,?,?,?,?,?,0,?)',
    role, name, extra.phone || '', 'demo-' + crypto.randomBytes(9).toString('hex'), extra.school_id ?? null, extra.class_id ?? null, extra.perms || '{}', extra.consent || null).lastInsertRowid);
  const users = {
    sardor: mk('jamoa', 'Namuna Sardor', { perms: JSON.stringify(Object.fromEntries(PERMS.map(k => [k, true]).concat([['sardor', true]]))) }),
    jamoa: mk('jamoa', 'Namuna Jamoa a‘zosi', { perms: JSON.stringify({ kiritish: true }) }),
    direktor: mk('direktor', 'Namuna Direktor', { school_id: sid }),
    rahbar: mk('rahbar', 'Namuna O‘qituvchi', { school_id: sid, class_id: c2 }),
    ota: mk('ota', 'Namuna Ota-ona', { phone: DEMO_PHONE, consent: now() }),
  };
  setSet('demo_school', sid); setSet('demo_users', JSON.stringify(users));
  // namuna natijalar: mavjud sinovlarga (eng ko'pi 2 ta) to'qima ballar; faqat namuna maktabda qoladi
  for (const t of all('SELECT id,date FROM tests ORDER BY id DESC LIMIT 2')) {
    const at = (t.date || '2026-10-24') + 'T10:00:00.000Z';
    for (const st of all('SELECT s.id,c.grade FROM students s JOIN classes c ON c.id=s.class_id WHERE c.school_id=?', sid)) {
      const absent = crypto.randomInt(100) < 6 ? 1 : 0; const lvl = crypto.randomInt(100);
      const sc = absent ? null : Math.max(0, Math.min(20, Math.round((lvl < 15 ? 15 : lvl < 45 ? 10 : 5) + (crypto.randomInt(9) - 3))));
      try { run('INSERT OR IGNORE INTO results(test_id,student_id,absent,mode,answers,bits,score,qn,entered_by,at,ok,nq) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', t.id, st.id, absent, 'ball', '', '', sc, 20, users.jamoa, at, sc, 20); } catch (e) { }
    }
    try { run('INSERT OR IGNORE INTO announcements(test_id,school_id,at) VALUES(?,?,?)', t.id, sid, at); } catch (e) { }
  }
  return demoIds();
}
function demoWipe() {
  const D = demoIds(); const ids = [...D.set];
  const tr = (q, ...a) => { try { run(q, ...a); } catch (e) { } };
  if (D.school) {
    const cls = all('SELECT id FROM classes WHERE school_id=?', D.school).map(r => r.id);
    const st = cls.length ? all(`SELECT id FROM students WHERE class_id IN (${cls.map(() => '?').join(',')})`, ...cls).map(r => r.id) : [];
    const inS = st.map(() => '?').join(',') || 'NULL';
    for (const t of ['results', 'notes', 'student_phones', 'phone_hints', 'ex_answers', 'iresults', 'rnotes', 'certificates']) tr(`DELETE FROM ${t} WHERE student_id IN (${inS})`, ...st);
    const th = all(`SELECT id FROM threads WHERE school_id=? OR class_id IN (${cls.map(() => '?').join(',') || 'NULL'}) OR user_id IN (${ids.map(() => '?').join(',') || 'NULL'})`, D.school, ...cls, ...ids).map(r => r.id);
    for (const t of th) { tr('DELETE FROM messages WHERE thread_id=?', t); tr('DELETE FROM reads WHERE thread_id=?', t); tr('DELETE FROM threads WHERE id=?', t); }
    tr(`DELETE FROM iresults WHERE itest_id IN (SELECT id FROM itests WHERE school_id=?)`, D.school); tr('DELETE FROM itests WHERE school_id=?', D.school);
    tr(`DELETE FROM students WHERE id IN (${inS})`, ...st); tr('DELETE FROM classes WHERE school_id=?', D.school);
    tr('DELETE FROM trash WHERE school_id=?', D.school); tr('DELETE FROM tg_requests WHERE class_id IN (' + (cls.map(() => '?').join(',') || 'NULL') + ')', ...cls);
    tr('DELETE FROM approvals WHERE school_id=?', D.school); tr('DELETE FROM announcements WHERE school_id=?', D.school); tr('DELETE FROM schools WHERE id=?', D.school);
  }
  for (const id of ids) { tr('DELETE FROM audit WHERE user_id=?', id); tr('DELETE FROM push_subs WHERE user_id=?', id); tr('DELETE FROM trash WHERE by=?', id); tr('DELETE FROM reads WHERE user_id=?', id); tr('DELETE FROM users WHERE id=?', id); }
  tr('UPDATE sessions SET as_user=NULL WHERE as_user IS NOT NULL');
  setSet('demo_school', ''); setSet('demo_users', '');
}
// namuna kabinetda ham ishlatib bo'lmaydigan (haqiqiy odamlarga yoki butun saytga ta'sir qiladigan) amallar
const DEMO_BLOCK = new Set(['migratsiya.ruxsat', 'school.wipe', 'royxat.act', 'ustoz.kid.tasdiq', 'pin.issue', 'pin.revoke', 'team.save', 'team.remove', 'backup.restore', 'settings.save', 'tg.approve', 'push.sub', 'certs.revoke', 'certs.assign', 'mcerts.save', 'approve', 'unapprove', 'results.import', 'students.import', 'school.delete', 'thread.forward']);
A['demo.info'] = u => { need(u.role === 'ceo' && !u._demo); const D = demoIds();
  const pj = id => { const x = id ? one('SELECT perms FROM users WHERE id=?', id) : null; try { return JSON.parse(x?.perms || '{}'); } catch { return {}; } };
  const all1 = Object.fromEntries(PERMS.map(k => [k, true]));
  return { ready: !!D.school, roles: DEMO_ROLES, perms: { sardor: D.users.sardor ? pj(D.users.sardor) : all1, jamoa: D.users.jamoa ? pj(D.users.jamoa) : { kiritish: true } } }; };
A['demo.enter'] = (u, b, req) => {
  need(u.role === 'ceo' && !u._demo); const role = String(b.role || ''); if (!DEMO_ROLES[role]) bad('Noto‘g‘ri rol');
  const D = demoEnsure(), id = D.users[role];
  if (role === 'jamoa' || role === 'sardor') { const p = {}; for (const k of [...PERMS, 'kuzatuvchi']) if (b.perms && b.perms[k]) p[k] = true; if (role === 'sardor') p.sardor = true; if (role === 'jamoa') delete p.sardor; run('UPDATE users SET perms=? WHERE id=?', JSON.stringify(p), id); }
  run('UPDATE sessions SET as_user=? WHERE token=?', id, sesT(req));
  return { ok: true };
};
A['demo.reset'] = u => { need(u.role === 'ceo' && !u._demo); demoWipe(); demoEnsure(); return { ok: true }; };

module.exports = { DEMO_BLOCK, DEMO_ROLES, demoIds, isDemoUser };
