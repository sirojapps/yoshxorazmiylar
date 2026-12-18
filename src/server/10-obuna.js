'use strict';
// MODUL: 10-obuna. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const { db } = require('./00-bosh');
const { all, log, now, one, run } = require('./01-baza-sxema');
const { bad, can, ceoRow, isTeam, need, phone9, str } = require('./02-yordamchi');
const { sardorIds } = require('./03-imtihon-bali');
const { A, canKey, inList, nameKey } = require('./05-maktab-sinf-oquvchi');
const { PB_LOCKED, PB_SRC, PB_TOPIC, dmOchiq, probRow } = require('./06-misollar-bazasi');
const { MAVZU, ceoId, getSet, itestsFor, kidsOfPhone, parentsOf, rahbarExtras, setSet, siteUrl, studentInfo, text, today } = require('./09-ota-ona-sozlama');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const mkNum = (...a) => require('./11-telegram-bot').mkNum(...a);
const notifyUsers = (...a) => require('./11-telegram-bot').notifyUsers(...a);
const visibleThreads = (...a) => require('./13-sertifikat-xabar').visibleThreads(...a);
const pushUsers = (...a) => require('./15-bildirishnoma').pushUsers(...a);
// ================= HAR BOLA UCHUN OBUNA (kod auditi 8-band, 24.11.2026; Siroj qarorlari 12.11 va 14.11.2026)
// Kim to'lasa — O'SHA BOLAGA ochiladi; o'qituvchi (rahbar, direktor) bepul. Oylik: shu oy oxirigacha; yillik: O'QUV YILI oxirigacha (25-avgust).
// Narx QOLGAN KUNLARGA qarab: oylik = oy narxi × qolgan kun / oydagi kun; yillik = 25-avgustgacha oyma-oy summasi − 20% (birdaniga to'lagani uchun).
// 100 so'mgacha yaxlitlanadi. Narx: oyiga 25 000; birinchi o'quv yili (2027-yil 25-avgustgacha) "Ochilish narxi" 15 000.
// Yozuvlar HECH QACHON o'chmaydi (maktab o'chirilsa ham): bekor qilinsa faqat belgi qo'yiladi. Obuna bola + telefon + ismga bog'lanadi:
// bola qayta ro'yxatdan o'tsa (yangi yozuv), o'sha raqam va ism bo'yicha obunasi davom etadi.
// To'lov tizimi (Click/Payme) ulanguncha obunani CEO qo'lda yoqadi; ota-ona kabinetidan so'rov yuboradi.
// Eski sinf obunasi (classes.obuna) ham amal qiladi: sinf yoqilgan bo'lsa (masalan maktab to'lagan) — sinfning hamma bolasi obunali.
db.exec(`CREATE TABLE IF NOT EXISTS obunalar(id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL, phone TEXT DEFAULT '', ism TEXT DEFAULT '',
  turi TEXT NOT NULL, boshlanish TEXT NOT NULL, tugash TEXT NOT NULL, summa INTEGER DEFAULT 0, manba TEXT DEFAULT 'ceo', tolov_id TEXT DEFAULT '',
  izoh TEXT DEFAULT '', by INTEGER, at TEXT, bekor INTEGER DEFAULT 0, bekor_at TEXT, bekor_by INTEGER, eslatma INTEGER DEFAULT 0)`);
db.exec(`CREATE TABLE IF NOT EXISTS obuna_sorov(id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL, user_id INTEGER, phone TEXT DEFAULT '', turi TEXT DEFAULT '',
  status TEXT DEFAULT 'yangi', at TEXT, by INTEGER, javob_at TEXT)`);
