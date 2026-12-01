'use strict';
// MODUL: 03-imtihon-bali. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const { all, one, run } = require('./01-baza-sxema');
const { perms } = require('./02-yordamchi');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const demoIds = (...a) => require('./14-tuman-namuna-kabinet').demoIds(...a);
// ---------------------------------------------------------------- scoring
const VARS = ['A', 'B', 'C', 'D'];
const varOf = v => VARS.includes(String(v || '').toUpperCase()) ? String(v).toUpperCase() : '';
function keyFor(testId, grade, variant) {
  if (variant && variant !== 'A') return one('SELECT key FROM vkeys WHERE test_id=? AND grade=? AND variant=?', testId, grade, variant)?.key || '';
  return one('SELECT key FROM keys WHERE test_id=? AND grade=?', testId, grade)?.key || '';
}
// sinf bosqichi bo'yicha variantlar va savollar soni (titul va skaner uchun; kalitlarning o'zi emas)
function varInfo(testId) {
  const o = {};
  for (const k of all('SELECT grade,key FROM keys WHERE test_id=?', testId)) o[k.grade] = { v: ['A'], qn: k.key.length, nopt: k.key.includes('E') ? 5 : 4 };
  for (const k of all('SELECT grade,variant,key FROM vkeys WHERE test_id=? ORDER BY variant', testId)) { const g = (o[k.grade] ||= { v: [], qn: k.key.length, nopt: 4 }); g.v.push(k.variant); if (k.key.includes('E')) g.nopt = 5; }
  for (const l of all('SELECT l.grade,l.bank_id,b.name,b.nopt FROM tlinks l JOIN tbank b ON b.id=l.bank_id WHERE l.test_id=?', testId)) {
    const g = (o[l.grade] ||= { v: [], qn: 0, nopt: 4 }); g.bank = { id: l.bank_id, name: l.name }; g.nopt = Math.max(g.nopt, l.nopt || 4);
  }
  const t100 = is100(testId); for (const g of Object.keys(o)) { o[g].locked = gradeLocked(testId, +g); if (o[g].qn && t100) o[g].w = wFor(testId, +g, o[g].qn); }
  return o;
}
// imtihonda shu sinf bosqichiga birorta natija (kelmadi ham) kiritilgan bo'lsa, testi va kalitlari qulflanadi
const gradeLocked = (testId, g) => !!one('SELECT 1 FROM results r JOIN students s ON s.id=r.student_id JOIN classes c ON c.id=s.class_id WHERE r.test_id=? AND c.grade=? AND c.school_id<>? LIMIT 1', testId, g, demoIds().school || -1);
// Savol ballari: savollar osondan qiyinga, 5 tadan guruh; har guruh bali oshib boradi, jami har doim 100.
const W_TABLE = { 20: [3.5, 4.5, 5.5, 6.5], 25: [3, 3.5, 4, 4.5, 5], 30: [2, 2.5, 3, 3.5, 4, 5] };
const r2 = x => Math.round(x * 100) / 100;
function defW(n) {
  n = Math.max(1, Math.min(50, n | 0)); const sizes = []; for (let i = 0; i < n; i += 5) sizes.push(Math.min(5, n - i));
  const k = sizes.length; let g;
  if (W_TABLE[n]) g = W_TABLE[n].slice();
  else {
    const raw = sizes.map((_, i) => k > 1 ? 1 + 0.9 * i / (k - 1) : 1), tot = raw.reduce((a, x, i) => a + x * sizes[i], 0);
    g = raw.map(x => Math.round(x * 100 / tot * 2) / 2);
    let diff = 100 - g.reduce((a, x, i) => a + x * sizes[i], 0), i = k - 1, guard = 200;
    while (Math.abs(diff) >= 0.5 * sizes[i] - 1e-9 && guard--) { const st = Math.sign(diff) * 0.5; g[i] += st; diff -= st * sizes[i]; i = i > 0 ? i - 1 : k - 1; }
  }
  const w = []; sizes.forEach((sz, i) => { for (let j = 0; j < sz; j++) w.push(g[i]); });
  const rest = r2(100 - w.reduce((a, x) => a + x, 0)); if (rest) w[n - 1] = r2(w[n - 1] + rest);
  return w;
}
const cleanW = (w, n) => Array.isArray(w) && w.length === n && w.every(x => typeof x === 'number' && x >= 0 && x <= 100) && Math.abs(w.reduce((a, x) => a + x, 0) - 100) < 0.01 ? w.map(r2) : null;
function wFor(testId, grade, n) { const r = one('SELECT w FROM wts WHERE test_id=? AND grade=?', testId, grade); let w = null; try { w = r && cleanW(JSON.parse(r.w), n); } catch (e) { } return w || defW(n); }
const is100 = testId => one('SELECT scoring FROM tests WHERE id=?', testId)?.scoring === '100';
// teng ball bo'lsa o'rin: qiyin guruhlar (16–20, 11–15 …) bo'yicha to'g'ri javoblar, keyin oxirgi savoldan boshlab
function tieCmp(a, b) { const x = a.bits || '', y = b.bits || ''; if (!x || !y || x.length !== y.length || a.qn !== 100) return 0; const n = x.length, one = (s, i, j) => [...s.slice(i, j)].filter(c => c === '1').length;
  for (let g = Math.floor((n - 1) / 5); g >= 0; g--) { const d = one(y, g * 5, g * 5 + 5) - one(x, g * 5, g * 5 + 5); if (d) return d; }
  for (let i = n - 1; i >= 0; i--) if (x[i] !== y[i]) return x[i] === '1' ? -1 : 1; return 0; }
