// ZAXIRADAN TIKLASHDA QO'SHIMCHA TASDIQ (01.12.2026, AUDIT Y4 ning qolgan qismi) va tiklashning o'zi.
// Tekshiriladi: parol/PIN qayta kiritilmasa yoki xato bo'lsa baza almashmaydi; parol o'rnatilgan bo'lsa PIN yaramaydi; to'g'ri parol bilan
// baza nusxadagi holatga qaytadi, hozirgi baza alohida nusxaga olinadi; 5 ta xato urinishdan keyin to'g'ri kod ham 15 daqiqa qabul qilinmaydi.
//   node tekshiruv/tiklash.js
'use strict';
const { spawn } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'); const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-tk-')), PORT = 6900 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const post = async (a, b, ck = '') => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) }); let j = {}; try { j = await r.json(); } catch { }
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; return { s: r.status, j, yx: (sc.find(x => /^yx=/.test(x)) || '').split(';')[0] }; };
let P = null, LOG = '';
(async () => {
  try {
    fs.mkdirSync(path.join(DIR, 'public'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js')); fs.writeFileSync(path.join(DIR, 'public', 'index.html'), '<title>x</title>');
    const BK = path.join(DIR, 'backups'), env = { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: BK, PORT: String(PORT), NO_BOT: '1' };
    const start = async () => { P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env }); let l = ''; P.stdout.on('data', d => { l += d; LOG += d; }); P.stderr.on('data', d => { l += d; LOG += d; }); let dead = null; P.on('exit', c => dead = c); for (let i = 0; i < 120 && dead === null && !/http:\/\/127/.test(l); i++) await wait(250); if (!/http:\/\/127/.test(l)) throw new Error('server ishga tushmadi: ' + l.slice(-400)); };
    const stop = async () => { if (!P || P.exitCode !== null) return; const e = new Promise(r => P.once('exit', r)); P.kill(); await Promise.race([e, wait(10000)]); };
    const chiqdi = async () => { for (let i = 0; i < 80 && P.exitCode === null; i++) await wait(250); return P.exitCode !== null; };
    const maktab = async ck => ((await post('state', {}, ck)).j.schools || []).map(s => s.name).sort().join();
    await start();
    const PIN = fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim(); let ceo = (await post('login', { phone: '909999999', pin: PIN })).yx;
    ok((await post('school.save', { num: 501, name: 'Oldingi maktab' }, ceo)).s === 200, 'tayyorlov: nusxadan OLDIN bitta maktab qo‘shildi');
    await stop(); fs.mkdirSync(BK, { recursive: true });
    { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); d.exec(`VACUUM INTO '${path.join(BK, 'yx-2026-11-30.db')}'`); d.close(); }
    await start();
    await post('school.save', { num: 502, name: 'Keyingi maktab' }, ceo);
    const f = ((await post('backup.list', {}, ceo)).j.list || []).find(x => !x.safety); ok(!!f && /Keyingi/.test(await maktab(ceo)), 'tayyorlov: nusxa ro‘yxatda ko‘rinadi, undan KEYIN yana bir maktab qo‘shildi');
    let r = await post('backup.restore', { f: f.f, confirm: 'TIKLASH' }, ceo); ok(r.s === 400 && /PIN kodingizni qayta kiriting/.test(r.j.error || ''), 'PIN qayta kiritilmasa tiklanmaydi');
    r = await post('backup.restore', { f: f.f, confirm: 'TIKLASH', sir: PIN === '000000' ? '111111' : '000000' }, ceo); ok(r.s === 400 && /noto‘g‘ri/.test(r.j.error || ''), 'xato PIN bilan tiklanmaydi');
    r = await post('backup.restore', { f: f.f, confirm: 'TIKLASH', sir: PIN }, ''); ok(r.s === 401, 'saytga kirmagan odam tiklay olmaydi (401)');
    ok(/Keyingi/.test(await maktab(ceo)) && P.exitCode === null, 'rad etilgan urinishlardan keyin baza o‘zgarmagan, sayt ishlab turibdi');
    const PW = 'Sinov-parol-2026-uzun'; const pr = await fetch(B + '/api/parol', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ceo }, body: JSON.stringify({ yangi: PW }) }); ok(pr.status === 200, 'CEO parol o‘rnatdi');
    r = await post('backup.restore', { f: f.f, confirm: 'TIKLASH', sir: PIN }, ceo); ok(r.s === 400 && /parolingizni qayta kiriting/.test(r.j.error || ''), 'parol o‘rnatilgan bo‘lsa PIN yaramaydi — parol so‘raladi');
    r = await post('backup.restore', { f: f.f, sir: PW }, ceo); ok(r.s === 400, 'TIKLASH so‘zi yozilmasa to‘g‘ri parol bilan ham tiklanmaydi');
    r = await post('backup.restore', { f: f.f, confirm: 'TIKLASH', sir: PW }, ceo); if (r.s !== 200) console.log('   ', JSON.stringify(r.j), LOG.slice(-300), fs.readdirSync(BK).join(' '), new Date().toISOString()); ok(r.s === 200 && r.j.ok && /^oldin-/.test(r.j.safety || ''), 'to‘g‘ri parol bilan tiklash boshlandi, hozirgi baza alohida nusxaga olindi');
    ok(await chiqdi(), 'server o‘zi to‘xtadi (xizmat uni qayta ishga tushiradi)'); await start();
    ceo = (await post('login', { phone: '909999999', pin: PIN })).yx; const mk = await maktab(ceo);
    ok(/Oldingi/.test(mk) && !/Keyingi/.test(mk), 'baza nusxadagi holatga qaytdi (keyin qo‘shilgan maktab yo‘q, oldingisi bor)');
    const l2 = (await post('backup.list', {}, ceo)).j; ok((l2.list || []).some(x => x.f === r.j.safety) && !!l2.restored, 'tiklashdan oldingi baza nusxasi ro‘yxatda, tiklash qayd etilgan');
    { const d = new DatabaseSync(path.join(BK, r.j.safety), { readOnly: true }); const n = d.prepare("SELECT count(*) n FROM schools WHERE name='Keyingi maktab'").get().n; d.close(); ok(n === 1, 'oldingi baza nusxasida keyin qo‘shilgan maktab saqlangan (hech narsa yo‘qolmadi)'); }
    const xp = PIN === '000000' ? '111111' : '000000'; let oxir = null; for (let i = 0; i < 5; i++) oxir = await post('backup.restore', { f: f.f, confirm: 'TIKLASH', sir: xp }, ceo);
    r = await post('backup.restore', { f: f.f, confirm: 'TIKLASH', sir: PIN }, ceo);
    ok(oxir.s === 400 && r.s === 400 && /15 daqiqadan keyin/.test(r.j.error || '') && P.exitCode === null, '5 ta xato urinishdan keyin to‘g‘ri PIN ham 15 daqiqa qabul qilinmaydi');
    { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); const n = d.prepare("SELECT count(*) n FROM audit WHERE action='zaxira.tiklash.rad'").get().n; d.close(); ok(n >= 5, 'rad etilgan urinishlar tarixga yozilgan'); }
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + e.stack); }
  finally { try { if (P && P.exitCode === null) { const e = new Promise(r => P.once('exit', r)); P.kill(); await Promise.race([e, wait(8000)]); } } catch { } fs.rmSync(DIR, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
