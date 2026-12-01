#!/usr/bin/env node
// QOLIPLAR REYESTRI (01.12.2026, mustaqil audit). Har qolipga O'ZGARMAS ID (Q-<dars>-NN) va VERSIYA beradi.
// Reyestr src/server/18-mashq-test.js ichida, // <QR> … // </QR> orasida turadi: har darsga ro'yxat, ro'yxatdagi o'rin = NN (hech qachon
// o'zgarmaydi va qayta ishlatilmaydi), har yozuv — shu qolip versiyalarining izlari (qolip nomi + darajasi + gen + make matnining xeshi), vergul bilan.
// Qoidalar:
//   • qolip matni o'zgarsa (o'sha o'rinda, eski izi faylda qolmagan) — o'sha ID ga YANGI VERSIYA qo'shiladi; eski versiya izi saqlanadi,
//     shuning uchun eski javoblar (qolip_id + qolip_ver) qaysi matnga berilgani ma'lum bo'lib qoladi;
//   • fayl oxiriga yangi qolip qo'shilsa — yangi ID (navbatdagi NN);
//   • qolip o'chirilsa yoki o'rtaga qo'shilsa/joyi almashsa — asbob TO'XTAYDI: ko'nikmalar xaritasi (KX) ham o'rin bo'yicha, bunday o'zgarishni
//     odam hal qiladi (taxmin qilinmaydi).
//   node asbob/qolip-reyestr.js            — reyestrni yangilaydi (keyin: node asbob/yig.js)
//   node asbob/qolip-reyestr.js --tekshir  — hech narsa yozmaydi; reyestr qoliplarga mos kelmasa xato bilan tugaydi (CI shuni ishlatadi)
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const ROOT = path.join(__dirname, '..'), MOD = path.join(ROOT, 'src', 'server', '18-mashq-test.js'), TK = path.join(ROOT, 'kontent', 'a', 'k', 'tk');
const tekshir = process.argv.includes('--tekshir');
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-qr-')); fs.mkdirSync(path.join(D, 'public')); fs.symlinkSync(path.join(ROOT, 'kontent', 'a'), path.join(D, 'public', 'a'));
Object.assign(process.env, { YX_ILDIZ: D, DATA_DIR: path.join(D, 'data'), NO_BOT: '1', YX_TEST: '1' });
const xatoJim = console.error, yoz = console.log; console.error = console.log = () => { };
const m = require(MOD); console.error = xatoJim; console.log = yoz;
const darslar = fs.readdirSync(TK).map(f => (/^([0-9][0-9A-Za-z]{1,11})-qoliplar\.html$/.exec(f) || [])[1]).filter(Boolean).sort();
const QR = JSON.parse(JSON.stringify(m.QR)); let yangiVer = 0, yangiId = 0; const xato = [];
for (const d of darslar) {
  console.error = () => { }; const iz = m.mqYukla(d).iz; console.error = xatoJim;
  if (new Set(iz).size !== iz.length) { xato.push(d + ': ikki qolipning matni aynan bir xil — ID ajratib bo‘lmaydi'); continue; }
  const L = QR[d] || (QR[d] = []), joy = h => L.findIndex(e => e.split(',').includes(h));
  iz.forEach((h, i) => { const j = joy(h);
    if (j === i) return;
    if (j >= 0) return xato.push(`${d}: ${i + 1}-o‘rindagi qolip reyestrda ${j + 1}-o‘rinda (joyi almashgan)`);
    if (i < L.length) { if (L[i].split(',').some(x => iz.includes(x))) return xato.push(`${d}: ${i + 1}-o‘ringa yangi qolip qo‘yilgan, eskisi boshqa joyda`); L[i] += ',' + h; yangiVer++; }
    else if (i === L.length) { L.push(h); yangiId++; }
    else xato.push(`${d}: ${i + 1}-o‘rin reyestrdan oldinda`); });
  if (iz.length < L.length) xato.push(`${d}: faylda ${iz.length} qolip, reyestrda ${L.length} — qolip o‘chirilgan`);
}
for (const d of Object.keys(QR)) if (!darslar.includes(d)) xato.push(d + ': reyestrda bor, qoliplar fayli yo‘q');
fs.rmSync(D, { recursive: true, force: true });
if (xato.length) { console.error('QOLIPLAR REYESTRI: odam qarori kerak\n  ' + xato.join('\n  ')); process.exit(1); }
const son = Object.values(QR).reduce((a, L) => a + L.length, 0);
if (tekshir) { if (yangiVer || yangiId) { console.error(`Reyestr eskirgan: ${yangiVer} qolip o‘zgargan, ${yangiId} yangi qolip. node asbob/qolip-reyestr.js && node asbob/yig.js`); process.exit(1); }
  console.log(`Qoliplar reyestri mos: ${darslar.length} dars, ${son} qolip.`); process.exit(0); }
const s = fs.readFileSync(MOD, 'utf8'), a = s.indexOf('// <QR>'), b = s.indexOf('// </QR>'); if (a < 0 || b < a) { console.error('18-mashq-test.js da <QR> belgisi topilmadi'); process.exit(1); }
const matn = 'const QR = {\n' + Object.keys(QR).sort().map(d => JSON.stringify(d) + ':' + JSON.stringify(QR[d])).join(',\n') + '\n};\n';
fs.writeFileSync(MOD, s.slice(0, a) + '// <QR>\n' + matn + s.slice(b));
console.log(`Qoliplar reyestri yozildi: ${darslar.length} dars, ${son} qolip (${yangiId} yangi ID, ${yangiVer} yangi versiya).`);
process.exit(0);
