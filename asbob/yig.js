#!/usr/bin/env node
// YAGONA KOD MANBASI (01.12.2026). Server kodi vazifasiga qarab bo'laklarda turadi: src/server/NN-nom.js.
// Shu skript ularni tartib bilan qo'shib, serverga chiqadigan fayllarni yozadi:
//   server.js       — asosiy sayt (chiqarish shoxidan olinadi)
//   test-server.js  — sinov sayti (main shoxidan olinadi); server.js bilan AYNAN bir xil
//   test-index.html — index.html dan (faqat sarlavhasi "SINOV · …")
// Muhit farqi kodda EMAS: YX_TEST, DATA_DIR, BACKUP_DIR, PORT o'zgaruvchilarida va install.sh da (har saytning o'z bazasi, o'z kaliti).
// Qo'lda server.js yoki test-* fayllari TAHRIRLANMAYDI: bo'lak o'zgartiriladi, keyin `node asbob/yig.js`.
// `node asbob/yig.js --tekshir` — hech narsa yozmaydi; yig'ilgan fayl ombordagidan farq qilsa xato bilan tugaydi (CI shuni ishlatadi).
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ildiz = path.join(__dirname, '..'), src = path.join(ildiz, 'src', 'server');
const bolaklar = fs.readdirSync(src).filter(f => /^\d\d-[a-z0-9-]+\.js$/.test(f)).sort();
const begona = fs.readdirSync(src).filter(f => !bolaklar.includes(f) && f !== 'index.js');
if (begona.length) { console.error('src/server ichida nomi qoidaga to‘g‘ri kelmaydigan fayl: ' + begona.join(', ')); process.exit(1); }
const raqam = bolaklar.map(f => f.slice(0, 2));
if (new Set(raqam).size !== raqam.length) { console.error('Ikki bo‘lakning tartib raqami bir xil'); process.exit(1); }
// MUSTAQIL MODULLAR (01.12.2026): har bo'lak — o'z doirasidagi CommonJS moduli. Boshqa moduldan nima olishi faylning boshida (require),
// nima berishi oxirida (module.exports) aniq yozilgan. Serverdagi yangilovchi bitta server.js faylini oladi, shuning uchun modullar shu yerda
// bitta faylga o'raladi: har modul o'z funksiyasi ichida, bir-birining ichki nomlarini ko'rmaydi. Yuklanish tartibi — fayl raqami bo'yicha.
const nom = f => f.replace(/\.js$/, '');
const modullar = bolaklar.map(f => { const s = fs.readFileSync(path.join(src, f), 'utf8'); if (!s.endsWith('\n')) { console.error(f + ': oxirida yangi qator yo‘q'); process.exit(1); }
  for (const m of s.matchAll(/require\('\.\/([^']+)'\)/g)) if (!bolaklar.includes(m[1] + '.js')) { console.error(f + ': mavjud bo‘lmagan modul so‘ralgan: ' + m[1]); process.exit(1); }
  return `__yx.f[${JSON.stringify(nom(f))}] = function (module, exports, require, __dirname, __filename) {\n${s}};\n`; });
const server = `// Yosh Xorazmiylar — server. Faqat Node.js 22+ (qo'shimcha paket kerak emas).
// BU FAYL YIG'ILGAN: tahrir qilinmaydi. Manba — src/server/NN-nom.js modullari; yig'uvchi — asbob/yig.js.
'use strict';
const __yx = { f: {}, m: {} };
` + modullar.join('') + `// Modullarni ulash: './NN-nom' — shu fayl ichidagi modul; qolgani (node:...) — Node.js ning o'zi.
(() => {
  const asl = require;
  const ol = n => {
    if (!n.startsWith('./')) return asl(n);
    const k = n.slice(2).replace(/\\.js$/, ''); let m = __yx.m[k];
    if (!m) { if (!__yx.f[k]) throw new Error('modul topilmadi: ' + n); m = __yx.m[k] = { exports: {} }; __yx.f[k](m, m.exports, ol, __dirname, __filename); }
    return m.exports;
  };
  for (const k of Object.keys(__yx.f)) ol('./' + k);
})();
`;
// src/server/index.js — modullarni yig'masdan, alohida fayllar holida yuklash (sinov: tekshiruv/modullar.js). Ro'yxat shu yerdan yoziladi.
const kirish = `'use strict';
// YIG'ILGAN (asbob/yig.js): modullarni alohida fayllar holida, server.js dagi bilan bir xil tartibda yuklaydi.
// Ishga tushirish: YX_ILDIZ=<public va data turgan papka> node src/server/index.js
for (const m of ${JSON.stringify(bolaklar.map(nom))}) require('./' + m);
`;
const index = fs.readFileSync(path.join(ildiz, 'index.html'), 'utf8');
const T1 = '<title>Yosh Xorazmiylar</title>', T2 = '<title>SINOV · Yosh Xorazmiylar</title>';
if (index.split(T1).length !== 2) { console.error('index.html da sarlavha topilmadi yoki bir nechta'); process.exit(1); }
const chiqish = { 'server.js': server, 'test-server.js': server, 'test-index.html': index.replace(T1, T2), 'src/server/index.js': kirish };
const tekshir = process.argv.includes('--tekshir'); let farq = 0;
for (const [f, s] of Object.entries(chiqish)) {
  const p = path.join(ildiz, f), eski = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
  if (eski === s) continue;
  farq++;
  if (tekshir) console.error(f + ': bo‘laklardan yig‘ilgani bilan mos emas. `node asbob/yig.js` ni ishga tushirib, natijani ham yuklang.');
  else { fs.writeFileSync(p, s); console.log('yozildi: ' + f); }
}
if (tekshir && farq) process.exit(1);
console.log(`${bolaklar.length} modul, ${server.split('\n').length - 1} qator` + (farq ? '' : ' — yig‘ilgan fayllar mos'));
