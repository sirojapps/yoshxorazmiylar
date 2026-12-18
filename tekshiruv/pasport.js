// KO'NIKMALAR XARITASI, DARS TESTI QOIDALARI, BILIM PASPORTI, INDIVIDUAL TAVSIYA — SINOV (30.11.2026; MASTER_PLAN.md 8-bo'lim).
// 1) 61 darsning har biri 10 savollik test beradi (migratsiyadan keyin hech bir dars testi buzilmaydi); test turlari: 49 majburiy, 2 aralash, 10 mashq.
// 2) Majburiy testda faqat ruxsat etilgan qolip chiqadi: shartli (S), chiqarilgan (C, Q-4r1-40) va ruxsat etilmagan (N, I, T) qolip chiqmaydi.
// 3) Aralash testda (3m12, 3r9) avval ruxsatli qolip; majburiy baholashga faqat o'shalar kiradi. Mashq testida (3m10 …) hech biri kirmaydi, test ishlaydi.
// 4) Yangi javobga ko'nikma kodi va "majburiy" belgisi yoziladi; eski javob (belgisiz) o'zgarmaydi va o'qishda xaritadan olinadi; noaniq qolip taxmin qilinmaydi.
// 5) Bilim pasporti: kam javob — foiz yo'q; bir kunlik natija "egallagan" emas; darsni tugatish ko'nikmani egallash emas; qiynalayotgan ko'nikmaga dars tavsiyasi.
// 6) Shartli qolip faqat bola o'sha ko'nikmani egallaganidan keyin majburiy testga chiqadi. 7) Pasportni faqat ruxsati bor odam ko'radi.
//   node tekshiruv/pasport.js
'use strict';
const { spawn, execFileSync } = require('node:child_process'); const KT = require('./kontent');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-kp-'));
const PORT = 6400 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (shart, nima) => { if (shart) console.log('  ✓ ' + nima); else { xato++; console.log('  XATO: ' + nima); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const mk = () => { let ck = ''; const f = async (a, b) => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) });
  const sc = r.headers.get('set-cookie'); if (sc && /^yx=/.test(sc)) ck = sc.split(';')[0]; let j = null; try { j = await r.json(); } catch { } return { s: r.status, j: j || {} }; }; return f; };
