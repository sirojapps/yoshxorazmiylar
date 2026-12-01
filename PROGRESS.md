# PROGRESS — qayerda to'xtaldik

Holatlar: **Bajarilmagan** · **Jarayonda** · **Bajarilgan** · **Testdan o'tgan** · **Kutilmoqda** (tashqi ma'lumot yoki tasdiq).
Reja: `MASTER_PLAN.md`. Topilmalar: `AUDIT.md`. Har ish bo'lagi oxirida shu fayl yangilanadi.

## Hozirgi holat (01.12.2026, kod bilan solishtirilgan)

- **Asosiy sayt:** `chiqarish` = `07b84d8` (30.11). Undan keyingi hamma ish faqat `main` da, ya'ni **sinov saytida**. Asosiy saytga Siroj «Run workflow» bosganda chiqadi; keyin serverda `install.sh` bir marta qo'lda yuritiladi (`DEPLOYMENT.md`).
- **Yagona reja:** `MASTER_PLAN.md`. Yangi vazifa faqat o'sha yerga qo'shiladi.
- **01.12: texnik arxitektura yakunlandi (sinov saytida).** Server kodi bo'laklarda (`src/server/`), asosiy va sinov sayti bitta manbadan yig'iladi; CEO ma'lumoti sahifalab; tiklashda parol qayta so'raladi; o'quv yo'lida mahalliy hisob ko'rinmaydi; tarjima mexanizmi; baza va katta fayllar tekshiruvi; asosiy saytga avtomatik chiqish yo'qligi sinovi; 5 texnik hujjat. Tafsilot pastda («Texnik arxitektura») va `CHANGELOG.md` da.
- **01.12 kech: Sirojning 16:40 dagi 8 qarori bajarildi (sinov saytida).** Quyidagi «8 qaror» bo'limi. Asosiy sayt, haqiqiy baza va ombor tarixi o'zgarmagan.
- **Pedagogik mexanizmlar o'zgarmagan:** 61 dars, 2 440 qolip, 214 ko'nikma, besh pog'onali mashq, mukofot va bilim darajasi alohida, bilim pasporti, individual reja.
- **Tasdiq kutayotganlar** (texnik ishni to'xtatmaydi): xato tasnifi (6 927 taxminiy, 393 noma'lum; tasdiqlangani 0), katalogga 5 yangi tur loyihasi, konspekt mazmuni. Ro'yxat: `MASTER_PLAN.md` 5.1.

## Mustaqil audit kamchiliklari (01.12.2026 18:26) — holat

| № | Kamchilik | Holat | Dalil |
|---|---|---|---|
| 1 | Dars davomiyligi sahifa yuborgan `davom_ms` bilan tasdiqlanardi | Tuzatildi, testdan o'tgan: seans va vaqt server soati bilan; internet uzilishi hisobga olingan | `src/server/17-javoblar-daftari.js` (`dvDalil`), `tekshiruv/yol.js` |
| 2 | Sahifa `mq-` kodli javob yoza olardi | Tuzatildi, testdan o'tgan: `javoblar.manba='srv'` ni faqat server yozadi; mashq, test, `kxNatija`, pasport, diagnostika va reja shu belgi bilan | 17, 18, 19, 20-modullar; `tekshiruv/yol.js`, `tarix.js` |
| 3 | Arxivlar ro'yxati commitga bog'lanmagan edi | Tuzatildi, testdan o'tgan: `kontent.kalit` 2-qator, `install.sh`, `arxiv.yml` | `tekshiruv/arxiv-ornatish.js`, `yangilanish.js` |
| 4 | Salbiy sinovlar; `tarix.js` CI da | Bajarilgan: 15 salbiy sinov; `tarix.js` har yuklashda yuritiladi | `chiqarish.yml` |

Sinov: 29 to'plam (CI dagi hammasi, `tarix.js` bilan), xato yo'q. O'zgargan sonlar: `yol.js` 38 → 46, `tarix.js` 15 → 17, `arxiv-ornatish.js` 16 → 22, `yangilanish.js` 17 → 18. Tarixiy ball (4 321), belgilar, medallar va test natijalari saqlangan (`tarix.js`).

## 8 qaror (01.12.2026 16:40) — holat

