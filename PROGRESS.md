# PROGRESS — qayerda to'xtaldik

Holatlar: **Bajarilmagan** · **Jarayonda** · **Bajarilgan** · **Testdan o'tgan** · **Kutilmoqda** (tashqi ma'lumot yoki tasdiq).
Reja: `MASTER_PLAN.md`. Topilmalar: `AUDIT.md`. Har ish bo'lagi oxirida shu fayl yangilanadi.

## Hozirgi holat (29.11.2026)

- **1-bosqich tugadi.** Sayt kodi o'zgarmagan.
- **Keyingi qadam:** Siroj qaysi bosqichdan boshlashni aytishi **kutilmoqda**. "Qil" bo'lmaguncha 2-bosqich boshlanmaydi.
- Bu hujjatlar `professional/1-bosqich-audit` branchida; birinchi "qil" bilan `main` ga qo'shiladi. Nusxasi: loyiha fayllarida `professional/`.

## 1-bosqich — Audit

| Vazifa | Holat | Dalil |
|---|---|---|
| Kodni o'rganish (`server.js`, `index.html`, `install.sh`, CI, arxivlar, sinovlar) | Bajarilgan | `AUDIT.md` 1-bo'lim |
| Ishlayotgan funksiyalar ro'yxati | Testdan o'tgan | `tekshiruv/funksiyalar.json`; `node tekshiruv/funksiyalar.js` → hech narsa yo'qolmagan |
| Yo'qolishni avtomatik tekshirish | Testdan o'tgan | bitta amal nomini buzib ko'rildi — sinov tutdi |
| Rollar sinovi (mavjud) | Testdan o'tgan | `tekshiruv/huquq.js`: 148 amal, 7 300 chaqiriq, 0 xato (29.11) |
| Yuklama o'lchovi (30 000 o'quvchi) | Bajarilgan | `AUDIT.md` 4-bo'lim; sinov mashinasida, haqiqiy serverda emas |
| Critical/High/Medium/Low audit | Bajarilgan | `AUDIT.md` 5-bo'lim: 1 Critical, 8 High, 12 Medium, 5 Low |
| Oldingi auditlarni qayta tekshirish | Bajarilgan | `AUDIT.md` 6-bo'lim |
| Reja | Bajarilgan | `MASTER_PLAN.md` |
| Zaxira (bosqich oldidan) | Kutilmoqda | kod o'zgarmagani uchun kerak bo'lmadi; 2-bosqich boshida Siroj serverda nusxa borligini tasdiqlaydi |
| 61 darsning matematik auditi | Bajarilmagan | 6-bosqichga qoldirildi (`AUDIT.md` 7-bo'lim) |

## 2-bosqich — Critical va High xavfsizlik

| # | Vazifa | Holat |
|---|---|---|
| 2.1 | Tashqi shifrlangan zaxira | Kutilmoqda — Siroj "qil" + qayerga saqlash qarori |
| 2.2 | Yangilanish: commit solishtirish, qayta urinish, xabar | Bajarilmagan |
| 2.3 | PIN urinish hisobi bazada | Bajarilmagan |
| 2.4 | CEO 2FA | Bajarilmagan |
| 2.5 | Origin tekshiruvi, so'rov chegarasi | Bajarilmagan |
| 2.6 | Sinov bazasi niqobini to'ldirish | Bajarilmagan |
| 2.7 | CI: funksiyalar, yuklama, XSS sinovi | Bajarilmagan |
| 2.8 | Oddiy kuzatuv (Telegram ogohlantirish) | Bajarilmagan |

## 3–10-bosqichlar
Bajarilmagan. Bandlar `MASTER_PLAN.md` da; bosqich boshlanganda shu yerga jadval qo'shiladi.

## Siroj qarori kutilayotgan savollar

1. Qaysi bosqichdan boshlaymiz (tavsiya: 2-bosqich, avval 2.1 va 2.2).
2. Tashqi zaxira qayerga saqlansin (2.1 boshlanganda so'raladi).
3. GitHub ombori yopiq qilinsinmi — darslar va misollar hozir hamma uchun ochiq (Y7).
4. Katta fayllar (rasm, ovoz, dars) gitdan tashqariga chiqarilsinmi (Y6).

## Ish jurnali

- **29.11.2026** — 1-bosqich. Kod `1642a9d` o'rganildi; `huquq.js` va `yuk.js` ishga tushirildi; `AUDIT.md`, `MASTER_PLAN.md`, `PROGRESS.md`, `tekshiruv/funksiyalar.*` yozildi. Sayt kodi va baza o'zgarmadi.
