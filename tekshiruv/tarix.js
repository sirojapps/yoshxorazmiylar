// node tarix.js <asosiy server.js> <yangi server.js> <repo>: ASOSIY saytdagi kod bilan ma'lumot yaratiladi, keyin o'sha baza ustida YANGI kod ishga tushadi.
const { spawn, execFileSync } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto'); const { DatabaseSync } = require('node:sqlite'); const KT = require('./kontent');
const [ESKI, YANGI, ROOT] = process.argv.slice(2), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-tr-')), PORT = 6100 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT; const wait = ms => new Promise(r => setTimeout(r, ms));
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const mk = () => { let ck = ''; return async (a, b) => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) }); const sc = r.headers.get('set-cookie'); if (sc && /^yx=/.test(sc)) ck = sc.split(';')[0]; let j = null; try { j = await r.json(); } catch { } return { s: r.status, j: j || {} }; }; };
const ishga = async src => { fs.copyFileSync(src, path.join(DIR, 'server.js')); const P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: path.join(DIR, 'b'), PORT: String(PORT), NO_BOT: '1', YX_TEST: '', YX_MQ_KUN: '9000' } }); let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d); for (let i = 0; i < 80 && !/http:\/\/127/.test(log); i++) await wait(250); if (!/http:\/\/127/.test(log)) throw new Error('ishga tushmadi: ' + log.slice(-400)); return P; };
const toxta = P => new Promise(r => { P.on('exit', r); P.kill(); });
const JAD = ['schools', 'classes', 'students', 'users', 'student_phones', 'yol_prog', 'kj_prog', 'javoblar', 'results', 'tests', 'certificates', 'obunalar', 'audit'];
const surat = () => { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }), o = {}; for (const t of JAD) { try { const cols = d.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name); o[t] = { n: d.prepare(`SELECT count(*) n FROM ${t}`).get().n, cols, rows: d.prepare(`SELECT * FROM ${t} ORDER BY rowid`).all() }; } catch (e) { o[t] = null; } } d.close(); return o; };
(async () => { let P; try {
  const PUB = path.join(DIR, 'public'); fs.mkdirSync(path.join(PUB, 'a', 'k', 'tk'), { recursive: true }); fs.writeFileSync(path.join(PUB, 'index.html'), '<!doctype html><title>YOSH XORAZMIYLAR</title>');
  KT.joyla('a', path.join(PUB, 'a'), f => KT.qoliplar(f) || f === 'k/yol/mavzular.json');
  // Eski kod (01.12.2026 gacha) misollarni public/k dan qidirgan, yangisi o'rnatuvchi qo'yadigan public/a/k dan o'qiydi. Sinov eski kodda
  // server tekshirgan javoblar ham saqlanishini ko'rishi uchun eski kodga shu papka eski nomi bilan ham ko'rsatiladi.
  fs.symlinkSync(path.join('a', 'k'), path.join(PUB, 'k'));
  console.log('1. Asosiy saytdagi kod bilan ma’lumot yaratish'); P = await ishga(ESKI);
  const pinF = () => fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim();
  let ceo = mk(); await ceo('login', { phone: '909999999', pin: pinF() });
  const sA = (await ceo('school.save', { num: 101, name: 'Alfa maktab', director_name: 'Aliyev Direktor', director_phone: '901000001' })).j.id;
  const cA = (await ceo('class.save', { school_id: sA, name: '2-A', teacher_name: 'Aliyeva Ustoz', teacher_phone: '901000002' })).j.id;
  const kA = (await ceo('student.save', { class_id: cA, name: 'Aliyev Bola', phone: '901000003' })).j.id;
  const pinO = (await ceo('pin.issue', { kind: 'ota', ref: '901000003' })).j.pin; let ota = mk(); ok((await ota('login', { phone: '901000003', pin: pinO })).s === 200, 'ota-ona eski kodda kirdi');
  const ST = { '2A1': { dars: 1, mashq: 1, test: 1, tn: 2, tb: 9, mn: 3 }, '2A2': { dars: 1, mashq: 1 }, '2B1': { dars: 1 }, 'eski-kod': { dars: 1, test: 1 } }, DAYS = { '2026-11-20': 12, '2026-11-21': 30, '2026-11-25': 4 };
  ok((await ota('yol.yoz', { student_id: kA, prog: { v: 1, st: ST, days: DAYS, sum: { v: 1, grade: 2, total: 59, done: 1, stars: 6, ball: 4321, best: 9, days: DAYS, last: '2026-11-25T10:00:00.000Z' } } })).s === 200, 'eski kodda o‘quv yo‘li saqlandi (ball 4 321)');
  ok((await ota('kj.yoz', { student_id: kA, grade: 2, prog: { P: { a: 300, b: 120 }, O: { x: 1 }, S: {} } })).s === 200, 'eski kodda medallar saqlandi (420)');
  const rows = []; for (let i = 0; i < 30; i++) rows.push({ c: 'eski' + String(i).padStart(4, '0') + 'xx', d: '2A1', r: i % 3 ? 'm' : 'd', q: 'savol ' + i, a: 'javob', ok: i % 4 ? 1 : 0, u: 1, lv: 1 + i % 5, se: 'eskiseans1', t: Date.now(), s: kA });
  ok((await ota('jv.yoz', { student_id: kA, rows })).j.n === 30, 'eski kodda 30 ta javob daftarga yozildi');
  let seans = crypto.randomBytes(6).toString('hex'), bor = [], tn = 0; for (let n = 0; n < 10; n++) { const r = await ota('mq.savol', { dars: '2A1', rejim: 't', seans, n, bor, student_id: kA }); if (r.s !== 200) { console.log('   mq.savol: ' + r.s + ' ' + JSON.stringify(r.j)); break; } bor.push(r.j.k); await ota('mq.javob', { tok: r.j.tok, i: 0 }); tn++; }
  ok(tn === 10, 'eski kodda dars testi yechildi (10 savol)');
  // (audit) eski kod sahifadan `mq-` kodli qatorni qabul qilardi: shunday soxta «test javobi» ham bazaga tushib qolgan bo'lishi mumkin
  const soxtaSeans = 'soxta' + crypto.randomBytes(4).toString('hex'), soxta = []; for (let i = 0; i < 10; i++) soxta.push({ c: 'mq-soxta' + i + '-1', d: '2A2', r: 't', q: 'soxta', a: '1', ok: 1, u: 1, lv: 0, se: soxtaSeans, t: Date.now(), s: kA });
  const soxtaN = (await ota('jv.yoz', { student_id: kA, rows: soxta })).j.n;
  // eski kod saqlagan holat — keyingi tekshiruvlar shunga solishtiriladi (02.12.2026: asosiy saytdagi kod ham ballni server dalilidan hisoblaydi,
  // shuning uchun sahifa yuborgan 4 321 ni qabul qilmasligi mumkin; muhimi — yangi kod eski kod saqlaganini kamaytirmasligi)
  const Y0 = (await ota('yol.get', { student_id: kA })).j, B0 = Y0.sum.ball, s0 = k => (Y0.prog.st[k] || {});
  await toxta(P); const A = surat();
  console.log('2. O‘sha baza ustida yangi kod'); P = await ishga(YANGI); const Bz = surat();
  const farq = []; for (const t of JAD) { if (!A[t]) continue; if (!Bz[t]) { farq.push(t + ': jadval yo‘q'); continue; } if (Bz[t].n < A[t].n) farq.push(t + ': qator kamaydi'); const yo = A[t].cols.filter(c => !Bz[t].cols.includes(c)); if (yo.length) farq.push(t + ': ustun yo‘qoldi ' + yo);
    const key = r => JSON.stringify(A[t].cols.map(c => r[c])), S2 = new Set(Bz[t].rows.map(key)); const yoq = A[t].rows.filter(r => !S2.has(key(r))).length; if (yoq && !['users', 'audit'].includes(t)) farq.push(t + ': ' + yoq + ' qator o‘zgardi'); }
  ok(!farq.length, 'yangi kod ishga tushganda eski yozuvlarning hech biri o‘zgarmadi, o‘chmadi' + (farq.length ? ': ' + farq.join('; ') : ' (' + JAD.filter(t => A[t]).map(t => t + ' ' + A[t].n).join(', ') + ')'));
  ota = mk(); ok((await ota('login', { phone: '901000003', pin: pinO })).s === 200, 'ota-ona eski PIN bilan yangi kodda kiradi');
  ceo = mk(); ok((await ceo('login', { phone: '909999999', pin: pinF() })).s === 200, 'CEO eski PIN bilan kiradi');
  const y = (await ota('yol.get', { student_id: kA })).j;
  const st = k => (y.prog.st[k] || {}), teng = (k, b) => (st(k)[b] || 0) >= (s0(k)[b] || 0);
  ok(y.sum.ball >= B0 && ['2A1', '2A2', '2B1', 'eski-kod'].every(k => ['dars', 'mashq', 'test', 'tb'].every(b => teng(k, b))) && y.sum.days['2026-11-20'] === Y0.sum.days['2026-11-20'] && y.sum.best >= Y0.sum.best, 'eski ball (' + y.sum.ball + ' / eski kodda ' + B0 + '), belgilar, kunlar va eng uzun ketma-ketlik saqlangan');
  const kj = (await ota('kj.get', { student_id: kA, grade: 2 })).j.prog; ok(kj && kj.P.a === 300 && kj.P.b === 120, 'eski medallar saqlangan');
  const r2 = await ota('yol.yoz', { student_id: kA, prog: { v: 1, st: {}, days: {} } }); ok(r2.j.sum.ball >= B0 && ['2A1', 'eski-kod'].every(k => ['dars', 'mashq'].every(b => ((r2.j.st[k] || {})[b] || 0) >= (s0(k)[b] || 0))), 'yangi kodda qayta saqlangach ham ball va belgilar kamaymadi');
  const h = (await ota('holat.get', { student_id: kA })).j; ok(h.mukofot.ball >= B0 && h.mukofot.kelajak_medal_bali['2'] === 420, 'mukofot hisobi eski ma’lumotni to‘liq ko‘radi (ball ' + h.mukofot.ball + ', medal 420)');
  const p = (await ota('pasport.get', { student_id: kA })).j, nt = (await ota('natija.get', { student_id: kA })).j, d1 = nt.darslar.find(d => d.dars === '2A1');
  ok(p.konikmalar.length > 0 && d1 && d1.testlar === 1 && nt.kunlar.jami >= 1, 'eski javoblar (belgisiz) bilim pasporti va natijada o‘qiladi: ' + p.konikmalar.length + ' ko‘nikma, ' + (d1 ? d1.testlar : 0) + ' ta test');
  const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); const belgi = r => r.konikma != null || r.majburiy != null, eskiIdlar = new Set(A.javoblar.rows.filter(r => !belgi(r)).map(r => r.id));
  const eski = d.prepare('SELECT id, konikma, majburiy FROM javoblar').all().filter(r => eskiIdlar.has(r.id) && belgi(r)).length; d.close();
  ok(eski === 0, 'eski javoblarga taxminiy ko‘nikma yoki «majburiy» belgisi yozib qo‘yilmagan');
  { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true });
    const srv = d.prepare("SELECT count(*) n FROM javoblar WHERE manba='srv'").get().n, srvQ = d.prepare("SELECT count(*) n FROM javoblar WHERE manba='srv' AND (qolip IS NULL OR cid NOT LIKE 'mq-%')").get().n, sx = d.prepare("SELECT count(*) n, sum(manba IS NOT NULL) m FROM javoblar WHERE seans=?").get(soxtaSeans), mig = d.prepare("SELECT count(*) n FROM migrations WHERE id='2026-12-01-01-javob-manbasi'").get().n; d.close();
    ok(srv === 10 && srvQ === 0 && mig === 1, 'eski kodda server tekshirgan 10 ta test javobi yangi kodda «server tekshirgan» belgisini oldi (migratsiya bir marta bajarildi)');
    ok(sx.n === soxtaN && !sx.m && (!d1 || d1.testlar === 1) && (await ota('mq.natija', { student_id: kA, seans: soxtaSeans, dars: '2A2' })).j.jami === 0, 'SALBIY: eski kod davrida sahifa yozgan `mq-` kodli ' + soxtaN + ' ta soxta javob o‘chirilmadi, lekin «server tekshirgan» deb belgilanmadi va test natijasiga kirmaydi'); }
  const rj = (await ota('reja.get', { student_id: kA })).j.qadamlar; ok(rj.length > 0, 'individual reja eski ma’lumot ustida ishlaydi (' + rj.map(x => x.tur).join(', ') + ')');
} catch (e) { xato++; console.log('  XATO (to‘xtadi): ' + (e.stack || e)); } finally { try { if (P) P.kill(); } catch { } fs.rmSync(DIR, { recursive: true, force: true }); console.log(xato ? 'NATIJA: ' + xato + ' ta xato' : 'NATIJA: hammasi to‘g‘ri'); setTimeout(() => process.exit(xato ? 1 : 0), 300); } })();
