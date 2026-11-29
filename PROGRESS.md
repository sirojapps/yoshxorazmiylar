# PROGRESS — qayerda to'xtaldik

Holatlar: **Bajarilmagan** · **Jarayonda** · **Bajarilgan** · **Testdan o'tgan** · **Kutilmoqda** (tashqi ma'lumot yoki tasdiq).
Reja: `MASTER_PLAN.md`. Topilmalar: `AUDIT.md`. Har ish bo'lagi oxirida shu fayl yangilanadi.

## Hozirgi holat (29.11.2026)

- 1-bosqich tugadi. Siroj 29.11 21:30 (Toshkent) tartibni tasdiqladi: **1) tashqi zaxira → 2) har javobni serverda saqlash (5-bosqich) → 3) dars dvigateli (6-bosqich)**; qolgani keyin.
- **2.1 tashqi zaxira** tugadi, haqiqiy saytda tasdiqlangan.
- **5.1 javoblar daftari** (Siroj 29.11 22:10 "ha"): yozildi, sinovdan o'tdi, saytga chiqarildi. Hozir faqat ma'lumot yig'iladi.
- Keyingi (har biri alohida "qil"): 5.2 ball/medalni shu daftardan serverda hisoblash; ota-ona kabinetida "qaysi mavzuda qiynalyapti" ko'rinishi (7-bosqichning boshi); 2.2 yangilanish.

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
| — | To'g'ri/xatoni server o'zi tekshirishi | Bajarilmagan — 6-bosqichga bog'liq (savollar dars ichida tuziladi) |

## 3–4, 6–10-bosqichlar
Bajarilmagan. Bandlar `MASTER_PLAN.md` da; bosqich boshlanganda shu yerga jadval qo'shiladi.

## Siroj qarori kutilayotgan savollar

1. Qaysi bosqichdan boshlaymiz (tavsiya: 2-bosqich, avval 2.1 va 2.2).
2. Tashqi zaxira qayerga saqlansin (2.1 boshlanganda so'raladi).
3. GitHub ombori yopiq qilinsinmi — darslar va misollar hozir hamma uchun ochiq (Y7).
4. Katta fayllar (rasm, ovoz, dars) gitdan tashqariga chiqarilsinmi (Y6).

## Ish jurnali

- **29.11.2026** — 1-bosqich. Kod `1642a9d` o'rganildi; `huquq.js` va `yuk.js` ishga tushirildi; `AUDIT.md`, `MASTER_PLAN.md`, `PROGRESS.md`, `tekshiruv/funksiyalar.*` yozildi. Sayt kodi va baza o'zgarmadi.
- **29.11.2026 (2)** — 2.1 tashqi zaxira: `server.js` (`tashqiZaxira`, `backup.tashqi`), `k/ceo.html` v154, `tekshiruv/zaxira.js`, CI ga `funksiyalar.js` + `zaxira.js` + 7-Zip. Tafsilot `CHANGELOG.md`.
- **29.11.2026 (3)** — 5.1 javoblar daftari: `server.js` (`javoblar` jadvali, `jv.yoz`, `jv.xulosa`, `/darslar/jv.js`), `tekshiruv/javoblar.js`, CI. Dars fayllari va kabinetlar o'zgarmadi.
- **29.11.2026 (4)** — 7.1 "Yordamingiz kerak" javoblar daftaridan (`jvQiyin`, `k/ota.html` v14). Keyingi takliflar: mavzuga xos maslahat matnlari; sinf rahbari kabinetida shu ko'rinish; 5.2 ball serverda.
- **29.11.2026 (5)** — Siroj 23:49: omborni yopish obuna bilan birga; qolganlari (2.2, 2.3, 2.4, CEO tezligi) tartib bilan. 2.2 yozildi.
- **30.11.2026** — Y2 birinchi qadam: CEO state'da suratlar o'qilmaydi (~45% tezroq suratli bazada). To'liq yechim 4.6 ga qoldi (o'lchov: 30 000 o'quvchida 15 MB, ~0,5 s bitta so'rov).
