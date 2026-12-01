# SECURITY — xavfsizlik

Holat: 01.12.2026, amaldagi kod asosida. Topilmalar tarixi: `AUDIT.md`.

## 1. Rollar

| Rol | Kim | Ko'radigan doirasi |
|---|---|---|
| `ceo` | loyiha rahbari | hammasi |
| `jamoa` | jamoa a'zosi | berilgan huquqlar bo'yicha (12 huquq: kiritish, maktab, tuzatish, kalit, reyting, pinlar, pin_korish, tarix, xabar, mashq, yuklash, sertifikat); «kuzatuvchi» — faqat ko'radi; «sardor» — jamoa boshlig'i |
| `tekshiruvchi` | misollarni tekshiruvchi | faqat misollar bazasi, izoh yozadi |
| `direktor` | maktab direktori | faqat o'z maktabi |
| `rahbar` | sinf rahbari | faqat o'z sinfi |
| `ota` | ota-ona (bola ham shu hisob bilan) | faqat o'z farzandlari |

Har amal boshida huquq tekshiriladi (`need`, `can`, `ownsSchool` va boshqalar). Faqat ko'radigan rollar uchun ruxsat etilgan amallar ro'yxati alohida (`KUZ_READ`, `TK_ACTS`); namuna (demo) rejimida xavfli amallar yopiq (`DEMO_BLOCK`).

## 2. Kirish

- Telefon raqami + 6 xonali PIN. CEO parol ham qo'yishi mumkin (scrypt).
- Xato urinishlar: bitta raqamga 5 ta, bitta manzildan jami 20 ta; keyin 15 daqiqa blok. Hisob bazada saqlanadi — sayt qayta ishga tushsa ham blok qoladi.
- CEO yangi qurilmadan kirsa, Telegramiga 6 xonali kod yuboriladi (5 daqiqa, 5 urinish). Qurilma 30 kun eslab qolinadi.
- Kirish belgisi (cookie `yx`): `HttpOnly`, `SameSite=Lax`, `Secure`; bazada faqat xeshi; 30 kun.
- PIN bazada ochiq turmaydi: serverdagi alohida kalit (`pin.key`) bilan shifrlangan. «PIN ko'rish» huquqi bor xodim uni ko'ra oladi (ota-onaga qayta aytish uchun) — bu ataylab shunday.
- Telefon orqali kirish tartibi hozircha o'zgartirilmaydi (Siroj 01.12).

## 3. So'rovlar

- Begona saytdan kelgan `POST` to'siladi (`Origin` / `Sec-Fetch-Site`).
- Umumiy chegara: bitta manzildan daqiqasiga 3 000 `/api/` so'rovi; ortig'i 429.
- So'rov hajmi 8 MB gacha.
- Har javobda `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`. Kabinet va dars sahifalari faqat o'z saytimiz ichida oynada ochiladi.
- Foydalanuvchi yozgan matn sahifada skript bo'lib ishlamaydi (`tekshiruv/xss.js`, 4 rol).
- Darslarning ovoz va rasm fayllari faqat kirgan foydalanuvchiga beriladi; dars sahifasi faqat ruxsati bor foydalanuvchiga ochiladi.

## 4. Xavfli amallar

| Amal | Himoya |
|---|---|
| Bazani zaxiradan tiklash | faqat CEO; «TIKLASH» so'zi; **parol yoki PIN qayta so'raladi**; 5 xatodan keyin 15 daqiqa blok; rad etilgan urinish tarixda; oldin hozirgi baza nusxasi olinadi |
| Maktab, sinf, imtihon o'chirish | faqat CEO; nomini yozib tasdiqlash; 30 kun savatda |
| Savatni butunlay tozalash | faqat CEO |
| PIN berish, o'chirish | huquq bo'yicha; tarixga yoziladi |
| Sozlamalar, bot kaliti | faqat CEO; kalit sahifada to'liq ko'rsatilmaydi |
| Asosiy saytga chiqarish | faqat Siroj, qo'lda (`DEPLOYMENT.md`) |

Hamma muhim amal `audit` jadvaliga yoziladi (kim, qachon, nima).

## 5. Ma'lumot

- Sinov sayti bazasi niqoblangan: unda haqiqiy ism, telefon, PIN va xabar yo'q (`tekshiruv/niqob.js`).
- Tashqi zaxira parolli (AES-256).
- Ombor ochiq: unga shaxsiy ma'lumot, PIN, parol, kalit yozilmaydi. Server kalitlari faqat serverda.
- Telefon raqamini jamoa kiritmaydi: uni faqat ota-ona yoki sinf rahbari bot orqali beradi.

## 6. Avtomatik tekshiruvlar

