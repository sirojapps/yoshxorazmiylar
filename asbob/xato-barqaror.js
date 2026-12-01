#!/usr/bin/env node
// XATO JAVOBLARNING BARQARORLIGI — TAHLIL (01.12.2026, mustaqil audit). Hech narsani o'zgartirmaydi va hech narsani tasdiqlamaydi.
// Har qolip N xil tasodifiy son bilan tuziladi (server qanday tuzsa shunday: mqTuz) va har xato javob uchun tekshiriladi:
//   1) o'sha TARTIB RAQAMIDA har doim o'sha ma'nodagi xato javob turadimi (barqaror xato kaliti bir xilmi);
//   2) to'ldiruvchi (ma'nosi yo'q) son yoki ikki nomzodga teng kelib qolgan son chiqadimi;
//   3) ikki xato javobga aynan bir xil izoh yozilganmi;
//   4) izoh xato javobning ma'nosiga emas, tartib raqamiga bog'langanmi (ma'no ko'chganda izoh joyida qoladimi);
//   5) izoh va «Ustoz yechimi» ichidagi «a + b = c» ko'rinishidagi tengliklar to'g'rimi.
//   node asbob/xato-barqaror.js <natija.json> [urug'lar soni=120]
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const ROOT = path.join(__dirname, '..'), TK = path.join(ROOT, 'kontent', 'a', 'k', 'tk'), CHIQ = process.argv[2], N = +process.argv[3] || 120;
if (!CHIQ) { console.error('node asbob/xato-barqaror.js <natija.json> [urug‘lar soni]'); process.exit(1); }
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-xb-')); fs.mkdirSync(path.join(D, 'public')); fs.symlinkSync(path.join(ROOT, 'kontent', 'a'), path.join(D, 'public', 'a'));
Object.assign(process.env, { YX_ILDIZ: D, DATA_DIR: path.join(D, 'data'), NO_BOT: '1', YX_TEST: '1' });
const L = console.log, E = console.error; console.log = console.error = () => { };
const m = require(path.join(ROOT, 'src', 'server', '18-mashq-test.js'));
const sof = s => String(s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const niqob = s => sof(s).replace(/\d[\d\s ]*/g, 'N ');
const tenglik = s => { const y = []; const t = sof(s).replace(/[  ](?=\d{3}\b)/g, ''); // «a + b = c» (butun sonlar, bitta amal)
  for (const x of t.matchAll(/(?<![\d+\-−·:×÷=(] ?)\b(\d+) ?([+\-−·:]) ?(\d+) ?= ?(\d+)\b(?! ?[+\-−·:(]| ?\(qoldiq| qoldiq)/g)) { const a = +x[1], b = +x[3], c = +x[4], op = x[2];
    const r = op === '+' ? a + b : op === '-' || op === '−' ? a - b : op === '·' ? a * b : b && a % b === 0 ? a / b : null; if (r !== null && r !== c) y.push(x[0]); } return y; };
const darslar = fs.readdirSync(TK).map(f => (/^([0-9][0-9A-Za-z]{1,11})-qoliplar\.html$/.exec(f) || [])[1]).filter(Boolean).sort();
const R = [];
for (const d of darslar) { const Q = m.mqYukla(d);
  for (let qi = 0; qi < Q.n; qi++) {
    const pos = [{}, {}, {}, {}, {}, {}], kalitIzoh = {}, joyIzoh = {}, farq = {}, t = { id: Q.qid[qi] ? Q.qid[qi][0] : null, ver: Q.qid[qi] ? Q.qid[qi][1] : null, dars: d, n: qi + 1, nom: Q.tn[qi], lv: Q.lv[qi], ok: 0, buzuq: 0,
      rNol: 0, z: 0, noaniq: 0, birXil: 0, birXilNamuna: null, izohsiz: 0, tenglik: [], namuna: {} };
    for (let s = 1; s <= N; s++) { let x; try { x = Q.tuz(qi, s * 7919 + qi); } catch { t.buzuq++; continue; }
      t.ok++; if (x.r !== 0) t.rNol++;
      const xi = x.o.map((_, j) => j).filter(j => j !== x.r), izoh = xi.map(j => sof(x.fb[j] ?? ''));
      if (xi.some(j => x.xk[j] === 'z')) t.z++; if (xi.some(j => /=/.test(x.xk[j]))) t.noaniq++;
      if (izoh.some(i => !i)) t.izohsiz++;
      if (new Set(izoh.filter(Boolean)).size < izoh.filter(Boolean).length) { t.birXil++; if (!t.birXilNamuna) t.birXilNamuna = { savol: sof(x.q).slice(0, 200), javoblar: x.o.map(sof), izoh }; }
      xi.forEach((j, k) => { const key = x.xk[j], nq = niqob(izoh[k]); (pos[j][key] = (pos[j][key] || 0) + 1);
        { const A = +sof(x.o[x.r]).replace(/\s/g, ''), B = +sof(x.o[j]).replace(/\s/g, ''), f = farq[j] || (farq[j] = { d: {}, alm: 0, n: 0, son: 0 }); f.n++;
          if (Number.isFinite(A) && Number.isFinite(B) && sof(x.o[j]) !== '') { f.son++; if (Object.keys(f.d).length < 8) f.d[B - A] = 1; if (String(A).split('').reverse().join('') === String(B)) f.alm++; } }
        (kalitIzoh[key] || (kalitIzoh[key] = {}))[nq] = 1; (joyIzoh[j] || (joyIzoh[j] = {}))[nq] = 1;
        if (!t.namuna[j + ' ' + key]) t.namuna[j + ' ' + key] = { tj: sof(x.o[x.r]), xj: sof(x.o[j]), izoh: izoh[k].slice(0, 220) }; });
      if (t.tenglik.length < 3) for (const j of xi) for (const y of tenglik(x.fb[j] ?? '')) if (t.tenglik.length < 3) t.tenglik.push({ qayerda: 'izoh', xj: sof(x.o[j]), tenglik: y, matn: sof(x.fb[j]).slice(0, 220) });
    }
    t.joy = pos.map((p, j) => Object.keys(p).length ? p : null);
    t.tur = Object.values(t.namuna).length && Object.keys(t.namuna).every(k => /^\d p/.test(k)) ? 'orin' : 'nomzod'; // orin — nomzodlar ro'yxati yo'q, kalit = o'rin
    const src = String(require('node:vm').runInContext('String(__T[' + qi + '].gen)+String(__T[' + qi + '].__mk||__T[' + qi + '].make)', Q.ctx));
    t.aralash = t.tur === 'orin' && /\b(shuf|uniqN|fill|sort|pick\w*)\(/.test(src.slice(src.search(/\bo\s*[=:]/) < 0 ? 0 : 0)) ? (src.match(/\b(shuf|uniqN|fill|sort)\(/) || [''])[0] : '';
    t.orinShakl = Math.max(0, ...Object.values(joyIzoh).map(v => Object.keys(v).length));
    t.farq = Object.fromEntries(Object.entries(farq).map(([j, f]) => [j, { d: f.son === f.n ? Object.keys(f.d).map(Number) : null, alm: f.alm, n: f.n }]));
    t.joyShakl = Object.fromEntries(Object.entries(joyIzoh).map(([j, v]) => [j, Object.keys(v).length]));
    t.joyBeqaror = t.joy.some(p => p && Object.keys(p).length > 1);
    // izoh ma'noga emas, o'ringa bog'langan: bir kalitning izohi (sonlarsiz ko'rinishi) har xil, bir o'rinning izohi esa bitta
    t.izohOrin = t.joyBeqaror && Object.entries(kalitIzoh).some(([k, v]) => k !== 'z' && !/=/.test(k) && Object.keys(v).length > 1) && Object.values(joyIzoh).every(v => Object.keys(v).length === 1);
    R.push(t);
  }
  E(d + ' ' + Q.n);
}
fs.rmSync(D, { recursive: true, force: true });
fs.writeFileSync(CHIQ, JSON.stringify({ urug: N, qoliplar: R }));
const c = f => R.filter(f).length;
L(JSON.stringify({ qolip: R.length, buzuq: c(t => t.buzuq), nomzodli: c(t => t.tur === 'nomzod'), orinli: c(t => t.tur === 'orin'), joyBeqaror: c(t => t.joyBeqaror), toldiruvchi: c(t => t.z), noaniq: c(t => t.noaniq),
  birXilIzoh: c(t => t.birXil), birXilDoim: c(t => t.birXil === t.ok), izohOrin: c(t => t.izohOrin), orinAralash: c(t => t.tur === 'orin' && t.aralash), orinShakl: c(t => t.tur === 'orin' && t.orinShakl > 1), orinToza: c(t => t.tur === 'orin' && !t.aralash && t.orinShakl <= 1), tenglik: c(t => t.tenglik.length), izohsiz: c(t => t.izohsiz), rNol: c(t => t.rNol) }));
process.exit(0);
