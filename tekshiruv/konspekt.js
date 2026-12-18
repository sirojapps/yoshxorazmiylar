// KONSPEKTLAR UCHUN KONTENT MAYDONLARI — SINOV (01.12.2026). Faqat mexanizm: mazmunni Siroj jamoasi tayyorlaydi.
// 1) maydonlar standart bo'yicha (o'qituvchi: 8 ta; o'quvchi: varaqlar); 2) tahrirlanadi, eski matn tarixda qoladi; 3) ko'p tilli, tarjima bo'lmasa asosiy til;
// 4) qoralama faqat jamoaga, tasdiqlangani egasiga ko'rinadi; o'zgargan matn yana qoralama; 5) o'qituvchi konspektini ota-ona ko'rmaydi.
//   node tekshiruv/konspekt.js
'use strict';
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-ks-'));
const PORT = 6300 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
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
    const PUB = path.join(DIR, 'public'); fs.mkdirSync(PUB, { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js'));
    fs.writeFileSync(path.join(PUB, 'index.html'), '<!doctype html><title>YOSH XORAZMIYLAR</title>');
    P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: path.join(DIR, 'backups'), PORT: String(PORT), NO_BOT: '1', YX_TEST: '' } });
    let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d);
    for (let i = 0; i < 80 && !/http:\/\/127/.test(log); i++) await wait(250); if (!/http:\/\/127/.test(log)) { console.log(log); throw new Error('server ishga tushmadi'); }
    const ceo = mk(); await ceo('login', { phone: '909999999', pin: fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim() });
    for (const k of fs.readdirSync(path.join(ROOT, 'kontent', 'darslar')).map(f => (f.match(/^([0-9][0-9A-Za-z]{1,11})\.html$/) || [])[1]).filter(Boolean)) await ceo('dm.set', { id: k, och: 1 }); // (18.12.2026) ota-ona uchun darslar ochiq: mashq, test va daftar API sahifa bilan bir xil qoidada
    const sA = (await ceo('school.save', { num: 101, name: 'Alfa maktab', director_name: 'Aliyev Direktor', director_phone: '901000001' })).j.id;
    const cA = (await ceo('class.save', { school_id: sA, name: '2-A', teacher_name: 'Aliyeva Ustoz', teacher_phone: '901000002' })).j.id;
    await ceo('student.save', { class_id: cA, name: 'Aliyev Bola', phone: '901000003' });
    const pin = async (kind, ref) => (await ceo('pin.issue', { kind, ref })).j.pin;
    const kir = async (tel, kind, ref) => { const f = mk(); const r = await f('login', { phone: tel, pin: await pin(kind, ref) }); if (r.s !== 200) throw new Error(kind + ' kira olmadi'); return f; };
    const ota = await kir('901000003', 'ota', '901000003'), rah = await kir('901000002', 'rahbar', cA);
    const K = { dars: '2A1', tur: 'oqituvchi' }, B = { dars: '2A1', tur: 'oquvchi' };

    console.log('1. Maydonlar');
    let r = (await ceo('konspekt.get', K)).j;
    ok(r.maydonlar.join() === 'maqsad,metodika,vizual,savollar,xatolar,individual,baholash,javoblar' && r.bolimlar.length === 0 && r.berilgan_til === null, 'o‘qituvchi konspekti: standartdagi 8 maydon, boshida bo‘sh (mazmun yo‘q)');
    ok((await ceo('konspekt.get', B)).j.maydonlar.length === 20, 'o‘quvchi konspekti: varaqlar soni mavzuga qarab (20 tagacha)');

    console.log('2. Tahrirlash va tarix');
    ok((await ceo('konspekt.yoz', { ...K, bolim: 'metodika', matn: 'SINOV MATNI 1' })).j.v === 1 && (await ceo('konspekt.yoz', { ...K, bolim: 'maqsad', matn: 'SINOV MAQSAD' })).j.v === 1, 'maydon yoziladi');
    ok((await ceo('konspekt.yoz', { ...K, bolim: 'metodika', matn: 'SINOV MATNI 2' })).j.v === 2, 'maydon tahrirlanadi (2-versiya)');
    r = (await ceo('konspekt.get', K)).j; const th = (await ceo('konspekt.tarix', K)).j.rows;
    ok(r.bolimlar.map(x => x.bolim).join() === 'maqsad,metodika' && r.bolimlar[1].matn === 'SINOV MATNI 2' && th.length === 1 && th[0].matn === 'SINOV MATNI 1', 'maydonlar standart tartibida; eski matn tarixda saqlangan');
    ok((await ceo('konspekt.yoz', { ...K, bolim: 'boshqa', matn: 'x' })).s === 400 && (await ceo('konspekt.yoz', { dars: '9Z9', tur: 'oqituvchi', bolim: 'maqsad', matn: 'x' })).s === 400 && (await ceo('konspekt.yoz', { ...K, bolim: 'maqsad', matn: 'x'.repeat(20001) })).s === 400, 'noma’lum maydon, dars va juda uzun matn qabul qilinmaydi');
    ok((await rah('konspekt.yoz', { ...K, bolim: 'maqsad', matn: 'x' })).s === 403 && (await ota('konspekt.yoz', { ...B, bolim: 'varaq-1', matn: 'x' })).s === 403, 'faqat jamoa yozadi');

    console.log('3. Qoralama va tasdiq');
    ok((await rah('konspekt.get', K)).j.bolimlar.length === 0, 'qoralamani o‘qituvchi ko‘rmaydi');
    ok((await ceo('konspekt.tasdiq', K)).j.n === 2 && (await rah('konspekt.get', K)).j.bolimlar.length === 2, 'tasdiqlangach o‘qituvchi ko‘radi');
    ok((await ota('konspekt.get', K)).s === 403 && (await mk()('konspekt.get', K)).s === 401, 'o‘qituvchi konspektini ota-ona va begona ko‘rmaydi');
    await ceo('konspekt.yoz', { ...K, bolim: 'maqsad', matn: 'SINOV MAQSAD (yangi)' });
    r = (await rah('konspekt.get', K)).j;
    ok(r.bolimlar.length === 1 && r.bolimlar[0].bolim === 'metodika', 'o‘zgartirilgan maydon yana qoralama: tasdiqlanmagan matn chiqmaydi');
    await ceo('konspekt.yoz', { ...B, bolim: 'varaq-2', matn: 'IKKINCHI VARAQ' }); await ceo('konspekt.yoz', { ...B, bolim: 'varaq-1', matn: 'BIRINCHI VARAQ' });
    ok((await ota('konspekt.get', B)).j.bolimlar.length === 0, 'o‘quvchi konspekti qoralamasi bolaga chiqmaydi');
    await ceo('konspekt.tasdiq', B); r = (await ota('konspekt.get', B)).j;
    ok(r.bolimlar.map(x => x.matn).join('|') === 'BIRINCHI VARAQ|IKKINCHI VARAQ' && r.bolimlar[0].holat === undefined, 'tasdiqlangach ota-ona (bola) ko‘radi, varaqlar tartibida');

    console.log('4. Ko‘p tillilik');
    r = (await ota('konspekt.get', { ...B, til: 'ru' })).j;
    ok(r.til === 'ru' && r.berilgan_til === 'uz' && r.bolimlar.length === 2, 'tarjima yo‘q: asosiy tildagi matn qaytadi va shunday deb belgilanadi');
    await ceo('konspekt.yoz', { ...B, til: 'ru', bolim: 'varaq-1', matn: 'PERVIY LIST' }); await ceo('konspekt.tasdiq', { ...B, til: 'ru' });
    r = (await ota('konspekt.get', { ...B, til: 'ru' })).j; const uz = (await ota('konspekt.get', B)).j;
    ok(r.berilgan_til === 'ru' && r.bolimlar.length === 1 && r.bolimlar[0].matn === 'PERVIY LIST' && uz.bolimlar.length === 2, 'har til alohida saqlanadi; bir tilni o‘zgartirish boshqasiga tegmaydi');
    ok((await ceo('konspekt.get', { ...B, til: 'RUS!' })).s === 400, 'noto‘g‘ri til kodi qabul qilinmaydi');
    const ry = (await ceo('konspekt.royxat')).j.rows;
    ok(ry.length === 3 && ry.find(x => x.tur === 'oqituvchi').maydon === 2 && ry.find(x => x.tur === 'oqituvchi').tasdiqlangan === 1, 'ro‘yxat: qaysi darsda, qaysi tilda nechta maydon tayyor va tasdiqlangan');
    await ceo('konspekt.yoz', { ...B, til: 'ru', bolim: 'varaq-1', matn: '' });
    ok((await ceo('konspekt.get', { ...B, til: 'ru' })).j.berilgan_til === 'uz' && (await ceo('konspekt.tarix', { ...B, til: 'ru' })).j.rows[0].matn === 'PERVIY LIST', 'bo‘sh matn maydonni oladi, eski matn tarixda qoladi');
  } catch (e) { xato++; console.log('  XATO (sinov to‘xtadi): ' + (e && e.stack || e)); }
  finally { if (P) P.kill(); try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } }
  console.log(xato ? '\nNATIJA: ' + xato + ' ta xato' : '\nNATIJA: hammasi to‘g‘ri');
  process.exit(xato ? 1 : 0);
})();
