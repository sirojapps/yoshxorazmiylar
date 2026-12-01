# CHANGELOG — o'zgarishlar tarixi

## 01.12.2026 (kech, 2) — Mustaqil audit kamchiliklari (faqat sinov sayti)

Siroj 01.12 18:26. Faqat uch kamchilik tuzatildi; pedagogik qoidalar, asosiy sayt, haqiqiy baza va ombor tarixi o'zgarmagan.

- **Dars vaqti server soati bilan:** `dvDalil` endi sahifa yuborgan `davom_ms` ga ishonmaydi. Seans «dars ochildi» voqeasi serverga kelgan paytda ochiladi; «dars tugadi» shu seans boshidan server soatida kamida 1 daqiqa o'tgan bo'lsa tasdiqlanadi. Internet uzilishi hisobga olingan (`SECURITY.md` 7-bo'lim).
- **Javob manbasi:** yangi ustun `javoblar.manba`; `'srv'` ni faqat `mq.javob` yozadi. `jv.yoz` `mq-` kodli qatorni qabul qilmaydi. Test bahosi, mashq dalili, pasport, xato diagnostikasi va individual reja faqat `manba='srv'` qatorlarni hisoblaydi. Mashq dalilida endi faqat server tekshirgan javoblar sanaladi. Eski javoblar migratsiya bilan belgilandi.
- **Arxivlar ro'yxati commitga bog'landi:** `kontent.kalit` ning ikkinchi qatori — `arxivlar.txt` ning sha256 i. `install.sh`, yangilovchi va «Arxivlarni yig'ish» ishi ro'yxatni shu qiymat bilan tekshiradi.
- **Salbiy sinovlar:** `yol.js` (soxta davomiylik, internetsiz dars, 30 soniya, `mq-` kodli soxta javob, soxta maydonlar, soxta test, pasport va reja o'zgarmasligi), `tarix.js` (eski kod davridagi soxta `mq-` qatorlar belgilanmaydi), `arxiv-ornatish.js` va `yangilanish.js` (almashtirilgan ro'yxat rad etiladi).
- **`tarix.js` GitHub tekshiruvida:** har yuklashda asosiy saytdagi (`chiqarish`) kod yaratgan baza ustida yangi kod sinaladi.

## 01.12.2026 (kech) — Sirojning 8 qarori (faqat sinov sayti)

Siroj 01.12 16:40. Asosiy saytga, haqiqiy bazaga va ombor tarixiga tegilmagan. 61 dars, 2 440 qolip, 214 ko'nikma, rasmlar, ovozlar va tarixiy natijalar o'zgarmagan (sinovlar bilan tasdiqlangan). Pedagogik mazmun va dizayn o'zgarmagan.

- **Alohida fayllar:** darslar (`kontent/darslar/`, 1 064 fayl) va kabinet sahifalari, rasmlar (`kontent/a/`, 3 069 fayl) endi omborda alohida fayllarda. Mazmuni avvalgi arxivlardagi bilan baytma-bayt bir xil. `asbob/arxiv.js` ulardan arxiv yig'adi (natija takrorlanadi).
- **Arxiv avtomatik yig'iladi:** yangi «Arxivlarni yig'ish» ishi (`arxiv.yml`) `main` ga yuklashda arxivlarni GitHub Releases (`arxiv`) ga qo'yadi; shoxlarga yozmaydi. `install.sh`: arxivlarni Releases dan sha256 bilan tekshirib oladi; eski tartib ham qoladi. Eski arxivlar o'tish davrida omborda, `kontent/` bilan bir xil holda turadi.
- **Mustaqil modullar:** `src/server/` dagi 29 fayl haqiqiy modul (`require`, `module.exports`, `'use strict'`). `asbob/yig.js` ularni o'z doirasi bilan bitta `server.js` ga yig'adi; `src/server/index.js` yig'ilmagan holda ishga tushiradi. Serverga hamon bitta fayl boradi.
- **Server dalili:** o'quv yo'lida «dars», «mashq», «test» belgisi faqat serverdagi dalildan qo'yiladi; sahifa yuborgan belgi qabul qilinmaydi. Eski belgilar, ball, yulduz saqlanadi. `yol.yoz` javobida `kut` (dalil hali kelmagan belgilar). Dars tugashi voqeasi darhol yuboriladi; `k/yol` sahifasi dalilni bir necha marta qayta so'raydi, yulduzni faqat server tasdiqlagach ko'rsatadi.
- **Baza:** bog'lanish qoidalari bazaning o'zida (triggerlar, `bogOrnat`), sinov saytida yoqiq, asosiy saytda o'chiq (`YX_BOG=1` bilan yoqiladi). Ruxsatli migratsiya: `migrate(…, {ruxsat:true})`, CEO amali `migratsiya.ruxsat` (raqamni aniq yozish, parolni qayta kiritish, oldindan nusxa). Funksiyalar ro'yxati: 184 amal.
- **Chiqarish shoxi:** himoyalash ko'rsatmasi (`DEPLOYMENT.md` 3-bo'lim). Chiqarish ishi `CHIQARISH_KALITI` bo'lsa shu kalit bilan, bo'lmasa avvalgidek yozadi.
- **Yangi sinovlar (CI da):** `modullar.js`, `arxiv-ornatish.js`; kengaytirildi: `yol.js`, `baza.js`, `yangilanish.js`, `chiqarish.js`, `arxivlar.js`.
- **`install.sh` o'zgardi:** asosiy saytga chiqarilgach Siroj serverda bir marta qo'lda yuritadi. Yuritilmaguncha sayt eski tartibda ishlayveradi.
- **Qolgan qadamlar (Siroj):** `chiqarish` shoxini himoyalash; asosiy saytga chiqarish va `install.sh`; keyin eski arxivlarni ombordan olish; bog'lanish qoidalarini asosiy saytda yoqish.

