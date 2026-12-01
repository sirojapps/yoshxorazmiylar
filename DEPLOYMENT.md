# DEPLOYMENT — saytga chiqarish

Holat: 01.12.2026, amaldagi `.github/workflows/chiqarish.yml` va `install.sh` asosida.

## 1. Ikki sayt, ikki shox

| | Sinov sayti | Asosiy sayt |
|---|---|---|
| Kod qayerdan | `main` | `chiqarish` |
| Kim chiqaradi | `main` ga yuklash (o'zi) | faqat Siroj: GitHub → Actions → «Asosiy saytga chiqarish» → Run workflow |
| Papka, port | `/opt/yx-test`, 3001 | `/opt/yx`, 3000 |
| Baza | niqoblangan nusxa | haqiqiy |
| Bot, tashqi zaxira | o'chiq (`NO_BOT=1`, `YX_TEST=1`) | yoqilgan |

## 2. Yo'l

1. O'zgarish `src/server/` yoki sahifalarda qilinadi, `node asbob/yig.js` yig'adi.
2. `main` ga yuklanadi. GitHub «Kod tekshiruvi» ishini yuritadi (hamma `tekshiruv/` sinovlari).
3. Serverdagi yangilovchi (`/usr/local/bin/yx-update`, har 5 daqiqada) `main` dagi yangi nusxani sinov saytiga o'rnatadi.
4. Sinov saytida ko'rib chiqiladi.
5. Siroj «Run workflow» ni bosadi. Tekshiruv qayta o'tadi; o'tsa, shu commit `chiqarish` ga yoziladi (faqat oldinga).
6. Yangilovchi `chiqarish` dagi nusxani asosiy saytga o'rnatadi. 7 daqiqadan keyin haqiqiy sayt tekshiriladi.

## 3. Asosiy saytga avtomatik chiqish yo'qligi

`tekshiruv/chiqarish.js` har yuklashda quyidagilarni tekshiradi:

- `chiqarish` ga yozadigan ish bitta va u faqat qo'lda (`workflow_dispatch`), faqat `main` dan boshlanadi;
- buyruq ichida ikkinchi qulf bor; yozish majburlashsiz, faqat oldinga;
- jadval bo'yicha ishlaydigan ish omborga yozmaydi; tekshiruv ishi sir ishlatmaydi;
- GitHub serverga o'zi ulanmaydi (kalit yo'q) — server o'zi olib ketadi;
- yangilovchi asosiy sayt fayllarini faqat `chiqarish` dan oladi.

**Sinov tekshira olmaydigan ikki narsa (GitHub sozlamasi, Siroj tekshiradi):**

1. `chiqarish` shoxi GitHub'da himoyalanmagan (01.12 da tekshirildi). Omborga yozish huquqi bor har kim (yoki har dastur) unga to'g'ridan-to'g'ri yozsa, asosiy sayt yangilanadi. Tavsiya: Settings → Branches → `chiqarish` uchun qoida: to'g'ridan-to'g'ri yozishni cheklash, faqat GitHub Actions ga ruxsat.
2. «asosiy» muhitida «Required reviewers» yoqilganini bu yerdan ko'rib bo'lmaydi. Yoqilgan bo'lsa, tugmadan keyin ham «Approve» so'raladi.

## 4. Yangilovchi nimani oladi

Asosiy sayt: `server.js`, `index.html`, `darslar.tar.gz` (+ bo'laklar), `rasmlar.tar.gz`.
Sinov sayti: `test-server.js`, `test-index.html`, `darslar.tar.gz`, `rasmlar.tar.gz`.
Boshqa fayl olinmaydi. Dars bo'lagining yig'indisi `qismlar.txt` ga mos kelmasa, darslar yangilanmaydi.

Asosiy sayt faqat o'zining `server.js` fayli o'zgarganda qayta ishga tushadi (10 soniyacha).

## 5. `install.sh` o'zgarganda

Yangilovchi o'zining nusxasini (`/usr/local/lib/yx/install.sh`) ishlatadi va `install.sh` ni o'zi yangilamaydi. `install.sh` o'zgargan bo'lsa (01.12: niqob ro'yxatiga yangi jadvallar qo'shildi), asosiy saytga chiqarilgach Siroj serverda bir marta yuritadi:

```
curl -fsSL https://raw.githubusercontent.com/sirojapps/yoshxorazmiylar/chiqarish/install.sh | sudo bash
```

## 6. Chiqarishdan oldin

- CI yashil.
- `MIGRATION.md` dagi «navbatdagi chiqarishda bazaga nima qo'shiladi» ro'yxati o'qilgan.
- Kunlik zaxira bor (`BACKUP_RESTORE.md`).

## 7. Orqaga qaytarish

`chiqarish` faqat oldinga yuradi. Xato o'zgarish teskari o'zgarish bilan (yangi commit) bekor qilinadi va yana «Run workflow» bosiladi. Baza buzilgan bo'lsa — `BACKUP_RESTORE.md`.
