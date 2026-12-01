'use strict';
// MODUL: 24-kabinet-api. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const { db } = require('./00-bosh');
const { all, log, now, one, run, tx } = require('./01-baza-sxema');
const { bad, can, fixName, isTeam, need, phone9 } = require('./02-yordamchi');
const { announced } = require('./03-imtihon-bali');
const { A, nameKey } = require('./05-maktab-sinf-oquvchi');
const { ensurePin, pinTarget } = require('./08-imtihon-pin-jamoa-tarix');
const { bolaRaqamlari, checkPhone, kidsOfPhone, kirganOtalar, studentInfo, today } = require('./09-ota-ona-sozlama');
const { mkNum, mkNumQ, olovOf, tgSend } = require('./11-telegram-bot');
const { EX_NORM } = require('./16-oquv-yoli');
const { jvQiyin } = require('./17-javoblar-daftari');
const { kxQisqa } = require('./19-konikma-pasport-reja');
// ---------------- Yangi ota-ona kabineti (/a/k/ota.html): har farzandning o'quv yo'lidagi holati va sinf rahbari olgan testlardagi natijasi. Faqat o'qish.
// Boshqa bolalarning ismi va natijasi berilmaydi: faqat sinf o'rtachasi (nechta to'g'ri javob).
A['ota.get'] = u => {
  need(u.role === 'ota', 'Bu sahifa ota-onalar uchun');
  const kids = kidsOfPhone(phone9(u.phone)).map(id => {
    const s = one('SELECT s.id,s.name,s.patronymic,s.jins,s.class_id,c.name cls,c.grade,c.teacher_name,sc.num FROM students s JOIN classes c ON c.id=s.class_id JOIN schools sc ON sc.id=c.school_id WHERE s.id=? AND s.active=1', id);
    if (!s) return null;
    let sm = null; try { sm = (JSON.parse(one('SELECT data FROM yol_prog WHERE student_id=?', s.id)?.data || 'null') || {}).sum || null; } catch { }
    const yol = sm ? { total: Math.max(0, +sm.total || 0), done: Math.max(0, +sm.done || 0), cur: sm.cur ? String(sm.cur.name || '').slice(0, 90) : '', days: sm.days && typeof sm.days === 'object' ? sm.days : {}, last: String(sm.last || '').slice(0, 30),
      rep: (Array.isArray(sm.rep) ? sm.rep : []).map(x => String((x && x.name) || '').slice(0, 90)).filter(Boolean).slice(0, 5),
      groups: sm.groups && typeof sm.groups === 'object' ? sm.groups : {}, tl: (Array.isArray(sm.tl) ? sm.tl : []).filter(Array.isArray).map(r => [String(r[1] || '').slice(0, 90), String(r[2] || ''), r[5] || r[6] ? 2 : r[3] || r[4] ? 1 : 0]) } : null;
    const t = one("SELECT name,jins FROM users WHERE role='rahbar' AND class_id=? AND active=1 ORDER BY id LIMIT 1", s.class_id);
    const qiyin = jvQiyin(s.id, sm);
    const key = String(s.id), tests = [];
    for (const r of all('SELECT id,data FROM utests WHERE class_id=? ORDER BY id DESC LIMIT 200', s.class_id)) {
      let d = null; try { d = JSON.parse(r.data); } catch { } if (!d || !d.yak || !Array.isArray(d.kids) || !Array.isArray(d.qs)) continue;
      const ks = d.kids.map(String), i = ks.indexOf(key); if (i < 0) continue;
      const vars = Math.max(1, +d.vars || 1), sc = d.sc || {};
      const okOf = j => { const a = sc[ks[j]] && sc[ks[j]].a, Q = d.qs[j % vars]; return Array.isArray(a) && Array.isArray(Q) ? a.filter((x, n) => Q[n] && x === Q[n].ci).length : null; };
      const all1 = ks.map((_, j) => okOf(j)).filter(x => x != null), mine = okOf(i), abs = !!(d.abs && d.abs[key]);
      if (mine == null && !abs) continue;
      tests.push({ id: r.id, name: String(d.name || 'Test').slice(0, 120), kind: d.kind === 'ch' ? 'ch' : 'm', date: String(d.yak || d.date || '').slice(0, 20), qn: +d.n || 0, abs: mine == null, ok: mine == null ? 0 : mine,
        avg: all1.length ? Math.round(all1.reduce((x, y) => x + y, 0) / all1.length) : null });
    }
    return { id: s.id, name: s.name, jins: s.jins === 'a' || s.jins === 'e' ? s.jins : '', pat: s.patronymic || '', cls: s.cls, grade: s.grade, maktab: mkNumQ(s.num),
      ustoz: { name: (t && t.name) || s.teacher_name || '', jins: t && (t.jins === 'a' || t.jins === 'e') ? t.jins : '' }, yol, tests, qiyin, kp: kxQisqa(s.id) };
  }).filter(Boolean);
  return { me: { name: u.name || '', phone: u.phone || '' }, kids };
};
// ---------------- Yangi o'qituvchi kabineti (/a/k/ustoz.html): o'z sinfi ro'yxati va har bolaning o'quv yo'lidagi holati. Faqat o'qish.
A['ustoz.get'] = (u, b) => {
  need(u.role === 'rahbar' && u.class_id, 'Bu sahifa sinf rahbari uchun');
  const c = one('SELECT c.id,c.name,c.grade,sc.num FROM classes c JOIN schools sc ON sc.id=c.school_id WHERE c.id=?', u.class_id); if (!c) bad('Sinf topilmadi');
  const studs = all('SELECT id,name,phone,patronymic,ozi,jins FROM students WHERE active=1 AND class_id=? ORDER BY name', c.id);
  const inSet = kirganOtalar(bolaRaqamlari(c.id));
  const wk = new Date(Date.now() + 5 * 3600e3 - 6 * 86400e3).toISOString().slice(0, 10);
  const kids = studs.map(s => {
    let sm = null; try { sm = (JSON.parse(one('SELECT data FROM yol_prog WHERE student_id=?', s.id)?.data || 'null') || {}).sum || null; } catch { }
    const phones = [s.phone, ...all('SELECT phone FROM student_phones WHERE student_id=?', s.id).map(r => r.phone)].map(phone9).filter(Boolean);
    const days = sm && sm.days && typeof sm.days === 'object' ? Object.keys(sm.days).filter(d => d >= wk).length : 0;
    return { id: s.id, name: s.name, jins: s.jins === 'a' || s.jins === 'e' ? s.jins : '', started: !!sm, olov: olovOf(sm).cur, done: sm ? Math.max(0, +sm.done || 0) : 0, total: sm ? Math.max(0, +sm.total || 0) : 0, days: Math.min(7, days),
      cur: sm && sm.cur ? String(sm.cur.name || '').slice(0, 90) : '', in: phones.some(x => inSet.has(x)), tel: phones.length > 0, qiyin: jvQiyin(s.id, sm), kp: kxQisqa(s.id), ...(s.ozi === 1 ? { yangi: 1, pat: s.patronymic || '' } : {}) };
  });
  let holat = null; try { holat = JSON.parse(one('SELECT data FROM uholat WHERE class_id=?', c.id)?.data || 'null'); } catch { }
  return { me: { name: u.name, demo: !!u._demo, jins: u.jins === 'a' || u.jins === 'e' ? u.jins : '' }, cls: { id: c.id, name: c.name, grade: c.grade }, school: { num: c.num, nom: mkNumQ(c.num) }, kids, holat };
};
// ---------------- Yangi direktor kabineti (/a/k/direktor.html): o'z maktabining sinflari, ustozlari, o'quvchilari va sinf rahbarlari olgan testlar natijasi. Faqat o'qish.
A['dir.get'] = u => {
  need(u.role === 'direktor', 'Bu sahifa maktab direktori uchun');
  if (!u.school_id) bad('Sizga hali maktab biriktirilmagan. Loyiha jamoasiga xabar yozing.');
  const sc = one('SELECT id,num FROM schools WHERE id=?', u.school_id); if (!sc) bad('Sizga biriktirilgan maktab ro‘yxatda topilmadi (o‘chirilgan bo‘lishi mumkin). Loyiha jamoasiga xabar yozing.');
  const inSet = kirganOtalar(bolaRaqamlari(0, sc.id));
  const wk = new Date(Date.now() + 5 * 3600e3 - 6 * 86400e3).toISOString().slice(0, 10);
  const ago = at => { const t = Date.parse(at || ''); return Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 86400e3)) : null; };
  const classes = all('SELECT id,name,grade,teacher_name FROM classes WHERE school_id=?', sc.id).map(c => {
    const t = one("SELECT name,jins,last_login,pin FROM users WHERE role='rahbar' AND class_id=? AND active=1 ORDER BY id LIMIT 1", c.id);
    const studs = all('SELECT id,name,phone FROM students WHERE active=1 AND class_id=? ORDER BY name', c.id);
    const sco = {}; studs.forEach(s => { sco[s.id] = [0, 0, 0]; }); // [to'g'ri javoblar, savollar, testlar soni]
    const tests = []; let ochiq = 0;
    for (const r of all('SELECT id,data,updated_at FROM utests WHERE class_id=? ORDER BY id DESC LIMIT 200', c.id)) {
      let d = null; try { d = JSON.parse(r.data); } catch { } if (!d || !Array.isArray(d.kids) || !Array.isArray(d.qs)) continue;
      if (!d.yak) { ochiq++; continue; }
      const ks = d.kids.map(String), vars = Math.max(1, +d.vars || 1), s2 = d.sc || {}; let sum = 0, n = 0, qn = 0;
      ks.forEach((k, j) => { const a = s2[k] && s2[k].a, Q = d.qs[j % vars]; if (!Array.isArray(a) || !Array.isArray(Q) || !Q.length) return;
        const ok = a.filter((x, i) => Q[i] && x === Q[i].ci).length; sum += ok / Q.length; n++; qn = Q.length; if (sco[k]) { sco[k][0] += ok; sco[k][1] += Q.length; sco[k][2]++; } });
      if (n) tests.push({ name: String(d.name || 'Test').slice(0, 120), kind: d.kind === 'ch' ? 'ch' : 'm', date: String((typeof d.yak === 'string' && d.yak) || d.date || r.updated_at || '').slice(0, 20), kun: ago(r.updated_at), qn, n, avg: Math.round(sum / n * 100) });
    }
    const kids = studs.map(s => {
      let sm = null; try { sm = (JSON.parse(one('SELECT data FROM yol_prog WHERE student_id=?', s.id)?.data || 'null') || {}).sum || null; } catch { }
      const phones = [s.phone, ...all('SELECT phone FROM student_phones WHERE student_id=?', s.id).map(r => r.phone)].map(phone9).filter(Boolean);
      const days = sm && sm.days && typeof sm.days === 'object' ? Object.keys(sm.days).filter(d => d >= wk).length : 0, x = sco[s.id];
      return { id: s.id, name: s.name, started: !!sm, olov: olovOf(sm).cur, done: sm ? Math.max(0, +sm.done || 0) : 0, total: sm ? Math.max(0, +sm.total || 0) : 0, days: Math.min(7, days), in: phones.some(p => inSet.has(p)),
        tn: x[2], tp: x[1] ? Math.round(x[0] / x[1] * 100) : null, rep: sm && Array.isArray(sm.rep) ? sm.rep.map(r => String((r && r.name) || '').slice(0, 90)).filter(Boolean).slice(0, 5) : [] };
    });
    return { id: c.id, name: c.name, grade: c.grade, ustoz: { name: (t && t.name) || c.teacher_name || '', jins: t && (t.jins === 'a' || t.jins === 'e') ? t.jins : '', bor: !!t, pin: !!(t && t.pin), kun: t ? ago(t.last_login) : null }, kids, tests: tests.slice(0, 30), ochiq };
  });
  return { me: { name: u.name || '', demo: !!u._demo, jins: u.jins === 'a' || u.jins === 'e' ? u.jins : '' }, school: { nom: mkNumQ(sc.num) }, classes };
};
// Direktor ayol yoki erkak ekani (kabinetdagi banner va rasm uchun)
A['dir.jins'] = (u, b) => {
  need(u.role === 'direktor' && u.school_id, 'Bu sahifa maktab direktori uchun');
  const v = b.v === 'a' || b.v === 'e' ? b.v : ''; if (!v) bad('Ayol yoki erkak ekaningizni tanlang');
  if (!u._demo) run('UPDATE users SET jins=? WHERE id=?', v, u.id); return { jins: v };
};
// Botda o'zi yozilgan bolani sinf rahbari tasdiqlaydi yoki sinfdan chiqaradi (kabineti yopilmaydi, kim rad etgani aytiladi)
A['ustoz.kid.tasdiq'] = (u, b) => {
  need(u.role === 'rahbar' && u.class_id, 'Bu sahifa sinf rahbari uchun');
  const s = one('SELECT s.id,s.name,s.phone,c.name cls,sc.num,sc.id sid FROM students s JOIN classes c ON c.id=s.class_id JOIN schools sc ON sc.id=c.school_id WHERE s.id=? AND s.class_id=? AND s.active=1 AND s.ozi=1', +b.id, u.class_id);
  if (!s) bad('Bu o‘quvchi topilmadi yoki allaqachon ko‘rib chiqilgan');
  if (!b.rad) { run('UPDATE students SET ozi=2 WHERE id=?', s.id); log(u.id, 'oquvchi.tasdiq', { id: s.id, name: s.name }); return { ok: true }; }
  const p = phone9(s.phone);
  tx(() => {
    run('UPDATE students SET active=0 WHERE id=?', s.id);
    run('INSERT INTO trash(kind,ref_id,label,info,school_id,by,at) VALUES(?,?,?,?,?,?,?)', 'student', s.id, s.name, `${mkNum(s.num)} · ${s.cls}`, s.sid, u.id, now());
    if (p) run("UPDATE royxat SET status='rad',by=? WHERE phone=? AND rol='o' AND status='ochildi' AND trim(fam||' '||ism)=?", u.id, p, s.name);
  });
  log(u.id, 'oquvchi.rad', { id: s.id, name: s.name });
  if (p) for (const t of all('SELECT chat_id FROM tg_users WHERE phone=?', p))
    tgSend(t.chat_id, `Ma’lumotlaringiz tasdiqlanmadi.\nRad etdi: sinf rahbari ${u.name} (${mkNum(s.num)}, ${s.cls}).\n\n${s.name} bu sinf o‘quvchisi emas deb belgilandi. Maktab va sinfni tekshirib, qaytadan to‘ldiring: /start`);
  return { ok: true };
};
// Ustoz ayol yoki erkak ekani (kabinetdagi rasm uchun). Bir marta tanlanadi, tanlanmaguncha kabinet ochilmaydi.
try { db.exec("ALTER TABLE users ADD COLUMN jins TEXT DEFAULT ''"); } catch (e) { }
A['ustoz.jins'] = (u, b) => {
  need(u.role === 'rahbar' && u.class_id, 'Bu sahifa sinf rahbari uchun');
  const v = b.v === 'a' || b.v === 'e' ? b.v : ''; if (!v) bad('Ayol yoki erkak ekaningizni tanlang');
  run('UPDATE users SET jins=? WHERE id=?', v, u.id); return { jins: v };
};
// Ota-ona PIN'i: faqat shu raqamga birinchi marta PIN ochilganda ko'rsatiladi. Oldin PIN olgan ota-onaning PIN'i ustozga ko'rsatilmaydi (boshqa sinfdagi farzandlari ham bo'lishi mumkin).
function ustozOtaPin(u, p) {
  if (!p) return { pin: '', pinHol: 'raqamsiz' };
  if (u._demo) return { pin: '', pinHol: 'namuna' };
  const t = pinTarget('ota', p); if (!t) return { pin: '', pinHol: 'raqamsiz' };
  if (t.user && t.user.pin) return { pin: '', pinHol: 'bor' };
  return { pin: ensurePin(t, u.id, false).pin, pinHol: 'yangi' };
}
const ustozIsm = (v, nom) => { const x = fixName(v, 60).trim(); if (/[0-9]/.test(x)) bad(nom + 'da raqam bo‘lmaydi'); return x; };
// Sinf rahbari o'z sinfiga o'quvchi qo'shadi: familiya, ism, otasining ismi. Ota-ona raqami yozilsa, PIN beriladi.
A['ustoz.kid.add'] = (u, b) => {
  need(u.role === 'rahbar' && u.class_id, 'Bu sahifa sinf rahbari uchun');
  const fam = ustozIsm(b.fam, 'Familiya'), ism = ustozIsm(b.ism, 'Ism'), pat = ustozIsm(b.pat, 'Otasining ismi');
  if (fam.length < 2) bad('Familiyani yozing'); if (ism.length < 2) bad('Ismni yozing'); if (pat.length < 2) bad('Otasining ismini yozing');
  if (/\s/.test(fam) || /\s/.test(ism)) bad('Familiya va ism bittadan so‘z bo‘lsin');
  const name = fam + ' ' + ism, raw = String(b.phone || '').trim(), p = phone9(raw);
  if (raw && !p) bad('Telefon raqamini to‘liq yozing (masalan, 90 123 45 67)');
  checkPhone(p, 0);
  if (all('SELECT id FROM students WHERE active=1 AND class_id=?', u.class_id).length >= 60) bad('Bitta sinfda 60 tadan ko‘p o‘quvchi bo‘lmaydi');
  const twin = all('SELECT id,name FROM students WHERE class_id=? AND active=1', u.class_id).find(x => nameKey(x.name) === nameKey(name));
  if (twin) bad(`Bu sinfda «${twin.name}» allaqachon bor`);
  const jins = b.jins === 'a' || b.jins === 'e' ? b.jins : '';
  const r = run("INSERT INTO students(class_id,name,patronymic,phone,jins,manba,created_at) VALUES(?,?,?,?,?,'rahbar',?)", u.class_id, name, pat, p, jins, now());
  log(u.id, 'oquvchi.qoshish', { id: Number(r.lastInsertRowid), name, class_id: u.class_id, ustoz: true });
  return { id: Number(r.lastInsertRowid), name, ...ustozOtaPin(u, p) };
};
// Oldin qo'shilgan o'quvchiga ota-ona raqamini yozish (PIN shundan keyin beriladi)
// O'g'il / qiz: sinf rahbari o'quvchi sahifasida o'zgartiradi (banner va avatar shunga qarab chiqadi)
A['ustoz.kid.jins'] = (u, b) => {
  need(u.role === 'rahbar' && u.class_id, 'Bu sahifa sinf rahbari uchun');
  const s = one('SELECT id,name FROM students WHERE id=? AND class_id=? AND active=1', +b.id, u.class_id); if (!s) bad('O‘quvchi topilmadi');
  if (b.jins !== 'a' && b.jins !== 'e') bad('O‘g‘il yoki qiz ekanini tanlang');
  if (!u._demo) run('UPDATE students SET jins=? WHERE id=?', b.jins, s.id); return { jins: b.jins };
};
A['ustoz.kid.phone'] = (u, b) => {
  need(u.role === 'rahbar' && u.class_id, 'Bu sahifa sinf rahbari uchun');
  const s = one('SELECT * FROM students WHERE id=? AND active=1 AND class_id=?', +b.id, u.class_id); if (!s) bad('O‘quvchi topilmadi');
  const p = phone9(String(b.phone || '')); if (!p) bad('Telefon raqamini to‘liq yozing (masalan, 90 123 45 67)');
  checkPhone(p, s.id);
  run('UPDATE students SET phone=? WHERE id=?', p, s.id); run('DELETE FROM phone_hints WHERE student_id=?', s.id);
  log(u.id, 'oquvchi.telefon', { id: s.id, old: s.phone, new: p, ustoz: true });
  return { id: s.id, name: s.name, ...ustozOtaPin(u, p) };
};
// O'qituvchi o'zi tuzgan testlar (yangi kabinet): test, variantlar, kimlarga berilgani va natijalar bitta yozuvda. Faqat sinf rahbari, faqat o'z sinfi.
db.exec("CREATE TABLE IF NOT EXISTS utests(id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL, data TEXT NOT NULL, created_at TEXT, updated_at TEXT)");
const ustozCls = u => { need(u.role === 'rahbar' && u.class_id, 'Bu sahifa sinf rahbari uchun'); return u.class_id; };
A['ustoz.tests'] = u => {
  const c = ustozCls(u);
  return { rows: all('SELECT id,data FROM utests WHERE class_id=? ORDER BY id', c).map(r => { let d = null; try { d = JSON.parse(r.data); } catch { } return { id: r.id, data: d }; }).filter(r => r.data) };
};
// Sinf qaysi mavzuda, qaysi mavzu boshqa chorakka ko'chirilgan yoki rejadan olingan (yangi kabinet). Faqat sinf rahbari, o'z sinfi.
db.exec("CREATE TABLE IF NOT EXISTS uholat(class_id INTEGER PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT)");
A['ustoz.holat'] = (u, b) => {
  const c = ustozCls(u), ix = v => { const n = +v; return Number.isInteger(n) && n >= 0 && n < 400 ? n : null; };
  const cur = ix(b.cur); if (cur === null) bad('Mavzu tanlanmagan');
  const hid = {}, pl = {};
  for (const k of Object.keys(b.hid || {}).slice(0, 400)) if (ix(k) !== null) hid[ix(k)] = 1;
  for (const k of Object.keys(b.pl || {}).slice(0, 400)) { const q = +b.pl[k]; if (ix(k) !== null && q >= 1 && q <= 4) pl[ix(k)] = q; }
  run('INSERT INTO uholat(class_id,data,updated_at) VALUES(?,?,?) ON CONFLICT(class_id) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at', c, JSON.stringify({ cur, hid, pl }), now());
  return { ok: true };
};
// Umumiy skaner (CEO va natija kiritish huquqi bor jamoa): o'qituvchi o'zi tuzgan test titulini ham taniydi.
// Titul QR kodi: YX:<1000000+utests.id>:<bolaning test ro'yxatidagi o'rni>:<variant>:<savollar>:<javob soni>
const utRead = id => { const r = one('SELECT id,class_id,data FROM utests WHERE id=?', +id); if (!r) bad('Bu titulning testi topilmadi'); let d = null; try { d = JSON.parse(r.data); } catch { } if (!d || !Array.isArray(d.kids) || !Array.isArray(d.qs)) bad('Test ma’lumoti buzilgan'); return { r, d }; };
const utPos = (d, p) => { const i = +p - 1; if (!Number.isInteger(i) || i < 0 || i >= d.kids.length) bad('Bu bola test ro‘yxatida topilmadi'); return i; };
const utScore = (d, i, a) => { const q = d.qs[i % (d.vars || 1)] || d.qs[0] || []; return a.filter((x, j) => q[j] && x === q[j].ci).length; };
const utInfo = r => { const c = one('SELECT c.name cls,s.name sch FROM classes c LEFT JOIN schools s ON s.id=c.school_id WHERE c.id=?', r.class_id) || {}; return { cls: c.cls || '', sch: c.sch || '' }; };
A['skaner.ut.get'] = (u, b) => {
  need(can(u, 'kiritish')); const { r, d } = utRead(b.id), i = utPos(d, b.p), key = d.kids[i], s = d.sc && d.sc[key];
  return { test: String(d.name || 'Test'), ...utInfo(r), name: String((d.names && d.names[key]) || 'O‘quvchi'), qn: +d.n || 0, yak: !!d.yak,
    old: s && Array.isArray(s.a) ? { answers: s.a.map(x => x == null ? '-' : 'ABCDE'[x] || '-').join(''), variant: 'ABCD'[i % (d.vars || 1)], score: utScore(d, i, s.a), qn: +d.n || 0 } : null };
};
A['skaner.ut.save'] = (u, b) => {
  need(can(u, 'kiritish')); const { r, d } = utRead(b.id), i = utPos(d, b.p), key = d.kids[i];
  if (d.yak) bad('O‘qituvchi bu test natijalarini yakunlagan. Avval o‘qituvchi testni qayta ochishi kerak');
  const ans = String(b.answers || ''); if (!/^[A-E\-]+$/.test(ans) || ans.length !== (+d.n || 0)) bad('Javoblar to‘liq o‘qilmadi');
  const a = [...ans].map(c => { const k = 'ABCDE'.indexOf(c); return k < 0 ? null : k; });
  d.sc = d.sc || {}; d.sc[key] = { a }; if (d.abs) delete d.abs[key]; d.unc = (d.unc || []).filter(q => q.k != key);
  run('UPDATE utests SET data=?,updated_at=? WHERE id=?', JSON.stringify(d), now(), r.id);
  const score = utScore(d, i, a); log(u.id, 'natija.kiritish', { utest_id: r.id, kid: key, score, skaner: 1 });
  return { score, qn: +d.n || 0 };
};
A['ustoz.test.save'] = (u, b) => {
  const c = ustozCls(u); if (!b.data || typeof b.data !== 'object' || Array.isArray(b.data)) bad('Ma’lumot yo‘q');
  const data = JSON.stringify(b.data); if (data.length > 600000) bad('Ma’lumot juda katta');
  if (b.id) { const r = one('SELECT id FROM utests WHERE id=? AND class_id=?', +b.id, c); if (!r) bad('Test topilmadi'); run('UPDATE utests SET data=?,updated_at=? WHERE id=?', data, now(), r.id); return { id: r.id }; }
  if (one('SELECT count(*) n FROM utests WHERE class_id=?', c).n >= 500) bad('Testlar soni chegaraga yetdi');
  const r = run('INSERT INTO utests(class_id,data,created_at,updated_at) VALUES(?,?,?,?)', c, data, now(), now());
  return { id: Number(r.lastInsertRowid) };
};
A['ex.delete'] = (u, b) => { need(can(u, 'mashq')); run('DELETE FROM exercises WHERE id=?', b.id); run('DELETE FROM ex_answers WHERE exercise_id=?', b.id); log(u.id, 'mashq.ochirish', { id: b.id }); return {}; };
A['ex.list'] = u => {
  if (isTeam(u)) return { today: today(), norm: EX_NORM, rows: all('SELECT * FROM exercises ORDER BY day DESC,id DESC LIMIT 300').map(e => ({ ...e, options: JSON.parse(e.options), done: one('SELECT count(*) n, sum(correct) c FROM ex_answers WHERE exercise_id=?', e.id) })) };
  need(u.role === 'ota');
  const kids = kidsOfPhone(phone9(u.phone)).map(studentInfo).filter(Boolean);
  const grades = [...new Set(kids.map(k => k.grade))];
  if (!grades.length) return { today: today(), rows: [] };
  const rows = all(`SELECT * FROM exercises WHERE day<=? AND grade IN (${grades.map(() => '?').join(',')}) ORDER BY day DESC,id DESC LIMIT 60`, today(), ...grades);
  return { today: today(), rows: rows.map(e => {
    const ans = Object.fromEntries(kids.filter(k => k.grade === e.grade).map(k => [k.id, one('SELECT choice,correct FROM ex_answers WHERE exercise_id=? AND student_id=?', e.id, k.id) || null]));
    const anyDone = Object.values(ans).some(Boolean);
    return { id: e.id, grade: e.grade, day: e.day, text: e.text, image: e.image, options: JSON.parse(e.options), answers: ans, answer: anyDone ? e.answer : null, explain: anyDone ? e.explain : null };
  }) };
};
// O'quvchi kabineti: bola topshirgan imtihonlar ro'yxati va (b.id berilsa) savollar + to'g'ri javob + yechim.
// Yechimlar faqat bola qatnashgan va imtihon kuni o'tgan (yoki natija e'lon qilingan) imtihonda ochiladi.
// Bolaning o'z javoblari va to'g'ri/xato belgilari — faqat natija e'lon qilingach.
A['oq.imtihon'] = (u, b) => {
  need(u.role === 'ota');
  const kids = kidsOfPhone(phone9(u.phone)); const sid = +b.student_id || kids[0]; need(kids.includes(sid));
  const s = studentInfo(sid); if (!s) return { rows: [] };
  const td = today(); const wantId = +b.id || 0;
  const rows = all('SELECT r.test_id,r.absent,r.variant,r.answers,r.bits,r.score,r.qn,t.name,t.date FROM results r JOIN tests t ON t.id=r.test_id WHERE r.student_id=? ORDER BY t.date DESC,t.id DESC', sid);
  const out = rows.map(r => {
    const ann = announced(r.test_id, s.school_id);
    const past = /^\d{4}-\d\d-\d\d/.test(r.date || '') && r.date.slice(0, 10) < td;
    const link = r.absent ? null : one('SELECT b.kind,b.data FROM tlinks l JOIN tbank b ON b.id=l.bank_id WHERE l.test_id=? AND l.grade=?', r.test_id, s.grade);
    const open = !!link && link.kind !== 'pdf' && (ann || past);
    const o = { id: r.test_id, name: r.name, date: r.date || '', absent: !!r.absent, ann, open };
    if (ann && !r.absent) { o.score = r.score; o.qn = r.qn; }
    if (open && wantId === r.test_id) {
      let data = {}; try { data = JSON.parse(link.data) || {}; } catch (e) { }
      const v = data[r.variant || 'A'] || data.A || {}; const qs = Array.isArray(v.qs) ? v.qs : [];
      o.variant = r.variant || 'A';
      o.qs = qs.map((q, i) => {
        const sol = q.pid ? (one('SELECT sol FROM probs WHERE id=?', q.pid)?.sol || '') : '';
        const x = { q: q.q || '', img: q.img || '', o: q.o || [], oi: q.oi || [], a: q.a || '', sol };
        if (ann) { const my = (r.answers || '')[i]; if (my && my !== '-') x.my = my; const bt = (r.bits || '')[i]; if (bt === '0' || bt === '1') x.ok = bt === '1'; }
        return x;
      });
    }
    return o;
  });
  return { rows: out };
};
A['ex.answer'] = (u, b) => {
  need(u.role === 'ota');
  const e = one('SELECT * FROM exercises WHERE id=?', b.exercise_id); if (!e) bad('Mashq topilmadi');
  const sid = +b.student_id; need(kidsOfPhone(phone9(u.phone)).includes(sid));
  need(studentInfo(sid)?.grade === e.grade, 'Bu mashq boshqa sinf uchun');
  const ch = String(b.choice || '').toUpperCase().slice(0, 1); if (!ch) bad('Javobni tanlang');
  const prev = one('SELECT * FROM ex_answers WHERE exercise_id=? AND student_id=?', e.id, sid);
  if (!prev) run('INSERT INTO ex_answers(exercise_id,student_id,choice,correct,at) VALUES(?,?,?,?,?)', e.id, sid, ch, ch === e.answer ? 1 : 0, now());
  const p = prev || { choice: ch, correct: ch === e.answer ? 1 : 0 };
  return { choice: p.choice, correct: !!p.correct, answer: e.answer, explain: e.explain };
};