| № | Qaror | Holat | Dalil |
|---|---|---|---|
| 1 | Ombor va tarixi saqlansin | Bajarilgan | hech narsa o'chirilmagan, tarix qayta yozilmagan, yangi ombor ochilmagan |
| 2 | Darslar, rasmlar, ovozlar, kabinet sahifalari alohida fayllarda; arxiv chiqarishda avtomatik yig'ilsin | Testdan o'tgan (sinov muhitida). To'liq ishga tushishi: serverda yangi `install.sh` yuritilgach | `kontent/` (4 133 fayl), `asbob/arxiv.js`, `arxiv.yml`, `tekshiruv/arxiv-ornatish.js`, `arxivlar.js`, `yangilanish.js` |
| 3 | Server modullari to'liq mustaqil | Testdan o'tgan | `src/server/` (29 modul), `tekshiruv/modullar.js` |
| 4 | Dars va mashq tugashi server dalili bilan; tarix va pedagogik qoidalar saqlansin | Testdan o'tgan | `tekshiruv/yol.js`, `sahifa.js`, `tarix.js` (eski ball 4 321 va belgilar saqlangan) |
| 5 | Chiqarish shoxini himoyalash ko'rsatmasi | Bajarilgan (ko'rsatma). Sozlamani Siroj bajaradi | `DEPLOYMENT.md` 3-bo'lim; `tekshiruv/chiqarish.js` |
| 6 | Baza bog'lanishlari va xavfsiz migratsiya | Testdan o'tgan (sinov muhitida). Asosiy saytda qoidalar o'chiq | `tekshiruv/baza.js`, `MIGRATION.md` 3 va 5-bo'lim |
| 7 | Sinov to'plamlarini qayta o'tkazish | Bajarilgan: avvalgi 27 ta + 2 yangi = 29, xato yo'q | quyidagi jadval |
| 8 | MASTER_PLAN va hujjatlar | Bajarilgan | `MASTER_PLAN.md`, `CHANGELOG.md`, `ARCHITECTURE.md`, `SECURITY.md`, `MIGRATION.md`, `DEPLOYMENT.md`, `CLAUDE.md` |

Saqlangani (sinov bilan): 61 dars (`darslar.js`, `arxiv-ornatish.js`), 2 440 qolip va 214 ko'nikma (`pasport.js`, `mq.js`), rasm va ovoz fayllari (arxivdagi bilan baytma-bayt bir xil), tarixiy natijalar (`tarix.js`), 184 amal (`funksiyalar.js`).

### 8 qarordan keyingi tekshiruv natijalari (01.12.2026 kech)

Bog'lanish qoidalari yoqilgan holda (`YX_BOG=1`) o'tkazildi.

| Sinov | Tekshiruvlar | Natija | | Sinov | Tekshiruvlar | Natija |
|---|---|---|---|---|---|---|
| `arxivlar.js` | 9 | o'tdi | | `niqob.js` | 6 | o'tdi |
| `arxiv-ornatish.js` (yangi) | 16 | o'tdi | | `origin.js` | 9 | o'tdi |
| `baza.js` | 39 | o'tdi | | `pasport.js` | 63 | o'tdi |
| `bolak.js` | 24 | o'tdi | | `pin-blok.js` | 5 | o'tdi |
| `ceo-kod.js` | 18 | o'tdi | | `sahifa.js` | 21 | o'tdi |
| `chiqarish.js` | 30 | o'tdi | | `sessiya.js` | 9 | o'tdi |
| `darslar.js` | 61 dars | o'tdi | | `tarjima.js` | 37 | o'tdi |
| `funksiyalar.js` | 184 amal | o'tdi | | `tarix.js` | asosiy sayt kodi `07b84d8` bazasi ustida | o'tdi |
| `google.js` | 49 | o'tdi | | `tiklash.js` | 16 | o'tdi |
| `huquq.js` | rollar va huquq | o'tdi | | `xss.js` | 19 | o'tdi |
| `javoblar.js` | 37 | o'tdi | | `yangilanish.js` | 17 | o'tdi |
| `konspekt.js` | 18 | o'tdi | | `yol.js` | 38 | o'tdi |
| `kuzatuv.js` | 14 | o'tdi | | `yuk.js` | 12 holat chegarada | o'tdi |
| `modullar.js` (yangi) | 11 | o'tdi | | `zaxira.js` | 30 | o'tdi |
| `mq.js` | 63 | o'tdi | | | | |

