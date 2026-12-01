#!/usr/bin/env node
// MUSTAQIL MODULLAR SINOVI (01.12.2026). src/server/NN-nom.js fayllari haqiqiy modul ekanini tekshiradi:
//   1) har modul faqat o'zi e'lon qilgan yoki faylning boshida aniq so'rab olgan nomlarni ishlatadi (yashirin umumiy doira yo'q);
//   2) so'ralgan har nom o'sha modulning module.exports ida bor; yuklanish paytida faqat oldingi modullar so'raladi;
//   3) yig'ilgan server.js da modullar bir-birining ichki nomlarini ko'rmaydi (eng yuqori doirada bitta nom: __yx);
//   4) modullar yig'ilmasdan, alohida fayllar holida ham ishga tushadi va yig'ilgan server bilan bir xil javob beradi.
// Kerak: acorn va eslint-scope (faqat shu sinov uchun; serverga kerak emas):  npm install --no-save acorn@8 eslint-scope@7
//   node tekshiruv/modullar.js
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { spawn } = require('node:child_process');
let acorn, es;
try { acorn = require('acorn'); es = require('eslint-scope'); } catch { console.log('acorn yoki eslint-scope topilmadi: npm install --no-save acorn@8 eslint-scope@7'); process.exit(1); }
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src', 'server');
let xato = 0; const ok = (shart, nima) => { if (shart) console.log('  ✓ ' + nima); else { xato++; console.log('  XATO: ' + nima); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const fayllar = fs.readdirSync(SRC).filter(f => /^\d\d-[a-z0-9-]+\.js$/.test(f)).sort(), nom = f => f.replace(/\.js$/, '');
const RUXSAT = new Set(['require', 'module', 'exports', '__dirname', '__filename']);
const tahlil = (src, tur) => { const ast = acorn.parse(src, { ecmaVersion: 2023, sourceType: 'script', ranges: true }); return { ast, g: es.analyze(ast, { ecmaVersion: 2023, sourceType: 'script', nodejsScope: tur === 'modul' }).globalScope }; };

(async () => {
  console.log('1. Har modul faqat o‘zi e’lon qilgan yoki aniq so‘rab olgan nomlarni ishlatadi');
  const M = {}; let yashirin = [], importlar = 0, kech = 0;
  for (const f of fayllar) {
    const src = fs.readFileSync(path.join(SRC, f), 'utf8'), { ast, g } = tahlil(src, 'modul');
    const begona = [...new Set(g.through.map(r => r.identifier.name))].filter(n => !RUXSAT.has(n) && (!(n in globalThis) || n === 'crypto')); // crypto: Node da shu nomli boshqa (brauzer) obyekt ham bor — modul node:crypto ni aniq so'rab olishi shart
    if (begona.length) yashirin.push(f + ': ' + begona.join(', '));
    // eksportlar: oxirgi ifoda `module.exports = { a, b }`
    const ex = new Set(); const oxir = ast.body[ast.body.length - 1];
    if (oxir && oxir.type === 'ExpressionStatement' && oxir.expression.type === 'AssignmentExpression' && src.slice(oxir.expression.left.range[0], oxir.expression.left.range[1]) === 'module.exports' && oxir.expression.right.type === 'ObjectExpression')
      for (const p of oxir.expression.right.properties) ex.add(p.key.name);
    // importlar: yuqori doiradagi `const {a,b} = require('./X')` (yuklanishda) va `require('./X').nom` (chaqirilganda)
    const yuk = [], chaq = [];
    for (const m of src.matchAll(/^const \{ ([^}]+) \} = require\('\.\/([^']+)'\);$/gm)) yuk.push([m[2], m[1].split(',').map(s => s.trim())]);
    for (const m of src.matchAll(/require\('\.\/([^']+)'\)\.([A-Za-z_$][\w$]*)/g)) chaq.push([m[1], m[2]]);
    const hamma = [...src.matchAll(/require\('\.\/([^']+)'\)/g)].length;
    M[nom(f)] = { ex, yuk, chaq, hamma, strict: /^(\/\/[^\n]*\n)*'use strict';/.test(src) };
    importlar += yuk.reduce((n, x) => n + x[1].length, 0); kech += chaq.length;
  }
  ok(!yashirin.length, fayllar.length + ' modulda e’lon qilinmagan (yashirin umumiy) nom yo‘q' + (yashirin.length ? ' — ' + yashirin.join(' | ') : ''));
  ok(Object.values(M).every(m => m.strict), 'har modul qat’iy rejimda (use strict)');

  console.log('2. So‘ralgan har nom o‘sha modul bergan nomlar ichida; yuklanishda faqat oldingi modul so‘raladi');
  const yoq = [], oldinga = [], sanoq = [];
  for (const [k, m] of Object.entries(M)) {
    for (const [s, ns] of m.yuk) { if (!M[s]) { yoq.push(k + ' → ' + s); continue; } if (s >= k) oldinga.push(k + ' → ' + s); for (const n of ns) if (!M[s].ex.has(n)) yoq.push(k + ' → ' + s + '.' + n); }
    for (const [s, n] of m.chaq) if (!M[s] || !M[s].ex.has(n)) yoq.push(k + ' → ' + s + '.' + n);
    if (m.hamma !== m.yuk.length + m.chaq.length) sanoq.push(k);
  }
  ok(!yoq.length, 'so‘ralgan ' + importlar + ' + ' + kech + ' ta nomning hammasi module.exports da bor' + (yoq.length ? ' — yo‘q: ' + yoq.slice(0, 8).join(', ') : ''));
  ok(!oldinga.length, 'yuklanish paytida faqat oldingi modullar so‘raladi (doiraviy bog‘lanish yo‘q)' + (oldinga.length ? ' — ' + oldinga.join(', ') : ''));
  ok(!sanoq.length, 'modul so‘rovi faqat ikki ko‘rinishda yoziladi (boshida ro‘yxat bilan yoki chaqiriq paytida nom bilan)' + (sanoq.length ? ' — ' + sanoq.join(', ') : ''));
  const kerak = {}; for (const m of Object.values(M)) { for (const [s, ns] of m.yuk) for (const n of ns) (kerak[s] = kerak[s] || new Set()).add(n); for (const [s, n] of m.chaq) (kerak[s] = kerak[s] || new Set()).add(n); }
  const ortiqcha = []; for (const [k, m] of Object.entries(M)) for (const n of m.ex) if (!(kerak[k] && kerak[k].has(n))) ortiqcha.push(k + '.' + n);
  ok(!ortiqcha.length, 'hech bir modul hech kim ishlatmaydigan nomni tashqariga bermaydi' + (ortiqcha.length ? ' — ' + ortiqcha.slice(0, 8).join(', ') : ''));

  console.log('3. Yig‘ilgan server.js da modullar bir-biridan ajratilgan');
  const srv = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8'), { g } = tahlil(srv, 'skript');
  const tepa = g.variables.filter(v => v.defs.length).map(v => v.name);
  ok(tepa.length === 1 && tepa[0] === '__yx', 'eng yuqori doirada bitta nom (__yx): modullarning ichki nomlari tashqariga chiqmaydi' + (tepa.length === 1 ? '' : ' — ' + tepa.slice(0, 8).join(', ')));
  ok(fayllar.every(f => srv.includes('__yx.f[' + JSON.stringify(nom(f)) + '] = function (module, exports, require, __dirname, __filename) {\n' + fs.readFileSync(path.join(SRC, f), 'utf8') + '};\n')), 'har modul server.js ichida o‘zgarishsiz, o‘z funksiyasi ichida');

  console.log('4. Modullar alohida fayllar holida ham ishlaydi');
  const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-modul-')); const P = [];
  try {
    const ishga = async (tur, port) => { const d = path.join(DIR, tur); fs.mkdirSync(path.join(d, 'public'), { recursive: true }); fs.writeFileSync(path.join(d, 'public', 'index.html'), '<!doctype html><title>YOSH XORAZMIYLAR</title>');
      let fayl = path.join(SRC, 'index.js'); if (tur === 'yigilgan') { fayl = path.join(d, 'server.js'); fs.copyFileSync(path.join(ROOT, 'server.js'), fayl); }
      const p = spawn(process.execPath, ['--no-warnings', fayl], { env: { ...process.env, YX_ILDIZ: d, DATA_DIR: path.join(d, 'data'), BACKUP_DIR: path.join(d, 'backups'), PORT: String(port), NO_BOT: '1', YX_TEST: '' } }); P.push(p);
      let log = ''; p.stdout.on('data', x => log += x); p.stderr.on('data', x => log += x);
      for (let i = 0; i < 80 && !/http:\/\/127/.test(log); i++) await wait(250); if (!/http:\/\/127/.test(log)) { console.log(log.slice(-1500)); throw new Error(tur + ' server ishga tushmadi'); }
      let ck = ''; const f = async (a, b) => { const r = await fetch('http://127.0.0.1:' + port + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) }); const sc = r.headers.get('set-cookie'); if (sc && /^yx=/.test(sc)) ck = sc.split(';')[0]; let j = null; try { j = await r.json(); } catch { } return { s: r.status, j: j || {} }; };
      const kir = await f('login', { phone: '909999999', pin: fs.readFileSync(path.join(d, 'data', 'ceo-pin.txt'), 'utf8').trim() });
      const sid = (await f('school.save', { num: 7, name: 'Modul maktab', director_name: 'Aliyev Direktor', director_phone: '901000001' })).j.id;
      const st = await f('state', {}), bz = await f('baza.tekshir', {}), yq = await f('yoq.amal', {});
      return { kir: kir.s, sid, kalit: Object.keys(st.j).sort().join(','), maktab: (st.j.schools || []).length, jadval: bz.j.jadvallar || (bz.j.jadval && bz.j.jadval.length) || JSON.stringify(Object.keys(bz.j).sort()), yoq: yq.s }; };
    const port = 7200 + Math.floor(Math.random() * 80); // 6665–6669 oralig‘i fetch uchun taqiqlangan portlar — u yerdan uzoqda
    const a = await ishga('alohida', port), b = await ishga('yigilgan', port + 1);
    ok(a.kir === 200 && a.sid > 0 && a.maktab === 1, 'alohida fayllardan yuklangan server ishga tushadi: kirish, yozish va o‘qish ishlaydi');
    ok(JSON.stringify(a) === JSON.stringify(b), 'alohida va yig‘ilgan server bir xil javob beradi');
    ok(fs.readFileSync(path.join(SRC, 'index.js'), 'utf8').includes(JSON.stringify(fayllar.map(nom))), 'yuklanish tartibi (src/server/index.js) fayllar ro‘yxatiga mos');
  } finally { for (const p of P) try { p.kill(); } catch { } await wait(300); try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } }

  console.log(xato ? '\nNATIJA: ' + xato + ' ta xato' : '\nNATIJA: hammasi to‘g‘ri');
  process.exit(xato ? 1 : 0);
})().catch(e => { console.error('\nTEST BUZILDI: ' + (e && e.stack || e)); process.exit(1); });
