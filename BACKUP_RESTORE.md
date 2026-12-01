# BACKUP_RESTORE — zaxira va tiklash

Holat: 01.12.2026, amaldagi kod (`src/server/12-sozlama-zaxira.js`, `00-bosh.js`, `install.sh`) asosida.

## 1. Qanday nusxalar bor

| Nusxa | Qachon | Qayerda | Qancha saqlanadi |
|---|---|---|---|
| Kunlik | har kecha 02:30 (Toshkent), `sqlite3 .backup` | `/opt/yx/backups/yx-<sana>.db` | 30 kun |
| O'zgarishdan oldingi | bazani o'zgartiradigan migratsiya va tiklashdan oldin, sayt o'zi oladi | `/opt/yx/backups/oldin-*.db` | 60 kun |
| Tashqi | har kecha 02:00–06:00 (Toshkent) | CEO Telegramiga, parolli (AES-256) arxiv: baza + PIN kaliti | Telegramda |
| Qo'lda | CEO «Parol bilan yuklab olish» | CEO kompyuteri | — |

Tashqi nusxa yuborilishidan oldin ochib tekshiriladi (`integrity_check`); buzuq nusxa yuborilmaydi. Sinov saytida tashqi zaxira ishlamaydi.

PIN kaliti (`pin.key`) bazadan alohida fayl. Usiz PIN kodlarni o'qib bo'lmaydi, shuning uchun u tashqi nusxa ichida ham bor.

## 2. Nazorat

- Haftalik tiklash sinovi: oxirgi kunlik nusxa alohida jarayonda ochiladi, butunligi va asosiy jadvallar soni tekshiriladi. Natija «Zaxira nusxa» sahifasida.
- Kuzatuv (har 30 daqiqada): kunlik nusxa 26 soatdan eski bo'lsa yoki disk 85 % dan ko'p to'lsa — CEO Telegramiga xabar.
- `baza.tekshir` (faqat CEO, faqat o'qiydi): baza butunligi, bog'lanishlar, egasiz yozuvlar soni, migratsiyalar ro'yxati.

## 3. Tiklash (sayt ichidan)

CEO kabineti → profil menyusi → «Zaxira nusxa» → kerakli kun → «Tiklash».

Talab qilinadi:

1. «TIKLASH» so'zini yozish;
2. **CEO parolini qayta kiritish** (parol qo'yilmagan bo'lsa — 6 xonali PIN). 5 marta xato kiritilsa, 15 daqiqa bloklanadi; har rad etilgan urinish tarixga yoziladi (`zaxira.tiklash.rad`). Namuna (demo) rejimida tiklab bo'lmaydi.

Nima bo'ladi:

1. Tanlangan nusxa tekshiriladi (butunligi).
2. Hozirgi baza «tiklashdan oldingi nusxa» qilib saqlanadi (nomi takrorlanmaydi).
3. Nusxa `restore.db` qilib qo'yiladi, sayt qayta ishga tushadi (10 soniyacha) va uni bazaning o'rniga oladi.
4. Hamma qaytadan kiradi. Tiklangani tarixga yoziladi (`zaxira.tiklandi`).
5. Tiklangan baza eski bo'lsa, yetishmagan jadval va ustunlar ishga tushishda o'zi qo'shiladi (`MIGRATION.md`).

Qaytish: «tiklashdan oldingi nusxa» ham shu ro'yxatda turadi; undan xuddi shu yo'l bilan tiklanadi.

## 4. Server butunlay yo'qolsa

1. Yangi serverda `install.sh` yuritiladi (`DEPLOYMENT.md`).
2. Telegramdagi oxirgi tashqi arxiv parol bilan ochiladi: ichida `yx.db` va `pin.key`.
3. Ikkala fayl `/opt/yx/data/` ga qo'yiladi (egasi `yx`, ruxsat 600), `systemctl restart yx`.

Bu yo'l haqiqiy serverda hali boshidan oxirigacha sinab ko'rilmagan; arxivning ochilishi va undan sayt tiklanishi avtomatik sinovda tekshiriladi (`tekshiruv/zaxira.js`).

## 5. Avtomatik sinovlar

| Sinov | Nimani tekshiradi |
|---|---|
| `tekshiruv/zaxira.js` | tashqi arxiv ochiladi, parolsiz ochilmaydi, undan sayt tiklanadi |
| `tekshiruv/tiklash.js` | parolsiz yoki noto'g'ri parol bilan tiklanmaydi; 5 xatodan keyin blok; tiklashdan oldin nusxa olinadi; ma'lumot (natija, ball, sertifikat) qaytadi; boshqa rollar tiklay olmaydi |
| `tekshiruv/sahifa.js` | CEO sahifasidagi tiklash oynasida parol maydoni bor; noto'g'ri parol bilan baza joyida qoladi |
| `tekshiruv/baza.js` | baza butun, o'chirish va savatdan qaytarishda egasiz yozuv qolmaydi |

## 6. Ma'lum cheklovlar

- Kunlik nusxa serverning o'zida turadi; server yo'qolsa faqat tashqi (Telegram) va qo'lda olingan nusxa qoladi.
- Tashqi arxiv paroli unutilsa, uni ochib bo'lmaydi.
- Nusxalar orasidagi (eng ko'pi bir kunlik) o'zgarishlar tiklanmaydi.