Jami 29 sinov to'plami, xato yo'q. Birinchi to'liq o'tkazishda ikkitasi (`niqob.js`, `sahifa.js`) yiqildi: birinchisida sinov ma'lumoti yangi bog'lanish qoidasiga zid edi, ikkinchisi sahifaning yangi xulqini (dalilni qayta so'rash) kutmagan edi. Ikkalasi tuzatildi va qayta o'tdi. Hammasi sinov mashinasida; haqiqiy server va bazada hech narsa yuritilmagan.

## Texnik arxitektura (01.12.2026) — Siroj 15:22 topshirig'i

| Vazifa | Holat | Dalil |
|---|---|---|
| Server kodini vazifasiga qarab bo'laklarga ajratish | Testdan o'tgan | `src/server/` (29 bo'lak), `asbob/yig.js --tekshir`; birinchi ajratishda yig'ilgan fayl eski `server.js` bilan baytma-bayt bir xil edi. Bo'laklar hali bitta doirada ulanadi (`ARCHITECTURE.md` 3-bo'lim) |
| Asosiy va sinov sayti uchun yagona kod manbasi | Testdan o'tgan | `test-server.js`, `test-index.html` yig'iladi; muhit, baza va chiqarish huquqi alohida |
| Dizayn, pedagogik kontent va hisobni ajratish | Bajarilgan | `ARCHITECTURE.md` 2-bo'lim; hisob API orqali tayyor chiqadi |
| Mavjud API va funksiyalar buzilmagani | Testdan o'tgan | `tekshiruv/funksiyalar.js`: hech narsa yo'qolmagan; `huquq.js` |
| Tarjima mexanizmi (kontent tarjima qilinmagan) | Testdan o'tgan | `src/server/22-tarjima.js`, `tekshiruv/tarjima.js` |
| Baza: bog'lanishlar, indekslar, migratsiyalar, tiklash | Testdan o'tgan | `baza.tekshir`, `tekshiruv/baza.js`, `tiklash.js`, `MIGRATION.md`. Haqiqiy bazadagi egasiz yozuvlar soni ko'rilmagan (kirish yo'q) |
| Katta fayllar tartibi | Bajarilgan | `tekshiruv/arxivlar.js`, `ARCHITECTURE.md` 8-bo'lim. Hech narsa ko'chirilmagan va o'chirilmagan |
| CEO ma'lumotini yuklash va sahifalash | Testdan o'tgan | `bolak.cert`, `pins {sah:1}`; `tekshiruv/bolak.js`, `sahifa.js`. Qolgani: `ceo.mk`, eski bosh sahifadagi PIN ekrani |
| O'quv yo'lidagi mahalliy hisobning vaqtincha ko'rinishi | Testdan o'tgan | `k/yol/index.html`; `tekshiruv/sahifa.js` (server javobigacha ekranda eski holat) |
| Tiklashda qo'shimcha autentifikatsiya | Testdan o'tgan | `backup.restore` (`sir`), `tekshiruv/tiklash.js`, `sahifa.js` |
| Asosiy saytga avtomatik chiqish yo'qligi | Testdan o'tgan | `tekshiruv/chiqarish.js`. Topilma: `chiqarish` shoxi GitHub'da himoyalanmagan (Siroj sozlaydi) |
| 5 yangi xato turi: kod va ta'rif loyihasi | Bajarilgan (loyiha) | loyiha fayllari `xato-turlari/yangi-5-tur-loyiha.md`. Serverga kiritilmagan |
| Taxminiy va noma'lum tasnif avtomatik tasdiqlanmagani | Tekshirilgan | serverda tasdiqlangan bog'lanish 0; hech narsa yuklanmagan |
| Hujjatlar | Bajarilgan | `ARCHITECTURE.md`, `SECURITY.md`, `MIGRATION.md`, `BACKUP_RESTORE.md`, `DEPLOYMENT.md` |

### Avvalgi tekshiruv natijalari (01.12.2026, 15:22 topshirig'i yakunida)

