# ARCHITECTURE — platforma tuzilishi

Holat: 01.12.2026, amaldagi kod asosida. Reja emas: bu yerda faqat hozir kodda bor narsa yozilgan. Rejalar `MASTER_PLAN.md` da.

## 1. Umumiy ko'rinish

```
brauzer ──► nginx (HTTPS) ──► Node.js 22 (server.js, bitta jarayon) ──► SQLite (yx.db, WAL)
                │                      │
                │                      ├── public/index.html      bosh sahifa va eski ekranlar
                │                      ├── public/a/k/*.html      kabinet sahifalari (rasmlar.tar.gz dan)
                │                      └── public/darslar/*       61 dars (darslar-*.tar.gz dan)
                └── statik fayllar faqat Node orqali (kirish tekshiruvi bilan)
```

- Tashqi paket yo'q: faqat Node.js 22 (`node:http`, `node:sqlite`, `node:crypto`).
- Bitta serverda ikki sayt: asosiy (`/opt/yx`, 3000-port) va sinov (`/opt/yx-test`, 3001-port, alohida foydalanuvchi `yx-test`, alohida niqoblangan baza).
- Tashqi AI xizmati ishlatilmaydi.

## 2. Qatlamlar va ularning chegarasi

| Qatlam | Qayerda | Nima qiladi | Nimani QILMAYDI |
|---|---|---|---|
| Ko'rinish (dizayn) | `index.html`, `rasmlar.tar.gz` → `k/*.html` | API dan tayyor ma'lumot olib ko'rsatadi | ball, baho, pasport hisoblamaydi |
| API | `src/server/27-http-server.js` → `A['amal']` | kirish, huquq, so'rov chegarasi, amalni chaqirish | — |
| Hisoblash | `src/server/` dagi `kx*`, `yol*`, `mq*`, `dv*` funksiyalari | ball, test bahosi, pasport, tavsiya, reja, diagnostika | HTML yoki matn bezagi tuzmaydi |
| Pedagogik kontent | dars fayllari (`darslar-*.tar.gz`), qoliplar (`q/<dars>.js`), ko'nikmalar xaritasi (`KX`), xato katalogi (`XK`), konspekt va tarjima jadvallari | mazmun | hisob qoidasi yoki ko'rinishni saqlamaydi |
| Ma'lumot | SQLite `yx.db` | saqlash | — |

Qoida (Siroj 30.11): kabinet dizayni butunlay almashsa ham server, API, baza va hisob qayta yozilmaydi. Yangi sahifa faqat API ni chaqiradi.

Hisob API orqali tayyor holda chiqadigan joylar: `yol.yoz` / `yol.get` (ball, yulduz), `mq.javob` / `mq.natija` (javob tekshiruvi, test bahosi), `natija.get`, `holat.get` (mukofot va bilim alohida), `pasport.get`, `pasport.sinf`, `reja.get`, `ota.get`.

## 3. Server kodi: bo'laklar

