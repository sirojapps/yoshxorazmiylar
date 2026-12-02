# MASTER PLAN — Yosh Xorazmiylar: yagona ish rejasi

**Yangilangan:** 01.12.2026 kech (Toshkent), amaldagi kod bilan solishtirib. **Asos:** Sirojning 30.11 16:10 dagi yagona boshqaruv buyrug‘i, 01.12 15:22 dagi «texnik arxitekturani yakunlash» topshirig‘i va 01.12 16:40 dagi 8 qarori.
**Muhim:** quyida «sinov saytida» deyilgan hamma narsa `main` da; asosiy sayt hali `07b84d8` (30.11) da turibdi. Asosiy saytga faqat Siroj «Run workflow» bosganda chiqadi.
Bu hujjat hamma vazifani bitta joyga yig‘adi. Boshqa mustaqil reja ochilmaydi: yangi vazifa shu yerga qo‘shiladi.
Kundalik holat va dalillar `PROGRESS.md` da, o‘zgarishlar tarixi `CHANGELOG.md` da, topilmalar `AUDIT.md` da.

## 1. Ustuvorlik tartibi

1. Tasdiqlangan 15 pedagogik tamoyil (`PEDAGOGICAL_STANDARD.md`).
2. Ishlab turgan funksiyalar va ma’lumotlarni saqlash.
3. Eng so‘nggi tasdiqlangan qarorlar.
4. Shu yagona topshiriq.
5. Avvalgi bajarilmagan va yangi topshiriqqa zid bo‘lmagan vazifalar.

Eski ko‘rsatma yangisiga zid bo‘lsa, eskisi bajarilmaydi. Bajarilgan ish qaytadan boshlanmaydi.

## 2. O‘zgarmas qoidalar

- Siroj «qil» demaguncha hech narsa qurilmaydi va saytga qo‘yilmaydi.
- Asosiy sayt va haqiqiy ma’lumotlar bazasiga Sirojning yakuniy ruxsatisiz tegilmaydi. Saytda haqiqiy foydalanuvchilar bor.
- Bazani o‘zgartiradigan har ish faqat `migrate()` ichida, oldidan zaxira bilan.
- Mavjud darslar, misollar, rasmlar, ovozlar, animatsiyalar va tarixiy natijalar saqlanadi. Hech narsa o‘chirilmaydi.
- Ta’lim dasturi misollar bazasiga moslanmaydi. Misollar bazasi ta’lim dasturiga moslanadi.
- Yangi dars yoki misol o‘zboshimchalik bilan yaratilmaydi. Pedagogik mazmunni Siroj jamoasi tayyorlaydi.
- Manbada tasdiqlanmagan narsa taxmin qilinmaydi.
- Darslar hozircha boshqa sinf yoki chorakka ko‘chirilmaydi.
- Narx, to‘lov tartibi, rollar vakolati va baholash qoidasi Siroj tasdig‘isiz o‘zgarmaydi.
- Har o‘zgarishdan keyin avtomatik tekshiruvlar o‘tkaziladi (`tekshiruv/` papkasi). O‘tkazilmagan sinov uchun natija yozilmaydi.
- Yordamchi agentlar ishlatilmaydi. Uzoq ish boshlanishidan oldin hajmi aytiladi.
- Arxitektura (Siroj 30.11 17:04): hisob-kitob serverda, alohida modullarda; kabinet sahifasi faqat tayyor natijani ko‘rsatadi. Kabinet dizayni butunlay almashsa ham server, API, baza va funksiyalar qayta yozilmaydi. Hozircha kabinet dizayniga vaqt sarflanmaydi.
- Parol, PIN, kalit va to‘liq telefon raqami hech qayerga yozilmaydi. Ombor ochiq: shaxsiy ma’lumot omborga tushmaydi.

## 3. Bajarilgan

