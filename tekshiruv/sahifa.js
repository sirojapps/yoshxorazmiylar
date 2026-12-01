// SAHIFA SINOVI (01.12.2026) — brauzerda. Uch narsa:
//  1) O'quv yo'li sahifasi: bola qadamni tugatganda server javobi kelguncha ekranda eski (serverdagi) holat turadi — mahalliy hisob
//     vaqtincha ham ko'rinmaydi; javob kelgach ekrandagi holat AYNAN server yuborgan holat bo'ladi.
//  2) CEO «PIN kodlar» sahifasi ro'yxatni serverdan sahifalab oladi (sah:1) va ro'yxat ko'rinadi.
//  3) CEO «Zaxira nusxa»: tiklash oynasida parol maydoni bor; noto'g'ri parol bilan tiklanmaydi.
//   node tekshiruv/sahifa.js        (playwright kerak)
'use strict';
const { spawn, execFileSync } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'); const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-sah-')), PORT = 6900 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const post = async (a, b, ck = '') => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) }); let j = {}; try { j = await r.json(); } catch { }
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; return { s: r.status, j, yx: (sc.find(x => /^yx=/.test(x)) || '').split(';')[0] }; };
let P = null;
(async () => {
  let chromium = null; try { chromium = require('playwright').chromium; } catch { }
  if (!chromium) { console.log('playwright yo‘q — sinov o‘tkazib yuborildi'); process.exit(process.env.CI ? 1 : 0); }
  try {
    fs.mkdirSync(path.join(DIR, 'public', 'a'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js')); fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(DIR, 'public', 'index.html'));
    execFileSync('tar', ['-xzf', path.join(ROOT, 'rasmlar.tar.gz'), '-C', path.join(DIR, 'public', 'a'), 'k']);
    fs.mkdirSync(path.join(DIR, 'public', 'darslar')); execFileSync('tar', ['-xzf', path.join(ROOT, 'darslar.tar.gz'), '-C', path.join(DIR, 'public', 'darslar')]); // faqat kichik asosiy arxiv (tayyor.json); dars fayllari bu sinovga kerak emas
    P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), PORT: String(PORT), NO_BOT: '1' } });
    let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d); for (let i = 0; i < 80 && !/http:\/\/127/.test(log); i++) await wait(250);
    const PIN = fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim();
    const ceo = (await post('login', { phone: '909999999', pin: PIN })).yx;
    const sA = (await post('school.save', { num: 101, name: 'Sinov maktabi', director_name: 'Direktor Bir', director_phone: '901000001' }, ceo)).j.id;
    const cA = (await post('class.save', { school_id: sA, name: '3-A', teacher_name: 'Ustoz Bir', teacher_phone: '901000002' }, ceo)).j.id;
    for (let i = 1; i <= 4; i++) await post('student.save', { class_id: cA, name: 'Sinov Bola' + i, phone: '90123456' + i }, ceo);
    const ota = (await post('login', { phone: '901234561', pin: (await post('pin.issue', { kind: 'ota', ref: '901234561' }, ceo)).j.pin })).yx;
    ok(!!(ceo && ota), 'CEO va ota-ona kirdi');
    const br = await chromium.launch();
    // ---------------- 1) o'quv yo'li
    { const cx = await br.newContext({ viewport: { width: 420, height: 860 } }); await cx.addCookies([{ name: 'yx', value: ota.slice(3), url: B }]);
      const pg = await cx.newPage(); const xatolar = []; pg.on('pageerror', e => xatolar.push(e.message));
      let srv = null, kech = 1500; const javob = []; pg.on('response', r => { if (r.status() >= 400) javob.push(r.status() + ' ' + r.url().replace(B, '')); });
      await pg.route('**/api/yol.yoz', async r => { await wait(kech); const resp = await r.fetch(); try { srv = await resp.json(); } catch { } await r.fulfill({ response: resp }); });
      await pg.goto(B + '/a/k/yol/index.html'); await wait(2500);
      const bor = await pg.evaluate(() => typeof tekshir === 'function' && typeof hol === 'function' && !!KID && !!P);
      if (!bor) console.log('    sahifa: ' + (await pg.evaluate(() => document.body.innerText.slice(0, 200) + ' | KID=' + JSON.stringify(KID))) + ' | ' + xatolar.join('; ') + ' | ' + javob.join('; '));
      ok(bor, 'o‘quv yo‘li sahifasi ochildi, bola aniqlandi');
      const oldin = await pg.evaluate(() => { const kod = (MAIN[0] || {}).id; window.__kod = kod; OCH = { id: kod, i: 0, t: Date.now() - 5000, k: {}, q: 'dars' };
        localStorage.setItem('yx-dars-' + kod, JSON.stringify({ t: Date.now() })); localStorage.setItem('yx-mashq-' + kod, JSON.stringify({ t: Date.now(), n: 20 })); localStorage.setItem('yx-test-' + kod, JSON.stringify({ t: Date.now(), n: 10, ok: 1 }));
        const b0 = (P.sum && P.sum.ball) || 0; tekshir(); return { kod, b0, h: hol(kod), kut: !!KOR, mahalliy: !!(P.st[kod] && P.st[kod].test) }; });
      ok(oldin.mahalliy && oldin.kut, 'sahifa «dars, mashq, test tugadi» degan mahalliy xabarni oldi va server javobini kutyapti');
      ok(!oldin.h.d && !oldin.h.m && !oldin.h.t, 'server javobi kelguncha ekranda eski holat turibdi (mahalliy belgi ko‘rinmaydi)');
      await wait(600); const orada = await pg.evaluate(() => ({ h: hol(window.__kod), b: (P.sum && P.sum.ball) || 0, ok: document.querySelectorAll('#m .qd em.ok').length }));
      ok(!orada.h.t && orada.b === oldin.b0 && orada.ok === 0, 'kutish paytida ham ball va belgilar o‘zgarmagan (mahalliy hisob ekranga chiqmadi)');
      await wait(kech + 1500);
      // (01.12) serverda dalil yo'q: sahifa javobni bir necha marta qayta so'raydi (dalil kechikkan bo'lishi mumkin), keyin kutishni to'xtatadi
      const oraliq = await pg.evaluate(() => ({ h: hol(window.__kod), ok: document.querySelectorAll('#m .qd em.ok').length }));
      ok(!oraliq.h.d && !oraliq.h.m && !oraliq.h.t && oraliq.ok === 0, 'birinchi javobdan keyin ham belgi yo‘q: server dalilsiz belgini qabul qilmadi');
      kech = 0; for (let i = 0; i < 60 && await pg.evaluate(() => !!KOR); i++) await wait(500);
      const keyin = await pg.evaluate(() => ({ h: hol(window.__kod), st: P.st[window.__kod] || {}, b: (P.sum && P.sum.ball) || 0, kut: !!KOR }));
      const ss = (srv && srv.st && srv.st[oldin.kod]) || {};
      ok(!!srv && !ss.dars && !ss.mashq && !ss.test, 'sahifa «tugadi» degani bilan dars, mashq, test belgisi qo‘yilmaydi (serverda dalil yo‘q)');
      ok(!!srv && !keyin.kut && keyin.h.d === !!ss.dars && keyin.h.m === !!ss.mashq && keyin.h.t === !!ss.test && keyin.b === ((srv.sum && srv.sum.ball) || 0), `javobdan keyin ekrandagi holat aynan server yuborgani (dars ${+!!ss.dars}, mashq ${+!!ss.mashq}, test ${+!!ss.test}, ball ${keyin.b})`);
      // internet yo'q bo'lsa: ball chiqmaydi, sahifa buzilmaydi
      await wait(300); await pg.unroute('**/api/yol.yoz'); await pg.route('**/api/yol.yoz', r => r.abort());
      const off = await pg.evaluate(() => { const kod = (MAIN[1] || {}).id; window.__kod2 = kod; OCH = { id: kod, i: 1, t: Date.now() - 5000, k: {}, q: 'dars' }; localStorage.setItem('yx-dars-' + kod, JSON.stringify({ t: Date.now() })); const b0 = (P.sum && P.sum.ball) || 0; tekshir(); return { b0 }; });
      await wait(7000); const off2 = await pg.evaluate(() => ({ b: (P.sum && P.sum.ball) || 0, kut: !!KOR }));
      ok(off2.b === off.b0 && !off2.kut, 'internet uzilganda ball o‘zgarmaydi (keyin o‘zi yuboriladi), sahifa kutib qolmaydi');
      ok(xatolar.length === 0, 'o‘quv yo‘li sahifasida skript xatosi yo‘q' + (xatolar.length ? ': ' + xatolar[0] : ''));
      if (process.env.SURAT) await pg.screenshot({ path: path.join(process.env.SURAT, 'yol.png') });
      await cx.close(); }
    // ---------------- 2) va 3) CEO
    { const cx = await br.newContext({ viewport: { width: 1280, height: 900 } }); await cx.addCookies([{ name: 'yx', value: ceo.slice(3), url: B }]);
      const pg = await cx.newPage(); const xatolar = []; pg.on('pageerror', e => xatolar.push(e.message)); pg.on('dialog', d => d.dismiss().catch(() => { }));
      const sorov = []; pg.on('request', r => { const m = /\/api\/([\w.]+)$/.exec(r.url()); if (m) { let b = {}; try { b = JSON.parse(r.postData() || '{}'); } catch { } sorov.push([m[1], b]); } });
      await pg.goto(B + '/').catch(() => { }); await wait(3500);
      const bos = async t => { for (const f of pg.frames()) { const el = f.getByText(t, { exact: true }).first(); try { if (await el.isVisible()) { await el.click({ timeout: 2000 }); await wait(1800); return true; } } catch { } } return false; };
      const matn = async () => { let s = ''; for (const f of pg.frames()) { try { s += await f.evaluate(() => document.body ? document.body.innerText : ''); } catch { } } return s; };
      for (const t of ['Roziman, davom etish', 'Tushunarli']) await bos(t);
      const st = sorov.find(([a]) => a === 'state'); ok(!!st && st[1].bolak === 2, 'CEO sahifasi ma’lumotni bo‘laklab so‘raydi (state bolak:2)');
      ok(sorov.some(([a]) => a === 'bolak.st'), 'o‘quvchilar maktab-maktab olinadi (bolak.st)');
      ok(await bos('PIN kodlar'), '«PIN kodlar» sahifasi ochildi');
      const ps = sorov.filter(([a]) => a === 'pins'); ok(ps.length > 0 && ps.every(([, b]) => b.sah === 1 && b.lim > 0), `PIN ro‘yxati serverdan sahifalab olinadi (${ps.length} so‘rov, hammasi sah:1)`);
      const m1 = await matn(); ok(/Ustoz Bir|Direktor Bir|Sinov Bola|90 123|901 23|901234|901000/.test(m1), 'PIN sahifasida ro‘yxat ko‘rinadi');
      if (process.env.SURAT) await pg.screenshot({ path: path.join(process.env.SURAT, 'ceo-pin.png') });
      let zx = false; for (const f of pg.frames()) { try { if (await f.evaluate(() => { const b = [...document.querySelectorAll('#pm button')].find(x => /Zaxira nusxa/.test(x.textContent)); if (b) b.click(); return !!b; })) zx = true; } catch { } } await wait(2500); // «Zaxira nusxa» profil menyusi ichida
      ok(zx && /Har kuni o‘zi olinadi/.test(await matn()), '«Zaxira nusxa» sahifasi ochildi');
      let fr = null; for (const f of pg.frames()) { try { if (await f.locator('[data-m="tBkRs"]').count()) fr = f; } catch { } }
      ok(!!fr, 'zaxira nusxalar ro‘yxatida «tiklash» tugmasi bor');
      if (fr) { await fr.locator('[data-m="tBkRs"]').first().click(); await wait(800);
        ok(await fr.locator('#bkP').count() === 1 && await fr.locator('#bkC').count() === 1, 'tiklash oynasida parol (yoki PIN) maydoni va «TIKLASH» maydoni bor');
        if (process.env.SURAT) await pg.screenshot({ path: path.join(process.env.SURAT, 'ceo-tiklash.png') });
        await fr.locator('#bkC').fill('TIKLASH'); await fr.locator('#bkP').fill('000000'); await fr.locator('[data-m="tBkRsGo"]').first().click(); await wait(2500);
        const rs = sorov.filter(([a]) => a === 'backup.restore'); ok(rs.length === 1 && rs[0][1].sir === '000000', 'sahifa parolni serverga yuboradi');
        const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); const rad = d.prepare("SELECT count(*) n FROM audit WHERE action='zaxira.tiklash.rad'").get().n, bola = d.prepare('SELECT count(*) n FROM students').get().n; d.close();
        ok(rad === 1 && bola === 4 && !fs.existsSync(path.join(DIR, 'data', 'restore.db')) && P.exitCode === null, 'noto‘g‘ri parol bilan tiklanmadi: rad etilgani tarixga yozildi, baza joyida, sayt ishlab turibdi'); }
      ok(xatolar.length === 0, 'CEO sahifasida skript xatosi yo‘q' + (xatolar.length ? ': ' + xatolar[0] : ''));
      await cx.close(); }
    await br.close();
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + (e && e.stack || e)); }
  finally { if (P) P.kill(); await wait(300); fs.rmSync(DIR, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
