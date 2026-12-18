#!/usr/bin/env node
// BOLA KABINETI: «SIZGA MOS MASHQ» — BRAUZER SINOVI (01.12.2026, audit 2-bosqich). Telefon ekranida (360×640 va 320×568), haqiqiy sahifa va server bilan:
//  1) zaif ko'nikmasi bor bolaga kabinetda «Sizga mos mashq» chiqadi; 2) har yangi misolda savolning TEPASI sarlavha ostida qolmaydi; rasm ko'rinadi;
//  3) xato javobga izoh, ikkinchi xatodan keyin «Ustoz yechimi» — ikkalasi ham sarlavha ostida qolmaydi; 4) natija UCH qismda: o'zi topgani,
//  izohdan keyin topgani, Ustoz yordami bilan; umumiy bilim holati alohida va server hisobi (reja.natija, pasport) bilan bir xil; 5) sahifada xato yo'q.
//   node tekshiruv/reja-brauzer.js
'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-rjb-')), PORT = 6500 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (sh, n) => { if (sh) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const mk = () => { let ck = ''; const f = async (a, b) => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) });
  const sc = r.headers.get('set-cookie'); if (sc && /^yx=/.test(sc)) ck = sc.split(';')[0]; let j = null; try { j = await r.json(); } catch { } return { s: r.status, j: j || {} }; }; f.ck = () => ck; return f; };
