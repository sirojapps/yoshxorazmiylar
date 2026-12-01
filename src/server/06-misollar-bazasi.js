'use strict';
// MODUL: 06-misollar-bazasi. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const crypto = require('node:crypto');
const { db } = require('./00-bosh');
const { all, now, one, run } = require('./01-baza-sxema');
const { HttpErr, bad, isTeam, need, perms, str } = require('./02-yordamchi');
const { A, canKey, inList } = require('./05-maktab-sinf-oquvchi');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const getSet = (...a) => require('./09-ota-ona-sozlama').getSet(...a);
// ================================================================ MISOLLAR BAZASI (rasmli misollar, mavzular daraxti, test tuzish)
// Rasmlar va PDF fayllar bazaning o'zida saqlanadi — kunlik zaxira nusxaga ular ham kiradi.
db.exec(`CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY, type TEXT NOT NULL, data BLOB NOT NULL, size INTEGER, by INTEGER, at TEXT);
CREATE TABLE IF NOT EXISTS probs(id INTEGER PRIMARY KEY, grade INTEGER NOT NULL, topic TEXT NOT NULL, kind TEXT DEFAULT 'masala', level INTEGER DEFAULT 2,
  q TEXT NOT NULL, img TEXT DEFAULT '', o TEXT NOT NULL, a TEXT NOT NULL, fix INTEGER DEFAULT 0, sol TEXT DEFAULT '', src TEXT DEFAULT '',
  sig TEXT, active INTEGER DEFAULT 1, by INTEGER, at TEXT);
CREATE INDEX IF NOT EXISTS probs_gt ON probs(grade,topic,active);
CREATE UNIQUE INDEX IF NOT EXISTS probs_sig ON probs(sig);`);
try { db.exec("ALTER TABLE tbank ADD COLUMN kind TEXT DEFAULT 'matn'"); } catch (e) { }
// o'xshash misollar (raqamlari yoki variantlari boshqacha, lekin matni bir xil) uchun ikkinchi imzo
try { db.exec("ALTER TABLE probs ADD COLUMN nsig TEXT DEFAULT ''"); } catch (e) { }
try { db.exec("CREATE INDEX IF NOT EXISTS probs_nsig ON probs(nsig)"); } catch (e) { }
// egizak misollar: bir "oila" (fam) ichida 4 tagacha variant (vn 1..4) — matni bir xil, faqat sonlari/joylari boshqa.
// Test tuzganda 1-variantga vn=1 olinadi, 2/3/4-variantlarga shu oilaning vn=2/3/4 misoli tushadi.
try { db.exec("ALTER TABLE probs ADD COLUMN fam TEXT DEFAULT ''"); } catch (e) { }
try { db.exec("ALTER TABLE probs ADD COLUMN vn INTEGER DEFAULT 0"); } catch (e) { }
try { db.exec("CREATE INDEX IF NOT EXISTS probs_fam ON probs(fam,vn)"); } catch (e) { }
const famOf = x => { const f = String(x?.fam || '').trim().slice(0, 40); const v = parseInt(x?.vn, 10); return f && v >= 1 && v <= 4 ? [f, v] : ['', 0]; };

