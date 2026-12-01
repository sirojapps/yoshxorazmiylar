# PROGRESS — qayerda to'xtaldik

Holatlar: **Bajarilmagan** · **Jarayonda** · **Bajarilgan** · **Testdan o'tgan** · **Kutilmoqda** (tashqi ma'lumot yoki tasdiq).
Reja: `MASTER_PLAN.md`. Topilmalar: `AUDIT.md`. Har ish bo'lagi oxirida shu fayl yangilanadi.

## Hozirgi holat (30.11.2026)

- **Yagona reja: `MASTER_PLAN.md`** (30.11 qayta tuzildi, Siroj tasdiqladi). Yangi vazifa faqat o'sha yerga qo'shiladi.
- **30.11 (kech): chiqarish ajratildi** — `main` → faqat sinov sayti; asosiy saytga faqat "Run workflow" tugmasi bilan.
- **01.12: dars/mashq tugashi serverda** (`dars_voqea`), **mukofot va bilim alohida** (`holat.get`), **individual reja** (`reja.get`). Testdan o'tgan, sinov saytida. Xato katalogi tuzilishi tasdiqlangan (01.12 06:54), texnik mexanizmi — jarayonda.
- **30.11 (kech): o'quv yo'li bali serverda** (`yolHisob`, `tekshiruv/yol.js`): ball, yulduz, tugagan mavzu soni serverda; tarix kamaymaydi. Testdan o'tgan, sinov saytida. Qolgani: dars/mashq dalili, `kj_prog` medallari.
- **30.11 (kech): ko'nikmalar xaritasi v6 serverda**, dars testi qoidalari, bilim pasporti (`pasport.get`) va individual tavsiya yozildi, `tekshiruv/pasport.js` dan o'tdi. Sinov saytida. Asosiy saytga chiqmagan. Kabinetlarda ko'rinishi hali yo'q.

