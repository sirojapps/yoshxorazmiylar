// BEGONA SAYTDAN SO'ROV SINOVI (30.11.2026, AUDIT 2.5): o'zgartiradigan so'rov faqat saytning o'z sahifasidan qabul qilinadi.
//   node tekshiruv/origin.js
'use strict';
const { spawn } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), http = require('node:http');
const ROOT = path.join(__dirname, '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-or-')), PORT = 6400 + Math.floor(Math.random() * 90);
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const so = (p, h, m = 'POST') => new Promise(res => { const q = http.request({ host: '127.0.0.1', port: PORT, path: p, method: m, headers: { 'Content-Type': 'application/json', ...h } }, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => res(r.statusCode)); }); q.on('error', () => res(0)); q.end(m === 'POST' ? '{"phone":"901234567","pin":"000000"}' : undefined); });
(async () => {
  fs.mkdirSync(path.join(D, 'public'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(D, 'server.js')); fs.writeFileSync(path.join(D, 'public', 'index.html'), '<title>x</title>');
  const P = spawn(process.execPath, ['--no-warnings', path.join(D, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(D, 'data'), PORT: String(PORT), NO_BOT: '1' } });
  let l = ''; P.stdout.on('data', d => l += d); P.stderr.on('data', d => l += d); for (let i = 0; i < 80 && !/http:\/\/127/.test(l); i++) await wait(250);
  try {
    const H = `127.0.0.1:${PORT}`;
    ok(await so('/api/login', { Origin: 'https://yomon-sayt.uz' }) === 403, 'boshqa saytdan kirish so‘rovi — 403');
    ok(await so('/api/student.add', { Origin: 'https://yomon-sayt.uz' }) === 403, 'boshqa saytdan amal — 403');
    ok(await so('/api/login', { Origin: 'https://test.yoshxorazmiylar.uz', Host: 'yoshxorazmiylar.uz' }) === 403, 'sinov saytidan asosiy saytga — 403');
    ok(await so('/api/login', { Origin: 'null' }) === 403, 'Origin: null (yashirin oyna) — 403');
    ok(await so('/api/login', { 'Sec-Fetch-Site': 'cross-site' }) === 403, 'Origin yo‘q, Sec-Fetch-Site: cross-site — 403');
    ok(await so('/api/login', { Origin: 'http://' + H }) !== 403, 'o‘z sahifasidan — qabul qilinadi');
    ok(await so('/api/login', { 'Sec-Fetch-Site': 'same-origin' }) !== 403, 'Sec-Fetch-Site: same-origin — qabul qilinadi');
    ok(await so('/api/login', {}) !== 403, 'sarlavhasiz (dastur, bot) — avvalgidek');
    ok(await so('/api/ver', { Origin: 'https://yomon-sayt.uz' }, 'GET') === 200, 'GET (faqat o‘qish) — tegilmadi');
  } catch (e) { xato++; console.log('  XATO: ' + e.message); }
  finally { P.kill(); await wait(300); fs.rmSync(D, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
