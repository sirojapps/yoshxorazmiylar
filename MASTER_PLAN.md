# MASTER PLAN — Yosh Xorazmiylar: yagona ish rejasi

**Yangilangan:** 30.11.2026, 16:45 (Toshkent). **Asos:** Sirojning 30.11 16:10 dagi yagona boshqaruv buyrug‘i.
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

## 4. Bajarilayotgan

Amaliy dasturlash 30.11 16:21 da boshlandi (Siroj: «endi ishlaydigan dastur kerak»). Sinov saytida tayyor: chiqarishni ajratish (9-bo‘lim, 2-qadam), xarita serverda, dars testi qoidalari (8.3), javoblarga ko‘nikma belgisi, bilim pasporti hisobi va individual tavsiya (10-bo‘lim, 3–5-qadam). Navbatda: pasport va tavsiyani kabinetlarda ko‘rsatish, 5.2 (ball serverda), xato turlari. Asosiy saytga hech biri chiqmagan.

| Ish | Holat | Keyingi qadam |
|---|---|---|
| Ko‘nikmalar migratsiyasi loyihasi | Xarita v6 tayyor. Migratsiya boshlanmagan | Siroj rejalarni (8, 9, 10-bo‘lim) tasdiqlaydi |
| 6-bosqich: dars dvigateli va misollar bazasi | Darslar bazaga ulangan. Ko‘nikma belgilari hali saytda yo‘q | 10-bo‘limdagi tartib |

## 5. Bajarilmagan

### 5.1. Sirojning qarori yoki ruxsatini kutayotganlar

| № | Nima | Eslatma |
|---|---|---|
| 1 | 5 ta tuzatilgan qolipni saytga chiqarish | 16:01 da «hozircha chiqarma» deyilgan. Shu paytgacha 5 qolip saytda eski holida (7-bo‘lim, Z2) |
| 2 | 4 qolip taqdiri: Q-2A4-36, Q-3r1-17, Q-3m2-37, Q-4m11-36 | to‘liq ko‘rinishi yuborilgan |
| 3 | Dasturga mos kelmagan darslarning o‘rni (3m10, 3m10b, 3m11, 3m13, 3r7, 3m8, 3m8b va boshqalar) | hozircha ko‘chirilmaydi |
| 4 | Darslar testi rejasi (8-bo‘lim) | tasdiq kerak |
| 5 | Sinov va asosiy saytni ajratish (9-bo‘lim) | 1-qadamni Siroj o‘zi bajaradi |
| 6 | Yetishmayotgan misollar (20 ko‘nikmada yo‘q, 33 tasida kam) | faqat talablar tayyor. Misollarni kim va qachon yozadi |
| 7 | Besh pog‘onaning pedagogik vazifasi | Siroj bilan birga standartlanadi |
| 8 | Omborni yopiq qilish | Siroj 29.11: obuna bilan birga |
| 9 | Katta fayllarni (rasm, ovoz, dars) ombordan chiqarish | ochiq |
| 10 | CEO «Ulangan» raqamlari va bot ro‘yxati mos emasligi | tuzatish taklif qilingan |
| 11 | Olimpiada turi bo‘yicha taklif; AI laboratoriya tahlili; CEO boshqaruv panelining keyingi joyi | xotiradagi holat bo‘yicha Siroj javobi kutilmoqda |

### 5.2. Navbatdagi ishlar (har biri alohida «qil» bilan)

