// JAVOBLAR DAFTARI SINOVI (29.11.2026, AUDIT.md Y1).
// 1) Server: javob faqat o'z farzandiga yoziladi; takror so'rov ikki marta yozilmaydi; yaroqsiz qator o'tmaydi; kunlik chegara;
//    xulosa to'g'ri hisoblanadi va uni faqat haqli odam ko'radi; bola o'chirilib tiklansa javoblari qaytadi;
//    javob yozilishi boshqalarning sahifa versiyasini o'zgartirmaydi.
// 2) Brauzer (playwright bo'lsa): haqiqiy dars ochilib, mashqda javob bosiladi — har bosish bitta qator bo'lib serverga tushadi,
//    to'g'ri/xato dars belgilaganiga mos; internet uzilganda navbatda turadi va ulanib yuboriladi; dars xatosiz ishlaydi.
//   node tekshiruv/javoblar.js
'use strict';
const { spawn, execFileSync } = require('node:child_process'); const KT = require('./kontent');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-jv-'));
const PORT = 5700 + Math.floor(Math.random() * 200), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (shart, nima) => { if (shart) console.log('  ✓ ' + nima); else { xato++; console.log('  XATO: ' + nima); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const mk = () => { let ck = ''; const f = async (a, b) => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) });
  const sc = r.headers.get('set-cookie'); if (sc && /^yx=/.test(sc)) ck = sc.split(';')[0]; let j = null; try { j = await r.json(); } catch { } return { s: r.status, j: j || {} }; }; f.ck = () => ck; return f; };
const qator = (c, o = {}) => ({ c, d: '2A1', r: 'm', q: '34 + 5 = ?', a: '39', ok: 1, u: 1, lv: 2, ms: 4200, se: 'seans1', t: Date.now(), ...o });