| Ish | Qachon | Dalil |
|---|---|---|
| Platforma auditi, funksiyalar ro‘yxati va uni avtomatik tekshirish | 29.11 | `AUDIT.md`, `tekshiruv/funksiyalar.js` |
| Tashqi shifrlangan zaxira, har kecha Telegramga (2.1) | 29.11 | haqiqiy saytda tasdiqlangan |
| Yangilanishni tuzatish (2.2), PIN urinishlari bazada (2.3), CEO kirishida Telegram kodi (2.4) | 29.11 | `tekshiruv/yangilanish.js`, `pin-blok.js`, `ceo-kod.js` |
| Begona saytdan so‘rovni to‘sish (2.5), sinov bazasi niqobi (2.6), tekshiruvlar (2.7), kuzatuv xabarlari (2.8) | 30.11 | `tekshiruv/origin.js`, `niqob.js`, `xss.js`, `kuzatuv.js` |
| Kirish belgisi bazada xeshda, umumiy so‘rov chegarasi, haftalik zaxiradan tiklab ko‘rish | 30.11 | `tekshiruv/sessiya.js`, `zaxira.js` |
| CEO ma’lumotini bo‘laklab yuklash (birinchi qism) | 30.11 | `tekshiruv/bolak.js` |
| Har javob serverda saqlanadi, internet uzilsa navbatda turadi (5.1, 5.3) | 29.11 | `tekshiruv/javoblar.js` |
| Ota-ona va ustoz kabinetida «qaysi mavzuda qiynalyapti» (7.1, 7.2) | 29.11 | `CHANGELOG.md` |
| 61 dars misollar bazasiga ulandi: mashq va test savoli, javob tekshiruvi va baho serverda (6.1–6.5) | 30.11 | `tekshiruv/mq.js` |
| 8 dars test mavzusiga bog‘landi (6.6 ning bajarilgan qismi) | 30.11 | `server.js` dagi `DARS_MAVZU` |
| Pedagogik standart: 15 tamoyil | 30.11 | `PEDAGOGICAL_STANDARD.md` |
| Ko‘nikmalar reyestri: 214 ko‘nikma, 61 dars, 2 440 qolip | 30.11 | loyiha fayllari `konikmalar-xaritasi/` |
| Hamma 2 440 qolip auditi va rasmiy dastur bilan solishtirish | 30.11 | `konikmalar-xaritasi-v3.xlsx` |
| 5 nuqsonli qolip lokal tuzatildi, 488 000 variantda qayta sinaldi | 30.11 | `konikmalar-xaritasi/tuzatish/`. Saytga chiqmagan |
| Migratsiyadan oldingi aniqlashtirish (v5): test ruxsati, «qo‘llaydi» tekshiruvi, yetishmayotgan misollar talablari, darssiz ko‘nikmalar | 30.11 | `konikmalar-xaritasi-v5.xlsx`. Siroj mustaqil tekshirib tasdiqladi |
| 26 qolipga «shartli ruxsat», Q-4r1-40 ga «majburiy testdan chiqarilgan» belgisi (v6) | 30.11 | `konikmalar-xaritasi-v6.xlsx`, shu hujjatning 8-bo‘limi |
| 10 + 2 dars uchun test rejasi; sinov va asosiy saytni ajratish rejasi | 30.11 | shu hujjatning 8 va 9-bo‘limlari |
| Sinov va asosiy sayt chiqarilishi ajratildi; asosiy saytga avtomatik chiqish yo‘qligi sinovi | 30.11, 01.12 | `chiqarish.yml`, `tekshiruv/chiqarish.js`, `DEPLOYMENT.md` |
| Xarita v6 serverda, dars testi qoidalari (8.3), javoblarga ko‘nikma belgisi, bilim pasporti, tavsiya (10-bo‘lim, 3–5-qadam) | 30.11 | `tekshiruv/pasport.js`, `mq.js`. Sinov saytida |
| O‘quv yo‘li bali, dars va mashq tugashi serverda; mukofot va bilim darajasi alohida; individual reja (5.2) | 30.11–01.12 | `tekshiruv/yol.js`, `javoblar.js`. Sinov saytida |
| Xato turlari katalogi mexanizmi, konspekt maydonlari, sinf bo‘yicha pasport | 01.12 | `tekshiruv/pasport.js`, `konspekt.js`. Sinov saytida. Mazmun va tasdiqlangan bog‘lanish yo‘q |
| 7 320 xato javobning taxminiy tasnifi (6 927 taxminiy, 393 noma’lum, tasdiqlangan 0) | 01.12 | loyiha fayllari `xato-turlari/`. Serverga yuklanmagan |
| Server kodi vazifasi bo‘yicha 29 bo‘lakka ajratildi; asosiy va sinov sayti bitta manbadan yig‘iladi (4-bosqich) | 01.12 | `src/server/`, `asbob/yig.js`, `ARCHITECTURE.md` |
| CEO ma’lumotini bo‘laklab yuklash: sertifikatlar va PIN ro‘yxati ham (4.6) | 01.12 | `tekshiruv/bolak.js`, `sahifa.js` |
| Zaxiradan tiklashda parolni qayta so‘rash (2.4 ning qolgan qismi) | 01.12 | `tekshiruv/tiklash.js`, `BACKUP_RESTORE.md` |
| O‘quv yo‘li sahifasida mahalliy hisob server javobigacha ko‘rinmaydi | 01.12 | `tekshiruv/sahifa.js` |
| Tarjima mexanizmi (tarjimasiz) | 01.12 | `src/server/22-tarjima.js`, `tekshiruv/tarjima.js` |
| Baza tekshiruvi: bog‘lanishlar ro‘yxati, egasiz yozuvlar sanog‘i, indekslar, migratsiyalar qayta bajarilmasligi | 01.12 | `baza.tekshir`, `tekshiruv/baza.js`, `MIGRATION.md` |
| Katta fayllar tekshiruvi (bo‘lak yig‘indilari, hajm chegarasi) | 01.12 | `tekshiruv/arxivlar.js` |
| Hujjatlar: ARCHITECTURE, SECURITY, MIGRATION, BACKUP_RESTORE, DEPLOYMENT | 01.12 | ombor ildizida |
| **01.12 16:40 qarorlari (sinov saytida):** | | |
| Darslar, rasmlar, ovozlar va kabinet sahifalari alohida fayllarda (`kontent/`, 4 133 fayl); arxivni dastur yig‘adi, GitHub uni Releases ga qo‘yadi | 01.12 | `asbob/arxiv.js`, `arxiv.yml`, `tekshiruv/arxiv-ornatish.js`, `ARCHITECTURE.md` 8-bo‘lim. Serverda yangi `install.sh` yuritilgach to‘liq ishga tushadi |
| Server modullari to‘liq mustaqil (`require` / `module.exports`), 29 modul | 01.12 | `tekshiruv/modullar.js`, `ARCHITECTURE.md` 3-bo‘lim |
| Dars, mashq va test tugashi faqat server dalili bilan; eski belgilar va ballar saqlangan | 01.12 | `tekshiruv/yol.js`, `SECURITY.md` 7-bo‘lim |
| Bog‘lanish qoidalari bazaning o‘zida (sinov saytida yoqiq); ruxsatli migratsiya mexanizmi | 01.12 | `tekshiruv/baza.js`, `MIGRATION.md` 3 va 5-bo‘lim |
| `chiqarish` shoxini himoyalash ko‘rsatmasi; chiqarish ishi alohida kalit bilan yozishga tayyor | 01.12 | `DEPLOYMENT.md` 3-bo‘lim, `tekshiruv/chiqarish.js` |