- 1-bosqich tugadi. Siroj 29.11 21:30 (Toshkent) tartibni tasdiqladi: **1) tashqi zaxira → 2) har javobni serverda saqlash (5-bosqich) → 3) dars dvigateli (6-bosqich)**; qolgani keyin.
- **2.1 tashqi zaxira** tugadi, haqiqiy saytda tasdiqlangan.
- **5.1 javoblar daftari** (Siroj 29.11 22:10 "ha"): yozildi, sinovdan o'tdi, saytga chiqarildi. Hozir faqat ma'lumot yig'iladi.
- Keyingi (har biri alohida "qil"): 5.2 ball/medalni shu daftardan serverda hisoblash; ota-ona kabinetida "qaysi mavzuda qiynalyapti" ko'rinishi (7-bosqichning boshi); 2.2 yangilanish.
- **30.11: 6-bosqich boshlandi** (Siroj 29.11 "MUHIM TUZATISH": darslar qayta yozilmaydi, misollar bazasiga ulanadi). 61 darsning hammasi ulandi: mashq (3–5-pog'ona) va test savoli bazadan, javob tekshiruvi va test bahosi serverda, xato varianti daftarga yoziladi. Dars fayllari o'zgarmadi.

## 1-bosqich — Audit

| Vazifa | Holat | Dalil |
|---|---|---|
| Kodni o'rganish (`server.js`, `index.html`, `install.sh`, CI, arxivlar, sinovlar) | Bajarilgan | `AUDIT.md` 1-bo'lim |
| Ishlayotgan funksiyalar ro'yxati | Testdan o'tgan | `tekshiruv/funksiyalar.json`; `node tekshiruv/funksiyalar.js` → hech narsa yo'qolmagan |
| Yo'qolishni avtomatik tekshirish | Testdan o'tgan | bitta amal nomini buzib ko'rildi — sinov tutdi |
| Rollar sinovi (mavjud) | Testdan o'tgan | `tekshiruv/huquq.js`: 148 amal, 7 300 chaqiriq, 0 xato (29.11) |
| Yuklama o'lchovi (30 000 o'quvchi) | Bajarilgan | `AUDIT.md` 4-bo'lim; sinov mashinasida, haqiqiy serverda emas |
| Critical/High/Medium/Low audit | Bajarilgan | `AUDIT.md` 5-bo'lim: 1 Critical, 8 High, 12 Medium, 5 Low |
| Oldingi auditlarni qayta tekshirish | Bajarilgan | `AUDIT.md` 6-bo'lim |
| Reja | Bajarilgan | `MASTER_PLAN.md` |
| Zaxira (bosqich oldidan) | Kutilmoqda | kod o'zgarmagani uchun kerak bo'lmadi; 2-bosqich boshida Siroj serverda nusxa borligini tasdiqlaydi |
| 61 darsning matematik auditi | Bajarilmagan | 6-bosqichga qoldirildi (`AUDIT.md` 7-bo'lim) |

## 2-bosqich — Critical va High xavfsizlik

| # | Vazifa | Holat |
|---|---|---|
| 2.1 | Tashqi shifrlangan zaxira (Telegramga, har kecha) | Testdan o'tgan (mahalliy: `tekshiruv/zaxira.js` 29 tekshiruv, `huquq.js` 7 350). Haqiqiy saytda tasdiqlandi: 29.11 22:02 Siroj Telegramiga 12 MB nusxa keldi (56 maktab, 12 147 o'quvchi) |
| 2.2 | Yangilanish: commit solishtirish, qayta urinish, xabar | Testdan o'tgan (`tekshiruv/yangilanish.js`); serverda Siroj install.sh ni bir marta qo'lda ishga tushiradi |
| 2.3 | PIN urinish hisobi bazada | Testdan o'tgan (`tekshiruv/pin-blok.js`) |
| 2.4 | CEO 2FA | Testdan o'tgan (`tekshiruv/ceo-kod.js`); zaxira tiklashda parolni qayta so'rash — hali yo'q |
| 2.5 | Origin tekshiruvi, so'rov chegarasi | Testdan o'tgan (`tekshiruv/origin.js`). Umumiy so'rov chegarasi qo'shilmadi (kirishda bor; yuklama sinovida server bemalol) |
| 2.6 | Sinov bazasi niqobini to'ldirish | Testdan o'tgan (`tekshiruv/niqob.js`); serverda install.sh bir marta (NIQOB_V=4, sinov PIN'lari yangilanadi) |
| 2.7 | CI: funksiyalar, yuklama, XSS sinovi | Testdan o'tgan: CI'da `yuk.js` (CHEGARA), `xss.js` (4 rol, 12 bo'lim), `origin.js`, `niqob.js` |
| 2.8 | Oddiy kuzatuv (Telegram ogohlantirish) | Testdan o'tgan (`tekshiruv/kuzatuv.js`); qorovul uchun Siroj install.sh ni yana bir marta ishga tushiradi |

## 5-bosqich — Natijalarni serverda hisoblash

| # | Vazifa | Holat |
|---|---|---|
| 5.1 | Har javob serverda (`javoblar`, `jv.yoz`, `jv.xulosa`, `/darslar/jv.js`) | Testdan o'tgan (`tekshiruv/javoblar.js` 29 tekshiruv; 61 dars brauzerda) |
| 5.3 | Internet uzilganda navbat | Testdan o'tgan (5.1 ichida) |
| 5.2 | Ball, medal, dars tugallangani serverda | Bajarilmagan |
| — | To'g'ri/xatoni server o'zi tekshirishi | Testdan o'tgan — bazadan berilgan savollar uchun (`mq.javob`, `mq.natija`; `tekshiruv/mq.js`). Darsning o'z savollari (1–2-pog'ona) hali sahifada tekshiriladi |

## 6-bosqich — Dars dvigateli: mavjud darslar + misollar bazasi

**Yagona mavzu identifikatori** (Siroj 30.11): darslar, misollar, testlar va bilim pasporti bitta mavzu kodiga bog'lanadi — bu mavzular daraxtidagi kod (`PB_TOPICS`, masalan 3C3). Eski kodlar (3m8, fayl nomlari) va javoblar daftaridagi tarixiy yozuvlar o'zgarmaydi; moslik `server.js` dagi `DARS_MAVZU` ro'yxatida, o'qishda qo'llanadi. Ro'yxatga faqat nomi va mazmuni to'liq mos dars kiradi.

| # | Vazifa | Holat |
|---|---|---|
| 6.1 | 61 dars va 2 440 qolip ro'yxati, dars ↔ qolip xaritasi | Bajarilgan: dars kodi = qoliplar fayli kodi, 61/61 ulangan, bazasiz dars yo'q. Xarita: loyiha fayllari `dars-baza-moslik/xarita.json` |
| 6.2 | Savol, javob tekshiruvi, test bahosi serverda | Testdan o'tgan (`tekshiruv/mq.js`, CI) |
| 6.3 | Xato turlari daftarda (bilim diagnostikasi uchun) | Bajarilgan: `javoblar.qolip`, `javoblar.xato` (7 320 xato varianti, hammasi izohli). Ko'rinishi (ota-ona, ustoz) — keyingi ish. 01.12: 7 320 xato javob xato turiga taxminan bog'landi (6 927 taxminiy, 393 noma'lum; tasdiqlangani 0, serverga yuklanmagan) — jamoa tekshiruvi kutilmoqda |
| 6.4 | "Ustoz yechadi" bazadagi qadamlar bilan | Testdan o'tgan |
| 6.5 | 61 darsda brauzer sinovi, 2 440 rasm telefonda | Bajarilgan (qo'lda; CI da 2A1, 2A7) |
| 6.6 | 3–4-sinf dars kodlarini mavzular daraxti (PB_TOPICS) bilan moslash | 30.11: nomi va mazmuni to'liq mos 8 dars bog'landi (`DARS_MAVZU`, testdan o'tgan). Qolgan 34 tasi — Kutilmoqda: taqqoslash jadvali tayyor, qaror Siroj bilan birga: https://claude.ai/artifact/TmXQ68BcgD9VC4ncwmR3bb |
| 6.7 | Bazadagi savollarga ovoz | Bajarilmagan (dars o'z savollarida ovoz bor; bazadagi savol matn bilan) |

## 3–4, 7–10-bosqichlar
Bajarilmagan. Bandlar `MASTER_PLAN.md` da; bosqich boshlanganda shu yerga jadval qo'shiladi.

## Siroj qarori kutilayotgan savollar

1. ~~Qaysi bosqichdan boshlaymiz~~ — hal bo'ldi (29.11 21:30: tashqi zaxira → javoblar serverda → dars dvigateli).
2. ~~Tashqi zaxira qayerga~~ — hal bo'ldi (Telegram, shifrlangan; 2.1).
3. GitHub ombori yopiq qilinsinmi (Y7) — Siroj 29.11 23:49: obuna bilan birga.
4. Katta fayllar (rasm, ovoz, dars) gitdan tashqariga chiqarilsinmi (Y6) — ochiq.
5. 3–4-sinfning qolgan 34 darsi qaysi test mavzusiga to'g'ri keladi — taqqoslash jadvali tayyor (6.6), pedagogik qaror Siroj bilan birga. 8 tasi bog'landi (30.11).

## Ish jurnali

- **29.11.2026** — 1-bosqich. Kod `1642a9d` o'rganildi; `huquq.js` va `yuk.js` ishga tushirildi; `AUDIT.md`, `MASTER_PLAN.md`, `PROGRESS.md`, `tekshiruv/funksiyalar.*` yozildi. Sayt kodi va baza o'zgarmadi.
- **29.11.2026 (2)** — 2.1 tashqi zaxira: `server.js` (`tashqiZaxira`, `backup.tashqi`), `k/ceo.html` v154, `tekshiruv/zaxira.js`, CI ga `funksiyalar.js` + `zaxira.js` + 7-Zip. Tafsilot `CHANGELOG.md`.
- **29.11.2026 (3)** — 5.1 javoblar daftari: `server.js` (`javoblar` jadvali, `jv.yoz`, `jv.xulosa`, `/darslar/jv.js`), `tekshiruv/javoblar.js`, CI. Dars fayllari va kabinetlar o'zgarmadi.
- **29.11.2026 (4)** — 7.1 "Yordamingiz kerak" javoblar daftaridan (`jvQiyin`, `k/ota.html` v14). Keyingi takliflar: mavzuga xos maslahat matnlari; sinf rahbari kabinetida shu ko'rinish; 5.2 ball serverda.
- **29.11.2026 (5)** — Siroj 23:49: omborni yopish obuna bilan birga; qolganlari (2.2, 2.3, 2.4, CEO tezligi) tartib bilan. 2.2 yozildi.
- **30.11.2026** — 2.5 begona saytdan POST to'siladi, 2.7 CI (origin, yuklama chegarasi, XSS); 2.6 sinov sayti niqobi (NIQOB_V=4); 2.8 kuzatuv (disk, zaxira, qorovul). Tafsilot `CHANGELOG.md`.
- **30.11.2026** — Miqyos (Y2/4.6 birinchi qismi): CEO ma'lumoti bo'laklab (`bolak.st`, `bolak.res`); 100 000 o'quvchida boshqalar kutishi 4,1 s → 0,3 s. Kirish belgisi bazada xeshda, umumiy so'rov chegarasi, haftalik zaxiradan tiklash sinovi.
- **30.11.2026** — Y2 birinchi qadam: CEO state'da suratlar o'qilmaydi (~45% tezroq suratli bazada). To'liq yechim 4.6 ga qoldi (o'lchov: 30 000 o'quvchida 15 MB, ~0,5 s bitta so'rov).
- **30.11.2026 (2)** — 6-bosqich: darslar misollar bazasiga ulandi (`mq.*` amallari, `/darslar/mq.js`, `/darslar/mq.css`, `javoblar.qolip/xato`), `tekshiruv/mq.js`, CI. Dars fayllari o'zgarmadi. Tafsilot `CHANGELOG.md`.
- **30.11.2026 (3)** — 6.6: yagona mavzu identifikatori; 8 dars bog'landi (`DARS_MAVZU`, `darsMavzu`, `jv.xulosa`.mavzu, `tk.get`.darsMavzu), `tekshiruv/javoblar.js`. Qolgan 34 dars uchun taqqoslash jadvali. Dars fayllari, qoliplar va baza o'zgarmadi.