| Sinov | Nimani tekshiradi | Tekshiruvlar | Natija |
|---|---|---|---|
| `arxivlar.js` | Katta fayllar: yig‘indi, hajm, 61 dars | 8 | o‘tdi |
| `baza.js` | Baza: bog‘lanish, indeks, migratsiya, o‘chirish va qaytarish | 26 | o‘tdi |
| `bolak.js` | CEO ma’lumoti bo‘laklab, eski bilan aynan bir xil | 24 | o‘tdi |
| `ceo-kod.js` | CEO kirishida Telegram kodi | 18 | o‘tdi |
| `chiqarish.js` | Asosiy saytga avtomatik chiqish yo‘q | 22 | o‘tdi |
| `funksiyalar.js` | Funksiyalar ro‘yxati: hech narsa yo‘qolmagan | — | o‘tdi |
| `google.js` | Google qidiruvi qoidasi | 49 | o‘tdi |
| `huquq.js` | Rollar va kirish huquqi: 183 amal, 9 050 chaqiriq, server xatosi 0 | — | o‘tdi |
| `javoblar.js` | Javoblar daftari, dars voqealari | 37 | o‘tdi |
| `konspekt.js` | Konspekt maydonlari | 18 | o‘tdi |
| `kuzatuv.js` | Kuzatuv xabarlari | 14 | o‘tdi |
| `mq.js` | Mashq va test bazadan, baho serverda (besh pog‘ona) | 63 | o‘tdi |
| `niqob.js` | Sinov bazasi niqobi | 6 | o‘tdi |
| `origin.js` | Begona saytdan so‘rov to‘siladi | 9 | o‘tdi |
| `pasport.js` | Ko‘nikmalar xaritasi, dars testi qoidalari, pasport, tavsiya, xato diagnostikasi | 63 | o‘tdi |
| `pin-blok.js` | PIN urinishlari bloki | 5 | o‘tdi |
| `sahifa.js` | Sahifalar brauzerda: o‘quv yo‘li, PIN, tiklash oynasi | 19 | o‘tdi |
| `sessiya.js` | Kirish belgisi, so‘rov chegarasi | 9 | o‘tdi |
| `tarjima.js` | Tarjima mexanizmi | 37 | o‘tdi |
| `tiklash.js` | Tiklashda qo‘shimcha parol, ma’lumot qaytishi | 16 | o‘tdi |
| `xss.js` | Zararli matn (4 rol) | 19 | o‘tdi |
| `yangilanish.js` | Serverdagi yangilovchi | 11 | o‘tdi |
| `yol.js` | O‘quv yo‘li bali, mukofot va bilim alohida, individual reja | 33 | o‘tdi |
| `yuk.js` | Yuklama: 30 000 o‘quvchi, 12 holat, hammasi chegarada (aralash yuk 628 so‘rov/s, p95 114 ms; sinov mashinasida) | — | o‘tdi |
| `zaxira.js` | Tashqi zaxira va undan tiklash | 30 | o‘tdi |
| `darslar.js` | 61 dars brauzerda: hammasi ochildi, skript xatosi yo‘q, daftar va bazaga ulangan | 61 | o‘tdi |
| `tarix.js` | Tarixiy ma’lumot: asosiy saytdagi kod (`07b84d8`) yaratgan baza yangi kod bilan ochiladi; natija, ball, medal, javob saqlanadi, eski PIN bilan kiriladi | 15 | o‘tdi |

Jami 27 sinov to‘plami, xato yo‘q. Hammasi sinov mashinasida (bu yerda) o‘tkazildi; `tarix.js` dan boshqasi GitHub tekshiruvida ham yuritiladi. Haqiqiy serverda va haqiqiy bazada hech narsa yuritilmagan.

## Avvalgi holat yozuvlari (29–30.11)