## 4. Bajarilayotgan

Hozir ochiq turgan katta ish yo‘q. 01.12 dagi «texnik arxitekturani yakunlash» topshirig‘i va 16:40 dagi 8 qaror sinov saytida bajarildi; natijasi 3-bo‘limda, qolgan qadamlar quyida va 5.1 da.

| Ish | Holat | Keyingi qadam |
|---|---|---|
| Sinov saytidagi hamma o‘zgarishni asosiy saytga chiqarish | Tayyor, tekshiruvdan o‘tgan. Chiqarilmagan | Siroj «Run workflow» ni bosadi, keyin serverda `install.sh` ni bir marta yuritadi (`DEPLOYMENT.md` 5-bo‘lim). Shundan keyin arxivlar Releases dan olinadi |
| Eski arxivlarni (`darslar*.tar.gz`, `rasmlar.tar.gz`) ombordan olib tashlash | O‘tish davri: ular hozircha `kontent/` bilan bir xil holda saqlanadi | Serverda yangi `install.sh` yuritilgach, Siroj qarori bilan. Ombor o‘sishi shundan keyin to‘xtaydi |
| Xato tasnifini tekshirish | **01.12 (mustaqil audit, 2 bosqich).** Oldingi jadval tartib raqamiga bog‘langan edi (765 qolipda ma’no o‘rin almashadi). Tasniflar BARQAROR KALIT bo‘yicha qayta tayyorlandi (har qator: qolip ID + versiya + kalit; 7 591 qator): 423 tasi matematik isbotlangan (izohdagi da’vo 120 sinovning hammasida bajariladi: xona qiymati, ikki raqamning o‘rin almashishi, doimiy farq), 7 120 tasi pedagogik taxmin, 48 tasi tekshiruvda tasdiqlanmadi (odam ko‘radi), 788 qolipda ma’nosiz yoki ikki ma’noli javob chiqadi. Hech biri avtomatik tasdiqlanmagan. Jadval: `xato-tasnifi-kalit-boyicha.xlsx` | Siroj jamoasi ko‘rib tasdiqlaydi; tasdiqlangani `xk.yukla` bilan (qolip ID + kalit + versiya) yuklanadi |
| Bir xil izohli qoliplar (auditda «350 ta») | 431 qolip tekshirildi: 419 tasida izoh umumiy (to‘g‘ri yechish yo‘lini ko‘rsatadi) va ikkala xato javobga mos — kamchilik emas; qolgan 12 tadan 11 tasi Siroj qarori bilan (01.12) umumiy pedagogik yordam deb qabul qilindi; Q-2A1-28 Siroj tasdig‘i bilan tuzatildi (01.12, 2-versiya): maxsus izoh faqat «bir sakrash kam» javobiga, qolgan xato javoblarga qolipdagi umumiy izoh; 120 xil son, 360 xato javob — hammasi mos. Boshqa qolip mazmuni o‘zgartirilmagan | Yopildi (sinov saytida) |

## 5. Bajarilmagan