for (const q of ['obunalar(student_id)', 'obunalar(phone)', 'obunalar(tugash)', 'obuna_sorov(status)']) try { db.exec(`CREATE INDEX IF NOT EXISTS ix_${q.replace(/\W+/g, '_')} ON ${q}`); } catch (e) { }
const OB_DEF = { obuna_narx: 25000, obuna_ochilish_narx: 15000, obuna_ochilish_gacha: '2027-08-25', obuna_chegirma: 20 };
const obSet = k => { const v = getSet(k); return v === '' ? OB_DEF[k] : (typeof OB_DEF[k] === 'number' ? Math.max(0, +v || 0) : v); };
const obMajburiy = () => getSet('obuna_majburiy') === '1'; // yoqilsa: ota-ona darsni faqat obuna bilan ochadi (to'lov tizimi ulangach)
const kunSoni = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m: 1..12
const sanaQosh = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const oquvYiliOxiri = d => { const y = +d.slice(0, 4); return d <= `${y}-08-25` ? `${y}-08-25` : `${y + 1}-08-25`; };
const yuz = x => Math.round(x / 100) * 100;
function obunaNarx(d = today()) {
  // o'quv yili 2-sentyabrdan 25-avgustgacha (Siroj, 14.11.2026): yozgi ta'tilda (26-avgust – 1-sentyabr) obuna 2-sentyabrdan boshlanadi
  if (d.slice(5) > '08-25' && d.slice(5) < '09-02') d = d.slice(0, 4) + '-09-02';
  const oyN = d <= obSet('obuna_ochilish_gacha') ? obSet('obuna_ochilish_narx') : obSet('obuna_narx'), asosiy = obSet('obuna_narx');
  const qism = (y, m, k) => { const n = kunSoni(y, m), oxir = m === 8 ? 25 : n, bosh = m === 9 ? Math.max(k, 2) : k, q = Math.max(0, oxir - bosh + 1); return { q, n, oxir, sum: oyN * q / n }; };
  const y0 = +d.slice(0, 4), m0 = +d.slice(5, 7), k0 = +d.slice(8, 10), o = qism(y0, m0, k0);
  const oy = { turi: 'oy', boshlanish: d, tugash: `${d.slice(0, 7)}-${String(o.oxir).padStart(2, '0')}`, kun: o.q, summa: yuz(o.sum) };
  let sum = o.sum, kun = o.q, y = y0, m = m0;
  while (m !== 8) { m++; if (m > 12) { m = 1; y++; } const x = qism(y, m, 1); sum += x.sum; kun += x.q; }
  const chegirma = obSet('obuna_chegirma'), oyma = yuz(sum), summa = yuz(sum * (100 - chegirma) / 100);
  const yil = { turi: 'yil', boshlanish: d, tugash: `${y}-08-25`, kun, oyma, summa, chegirma, tejash: Math.max(0, oyma - summa) };
  return { oy, yil, oyNarx: oyN, asosiy, ochilish: oyN < asosiy, ochilishGacha: obSet('obuna_ochilish_gacha') };
}
// bolaning amaldagi obunasi (eng kech tugaydigani) — yoki null
function obunaOf(sid, d = today()) {
  const s = one('SELECT s.id,s.name,s.phone,c.obuna FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=?', sid); if (!s) return null;
  let r = one("SELECT * FROM obunalar WHERE student_id=? AND bekor=0 AND boshlanish<=? AND tugash>=? ORDER BY tugash DESC LIMIT 1", sid, d, d);
  if (!r) { // qayta ro'yxatdan o'tgan bola: eski yozuvdagi obuna shu raqam va ism bilan davom etadi
    const ps = [phone9(s.phone), ...all('SELECT phone FROM student_phones WHERE student_id=?', sid).map(x => phone9(x.phone))].filter(Boolean);
    if (ps.length) r = all(`SELECT o.* FROM obunalar o LEFT JOIN students x ON x.id=o.student_id AND x.active=1 WHERE x.id IS NULL AND o.bekor=0 AND o.boshlanish<=? AND o.tugash>=? AND o.phone IN (${ps.map(() => '?').join(',')}) ORDER BY o.tugash DESC`, d, d, ...ps).find(o => nameKey(o.ism) === nameKey(s.name)) || null;
  }
  if (r) return { id: r.id, turi: r.turi, boshlanish: r.boshlanish, tugash: r.tugash, manba: r.manba };
  if (s.obuna) return { id: 0, turi: 'sinf', boshlanish: '', tugash: oquvYiliOxiri(d), manba: 'sinf' };
  return null;
}
const obunaBor = sid => !!obunaOf(sid);
const faolObunaSet = (d = today()) => new Set(all('SELECT student_id FROM obunalar WHERE bekor=0 AND boshlanish<=? AND tugash>=?', d, d).map(r => r.student_id));
const obKid = (sid, d) => { const si = studentInfo(sid); if (!si) return null; const o = obunaOf(sid, d); return { id: si.id, name: si.name, cls: si.cls, grade: si.grade, maktab: mkNum(si.num), obuna: o, sorov: !!one("SELECT 1 FROM obuna_sorov WHERE student_id=? AND status='yangi'", sid) }; };
// Narxlar va bolalarning obuna holati. Ota-ona — o'z bolalari; sinf rahbari — o'z sinfi; direktor — o'z maktabi; jamoa — so'ralgan bolalar yoki sinf.
A['obuna.holat'] = (u, b) => {
  const d = today(); let ids = [];
  if (u.role === 'ota') ids = kidsOfPhone(phone9(u.phone));
  else if (u.role === 'rahbar') ids = all('SELECT id FROM students WHERE class_id=? AND active=1', u.class_id).map(r => r.id);
  else if (u.role === 'direktor') ids = all('SELECT s.id FROM students s JOIN classes c ON c.id=s.class_id WHERE c.school_id=? AND s.active=1', u.school_id).map(r => r.id);
  else if (isTeam(u)) ids = Array.isArray(b.ids) ? b.ids.slice(0, 500).map(Number).filter(Boolean) : b.class_id ? all('SELECT id FROM students WHERE class_id=? AND active=1', +b.class_id).map(r => r.id) : [];
  else need(false);
  return { narx: obunaNarx(d), majburiy: obMajburiy(), bolalar: ids.map(id => obKid(id, d)).filter(Boolean), bugun: d };
};
// Ota-ona: obuna so'rovi (to'lov tizimi ulanguncha — jamoa yoqadi)
A['obuna.sorov'] = (u, b) => {
  need(u.role === 'ota', 'Obunani ota-ona so‘raydi');
  if (u._demo) bad('Bu namuna kabinet: obuna so‘rovi yuborilmaydi');
  const sid = +b.student_id; need(kidsOfPhone(phone9(u.phone)).includes(sid), 'Faqat o‘z farzandingiz uchun');
  const turi = b.turi === 'yil' ? 'yil' : 'oy';
  if (one("SELECT 1 FROM obuna_sorov WHERE student_id=? AND status='yangi'", sid)) return { ok: true, avval: true };
  run('INSERT INTO obuna_sorov(student_id,user_id,phone,turi,status,at) VALUES(?,?,?,?,?,?)', sid, u.id, phone9(u.phone), turi, 'yangi', now());
  const si = studentInfo(sid); log(u.id, 'obuna.sorov', { student_id: sid, name: si && si.name, turi });
  if (process.env.YX_TEST !== '1') { pushUsers([ceoId(), ...sardorIds()], 'Yangi obuna so‘rovi: ' + (si ? si.name : ''), '/#obuna', 'obuna'); notifyUsers([ceoId()], `Yangi obuna so‘rovi: ${si ? si.name + ' (' + mkNum(si.num) + ', ' + si.cls + ')' : ''} — ${turi === 'yil' ? 'yillik' : 'oylik'}. Ko‘rish: ${siteUrl()}`); }
  return { ok: true };
};
// CEO: bolaga obunani qo'lda yoqish (to'lov tizimi ulanguncha). Summa — shu kungi narx (yoki CEO yozgani, masalan chegirma bilan).
A['obuna.yoq'] = (u, b) => {
  need(u.role === 'ceo', 'Obunani faqat CEO yoqadi');
  const s = one('SELECT id,name,phone FROM students WHERE id=? AND active=1', +b.student_id); if (!s) bad('O‘quvchi topilmadi');
  const turi = b.turi === 'yil' ? 'yil' : 'oy', n = obunaNarx()[turi];
  const cur = obunaOf(s.id); if (cur && cur.id && cur.tugash >= n.tugash) bad(`Bu bolada ${cur.tugash} gacha obuna bor`);
  const summa = b.summa == null || b.summa === '' ? n.summa : Math.max(0, Math.round(+b.summa) || 0);
  const ph = phone9(s.phone) || (one('SELECT phone FROM student_phones WHERE student_id=? LIMIT 1', s.id) || {}).phone || '';
  const r = run('INSERT INTO obunalar(student_id,phone,ism,turi,boshlanish,tugash,summa,manba,izoh,by,at) VALUES(?,?,?,?,?,?,?,?,?,?,?)', s.id, ph, s.name, turi, n.boshlanish, n.tugash, summa, 'ceo', str(b.izoh, 300), u.id, now());
  run("UPDATE obuna_sorov SET status='bajarildi',by=?,javob_at=? WHERE student_id=? AND status='yangi'", u.id, now(), s.id);
  log(u.id, 'obuna.yoqish', { student_id: s.id, name: s.name, turi, tugash: n.tugash, summa });
  if (process.env.YX_TEST !== '1') notifyUsers(parentsOf(s.id).map(x => x.id), `${s.name} uchun obuna yoqildi: ${n.tugash.split('-').reverse().join('.')} gacha. Hamma darslar ochiq. ${siteUrl()}`);
  return { id: Number(r.lastInsertRowid), tugash: n.tugash, summa };
};
// CEO: obunani bekor qilish — yozuv o'chmaydi, faqat belgi qo'yiladi (to'lov yozuvlari hech qachon o'chmaydi)
A['obuna.bekor'] = (u, b) => {
  need(u.role === 'ceo', 'Obunani faqat CEO bekor qiladi');
  const r = one('SELECT * FROM obunalar WHERE id=?', +b.id); if (!r) bad('Topilmadi'); if (r.bekor) bad('Allaqachon bekor qilingan');
  run('UPDATE obunalar SET bekor=1,bekor_at=?,bekor_by=? WHERE id=?', now(), u.id, r.id);
  log(u.id, 'obuna.bekor', { student_id: r.student_id, name: r.ism, turi: r.turi, sabab: str(b.sabab, 200) }); return {};
};
A['obuna.sorov.rad'] = (u, b) => { need(u.role === 'ceo'); run("UPDATE obuna_sorov SET status='rad',by=?,javob_at=? WHERE id=? AND status='yangi'", u.id, now(), +b.id); return {}; };
// Jamoa: obunalar ro'yxati, so'rovlar va tushum
A['obuna.list'] = u => {
  need(isTeam(u)); const d = today(), m0 = d.slice(0, 7) + '-01';
  const inf = sid => { const si = studentInfo(sid); return si ? { name: si.name, cls: si.cls, maktab: mkNum(si.num), school_id: si.school_id } : null; };
  const rows = all('SELECT * FROM obunalar ORDER BY id DESC LIMIT 1000').map(r => ({ ...r, faol: !r.bekor && r.boshlanish <= d && r.tugash >= d, bola: inf(r.student_id) }));
  const sorov = all("SELECT * FROM obuna_sorov WHERE status='yangi' ORDER BY id").map(r => ({ ...r, bola: inf(r.student_id) }));
  const sum = (w, ...a) => one(`SELECT COALESCE(sum(summa),0) n, count(*) c FROM obunalar WHERE bekor=0 ${w}`, ...a);
  return { rows, sorov, narx: obunaNarx(d), majburiy: obMajburiy(), faol: faolObunaSet(d).size, sinf: one('SELECT count(*) n FROM classes WHERE obuna=1').n,
    tushum: { oy: sum('AND at>=?', m0 + 'T00:00:00'), jami: sum('') }, bugun: d };
};
A['obuna.sozlama'] = (u, b) => {
  need(u.role === 'ceo');
  if (b.majburiy != null) { setSet('obuna_majburiy', b.majburiy ? '1' : '0'); log(u.id, 'obuna.sozlama', { majburiy: !!b.majburiy }); }
  return { majburiy: obMajburiy() };
};
// Obuna tugashidan 3 kun oldin ota-onaga Telegram'da eslatma (bir marta)
function obunaEslat() {
  if (process.env.YX_TEST === '1') return;
  const d = sanaQosh(today(), 3);
  for (const r of all('SELECT * FROM obunalar WHERE bekor=0 AND eslatma=0 AND tugash=?', d)) {
    run('UPDATE obunalar SET eslatma=1 WHERE id=?', r.id);
    if (all('SELECT 1 FROM obunalar WHERE student_id=? AND bekor=0 AND tugash>?', r.student_id, d).length) continue; // keyingisi allaqachon bor
    notifyUsers(parentsOf(r.student_id).map(x => x.id), `${r.ism} obunasi ${d.split('-').reverse().join('.')} kuni tugaydi. Davom ettirish: ${siteUrl()} → Obuna.`);
  }
}
setInterval(() => { try { obunaEslat(); } catch (e) { console.error('obuna eslatma', e.message); } }, 3600e3).unref();
// PIN kaliti va baza faqat CEO yuklab oladigan parolli nusxada server tashqarisida saqlanadi. 30 kundan beri yuklab olinmagan bo'lsa —
// CEO'ga Telegram'da eslatma (haftasiga bir marta); "Zaxira nusxa" sahifasida ham ogohlantirish chiqadi (backup.list → yuklab).
const ZX_ESKI = 30 * 864e5;
function zaxiraEslat() {
  if (process.env.YX_TEST === '1') return;
  const y = getSet('zaxira_yuklab'), e = getSet('zaxira_eslatma');
  if (y && Date.now() - Date.parse(y) < ZX_ESKI) return;
  { let h = {}; try { h = JSON.parse(getSet('zaxira_tashqi') || '{}') || {}; } catch { } if (h.ok_at && Date.now() - Date.parse(h.ok_at) < 3 * 864e5) return; } // har kecha Telegramga nusxa ketyapti — eslatma shart emas
  if (e && Date.now() - Date.parse(e) < 7 * 864e5) return;
  const c = ceoRow(); if (!c) return;
  setSet('zaxira_eslatma', now());
  notifyUsers([c.id], `Eslatma: bazaning parolli nusxasini ${y ? '30 kundan beri' : 'hali bir marta ham'} yuklab olmagansiz. Server buzilsa, ma'lumot va PIN kodlar faqat shu nusxa bilan tiklanadi. ${siteUrl()} → Zaxira nusxa → Parol bilan yuklab olish.`);
}
setInterval(() => { try { zaxiraEslat(); } catch (e) { console.error('zaxira eslatma', e.message); } }, 3600e3).unref();
function mavzuPart(m) { if (!m) return null;
  const steps = m.steps || [], ex = m.ex || [], xs = Array.isArray(m.x) ? m.x : (m.x ? [m.x] : []);
  return { t: m.t, steps: steps.slice(0, 2), ex: ex.slice(0, 1), x: xs.slice(0, 1), mashq: [], locked: { steps: Math.max(0, steps.length - 2), ex: Math.max(0, ex.length - 1), x: Math.max(0, xs.length - 1), mashq: (m.mashq || []).length }, ...(m.steps ? {} : { short: true }) }; }
