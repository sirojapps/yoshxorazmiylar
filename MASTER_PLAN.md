# MASTER PLAN — Yosh Xorazmiylar platformasini professional darajaga olib chiqish

**Boshlangan:** 29.11.2026. **Asos:** Sirojning 24 bo'limli buyrug'i (29.11) va `AUDIT.md`.
**Keyingi sessiya uchun:** avval `PROGRESS.md` ni o'qing — qayerda to'xtalgani o'sha yerda. Bajarilgan ish takrorlanmaydi.

## O'zgarmas qoidalar

1. **Siroj "qil" demaguncha** hech bir bosqich boshlanmaydi va saytga hech narsa chiqmaydi. Har bosqich alohida "qil".
2. Platforma **boshidan yozilmaydi**. Har o'zgarish kichik bo'lak: sinov → sinov sayti → Siroj ko'radi → asosiy sayt.
3. Saytda haqiqiy foydalanuvchilar bor: **bazani o'zgartiradigan** har ish — faqat `migrate()` ichida, oldidan zaxira, Sirojning aniq ruxsati bilan.
4. Narx, to'lov tartibi, rollar vakolati, baholash qoidasi — Siroj tasdig'isiz o'zgarmaydi.
5. Har bo'lakdan keyin: `node --check`, `tekshiruv/huquq.js` (7 300), `tekshiruv/funksiyalar.js` (hech narsa yo'qolmagan), tegishli yangi sinov.
6. Ortiqcha murakkablik yo'q: mikroservis, Kubernetes, yangi kutubxona — faqat o'lchov zarurligini ko'rsatsa.
7. Bajarilmagan sinov uchun natija yozilmaydi. "Tayyor" — faqat haqiqiy saytda tekshirilgach.
8. Dars fayllari (`darslar-*.tar.gz`) va `k/` sahifalari ustida boshqa threadlar ishlaydi — to'qnashmaslik uchun har bo'lak oldidan `main` yangidan olinadi.
9. Limit: subagent ishlatilmaydi; har bosqich bo'laklarga bo'linadi, har bo'lak boshida hajmi aytiladi.

## Hajm o'lchovi

"Sessiya" = bitta ish bo'lagi (taxminan 1–3 soat ish, limitning sezilarli qismi). Sonlar **taxmin**, o'lchov emas.

| Bosqich | Nima | Hajm | Limitga ta'sir | Saytga ta'sir |
|---|---|---|---|---|
| 1 | Audit, funksiyalar ro'yxati, reja | 1 sessiya | kichik | yo'q — **bajarildi** |
| 2 | Critical va High xavfsizlik | 3–4 sessiya | o'rta | 2–3 marta qisqa qayta ishga tushish |
| 3 | Baza, PIN, kirish, zaxira | 4–5 sessiya | o'rta | baza o'zgaradi (migratsiya), bir marta `install.sh` qo'lda |
| 4 | Modulli tuzilma, ikki platforma | 6–8 sessiya | katta | ko'rinish o'zgarmaydi; har bo'lak alohida chiqadi |
| 5 | Natijalarni serverda hisoblash | 4–5 sessiya | o'rta | bola kabineti va darslar o'zgaradi |
| 6 | Dars dvigateli va kontent markazi | 15–25 sessiya | **juda katta** | 61 dars bittalab ko'chiriladi |
| 7 | Diagnostika, bilim pasporti, individual yo'l | 8–12 sessiya | katta | yangi sahifalar |
| 8 | Imtihon, obuna, to'lov | 6–8 sessiya | katta | to'lov uchun Click/Payme shartnomasi kerak |
| 9 | Hamma kabinet, yagona dizayn | 10–15 sessiya | **juda katta** | hamma sahifa |
| 10 | Kuzatuv, katta yuklama, yakuniy audit | 4–6 sessiya | o'rta | yo'q |

Jami taxminan 60–90 sessiya — bir necha oylik ish.

---

## 1-bosqich — Audit (BAJARILDI)
`AUDIT.md`, `tekshiruv/funksiyalar.json` + `funksiyalar.js`, shu reja, `PROGRESS.md`.