### 5.1. Sirojning qarori yoki ruxsatini kutayotganlar

| № | Nima | Eslatma |
|---|---|---|
| 1 | 5 ta tuzatilgan qolipni saytga chiqarish | 16:01 da «hozircha chiqarma» deyilgan. Shu paytgacha 5 qolip saytda eski holida (7-bo‘lim, Z2) |
| 2 | 4 qolip taqdiri: Q-2A4-36, Q-3r1-17, Q-3m2-37, Q-4m11-36 | to‘liq ko‘rinishi yuborilgan |
| 3 | Dasturga mos kelmagan darslarning o‘rni (3m10, 3m10b, 3m11, 3m13, 3r7, 3m8, 3m8b va boshqalar) | hozircha ko‘chirilmaydi |
| 4 | Darslar testi rejasi (8-bo‘lim) | sinov saytida qurilgan (30.11); asosiy saytga chiqarish uchun tasdiq kerak |
| 5 | GitHub sozlamasi: `chiqarish` shoxini himoyalash va «asosiy» muhitiga «Required reviewers» | 01.12: aniq ko‘rsatma tayyor (`DEPLOYMENT.md` 3-bo‘lim, 4 qadam, ~10 daqiqa). Siroj bajaradi |
| 6 | Yetishmayotgan misollar (20 ko‘nikmada yo‘q, 33 tasida kam) | faqat talablar tayyor. Misollarni kim va qachon yozadi |
| 7 | Besh pog‘onaning pedagogik vazifasi | Siroj bilan birga standartlanadi |
| 8 | Omborni yopiq qilish | Siroj 29.11: obuna bilan birga |
| 9 | ~~Katta fayllarni ombordan chiqarish~~ | **Hal bo‘ldi (01.12):** ombor va tarix saqlanadi; fayllar alohida (`kontent/`), arxiv avtomatik yig‘iladi. Qolgani 4-bo‘limda |
| 10 | CEO «Ulangan» raqamlari va bot ro‘yxati mos emasligi | tuzatish taklif qilingan |
| 11 | Olimpiada turi bo‘yicha taklif; AI laboratoriya tahlili; CEO boshqaruv panelining keyingi joyi | xotiradagi holat bo‘yicha Siroj javobi kutilmoqda |
| 12 | Xatolar katalogiga 5 yangi tur | loyiha tayyor: loyiha fayllari `xato-turlari/yangi-5-tur-loyiha.md`. Serverga kiritilmagan |
| 13 | Mazmun nuqsoni ehtimoli: 4m9 №17, 4m9b №28, 4m10 №27 (izohda ma’nosiz gap); 3r2 №19 va 3m3 №4 (sarlavha savolga zid) | pedagogik qaror; hech narsa o‘zgartirilmagan |
| 14 | `test-server.js` va `test-index.html` nusxalarini ombordan olib tashlash | `install.sh` o‘zgaradi va serverda qo‘lda yuritiladi. 01.12 qarorlariga kirmagan, o‘zgartirilmadi |
| 15 | ~~O‘quv yo‘lida belgini faqat server dalili bilan qabul qilish~~ | **Bajarildi (01.12, sinov saytida)** |
| 16 | Bog‘lanish qoidalarini ASOSIY saytda yoqish | Sinov saytida yoqiq (01.12). Asosiy saytda: avval `baza.tekshir` egasiz yozuv yo‘qligini ko‘rsatadi, keyin Siroj ruxsati bilan (`MIGRATION.md` 5-bo‘lim) |

### 5.2. Navbatdagi ishlar (har biri alohida «qil» bilan)