// Mavzular daraxti: darslik mavzulari + darslikdan tashqari, lekin shu yoshdagi bolalarga kerakli mavzular.
// Kodlar o'zgarmaydi (yangi mavzu guruh oxiriga yangi kod bilan qo'shiladi), shuning uchun misollar o'z joyida qoladi.
const PB_TOPICS = {
  2: [
    ['Sonlar (100 va 1000 ichida)', [['2A1', 'Sonlarni o‘qish va yozish: o‘nlik va birlik'], ['2A2', 'Sonlarni taqqoslash (>, <, =)'], ['2A3', 'Sonlar ketma-ketligi: oldingi va keyingi son'], ['2A4', 'Juft va toq sonlar'], ['2A5', 'Sonning tarkibi, xona birliklari'], ['2A6', 'Sonlarni o‘nlikkacha yaxlitlash'], ['2A7', 'Eng katta va eng kichik son, raqamlardan son tuzish'], ['2A8', 'Yuzlik va uch xonali sonlar: o‘qish, yozish, xona qo‘shiluvchilari'], ['2A9', 'Uch xonali sonlarni taqqoslash']]],
    ['Qo‘shish va ayirish', [['2B1', 'O‘nlikdan o‘tmay qo‘shish va ayirish'], ['2B2', 'O‘nlikdan o‘tib qo‘shish'], ['2B3', 'O‘nlikdan o‘tib ayirish'], ['2B4', 'Qo‘shish va ayirish komponentlari'], ['2B5', 'Noma’lum qo‘shiluvchi, kamayuvchi, ayriluvchini topish'], ['2B6', 'Qulay usulda og‘zaki hisoblash'], ['2B7', 'Qavsli ifodalar va amallar tartibi'], ['2B8', 'Qo‘shish va ayirishning bog‘liqligi, natijani tekshirish'], ['2B9', 'Ifodalar qiymatini taqqoslash'], ['2B10', 'Ustun ko‘rinishida qo‘shish va ayirish'], ['2B11', 'Qo‘shishning xossalari'], ['2B12', 'Yig‘indidan sonni va sondan yig‘indini ayirish'], ['2B13', 'Uch xonali sonlarni qo‘shish va ayirish']]],
    ['Ko‘paytirish va bo‘lish', [['2C1', 'Ko‘paytirish ma’nosi (teng qo‘shiluvchilar)'], ['2C2', 'Bo‘lish ma’nosi (teng bo‘laklarga ajratish)'], ['2C3', '2 va 3 ga ko‘paytirish va bo‘lish'], ['2C4', '4 va 5 ga ko‘paytirish va bo‘lish'], ['2C5', '0 va 1 bilan amallar'], ['2C6', 'Ko‘paytirishning o‘rin almashtirish xossasi'], ['2C7', 'Ko‘paytirish va bo‘lishning bog‘liqligi'], ['2C8', 'Teng guruhlarga ajratish va ortib qolgan narsalar'], ['2C9', '6, 7, 8, 9 ga ko‘paytirish va bo‘lish; ko‘paytirish jadvali'], ['2C10', 'Bo‘luvchilar va karralilar'], ['2C11', 'Ko‘paytirish xossalari, nolning xossalari'], ['2C12', 'Ko‘paytirish va bo‘lishga oid tenglamalar'], ['2C13', '10 va 100 ga ko‘paytirish va bo‘lish'], ['2C14', 'Yaxlit sonlarni ko‘paytirish va bo‘lish'], ['2C15', 'Yig‘indini songa ko‘paytirish, taqsimot xossasi'], ['2C16', 'Ikki xonali sonni bir xonali songa ko‘paytirish']]],
    ['Matnli masalalar', [['2D1', 'Bir amalli masalalar'], ['2D2', '“…ta ko‘p / …ta kam” masalalari'], ['2D3', 'Ikki amalli masalalar'], ['2D4', 'Ko‘paytirish va bo‘lishga oid masalalar'], ['2D5', '“…marta ko‘p / …marta kam” masalalari'], ['2D6', 'Narx, miqdor, qiymat (pul) masalalari'], ['2D7', 'Teskari masalalar'], ['2D8', 'Rasm va sxema bo‘yicha masalalar'], ['2D9', 'Ortiqcha yoki yetishmaydigan ma’lumotli masalalar']]],
    ['Kattaliklar', [['2E1', 'Uzunlik: sm, dm, m'], ['2E2', 'Vaqt: soat va minut, soatga qarab vaqtni aniqlash'], ['2E3', 'Kalendar: kun, hafta, oy, yil'], ['2E4', 'Pul: so‘m bilan hisob-kitob'], ['2E5', 'Massa (kg) va sig‘im (litr)'], ['2E6', 'Kattaliklarni taqqoslash va almashtirish'], ['2E7', 'Ming va kilometr']]],
    ['Geometriya', [['2F1', 'Nuqta, to‘g‘ri chiziq, kesma, nur'], ['2F2', 'Siniq chiziq va uning uzunligi'], ['2F3', 'Burchak, to‘g‘ri burchak'], ['2F4', 'Uchburchak, to‘rtburchak, kvadrat'], ['2F5', 'Perimetr'], ['2F6', 'Doira, aylana va fazoviy shakllar'], ['2F7', 'Katakli qog‘ozda shakllar'], ['2F8', 'Shakllarni bo‘laklarga ajratish va yig‘ish'], ['2F9', 'Yuz tushunchasi, katakda yuz, yuz birliklari'], ['2F10', 'To‘g‘ri to‘rtburchakning yuzi'], ['2F11', 'Hajmli shakllar va hajm (kubiklar bilan)']]],
    ['Ma’lumotlar', [['2G1', 'Jadval va oddiy diagramma o‘qish'], ['2G2', 'Piktogramma'], ['2G3', 'Saralash, ro‘yxat va jadval tuzish']]],
    ['🏔 2-sinf yakuni: eng qiyin mavzular', [['2Y1', 'Uch xonali sonlar bilan jumboqlar: yashiringan raqam, raqamlardan son tuzish'], ['2Y2', 'Ko‘paytirish jadvali bo‘yicha mantiqiy masalalar'], ['2Y3', 'Ko‘p bosqichli matnli masalalar (chizma model bilan)'], ['2Y4', 'Yuz va perimetrga oid murakkab masalalar'], ['2Y5', 'Tenglama tuzib yechiladigan masalalar']]],
    ['Mantiq va olimpiada (darslikdan tashqari)', [['2H01', 'Sonli qonuniyatlar: keyingi son qaysi?'], ['2H02', 'Shakl va rasmli qonuniyatlar'], ['2H03', 'Shakllarni sanash (rasmda nechta?)'], ['2H04', 'Gugurt cho‘plari bilan masalalar'], ['2H05', 'Sehrli kvadrat va sonli jumboqlar'], ['2H06', 'Mantiqiy masalalar: kim, qayerda, nima?'], ['2H07', 'Taqqoslash va tartiblash (kim baland, kim kichik)'], ['2H08', 'Yosh masalalari'], ['2H09', 'Kesish va bo‘laklash (arra, lenta)'], ['2H10', 'Simmetriya va oynadagi aks'], ['2H11', 'Fazoviy tasavvur: kublar, yoyilmalar'], ['2H12', 'Labirint va yo‘l topish'], ['2H13', 'Nechta usul bilan? (oddiy kombinatorika)'], ['2H14', 'Tarozi va muvozanat masalalari'], ['2H15', 'Eng kami nechta? (Dirixle prinsipi)'], ['2H16', 'Tanga va pul jumboqlari'], ['2H17', 'Shakl = son jumboqlari'], ['2H18', 'Rost va yolg‘on mulohazalar'], ['2H19', 'Navbat va o‘rin masalalari'], ['2H20', 'Algoritm va ko‘rsatmalar zanjiri']]],
  ],
  3: [
    ['Sonlar: 1000 ichida va ko‘p xonali', [['3A1', 'Uch xonali sonlar: o‘qish, yozish, xona birliklari'], ['3A2', 'Sonlarni taqqoslash va yaxlitlash'], ['3A3', 'Rim raqamlari'], ['3A4', 'Sonlar ketma-ketligi, juft va toq sonlar'], ['3A5', 'Sonni xona qo‘shiluvchilariga ajratish'], ['3A6', 'Ko‘p xonali sonlar: o‘qish, yozish, taqqoslash, xona qo‘shiluvchilari'], ['3A7', 'Pozitsion sanoq sistemasi']]],
    ['Qo‘shish va ayirish', [['3B1', '1000 ichida og‘zaki qo‘shish va ayirish'], ['3B2', 'Yozma (ustun) qo‘shish'], ['3B3', 'Yozma (ustun) ayirish'], ['3B4', 'Komponentlar va noma’lumni topish'], ['3B5', 'Qulay usulda hisoblash'], ['3B6', 'Qo‘shish va ayirish xossalari, natijani chamalash'], ['3B7', 'Ko‘p xonali sonlarni qo‘shish va ayirish']]],
    ['Ko‘paytirish va bo‘lish', [['3C1', 'Ko‘paytirish jadvali'], ['3C2', 'Jadval bo‘yicha bo‘lish'], ['3C3', 'Ikki xonali sonni bir xonali songa ko‘paytirish'], ['3C4', 'Uch xonali sonni bir xonali songa ko‘paytirish'], ['3C5', 'Bir xonali songa bo‘lish'], ['3C6', 'Qoldiqli bo‘lish'], ['3C7', '10 va 100 ga ko‘paytirish va bo‘lish'], ['3C8', 'Ko‘paytirish va bo‘lish komponentlari, noma’lumni topish'], ['3C9', 'Ko‘paytirish xossalari'], ['3C10', 'Ko‘paytirish va bo‘lishning qulay og‘zaki usullari'], ['3C11', '2, 5, 10 ga bo‘linish, karrali sonlar'], ['3C12', '10, 100, 1 000 ga ko‘paytirish va bo‘lish'], ['3C13', 'Ikki va uch xonali songa ko‘paytirish; o‘rtasida nol bo‘lgan sonlar'], ['3C14', 'Yig‘indini songa bo‘lish'], ['3C15', 'Burchakli bo‘lish; 0 bilan tugagan va o‘rtasida 0 bor sonlar'], ['3C16', 'Ikki va uch xonali songa burchakli bo‘lish']]],
    ['Ifodalar va tenglamalar', [['3D1', 'Amallar tartibi va qavslar'], ['3D2', 'Tenglamalar'], ['3D3', 'Harfli ifodalar'], ['3D4', 'Tengsizliklar: qaysi sonlar mos keladi'], ['3D5', 'Koordinata nuri: taqqoslash, qo‘shish-ayirish, masalalar'], ['3D6', 'Tarkibli tenglamalar va ularni soddalashtirish']]],
    ['Matnli masalalar', [['3E1', 'Ikki va uch amalli masalalar'], ['3E2', 'Narx, miqdor, qiymat'], ['3E3', 'Farq va karrali taqqoslash'], ['3E4', 'Birga keltirish va ulushlarga bo‘lish'], ['3E5', 'Teskari masalalar'], ['3E6', 'Sodda harakat masalalari: tezlik, vaqt, masofa'], ['3E7', 'Ish unumi va mahsulot masalalari'], ['3E8', 'Ortiqcha yoki yetishmaydigan ma’lumotli masalalar']]],
    ['Ulushlar (kasrlar)', [['3F1', 'Ulush tushunchasi'], ['3F2', 'Sonning ulushini va ulushiga ko‘ra sonni topish'], ['3F3', 'Ulushlarni taqqoslash']]],
    ['Kattaliklar', [['3G1', 'Uzunlik: mm, sm, dm, m, km'], ['3G2', 'Massa (g, kg) va sig‘im (l)'], ['3G3', 'Vaqt: sutka, soat, minut, sekund; vaqt oralig‘i'], ['3G4', 'Kalendar va hafta kunlari'], ['3G5', 'Ismli sonlar ustida amallar'], ['3G6', 'Pul: narx, qaytim, tejash'], ['3G7', 'Yuz birliklari va ular orasidagi bog‘lanish'], ['3G8', 'Hajm birliklari va ular orasidagi bog‘lanish']]],
    ['Geometriya', [['3H1', 'Perimetr'], ['3H2', 'Kvadrat va to‘g‘ri to‘rtburchak yuzi'], ['3H3', 'Doira va aylana: radius, diametr'], ['3H4', 'Burchak va uchburchak turlari'], ['3H5', 'Murakkab va katakli shakllar perimetri va yuzi'], ['3H6', 'Fazoviy shakllar: kub, shar, silindr, konus'], ['3H7', 'Kesmani teng bo‘laklarga bo‘lish; paletka bilan yuz'], ['3H8', 'Parallelepiped va kub: qirralar, yoyilma, hajm'], ['3H9', 'Parallel va perpendikular to‘g‘ri chiziqlar'], ['3H10', 'Koordinata burchagi, nuqtalar yasash'], ['3H11', 'O‘q simmetriya, simmetrik shakllar']]],
    ['Ma’lumotlar', [['3I1', 'Jadval, piktogramma va ustunli diagramma'], ['3I2', 'Narxlar jadvali va xarid ro‘yxati'], ['3I3', 'Ma’lumot yig‘ish va diagramma tuzish']]],
    ['To‘plamlar va mulohazalar', [['3M1', 'To‘plam, qismto‘plam, tegishlilik'], ['3M2', 'Eyler–Venn diagrammasi: kesishma va birlashma'], ['3M3', 'Mulohazalar: rost va yolg‘on']]],
    ['🏔 3-sinf yakuni: eng qiyin mavzular', [['3Y1', 'Ko‘p xonali sonlar bilan raqamli jumboqlar'], ['3Y2', 'Burchakli bo‘lish va qoldiqqa oid murakkab masalalar'], ['3Y3', 'Murakkab harakat, narx va unumdorlik masalalari'], ['3Y4', 'Yuz, hajm va yoyilmalarga oid nostandart masalalar'], ['3Y5', 'Eyler–Venn diagrammasi bilan murakkab masalalar']]],
    ['🔒 Tanqidiy fikrlash (qulf ostida)', [['3K01', 'Fikrlar tahlili'], ['3K02', 'To‘g‘ri va noto‘g‘ri fikrni aniqlash'], ['3K03', 'Mantiqiy xatolik'], ['3K04', 'Mos keluvchi fikr (agar… bo‘lsa)'], ['3K05', 'O‘xshash tamoyil'], ['3K06', 'Qutblarga doir masalalar'], ['3K07', 'Tartibga doir masalalar'], ['3K08', 'To‘plamlar (doira-diagrammalar)'], ['3K09', 'Rost yoki yolg‘on'], ['3K10', 'Moslikni aniqlash (syujetli)']]],
    ['Mantiq va olimpiada (darslikdan tashqari)', [['3J01', 'Sonli qonuniyatlar'], ['3J02', 'Shaklli qonuniyatlar'], ['3J03', 'Shakllarni sanash'], ['3J04', 'Gugurt cho‘plari bilan masalalar'], ['3J05', 'Sehrli kvadrat va sonli krossvordlar'], ['3J06', 'Mantiqiy masalalar'], ['3J07', 'Yosh masalalari'], ['3J08', 'Kesish, bo‘laklash, ustun va oraliqlar'], ['3J09', 'Hafta kunlari va kalendar jumboqlari'], ['3J10', 'Fazoviy tasavvur: kublar, yoyilmalar'], ['3J11', 'Nechta usul bilan? (kombinatorika)'], ['3J12', 'Tarozi va muvozanat masalalari'], ['3J13', 'Eng kami nechta? (Dirixle prinsipi)'], ['3J14', 'Raqamli jumboqlar (yulduzcha o‘rniga raqam)'], ['3J15', 'Simmetriya, burish, oynadagi aks'], ['3J16', 'Labirint, yo‘l va xarita'], ['3J17', 'Eng ko‘p / eng kam bo‘lishi mumkin? (eng katta qiymat)'], ['3J18', 'Algoritmlar va blok-sxemalar'], ['3J19', 'Rost-yolg‘on va mantiqiy xulosa'], ['3J20', 'Shakl = son jumboqlari']]],
  ],
  4: [
    ['Ko‘p xonali sonlar', [['4A1', 'Ko‘p xonali sonlarni o‘qish va yozish, sinflar va xonalar'], ['4A2', 'Taqqoslash va yaxlitlash'], ['4A3', 'Sonlar ketma-ketligi va xossalari'], ['4A4', 'Million va milliard sinflari, raqamlardan son tuzish'], ['4A5', 'Aniq va taqribiy qiymatlar, o‘lchash xatoligi']]],
    ['Qo‘shish va ayirish', [['4B1', 'Ko‘p xonali sonlarni qo‘shish va ayirish'], ['4B2', 'Noma’lum komponentni topish'], ['4B3', 'Qulay usulda hisoblash'], ['4B4', 'Natijani chamalash va tekshirish']]],
    ['Ko‘paytirish va bo‘lish', [['4C1', 'Bir xonali songa ko‘paytirish'], ['4C2', 'Ikki va uch xonali songa ko‘paytirish'], ['4C3', 'Nol bilan tugaydigan sonlarni ko‘paytirish va bo‘lish'], ['4C4', 'Bir xonali songa bo‘lish'], ['4C5', 'Ikki xonali songa bo‘lish'], ['4C6', 'Qoldiqli bo‘lish'], ['4C7', 'Ko‘paytirish va bo‘lish xossalari'], ['4C8', 'Ko‘paytirish va bo‘lishni tekshirish, chamalash'], ['4C9', 'Bo‘linish alomatlari: 2, 3, 4, 5, 9, 10']]],
    ['Ifodalar va tenglamalar', [['4D1', 'Ko‘p amalli ifodalar, amallar tartibi'], ['4D2', 'Tenglamalar'], ['4D3', 'Harfli ifodalar va formulalar'], ['4D4', 'Tengsizliklar'], ['4D5', 'Masala shartiga ko‘ra ifoda va tenglama tuzish']]],
    ['Matnli masalalar', [['4E1', 'Ko‘p amalli masalalar'], ['4E2', 'Harakat: tezlik, vaqt, masofa'], ['4E3', 'Qarama-qarshi va bir yo‘nalishdagi harakat'], ['4E4', 'Narx, miqdor, qiymat'], ['4E5', 'Ish unumi masalalari'], ['4E6', 'O‘rta arifmetik'], ['4E7', 'Yig‘indi va ayirmasiga ko‘ra ikki sonni topish'], ['4E8', 'Yig‘indi va karrali nisbatiga ko‘ra topish'], ['4E9', 'Daryo oqimi bo‘yicha harakat (sodda)'], ['4E10', 'Proporsional kattaliklar (birga keltirish)'], ['4E11', 'Sarf, hosildorlik va unumdorlik masalalari'], ['4E12', 'Ekologik va amaliy masalalar'], ['4E13', 'Kechikishli harakat']]],
    ['Kasrlar', [['4F1', 'Kasrlarni o‘qish, yozish va taqqoslash'], ['4F2', 'Sonning kasrini va kasriga ko‘ra sonni topish'], ['4F3', 'Maxrajlari bir xil kasrlarni qo‘shish va ayirish'], ['4F4', 'Kasrli matnli masalalar'], ['4F5', 'To‘g‘ri va noto‘g‘ri kasrlar'], ['4F6', 'Aralash kasrlar: butun qismni ajratish va aylantirish'], ['4F7', 'Aralash kasrlarni qo‘shish va ayirish; birdan ayirish'], ['4F8', 'Kasrni natural songa ko‘paytirish'], ['4F9', 'O‘nli kasr: o‘ndan, yuzdan, mingdan birlar'], ['4F10', 'Uzunlik va massaning o‘nli ulushlarda yozilishi'], ['4F11', 'Foiz']]],
    ['Kattaliklar', [['4G1', 'Uzunlik, massa birliklari va ularni almashtirish'], ['4G2', 'Yuza birliklari: sm², dm², m², ar, gektar'], ['4G3', 'Vaqt: asr, yil, oy, sutka; vaqtni hisoblash'], ['4G4', 'Ismli sonlar ustida amallar'], ['4G5', 'Hajm va sig‘im birliklari: sm³, dm³, litr']]],
    ['Geometriya', [['4H1', 'Murakkab shakllar perimetri va yuzi'], ['4H2', 'To‘g‘ri burchakli parallelepiped va kub, hajm'], ['4H3', 'Burchaklar, uchburchaklar, chizmalar'], ['4H4', 'Masshtab va plan'], ['4H5', 'Katakli tekislik va koordinatalar'], ['4H6', 'Aylana va doira: radius, diametr'], ['4H7', 'Parallel va perpendikular to‘g‘ri chiziqlar'], ['4H8', 'Sonli nur: shkala, masofa, nuqtaning harakati'], ['4H9', 'Simmetriya: o‘q, to‘g‘ri chiziqqa nisbatan, markaziy'], ['4H10', 'Prizma, piramida, shar, silindr, konus va yoyilmalar'], ['4H11', 'Burchakning gradus o‘lchovi va transportir']]],
    ['Ma’lumotlar', [['4I1', 'Jadval va diagrammalar'], ['4I2', 'Grafik va ma’lumotlarni tahlil qilish'], ['4I3', 'Chiziqli va doiraviy diagrammalar'], ['4I4', 'Chastota'], ['4I5', 'Venn diagrammasi']]],
    ['🏔 4-sinf yakuni: eng qiyin mavzular', [['4Y1', 'Kasrli masalalarning eng murakkab turlari'], ['4Y2', 'Murakkab harakat: quvlama, kechikish, daryo oqimi'], ['4Y3', 'Bo‘linish alomatlari bilan jumboqlar'], ['4Y4', 'Foiz va o‘nli kasrga oid amaliy masalalar'], ['4Y5', 'Fazoviy shakllar, yoyilmalar va burchaklar bo‘yicha qiyin masalalar'], ['4Y6', 'Ma‘lumotlar tahlili va diagrammalar bo‘yicha murakkab masalalar']]],
    ['🔒 Tanqidiy fikrlash (qulf ostida)', [['4K01', 'Fikrlar tahlili'], ['4K02', 'To‘g‘ri va noto‘g‘ri fikrni aniqlash'], ['4K03', 'Mantiqiy xatolik'], ['4K04', 'Mos keluvchi fikr (agar… bo‘lsa)'], ['4K05', 'O‘xshash tamoyil'], ['4K06', 'Qutblarga doir masalalar'], ['4K07', 'Tartibga doir masalalar'], ['4K08', 'To‘plamlar (doira-diagrammalar)'], ['4K09', 'Rost yoki yolg‘on'], ['4K10', 'Moslikni aniqlash (syujetli)']]],
    ['Mantiq va olimpiada (darslikdan tashqari)', [['4J01', 'Sonli qonuniyatlar'], ['4J02', 'Shaklli qonuniyatlar'], ['4J03', 'Shakllarni sanash'], ['4J04', 'Gugurt cho‘plari bilan masalalar'], ['4J05', 'Sehrli kvadrat va raqamli jumboqlar'], ['4J06', 'Mantiqiy masalalar: rost-yolg‘on, jadval usuli'], ['4J07', 'Yosh masalalari'], ['4J08', 'Kesish, ustun va oraliqlar'], ['4J09', 'Kalendar jumboqlari'], ['4J10', 'Fazoviy tasavvur: kub, yoyilma, ko‘rinishlar'], ['4J11', 'Kombinatorika va oddiy ehtimollik'], ['4J12', 'Tarozi, quyish va o‘lchash jumboqlari'], ['4J13', 'Eng kami nechta? (Dirixle prinsipi)'], ['4J14', 'Bo‘linish belgilari va sonlar xossalari'], ['4J15', 'Raqamlar yig‘indisi, raqamli jumboqlar'], ['4J16', 'Eng katta / eng kichik qiymat'], ['4J17', 'Simmetriya, burish, oynadagi aks'], ['4J18', 'Labirint, yo‘l va xarita'], ['4J19', 'Algoritmlar va blok-sxemalar'], ['4J20', 'Shakl = son jumboqlari'], ['4J21', 'Qadimiy va xalq masalalari (al-Xorazmiy masalalari)']]],
  ],
};
const PB_TOPIC = {}; // kod -> {g, group, name}
for (const [g, groups] of Object.entries(PB_TOPICS)) for (const [group, list] of groups) for (const [code, name] of list) PB_TOPIC[code] = { g: +g, group, name };
// YAGONA MAVZU (30.11.2026, Siroj: "kelajakda barcha darslar, misollar, testlar va bilim pasporti yagona mavzu identifikatoriga
// bog'lansin; eski kodlar hamda tarixiy natijalar saqlansin"). Yagona mavzu identifikatori — shu daraxtdagi kod: test tuzish va
// savollar bazasi shu kod bilan ishlaydi; 2-sinf darsi va uning misollar bazasi kodi ham daraxt kodining o'zi (2A1 = 2A1).
// 3–4-sinf darslari eski kodi bilan qoladi: 3m8.html, k/tk/3m8-qoliplar.html va javoblar daftaridagi "3m8" yozuvlari o'zgarmaydi —
// qaysi mavzu ekani faqat shu ro'yxatda yoziladi va natijani o'qiyotganda qo'llanadi (bazada hech narsa ko'chirilmaydi).
// Ro'yxatga faqat nomi va matematik mazmuni TO'LIQ mos dars kiradi (Siroj 30.11 11:27). Qolgan 34 dars taqqoslash jadvalida:
// ular bo'yicha pedagogik qaror Siroj bilan birga qabul qilinadi, taxmin bilan bu yerga qo'shilmaydi.
// Har juftni tekshiruv/javoblar.js tekshiradi: mavzu daraxtda bor, sinfi bir xil, darsi va misollar bazasi bor.
const DARS_MAVZU = { '3r3': '3G1', '3m6': '3C12', '3m8': '3C3', '3m8b': '3C4', '3m13': '3E2', '3m14': '3G3', '4m9': '4C5', '4m13': '4B1' };
const darsMavzu = kod => Object.hasOwn(DARS_MAVZU, kod) ? DARS_MAVZU[kod] : Object.hasOwn(PB_TOPIC, kod) ? kod : null; // dars yoki misollar bazasi kodi -> yagona mavzu (bog'lanmagan bo'lsa null)
const PB_KIND = ['hisoblash', 'masala', 'mantiq', 'geometriya'];
// Qulf ostidagi mavzular (kodida K bor): test tuzganda o'z-o'zidan aralashmaydi. Qulfni faqat CEO va jamoa sardori ochadi —
// ular test tuzish oynasida "Tanqidiy fikrlash masalalarini qo'shish"ni yoqib, nechta va qaysi bo'limdan ekanini tanlaydi.
const PB_LOCKED = code => /^\d+K\d/.test(String(code));

