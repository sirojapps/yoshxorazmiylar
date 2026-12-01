'use strict';
// MODUL: 22-tarjima. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const crypto = require('node:crypto');
const { db } = require('./00-bosh');
const { all, log, now, one, run, tx } = require('./01-baza-sxema');
const { bad, isTeam, need, str } = require('./02-yordamchi');
const { A } = require('./05-maktab-sinf-oquvchi');
const { getSet, setSet } = require('./09-ota-ona-sozlama');
const { KX } = require('./19-konikma-pasport-reja');
const { XK } = require('./20-xato-katalogi');
// KO'P TILLILIK UCHUN TARJIMA MEXANIZMI (01.12.2026, Siroj: «kelajakda ko'p tillilikni qo'shish uchun tayyorla; hozircha kontentni tarjima qilma»).
// FAQAT MEXANIZM: bu yerda birorta tarjima matni yo'q. Asosiy til — o'zbekcha (uz); hamma asl matn o'z joyida, o'zgarmaydi.
// Tuzilishi:
//   1) TILLAR — sozlamadagi ro'yxat (CEO boshqaradi, til.sozla). Boshida faqat «uz». Til qo'shish hech narsani tarjima qilmaydi.
//   2) FOYDALANUVCHI TILI — har kim o'zi tanlaydi (til.tanla), `user_til` jadvalida. Tanlamagan bo'lsa — asosiy til.
//   3) TARJIMALAR — `tarjima` jadvali: soha + kalit + til → matn. Soha — matn qayerdan olingani (TR_SOHA): ko'nikma nomi, dars nomi,
//      xato turi nomi (asl matni serverdagi ro'yxatlardan olinadi) va «ui» — sahifa yozuvlari (asl matni ham shu jadvalda, til = uz).
//      Holat: qoralama (faqat jamoa ko'radi) → tasdiqlangan (hamma). Har o'zgarishda eski matn `tarjima_tarix` da qoladi.
//   4) ASL MATN O'ZGARSA — tarjima «eskirgan» deb belgilanadi (asl matnning xeshi saqlanadi) va tasdiqi qayta so'raladi.
//   5) TARJIMA YO'Q BO'LSA — asl (o'zbekcha) matn ko'rsatiladi; hech narsa bo'sh qolmaydi.
// PEDAGOGIK STANDART 15-tamoyil: ko'p tillilik matematik mazmunni o'zgartirmaydi. Shuning uchun tarjimadagi sonlar va {o'rinbosar} belgilar
// asl matndagi bilan AYNAN bir xil bo'lishi shart — aks holda tarjima saqlanmaydi.
// Dars fayllari, misol qoliplari va ovozlar bu jadvalga kirmaydi (ular pedagogik kontent, alohida fayllarda): ularni tilga ko'chirish tartibi
// ARCHITECTURE.md da yozilgan va Siroj jamoasining alohida qarorini kutadi.
// Sahifa tomoni: /til.js (hech bir kabinetga hali ulanmagan) — yxTil.t(soha, kalit, asl) va data-t="soha:kalit" belgilari.
const TR_ASOSIY = 'uz', TR_TIL = /^[a-z]{2}(-[a-z]{2,4})?$/, TR_KALIT = /^[A-Za-z0-9_.:-]{1,80}$/, TR_MAX = 5000;
const TR_SOHA = { // soha → asl matnlar (kalit → matn). «ui» ning asl matni jadvalning o'zida (til = uz)
  konikma: () => Object.fromEntries(KX.s.map(s => [s[0], s[1]])),
  dars: () => Object.fromEntries(Object.entries(KX.d).map(([k, d]) => [k, d[0]])),
  xato: () => Object.fromEntries(XK.t.map(t => [t[0], t[1]])),
  ui: () => Object.fromEntries(all("SELECT kalit,matn FROM tarjima WHERE soha='ui' AND til=?", TR_ASOSIY).map(r => [r.kalit, r.matn])),
};
db.exec(`CREATE TABLE IF NOT EXISTS tarjima(soha TEXT NOT NULL, kalit TEXT NOT NULL, til TEXT NOT NULL, matn TEXT NOT NULL, holat TEXT NOT NULL DEFAULT 'qoralama',
  asl_h TEXT DEFAULT '', v INTEGER NOT NULL DEFAULT 1, kim INTEGER, at TEXT, PRIMARY KEY(soha,kalit,til));
CREATE TABLE IF NOT EXISTS tarjima_tarix(id INTEGER PRIMARY KEY, soha TEXT, kalit TEXT, til TEXT, matn TEXT, holat TEXT, v INTEGER, kim INTEGER, at TEXT);
CREATE TABLE IF NOT EXISTS user_til(user_id INTEGER PRIMARY KEY, til TEXT NOT NULL, at TEXT)`);
const trH = s => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 12);
function trTillar() { // [{kod, nom}], birinchisi doim asosiy til
  let l = []; try { l = JSON.parse(getSet('tillar') || '[]'); } catch { }
  l = (Array.isArray(l) ? l : []).filter(x => x && TR_TIL.test(String(x.kod || '')) && x.kod !== TR_ASOSIY).map(x => ({ kod: String(x.kod), nom: str(x.nom, 40) || String(x.kod) }));
  return [{ kod: TR_ASOSIY, nom: 'O‘zbekcha' }, ...l];
}
const trTilBor = t => trTillar().some(x => x.kod === t);
function trTili(u) { const r = u && u.id ? one('SELECT til FROM user_til WHERE user_id=?', u.id) : null; return r && trTilBor(r.til) ? r.til : TR_ASOSIY; } // foydalanuvchi tili (ro'yxatdan olingan til asosiyga qaytadi)
// Matematik mazmun saqlanishi: sonlar va {o'rinbosar}lar asl matndagi bilan bir xil (tartibi farq qilishi mumkin)
const trBelgi = s => [...String(s).matchAll(/\d+(?:[.,]\d+)?|\{[A-Za-z0-9_]+\}/g)].map(m => m[0]).sort().join('\u0001');
function trSoha(b) { const soha = String(b.soha || ''); if (!Object.prototype.hasOwnProperty.call(TR_SOHA, soha)) bad('Tarjima sohasi noto‘g‘ri'); return soha; }
function trTil(b, asosiyHam) { const til = String(b.til || '').toLowerCase(); if (!TR_TIL.test(til) || !trTilBor(til)) bad('Bu til ro‘yxatda yo‘q'); if (!asosiyHam && til === TR_ASOSIY) bad('Asosiy til tarjima qilinmaydi'); return til; }
// Bitta soha uchun tayyor tarjimalar: { kalit: matn }. Jamoadan boshqalarga faqat tasdiqlangan va eskirmagan tarjima beriladi.
function trOl(soha, til, jamoa) {
  if (til === TR_ASOSIY) return {};
  const asl = TR_SOHA[soha](), m = {};
  for (const r of all('SELECT kalit,matn,holat,asl_h FROM tarjima WHERE soha=? AND til=?', soha, til)) {
    if (!(r.kalit in asl)) continue; // asl matni yo'qolgan kalit ko'rsatilmaydi (tarjimasi bazada saqlanib qoladi)
    if (!jamoa && (r.holat !== 'tasdiqlangan' || r.asl_h !== trH(asl[r.kalit]))) continue;
    m[r.kalit] = r.matn;
  }
  return m;
}
const tr = (soha, kalit, til, asl) => { if (!til || til === TR_ASOSIY) return asl; const r = one("SELECT matn,asl_h FROM tarjima WHERE soha=? AND kalit=? AND til=? AND holat='tasdiqlangan'", soha, kalit, til); return r && r.asl_h === trH(asl) ? r.matn : asl; }; // server o'zi matn tuzadigan joylar uchun
A['til.get'] = u => ({ asosiy: TR_ASOSIY, tillar: trTillar(), til: trTili(u) });
A['til.tanla'] = (u, b) => { const til = trTil(b, true); run('INSERT INTO user_til(user_id,til,at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET til=excluded.til, at=excluded.at', u.id, til, now()); return { til }; };
A['til.sozla'] = (u, b) => { // tillar ro'yxati (faqat CEO). Til ro'yxatdan olinsa ham tarjimalari bazada qoladi.
  need(u.role === 'ceo' && !u._demo, 'Tillar ro‘yxatini faqat CEO o‘zgartiradi');
  const l = [], bor = new Set([TR_ASOSIY]);
  for (const x of (Array.isArray(b.tillar) ? b.tillar : []).slice(0, 20)) { const kod = String((x && x.kod) || '').toLowerCase(); if (!TR_TIL.test(kod)) bad('Til kodi noto‘g‘ri: ' + kod.slice(0, 10)); if (bor.has(kod)) continue; bor.add(kod); l.push({ kod, nom: str(x.nom, 40) || kod }); }
  setSet('tillar', JSON.stringify(l)); log(u.id, 'til.sozlash', { tillar: l.map(x => x.kod) }); return { tillar: trTillar() };
};
A['tarjima.get'] = (u, b) => { // sahifa uchun: tanlangan tildagi tayyor matnlar. Tarjimasi yo'q kalit javobda bo'lmaydi — sahifa asl matnni ko'rsatadi
  const soha = trSoha(b), til = b.til ? trTil(b, true) : trTili(u), jamoa = isTeam(u) && !!b.qoralama;
  return { soha, til, asosiy: TR_ASOSIY, m: trOl(soha, til, jamoa) };
};
A['tarjima.royxat'] = (u, b) => { // tarjimon uchun: asl matn, tarjima, holat. Saralash va sahifalash serverda
  need(isTeam(u)); const soha = trSoha(b), til = trTil(b), asl = TR_SOHA[soha]();
  const bor = new Map(all('SELECT kalit,matn,holat,asl_h,v,at FROM tarjima WHERE soha=? AND til=?', soha, til).map(r => [r.kalit, r]));
  let rows = Object.keys(asl).sort().map(k => { const t = bor.get(k); return { kalit: k, asl: asl[k], matn: t ? t.matn : '', holat: !t ? 'yoq' : t.asl_h !== trH(asl[k]) ? 'eskirgan' : t.holat, v: t ? t.v : 0, at: t ? t.at : null }; });
  const son = { jami: rows.length, yoq: 0, qoralama: 0, tasdiqlangan: 0, eskirgan: 0 }; for (const r of rows) son[r.holat]++;
  if (son[b.faqat] !== undefined && b.faqat !== 'jami') rows = rows.filter(r => r.holat === b.faqat);
  const off = Math.max(0, Math.floor(+b.off) || 0), lim = Math.max(1, Math.min(500, Math.floor(+b.lim) || 100));
  return { soha, til, son, jami: rows.length, rows: rows.slice(off, off + lim) };
};
A['tarjima.holat'] = u => { // har soha va har til bo'yicha qancha tarjima qilingan (faqat sanoq)
  need(isTeam(u)); const out = {};
  for (const soha of Object.keys(TR_SOHA)) { const asl = TR_SOHA[soha](); out[soha] = { jami: Object.keys(asl).length, til: {} };
    for (const t of trTillar()) { if (t.kod === TR_ASOSIY) continue; const o = out[soha].til[t.kod] = { qoralama: 0, tasdiqlangan: 0, eskirgan: 0 };
      for (const r of all('SELECT kalit,holat,asl_h FROM tarjima WHERE soha=? AND til=?', soha, t.kod)) { if (!(r.kalit in asl)) continue; o[r.asl_h !== trH(asl[r.kalit]) ? 'eskirgan' : r.holat]++; } } }
  return { asosiy: TR_ASOSIY, tillar: trTillar(), sohalar: out };
};
A['tarjima.yoz'] = (u, b) => tx(() => { // tarjimani saqlash (qoralama). «ui» sohasida til = uz bo'lsa — sahifa yozuvining ASL matni yoziladi
  need(isTeam(u)); const soha = trSoha(b), til = trTil(b, soha === 'ui'), kalit = String(b.kalit || ''), matn = String(b.matn == null ? '' : b.matn).replace(/\r\n?/g, '\n').trim();
  if (!TR_KALIT.test(kalit)) bad('Kalit noto‘g‘ri'); if (!matn) bad('Matn bo‘sh'); if (matn.length > TR_MAX) bad('Matn juda uzun');
  let aslH = '';
  if (til !== TR_ASOSIY) { const asl = TR_SOHA[soha]()[kalit]; if (asl == null) bad('Bunday asl matn yo‘q');
    if (trBelgi(asl) !== trBelgi(matn)) bad('Tarjimadagi sonlar va {belgilar} asl matndagi bilan bir xil bo‘lishi kerak');
    aslH = trH(asl); }
  const eski = one('SELECT * FROM tarjima WHERE soha=? AND kalit=? AND til=?', soha, kalit, til);
  if (eski && eski.matn === matn && eski.asl_h === aslH) return { ok: true, v: eski.v, holat: eski.holat };
  if (eski) run('INSERT INTO tarjima_tarix(soha,kalit,til,matn,holat,v,kim,at) VALUES(?,?,?,?,?,?,?,?)', soha, kalit, til, eski.matn, eski.holat, eski.v, eski.kim, eski.at);
  const v = eski ? eski.v + 1 : 1, holat = til === TR_ASOSIY ? 'tasdiqlangan' : 'qoralama'; // matn o'zgarsa tasdiq qayta kerak
  run('INSERT INTO tarjima(soha,kalit,til,matn,holat,asl_h,v,kim,at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(soha,kalit,til) DO UPDATE SET matn=excluded.matn, holat=excluded.holat, asl_h=excluded.asl_h, v=excluded.v, kim=excluded.kim, at=excluded.at', soha, kalit, til, matn, holat, aslH, v, u.id, now());
  log(u.id, 'tarjima.yozish', { soha, kalit, til, v }); return { ok: true, v, holat };
});
A['tarjima.tasdiq'] = (u, b) => { // tasdiqlash yoki qoralamaga qaytarish. Eskirgan (asl matni o'zgargan) tarjima tasdiqlanmaydi — avval yangilanadi
  need(isTeam(u)); const soha = trSoha(b), til = trTil(b), kalit = String(b.kalit || ''), holat = b.holat === 'qoralama' ? 'qoralama' : 'tasdiqlangan';
  const r = one('SELECT * FROM tarjima WHERE soha=? AND kalit=? AND til=?', soha, kalit, til); if (!r) bad('Tarjima topilmadi');
  const asl = TR_SOHA[soha]()[kalit]; if (holat === 'tasdiqlangan' && (asl == null || r.asl_h !== trH(asl))) bad('Asl matn o‘zgargan — avval tarjimani yangilang');
  run('UPDATE tarjima SET holat=? WHERE soha=? AND kalit=? AND til=?', holat, soha, kalit, til); log(u.id, 'tarjima.tasdiq', { soha, kalit, til, holat }); return { ok: true, holat };
};
A['tarjima.tarix'] = (u, b) => { need(isTeam(u)); const soha = trSoha(b), til = trTil(b, true); return { rows: all('SELECT matn,holat,v,kim,at FROM tarjima_tarix WHERE soha=? AND kalit=? AND til=? ORDER BY id DESC LIMIT 50', soha, String(b.kalit || ''), til) }; };
// Sahifa uchun kichik yordamchi (/til.js). Hech bir kabinetga ulanmagan: dizayn almashganda yangi sahifa shuni ulaydi.
//   await yxTil.yukla(['ui','konikma']);  yxTil.t('ui','kirish.tugma','Kirish');  yxTil.qolla(document)  — data-t="ui:kirish.tugma" li elementlar
const TIL_JS = `(function(){'use strict';var M={},T={til:'uz',asosiy:'uz',tillar:[]};
function api(a,b){return fetch('/api/'+a,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(b||{})}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j&&j.error||'Xato');return j})})}
function t(soha,kalit,asl){var m=M[soha];return m&&Object.prototype.hasOwnProperty.call(m,kalit)?m[kalit]:asl}
function qolla(root){var l=(root||document).querySelectorAll('[data-t]');for(var i=0;i<l.length;i++){var e=l[i],k=String(e.getAttribute('data-t')),p=k.indexOf(':');if(p<1)continue;
 if(!e.hasAttribute('data-t-asl'))e.setAttribute('data-t-asl',e.textContent);e.textContent=t(k.slice(0,p),k.slice(p+1),e.getAttribute('data-t-asl'))}}
function yukla(sohalar){return api('til.get').then(function(r){T.til=r.til;T.asosiy=r.asosiy;T.tillar=r.tillar;document.documentElement.lang=r.til;
 if(r.til===r.asosiy){M={};return T}return Promise.all((sohalar||['ui']).map(function(s){return api('tarjima.get',{soha:s}).then(function(x){M[s]=x.m||{}})})).then(function(){return T})})}
function tanla(til,sohalar){return api('til.tanla',{til:til}).then(function(){return yukla(sohalar)})}
window.yxTil={t:t,qolla:qolla,yukla:yukla,tanla:tanla,holat:function(){return T}}})();`;
const TIL_TAG = crypto.createHash('sha256').update(TIL_JS).digest('hex').slice(0, 16);

module.exports = { TIL_JS, TIL_TAG };