## 2-bosqich — Critical va High xavfsizlik
Maqsad: ma'lumot yo'qolmasin, begona kira olmasin, yangilanish jim qolib ketmasin.
- 2.1 **Tashqi zaxira (C1, Y8):** har kecha shifrlangan nusxa (baza + PIN kaliti + sozlamalar) serverdan tashqariga. Qayerga — Siroj tanlaydi (Telegram'dagi yopiq kanal / Google Drive / ikkinchi server). Sessiya belgilari nusxaga kirmaydi.
- 2.2 **Yangilanish (Y5):** avval commit raqami solishtiriladi (har 5 daqiqada 120 MB yuklash to'xtaydi); xatoda 3 marta qayta urinish; muvaffaqiyatsiz bo'lsa CEO'ga Telegram xabari.
- 2.3 **PIN urinish hisobi bazada (Y3 ning birinchi qismi):** qayta ishga tushganda blok saqlanadi.
- 2.4 **CEO 2FA (Y4):** Telegram orqali kod; zaxira yuklash/tiklashda parol qayta so'raladi.
- 2.5 **Origin tekshiruvi (O2), nginx so'rov chegarasi (O4).**
- 2.6 **Sinov bazasi niqobi (O1):** `kirill_eski`, `threads.topic`, `tk_izoh`, `utests`, `uholat`, `media`, imzo/muhr; ro'yxatda yo'q jadval bo'lsa sinov sayti ishga tushmaydi.
- 2.7 **CI (O3, O8, O12):** `funksiyalar.js`, `yuk.js`, XSS bosib chiqish sinovi, 7-Zip.
- 2.8 **Oddiy kuzatuv (O9 ning bir qismi):** sayt to'xtasa / disk 85% / zaxira olinmasa — CEO'ga Telegram.
- Siroj qarori kerak: zaxira qayerga; omborni yopiq qilish (Y7).
- `install.sh` o'zgaradi → Siroj bir marta qo'lda buyruq kiritadi.

## 3-bosqich — Baza, PIN, kirish, zaxira, yaxlitlik
- 3.1 Kirish telefon bo'yicha, PIN faqat o'sha raqam ichida noyob (Y3); `newPin` cheksiz aylanmaydi; eski PIN'lar o'z kuchida.
- 3.2 Sessiya belgisi bazada xesh; "hamma qurilmadan chiqish"; shubhali kirish tarixga.
- 3.3 Migratsiya tizimi: `try { ALTER }` lar tartibli, raqamlangan migratsiyalarga; har biri oldidan zaxira; sinovi (eski baza nusxasi → yangi kod).
- 3.4 Indeks va so'rovlar tahlili (`EXPLAIN`), bog'lanishlar (FK), noyoblik cheklovlari.
- 3.5 Zaxira: haftalik/oylik saqlash, yangilanishdan oldingi nusxa, **har hafta avtomatik tiklab ko'rish**; RPO/RTO o'lchanadi. `BACKUP_RESTORE.md`.
- 3.6 Baza qatlami (`db.one/all/run/tx`) bitta modulga — keyin PostgreSQL'ga o'tish imkoni. O'tish qarori faqat 10-bosqich o'lchovi bilan.

## 4-bosqich — Modulli tuzilma va ikki platforma
- 4.1 `server.js` → `src/` modullari (auth, users, schools, exams, bank, lessons, progress, subscriptions, messages, bot, backup, …). Har safar **bitta** modul ko'chiriladi; manzillar va javoblar o'zgarmaydi; `funksiyalar.js` + `huquq.js` har qadamda.
- 4.2 `test-server.js` / `test-index.html` nusxalari yo'qoladi: bitta kod + muhit sozlamasi (`YX_TEST`).
- 4.3 Ikki platforma chegarasi: **Imtihon** (maktab, sinf, sinov, natija, sertifikat) va **Ta'lim** (ro'yxatdan o'tish, dars, mashq, obuna). Avval kod ichida aniq chegara va ichki interfeys; alohida baza fayli — keyingi qadam, o'lchov va Siroj qarori bilan.
- 4.4 Hisob bog'lash qoidasi: administrator kiritgan yozuv ≠ ro'yxatdan o'tgan foydalanuvchi ("Shu sizmi?" mavjud — sinov bilan mustahkamlanadi).
- 4.5 Fayllar (rasm, ovoz, avatar) bazadan diskka (O5); kontent gitdan tashqariga (Y6).
- 4.6 CEO bosh ma'lumoti sahifalab (Y2).
- 4.7 `ARCHITECTURE.md`, API hujjati.

## 5-bosqich — O'quv natijalarini serverda hisoblash (Y1)
- 5.1 `attempts` jadvali: o'quvchi, dars, ko'nikma, savol, savol versiyasi, urinish, javob, to'g'riligi, vaqt, maslahat, qurilma sessiyasi; takror so'rov ikki marta hisoblanmaydi.
- 5.2 Ball, medal, ketma-ket kunlar, dars tugallangani — serverda. Eski `yol_prog`/`kj_prog` ma'lumoti saqlanadi ("ball kamaymaydi" qoidasi).
- 5.3 Internet uzilishi: javoblar qurilmada navbatda turadi, ulanib yuboriladi.
- Bog'liq: 6-bosqich (savolning doimiy raqami kerak).

## 6-bosqich — Dars dvigateli va kontent markazi
- 6.1 Dars = ma'lumot (JSON) + umumiy dvigatel (boshlangan: `umumiy.js`, doska usuli). Format va tekshiruvchi sxema.
- 6.2 61 dars bittalab ko'chiriladi; har biri eski bilan suratda solishtiriladi; matematik tekshiruv (javob, predmetlar soni) avtomatik + shubhalisi mutaxassisga.
- 6.3 Kontent markazi: qoralama → tekshiruvda → tasdiqlangan → nashr → arxiv; versiyalar; nashrdan oldin avtomatik tekshiruv.
- Eng katta bosqich. Dars uslubi bo'yicha Siroj qarorlari boshqa threadda — o'sha qarorlar asos.

## 7-bosqich — Diagnostika, bilim pasporti, individual yo'l
Ko'nikmalar xaritasi (17 yo'nalish), mavzu → ko'nikma bog'lanishi, oldingi mavzu sharti, moslashuvchi qiyinlik, oraliqli takrorlash. Yetarli ma'lumot bo'lmasa foiz ko'rsatilmaydi. 5-bosqichsiz boshlanmaydi.

## 8-bosqich — Imtihon, obuna, to'lov
- Imtihon: qayta hisoblash tarixi (O10), apellyatsiya, savol statistikasi (qiyinlik, variant ulushi, farqlash).
- To'lov: buyurtma → tranzaksiya → obuna; provayder adapteri; sinov provayderi. Haqiqiy Click/Payme — Siroj shartnoma va kalit bergach.

## 9-bosqich — Kabinetlar va yagona dizayn
Umumiy komponentlar (tugma, kartochka, jadval, bo'sh/xato/yuklanish holati), keyin kabinetlar bittalab — Siroj ko'rsatgan tartibda. CEO paneli: hudud → tuman → maktab kesimi, muammoli joylar.

## 10-bosqich — Kuzatuv, yuklama, yakuniy audit
Tuzilgan jurnal, holat manzili, ko'rsatkichlar; 10 000 → 1 000 000 o'quvchi va 100 → 10 000 bir vaqtda foydalanuvchi (load / stress / spike / soak) alohida mashinada; SQLite yetadimi — shu yerda hal bo'ladi; yakuniy `SECURITY.md`, `TEST_REPORT.md`, `DEPLOYMENT.md`.

---

## Tavsiya etilgan tartib
Buyruqdagi tartib to'g'ri. Bitta aniqlik: **2-bosqichning 2.1 (tashqi zaxira) va 2.2 (yangilanish) bandlari birinchi** — ular hech narsani buzmaydi, lekin eng katta xavfni yopadi.

## Hujjatlar
Hozir bor: `AUDIT.md`, `MASTER_PLAN.md`, `PROGRESS.md`. Tegishli bosqichda yoziladi: `CHANGELOG.md` (2), `SECURITY.md` (2), `BACKUP_RESTORE.md` (3), `MIGRATION.md` (3), `ARCHITECTURE.md` (4), `TEST_REPORT.md` (har bosqich), `DEPLOYMENT.md` (10).
