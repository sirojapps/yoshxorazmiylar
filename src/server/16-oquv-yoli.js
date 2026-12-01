'use strict';
// MODUL: 16-oquv-yoli. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const fs = require('node:fs');
const path = require('node:path');
const { KABINET, db } = require('./00-bosh');
const { all, log, now, one, run, tx } = require('./01-baza-sxema');
const { bad, can, need, phone9, str } = require('./02-yordamchi');
const { A } = require('./05-maktab-sinf-oquvchi');
const { kidsOfPhone, studentInfo, today } = require('./09-ota-ona-sozlama');
const { olovOf } = require('./11-telegram-bot');
const { cleanImage } = require('./15-bildirishnoma');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const dvDalil = (...a) => require('./17-javoblar-daftari').dvDalil(...a);
const kxNatija = (...a) => require('./19-konikma-pasport-reja').kxNatija(...a);
// ---------------------------------------------------------------- exercises (mashg'ulotlar)
A['ex.save'] = (u, b) => {
  need(can(u, 'mashq'), 'Mashq qo‘shish huquqi kerak');
  const grade = parseInt(b.grade, 10); if (!grade) bad('Sinfni tanlang');
  const day = /^\d{4}-\d{2}-\d{2}$/.test(b.day) ? b.day : today();
  const q = str(b.text, 2000); if (!q && !b.image) bad('Savolni yozing');
  const opts = (Array.isArray(b.options) ? b.options : []).map(o => str(o, 200)).filter(Boolean).slice(0, 5); if (opts.length < 2) bad('Kamida 2 ta javob varianti kerak');
  const ans = String(b.answer || '').toUpperCase(); if (!'ABCDE'.slice(0, opts.length).includes(ans) || !ans) bad('To‘g‘ri javobni belgilang');
  const f = [grade, day, q, cleanImage(b.image), JSON.stringify(opts), ans, str(b.explain, 1000)];
  if (b.id) { run('UPDATE exercises SET grade=?,day=?,text=?,image=?,options=?,answer=?,explain=? WHERE id=?', ...f, b.id); log(u.id, 'mashq.tahrir', { id: b.id }); return { id: b.id }; }
  const r = run('INSERT INTO exercises(grade,day,text,image,options,answer,explain,user_id,at) VALUES(?,?,?,?,?,?,?,?,?)', ...f, u.id, now());
  log(u.id, 'mashq.qoshish', { grade, day }); return { id: Number(r.lastInsertRowid) };
};
// Kunlik me'yor (Siroj, 17.11.2026): mashq o'quvchi uchun; 1-sinfga 6, 2-sinfga 8, 3-sinfga 10, 4-sinfga 12 ta misol
const EX_NORM = { 1: 6, 2: 8, 3: 10, 4: 12 };
// Bazadan ko'plab qo'shish: sinf, mavzu va necha kunga — har kunga me'yor to'lguncha tasodifiy misol olinadi (rasmsiz, variantlari matnli misollar)
A['ex.bulk'] = (u, b) => {
  need(can(u, 'mashq'), 'Mashq qo‘shish huquqi kerak');
  const grade = parseInt(b.grade, 10), norm = EX_NORM[grade]; if (!norm) bad('Sinfni tanlang (1–4)');
  const from = /^\d{4}-\d{2}-\d{2}$/.test(b.from) ? b.from : today(), days = Math.min(60, Math.max(1, parseInt(b.days, 10) || 1)), topic = String(b.topic || '');
  const need_ = []; for (let i = 0; i < days; i++) { const day = new Date(Date.parse(from + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10); const bor = one('SELECT count(*) n FROM exercises WHERE grade=? AND day=?', grade, day).n; for (let k = bor; k < norm; k++) need_.push(day); }
  if (!need_.length) return { n: 0, days };
  const pool = all(`SELECT id,q,o,a,sol FROM probs WHERE active=1 AND grade=? AND img=''${topic ? ' AND topic=?' : ''} ORDER BY random() LIMIT 2000`, ...(topic ? [grade, topic] : [grade])).map(p => { try { const o = JSON.parse(p.o); return Array.isArray(o) && o.length >= 2 && o.every(x => typeof x === 'string' && x) && 'ABCDE'.slice(0, o.length).includes(p.a) ? { ...p, o: o.slice(0, 5) } : null; } catch { return null; } }).filter(Boolean)
    .filter(p => !one('SELECT 1 FROM exercises WHERE grade=? AND text=?', grade, p.q));
  if (b.dry) return { kerak: need_.length, bor: pool.length, days };
  if (pool.length < need_.length) bad(pool.length ? `Bazada yetarli misol yo‘q: ${need_.length} ta kerak, ${pool.length} ta bor. Kunlar sonini kamaytiring yoki boshqa mavzu tanlang` : 'Bazada bu sinf uchun mos misol yo‘q. Avval misollar bazasi to‘ldiriladi');
  tx(() => { need_.forEach((day, i) => { const p = pool[i]; run('INSERT INTO exercises(grade,day,text,image,options,answer,explain,user_id,at) VALUES(?,?,?,?,?,?,?,?,?)', grade, day, p.q, '', JSON.stringify(p.o), p.a, str(p.sol, 1000), u.id, now()); }); });
  log(u.id, 'mashq.qoshish', { grade, day: from, soni: need_.length, kun: days }); return { n: need_.length, days };
};
// ---------------- O'quv yo'li (o'quvchi kabineti): bolaning natijasini saqlash. Sahifa: /a/k/yol/
db.exec("CREATE TABLE IF NOT EXISTS yol_prog(student_id INTEGER PRIMARY KEY, data TEXT NOT NULL, at TEXT)");
const yolKids = u => { need(u.role === 'ota'); return kidsOfPhone(phone9(u.phone)).map(studentInfo).filter(Boolean); };
// O'QUV YO'LI BALI SERVERDA (MASTER_PLAN 5.2, ikkinchi bo'lak; 30.11.2026). Ilgari ball, yulduz va "tugagan mavzu" sonini bola sahifasi (k/yol)
// hisoblab, tayyor holda yuborardi; server uni aynan saqlardi. Endi: sahifa faqat VOQEANI aytadi (dars ko'rildi, mashq tugadi, test natijasi),
// HISOBNI server qiladi (yolHisob) va tayyor natijani qaytaradi. Qoidaning o'zi O'ZGARMADI: mavzu ulushi = 10 000 / asosiy mavzular soni;
// dars 20 %, mashq 50 %, test 30 %; test 10 tadan 8 ta to'g'ri bo'lsa o'tgan. Kabinet ko'rinishi almashsa, bu hisob qayta yozilmaydi.
// Tarix saqlanadi: belgilangan dars/mashq/test belgisi, eng yaxshi test natijasi, shug'ullangan kunlar va ball HECH QACHON kamaymaydi
// (eski qurilma eski holatni yuborsa ham). Test belgisi javoblar daftaridagi dalildan ham olinadi (kxNatija) — brauzer aytmasa ham.
// Bu ball FAOLLIK o'lchovi: ko'nikmani egallaganlik emas (u bilim pasportida, kxPasport).
const YOL_BOL = { A: 'Sonlar (100 va 1000 ichida)', B: 'Qo‘shish va ayirish', C: 'Ko‘paytirish va bo‘lish', D: 'Matnli masalalar', E: 'Kattaliklar', F: 'Geometriya', G: 'Ma’lumotlar' };
const YOL_TEST_OK = 8; let YOL_MV = { m: 0, d: null };
const yolMavzu = g => { // mavzular ro'yxati sahifa bilan bitta manbadan (public/a/k/yol/mavzular.json)
  try { const f = path.join(KABINET, 'yol', 'mavzular.json'), m = fs.statSync(f).mtimeMs; if (m !== YOL_MV.m) YOL_MV = { m, d: JSON.parse(fs.readFileSync(f, 'utf8')) }; } catch { YOL_MV = { m: 0, d: null }; }
  const mv = YOL_MV.d; g = String(g); if (!mv || !mv.d || !mv.d[g]) return null;
  const R = { main: [], qosh: [], grn: {} };
  for (const tr of ['m', 'q']) { let i = 0; (mv.d[g][tr] || []).forEach((s, si) => s[1].forEach(n => { const id = ((mv.k && mv.k[g + tr]) || [])[i] || g + tr + i; i++;
    const lm = /^\d([A-G])\d+$/.exec(id), gk = tr === 'm' && lm ? g + lm[1] : g + tr + 'c' + si; R.grn[gk] = tr === 'm' && lm ? YOL_BOL[lm[1]] : s[0]; (tr === 'm' ? R.main : R.qosh).push({ id, n, g: gk }); })); }
  return R.main.length ? R : null;
};
const yolObj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : null;
// FAQAT SERVER DALILI (Siroj qarori, 01.12.2026). Sahifa aytgan «dars ko'rildi», «mashq tugadi», «test o'tdi» belgisi va sanoqlari QABUL QILINMAYDI.
// Yangi belgi faqat serverning o'z dalilidan qo'yiladi: dars — tasdiqlangan «oxirigacha ko'rildi» voqeasi (yoki shu dars bo'yicha tasdiqlangan mashq yoki test);
// mashq — tasdiqlangan «mashq yakunlandi» voqeasi (dvDalil qoidasi: javoblar daftarida kamida 5 mashq javobi va 5-pog'onada to'g'ri javob); test — server baholagan natija (kxNatija).
// TARIX SAQLANADI: bazada ilgari yozilgan har belgi va sanoq joyida qoladi, hech kimdan olib qo'yilmaydi. Ball qoidasi (20/50/30, 10 tadan 8) o'zgarmagan.
// ishonchli=true — p bazadan o'qilgan (o'qish yo'li); aks holda p sahifadan kelgan va undan faqat `known` belgisi hamda shug'ullangan kunlar olinadi.
// Sahifa aytgan-u, dalili hali kelmagan belgilar p.kut da qaytadi (bazaga yozilmaydi): sahifa birozdan keyin qayta so'raydi.
const yolBirlash = (p, eski, sid, ishonchli) => { // p ning o'zi o'zgaradi
  const aytgan = yolObj(p.st) || {}; if (!yolObj(p.days)) p.days = {};
  const es = ishonchli ? aytgan : (yolObj(eski && eski.st) || {}), ed = yolObj(eski && eski.days) || yolObj(eski && eski.sum && eski.sum.days) || {};
  const st = {};
  for (const id of Object.keys(es)) { const o = yolObj(es[id]); if (!o) continue; const n = st[id] = {};
    for (const k of ['dars', 'mashq', 'test', 'known']) if (o[k]) n[k] = o[k];
    for (const k of ['tn', 'tb', 'mn']) if (+o[k] > 0) n[k] = +o[k]; if (o.tl != null) n.tl = o.tl; }
  if (!ishonchli) for (const id of Object.keys(aytgan)) { const o = yolObj(aytgan[id]); if (o && o.known && /^[0-9A-Za-z]{2,12}$/.test(id)) (st[id] || (st[id] = {})).known = 1; }
  p.st = st;
  for (const d of Object.keys(ed)) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && (+ed[d] || 0) >= (+p.days[d] || 0)) p.days[d] = +ed[d] || 0;
  let N = null; try { N = kxNatija(sid); } catch { }
  let V = null; try { V = dvDalil(sid); } catch { }
  for (const d of (V ? V.values() : [])) { if (!d.korilgan.tasdiq && !d.mashq.tasdiq) continue; const n = st[d.dars] || (st[d.dars] = {});
    n.dars = 1; if (d.mashq.tasdiq) { n.mashq = 1; if (d.mashq.tasdiq > (+n.mn || 0)) n.mn = d.mashq.tasdiq; } }
  for (const d of (N ? N.darslar : [])) { if (d.eng_yaxshi == null) continue; const n = st[d.dars] || (st[d.dars] = {});
    n.dars = 1; if (d.eng_yaxshi > (+n.tb || 0)) n.tb = d.eng_yaxshi; if (d.testlar > (+n.tn || 0)) n.tn = d.testlar; if (d.eng_yaxshi >= YOL_TEST_OK) n.test = 1; if (d.oxirgi_natija != null) n.tl = d.oxirgi_natija; }
  delete p.kut;
  if (!ishonchli) { const kut = {}; for (const id of Object.keys(aytgan)) { const o = yolObj(aytgan[id]); if (!o) continue; for (const k of ['dars', 'mashq', 'test']) if (o[k] && !(st[id] && st[id][k])) (kut[id] || (kut[id] = {}))[k] = 1; }
    if (Object.keys(kut).length) Object.defineProperty(p, 'kut', { value: kut, enumerable: false, configurable: true }); }
  return p;
};
const yolHisob = (p, grade, eskiSum) => { // ball, yulduz, bo'limlar: faqat hisob. Mavzular ro'yxati topilmasa null (chaqiruvchi eski xulosani saqlaydi)
  const M = yolMavzu(grade); if (!M) return null;
  const f = (c, k) => p.st[c] && p.st[c][k] ? 1 : 0, share = 10000 / M.main.length, T = M.main.concat(M.qosh), tp = {}, groups = {}; let ball = 0, stars = 0;
  for (const t of M.main) { ball += share * (f(t.id, 'dars') * .2 + f(t.id, 'mashq') * .5 + f(t.id, 'test') * .3); groups[t.g] = M.grn[t.g]; }
  for (const t of T) { stars += f(t.id, 'dars') + f(t.id, 'mashq') + f(t.id, 'test'); if (p.st[t.id]) tp[t.id] = [f(t.id, 'dars'), f(t.id, 'mashq'), f(t.id, 'test'), f(t.id, 'known')]; }
  for (const t of M.qosh) if (p.st[t.id]) groups[t.g] = M.grn[t.g];
  const cur = M.main.find(t => !f(t.id, 'test') && !f(t.id, 'known')), td = today(), e = yolObj(eskiSum) || {}, o = olovOf({ days: p.days, best: e.best });
  return { v: 1, grade: +grade, total: M.main.length, done: M.main.filter(t => f(t.id, 'test')).length, stars, ball: Math.max(Math.round(ball), Math.floor(+e.ball || 0) || 0),
    cur: cur ? { code: cur.id, name: cur.n } : null, today: { day: td, done: +p.days[td] || 0, total: 0 }, streak: o.cur, best: o.best, days: p.days, rep: [], last: new Date().toISOString(), topics: tp, groups,
    tl: M.main.concat(M.qosh.filter(t => p.st[t.id])).map(t => [t.id, t.n, t.g, f(t.id, 'dars'), f(t.id, 'mashq'), f(t.id, 'test'), f(t.id, 'known')]), hisob: 'server' };
};
const yolProg = sid => { try { return JSON.parse(one('SELECT data FROM yol_prog WHERE student_id=?', sid)?.data || 'null'); } catch { return null; } };
A['yol.get'] = (u, b) => {
  const kids = yolKids(u); if (!kids.length) return { kids: [], sid: 0, prog: null, sum: null };
  const k = kids.find(x => x.id === +b.student_id) || kids[0];
  let prog = yolProg(k.id);
  if (yolObj(prog) && prog.v === 1) { const es = prog.sum; yolBirlash(prog, null, k.id, true); const h = yolHisob(prog, k.grade, es); if (h) prog.sum = h; } // o'qishda bazaga yozilmaydi
  const sum = (prog && prog.sum) || null; if (sum && typeof sum === 'object') { const o = olovOf(sum); sum.streak = o.cur; sum.best = o.best; }
  return { kids: kids.map(x => ({ id: x.id, name: x.name, grade: x.grade, cls: x.cls })), sid: k.id, prog, sum };
};
A['yol.yoz'] = (u, b) => {
  const sid = +b.student_id, k = yolKids(u).find(x => x.id === sid); need(k);
  const p = b.prog; if (!p || typeof p !== 'object' || Array.isArray(p) || p.v !== 1) bad('Noto‘g‘ri ma’lumot');
  const eski = yolProg(sid), es = yolObj(eski && eski.sum);
  yolBirlash(p, eski, sid);
  const h = yolHisob(p, k.grade, es);
  if (h) p.sum = h; // hisob serverda; brauzer yuborgan xulosa ishlatilmaydi
  else if (yolObj(p.sum)) { p.sum.best = Math.max(olovOf(p.sum).best, Math.min(3660, Math.floor(+(es && es.best) || 0) || 0)); p.sum.ball = Math.max(Math.floor(+p.sum.ball || 0) || 0, Math.floor(+(es && es.ball) || 0) || 0); } // mavzular ro'yxati yo'q: eskicha, lekin kamaymaydi
  const data = JSON.stringify(p); if (data.length > 150000) bad('Ma’lumot juda katta');
  run('INSERT INTO yol_prog(student_id,data,at) VALUES(?,?,?) ON CONFLICT(student_id) DO UPDATE SET data=excluded.data, at=excluded.at', sid, data, now());
  return { ok: true, sum: p.sum || null, st: p.st, kut: p.kut || null };
};
// Kelajak matematikasi natijasi (medallar): ilgari faqat qurilma xotirasida turardi, endi serverda — qaysi qurilmadan kirsa ham bir xil.
db.exec("CREATE TABLE IF NOT EXISTS kj_prog(student_id INTEGER NOT NULL, grade INTEGER NOT NULL, data TEXT NOT NULL, at TEXT, PRIMARY KEY(student_id,grade))");
const kjKey = (u, b) => { const sid = +b.student_id, g = +b.grade; need(yolKids(u).some(x => x.id === sid)); if (![2, 3, 4].includes(g)) bad('Noto‘g‘ri sinf'); return [sid, g]; };
A['kj.get'] = (u, b) => { const [sid, g] = kjKey(u, b); let prog = null; try { prog = JSON.parse(one('SELECT data FROM kj_prog WHERE student_id=? AND grade=?', sid, g)?.data || 'null'); } catch { } return { prog }; };
A['kj.yoz'] = (u, b) => {
  const [sid, g] = kjKey(u, b); const p = b.prog; if (!p || typeof p !== 'object' || Array.isArray(p)) bad('Noto‘g‘ri ma’lumot');
  const obj = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
  let old = {}; try { old = JSON.parse(one('SELECT data FROM kj_prog WHERE student_id=? AND grade=?', sid, g)?.data || '{}') || {}; } catch { }
  // yig'ilgan medal ballari hech qachon kamaymaydi: ikki qurilma navbatma-navbat yozsa ham kattasi qoladi
  const P = { ...obj(old.P) }; for (const [k, v] of Object.entries(obj(p.P))) { const n = Math.max(0, Math.min(100000, Math.floor(+v || 0))); if (n > (+P[k] || 0)) P[k] = n; }
  const data = JSON.stringify({ P, O: { ...obj(old.O), ...obj(p.O) }, S: obj(p.S) }); if (data.length > 200000) bad('Ma’lumot juda katta');
  run('INSERT INTO kj_prog(student_id,grade,data,at) VALUES(?,?,?,?) ON CONFLICT(student_id,grade) DO UPDATE SET data=excluded.data, at=excluded.at', sid, g, data, now());
  return { ok: true };
};

module.exports = { EX_NORM, yolBirlash, yolHisob, yolKids, yolMavzu, yolObj, yolProg };
