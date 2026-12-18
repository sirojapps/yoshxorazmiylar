// O'QUV YO'LI BALI SERVERDA — SINOV (30.11.2026; MASTER_PLAN.md 5.2). Ball, yulduz va tugagan mavzular sonini SERVER hisoblaydi;
// bola sahifasi faqat voqeani aytadi. 1) brauzer yuborgan tayyor ball ishlatilmaydi; 2) qoida avvalgidek (dars 20 %, mashq 50 %, test 30 %);
// 3) tarix kamaymaydi (eski qurilma, bo'sh holat, eski yuqori ball); 4) test belgisi javoblar daftaridan ham olinadi (10 tadan 8);
// 5) o'qish bazaga yozmaydi; 9) mukofot va bilim darajasi alohida, bilim pasayishi mumkin; 10) individual reja;
// 8) dars va mashq tugashi serverda yoziladi va dalil bilan tasdiqlanadi; 6) begona bola yopiq; 7) mavzular ro'yxati topilmasa eski tartib ishlaydi va ball kamaymaydi.
//   node tekshiruv/yol.js
'use strict';
const { spawn, execFileSync } = require('node:child_process'); const KT = require('./kontent');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-yol-'));
const PORT = 7600 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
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
    KT.joyla('a', path.join(PUB, 'a'), f => KT.qoliplar(f) || f === 'k/yol/mavzular.json');
    P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: path.join(DIR, 'backups'), PORT: String(PORT), NO_BOT: '1', YX_TEST: '', YX_MQ_KUN: '9000', YX_MQ_KESH: '70' } });
    let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d);
    for (let i = 0; i < 80 && !/http:\/\/127/.test(log); i++) await wait(250); if (!/http:\/\/127/.test(log)) { console.log(log); throw new Error('server ishga tushmadi'); }
    const ceo = mk(); await ceo('login', { phone: '909999999', pin: fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim() });
    for (const k of fs.readdirSync(path.join(ROOT, 'kontent', 'darslar')).map(f => (f.match(/^([0-9][0-9A-Za-z]{1,11})\.html$/) || [])[1]).filter(Boolean)) await ceo('dm.set', { id: k, och: 1 }); // (18.12.2026) ota-ona uchun darslar ochiq: mashq, test va daftar API sahifa bilan bir xil qoidada
    const sA = (await ceo('school.save', { num: 101, name: 'Alfa maktab', director_name: 'Aliyev Direktor', director_phone: '901000001' })).j.id;
    const cA = (await ceo('class.save', { school_id: sA, name: '2-A', teacher_name: 'Aliyeva Ustoz', teacher_phone: '901000002' })).j.id;
    const kA = (await ceo('student.save', { class_id: cA, name: 'Aliyev Bola', phone: '901000003' })).j.id;
    const kB = (await ceo('student.save', { class_id: cA, name: 'Boboyev Bola', phone: '902000003' })).j.id;
    const pin = async (kind, ref) => (await ceo('pin.issue', { kind, ref })).j.pin;
    const kir = async (tel, kind, ref) => { const f = mk(); const r = await f('login', { phone: tel, pin: await pin(kind, ref) }); if (r.s !== 200) throw new Error(kind + ' kira olmadi'); return f; };
    const otaA = await kir('901000003', 'ota', '901000003'), otaB = await kir('902000003', 'ota', '902000003');
    const MV = JSON.parse(fs.readFileSync(path.join(PUB, 'a', 'k', 'yol', 'mavzular.json'), 'utf8')), N = MV.d['2'].m.reduce((n, s) => n + s[1].length, 0), ul = 10000 / N;
    const test = async (f, sid, dars, javob) => { const seans = se(), bor = [];
      for (let n = 0; n < 10; n++) { const r = await f('mq.savol', { dars, rejim: 't', seans, n, bor, student_id: sid }); if (r.s !== 200) throw new Error('test: ' + r.s + ' ' + JSON.stringify(r.j)); const t = och(r.j.tok); bor.push(r.j.k); await f('mq.javob', { tok: r.j.tok, i: javob(t, n) }); } };
    // server dalili: dars — 4 daqiqa ko'rilgan «tugadi» voqeasi; mashq — bazadan berilgan 5 pog'ona savoliga to'g'ri javob (server tekshiradi) va «mashq yakunlandi» voqeasi
    const voqea = (dars, r, x) => ({ c: 'dv' + se() + '-' + r, d: dars, r, q: '', a: '', ok: 1, u: 1, lv: 0, se: 'dv1234567', t: Date.now(), s: kA, ...x });
    // Dars vaqti SERVER soati bilan o'lchanadi. Sinov bir daqiqa kutmasligi uchun «dars ochildi» voqeasining server yozgan vaqti bazaning o'zida orqaga suriladi
    // (buni sahifa qila olmaydi — faqat baza fayliga yo'li bor odam). Internet uzilgan holat ham shu: dars ochilgani yetib kelgan, «tugadi» keyinroq kelgan.
    const orqaga = (dars, seans, sek) => baza("UPDATE dars_voqea SET at=? WHERE student_id=? AND dars=? AND seans=? AND tur='o'", new Date(Date.now() - sek * 1000).toISOString(), kA, dars, seans);
    const korildi = async (f, dars) => { const s = 'kr' + se(); await f('jv.yoz', { student_id: kA, rows: [voqea(dars, 'o', { se: s })] }); orqaga(dars, s, 240); return f('jv.yoz', { student_id: kA, rows: [voqea(dars, 'k', { se: s, ms: 1 })] }); };
    const mashq = async (f, sid, dars) => { const seans = se(), bor = [];
      for (let lv = 1; lv <= 5; lv++) { const r = await f('mq.savol', { dars, rejim: 'm', seans, daraja: lv, n: lv - 1, bor, student_id: sid }); if (r.s !== 200) throw new Error('mashq: ' + r.s + ' ' + JSON.stringify(r.j)); bor.push(r.j.k); await f('mq.javob', { tok: r.j.tok, i: och(r.j.tok).c }); }
      await wait(1100); return f('jv.yoz', { student_id: sid, rows: [voqea(dars, 'y', { vn: 5, vk: 5 })] }); };
    const saqlangan = () => JSON.parse(baza('SELECT data FROM yol_prog WHERE student_id=?', kA)[0].data);

    console.log('1. Hisob serverda');
    let r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: { '2A1': { dars: 1, mashq: 1, test: 1, tb: 10, tn: 3, mn: 4 } }, days: { '2026-11-01': 3 }, sum: { v: 1, ball: 9999, stars: 99, done: 50, total: 1 } } });
    ok(r.s === 200 && r.j.sum && r.j.sum.hisob === 'server' && r.j.sum.ball === 0 && r.j.sum.stars === 0 && r.j.sum.done === 0 && r.j.sum.total === N && !r.j.st['2A1'], 'sahifa aytgan «dars, mashq, test tugadi» serverda dalilsiz QABUL QILINMAYDI: ball 0, yulduz 0');
    ok(r.j.kut && r.j.kut['2A1'] && r.j.kut['2A1'].dars === 1 && r.j.kut['2A1'].mashq === 1 && r.j.kut['2A1'].test === 1 && !('kut' in saqlangan()), 'dalili kelmagan belgilar javobda «kutilmoqda» bo‘lib qaytadi, bazaga yozilmaydi');
    // SALBIY (audit): sahifa davomiylikni o'zi yozadi (davom_ms = 4 daqiqa, qurilma soati 5 daqiqa oldin) — server soatida esa bir necha soniya o'tgan
    { const s = 'tz' + se(); await otaA('jv.yoz', { student_id: kA, rows: [voqea('2A1', 'o', { se: s, t: Date.now() - 300000 })] }); await otaA('jv.yoz', { student_id: kA, rows: [voqea('2A1', 'k', { se: s, ms: 240000 })] });
      await otaA('jv.yoz', { student_id: kA, rows: [voqea('2A1', 'k', { se: 'ochilmagan' + se(), ms: 3000000 })] }); } // «ochildi» siz «tugadi»
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: { '2A1': { dars: 1 } }, days: {} } });
    ok(r.j.sum.ball === 0 && !r.j.st['2A1'], 'sahifa «4 daqiqa ko‘rildi» deb yozgani bilan dars tasdiqlanmaydi: server soatida vaqt o‘tmagan (davom_ms va qurilma soati hisobga olinmaydi)');
    await korildi(otaA, '2A1');
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: {}, days: {} } });
    ok(r.j.sum.ball === Math.round(ul * .2) && r.j.sum.stars === 1 && r.j.st['2A1'].dars === 1 && !r.j.kut, 'dars oxirigacha ko‘rilgani serverda bor: sahifa aytmasa ham dars belgisi va 20 %');
    await mashq(otaA, kA, '2A1');
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: {}, days: { '2026-11-02': 5 } } });
    ok(r.j.sum.ball === Math.round(ul * .7) && r.j.sum.stars === 2 && r.j.st['2A1'].mashq === 1, 'qoida avvalgidek: dars 20 % + mashq 50 % (mashq — server tekshirgan javoblar bilan)');
    ok(r.j.sum.days['2026-11-01'] === 3 && r.j.sum.days['2026-11-02'] === 5, 'shug‘ullangan kunlar yo‘qolmaydi (eski kun ham joyida)');
    ok(saqlangan().sum.ball === r.j.sum.ball && (await otaA('yol.get', { student_id: kA })).j.sum.ball === r.j.sum.ball, 'bazada va qayta o‘qishda shu ball');

    console.log('2. Tarix kamaymaydi');
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: {}, days: {} } });
    ok(r.j.st['2A1'] && r.j.st['2A1'].dars && r.j.st['2A1'].mashq && r.j.sum.ball === Math.round(ul * .7) && r.j.sum.days['2026-11-01'] === 3, 'eski qurilma bo‘sh holat yuborsa ham dars, mashq, kunlar va ball saqlanadi');
    const d0 = saqlangan(); d0.sum.ball = 5000; baza('UPDATE yol_prog SET data=? WHERE student_id=?', JSON.stringify(d0), kA);
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: { '2A1': { dars: 1 } }, days: {} } });
    ok(r.j.sum.ball === 5000 && (await otaA('yol.get', { student_id: kA })).j.sum.ball === 5000, 'ilgari yig‘ilgan yuqori ball (5 000) kamaymaydi');
    d0.sum.ball = Math.round(ul * .7); baza('UPDATE yol_prog SET data=? WHERE student_id=?', JSON.stringify(saqlangan()).replace('"ball":5000', '"ball":' + d0.sum.ball), kA);

    // tarixiy belgi: yangi qoidadan OLDIN bazaga yozilgan belgi (dalilsiz) joyida qoladi
    const dT = saqlangan(); dT.st['2A9'] = { dars: 1, mashq: 1, test: 1, tb: 9, tn: 2, mn: 3, tl: 9 }; baza('UPDATE yol_prog SET data=? WHERE student_id=?', JSON.stringify(dT), kA);
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: {}, days: {} } }); const g0 = (await otaA('yol.get', { student_id: kA })).j;
    ok(r.j.st['2A9'] && r.j.st['2A9'].dars === 1 && r.j.st['2A9'].mashq === 1 && r.j.st['2A9'].test === 1 && r.j.st['2A9'].tb === 9 && g0.prog.st['2A9'].test === 1 && r.j.sum.ball === Math.round(ul * 1.7) && saqlangan().st['2A9'].mashq === 1, 'tarixiy natija saqlanadi: ilgari yozilgan dars, mashq va test belgisi (dalilsiz ham) joyida, bali bilan');
    const dT2 = saqlangan(); delete dT2.st['2A9']; dT2.sum.ball = Math.round(ul * .7); baza('UPDATE yol_prog SET data=? WHERE student_id=?', JSON.stringify(dT2), kA);

    console.log('3. Test belgisi javoblar daftaridan');
    await test(otaA, kA, '2A1', t => t.c);
    const oldin = baza('SELECT data,at FROM yol_prog WHERE student_id=?', kA)[0];
    let g = (await otaA('yol.get', { student_id: kA })).j;
    ok(g.prog.st['2A1'].test === 1 && g.prog.st['2A1'].tb === 10 && g.sum.done === 1 && g.sum.ball === Math.round(ul), 'brauzer aytmasa ham: 10 tadan 10 ta yechilgan test serverda ko‘rinadi, mavzu to‘liq ball oladi');
    ok(baza('SELECT data,at FROM yol_prog WHERE student_id=?', kA)[0].data === oldin.data, 'o‘qish bazaga hech narsa yozmaydi');
    await test(otaA, kA, '2A2', (t, n) => n < 5 ? t.c : (t.c + 1) % 4);
    g = (await otaA('yol.get', { student_id: kA })).j;
    ok(!g.prog.st['2A2'].test && g.prog.st['2A2'].tb === 5 && g.prog.st['2A2'].dars === 1 && g.sum.done === 1, '10 tadan 5 ta: test o‘tgan hisoblanmaydi, natija (5) saqlanadi');
    await test(otaA, kA, '2A2', (t, n) => n < 8 ? t.c : (t.c + 1) % 4);
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: g.prog.st, days: g.prog.days } });
    ok(r.j.st['2A2'].test === 1 && r.j.st['2A2'].tb === 8 && r.j.sum.done === 2 && r.j.sum.ball === Math.round(ul + ul * .5), '10 tadan 8 ta: test o‘tgan; ball: 2A1 to‘liq + 2A2 dars va test');
    const seans = se(), q = await otaA('mq.savol', { dars: '2A3', rejim: 't', seans, n: 0, bor: [], student_id: kA }); await otaA('mq.javob', { tok: q.j.tok, i: och(q.j.tok).c });
    g = (await otaA('yol.get', { student_id: kA })).j;
    ok(!g.prog.st['2A3'], 'chala test (1 savol) hech narsa qo‘shmaydi');
    const pas = (await otaA('pasport.get', { student_id: kA })).j;
    ok(pas.son.egallagan === 0, 'testdan o‘tish ko‘nikmani egallash deb yozilmaydi (pasportda egallagan 0)');

    console.log('4. Ruxsat va boshqa kabinetlar');
    ok((await otaB('yol.yoz', { student_id: kA, prog: { v: 1, st: {}, days: {} } })).s === 403, 'begona ota-ona boshqa bolaning natijasini yoza olmaydi');
    ok((await mk()('yol.get', {})).s === 401, 'saytga kirmagan odam o‘qiy olmaydi');
    const og = (await otaA('ota.get', {})).j, kid = (og.kids || []).find(k => k.id === kA);
    ok(kid && kid.yol && kid.yol.done === 2 && kid.yol.total === N, 'ota-ona kabineti server hisoblagan natijani ko‘radi (' + N + ' mavzudan 2 tasi)');

    console.log('5. Mavzular ro‘yxati topilmasa');
    fs.renameSync(path.join(PUB, 'a', 'k', 'yol', 'mavzular.json'), path.join(PUB, 'a', 'k', 'yol', 'm.bak'));
    const b1 = r.j.sum.ball;
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: g.prog.st, days: g.prog.days, sum: { v: 1, ball: 10, stars: 1, days: g.prog.days } } });
    ok(r.s === 200 && r.j.sum.ball === b1 && r.j.st['2A1'].test === 1, 'eski tartib ishlaydi, ball kamaymaydi');
    fs.renameSync(path.join(PUB, 'a', 'k', 'yol', 'm.bak'), path.join(PUB, 'a', 'k', 'yol', 'mavzular.json'));
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: {}, days: {} } });
    ok(r.j.sum.hisob === 'server' && r.j.sum.ball === b1 && r.j.sum.done === 2, 'ro‘yxat qaytgach yana server hisobi');

    console.log('6. Dars va mashq tugashi serverda');
    const dv0 = baza('SELECT count(*) n FROM dars_voqea WHERE student_id=?', kA)[0].n;
    const vq = (r, i, x) => ({ c: 'sv' + se() + '-' + r + i, d: '2A4', r, q: '', a: '', ok: 1, u: 1, lv: 0, se: 'sv1234567', t: Date.now(), s: kA, ...x });
    r = await otaA('jv.yoz', { student_id: kA, rows: [vq('o', 1, { ms: 0 }), vq('k', 2, { ms: 5000 })] });
    let nq = (await otaA('natija.get', { student_id: kA })).j.qadamlar.find(x => x.dars === '2A4');
    ok(r.j.n === 2 && nq && nq.ochilgan === 1 && nq.korilgan.son === 1 && nq.korilgan.tasdiq === 0, 'dars 5 soniyada «tugadi»: yoziladi, lekin tasdiqlanmagan');
    await otaA('jv.yoz', { student_id: kA, rows: [vq('k', 3, { ms: 240000 })] });
    nq = (await otaA('natija.get', { student_id: kA })).j.qadamlar.find(x => x.dars === '2A4');
    g = (await otaA('yol.get', { student_id: kA })).j;
    ok(nq.korilgan.son === 2 && nq.korilgan.tasdiq === 0 && !(g.prog.st['2A4'] && g.prog.st['2A4'].dars), 'SALBIY: sahifa «4 daqiqa» deb yozgan ikkinchi «tugadi» ham tasdiqlanmaydi — seans ochilganidan beri server soatida 1 daqiqa o‘tmagan');
    // butunlay internetsiz o'tgan dars: «ochildi» va «tugadi» birga keladi, qurilma soatlari orasi 5 daqiqa — server tasdiqlay olmaydi
    { const s = 'of' + se(); await otaA('jv.yoz', { student_id: kA, rows: [{ ...vq('o', 6), d: '2A5', se: s, t: Date.now() - 300000 }, { ...vq('k', 7, { ms: 300000 }), d: '2A5', se: s }] });
      const q5 = (await otaA('natija.get', { student_id: kA })).j.qadamlar.find(x => x.dars === '2A5');
      ok(q5 && q5.korilgan.son === 1 && q5.korilgan.tasdiq === 0, 'SALBIY: internetsiz o‘tgan dars (ikkala voqea birga kelgan) saqlanadi, lekin tasdiqlanmaydi'); }
    orqaga('2A4', 'sv1234567', 30);
    ok((await otaA('natija.get', { student_id: kA })).j.qadamlar.find(x => x.dars === '2A4').korilgan.tasdiq === 0, 'SALBIY: server soatida 30 soniya — yetmaydi (chegara 1 daqiqa)');
    orqaga('2A4', 'sv1234567', 70); // internet uzilgan holat: dars ochilgani 70 soniya oldin yetib kelgan, «tugadi» keyin kelgan
    nq = (await otaA('natija.get', { student_id: kA })).j.qadamlar.find(x => x.dars === '2A4');
    g = (await otaA('yol.get', { student_id: kA })).j;
    ok(nq.korilgan.son === 2 && nq.korilgan.tasdiq === 1 && g.prog.st['2A4'] && g.prog.st['2A4'].dars === 1 && !g.prog.st['2A4'].mashq, 'seans ochilganidan server soatida 1 daqiqadan ko‘p o‘tgan dars tasdiqlanadi (bitta seans bir marta); bola sahifasi aytmasa ham dars belgisi serverda');
    await otaA('jv.yoz', { student_id: kA, rows: [vq('y', 4, { vn: 12, vk: 9 })] });
    nq = (await otaA('natija.get', { student_id: kA })).j.qadamlar.find(x => x.dars === '2A4');
    g = (await otaA('yol.get', { student_id: kA })).j;
    ok(nq.mashq.son === 1 && nq.mashq.tasdiq === 0 && !g.prog.st['2A4'].mashq, 'javobsiz «mashq tugadi»: voqea yoziladi, lekin tasdiqlanmagan — mashq belgisi QO‘YILMAYDI');
    await wait(1100);
    await otaA('jv.yoz', { student_id: kA, rows: [1, 2, 3, 4, 5, 5].map((lv, i) => ({ c: 'mj' + se() + i, d: '2A4', r: 'm', q: 'savol ' + i, a: '1', ok: 1, u: 1, lv, se: 'boshqa12345', t: Date.now(), s: kA })).concat([vq('y', 5, { vn: 6, vk: 6 })]) });
    nq = (await otaA('natija.get', { student_id: kA })).j.qadamlar.find(x => x.dars === '2A4');
    g = (await otaA('yol.get', { student_id: kA })).j;
    ok(nq.mashq.son === 2 && nq.mashq.tasdiq === 0 && !g.prog.st['2A4'].mashq, 'sahifaning o‘zi aytgan «5-pog‘onada to‘g‘ri» javoblar yetmaydi: 5-pog‘onani server tekshirgan bo‘lishi shart');
    ok(baza("SELECT count(*) n FROM javoblar WHERE rejim IN ('o','k','y')")[0].n === 0 && baza('SELECT count(*) n FROM dars_voqea WHERE student_id=?', kA)[0].n === dv0 + 7, 'voqealar javoblar daftariga aralashmaydi (alohida jadval)');
    ok((await otaA('jv.yoz', { student_id: kA, rows: [vq('k', 3, { ms: 240000 })] })).s === 200 && baza('SELECT count(*) n FROM dars_voqea WHERE student_id=?', kA)[0].n === dv0 + 8, 'yangi voqea qo‘shiladi');
    const tk = vq('k', 9, { ms: 99000 }); await otaA('jv.yoz', { student_id: kA, rows: [tk] }); await otaA('jv.yoz', { student_id: kA, rows: [tk] });
    ok(baza('SELECT count(*) n FROM dars_voqea WHERE student_id=?', kA)[0].n === dv0 + 9, 'takror yuborilgan voqea ikki marta yozilmaydi');
    ok((await otaB('jv.yoz', { student_id: kA, rows: [vq('k', 8, { ms: 99000 })] })).s === 403, 'begona ota-ona voqea yoza olmaydi');

    // SALBIY (audit): sahifa «server tekshirgan» javobni o'zi yoza olmaydi
    { const srv0 = baza("SELECT count(*) n FROM javoblar WHERE manba='srv'")[0].n, j0 = baza('SELECT count(*) n FROM javoblar')[0].n, sx = 'sx' + se();
      const P0 = JSON.stringify((await otaA('pasport.get', { student_id: kA })).j.konikmalar), R0 = JSON.stringify((await otaA('reja.get', { student_id: kA })).j), T0 = JSON.stringify((await otaA('natija.get', { student_id: kA })).j.testlar || null);
      const soxta = (i, x) => ({ c: 'mq-' + crypto.randomBytes(6).toString('hex') + '-' + i, d: '2A4', r: 'm', q: 'soxta', a: '1', ok: 1, u: 1, lv: 5, se: sx, t: Date.now(), s: kA, manba: 'srv', mb: 'srv', qolip: 'x', majburiy: 1, konikma: 'K-MAT-0001', ...x });
      const y = await otaA('jv.yoz', { student_id: kA, rows: [1, 2, 3, 4, 5, 6].map(i => soxta(i)).concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => soxta('t' + i, { r: 't', lv: 0 }))) });
      ok(y.s === 200 && y.j.n === 0 && baza('SELECT count(*) n FROM javoblar')[0].n === j0, 'SALBIY: sahifa `mq-` kodli (server javobiga o‘xshatilgan) qator yoza olmaydi — birortasi ham yozilmadi');
      const y2 = await otaA('jv.yoz', { student_id: kA, rows: [1, 2, 3, 4, 5, 6].map(i => ({ ...soxta(i), c: 'sox' + se() + i })).concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => ({ ...soxta(i, { r: 't', lv: 0 }), c: 'sot' + se() + i }))) });
      ok(y2.j.n === 6 && baza("SELECT count(*) n FROM javoblar WHERE manba='srv'")[0].n === srv0 && baza("SELECT count(*) n FROM javoblar WHERE seans=? AND (manba IS NOT NULL OR qolip IS NOT NULL OR majburiy IS NOT NULL OR konikma IS NOT NULL)", sx)[0].n === 0, 'SALBIY (18.12: bazali darsda sahifa yuborgan 10 ta test javobi umuman yozilmaydi, faqat 6 mashq): sahifa yuborgan «manba», «qolip», «majburiy», «ko‘nikma» maydonlari yozilmaydi: manba belgisini faqat server qo‘yadi');
      const tn = (await otaA('mq.natija', { student_id: kA, seans: sx, dars: '2A4' })).j;
      ok(tn.jami === 0 && tn.togri === 0 && tn.majburiy.jami === 0, 'SALBIY: sahifa yozgan 10 ta «to‘g‘ri test javobi» test bahosiga kirmaydi (mq.natija: 0 tadan 0)');
      await wait(1100); await otaA('jv.yoz', { student_id: kA, rows: [vq('y', 11, { vn: 6, vk: 6 })] });
      nq = (await otaA('natija.get', { student_id: kA })).j.qadamlar.find(x => x.dars === '2A4'); g = (await otaA('yol.get', { student_id: kA })).j;
      ok(nq.mashq.tasdiq === 0 && !g.prog.st['2A4'].mashq, 'SALBIY: sahifa yozgan mashq javoblari (5-pog‘ona «to‘g‘ri») mashq dalili emas: belgi qo‘yilmaydi');
      ok(JSON.stringify((await otaA('pasport.get', { student_id: kA })).j.konikmalar) === P0 && JSON.stringify((await otaA('reja.get', { student_id: kA })).j) === R0 && JSON.stringify((await otaA('natija.get', { student_id: kA })).j.testlar || null) === T0, 'SALBIY: soxta javoblardan keyin bilim pasporti, individual reja va test natijalari aynan avvalgidek'); }

    await mashq(otaA, kA, '2A4');
    nq = (await otaA('natija.get', { student_id: kA })).j.qadamlar.find(x => x.dars === '2A4'); g = (await otaA('yol.get', { student_id: kA })).j;
    ok(nq.mashq.tasdiq === 1 && g.prog.st['2A4'].mashq === 1, 'bazadan berilgan 5 pog‘ona savolidan o‘tgan mashq tasdiqlanadi va mashq belgisi qo‘yiladi');

    console.log('7. Mukofot va bilim darajasi alohida');
    let h0 = (await otaA('holat.get', { student_id: kA })).j; const y0 = (await otaA('yol.get', { student_id: kA })).j;
    const t1 = h0.bilim.darslar.find(d => d.dars === '2A1');
    ok(h0.mukofot.ball === y0.sum.ball && h0.mukofot.yulduz === y0.sum.stars && h0.mukofot.tugagan_mavzu === y0.sum.done && t1 && t1.oxirgi_test === 10 && t1.eng_yaxshi_test === 10, 'holat.get: mukofot (ball ' + h0.mukofot.ball + ') va bilim alohida keladi');
    const foiz = async () => { const k = (await otaA('pasport.get', { student_id: kA })).j.konikmalar.filter(x => x.jami); return k.reduce((n, x) => n + x.togri, 0) / Math.max(1, k.reduce((n, x) => n + x.jami, 0)); };
    const f0 = await foiz();
    for (let i = 0; i < 3; i++) await test(otaA, kA, '2A1', t => (t.c + 1) % 4);
    const h1 = (await otaA('holat.get', { student_id: kA })).j, t2 = h1.bilim.darslar.find(d => d.dars === '2A1'), f1 = await foiz(), y1 = (await otaA('yol.get', { student_id: kA })).j;
    ok(t2.oxirgi_test === 0 && t2.eng_yaxshi_test === 10 && f1 < f0 && h1.bilim.konikma.qiynalmoqda > h0.bilim.konikma.qiynalmoqda, 'yangi yomon natijadan keyin bilim darajasi pasayadi (to‘g‘ri javob ulushi ' + Math.round(f0 * 100) + ' % → ' + Math.round(f1 * 100) + ' %)');
    ok(h1.mukofot.ball === h0.mukofot.ball && h1.mukofot.yulduz === h0.mukofot.yulduz && y1.prog.st['2A1'].test === 1 && y1.prog.st['2A1'].tb === 10, 'mukofot o‘sha-o‘sha: ball, yulduz va test belgisi kamaymadi');
    ok((await otaB('holat.get', { student_id: kA })).s === 403 && (await mk()('holat.get', { student_id: kA })).s === 401, 'begona odam ko‘ra olmaydi');

    console.log('8. Individual reja');
    const rj = (await otaA('reja.get', { student_id: kA })).j.qadamlar;
    ok(rj.length > 0 && rj.length <= 5 && ['takrorlash', 'oldingi'].includes(rj[0].tur) && rj[0].dalil.jami > 0, 'birinchi qadam: qiynalayotgan ko‘nikma, dalili bilan (' + rj[0].tur + ', darslar ' + rj[0].darslar.length + ': ' + rj[0].nom + ')');
    const dv = rj.find(x => x.tur === 'davom');
    ok(dv && ['mashq', 'test'].includes(dv.qadam) && y1.prog.st[dv.darslar[0].dars].dars === 1, 'boshlangan mavzuning tugamagan qadami rejada (' + (dv && dv.darslar[0].dars + ': ' + dv.qadam) + ')');
    const yn = (await otaB('reja.get', { student_id: kB })).j.qadamlar;
    ok(yn.length === 1 && yn[0].tur === 'yangi' && yn[0].darslar[0].dars === MV.k['2m'][0], 'hali boshlamagan bolaga bitta qadam: birinchi mavzuning darsi');
    ok((await otaB('reja.get', { student_id: kA })).s === 403, 'begona ota-ona rejani ko‘ra olmaydi');
  } catch (e) { xato++; console.log('  XATO (sinov to‘xtadi): ' + (e && e.stack || e)); }
  finally { if (P) P.kill(); try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } }
  console.log(xato ? '\nNATIJA: ' + xato + ' ta xato' : '\nNATIJA: hammasi to‘g‘ri');
  process.exit(xato ? 1 : 0);
})();
