'use strict';
// MODUL: 21-konspekt. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const { db } = require('./00-bosh');
const { all, now, one, run, tx } = require('./01-baza-sxema');
const { bad, isTeam, need } = require('./02-yordamchi');
const { A } = require('./05-maktab-sinf-oquvchi');
const { darsRuxsat } = require('./10-obuna');
const { KX } = require('./19-konikma-pasport-reja');
// KONSPEKTLAR UCHUN KONTENT MAYDONLARI (01.12.2026; Siroj qarori 30.11: tahrirlanadigan, ko'p tilli, PDF ga mos). FAQAT MEXANIZM: mazmunni Siroj jamoasi
// tayyorlaydi, bu yerda hech qanday matn yo'q. Har dars uchun ikki tur: o'quvchi konspekti (varaqlar soni mavzuga qarab, varaq-1 … varaq-20) va
// o'qituvchi konspekti (standartning 5-bandi: maqsad, metodika, vizual tushuntirish, savollar, ehtimoliy xatolar, individual yondashuv, baholash, javoblar).
// Har maydon har tilda alohida saqlanadi (til kodi: uz, ru, en, …); tarjima yo'q bo'lsa asosiy til (uz) qaytadi va shunday deb belgilanadi.
// Matn oddiy matn (HTML emas) — qog'ozga va PDF ga chiqarish ko'rinishga bog'liq emas. Har o'zgarishda eski matn tarixda qoladi.
// Holat: qoralama (faqat jamoa ko'radi) → tasdiqlangan (o'quvchi konspekti — saytga kirgan hamma; o'qituvchi konspekti — o'qituvchi, direktor, jamoa).
const KS_BOLIM = { oqituvchi: ['maqsad', 'metodika', 'vizual', 'savollar', 'xatolar', 'individual', 'baholash', 'javoblar'], oquvchi: Array.from({ length: 20 }, (_, i) => 'varaq-' + (i + 1)) };
const KS_TIL = /^[a-z]{2}(-[a-z]{2,4})?$/, KS_ASOSIY = 'uz', KS_MAX = 20000;
db.exec(`CREATE TABLE IF NOT EXISTS konspekt(dars TEXT NOT NULL, tur TEXT NOT NULL, til TEXT NOT NULL, bolim TEXT NOT NULL, matn TEXT NOT NULL, holat TEXT NOT NULL DEFAULT 'qoralama',
  v INTEGER NOT NULL DEFAULT 1, kim INTEGER, at TEXT, PRIMARY KEY(dars,tur,til,bolim));
CREATE TABLE IF NOT EXISTS konspekt_tarix(id INTEGER PRIMARY KEY, dars TEXT, tur TEXT, til TEXT, bolim TEXT, matn TEXT, v INTEGER, kim INTEGER, at TEXT)`);
const ksKalit = b => { const dars = String(b.dars || ''), tur = String(b.tur || ''), til = String(b.til || KS_ASOSIY).toLowerCase(); if (!KX.d[dars]) bad('Dars topilmadi'); if (!KS_BOLIM[tur]) bad('Konspekt turi noto‘g‘ri'); if (!KS_TIL.test(til)) bad('Til kodi noto‘g‘ri'); return { dars, tur, til }; };
const ksKora = (u, tur) => isTeam(u) || (tur === 'oquvchi' ? !!u : u.role === 'rahbar' || u.role === 'direktor');
A['konspekt.get'] = (u, b) => { const { dars, tur, til } = ksKalit(b); need(ksKora(u, tur)); if (!isTeam(u)) need(darsRuxsat(u, dars) === true); /* (18.12) yopiq darsning konspekti ham yopiq */ const jamoa = isTeam(u);
  const oqi = t => all('SELECT bolim,matn,holat,v,at FROM konspekt WHERE dars=? AND tur=? AND til=?' + (jamoa ? '' : " AND holat='tasdiqlangan'"), dars, tur, t);
  let rows = oqi(til), asl = til; if (!rows.length && til !== KS_ASOSIY) { rows = oqi(KS_ASOSIY); asl = KS_ASOSIY; } // tarjima yo'q: asosiy til
  const tartib = KS_BOLIM[tur]; rows.sort((x, y) => tartib.indexOf(x.bolim) - tartib.indexOf(y.bolim));
  return { dars, nom: KX.d[dars][0], tur, til, berilgan_til: rows.length ? asl : null, bolimlar: rows.map(r => jamoa ? r : { bolim: r.bolim, matn: r.matn }), maydonlar: jamoa ? tartib : undefined }; };
A['konspekt.yoz'] = (u, b) => { need(isTeam(u)); const { dars, tur, til } = ksKalit(b), bolim = String(b.bolim || ''), matn = String(b.matn ?? '').replace(/\r\n?/g, '\n').trim();
  if (!KS_BOLIM[tur].includes(bolim)) bad('Maydon topilmadi'); if (matn.length > KS_MAX) bad('Matn juda uzun');
  const old = one('SELECT matn,v,kim,at FROM konspekt WHERE dars=? AND tur=? AND til=? AND bolim=?', dars, tur, til, bolim), t = now();
  if (old && old.matn === matn) return { ok: true, v: old.v };
  tx(() => { if (old) run('INSERT INTO konspekt_tarix(dars,tur,til,bolim,matn,v,kim,at) VALUES(?,?,?,?,?,?,?,?)', dars, tur, til, bolim, old.matn, old.v, old.kim, old.at);
    if (!matn) run('DELETE FROM konspekt WHERE dars=? AND tur=? AND til=? AND bolim=?', dars, tur, til, bolim); // bo'sh matn — maydon olinadi (eski matn tarixda)
    else run("INSERT INTO konspekt(dars,tur,til,bolim,matn,holat,v,kim,at) VALUES(?,?,?,?,?,'qoralama',?,?,?) ON CONFLICT(dars,tur,til,bolim) DO UPDATE SET matn=excluded.matn,holat='qoralama',v=excluded.v,kim=excluded.kim,at=excluded.at", dars, tur, til, bolim, matn, (old ? old.v : 0) + 1, u.id, t); });
  return { ok: true, v: (old ? old.v : 0) + 1 }; }; // o'zgargan maydon yana qoralama bo'ladi: tasdiqlanmagan matn bolaga chiqmaydi
A['konspekt.tasdiq'] = (u, b) => { need(isTeam(u)); const { dars, tur, til } = ksKalit(b), holat = b.holat === 'qoralama' ? 'qoralama' : 'tasdiqlangan';
  const r = run('UPDATE konspekt SET holat=? WHERE dars=? AND tur=? AND til=?', holat, dars, tur, til); return { ok: true, n: Number(r.changes) || 0, holat }; };
A['konspekt.royxat'] = u => { need(isTeam(u)); return { rows: all("SELECT dars,tur,til,count(*) maydon,sum(holat='tasdiqlangan') tasdiqlangan,max(at) at FROM konspekt GROUP BY dars,tur,til ORDER BY dars,tur,til"), maydonlar: KS_BOLIM, asosiy_til: KS_ASOSIY }; };
A['konspekt.tarix'] = (u, b) => { need(isTeam(u)); const { dars, tur, til } = ksKalit(b); return { rows: all('SELECT bolim,matn,v,at FROM konspekt_tarix WHERE dars=? AND tur=? AND til=? ORDER BY id DESC LIMIT 200', dars, tur, til) }; };