| Bosqich | Nima |
|---|---|
| 5.2 | **Bajarildi (sinov saytida, 01.12):** ball, yulduz, test belgisi, dars va mashq tugashi serverda (dalil bilan), mukofot va bilim darajasi alohida (`holat.get`). «Kelajak matematikasi» sahifasi hozir «Tez orada», medallar serverda saqlanadi va kamaymaydi |
| 6.7 | Bazadagi savollarga ovoz — **to‘xtatilgan** (Siroj 01.12: ovozga pul sarflanmaydi) |
| 7 | Diagnostika, bilim pasporti, individual yo‘l. **Sinov saytida (01.12):** pasport, tavsiya, individual reja (`reja.get`), xato diagnostikasi mexanizmi. Sinf bilim pasporti (`pasport.sinf`) o‘qituvchi kabinetida («O‘quvchilar») va direktor kabinetida (sinf ichida) ko‘rsatiladi (01.12). Tasdiqlanmagan xato tasniflari tashxisda ishlatilmaydi va dars, mashq, test, pasport, shaxsiy reja ishiga to‘sqinlik qilmaydi (`pasport.js` 6c, 6e). Qolgani: bog‘lanishlarni odam tasdiqlashi, xatoga mos tushuntirish tanlash (virtual ustoz) |
| 3 | **Telefon orqali kirish o‘zgartirilmaydi** (Siroj 01.12). Tayyor (sinov saytida): migratsiyalar jurnali (`migrate`), bog‘lanishlar ro‘yxati va tekshiruvi (`baza.tekshir`), indekslar, tiklash sinovi. **01.12:** bog‘lanish qoidalari va ruxsatli migratsiya sinov saytida tayyor. Qolgani: qoidalarni asosiy saytda yoqish (5.1, 16-band) |
| 4 | **Bajarildi (sinov saytida, 01.12):** kod bo‘laklarga ajratildi, sinov nusxalari bitta manbadan yig‘iladi, CEO o‘quvchi, natija, sertifikat va PIN ro‘yxati sahifalab. **01.12:** modullar to‘liq mustaqil. Qolgani: sinov nusxalarini ombordan olib tashlash (5.1, 14-band); suratlarni bazadan diskka; `ceo.mk` va eski bosh sahifadagi PIN ekrani |
| 8 | Imtihon: qayta hisoblash tarixi, apellyatsiya, savol statistikasi. To‘lov: Click/Payme shartnomasidan keyin |
| 9 | Kabinetlar va yagona dizayn, Siroj ko‘rsatgan tartibda |
| 10 | Kuzatuv va yakuniy tekshiruv bajarilgan (01.12, `PROGRESS.md`). Qolgani: yuklama sinovini haqiqiy serverda o‘tkazish |
| — | Konspektlar uchun kontent maydonlari: **mexanizm sinov saytida (01.12, `konspekt.*`).** Qolgani: mazmun (Siroj jamoasi), kabinetdagi ko‘rinish va PDF chiqarish (dizayn bilan birga) |
| — | Xato turlari: **katalog tuzilishi tasdiqlandi (01.12), server mexanizmi sinov saytida.** **01.12: 61 darsning 7 320 xato javobi mazmuni bo‘yicha tasniflandi (6 927 taxminiy, 393 noma’lum), jadval tekshiruvga tayyor.** Qolgani: Siroj jamoasi ko‘rib tasdiqlashi (tasdiqlangani 0; serverga yuklanmagan), katalogga yetishmagan 5 tur bo‘yicha qaror (loyihasi tayyor, 5.1 ning 12-bandi) |
| — | Bola kabinetidagi sahifa, tugma va medallarni ovozli tushuntirish (Siroj: «keyin») |
| — | 3-sinf darslarini yagona 7 qadamli qolipga o‘tkazish (Siroj: «keyin»; 7-bo‘lim, Z6) |
| — | Mayda: 189 qolipda son yonidagi uzun chiziqcha. (Bir xil izohli qoliplar — 4-bo‘limda, 01.12 da qayta sanaldi: 431 ta) |
| 7 (davomi) | **Sinov saytida (01.12, mustaqil audit):** qolipning o‘zgarmas ID si va versiyasi (`asbob/qolip-reyestr.js`, reyestr `18-mashq-test.js` ichida), javobga barqaror xato kaliti yoziladi (`javoblar.qolip_id, qolip_ver, xato_kalit`), xato bog‘lanishi shu kalit bilan; tuzatilgan xato tashxisdan chiqadi; shaxsiy rejada zaif ko‘nikmaga mos mashq (`mq.savol` + `konikma`), tushuntirish darsi va qayta baholash; bola kabinetida «Sizga mos mashq». Besh pog‘ona, 61 dars, audio va qoliplar mazmuni o‘zgarmagan. Qolgani: har pog‘onaning pedagogik vazifasi (birga standartlanadi), xato turiga mos tushuntirish tanlash — bog‘lanishlar tasdiqlangach |
| — | Ko‘p tillilik: **mexanizm sinov saytida (01.12).** Qolgani: sahifalarga ulash (dizayn bilan birga), tarjima matnlari, dars va qoliplarni boshqa tilga o‘tkazish tartibi (pedagogik qaror) |

## 6. Bekor qilingan yoki to‘xtatilgan

| Nima | Nega |
|---|---|
| Har mavzuga majburiy 100 ta qolip | 6-tamoyil: soni ko‘nikma ehtiyojiga qarab |
| 61 darsni yangi formatga bittalab qayta yozish (eski rejaning 6.1–6.2 bandi) | Siroj 29.11: darslar qayta yozilmaydi, bazaga ulanadi. Bajarildi |
| Qolgan 34 darsni test mavzu kodiga bog‘lash (6.6 ning qolgani) | o‘rniga ko‘nikmalar reyestri. Bog‘langan 8 dars ishlayveradi |
| «Foydalanuvchi yo‘q, asosiy saytga chiqaraver» (27.11) | haqiqiy foydalanuvchilar bor |
| CEO boshqaruv panelining 3 qismli namunasi | Siroj rad etdi; bittalab ko‘rsatadi |
| 1-sinf ishi | to‘xtatilgan |
| Dasturga mos kelmagan darslarni ko‘chirish | hozircha to‘xtatilgan (Siroj 30.11) |

