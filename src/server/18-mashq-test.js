'use strict';
// MODUL: 18-mashq-test. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { DATA, KABINET, db } = require('./00-bosh');
const { SANOQ, all, now } = require('./01-baza-sxema');
const { HttpErr, bad, str } = require('./02-yordamchi');
const { A } = require('./05-maktab-sinf-oquvchi');
const { yolKids } = require('./16-oquv-yoli');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const kxPasport = (...a) => require('./19-konikma-pasport-reja').kxPasport(...a);
const kxTur = (...a) => require('./19-konikma-pasport-reja').kxTur(...a);
const kxOl = () => require('./19-konikma-pasport-reja').KX; // ko'nikmalar xaritasi keyingi modulda: kerak paytda olinadi
// ---------------- MASHQ VA TEST SERVERDAN (30.11.2026, Siroj: "mavjud darslarni misollar bazasi bilan birlashtir, javobni server tekshirsin").
// Dars fayllari O'ZGARMAYDI: tushuntirish, ovoz, rasm, animatsiya, pog'onalar, maqtov ovozlari va yakun oynalari o'z joyida qoladi.
// Har dars sahifasiga /darslar/mq.js ulanadi: mashqning 3–5-pog'onasi va testning hamma savoli misollar bazasidagi qoliplardan
// (public/a/k/tk/<dars>-qoliplar.html — CEO "Misollar bazasi"dagi aynan o'sha qoliplar; dars kodi = mavzu kodi) shu yerda, serverda tuziladi.
// Bolaga savol, rasm va javoblar boradi; qaysi javob to'g'riligi, xato izohlari va yechim shifrlangan belgida (tok) turadi — uni faqat server
// o'qiy oladi. Javobni server tekshiradi va javoblar daftariga (javoblar) o'zi yozadi: qaysi qolip, qaysi xato varianti tanlangani bilan
// (bilim diagnostikasi uchun). Test bahosini ham server hisoblaydi. Savol uchun bazaga hech narsa yozilmaydi — 100 000 bola mashq qilsa ham
// baza faqat javoblar bilan o'sadi. Qolip kodi vm ichida, DOM'siz ishlaydi (faqat matn yasaydi); har chaqiriq vaqt bilan cheklangan.
const MQ_DIR = path.join(KABINET, 'tk'), MQ_KESH = new Map(), MQ_MAX = +process.env.YX_MQ_KESH || 24, MQ_KUN = +process.env.YX_MQ_KUN || 3000, MQ_UMR = 24 * 3600e3;
const MQ_DARAJA = { 1: [2], 2: [2], 3: [2, 3], 4: [3, 4], 5: [4, 5] }; // mashq pog'onasi (1–5) -> bazadagi qolip darajasi (2 o'rtacha … 5 juda qiyin)
const MQ_TEST = [2, 2, 2, 3, 3, 3, 4, 4, 5, 5], MQ_TEST_P = [1, 2, 2, 3, 3, 4, 4, 5, 5, 5]; // test: 10 savolning bazadagi darajasi va darsdagi pog'onasi
const MQ_YOPIQ = new Set([]); // bazadan savol berilmaydigan darslar (masalan, biror darsda muammo chiqsa — shu yerga kodini yozing)
// Ishga tushganda tekshiruv: papka bo'sh yoki yo'q bo'lsa, darslar bazaga ulanmaydi (mashq va test eski holida qoladi) — jurnalda ochiq aytiladi.
try { if (!fs.readdirSync(MQ_DIR).some(f => f.endsWith('-qoliplar.html'))) throw 0; } catch { console.error('DIQQAT: misollar bazasi topilmadi (' + MQ_DIR + '). Darslarda mashq va test bazaga ulanmaydi.'); }
const mqBor = kod => !MQ_YOPIQ.has(kod) && fs.existsSync(path.join(MQ_DIR, kod + '-qoliplar.html'));
try { db.exec('ALTER TABLE javoblar ADD COLUMN qolip TEXT'); } catch { } // qaysi qolipdan (nomi) — faqat serverdan berilgan savollarda
try { db.exec('ALTER TABLE javoblar ADD COLUMN xato INTEGER'); } catch { }
try { db.exec('ALTER TABLE javoblar ADD COLUMN konikma TEXT'); } catch { } // (30.11) ko'nikma kodi (K-MAT-…) — faqat yangi javoblarga; eski javoblarga o'qishda xaritadan olinadi
try { db.exec('ALTER TABLE javoblar ADD COLUMN majburiy INTEGER'); } catch { } // (30.11) 1 — majburiy baholashga kiradi, 0 — mashq; eski javoblarda bo'sh // qolipdagi qaysi noto'g'ri variant tanlandi (har biri o'z xato turiga ega)
const MQ_KALIT = (() => { // belgini shifrlash kaliti: bazada emas, data/mq-kalit faylida (sinov saytining o'z kaliti bo'ladi)
  const f = path.join(DATA, 'mq-kalit');
  try { const k = Buffer.from(fs.readFileSync(f, 'utf8').trim(), 'hex'); if (k.length === 32) return k; } catch { }
  const k = crypto.randomBytes(32); try { fs.writeFileSync(f, k.toString('hex'), { mode: 0o600 }); } catch { } return k;
})();
const mqYop = o => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', MQ_KALIT, iv), d = Buffer.concat([c.update(JSON.stringify(o), 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url'); };
const mqOch = t => { try { const b = Buffer.from(String(t || ''), 'base64url'); if (b.length < 29 || b.length > 60000) return null; const d = crypto.createDecipheriv('aes-256-gcm', MQ_KALIT, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')); } catch { return null; } };
const mqStub = () => {
  const P = () => new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : P(), apply: () => P(), construct: () => P(), set: () => true });
  const D = P();
  return { NodeFilter: {}, console: { log() { }, error() { }, warn() { } }, document: new Proxy({}, { get: (t, k) => k === 'createTreeWalker' ? () => ({ nextNode: () => null }) : D[k] }),
    window: P(), location: P(), localStorage: P(), addEventListener() { }, setTimeout() { }, requestAnimationFrame() { }, getComputedStyle: P(), navigator: P(), parent: P(), history: P(),
    fetch: () => new Promise(() => { }), Image: P(), MutationObserver: P(), ResizeObserver: P(), matchMedia: P() };
};
// qolip sahifasining uslubi rasmning o'z "soyali" qutisi (shadow DOM) ichida ishlaydi: darsning uslubi rasmga, rasmniki darsga o'tmaydi
const mqCss = css => {
  const out = []; let i = 0; css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const pref = sel => sel.split(',').map(s => { s = s.trim(); if (!s) return s; if (/^(:root|html|body)$/.test(s)) return ':host'; return s.replace(/^(html|body)\s+/, ''); }).join(',');
  while (i < css.length) {
    const o = css.indexOf('{', i); if (o < 0) break; const head = css.slice(i, o).trim();
    let d = 1, j = o + 1; while (j < css.length && d) { if (css[j] === '{') d++; else if (css[j] === '}') d--; j++; }
    const body = css.slice(o + 1, j - 1);
    if (/^@media/.test(head)) out.push(head + '{' + mqCss(body) + '}'); else if (/^@(-webkit-)?keyframes|^@font-face/.test(head)) out.push(head + '{' + body + '}'); else if (!/^@/.test(head) && head) out.push(pref(head) + '{' + body + '}');
    i = j;
  }
  return out.join('\n');
};
const mqYukla = kod => {
  if (!/^[0-9][0-9A-Za-z]{1,11}$/.test(kod)) bad('Dars topilmadi');
  const f = path.join(MQ_DIR, kod + '-qoliplar.html'); let st; try { st = fs.statSync(f); } catch { throw new HttpErr(404, 'Bu darsga misollar bazasi ulanmagan'); }
  const k = MQ_KESH.get(kod); if (k && k.mt === st.mtimeMs) { MQ_KESH.delete(kod); MQ_KESH.set(kod, k); return k; }
  const s = fs.readFileSync(f, 'utf8'), code = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(x => x.includes('const TPL=[]'));
  if (!code) throw new HttpErr(404, 'Qoliplar topilmadi');
  const ctx = vm.createContext(mqStub());
  vm.runInContext(code.replace(/\n\s*render\(\);\s*$/, '\n') + '\n;globalThis.__T=TPL;', ctx, { timeout: 20000 });
  const T = ctx.__T; if (!Array.isArray(T) || !T.length) throw new HttpErr(404, 'Qoliplar topilmadi');
  const css = mqCss([...s.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n'));
  const v = { mt: st.mtimeMs, ctx, n: T.length, lv: T.map(t => +t.lv || 0), tn: T.map(t => String(t.tn || '')), css, yomon: new Map() };
  MQ_KESH.set(kod, v); while (MQ_KESH.size > MQ_MAX) MQ_KESH.delete(MQ_KESH.keys().next().value);
  return v;
};
// Qolip tasodifiy sonlarni Math.random dan oladi. Har savolga o'z "urug'i" (sd) beriladi: shu urug' bilan qolip AYNAN o'sha savolni qayta
// tuzadi (61 mavzu, 2 440 qolip tekshirilgan). Shuning uchun belgida faqat urug' turadi; "Ustoz yechimi" rasmlari kerak bo'lganda qayta yasaladi.
const mqTasodif = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const mqQadam = 'const qd=(Array.isArray(m.sol)?m.sol:[m.sol]).map(x=>Array.isArray(x)?x:[x,null]);';
const mqTuz = (Q, qi, sd) => { // bitta savol; javoblar serverda aralashtiriladi
  Q.ctx.__i = qi; Q.ctx.__R = mqTasodif(sd);
  const x = JSON.parse(vm.runInContext(`(()=>{Math.random=__R;const t=__T[__i];const m=t.make(t.gen());const v=typeof m.v=='function'?m.v():m.v;${mqQadam}
    return JSON.stringify({q:String(m.q),v:String(v==null?'':v),o:m.o.map(x=>x&&typeof x.p=='function'?String(x.p()):String(x)),r:+m.r,fb:m.fb||{},z:qd.length?String(qd[qd.length-1][0]??''):''})})()`, Q.ctx, { timeout: 1500 }));
  if (!Array.isArray(x.o) || x.o.length < 2 || x.o.length > 6 || !(x.r >= 0 && x.r < x.o.length)) throw new Error('qolip javoblari noto‘g‘ri');
  const ord = x.o.map((_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [ord[i], ord[j]] = [ord[j], ord[i]]; }
  return { ...x, ord };
};
const mqYechimTuz = (Q, qi, sd) => { // "Ustoz yechadi": qadamlar matni va har qadamdagi rasm (qolipning o'zi chizadi)
  Q.ctx.__i = qi; Q.ctx.__R = mqTasodif(sd);
  return JSON.parse(vm.runInContext(`(()=>{Math.random=__R;const t=__T[__i];const m=t.make(t.gen());${mqQadam}
    return JSON.stringify(qd.map(x=>({t:String(x[0]??''),v:typeof x[1]=='function'?String(x[1]()??''):''})))})()`, Q.ctx, { timeout: 1500 }));
};
const mqBola = (u, sid) => { sid = +sid || 0; return sid && u.role === 'ota' && yolKids(u).some(x => x.id === sid) ? sid : 0; }; // ustoz/CEO ko'rib chiqsa daftarga yozilmaydi
const MQ_SON = new Map(); let mqKun = ''; // kunlik chegara (bir odamga MQ_KUN savol): faqat xotirada, bazaga yozilmaydi
const yalang = (h, n) => str(String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), n);
A['mq.savol'] = (u, b) => {
  const dars = String(b.dars || ''), rejim = b.rejim === 't' ? 't' : 'm', seans = String(b.seans || '').replace(/[^0-9a-z]/g, '').slice(0, 24);
  if (seans.length < 6) bad('Seans yo‘q');
  if (MQ_YOPIQ.has(dars)) throw new HttpErr(404, 'Bu darsga misollar bazasi ulanmagan');
  let lv, xohish; // lv — darsdagi pog'ona (javoblar daftariga), xohish — bazadagi qolip darajalari
  if (rejim === 't') { const n = Math.floor(+b.n); if (!(n >= 0 && n < MQ_TEST.length)) bad('Savol raqami noto‘g‘ri'); lv = MQ_TEST_P[n]; xohish = [MQ_TEST[n]]; }
  else { lv = Math.max(1, Math.min(5, Math.floor(+b.daraja || 1))); xohish = MQ_DARAJA[lv]; }
  const kun = now().slice(0, 10); if (kun !== mqKun) { mqKun = kun; MQ_SON.clear(); }
  const sn = (MQ_SON.get(u.id) || 0) + 1; MQ_SON.set(u.id, sn); if (sn > MQ_KUN) bad('Bugun juda ko‘p savol olindi');
  const Q = mqYukla(dars), t0 = Date.now();
  for (const [i, t] of Q.yomon) if (t0 - t > 600e3) Q.yomon.delete(i); // ishlamay qolgan qolip 10 daqiqa chetda turadi
  let ishlar = Q.lv.map((l, i) => [l, i]).filter(([, i]) => !Q.yomon.has(i));
  // (30.11) Xarita bo'yicha: ruxsat etilgan qoliplar (H; shartlisi — bola shu ko'nikmani egallagani pasportda ko'rinsa).
  const kx = kxOl().d[dars] && kxOl().d[dars][3].length === Q.n ? kxOl().d[dars] : null, bola = mqBola(u, b.student_id), tur = kx ? kxTur(dars) : 'mashq';
  const eg = kx && bola && kx[3].includes('S') ? kxPasport(bola).H : null;
  const rux = i => !!kx && (kx[3][i] === 'H' || (kx[3][i] === 'S' && !!eg && eg.get(kx[2][i]) === 'egallagan'));
  const borT = new Set((Array.isArray(b.bor) ? b.bor : []).slice(0, 200).map(x => +x));
  if (rejim === 't' && tur === 'majburiy') { const r = ishlar.filter(([, i]) => rux(i)); if (r.length) ishlar = r; } // majburiy test: faqat ruxsatli (hech biri ishlamasa — sug'urta: hammasidan)
  else if (rejim === 't' && tur === 'aralash') { const r = ishlar.filter(([l, i]) => rux(i) && xohish.includes(l) && !borT.has(i)); if (r.length) ishlar = r; } // aralash: avval ruxsatlisi, yetmasa darsning boshqa misoli
  let mos = ishlar.filter(([l]) => xohish.includes(l)).map(([, i]) => i);
  if (!mos.length && ishlar.length) { // bu darajada qolip yo'q (masalan, ba'zi mavzuda 2-daraja yo'q) — eng yaqin darajadan
    const ora = l => Math.min(...xohish.map(x => Math.abs(l - x))), yaqin = Math.min(...ishlar.map(([l]) => ora(l)));
    mos = ishlar.filter(([l]) => ora(l) === yaqin).map(([, i]) => i);
  }
  if (!mos.length) throw new HttpErr(404, 'Bu darsga misol topilmadi');
  const bor = new Set((Array.isArray(b.bor) ? b.bor : []).slice(0, 200).map(x => +x)); // shu seansda chiqqan qoliplar takrorlanmaydi (iloji boricha)
  let tanlov = mos.filter(i => !bor.has(i)); if (!tanlov.length) tanlov = mos;
  let s = null, qi = -1, sd = 0;
  for (let urin = 0; urin < 3 && !s && tanlov.length; urin++) {
    qi = tanlov[crypto.randomInt(tanlov.length)];
    sd = crypto.randomInt(2 ** 31); try { s = mqTuz(Q, qi, sd); } catch (e) { Q.yomon.set(qi, Date.now()); console.error('Qolip ishlamadi:', dars, qi, Q.tn[qi], e.message); tanlov = tanlov.filter(i => i !== qi); }
  }
  if (!s) throw new HttpErr(503, 'Savol tuzilmadi, qayta urinib ko‘ring');
  const o = s.ord.map(i => s.o[i]), c = s.ord.indexOf(s.r);
  const tok = mqYop({ u: u.id, s: bola, d: dars, m: rux(qi) && !(rejim === 't' && tur === 'mashq') ? 1 : 0, ki: kx ? kx[2][qi] : -1, r: rejim, l: lv, k: qi, n: Q.tn[qi].slice(0, 120), c, ord: s.ord,
    f: s.ord.map(i => i === s.r ? '' : String(s.fb[i] ?? '').slice(0, 1500)), z: String(s.z).slice(0, 3000), sd, mt: Q.mt, q: yalang(s.q, 300), o: o.map(x => yalang(x, 120)), se: seans, a: Date.now(), i: crypto.randomBytes(6).toString('hex') });
  return { tok, k: qi, q: s.q, v: s.v, o };
};
A['mq.javob'] = (u, b) => {
  const t = mqOch(b.tok); if (!t || t.u !== u.id) bad('Savol topilmadi, yangisini oling');
  if (!(Date.now() - t.a < MQ_UMR)) bad('Savol eskirgan, yangisini oling');
  const i = Math.floor(+b.i); if (!(i >= 0 && i < t.o.length)) bad('Javob noto‘g‘ri');
  const ok = i === t.c;
  // nechanchi urinish: bola uchun daftardan (server biladi), ko'rib chiqayotgan kattalar uchun sahifa aytadi
  let ur = Math.max(1, Math.min(9, Math.floor(+b.urinish || 1)));
  if (t.s) {
    const cids = Array.from({ length: 9 }, (_, k) => 'mq-' + t.i + '-' + (k + 1)), rows = all(`SELECT cid,togri FROM javoblar WHERE student_id=? AND manba='srv' AND cid IN (${cids.map(() => '?').join(',')}) ORDER BY id`, t.s, ...cids);
    const oldin = rows.find(r => r.togri === 1) || (t.r === 't' && rows.length ? rows[0] : null);
    if (oldin) return oldin.togri === 1 ? { ok: true, r: t.c } : { ok: false, r: t.c }; // bir savolga ikki marta baho berilmaydi (testda faqat birinchi javob)
    ur = rows.length + 1;
    if (ur <= 9) {
      const x = db.prepare('INSERT OR IGNORE INTO javoblar(student_id,dars,rejim,savol,javob,togri,urinish,daraja,vaqt_ms,seans,cid,at,qolip,xato,konikma,majburiy,manba) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(t.s, t.d, t.r, t.q, t.o[i], ok ? 1 : 0, ur, t.l, Math.max(0, Math.min(36e5, Date.now() - t.a)), t.se, 'mq-' + t.i + '-' + ur, now(), t.n, ok ? null : t.ord[i], t.ki >= 0 && kxOl().s[t.ki] ? kxOl().s[t.ki][0] : null, t.m ? 1 : 0, 'srv'); // manba='srv' ni faqat shu yer yozadi
      SANOQ.HK += Number(x.changes) || 0; // javoblar daftari sahifa ma'lumoti versiyasiga ta'sir qilmaydi (jv.yoz kabi)
    }
  }
  if (ok) return { ok: true, r: t.c };
  if (t.r === 't') return { ok: false, r: t.c }; // test yordamsiz: izoh berilmaydi, to'g'ri javob yashil bilan ko'rsatiladi
  return ur >= 2 ? { ok: false, r: t.c, fb: t.f[i] || '', yechim: 1 } : { ok: false, fb: t.f[i] || '' };
};
A['mq.yechim'] = (u, b) => { // "Ustoz yechadi" — mashqda ikkinchi xatodan keyin (yoki to'g'ri topilgach), testda javob berilgach
  const t = mqOch(b.tok); if (!t || t.u !== u.id) bad('Savol topilmadi, yangisini oling');
  if (!(Date.now() - t.a < MQ_UMR)) bad('Savol eskirgan, yangisini oling');
  if (t.s) { // bola: yechim faqat javobdan keyin ochiladi (server daftarga qarab biladi)
    const cids = Array.from({ length: 9 }, (_, k) => 'mq-' + t.i + '-' + (k + 1)), rows = all(`SELECT togri FROM javoblar WHERE student_id=? AND manba='srv' AND cid IN (${cids.map(() => '?').join(',')})`, t.s, ...cids);
    const mumkin = rows.some(r => r.togri === 1) || (t.r === 't' ? rows.length > 0 : rows.filter(r => r.togri === 0).length >= 2);
    if (!mumkin) throw new HttpErr(403, 'Avval o‘zingiz yechib ko‘ring');
  }
  let Q = null; try { Q = mqYukla(t.d); } catch { }
  if (Q && Q.mt === t.mt && t.k >= 0 && t.k < Q.n) { try { return { qadam: mqYechimTuz(Q, t.k, t.sd) }; } catch (e) { console.error('Yechim tuzilmadi:', t.d, t.k, e.message); } }
  return { qadam: [{ t: t.z || '', v: '' }] }; // qoliplar fayli yangilangan bo'lsa — faqat yakuniy javob matni
};
A['mq.natija'] = (u, b) => { // test bahosi serverda: shu seansdagi serverdan berilgan test savollariga birinchi javoblar
  const sid = mqBola(u, b.student_id), seans = String(b.seans || '').replace(/[^0-9a-z]/g, '').slice(0, 24), dars = String(b.dars || '');
  if (!sid || seans.length < 6) return { r: null };
  const q = all("SELECT togri,majburiy FROM javoblar WHERE student_id=? AND seans=? AND dars=? AND rejim='t' AND urinish=1 AND manba='srv' ORDER BY id", sid, seans, dars), r = q.map(x => x.togri === 1), mj = q.filter(x => x.majburiy === 1);
  // bola 10 savolning natijasini avvalgidek ko'radi (r); majburiy baholashga faqat ruxsat etilgan misollar kiradi (majburiy). Mashq testida majburiy.jami = 0.
  return { r, togri: r.filter(Boolean).length, jami: r.length, tur: kxTur(dars), majburiy: { togri: mj.filter(x => x.togri === 1).length, jami: mj.length } };
};

module.exports = { MQ_DIR, MQ_TEST, mqBor, mqYukla };
