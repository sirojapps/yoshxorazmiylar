# MIGRATION — bazani o'zgartirish tartibi

Holat: 01.12.2026, amaldagi kod (`src/server/01-baza-sxema.js`, `28-migratsiyalar.js`) asosida.

## 1. Baza

SQLite, bitta fayl (`yx.db`), WAL rejimi, `foreign_keys=ON`. 62 jadval. Hamma o'zgarish sayt ishga tushganda, serverning o'zida bajariladi; alohida migratsiya dasturi yo'q.

## 2. Uch xil o'zgarish

| Tur | Qanday yoziladi | Xususiyati |
|---|---|---|
| Yangi jadval | `CREATE TABLE IF NOT EXISTS` (tegishli bo'lakning boshida) | har ishga tushishda xavfsiz takrorlanadi |
| Yangi ustun | `try { ALTER TABLE … ADD COLUMN … } catch {}` | ustun bor bo'lsa hech narsa qilmaydi; eski ma'lumot o'zgarmaydi |
| Yangi indeks | `CREATE INDEX IF NOT EXISTS` | faqat tezlik, ma'lumot o'zgarmaydi |
| Ma'lumotni o'zgartirish | `migrate('<sana>-<raqam>-<nom>', () => { … })` | bir marta bajariladi, `migrations` jadvaliga yoziladi |

`migrate()` qoidalari:

- Har migratsiyaning o'z nomi bor. `migrations` jadvalida bor bo'lsa, qayta bajarilmaydi.
- Bitta tranzaksiya ichida: xato chiqsa hammasi bekor bo'ladi va keyingi ishga tushishda qayta urinadi.
- Natijasi (nechta yozuv o'zgargani) `migrations.info` da saqlanadi.
- Ko'p yozuvni o'zgartiradigan migratsiyadan oldin sayt o'zi nusxa oladi (`oldin-*.db`).

Hozir daftarda 17 migratsiya (2026-11-17 dan 2026-11-30 gacha).

## 3. Ruxsat

- Yangi jadval, ustun va indeks — qo'shimcha, mavjud ma'lumotga tegmaydi. Ular sinov saytida o'zi ishlaydi; asosiy saytga Siroj «Run workflow» bosganda o'tadi.
- Mavjud ma'lumotni o'zgartiradigan yoki birlashtiradigan har migratsiya — faqat Sirojning aniq ruxsati bilan (saytda haqiqiy foydalanuvchilar bor).
- Hech narsa o'chirilmaydi; eski qiymat kerak bo'lsa alohida jadvalda saqlanadi (masalan `kirill_eski`).

**Hali qurilmagan:** har migratsiyani asosiy saytda alohida raqam bo'yicha ruxsat bilan yuritish (`MASTER_PLAN.md` 9-bo'lim, 3-qadam). Hozir asosiy saytga chiqarilgan kod ichidagi hamma migratsiya birinchi ishga tushishda bajariladi. Shuning uchun ma'lumotni o'zgartiradigan migratsiya ruxsatsiz `main` ga yuklanmaydi.

## 4. Navbatdagi chiqarishda haqiqiy bazaga nima qo'shiladi

Asosiy sayt hozir `07b84d8` da. `main` dagi kod chiqarilsa, birinchi ishga tushishda:

- 7 yangi bo'sh jadval: `dars_voqea`, `xato_bog`, `konspekt`, `konspekt_tarix`, `tarjima`, `tarjima_tarix`, `user_til`;
- `javoblar` jadvaliga 2 bo'sh ustun: `konikma`, `majburiy`;
- bir necha indeks (bog'lanish ustunlariga);
- **ma'lumotni o'zgartiradigan yangi migratsiya yo'q.** Mavjud yozuvlar (natija, ball, medal, javob, sertifikat) o'zgarmaydi.

Bu `tekshiruv/baza.js` va tarixiy ma'lumot sinovi bilan tekshirilgan (asosiy saytdagi kod yaratgan baza yangi kod bilan ochiladi, hamma eski ma'lumot joyida).

Chiqarilgach `install.sh` ni serverda bir marta qo'lda yuritish kerak (sinov sayti niqobi ro'yxati yangilangan; `DEPLOYMENT.md` 5-bo'lim).

## 5. Bog'lanishlar

- Bazaning o'zida e'lon qilingan bog'lanish (FOREIGN KEY) 4 ta: `classes→schools`, `students→classes`, `keys→tests`, `results→tests, students`.
- Qolgan 40 dan ortiq bog'lanish «mantiqiy»: kod saqlaydi, baza majburlamaydi. Ularning ro'yxati `BAZA_BOG` (`src/server/12-sozlama-zaxira.js`).
- `baza.tekshir` (CEO) har bog'lanish bo'yicha egasiz yozuvlar sonini beradi. `tekshiruv/baza.js`: maktab, sinf, o'quvchi, imtihon o'chirilganda va savatdan qaytarilganda egasiz yozuv qolmaydi; har bog'lanish ustunida indeks bor.
- **Haqiqiy bazadagi egasiz yozuvlar soni hali ko'rilmagan** (bu yerdan haqiqiy bazaga kirish yo'q). Chiqarilgach CEO hisobi bilan `baza.tekshir` chaqirilsa, sonlar ko'rinadi.
- Mantiqiy bog'lanishlarni bazaning o'zida e'lon qilish SQLite da jadvalni qayta qurishni talab qiladi. Bu haqiqiy baza tuzilishini o'zgartiradi — Siroj ruxsati bilan, alohida ish.

## 6. Sinov saytidagi baza

Asosiy bazaning niqoblangan nusxasi: ism, telefon, PIN, xabar va boshqa shaxsiy ma'lumot almashtiriladi. Qaysi jadval qanday niqoblanishi `install.sh` dagi ro'yxatda; **har yangi jadval shu ro'yxatga qo'shilishi shart** (`tekshiruv/niqob.js` qo'shilmagan jadvalni tutadi).

## 7. Yangi o'zgarish qo'shish tartibi

1. Jadval yoki ustunni tegishli bo'lakka yozing (`src/server/`), `node asbob/yig.js`.
2. Yangi jadval bo'lsa — `install.sh` niqob ro'yxatiga va `BAZA_BOG` ga (bog'lanishi bo'lsa) qo'shing.
3. `node tekshiruv/niqob.js`, `node tekshiruv/baza.js`, `node tekshiruv/funksiyalar.js`.
4. Shu hujjatning 4-bo'limini yangilang.
