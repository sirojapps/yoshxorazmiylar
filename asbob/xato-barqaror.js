#!/usr/bin/env node
// XATO JAVOBLARNING BARQARORLIGI — TAHLIL (01.12.2026, mustaqil audit). Hech narsani o'zgartirmaydi va hech narsani tasdiqlamaydi.
// Har qolip N xil tasodifiy son bilan tuziladi (server qanday tuzsa shunday: mqTuz) va har xato javob uchun tekshiriladi:
//   1) o'sha TARTIB RAQAMIDA har doim o'sha ma'nodagi xato javob turadimi (barqaror xato kaliti bir xilmi);
//   2) to'ldiruvchi (ma'nosi yo'q) son yoki ikki nomzodga teng kelib qolgan son chiqadimi;
//   3) ikki xato javobga aynan bir xil izoh yozilganmi;
//   4) izoh xato javobning ma'nosiga emas, tartib raqamiga bog'langanmi (ma'no ko'chganda izoh joyida qoladimi);
//   5) izoh va «Ustoz yechimi» ichidagi «a + b = c» ko'rinishidagi tengliklar to'g'rimi.
//   6) (2-bosqich) har BARQAROR KALIT uchun to'g'ri javob bilan xato javob orasidagi munosabat: farq (xona qiymati bilan), raqamlarning to'liq
//      teskari tartibi, IKKI XONA raqamlarining o'rin almashishi (birlik-o'nlik, o'nlik-yuzlik…), raqamlar tarkibi bir xilligi, 10/100 marta farq;
//   7) bir xil izoh ikkala xato javobga ham mosmi: izoh xato javoblardan faqat BITTASINING sonini aytsa — mos emas; hech birini aytmasa — umumiy izoh.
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
const sonQ = s => { const t = sof(s).replace(/[\s\u00a0\u202f]/g, ''); return /^\d+$/.test(t) ? t : null; }; // faqat butun son ko'rinishidagi javob
const munosabat = (A, B, K) => { // A — to'g'ri javob, B — xato javob (raqamlar satri); K — shu kalitning sanoqlari
  K.son++; const d = +B - +A; if (Object.keys(K.d).length < 12) K.d[d] = (K.d[d] || 0) + 1; else if (K.d[d]) K.d[d]++; else K.dKop = 1;
  if (A.length === B.length) { const a = [...A].reverse(), b = [...B].reverse(); // 0 — birlik, 1 — o'nlik, 2 — yuzlik…
    if (A.split('').reverse().join('') === B) K.tes++;
    if ([...A].sort().join('') === [...B].sort().join('')) K.tar++;
    const f = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) f.push(i);
    if (f.length === 2 && a[f[0]] === b[f[1]] && a[f[1]] === b[f[0]]) { const k = f[0] + '-' + f[1]; K.alm[k] = (K.alm[k] || 0) + 1; }
    if (f.length === 1) { const k = f[0] + ':' + (+b[f[0]] - +a[f[0]]); if (Object.keys(K.bir).length < 12) K.bir[k] = (K.bir[k] || 0) + 1; } }
  if (+A && +B) { const q = +B / +A; for (const m of [10, 100, 1000, 0.1, 0.01, 0.001]) if (Math.abs(q - m) < 1e-9) K.marta[m] = (K.marta[m] || 0) + 1; }
  if (B.length < A.length && A.startsWith(B)) K.qisqa++; // oxirgi raqam(lar) tushib qolgan
};
const sonlar = s => new Set((sof(s).replace(/(\d)[\u00a0\u202f ](?=\d{3}(\D|$))/g, '$1').match(/\d+/g) || []));
const tenglik = s => { const y = []; const t = sof(s).replace(/[  ](?=\d{3}\b)/g, ''); // «a + b = c» (butun sonlar, bitta amal)
  for (const x of t.matchAll(/(?<![\d+\-−·:×÷=(] ?)\b(\d+) ?([+\-−·:]) ?(\d+) ?= ?(\d+)\b(?! ?[+\-−·:(]| ?\(qoldiq| qoldiq)/g)) { const a = +x[1], b = +x[3], c = +x[4], op = x[2];
    const r = op === '+' ? a + b : op === '-' || op === '−' ? a - b : op === '·' ? a * b : b && a % b === 0 ? a / b : null; if (r !== null && r !== c) y.push(x[0]); } return y; };
const darslar = fs.readdirSync(TK).map(f => (/^([0-9][0-9A-Za-z]{1,11})-qoliplar\.html$/.exec(f) || [])[1]).filter(Boolean).sort();
const R = [];
for (const d of darslar) { const Q = m.mqYukla(d);
  for (let qi = 0; qi < Q.n; qi++) {
    const pos = [{}, {}, {}, {}, {}, {}], kalitIzoh = {}, joyIzoh = {}, farq = {}, KAL = {}, BX = { mos: 0, mosEmas: 0, tavsif: 0, toldiruvchi: 0, n: 0, namuna: {} }, t = { id: Q.qid[qi] ? Q.qid[qi][0] : null, ver: Q.qid[qi] ? Q.qid[qi][1] : null, dars: d, n: qi + 1, nom: Q.tn[qi], lv: Q.lv[qi], ok: 0, buzuq: 0,
      rNol: 0, z: 0, noaniq: 0, birXil: 0, birXilNamuna: null, izohsiz: 0, tenglik: [], namuna: {} };
    for (let s = 1; s <= N; s++) { let x; try { x = Q.tuz(qi, s * 7919 + qi); } catch { t.buzuq++; continue; }
      t.ok++; if (x.r !== 0) t.rNol++;
      const xi = x.o.map((_, j) => j).filter(j => j !== x.r), izoh = xi.map(j => sof(x.fb[j] ?? ''));
      if (xi.some(j => x.xk[j] === 'z')) t.z++; if (xi.some(j => /=/.test(x.xk[j]))) t.noaniq++;
      if (izoh.some(i => !i)) t.izohsiz++;
      { // bir xil izoh ikkala xato javobga mosmi
        const G = {}; xi.forEach((j, k) => { if (izoh[k]) (G[izoh[k]] || (G[izoh[k]] = [])).push(j); });
        for (const [iz, js] of Object.entries(G)) { if (js.length < 2) continue; BX.n++; const S = sonlar(iz), qs = sonlar(x.q + ' ' + x.v), // savol va rasmdagi sonlar — berilgan ma'lumot, xato javobga ishora emas
             vs = js.map(j => sonQ(x.o[j])), tj = sonQ(x.o[x.r]);
          const aytadi = vs.map(v => v !== null && S.has(String(+v)) && !qs.has(String(+v)) && v !== tj); // izoh shu xato javobning sonini aytadi (savoldagi son emas)
          const tur = js.every(j => x.xk[j] === 'z') ? 'toldiruvchi' : aytadi.some(Boolean) && !aytadi.every(Boolean) ? 'mosEmas'
            : /(?:gansiz|dingiz|ngiz\b|qolib ketdi|qolmadi|qoldi\.|unut|adash|almashtir|o‘rniga|emas, )/.test(iz) ? 'tavsif' : 'mos';
          BX[tur]++; if (!BX.namuna[tur]) BX.namuna[tur] = { savol: sof(x.q).slice(0, 200), togri: sof(x.o[x.r]), xato: js.map(j => sof(x.o[j])), kalit: js.map(j => x.xk[j]), izoh: iz.slice(0, 300) }; } }
      if (new Set(izoh.filter(Boolean)).size < izoh.filter(Boolean).length) { t.birXil++; if (!t.birXilNamuna) t.birXilNamuna = { savol: sof(x.q).slice(0, 200), javoblar: x.o.map(sof), izoh }; }
      xi.forEach((j, k) => { const key = x.xk[j], nq = niqob(izoh[k]); (pos[j][key] = (pos[j][key] || 0) + 1);
        { const A = +sof(x.o[x.r]).replace(/\s/g, ''), B = +sof(x.o[j]).replace(/\s/g, ''), f = farq[j] || (farq[j] = { d: {}, alm: 0, n: 0, son: 0 }); f.n++;
          if (Number.isFinite(A) && Number.isFinite(B) && sof(x.o[j]) !== '') { f.son++; if (Object.keys(f.d).length < 8) f.d[B - A] = 1; if (String(A).split('').reverse().join('') === String(B)) f.alm++; } }
        { const K = KAL[key] || (KAL[key] = { n: 0, son: 0, d: {}, dKop: 0, tes: 0, tar: 0, alm: {}, bir: {}, marta: {}, qisqa: 0, savolda: 0, joy: {} }); K.n++; K.joy[j] = (K.joy[j] || 0) + 1;
          const A = sonQ(x.o[x.r]), B = sonQ(x.o[j]); if (A !== null && B !== null) { munosabat(A, B, K); if (sonlar(x.q).has(String(+B))) K.savolda++; } }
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
    t.kal = KAL; t.bx = BX;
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