(async () => {
  let P;
  try {
    fs.mkdirSync(path.join(DIR, 'public', 'darslar'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js'));
    fs.writeFileSync(path.join(DIR, 'public', 'index.html'), '<!doctype html><title>YOSH XORAZMIYLAR</title>');
    // haqiqiy dars (brauzer sinovi uchun): arxivdan 2A1 va umumiy fayllar
    KT.joyla('darslar', path.join(DIR, 'public', 'darslar'));
    P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: path.join(DIR, 'backups'), PORT: String(PORT), NO_BOT: '1', YX_TEST: '' } });
    let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d);
    for (let i = 0; i < 60 && !/http:\/\/127/.test(log); i++) await wait(250); if (!/http:\/\/127/.test(log)) { console.log(log); throw new Error('server ishga tushmadi'); }
    const ceo = mk(); await ceo('login', { phone: '909999999', pin: fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim() });
    for (const k of fs.readdirSync(path.join(ROOT, 'kontent', 'darslar')).map(f => (f.match(/^([0-9][0-9A-Za-z]{1,11})\.html$/) || [])[1]).filter(Boolean)) await ceo('dm.set', { id: k, och: 1 }); // (18.12.2026) ota-ona uchun darslar ochiq: mashq, test va daftar API sahifa bilan bir xil qoidada
    const sA = (await ceo('school.save', { num: 101, name: 'Alfa maktab', director_name: 'Aliyev Direktor', director_phone: '901000001' })).j.id;
    const sB = (await ceo('school.save', { num: 202, name: 'Beta maktab', director_name: 'Boboyev Direktor', director_phone: '902000001' })).j.id;
    const cA = (await ceo('class.save', { school_id: sA, name: '2-A', teacher_name: 'Aliyeva Ustoz', teacher_phone: '901000002' })).j.id;
    const cA2 = (await ceo('class.save', { school_id: sA, name: '2-B', teacher_name: 'Aliyeva Boshqa', teacher_phone: '901000005' })).j.id;
    const cB = (await ceo('class.save', { school_id: sB, name: '2-A', teacher_name: 'Boboyeva Ustoz', teacher_phone: '902000002' })).j.id;
    const kA = (await ceo('student.save', { class_id: cA, name: 'Aliyev Bola', phone: '901000003' })).j.id;
    const kA2 = (await ceo('student.save', { class_id: cA, name: 'Aliyev Uka', phone: '901000003' })).j.id;
    const kB = (await ceo('student.save', { class_id: cB, name: 'Boboyev Bola', phone: '902000003' })).j.id;
    const pin = async (kind, ref) => (await ceo('pin.issue', { kind, ref })).j.pin;
    const kir = async (tel, kind, ref) => { const f = mk(); const r = await f('login', { phone: tel, pin: await pin(kind, ref) }); if (r.s !== 200) throw new Error(kind + ' kira olmadi'); return f; };
    const otaA = await kir('901000003', 'ota', '901000003'), otaB = await kir('902000003', 'ota', '902000003');
    const rahA = await kir('901000002', 'rahbar', cA), rahA2 = await kir('901000005', 'rahbar', cA2), dirA = await kir('901000001', 'direktor', sA), dirB = await kir('902000001', 'direktor', sB);

    console.log('1) Yozish');
    ok((await mk()('jv.yoz', { student_id: kA, rows: [qator('aaaaaa-1')] })).s === 401, 'kirmagan odam yoza olmaydi');
    ok((await otaB('jv.yoz', { student_id: kA, rows: [qator('bbbbbb-1')] })).s === 403, 'begona ota-ona boshqa bolaga yoza olmaydi');
    ok((await rahA('jv.yoz', { student_id: kA, rows: [qator('cccccc-1')] })).s === 403 && (await ceo('jv.yoz', { student_id: kA, rows: [qator('dddddd-1')] })).s === 403, 'ustoz va CEO bola nomidan yoza olmaydi');
    { const r = await otaA('jv.yoz', { student_id: kA, rows: [qator('seans1-1'), qator('seans1-2', { ok: 0, a: '38', u: 1 }), qator('seans1-3', { u: 2 }), qator('seans1-4', { r: 't', d: '2A1', q: '70 - 6 = ?', a: '64' })] }); ok(r.s === 200 && r.j.n === 4, '4 javob yozildi'); }
    { const r = await otaA('jv.yoz', { student_id: kA, rows: [qator('seans1-1'), qator('seans1-2'), qator('seans1-5', { d: '2A2' })] }); ok(r.s === 200 && r.j.n === 1, 'takror yuborilgani ikki marta yozilmadi (faqat yangisi)'); }
    { const r = await otaA('jv.yoz', { student_id: kA, rows: [qator('x'), qator('yaroqsiz-1', { d: '../etc' }), qator('yaroqsiz-2', { r: 'z' }), null, 'matn', qator('yaroqsiz-3', { d: '<script>' })] }); ok(r.s === 200 && r.j.n === 0, 'yaroqsiz qatorlar yozilmadi'); }
    { const r = await otaA('jv.yoz', { student_id: kA, rows: [qator('uzun-0001', { q: 'S'.repeat(5000), a: 'J'.repeat(5000), u: 1e9, lv: -5, ms: 1e12 })] }); const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); const x = d.prepare("SELECT * FROM javoblar WHERE cid='uzun-0001'").get(); d.close();
      ok(r.j.n === 1 && x.savol.length === 300 && x.javob.length === 120 && x.urinish === 99 && x.daraja === 0 && x.vaqt_ms === 36e5, 'uzun matn va noto‘g‘ri sonlar chegaralandi'); }
    { const r = await otaA('jv.yoz', { rows: [qator('sidsiz-01')] }); ok(r.s === 200 && r.j.n === 1, 'bola ko‘rsatilmasa birinchi farzandga yoziladi (o‘quv yo‘li bilan bir xil)'); }
    ok((await otaA('jv.yoz', { student_id: kA2, rows: [qator('uka000-1', { ok: 0 })] })).j.n === 1, 'ikkinchi farzandga alohida yoziladi');

    console.log('2) Xulosa');
    { const x = (await otaA('jv.xulosa', { student_id: kA })).j, m = (x.darslar || []).find(r => r.dars === '2A1' && r.rejim === 'm');
      ok(x.jami === 7 && m && m.n === 5 && m.ok === 4 && m.birinchi === 2, 'sonlar to‘g‘ri: 2A1 mashqida 5 javob, 4 to‘g‘ri, 2 tasi birinchi urinishda'); }
    ok((await otaA('jv.xulosa', { student_id: kA2 })).j.jami === 1, 'ukaning xulosasi alohida');
    { // YAGONA MAVZU (30.11): dars kodi bazada o'zgarmaydi, xulosada qaysi mavzu ekani qo'shib beriladi
      await otaA('jv.yoz', { student_id: kA2, rows: [qator('mavzu-01', { d: '3m8' }), qator('mavzu-02', { d: '3m10' })] });
      const x = (await otaA('jv.xulosa', { student_id: kA2 })).j.darslar || [], m = d => (x.find(r => r.dars === d) || {}).mavzu;
      const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); const y = d.prepare("SELECT dars FROM javoblar WHERE cid='mavzu-01'").get(); d.close();
      ok(m('3m8') === '3C3' && m('3m10') === null && m('2A1') === '2A1' && y.dars === '3m8', 'xulosada yagona mavzu: 3m8 → 3C3, bog‘lanmagan 3m10 → yo‘q, 2A1 → 2A1; bazada dars kodi o‘zgarmagan');
      // har bog'langan dars: mavzu daraxtda bor, sinfi bir xil, darsi va misollar bazasi bor, dars kodi daraxt kodi bilan to'qnashmaydi
      const t = (await ceo('tk.get', {})).j, dm = t.darsMavzu || {}, top = {};
      for (const [g, gr] of Object.entries(t.topics || {})) for (const [, l] of gr) for (const [c] of l) top[c] = +g;
      let tayyor = []; try { tayyor = JSON.parse(fs.readFileSync(path.join(DIR, 'public', 'darslar', 'tayyor.json'), 'utf8')).map(r => r.id); } catch { }
      const qol = new Set(KT.royxat('a'));
      const yomon = Object.entries(dm).filter(([k, v]) => top[v] !== +k[0] || k in top || !tayyor.includes(k) || !qol.has('k/tk/' + k + '-qoliplar.html')).map(([k, v]) => k + '→' + v);
      ok(Object.keys(dm).length >= 8 && dm['3m8'] === '3C3' && !yomon.length, Object.keys(dm).length + ' ta bog‘langan dars: mavzusi daraxtda, sinfi bir xil, darsi va misollar bazasi bor' + (yomon.length ? ' — XATO: ' + yomon.join(', ') : '')); }
    ok((await otaB('jv.xulosa', { student_id: kA })).s === 403, 'begona ota-ona ko‘ra olmaydi');
    ok((await rahA('jv.xulosa', { student_id: kA })).s === 200 && (await rahA2('jv.xulosa', { student_id: kA })).s === 403, 'o‘z sinf rahbari ko‘radi, boshqa sinfniki ko‘rmaydi');
    ok((await dirA('jv.xulosa', { student_id: kA })).s === 200 && (await dirB('jv.xulosa', { student_id: kA })).s === 403, 'o‘z direktori ko‘radi, boshqa maktabniki ko‘rmaydi');
    ok((await ceo('jv.xulosa', { student_id: kA })).j.jami === 7 && (await ceo('jv.xulosa', { student_id: 999999 })).s === 403, 'CEO ko‘radi; yo‘q bola — rad');

    console.log('3) Sahifa versiyasi va chegara');
    { const v1 = (await rahA('state', {})).j._v; await otaA('jv.yoz', { student_id: kA, rows: [qator('versiya-1')] }); const r = await rahA('state', { v: v1 }); ok(r.j.same === 1, 'javob yozilishi boshqalarning sahifasini qayta yuklatmaydi'); }
    { let s = 200, n = 0; for (let i = 0; i < 70 && s === 200; i++) { const r = await otaB('jv.yoz', { student_id: kB, rows: Array.from({ length: 50 }, (_, j) => qator('kop' + String(i).padStart(3, '0') + '-' + j)) }); s = r.s; if (s === 200) n += r.j.n; }
      ok(s === 400 && n === 3000, 'bir kunda 3 000 tadan ortiq yozilmaydi (yozildi: ' + n + ')'); }

    console.log('3b) "Yordamingiz kerak": qiynalayotgan mavzu faqat yetarli ma’lumot bilan chiqadi');
    { const tl = ['2A1', '2A2', '2A3', '2A4', '2A5', '2A7'].map((id, i) => [id, 'Mavzu ' + (i + 1), '2A', 1, 1, 0, 0]);
      await otaA('yol.yoz', { student_id: kA2, prog: { v: 1, st: {}, days: {}, sum: { v: 1, total: 6, done: 0, days: {}, tl, groups: { '2A': 'Sonlar' } } } });
      const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); d.exec('PRAGMA busy_timeout=5000'); let c = 0;
      const ins = d.prepare("INSERT INTO javoblar(student_id,dars,rejim,savol,javob,togri,urinish,cid,at) VALUES(?,?,'m','s','j',?,?,?,?)");
      // qat: eng eskisidan eng yangisiga; kun: necha kun oldin
      const yoz = (dars, qat, kunlar, u = 1) => qat.forEach((okv, i) => ins.run(kA2, dars, okv, u, 'qiyin-' + (++c), new Date(Date.now() - kunlar[i % kunlar.length] * 86400e3 - (qat.length - i) * 1000).toISOString()));
      const Q = (n1, n0) => [...Array(n1).fill(1), ...Array(n0).fill(0)];
      yoz('2A1', Q(7, 13), [3, 1]);            // 20 ta, 2 kun, 7 ta to'g'ri → CHIQADI
      yoz('2A2', Q(5, 15), [1]);               // 20 ta, lekin bitta kunda → chiqmaydi
      yoz('2A3', Q(4, 15), [3, 1]);            // 19 ta → chiqmaydi
      yoz('2A4', [...Q(1, 9), ...Q(8, 2)], [3, 1]); // 20 tadan 9 ta, lekin oxirgi 10 tadan 8 tasi to'g'ri (o'rganib oldi) → chiqmaydi
      yoz('2A5', Q(12, 8), [3, 1]);            // yarmidan ko'pi to'g'ri → chiqmaydi
      yoz('2B9', Q(2, 18), [3, 1]);            // o'quv yo'lida yo'q mavzu → chiqmaydi
      yoz('2A7', Q(0, 40), [3, 1], 2);         // faqat qayta urinishlar → hisobga olinmaydi
      d.close();
      const q = ((await otaA('ota.get', {})).j.kids || []).find(k => k.id === kA2).qiyin;
      ok(q.length === 1 && q[0].dars === '2A1' && q[0].n === 20 && q[0].ok === 7 && q[0].kun === 2 && q[0].nom === 'Mavzu 1', 'faqat 20 ta misol, 2 xil kun, yarmidan kami to‘g‘ri bo‘lgan mavzu chiqdi: ' + JSON.stringify(q));
      ok((((await otaA('ota.get', {})).j.kids || []).find(k => k.id === kA).qiyin || []).length === 0, 'kam javobi bor bolada hech narsa chiqmaydi');
      { const ug = (await rahA('ustoz.get', {})).j, uk = (ug.kids || []).find(k => k.id === kA2);
        ok(uk && uk.qiyin.length === 1 && uk.qiyin[0].dars === '2A1' && (ug.kids.find(k => k.id === kA).qiyin || []).length === 0, 'sinf rahbari ham shu mavzuni ko‘radi (ustoz kabineti)');
        ok(!JSON.stringify((await rahA2('ustoz.get', {})).j).includes('Mavzu 1'), 'boshqa sinf rahbari ko‘rmaydi'); } }

    console.log('4) O‘chirish va tiklash');
    { await ceo('student.delete', { id: kA }); ok((await ceo('jv.xulosa', { student_id: kA })).s === 403, 'o‘chirilgan bolaning javoblari ko‘rinmaydi');
      const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); const yash = d.prepare('SELECT count(*) n FROM javoblar WHERE student_id=?').get(kA).n; d.close(); ok(yash === 8, 'lekin bazada saqlanadi (8 ta)');
      const tr = (await ceo('trash.list', {})).j; const it = (tr.rows || tr.list || tr.items || []).find(x => /Aliyev Bola/.test(JSON.stringify(x)));
      const r = it ? await ceo('trash.restore', { id: it.id }) : { s: 0 }; ok(r.s === 200 && (await ceo('jv.xulosa', { student_id: kA })).j.jami === 8, 'bola tiklansa javoblari qaytadi'); }

    { const san = id => { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); const n = d.prepare('SELECT count(*) n FROM javoblar WHERE student_id=?').get(id).n; d.close(); return n; };
      const r0 = await ceo('class.delete', { id: cB, confirm: '2-A' }); ok(r0.s === 200 && san(kB) === 0 && san(-kB) === 3000, 'sinf o‘chirilsa javoblar savatga o‘tadi (3 000 ta)');
      const it = ((await ceo('trash.list', {})).j.rows || []).find(x => x.kind === 'class'); const r = it ? await ceo('trash.restore', { id: it.id }) : { s: 0 };
      ok(r.s === 200 && san(kB) === 3000 && san(-kB) === 0, 'sinf tiklansa javoblar qaytadi'); }

    console.log('5) Brauzerda haqiqiy dars');
    let chromium = null; try { chromium = require('playwright').chromium; } catch { }
    // page.waitForFunction ishlatilmaydi: Playwright 1.48 uni sahifa ichida eval bilan bajaradi, saytning CSP'si esa eval'ni taqiqlaydi (CI'da yiqilgan)
    const kut = async (pg, fn, arg, ms = 20000) => { const t0 = Date.now(); for (; ;) { if (await pg.evaluate(fn, arg).catch(e => { if (/context was destroyed|navigat/i.test(e.message)) return false; throw e; })) return; if (Date.now() - t0 > ms) throw new Error('kutish tugadi (' + ms + ' ms)'); await wait(100); } };
    if (!chromium || !fs.existsSync(path.join(DIR, 'public', 'darslar', '2A1.html'))) { console.log('  (playwright yoki dars fayli yo‘q — brauzer sinovi o‘tkazib yuborildi)'); if (process.env.CI) { xato++; console.log('  XATO: CI da brauzer bo‘lishi shart'); } }
    else {
      ok((await (await fetch(B + '/darslar/jv.js')).text()).includes('yx-jv'), '/darslar/jv.js beriladi');
      await ceo('dm.set', { id: '2A1', och: 1 }); 
      const br = await chromium.launch(); const cx = await br.newContext({ viewport: { width: 390, height: 800 } });
      await cx.addCookies([{ name: 'yx', value: otaA.ck().split('=')[1], domain: '127.0.0.1', path: '/' }]);
      const pg = await cx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
      const res = await pg.goto(B + '/darslar/2A1.html'); 
      if (res.status() !== 200) { ok(false, 'dars ochilmadi: ' + res.status()); }
      else {
        ok((await pg.content()).includes('jv.js?v='), 'dars sahifasiga jv.js ulangan');
        const soni = async () => { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); const r = d.prepare("SELECT rejim,savol,javob,togri,urinish,daraja,vaqt_ms FROM javoblar WHERE student_id=? AND dars='2A1' AND seans NOT IN ('seans1') AND cid NOT LIKE 'versiya%' AND cid NOT LIKE 'sidsiz%' AND cid NOT LIKE 'uzun%' ORDER BY id").all(kA); d.close(); return r; };
        await pg.evaluate(() => document.querySelector('#mb').click()); // Mashq
        await pg.waitForSelector('#qz .qo button', { timeout: 20000 });
        // 1-savol: avval xato javob (data-i != 0), keyin to'g'ri (data-i = 0)
        await pg.evaluate(() => [...document.querySelectorAll('#qz .qo button')].find(b => b.dataset.i !== '0').click()); await wait(900);
        await pg.evaluate(() => [...document.querySelectorAll('#qz .qo button')].find(b => b.dataset.i === '0').click()); await wait(300);
        await pg.evaluate(() => [...document.querySelectorAll('#qz .qo button')].find(b => b.dataset.i === '0').click()); // qulflangan savolga qayta bosish — yozilmasligi kerak
        await wait(3500);
        let r = await soni();
        ok(r.length === 2 && r[0].togri === 0 && r[1].togri === 1, 'xato va to‘g‘ri javob ikki qator bo‘lib yozildi (ortiqcha bosish yozilmadi): ' + r.length);
        ok(r.length === 2 && r[0].rejim === 'm' && r[0].urinish === 1 && r[1].urinish === 2 && r[0].daraja === 1 && r[0].savol.length > 0 && r[1].javob.length > 0, 'rejim, urinish raqami, pog‘ona, savol va javob matni bor');
        // internet uzildi: javob navbatda turadi
        await cx.setOffline(true);
        await kut(pg, () => { const b = [...document.querySelectorAll('#qz .qo button')]; return b.length && !b.some(x => x.classList.contains('ok') || x.disabled); }, null, 30000);
        await pg.evaluate(() => [...document.querySelectorAll('#qz .qo button')].find(b => b.dataset.i === '0').click()); await wait(2500);
        ok((await soni()).length === 2 && await pg.evaluate(() => JSON.parse(localStorage.getItem('yx-jv') || '[]').length) === 1, 'internet yo‘q: javob qurilmada navbatda');
        await cx.setOffline(false); await pg.evaluate(() => dispatchEvent(new Event('online'))); await wait(2500);
        r = await soni(); ok(r.length === 3 && r[2].togri === 1 && await pg.evaluate(() => JSON.parse(localStorage.getItem('yx-jv') || '[]').length) === 0, 'internet qaytdi: navbatdagi javob yuborildi');
        // dars va mashq tugashi: dars fayli qurilma xotirasiga yozganda (yx-dars-/yx-mashq-<kod>) voqea serverga ham boradi
        await pg.evaluate(() => { localStorage.setItem('yx-dars-2A1', JSON.stringify({ t: Date.now() })); localStorage.setItem('yx-mashq-2A1', JSON.stringify({ n: 12, ok: 9, t: Date.now() })); localStorage.setItem('yx-dars-9Z9', '{}'); }); await wait(3000);
        { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); const v = d.prepare("SELECT tur,dars,n,ok FROM dars_voqea WHERE student_id=? ORDER BY id").all(kA); d.close();
          ok(v.length === 3 && v.map(x => x.tur).join('') === 'oky' && v.every(x => x.dars === '2A1') && v[2].n === 12 && v[2].ok === 9, 'dars ochilgani, ko‘rilgani va mashq tugagani serverga yozildi (boshqa dars kaliti yozilmadi): ' + v.map(x => x.tur).join('')); }
        ok(!errs.length, 'dars sahifasida xato yo‘q' + (errs.length ? ': ' + errs[0] : ''));
      }
      // ustoz darsni ochsa — yozilmaydi va qayta urinmaydi
      const cx2 = await br.newContext(); await cx2.addCookies([{ name: 'yx', value: rahA.ck().split('=')[1], domain: '127.0.0.1', path: '/' }]); const p2 = await cx2.newPage();
      if ((await p2.goto(B + '/darslar/2A1.html')).status() === 200) { await p2.evaluate(() => document.querySelector('#mb').click()); await p2.waitForSelector('#qz .qo button', { timeout: 20000 });
        await p2.evaluate(() => [...document.querySelectorAll('#qz .qo button')].find(b => b.dataset.i === '0').click()); await wait(3500);
        ok(await p2.evaluate(() => sessionStorage.getItem('yx-jv-toxta') === '1' && JSON.parse(localStorage.getItem('yx-jv') || '[]').length === 0), 'ustoz dars ko‘rsa javob yozilmaydi'); }
      await br.close();
    }
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + e.message); }
  finally { try { P && P.kill(); } catch { } fs.rmSync(DIR, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
