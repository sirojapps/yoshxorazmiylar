// SERVERDAGI AVTOMATIK YANGILOVCHI SINOVI (29.11.2026, AUDIT Y5). install.sh ichidagi yx-update skripti olinadi,
// yo'llari vaqtinchalik papkaga, GitHub manzillari soxta serverga almashtiriladi va ishga tushiriladi:
//  1) commit o'zgarmagan bo'lsa katta fayllar YUKLANMAYDI (faqat ikki kichik so'rov);
//  2) yangi commit bo'lsa fayllar shu commit raqami bilan olinadi va o'rnatuvchi chaqiriladi;
//  3) fayl yarim yo'lda uzilsa — hech narsa o'rnatilmaydi, keyingi safar yana urinadi;
//  4) o'rnatish xato bo'lsa sayt papkasiga xabar fayli yoziladi (sayt uni CEO'ga yuboradi);
//  5) GitHub so'rovi ishlamasa eski usulda (branch nomi bilan) ishlaydi.
//   node tekshiruv/yangilanish.js
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), http = require('node:http'), { execFile } = require('node:child_process');
const ROOT = path.join(__dirname, '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-upd-'));
let xato = 0; const ok = (sh, n) => { if (sh) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const ins = fs.readFileSync(path.join(ROOT, 'install.sh'), 'utf8');
const m = /cat > \/usr\/local\/bin\/yx-update\.new <<'UPD'\n([\s\S]*?)\nUPD\n/.exec(ins); if (!m) { console.log('XATO: yx-update topilmadi'); process.exit(1); }
const S = { sha: { chiqarish: 'a'.repeat(40), main: 'b'.repeat(40) }, apiYoq: false, uzil: '', log: [], kalit: '', royxat: true, buz: '', soxta: false };
const crypto = require('node:crypto'), sha256 = s => crypto.createHash('sha256').update(s).digest('hex'), AR = ['darslar.tar.gz', 'rasmlar.tar.gz', 'rasmlar-tk.tar.gz'], ichi = n => 'ARXIV ' + n + ' ' + S.kalit + '\n', royxatM = () => AR.map(n => sha256(ichi(n)) + '  ' + n + '\n').join(''), soxtaM = () => AR.map(n => sha256('SOXTA ' + n) + '  ' + n + '\n').join('');
const FILES = ['server.js', 'index.html', 'darslar.tar.gz', 'rasmlar.tar.gz', 'install.sh', 'test-server.js', 'test-index.html'];
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0]; S.log.push(u);
  if (u.startsWith('/api/')) { if (S.apiYoq) { r.writeHead(403); return r.end('rate limit'); } const b = u.split('/').pop(); r.writeHead(200); return r.end(S.sha[b] || ''); }
  const [, ref, f] = u.split('/');
  // yangi tartib: shoxda kontent.kalit bor; arxivlar va ularning ro'yxati «Releases» da (/rel/)
  if (f === 'kontent.kalit') { if (!S.kalit) { r.writeHead(404); return r.end('yoq'); } r.writeHead(200); return r.end(S.kalit + '\n' + sha256(royxatM()) + '  arxivlar.txt\n'); } // 2-qator: ro'yxatning sha256 i (commitga bog'lash)
  if (ref === 'rel') { const n = AR.find(n => f === sha256(ichi(n)).slice(0, 16) + '.' + n);
    if (f === 'arxivlar-' + sha256(royxatM()).slice(0, 16) + '.txt' && S.royxat) { r.writeHead(200); return r.end(S.soxta ? soxtaM() : royxatM()); }
    { const sx = AR.find(n => f === sha256('SOXTA ' + n).slice(0, 16) + '.' + n); if (sx) { r.writeHead(200); return r.end('SOXTA ' + sx); } }
    if (n) { r.writeHead(200); return r.end(S.buz === n ? 'BUZILGAN' : ichi(n)); }
    r.writeHead(404); return r.end('yoq'); }
  if (f === S.uzil) { r.writeHead(200, { 'Content-Length': 1000 }); r.write('yarim'); return r.destroy(); }
  r.writeHead(200); r.end(f === 'install.sh' ? 'ORNATUVCHI' : `${f} @ ${ref}\n`);
});
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const P = srv.address().port;
  try {
    for (const d of ['opt/yx/data', 'opt/yx/public', 'opt/yx-test/public', 'var/lib', 'var/log', 'run', 'lib']) fs.mkdirSync(path.join(D, d), { recursive: true });
    // soxta o'rnatuvchi: chaqirilganini va qaysi fayllar bilan chaqirilganini yozadi; ORN_XATO bo'lsa xato bilan tugaydi
    fs.writeFileSync(path.join(D, 'lib/install.sh'), `echo "ORN chaqirildi: $(cat "$YX_P/server.js")"; [ -f "${D}/xato" ] && { echo "nginx: sinov xatosi"; exit 1; }; cp "$YX_P/server.js" "${D}/opt/yx/server.js"; cp "$YX_P/index.html" "${D}/opt/yx/public/index.html"; exit 0\n`);
    let sc = m[1].replaceAll('/usr/local/lib/yx/install.sh', D + '/lib/install.sh').replaceAll('/var/lib/', D + '/var/lib/').replaceAll('/var/log/', D + '/var/log/')
      .replaceAll('/run/', D + '/run/').replaceAll('/opt/yx', D + '/opt/yx')
      .replace('https://raw.githubusercontent.com/sirojapps/yoshxorazmiylar', `http://127.0.0.1:${P}`).replace('https://api.github.com/repos/sirojapps/yoshxorazmiylar/commits/', `http://127.0.0.1:${P}/api/`)
      .replace('https://github.com/sirojapps/yoshxorazmiylar/releases/download/arxiv', `http://127.0.0.1:${P}/rel`)
      .replaceAll('--retry-delay 10', '--retry-delay 0').replaceAll('--retry 3', '--retry 1');
    ok(!/https:\/\//.test(sc.replace(/#.*$/gm, '')), 'sinovda haqiqiy GitHub manziliga murojaat qolmadi');
    fs.writeFileSync(path.join(D, 'upd.sh'), sc);
    const run = () => new Promise((ok2, no) => { S.log = []; execFile('bash', [path.join(D, 'upd.sh')], { timeout: 120000 }, (e, o, er) => e && e.code !== 0 ? no(Object.assign(e, { stderr: er })) : ok2(S.log)); }); // server shu jarayonda: kutish asinxron bo'lishi shart
    const jurnal = () => { try { return fs.readFileSync(path.join(D, 'var/log/yx-update.log'), 'utf8'); } catch { return ''; } };
    const XF = path.join(D, 'opt/yx/data/yangilanish-xato');

    let l = await run(); const kat = l.filter(u => /tar\.gz/.test(u));
    ok(kat.length === 4 && kat.every(u => /\/a{40}\/|\/b{40}\//.test(u)), 'yangi commit: fayllar commit raqami bilan yuklandi');
    ok(fs.readFileSync(path.join(D, 'opt/yx/server.js'), 'utf8').includes('a'.repeat(40)) && /muvaffaqiyatli/.test(jurnal()), 'o‘rnatuvchi chaqirildi va muvaffaqiyatli');
    l = await run(); ok(l.length === 2 && l.every(u => u.startsWith('/api/')), 'commit o‘zgarmagan: faqat 2 ta kichik so‘rov, katta fayl yuklanmadi (' + l.length + ')');
    l = await run(); ok(l.length === 2, 'yana bir marta — yana yuklanmadi');

    S.sha.chiqarish = 'c'.repeat(40); S.uzil = 'rasmlar.tar.gz'; const j0 = jurnal();
    l = await run(); ok(!fs.readFileSync(path.join(D, 'opt/yx/server.js'), 'utf8').includes('c'.repeat(40)) && /to'liq kelmadi/.test(jurnal().slice(j0.length)), 'fayl uzilib keldi: hech narsa o‘rnatilmadi, jurnalga yozildi');
    ok(l.filter(u => u.endsWith('rasmlar.tar.gz') && u.includes('c'.repeat(40))).length >= 2, 'uzilgan fayl qayta yuklab ko‘rildi');
    S.uzil = ''; l = await run(); ok(fs.readFileSync(path.join(D, 'opt/yx/server.js'), 'utf8').includes('c'.repeat(40)), 'keyingi safar o‘zi o‘rnatdi');

    S.sha.chiqarish = 'd'.repeat(40); fs.writeFileSync(path.join(D, 'xato'), '1'); await run();
    const xt = fs.existsSync(XF) ? fs.readFileSync(XF, 'utf8') : '';
    ok(/XATO, eski versiya/.test(jurnal()) && xt.includes('ddddddd') && xt.includes('nginx: sinov xatosi'), 'o‘rnatish xato: CEO uchun xabar fayli yozildi (commit va sabab bilan)');
    l = await run(); ok(l.length === 2, 'xato bergan commit har 5 daqiqada qayta yuklanmaydi');
    fs.unlinkSync(path.join(D, 'xato')); fs.unlinkSync(XF);

    S.apiYoq = true; S.sha.chiqarish = 'e'.repeat(40); l = await run();
    ok(l.some(u => u === '/chiqarish/server.js'), 'GitHub so‘rovi ishlamasa — eski usulda (branch nomi bilan) tekshiradi');

    // ---- YANGI TARTIB: arxivlar ombor shoxidan emas, Releases dan, yig'indisi tekshirilib olinadi
    S.apiYoq = false; S.kalit = sha256('mazmun-1'); S.sha.chiqarish = 'f'.repeat(40); S.sha.main = '1'.repeat(40);
    fs.writeFileSync(path.join(D, 'lib/install.sh'), fs.readFileSync(path.join(D, 'lib/install.sh'), 'utf8').replace('; exit 0\n', `; mkdir -p "${D}/korgan"; cp "$YX_P"/* "${D}/korgan/"; exit 0\n`));
    l = await run(); const rel = l.filter(u => u.startsWith('/rel/')), shox = l.filter(u => /tar\.gz/.test(u) && !u.startsWith('/rel/'));
    ok(rel.length === 8 && shox.length === 0, 'shoxda kontent.kalit bor: arxivlar Releases dan olindi, shoxdan arxiv so‘ralmadi (' + rel.length + ' / ' + shox.length + ')');
    const kor = n => { try { return fs.readFileSync(path.join(D, 'korgan', n), 'utf8'); } catch { return ''; } };
    ok(AR.every(n => kor(n) === ichi(n)) && kor('arxivlar.txt').includes('rasmlar-tk.tar.gz') && fs.readFileSync(path.join(D, 'opt/yx/server.js'), 'utf8').includes('f'.repeat(40)), 'o‘rnatuvchiga uchala arxiv va ro‘yxat yetib bordi, yig‘indisi mos');
    S.kalit = sha256('mazmun-2'); S.royxat = false; S.sha.chiqarish = '2'.repeat(40); const j1 = jurnal();
    l = await run(); ok(!fs.readFileSync(path.join(D, 'opt/yx/server.js'), 'utf8').includes('2'.repeat(40)) && /to'liq kelmadi/.test(jurnal().slice(j1.length)) && !l.some(u => /tar\.gz/.test(u)), 'ro‘yxat hali tayyor emas (GitHub yig‘ib ulgurmagan): hech narsa o‘rnatilmadi, eski arxivga ham qaytilmadi');
    S.royxat = true; S.soxta = true; const j3 = jurnal(); // Releases dagi ro'yxat va arxivlar almashtirilgan: o'zaro mos, lekin commitdagi yig'indiga mos emas
    l = await run(); ok(!fs.readFileSync(path.join(D, 'opt/yx/server.js'), 'utf8').includes('2'.repeat(40)) && /to'liq kelmadi/.test(jurnal().slice(j3.length)) && !l.some(u => /tar\.gz/.test(u)), 'SALBIY: almashtirilgan ro‘yxat (commitdagi sha256 ga mos emas) qabul qilinmadi: birorta arxiv yuklanmadi, hech narsa o‘rnatilmadi');
    S.soxta = false; S.buz = 'rasmlar-tk.tar.gz'; const j2 = jurnal();
    l = await run(); ok(!fs.readFileSync(path.join(D, 'opt/yx/server.js'), 'utf8').includes('2'.repeat(40)) && /to'liq kelmadi/.test(jurnal().slice(j2.length)), 'yig‘indisi mos kelmagan (buzilgan) arxiv qabul qilinmadi');
    S.buz = ''; fs.writeFileSync(path.join(D, 'opt/yx/.rasmlar.tgz.tk'), ichi('rasmlar-tk.tar.gz'));
    l = await run(); ok(fs.readFileSync(path.join(D, 'opt/yx/server.js'), 'utf8').includes('2'.repeat(40)), 'arxiv to‘g‘ri kelgach, keyingi safar o‘zi o‘rnatdi');
    ok(l.filter(u => u.startsWith('/rel/') && u.endsWith('rasmlar-tk.tar.gz')).length === 1, 'serverda saqlangan nusxa o‘sha arxivning o‘zi bo‘lsa, u qayta yuklanmaydi (asosiy sayt uchun yuklanmadi, sinov sayti uchun yuklandi)');
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + (e.stderr ? e.stderr.toString() : e.message)); }
  finally { srv.close(); fs.rmSync(D, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
