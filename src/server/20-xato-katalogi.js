'use strict';
// MODUL: 20-xato-katalogi. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const { db } = require('./00-bosh');
const { all, now, tx } = require('./01-baza-sxema');
const { bad, isTeam, need } = require('./02-yordamchi');
const { A } = require('./05-maktab-sinf-oquvchi');
const { getSet, setSet } = require('./09-ota-ona-sozlama');
const { KP_QATOR, KX, KX_NOM, kxSha } = require('./19-konikma-pasport-reja');
// XATO TURLARI KATALOGI VA DIAGNOSTIKA (Siroj tasdiqladi 01.12.2026 06:54). Katalog: umumiy tur → aniq matematik xato; «X-Z0» — sababi noma'lum.
// Kengayadi: yangi kod qo'shiladi, mavjud kod o'zgarmaydi va o'chirilmaydi. XK.t: [kod, nom, umumiy tur kodi (umumiy turning o'zida null)].
// BOG'LANISH — qolipning bitta xato javobi (dars, qolip raqami 1…40, xato javob raqami) qaysi xato turini ko'rsatadi. Uch holat ALOHIDA saqlanadi:
//   tasdiqlangan — odam (metodist/jamoa) ko'rib tasdiqlagan; taxminiy — avtomatik yoki tekshirilmagan taklif; nomalum — sababni aniqlab bo'lmaydi.
// Qoidalar (Siroj qarorlari): 1) diagnostikada FAQAT tasdiqlangan bog'lanish ishlatiladi — kalit so'z bo'yicha avtomatik tasnif ishonchli emas;
// 2) noma'lum majburan tasniflanmaydi; 3) asosiy + yordamchi tur saqlanadi, statistikada javob BIR marta (asosiy tur bo'yicha) sanaladi;
// 4) bir xil xato kamida XK_MIN (sozlanadi, odatda 3) ta TURLI qolipda takrorlansa — «ehtimoliy qiyinchilik» (tashxis emas) deb ota-ona va o'qituvchiga
// ko'rsatiladi; 5) bolaga yordam (xatoga mos izoh) birinchi xatodanoq beriladi — bu avvaldan ishlaydi (mq.javob). Ehtimoliy sabablar serverda yo'q.
// <XK>
const XK = {"v":"1","t":[["X-A","Hisoblashdagi xato",null],["X-A1","Qo‘shishda o‘tgan o‘nlikni (yuzlikni) qo‘shmaslik","X-A"],["X-A2","Ayirishda o‘nlikni maydalamaslik","X-A"],["X-A3","Ko‘paytirish jadvalida adashish","X-A"],["X-A4","Ustunda ko‘paytirishda qatorni surmaslik","X-A"],["X-A5","Bo‘lishda adashish (bo‘linmada raqam yoki nol tushib qolishi)","X-A"],["X-A6","Boshqa hisob xatosi","X-A"],["X-B","Amalni noto‘g‘ri tanlash",null],["X-B1","Qo‘shish o‘rniga ayirish yoki aksincha","X-B"],["X-B2","«Marta» va «ta» ni adashtirish","X-B"],["X-B3","Noma’lum sonni topishda teskari amalni noto‘g‘ri olish","X-B"],["X-C","Yechimni oxiriga yetkazmaslik",null],["X-C1","Oraliq natijani javob deb olish","X-C"],["X-C2","Shartdagi sonni yoki boshqa kattalikni javob deb olish","X-C"],["X-C3","Bir bo‘lakni hisobga olmaslik","X-C"],["X-D","Savol va shartni noto‘g‘ri tushunish",null],["X-D1","Boshqa narsa so‘ralganini payqamaslik","X-D"],["X-D2","Qo‘shimcha shartni unutish («eng katta», «eng yaqin», «kamida»)","X-D"],["X-D3","Ikki shartdan birini tekshirmaslik","X-D"],["X-E","Son tuzilishi va yozuvidagi xato",null],["X-E1","Xona qiymatini adashtirish (o‘nlik va birlik, yuzlik va o‘nlik)","X-E"],["X-E2","Ko‘p xonali sonda sinflar va nollarni adashtirish","X-E"],["X-E3","Sonni o‘qish yoki so‘z bilan yozilganini raqamga o‘tkazishda adashish","X-E"],["X-E4","Son yozuvi qoidasini buzish (masalan, 0 bilan boshlangan yozuv)","X-E"],["X-F","Taqqoslash va tartiblashdagi xato",null],["X-F1","Sonlarni noto‘g‘ri solishtirish","X-F"],["X-F2","Ifodalarni hisoblamasdan solishtirish","X-F"],["X-F3","Qatordagi o‘rinni adashtirish (oldingi, keyingi, orasidagi son)","X-F"],["X-G","Kattaliklar va birliklardagi xato",null],["X-G1","Birlikni noto‘g‘ri almashtirish","X-G"],["X-G2","Har xil birlikdagi sonlarni to‘g‘ridan-to‘g‘ri qo‘shish","X-G"],["X-G3","Soat va vaqtni noto‘g‘ri o‘qish","X-G"],["X-H","Sanash va qonuniyatdagi xato",null],["X-H1","Bittasini tashlab ketish yoki ortiqcha sanash","X-H"],["X-H2","Qonuniyat qadamini noto‘g‘ri aniqlash","X-H"],["X-I","Bo‘linish, qoldiq va bo‘linish alomatlaridagi xato",null],["X-I1","Bo‘linish alomatini noto‘g‘ri qo‘llash","X-I"],["X-I2","Qoldiqni noto‘g‘ri topish yoki hisobga olmaslik","X-I"],["X-I3","Juft va toq sonni adashtirish","X-I"],["X-J","Geometriya va o‘lchashdagi xato",null],["X-J1","Perimetr va yuzni adashtirish","X-J"],["X-J2","Hamma tomonni hisobga olmaslik","X-J"],["X-K","Amallar tartibidagi xato",null],["X-K1","Qavsni hisobga olmaslik","X-K"],["X-K2","Ko‘paytirish va bo‘lishni oldin bajarmaslik","X-K"],["X-L","Jadval, diagramma va rasmdan ma’lumot o‘qishdagi xato",null],["X-L1","Boshqa qator yoki ustundagi sonni olish","X-L"],["X-L2","Rasmdagi narsalarni noto‘g‘ri sanash yoki guruhlash","X-L"],["X-M","Kasr va ulushdagi xato",null],["X-M1","Ulushni butun bilan adashtirish","X-M"],["X-Z","Sababi noma’lum",null],["X-Z0","Xato javobdan sababni aniqlab bo‘lmaydi","X-Z"]]};
// </XK>
const XK_IX = new Map(XK.t.map(t => [t[0], t])), XK_HOLAT = new Set(['tasdiqlangan', 'taxminiy', 'nomalum']), XK_NOMALUM = 'X-Z0';
db.exec(`CREATE TABLE IF NOT EXISTS xato_bog(dars TEXT NOT NULL, qolip INTEGER NOT NULL, variant INTEGER NOT NULL, asosiy TEXT NOT NULL, yordamchi TEXT DEFAULT '',
  holat TEXT NOT NULL, kim INTEGER, at TEXT, PRIMARY KEY(dars,qolip,variant))`);
