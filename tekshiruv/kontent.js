// SINOVLAR UCHUN: kontent/ dagi fayllarni sinov sayti papkasiga qo'yadi (02.12.2026).
// Ombordagi eski arxivlar (rasmlar.tar.gz, darslar*.tar.gz) olib tashlandi: sayt arxivlarni GitHub «Releases» dan oladi,
// sinovlar esa fayllarni to'g'ridan-to'g'ri kontent/ dan oladi.
//   joyla('a', '<sinov>/public/a', f => f.startsWith('k/tk/'))   — kontent/a dan (tanlangan) fayllar
//   joyla('darslar', '<sinov>/public/darslar')                   — kontent/darslar dan hamma fayl
//   royxat('a')                                                   — kontent/a dagi fayl yo'llari ('k/ceo.html', ...)
'use strict';
const fs = require('node:fs'), path = require('node:path');
const K = path.join(__dirname, '..', 'kontent');
const yur = (dir, old = '') => fs.readdirSync(path.join(dir, old), { withFileTypes: true }).flatMap(e => { const p = old ? old + '/' + e.name : e.name; return e.isDirectory() ? yur(dir, p) : [p]; });
const royxat = qism => yur(path.join(K, qism)).sort();
const joyla = (qism, dest, mos) => { const src = path.join(K, qism); let n = 0;
  for (const f of royxat(qism)) if (!mos || mos(f)) { const t = path.join(dest, f); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(path.join(src, f), t); n++; }
  if (!n) throw new Error('kontent/' + qism + ' dan birorta fayl tanlanmadi'); return n; };
const qoliplar = f => /^k\/tk\/[^/]+-qoliplar\.html$/.test(f);
module.exports = { joyla, royxat, qoliplar, K };
