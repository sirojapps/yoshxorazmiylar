# AUDIT — Yosh Xorazmiylar (1-bosqich)

**Sana:** 29.11.2026. **Tekshirilgan kod:** `main`, commit `1642a9d`. **Kod o'zgartirilmadi** — bu faqat tekshiruv.
Reja: `MASTER_PLAN.md`. Holat: `PROGRESS.md`.

Belgilar: **[o'lchandi]** — shu kuni o'zim ishga tushirib ko'rdim; **[kodda]** — kodni o'qib tasdiqladim;
**[tekshirilmagan]** — hali qaralmagan, taxmin qilinmaydi.

---

## 1. Loyiha hozir nimadan iborat

| Narsa | Holat |
|---|---|
| Server | bitta `server.js` — 4 239 qator, 0,9 MB; faqat Node.js 22, tashqi kutubxona **yo'q**; baza SQLite (`node:sqlite`, WAL) |
| Bosh sahifa | bitta `index.html` — 4 270 qator, 0,57 MB, 35 ekran (`scr*`) |
| Sinov nusxalari | `test-server.js` = `server.js` (aynan bir xil); `test-index.html` faqat sarlavhasi bilan farq qiladi |
| Kabinetlar | `rasmlar.tar.gz` (58 MB) ichida `k/`: `ceo.html` 0,35 MB, `ustoz.html` 0,27, `kabinet.html` (bola) 0,17, `direktor.html` 0,13, `ota.html` 0,12, `tekshiruvchi.html` 0,12, `yol/`, `kj/`, `bola.html` (eski, asosiy saytda yopiq) |
| Darslar | 61 ta (`2A1…`, `3r1…3m14`, `4r1…4m14`), 8 bo'lak arxivda, jami ~125 MB; umumiy `umumiy.js/css` qisman ulangan |
| Misollar qoralamasi | `k/tk/` — 71 MB (rasmli misollar, tekshiruvchi kabineti uchun) |
| O'rnatish | `install.sh` 525 qator: nginx, https, ikki xizmat (`yx`, `yx-test`), har 5 daqiqada yangilanish, kunlik zaxira |
| Chiqarish | `main` → sinov sayti; GitHub tekshiruvi o'tsa → `chiqarish` → asosiy sayt |
| Sinovlar | `tekshiruv/huquq.js` (rollar), `google.js` (qidiruv qoidasi), `yuk.js` (yuklama, CI ga ulanmagan) |
| Baza | 51 jadval, 148 server amali, 19 maxsus manzil |

## 2. Ishlayotgan funksiyalar ro'yxati

To'liq mashina o'qiydigan ro'yxat: `tekshiruv/funksiyalar.json` (148 amal, 19 manzil, 51 jadval, 9 kabinet sahifasi, 61 dars, 35 ekran).
`node tekshiruv/funksiyalar.js` ulardan birortasi yo'qolmaganini tekshiradi **[o'lchandi: hammasi joyida]**.