// Yangi darslik (2023) bo'yicha mavzu pastki sinfga tushgan bo'lsa, misollar yuqori sinfdagi eski koddan ham olinadi.
// Masalan: 2-sinf «Uch xonali sonlar» (2A8) testi 3A1 va 3A5 misollarini ham ishlatadi. Eski kodlar o'zgarmaydi.
const PB_SRC = { '2A8': ['3A1', '3A5'], '2A9': ['3A2'], '2B13': ['3B1', '3B2', '3B3'], '2F10': ['3H2'], '2C9': ['3C1', '3C2'], '2C10': ['3C11'], '2C11': ['3C9'], '2C12': ['3C8'], '2C13': ['3C7'], '2C14': ['3C10'], '2C16': ['3C3'],
  '3A6': ['4A1', '4A2'], '3B7': ['4B1'], '3C12': ['4C3'], '3C13': ['4C2'], '3C15': ['4C4'], '3C16': ['4C5'], '3H8': ['3H6', '4H2'], '3G7': ['4G2'], '3G8': ['4G5'], '3H10': ['4H5'], '4Y1': ['4F4'] };
// sinf (va tanlangan mavzular) bo'yicha misollar doirasi: o'z misollari + manba mavzular misollari
function pbScope(g, topics) {
  const own = topics && topics.length ? topics : null;
  const src = [...new Set((own || Object.keys(PB_TOPIC).filter(c => PB_TOPIC[c].g === g)).flatMap(c => PB_SRC[c] || []))];
  let sql = own ? `(grade=? AND topic IN (${inList(own)}))` : '(grade=?)'; const args = [g, ...(own || [])];
  if (src.length) { sql = `(${sql} OR topic IN (${inList(src)}))`; args.push(...src); }
  return [sql, args];
}
function pbAddSrcCounts(g, cnt, key) { // mavzu sanog'iga manba mavzular misollarini qo'shadi
  for (const [c, l] of Object.entries(PB_SRC)) if (PB_TOPIC[c]?.g === g) for (const s of l) { const x = cnt.__all?.[s]; if (!x) continue; if (key) { cnt[c] = cnt[c] || { n: 0, p: 0 }; cnt[c].n += x.n; cnt[c].p += x.p; } else cnt[c] = (cnt[c] || 0) + x; }
}
const canTF = u => u.role === 'ceo' || !!perms(u).sardor;

