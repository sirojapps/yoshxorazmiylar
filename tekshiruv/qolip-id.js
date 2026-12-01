#!/usr/bin/env node
// QOLIPNING O'ZGARMAS ID SI, VERSIYASI VA BARQAROR XATO KALITI — SINOV (01.12.2026, mustaqil audit).
//  1) reyestr qoliplar bilan mos: 61 dars, 2 440 qolip, har biriga ID va versiya bor (asbob/qolip-reyestr.js --tekshir);
//  2) Q-2A1-07 (auditda topilgan): birlik raqami = o'nlik + 1 bo'lganda ikkinchi O'RINGA boshqa ma'nodagi xato javob tushadi — tartib raqami
//     aldaydi, barqaror kalit esa har doim o'sha ma'noni ko'rsatadi (c0 = birliklar raqami, c1 = bitta ortiq, c2 = bitta kam);
//     ikki ma'noga teng kelgan javob «c0=c1», to'ldiruvchi son «z» deb belgilanadi;
//  3) Q-2A1-13: kalitlar har doim joyida (c0 = o'nlik qo'shilmagan, c1 = ortiqcha o'nlik, c2 = natija − 9);
//  4) javoblar ko'rinishi o'zgartirilgan qolipda ham (minut → «9:35») kalit topiladi;
//  5) qoliplar fayli ichida joyi almashsa — ID qolip bilan birga ko'chadi (o'ringa emas, matnga bog'langan);
//  6) qolip matni o'zgarsa va reyestr yangilanmagan bo'lsa — ID BERILMAYDI (taxmin qilinmaydi), qolganlariga ta'sir qilmaydi.
//   node tekshiruv/qolip-id.js
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..'), TK = path.join(ROOT, 'kontent', 'a', 'k', 'tk');
let xato = 0; const ok = (sh, n) => { if (sh) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-qid-')), TKS = path.join(D, 'public', 'a', 'k', 'tk'); fs.mkdirSync(TKS, { recursive: true });
for (const f of fs.readdirSync(TK)) if (/-qoliplar\.html$/.test(f)) fs.copyFileSync(path.join(TK, f), path.join(TKS, f));
Object.assign(process.env, { YX_ILDIZ: D, DATA_DIR: path.join(D, 'data'), NO_BOT: '1', YX_TEST: '1' });
const L = console.log, E = console.error; console.log = console.error = () => { };
const m = require(path.join(ROOT, 'src', 'server', '18-mashq-test.js')); console.log = L;
const son = s => +String(s).replace(/<[^>]*>/g, '').replace(/\s/g, '');
try {
  console.log('1. Reyestr');
  let chiq = ''; try { chiq = execFileSync(process.execPath, ['--no-warnings', path.join(ROOT, 'asbob', 'qolip-reyestr.js'), '--tekshir'], { stdio: 'pipe' }).toString(); } catch (e) { chiq = String(e.stderr || e.message); }
  ok(/Qoliplar reyestri mos: 61 dars, 2440 qolip/.test(chiq), 'reyestr qoliplar fayllariga mos: 61 dars, 2 440 qolip' + (/mos/.test(chiq) ? '' : ' — ' + chiq.trim().slice(0, 300)));
  const VER2 = { 'Q-2A1-28': 2 }; // matni o‘zgargan qoliplar (Siroj tasdig‘i bilan): boshqa hech bir qolip versiyasi o‘zgarmagan bo‘lishi shart
  const darslar = Object.keys(m.QR); let jami = 0, idsiz = 0; const hamma = new Set();
  for (const d of darslar) { const Q = m.mqYukla(d); Q.qid.forEach((q, i) => { jami++; if (!q || q[0] !== m.mqId(d, i) || q[1] !== (VER2[q[0]] || 1)) idsiz++; else hamma.add(q[0]); }); }
  ok(darslar.length === 61 && jami === 2440 && idsiz === 0 && hamma.size === 2440, 'har qolipning o‘z ID si bor (Q-<dars>-NN); versiya 1, faqat tasdiq bilan o‘zgargan Q-2A1-28 da 2; takror ID yo‘q');
  console.log('2. Q-2A1-07: tartib raqami aldaydi, barqaror kalit aldamaydi');
  const A = m.mqYukla('2A1'), k7 = A.qid.findIndex(q => q[0] === 'Q-2A1-07'), tur = {}; let c2xato = 0, c1xato = 0, c0xato = 0, n7 = 0;
  for (let s = 1; s <= 400; s++) { const x = A.tuz(k7, s), t = son(x.o[0]); n7++;
    x.xk.forEach((k, j) => { if (!j) return; (tur[j] || (tur[j] = new Set())).add(k); const v = son(x.o[j]);
      if (k === 'c2' && v !== t - 1) c2xato++; if (k === 'c1' && v !== t + 1) c1xato++; if (/^c0/.test(k) && !(v >= 0 && v <= 9)) c0xato++; }); }
  ok(tur[2].has('c1') && tur[2].has('c2') && tur[3].has('c2') && tur[3].has('z'), 'ikkinchi o‘rinda goh «bitta ortiq» (c1), goh «bitta kam» (c2) turadi; uchinchi o‘rinda goh to‘ldiruvchi son (z) — tartib raqamiga ishonib bo‘lmaydi');
  ok(!c2xato && !c1xato && !c0xato, n7 + ' xil sonda: c1 har doim «to‘g‘ri javob + 1», c2 har doim «to‘g‘ri javob − 1», c0 har doim birliklar raqami');
  ok([...tur[1]].some(k => /=/.test(k)), 'birliklar raqami boshqa nomzodga teng kelib qolsa — «ikki ma’noli» deb belgilanadi (c0=c1), bitta ma’no tanlanmaydi');
  console.log('3. Q-2A1-13: kalitlar barqaror');
  const k13 = A.qid.findIndex(q => q[0] === 'Q-2A1-13'); let b13 = 0;
  for (let s = 1; s <= 400; s++) { const x = A.tuz(k13, s), t = son(x.o[0]); if (x.xk.join() !== ',c0,c1,c2' || son(x.o[1]) !== t - 10 || son(x.o[2]) !== t + 10 || son(x.o[3]) !== t - 9) b13++; }
  ok(b13 === 0, '400 xil sonda: c0 = natija − 10, c1 = natija + 10, c2 = natija − 9 (bu «raqamlar o‘rni almashgan» EMAS — oldingi taxminiy tasnif noto‘g‘ri edi)');
  console.log('4. Ko‘rinishi o‘zgartirilgan javoblar');
  const R8 = m.mqYukla('3r8'); let k8 = 0; for (let s = 1; s <= 60; s++) { const x = R8.tuz(0, s); if (x.xk.slice(1).every(k => /^(c\d+(=c\d+)*|z)$/.test(k))) k8++; }
  ok(k8 === 60, 'vaqt ko‘rinishidagi javoblarda (3r8, 1-qolip) ham xato kaliti nomzodlar ro‘yxatidan topiladi');
  console.log('5. Joyi almashgan va matni o‘zgargan qolip');
  const f = path.join(TKS, '2A1-qoliplar.html'), asl = fs.readFileSync(f, 'utf8'), joy = [...asl.matchAll(/\n\{tn:"/g)].map(x => x.index + 1);
  const q1 = asl.slice(joy[0], joy[1]), q2 = asl.slice(joy[1], joy[2]);
  fs.writeFileSync(f, asl.slice(0, joy[0]) + q2 + q1 + asl.slice(joy[2])); fs.utimesSync(f, new Date(), new Date(Date.now() + 5000));
  let B = m.mqYukla('2A1');
  ok(B.qid[0] && B.qid[0][0] === 'Q-2A1-02' && B.qid[1][0] === 'Q-2A1-01' && B.qid[2][0] === 'Q-2A1-03', 'ikki qolip joyi almashsa, ID lar qolip bilan birga ko‘chadi');
  const yangi = q1.replace(/q:`/, 'q:`Diqqat! '); ok(yangi !== q1, 'sinov uchun qolip matni o‘zgartirildi');
  fs.writeFileSync(f, asl.slice(0, joy[0]) + yangi + asl.slice(joy[1])); fs.utimesSync(f, new Date(), new Date(Date.now() + 10000));
  B = m.mqYukla('2A1');
  ok(B.qid[0] === null && B.qid.slice(1).every((q, i) => q && q[0] === m.mqId('2A1', i + 1)), 'matni o‘zgargan, reyestrga kiritilmagan qolipga ID berilmaydi (taxmin yo‘q); qolgan 39 tasi o‘z ID sida');
} catch (e) { xato++; console.log('  XATO: ' + (e.stack || e)); }
fs.rmSync(D, { recursive: true, force: true });
console.log(xato ? '\nNATIJA: ' + xato + ' ta xato' : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
