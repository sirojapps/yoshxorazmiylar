// ZARARLI MATN SINOVI (30.11.2026, AUDIT 2.7). Maktab, sinf, ustoz, o'quvchi ismi va xabar matniga HTML/skript yozib ko'radi,
// keyin CEO, direktor, sinf rahbari va ota-ona sahifalarini (bosh sahifa va yangi kabinetlar) brauzerda ochadi:
// matn oddiy yozuv bo'lib chiqishi, sahifada begona element (img/svg/iframe) yoki onerror/onload paydo bo'lmasligi kerak.
//   node tekshiruv/xss.js        (playwright kerak)
'use strict';
const { spawn, execFileSync } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-xss-')), PORT = 7500 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const Z = n => `Zarar${n}"><img src=x data-xss onerror="window.__xss=1"><svg data-xss onload="window.__xss=1"></svg>'<iframe data-xss src="javascript:parent.__xss=1"></iframe>`;
const post = async (a, b, ck = '') => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b) }); let j = {}; try { j = await r.json(); } catch { }
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; return { s: r.status, j, yx: (sc.find(x => /^yx=/.test(x)) || '').split(';')[0] }; };
let P = null;
(async () => {
  let chromium = null; try { chromium = require('playwright').chromium; } catch { }
  if (!chromium) { console.log('playwright yo‘q — sinov o‘tkazib yuborildi'); process.exit(process.env.CI ? 1 : 0); }
  try {
    fs.mkdirSync(path.join(DIR, 'public', 'a'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js')); fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(DIR, 'public', 'index.html'));
    execFileSync('tar', ['-xzf', path.join(ROOT, 'rasmlar.tar.gz'), '-C', path.join(DIR, 'public', 'a'), 'k']);
    P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), PORT: String(PORT), NO_BOT: '1' } });
    let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d); for (let i = 0; i < 80 && !/http:\/\/127/.test(log); i++) await wait(250);
    const PIN = fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim();
    const ceo = (await post('login', { phone: '909999999', pin: PIN })).yx;
    const sA = (await post('school.save', { num: 101, name: Z('Maktab'), director_name: Z('Direktor'), director_phone: '901000001' }, ceo)).j.id;
    const cA = (await post('class.save', { school_id: sA, name: '2-A', teacher_name: Z('Ustoz'), teacher_phone: '901000002' }, ceo)).j.id;
    for (let i = 1; i <= 3; i++) await post('student.save', { class_id: cA, name: Z('Bola' + i), phone: '90123456' + i }, ceo);
    const pin = async (kind, ref) => (await post('pin.issue', { kind, ref }, ceo)).j.pin;
    const kir = async (phone, p) => (await post('login', { phone, pin: p })).yx;
    const dir = await kir('901000001', await pin('direktor', sA)), rah = await kir('901000002', await pin('rahbar', cA)), ota = await kir('901234561', await pin('ota', '901234561'));
    const th = await post('thread.new', { kind: 'jamoa', topic: 'savol', text: Z('Xabar') }, rah); ok(th.s === 200, 'zararli matnli xabar yuborildi');
    ok(!!(ceo && dir && rah && ota), 'hamma rollar kirdi');
    const br = await chromium.launch();
    // kabinetlar bosh sahifa ichida ochiladi; har rolda asosiy bo'limlar bosib ko'riladi (ismlar va xabarlar chiqadigan joylar)
    const KIR = ['Roziman, davom etish', 'Men ota-onaman', 'Tushunarli'];
    const SAHIFA = [['CEO', ceo, ['Maktablar va sinflar', 'Xabarlar', 'PIN kodlar', 'Ro‘yxatdan o‘tganlar']], ['direktor', dir, ['Sinflar', 'O‘quvchilar', 'Ustozlar', 'Xabarlar']],
      ['sinf rahbari', rah, ['O‘quvchilar', 'Sinfim', 'Xabarlar']], ['ota-ona', ota, ['Farzandim', 'Natijalar', 'Ustoz']]];
    for (const [nom, ck, bolim] of SAHIFA) {
      const cx = await br.newContext({ viewport: { width: 1280, height: 900 } }); await cx.addCookies([{ name: 'yx', value: ck.slice(3), url: B }]);
      const pg = await cx.newPage(); let dialog = 0; pg.on('dialog', d => { dialog++; d.dismiss().catch(() => { }); });
      await pg.goto(B + '/').catch(() => { }); await wait(3000);
      const bos = async t => { for (const f of pg.frames()) { const el = f.getByText(t, { exact: true }).first(); try { if (await el.isVisible()) { await el.click({ timeout: 2000 }); await wait(1500); return true; } } catch { } } return false; };
      for (const t of KIR) await bos(t);
      let jami = 0;
      const tek = async joy => {
        let begona = 0, korindi = 0, xss = 0;
        for (const f of pg.frames()) { try { const r = await f.evaluate(() => ({ b: document.querySelectorAll('[data-xss],[onerror*="__xss"],[onload*="__xss"]').length, k: (document.body ? document.body.innerText : '').includes('Zarar'), x: window.__xss ? 1 : 0 })); begona += r.b; korindi += r.k ? 1 : 0; xss += r.x; } catch { } }
        jami += korindi; if (process.env.SURAT) await pg.screenshot({ path: path.join(process.env.SURAT, (nom + '-' + joy).replace(/\W+/g, '_') + '.png') });
        ok(!begona && !xss && !dialog, `${nom} — ${joy}: zararli matn element bo‘lib qolmadi` + (begona || xss ? ` (begona element ${begona}, skript ${xss})` : '') + (korindi ? ', oddiy yozuv bo‘lib ko‘rindi' : ''));
      };
      await tek('bosh sahifa');
      for (const t of bolim) if (await bos(t)) await tek(t);
      ok(jami > 0, `${nom}: zararli matn sahifada kamida bir joyda ko‘rindi (sinov haqiqatan tekshirdi)`);
      await cx.close();
    }
    await br.close();
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + e.message); }
  finally { if (P) P.kill(); await wait(300); fs.rmSync(DIR, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