const xkMin = () => { const n = Math.floor(+getSet('xk_min')); return n >= 1 && n <= 20 ? n : 3; };
const xkTekshir = r => { // bitta bog'lanishni tekshirib, yoziladigan ko'rinishga keltiradi (xato bo'lsa sababini qaytaradi)
  const dars = String(r && r.dars || ''), q = Math.floor(+r.qolip), v = Math.floor(+r.variant), holat = String(r.holat || '');
  if (!KX.d[dars] || !(q >= 1 && q <= KX.d[dars][2].length) || !(v >= 0 && v <= 9)) return 'Qolip topilmadi';
  if (!XK_HOLAT.has(holat)) return 'Holat noto‘g‘ri';
  const asosiy = holat === 'nomalum' ? XK_NOMALUM : String(r.asosiy || ''), t = XK_IX.get(asosiy);
  if (!t || !t[2]) return 'Xato turi topilmadi (aniq xato kodi kerak)';
  if (holat !== 'nomalum' && asosiy === XK_NOMALUM) return 'Noma’lum sabab uchun holat «nomalum» bo‘lishi kerak';
  const yor = [...new Set((Array.isArray(r.yordamchi) ? r.yordamchi : []).map(String))].filter(k => k !== asosiy);
  if (yor.length > 3 || yor.some(k => !XK_IX.get(k) || !XK_IX.get(k)[2] || k === XK_NOMALUM) || (holat === 'nomalum' && yor.length)) return 'Yordamchi xato turi noto‘g‘ri';
  return { dars, qolip: q, variant: v, asosiy, yordamchi: yor.join(','), holat };
};
const xkYoz = (u, rows) => { const X = rows.map(xkTekshir), bad1 = X.findIndex(x => typeof x === 'string'); if (bad1 >= 0) bad((rows.length > 1 ? (bad1 + 1) + '-qator: ' : '') + X[bad1]);
  const ins = db.prepare('INSERT INTO xato_bog(dars,qolip,variant,asosiy,yordamchi,holat,kim,at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(dars,qolip,variant) DO UPDATE SET asosiy=excluded.asosiy,yordamchi=excluded.yordamchi,holat=excluded.holat,kim=excluded.kim,at=excluded.at'), t = now();
  tx(() => { for (const x of X) ins.run(x.dars, x.qolip, x.variant, x.asosiy, x.yordamchi, x.holat, u.id, t); }); return X.length; };