| Yo'nalish | Nima ishlaydi | Server amallari |
|---|---|---|
| Kirish | telefon + 6 xonali PIN; CEO — parol; 5/20 xato urinishdan keyin 15 daqiqa blok; 30 daqiqa harakatsizlikda chiqarish | `/api/login`, `login-kind`, `logout`, `parol`, `ping` |
| Rollar | CEO, jamoa (12 huquq, kuzatuvchi), direktor, sinf rahbari, ota-ona/bola, tekshiruvchi; Namuna kabinet | `team.*`, `demo.*`, `user.card`, `onl.list` |
| PIN | berish, bekor qilish, ro'yxat; Telegram orqali yuborish; PIN shifrlangan (alohida kalit) | `pin.*`, `pins` |
| Maktab / sinf / o'quvchi | qo'shish, tahrir, ko'chirish, birlashtirish, Excel'dan yuklash, tuman importi, surat, telefon | `school.*`, `class.*`, `student.*`, `students.*`, `tuman.import`, `dir.*` |
| Savat | o'chirilgan narsa 30 kun saqlanadi, tiklanadi | `trash.*` |
| Imtihon | sinov yaratish, kalit (4 variant), savol og'irligi, 100 ballik tizim, natija kiritish (qo'lda / Excel / skaner), kalit tuzatilsa qayta hisoblash, tasdiqlash va e'lon, reyting, iqtidorlilar | `test.*`, `key.save`, `bank.*`, `result.*`, `results.*`, `approve`, `unapprove`, `varaq.*` |
| Sertifikat | avtomatik va qo'lda; QR tekshiruv; berilgani hech qachon o'chmaydi, faqat bekor qilinadi | `certs.*`, `mcerts.*`, `cert.assets`, `/api/verify` |
| Maktab ichki testi | direktor/rahbar testi va natijasi | `itest.*`, `iresult.save` |
| O'qituvchi kabineti | sinf, bolalar, test tuzish (bazadan), chop etish, skaner, natija | `ustoz.*`, `skaner.ut.*` |
| Misollar bazasi | misol qo'shish, mavzu, variantlar, eksport; tekshiruvchi izohlari | `pb.*`, `tk.*`, `/api/media`, `/api/m/…` |
| Darslar | 61 dars; kirgan odamga; CEO "Bolalarga ochish"; obuna majburiy bo'lsa obuna tekshiriladi; ovoz bo'laklab | `dm.*`, `mavzu.get`, `/darslar/…` |
| O'quv yo'li | bolaning dars/mashq holati, ketma-ket kunlar | `yol.get`, `yol.yoz` |
| Kelajak matematikasi | medallar, xato xabari | `kj.*` |
| Kunlik mashq | misol, javob (to'g'riligi **serverda** tekshiriladi) | `ex.*` |
| Ota-ona kabineti | farzand holati, test natijalari, imtihon | `ota.get`, `oq.imtihon` |
| Obuna | narx, so'rov, CEO tasdig'i, bekor qilish, eslatma (onlayn to'lov yo'q) | `obuna.*`, `class.obuna` |
| Xabarlar | suhbat, rasm, ovozli xabar, tahrir, o'chirish, uzatish | `thread*`, `msg.*`, `threads` |
| Telegram bot | ro'yxatdan o'tish, PIN, so'rov tasdig'i, eslatmalar | `tg.*`, `royxat.*` |
| Bildirishnoma | brauzer push, jonli yangilanish (`/api/live`) | `push.*` |
| CEO paneli | statistika, boshqaruv, tarix, sozlamalar | `ceo.*`, `audit*`, `settings.*`, `state` |
| Zaxira | kunlik nusxa (30 kun), tekshirish, tiklash, parolli ZIP yuklab olish | `backup.*`, `/api/backup` |
| Boshqa | izohlar, rozilik, avatar, PWA | `note.*`, `rnote.save`, `consent`, `me.avatar` |

## 3. Yaxshi ishlangan joylar (saqlanadi)