## 7. Muhim ziddiyatlar

Ziddiyat qayd etiladi, lekin u sababli boshqa xavfsiz ishlar to‘xtamaydi. To‘xtaydigani faqat ziddiyatning o‘ziga tegishli qism.

| № | Ziddiyat | Hozir qanday hal qilinmoqda |
|---|---|---|
| Z1 | ~~`main` ga yuklangan narsa o‘zi asosiy saytga ham chiqadi~~ — **hal bo‘ldi (30.11):** `main` faqat sinov saytiga chiqadi | `tekshiruv/chiqarish.js` har yuklashda tekshiradi. Qolgan bo‘shliq: `chiqarish` shoxi GitHub’da himoyalanmagan (5.1, 5-band) |
| Z2 | Asosiy saytdagi dars testlari hali darsning hamma 40 misolidan tuziladi (5 nuqsonli qolip, shartli 26 ta va ruxsat etilmagan misollar bilan) | Sinov saytida hal qilingan: test faqat ruxsat etilgan misollardan (8.3). Asosiy saytga chiqarilgach yopiladi. 5 nuqsonli qolipning tuzatilgani hali hech qayerga chiqarilmagan (5.1, 1-band) |
| Z3 | 10 dars rasmiy dasturda shu sinf va chorakda yo‘q, lekin saytda turibdi va bolalar o‘tyapti | Darslar saqlanadi, ko‘chirilmaydi. Testi «mashq testi» bo‘ladi (8-bo‘lim) |
| Z4 | Bizdagi darslar tartibi rasmiy dasturdan farq qiladi (masalan, noma’lumni topish bizda 2B5 da, dasturda oldinroq) | Shu sababli 26 qolip «shartli ruxsat» oldi |
| Z5 | `CLAUDE.md`: «ziddiyat ko‘rinsa ish to‘xtatiladi». Yangi buyruq: «ziddiyat sababli xavfsiz ishlarni to‘xtatma» | Yangi buyruq ustun: ziddiyat Sirojga aytiladi, faqat o‘sha qism to‘xtaydi |
| Z6 | «3-sinf darslarini 7 qadamli qolipga o‘tkazish» va «mavjud darslar saqlanadi, mazmun o‘zboshimchalik bilan o‘zgarmaydi» | Boshlanmaydi. Siroj alohida qaror qilganda ko‘riladi |
| Z7 | Ombor ochiq: misollar javoblari bilan hammaga ko‘rinadi | Siroj qarori: obuna bilan birga yopiladi |

## 8. Test ruxsati va darslar testi rejasi

Manba: `konikmalar-xaritasi-v6.xlsx` («Testga ruxsat», «Shartli ruxsat», «Darslar testi rejasi» varaqlari).

### 8.1. Qoliplarning test ruxsati (v6)

| Holat | Qolip |
|---|---|
| Hozir ruxsat etilgan | 1 629 |
| Shartli ruxsat | 26 |
| Majburiy testdan chiqarilgan (saqlanadi) | 1 (Q-4r1-40) |
| 2-chorakka o‘tgach ruxsat etiladi | 100 |
| Tuzatish saytga chiqqach | 5 |
| Ruxsat etilmagan | 679 |
| Jami | 2 440 |

**Shartli ruxsat qoidasi.** Qolip majburiy testga faqat bola kerakli oldingi bilimni o‘tgani tasdiqlanganda chiqadi. Tasdiq: bola shu ko‘nikmani o‘rgatadigan darsni tugatgani javoblar daftarida ko‘rinadi. Bu tekshiruv sinov saytida qurilgan (30.11): shartli qolip faqat bola o‘sha ko‘nikmani egallagach testga chiqadi. Mashqda doim bor.

| Guruh | Qolip | Shart |
|---|---|---|
| Noma’lumni topish (2B2, 2B3, 2B4) | 10 | 2B5 darsidan keyin (qo‘shiluvchi uchun 2B4 yoki 2B5) |
| Yaxlit songa o‘tkazib hisoblash (2B2, 2B3) | 6 | 2B6 darsidan keyin |
| 100 ga yaqin songa qulay ko‘paytirish (4m4) | 3 | 3m10b yoki 3m12 darsidan keyin |
| Ko‘paytmani chamalash (4m14) | 1 | 3m10b, 3m11 yoki 3m12 darsidan keyin |
| Yig‘indi va ayirmani chamalash (3m5, 3m5b, 4m13) | 5 | o‘rgatadigan dars yo‘q: shunday dars paydo bo‘lguncha chiqmaydi |
| Ko‘paytuvchilarni guruhlash (3r6) | 1 | o‘rgatadigan dars yo‘q: shunday dars paydo bo‘lguncha chiqmaydi |

