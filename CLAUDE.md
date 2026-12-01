# Yosh Xorazmiylar — Claude uchun

## Majburiy

Har qanday pedagogik vazifadan oldin [PEDAGOGICAL_STANDARD.md](PEDAGOGICAL_STANDARD.md) hujjatini o‘qish MAJBURIY. Pedagogik vazifa: dars, misol va qolip, test, konspekt, ko‘nikmalar xaritasi, xato turlari va diagnostika, bilim pasporti, virtual ustoz, tarjima.

Hujjatdagi qoidaga zid ish qilinmaydi. Ziddiyat ko‘rinsa, ish to‘xtatiladi va Sirojga aytiladi.

## Yana o‘qing

- [PROGRESS.md](PROGRESS.md) — ishlarning hozirgi holati.

Asosiy tartib: Siroj «qil» demaguncha hech narsa qurilmaydi va saytga qo‘yilmaydi.

## Texnik tartib (01.12.2026)

- Server kodi: tahrir faqat `src/server/` da, keyin `node asbob/yig.js` (`ARCHITECTURE.md` 3-bo‘lim).
- Darslar, rasmlar, ovozlar, kabinet sahifalari: tahrir faqat `kontent/` da, keyin `node asbob/arxiv.js eski` (o‘tish davrida eski arxivlarni yangilaydi; `ARCHITECTURE.md` 8-bo‘lim). Arxivni qo‘lda ochib-yig‘ish kerak emas.
- `main` ga yuklash faqat sinov saytiga chiqadi. `chiqarish` shoxiga hech qachon yozilmaydi.
