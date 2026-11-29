// FUNKSIYALAR SAQLANGANINI TEKSHIRISH (29.11.2026, "professional darajaga" rejasi, 1-bosqich).
// tekshiruv/funksiyalar.json — shu kungacha ishlab turgan narsalar ro'yxati: server amallari, manzillar, baza jadvallari,
// kabinet sahifalari, darslar, bosh sahifa ekranlari. Bu sinov ulardan birortasi kodda yoki arxivda YO'QOLMAGANINI tekshiradi.
// Kodni bo'laklarga ajratish (modullar) va boshqa katta o'zgarishlardan keyin ishga tushiriladi.
//   node tekshiruv/funksiyalar.js            — tekshirish (yo'qolgan narsa bo'lsa 1 bilan chiqadi)
//   node tekshiruv/funksiyalar.js --yangi    — kodda bor, lekin ro'yxatda yo'q narsalarni ham ko'rsatadi
// Biror narsa ATAYLAB olib tashlansa — funksiyalar.json dan ham o'chiriladi va sababi CHANGELOG.md ga yoziladi.
// Faqat "bor-yo'qligi" tekshiriladi; to'g'ri ishlashini tekshiruv/huquq.js va boshqa sinovlar tekshiradi.
'use strict';
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..'), R = JSON.parse(fs.readFileSync(path.join(__dirname, 'funksiyalar.json'), 'utf8'));
const oqi = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch { return ''; } };
// server kodi: server.js va (modullarga ajratilgach) src/ ichidagi hamma .js fayllar
const jsFayllar = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? jsFayllar(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []) : [];
const SRV = oqi('server.js') + jsFayllar(path.join(ROOT, 'src')).map(f => fs.readFileSync(f, 'utf8')).join('\n');
const IDX = oqi('index.html');
const arxiv = f => { try { return execFileSync('tar', ['tzf', path.join(ROOT, f)], { maxBuffer: 64e6 }).toString().split('\n'); } catch { return []; } };
const topildi = {
  amallar: new Set([...SRV.matchAll(/A\['([^']+)'\]\s*=/g)].map(m => m[1])),
  manzillar: new Set([...SRV.matchAll(/pathname === '([^']+)'/g)].map(m => m[1])),
  jadvallar: new Set([...SRV.matchAll(/CREATE TABLE IF NOT EXISTS ([a-z_]+)/g)].map(m => m[1])),
  kabinetlar: new Set(arxiv('rasmlar.tar.gz')),
  darslar: new Set(fs.readdirSync(ROOT).filter(f => /^darslar-.*\.tar\.gz$/.test(f)).flatMap(arxiv)),
  ekranlar: new Set([...IDX.matchAll(/function (scr[A-Za-z0-9]+)/g)].map(m => m[1])),
};
const NOM = { amallar: 'server amali', manzillar: 'manzil', jadvallar: 'baza jadvali', kabinetlar: 'kabinet sahifasi', darslar: 'dars', ekranlar: 'bosh sahifa ekrani' };
let xato = 0;
for (const k of Object.keys(NOM)) {
  const yoq = (R[k] || []).filter(x => !topildi[k].has(x));
  console.log(`${NOM[k]}: ro'yxatda ${(R[k] || []).length} ta, yo'qolgani ${yoq.length} ta`);
  for (const x of yoq) { xato++; console.log('  XATO: yo‘qolgan — ' + x); }
  if (process.argv.includes('--yangi') && k !== 'kabinetlar' && k !== 'darslar') {
    const yangi = [...topildi[k]].filter(x => !(R[k] || []).includes(x)).sort();
    if (yangi.length) console.log('  ro‘yxatda yo‘q (yangi): ' + yangi.join(', '));
  }
}
// asosiy va sinov sayti kodi bir xil bo'lishi shart (ikki nusxa bitta manbaga aylantirilguncha)
if (fs.existsSync(path.join(ROOT, 'test-server.js')) && oqi('test-server.js') !== oqi('server.js')) { xato++; console.log('  XATO: test-server.js bilan server.js farq qiladi'); }
console.log(xato ? `\nNATIJA: ${xato} ta narsa yo‘qolgan` : '\nNATIJA: hech narsa yo‘qolmagan');
process.exitCode = xato ? 1 : 0;