| Sinov | Nimani tekshiradi |
|---|---|
| `huquq.js` | har rol har amalni chaqirib ko'radi: begona maktab, sinf, bola yopiq |
| `pin-blok.js` | urinishlar bloki qayta ishga tushganda saqlanadi |
| `sessiya.js` | kirish belgisi bazada xeshda; so'rov chegarasi |
| `origin.js` | begona saytdan so'rov to'siladi |
| `ceo-kod.js` | CEO kirishida Telegram kodi |
| `xss.js` | zararli matn skript bo'lib ishlamaydi |
| `niqob.js` | sinov bazasida haqiqiy ma'lumot qolmaydi |
| `tiklash.js`, `sahifa.js` | tiklashda parol qayta so'raladi |
| `pasport.js` (8-bo'lim) | begona bola pasporti, sinfi, maktabi yopiq |
| `chiqarish.js` | asosiy saytga avtomatik chiqish yo'q |
| `tarjima.js`, `konspekt.js` | qoralama faqat jamoaga ko'rinadi |

## 7. Ma'lum cheklovlar va ochiq qarorlar

1. **`chiqarish` shoxi GitHub'da himoyalanmagan** (01.12 da tekshirildi). Omborga yozish huquqi bor har kim unga to'g'ridan-to'g'ri yozib, asosiy saytni yangilashi mumkin. Himoyalash ko'rsatmasi tayyor, chiqarish ishi alohida kalit bilan yozishga tayyorlangan: `DEPLOYMENT.md` 3-bo'lim (Siroj bajaradi).
2. **Ombor ochiq:** misollar javoblari bilan hammaga ko'rinadi. Siroj qarori: obuna bilan birga yopiladi.
3. **O'quv yo'li (01.12 dan qat'iy):** «dars ko'rildi», «mashq tugadi», «test topshirildi» belgisi faqat serverdagi dalildan qo'yiladi: dars — tasdiqlangan dars voqeasi, mashq — server tekshirgan javoblar, test — server baholagan natija. Sahifa yuborgan belgi qabul qilinmaydi (`yolBirlash`, `tekshiruv/yol.js`). Ilgari qo'yilgan belgilar, ball, yulduz va medallar saqlanadi, kamaymaydi. Pedagogik qoidalar (o'tish chegarasi, ball hisobi) o'zgarmagan.
   - **Dars vaqti server soati bilan** (mustaqil audit, 01.12): seans «dars ochildi» voqeasi serverga yetib kelgan paytda ochiladi; «dars tugadi» faqat shu seans boshidan server soati bo'yicha kamida 1 daqiqa o'tgan bo'lsa tasdiqlanadi (tarmoq kechikishi uchun 5 soniya chegirma). Sahifa yuborgan `davom_ms` va qurilma soati hisobga olinmaydi. Internet dars davomida uzilsa, «tugadi» keyin kelsa ham tasdiqlanadi. Dars butunlay internetsiz o'tgan bo'lsa (ikkala voqea birga kelgan), server tasdiqlay olmaydi: voqea saqlanadi, dars internet bilan ko'rilganda tasdiqlanadi.
   - **Javob manbasi** (mustaqil audit, 01.12): server tekshirgan javobni faqat server `javoblar.manba='srv'` deb belgilaydi (`mq.javob`). Sahifa (`jv.yoz`) bu ustunga yoza olmaydi va `mq-` bilan boshlanadigan kodli qator yubora olmaydi. Test bahosi (`mq.natija`, `kxNatija`), mashq dalili, bilim pasporti, xato diagnostikasi va individual reja faqat shu belgili qatorlarni hisoblaydi. Eski qatorlarga belgi migratsiyada faqat server yoza olgan `qolip` ustuni bo'yicha qo'yilgan.
   - Ma'lum chegara: «Yordamingiz kerak» (qiynalayotgan mavzu) ro'yxati sahifa yuborgan javoblarni ham ko'radi; u baho emas, ota-onaga maslahat.
4. **Darsning o'z savollari (1–2-pog'ona)** hali sahifada tekshiriladi; bazadan berilgan savollar (3–5-pog'ona, test) serverda.
5. Tashqi zaxira arxivini yaratishda parol 7-Zip buyrug'iga uzatiladi; arxiv tuzilayotgan bir necha soniya davomida serverdagi boshqa jarayon uni ko'rishi mumkin. Serverda begona foydalanuvchi yo'q.
6. Kunlik zaxira serverning o'zida; tashqi nusxa faqat Telegramda.
7. CEO Telegram botga ulanmagan bo'lsa, ikkinchi himoya (kod) ishlamaydi.
8. Yuklama sinovi sinov mashinasida o'tkazilgan, haqiqiy serverda emas.