### 8.2. Darslar testining holati

Dars testi 10 savoldan iborat: 2-darajadan 3 ta, 3-darajadan 3 ta, 4-darajadan 2 ta, 5-darajadan 2 ta.

| Holat | Dars | Darslar |
|---|---|---|
| To‘liq | 46 | qolganlari |
| To‘liq, bitta darajada ruxsatli misol yo‘q | 3 | 2A3, 2A5 (2-daraja yo‘q), 4m5 (5-daraja yo‘q) |
| Kam | 2 | 3m12 (7 ta), 3r9 (9 ta) |
| Ruxsatli misol yo‘q | 10 | 2A7, 3r5, 3r7, 3m8, 3m8b, 3m9, 3m10, 3m10b, 3m11, 3m13 |

### 8.3. Migratsiyadan keyin test buzilmasligi uchun qoida

Asosiy fikr: bola ko‘radigan «dars testi» va tizim hisoblaydigan «majburiy baholash» ajratiladi. Migratsiya qoliplarga faqat belgi qo‘shadi, hech bir qolipni dars faylidan olib tashlamaydi.

1. **Ruxsatli misoli yetarli dars (49 ta).** Test faqat ruxsat etilgan misollardan tuziladi va majburiy baholashga kiradi. Bitta darajada misol bo‘lmasa, hozirgi qoida ishlaydi: eng yaqin darajadan olinadi.
2. **Ruxsatli misoli yo‘q dars (10 ta).** Test hozirgidek ishlayveradi, bola farq sezmaydi. Lekin u «mashq testi» deb belgilanadi: natija bolaga ko‘rinadi va tarixda saqlanadi, majburiy baholashga va bilim pasportidagi «dastur bo‘yicha o‘zlashtirish» ko‘rsatkichiga kirmaydi.
   - 3r7, 3m8, 3m8b: rasmiy dasturda 3-sinf 2-chorak. 100 ta tayyor misol bor (36, 31, 33; har darajada yetarli). Darslar 2-chorakka o‘tkazilsa, test o‘zi majburiy testga aylanadi.
   - 3m10, 3m10b, 3m11: rasmiy dasturda 4-sinf 1-chorak. Shu ko‘nikmalarning ruxsatli misollari 4m3 va 4m4 darslarida bor.
   - 3m13: rasmiy dasturda 4-sinf 2-chorak. 4-sinfda hali bunday dars yo‘q.
   - 2A7, 3r5, 3m9: manbada tasdiqlanmagan. Tasdiqlansa yoki Siroj qaror qilsa, majburiy testga aylanadi.
3. **Ruxsatli misoli kam dars (3m12, 3r9).** Aralash test: avval ruxsat etilgan misollar, yetmagan o‘rinlarga darsning boshqa misollari. Bola 10 savolni avvalgidek ko‘radi. Majburiy baholashga faqat ruxsat etilgan misollarning javobi kiradi.
   - 3m12: 7 ta ruxsatli (2, 3, 4-darajada 3, 3, 1 ta; 5-daraja yo‘q). Qamrov: «o‘rtasida nol bor sonni ustunda ko‘paytirish» 6 ta, «berkitilgan raqamni topish» 1 ta. Qolgan uch ko‘nikma (yaqin songa qulay ko‘paytirish, chamalash, qulay hisoblash) bu darsda baholanmaydi; ularning ruxsatli misollari 4m3, 4m4, 4m14 da.
   - 3r9: 9 ta ruxsatli (4, 4, 1 ta; 5-daraja yo‘q). Qamrov: perimetr 8 ta, perimetrdan tomonni topish 1 ta. Yuza bilan bog‘liq uch ko‘nikma (29 misol) hech qayerda ruxsat etilmagan: pasportda foiz emas, «ma’lumot yetarli emas» ko‘rsatiladi.
4. **Sug‘urta.** Server ruxsatli misol topa olmasa, xato bermaydi: darsning hamma misolidan tuzadi va natijani «mashq» deb belgilaydi.
5. **Avtomatik tekshiruv** (`tekshiruv/pasport.js` va `mq.js` da bor): 61 darsning har biri 10 savol beradi; darslar soni holatlar bo‘yicha 49, 2, 10 chiqadi; shartli va chiqarilgan qoliplar majburiy testda uchramaydi; eski javoblar yozuvi o‘zgarmagan.
6. **Tarix.** Javoblar daftaridagi eski yozuvlar qayta yozilmaydi. «Majburiy» yoki «mashq» belgisi o‘qish paytida xaritadan olinadi.
7. Avval sinov saytida niqoblangan baza nusxasida (bajarildi, 30.11), keyin Siroj ruxsati bilan asosiy saytda (kutilmoqda).

## 9. Sinov sayti va asosiy saytni ajratish rejasi

