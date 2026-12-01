// 61 DARS BRAUZERDA (01.12.2026). Hamma dars sahifasini haqiqiy brauzerda ochadi (CEO nomidan): sahifa ochiladi, skript xatosi yo'q, tugmalari bor,
// javoblar daftari (jv.js) va misollar bazasi (mq.js) ulangan. Dars fayllari o'zgartirilmaydi.
//   node tekshiruv/darslar.js        (playwright kerak)
'use strict';
const { spawn, execFileSync } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'); const { chromium } = require('playwright');
const ROOT = process.argv[2] || path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-db-')), PORT = 6200 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT; const wait = ms => new Promise(r => setTimeout(r, ms));
let KOD = 1;
(async () => { let P, b; try {
  const PUB = path.join(DIR, 'public'); fs.mkdirSync(path.join(PUB, 'darslar'), { recursive: true }); fs.mkdirSync(path.join(PUB, 'a'), { recursive: true });
  for (const f of fs.readdirSync(ROOT).filter(f => /^darslar.*\.tar\.gz$/.test(f))) execFileSync('tar', ['xzf', path.join(ROOT, f), '-C', path.join(PUB, 'darslar')]);
  execFileSync('tar', ['xzf', path.join(ROOT, 'rasmlar.tar.gz'), '-C', path.join(PUB, 'a'), '--wildcards', 'k/tk/*-qoliplar.html']);
  fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js')); fs.copyFileSync(path.join(ROOT, 'index.html'), path.join(PUB, 'index.html'));
  P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: path.join(DIR, 'b'), PORT: String(PORT), NO_BOT: '1', YX_TEST: '' } });
  let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d); for (let i = 0; i < 80 && !/http:\/\/127/.test(log); i++) await wait(250);
  const r = await fetch(B + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: '909999999', pin: fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim() }) });
  const ck = r.headers.get('set-cookie').split(';')[0];
  const L = fs.readdirSync(path.join(PUB, 'darslar')).filter(f => /^[0-9][0-9A-Za-z]{1,11}\.html$/.test(f)).map(f => f.slice(0, -5)).sort();
  b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 800 } }); await ctx.addCookies([{ name: 'yx', value: ck.slice(3), url: B }]);
  let yomon = 0, mq = 0, jv = 0; const X = [];
  for (const d of L) { const pg = await ctx.newPage(); const er = []; pg.on('pageerror', e => er.push(e.message));
    let st = 0; try { st = (await pg.goto(B + '/darslar/' + d + '.html', { waitUntil: 'load', timeout: 30000 })).status(); await wait(700); } catch (e) { er.push('ochilmadi: ' + e.message.slice(0, 80)); }
    const h = st === 200 ? await pg.content() : ''; if (h.includes('jv.js?v=')) jv++; if (h.includes('mq.js?v=')) mq++;
    const tug = st === 200 ? await pg.evaluate(() => document.querySelectorAll('button').length) : 0;
    if (st !== 200 || er.length || !tug) { yomon++; X.push(d + ': ' + st + ' ' + er.slice(0, 2).join(' | ') + (tug ? '' : ' tugma yo‘q')); } await pg.close(); }
  console.log('darslar:', L.length, '| xatosiz ochildi:', L.length - yomon, '| javoblar daftari ulangan:', jv, '| misollar bazasi ulangan:', mq); X.forEach(x => console.log('  XATO', x));
  const ok = L.length === 61 && !yomon && jv === 61 && mq === 61; KOD = ok ? 0 : 1; console.log(ok ? 'NATIJA: hammasi to‘g‘ri' : 'NATIJA: xato bor (61 dars, hammasi xatosiz va ulangan bo‘lishi kerak)');
} catch (e) { console.log('XATO', e.stack); } finally { try { await b.close(); } catch { } if (P) P.kill(); fs.rmSync(DIR, { recursive: true, force: true }); setTimeout(() => process.exit(KOD), 300); } })();