A['xk.get'] = u => { need(isTeam(u)); const son = { tasdiqlangan: 0, taxminiy: 0, nomalum: 0 }; for (const r of all('SELECT holat,count(*) n FROM xato_bog GROUP BY holat')) son[r.holat] = r.n;
  return { v: XK.v, turlar: XK.t.map(t => ({ kod: t[0], nom: t[1], umumiy: t[2] })), boglanish: son, chegara: xkMin() }; };
A['xk.royxat'] = (u, b) => { need(isTeam(u)); const dars = String(b.dars || ''); if (!KX.d[dars]) bad('Dars topilmadi');
  return { dars, rows: all('SELECT qolip,variant,asosiy,yordamchi,holat,at FROM xato_bog WHERE dars=? ORDER BY qolip,variant', dars).map(r => ({ ...r, yordamchi: r.yordamchi ? r.yordamchi.split(',') : [] })) }; };
A['xk.boglash'] = (u, b) => { need(isTeam(u)); return { ok: true, n: xkYoz(u, [b]) }; }; // bitta xato javobni xato turiga bog'lash yoki holatini o'zgartirish
A['xk.yukla'] = (u, b) => { need(isTeam(u)); const rows = Array.isArray(b.rows) ? b.rows : []; if (!rows.length || rows.length > 2000) bad('1 tadan 2 000 tagacha qator'); return { ok: true, n: xkYoz(u, rows) }; }; // audit natijasini to'plab yuklash
A['xk.sozla'] = (u, b) => { need(u.role === 'ceo'); const n = Math.floor(+b.chegara); if (!(n >= 1 && n <= 20)) bad('Chegara 1 dan 20 gacha'); setSet('xk_min', n); return { ok: true, chegara: n }; };
// Bolaning xatolari bo'yicha diagnostika. Dalil: serverdan berilgan misolga BIRINCHI urinishdagi xato javob, qolipi aniq (noaniq qolip taxmin qilinmaydi),
// bog'lanishi TASDIQLANGAN. Sanoq — turli qoliplar soni (bitta qolipdagi takror xato bitta misol). Yordamchi tur ko'rsatiladi, lekin sanalmaydi.
const kxXato = sid => {
  const B = new Map(); for (const r of all("SELECT dars,qolip,variant,asosiy,yordamchi FROM xato_bog WHERE holat='tasdiqlangan' AND asosiy<>?", XK_NOMALUM)) B.set(r.dars + ' ' + r.qolip + ' ' + r.variant, r);
  const son = { tasdiqlangan: 0, boshqa: 0 }, G = new Map(), min = xkMin();
  if (B.size) for (const r of all("SELECT dars,qolip,xato,at FROM javoblar WHERE student_id=? AND urinish=1 AND togri=0 AND qolip IS NOT NULL AND xato IS NOT NULL AND manba='srv' AND rejim IN ('m','t') ORDER BY id DESC LIMIT ?", sid, KP_QATOR)) {
    const a = KX.d[r.dars] ? KX_NOM[r.dars][kxSha(r.qolip)] : null, b = a && a.length === 1 ? B.get(r.dars + ' ' + (a[0] + 1) + ' ' + r.xato) : null;
    if (!b) { son.boshqa++; continue; } son.tasdiqlangan++;
    const g = G.get(b.asosiy) || (G.set(b.asosiy, { q: new Set(), n: 0, yor: new Set(), oxirgi: r.at }), G.get(b.asosiy));
    g.q.add(r.dars + ' ' + a[0]); g.n++; if (b.yordamchi) for (const y of b.yordamchi.split(',')) g.yor.add(y);
  }
  const turlar = [...G].map(([k, g]) => { const t = XK_IX.get(k), um = XK_IX.get(t[2]); return { kod: k, nom: t[1], umumiy: um ? um[1] : '', misollar: g.q.size, javoblar: g.n, yordamchi: [...g.yor], oxirgi: g.oxirgi,
    holat: g.q.size >= min ? 'ehtimoliy_qiyinchilik' : 'kuzatuvda' }; }).sort((a, b) => b.misollar - a.misollar || (a.kod < b.kod ? -1 : 1));
  return { chegara: min, turlar, qiyinchilik: turlar.filter(t => t.holat === 'ehtimoliy_qiyinchilik').map(t => ({ kod: t.kod, nom: t.nom, misollar: t.misollar })), javoblar: son, eslatma: 'Bu ehtimoliy qiyinchilik, tashxis emas.' };
};

module.exports = { XK, kxXato };
