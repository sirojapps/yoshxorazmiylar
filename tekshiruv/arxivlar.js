// KATTA FAYLLAR (ARXIVLAR) TEKSHIRUVI (01.12.2026). Hech narsani ko'chirmaydi va o'chirmaydi — faqat o'qiydi.
// 02.12.2026 dan arxivlar omborda TURMAYDI: ular kontent/ dan yig'iladi (asbob/arxiv.js yig) va Releases ga qo'yiladi. Bu sinov arxivlarni
// vaqtinchalik papkaga xuddi GitHub kabi yig'adi va ularni tekshiradi. Arxivlar tuzilishi: darslar bo'laklarda (darslar-<sinf>-<chorak><harf>.tar.gz), kabinet sahifalari va rasmlar rasmlar.tar.gz da.
// Kichik darslar.tar.gz ichidagi qismlar.txt har bo'lakning nomi va sha256 yig'indisini aytadi; server yig'indi mos kelmasa darslarni YANGILAMAYDI.
// Tekshiriladi: 1) qismlar.txt dagi har bo'lak bor va yig'indisi mos (01.12 da shu sabab darslar chiqmay qolgan edi);
// 2) ro'yxatda yo'q ortiqcha bo'lak yo'q; 3) har arxiv GitHub chegarasidan (100 MB) past; 4) dars fayli ikki bo'lakda takrorlanmaydi (umumiy x/ fayllari bundan mustasno);
// 5) arxiv ichida papkadan tashqariga chiqadigan yo'l yo'q; 6) 61 dars joyida.
//   node tekshiruv/arxivlar.js
'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), { execFileSync } = require('node:child_process');
const os = require('node:os'); const ROOT = path.join(__dirname, '..'), A = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-arxivlar-')); let xato = 0;
process.on('exit', () => fs.rmSync(A, { recursive: true, force: true }));
execFileSync(process.execPath, [path.join(ROOT, 'asbob', 'arxiv.js'), 'yig', A], { stdio: 'pipe', maxBuffer: 64e6 }); const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const CHEGARA = 95, OGOH = 80; // MB. GitHub 100 MB dan katta faylni qabul qilmaydi
const mb = f => fs.statSync(path.join(A, f)).size / 1048576, mbR = f => fs.statSync(path.join(ROOT, f)).size / 1048576;
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(A, f))).digest('hex');
const HAJM = new Map(); // arxiv:fayl → hajmi
const royxat = f => execFileSync('tar', ['tvzf', path.join(A, f)], { maxBuffer: 64e6 }).toString().split('\n').filter(Boolean).map(l => { const m = /^\S+\s+\S+\s+(\d+)\s+\S+\s+\S+\s+(.*)$/.exec(l); HAJM.set(f + ':' + m[2], +m[1]); return m[2]; });
const qism = execFileSync('tar', ['xzf', path.join(A, 'darslar.tar.gz'), '-O', 'qismlar.txt']).toString().split('\n').filter(Boolean).map(l => l.trim().split(/\s+/));
const bor = fs.readdirSync(A).filter(f => /^darslar-.*\.tar\.gz$/.test(f)).sort();
ok(qism.length > 0 && qism.every(([h, f]) => /^[0-9a-f]{64}$/.test(h) && /^darslar-[0-9]+-[0-9]+[a-z]?\.tar\.gz$/.test(f)), `qismlar.txt: ${qism.length} bo‘lak, nomlari qoidaga mos`);
ok(qism.map(q => q[1]).sort().join() === bor.join(), 'yig‘ilgan dars bo‘laklari qismlar.txt dagi bilan aynan bir xil (ortiqcha ham, yetishmagan ham yo‘q)');
const yomon = qism.filter(([h, f]) => !fs.existsSync(path.join(A, f)) || sha(f) !== h).map(q => q[1]);
ok(yomon.length === 0, 'har bo‘lakning sha256 yig‘indisi qismlar.txt dagi bilan mos' + (yomon.length ? ' — MOS EMAS: ' + yomon.join(', ') + ' (server darslarni yangilamaydi!)' : ''));
const hamma = ['darslar.tar.gz', ...bor, 'rasmlar.tar.gz', 'rasmlar-tk.tar.gz']; let jami = 0; const egasi = new Map(), takror = [], xavfli = []; let dars = 0, umumiy = 0, umumiyB = 0;
for (const f of hamma) {
  const m = mb(f), l = royxat(f); jami += m;
  console.log(`    ${f.padEnd(24)} ${m.toFixed(1).padStart(6)} MB  ${String(l.length).padStart(5)} fayl${m > OGOH ? '   ← chegaraga yaqin' : ''}`);
  if (m > CHEGARA) { xato++; console.log(`  XATO: ${f} ${m.toFixed(0)} MB — GitHub chegarasidan (100 MB) oshadi, bo‘lish kerak`); }
  for (const p of l) { if (p.startsWith('/') || p.split('/').includes('..')) xavfli.push(f + ':' + p);
    if (/^darslar-/.test(f) && !p.endsWith('/')) { if (egasi.has(p)) { // x/ — nomi mazmun yig'indisidan olingan umumiy fayllar (ovoz, rasm): bir nechta bo'lakda turishi mumkin, lekin AYNAN bir xil bo'lishi shart
      if (p.startsWith('x/') && HAJM.get(egasi.get(p) + ':' + p) === HAJM.get(f + ':' + p)) { umumiy++; umumiyB += HAJM.get(f + ':' + p); } else takror.push(p + ' (' + egasi.get(p) + ', ' + f + ')'); } else egasi.set(p, f); if (/^[0-9][A-Za-z][0-9A-Za-z]*\.html$/.test(p)) dars++; } }
}
ok(true, `jami ${hamma.length} arxiv, ${jami.toFixed(0)} MB; eng kattasi chegaradan past`);
ok(takror.length === 0, `dars fayllari bo‘laklarda takrorlanmaydi (umumiy ovoz/rasm fayllaridan ${umumiy} tasi bir necha bo‘lakda bir xil nusxada, ${(umumiyB / 1048576).toFixed(1)} MB)` + (takror.length ? ': ' + takror.slice(0, 5).join('; ') : ''));
ok(xavfli.length === 0, 'arxivlarda papkadan tashqariga chiqadigan yo‘l yo‘q' + (xavfli.length ? ': ' + xavfli.slice(0, 3).join('; ') : ''));
ok(dars === 61, `dars sahifalari: ${dars} ta (61 bo‘lishi kerak)`);
// ombordagi boshqa fayllar orasida tasodifan qo'shilib qolgan katta fayl yo'qligi
const katta = execFileSync('git', ['ls-files'], { cwd: ROOT, maxBuffer: 64e6 }).toString().split('\n').filter(Boolean).filter(f => fs.existsSync(path.join(ROOT, f)) && mbR(f) > (f.startsWith('kontent/') ? 25 : 2)); // kontent/ — dars ovozlari va rasmlari alohida fayllarda; bittasi 25 MB dan oshmasin
ok(katta.length === 0, '2 MB dan katta fayl omborda yo‘q (kontent/ ichida — 25 MB dan katta fayl yo‘q)' + (katta.length ? ': ' + katta.join(', ') : ''));
// kontent.kalit kontent/ ga mos va omborda arxiv yo'q (asbob/arxiv.js tekshir)
try { const o = execFileSync(process.execPath, [path.join(ROOT, 'asbob', 'arxiv.js'), 'tekshir'], { maxBuffer: 64e6, stdio: 'pipe' }).toString().trim().split('\n').pop(); ok(true, o); }
catch (e) { ok(false, 'kontent.kalit mos emas yoki omborda arxiv bor: ' + String(e.stdout || e.message).trim().split('\n').slice(-3).join(' | ')); }
console.log(xato ? `NATIJA: ${xato} ta xato` : 'NATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