**03.12 dan (Siroj qarori):** hozircha tugmasiz — tekshiruvdan o‘tgan `main` o‘zi asosiy saytga chiqadi; bolalar kira boshlaganda quyidagi qo‘lda tartibga qaytiladi.

**30.11–02.12 tartibi.** `main` ga yuklangan narsa tekshiruvdan o‘tadi va 5 daqiqada faqat sinov saytiga chiqadi. Asosiy sayt faqat `chiqarish` shoxidan yangilanadi; unga faqat Siroj «Run workflow» bosganda yoziladi. Sinov saytining bazasi alohida va niqoblangan. To‘liq tartib: `DEPLOYMENT.md`.

| Qadam | Nima | Kim | Saytga ta’siri |
|---|---|---|---|
| 1 | `chiqarish` shoxini himoyalash va «asosiy» muhitiga Required reviewers. **Bajarilmagan** (01.12 da ko‘rildi). Aniq ko‘rsatma: `DEPLOYMENT.md` 3-bo‘lim | Siroj, ~10 daqiqa | yo‘q |
| 2 | **Bajarildi (30.11).** `main` ga yuklashda faqat tekshiruv o‘tadi; asosiy saytga chiqarish faqat «Run workflow» tugmasi bilan | Claude | sayt fayllari o‘zgarmaydi |
| 3 | **Bajarildi (01.12, sinov saytida).** Ma’lumotni o‘zgartiradigan migratsiya asosiy saytda faqat CEO shu raqamga ruxsat berganda ishlaydi (`MIGRATION.md` 3-bo‘lim). Hozir bunday migratsiya yo‘q | Claude | yo‘q |
| 4 | **Bajarildi (01.12).** `tekshiruv/chiqarish.js`: asosiy saytga avtomatik chiqish yo‘li yo‘qligi har yuklashda sinaladi | Claude | yo‘q |

Eslatmalar:
- 1-qadam yoqilgan-yoqilmaganini bu yerdan ko‘rib bo‘lmaydi; Siroj GitHub’da tekshiradi.
- Asosiy saytga chiqarilganda `main` dagi shu nusxagacha bo‘lgan hamma o‘zgarish birga chiqadi. Sinov saytida ham ko‘rinmasligi kerak bo‘lgan ish alohida shoxda turadi.
- Orqaga qaytarish: `chiqarish` faqat oldinga yuradi, shuning uchun xato o‘zgarish teskari o‘zgarish bilan bekor qilinadi.
- `main` ga yuklangan narsa asosiy saytga o‘zi o‘tmaydi (2-qadam), shuning uchun sinov saytiga chiqarish 1-qadamni kutmaydi.

## 10. Ko‘nikmalar migratsiyasi

Sinov saytida 1, 3, 4, 5-qadamlar bajarilgan (30.11–01.12); 6-qadamning hisobi tayyor, kabinetdagi ko‘rinishi eng sodda holda. 2-qadam ruxsat kutmoqda. Asosiy saytga hech biri chiqmagan.

1. Sinov va asosiy saytni ajratish (9-bo‘lim, 2-qadam) — bajarildi.
2. 5 tuzatilgan qolipni chiqarish (ruxsat bilan) — kutilmoqda.
3. Xarita (v6) serverga faqat o‘qiladigan ro‘yxat sifatida qo‘shiladi: ko‘nikma, guruh, test ruxsati, shart. Baza o‘zgarmaydi — bajarildi.
4. Dars testiga 8.3-qoidalar va avtomatik tekshiruv — bajarildi.
5. Javoblar daftariga ko‘nikma belgisi: yangi javoblarga yoziladi, eskilariga o‘qishda qo‘llanadi. Qolipi noaniq eski javob taxmin qilinmaydi — bajarildi.
6. Bilim pasporti ko‘rinishi (7-bosqich) — hisob va API tayyor; to‘liq ko‘rinish dizayn bilan birga.

To‘rt boshqaruv guruhi: majburiy baholash 1 113, takrorlash 652, qo‘shimcha mashq 405, olimpiada 270. Guruhni faqat CEO o‘zgartiradi. Olimpiada misollari kelajakdagi «Olimpiadaga tayyorgarlik» bo‘limi uchun saqlanadi.

## 11. Hujjatlar

`CLAUDE.md`, `PEDAGOGICAL_STANDARD.md`, `MASTER_PLAN.md` (shu), `PROGRESS.md`, `CHANGELOG.md`, `AUDIT.md`.
Xarita va audit fayllari: loyiha fayllari `konikmalar-xaritasi/` (oxirgisi `konikmalar-xaritasi-v6.xlsx`).
Texnik hujjatlar (01.12, amaldagi kod asosida): `ARCHITECTURE.md`, `SECURITY.md`, `MIGRATION.md`, `BACKUP_RESTORE.md`, `DEPLOYMENT.md`.