- 1-bosqich tugadi. Siroj 29.11 21:30 (Toshkent) tartibni tasdiqladi: **1) tashqi zaxira → 2) har javobni serverda saqlash (5-bosqich) → 3) dars dvigateli (6-bosqich)**; qolgani keyin.
- **2.1 tashqi zaxira** tugadi, haqiqiy saytda tasdiqlangan.
- **5.1 javoblar daftari** (Siroj 29.11 22:10 "ha"): yozildi, sinovdan o'tdi, asosiy saytda.
- **30.11: 6-bosqich** (Siroj 29.11 "MUHIM TUZATISH": darslar qayta yozilmaydi, misollar bazasiga ulanadi). 61 darsning hammasi ulandi: mashq (3–5-pog'ona) va test savoli bazadan, javob tekshiruvi va test bahosi serverda, xato varianti daftarga yoziladi. Dars fayllari o'zgarmadi. Asosiy saytda.
- **30.11 (kech) – 01.12:** chiqarish ajratildi; xarita v6, dars testi qoidalari, bilim pasporti, tavsiya; o'quv yo'li bali, dars va mashq tugashi serverda; mukofot va bilim alohida; individual reja; xato katalogi mexanizmi; konspekt maydonlari; sinf bo'yicha pasport. Hammasi sinov saytida.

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
| 2.4 | CEO 2FA | Testdan o'tgan (`tekshiruv/ceo-kod.js`). Zaxiradan tiklashda parolni qayta so'rash — 01.12 da qo'shildi (`tekshiruv/tiklash.js`), sinov saytida |
| 2.5 | Origin tekshiruvi, so'rov chegarasi | Testdan o'tgan (`tekshiruv/origin.js`). Umumiy so'rov chegarasi qo'shilmadi (kirishda bor; yuklama sinovida server bemalol) |
| 2.6 | Sinov bazasi niqobini to'ldirish | Testdan o'tgan (`tekshiruv/niqob.js`); serverda install.sh bir marta (NIQOB_V=4, sinov PIN'lari yangilanadi) |
| 2.7 | CI: funksiyalar, yuklama, XSS sinovi | Testdan o'tgan: CI'da `yuk.js` (CHEGARA), `xss.js` (4 rol, 12 bo'lim), `origin.js`, `niqob.js` |
| 2.8 | Oddiy kuzatuv (Telegram ogohlantirish) | Testdan o'tgan (`tekshiruv/kuzatuv.js`); qorovul uchun Siroj install.sh ni yana bir marta ishga tushiradi |

## 5-bosqich — Natijalarni serverda hisoblash

| # | Vazifa | Holat |
|---|---|---|
| 5.1 | Har javob serverda (`javoblar`, `jv.yoz`, `jv.xulosa`, `/darslar/jv.js`) | Testdan o'tgan (`tekshiruv/javoblar.js` 29 tekshiruv; 61 dars brauzerda) |
| 5.3 | Internet uzilganda navbat | Testdan o'tgan (5.1 ichida) |
| 5.2 | Ball, yulduz, dars va mashq tugashi serverda; mukofot va bilim alohida | Testdan o'tgan (`tekshiruv/yol.js`, `javoblar.js`), sinov saytida. «Kelajak matematikasi» medallarini hisoblaydigan kod yo'q (sahifa «Tez orada»); yig'ilgan medallar saqlanadi |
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
| 6.6 | 3–4-sinf dars kodlarini mavzular daraxti (PB_TOPICS) bilan moslash | 30.11: nomi va mazmuni to'liq mos 8 dars bog'landi (`DARS_MAVZU`, testdan o'tgan). Qolgan 34 tasi — bekor qilingan: o'rniga ko'nikmalar reyestri (`MASTER_PLAN.md` 6-bo'lim) |
| 6.7 | Bazadagi savollarga ovoz | To'xtatilgan (Siroj 01.12: ovozga pul sarflanmaydi). Dars o'z savollarida ovoz bor; bazadagi savol matn bilan |

## 3–4, 7–10-bosqichlar

| Bosqich | Holat |
|---|---|
| 3 (baza) | Qisman: migratsiyalar daftari, bog'lanishlar tekshiruvi, indekslar, tiklash sinovi — testdan o'tgan. Telefon orqali kirish o'zgartirilmaydi (Siroj 01.12). Bog'lanishlarni bazada e'lon qilish — qaror kutadi |
| 4 (kod tuzilishi) | Testdan o'tgan (sinov saytida): bo'laklar, yagona manba, CEO sahifalash. To'liq mustaqil modullar — keyin (`install.sh` o'zgaradi) |
| 7 (diagnostika, pasport, individual yo'l) | Hisob va API testdan o'tgan (sinov saytida). Xato diagnostikasi tasdiqlangan bog'lanishni kutadi; to'liq ko'rinish dizayn bilan birga |
| 8 (imtihon, to'lov) | Bajarilmagan (hozircha o'zgartirilmaydi) |
| 9 (kabinet dizayni) | Bajarilmagan (hozircha o'zgartirilmaydi) |
| 10 (kuzatuv, yakuniy tekshiruv) | Kuzatuv testdan o'tgan; yakuniy tekshiruv 01.12 da o'tkazildi (yuqorida). Yuklama sinovi haqiqiy serverda o'tkazilmagan |

## Siroj qarori kutilayotgan savollar

1. ~~Qaysi bosqichdan boshlaymiz~~ — hal bo'ldi (29.11 21:30: tashqi zaxira → javoblar serverda → dars dvigateli).
2. ~~Tashqi zaxira qayerga~~ — hal bo'ldi (Telegram, shifrlangan; 2.1).
3. GitHub ombori yopiq qilinsinmi (Y7) — Siroj 29.11 23:49: obuna bilan birga.
4. Katta fayllar (rasm, ovoz, dars) gitdan tashqariga chiqarilsinmi (Y6) — ochiq. Hozirgi tartib tekshiruv bilan mustahkamlangan (`tekshiruv/arxivlar.js`).
5. ~~3–4-sinfning qolgan 34 darsi qaysi test mavzusiga to'g'ri keladi~~ — bekor: o'rniga ko'nikmalar reyestri. 8 tasi bog'langan holicha ishlaydi.
6. To'liq ro'yxat (16 band): `MASTER_PLAN.md` 5.1. 01.12 da qo'shilganlari: `chiqarish` shoxini himoyalash; 5 yangi xato turi; ehtimoliy mazmun nuqsonlari; sinov nusxalarini ombordan olib tashlash; o'quv yo'lida dalilsiz belgini qabul qilmaslik; bog'lanishlarni bazada e'lon qilish.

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
- **30.11 (kech) – 01.12.2026** — chiqarish ajratildi; xarita v6, dars testi qoidalari, pasport, tavsiya, o'quv yo'li bali, dars voqealari, `holat.get`, `reja.get`, xato katalogi mexanizmi, konspekt maydonlari, `pasport.sinf`, indekslar; 7 320 xato javob tasnifi (jadval). Tafsilot `CHANGELOG.md`.
- **01.12.2026 (texnik arxitektura)** — kod bo'laklarga ajratildi, yagona manba, sertifikat va PIN sahifalash, tiklashda parol, tarjima mexanizmi, `baza.tekshir`, yangi sinovlar (`tiklash`, `tarjima`, `baza`, `chiqarish`, `arxivlar`, `sahifa`, `darslar`, `tarix`), 5 texnik hujjat, reja va holat hujjatlari kod bilan muvofiqlashtirildi.
- **01.12.2026 (8 qaror)** — alohida fayllar (`kontent/`) va arxivni avtomatik yig'ish, mustaqil modullar, server dalili, bog'lanish qoidalari, ruxsatli migratsiya, chiqarish shoxi ko'rsatmasi; 29 sinov to'plami. Tafsilot `CHANGELOG.md`.

## 01.12.2026 (kech) — misollar bazasi manzili tuzatildi

- Sabab: server misol qoliplarini `public/k/tk`, o‘quv yo‘li mavzularini `public/k/yol` dan qidirgan; o‘rnatuvchi (`install.sh`, `put_rasmlar`) esa arxivni `public/a` ga ochadi. Haqiqiy saytda hech bir dars misollar bazasiga ulanmagan (sinov serverida `public/k/tk` da 0 fayl), o‘quv yo‘li bali ham serverda hisoblanmagan.
- Tuzatish: manzil bitta joyda (`00-bosh.js`, `KABINET = public/a/k`), `16-oquv-yoli.js` va `18-mashq-test.js` shundan foydalanadi. Papka bo‘sh bo‘lsa server jurnalga «DIQQAT» yozadi.
- Takrorlanmasligi uchun: `tekshiruv/arxiv-ornatish.js` serverni aynan o‘rnatuvchi yaratgan papka ustida ishga tushiradi va 61 dars ulanganini tekshiradi; qolgan sinovlar (mq, pasport, yol, darslar, tarix) fayllarni saytdagidek `public/a` ga qo‘yadi.
- Holat: faqat `main` (sinov sayti). Asosiy sayt o‘zgarmagan, unda ham xuddi shu nuqson bor.

## 01.12.2026 (tun) — mustaqil audit kamchiliklari

Yangi reja yaratilmadi: ish `MASTER_PLAN.md` 4-bo‘lim va 5.2 (7-bosqich) doirasida. 61 dars, 801 audio, qoliplar mazmuni va besh pog‘onali tartib o‘zgarmadi.

- **Sabab tasdiqlandi.** Javob variantlarini tuzadigan yordamchilar (`dz`, `OP` va boshqalar) band bo‘lgan nomzodni tashlab, o‘rniga keyingisini yoki to‘ldiruvchi sonni qo‘yadi. Shuning uchun xato javobning tartib raqami ma’noni bildirmaydi. Q-2A1-07: birlik raqami = o‘nlik + 1 bo‘lsa, ikkinchi o‘ringa «bitta kam» tushadi, uchinchisiga ma’nosiz son. Q-2A1-13: o‘rinlar barqaror, lekin uchinchi javob «natija − 9»; «raqamlar o‘rni almashgan» degan tasnif 120 sinovdan 17 tasidagina to‘g‘ri — tasnif bitta namunadan yozilgan edi.
- **Hamma qolip tekshirildi** (`asbob/xato-barqaror.js`, 2 440 qolip × 120 xil son): 765 qolipda o‘rin bo‘yicha ma’no o‘zgaradi; 271 tasida ma’nosiz to‘ldiruvchi son chiqadi; 668 tasida xato javob ikki nomzodga teng kelib qoladi; 431 tasida ikki xato javobga bir xil izoh (323 tasida har doim). Izoh ichidagi «a + b = c» ko‘rinishidagi noto‘g‘ri tenglik topilmadi.
- **Barqaror xato kaliti, o‘zgarmas ID, versiya.** `Q-<dars>-NN` reyestrdagi o‘rin bo‘yicha (nom va fayldagi o‘rin o‘zgarsa ham o‘zgarmaydi); versiya qolip matni (nomi, darajasi, `gen`, `make`) izidan; kalit `c0, c1…` (nomzodlar ro‘yxatidagi o‘rni), `p1…` (nomzodsiz qolipda o‘rin), `z` (to‘ldiruvchi), `c0=c1` (ikki ma’noli). Yangi javobga `qolip_id`, `qolip_ver`, `xato_kalit` yoziladi; eski javoblar bo‘sh qoladi va taxmin qilinmaydi. Reyestrda yo‘q (matni o‘zgargan) qolipga ID berilmaydi. Cheklov: versiya izi qolipning o‘z matnidan olinadi; umumiy chizish yordamchisi o‘zgarsa versiya oshmaydi.
- **Bog‘lanish** (`xato_bog`) endi `(qolip_id, kalit, ver)` bilan; `z` va ikki ma’noli kalitga yozilmaydi; boshqa versiyaga qilingan tasdiq ishlatilmaydi. Jadval hamma joyda bo‘sh edi; eski ko‘rinishdagi yozuv bo‘lsa «eski» holatida saqlanadi va tashxisga kirmaydi.
- **7 320 tasnif** guruhlandi (hech biri tasdiqlanmadi): 1 673 — ma’nosi o‘zgaradi; 26 — izohdagi da’vo bajarilmaydi; 1 339 — o‘rin isbotlanmagan (aralashtiriladigan yoki ro‘yxati nomzodsiz); 4 282 — barqaror, tasdiqlanmagan. Fayl: loyiha fayllari `audit-01-12/xato-tasnifi-barqarorlik.xlsx`.
- **Tashxis yangilanadi.** Bola o‘sha qolipni keyin birinchi urinishda to‘g‘ri yechsa, eski xato hisobdan chiqadi (`javoblar.tuzatilgan`). Pasport avvaldan oxirgi 10 javobga qaraydi.
- **Shaxsiy reja to‘ldirildi** (qayta yaratilmadi): zaif ko‘nikma qadamiga holat, tushuntirish darsi va shu ko‘nikmaning mashqi qo‘shildi; `mq.savol` `konikma` berilsa faqat shu ko‘nikmaning ruxsat etilgan misollarini beradi; javoblar pasportga dalil. Bola kabinetida (`kontent/a/k/yol/index.html`) «Sizga mos mashq»: darsni ko‘rish, 5 misol (izoh, «Ustoz yechimi»), oxirida oldingi va hozirgi natija.
- **Sinovlar:** `tekshiruv/qolip-id.js` (yangi, CI ga qo‘shildi), `pasport.js` (6c qayta yozildi, 6e yangi), `mq`, `baza`, `niqob`, `javoblar`, `yol`, `darslar`, `huquq`, `modullar`, `funksiyalar`, `tarix` — hammasi o‘tdi. Brauzerda ikki zaif sinov o‘quvchisi bilan to‘liq yo‘l tekshirildi (sahifada xato yo‘q).
- Holat: faqat `main` (sinov sayti). Asosiy sayt va haqiqiy baza o‘zgarmagan.

## 01.12.2026 (tun, 2) — auditning ikkinchi bosqichi

- **Tekshiruvchi tuzatildi** (`asbob/xato-barqaror.js` + guruhlash): endi xona qiymati (birlik … yuz minglik), ikki xona raqamlarining o‘rin almashishi, to‘liq teskari tartib, raqamlar tarkibi, o‘tish bilan o‘zgargan xona (farq shu xonaning karralisi) hisobga olinadi. Q-3m11-21, Q-4m4-21 (birlik-o‘nlik va o‘nlik-yuzlik almashgan) va Q-3m5-15, Q-3m5b-15 (o‘n minglikda ±1) — sakkizta tasnif endi «isbotlangan». «Ortiqcha o‘nlik qo‘shgan/ayirgan» kabi jarayonni aytadigan da’volarda ishora talab qilinmaydi.
- **Tasniflar barqaror kalit bo‘yicha qayta tayyorlandi:** 7 591 qator (qolip ID + versiya + kalit). 423 — matematik isbotlangan; 7 120 — pedagogik taxmin; 48 — tasdiqlanmadi (27 tasida oldingi izoh boshqa xato javobga tegishli bo‘lishi mumkin). Holat hamma qatorda «taxminiy»; serverga hech narsa yuklanmagan.
- **Bir xil izoh:** 431 qolipdan 419 tasi kamchilik emas, 3 tasi mos emas, 9 tasi pedagogga.
- **Mashq natijasi uchga ajratildi** (`reja.natija`, server hisobi): bugungi mashq — o‘zi topgani, izohdan keyin topgani, Ustoz yordami bilan; alohida — umumiy bilim holati (pasport, faqat birinchi urinish). Baholash qoidalari o‘zgarmagan.
- **Telefon ekrani:** mashq oynasida savol, izoh, «Ustoz yechimi» va natija sarlavha ostida qolmaydi (`scroll-margin`); `tekshiruv/reja-brauzer.js` 360×640 va 320×568 da tekshiradi (CI ga qo‘shildi).
- Holat: faqat `main` (sinov sayti).

## 01.12.2026 (tun, 3) — kabinetlar mavjud mexanizmga ulandi

Yangi funksiya qo‘shilmadi: serverda tayyor turgan, lekin hech bir sahifa so‘ramagan `pasport.sinf` hisobi ko‘rsatildi.

- **O‘qituvchi kabineti** («O‘quvchilar» bo‘limi): «Sinf bilim pasporti» — qaysi ko‘nikmada nechta o‘quvchi qiynalmoqda, kimlar va qaysi dars yordam beradi. `ustoz.get` endi sinf raqamini ham beradi (`cls.id`). Sahifa `?v=102`.
- **Direktor kabineti** (sinf ichida): shu hisob, eng ko‘p bola qiynalayotgan 10 ta ko‘nikma. Sahifa `?v=7`.
- Ikkalasida ham hisob serverda; ma’lumot bo‘lmasa bo‘lim chiqmaydi; alohida so‘rov, kabinet ochilishini sekinlashtirmaydi.
- **Tasdiqlanmagan tasniflar:** `xato_bog` bo‘sh, tashxis faqat «tasdiqlangan» yozuvni oladi; bo‘sh holatda dars, mashq, test, pasport va shaxsiy reja ishlaydi (sinovda tekshiriladi).
- **Bir xil izoh:** 11 qolip — umumiy pedagogik yordam (Siroj qarori); Q-2A1-28 uchun taklif tayyor, Siroj tasdig‘ini kutadi (mazmun o‘zgartirilmagan).
- Sinov: `pasport.js` 6d ga ikki tekshiruv qo‘shildi; brauzerda telefon (360) va kompyuter (1280) ekranida 2-, 3-, 4-sinf sinov o‘quvchilari bilan ko‘rildi.
- Holat: faqat `main` (sinov sayti). Asosiy sayt va haqiqiy baza o‘zgarmagan.

## 01.12.2026 (tun, 4) — Q-2A1-28 va yakuniy birgalikdagi tekshiruv

- **Q-2A1-28** (Siroj tasdiqladi): izoh endi tanlangan songa qarab chiqadi — `80+u` (bir sakrash kam) ga «…yana bir marta sakrasa…», boshqa har qanday xato javobga «Robot … o‘nlab sakraydi. U faqat birliklar raqami … bo‘lgan sonlarga tushadi». Savol, rasm, javoblar, Ustoz yechimi o‘zgarmadi. Reyestr: 2-versiya. 120 xil son × 3 xato javob = 360 izoh tekshirildi, nomuvofiq yo‘q.
- **Birgalikdagi tekshiruv (mahalliy nusxa, 12 sinov o‘quvchisi):** CEO, direktor, sinf rahbari, ota-ona, o‘quvchi kabineti va o‘quv yo‘li sahifasi telefon (360) va kompyuter (1280) ekranida ochildi — sahifa xatosi 0, rad etilgan so‘rov 0. Kirish yo‘li: rozilik → «Men ota-onaman / Men o‘quvchiman» → kabinet.
- MASTER_PLAN 5.2 dan ruxsat doirasida qoladigan kichik texnik ish topilmadi: qolganlari yo Siroj qarori (5.1), yo mazmun (konspekt, tarjima, tasdiqlash), yo dizayn bilan birga qilinadigan ishlar.