// ---- media: rasm va PDF (faqat kalit huquqi borlar yuklaydi, jamoa ko'radi)
const MTYPES = { 'image/png': [0x89, 0x50], 'image/jpeg': [0xff, 0xd8], 'image/webp': [0x52, 0x49], 'application/pdf': [0x25, 0x50] };
function readRaw(req, limit) {
  return new Promise((res, rej) => { const parts = []; let n = 0; req.on('data', c => { n += c.length; if (n > limit) { rej(new HttpErr(413, 'Fayl juda katta (ko‘pi bilan 9 MB)')); req.destroy(); return; } parts.push(c); }); req.on('end', () => res(Buffer.concat(parts))); req.on('error', rej); });
}
async function mediaPut(u, req) {
  need(canKey(u), 'Fayl yuklash uchun kalit huquqi kerak');
  const type = String(req.headers['content-type'] || '').split(';')[0].trim();
  const sig = MTYPES[type]; if (!sig) bad('Faqat PNG, JPG, WEBP rasm yoki PDF fayl yuklanadi');
  const buf = await readRaw(req, 9.5e6);
  if (buf.length < 8 || buf[0] !== sig[0] || buf[1] !== sig[1]) bad('Fayl buzilgan yoki turi noto‘g‘ri');
  const id = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 24);
  run('INSERT OR IGNORE INTO media(id,type,data,size,by,at) VALUES(?,?,?,?,?,?)', id, type, buf, buf.length, u.id, now());
  return { id, size: buf.length };
}
const mediaOk = id => typeof id === 'string' && /^[0-9a-f]{24}$/.test(id) && !!one('SELECT 1 FROM media WHERE id=?', id);
const mediaType = id => one('SELECT type FROM media WHERE id=?', id)?.type || '';

