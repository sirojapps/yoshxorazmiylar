'use strict';
// MODUL: 08-imtihon-pin-jamoa-tarix. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const crypto = require('node:crypto');
const { MINOR_ACTS, all, log, now, one, run, tx } = require('./01-baza-sxema');
const { KUZ_OFF, PERMS, bad, can, clsName, fixName, isTeam, need, newPin, perms, phone9, pinH, pinOchir, schoolOfStudent, str } = require('./02-yordamchi');
const { VARS, announced, approvedState, ballOfCount, cleanW, defW, keyFor, score, varOf } = require('./03-imtihon-bali');
const { A, canKey, inList, nameKey, toTrash } = require('./05-maktab-sinf-oquvchi');
const { PB_LOCKED, PB_TOPIC, canTF, mediaOk, mediaType, probRow } = require('./06-misollar-bazasi');
const { rnd, shuffle } = require('./07-tekshiruvchi');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const studentInfo = (...a) => require('./09-ota-ona-sozlama').studentInfo(...a);
const mkNum = (...a) => require('./11-telegram-bot').mkNum(...a);
const notifyAnnounce = (...a) => require('./11-telegram-bot').notifyAnnounce(...a);
const assignCerts = (...a) => require('./13-sertifikat-xabar').assignCerts(...a);
const logCert = (...a) => require('./13-sertifikat-xabar').logCert(...a);
const demoIds = (...a) => require('./14-tuman-namuna-kabinet').demoIds(...a);
const saytda = (...a) => require('./25-kirish-sessiya').saytda(...a);
// ---- variantlar: savollar to'rtta blok ichida aralashadi (osondan qiyinga tartib saqlanadi), javoblar o'rni ham almashadi
function makeVariant(qs, seed) {
  const r = rnd(seed), n = qs.length, B = 5, order = []; // ball guruhlari ichida aralashadi — har savol bali hamma variantda bir xil
  for (let s = 0; s < n; s += B) order.push(...shuffle(Array.from({ length: Math.min(B, n - s) }, (_, i) => i + s), r));
  return order.map(i => {
    const q = qs[i]; if (q.fix || q.o.length < 2) return { ...q };
    const p = shuffle([...q.o.keys()], r); return { ...q, o: p.map(k => q.o[k]), oi: p.map(k => q.oi[k]), a: 'ABCDE'[p.indexOf('ABCDE'.indexOf(q.a))] };
  });
}
// bazadan tuzilgan yoki paketdan kelgan test (savollar rasmlari bilan) — Testlar bazasiga yoziladi
A['bank.build'] = (u, b) => {
  need(canKey(u), 'Test tuzish uchun kalit huquqi kerak');
  const name = str(b.name, 120); if (!name) bad('Test nomini yozing');
  const g = parseInt(b.grade, 10); if (!(g >= 1 && g <= 11)) bad('Sinfni tanlang');
  const raw = Array.isArray(b.qs) ? b.qs : []; if (raw.length < 5 || raw.length > 50) bad(`Savollar soni 5 tadan 50 tagacha bo‘lishi kerak (${raw.length} ta)`);
  const qs = raw.map((x, i) => {
    const at = `${i + 1}-savol`;
    const q = String(x.q ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 3000), img = x.img ? String(x.img) : '';
    if (img && !mediaOk(img)) bad(`${at}: rasmi topilmadi`); if (!q && !img) bad(`${at}: matni yo‘q`);
    const o = (Array.isArray(x.o) ? x.o : []).map(v => typeof v === 'string' ? { t: v } : (v || {}));
    if (o.length < 2 || o.length > 5) bad(`${at}: javob variantlari to‘liq emas`);
    const ot = o.map(v => str(v.t, 300)), oi = o.map(v => v.i ? String(v.i) : '');
    oi.forEach((id, k) => { if (id && !mediaOk(id)) bad(`${at}: ${'ABCDE'[k]} variant rasmi topilmadi`); if (!id && !ot[k]) bad(`${at}: ${'ABCDE'[k]} variant bo‘sh`); });
    const a = String(x.a || '').toUpperCase(), ai = 'ABCDE'.indexOf(a); if (ai < 0 || ai >= o.length) bad(`${at}: to‘g‘ri javob ko‘rsatilmagan`);
    return { q, img, o: ot, oi, a, fix: x.fix ? 1 : 0, pid: +x.pid || 0 };
  });
  const nv = Math.min(4, Math.max(1, parseInt(b.nvar, 10) || 1));
  const seed = crypto.randomInt(1, 2 ** 31);
  // Variantlar: bazadan tuzilgan testda har o'rin uchun o'sha mavzu va o'sha darajadagi BOSHQA misol olinadi
  // (o'rni almashtirilgan nusxa emas). Bazada yetarli misol bo'lmagan o'rinlar uchun eski usul (o'rin almashtirish) va ogohlantirish.
  const data = { A: { qs } }; const short = [];
  const fromBank = b.kind !== 'paket' && qs.some(q => q.pid);
  if (fromBank) {
    const used = new Set(qs.map(q => q.pid).filter(Boolean));
    const meta = Object.fromEntries(all(`SELECT id,topic,level,img,o,fam FROM probs WHERE id IN (${inList([...used])})`, ...used).map(r => [r.id, { topic: r.topic, level: r.level, fam: r.fam || '', pic: !!r.img || /"i":"[0-9a-f]/.test(r.o) }]));
    if (!canTF(u) && Object.values(meta).some(m => PB_LOCKED(m.topic))) bad('Testda qulf ostidagi tanqidiy fikrlash masalalari bor — ularni faqat CEO va jamoa sardori qo‘shadi');
    for (let k = 1; k < nv; k++) {
      const r = rnd(seed + k * 7919), vq = qs.map((q, i) => {
        const m = q.pid && meta[q.pid]; if (!m) return null;
        // egizagi bor misol: shu oilaning (k+1)-varianti — hamma variantda bir xil misol, faqat sonlari boshqa
        const tw = m.fam ? one('SELECT * FROM probs WHERE active=1 AND fam=? AND vn=?', m.fam, k + 1) : null;
        const cand = tw ? [] : m.fam ? [] : all("SELECT * FROM probs WHERE active=1 AND topic=? AND level=? AND (fam='' OR fam IS NULL)", m.topic, m.level).map(probRow).filter(p => !used.has(p.id) && p.pic === m.pic);
        const pick = tw && !used.has(tw.id) ? probRow(tw) : cand.length ? shuffle(cand, r)[0] : null; if (!pick) { short.push({ v: VARS[k], i: i + 1, topic: PB_TOPIC[m.topic]?.name || m.topic }); return null; }
        used.add(pick.id);
        const o = pick.o.map(v => v.t || ''), oi = pick.o.map(v => v.i || '');
        const p = pick.fix ? [...o.keys()] : shuffle([...o.keys()], r);
        return { q: pick.q, img: pick.img, o: p.map(j => o[j]), oi: p.map(j => oi[j]), a: 'ABCDE'[p.indexOf('ABCDE'.indexOf(pick.a))], fix: pick.fix ? 1 : 0, pid: pick.id };
      });
      // topilmagan o'rinlar: 1-variantdagi misolning o'zi, variantlari aralashtirilgan
      const fb = makeVariant(qs, seed + k * 7919 + 1);
      data[VARS[k]] = { qs: vq.map((x, i) => x || { ...qs[i], ...(() => { const f = fb.find(y => y.q === qs[i].q && y.img === qs[i].img); return f ? { o: f.o, oi: f.oi, a: f.a } : {}; })() }) };
    }
  } else for (let k = 1; k < nv; k++) data[VARS[k]] = { qs: makeVariant(qs, seed + k * 7919) };
  const keys = Object.fromEntries(Object.entries(data).map(([v, x]) => [v, x.qs.map(q => q.a).join('')]));
  const nopt = Math.max(4, ...qs.map(q => q.o.length)), kind = b.kind === 'paket' ? 'paket' : 'baza';
  const r = run('INSERT INTO tbank(name,grade,qn,nopt,data,keys,by,at,kind) VALUES(?,?,?,?,?,?,?,?,?)', name, g, qs.length, nopt, JSON.stringify(data), JSON.stringify(keys), u.id, now(), kind);
  log(u.id, 'test.bazaga', { name, grade: g, variantlar: nv, savol: qs.length, turi: kind, yetmadi: short.length });
  return { id: Number(r.lastInsertRowid), short };
};
// tayyor PDF test: kitobcha PDFning o'zi saqlanadi, kalit PDFdan o'qiladi yoki qo'lda belgilanadi
const cleanKey = (k, qn, nopt) => { const s = String(k || '').toUpperCase().replace(/[^A-E]/g, ''); if (s.length !== qn) bad(`Kalit to‘liq emas: ${s.length} / ${qn} ta javob belgilangan`); if ([...s].some(c => 'ABCDE'.indexOf(c) >= nopt)) bad(`Kalitda ${'ABCDE'[nopt - 1]} dan keyingi harf bor`); return s; };
const bankUsed = id => !!one('SELECT 1 FROM tlinks WHERE bank_id=?', id);
A['bank.pdf'] = (u, b) => {
  need(canKey(u), 'Test yuklash uchun kalit huquqi kerak');
  if (!mediaOk(b.pdf) || mediaType(b.pdf) !== 'application/pdf') bad('PDF fayl yuklanmagan');
  if (b.bank_id) { // mavjud PDF testga yangi variant
    const r = one('SELECT * FROM tbank WHERE id=?', +b.bank_id); if (!r || r.kind !== 'pdf') bad('Test topilmadi');
    if (bankUsed(r.id)) bad('Bu test imtihonga berilgan. Variant qo‘shish uchun avval imtihondan olib tashlang');
    const data = JSON.parse(r.data), keys = JSON.parse(r.keys); const v = VARS.find(x => !data[x]); if (!v) bad('Ko‘pi bilan 4 ta variant bo‘ladi');
    data[v] = { pdf: b.pdf }; keys[v] = cleanKey(b.key, r.qn, r.nopt);
    run('UPDATE tbank SET data=?,keys=? WHERE id=?', JSON.stringify(data), JSON.stringify(keys), r.id);
    log(u.id, 'test.variant', { name: r.name, variant: VARS.indexOf(v) + 1 }); return { id: r.id, variant: v };
  }
  const name = str(b.name, 120); if (!name) bad('Test nomini yozing');
  const g = parseInt(b.grade, 10); if (!(g >= 1 && g <= 11)) bad('Sinfni tanlang');
  const qn = parseInt(b.qn, 10); if (!(qn >= 5 && qn <= 50)) bad('Savollar soni 5 tadan 50 tagacha bo‘lishi kerak');
  const nopt = parseInt(b.nopt, 10) === 5 ? 5 : 4;
  const key = cleanKey(b.key, qn, nopt);
  const r = run('INSERT INTO tbank(name,grade,qn,nopt,data,keys,by,at,kind) VALUES(?,?,?,?,?,?,?,?,?)', name, g, qn, nopt, JSON.stringify({ A: { pdf: b.pdf } }), JSON.stringify({ A: key }), u.id, now(), 'pdf');
  log(u.id, 'test.bazaga', { name, grade: g, savol: qn, turi: 'pdf' });
  return { id: Number(r.lastInsertRowid) };
};
A['bank.weights'] = (u, b) => {
  need(canKey(u), 'Ballarni faqat CEO yoki kalit huquqi bor a‘zo o‘zgartiradi');
  const r = one('SELECT * FROM tbank WHERE id=?', +b.id); if (!r) bad('Test topilmadi');
  if (bankUsed(r.id)) bad('Bu test imtihonga berilgan. Ballarni o‘zgartirish uchun avval imtihondan olib tashlang');
  const w = b.reset ? defW(r.qn) : cleanW((Array.isArray(b.w) ? b.w : []).map(Number), r.qn); if (!w) bad('Ballar yig‘indisi 100 bo‘lishi kerak');
  run('UPDATE tbank SET w=? WHERE id=?', JSON.stringify(w), r.id); log(u.id, 'test.ballar', { name: r.name, w }); return { w };
};
A['bank.key'] = (u, b) => {
  need(canKey(u), 'Kalitni faqat CEO yoki kalit huquqi bor a‘zo o‘zgartiradi');
  const r = one('SELECT * FROM tbank WHERE id=?', +b.id); if (!r) bad('Test topilmadi'); if (r.kind !== 'pdf') bad('Bu testning kaliti savollardan olinadi');
  if (bankUsed(r.id)) bad('Bu test imtihonga berilgan. Kalitni o‘zgartirish uchun avval imtihondan olib tashlang');
  const keys = JSON.parse(r.keys), v = varOf(b.variant) || 'A'; if (!keys[v]) bad('Variant topilmadi');
  const old = keys[v]; keys[v] = cleanKey(b.key, r.qn, r.nopt);
  run('UPDATE tbank SET keys=? WHERE id=?', JSON.stringify(keys), r.id); log(u.id, 'test.kalit', { name: r.name, variant: VARS.indexOf(v) + 1, old, new: keys[v] }); return {};
};

A['result.save'] = (u, b) => {
  need(can(u, 'kiritish'));
  const t = one('SELECT * FROM tests WHERE id=?', b.test_id); if (!t) bad('Sinov topilmadi');
  const s = one('SELECT s.id,c.grade,c.school_id FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=?', b.student_id); if (!s) bad('O‘quvchi topilmadi');
  const old = one('SELECT * FROM results WHERE test_id=? AND student_id=?', t.id, s.id);
  if (old && old.entered_by !== u.id) need(can(u, 'tuzatish'), 'Bu natijani boshqa a‘zo kiritgan. Tuzatish huquqi kerak');
  if (announced(t.id, s.school_id)) need(can(u, 'tuzatish'), 'Maktab natijalari e‘lon qilingan. Tuzatish huquqi kerak');
  const absent = b.absent ? 1 : 0;
  const mode = ['harf', 'ball'].includes(b.mode) ? b.mode : 'belgi';
  const variant = varOf(b.variant);
  if (variant && variant !== 'A' && !keyFor(t.id, s.grade, variant)) bad(`${s.grade}-sinf uchun ${variant} variant kaliti yo‘q`);
  let sc;
  const t100 = t.scoring === '100';
  if (absent) sc = { answers: '', bits: '', score: 0, qn: t100 ? 100 : 20, ok: null, nq: null };
  else if (mode === 'ball') { // faqat to'g'ri javoblar soni ma'lum (qo'lda hisoblangan varaqlar) — 100 ballikda ball ulush bo'yicha
    const qn = keyFor(t.id, s.grade, variant)?.length || 20; const v = parseInt(b.score, 10);
    if (!(v >= 0 && v <= qn)) bad(`To‘g‘ri javoblar soni 0 dan ${qn} gacha bo‘lishi kerak`);
    sc = t100 ? { answers: '', bits: '', score: ballOfCount(v, qn), qn: 100, ok: v, nq: qn } : { answers: '', bits: '', score: v, qn, ok: v, nq: qn };
  } else sc = score(t.id, s.grade, mode, b.answers, b.bits, variant);
  run(`INSERT INTO results(test_id,student_id,absent,mode,answers,bits,score,qn,entered_by,at,variant,ok,nq) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(test_id,student_id) DO UPDATE SET absent=excluded.absent,mode=excluded.mode,answers=excluded.answers,bits=excluded.bits,
    score=excluded.score,qn=excluded.qn,entered_by=excluded.entered_by,at=excluded.at,variant=excluded.variant,ok=excluded.ok,nq=excluded.nq`,
    t.id, s.id, absent, mode, sc.answers, sc.bits, sc.score, sc.qn, u.id, now(), absent ? '' : variant, sc.ok ?? null, sc.nq ?? null);
  if (old) log(u.id, 'natija.tuzatish', { student_id: s.id, test_id: t.id, old: { absent: old.absent, score: old.score, bits: old.bits, answers: old.answers }, new: { absent, ...sc } });
  else log(u.id, 'natija.kiritish', { student_id: s.id, test_id: t.id, absent, score: sc.score, ...(b.src === 'skaner' ? { skaner: 1 } : {}) });
  return { score: sc.score, qn: sc.qn, ok: sc.ok ?? null };
};
// Maktab yoki sinfda natijasi hali kiritilmagan hamma bolani bir bosishda "kelmadi" qilish
A['results.absentRest'] = (u, b) => {
  need(can(u, 'kiritish'));
  const t = one('SELECT * FROM tests WHERE id=?', b.test_id); if (!t) bad('Sinov topilmadi');
  const cid = +b.class_id || 0, sid = +b.school_id || 0; if (!cid && !sid) bad('Maktab yoki sinf tanlanmagan');
  let sc = null; try { sc = t.scope ? JSON.parse(t.scope) : null; } catch (e) { }
  const list = all(`SELECT s.id,c.school_id,c.id cid FROM students s JOIN classes c ON c.id=s.class_id
    WHERE s.active=1 AND ${cid ? 'c.id=?' : 'c.school_id=?'}
    AND NOT EXISTS (SELECT 1 FROM results r WHERE r.test_id=? AND r.student_id=s.id)`, cid || sid, t.id)
    .filter(x => !sc || sc.s.includes(x.school_id) || sc.c.includes(x.cid)); // imtihon qamrovidan tashqaridagilar "kelmadi" bo'lmaydi
  if (!list.length) return { n: 0 };
  if (announced(t.id, list[0].school_id)) need(can(u, 'tuzatish'), 'Maktab natijalari e‘lon qilingan. Tuzatish huquqi kerak');
  tx(() => {
    for (const s of list) run(`INSERT INTO results(test_id,student_id,absent,mode,answers,bits,score,qn,entered_by,at) VALUES(?,?,1,'belgi','','',0,?,?,?)
      ON CONFLICT(test_id,student_id) DO NOTHING`, t.id, s.id, t.scoring === '100' ? 100 : 20, u.id, now());
  });
  log(u.id, 'natija.kelmadi_hammasi', { test_id: t.id, school_id: sid || list[0].school_id, class_id: cid || null, soni: list.length });
  return { n: list.length };
};
A['result.delete'] = (u, b) => {
  const old = one('SELECT * FROM results WHERE test_id=? AND student_id=?', b.test_id, b.student_id); if (!old) return {};
  need(can(u, 'tuzatish') || (old.entered_by === u.id && can(u, 'kiritish')));
  const sc = schoolOfStudent(old.student_id); if (announced(old.test_id, sc)) need(can(u, 'tuzatish'), 'Maktab natijalari e‘lon qilingan. Tuzatish huquqi kerak');
  const si = studentInfo(old.student_id), tn = one('SELECT name FROM tests WHERE id=?', old.test_id)?.name || '';
  tx(() => { toTrash(u, 'natija', old.id, si ? si.name : 'O‘quvchi', `${tn} · ${old.absent ? 'kelmadi' : old.score + ' ball'}`, sc, { results: [old] }); run('DELETE FROM results WHERE id=?', old.id); });
  log(u.id, 'natija.ochirish', { student_id: old.student_id, test_id: old.test_id, old: { absent: old.absent, score: old.score } }); return {};
};
A['results.import'] = (u, b) => { // bulk import (e.g. from the temporary entry page)
  need(u.role === 'ceo');
  const rows = Array.isArray(b.rows) ? b.rows : [];
  let ok = 0; const miss = [];
  tx(() => {
    for (const r of rows) {
      const st = all(`SELECT s.id,s.name FROM students s JOIN classes c ON c.id=s.class_id JOIN schools sc ON sc.id=c.school_id
        WHERE sc.num=? AND c.name=? AND s.active=1`, r.school, clsName(r.cls)).find(x => nameKey(x.name) === nameKey(str(r.name, 120).split(' ').slice(0, 2).join(' ')));
      if (!st) { miss.push(r.name + ' (' + r.school + '-maktab, ' + r.cls + ')'); continue; }
      A['result.save'](u, { test_id: b.test_id, student_id: st.id, absent: r.absent, mode: r.mode, bits: r.bits, answers: r.answers, score: r.score }); ok++;
    }
  });
  return { ok, miss };
};

A['approve'] = (u, b) => tx(() => {
  need(u.role === 'ceo' || perms(u).sardor, 'Faqat CEO va jamoa sardori tasdiqlaydi');
  b.school_id = +b.school_id || 0; if (!one('SELECT 1 FROM tests WHERE id=?', +b.test_id)) bad('Sinov topilmadi');
  if (b.school_id === 0) { // finishing the whole test needs every school with results announced
    const DSc = demoIds().school; const pend = all(`SELECT DISTINCT c.school_id id FROM results r JOIN students s ON s.id=r.student_id JOIN classes c ON c.id=s.class_id WHERE r.test_id=?`, b.test_id).filter(x => x.id !== DSc && !announced(b.test_id, x.id));
    if (pend.length) bad('Avval hamma maktab natijalari e‘lon qilinishi kerak');
  }
  run('INSERT OR IGNORE INTO approvals(test_id,school_id,user_id,at) VALUES(?,?,?,?)', b.test_id, b.school_id, u.id, now());
  let st = approvedState(b.test_id, b.school_id);
  if (st.ceo && st.sardor && !st.done) { run('INSERT OR IGNORE INTO announcements(test_id,school_id,at) VALUES(?,?,?)', b.test_id, b.school_id, now()); st = approvedState(b.test_id, b.school_id); }
  if (b.school_id === 0 && st.done) { run("UPDATE tests SET status='yakunlandi' WHERE id=?", b.test_id); assignCerts(b.test_id); }
  if (b.school_id && st.done) { assignCerts(b.test_id, b.school_id); notifyAnnounce(b.test_id, b.school_id); }
  log(u.id, b.school_id ? 'elon.tasdiq' : 'yakunlash.tasdiq', { test_id: b.test_id, school_id: b.school_id, done: st.done });
  return st;
});
A['unapprove'] = (u, b) => tx(() => {
  need(u.role === 'ceo' || perms(u).sardor); b.school_id = +b.school_id || 0;
  run('DELETE FROM approvals WHERE test_id=? AND school_id=? AND user_id=?', b.test_id, b.school_id, u.id);
  if (u.role === 'ceo' && b.school_id) {
    // e'lon bekor qilinsa, shu maktab uchun berilgan sertifikatlar daftarda "bekor qilingan" bo'ladi (o'chib ketmaydi)
    const codes = all('SELECT code FROM certificates WHERE test_id=? AND student_id IN (SELECT s.id FROM students s JOIN classes c ON c.id=s.class_id WHERE c.school_id=?)', b.test_id, b.school_id).map(r => r.code);
    for (const c of codes) { logCert(c); run("UPDATE cert_log SET status='bekor',status_at=?,reason=?,status_by=? WHERE code=? AND status=''", now(), 'Maktab natijalari e’loni bekor qilindi', u.id, c); }
    if (codes.length) log(u.id, 'sertifikat.bekor', { soni: codes.length, test_id: b.test_id, school_id: b.school_id, reason: 'Maktab natijalari e’loni bekor qilindi' });
    run('DELETE FROM certificates WHERE test_id=? AND student_id IN (SELECT s.id FROM students s JOIN classes c ON c.id=s.class_id WHERE c.school_id=?)', b.test_id, b.school_id);
  }
  if (u.role === 'ceo') { run('DELETE FROM announcements WHERE test_id=? AND school_id=?', b.test_id, b.school_id); if (b.school_id === 0) run("UPDATE tests SET status='tekshiruv' WHERE id=?", b.test_id); }
  log(u.id, 'tasdiq.bekor', { test_id: b.test_id, school_id: b.school_id }); return approvedState(b.test_id, b.school_id);
});

// PINs: only the CEO issues; list is visible with the 'pinlar' right, PIN digits with 'pin_korish'
function pinTargets() {
  const users = all('SELECT id,role,name,phone,pin,pin_at,school_id,class_id,active,last_login,chiqdi FROM users WHERE role!=\'ceo\' ORDER BY id');
  const list = [];
  // tezlik (9-band): har maktab/sinf uchun butun ro'yxatni qidirmasdan — oldindan jadval (birinchi topilgani, avvalgidek)
  const dirBy = new Map(), rahBy = new Map(), otaBy = new Map();
  for (const x of users) if (x.active) { if (x.role === 'direktor' && !dirBy.has(x.school_id)) dirBy.set(x.school_id, x); else if (x.role === 'rahbar' && !rahBy.has(x.class_id)) rahBy.set(x.class_id, x); else if (x.role === 'ota') { const p = phone9(x.phone); if (p && !otaBy.has(p)) otaBy.set(p, x); } }
  for (const s of all('SELECT * FROM schools ORDER BY num')) {
    const us = dirBy.get(s.id);
    list.push({ kind: 'direktor', ref: s.id, school_id: s.id, name: s.director_name || (mkNum(s.num) + ' direktori'), phone: s.director_phone, user: us || null });
  }
  for (const c of all('SELECT c.*,s.num FROM classes c JOIN schools s ON s.id=c.school_id ORDER BY s.num,c.grade,c.name')) {
    const us = rahBy.get(c.id);
    list.push({ kind: 'rahbar', ref: c.id, school_id: c.school_id, class_id: c.id, name: c.teacher_name || (mkNum(c.num) + ' ' + c.name + ' sinf rahbari'), phone: c.teacher_phone, user: us || null });
  }
  const byPhone = {};
  for (const s of all('SELECT s.id,s.name,s.phone,s.class_id,c.school_id,c.name cls FROM students s JOIN classes c ON c.id=s.class_id WHERE s.active=1')) {
    const p = phone9(s.phone);
    if (!p) { list.push({ kind: 'ota', ref: 'no' + s.id, school_id: s.school_id, class_id: s.class_id, name: s.name + ' ota-onasi', phone: '', kids: [s.name], user: null }); continue; }
    (byPhone[p] ||= { kind: 'ota', ref: p, school_id: s.school_id, class_id: s.class_id, name: '', phone: p, kids: [] }).kids.push(s.name);
  }
  for (const s of all('SELECT sp.phone,s.name,s.class_id,c.school_id FROM student_phones sp JOIN students s ON s.id=sp.student_id JOIN classes c ON c.id=s.class_id WHERE s.active=1')) {
    const o = (byPhone[s.phone] ||= { kind: 'ota', ref: s.phone, school_id: s.school_id, class_id: s.class_id, name: '', phone: s.phone, kids: [] });
    if (!o.kids.includes(s.name)) o.kids.push(s.name);
  }
  for (const [p, o] of Object.entries(byPhone)) { o.name = o.kids.join(', ') + ' ota-onasi'; o.user = otaBy.get(p) || null; list.push(o); }
  for (const t of users.filter(x => x.role === 'jamoa' && x.active)) list.push({ kind: 'jamoa', ref: t.id, name: t.name, phone: t.phone, user: t });
  return list;
}
// Bitta PIN egasi (pinTargets() dagi bilan aynan bir xil ko'rinishda), butun bazani o'qimasdan
function pinTarget(kind, ref) {
  if (kind === 'direktor') {
    const s = one('SELECT * FROM schools WHERE id=?', +ref); if (!s) return null;
    const us = one("SELECT id,role,name,phone,pin,pin_at,school_id,class_id,active,last_login,chiqdi FROM users WHERE role='direktor' AND school_id=? AND active=1 ORDER BY id LIMIT 1", s.id);
    return { kind: 'direktor', ref: s.id, school_id: s.id, name: s.director_name || (mkNum(s.num) + ' direktori'), phone: s.director_phone, user: us || null };
  }
  if (kind === 'rahbar') {
    const c = one('SELECT c.*,s.num FROM classes c JOIN schools s ON s.id=c.school_id WHERE c.id=?', +ref); if (!c) return null;
    const us = one("SELECT id,role,name,phone,pin,pin_at,school_id,class_id,active,last_login,chiqdi FROM users WHERE role='rahbar' AND class_id=? AND active=1 ORDER BY id LIMIT 1", c.id);
    return { kind: 'rahbar', ref: c.id, school_id: c.school_id, class_id: c.id, name: c.teacher_name || (mkNum(c.num) + ' ' + c.name + ' sinf rahbari'), phone: c.teacher_phone, user: us || null };
  }
  if (kind === 'ota') {
    const m = /^no(\d+)$/.exec(String(ref));
    if (m) { const s = one('SELECT s.id,s.name,s.class_id,c.school_id FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=? AND s.active=1', +m[1]); return s ? { kind: 'ota', ref: 'no' + s.id, school_id: s.school_id, class_id: s.class_id, name: s.name + ' ota-onasi', phone: '', kids: [s.name], user: null } : null; }
    const p = phone9(ref); if (!p || p !== String(ref)) return null;
    const kids = all('SELECT s.id,s.name,s.class_id,c.school_id FROM students s JOIN classes c ON c.id=s.class_id WHERE s.active=1 AND (s.phone=? OR s.id IN (SELECT student_id FROM student_phones WHERE phone=?)) ORDER BY (s.phone=?) DESC, s.id', p, p, p);
    if (!kids.length) return null;
    const us = one("SELECT id,role,name,phone,pin,pin_at,school_id,class_id,active,last_login,chiqdi FROM users WHERE +role='ota' AND active=1 AND phone=? ORDER BY id LIMIT 1", p);
    const names = [...new Set(kids.map(k => k.name))];
    return { kind: 'ota', ref: p, school_id: kids[0].school_id, class_id: kids[0].class_id, name: names.join(', ') + ' ota-onasi', phone: p, kids: names, user: us || null };
  }
  if (kind === 'jamoa') {
    const t = one("SELECT id,role,name,phone,pin,pin_at,school_id,class_id,active,last_login,chiqdi FROM users WHERE id=? AND role='jamoa' AND active=1", +ref);
    return t ? { kind: 'jamoa', ref: t.id, name: t.name, phone: t.phone, user: t } : null;
  }
  if (kind === 'tekshiruvchi') {
    const t = one("SELECT id,role,name,phone,pin,pin_at,school_id,class_id,active,last_login,chiqdi FROM users WHERE id=? AND role='tekshiruvchi' AND active=1", +ref);
    return t ? { kind: 'tekshiruvchi', ref: t.id, name: t.name, phone: t.phone, user: t } : null;
  }
  return null;
}
// Bitta telefon raqamining hamma PIN egalari (direktor, sinf rahbari, ota-ona, jamoa) — Telegram bot uchun
function pinTargetsOfPhone(p) {
  p = phone9(p); if (!p) return [];
  const out = [];
  for (const s of all('SELECT id FROM schools WHERE director_phone=? ORDER BY num', p)) out.push(pinTarget('direktor', s.id));
  for (const c of all('SELECT c.id FROM classes c JOIN schools s ON s.id=c.school_id WHERE c.teacher_phone=? ORDER BY s.num,c.grade,c.name', p)) out.push(pinTarget('rahbar', c.id));
  out.push(pinTarget('ota', p));
  for (const t of all("SELECT id FROM users WHERE +role='jamoa' AND active=1 AND phone=?", p)) out.push(pinTarget('jamoa', t.id));
  for (const t of all("SELECT id FROM users WHERE +role='tekshiruvchi' AND active=1 AND phone=?", p)) out.push(pinTarget('tekshiruvchi', t.id));
  return out.filter(Boolean);
}
A['pins'] = (u, b) => {
  if (u.role === 'direktor') { // direktor: faqat o'z maktabidagi sinf rahbarlari
    return { list: pinTargets().filter(x => x.kind === 'rahbar' && x.school_id === u.school_id).map(x => ({ ...x, user: x.user ? { id: x.user.id, pin: x.user.pin ? '••••••' : '', pin_at: x.user.pin_at, last_login: x.user.last_login, ...saytda(x.user) } : null })) };
  }
  need(can(u, 'pinlar'));
  const show = can(u, 'pin_korish'), DS = demoIds().school;
  // 'pin_korish' huquqi borga (CEO'ga doim) PIN raqamlari ko'rinadi; eski ko'rinishdagi PIN egasi kirguncha yulduzcha bo'lib turadi
  const korin = x => ({ ...x, user: x.user ? { id: x.user.id, pin: x.user.pin ? (show && pinOchir(x.user.pin)) || '••••••' : '', pin_at: x.user.pin_at, last_login: x.user.last_login, ...saytda(x.user) } : null });
  let l = pinTargets().filter(x => !DS || x.school_id !== DS);
  if (!(b && b.sah)) return { list: l.map(korin) }; // avvalgi ko'rinish: butun ro'yxat (eski sahifa uchun saqlanadi)
  // SAHIFALAB (01.12.2026, miqyos): ro'yxat turi, maktab, PIN bor/yo'q va qidiruv bo'yicha serverda saralanadi; sahifaga faqat so'ralgan bo'lak boradi.
  // Hisob (nechta berilgan, nechta berilmagan, har turda nechta kutmoqda) ham shu yerda — sahifa hech narsani o'zi sanamaydi.
  const bor = x => !!(x.user && x.user.pin), bersa = x => !!(x.phone || x.kind === 'jamoa'), nrm = s => String(s || '').toLowerCase().replace(/[‘’ʻʼ']/g, '').trim();
  const son = {}; for (const x of l) { const o = son[x.kind] ||= { yoq: 0 }; if (!bor(x) && bersa(x)) o.yoq++; }
  const kind = ['direktor', 'rahbar', 'ota', 'jamoa'].includes(b.kind) ? b.kind : 'ota', sid = +b.school_id || 0, q = nrm(String(b.q || '').slice(0, 80));
  l = l.filter(x => x.kind === kind && (!sid || x.school_id === sid) && (!q || nrm(x.name + ' ' + (x.phone || '') + ' ' + (x.kids || []).join(' ')).includes(q)));
  const has = l.filter(bor), no = l.filter(x => !bor(x)).sort((x, y) => (!x.phone) - (!y.phone)), view = b.holat === 'yes' ? has : no;
  const off = Math.max(0, Math.floor(+b.off) || 0), lim = Math.max(1, Math.min(5000, Math.floor(+b.lim) || 80));
  return { sah: 1, list: view.slice(off, off + lim).map(korin), jami: view.length, bor: has.length, yoq: no.length, beriladi: no.filter(bersa).length, son };
};
// PIN KODLAR SAHIFASI (03.12.2026, Siroj): hamma rol BITTA ro'yxatda, tartib maktab → direktor → sinf → sinf rahbari → o'quvchilar.
// Ota-ona o'rniga O'QUVCHI ko'rsatiladi ("bizga muhimi o'quvchi"): qator = o'quvchi, uning kirish raqami (ota-onasi telefoni) va o'sha raqamning PIN'i.
// Bitta raqamda bir necha farzand bo'lsa, har biri o'z qatorida, "aka" maydonida qolganlari (PIN bitta). Sana, holat va saralash serverda.
A['pin.royxat'] = (u, b) => {
  need(can(u, 'pinlar'));
  b = b || {};
  const show = can(u, 'pin_korish'), DS = demoIds().school;
  const uo = x => x ? { id: x.id, pin: x.pin ? (show && pinOchir(x.pin)) || '••••••' : '', pin_at: x.pin_at || '', last_login: x.last_login || '', ...saytda(x) } : null;
  const T = pinTargets(), otaBy = new Map(); for (const t of T) if (t.kind === 'ota' && t.phone) otaBy.set(t.phone, t);
  const cls = new Map(all('SELECT id,name,grade FROM classes').map(c => [c.id, c])), sch = new Map(all('SELECT id,num FROM schools').map(s => [s.id, s]));
  const rows = [];
  for (const t of T) {
    if (t.kind === 'ota' || (DS && t.school_id === DS)) continue;
    rows.push({ kind: t.kind, ref: t.ref, name: t.name, school_id: t.school_id || 0, class_id: t.class_id || 0, kir: [{ kind: t.kind, ref: t.ref, phone: t.phone || '', user: uo(t.user) }] });
  }
  const tels = new Map(); for (const r of all('SELECT student_id,phone FROM student_phones')) (tels.get(r.student_id) || tels.set(r.student_id, []).get(r.student_id)).push(r.phone);
  const kidsBy = new Map();
  const studs = all('SELECT s.id,s.name,s.phone,s.class_id,c.school_id FROM students s JOIN classes c ON c.id=s.class_id WHERE s.active=1');
  for (const s of studs) { s.ph = [...new Set([phone9(s.phone), ...(tels.get(s.id) || [])].filter(Boolean))]; for (const p of s.ph) (kidsBy.get(p) || kidsBy.set(p, []).get(p)).push(s.name); }
  for (const s of studs) {
    if (DS && s.school_id === DS) continue;
    const kir = s.ph.map(p => { const t = otaBy.get(p); return { kind: 'ota', ref: p, phone: p, user: uo(t && t.user) }; });
    const aka = [...new Set(s.ph.flatMap(p => kidsBy.get(p) || []))].filter(n => n !== s.name);
    rows.push({ kind: 'oquvchi', ref: s.id, name: s.name, school_id: s.school_id, class_id: s.class_id, kir, aka });
  }
  const bor = r => r.kir.some(k => k.user && k.user.pin), pAt = r => r.kir.reduce((m, k) => k.user && k.user.pin && k.user.pin_at > m ? k.user.pin_at : m, ''),
    onl = r => r.kir.some(k => k.user && k.user.onl), kAt = r => r.kir.reduce((m, k) => k.user && k.user.last_login > m ? k.user.last_login : m, '');
  for (const r of rows) { const c = cls.get(r.class_id); r.sinf = c ? c.name : ''; r.grade = c ? c.grade : 0; r.num = (sch.get(r.school_id) || {}).num || 0; r.bor = bor(r); r.pin_at = pAt(r); r.onl = onl(r); r.kirgan = kAt(r); }
  // umumiy sonlar (sahifa tepasi): nechta odam PIN olgan, bugun nechta, hozir saytda
  const bugun = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10), tk = x => x ? new Date(new Date(x).getTime() + 5 * 3600e3).toISOString().slice(0, 10) : '';
  const jami = { bor: rows.filter(r => r.bor).length, bugun: rows.filter(r => r.bor && tk(r.pin_at) === bugun).length, onl: rows.filter(r => r.onl).length };
  // filtr
  const nrm = x => String(x || '').toLowerCase().replace(/[‘’ʻʼ'`]/g, '').replace(/\s+/g, ' ').trim();
  const toks = nrm(String(b.q || '').slice(0, 80)).split(' ').filter(Boolean), sid = +b.school_id || 0, cid = +b.class_id || 0, hamma = !!b.hamma;
  const mos = r => toks.every(t => {
    if (/^\d-?[a-z]$/i.test(t)) return nrm(r.sinf).replace('-', '') === t.replace('-', '');
    const d = t.replace(/[\s+\-()]/g, '');
    if (/^\d+$/.test(d)) return String(r.num) === d || (d.length >= 3 && r.kir.some(k => k.phone.includes(d.replace(/^998/, ''))));
    return nrm(r.name + ' ' + (r.aka || []).join(' ')).includes(t);
  });
  const asos = rows.filter(r => (hamma || r.bor) && (!sid || r.school_id === sid) && (!cid || r.class_id === cid) && (!toks.length || mos(r)));
  const son = { all: asos.length }; for (const r of asos) son[r.kind] = (son[r.kind] || 0) + 1;
  const rol = ['oquvchi', 'rahbar', 'direktor', 'jamoa'].includes(b.rol) ? b.rol : 'all';
  const l = rol === 'all' ? asos : asos.filter(r => r.kind === rol);
  // saralash
  const RO = { jamoa: 0, direktor: 1, rahbar: 2, oquvchi: 3 }, nm = (x, y) => x.name.localeCompare(y.name, 'uz');
  const tartib = (x, y) => ((x.kind === 'jamoa') ? 0 : 1) - ((y.kind === 'jamoa') ? 0 : 1) || x.num - y.num || x.school_id - y.school_id || ((x.kind !== 'direktor') - (y.kind !== 'direktor'))
    || x.grade - y.grade || x.sinf.localeCompare(y.sinf, 'uz', { numeric: true }) || RO[x.kind] - RO[y.kind] || nm(x, y);
  const so = { tartib, kim: nm, rol: (x, y) => RO[x.kind] - RO[y.kind] || tartib(x, y), mk: (x, y) => x.num - y.num || tartib(x, y),
    sn: (x, y) => (x.grade || 99) - (y.grade || 99) || x.sinf.localeCompare(y.sinf, 'uz', { numeric: true }) || tartib(x, y),
    olgan: (x, y) => (y.pin_at || '').localeCompare(x.pin_at || '') || nm(x, y), kirgan: (x, y) => (y.onl - x.onl) || (y.kirgan || '').localeCompare(x.kirgan || '') || nm(x, y) };
  const key = so[b.sort] ? b.sort : 'tartib', dir = b.dir === -1 ? -1 : 1;
  l.sort((x, y) => dir * so[key](x, y));
  // maktab va sinf bo'yicha sonlar (guruh sarlavhalari uchun): nechta odam, nechtasi PIN olgan
  const gs = {}, gc = {}; for (const r of rows) { if (r.kind === 'jamoa') continue; const a = gs[r.school_id] ||= [0, 0]; a[1]++; if (r.bor) a[0]++; if (r.kind === 'oquvchi') { const c = gc[r.class_id] ||= [0, 0]; c[1]++; if (r.bor) c[0]++; } }
  const off = Math.max(0, Math.floor(+b.off) || 0), lim = Math.max(1, Math.min(1000, Math.floor(+b.lim) || 200));
  return { list: l.slice(off, off + lim).map(({ num, grade, ...r }) => r), soni: l.length, son, jami, gs, gc, sort: key, dir };
};
A['pin.issue'] = (u, b) => {
  need(u.role === 'ceo' || u.role === 'direktor', 'PIN‘ni CEO yoki direktor beradi');
  const t = pinTarget(b.kind, b.ref); if (!t) bad('Topilmadi');
  if (u.role === 'direktor') need(t.kind === 'rahbar' && t.school_id === u.school_id, 'Direktor faqat o‘z maktabidagi sinf rahbarlariga PIN beradi');
  if (t.kind === 'ota' && !t.phone) bad('Ota-onaning telefon raqami kerak');
  return ensurePin(t, u.id, true);
};
// PIN faqat telefon raqami bor odamga beriladi (kod auditi, 3-band): PIN o'sha raqam bilangina ochiladi.
// PIN'i bor odamga bu yerda faqat YANGI PIN beriladi (renew), eskisi ishlamay qoladi; borini CEO "PIN'lar" ro'yxatida ko'radi.
function ensurePin(t, by, renew) {
  if (t.user && t.user.pin && !renew) return { bor: true, name: t.name, phone: t.phone, kind: t.kind, kids: t.kids };
  const ph = phone9(t.phone) || phone9(t.user && t.user.phone);
  if (!ph) bad('Avval telefon raqamini yozing: PIN faqat raqami yozilgan odamga beriladi va o‘sha raqam bilangina ochiladi');
  const pin = newPin();
  if (t.user) { run('UPDATE users SET pin=?,pin_at=?,phone=?,name=? WHERE id=?', pinH(pin), now(), ph, t.name, t.user.id); run('DELETE FROM sessions WHERE user_id=?', t.user.id); }
  else run('INSERT INTO users(role,name,phone,pin,pin_at,school_id,class_id,created_at) VALUES(?,?,?,?,?,?,?,?)', t.kind, t.name, ph, pinH(pin), now(), t.school_id || null, t.class_id || null, now());
  log(by, t.user ? 'pin.yangilash' : 'pin.berish', { kind: t.kind, name: t.name, bot: by == null });
  return { pin, name: t.name, phone: t.phone, kind: t.kind, kids: t.kids };
}
A['pin.revoke'] = (u, b) => {
  need(u.role === 'ceo' || u.role === 'direktor'); const t = one('SELECT * FROM users WHERE id=? AND role!=\'ceo\'', b.user_id); if (!t) bad('Topilmadi');
  if (u.role === 'direktor') { const c = t.role === 'rahbar' && t.class_id ? one('SELECT school_id FROM classes WHERE id=?', t.class_id) : null; need(c && c.school_id === u.school_id, 'Direktor faqat o‘z maktabidagi sinf rahbarining PIN‘ini o‘chiradi'); }
  run('UPDATE users SET pin=NULL WHERE id=?', t.id); run('DELETE FROM sessions WHERE user_id=?', t.id);
  log(u.id, 'pin.ochirish', { name: t.name, role: t.role }); return {};
};
A['team.save'] = (u, b) => {
  need(u.role === 'ceo', 'Jamoani faqat CEO boshqaradi');
  const name = fixName(b.name, 80); if (!name) bad('Ismni yozing');
  if (!phone9(b.phone)) bad('Telefon raqamini yozing: PIN faqat shu raqam bilan ochiladi');
  const p = {}; for (const k of PERMS) p[k] = !!b.perms?.[k]; p.sardor = !!b.perms?.sardor; p.kuzatuvchi = !!b.perms?.kuzatuvchi; if (p.kuzatuvchi) for (const k of KUZ_OFF) p[k] = false;
  if (b.id) { const old = one('SELECT * FROM users WHERE id=? AND role=\'jamoa\'', b.id); run('UPDATE users SET name=?,phone=?,perms=? WHERE id=?', name, phone9(b.phone), JSON.stringify(p), b.id); log(u.id, 'jamoa.huquq', { name, old: old && JSON.parse(old.perms), new: p }); return { id: b.id }; }
  const pin = newPin();
  const r = run("INSERT INTO users(role,name,phone,perms,pin,pin_at,created_at) VALUES('jamoa',?,?,?,?,?,?)", name, phone9(b.phone), JSON.stringify(p), pinH(pin), now(), now());
  log(u.id, 'jamoa.qoshish', { name, perms: p }); return { id: Number(r.lastInsertRowid), pin };
};
A['team.remove'] = (u, b) => {
  need(u.role === 'ceo'); const t = one("SELECT * FROM users WHERE id=? AND role='jamoa'", b.id); if (!t) bad('Topilmadi');
  run('UPDATE users SET active=0,pin=NULL WHERE id=?', t.id); run('DELETE FROM sessions WHERE user_id=?', t.id);
  log(u.id, 'jamoa.chiqarish', { name: t.name }); return {};
};
A['note.save'] = (u, b) => {
  need(isTeam(u)); const text = str(b.text, 2000); if (!text) bad('Izoh bo‘sh');
  if (b.id) { const n = one('SELECT * FROM notes WHERE id=?', b.id); need(n && n.user_id === u.id, 'Faqat o‘z izohingizni o‘zgartirasiz'); run('UPDATE notes SET text=?,at=? WHERE id=?', text, now(), b.id); return {}; }
  run('INSERT INTO notes(student_id,user_id,text,at) VALUES(?,?,?,?)', b.student_id, u.id, text, now()); return {};
};
A['note.summary'] = (u, b) => { need(u.role === 'ceo' || perms(u).sardor); const n = one('SELECT student_id FROM notes WHERE id=?', b.id); if (!n) bad('Izoh topilmadi'); run('UPDATE notes SET summary=0 WHERE student_id=?', n.student_id); run('UPDATE notes SET summary=1 WHERE id=?', b.id); return {}; };
// ---- O'zgarishlar tarixi: saralash (tur, kim, maktab, qidiruv) va sahifalab yuklash; mayda yozuvlarni tozalash
const AUDIT_KIND = {
  n: a => /^(natija\.|kalit\.|elon\.|yakunlash\.|sinov\.|imtihon\.|test\.|royxat\.)/.test(a),
  d: a => /(ochirish|ochirildi|chiqarish|tuzatish|bekor|tozalash|qaytarish|tiklash|almashtirildi)$/.test(a) || a === 'natija.kelmadi_hammasi',
  c: a => a.startsWith('sertifikat.'),
  p: a => /^(pin\.|jamoa\.|bot\.)/.test(a),
};
function auditRow(r) {
  let d = {}; try { d = JSON.parse(r.detail || '{}'); } catch { }
  const o = { id: r.id, at: r.at, action: r.action, user_id: r.user_id, detail: d };
  const sid = d.student_id || (r.action.startsWith('oquvchi.') ? d.id : null);
  if (sid) { const st = one('SELECT s.name,c.name cls,c.id class_id,sc.num,sc.id school_id FROM students s JOIN classes c ON c.id=s.class_id JOIN schools sc ON sc.id=c.school_id WHERE s.id=?', sid);
    if (st) Object.assign(o, { stu: st.name, cls: st.cls, class_id: st.class_id, num: st.num, school_id: st.school_id }); }
  if (!o.num && d.school_id) { const sc = one('SELECT num FROM schools WHERE id=?', d.school_id); if (sc) Object.assign(o, { num: sc.num, school_id: d.school_id }); }
  if (!o.num && d.num) o.num = d.num;
  if (d.test_id) { const t = one('SELECT name FROM tests WHERE id=?', d.test_id); if (t) o.test = t.name; }
  return o;
}
// saytning o'zi bir martalik yangilanishda yozgan texnik yozuvlar — tarixda ko'rsatilmaydi
const SYS_ACTS = ['telefon.tozalash', 'ball_tizimi.eski_imtihonlar'];
A['audit'] = (u, b) => {
  need(can(u, 'tarix'));
  const who = {}; const whoName = id => { if (!(id in who)) { const x = id ? one('SELECT name,role FROM users WHERE id=?', id) : null; who[id] = !id ? 'Sayt (avtomatik)' : x ? (x.role === 'ceo' ? 'CEO' : x.role === 'direktor' ? 'Direktor ' + (x.name || '').split(' ')[0] : x.role === 'rahbar' ? 'Ustoz ' + (x.name || '').split(' ')[0] : x.role === 'ota' ? 'Ota-ona' : (x.name || '—')) : '—'; } return who[id]; };
  if (b.student_id) return { rows: all("SELECT * FROM audit WHERE detail LIKE ? OR (action LIKE 'oquvchi.%' AND detail LIKE ?) ORDER BY id DESC LIMIT 300", '%"student_id":' + (+b.student_id) + '%', '%"id":' + (+b.student_id) + ',%').map(r => ({ ...auditRow(r), who: whoName(r.user_id) })), more: false };
  const kind = AUDIT_KIND[b.kind] || null, uid = b.user_id != null && b.user_id !== '' ? +b.user_id : null, sch = +b.school_id || 0;
  const q = String(b.q || '').toLowerCase().replace(/[`‘’'ʻʼ]/g, "'").trim();
  const DEMO_SET = demoIds().set;
  const out = []; let before = +b.before || Number.MAX_SAFE_INTEGER, scanned = 0, more = true;
  while (out.length < 120 && scanned < 6000) {
    const rows = all('SELECT * FROM audit WHERE id<? ORDER BY id DESC LIMIT 400', before); if (!rows.length) { more = false; break; }
    for (const r of rows) {
      before = r.id; scanned++;
      if (MINOR_ACTS.includes(r.action) || SYS_ACTS.includes(r.action) || (!r.user_id && !/^(sertifikat|baza|jamoa|zaxira)\./.test(r.action))) continue;
      if (DEMO_SET.has(r.user_id)) continue; // namuna kabinetdagi harakatlar tarixga chiqmaydi
      if (kind && !kind(r.action)) continue;
      if (uid != null && r.user_id !== uid) continue;
      const o = auditRow(r);
      if (sch && o.school_id !== sch) continue;
      o.who = whoName(r.user_id);
      if (q && !`${o.stu || ''} ${o.who} ${o.num ? mkNum(o.num) + '' : ''} ${o.cls || ''} ${o.detail.name || ''} ${o.detail.child || ''} ${o.test || ''} ${o.detail.code || ''}`.toLowerCase().replace(/[`‘’'ʻʼ]/g, "'").includes(q)) continue;
      out.push(o); if (out.length >= 120) break;
    }
  }
  return { rows: out, before, more };
};
// mayda yozuvlar: tugma bilan hammasi, avtomatik — 90 kundan eskilari. Muhim yozuvlar hech qachon o'chirilmaydi
A['audit.clean'] = u => { need(u.role === 'ceo', 'Tarixni faqat CEO tozalaydi'); const n = run(`DELETE FROM audit WHERE action IN (${MINOR_ACTS.map(() => '?').join(',')})`, ...MINOR_ACTS).changes; return { n }; };
A['audit.minor'] = u => { need(u.role === 'ceo'); return { n: one(`SELECT count(*) n FROM audit WHERE action IN (${MINOR_ACTS.map(() => '?').join(',')})`, ...MINOR_ACTS).n }; };
setInterval(() => { try { run(`DELETE FROM audit WHERE at<? AND action IN (${MINOR_ACTS.map(() => '?').join(',')})`, new Date(Date.now() - 90 * 864e5).toISOString(), ...MINOR_ACTS); } catch (e) { } }, 12 * 36e5);


module.exports = { bankUsed, ensurePin, pinTarget, pinTargetsOfPhone };
