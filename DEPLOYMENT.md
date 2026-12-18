# DEPLOYMENT — saytga chiqarish

> **18.12.2026 dan (Siroj qarori):** `main` ga yuklash FAQAT sinov saytini yangilaydi. Asosiy saytga — faqat qo'lda: GitHub → Actions → «Asosiy saytga chiqarish» → Run workflow (main), so'ng «asosiy» muhitida Siroj «Approve» bosadi. Kalitsiz yoki tasdiqsiz hech narsa chiqmaydi. (03.12–18.12 oralig'ida «tugmasiz» tartib bo'lgan.)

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
- GitHub serverga o'zi ulanmaydi — server o'zi olib ketadi; yagona sir (bo'lsa) — `chiqarish` ga yozish kaliti, faqat chiqarish ishida;
- «Arxivlarni yig'ish» ishi faqat Releases ga fayl qo'shadi, shoxlarga yozmaydi;
- yangilovchi asosiy sayt fayllarini faqat `chiqarish` dan oladi.

**`chiqarish` shoxini himoyalash (Siroj bajaradi, ~10 daqiqa).** 01.12 da tekshirildi: shox himoyalanmagan. Hozir omborga yozish huquqi bor har dastur unga to'g'ridan-to'g'ri yozsa, asosiy sayt yangilanadi. Quyidagi 4 qadamdan keyin unga faqat «Run workflow» tugmasi yoza oladi.

1. **Kalit yaratish (serverda, Termius):**
   ```
   ssh-keygen -t ed25519 -N '' -C chiqarish -f /root/chiqarish-kalit && cat /root/chiqarish-kalit.pub
   ```
   Ekranga chiqqan bir qator (`ssh-ed25519 ...`) — ochiq kalit.
2. **Ochiq kalitni GitHub ga:** ombor → Settings → Deploy keys → Add deploy key. Title: `chiqarish`. Key: 1-qadamdagi qator. **Allow write access** belgilanadi. Add key.
3. **Yopiq kalitni GitHub ga:** serverda `cat /root/chiqarish-kalit` — chiqqan hamma qatorni (`-----BEGIN` dan `-----END` gacha) nusxalang. Ombor → Settings → Environments → `asosiy` → Environment secrets → Add secret. Name: `CHIQARISH_KALITI`. Value: nusxalangan matn. Shu sahifada **Required reviewers** ga o'zingizni qo'shing (tugmadan keyin «Approve» so'raladi). Keyin serverda: `rm /root/chiqarish-kalit /root/chiqarish-kalit.pub`. Kalit hech kimga yuborilmaydi, chatga yozilmaydi.
4. **Qoida:** ombor → Settings → Rules → Rulesets → New branch ruleset. Name: `chiqarish`. Enforcement status: **Active**. Bypass list → Add bypass → **Deploy keys**. Target branches → Add target → Include by pattern → `chiqarish`. Belgilanadi: **Restrict updates**, **Restrict deletions**, **Block force pushes**. Create.

Tekshirish: Actions → «Asosiy saytga chiqarish» → Run workflow. «chiqarish branchiga yozish» qadami yashil bo'lsa — kalit ishlayapti. Qizil bo'lsa asosiy saytga hech narsa chiqmaydi (xavfsiz): 2 va 3-qadam qayta ko'riladi.
Eslatma: 4-qadam 2 va 3-qadamsiz bajarilsa, tugma ham `chiqarish` ga yoza olmaydi (sayt o'zgarmaydi, lekin chiqarib bo'lmaydi). Kalit qo'yilmagan bo'lsa, chiqarish ishi avvalgidek o'z huquqi bilan yozadi.

## 4. Yangilovchi nimani oladi

Asosiy sayt (`chiqarish` dan): `server.js`, `index.html` va arxivlar. Sinov sayti (`main` dan): `test-server.js`, `test-index.html` va arxivlar. Boshqa fayl olinmaydi.

Arxivlar ikki tartibda olinadi:
- **Yangi tartib** (shoxda `kontent.kalit` bor va serverda 01.12 dan keyingi `install.sh` yuritilgan): arxivlar GitHub «Releases» dan, `arxivlar-<kalit>.txt` ro'yxatidagi sha256 bilan tekshirib olinadi. Qaysi arxiv olinishini o'sha shoxdagi `kontent.kalit` hal qiladi: asosiy sayt uchun faqat `chiqarish` dagi. Ro'yxat hali tayyor bo'lmasa yoki yig'indi mos kelmasa, hech narsa o'rnatilmaydi, 5 daqiqadan keyin yana urinadi.
- **Eski tartib** (serverda 01.12 dan oldingi `install.sh`): arxivlar shoxning o'zidan olinardi. 02.12.2026 dan omborda arxiv yo'q — bu tartib endi ishlamaydi; server yangi `install.sh` bilan (asosiy sayt 02.12 da yangilandi).

Asosiy sayt faqat o'zining `server.js` fayli o'zgarganda qayta ishga tushadi (10 soniyacha).

## 5. `install.sh` o'zgarganda

Yangilovchi o'zining nusxasini (`/usr/local/lib/yx/install.sh`) ishlatadi va `install.sh` ni o'zi yangilamaydi. `install.sh` o'zgargan bo'lsa (01.12: niqob ro'yxatiga yangi jadvallar; arxivlarni Releases dan olish), asosiy saytga chiqarilgach Siroj serverda bir marta yuritadi. Yuritilmaguncha sayt eski tartibda ishlayveradi (arxivlar shoxdan):

```
curl -fsSL https://raw.githubusercontent.com/sirojapps/yoshxorazmiylar/chiqarish/install.sh | sudo bash
```

## 6. Chiqarishdan oldin

- CI yashil.
- `MIGRATION.md` dagi «navbatdagi chiqarishda bazaga nima qo'shiladi» ro'yxati o'qilgan.
- Kunlik zaxira bor (`BACKUP_RESTORE.md`).

## 7. Orqaga qaytarish

`chiqarish` faqat oldinga yuradi. Xato o'zgarish teskari o'zgarish bilan (yangi commit) bekor qilinadi va yana «Run workflow» bosiladi. Baza buzilgan bo'lsa — `BACKUP_RESTORE.md`.