const resCmp = (a, b) => { const d = (b.score ?? -1) - (a.score ?? -1); return Math.abs(d) > 1e-9 ? d : tieCmp(a, b); };
function score(testId, grade, mode, answers, bits, variant) {
  const key = keyFor(testId, grade, variant);
  if (!is100(testId)) return scoreOld(key, mode, answers, bits);
  const pts = b => { const w = wFor(testId, grade, b.length); return r2([...b].reduce((a, x, i) => a + (x === '1' ? w[i] : 0), 0)); };
  if (mode === 'harf') {
    const a = String(answers || '').toUpperCase().replace(/[^A-E-]/g, '-');
    if (!key) return { answers: a, bits: '', score: null, qn: 100, ok: null, nq: a.length || 20 };
    const b = [...key].map((k, i) => (a[i] && a[i] === k ? '1' : '0')).join('');
    return { answers: a.padEnd(key.length, '-').slice(0, key.length), bits: b, score: pts(b), qn: 100, ok: [...b].filter(x => x === '1').length, nq: key.length };
  }
  const n = key ? key.length : 20;
  const b = String(bits || '').replace(/[^01]/g, '0').padEnd(n, '0').slice(0, n);
  return { answers: '', bits: b, score: pts(b), qn: 100, ok: [...b].filter(x => x === '1').length, nq: n };
}
// eski tizim (100 ballik tizimdan oldingi imtihonlar): ball = to'g'ri javoblar soni
function scoreOld(key, mode, answers, bits) {
  if (mode === 'harf') {
    const a = String(answers || '').toUpperCase().replace(/[^A-E-]/g, '-');
    if (!key) return { answers: a, bits: '', score: null, qn: a.length || 20, ok: null, nq: null };
    const b = [...key].map((k, i) => (a[i] && a[i] === k ? '1' : '0')).join(''); const n = [...b].filter(x => x === '1').length;
    return { answers: a.padEnd(key.length, '-').slice(0, key.length), bits: b, score: n, qn: key.length, ok: n, nq: key.length };
  }
  const qn = key ? key.length : 20;
  const b = String(bits || '').replace(/[^01]/g, '0').padEnd(qn, '0').slice(0, qn); const n = [...b].filter(x => x === '1').length;
  return { answers: '', bits: b, score: n, qn, ok: n, nq: qn };
}
// faqat umumiy son ma'lum bo'lsa (qaysi savol to'g'riligi noma'lum) — ball ulush bo'yicha
const ballOfCount = (ok, n) => Math.round(ok / n * 200) / 2;
function rescoreTest(testId) {
  const rows = all(`SELECT r.id,r.mode,r.answers,r.bits,r.variant,c.grade FROM results r JOIN students s ON s.id=r.student_id
    JOIN classes c ON c.id=s.class_id WHERE r.test_id=? AND r.absent=0 AND r.mode!='ball'`, testId);
  for (const r of rows) { const s = score(testId, r.grade, r.mode, r.answers, r.bits, r.variant); run('UPDATE results SET bits=?,score=?,qn=?,ok=?,nq=? WHERE id=?', s.bits, s.score, s.qn, s.ok, s.nq, r.id); }
  return rows.length;
}

// announcement = CEO + jamoa sardori (if a sardor exists) both approved
function sardorIds() { return all("SELECT id,role,perms FROM users WHERE role='jamoa' AND active=1").filter(u => perms(u).sardor).map(u => u.id); }
function approvedState(testId, schoolId) {
  const ap = all('SELECT user_id FROM approvals WHERE test_id=? AND school_id=?', testId, schoolId).map(r => r.user_id);
  const ceo = one("SELECT id FROM users WHERE role='ceo'").id;
  const sard = sardorIds();
  const ceoOk = ap.includes(ceo), sardOk = !sard.length || sard.some(id => ap.includes(id));
  const ann = one('SELECT at FROM announcements WHERE test_id=? AND school_id=?', testId, schoolId);
  return { ceo: ceoOk, sardor: sardOk, hasSardor: sard.length > 0, done: !!ann, at: ann?.at || null, by: ap };
}
const announced = (testId, schoolId) => !!one('SELECT 1 FROM announcements WHERE test_id=? AND school_id=?', testId, schoolId);
const finished = testId => announced(testId, 0);


module.exports = { VARS, announced, approvedState, ballOfCount, cleanW, defW, finished, gradeLocked, keyFor, resCmp, rescoreTest, sardorIds, score, varInfo, varOf };