const baza = (sql, ...a) => { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); try { const p = d.prepare(sql); return /^\s*select/i.test(sql) ? p.all(...a) : p.run(...a); } finally { d.close(); } };
const kalit = () => Buffer.from(fs.readFileSync(path.join(DIR, 'data', 'mq-kalit'), 'utf8').trim(), 'hex');
const och = t => { const b = Buffer.from(t, 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', kalit(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')); };
const KX = JSON.parse(fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8').match(/\/\/ <KX>\nconst KX = (.*);\n\/\/ <\/KX>/)[1]);
const se = () => crypto.randomBytes(6).toString('hex');

(async () => {
  let P;
  try {
    const PUB = path.join(DIR, 'public'); fs.mkdirSync(path.join(PUB, 'a', 'k', 'tk'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js'));
    fs.writeFileSync(path.join(PUB, 'index.html'), '<!doctype html><title>YOSH XORAZMIYLAR</title>');
    KT.joyla('a', path.join(PUB, 'a'), KT.qoliplar);
    P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: path.join(DIR, 'backups'), PORT: String(PORT), NO_BOT: '1', YX_TEST: '', YX_MQ_KUN: '9000', YX_MQ_KESH: '70' } });
    let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d);
    for (let i = 0; i < 80 && !/http:\/\/127/.test(log); i++) await wait(250); if (!/http:\/\/127/.test(log)) { console.log(log); throw new Error('server ishga tushmadi'); }
    const ceo = mk(); await ceo('login', { phone: '909999999', pin: fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim() });
    for (const k of fs.readdirSync(path.join(ROOT, 'kontent', 'darslar')).map(f => (f.match(/^([0-9][0-9A-Za-z]{1,11})\.html$/) || [])[1]).filter(Boolean)) await ceo('dm.set', { id: k, och: 1 }); // (18.12.2026) ota-ona uchun darslar ochiq: mashq, test va daftar API sahifa bilan bir xil qoidada
    const sA = (await ceo('school.save', { num: 101, name: 'Alfa maktab', director_name: 'Aliyev Direktor', director_phone: '901000001' })).j.id;
    const cA = (await ceo('class.save', { school_id: sA, name: '2-A', teacher_name: 'Aliyeva Ustoz', teacher_phone: '901000002' })).j.id;
    const kA = (await ceo('student.save', { class_id: cA, name: 'Aliyev Bola', phone: '901000003' })).j.id;
    const kB = (await ceo('student.save', { class_id: cA, name: 'Boboyev Bola', phone: '902000003' })).j.id;
    const kC = (await ceo('student.save', { class_id: cA, name: 'Karimov Bola', phone: '903000003' })).j.id;
    const pin = async (kind, ref) => (await ceo('pin.issue', { kind, ref })).j.pin;
    const kir = async (tel, kind, ref) => { const f = mk(); const r = await f('login', { phone: tel, pin: await pin(kind, ref) }); if (r.s !== 200) throw new Error(kind + ' kira olmadi'); return f; };
    const otaA = await kir('901000003', 'ota', '901000003'), otaB = await kir('902000003', 'ota', '902000003'), otaC = await kir('903000003', 'ota', '903000003'), rah = await kir('901000002', 'rahbar', cA);

    console.log('1. Xarita');
    const darslar = Object.keys(KX.d), jami = darslar.reduce((n, d) => n + KX.d[d][3].length, 0), son = {};
    for (const d of darslar) for (const c of KX.d[d][3]) son[c] = (son[c] || 0) + 1;
    ok(KX.v === 'v6' && darslar.length === 61 && jami === 2440 && KX.s.length === 214, 'xarita v6: 61 dars, 2 440 qolip, 214 ko‘nikma');
    ok(son.H === 1629 && son.S === 26 && son.C === 1 && son.I === 100 && son.T === 5 && son.N === 679, 'holatlar: 1 629 ruxsatli, 26 shartli, 1 chiqarilgan, 100 ikkinchi chorak, 5 tuzatish, 679 ruxsatsiz');
    ok(KX.d['4r1'][3][39] === 'C', 'Q-4r1-40 majburiy testdan chiqarilgan, xaritada turibdi (o‘chirilmagan)');
    const turi = d => { const n = [...KX.d[d][3]].filter(c => c === 'H').length; return n >= 10 ? 'majburiy' : n ? 'aralash' : 'mashq'; };

    console.log('2. 61 darsning har biri 10 savollik test beradi');
    const T = { majburiy: 0, aralash: 0, mashq: 0 }; let yomon = [], begona = [], majXato = [];
    const test = async (f, sid, dars, javob) => { // bitta to'liq test; javob(tok, n) -> tanlanadigan variant yoki null (javob berilmaydi)
      const seans = se(), bor = [], qs = [];
      for (let n = 0; n < 10; n++) {
        const r = await f('mq.savol', { dars, rejim: 't', seans, n, bor, student_id: sid }); if (r.s !== 200) return { xato: r.s + ' ' + JSON.stringify(r.j), qs };
        const t = och(r.j.tok); bor.push(r.j.k); qs.push(t);
        // (18.12.2026) test seansini server boshqaradi: keyingi savol oldingisiga javob berilgach beriladi. javob=null — faqat savollarni ko'rish:
        // xato javob beriladi (ko'nikma «egallangan» bo'lib qolmasin) va test oxirida shu seans yozuvlari sinov bazasidan o'chiriladi (boshqa hisoblarga ta'sir qilmasin).
        const i = javob ? javob(t, n) : (t.c + 1) % t.o.length; if (i != null) await f('mq.javob', { tok: r.j.tok, i });
      }
      if (!javob) baza('DELETE FROM javoblar WHERE student_id=? AND seans=?', sid, seans);
      return { qs, seans };
    };
    for (const d of darslar) {
      const x = await test(otaA, kA, d, null); const tur = turi(d); T[tur]++;
      if (x.xato || x.qs.length !== 10) { yomon.push(d + ': ' + x.xato); continue; }
      for (const t of x.qs) {
        const h = KX.d[d][3][t.k];
        if (tur === 'majburiy' && h !== 'H') begona.push(d + '-' + (t.k + 1) + ':' + h);
        if ((t.m === 1) !== (h === 'H' && tur !== 'mashq')) majXato.push(d + '-' + (t.k + 1));
        if (t.ki !== KX.d[d][2][t.k]) majXato.push(d + '-' + (t.k + 1) + ' ko‘nikma');
      }
    }
    ok(!yomon.length, '61 darsning hammasi 10 ta savol berdi' + (yomon.length ? ' — ' + yomon.join('; ') : ''));
    ok(T.majburiy === 49 && T.aralash === 2 && T.mashq === 10, 'test turlari: 49 majburiy, 2 aralash, 10 mashq (' + JSON.stringify(T) + ')');
    ok(!begona.length, 'majburiy testda faqat ruxsat etilgan qolip (shartli, chiqarilgan, ruxsatsiz yo‘q)' + (begona.length ? ' — ' + begona.slice(0, 8).join(', ') : ''));
    ok(!majXato.length, 'har savolda “majburiy” belgisi va ko‘nikma xaritaga mos' + (majXato.length ? ' — ' + majXato.slice(0, 8).join(', ') : ''));
    let c40 = 0; for (let i = 0; i < 12; i++) { const x = await test(otaA, kA, '4r1', null); c40 += x.qs.filter(t => t.k === 39).length; }
    ok(c40 === 0, 'Q-4r1-40 12 ta testda bir marta ham chiqmadi');
    let sh = 0; for (let i = 0; i < 8; i++) for (const d of ['2B2', '2B3', '2B4']) { const x = await test(otaA, kA, d, null); sh += x.qs.filter(t => KX.d[d][3][t.k] === 'S').length; }
    ok(sh === 0, 'shartli qolip ko‘nikmasi tasdiqlanmagan bolaning testida chiqmadi (24 ta test)');

    console.log('3. Aralash va mashq testi');
    let x = await test(otaA, kA, '3m12', (t) => t.c);
    let nat = (await otaA('mq.natija', { seans: x.seans, dars: '3m12', student_id: kA })).j;
    const m12 = x.qs.filter(t => t.m === 1).length;
    ok(x.qs.length === 10 && nat.r.length === 10 && nat.togri === 10 && nat.tur === 'aralash', '3m12: bola 10 savolni ko‘radi, natija 10 tadan 10');
    ok(m12 >= 6 && m12 <= 7 && nat.majburiy.jami === m12 && nat.majburiy.togri === m12 && x.qs.every(t => (t.m === 1) === (KX.d['3m12'][3][t.k] === 'H')), '3m12: majburiy baholashga faqat ruxsatli misollar kirdi (' + m12 + ' ta)');
    ok(x.qs.slice(0, 6).every(t => t.m === 1), '3m12: 2- va 3-darajada avval ruxsatli misollar berildi');
    x = await test(otaA, kA, '3r9', (t) => t.c); nat = (await otaA('mq.natija', { seans: x.seans, dars: '3r9', student_id: kA })).j;
    ok(nat.tur === 'aralash' && nat.r.length === 10 && nat.majburiy.jami >= 6 && nat.majburiy.jami <= 9, '3r9: aralash test, majburiy qism ' + nat.majburiy.jami + ' ta');
    x = await test(otaA, kA, '3m10', (t) => t.c); nat = (await otaA('mq.natija', { seans: x.seans, dars: '3m10', student_id: kA })).j;
    ok(x.qs.length === 10 && nat.tur === 'mashq' && nat.r.length === 10 && nat.togri === 10 && nat.majburiy.jami === 0, '3m10: mashq testi ishlaydi (10 tadan 10), majburiy baholashga hech biri kirmadi');
    const q10 = baza("SELECT konikma,majburiy,qolip FROM javoblar WHERE student_id=? AND dars='3m10'", kA);
    ok(q10.length === 10 && q10.every(r => r.majburiy === 0 && /^K-MAT-\d{4}$/.test(r.konikma) && r.qolip), '3m10: javoblar tarixda saqlandi (ko‘nikma kodi bilan, majburiy emas)');

    console.log('4. Bilim pasporti');
    let p = (await otaB('pasport.get', { student_id: kB })).j;
    ok(p.xarita === 'v6' && p.konikmalar.length === 0 && p.tavsiya.length === 0, 'javobi yo‘q bolada pasport bo‘sh, tavsiya yo‘q');
    // B bola 2A1 testini 3 marta to'g'ri topshiradi (bir kunda)
    for (let i = 0; i < 3; i++) await test(otaB, kB, '2A1', t => t.c);
    p = (await otaB('pasport.get', { student_id: kB })).j;
    ok(p.konikmalar.length > 0 && p.konikmalar.every(k => k.holat !== 'egallagan'), 'hammasi to‘g‘ri, lekin bir kunda: hech bir ko‘nikma “egallagan” emas (bir kunlik natija yetmaydi)');
    ok(p.konikmalar.filter(k => k.holat === 'kam').every(k => k.foiz === undefined && k.javob < 5) && p.konikmalar.filter(k => k.holat !== 'kam').every(k => k.javob >= 5 && k.foiz === 100), '5 tadan kam javobli ko‘nikmada foiz yo‘q (“ma’lumot yetarli emas”)');
    // javoblarning yarmini kechagi kunga suramiz (tarixdagi vaqt; boshqa hech narsa o'zgarmaydi)
    const ids = baza('SELECT id FROM javoblar WHERE student_id=? ORDER BY id', kB).map(r => r.id);
    for (const id of ids.filter((_, i) => i % 2)) baza('UPDATE javoblar SET at=? WHERE id=?', new Date(Date.now() - 30 * 3600e3).toISOString(), id);
    p = (await otaB('pasport.get', { student_id: kB })).j;
    const eg = p.konikmalar.filter(k => k.holat === 'egallagan');
    ok(eg.length > 0 && eg.every(k => k.kun >= 2 && k.foiz >= 80) && p.son.egallagan === eg.length, 'ikki kunda to‘g‘ri yechilgan ko‘nikma “egallagan” (' + eg.length + ' ta)');
    ok(p.tavsiya.length === 0, 'qiynalayotgan ko‘nikma yo‘q — tavsiya yo‘q');
    // C bola 2B1 testida doim xato qiladi (3 test), 2A1 darsiga tegmaydi
    for (let i = 0; i < 3; i++) await test(otaC, kC, '2B1', t => (t.c + 1) % t.o.length);
    p = (await otaC('pasport.get', { student_id: kC })).j;
    const qy = p.konikmalar.filter(k => k.holat === 'qiynalmoqda');
    ok(qy.length > 0 && qy.every(k => k.foiz < 50 && k.javob >= 5), 'ko‘p xato qilingan ko‘nikma “qiynalmoqda” (' + qy.length + ' ta)');
    ok(p.tavsiya.length > 0 && p.tavsiya.length <= 3 && p.tavsiya.every(t => qy.some(k => k.konikma === t.konikma) && Array.isArray(t.darslar)), 'tavsiya: eng ko‘pi 3 ta, faqat qiynalayotgan ko‘nikmalar uchun');
    ok(p.tavsiya.some(t => t.darslar.length && t.darslar.every(d => KX.d[d.dars] && KX.s.find(s => s[0] === t.konikma)[5].includes(d.dars))), 'tavsiyada shu ko‘nikmani o‘rgatadigan dars ko‘rsatilgan');
    // bitta xato javobdan xulosa qilinmaydi
    const kD = (await ceo('student.save', { class_id: cA, name: 'Davronov Bola', phone: '904000003' })).j.id, otaD = await kir('904000003', 'ota', '904000003');
    { const r = await otaD('mq.savol', { dars: '2B1', rejim: 't', seans: se(), n: 0, bor: [], student_id: kD }), t = och(r.j.tok); await otaD('mq.javob', { tok: r.j.tok, i: (t.c + 1) % t.o.length }); }
    p = (await otaD('pasport.get', { student_id: kD })).j;
    ok(p.konikmalar.length === 1 && p.konikmalar[0].holat === 'kam' && p.tavsiya.length === 0, 'bitta xato javob: “ma’lumot yetarli emas”, tavsiya yo‘q');

    const og = (await otaC('ota.get')).j.kids.find(k => k.id === kC), ob = (await otaD('ota.get')).j.kids.find(k => k.id === kD);
    ok(og && og.kp && og.kp.son.qiynalmoqda === qy.length && og.kp.tavsiya.length > 0 && og.kp.tavsiya.every(t => t.nom && Array.isArray(t.darslar)), 'ota-ona kabineti ma’lumotida pasport xulosasi va tavsiya bor');
    ok(ob && ob.kp && ob.kp.son.kam === 1 && ob.kp.tavsiya.length === 0, 'kam javobli bolada kabinetga faqat “ma’lumot yetarli emas” soni boradi');
    const ug = (await rah('ustoz.get')).j, uk = (ug.kids || []).find(k => k.id === kC);
    ok(uk && uk.kp && uk.kp.son.qiynalmoqda === qy.length && uk.kp.tavsiya.length > 0, 'sinf rahbari kabineti ma’lumotida ham o‘quvchining pasport xulosasi bor');
    console.log('5. Tarixiy javoblar');
    const oldin = baza('SELECT count(*) n FROM javoblar')[0].n, nom = i => fs.readFileSync(path.join(PUB, 'a', 'k', 'tk', '2A1-qoliplar.html'), 'utf8').match(/\{tn:"[^"]*"/g)[i].slice(5, -1);
    const hI = [...KX.d['2A1'][3]].findIndex(c => c === 'H'), kod = KX.s[KX.d['2A1'][2][hI]][0], at0 = new Date(Date.now() - 3 * 86400e3).toISOString(), at1 = new Date(Date.now() - 2 * 86400e3).toISOString();
    for (let i = 0; i < 6; i++) baza("INSERT INTO javoblar(student_id,dars,rejim,savol,javob,togri,urinish,daraja,seans,cid,at,qolip,manba) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'srv')", kD, '2A1', 'm', 'eski savol', '1', 1, 1, 3, 'eskiseans', 'mq-eski-' + i, i % 2 ? at0 : at1, nom(hI)); // manba: eski qatorlarga migratsiya qo'yadigan belgi (tarix.js haqiqiy migratsiyani sinaydi)
    baza("INSERT INTO javoblar(student_id,dars,rejim,savol,javob,togri,urinish,daraja,seans,cid,at,qolip,manba) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'srv')", kD, '2A1', 'm', 'eski savol', '1', 1, 1, 3, 'eskiseans', 'mq-eski-x', at0, 'Bunday qolip yo‘q');
    p = (await otaD('pasport.get', { student_id: kD })).j;
    const es = p.konikmalar.find(k => k.konikma === kod);
    ok(es && es.holat === 'egallagan' && es.javob === 6, 'belgisiz eski javobning ko‘nikmasi qolip nomidan topildi (' + kod + ')');
    ok(p.noaniq === 1, 'qolipi topilmagan eski javob “noaniq” deb sanaldi, taxmin qilinmadi');
    const e2 = baza("SELECT konikma,majburiy FROM javoblar WHERE cid LIKE 'mq-eski-%'");
    ok(e2.length === 7 && e2.every(r => r.konikma === null && r.majburiy === null) && baza('SELECT count(*) n FROM javoblar')[0].n === oldin + 7, 'pasportni o‘qish eski yozuvlarni o‘zgartirmadi');
    const ik = Object.keys(KX.d).find(d => { const s = new Set(); return KX.d[d][4].some(h => s.has(h) || !s.add(h)); });
    ok(!!ik, 'bir xil nomli qoliplari bor dars topildi (' + ik + ')');

    console.log('6. Shartli qolip: ko‘nikma egallangach chiqadi');
    const sI = [...KX.d['2B2'][3]].map((c, i) => c === 'S' ? i : -1).filter(i => i >= 0), sK = [...new Set(sI.map(i => KX.d['2B2'][2][i]))];
    for (const k of sK) for (let i = 0; i < 8; i++) baza("INSERT INTO javoblar(student_id,dars,rejim,savol,javob,togri,urinish,daraja,seans,cid,at,qolip,konikma,majburiy,manba) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,'srv')", kB, '2B5', 'm', 'savol', '1', 1, 1, 3, 'shart', 'mq-shart-' + k + '-' + i, i % 2 ? at0 : at1, 'x', KX.s[k][0], 1);
    let sB = 0, sM = 0; for (let i = 0; i < 30 && !sB; i++) { const y = await test(otaB, kB, '2B2', null); for (const t of y.qs) if (KX.d['2B2'][3][t.k] === 'S') { sB++; if (t.m === 1) sM++; } }
    ok(sB > 0 && sB === sM, 'ko‘nikmani egallagan bolaning 2B2 testida shartli qolip chiqdi va majburiy baholashga kirdi');
    let sA2 = 0; for (let i = 0; i < 6; i++) { const y = await test(otaA, kA, '2B2', null); sA2 += y.qs.filter(t => KX.d['2B2'][3][t.k] === 'S').length; }
    ok(sA2 === 0, 'egallamagan bolada shartli qolip baribir chiqmaydi');

    console.log('6b. O‘quv natijasi serverda');
    let nt = (await otaC('natija.get', { student_id: kC })).j, d1 = nt.darslar.find(d => d.dars === '2B1');
    ok(nt.darslar.length === 1 && d1 && d1.testlar === 3 && d1.boshlangan === 3 && d1.eng_yaxshi === 0 && d1.tur === 'majburiy' && d1.majburiy.jami === 10 && d1.majburiy.togri === 0, 'dars testlari daftardan sanaldi: 3 ta test, eng yaxshisi 10 tadan 0');
    ok(nt.kunlar.jami === 1 && nt.kunlar.bugun === true && nt.kunlar.ketma_ket === 1, 'shug‘ullangan kunlar daftardan: 1 kun, bugun');
    nt = (await otaD('natija.get', { student_id: kD })).j;
    ok(nt.darslar.length === 1 && nt.darslar[0].testlar === 0 && nt.darslar[0].boshlangan === 1 && nt.darslar[0].eng_yaxshi === null, 'chala test (1 ta javob) natija sifatida sanalmadi');
    nt = (await otaA('natija.get', { student_id: kA })).j; const n10 = nt.darslar.find(d => d.dars === '3m10'), n12 = nt.darslar.find(d => d.dars === '3m12');
    ok(n10 && n10.tur === 'mashq' && n10.eng_yaxshi === 10 && n10.majburiy.jami === 0 && n12 && n12.tur === 'aralash' && n12.eng_yaxshi === 10 && n12.majburiy.jami === 7, 'mashq va aralash testda bolaning natijasi to‘liq, majburiy qismi alohida');
    ok((await otaB('natija.get', { student_id: kA })).s === 403 && (await rah('natija.get', { student_id: kA })).s === 200, 'natijani faqat ruxsati bor odam ko‘radi');
    console.log('6c. Xato turlari katalogi va diagnostika');
    const xg = (await ceo('xk.get')).j;
    ok(xg.turlar.filter(x => !x.umumiy).length === 14 && xg.turlar.filter(x => x.umumiy).length === 38 && xg.chegara === 3 && xg.boglanish.tasdiqlangan === 0, 'katalog: 14 umumiy tur, 37 aniq xato va «sababi noma’lum»; chegara 3');
    ok((await otaA('xk.get')).s === 403 && (await rah('xk.boglash', { qolip_id: 'Q-2A1-01', kalit: 'c0', asosiy: 'X-E1', holat: 'tasdiqlangan' })).s === 403, 'katalogni faqat jamoa ko‘radi va bog‘laydi');
    const kE = (await ceo('student.save', { class_id: cA, name: 'Ergashev Bola', phone: '905000003' })).j.id, otaE = await kir('905000003', 'ota', '905000003');
    // (01.12.2026) bog'lanish kaliti: qolipning o'zgarmas ID si + barqaror xato kaliti + versiya (tartib raqami emas)
    const xt = new Map(); // qolip ID -> tanlangan xato kaliti (faqat ma'nosi aniq kalit: c0, c1… yoki p1…)
    const aniq = k => /^(c\d+|p\d)$/.test(k || '');
    for (let i = 0; i < 6 && xt.size < 4; i++) await test(otaE, kE, '2A1', tk => { if (!xt.has(tk.id)) { const j = tk.o.findIndex((_, x) => x !== tk.c && aniq(tk.xk[x])); if (j >= 0) xt.set(tk.id, tk.xk[j]); }
      const j = tk.o.findIndex((_, x) => x !== tk.c && tk.xk[x] === xt.get(tk.id)); return j >= 0 ? j : tk.o.findIndex((_, x) => x !== tk.c && !aniq(tk.xk[x])) >= 0 ? tk.o.findIndex((_, x) => x !== tk.c && !aniq(tk.xk[x])) : tk.c; });
    const Q3 = [...xt].slice(0, 3), xd = async () => (await otaE('pasport.get', { student_id: kE })).j.xato;
    const jq = baza("SELECT qolip_id,qolip_ver,xato_kalit,xato,togri FROM javoblar WHERE student_id=? AND manba='srv'", kE);
    ok(jq.length > 0 && jq.every(r => /^Q-2A1-\d\d$/.test(r.qolip_id) && r.qolip_ver === (r.qolip_id === 'Q-2A1-28' ? 2 : 1) && (r.togri ? r.xato_kalit === null : /^(c\d+(=c\d+)*|p\d|z)$/.test(r.xato_kalit))), 'har javobga qolipning o‘zgarmas ID si va versiyasi, xato javobga barqaror kalit yoziladi');
    let X = await xd();
    ok(Q3.length === 3 && X.turlar.length === 0 && X.javoblar.tasdiqlangan === 0, 'bog‘lanish yo‘q: hech qanday xato turi chiqmaydi');
    await ceo('xk.yukla', { rows: Q3.map(([k, v]) => ({ qolip_id: k, kalit: v, asosiy: 'X-E1', holat: 'taxminiy' })) });
    X = await xd(); ok(X.turlar.length === 0 && (await ceo('xk.get')).j.boglanish.taxminiy === 3, 'taxminiy bog‘lanish saqlanadi, lekin diagnostikada ishlatilmaydi');
    for (const [k, v] of Q3.slice(0, 2)) await ceo('xk.boglash', { qolip_id: k, kalit: v, asosiy: 'X-E1', yordamchi: ['X-C2', 'X-E1'], holat: 'tasdiqlangan' });
    X = await xd();
    ok(X.turlar.length === 1 && X.turlar[0].kod === 'X-E1' && X.turlar[0].misollar === 2 && X.turlar[0].holat === 'kuzatuvda' && X.qiyinchilik.length === 0, '2 ta turli misolda tasdiqlangan xato: kuzatuvda, ota-onaga ko‘rsatilmaydi');
    ok(X.turlar[0].javoblar >= 2 && X.turlar[0].yordamchi.join() === 'X-C2', 'yordamchi tur saqlanadi, lekin alohida sanalmaydi (statistikada bitta tur)');
    await ceo('xk.boglash', { qolip_id: Q3[2][0], kalit: Q3[2][1], asosiy: 'X-E1', holat: 'tasdiqlangan' });
    X = await xd(); const kpE = ((await otaE('ota.get')).j.kids || []).find(k => k.id === kE).kp;
    ok(X.turlar[0].misollar === 3 && X.turlar[0].holat === 'ehtimoliy_qiyinchilik' && X.qiyinchilik.length === 1 && kpE.qiyinchilik.length === 1 && kpE.qiyinchilik[0].misollar === 3, '3 ta turli misolda takrorlangan xato: ehtimoliy qiyinchilik, ota-ona kabinetiga boradi');
    await ceo('xk.sozla', { chegara: 4 }); X = await xd(); ok(X.chegara === 4 && X.qiyinchilik.length === 0, 'chegara sozlanadi (4 qilinsa, 3 ta misol yetmaydi)'); await ceo('xk.sozla', { chegara: 3 });
    await ceo('xk.boglash', { qolip_id: Q3[2][0], kalit: Q3[2][1], holat: 'nomalum' });
    X = await xd(); const rr = (await ceo('xk.royxat', { dars: '2A1' })).j.rows;
    ok(X.turlar[0].misollar === 2 && rr.find(r => r.qolip_id === Q3[2][0]).asosiy === 'X-Z0' && (await ceo('xk.get')).j.boglanish.nomalum === 1, '«sababi noma’lum» alohida saqlanadi va tasniflanmaydi');
    const yb = b => ceo('xk.boglash', { qolip_id: 'Q-2A1-01', kalit: 'c0', asosiy: 'X-E1', holat: 'tasdiqlangan', ...b });
    ok((await yb({ asosiy: 'X-E' })).s === 400 && (await yb({ qolip_id: 'Q-9Z9-01' })).s === 400 && (await yb({ qolip_id: 'Q-2A1-41' })).s === 400 && (await yb({ holat: 'aniq' })).s === 400, 'noto‘g‘ri kod, qolip yoki holat qabul qilinmaydi');
    ok((await yb({ kalit: 'z' })).s === 400 && (await yb({ kalit: 'c0=c1' })).s === 400 && (await yb({ kalit: '1' })).s === 400 && (await yb({ ver: 2 })).s === 400 && (await ceo('xk.boglash', { dars: '2A1', qolip: 1, variant: 1, asosiy: 'X-E1', holat: 'tasdiqlangan' })).s === 400,
      'to‘ldiruvchi son, ikki ma’noli javob, tartib raqami va mavjud bo‘lmagan versiyaga bog‘lanish yozilmaydi');
    // boshqa versiyaga qilingan tasdiq ishlatilmaydi: javob yozuvidagi versiyani sun'iy o'zgartiramiz
    { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); d.exec('PRAGMA busy_timeout=5000');
      d.prepare('UPDATE javoblar SET qolip_ver=2 WHERE student_id=? AND qolip_id=?').run(kE, Q3[0][0]); X = await xd();
      ok(X.turlar[0].misollar === 1, 'qolip matni o‘zgargan (boshqa versiya) bo‘lsa, eski versiyaga qilingan tasdiq ishlatilmaydi');
      d.prepare('UPDATE javoblar SET qolip_ver=1 WHERE student_id=? AND qolip_id=?').run(kE, Q3[0][0]);
      // eski javob (ID va kalit yozilmagan): taxmin qilinmaydi
      d.prepare('UPDATE javoblar SET qolip_id=NULL,qolip_ver=NULL,xato_kalit=NULL WHERE student_id=? AND qolip_id=?').run(kE, Q3[1][0]); X = await xd();
      ok(X.turlar[0].misollar === 1 && X.javoblar.boshqa > 0, 'ID va kaliti yozilmagan eski javob taxmin qilinmaydi (diagnostikaga kirmaydi)');
      d.close(); }
    // yangi dalil eskisini yopadi: bola o'sha qolipni keyin birinchi urinishda to'g'ri yechsa, xato hisobdan chiqadi
    for (let i = 0; i < 12 && (await xd()).turlar.length; i++) await test(otaE, kE, '2A1', tk => tk.c);
    X = await xd(); ok(X.turlar.length === 0 && X.qiyinchilik.length === 0 && X.javoblar.tuzatilgan >= 1, 'bola xatosini tuzatgach (o‘sha qolip keyin to‘g‘ri yechilgan) eski xato hisobdan chiqadi — doimiy salbiy belgi qolmaydi');
    {
    console.log('6d. Sinf bo‘yicha pasport');
    const ps = (await rah('pasport.sinf', { class_id: cA })).j, pE = (await rah('pasport.get', { student_id: kE })).j;
    const qy = ps.konikmalar.filter(x => x.qiynalmoqda > 0), bE = ps.bolalar.find(x => x.id === kE);
    ok(ps.oquvchilar >= 4 && ps.bolalar.length === ps.oquvchilar && bE && bE.son.qiynalmoqda === pE.son.qiynalmoqda && bE.son.egallagan === pE.son.egallagan, 'sinf rahbari: har o‘quvchining holati shaxsiy pasport bilan bir xil');
    ok(qy.length > 0 && ps.konikmalar[0].qiynalmoqda >= ps.konikmalar[ps.konikmalar.length - 1].qiynalmoqda && qy[0].qiynalayotganlar.length === qy[0].qiynalmoqda, 'ko‘nikmalar: eng ko‘p o‘quvchi qiynalayotgani birinchi, kimlar ekani bilan');
    { const ug = (await rah('ustoz.get')).j, fs2 = require('fs'), path2 = require('path'), K = path2.join(__dirname, '..', 'kontent', 'a', 'k');
      ok(ug.cls && ug.cls.id === cA && typeof qy[0].qiynalayotganlar[0] === 'string' && qy[0].nom && Array.isArray(qy[0].darslar), 'o‘qituvchi kabineti: o‘z sinfining raqamini oladi, sinf pasporti sahifa kutgan ko‘rinishda');
      ok(/apiU\('pasport\.sinf'/.test(fs2.readFileSync(path2.join(K, 'ustoz.html'), 'utf8')) && /api\('pasport\.sinf'/.test(fs2.readFileSync(path2.join(K, 'direktor.html'), 'utf8')), 'o‘qituvchi va direktor kabineti sinf pasportini serverdan so‘raydi (o‘zi hisoblamaydi)'); }
    ok((await otaA('pasport.sinf', { class_id: cA })).s === 403 && (await mk()('pasport.sinf', { class_id: cA })).s === 401 && (await ceo('pasport.sinf', { class_id: cA })).s === 200, 'ota-ona va begona ko‘rmaydi; jamoa ko‘radi');
    }
    console.log('6e. Shaxsiy reja: zaif ko‘nikmaga mos mashq va qayta baholash');
    { const kF = (await ceo('student.save', { class_id: cA, name: 'Fozilov Bola', phone: '905000004' })).j.id, otaF = await kir('905000004', 'ota', '905000004');
      for (let i = 0; i < 2; i++) await test(otaF, kF, '2A1', tk => tk.o.findIndex((_, x) => x !== tk.c)); // ikki test — hammasi xato
      let R = (await otaF('reja.get', { student_id: kF })).j.qadamlar, z = R.find(x => x.tur === 'takrorlash' && x.mashq);
      ok(!!z && z.holat === 'qiynalmoqda' && z.mashq.konikma === z.konikma && z.mashq.misollar === 5 && z.mashq.qoliplar > 0 && z.dalil.jami >= 5, 'rejadagi zaif ko‘nikma qadamida: holat, dalil, tushuntirish darsi va AYNAN shu ko‘nikmaning mashqi (dars, misollar soni)');
      const seans = se(), bor = [], kod = new Set(), idl = new Set(); let n = 0, yech = 0, izoh = 0;
      for (let i = 0; i < 10; i++) { const r = await otaF('mq.savol', { dars: z.mashq.dars, rejim: 'm', seans, daraja: [1, 2, 3, 3, 4][i % 5], konikma: z.konikma, bor, student_id: kF }); if (r.s !== 200) break;
        const t = och(r.j.tok); bor.push(r.j.k); n++; idl.add(t.id);
        if (i === 0) { const w = t.o.map((_, x) => x).filter(x => x !== t.c); const j1 = (await otaF('mq.javob', { tok: r.j.tok, i: w[0] })).j, j2 = (await otaF('mq.javob', { tok: r.j.tok, i: w[1] })).j;
          if (j1.ok === false && typeof j1.fb === 'string' && j1.fb && j1.r === undefined) izoh = 1; if (j2.yechim === 1 && ((await otaF('mq.yechim', { tok: r.j.tok })).j.qadam || []).length) yech = 1; }
        else await otaF('mq.javob', { tok: r.j.tok, i: t.c }); }
      for (const r of baza("SELECT konikma,majburiy,qolip_id FROM javoblar WHERE student_id=? AND seans=?", kF, seans)) kod.add(r.konikma + ' ' + r.majburiy + ' ' + !!r.qolip_id);
      ok(n === 10 && kod.size === 1 && kod.has(z.konikma + ' 1 true'), 'mashqdagi 10 misolning hammasi shu ko‘nikmaniki; javoblar pasportga dalil bo‘lib yoziladi (ko‘nikma, qolip ID si bilan)');
      ok(izoh === 1 && yech === 1, 'mashqda xato javobga izoh, ikkinchi xatodan keyin «Ustoz yechimi» ishlaydi (dars ichidagi mashq bilan bir xil)');
      const rn = (await otaF('reja.natija', { student_id: kF, seans, konikma: z.konikma })).j;
      ok(rn.mashq && rn.mashq.misollar === 10 && rn.mashq.mustaqil === 9 && rn.mashq.izohdan_keyin === 0 && rn.mashq.ustoz_bilan === 1 && rn.bilim && rn.bilim.togri === 9 && rn.bilim.jami === 10 && rn.bilim.holat === 'organmoqda',
        'mashq natijasi uchga ajratilgan: joriy mashq (mustaqil 9), Ustoz yordami bilan (1), umumiy bilim holati alohida (10 tadan 9)');
      { const s2 = se(), r = await otaF('mq.savol', { dars: z.mashq.dars, rejim: 'm', seans: s2, daraja: 2, konikma: z.konikma, student_id: kF }), t = och(r.j.tok), w = t.o.findIndex((_, x) => x !== t.c);
        await otaF('mq.javob', { tok: r.j.tok, i: w }); await otaF('mq.javob', { tok: r.j.tok, i: t.c }); const n2 = (await otaF('reja.natija', { student_id: kF, seans: s2, konikma: z.konikma })).j;
        ok(n2.mashq.misollar === 1 && n2.mashq.izohdan_keyin === 1 && n2.mashq.mustaqil === 0 && n2.bilim.togri === 9 && n2.bilim.jami === 10 && n2.bilim.holat === 'organmoqda', 'izohdan keyin topilgan javob «mustaqil» ga qo‘shilmaydi va umumiy bilim holatida to‘g‘ri deb sanalmaydi (xato bo‘lib kiradi: oxirgi 10 tadan 9)'); }
      const pk = ((await otaF('pasport.get', { student_id: kF })).j.konikmalar || []).find(x => x.konikma === z.konikma); R = (await otaF('reja.get', { student_id: kF })).j.qadamlar;
      ok(pk && pk.holat === 'organmoqda' && pk.togri === 9 && pk.jami === 10 && !R.some(x => x.konikma === z.konikma && x.tur !== 'mashq'), 'qayta baholash: yangi javoblardan keyin holat «qiynalmoqda» dan «o‘rganmoqda» ga o‘tdi (10 tadan 9), reja yangilandi — eski xatolar doimiy belgi bo‘lib qolmadi');
      ok(pk.holat !== 'egallagan', 'bir kunlik mashq bilan «egallagan» deyilmaydi (ikki xil kun qoidasi o‘zgarmagan)');
      ok((await otaF('mq.savol', { dars: z.mashq.dars, rejim: 'm', seans, daraja: 1, konikma: 'K-YOQ-0000', student_id: kF })).s === 404 && (await otaF('mq.savol', { dars: z.mashq.dars, rejim: 't', seans, n: 0, konikma: z.konikma, student_id: kF })).s === 404, 'mavjud bo‘lmagan ko‘nikma yoki test rejimida ko‘nikma bo‘yicha misol berilmaydi');
    }
    console.log('7. Ruxsat');
    ok((await otaB('pasport.get', { student_id: kA })).s === 403, 'ota-ona begona bolaning pasportini ko‘ra olmaydi');
    ok((await rah('pasport.get', { student_id: kA })).s === 200, 'sinf rahbari o‘z o‘quvchisining pasportini ko‘radi');
    ok((await mk()('pasport.get', { student_id: kA })).s === 401, 'saytga kirmagan odam ko‘ra olmaydi');
    ok((await ceo('pasport.get', { student_id: kA })).s === 200, 'CEO ko‘radi');
    {
    console.log('8. Begona sinf va begona maktab (yangi funksiyalarning hammasi)');
    const sB = (await ceo('school.save', { num: 202, name: 'Beta maktab', director_name: 'Valiyev Direktor', director_phone: '911000001' })).j.id;
    const cB = (await ceo('class.save', { school_id: sB, name: '2-A', teacher_name: 'Valiyeva Ustoz', teacher_phone: '911000002' })).j.id;
    const cA2 = (await ceo('class.save', { school_id: sA, name: '2-B', teacher_name: 'Qodirova Ustoz', teacher_phone: '901000009' })).j.id;
    const dirA = await kir('901000001', 'direktor', sA), dirB = await kir('911000001', 'direktor', sB), rahB = await kir('911000002', 'rahbar', cB), rahA2 = await kir('901000009', 'rahbar', cA2);
    const BOLA = ['pasport.get', 'natija.get', 'holat.get', 'reja.get', 'reja.natija'], kod = async (f, a, b) => (await f(a, b)).s;
    const hamma = async (f, kutilgan) => { const y = []; for (const a of BOLA) if (await kod(f, a, { student_id: kA }) !== kutilgan) y.push(a); if (await kod(f, 'pasport.sinf', { class_id: cA }) !== kutilgan) y.push('pasport.sinf'); return y; };
    let yq = await hamma(rahA2, 403); ok(!yq.length, 'o‘sha maktabning BOSHQA sinf rahbari bu sinf o‘quvchisini ko‘ra olmaydi' + (yq.length ? ': ' + yq : ''));
    yq = await hamma(rahB, 403); ok(!yq.length, 'boshqa maktab o‘qituvchisi ko‘ra olmaydi' + (yq.length ? ': ' + yq : ''));
    yq = await hamma(dirB, 403); ok(!yq.length, 'boshqa maktab direktori ko‘ra olmaydi' + (yq.length ? ': ' + yq : ''));
    yq = await hamma(dirA, 200); ok(!yq.length, 'o‘z maktabi direktori ko‘radi' + (yq.length ? ': ' + yq : ''));
    yq = await hamma(rah, 200); ok(!yq.length, 'o‘z sinfi rahbari ko‘radi' + (yq.length ? ': ' + yq : ''));
    yq = []; for (const a of BOLA) if (await kod(otaB, a, { student_id: kA }) !== 403 || await kod(otaA, a, { student_id: kA }) !== 200) yq.push(a); if (await kod(otaA, 'pasport.sinf', { class_id: cA }) !== 403) yq.push('pasport.sinf');
    ok(!yq.length, 'ota-ona faqat o‘z farzandini ko‘radi; sinf ro‘yxatini ko‘rmaydi' + (yq.length ? ': ' + yq : ''));
    yq = []; for (const f of [otaA, rah, dirA]) for (const [a, b] of [['xk.get', {}], ['xk.royxat', { dars: '2A1' }], ['xk.boglash', { qolip_id: 'Q-2A1-01', kalit: 'c0', asosiy: 'X-E1', holat: 'tasdiqlangan' }], ['xk.yukla', { rows: [{ qolip_id: 'Q-2A1-01', kalit: 'c0', asosiy: 'X-E1', holat: 'tasdiqlangan' }] }], ['xk.sozla', { chegara: 1 }], ['konspekt.yoz', { dars: '2A1', tur: 'oquvchi', bolim: 'varaq-1', matn: 'x' }], ['konspekt.tasdiq', { dars: '2A1', tur: 'oquvchi' }], ['konspekt.royxat', {}], ['konspekt.tarix', { dars: '2A1', tur: 'oquvchi' }]]) if (await kod(f, a, b) !== 403) yq.push(a);
    ok(!yq.length, 'xato katalogi va konspektni ota-ona, o‘qituvchi, direktor o‘zgartira olmaydi (faqat jamoa)' + (yq.length ? ': ' + [...new Set(yq)] : ''));
    ok((await rahB('jv.yoz', { student_id: kA, rows: [{ c: 'begona-0001', d: '2A1', r: 'k', ok: 1, se: 'begona1234', t: Date.now(), s: kA }] })).s === 403 && (await otaB('yol.yoz', { student_id: kA, prog: { v: 1, st: {}, days: {} } })).s === 403, 'begona odam bolaning natijasiga hech narsa yoza olmaydi');

    }
  } catch (e) { xato++; console.log('  XATO (sinov to‘xtadi): ' + (e && e.stack || e)); }
  finally { if (P) P.kill(); try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } }
  console.log(xato ? '\nNATIJA: ' + xato + ' ta xato' : '\nNATIJA: hammasi to‘g‘ri');
  process.exit(xato ? 1 : 0);
})();
