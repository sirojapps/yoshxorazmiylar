'use strict';
// MODUL: 07-tekshiruvchi. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const fs = require('node:fs');
const path = require('node:path');
const { PUBLIC, db } = require('./00-bosh');
const { all, log, migrate, now, one, run, tx } = require('./01-baza-sxema');
const { bad, ceoRow, fixName, need, newPin, phone9, pinH, str } = require('./02-yordamchi');
const { A, canKey, inList, toTrash } = require('./05-maktab-sinf-oquvchi');
const { DARS_MAVZU, PB_KIND, PB_LOCKED, PB_TOPIC, PB_TOPICS, canTF, cleanProb, dmOchiq, famOf, pbAddSrcCounts, pbScope, probNsig, probRow, probSig } = require('./06-misollar-bazasi');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const setSet = (...a) => require('./09-ota-ona-sozlama').setSet(...a);
const siteUrl = (...a) => require('./09-ota-ona-sozlama').siteUrl(...a);
const notifyUsers = (...a) => require('./11-telegram-bot').notifyUsers(...a);
const liveSend = (...a) => require('./25-kirish-sessiya').liveSend(...a);
const saytda = (...a) => require('./25-kirish-sessiya').saytda(...a);
// ================= TEKSHIRUVCHI (metodist, 25.11.2026): faqat misollar bazasi va darslarni ko'radi, izoh yozadi.
// O'quvchi, maktab, telefon, to'lov — hech narsa unga yuborilmaydi (state bo'sh, faqat tk.* amallari ochiq).
// Izohlar CEO'ga Telegram orqali boradi; CEO javob yozadi, tekshiruvchi javobni kabinetida ko'radi.
migrate('2026-11-25-01-tekshiruvchi', () => {
  db.exec(`CREATE TABLE IF NOT EXISTS tk_izoh(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, ref TEXT NOT NULL, nom TEXT DEFAULT '', tur TEXT DEFAULT '', matn TEXT NOT NULL,
    at TEXT, javob TEXT DEFAULT '', javob_at TEXT, javob_seen INTEGER DEFAULT 0, ceo_seen INTEGER DEFAULT 0, UNIQUE(user_id,ref));
  CREATE TABLE IF NOT EXISTS tk_ok(user_id INTEGER NOT NULL, ref TEXT NOT NULL, at TEXT, PRIMARY KEY(user_id,ref));`);
  return {};
});
const isTk = u => u.role === 'tekshiruvchi';
const TK_ACTS = new Set(['tk.get', 'tk.mv', 'tk.ok', 'tk.izoh', 'tk.oqildi', 'mq.savol', 'mq.javob', 'mq.natija', 'mq.yechim', 'mq.ovoz']); // mq.*: darsdagi mashqni bazadan ko'radi (hech narsa yozilmaydi)
const tkRef = v => { const r = String(v ?? '').slice(0, 40); if (!/^[qpdm]:[0-9A-Za-z-]{1,30}$/.test(r)) bad('Noto‘g‘ri belgi'); return r; };
const tkDarslar = () => { try { return fs.readdirSync(path.join(PUBLIC, 'darslar')).map(f => /^([0-9][0-9A-Za-z]{1,11})\.html$/.exec(f)?.[1]).filter(Boolean); } catch { return []; } };
const tkIzohRow = r => ({ id: r.id, ref: r.ref, nom: r.nom, tur: r.tur, matn: r.matn, at: r.at, javob: r.javob || '', javob_at: r.javob_at || null, javob_seen: !!r.javob_seen });
A['tk.get'] = u => {
  need(isTk(u) || u.role === 'ceo', 'Bu sahifa tekshiruvchi uchun');
  const counts = {}; for (const r of all('SELECT grade,topic,count(*) n FROM probs WHERE active=1 GROUP BY grade,topic')) (counts[r.grade] ||= {})[r.topic] = r.n;
  const out = { me: { id: u.id, name: u.role === 'ceo' ? 'CEO' : u.name, role: u.role }, topics: PB_TOPICS, counts, darslar: tkDarslar(), darsMavzu: DARS_MAVZU };
  if (isTk(u)) {
    out.ok = all('SELECT ref FROM tk_ok WHERE user_id=?', u.id).map(r => r.ref);
    out.izoh = all('SELECT * FROM tk_izoh WHERE user_id=? ORDER BY id DESC', u.id).map(tkIzohRow);
  } else {
    const nm = {}; const tks = all("SELECT id,name,phone,active,last_login,chiqdi,created_at FROM users WHERE role='tekshiruvchi' ORDER BY id DESC");
    for (const t of tks) nm[t.id] = t.name;
    out.izoh = all('SELECT * FROM tk_izoh ORDER BY id DESC LIMIT 2000').map(r => ({ ...tkIzohRow(r), kim: nm[r.user_id] || '—', ceo_seen: !!r.ceo_seen }));
    out.tks = tks.filter(t => t.active).map(t => ({ id: t.id, name: t.name, phone: t.phone, last_login: t.last_login, created_at: t.created_at, ...saytda(t),
      ok: one('SELECT count(*) n FROM tk_ok WHERE user_id=?', t.id).n, iz: one('SELECT count(*) n FROM tk_izoh WHERE user_id=?', t.id).n }));
  }
  return out;
};
A['tk.mv'] = (u, b) => { // bitta mavzuning saytdagi bazadagi misollari
  need(isTk(u) || u.role === 'ceo');
  return { rows: all('SELECT * FROM probs WHERE active=1 AND grade=? AND topic=? ORDER BY level,id LIMIT 500', +b.grade || 0, String(b.topic || '').slice(0, 12)).map(probRow) };
};
A['tk.ok'] = (u, b) => {
  need(isTk(u)); const ref = tkRef(b.ref);
  if (b.on) { run('INSERT OR REPLACE INTO tk_ok(user_id,ref,at) VALUES(?,?,?)', u.id, ref, now()); run("DELETE FROM tk_izoh WHERE user_id=? AND ref=? AND javob=''", u.id, ref); }
  else run('DELETE FROM tk_ok WHERE user_id=? AND ref=?', u.id, ref);
  return {};
};
A['tk.izoh'] = (u, b) => {
  need(isTk(u)); const ref = tkRef(b.ref);
  const matn = str(String(b.matn ?? ''), 2000).trim(); if (matn.length < 2) bad('Izohni yozing');
  const tur = str(String(b.tur ?? ''), 40), nom = str(String(b.nom ?? ''), 200);
  run(`INSERT INTO tk_izoh(user_id,ref,nom,tur,matn,at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,ref) DO UPDATE SET nom=excluded.nom,tur=excluded.tur,matn=excluded.matn,at=excluded.at,javob='',javob_at=NULL,javob_seen=0,ceo_seen=0`, u.id, ref, nom, tur, matn, now());
  run('DELETE FROM tk_ok WHERE user_id=? AND ref=?', u.id, ref);
  try { const c = ceoRow(); if (c) liveSend(c.id); } catch { } // CEO'ning ochiq sahifasi darrov yangilanadi
  try { const c = ceoRow(); if (c) notifyUsers([c.id], `Tekshiruvchi ${u.name} izoh yozdi.\n\n${nom}\n${tur ? tur + ': ' : ''}${matn}\n\nJavob berish: CEO kabineti → Tekshiruvchilar\n${siteUrl()}`); } catch { }
  return {};
};
A['tk.oqildi'] = u => { need(isTk(u)); run("UPDATE tk_izoh SET javob_seen=1 WHERE user_id=? AND javob<>''", u.id); return {}; };
A['tk.javob'] = (u, b) => {
  need(u.role === 'ceo', 'Javobni CEO yozadi');
  const r = one('SELECT * FROM tk_izoh WHERE id=?', +b.id); if (!r) bad('Izoh topilmadi');
  const javob = str(String(b.javob ?? ''), 2000).trim(); if (javob.length < 1) bad('Javobni yozing');
  run('UPDATE tk_izoh SET javob=?,javob_at=?,javob_seen=0,ceo_seen=1 WHERE id=?', javob, now(), r.id);
  liveSend(r.user_id);
  try { notifyUsers([r.user_id], `Siroj izohingizga javob berdi.\n\n${r.nom}\nSiz: ${r.matn}\nJavob: ${javob}\n\n${siteUrl()}`); } catch { }
  return {};
};
A['tk.korildi'] = u => { need(u.role === 'ceo'); run('UPDATE tk_izoh SET ceo_seen=1 WHERE ceo_seen=0'); return {}; };
A['tk.add'] = (u, b) => {
  need(u.role === 'ceo' && !u._demo, 'Tekshiruvchini faqat CEO qo‘shadi');
  const name = fixName(b.name, 80); if (name.length < 2) bad('Ism va familiyani yozing');
  const ph = phone9(b.phone); if (!ph) bad('Telefon raqamini yozing: PIN faqat shu raqam bilan ochiladi');
  if (one("SELECT 1 FROM users WHERE role='tekshiruvchi' AND active=1 AND phone=?", ph)) bad('Bu raqam bilan tekshiruvchi allaqachon bor');
  const pin = newPin();
  const r = run("INSERT INTO users(role,name,phone,perms,pin,pin_at,created_at) VALUES('tekshiruvchi',?,?,'{}',?,?,?)", name, ph, pinH(pin), now(), now());
  log(u.id, 'tekshiruvchi.qoshish', { name }); return { id: Number(r.lastInsertRowid), pin, phone: ph };
};
A['tk.pin'] = (u, b) => {
  need(u.role === 'ceo' && !u._demo); const t = one("SELECT * FROM users WHERE id=? AND role='tekshiruvchi' AND active=1", +b.id); if (!t) bad('Topilmadi');
  const pin = newPin(); run('UPDATE users SET pin=?,pin_at=? WHERE id=?', pinH(pin), now(), t.id); run('DELETE FROM sessions WHERE user_id=?', t.id);
  log(u.id, 'pin.yangilash', { kind: 'tekshiruvchi', name: t.name }); return { pin, phone: t.phone };
};
A['tk.remove'] = (u, b) => {
  need(u.role === 'ceo' && !u._demo); const t = one("SELECT * FROM users WHERE id=? AND role='tekshiruvchi'", +b.id); if (!t) bad('Topilmadi');
  run('UPDATE users SET active=0,pin=NULL WHERE id=?', t.id); run('DELETE FROM sessions WHERE user_id=?', t.id);
  log(u.id, 'tekshiruvchi.chiqarish', { name: t.name }); return {};
};
A['dm.ochiq'] = () => ({ ochiq: dmOchiq() }); // bola kabineti: CEO ochgan darslar ro'yxati (kirgan har foydalanuvchi ko'ra oladi)
A['dm.set'] = (u, b) => {
  need(u.role === 'ceo', 'Darsni faqat CEO ochadi yoki yopadi');
  const id = String(b.id || ''); if (!/^[0-9A-Za-z]{2,12}$/.test(id)) bad('Mavzu kodi noto‘g‘ri');
  const s = new Set(dmOchiq()), och = !!b.och; if (och) s.add(id); else s.delete(id);
  setSet('dm_ochiq', JSON.stringify([...s]));
  log(u.id, och ? 'dars.ochish' : 'dars.yopish', { id, name: String(b.nom || '').slice(0, 160) });
  return { ochiq: [...s] };
};
A['pb.meta'] = u => {
  need(canKey(u), 'Misollar bazasi faqat kalit huquqi borlar uchun');
  const counts = {};
  for (const r of all("SELECT grade,topic,count(*) n,sum(CASE WHEN img<>'' OR o GLOB '*\"i\":\"[0-9a-f]*' THEN 1 ELSE 0 END) p FROM probs WHERE active=1 GROUP BY grade,topic")) (counts[r.grade] ||= {})[r.topic] = { n: r.n, p: r.p };
  const allc = {}; for (const g of Object.keys(counts)) Object.assign(allc, counts[g]);
  for (const g of Object.keys(PB_TOPICS)) { const c = (counts[g] ||= {}); c.__all = allc; pbAddSrcCounts(+g, c, true); delete c.__all; }
  return { topics: PB_TOPICS, kinds: PB_KIND, counts, total: one('SELECT count(*) n FROM probs WHERE active=1').n, locked: Object.keys(PB_TOPIC).filter(PB_LOCKED), tf: canTF(u) };
};
A['pb.list'] = (u, b) => {
  need(canKey(u), 'Misollar bazasi faqat kalit huquqi borlar uchun');
  const w = ['active=1'], a = [];
  if (b.grade) { w.push('grade=?'); a.push(+b.grade); }
  if (b.topic) { w.push('topic=?'); a.push(String(b.topic)); }
  if (b.pic) w.push("(img<>'' OR o GLOB '*\"i\":\"[0-9a-f]*')");
  if (b.q) { w.push('q LIKE ?'); a.push('%' + String(b.q).slice(0, 60).replace(/[%_]/g, '') + '%'); }
  const lim = Math.min(60, Math.max(1, +b.limit || 30)), off = Math.max(0, +b.offset || 0);
  const total = one(`SELECT count(*) n FROM probs WHERE ${w.join(' AND ')}`, ...a).n;
  return { total, rows: all(`SELECT * FROM probs WHERE ${w.join(' AND ')} ORDER BY level,id LIMIT ? OFFSET ?`, ...a, lim, off).map(probRow) };
};
A['pb.get'] = (u, b) => {
  need(canKey(u)); const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Boolean).slice(0, 60);
  const m = Object.fromEntries(all(`SELECT * FROM probs WHERE id IN (${inList(ids)})`, ...ids).map(r => [r.id, probRow(r)]));
  return { rows: ids.map(id => m[id]).filter(Boolean) };
};
// paket yoki qo'lda: bir so'rovda 40 tagacha misol. Bazada bor misol takror qo'shilmaydi
A['pb.add'] = (u, b) => {
  need(canKey(u), 'Misol qo‘shish uchun kalit huquqi kerak');
  const items = Array.isArray(b.items) ? b.items : []; if (!items.length) bad('Misol yo‘q'); if (items.length > 40) bad('Bir martada 40 tadan ko‘p emas');
  const clean = items.map(cleanProb);
  return tx(() => {
    const out = []; let added = 0, dup = 0, updated = 0, nearDup = 0; const seen = new Map();
    for (const [k, p] of clean.entries()) {
      const pid = parseInt(items[k].id, 10); // yuklab olingan bazadan kelgan misol: eskisining o'rniga yoziladi
      // yangilash paketi (rep): id yo'q, lekin manbasi (src) bir xil misol bazada bo'lsa — o'sha misol o'rniga yoziladi
      if (!pid && items[k].rep && p.src) { const old = one('SELECT id FROM probs WHERE grade=? AND src=? ORDER BY active DESC, id LIMIT 1', p.grade, p.src); if (old) items[k].id = old.id; }
      const pid2 = parseInt(items[k].id, 10);
      if (pid2 && one('SELECT 1 FROM probs WHERE id=?', pid2)) {
        const pid = pid2;
        const sig = probSig(p); const other = one('SELECT id FROM probs WHERE sig=? AND id!=?', sig, pid);
        if (other) { dup++; out.push({ id: other.id, dup: true }); continue; }
        const nsig = probNsig(p); // mazmuni bir xil, sonlari boshqa variantlar ruxsat etiladi — faqat aynan bir xil misol takror hisoblanadi
        run('UPDATE probs SET grade=?,topic=?,kind=?,level=?,q=?,img=?,o=?,a=?,fix=?,sol=?,src=?,sig=?,nsig=?,active=1 WHERE id=?', p.grade, p.topic, p.kind, p.level, p.q, p.img, JSON.stringify(p.o), p.a, p.fix, p.sol, p.src, sig, nsig, pid);
        if ('fam' in items[k]) { const [f, v] = famOf(items[k]); run('UPDATE probs SET fam=?,vn=? WHERE id=?', f, v, pid); }
        updated++; out.push({ id: pid, dup: false }); continue;
      }
      const sig = probSig(p); const ex = one('SELECT id,active FROM probs WHERE sig=?', sig);
      if (ex) { if (!ex.active) { run('UPDATE probs SET active=1,topic=?,kind=?,level=?,a=?,fix=?,sol=? WHERE id=?', p.topic, p.kind, p.level, p.a, p.fix, p.sol, ex.id); added++; out.push({ id: ex.id, dup: false }); } else { dup++; out.push({ id: ex.id, dup: true }); } continue; }
      // mazmuni bir xil, sonlari boshqa misollar (variantlar) ham qabul qilinadi — testda bolalarga teng qiyinlikdagi savol beradi
      const nsig = probNsig(p);
      const r = run('INSERT INTO probs(grade,topic,kind,level,q,img,o,a,fix,sol,src,sig,nsig,active,by,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)', p.grade, p.topic, p.kind, p.level, p.q, p.img, JSON.stringify(p.o), p.a, p.fix, p.sol, p.src, sig, nsig, u.id, now());
      { const [f, v] = famOf(items[k]); if (f) run('UPDATE probs SET fam=?,vn=? WHERE id=?', f, v, Number(r.lastInsertRowid)); }
      if (nsig) seen.set(nsig, Number(r.lastInsertRowid));
      added++; out.push({ id: Number(r.lastInsertRowid), dup: false });
    }
    if (added || updated) log(u.id, 'misol.qoshish', { soni: added, yangilandi: updated, takror: dup, oxshash: nearDup });
    return { added, dup, updated, near: nearDup, ids: out };
  });
};
// butun bazani paket (.json) qilib yuklab olish — rasmlari ichida; o'zgartirib qayta yuklansa, misollar id bo'yicha yangilanadi
A['pb.export'] = (u) => {
  need(canKey(u), 'Misollar bazasi faqat kalit huquqi borlar uchun');
  const cache = {};
  const inl = id => { if (!id) return ''; if (!(id in cache)) { const m = one('SELECT type,data FROM media WHERE id=?', id); cache[id] = m ? `data:${m.type};base64,${Buffer.from(m.data).toString('base64')}` : ''; } return cache[id]; };
  const FV = Object.fromEntries(all("SELECT id,fam,vn FROM probs WHERE fam<>''").map(r => [r.id, r]));
  const items = all('SELECT * FROM probs WHERE active=1 ORDER BY grade,topic,id').map(probRow)
    .map(p => ({ ...(FV[p.id] ? { fam: FV[p.id].fam, vn: FV[p.id].vn } : {}), id: p.id, grade: p.grade, topic: p.topic, kind: p.kind, level: p.level, q: p.q, img: inl(p.img), o: p.o.map(v => ({ t: v.t, i: inl(v.i) })), a: p.a, fix: p.fix, sol: p.sol, src: p.src }));
  log(u.id, 'misol.yuklab_olish', { soni: items.length });
  return { yx: 'paket', at: now(), items };
};
A['pb.delete'] = (u, b) => {
  need(canKey(u), 'Misol o‘chirish uchun kalit huquqi kerak');
  const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Boolean).slice(0, 500);
  const rows = all(`SELECT id,grade,topic FROM probs WHERE active=1 AND id IN (${inList(ids)})`, ...ids); if (!rows.length) bad('Misol topilmadi');
  return tx(() => {
    run(`UPDATE probs SET active=0 WHERE id IN (${inList(rows.map(r => r.id))})`, ...rows.map(r => r.id));
    const tp = [...new Set(rows.map(r => PB_TOPIC[r.topic]?.name || r.topic))];
    toTrash(u, 'probs', rows[0].id, `${rows.length} ta misol`, `${rows[0].grade}-sinf · ${tp.slice(0, 2).join(', ')}${tp.length > 2 ? '…' : ''}`, null, { ids: rows.map(r => r.id) });
    log(u.id, 'misol.ochirish', { soni: rows.length }); return { n: rows.length };
  });
};
// bazadan tasodifiy tanlash: mavzular bo'yicha teng taqsimlanadi, suratlilar soni hisobga olinadi, osondan qiyinga tartiblanadi
function rnd(seed) { let s = (seed >>> 0) || 0x9e3779b9; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function shuffle(a, r = Math.random) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
A['pb.pick'] = (u, b) => {
  need(canKey(u));
  const g = parseInt(b.grade, 10); if (!PB_TOPICS[g]) bad('Sinfni tanlang');
  const topics = (Array.isArray(b.topics) ? b.topics : []).filter(t => PB_TOPIC[t]?.g === g);
  // qulf: tanqidiy fikrlash mavzulari faqat aniq so'ralganda va faqat CEO/sardorga beriladi; mavzu tanlanmasa — ular chiqmaydi
  if (topics.some(PB_LOCKED) && !canTF(u)) bad('Tanqidiy fikrlash masalalari qulf ostida — ularni faqat CEO va jamoa sardori ochadi');
  const n = Math.min(50, Math.max(1, parseInt(b.n, 10) || 20)), nimg = Math.min(n, Math.max(0, parseInt(b.nimg, 10) || 0));
  const ex = (Array.isArray(b.exclude) ? b.exclude : []).map(Number);
  const [scS, scA] = pbScope(g, topics);
  let pool = all(`SELECT * FROM probs WHERE active=1 AND (fam='' OR fam IS NULL OR vn<=1) AND ${scS}`, ...scA).map(r => ({ ...probRow(r), ns: r.nsig || '' })).filter(p => !ex.includes(p.id) && (topics.length || !PB_LOCKED(p.topic)));
  if (b.pic === 1) pool = pool.filter(p => p.pic); if (b.pic === 0) pool = pool.filter(p => !p.pic);
  const spread = l => { const by = {}; shuffle(l).forEach(p => (by[p.topic] ||= []).push(p)); const ks = shuffle(Object.keys(by)), out = []; let more = true; while (more) { more = false; for (const k of ks) if (by[k].length) { out.push(by[k].shift()); more = true; } } return out; };
  // bir testga mazmuni bir xil (faqat sonlari boshqa) ikki misol tushmasin
  const NS = new Set(ex.length ? all(`SELECT nsig FROM probs WHERE id IN (${inList(ex)})`, ...ex).map(r => r.nsig).filter(Boolean) : []), uniq = l => l.filter(p => !p.ns || (!NS.has(p.ns) && NS.add(p.ns)));
  const pic = uniq(spread(pool.filter(p => p.pic))), txt = uniq(spread(pool.filter(p => !p.pic)));
  let take = pic.slice(0, nimg); take = take.concat(txt.slice(0, n - take.length));
  if (take.length < n) take = take.concat(pic.slice(nimg).slice(0, n - take.length));
  take.sort((x, y) => x.level - y.level); take = take.map(({ ns, ...p }) => p);
  return { rows: take, short: n - take.length, pool: pool.length };
};


module.exports = { TK_ACTS, rnd, shuffle };