Manba — `src/server/NN-nom.js`. Har fayl mustaqil modul (01.12 dan): boshida qaysi moduldan qaysi nomni olishini aniq yozadi (`require`), oxirida nimani berishini (`module.exports`). `node asbob/yig.js` ularni bitta faylga yig'adi (har modul o'z funksiyasi ichida, bir-birining ichki nomlarini ko'rmaydi) va to'rt fayl yozadi: `server.js`, `test-server.js` (aynan bir xil), `test-index.html` (`index.html` + sarlavhada «SINOV») va `src/server/index.js` (yig'ilmagan holda ishga tushirish: `YX_ILDIZ=<papka> node src/server/index.js`). CI `node asbob/yig.js --tekshir` bilan yig'ilgan fayllar manbaga mosligini tekshiradi. **Tahrir faqat `src/server/` da qilinadi.**

| Bo'lak | Vazifasi |
|---|---|
| 00-bosh | ishga tushish, baza ochilishi, tiklangan nusxani o'rniga qo'yish |
| 01-baza-sxema | asosiy jadvallar, `migrate()` |
| 02-yordamchi | umumiy yordamchilar, PIN saqlash, huquq ro'yxatlari |
| 03-imtihon-bali, 08-imtihon-pin-jamoa-tarix, 13-sertifikat-xabar | imtihon, PIN berish, jamoa, tarix, sertifikat, xabarlar |
| 04-holat | `state` (kabinetning boshlang'ich ma'lumoti), bo'lak versiyalari |
| 05-maktab-sinf-oquvchi | maktab, sinf, o'quvchi, savat |
| 06-misollar-bazasi, 07-tekshiruvchi | misollar bazasi, tekshiruvchi roli |
| 09-ota-ona-sozlama, 10-obuna, 11-telegram-bot, 15-bildirishnoma | ota-ona, obuna, bot, bildirishnoma |
| 12-sozlama-zaxira | sozlamalar, zaxira, tiklash, kuzatuv, `baza.tekshir` |
| 14-tuman-namuna-kabinet | tuman, namuna (demo) rejimi |
| 16-oquv-yoli | o'quv yo'li: ball va yulduz hisobi (`yolHisob`, `yolBirlash`) |
| 17-javoblar-daftari | har javob va dars voqealari (`javoblar`, `dars_voqea`) |
| 18-mashq-test | mashq va test savoli, javob tekshiruvi, baho |
| 19-konikma-pasport-reja | ko'nikmalar xaritasi (`KX`), bilim pasporti, tavsiya, individual reja |
| 20-xato-katalogi | xato turlari katalogi (`XK`), bog'lanishlar, diagnostika |
| 21-konspekt | konspekt maydonlari |
| 22-tarjima | ko'p tillilik mexanizmi |
| 23-pasport-api-bolak, 24-kabinet-api | pasport API, bo'laklab yuklash, kabinet API |
| 25-kirish-sessiya | kirish, sessiya, urinishlar bloki |
| 26-pwa-ceo-korsatkich | PWA, CEO ko'rsatkichlari |
| 27-http-server | HTTP, statik fayllar, xavfsizlik sarlavhalari |
| 28-migratsiyalar | bir martalik migratsiyalar, serverni tinglashga qo'yish |

**Modullar qoidasi** (`tekshiruv/modullar.js` har yuklashda tekshiradi): modul faqat o'zi e'lon qilgan yoki aniq so'rab olgan nomni ishlatadi; yuklanish paytida faqat o'zidan oldingi modulni so'raydi, keyingi moduldagi funksiyani faqat chaqiruv paytida; hech kim ishlatmaydigan nom tashqariga berilmaydi; yig'ilgan va yig'ilmagan server bir xil javob beradi. Umumiy hisoblagichlar bitta obyektda (`SANOQ`, 01-modul). Serverga hamon bitta `server.js` fayli boradi, shuning uchun `install.sh` va serverdagi yangilovchi bu o'zgarishdan ta'sirlanmaydi.

## 4. Asosiy va sinov sayti: yagona kod manbasi

- Kod bitta: `src/server/` va `index.html`. `test-server.js` va `test-index.html` qo'lda yozilmaydi, yig'iladi.
- Farq faqat muhitda (`install.sh` xizmat sozlamasi): `DATA_DIR`, `BACKUP_DIR`, `PORT`, `YX_TEST=1`, `NO_BOT=1`.
- Bazalar alohida. Sinov bazasi asosiy bazaning niqoblangan nusxasi (`install.sh` → `niqobla`, `tekshiruv/niqob.js`).
- Chiqarish huquqi alohida: `DEPLOYMENT.md`.
- `test-server.js` va `test-index.html` fayllari hozircha omborda turadi, chunki serverdagi yangilovchi sinov sayti uchun aynan shu nomlarni oladi. Ularni olib tashlash `install.sh` o'zgarishini talab qiladi (qaror kutadi).

## 5. Kabinet ma'lumotini yuklash

- `state` — kabinetning boshlang'ich ma'lumoti.
- CEO va jamoa uchun `state {bolak:2}`: o'quvchilar, natijalar va sertifikatlar o'rniga har maktab va har imtihonning versiyasi keladi; sahifa faqat o'zgargan bo'lakni oladi (`bolak.st`, `bolak.res`, `bolak.cert`). 18 000 o'quvchida birinchi javob ~9 MB o'rniga ~0,1 MB.
- PIN ro'yxati: `pins {sah:1, kind, school_id, holat, q, off, lim}` — saralash, qidirish va sahifalash serverda.
- Tarjima ro'yxati va konspekt ro'yxati ham serverda sahifalanadi.
- Qolgani: `ceo.mk` (maktablar xulosasi, ~0,3 MB) va eski `index.html` dagi PIN ekrani hali to'liq ro'yxat oladi.

## 6. Pedagogik mexanizmlar (o'zgarmagan)

- 61 dars, 2 440 qolip, 214 ko'nikma (`KX`, xarita v6). Dars fayllari, ovozlar, rasmlar va animatsiyalar arxivlarda, o'zgartirilmagan.
- Besh pog'onali mashq: 1–2-pog'ona dars faylining o'zida, 3–5-pog'ona va test savollari bazadan (`mq.*`).
- Mukofot (ball, yulduz, medal — kamaymaydi) va bilim darajasi (pasport — o'zgaradi) alohida hisoblanadi (`holat.get`).
- Xato turlari: katalog `XK` (14 umumiy tur, 37 aniq xato). Diagnostika faqat **tasdiqlangan** bog'lanishdan. Hozir tasdiqlangan bog'lanish yo'q; taxminiy tasnif (6 927) va noma'lum (393) serverga yuklanmagan.

## 7. Ko'p tillilik

`src/server/22-tarjima.js`, `/til.js`. Faqat mexanizm: birorta tarjima yo'q, hech bir sahifaga ulanmagan.

- Tillar ro'yxatini CEO boshqaradi (`til.sozla`); foydalanuvchi o'z tilini tanlaydi (`til.tanla`).
- `tarjima` jadvali: soha + kalit + til → matn. Sohalar: ko'nikma nomi, dars nomi, xato turi nomi, sahifa yozuvlari (`ui`).
- Holat: qoralama → tasdiqlangan. Asl matn o'zgarsa tarjima «eskirgan» bo'ladi va ko'rsatilmaydi. Tarjima bo'lmasa o'zbekcha matn chiqadi.
- Tarjimadagi sonlar va `{belgi}`lar asl matndagi bilan bir xil bo'lishi shart (matematik mazmun o'zgarmaydi).
- Dars fayllari, qoliplar va ovozlar bu jadvalga kirmaydi. Ularni boshqa tilga o'tkazish tartibi hali belgilanmagan (pedagogik qaror).

## 8. Darslar, rasmlar, ovozlar va kabinet sahifalari

**Manba — alohida fayllar** (01.12 dan, Siroj qarori):

| Papka | Ichida | Fayl |
|---|---|---|
| `kontent/darslar/` | 61 dars sahifasi, umumiy skript va uslub, qoliplar (`q/`), ovoz va rasmlar (`x/`) | 1 064 |
| `kontent/a/` | kabinet sahifalari (`k/`), misol rasmlari va qolip sahifalari (`k/tk/`), bezak rasmlari | 3 069 |

- **Tahrir faqat `kontent/` da.** Bitta sahifa o'zgarsa, omborga faqat o'sha fayl tushadi (ilgari har safar 55 MB lik arxiv to'liq yangi nusxa bo'lib tushardi; ombor shu sabab 9 GB ga yetgan).
- **Arxivni dastur yig'adi:** `node asbob/arxiv.js yig <papka>`. Natija takrorlanadi (bir xil fayllardan har doim baytma-bayt bir xil arxiv). Dars bo'laklari avvalgidek: har dars o'z sinf-chorak bo'lagida; bo'lak 30 MB dan oshsa keyingi harf ochiladi.
- **GitHub da:** `main` ga yuklanganda «Arxivlarni yig'ish» ishi (`.github/workflows/arxiv.yml`) arxivlarni yig'ib, «Releases» dagi `arxiv` nomli joyga qo'yadi. Fayl nomi mazmun yig'indisidan olinadi, shuning uchun qo'yilgan arxiv o'zgartirilmaydi va o'chirilmaydi. Bu ish hech bir shoxga yozmaydi.
- **`kontent.kalit`** — ikki qator: `kontent/` mazmunining yig'indisi va arxivlar ro'yxatining (`arxivlar.txt`) sha256 i. Fayl Git commitida turadi, shuning uchun ro'yxat commitga bog'langan: server Releases dan olgan ro'yxatning sha256 i commitdagi qiymatga teng bo'lmasa, ro'yxat ham, arxivlar ham qabul qilinmaydi. Zanjir: commit → `kontent.kalit` → `arxivlar.txt` → har arxivning sha256 i. «Arxivlarni yig'ish» ishi ham yig'ilgan ro'yxat shu qiymatga mos kelmasa hech narsa qo'ymaydi. Ro'yxat hali tayyor bo'lmasa, sayt eski holida qoladi.
- **O'tish davri tugadi (02.12.2026).** Serverda yangi `install.sh` yuritildi (asosiy sayt arxivlarni Releases dan oladi), ombordagi eski arxivlar (`darslar*.tar.gz`, `rasmlar.tar.gz`, 174 MB) olib tashlandi; `.gitignore` ularning qaytishiga yo'l qo'ymaydi, `asbob/arxiv.js tekshir` ham to'xtatadi. `kontent/` o'zgargach: `node asbob/arxiv.js kalit` (eski nomi `eski`). Sinovlar fayllarni `kontent/` dan oladi (`tekshiruv/kontent.js`).
- Ombor tarixi o'zgartirilmagan, hech narsa o'chirilmagan (Siroj qarori). Mavjud 9 GB tarix qoladi.
- `tekshiruv/arxiv-ornatish.js`: fayllardan yig'ilgan arxiv serverga o'rnatilganda saytdagi 4 133 fayl `kontent/` bilan aynan bir xil; buzilgan arxiv o'rnatilmaydi; eski tartib ham ishlaydi (uning arxivlarini sinov o'zi yig'adi).
- Bitta fayl uchun GitHub chegarasi 100 MB; `kontent/` da 25 MB dan katta fayl yo'q (tekshiriladi).
- Foydalanuvchi yuklagan suratlar (avatar, sozlamadagi logo) bazaning o'zida saqlanadi.

## 9. Tekshiruvlar

`tekshiruv/` papkasi, hammasi CI da (`.github/workflows/chiqarish.yml`). Ro'yxat va natijalar: `PROGRESS.md`.
