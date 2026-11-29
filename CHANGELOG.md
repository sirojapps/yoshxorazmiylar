# CHANGELOG — o'zgarishlar tarixi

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