| Bosqich | Nima |
|---|---|
| 5.2 | **Bajarildi (sinov saytida, 01.12):** ball, yulduz, test belgisi, dars va mashq tugashi serverda (dalil bilan), mukofot va bilim darajasi alohida (`holat.get`). «Kelajak matematikasi» sahifasi hozir «Tez orada», medallar serverda saqlanadi va kamaymaydi |
| 6.7 | Bazadagi savollarga ovoz |
| 7 | Diagnostika, bilim pasporti, individual yo‘l. **Sinov saytida (01.12):** pasport, tavsiya, individual reja (`reja.get`), xato diagnostikasi mexanizmi. Qolgani: bog‘lanishlarni odam tasdiqlashi, xatoga mos tushuntirish tanlash (virtual ustoz), direktor ko‘rinishi |
| 3 | Kirish telefon bo‘yicha, bog‘lanishlar (FK), zaxira qoidalari — **Siroj ruxsati kerak** (kirish tartibi va haqiqiy baza tuzilishi o‘zgaradi; zaxira uchun serverda ish). Tayyor: migratsiyalar jurnali (`migrate`), indekslar (01.12 da 6 ta qo‘shildi) |
| 4 | Kodni modullarga ajratish, sinov nusxalarini bitta kodga keltirish, fayllarni bazadan diskka, CEO ma’lumotini to‘liq sahifalash |
| 8 | Imtihon: qayta hisoblash tarixi, apellyatsiya, savol statistikasi. To‘lov: Click/Payme shartnomasidan keyin |
| 9 | Kabinetlar va yagona dizayn, Siroj ko‘rsatgan tartibda |
| 10 | Kuzatuv, katta yuklama sinovi, yakuniy audit |
| — | Zaxirani tiklashda parolni qayta so‘rash (2.4 ning qolgan qismi) |
| — | Konspektlar uchun kontent maydonlari: **mexanizm sinov saytida (01.12, `konspekt.*`).** Qolgani: mazmun (Siroj jamoasi), kabinetdagi ko‘rinish va PDF chiqarish (dizayn bilan birga) |
| — | Xato turlari: **katalog tuzilishi tasdiqlandi (01.12), server mexanizmi sinov saytida.** **01.12: 61 darsning 7 320 xato javobi mazmuni bo‘yicha tasniflandi (6 927 taxminiy, 393 noma’lum), jadval tekshiruvga tayyor.** Qolgani: Siroj jamoasi ko‘rib tasdiqlashi (tasdiqlangani 0; serverga yuklanmagan), katalogga yetishmagan 5 tur bo‘yicha qaror |
| — | Bola kabinetidagi sahifa, tugma va medallarni ovozli tushuntirish (Siroj: «keyin») |
| — | 3-sinf darslarini yagona 7 qadamli qolipga o‘tkazish (Siroj: «keyin»; 7-bo‘lim, Z6) |
| — | Mayda: 189 qolipda son yonidagi uzun chiziqcha, 331 qolipda ikki xato javobga bir xil izoh |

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
| Z1 | Omborning `main` qismiga yuklangan har narsa avval sinov saytiga, tekshiruvdan keyin o‘zi asosiy saytga ham chiqadi. «Faqat sinov saytiga» yo‘li yo‘q | Saytga ta’sir qiladigan hech narsa yuklanmayapti. Yechim 9-bo‘limda |
| Z2 | Saytdagi dars testlari hozir darsning hamma 40 misolidan tuziladi. Ular orasida 5 nuqsonli qolip (jumladan ikki to‘g‘ri javobli Q-3m7-16), shartli 26 ta va ruxsat etilmagan misollar ham bor | Sayt o‘zgartirilmayapti. Tuzatish ruxsat va migratsiyadan keyin |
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

**Shartli ruxsat qoidasi.** Qolip majburiy testga faqat bola kerakli oldingi bilimni o‘tgani tasdiqlanganda chiqadi. Tasdiq: bola shu ko‘nikmani o‘rgatadigan darsni tugatgani javoblar daftarida ko‘rinadi. Bu tekshiruv hali qurilmagan, shuning uchun qurilguncha 26 qolip majburiy testga chiqmaydi. Mashqda qoladi.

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
5. **Avtomatik tekshiruv** (migratsiyadan oldin va keyin, `tekshiruv/mq.js` ga qo‘shiladi): 61 darsning har biri 10 savol beradi; darslar soni holatlar bo‘yicha 49, 2, 10 chiqadi; shartli va chiqarilgan qoliplar majburiy testda uchramaydi; eski javoblar yozuvi o‘zgarmagan.
6. **Tarix.** Javoblar daftaridagi eski yozuvlar qayta yozilmaydi. «Majburiy» yoki «mashq» belgisi o‘qish paytida xaritadan olinadi.
7. Avval sinov saytida niqoblangan baza nusxasida, keyin Siroj ruxsati bilan asosiy saytda.

## 9. Sinov sayti va asosiy saytni ajratish rejasi