## 01.12.2026 — Texnik arxitekturani yakunlash (faqat sinov sayti)

Siroj 01.12 15:22 topshirig'i. Asosiy saytga va haqiqiy bazaga tegilmagan. Telefon orqali kirish, to'lov, pedagogik mazmun, baholash qoidalari va kabinet dizayni o'zgarmagan.

- **Kod bo'laklarda:** `server.js` vazifasi bo'yicha 29 bo'lakka ajratildi (`src/server/`). `asbob/yig.js` ulardan `server.js`, `test-server.js` va `test-index.html` ni yig'adi; CI mosligini tekshiradi. Birinchi ajratishda yig'ilgan fayl eskisi bilan baytma-bayt bir xil edi. Tahrir endi faqat `src/server/` da.
- **Yagona kod manbasi:** sinov sayti nusxalari qo'lda yozilmaydi. Farq faqat muhitda (papka, port, baza, `YX_TEST`).
- **CEO ma'lumoti:** sertifikatlar ham bo'laklab (`bolak.cert`, `state {bolak:2}`); PIN ro'yxati serverda sahifalanadi (`pins {sah:1}`); «faqat ko'radigan» jamoa a'zosi bo'laklarni ola olmas edi — tuzatildi. `k/ceo.html` v155.
- **Tiklash:** `backup.restore` parolni (yoki PIN ni) qayta so'raydi; 5 xato — 15 daqiqa blok; rad etilgan urinish tarixda. Tiklashdan oldingi nusxa nomi endi takrorlanmaydi (bir soniyada ikki nusxa to'qnashardi).
- **O'quv yo'li sahifasi (`k/yol`):** server javobi kelguncha ekranda oxirgi tasdiqlangan holat turadi; mahalliy hisoblangan ball va belgilar ko'rsatilmaydi. Internet bo'lmasa ball o'zgarmaydi, keyin o'zi yuboriladi.
- **Tarjima mexanizmi** (`src/server/22-tarjima.js`, `/til.js`): tillar ro'yxati, foydalanuvchi tili, tarjima jadvali (qoralama → tasdiqlangan, asl matn o'zgarsa «eskirgan»), tarix; sonlar va `{belgi}`lar asl matndagi bilan bir xil bo'lishi shart. Tarjima YO'Q, hech bir sahifaga ulanmagan.
- **Baza:** `baza.tekshir` (CEO, faqat o'qiydi): butunlik, 46 bog'lanish bo'yicha egasiz yozuvlar soni, indekslar, migratsiyalar. Bog'lanish ustunlariga 12 indeks. Yangi jadvallar: `tarjima`, `tarjima_tarix`, `user_til` (bo'sh).
- **Yangi sinovlar (hammasi CI da):** `tiklash.js`, `tarjima.js`, `baza.js`, `chiqarish.js` (asosiy saytga avtomatik chiqish yo'q), `arxivlar.js` (katta fayllar), `sahifa.js` (brauzer), `darslar.js` (61 dars brauzerda). Qo'lda: `tarix.js` (asosiy saytdagi kod bazasi ustida yangi kod).
- **Hujjatlar:** `ARCHITECTURE.md`, `SECURITY.md`, `MIGRATION.md`, `BACKUP_RESTORE.md`, `DEPLOYMENT.md` yozildi; `MASTER_PLAN.md` va `PROGRESS.md` kod bilan solishtirib tuzatildi (eski va zid holatlar olib tashlandi).
- **Loyiha (serverga kiritilmagan):** xatolar katalogiga 5 yangi tur — `/mnt/project-files/xato-turlari/yangi-5-tur-loyiha.md`.
- **`install.sh` o'zgardi** (niqob ro'yxatiga 3 jadval): asosiy saytga chiqarilgach Siroj uni serverda bir marta qo'lda yuritadi.
- **Topilmalar (qaror kutadi):** `chiqarish` shoxi GitHub'da himoyalanmagan; o'quv yo'lida server dalili bo'lmagan «dars ko'rildi / mashq tugadi» belgisi hali sahifa aytganicha qabul qilinadi; bo'laklar hali bitta doirada ulanadi (to'liq mustaqil modul emas).

## 01.12.2026 — Xato izohlari tasnifi (faqat jadval, kod o'zgarmadi)

- 61 darsning 2 440 qolipidagi 7 320 xato javob bittalab ko'rib chiqildi: misol mazmuni, yechimi va xato javob qanday hosil bo'lishi asosida (kalit so'z bilan emas).
- Natija: 6 927 tasi «taxminiy», 393 tasi «noma'lum» (majburlab tasniflanmagan). «Tasdiqlangan» — 0. Serverga HECH NARSA yuklanmagan, diagnostika o'chiq holicha.
- Fayllar (loyiha fayllari, omborda emas): `/mnt/project-files/xato-turlari/xato-tasnifi-tekshiruvga.xlsx` (tekshiruvchi ustuni bo'sh), `xato-tasnifi-taxminiy.json`, manba `tasnif/<dars>.txt`.
- Katalogda yetishmagan turlar (qaror kutilmoqda): amal komponenti nomi; shkala yoki son nurini o'qish; yaxlitlash va chamalash; 0 va 1 bilan amal xossalari; bo'luvchi va karrali tushunchasi.
- O'quv yo'li sahifasi tekshirildi: mahalliy hisob faqat server javobi kelguncha ko'rinadi, keyin server hisobi bilan almashadi; server mijoz yuborgan yig'indini hisobga olmaydi. Kod o'zgarmadi.

## 01.12.2026 — Sinf bo'yicha pasport, indekslar

- `pasport.sinf` (o'qituvchi o'z sinfi, direktor o'z maktabi, jamoa): qaysi ko'nikmada nechta o'quvchi qiynalmoqda va kimlar; har o'quvchining qisqa holati. Faqat hisob, kabinetda ko'rinish qo'shilmagan.
- Ko'p so'raladigan 6 ustunga indeks (faqat tezlik).

## 01.12.2026 — Konspektlar uchun kontent maydonlari (faqat mexanizm)

- `konspekt` jadvali va `konspekt.get / yoz / tasdiq / royxat / tarix`: har dars uchun o'quvchi konspekti (varaqlar) va o'qituvchi konspekti (standartdagi 8 maydon). Tahrirlanadi (eski matn tarixda), ko'p tilli (tarjima bo'lmasa asosiy til), oddiy matn (PDF va qog'ozga mos). Qoralama faqat jamoaga ko'rinadi.
- Mazmun YO'Q: uni Siroj jamoasi tayyorlaydi. Kabinetlarda ko'rinish qo'shilmagan.
- Tekshiruv: `tekshiruv/konspekt.js` (18 ta). Niqob ro'yxatiga yangi jadvallar qo'shildi (`install.sh`).

## 01.12.2026 — Xato turlari katalogi: texnik mexanizm

- Katalog serverda (`XK`: 14 umumiy tur, 37 aniq xato, «sababi noma'lum»; Siroj 01.12 tasdiqladi; kengayadi, mavjud kod o'zgarmaydi).
- Bog'lanish (`xato_bog`): qolipning har xato javobi → asosiy va yordamchi xato turi; uch holat alohida: tasdiqlangan, taxminiy, noma'lum. `xk.get`, `xk.royxat`, `xk.boglash`, `xk.yukla` (faqat jamoa), `xk.sozla` (chegara, CEO).
- Diagnostika (`kxXato`, `pasport.get` → `xato`): FAQAT tasdiqlangan bog'lanishdan. Bir xil xato kamida 3 ta (sozlanadi) turli qolipda takrorlansa — «ehtimoliy qiyinchilik» (tashxis emas); ota-ona va o'qituvchi pasportida bitta satr. Javob statistikada bir marta (asosiy tur) sanaladi.
- Hozir tasdiqlangan bog'lanish YO'Q: kabinetlarda hech narsa ko'rinmaydi. Kalit so'z bo'yicha taxminlar serverga yuklanmagan (`/mnt/project-files/xato-turlari/xato-turlari-katalogi.xlsx` da, «taxminiy»).
- Tekshiruv: `tekshiruv/pasport.js` 6c (10 ta). `ota.html` v17, `ustoz.html` v101.

## 01.12.2026 — Dars va mashq tugashi serverda, mukofot va bilim alohida, individual reja (5.2, uchinchi bo'lak)

- **Dars va mashq tugashi serverda** (`dars_voqea` jadvali, `dvDalil`): dars sahifasi "ochildi", "oxirigacha ko'rildi", "mashq yakunlandi" voqeasini javoblar navbati bilan yuboradi. Server dalil bilan solishtiradi (dars kamida 1 daqiqa; mashq — 2 soat ichida kamida 5 javob va 5-pog'onada to'g'ri javob). Dalilsiz voqea "tasdiqlanmagan" bo'lib turadi; mukofot hech kimdan olinmaydi. `natija.get` → `qadamlar`.
- **Mukofot va bilim alohida** (`holat.get`, `kxHolat`): mukofot (ball, yulduz, tugagan mavzu, medal) kamaymaydi; bilim darajasi (pasport, har darsning oxirgi testi) yangi natijaga qarab o'zgaradi, pasayishi ham mumkin.
- **Individual reja** (`reja.get`, `kxReja`): eng ko'pi 5 qadam, dalili bilan; tayyor matn emas, ko'rinishga bog'lanmagan. Tartib — texnik taklif.
- "Kelajak matematikasi": sahifasi hozir "Tez orada" holatida, medal hisoblaydigan kod saytda yo'q; yig'ilgan medallar serverda saqlanadi va kamaymaydi (`holat.get` da ko'rinadi).
- Xato turlari katalogi loyihasi: `/mnt/project-files/xato-turlari/` (saytga ulanmagan).
- Tekshiruv: `tekshiruv/yol.js` (33 ta), `tekshiruv/javoblar.js` (haqiqiy dars sahifasida voqealar).

## 30.11.2026 — O'quv yo'li bali serverda (5.2, ikkinchi bo'lak)

- Ball, yulduz va tugagan mavzular sonini endi SERVER hisoblaydi (`yolHisob`); bola sahifasi (`k/yol`) faqat voqeani aytadi va server javobini ko'rsatadi. Brauzer yuborgan tayyor ball ishlatilmaydi.
- Qoida o'zgarmadi: dars 20 %, mashq 50 %, test 30 %; test 10 tadan 8 ta to'g'ri bo'lsa o'tgan.
- Tarix kamaymaydi (`yolBirlash`): belgilangan dars/mashq/test, eng yaxshi test natijasi, shug'ullangan kunlar va ball eski qurilma eski holat yuborsa ham saqlanadi.
- Test belgisi javoblar daftaridagi dalildan ham olinadi (brauzer aytmagan bo'lsa ham). O'qish (`yol.get`) bazaga yozmaydi.
- Qolgan: "dars ko'rildi" va "mashq tugadi" belgisini hali sahifa aytadi (serverda to'liq dalili yo'q); "Kelajak matematikasi" medallari (`kj_prog`) avvalgidek.
- Tekshiruv: `tekshiruv/yol.js` (17 ta). Bola kabineti versiyasi 28.

## 30.11.2026 — O'quv natijasi serverda (5.2, birinchi bo'lak)

- `natija.get` (`kxNatija`): dars testlari va shug'ullangan kunlar javoblar daftaridan hisoblanadi (nechta test oxirigacha yechilgan, eng yaxshi natija, majburiy qismi, ketma-ket kunlar). Brauzer yuborgan holatga tayanmaydi. Chala test sanalmaydi. Ko'rinishi yo'q: faqat hisob va API.
- Eski `yol_prog` / `kj_prog` (ball, medal) o'zgarmadi. Bola kabinetini shu hisobga o'tkazish — keyingi bo'lak.
- Arxitektura talabi (Siroj 30.11 17:04): hisob-kitob serverda alohida funksiyalarda (`kxPasport`, `kxTavsiya`, `kxNatija`), kabinet sahifalari faqat tayyor natijani ko'rsatadi; dizayn almashsa server va API o'zgarmaydi.

## 30.11.2026 — Ko'nikmalar xaritasi serverda, dars testi qoidalari, bilim pasporti, individual tavsiya

- **Chiqarish ajratildi** (`chiqarish.yml`): `main` ga yuklash endi faqat tekshiruvdan o'tadi va sinov saytiga chiqadi. Asosiy saytga faqat GitHub'dagi "Run workflow" tugmasi bilan chiqadi.
- **Xarita v6** `server.js` ichida (`KX`, faqat o'qiladi; `tekshiruv/kx-yoz.py` yozadi): 214 ko'nikma, 61 dars, 2 440 qolipning ko'nikmasi va test ruxsati.
- **Dars testi** (`mq.savol`, `mq.natija`): 49 darsda faqat ruxsat etilgan misollar; 3m12 va 3r9 da aralash (bahoga faqat ruxsatlisi kiradi); 10 darsda "mashq testi" (bola uchun o'zgarmaydi, majburiy bahoga kirmaydi). Shartli 26 qolip faqat bola o'sha ko'nikmani egallagach chiqadi. Q-4r1-40 testda chiqmaydi. Mashq (pog'onalar) o'zgarmadi. Hech bir qolip o'chirilmadi.
- **Javoblar daftari**: ikki yangi bo'sh ustun — `konikma`, `majburiy` (faqat yangi javoblarga yoziladi). Eski yozuvlar o'zgarmaydi; ularning ko'nikmasi o'qishda qolip nomidan olinadi, noaniq bo'lsa taxmin qilinmaydi. **Asosiy saytga chiqarilganda haqiqiy bazaga shu ikki ustun qo'shiladi** (ma'lumot o'zgarmaydi).
- **Bilim pasporti** (`pasport.get`): har ko'nikma uchun holat — egallagan / o'rganmoqda / qiynalmoqda / ma'lumot yetarli emas. Dalil faqat birinchi urinishdagi javoblar. 5 tadan kam javobda foiz yo'q; bir kunlik natija "egallagan" emas; darsni tugatish ko'nikmani egallash deb hisoblanmaydi. Chegaralar (`KP_*`) pedagogik tasdiqni kutadi.
- **Individual tavsiya**: qiynalayotgan ko'nikma uchun shu ko'nikmani o'rgatadigan dars; avval o'zi ham qiynalayotgan oldingi ko'nikma. Eng ko'pi 3 ta.
- **Ota-ona kabineti** (`k/ota.html` v16, `ota.get`.kp): "Bilim pasporti" qutisi — nechta ko'nikma egallangan / o'rganilmoqda / qiynalmoqda, eng ko'pi 3 ta tavsiya (ko'nikma, oxirgi javoblar, qaysi dars).
- Sinov: `tekshiruv/pasport.js` (37 tekshiruv; 61 darsning har biri 10 savol beradi), CI ga qo'shildi. 
- **Sinf rahbari kabineti** (`k/ustoz.html` v100, `ustoz.get`.kp): o'quvchi kartasida "Bilim pasporti" — holatlar soni va tavsiya. Direktor kabinetida — keyingi ish.

## 30.11.2026 — Yagona mavzu identifikatori: 8 dars test mavzusiga bog'landi
- Siroj 30.11 11:27: nomi va matematik mazmuni to'liq mos darslarni bog'lash, qolganini o'zboshimchalik bilan bog'lamaslik; kelajakda barcha darslar, misollar, testlar va bilim pasporti yagona mavzu identifikatoriga bog'lansin, eski kodlar va tarixiy natijalar saqlansin.
- Yagona mavzu identifikatori = mavzular daraxtidagi kod (`PB_TOPICS`; test tuzish va savollar bazasi shu kod bilan). 2-sinfda dars kodi shu kodning o'zi. server.js: `DARS_MAVZU` (3–4-sinf darsi → mavzu) va `darsMavzu(kod)`.
- Bog'landi (8): 3r3 → 3G1, 3m6 → 3C12, 3m8 → 3C3, 3m8b → 3C4, 3m13 → 3E2, 3m14 → 3G3, 4m9 → 4C5, 4m13 → 4B1. Taklifdagi 11 tadan 3 tasi qayta tekshiruvda to'liq mos chiqmadi va bog'lanmadi: 3r2 (dars ustunda qo'shish va ayirishni ham takrorlaydi, 3A1 esa faqat o'qish, yozish, xona birliklari), 3r4 (dars bo'lish, amallar tartibi va "marta"ni ham takrorlaydi, 3C1 — ko'paytirish jadvali), 3r8 (darsda faqat soat va minut, 3G3 da sutka va sekund ham bor).
- Dars fayllari, misollar bazasi fayllari (`k/tk/KOD-qoliplar.html`) va javoblar daftaridagi yozuvlar O'ZGARMADI, bazada hech narsa ko'chirilmadi. Moslik o'qishda qo'llanadi: `jv.xulosa` har qatorida `mavzu`, `tk.get` da `darsMavzu`. Bola, ota-ona va ustoz uchun hozir ko'rinadigan o'zgarish yo'q.
- Qolgan 34 dars (31 + yuqoridagi 3) taqqoslash jadvalida, pedagogik qaror Siroj bilan birga: https://claude.ai/artifact/TmXQ68BcgD9VC4ncwmR3bb
- Sinov: `tekshiruv/javoblar.js` — xulosadagi mavzu (3m8 → 3C3, bog'lanmagan 3m10 → yo'q, 2A1 → 2A1), bazadagi dars kodi o'zgarmagani; har bog'langan juft: mavzu daraxtda bor, sinfi bir xil, darsi va qoliplari bor.

## 30.11.2026 — Darslar misollar bazasiga ulandi: mashq va test savoli, javob tekshiruvi va baho serverda
- Siroj 29.11 ("MUHIM TUZATISH"): 61 dars qayta yozilmaydi — mavjud darslar misollar bazasi bilan birlashtiriladi. Dars fayllari (tushuntirish, ovoz, rasm, animatsiya, "Sinov", pog'onalar, maqtov va yakun oynalari) O'ZGARMADI.
- server.js: `mq.savol` — qolipdan savol (matn, rasm, 4 javob); to'g'ri javob, xato izohlari va urug' (sd) AES-256-GCM shifrlangan belgida, kalit `data/mq-kalit`. `mq.javob` — javobni server tekshiradi va `javoblar` ga o'zi yozadi (qolip nomi, tanlangan xato varianti bilan). `mq.yechim` — "Ustoz yechadi" qadamlari (bolaga faqat 2 xatodan keyin). `mq.natija` — test bahosi serverda. Qoliplar `public/k/tk/KOD-qoliplar.html` dan `node:vm` ichida (DOM'siz, 1,5 s chegara) ishlaydi; urug' bilan aynan o'sha savol qayta tuziladi (2 440 qolip tekshirildi).
- `/darslar/mq.js` (server.js ichida, `MQ_JS`, `?v=MQ_TAG`) faqat qoliplari bor darsga ulanadi; `/darslar/mq.css` — qolip uslubi rasmning o'z shadow DOM qutisida (dars uslubi bilan aralashmaydi).
- Darsda: mashq 1–2-pog'ona — darsning o'z ovozli savollari; 3–5-pog'onada darsniki va bazadagi misol navbatma-navbat (pog'ona → daraja: 3 → 2–3, 4 → 3–4, 5 → 4–5). Test: 10 savol bazadan (darajalar 2,2,2,3,3,3,4,4,5,5). Bazadagi misolda 1-xato — shu xatoga mos izoh; 2-xato — Ustoz qadamma-qadam yechadi (har qadam o'z rasmi bilan), keyin bola to'g'ri javobni o'zi bosadi. Server javob bermasa dars o'z savollari bilan davom etadi. Favqulodda o'chirish: `MQ_YOPIQ` ga dars kodi.
- Telefon: rasm joyiga sig'diriladi; 75% dan kichrayib ketadigan baland rasmda butun savol qutisi suriladi, javoblar (yoki Ustoz qutisi) pastda doim ko'rinadi, "Davomi pastda" belgisi chiqadi. Surilganda savol qutisining yuqori chekkasi pog'ona nuqtalaridan ajralib turadi va mayin soya bilan yashirinadi.
- Baza: `javoblar` ga ikki bo'sh ustun (`qolip`, `xato`); mavjud yozuvlar o'zgarmaydi.
- Sinov: `tekshiruv/mq.js` (server qoidalari + haqiqiy 2A1 va 2A7 darsi brauzerda, past ekran ham), CI. Qo'lda: 61 darsning hammasi brauzerda (mashq 1/3/4/5-pog'ona, Ustoz, test, yakun); 2 440 qolip rasmi telefon o'lchamida o'lchandi.

## 30.11.2026 — Auditdagi qolgan xavfsizlik ishlari
- Kirish belgisi (cookie `yx`) bazada faqat `h$`+sha256 ko'rinishida (`tokH`, `sesT`). Mavjud yozuvlar migratsiya `2026-11-30-01-sessiya-xesh` bilan xeshlanadi — odamlar chiqib ketmaydi. Bazadagi xeshni cookie qilib yuborsa kira olmaydi.
- Umumiy so'rov chegarasi: bitta IP dan daqiqasiga `YX_API_CHEGARA` (3000) /api/ so'rovi, oshsa 429. Faqat nginx orqali kelganlar (X-Real-IP) sanaladi.
- Haftalik tiklash sinovi `zaxiraSinov()`: oxirgi kunlik nusxa alohida jarayonda ochiladi (integrity_check, jadvallar, o'quvchi/natija soni jonli bilan). Buzuq/keskin kam bo'lsa — CEO'ga Telegram. Natija `settings.zaxira_sinov`.
- CI: Playwright endi brauzer sinovlaridan OLDIN o'rnatiladi; CI'da brauzer bo'lmasa javoblar.js, ceo-kod.js, xss.js xato beradi (avval jim o'tkazib yuborardi). Yangi: `tekshiruv/sessiya.js` (9).
- Qilinmadi (sababi bilan): mahalliy zaxiralarni shifrlash — kalit o'sha serverda turadi, foyda bermaydi; serverdan tashqariga ketadigan nusxa shifrlangan. CEO 2FA Telegram ulanmagan bo'lsa so'ralmaydi — ataylab, CEO qulflanib qolmasligi uchun.

## 30.11.2026 — CEO ma'lumotini bo'laklab yuklash (miqyos, AUDIT Y2 / 4.6 birinchi qismi)
- O'lchov (102 000 o'quvchi, 204 000 natija): CEO state 50 MB, 5 s, shu paytda BUTUN sayt 4 s kutardi; qolgan hamma kabinet p95 < 0,15 s.
- Endi `state {bolak:1}` CEO/jamoaga o'quvchi va natija o'rniga versiyalarni beradi; `bolak.st {school_id}` va `bolak.res {test_id}` — bo'laklar. index.html `bolakYig` faqat versiyasi o'zgargan bo'lakni so'raydi va `S.students`/`S.results` ni avvalgidek yig'adi (tartib ham bir xil) — sahifalar o'zgarmadi.
- Versiya: qatorlar soni + har qator xeshi yig'indisi (`yxh` SQL funksiyasi); faqat students/classes yoki results ga yozilganda qayta hisoblanadi (`BK_ST_N`, `BK_RES_N` — `run()` ichida), aks holda 30 daqiqada.
- Natija: boshqalar kutishi 4,1 s → 0,3 s; CEO keyingi yangilanishi 5 s → 0,1 s; birinchi ochilish ~4,5 s (bo'laklarda).
- Sinov: `tekshiruv/bolak.js` (11), CI; yuk.js da ikki yangi holat; eski/yangi CEO sahifalari matni brauzerda solishtirildi — 6 sahifa aynan bir xil.

## 30.11.2026 — 2.5 Begona saytdan so'rov, 2.7 CI sinovlari (AUDIT.md)
- server.js `begonaSayt(req)`: /api/ ga POST faqat o'sha saytning o'z sahifasidan (Origin = Host; Origin yo'q bo'lsa Sec-Fetch-Site cross-site/same-site emas). Sinov sayti ham asosiy saytga so'rov yubora olmaydi. Sarlavhasiz dasturlar (bot) avvalgidek. Kelajakda Click/Payme kabi tashqi xabar beruvchi qo'shilsa — uning manzilini shu tekshiruvdan oldin alohida qo'ying.
- CI: `origin.js` (9 holat), `yuk.js` CHEGARA=1 (30 000 o'quvchi; xato yo'q, p95 oddiy < 1 s, CEO < 8 s), `xss.js` (maktab/sinf/ustoz/o'quvchi ismi va xabarga HTML yozib, CEO, direktor, rahbar, ota-ona sahifalarini brauzerda ochadi).

## 30.11.2026 — 2.6 Sinov sayti niqobi to'ldirildi (AUDIT.md)
- install.sh `niqob.js` 4-versiya: yozishma mavzulari (`threads.topic`), tekshiruvchi izohlari (`tk_izoh`), maxsus sertifikat matni, `kj_xato.note`, o'quvchining tashqi ID'si (`ext_id`) almashtiriladi; `kirill_eski` (asl kirill ismlar), `ishonchli`, `pin_urinish` o'chiriladi; `imzo`, `muhr`, `varaq_sir`, `vapid_*`, `zaxira_tashqi` sozlamalari sinov saytiga o'tmaydi.
- Bazadagi HAR jadval `JADVAL` ro'yxatida bo'lishi shart (niqob / o'chir / xavfsiz). Ro'yxatda yo'q jadval bo'lsa niqoblash to'xtaydi, nusxa o'chadi va sinov sayti ishga tushmaydi.
- Yangi jadval qo'shsangiz — install.sh dagi `JADVAL` ga ham yozing (`tekshiruv/niqob.js` CI'da tekshiradi).
- Sinov: `tekshiruv/niqob.js` (baza faylida haqiqiy ma'lumot qolmaganini baytma-bayt tekshiradi), CI.
- **Serverda bir marta qo'lda:** install.sh buyrug'i. Sinov saytidagi PIN'lar yangilanadi (`cat /root/yx-sinov-pinlar.txt`).

## 30.11.2026 — 2.8 Kuzatuv (AUDIT.md O9)
- Sayt o'zi (`kuzatTek`, har 30 daqiqa): disk 85% dan oshsa yoki kunlik zaxira (`backups/yx-*.db`) 26 soatdan eski bo'lsa — CEO'ga Telegram xabari (20 soatda bir marta).
- Serverdagi qorovul `yx-kuzat` (install.sh, root cron har 2 daqiqa): sayt to'g'ridan-to'g'ri yoki nginx orqali 3 marta ketma-ket ochilmasa — `systemctl restart yx nginx`, CEO'ga xabar; yordam bermasa — "dasturchiga yuboring"; tiklansa — "yana ishlayapti". Yangilanish paytida tegmaydi.
- Butun server o'chib qolsa, serverdagi hech narsa xabar bera olmaydi — buning uchun tashqi kuzatuvchi kerak (keyin, Siroj qarori bilan).
- **Serverda bir marta qo'lda:** install.sh buyrug'i (qorovul install.sh ichida).
- Sinov: `tekshiruv/kuzatuv.js` (12 holat), CI (sqlite3 bilan).

## 29.11.2026 — CEO sahifasi tezligi (AUDIT.md Y2, birinchi qadam)
- CEO/jamoa `state`: bola suratlari (base64) bazadan o'qilmaydi, faqat belgisi SQL'da hisoblanadi (natija avvalgidek, tekshirildi). 30 000 o'quvchi, 5 000 tasi suratli bazada: ~0,9 s → ~0,5 s.
- To'liq yechim (CEO ma'lumotini bo'lib-bo'lib yuklash, 4.6) — katta ish, o'quvchilar ~25 000 ga yaqinlashganda.

## 29.11.2026 — 2.4 CEO kirishida Telegram kodi (AUDIT.md Y4)
- CEO yangi qurilmadan kirsa (PIN yoki parol to'g'ri bo'lsa ham) Telegram'iga 6 xonali kod keladi; kod 5 daqiqa, 5 urinish. Kod bilan kirilgan qurilma 30 kun eslanadi (cookie `yxq`, bazada `ishonchli` jadvalida faqat xeshi).
- Kod faqat CEO botga ulangan bo'lsa so'raladi (bot yo'q / sinov sayti — avvalgidek). Favqulodda: serverda `touch /opt/yx/data/ceo-kodsiz` — kod o'chadi.
- Boshqa rollar o'zgarmadi. `index.html`: kod oynasi (`tfaT`, `tfaGo`, `tfaBack`).
- Sinov: `tekshiruv/ceo-kod.js` (18 holat, sahifa bilan), CI.

## 29.11.2026 — 2.3 PIN urinishlari bazada (AUDIT.md Y3, birinchi qism)
- Xato PIN/parol hisobi va 15 daqiqalik blok endi `pin_urinish` jadvalida ham saqlanadi: server qayta ishga tushsa (har yangilanishda) nolga tushmaydi. Kalit xesh ko'rinishida — bazada telefon va IP yo'q. Qoida o'zgarmadi: raqamga 5, qurilmaga 20 urinish.
- Sinov: `tekshiruv/pin-blok.js`, CI ga qo'shildi.

## 29.11.2026 — 2.2 Avtomatik yangilanish (AUDIT.md Y5)
- `yx-update` (install.sh): avval GitHub'dan ikki branchning oxirgi commit raqami so'raladi; o'zgarmagan bo'lsa hech narsa yuklanmaydi (ilgari har 5 daqiqada ~120 MB, kuniga ~33 GB). Fayllar commit raqami bilan olinadi (GitHub keshidagi eski nusxa kelmaydi).
- Har fayl 3 martagacha qayta yuklanadi; birortasi to'liq kelmasa hech narsa o'rnatilmaydi, 5 daqiqadan keyin yana uriniladi. GitHub so'rovi ishlamasa eski usulda ishlaydi.
- O'rnatish xato bo'lsa `data/yangilanish-xato` yoziladi; sayt (`yangilanishXato`, har daqiqa) uni CEO'ga Telegram orqali yuboradi.
- **Serverda bir marta qo'lda:** `curl -fsSL https://raw.githubusercontent.com/sirojapps/yoshxorazmiylar/chiqarish/install.sh | sudo bash` (yangilovchi install.sh ichida).
- Sinov: `tekshiruv/yangilanish.js` (11 holat), CI ga qo'shildi.

## 29.11.2026 — 7.2 Ustoz kabinetida qiynalayotgan mavzular
- `ustoz.get` → `kids[].qiyin` (o'sha `jvQiyin` qoidasi). `k/ustoz.html` v99: "O'quvchilar" sahifasida "Sinfda qiyin mavzular" (mavzu → bolalar, nafar), "Kimga e'tibor kerak"da sabab, bola kartasida "Qiynalayotgan mavzulari".
- Chiqarish ikki qadamda (kesh): avval arxiv, keyin `index.html` ?v=99. Sinov: `javoblar.js` (sinf rahbari ko'radi, boshqa sinfniki ko'rmaydi).

## 29.11.2026 — 7.1 "Yordamingiz kerak" haqiqiy javoblardan (ota-ona kabineti)
- Ota-ona kabinetidagi "Yordamingiz kerak" qutisi (oldin haqiqiy saytda doim bo'sh edi) endi javoblar daftaridan to'ladi: `ota.get` → `kids[].qiyin` (`jvQiyin`), `k/ota.html` v14.
- **Qoida (Siroj 29.11: "5–10 misol bilan hal bo'lmaydi"):** oxirgi 30 kun, mavzudan oxirgi 20 ta misol (faqat birinchi urinish); 20 ta to'lgan, kamida 2 xil kunda yechilgan, yarmidan kami to'g'ri va eng oxirgi 10 tasida 7 tadan kam to'g'ri. Eng ko'pi 3 mavzu.
- Maslahat matni hozircha hamma mavzuga bir xil. Mavzuga xos maslahat — keyingi ish.
- Sinov: `tekshiruv/javoblar.js` 3b bo'limi (7 holat). Baza o'zgarmadi.

## 29.11.2026 — 5.1 Javoblar daftari (AUDIT.md Y1, birinchi bo'lak)
- **Yangi:** bola darsda bosgan har javob (dars ichidagi savol, "O'zimni sinayman", mashq, test) serverda `javoblar` jadvaliga yoziladi: dars, rejim, savol matni, tanlangan javob, to'g'ri/xato, nechanchi urinish, pog'ona, o'ylash vaqti, qurilma seansi.
- Dars fayllari O'ZGARMADI: server har darsga `/darslar/jv.js` ni ulaydi (`umumiy.js` kabi). Internet uzilsa javoblar qurilmada navbatda turadi (400 tagacha) va ulanib yuboriladi; takror yuborilgani ikki marta yozilmaydi.
- Yangi amallar: `jv.yoz` (faqat ota-ona hisobi, faqat o'z farzandiga; kuniga 3 000 tagacha), `jv.xulosa` (ota-ona, o'z sinf rahbari, o'z direktori, jamoa). Ustoz/CEO darsni ko'rsa javob yozilmaydi.
- Sinf yoki maktab o'chirilsa javoblar savat muddatida saqlanadi va tiklanganda qaytadi; o'quvchilar birlashtirilsa javoblar qoladigan yozuvga o'tadi.
- **Hali o'zgarmagani (halol):** ball va medal eskicha hisoblanadi (`yol.yoz`); to'g'ri/xato belgisini hozircha dars (brauzer) aytadi, chunki savollar dars ichida tuziladi. Server o'zi tekshirishi — dars dvigateli bilan (6-bosqich). Hech bir kabinetda yangi ko'rinish yo'q — ma'lumot yig'ilmoqda.
- **Sinovlar:** `tekshiruv/javoblar.js` (29 tekshiruv, shu jumladan haqiqiy darsni brauzerda ochib); 61 darsning hammasida mashq va "O'zimni sinayman" brauzerda bosib ko'rildi, test va dars ichidagi savol 3 ta darsda. `huquq.js` 151 amal, 7 450 chaqiriq, 0 xato.
- Baza: yangi `javoblar` jadvali qo'shildi (mavjud jadvallarga tegilmadi). Orqaga qaytarish: commitni qaytarish; jadval qolsa zarar qilmaydi.

## 29.11.2026 — 2.1 Tashqi zaxira (AUDIT.md C1)
- **Yangi:** har kecha (Toshkent 02:00–06:00) butun baza + PIN kaliti parolli (AES-256) arxiv bo'lib CEO'ning Telegramiga yuboriladi. Yuborishdan oldin nusxa ochib tekshiriladi. 45 MB dan katta bo'lsa qismlarga bo'linadi. Xato bo'lsa soatiga bir marta qayta urinadi, o'tmasa CEO'ga xabar boradi.
- Parolni CEO "Zaxira nusxa" sahifasida o'rnatadi; u bazada emas, `data/zaxira-parol` faylida (zaxiralarga va sinov saytiga tushmaydi). Parol o'rnatilmaguncha hech narsa yuborilmaydi.
- Yangi amal `backup.tashqi` (faqat CEO); `backup.list` javobiga `tashqi` holati qo'shildi. Sinov saytida ishlamaydi.
- Tashqi nusxa 3 kun ichida yuborilgan bo'lsa, "30 kundan beri yuklab olmagansiz" eslatmasi yuborilmaydi.
- `k/ceo.html` (v154): Zaxira sahifasida "Har kecha Telegramga" bo'limi.
- **Sinovlar:** `tekshiruv/zaxira.js` (29 tekshiruv: arxiv ochiladi, undan yangi sayt tiklanadi va eski PIN bilan kiriladi), `tekshiruv/funksiyalar.js`; ikkalasi chiqarish tekshiruviga qo'shildi (7-Zip bilan — endi zaxira ZIP sinovi o'tkazib yuborilmaydi).
- Baza tuzilishi o'zgarmadi (faqat `settings` ga `zaxira_tashqi` holat yozuvi). Orqaga qaytarish: shu commitni qaytarish kifoya.

## 29.11.2026 — 1-bosqich
- `AUDIT.md`, `MASTER_PLAN.md`, `PROGRESS.md`, `tekshiruv/funksiyalar.js` + `funksiyalar.json`. Sayt kodi o'zgarmagan.