A['mavzu.get'] = (u, b) => { const code = String(b.topic || ''); if (PB_LOCKED(code)) bad('Bu bo‘lim yopiq');
  let full = isTeam(u) || u.role === 'direktor';
  if (u.role === 'rahbar') { const c = one('SELECT grade FROM classes WHERE id=?', u.class_id); if (String(code)[0] !== String(c?.grade)) bad('Faqat o‘z sinfingiz mavzulari'); full = true; } // o'qituvchi bepul (Siroj, 12.11.2026)
  else if (u.role === 'ota') { const my = kidsOfPhone(phone9(u.phone)).map(id => studentInfo(id)).filter(s => s && +String(code)[0] === s.grade);
    if (!my.length) bad('Faqat farzandingiz sinfi mavzulari'); full = my.some(s => obunaBor(s.id)); }
  else need(full);
  const m = MAVZU[code] || null; return full ? m : mavzuPart(m); };
A['pb.sample'] = (u, b) => { // sinf rahbari: o'z sinfi mavzusidan tasodifiy misollar (yechimi bilan)
  let g = 0; if (u.role === 'rahbar') g = one('SELECT grade FROM classes WHERE id=?', u.class_id)?.grade || 0; else need(canKey(u));
  const topic = String(b.topic || ''); if (PB_LOCKED(topic)) bad('Bu bo‘lim yopiq');
  const n = Math.min(12, Math.max(1, +b.n || 6));
  if (g && PB_TOPIC[topic] && PB_TOPIC[topic].g !== g) bad('Bu mavzu boshqa sinfniki');
  const tl = [topic, ...(PB_SRC[topic] || [])], w = ['active=1', `topic IN (${inList(tl)})`], a = [...tl];
  if (b.level) { w.push('level=?'); a.push(+b.level); }
  return { rows: all(`SELECT * FROM probs WHERE ${w.join(' AND ')} ORDER BY random() LIMIT ?`, ...a, n).map(probRow) };
};
function extras(u, out) {
  const ex = { ...itestsFor(u, out), ...(u.role === 'rahbar' ? rahbarExtras(u, out) : {}), texts: { tabrik_ota: text('tabrik_ota'), tabrik_rahbar: text('tabrik_rahbar'), tabrik_direktor: text('tabrik_direktor') } };
  ex.bot = getSet('bot_username');
  ex.school = { name: getSet('sch_name') || 'KARAKUL INTERNATIONAL SCHOOL', about: getSet('sch_about'), address: getSet('sch_address') || 'Qorako‘l tumani, Buxoro viloyati',
    phone: getSet('sch_phone'), telegram: getSet('sch_telegram'), instagram: getSet('sch_instagram'), facebook: getSet('sch_facebook'), youtube: getSet('sch_youtube'), site: getSet('sch_site') };
  ex.assetsReady = !!(getSet('logo') && getSet('imzo') && getSet('muhr'));
  const vis = visibleThreads(u);
  ex.unread = vis.filter(t => !(isTeam(u) && (t.kind === 'ota' || t.kind === 'sinf'))).reduce((n, t) => n + t.unread, 0);
  const sIds = new Set((out.students || []).map(s => s.id));
  if (!(isTeam(u) && out.bolak && out.bolak.cert)) ex.certs = all('SELECT c.code,c.test_id,c.student_id,c.at,c.issued,l.status,l.reason FROM certificates c LEFT JOIN cert_log l ON l.code=c.code').filter(c => isTeam(u) || sIds.has(c.student_id)); // jamoa: bo'laklab so'ralsa — bolak.cert
  if (isTeam(u) && can(u, 'pinlar')) ex.tgPending = one("SELECT count(*) n FROM tg_requests WHERE status='kutilmoqda'").n;
  if (isTeam(u) && can(u, 'pinlar')) { ex.rxNew = one("SELECT count(*) n FROM royxat WHERE status='kutilmoqda'").n; ex.rxAll = one('SELECT count(*) n FROM royxat').n; }
  if (u.role === 'rahbar') ex.tgPending = one("SELECT count(*) n FROM tg_requests WHERE status='kutilmoqda' AND class_id=?", u.class_id).n;
  if (isTeam(u)) ex.kjNew = one('SELECT count(*) n FROM kj_xato WHERE st=0').n;
  if (u.role === 'ota') {
    const grades = [...new Set((out.classes || []).map(c => c.grade))];
    ex.exNew = grades.length ? all(`SELECT id,grade FROM exercises WHERE day<=? AND grade IN (${grades.map(() => '?').join(',')})`, today(), ...grades)
      .filter(e => (out.students || []).some(s => out.classes.find(c => c.id === s.class_id)?.grade === e.grade && !one('SELECT 1 FROM ex_answers WHERE exercise_id=? AND student_id=?', e.id, s.id))).length : 0;
  }
  return ex;
}


// DARSGA KIRISH HUQUQI — YAGONA QOIDA (18.12.2026). Dars sahifasi, uning mashqi, testi, yechimi, konspekti va javoblar daftari shu bitta
// funksiya bilan tekshiriladi: sahifa yopiq bo'lsa, uning savollari ham server orqali berilmaydi. true — ochiq; 401/403/'yopiq'/'obuna'/'sinf' — yopiq.
function darsRuxsat(u, kod) {
  if (!u) return 401;
  if (isTeam(u) || u.role === 'direktor' || u.role === 'rahbar' || u.role === 'tekshiruvchi') return true;
  if (u.role !== 'ota') return 403;
  if (!dmOchiq().includes(kod)) return 'yopiq';
  if (!obMajburiy()) return true;
  const g = +String(kod)[0], kids = kidsOfPhone(phone9(u.phone)).filter(id => studentInfo(id)?.grade === g);
  if (!kids.length) return 'sinf';
  return kids.some(id => obunaBor(id)) ? true : 'obuna';
}
module.exports = { darsRuxsat, extras, faolObunaSet };