**Hozir.** `main` ga yuklangan narsa 5 daqiqada sinov saytiga chiqadi. GitHub tekshiruvidan o‘tsa, o‘zi `chiqarish` ga yoziladi va asosiy sayt ham yangilanadi (20–30 daqiqa). Sinov saytining bazasi alohida va niqoblangan: bu qism allaqachon ajratilgan.

**Maqsad.** Sinov saytiga istalgan payt chiqarish mumkin bo‘lsin. Asosiy saytga faqat Siroj tugma bosganda chiqsin. Haqiqiy baza faqat Siroj alohida ruxsat berganda o‘zgarsin.

| Qadam | Nima | Kim | Saytga ta’siri |
|---|---|---|---|
| 1 | GitHub → Settings → Environments → «asosiy» → Required reviewers ga Sirojni qo‘shish. Shundan keyin har chiqarish Sirojning «Approve» tugmasini kutadi | Siroj, 2 daqiqa | yo‘q |
| 2 | Tekshiruv fayli (`chiqarish.yml`) o‘zgaradi: `main` ga yuklashda faqat tekshiruv o‘tadi; asosiy saytga chiqarish faqat «Run workflow» tugmasi bilan, tanlangan nusxa uchun, va «Approve» dan keyin | Claude, «qil» dan keyin | sayt fayllari o‘zgarmaydi |
| 3 | Bazani o‘zgartiradigan har migratsiyaga raqam beriladi. Sinov saytida o‘zi ishlaydi. Asosiy saytda faqat Siroj shu raqamga ruxsat berganda ishlaydi; oldidan zaxira o‘zi olinadi | Claude, «qil» dan keyin | 3-bosqich bilan birga |
| 4 | Tekshiruv: sinov saytiga chiqarilgan o‘zgarish asosiy saytga o‘tmagani avtomatik sinaladi | Claude | yo‘q |

Eslatmalar:
- 1-qadam yoqilgan-yoqilmaganini bu yerdan ko‘rib bo‘lmaydi; Siroj GitHub’da tekshiradi.
- Asosiy saytga chiqarilganda `main` dagi shu nusxagacha bo‘lgan hamma o‘zgarish birga chiqadi. Sinov saytida ham ko‘rinmasligi kerak bo‘lgan ish alohida shoxda turadi.
- Orqaga qaytarish: `chiqarish` faqat oldinga yuradi, shuning uchun xato o‘zgarish teskari o‘zgarish bilan bekor qilinadi.
- 1-qadam bajarilmaguncha saytga ta’sir qiladigan hech narsa `main` ga yuklanmaydi.

## 10. Ko‘nikmalar migratsiyasi (boshlanmagan)

Har qadam alohida «qil» bilan, avval sinov saytida.

1. Sinov va asosiy saytni ajratish (9-bo‘lim, 1–2-qadam).
2. 5 tuzatilgan qolipni chiqarish (ruxsat bilan).
3. Xarita (v6) serverga faqat o‘qiladigan ro‘yxat sifatida qo‘shiladi: ko‘nikma, guruh, test ruxsati, shart. Baza o‘zgarmaydi.
4. Dars testiga 8.3-qoidalar va avtomatik tekshiruv.
5. Javoblar daftariga ko‘nikma belgisi: yangi javoblarga yoziladi, eskilariga o‘qishda qo‘llanadi. Qolipi noaniq eski javob taxmin qilinmaydi.
6. Bilim pasporti ko‘rinishi (7-bosqich).

To‘rt boshqaruv guruhi: majburiy baholash 1 113, takrorlash 652, qo‘shimcha mashq 405, olimpiada 270. Guruhni faqat CEO o‘zgartiradi. Olimpiada misollari kelajakdagi «Olimpiadaga tayyorgarlik» bo‘limi uchun saqlanadi.

## 11. Hujjatlar

`CLAUDE.md`, `PEDAGOGICAL_STANDARD.md`, `MASTER_PLAN.md` (shu), `PROGRESS.md`, `CHANGELOG.md`, `AUDIT.md`.
Xarita va audit fayllari: loyiha fayllari `konikmalar-xaritasi/` (oxirgisi `konikmalar-xaritasi-v6.xlsx`).
Keyin yoziladi: `SECURITY.md`, `BACKUP_RESTORE.md`, `MIGRATION.md`, `ARCHITECTURE.md`, `DEPLOYMENT.md`.
