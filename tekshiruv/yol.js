// O'QUV YO'LI BALI SERVERDA — SINOV (30.11.2026; MASTER_PLAN.md 5.2). Ball, yulduz va tugagan mavzular sonini SERVER hisoblaydi;
// bola sahifasi faqat voqeani aytadi. 1) brauzer yuborgan tayyor ball ishlatilmaydi; 2) qoida avvalgidek (dars 20 %, mashq 50 %, test 30 %);
// 3) tarix kamaymaydi (eski qurilma, bo'sh holat, eski yuqori ball); 4) test belgisi javoblar daftaridan ham olinadi (10 tadan 8);
// 5) o'qish bazaga yozmaydi; 6) begona bola yopiq; 7) mavzular ro'yxati topilmasa eski tartib ishlaydi va ball kamaymaydi.
//   node tekshiruv/yol.js
'use strict';
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-yol-'));
const PORT = 6500 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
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
    const PUB = path.join(DIR, 'public'); fs.mkdirSync(path.join(PUB, 'k', 'tk'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js'));
    fs.writeFileSync(path.join(PUB, 'index.html'), '<!doctype html><title>YOSH XORAZMIYLAR</title>');
    execFileSync('tar', ['xzf', path.join(ROOT, 'rasmlar.tar.gz'), '-C', PUB, '--wildcards', 'k/tk/*-qoliplar.html', 'k/yol/mavzular.json']);
    P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: path.join(DIR, 'backups'), PORT: String(PORT), NO_BOT: '1', YX_TEST: '', YX_MQ_KUN: '9000', YX_MQ_KESH: '70' } });
    let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d);
    for (let i = 0; i < 80 && !/http:\/\/127/.test(log); i++) await wait(250); if (!/http:\/\/127/.test(log)) { console.log(log); throw new Error('server ishga tushmadi'); }
    const ceo = mk(); await ceo('login', { phone: '909999999', pin: fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim() });
    const sA = (await ceo('school.save', { num: 101, name: 'Alfa maktab', director_name: 'Aliyev Direktor', director_phone: '901000001' })).j.id;
    const cA = (await ceo('class.save', { school_id: sA, name: '2-A', teacher_name: 'Aliyeva Ustoz', teacher_phone: '901000002' })).j.id;
    const kA = (await ceo('student.save', { class_id: cA, name: 'Aliyev Bola', phone: '901000003' })).j.id;
    const kB = (await ceo('student.save', { class_id: cA, name: 'Boboyev Bola', phone: '902000003' })).j.id;
    const pin = async (kind, ref) => (await ceo('pin.issue', { kind, ref })).j.pin;
    const kir = async (tel, kind, ref) => { const f = mk(); const r = await f('login', { phone: tel, pin: await pin(kind, ref) }); if (r.s !== 200) throw new Error(kind + ' kira olmadi'); return f; };
    const otaA = await kir('901000003', 'ota', '901000003'), otaB = await kir('902000003', 'ota', '902000003');
    const MV = JSON.parse(fs.readFileSync(path.join(PUB, 'k', 'yol', 'mavzular.json'), 'utf8')), N = MV.d['2'].m.reduce((n, s) => n + s[1].length, 0), ul = 10000 / N;
    const test = async (f, sid, dars, javob) => { const seans = se(), bor = [];
      for (let n = 0; n < 10; n++) { const r = await f('mq.savol', { dars, rejim: 't', seans, n, bor, student_id: sid }); if (r.s !== 200) throw new Error('test: ' + r.s + ' ' + JSON.stringify(r.j)); const t = och(r.j.tok); bor.push(r.j.k); await f('mq.javob', { tok: r.j.tok, i: javob(t, n) }); } };
    const saqlangan = () => JSON.parse(baza('SELECT data FROM yol_prog WHERE student_id=?', kA)[0].data);

    console.log('1. Hisob serverda');
    let r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: { '2A1': { dars: 1 } }, days: { '2026-11-01': 3 }, sum: { v: 1, ball: 9999, stars: 99, done: 50, total: 1 } } });
    ok(r.s === 200 && r.j.sum && r.j.sum.hisob === 'server' && r.j.sum.ball === Math.round(ul * .2) && r.j.sum.stars === 1 && r.j.sum.done === 0 && r.j.sum.total === N, 'brauzer yuborgan tayyor ball (9 999) ishlatilmaydi: server o‘zi hisoblaydi (' + r.j.sum?.ball + ')');
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: { '2A1': { dars: 1, mashq: 1, mn: 1 } }, days: { '2026-11-02': 5 } } });
    ok(r.j.sum.ball === Math.round(ul * .7) && r.j.sum.stars === 2, 'qoida avvalgidek: dars 20 % + mashq 50 %');
    ok(r.j.sum.days['2026-11-01'] === 3 && r.j.sum.days['2026-11-02'] === 5, 'shug‘ullangan kunlar yo‘qolmaydi (eski kun ham joyida)');
    ok(saqlangan().sum.ball === r.j.sum.ball && (await otaA('yol.get', { student_id: kA })).j.sum.ball === r.j.sum.ball, 'bazada va qayta o‘qishda shu ball');

    console.log('2. Tarix kamaymaydi');
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: {}, days: {} } });
    ok(r.j.st['2A1'] && r.j.st['2A1'].dars && r.j.st['2A1'].mashq && r.j.sum.ball === Math.round(ul * .7) && r.j.sum.days['2026-11-01'] === 3, 'eski qurilma bo‘sh holat yuborsa ham dars, mashq, kunlar va ball saqlanadi');
    const d0 = saqlangan(); d0.sum.ball = 5000; baza('UPDATE yol_prog SET data=? WHERE student_id=?', JSON.stringify(d0), kA);
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: { '2A1': { dars: 1 } }, days: {} } });
    ok(r.j.sum.ball === 5000 && (await otaA('yol.get', { student_id: kA })).j.sum.ball === 5000, 'ilgari yig‘ilgan yuqori ball (5 000) kamaymaydi');
    d0.sum.ball = Math.round(ul * .7); baza('UPDATE yol_prog SET data=? WHERE student_id=?', JSON.stringify(saqlangan()).replace('"ball":5000', '"ball":' + d0.sum.ball), kA);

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
    fs.renameSync(path.join(PUB, 'k', 'yol', 'mavzular.json'), path.join(PUB, 'k', 'yol', 'm.bak'));
    const b1 = r.j.sum.ball;
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: g.prog.st, days: g.prog.days, sum: { v: 1, ball: 10, stars: 1, days: g.prog.days } } });
    ok(r.s === 200 && r.j.sum.ball === b1 && r.j.st['2A1'].test === 1, 'eski tartib ishlaydi, ball kamaymaydi');
    fs.renameSync(path.join(PUB, 'k', 'yol', 'm.bak'), path.join(PUB, 'k', 'yol', 'mavzular.json'));
    r = await otaA('yol.yoz', { student_id: kA, prog: { v: 1, st: {}, days: {} } });
    ok(r.j.sum.hisob === 'server' && r.j.sum.ball === b1 && r.j.sum.done === 2, 'ro‘yxat qaytgach yana server hisobi');
  } catch (e) { xato++; console.log('  XATO (sinov to‘xtadi): ' + (e && e.stack || e)); }
  finally { if (P) P.kill(); try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } }
  console.log(xato ? '\nNATIJA: ' + xato + ' ta xato' : '\nNATIJA: hammasi to‘g‘ri');
  process.exit(xato ? 1 : 0);
})();