const kalit = () => Buffer.from(fs.readFileSync(path.join(DIR, 'data', 'mq-kalit'), 'utf8').trim(), 'hex');
const och = t => { const b = Buffer.from(t, 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', kalit(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')); };
(async () => {
  let P, br;
  try {
    let chromium = null; try { chromium = require('playwright').chromium; } catch { }
    if (!chromium) { console.log('  (playwright yo‘q — brauzer sinovi o‘tkazib yuborildi)'); if (process.env.CI) { xato++; console.log('  XATO: CI da brauzer bo‘lishi shart'); } return; }
    const PUB = path.join(DIR, 'public'); fs.mkdirSync(path.join(PUB, 'a', 'k', 'tk'), { recursive: true }); fs.mkdirSync(path.join(PUB, 'darslar'));
    fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js')); fs.writeFileSync(path.join(PUB, 'index.html'), '<!doctype html><title>YOSH XORAZMIYLAR</title>');
    fs.cpSync(path.join(ROOT, 'kontent', 'a', 'k', 'yol'), path.join(PUB, 'a', 'k', 'yol'), { recursive: true });
    for (const f of fs.readdirSync(path.join(ROOT, 'kontent', 'a', 'k', 'tk'))) if (/^2.*-qoliplar\.html$/.test(f)) fs.copyFileSync(path.join(ROOT, 'kontent', 'a', 'k', 'tk', f), path.join(PUB, 'a', 'k', 'tk', f));
    for (const f of ['tayyor.json', '2A1.html']) fs.copyFileSync(path.join(ROOT, 'kontent', 'darslar', f), path.join(PUB, 'darslar', f));
    P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: path.join(DIR, 'backups'), PORT: String(PORT), NO_BOT: '1', YX_TEST: '', YX_MQ_KUN: '9000' } });
    let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d);
    for (let i = 0; i < 80 && !/http:\/\/127/.test(log); i++) await wait(250); if (!/http:\/\/127/.test(log)) { console.log(log); throw new Error('server ishga tushmadi'); }
    const ceo = mk(); await ceo('login', { phone: '909999999', pin: fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim() });
    for (const k of fs.readdirSync(path.join(ROOT, 'kontent', 'darslar')).map(f => (f.match(/^([0-9][0-9A-Za-z]{1,11})\.html$/) || [])[1]).filter(Boolean)) await ceo('dm.set', { id: k, och: 1 }); // (18.12.2026) ota-ona uchun darslar ochiq: mashq, test va daftar API sahifa bilan bir xil qoidada
    const sA = (await ceo('school.save', { num: 101, name: 'Alfa maktab', director_name: 'Aliyev Direktor', director_phone: '901000001' })).j.id;
    const cA = (await ceo('class.save', { school_id: sA, name: '2-A', teacher_name: 'Aliyeva Ustoz', teacher_phone: '901000002' })).j.id;
    const kA = (await ceo('student.save', { class_id: cA, name: 'Aliyev Bola', phone: '901000003' })).j.id;
    const ota = mk(); if ((await ota('login', { phone: '901000003', pin: (await ceo('pin.issue', { kind: 'ota', ref: '901000003' })).j.pin })).s !== 200) throw new Error('ota-ona kira olmadi');
    await ceo('dm.set', { id: '2A1', och: 1 });
    for (let k = 0; k < 2; k++) { const seans = crypto.randomBytes(6).toString('hex'), bor = []; // ikki test — hammasi xato: 2A1 ko'nikmalari «qiynalmoqda»
      for (let n = 0; n < 10; n++) { const r = await ota('mq.savol', { dars: '2A1', rejim: 't', seans, n, bor, student_id: kA }), t = och(r.j.tok); bor.push(r.j.k); await ota('mq.javob', { tok: r.j.tok, i: t.o.findIndex((_, x) => x !== t.c) }); } }
    const R0 = (await ota('reja.get', { student_id: kA })).j.qadamlar.filter(x => x.mashq && (x.tur === 'oldingi' || x.tur === 'takrorlash'));
    ok(R0.length > 0, 'tayyorgarlik: bolada zaif ko‘nikma bor (' + (R0[0] ? R0[0].nom : '') + ')');
    br = await chromium.launch();
    for (const [w, h, toliq] of [[360, 640, true], [320, 568, false]]) {
      console.log((toliq ? '1' : '2') + '. Telefon ekrani ' + w + '×' + h);
      const cx = await br.newContext({ viewport: { width: w, height: h } }); await cx.addCookies([{ name: 'yx', value: ota.ck().split('=')[1], domain: '127.0.0.1', path: '/' }]);
      const pg = await cx.newPage(), pe = []; pg.on('pageerror', e => pe.push(e.message)); let tok = null, seans = '';
      pg.on('request', q => { if (q.url().endsWith('/api/mq.savol')) { try { seans = JSON.parse(q.postData()).seans; } catch { } } });
      pg.on('response', async r => { if (r.url().endsWith('/api/mq.savol') && r.ok()) { try { tok = och((await r.json()).tok); } catch { } } });
      await pg.goto(B + '/a/k/yol/index.html'); await pg.waitForSelector('.rj', { timeout: 20000 });
      const karta = await pg.locator('.rj').innerText(), q0 = (await ota('reja.get', { student_id: kA })).j.qadamlar.find(x => x.mashq && (x.tur === 'oldingi' || x.tur === 'takrorlash'));
      ok(/Sizga mos mashq/.test(karta) && karta.includes(q0.nom) && karta.includes('Oxirgi ' + q0.dalil.jami + ' ta misoldan ' + q0.dalil.togri + ' tasi to‘g‘ri'), 'kabinetda «Sizga mos mashq»: zaif ko‘nikma nomi va dalili serverdagi reja bilan bir xil');
      ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'sahifa yon tomonga surilmaydi');
      await pg.locator('.rj button:has-text("Mashq qilish")').first().click();
      const olch = sel => pg.evaluate(s => { const o = document.querySelector('.rjo'), t = o.querySelector('.rt').getBoundingClientRect(), e = o.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { tepa: r.top - t.bottom, past: r.top - innerHeight, eni: o.scrollWidth - o.clientWidth }; }, sel);
      let tepaXato = 0, rasmXato = 0, izohXato = 0, ustozXato = 0, eniXato = 0; const kutil = { mustaqil: 0, izohdan_keyin: 0, ustoz_bilan: 0 };
      const N = toliq ? 5 : 1;
      for (let n = 0; n < N; n++) {
        tok = null; await pg.waitForSelector('#rjo button', { timeout: 20000 }); for (let i = 0; i < 40 && !tok; i++) await wait(100); await wait(250);
        const t = tok, btn = pg.locator('#rjo button'), m = await olch('.rq'); if (!m || m.tepa < 0) tepaXato++; if (m && m.eni > 1) eniXato++;
        const rasm = await pg.evaluate(() => { const e = document.getElementById('rjv'); return { yashirin: e.hidden, bor: !!(e.shadowRoot && e.shadowRoot.querySelector('.vis') && e.shadowRoot.querySelector('.vis').children.length), baland: e.getBoundingClientRect().height }; });
        if (!rasm.yashirin && !(rasm.bor && rasm.baland > 20)) rasmXato++;
        const w = t.o.map((_, x) => x).filter(x => x !== t.c);
        if (n === 0) { await btn.nth(w[0]).click(); await pg.waitForSelector('.rf.x'); await wait(200); let f = await olch('.rf'); if (!f || f.tepa < 0 || f.past > -20) izohXato++;
          if (!(await pg.locator('.rf').innerText()).includes('Yana bir marta urinib ko‘ring')) izohXato++;
          await btn.nth(w[1]).click(); await pg.waitForSelector('#rjyb'); await pg.locator('#rjyb').click(); await pg.waitForSelector('.ry .rs'); await wait(300);
          f = await olch('.ry h3'); if (!f || f.tepa < 0 || !(await pg.locator('.ry .rs').count())) ustozXato++; kutil.ustoz_bilan++; }
        else if (n === 1) { await btn.nth(w[0]).click(); await pg.waitForSelector('.rf.x'); await wait(150); await btn.nth(t.c).click(); await pg.waitForSelector('.rf.ok'); kutil.izohdan_keyin++; }
        else { await btn.nth(t.c).click(); await pg.waitForSelector('.rf.ok'); kutil.mustaqil++; }
        await wait(150); if (toliq) await pg.locator('.rn button:not(.g)').click();
      }
      ok(tepaXato === 0, N + ' ta misolning har birida savolning tepasi sarlavha ostida qolmadi');
      ok(rasmXato === 0 && eniXato === 0, 'misol rasmi ko‘rinadi, mashq oynasi yon tomonga surilmaydi');
      if (toliq) {
        ok(izohXato === 0, 'xato javobdan keyin izoh ekranda ko‘rinadi (sarlavha ostida ham, ekrandan pastda ham emas)');
        ok(ustozXato === 0, 'ikkinchi xatodan keyin «Ustoz yechimi» ochiladi va uning boshi sarlavha ostida qolmaydi');
        await pg.waitForSelector('.rx .rb3', { timeout: 20000 }); await wait(300);
        const son = await pg.evaluate(() => [...document.querySelectorAll('.rjo .rx .rd b')].map(b => +b.textContent)), matn = await pg.locator('.rx').innerText();
        const rn = (await ota('reja.natija', { student_id: kA, seans, konikma: q0.konikma })).j, m = await olch('.rx h3');
        ok(son.join() === [kutil.mustaqil, kutil.izohdan_keyin, kutil.ustoz_bilan].join() && son.join() === [rn.mashq.mustaqil, rn.mashq.izohdan_keyin, rn.mashq.ustoz_bilan].join() && rn.mashq.misollar === 5,
          'natijada bugungi mashq uchga ajratilgan: o‘zi topgani ' + son[0] + ', izohdan keyin ' + son[1] + ', Ustoz yordami bilan ' + son[2] + ' — server hisobi bilan bir xil');
        ok(/Umumiy bilim holati/.test(matn) && matn.includes('Oxirgi ' + rn.bilim.jami + ' ta misoldan ' + rn.bilim.togri + ' tasi to‘g‘ri') && matn.includes('Oldin: ' + q0.dalil.jami + ' tadan ' + q0.dalil.togri) && /faqat o‘zingiz birinchi urinishda/.test(matn),
          'umumiy bilim holati alohida ko‘rsatilgan (server pasporti bilan bir xil), unga yordam bilan topilgan javob kirmasligi yozilgan');
        ok(q0.dalil.togri === 0 && rn.bilim.togri === kutil.mustaqil, 'umumiy holatga faqat birinchi urinishda to‘g‘ri topilgan ' + kutil.mustaqil + ' ta javob qo‘shilgan');
        ok(m && m.tepa >= 0, 'natija oynasining boshi sarlavha ostida qolmaydi');
        await pg.locator('.rn button.g').click(); await wait(1200); ok(!(await pg.locator('.rjo').count()), 'yopilgach bola kabinet ro‘yxatiga qaytadi');
      }
      ok(!pe.length, 'sahifada xato yo‘q' + (pe.length ? ': ' + pe.slice(0, 3).join(' | ') : '')); await cx.close();
    }
  } catch (e) { xato++; console.log('  XATO: ' + (e.stack || e)); }
  finally { try { if (br) await br.close(); } catch { } try { if (P) P.kill(); } catch { } try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { }
    console.log(xato ? '\nNATIJA: ' + xato + ' ta xato' : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0); }
})();
