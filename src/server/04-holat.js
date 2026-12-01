'use strict';
// MODUL: 04-holat. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const { db } = require('./00-bosh');
const { SANOQ, all, one } = require('./01-baza-sxema');
const { PERMS, isTeam, perms, phone9 } = require('./02-yordamchi');
const { announced, approvedState, finished, resCmp, varInfo } = require('./03-imtihon-bali');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const bankList = (...a) => require('./05-maktab-sinf-oquvchi').bankList(...a);
const kidPh = (...a) => require('./05-maktab-sinf-oquvchi').kidPh(...a);
const extraPhones = (...a) => require('./09-ota-ona-sozlama').extraPhones(...a);
const hintsMap = (...a) => require('./09-ota-ona-sozlama').hintsMap(...a);
const kidsOfPhone = (...a) => require('./09-ota-ona-sozlama').kidsOfPhone(...a);
const extras = (...a) => require('./10-obuna').extras(...a);
const manbaOf = (...a) => require('./11-telegram-bot').manbaOf(...a);
const demoIds = (...a) => require('./14-tuman-namuna-kabinet').demoIds(...a);
const saytda = (...a) => require('./25-kirish-sessiya').saytda(...a);
// ---------------------------------------------------------------- state (what each role may see)
// ---------------- BO'LAKLAB YUKLASH (30.11.2026, miqyos). CEO va jamoa sahifasi avval hamma o'quvchi va natijani bitta javobda olardi
// (100 000 o'quvchida 50 MB, 5 soniya, shu paytda butun sayt kutib turardi). Endi: state faqat har bo'lakning versiyasini beradi —
// o'quvchilar maktab-maktab (bolak.st), natijalar imtihon-imtihon (bolak.res). Sahifa faqat o'zgargan bo'lakni so'raydi, qolgani xotirada.
// Versiya = qatorlar soni + har qator mazmuni xeshlarining yig'indisi (bitta harf o'zgarsa ham versiya o'zgaradi).
db.function('yxh', { deterministic: true, varargs: true }, (...a) => { let h = 2166136261; const t = a.map(x => x == null ? '' : String(x)).join('\u0001'); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; });
const BK_ST_COLS = "s.id,s.class_id,s.name,s.phone,CASE WHEN substr(s.avatar,1,5)='data:' THEN 'ph:'||length(s.avatar) ELSE '' END avatar,s.patronymic,s.flag";
const BK_RES_COLS = 'id,test_id,student_id,absent,mode,answers,bits,score,qn,entered_by,at,variant,ok,nq';
const BK_CERT_COLS = 'c.code,c.test_id,c.student_id,c.at,c.issued,l.status,l.reason'; // 01.12.2026: sertifikatlar ham imtihon-imtihon (bolak.cert)
let bkKesh = { sn: -1, rn: -1, cn: -1, sa: 0, ra: 0, ca: 0, st: {}, res: {}, cert: {} };
function bkVer() { // o'quvchi/sinf yoki natija jadvaliga yozilmaguncha qayta hisoblanmaydi (100 000 o'quvchida hisob ~0,3–0,7 s)
  const t = Date.now(), k = bkKesh; // tashqaridan (masalan, zaxiradan tiklash) o'zgarsa ham 30 daqiqada yangilanadi
  if (k.sn !== SANOQ.BK_ST_N || t - k.sa > 30 * 60e3) { const st = {}; k.sn = SANOQ.BK_ST_N; k.sa = t;
    for (const r of all(`SELECT c.school_id k, count(*) n, total(yxh(${BK_ST_COLS.replace(/ avatar,/, ',')})) h FROM students s JOIN classes c ON c.id=s.class_id WHERE s.active=1 GROUP BY c.school_id`)) st[r.k] = r.n + '.' + r.h;
    k.st = st; }
  if (k.rn !== SANOQ.BK_RES_N || t - k.ra > 30 * 60e3) { const res = {}; k.rn = SANOQ.BK_RES_N; k.ra = t;
    for (const r of all(`SELECT test_id k, count(*) n, total(yxh(${BK_RES_COLS})) h FROM results GROUP BY test_id`)) res[r.k] = r.n + '.' + r.h;
    k.res = res; }
  if (k.cn !== SANOQ.BK_CERT_N || t - k.ca > 30 * 60e3) { const cert = {}; k.cn = SANOQ.BK_CERT_N; k.ca = t;
    for (const r of all(`SELECT c.test_id k, count(*) n, total(yxh(${BK_CERT_COLS})) h FROM certificates c LEFT JOIN cert_log l ON l.code=c.code GROUP BY c.test_id`)) cert[r.k] = r.n + '.' + r.h;
    k.cert = cert; }
  return k;
}
const bkBelgi = u => { const P = perms(u); return (P.ceo || P.kalit ? 'k' : 'y') + demoIds().school; }; // kalitni ko'rish huquqi va namuna maktab ham versiyaga kiradi
function bolakVer(u) {
  const k = bkVer(), b = bkBelgi(u), dm = demoIds().school, st = {}, res = {}, cert = {};
  for (const id in k.st) if (+id !== dm) st[id] = k.st[id] + b;
  for (const id in k.res) res[id] = k.res[id] + b;
  for (const id in k.cert) cert[id] = k.cert[id];
  return { st, res, cert };
}
function state(u, sb) {
  if (u.role === 'tekshiruvchi') return { me: { id: u.id, role: u.role, name: u.name, perms: {}, consent: true, avatar: '', phone: u.phone || '', school_id: null, class_id: null }, tests: [], perms: [] }; // tekshiruvchi: hech qanday maktab ma'lumoti yo'q
  const P = perms(u);
  const tests = all('SELECT * FROM tests ORDER BY id DESC');
  const out = { me: { id: u.id, role: u.role, name: u.name, perms: P, consent: !!u.consent_at, avatar: u.avatar || '', phone: u.phone || '', school_id: u.school_id || null, class_id: u.class_id || null, pin_at: u.pin_at || null, created_at: u.created_at || null, has_pass: u.role === 'ceo' ? !!u.pass : undefined }, tests, perms: PERMS };
  if (isTeam(u)) {
    const DM = demoIds();
    out.schools = all('SELECT * FROM schools ORDER BY num').filter(x => x.id !== DM.school);
    out.classes = all('SELECT * FROM classes ORDER BY school_id,grade,name').filter(x => x.school_id !== DM.school);
    const okC = new Set(out.classes.map(c => c.id));
    // tezlik (29.11, AUDIT Y2): bola surati (base64, har biri o'nlab KB) bazadan o'qilmaydi — faqat belgisi (kidPh bilan bir xil: 'ph:'+uzunlik)
    if (sb && sb.bolak) { out.bolak = bolakVer(u); if (!(+sb.bolak >= 2)) delete out.bolak.cert; } // bolak: 2 — sertifikatlar ham bo'laklab (eski sahifa 1 yuboradi va sertifikatlarni avvalgidek oladi) // 30.11.2026 (miqyos): o'quvchilar va natijalar alohida bo'laklarda (bolak.st / bolak.res), sahifa o'zgarmagan bo'lakni qayta so'ramaydi
    else {
      out.students = all("SELECT id,class_id,name,phone,CASE WHEN substr(avatar,1,5)='data:' THEN 'ph:'||length(avatar) ELSE '' END avatar,patronymic,flag FROM students WHERE active=1 ORDER BY name").filter(x => okC.has(x.class_id));
      const okS = new Set(out.students.map(x => x.id));
      out.results = all('SELECT id,test_id,student_id,absent,mode,answers,bits,score,qn,entered_by,at,variant,ok,nq FROM results').filter(r => okS.has(r.student_id) || !one('SELECT 1 FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=? AND c.school_id=?', r.student_id, DM.school));
      if (!P.ceo && !P.kalit) for (const r of out.results) r.answers = r.answers ? r.answers.replace(/[A-E]/g, '•') : r.answers; // javoblar + belgilar = kalit; kalit huquqi yo'qlarga berilmaydi
    }
    out.vinfo = Object.fromEntries(tests.map(t => [t.id, varInfo(t.id)]));
    out.bank = bankList();
    out.keys = {};
    for (const t of tests) {
      const visible = P.ceo || (P.kalit && ['tekshiruv', 'yakunlandi'].includes(t.status));
      out.keys[t.id] = visible ? Object.fromEntries(all('SELECT grade,key FROM keys WHERE test_id=?', t.id).map(k => [k.grade, k.key]))
        : Object.fromEntries(all('SELECT grade,length(key) n FROM keys WHERE test_id=?', t.id).map(k => [k.grade, '?'.repeat(k.n)]));
      if (visible) { const vk = {}; for (const k of all('SELECT grade,variant,key FROM vkeys WHERE test_id=?', t.id)) (vk[k.grade] ||= {})[k.variant] = k.key; (out.vkeys ||= {})[t.id] = vk; }
    }
    out.approvals = {};
    for (const t of tests) { out.approvals[t.id] = {}; for (const s of [{ id: 0 }, ...out.schools]) out.approvals[t.id][s.id] = approvedState(t.id, s.id); }
    out.team = all("SELECT id,role,name,phone,perms,active,last_login,chiqdi,avatar,pin FROM users WHERE role IN ('ceo','jamoa')").filter(x => !DM.set.has(x.id)).map(x => ({ ...x, ...saytda(x), perms: perms(x), pin: undefined, pinBor: !!x.pin })); // PIN raqami saqlanmaydi — faqat "bor/yo'q"
    out.notes = all('SELECT * FROM notes ORDER BY at DESC');
    out.hints = hintsMap();
    Object.assign(out, extras(u, out));
    return out;
  }
  // school-side roles: results only after announcement
  let classIds = [];
  if (u.role === 'direktor') classIds = all('SELECT id FROM classes WHERE school_id=?', u.school_id).map(r => r.id);
  if (u.role === 'rahbar') classIds = [u.class_id];
  if (u.role === 'ota') {
    const p = phone9(u.phone);
    const kids = kidsOfPhone(p);
    classIds = [...new Set(kids.map(id => one('SELECT class_id FROM students WHERE id=?', id).class_id))];
  }
  const ph = classIds.map(() => '?').join(',') || 'NULL';
  out.classes = all(`SELECT id,school_id,name,grade,teacher_name,obuna${u.role === 'direktor' ? ',teacher_phone' : ''} FROM classes WHERE id IN (${ph})`, ...classIds);
  const schoolIds = [...new Set(out.classes.map(c => c.school_id))];
  out.schools = all(`SELECT id,num,name,raqam,tuman,viloyat${u.role === 'direktor' ? ',director_name,director_phone' : ''} FROM schools WHERE id IN (${schoolIds.map(() => '?').join(',') || 'NULL'})`, ...schoolIds);
  let studs = all(`SELECT id,class_id,name,phone,avatar,patronymic,jins,ozi,manba FROM students WHERE active=1 AND class_id IN (${ph}) ORDER BY name`, ...classIds);
  if (u.role === 'rahbar') { const my = one('SELECT school_id,grade FROM classes WHERE id=?', u.class_id);
    out.moveTo = my ? all('SELECT id,name FROM classes WHERE school_id=? AND grade=? AND id<>? ORDER BY name', my.school_id, my.grade, u.class_id) : []; }
  if (u.role === 'ota') { const k = new Set(kidsOfPhone(phone9(u.phone))); out.children = studs.filter(s => k.has(s.id)).map(s => s.id); }
  const hm = ['rahbar', 'direktor'].includes(u.role) ? hintsMap() : {};
  out.students = studs.map(s => ({ id: s.id, class_id: s.class_id, name: s.name, patronymic: s.patronymic || '', jins: s.jins === 'a' || s.jins === 'e' ? s.jins : '', avatar: kidPh(s.avatar), ...(isTeam(u) ? { manba: manbaOf(s) } : {}),
    ...(['rahbar', 'direktor'].includes(u.role) ? { phone: s.phone || '', extra: extraPhones(s.id), hint: hm[s.id] || '' } : {}) }));
  const visibleTests = tests.filter(t => schoolIds.some(sid => announced(t.id, sid)));
  out.tests = visibleTests.map(t => ({ ...t, finished: finished(t.id) }));
  const sIds = studs.map(s => s.id);
  out.results = [];
  for (const t of visibleTests) {
    for (const sid of schoolIds) {
      if (!announced(t.id, sid)) continue;
      const rows = all(`SELECT r.test_id,r.student_id,r.absent,r.bits,r.score,r.qn FROM results r JOIN students s ON s.id=r.student_id
        JOIN classes c ON c.id=s.class_id WHERE r.test_id=? AND c.school_id=?`, t.id, sid).filter(r => sIds.includes(r.student_id));
      out.results.push(...rows);
    }
  }
  if (u.role === 'ota') { // parents: other children only as class averages, never names
    const kids = new Set(out.children);
    const avg = {};
    for (const r of out.results) { const s = studs.find(x => x.id === r.student_id); const k = r.test_id + ':' + s.class_id; if (!r.absent) { (avg[k] ||= []).push(r.score / r.qn); } }
    out.classAvg = Object.fromEntries(Object.entries(avg).map(([k, v]) => [k, Math.round(v.reduce((a, b) => a + b, 0) / v.length * 1000) / 10]));
    out.results = out.results.filter(r => kids.has(r.student_id));
    out.students = out.students.filter(s => kids.has(s.id));
    out.classes = out.classes.filter(c => out.students.some(s => s.class_id === c.id));
  }
  // district figures only after the whole test is finished
  out.district = {};
  out.gifted = [];
  for (const t of out.tests) {
    if (!t.finished) continue;
    const rows = all(`SELECT r.student_id,r.score,r.qn,r.bits,c.grade,c.school_id FROM results r JOIN students s ON s.id=r.student_id JOIN classes c ON c.id=s.class_id
      WHERE r.test_id=? AND r.absent=0 AND r.score IS NOT NULL`, t.id).filter(r => u._demo || r.school_id !== demoIds().school); // namuna natijalar haqiqiy tuman ko'rsatkichiga qo'shilmaydi
    for (const g of [...new Set(rows.map(r => r.grade))]) {
      const gr = rows.filter(r => r.grade === g).sort((a, b) => b.score - a.score);
      out.district[t.id + ':' + g] = Math.round(gr.reduce((a, r) => a + r.score / r.qn, 0) / gr.length * 1000) / 10;
      // sinf rahbari: o'z maktabining shu sinf bosqichi o'rtachasi (solishtirish uchun)
      if (u.role === 'rahbar') { const my = gr.filter(r => r.school_id === schoolIds[0]); if (my.length) out.district[t.id + ':school:' + g] = Math.round(my.reduce((a, r) => a + r.score / r.qn, 0) / my.length * 1000) / 10; }
      // direktor: o'z maktabining tumandagi o'rni (boshqa maktablar nomi va bolalari ko'rsatilmaydi)
      if (u.role === 'direktor') {
        const by = {}; for (const r of gr) (by[r.school_id] ||= []).push(r.score / r.qn);
        const avgs = Object.entries(by).map(([k, v]) => [+k, v.reduce((a, b) => a + b, 0) / v.length]).sort((a, b) => b[1] - a[1]);
        const i = avgs.findIndex(x => x[0] === u.school_id); if (i >= 0) out.district[t.id + ':srank:' + g] = [avgs.filter(x => x[1] > avgs[i][1]).length + 1, avgs.length];
      }
      if (u.role === 'ota') for (const kid of out.children) { const i = gr.findIndex(r => r.student_id === kid); if (i >= 0) out.district[t.id + ':rank:' + kid] = [gr.filter(r => resCmp(r, gr[i]) < 0).length + 1, gr.length]; }
    }
  }
  for (const t of out.tests) for (const sid of schoolIds) if (announced(t.id, sid)) out.gifted.push(...giftedIds(t, sid).filter(id => out.students.some(s => s.id === id)).map(id => t.id + ':' + id));
  Object.assign(out, extras(u, out));
  return out;
}
// iqtidorli: o'zlashtirish darajasi bo'yicha — kamida gifted_min% olgan har bir o'quvchi (top % qoidasi olib tashlandi, 2026-11-01)
function giftedIds(t, schoolId) {
  const rows = all(`SELECT r.student_id,r.score,r.qn,r.bits,c.grade,c.school_id FROM results r JOIN students s ON s.id=r.student_id JOIN classes c ON c.id=s.class_id
    WHERE r.test_id=? AND r.absent=0 AND r.score IS NOT NULL AND s.active=1`, t.id).filter(r => !schoolId || r.school_id === schoolId);
  const DSg = demoIds().school; return rows.filter(r => (DSg && schoolId === DSg) || r.school_id !== DSg).filter(r => r.qn > 0 && r.score / r.qn * 100 >= t.gifted_min - 1e-9).map(r => r.student_id);
}


module.exports = { BK_CERT_COLS, BK_RES_COLS, BK_ST_COLS, bkBelgi, bkVer, giftedIds, state };