- Har server amalida huquq tekshiruvi bor: 148 amal × rollar = **7 300 chaqiriq, 0 xato, 0 sizish** **[o'lchandi 29.11]**.
- Tashqi kutubxona yo'q — "bog'liqlik zaifligi" xavfi yo'q.
- PIN bazada shifrlangan, kaliti alohida faylda; CEO paroli scrypt bilan.
- CSP, HSTS, `HttpOnly` + `Secure` cookie; server faqat `127.0.0.1` da tinglaydi.
- Bazani o'zgartiradigan har ish `migrate()` jurnalida, bir marta bajariladi.
- Sinov sayti alohida Linux foydalanuvchisida, bazasi niqoblangan, Telegram o'chiq.
- Asosiy saytga faqat tekshiruvdan o'tgan kod chiqadi; `server.js` ishga tushmasa avvalgisi qaytadi.
- Sertifikatlar daftari o'chmaydi; savat 30 kun; to'lov yozuvlari o'chmaydi.

## 4. Yuklama o'lchovi [o'lchandi 29.11]

`node tekshiruv/yuk.js 100 12 25 50 4` — 30 000 o'quvchi, 50 ta bir vaqtda so'rov. **Bulutdagi sinov mashinasida**, haqiqiy server emas.

| Holat | so'rov/s | p95 | Javob hajmi |
|---|---|---|---|
| Kirish | 1 308 | 57 ms | — |
| Ota-ona bosh ma'lumoti | 1 582 | 52 ms | 1,6 KB |
| Sinf rahbari | 975 | 87 ms | 11 KB |
| Direktor | 292 | 88 ms | 40 KB |
| **CEO bosh ma'lumoti** | **3** | **1 446 ms** | **14,7 MB**, xotira 760 MB |
| Aralash | 1 220 | 70 ms | — |

Xulosa: ota-ona/o'qituvchi yo'li hozirgi hajmda tez. CEO bosh ma'lumoti — tor joy (Y2). 100 000+ o'quvchi va 1 000+ bir vaqtda foydalanuvchi **o'lchanmagan**.

---

## 5. Muammolar

### CRITICAL

**C1. Serverdan tashqarida avtomatik zaxira yo'q.** **[kodda]**
- Qayerda: `install.sh:462–466` (kunlik nusxa `/opt/yx/backups/` — o'sha serverning o'zida), `server.js:3929–3947` (tashqi nusxa faqat CEO qo'lda yuklab olsa).
- Sabab: nusxa tashqariga hech qayerga yuborilmaydi; PIN kaliti (`data/pin-kalit`) kunlik nusxaga kirmaydi.
- Oqibat: server diski yoki hisobi yo'qolsa — oxirgi qo'lda yuklab olingan ZIP dan keyingi **hamma** ma'lumot yo'qoladi; kalit bo'lmasa hamma PIN ishlamay qoladi. Hozir saytda haqiqiy foydalanuvchilar bor.
- Yechim: har kecha shifrlangan nusxa (baza + kalit + sozlamalar) serverdan tashqariga; haftalik/oylik saqlash; har hafta alohida papkada avtomatik tiklab ko'rish (3-bosqich).

### HIGH

**Y1. O'quv natijalari brauzerdan tayyor holda qabul qilinadi.** **[kodda]**
- Qayerda: `server.js:3218–3225` (`yol.yoz`), `3230–3239` (`kj.yoz`).
- Sabab: server bolaning butun holatini (tugatilgan darslar, ballar, medallar) bitta JSON qilib brauzerdan oladi va tekshirmasdan saqlaydi.
- Oqibat: natijani soxtalashtirish oson; ikki qurilmada oxirgi yozgan yutadi; javoblar alohida saqlanmagani uchun "bilim pasporti", zaif mavzularni aniqlash, o'qituvchi tahlili **qurib bo'lmaydi**.
- Yechim: har javob serverga alohida yuboriladi (o'quvchi, dars, savol, javob, vaqt, urinish), ball va medalni server hisoblaydi (5-bosqich). `ex.answer` allaqachon shunday ishlaydi — namuna bor.

**Y2. CEO bosh ma'lumoti hamma o'quvchini bir yo'la yuboradi va serverni to'xtatib turadi.** **[o'lchandi]**
- Qayerda: `server.js:376–472` (`state`), ishlatilishi `k/ceo.html`, `index.html`.
- Oqibat: 30 000 o'quvchida 1,2–1,4 s, 14,7 MB; shu payt **hamma** foydalanuvchi kutadi (SQLite so'rovlari bitta oqimda). 100 000 da ~6 s (24.11 o'lchovi).
- Yechim: ro'yxatlarni sahifalab va kerak bo'lganda yuklash; yig'ma sonlarni serverda hisoblash (4/9-bosqich).

**Y3. PIN: urinish hisobi xotirada, sig'im 900 000, kirish faqat PIN bo'yicha qidiradi.** **[kodda]**
- Qayerda: `server.js:3495–3499` (`fails` — xotirada), `201–203` (`newPin` — butun platformada noyob, bo'sh PIN qolmasa cheksiz aylanadi), `3861` (kirish `WHERE pin=?`).
- Oqibat: server har qayta ishga tushganda (har yangilanishda) bloklar nolga tushadi; 900 000 foydalanuvchidan keyin yangi PIN berib bo'lmaydi, undan ancha oldin sekinlashadi.
- Yechim: urinish hisobi bazada; foydalanuvchi telefon bo'yicha topiladi, PIN faqat o'sha raqam ichida noyob; eski PIN'lar o'zgarmaydi (3-bosqich).

**Y4. CEO hisobida ikkinchi bosqich (2FA) yo'q.** **[kodda]**
- Qayerda: `server.js:3857–3860`. CEO = hamma ma'lumot + bazani yuklab olish + tiklash. Sessiya 30 kun.
- Yechim: CEO va to'liq huquqli jamoa a'zosiga Telegram orqali tasdiqlash kodi; xavfli amallarda parolni qayta so'rash (2-bosqich).

**Y5. Yangilanish: xato bo'lsa qayta urinmaydi, hech kimga xabar bermaydi; har 5 daqiqada ~120 MB yuklaydi.** **[kodda]**
- Qayerda: `install.sh:484–487` (har ishga tushishda `rasmlar.tar.gz` 58 MB ikki branchdan solishtirish uchun to'liq yuklanadi ≈ **33 GB/kun**), `503–508` (`.last-try` — bir marta xato bo'lsa o'sha versiya qayta sinalmaydi).
- Oqibat: vaqtinchalik tarmoq xatosi yangilanishni "yopishtirib" qo'yadi; Siroj bilmay qoladi; ortiqcha trafik.
- Yechim: avval commit raqamini solishtirish, o'zgargandagina yuklash; 3 marta chegaralangan qayta urinish; xatoda CEO'ga Telegram xabari (2-bosqich).

**Y6. Ombor: katta arxivlar git tarixida, hajmi 6 GB dan oshgan.** **[o'lchandi: to'liq yuklab olish 6,4 GB da to'xtatildi, oxirigacha yetmadi]**
- Sabab: `rasmlar.tar.gz` (58 MB) va dars arxivlari har o'zgarishda to'liq yangi nusxa bo'lib tarixga qo'shiladi (kuniga o'nlab marta).
- Oqibat: GitHub ombor hajmi chegarasiga yaqinlashadi — yuklash to'xtasa sayt yangilanmay qoladi; asosiy saytga chiqish 20–30 daqiqa.
- Yechim: rasm/ovoz/dars fayllari gitdan tashqariga (fayl ombori yoki server papkasi), gitda faqat kod va ro'yxat (4/6-bosqich). **Siroj qarori kerak.**

**Y7. Ombor ochiq: pullik darslar va misollar hamma uchun yuklab olinadigan holatda.** **[kodda]**
- Sabab: sayt darsni faqat kirgan/obunali odamga beradi (`server.js:3821–3830`), lekin o'sha fayllar GitHub'da ochiq turibdi. `k/tk/` da misollar javoblari bilan.
- Oqibat: obuna qulfi aylanib o'tiladi; imtihon savollari omborga tushsa — oldindan ko'rinadi.
- Yechim: omborni yopiq qilish (serverga faqat o'qiydigan kalit) yoki kontentni ombordan chiqarish. **Siroj qarori kerak.**

**Y8. Zaxira nusxalar shifrlanmagan, ichida kirish belgilari va bot kaliti bor.** **[kodda]**
- Qayerda: `install.sh:464` (`sqlite3 .backup` — `sessions` va `settings.bot_token` bilan birga).
- Oqibat: nusxa fayli begona qo'lga tushsa — 30 kun ichidagi ochiq sessiyalar bilan istalgan kabinetga kirish mumkin.
- Yechim: sessiya belgisi bazada xesh ko'rinishida; nusxadan `sessions` chiqariladi; tashqi nusxa shifrlanadi (C1 bilan birga).

### MEDIUM

| # | Muammo | Qayerda | Yechim | Bosqich |
|---|---|---|---|---|
| O1 | Sinov bazasida niqoblanmagan joylar: `threads.topic`, **`kirill_eski`** (ismlarning asl kirill yozuvi), `tk_izoh`, `utests`/`uholat`, `media`, `settings` dagi imzo va muhr rasmi **[kodda]** | `install.sh:266–362` | niqobga qo'shish; "ruxsat berilgan jadvallar" ro'yxati — yangi jadval o'zi niqoblanmasa sinov sayti ishga tushmasin | 2 |
| O2 | So'rov qayerdan kelganini tekshirish yo'q (Origin). `test.` sayti asosiy sayt bilan "bir sayt" hisoblanadi — sinovdagi xato kod asosiy saytda amal bajarishi mumkin **[kodda]** | `server.js:3957–3967` | `/api/` da Origin tekshiruvi; `logout` faqat POST | 2 |
| O3 | Yuklama sinovi chiqarish tekshiruviga ulanmagan **[kodda]** | `.github/workflows/chiqarish.yml` | `yuk.js` + `funksiyalar.js` ni qo'shish | 2 |
| O4 | Kirgan foydalanuvchi so'rovlariga chegara yo'q; 8 MB gacha JSON bir oqimda o'qiladi **[kodda]** | `server.js:3500`, nginx sozlamasi | nginx `limit_req`, amal bo'yicha hajm chegarasi | 2 |
| O5 | Rasm, ovozli xabar, avatar, fayllar bazaning ichida (base64/BLOB) — baza va har zaxira shishadi **[kodda]** | `server.js:3013–3014`, `1016–1025` | fayllarni diskka/omborga chiqarish | 4 |
| O6 | Kod bitta ulkan faylda; sinov nusxalari qo'lda ikki marta yoziladi; har kabinet alohida 120–350 KB HTML, umumiy komponent yo'q **[kodda]** | `server.js`, `index.html`, `k/*.html` | modulli tuzilma, yagona kod + muhit sozlamasi | 4, 9 |
| O7 | Baza tuzilishi: 51 jadvaldan 4 tasida bog'lanish (FK) bor; ustunlar `try { ALTER }` bilan; muhim ma'lumot JSON ichida (`utests`, `yol_prog`, `kj_prog`) — so'rov bilan tahlil qilib bo'lmaydi **[kodda]** | `server.js:25–135` | tartibli migratsiya, JSON'ni jadvallarga ajratish | 3, 5 |
| O8 | Hisob to'g'riligi sinovi yo'q: ball (`score`, 100 ballik), reyting, sertifikat, obuna narxi; kabinetlar uchun brauzer sinovi CI da yo'q; CI da 7-Zip yo'qligidan zaxira ZIP sinovi o'tkazib yuboriladi **[o'lchandi]** | `tekshiruv/` | birlik va oxiridan-oxirigacha sinovlar | 2–3 |
| O9 | Kuzatuv yo'q: sayt to'xtasa, disk to'lsa, zaxira olinmasa, bot ishlamasa — hech kimga xabar bormaydi **[kodda]** | — | holat manzili, CEO'ga Telegram ogohlantirish | 10 (soddasi 2 da) |
| O10 | Kalit tuzatilganda natijalar ustidan yoziladi: tarixda faqat "nechta qayta hisoblandi", har bolaning eski bali saqlanmaydi **[kodda]** | `server.js:355–360`, `843–844` | qayta hisoblashdan oldin eski natijalar nusxasi | 8 |
| O11 | Darslar: 61 ta qo'lda yozilgan HTML; mazmun koddan ajratilmagan (umumiy dvigatel boshlangan) | `darslar-*.tar.gz` | 6-bosqich; boshqa thread ishlayapti | 6 |
| O12 | 28.11 dan keyin qo'shilgan kabinet sahifalarida (yangi `ota.html`, `direktor.html`, `ceo.html`) zararli matn (XSS) sinovi qayta o'tkazilmagan **[tekshirilmagan]** | `k/*.html` | 17.11 dagi `crawl.js` ni qayta ishlatib CI ga qo'shish | 2 |

### LOW

- P1. `path` tekshiruvi `startsWith(PUBLIC)` ajratuvchisiz (`server.js:3986`) — amalda xavfsiz, tartibga keltiriladi.
- P2. https sertifikati e-pochtasiz olingan (`install.sh:245`) — muddati tugashi haqida ogohlantirish kelmaydi.
- P3. Loyiha hujjatlari `02-platforma-xaritasi`, `04-ish-rejasi` eskirgan (6.11 holati; `oq.js`, `kid_prog` kodda yo'q).
- P4. `index-1.html`, `bola.html` kabi eski nusxalar haqida qaror yo'q.
- P5. Sessiya 30 kun; ota-ona uchun "hamma qurilmadan chiqish" tugmasi yo'q.

## 6. Oldingi auditlardan qayta tekshirilganlar

| Da'vo | Natija |
|---|---|
| "PIN urinishiga chegara yo'q" | **Noto'g'ri** — bor (5/20, 15 daqiqa); kamchiligi Y3 |
| "`need()` siz 18 amal himoyasiz" | **Noto'g'ri** — yordamchi funksiyalar orqali himoyalangan; 7 300 sinov o'tdi |
| "Serverdan tashqari zaxira yo'q" | **To'g'ri** — C1 |
| "Yangilanish xatoda qayta urinmaydi" | **To'g'ri** — Y5 (+ trafik topilmasi yangi) |
| "Yuklama sinovi CI da yo'q" | **To'g'ri** — O3 |
| "`threads.topic` niqoblanmaydi" | **To'g'ri**, va ro'yxat kengroq — O1 (`kirill_eski` yangi topilma) |
| "CEO 2FA yo'q" | **To'g'ri** — Y4 |
| "Medal/o'quv yo'li brauzerdan olinadi" | **To'g'ri** — Y1 |

## 7. Hali tekshirilmagan (taxmin qilinmaydi)

- 61 darsning matematik va pedagogik to'g'riligi, rasmdagi predmetlar soni (11-bo'lim) — 6-bosqichda, dars-dars.
- Misollar bazasidagi har misolning javobi.
- Haqiqiy serverdagi sozlamalar (nginx, disk, xotira, zaxira fayllari) — threadlar serverga kira olmaydi; Siroj bergan natijalar bilan.
- 100 000 – 1 000 000 o'quvchi va 1 000 – 10 000 bir vaqtda foydalanuvchi yuklamasi (10-bosqich).
- Telegram WebView va sekin internetda kabinetlar.
