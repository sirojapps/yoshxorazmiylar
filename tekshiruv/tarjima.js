// TARJIMA MEXANIZMI SINOVI (01.12.2026). Faqat mexanizm tekshiriladi: saytda birorta tarjima yo'q va bu sinov ham hech narsani saytga qo'shmaydi.
// Tekshiriladi: til ro'yxatini faqat CEO o'zgartiradi; tarjima qoralama bo'lib saqlanadi va tasdiqlanmaguncha foydalanuvchiga ko'rinmaydi;
// sonlari asl matndan farq qiladigan tarjima saqlanmaydi; tarix saqlanadi; ro'yxatda yo'q til rad etiladi; tarjima yo'q bo'lsa asl matn qoladi;
// mavjud javoblar (state) til tanlanganda o'zgarmaydi.
//   node tekshiruv/tarjima.js
'use strict';
const { spawn } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'); const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-tr-')), PORT = 6700 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const post = async (a, b, ck = '') => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) }); let j = {}; try { j = await r.json(); } catch { }
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; return { s: r.status, j, yx: (sc.find(x => /^yx=/.test(x)) || '').split(';')[0] }; };
let P = null; const YOQ = ['_v']; // _v — yangilanish hisoblagichi, har yozuvda o'zgaradi
(async () => {
  try {
    fs.mkdirSync(path.join(DIR, 'public'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js')); fs.writeFileSync(path.join(DIR, 'public', 'index.html'), '<title>x</title>');
    const env = { ...process.env, DATA_DIR: path.join(DIR, 'data'), PORT: String(PORT), NO_BOT: '1' };
    const start = async () => { P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env }); let l = ''; P.stdout.on('data', d => l += d); P.stderr.on('data', d => l += d);
      for (let i = 0; i < 100; i++) { await wait(150); if (P.exitCode !== null) throw new Error('server ishga tushmadi: ' + l.slice(-400)); try { const r = await fetch(B + '/api/me', { method: 'POST' }); if (r.status) return; } catch { } } throw new Error('server javob bermadi'); };
    const stop = async () => { if (!P || P.exitCode !== null) return; const e = new Promise(r => P.once('exit', r)); P.kill(); await Promise.race([e, wait(10000)]); };
    await start(); await stop();
    { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); d.exec('PRAGMA foreign_keys=OFF');
      d.prepare('INSERT INTO schools(id,num,name) VALUES(1,101,?)').run('Maktab 1'); d.prepare('INSERT INTO classes(id,school_id,name,grade,teacher_name,teacher_phone) VALUES(11,1,?,2,?,?)').run('2-A', 'Ustoz Bir', '907770001'); d.close(); }
    await start();
    const PIN = fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim(); const ceo = (await post('login', { phone: '909999999', pin: PIN })).yx;
    const rp = (await post('pin.issue', { kind: 'rahbar', ref: 11 }, ceo)).j.pin, rah = (await post('login', { phone: '907770001', pin: rp })).yx;
    ok(ceo && rah, 'CEO va sinf rahbari kirdi');
    let ST0 = null; const toza = j => { if (!ST0) ST0 = j; else if (process.env.KOR) for (const k in j) if (JSON.stringify(j[k]) !== JSON.stringify(ST0[k])) console.log('FARQ', k, JSON.stringify(ST0[k]).slice(0, 200), '=>', JSON.stringify(j[k]).slice(0, 200)); const o = { ...j }; for (const k of YOQ) delete o[k]; return JSON.stringify(o); };
    const st0 = toza((await post('state', {}, rah)).j);

    // 1) boshlang'ich holat: faqat o'zbekcha, tarjima yo'q
    const t0 = (await post('til.get', {}, rah)).j; ok(t0.asosiy === 'uz' && t0.til === 'uz' && t0.tillar.length === 1, 'boshida faqat o‘zbekcha');
    ok((await post('til.get', {})).s === 401, 'kirmagan odamga til ro‘yxati berilmaydi (401)');
    { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); ok(d.prepare('SELECT COUNT(*) c FROM tarjima').get().c === 0, 'bazada birorta tarjima yo‘q'); d.close(); }
    ok((await post('til.tanla', { til: 'ru' }, rah)).s === 400, 'ro‘yxatda yo‘q tilni tanlab bo‘lmaydi');
    // 2) til ro'yxati — faqat CEO
    ok((await post('til.sozla', { tillar: [{ kod: 'ru', nom: 'Русский' }] }, rah)).s === 403, 'sinf rahbari til qo‘sha olmaydi (403)');
    ok((await post('til.sozla', { tillar: [{ kod: 'RU!', nom: 'x' }] }, ceo)).s === 400, 'noto‘g‘ri til kodi rad etiladi');
    const ts = await post('til.sozla', { tillar: [{ kod: 'ru', nom: 'Русский' }, { kod: 'ru', nom: 'takror' }, { kod: 'uz', nom: 'x' }] }, ceo);
    ok(ts.s === 200 && ts.j.tillar.map(x => x.kod).join() === 'uz,ru', 'CEO til qo‘shdi (takror va asosiy til qo‘shilmaydi)');
    ok((sx => sx === st0)(toza((await post('state', {}, rah)).j)), 'til qo‘shilganda mavjud javob (state) o‘zgarmaydi');
    // 3) tarjima yozish: huquq, tekshiruv
    const ry = (await post('tarjima.royxat', { soha: 'konikma', til: 'ru', lim: 3 }, ceo)).j, k = ry.rows[0];
    ok(ry.son.jami === 214 && ry.son.yoq === 214 && ry.rows.length === 3 && k.asl, `ko‘nikmalar ro‘yxati: 214 ta, hammasi tarjimasiz, sahifalab beriladi`);
    ok((await post('tarjima.royxat', { soha: 'konikma', til: 'ru' }, rah)).s === 403 && (await post('tarjima.yoz', { soha: 'konikma', til: 'ru', kalit: k.kalit, matn: 'x' }, rah)).s === 403, 'sinf rahbari tarjima yoza olmaydi va ro‘yxatni ko‘rmaydi (403)');
    ok((await post('tarjima.yoz', { soha: 'konikma', til: 'uz', kalit: k.kalit, matn: 'x' }, ceo)).s === 400, 'asl (o‘zbekcha) ko‘nikma nomini bu yo‘l bilan o‘zgartirib bo‘lmaydi');
    ok((await post('tarjima.yoz', { soha: 'konikma', til: 'ru', kalit: 'YOQ-KOD', matn: 'x' }, ceo)).s === 400 && (await post('tarjima.yoz', { soha: 'boshqa', til: 'ru', kalit: k.kalit, matn: 'x' }, ceo)).s === 400, 'yo‘q kalit va yo‘q soha rad etiladi');
    const son = (k.asl.match(/\d+/g) || []);
    const dy = (await post('tarjima.royxat', { soha: 'dars', til: 'ru', lim: 500 }, ceo)).j, sonli = dy.rows.find(r => /\d/.test(r.asl));
    ok(dy.son.jami === 61, 'darslar ro‘yxati: 61 ta');
    if (sonli) ok((await post('tarjima.yoz', { soha: 'dars', til: 'ru', kalit: sonli.kalit, matn: sonli.asl.replace(/\d+/, m => String(+m + 1)) + ' (ru)' }, ceo)).s === 400, 'soni asl matndan farq qiladigan tarjima saqlanmaydi (matematik mazmun o‘zgarmaydi)');
    const matn = ('Перевод ' + son.join(' ')).trim();
    const y1 = await post('tarjima.yoz', { soha: 'konikma', til: 'ru', kalit: k.kalit, matn }, ceo);
    ok(y1.s === 200 && y1.j.holat === 'qoralama' && y1.j.v === 1, 'tarjima qoralama bo‘lib saqlandi');
    // 4) ko'rinish: qoralama foydalanuvchiga ko'rinmaydi
    ok((await post('til.tanla', { til: 'ru' }, rah)).s === 200 && (await post('til.get', {}, rah)).j.til === 'ru', 'sinf rahbari tilni tanladi');
    ok((sx => sx === st0)(toza((await post('state', {}, rah)).j)), 'til tanlanganda ham mavjud javob (state) o‘zgarmaydi');
    let g = (await post('tarjima.get', { soha: 'konikma' }, rah)).j; ok(g.til === 'ru' && Object.keys(g.m).length === 0, 'qoralama tarjima foydalanuvchiga ko‘rinmaydi (asl matn qoladi)');
    ok(Object.keys((await post('tarjima.get', { soha: 'konikma', qoralama: 1 }, rah)).j.m).length === 0, 'foydalanuvchi «qoralama» so‘rasa ham ko‘rmaydi');
    ok((await post('tarjima.get', { soha: 'konikma', til: 'ru', qoralama: 1 }, ceo)).j.m[k.kalit] === matn, 'jamoa qoralamani ko‘radi');
    ok((await post('tarjima.tasdiq', { soha: 'konikma', til: 'ru', kalit: k.kalit }, rah)).s === 403, 'sinf rahbari tasdiqlay olmaydi (403)');
    ok((await post('tarjima.tasdiq', { soha: 'konikma', til: 'ru', kalit: k.kalit }, ceo)).j.holat === 'tasdiqlangan', 'CEO tasdiqladi');
    g = (await post('tarjima.get', { soha: 'konikma' }, rah)).j; ok(g.m[k.kalit] === matn && Object.keys(g.m).length === 1, 'tasdiqlangan tarjima foydalanuvchiga ko‘rinadi; qolgan 213 tasi asl holicha');
    // 5) o'zgartirish: tarix, tasdiq qayta kerak
    const y2 = await post('tarjima.yoz', { soha: 'konikma', til: 'ru', kalit: k.kalit, matn: matn + ' 2'.replace(/\d/, '') + '.' }, ceo);
    ok(y2.j.v === 2 && y2.j.holat === 'qoralama', 'matn o‘zgarsa yana qoralama (tasdiq qayta kerak)');
    ok(Object.keys((await post('tarjima.get', { soha: 'konikma' }, rah)).j.m).length === 0, 'tasdiqlanmagan yangi matn foydalanuvchiga chiqmaydi');
    const th = (await post('tarjima.tarix', { soha: 'konikma', til: 'ru', kalit: k.kalit }, ceo)).j.rows; ok(th.length === 1 && th[0].matn === matn && th[0].holat === 'tasdiqlangan', 'eski matn tarixda saqlandi');
    const h = (await post('tarjima.holat', {}, ceo)).j; ok(h.sohalar.konikma.jami === 214 && h.sohalar.konikma.til.ru.qoralama === 1 && h.sohalar.xato.jami > 0, 'umumiy sanoq to‘g‘ri');
    // 6) asl matn o'zgarsa — «eskirgan»
    await post('tarjima.tasdiq', { soha: 'konikma', til: 'ru', kalit: k.kalit }, ceo);
    await stop(); { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); d.prepare("UPDATE tarjima SET asl_h='boshqa' WHERE til='ru'").run(); d.close(); } await start();
    ok(Object.keys((await post('tarjima.get', { soha: 'konikma' }, rah)).j.m).length === 0, 'asl matn o‘zgargan bo‘lsa eski tarjima ko‘rsatilmaydi');
    ok((await post('tarjima.royxat', { soha: 'konikma', til: 'ru', faqat: 'eskirgan' }, ceo)).j.rows.length === 1 && (await post('tarjima.tasdiq', { soha: 'konikma', til: 'ru', kalit: k.kalit }, ceo)).s === 400, 'eskirgan tarjima ro‘yxatda belgilanadi va yangilanmaguncha tasdiqlanmaydi');
    // 7) sahifa yozuvlari (ui): asl matn ham shu yerda
    ok((await post('tarjima.yoz', { soha: 'ui', til: 'uz', kalit: 'sinov.salom', matn: 'Salom, {ism}! Sizda 3 ta vazifa bor.' }, ceo)).j.holat === 'tasdiqlangan', 'sahifa yozuvining asl matni saqlandi');
    ok((await post('tarjima.yoz', { soha: 'ui', til: 'ru', kalit: 'sinov.salom', matn: 'Привет! У вас 3 задания.' }, ceo)).s === 400, '{o‘rinbosar} tushib qolgan tarjima saqlanmaydi');
    ok((await post('tarjima.yoz', { soha: 'ui', til: 'ru', kalit: 'sinov.salom', matn: 'Привет, {ism}! У вас 3 задания.' }, ceo)).s === 200, 'to‘g‘ri tarjima saqlandi');
    // 8) til ro'yxatdan olinsa: foydalanuvchi asosiy tilga qaytadi, tarjimalar o'chmaydi
    await post('til.sozla', { tillar: [] }, ceo);
    ok((await post('til.get', {}, rah)).j.til === 'uz', 'til ro‘yxatdan olinsa foydalanuvchi o‘zbekchaga qaytadi');
    { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); ok(d.prepare("SELECT COUNT(*) c FROM tarjima WHERE til='ru'").get().c === 2, 'til olinganda tarjimalar bazadan o‘chmaydi'); d.close(); }
    // 9) /til.js
    const tj = await fetch(B + '/til.js'); const tt = await tj.text(); ok(tj.status === 200 && /javascript/.test(tj.headers.get('content-type') || '') && tt.includes('window.yxTil'), '/til.js beriladi');
    ok(!fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').includes('til.js'), 'til.js hech bir sahifaga ulanmagan (ko‘rinish o‘zgarmagan)');
  } catch (e) { xato++; console.log('  XATO (istisno): ' + (e && e.stack || e)); }
  finally { try { if (P && P.exitCode === null) P.kill(); } catch { } try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } }
  console.log(xato ? `NATIJA: ${xato} ta xato` : 'NATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