// ---- misolni tekshirish va tozalash
function cleanProb(x, i) {
  const at = `${i + 1}-misol`;
  const g = parseInt(x.grade, 10); if (!PB_TOPICS[g]) bad(`${at}: sinf noto‘g‘ri (${x.grade})`);
  const t = PB_TOPIC[x.topic]; if (!t || t.g !== g) bad(`${at}: mavzu topilmadi (${x.topic || 'yozilmagan'})`);
  const q = String(x.q ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 3000);
  const img = x.img ? String(x.img) : ''; if (img && (!mediaOk(img) || !mediaType(img).startsWith('image/'))) bad(`${at}: rasmi yuklanmagan`);
  if (!q && !img) bad(`${at}: savol matni yo‘q`);
  const o = (Array.isArray(x.o) ? x.o : []).map(v => typeof v === 'string' ? { t: v } : (v || {})).map(v => ({ t: str(v.t, 300), i: v.i ? String(v.i) : '' }));
  if (o.length < 2 || o.length > 5) bad(`${at}: javob variantlari 2 tadan 5 tagacha bo‘lishi kerak`);
  o.forEach((v, k) => { if (v.i && !mediaOk(v.i)) bad(`${at}: ${'ABCDE'[k]} variant rasmi yuklanmagan`); if (!v.t && !v.i) bad(`${at}: ${'ABCDE'[k]} variant bo‘sh`); });
  const a = String(x.a || '').toUpperCase(); const ai = 'ABCDE'.indexOf(a); if (ai < 0 || ai >= o.length) bad(`${at}: to‘g‘ri javob ko‘rsatilmagan`);
  const kind = PB_KIND.includes(x.kind) ? x.kind : 'masala';
  const level = Math.min(3, Math.max(1, parseInt(x.level, 10) || 2));
  return { grade: g, topic: x.topic, kind, level, q, img, o, a, fix: x.fix ? 1 : 0, sol: String(x.sol ?? '').trim().slice(0, 3000), src: str(x.src, 120) };
}
const probSig = p => crypto.createHash('sha1').update([p.grade, String(p.q).toLowerCase().replace(/\s+/g, ' ').replace(/[`'‘’ʻʼ]/g, "'"), p.img, p.o.map(v => v.t.toLowerCase() + '#' + v.i).join('|')].join('§')).digest('hex');
const hasImg = p => !!p.img || p.o.some(v => v.i);
// O'xshashlik imzosi: matndan raqamlar, tinish belgilari va qisqa so'zlar olib tashlanadi, harflar bir xillashtiriladi.
// Faqat yetarlicha uzun matnli misollar (6+ so'z) uchun ishlaydi: "5+3=?" kabi hisoblash misollari bir-biriga o'xshab ketmasligi uchun.
const probNorm = q => String(q || '').toLowerCase().replace(/[`'‘’ʻʼ]/g, "'").replace(/o'/g, 'ö').replace(/g'/g, 'ğ').replace(/[0-9]+([.,][0-9]+)?/g, '#')
  .replace(/[^a-zöğ#\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 || w === '#');
const probNsig = p => { const w = probNorm(p.q); if (w.filter(x => x !== '#').length < 6) return ''; return crypto.createHash('sha1').update(w.join(' ') + '§' + (p.img ? 'img' : '')).digest('hex'); };
// bazadagi eski misollarga ham imzo qo'yiladi (bir marta)
try { for (const r of all("SELECT id,q,img FROM probs WHERE nsig IS NULL OR nsig=''")) { const ns = probNsig({ q: r.q, img: r.img }); if (ns) run('UPDATE probs SET nsig=? WHERE id=?', ns, r.id); } } catch (e) { }
function probRow(r) { const o = JSON.parse(r.o); return { id: r.id, grade: r.grade, topic: r.topic, kind: r.kind, level: r.level, q: r.q, img: r.img, o, a: r.a, fix: !!r.fix, sol: r.sol, src: r.src, at: r.at, pic: !!r.img || o.some(v => v.i) }; }

// Darslar va mavzular (21.11.2026): tayyor darslardan qaysilari bolalarga ochilganini CEO belgilaydi. Ro'yxat settings.dm_ochiq da (mavzu kodlari).
const dmOchiq = () => { try { const a = JSON.parse(getSet('dm_ochiq') || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch { return []; } };
A['dm.get'] = u => { need(isTeam(u)); return { ochiq: dmOchiq() }; };


module.exports = { DARS_MAVZU, PB_KIND, PB_LOCKED, PB_SRC, PB_TOPIC, PB_TOPICS, canTF, cleanProb, darsMavzu, dmOchiq, famOf, mediaOk, mediaPut, mediaType, pbAddSrcCounts, pbScope, probNsig, probRow, probSig };
