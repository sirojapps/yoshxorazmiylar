# Yosh Xorazmiylar — Claude uchun

## Majburiy

Har qanday pedagogik vazifadan oldin [PEDAGOGICAL_STANDARD.md](PEDAGOGICAL_STANDARD.md) hujjatini o‘qish MAJBURIY. Pedagogik vazifa: dars, misol va qolip, test, konspekt, ko‘nikmalar xaritasi, xato turlari va diagnostika, bilim pasporti, virtual ustoz, tarjima.

Hujjatdagi qoidaga zid ish qilinmaydi. Ziddiyat ko‘rinsa, ish to‘xtatiladi va Sirojga aytiladi.

## Yana o‘qing

- [PROGRESS.md](PROGRESS.md) — ishlarning hozirgi holati.

Asosiy tartib: Siroj «qil» demaguncha hech narsa qurilmaydi va saytga qo‘yilmaydi.

## Texnik tartib (01.12.2026)

- Server kodi: tahrir faqat `src/server/` da, keyin `node asbob/yig.js` (`ARCHITECTURE.md` 3-bo‘lim).
- Qolip (`kontent/a/k/tk/*-qoliplar.html`) matni o‘zgarsa yoki yangi qolip qo‘shilsa: `node asbob/qolip-reyestr.js`, keyin `node asbob/yig.js` (qolipning o‘zgarmas ID si va versiyasi; CI moslikni tekshiradi). Xato javobni tartib raqamiga bog‘lamang — faqat `qolip_id + xato kaliti + versiya`.
- Darslar, rasmlar, ovozlar, kabinet sahifalari: tahrir faqat `kontent/` da, keyin `node asbob/arxiv.js kalit` (`kontent.kalit` ni yangilaydi; `ARCHITECTURE.md` 8-bo‘lim). Omborda arxiv (`*.tar.gz`) turmaydi — ularni GitHub o‘zi yig‘ib Releases ga qo‘yadi.
- `main` ga yuklash faqat sinov saytiga chiqadi (18.12.2026 dan). Asosiy saytga — faqat Siroj: Actions → «Asosiy saytga chiqarish» → Run workflow, keyin «asosiy» muhitida Approve. `chiqarish` shoxiga hech qachon yozilmaydi; Run workflow ni Claude bosmaydi.
