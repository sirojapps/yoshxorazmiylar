#!/usr/bin/env node
// KATTA FAYLLAR ALOHIDA FAYLLARDA (01.12.2026, Siroj qarori). Darslar, rasmlar, ovozlar va kabinet sahifalari omborda oddiy fayl bo'lib turadi:
//   kontent/darslar/  — dars sahifalari (<kod>.html), ularning ovoz va rasmlari (x/), mavzu ma'lumoti (m/), umumiy skript va uslub
//   kontent/a/        — kabinet sahifalari (k/), misol qoliplari va rasmlari (k/tk/), sayt rasmlari
// Bitta sahifa o'zgarsa omborga faqat o'sha fayl qo'shiladi (ilgari butun 55 MB arxiv yangidan saqlanardi).
// Arxivlar SHU fayllardan avtomatik yig'iladi:
//   node asbob/arxiv.js yig <papka>   — saytga chiqariladigan arxivlar va ularning ro'yxati (arxivlar.txt: sha256 + nom). GitHub buni har yuklashda
//                                       o'zi bajaradi va arxivlarni ombor tarixiga EMAS, «Releases» ga qo'yadi (.github/workflows/arxiv.yml).
//   node asbob/arxiv.js eski          — O'TISH DAVRI: ombordagi eski arxivlarni (rasmlar.tar.gz, darslar*.tar.gz) fayllarga moslab yangilaydi.
//                                       Serverdagi yangilovchi yangi tartibga o'tguncha (install.sh qo'lda yuritilguncha) sayt shu arxivlardan oladi.
//   node asbob/arxiv.js tekshir       — ombordagi eski arxivlar ichi kontent/ bilan aynan bir xilmi (CI shuni ishlatadi).
//   node asbob/arxiv.js och           — bir martalik: arxivlardan kontent/ ni ochish (kontent/ bo'sh bo'lsa).
// Qoida: tahrir faqat kontent/ da. Keyin `node asbob/arxiv.js eski` (o'tish davri tugaguncha) va natijani birga yuklash.
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), zlib = require('node:zlib'), crypto = require('node:crypto'), { execFileSync } = require('node:child_process');
const ILDIZ = path.join(__dirname, '..'), K = path.join(ILDIZ, 'kontent'), KD = path.join(K, 'darslar'), KA = path.join(K, 'a');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const xatoBilan = m => { console.error('XATO: ' + m); process.exit(1); };
const yur = (dir, old = '') => fs.readdirSync(path.join(dir, old), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap(e => {
  const p = old ? old + '/' + e.name : e.name; if (e.isSymbolicLink()) xatoBilan('havola (symlink) bo‘lmasligi kerak: ' + p); return e.isDirectory() ? yur(dir, p) : e.isFile() ? [p] : xatoBilan('oddiy fayl emas: ' + p); });

// ---- tar yozuvchi (ustar): natija har doim bir xil — fayllar nom bo'yicha tartibda, egasi 0, vaqt mazmundan.
// Fayl vaqti = 2026-01-01 + crc32(mazmun) % 20 000 000 s: mazmun o'zgarsa vaqt ham o'zgaradi (server shu vaqtni Last-Modified qilib beradi,
// brauzer eski nusxani ko'rsatib qolmaydi), o'zgarmasa o'zgarmaydi.
const T0 = Date.UTC(2026, 0, 1) / 1000;
const sarlavha = (nom, hajm, vaqt, papka) => {
  if (Buffer.byteLength(nom) > 100) xatoBilan('fayl yo‘li 100 belgidan uzun: ' + nom);
  const h = Buffer.alloc(512), yoz = (s, o, n) => h.write(s, o, n, 'utf8'), sakkiz = (v, n) => v.toString(8).padStart(n - 1, '0') + '\0';
  yoz(nom, 0, 100); yoz(sakkiz(papka ? 0o755 : 0o644, 8), 100, 8); yoz(sakkiz(0, 8), 108, 8); yoz(sakkiz(0, 8), 116, 8); yoz(sakkiz(hajm, 12), 124, 12); yoz(sakkiz(vaqt, 12), 136, 12);
  h.fill(' ', 148, 156); h[156] = papka ? 53 : 48; yoz('ustar\0', 257, 6); yoz('00', 263, 2);
  let s = 0; for (const b of h) s += b; yoz(s.toString(8).padStart(6, '0') + '\0 ', 148, 8); return h;
};
const tarYoz = fayllar => { // fayllar: [{ nom, buf }]
  const bo = [], papkalar = new Set();
  for (const f of [...fayllar].sort((a, b) => a.nom < b.nom ? -1 : 1)) {
    const q = f.nom.split('/'); for (let i = 1; i < q.length; i++) { const p = q.slice(0, i).join('/') + '/'; if (!papkalar.has(p)) { papkalar.add(p); bo.push(sarlavha(p, 0, T0, true)); } }
    bo.push(sarlavha(f.nom, f.buf.length, T0 + zlib.crc32(f.buf) % 20000000, false), f.buf, Buffer.alloc((512 - f.buf.length % 512) % 512));
  }
  bo.push(Buffer.alloc(1024)); return zlib.gzipSync(Buffer.concat(bo), { level: 9 });
};
const oqi = (dir, nomlar) => nomlar.map(nom => ({ nom, buf: fs.readFileSync(path.join(dir, nom)) }));

// ---- darslar: qism-xarita.json har darsning bo'lagini aytadi; bo'lakka dars sahifasi va u ishlatadigan x/ fayllari kiradi
const darsReja = () => {
  const hamma = yur(KD), xarita = JSON.parse(fs.readFileSync(path.join(KD, 'qism-xarita.json'), 'utf8')), qism = {}, ishlatilgan = new Set();
  for (const [kod, q] of Object.entries(xarita)) { if (!/^[0-9a-z-]{1,12}$/.test(q)) xatoBilan('bo‘lak nomi noto‘g‘ri: ' + q); if (!hamma.includes(kod + '.html')) xatoBilan('qism-xarita.json da bor, fayli yo‘q: ' + kod + '.html');
    const s = fs.readFileSync(path.join(KD, kod + '.html'), 'utf8'), x = new Set([...s.matchAll(/\bx\/([0-9a-zA-Z_-]+\.[a-z0-9]+)/g)].map(m => 'x/' + m[1]).filter(f => hamma.includes(f)));
    const b = qism[q] || (qism[q] = new Set()); b.add(kod + '.html'); for (const f of x) { b.add(f); ishlatilgan.add(f); } }
  // hech bir dars sahifasida nomi uchramaydigan, lekin saqlanadigan fayllar: qaysi bo'lakda turishi alohida ro'yxatda (kontent/darslar-qoshimcha.json)
  const qf = path.join(K, 'darslar-qoshimcha.json'), qosh = fs.existsSync(qf) ? JSON.parse(fs.readFileSync(qf, 'utf8')) : {};
  for (const [f, q] of Object.entries(qosh)) { if (!hamma.includes(f) || !qism[q]) xatoBilan('darslar-qoshimcha.json: fayl yoki bo‘lak yo‘q — ' + f + ' → ' + q); qism[q].add(f); ishlatilgan.add(f); }
  const darsF = new Set(Object.keys(xarita).map(k => k + '.html'));
  const yetim = hamma.filter(f => f.startsWith('x/') && !ishlatilgan.has(f)); if (yetim.length) xatoBilan('hech bir dars ishlatmaydigan fayl (x/): ' + yetim.slice(0, 5).join(', ') + (yetim.length > 5 ? ' … jami ' + yetim.length : ''));
  const begona = hamma.filter(f => /^[^/]+\.html$/.test(f) && f !== 'index.html' && !darsF.has(f)); if (begona.length) xatoBilan('qism-xarita.json da yo‘q dars fayli: ' + begona.join(', '));
  if (hamma.includes('qismlar.txt')) xatoBilan('kontent/darslar/qismlar.txt bo‘lmasligi kerak (u yig‘ishda yoziladi)');
  const asos = hamma.filter(f => !f.startsWith('x/') && !darsF.has(f));
  return { asos, qism: Object.fromEntries(Object.keys(qism).sort().map(q => [q, [...qism[q]].sort()])) };
};
const darsYig = () => { // { nom: Buffer } — asos arxivi ichida qismlar.txt (har bo'lakning sha256 i)
  const r = darsReja(), chiq = {}; let qismlar = '';
  for (const [q, f] of Object.entries(r.qism)) { const nom = `darslar-${q}.tar.gz`; chiq[nom] = tarYoz(oqi(KD, f)); qismlar += sha(chiq[nom]) + '  ' + nom + '\n'; }
  chiq['darslar.tar.gz'] = tarYoz(oqi(KD, r.asos).concat({ nom: 'qismlar.txt', buf: Buffer.from(qismlar) })); return chiq;
};
const TK = f => f.startsWith('k/tk/');
// ---- kontent.kalit: kontent/ mazmunining belgisi (har fayl yo'li va sha256 idan). Mazmun o'zgarsa belgi o'zgaradi. Server shu belgi bo'yicha
// Releases dagi arxivlar ro'yxatini topadi (arxivlar-<belgining 16 belgisi>.txt). Belgi omborda turadi (kontent.kalit), CI uni tekshiradi.
const KALIT_F = path.join(ILDIZ, 'kontent.kalit'), TARTIB = 'arxiv-v1'; // yig'ish qoidasi o'zgarsa TARTIB oshiriladi (yangi ro'yxat yoziladi)
const kalit = () => { const h = crypto.createHash('sha256'); h.update(TARTIB + '\n');
  for (const [nom, dir] of [['a', KA], ['darslar', KD]]) for (const f of yur(dir)) h.update(sha(fs.readFileSync(path.join(dir, f))) + '  ' + nom + '/' + f + '\n');
  const qf = path.join(K, 'darslar-qoshimcha.json'); if (fs.existsSync(qf)) h.update(sha(fs.readFileSync(qf)) + '  darslar-qoshimcha.json\n'); return h.digest('hex'); };
// ---- ombordagi (eski tartib) arxivni ochib, ichidagi har faylning sha256 ini olish
const arxivIchi = fayl => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-arxiv-')); try { execFileSync('tar', ['xzf', fayl, '-C', d]); return Object.fromEntries(yur(d).map(f => [f, sha(fs.readFileSync(path.join(d, f)))])); } finally { fs.rmSync(d, { recursive: true, force: true }); } };
const kutilgan = (dir, nomlar) => Object.fromEntries(nomlar.map(f => [f, sha(fs.readFileSync(path.join(dir, f)))]));
const farq = (bor, kerak) => { const a = []; for (const f of Object.keys(kerak)) if (bor[f] !== kerak[f]) a.push((f in bor ? 'o‘zgargan: ' : 'arxivda yo‘q: ') + f); for (const f of Object.keys(bor)) if (!(f in kerak)) a.push('ortiqcha: ' + f); return a; };
const eskiReja = () => { // ombordagi arxiv nomi -> { dir, nomlar }   (darslar.tar.gz dagi qismlar.txt alohida tekshiriladi)
  const r = darsReja(), R = { 'rasmlar.tar.gz': { dir: KA, nomlar: yur(KA) }, 'darslar.tar.gz': { dir: KD, nomlar: r.asos } };
  for (const [q, f] of Object.entries(r.qism)) R[`darslar-${q}.tar.gz`] = { dir: KD, nomlar: f }; return R;
};

// ---- yangi tartib arxivlari va ularning ro'yxati (arxivlar.txt: har arxivning sha256 i va nomi)
const hammaYig = () => { const a = yur(KA), A = { ...darsYig(), 'rasmlar.tar.gz': tarYoz(oqi(KA, a.filter(f => !TK(f)))), 'rasmlar-tk.tar.gz': tarYoz(oqi(KA, a.filter(TK))) };
  let royxat = ''; for (const nom of Object.keys(A).sort()) royxat += sha(A[nom]) + '  ' + nom + '\n'; return { A, royxat }; };
// kontent.kalit — IKKI qator (01.12.2026, mustaqil audit): 1) kontent/ mazmunining belgisi; 2) arxivlar ro'yxatining (arxivlar.txt) sha256 i.
// Fayl Git commitida turadi, shuning uchun ro'yxat o'sha commitga bog'lanadi: server Releases dan olgan ro'yxatning sha256 i commitdagi qiymatga
// teng bo'lmasa — ro'yxat ham, arxivlar ham qabul qilinmaydi. Zanjir: commit → kontent.kalit → arxivlar.txt → har arxivning sha256 i.
const kalitMatn = royxat => kalit() + '\n' + sha(Buffer.from(royxat)) + '  arxivlar.txt\n';
const buyruq = process.argv[2];
if (buyruq === 'yig') {
  const chiq = path.resolve(process.argv[3] || xatoBilan('papka ko‘rsatilmagan: node asbob/arxiv.js yig <papka>')); fs.mkdirSync(chiq, { recursive: true });
  const { A, royxat } = hammaYig();
  for (const nom of Object.keys(A).sort()) { fs.writeFileSync(path.join(chiq, nom), A[nom]); console.log((A[nom].length / 1048576).toFixed(1).padStart(6) + ' MB  ' + nom); }
  const kl = kalitMatn(royxat); if (!fs.existsSync(KALIT_F) || fs.readFileSync(KALIT_F, 'utf8') !== kl) xatoBilan('kontent.kalit kontent/ ga yoki arxivlar ro‘yxatiga mos emas: `node asbob/arxiv.js eski` ni ishga tushiring');
  fs.writeFileSync(path.join(chiq, 'arxivlar.txt'), royxat); fs.writeFileSync(path.join(chiq, 'kalit.txt'), kl); console.log(Object.keys(A).length + ' arxiv, ro‘yxat: arxivlar.txt (sha256 ' + sha(Buffer.from(royxat)).slice(0, 16) + '…), belgi: ' + kl.slice(0, 16));
} else if (buyruq === 'tekshir' || buyruq === 'eski') {
  const R = eskiReja(), ortiqcha = fs.readdirSync(ILDIZ).filter(f => /^(darslar(-[0-9a-z-]+)?|rasmlar)\.tar\.gz$/.test(f) && !R[f]); let n = 0, yozildi = [];
  if (ortiqcha.length) xatoBilan('omborda rejada yo‘q arxiv: ' + ortiqcha.join(', '));
  const qismNom = Object.keys(R).filter(f => /^darslar-/.test(f)).sort();
  const yangila = (nom, buf) => { fs.writeFileSync(path.join(ILDIZ, nom), buf); yozildi.push(nom); };
  for (const nom of qismNom.concat('rasmlar.tar.gz')) { // avval bo'laklar: asos arxivi ularning sha256 ini saqlaydi
    const p = path.join(ILDIZ, nom), k = kutilgan(R[nom].dir, R[nom].nomlar), f = fs.existsSync(p) ? farq(arxivIchi(p), k) : ['arxiv yo‘q'];
    if (!f.length) continue;
    if (buyruq === 'eski') yangila(nom, tarYoz(oqi(R[nom].dir, R[nom].nomlar))); else { n++; console.error(nom + ': kontent/ bilan mos emas — ' + f.slice(0, 4).join('; ') + (f.length > 4 ? ' … jami ' + f.length : '')); }
  }
  { const nom = 'darslar.tar.gz', p = path.join(ILDIZ, nom), qismlar = qismNom.map(q => sha(fs.readFileSync(path.join(ILDIZ, q))) + '  ' + q + '\n').join('');
    const k = { ...kutilgan(KD, R[nom].nomlar), 'qismlar.txt': sha(Buffer.from(qismlar)) }, f = fs.existsSync(p) ? farq(arxivIchi(p), k) : ['arxiv yo‘q'];
    if (f.length) { if (buyruq === 'eski') yangila(nom, tarYoz(oqi(KD, R[nom].nomlar).concat({ nom: 'qismlar.txt', buf: Buffer.from(qismlar) }))); else { n++; console.error(nom + ': kontent/ bilan mos emas — ' + f.slice(0, 4).join('; ')); } } }
  { const kl = kalitMatn(hammaYig().royxat), bor = fs.existsSync(KALIT_F) ? fs.readFileSync(KALIT_F, 'utf8') : '';
    if (bor !== kl) { if (buyruq === 'eski') { fs.writeFileSync(KALIT_F, kl); yozildi.push('kontent.kalit'); } else { n++; console.error('kontent.kalit: kontent/ ga yoki arxivlar ro‘yxatiga mos emas'); } } }
  if (buyruq === 'eski') console.log(yozildi.length ? 'yangilandi: ' + yozildi.join(', ') : 'ombordagi arxivlar kontent/ ga mos — hech narsa yozilmadi');
  else if (n) { console.error('Tahrir kontent/ da qilinadi; keyin `node asbob/arxiv.js eski` va natijani birga yuklang.'); process.exit(1); }
  else console.log(`ombordagi ${Object.keys(R).length} arxiv kontent/ bilan aynan bir xil (${yur(KA).length} + ${yur(KD).length} fayl)`);
} else if (buyruq === 'och') {
  if (fs.existsSync(K)) xatoBilan('kontent/ allaqachon bor');
  fs.mkdirSync(KA, { recursive: true }); fs.mkdirSync(KD, { recursive: true });
  execFileSync('tar', ['xzf', path.join(ILDIZ, 'rasmlar.tar.gz'), '-C', KA]);
  for (const f of fs.readdirSync(ILDIZ).filter(f => /^darslar(-[0-9a-z-]+)?\.tar\.gz$/.test(f)).sort()) execFileSync('tar', ['xzf', path.join(ILDIZ, f), '-C', KD]);
  fs.rmSync(path.join(KD, 'qismlar.txt'), { force: true });
  console.log(`ochildi: kontent/a ${yur(KA).length} fayl, kontent/darslar ${yur(KD).length} fayl`);
} else { console.log('node asbob/arxiv.js yig <papka> | eski | tekshir | och'); process.exit(1); }
