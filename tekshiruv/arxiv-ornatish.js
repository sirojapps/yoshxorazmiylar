#!/usr/bin/env node
// ARXIVLARNI FAYLLARDAN YIG'ISH VA O'RNATISH SINOVI (01.12.2026). Darslar, rasmlar, ovozlar va kabinet sahifalari omborda alohida fayllarda
// (kontent/); arxivni asbob/arxiv.js yig'adi; serverdagi o'rnatuvchi (install.sh) uni Releases dan, yig'indisini tekshirib oladi.
// Bu sinov install.sh ichidagi haqiqiy funksiyalarni (royxat_holat, olish, tar_toza, arxiv_tayyorla, put_darslar, put_rasmlar) ajratib oladi,
// GitHub manzillarini soxta serverga almashtiradi va vaqtinchalik papkaga o'rnatib ko'radi:
//   1) fayllardan yig'ilgan arxivlar o'rnatilgach saytdagi fayllar kontent/ bilan AYNAN bir xil (hech narsa yo'qolmaydi, o'zgarmaydi);
//   2) o'zgarmagan bo'lsa qayta o'rnatilmaydi;  3) yig'indisi mos kelmagan arxiv o'rnatilmaydi, sayt eski holida qoladi;
//   4) ro'yxat hali tayyor bo'lmasa hech narsaga tegilmaydi;  5) eski tartib (arxiv shoxning o'zida) ham ishlayveradi va natijasi bir xil.
//   node tekshiruv/arxiv-ornatish.js
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), http = require('node:http'), crypto = require('node:crypto'), { execFileSync, execFile } = require('node:child_process');
const ROOT = path.join(__dirname, '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-arxiv-orn-'));
let xato = 0; const ok = (sh, n) => { if (sh) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const ins = fs.readFileSync(path.join(ROOT, 'install.sh'), 'utf8');
const fn = nom => { const a = ins.indexOf('\n' + nom + '(){'); if (a < 0) throw new Error('install.sh da funksiya topilmadi: ' + nom); const m = /; \}\n(?=\S)/.exec(ins.slice(a)); return ins.slice(a + 1, a + m.index + 4); };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const yur = (dir, old = '') => fs.readdirSync(path.join(dir, old), { withFileTypes: true }).flatMap(e => { const p = old ? old + '/' + e.name : e.name; return e.isDirectory() ? yur(dir, p) : [p]; }).sort();
const S = { kalit: true, royxat: true, buz: '', soxta: '', log: [] };
(async () => {
  let srv;
  try {
    console.log('1. Yig‘ish');
    const REL = path.join(D, 'rel'); execFileSync(process.execPath, [path.join(ROOT, 'asbob', 'arxiv.js'), 'yig', REL], { stdio: 'pipe' });
    // eski tartib (arxiv shoxning o'zida) sinovi uchun: ombordagi eski arxivlar 02.12 da olib tashlangan, shu tartibdagi arxivlar shu yerda yig'iladi
    const ESKI = path.join(D, 'eski'), KA = path.join(ROOT, 'kontent', 'a'); fs.mkdirSync(ESKI); for (const n of fs.readdirSync(REL).filter(n => /^darslar.*\.tar\.gz$/.test(n))) fs.copyFileSync(path.join(REL, n), path.join(ESKI, n));
    execFileSync('tar', ['-czf', path.join(ESKI, 'rasmlar.tar.gz'), '-C', KA, ...fs.readdirSync(KA).sort()]);
    const KF = fs.readFileSync(path.join(ROOT, 'kontent.kalit'), 'utf8'), kalit = KF.split('\n')[0], msha = (/^([0-9a-f]{64})  arxivlar\.txt$/m.exec(KF) || [])[1] || '', royxat = fs.readFileSync(path.join(REL, 'arxivlar.txt'), 'utf8').trim().split('\n').map(l => l.split('  '));
    ok(/^[0-9a-f]{64}$/.test(kalit) && fs.readFileSync(path.join(REL, 'kalit.txt'), 'utf8') === KF, 'kontent.kalit kontent/ mazmuniga mos');
    ok(msha && msha === sha(fs.readFileSync(path.join(REL, 'arxivlar.txt'))), 'arxivlar ro‘yxatining sha256 i commitdagi kontent.kalit da yozilgan (ro‘yxat commitga bog‘langan)');
    // soxta ro'yxat: hujumchi Releases dagi ro'yxatni va bitta arxivni almashtirgan — ichki yig'indilari o'zaro mos, lekin commitdagi qiymatga mos emas
    const SOXTA = path.join(D, 'soxta'); fs.mkdirSync(SOXTA); const sxA = Buffer.concat([fs.readFileSync(path.join(REL, 'rasmlar.tar.gz')), Buffer.alloc(0)]), sxNom = 'rasmlar.tar.gz';
    execFileSync('bash', ['-c', 'mkdir -p "$1/x/k" && echo "<script>soxta</script>" > "$1/x/k/ceo.html" && tar -czf "$1/' + sxNom + '" -C "$1/x" k', 'x', SOXTA]);
    const sxH = sha(fs.readFileSync(path.join(SOXTA, sxNom))), sxRoyxat = royxat.map(([h, n]) => (n === sxNom ? sxH : h) + '  ' + n + '\n').join('');
    ok(royxat.length >= 4 && royxat.every(([h, n]) => sha(fs.readFileSync(path.join(REL, n))) === h) && ['darslar.tar.gz', 'rasmlar.tar.gz', 'rasmlar-tk.tar.gz'].every(n => royxat.some(r => r[1] === n)), royxat.length + ' arxiv yig‘ildi, ro‘yxatdagi yig‘indilar mos');
    const REL2 = path.join(D, 'rel2'); execFileSync(process.execPath, [path.join(ROOT, 'asbob', 'arxiv.js'), 'yig', REL2], { stdio: 'pipe' });
    ok(fs.readFileSync(path.join(REL2, 'arxivlar.txt'), 'utf8') === fs.readFileSync(path.join(REL, 'arxivlar.txt'), 'utf8'), 'ikkinchi marta yig‘ilganda arxivlar aynan bir xil (natija takrorlanadi)');
    const katta = royxat.map(([, n]) => [n, fs.statSync(path.join(REL, n)).size]).filter(x => x[1] > 95 * 1048576);
    ok(!katta.length, 'har arxiv 95 MB dan kichik');

    srv = http.createServer((q, r) => { const u = q.url.split('?')[0], [, tur, a, b] = u.split('/'); S.log.push(u);
      const ber = f => { if (!fs.existsSync(f)) { r.writeHead(404); return r.end('yoq'); } let buf = fs.readFileSync(f); if (S.buz && u.endsWith(S.buz)) buf = Buffer.concat([buf.subarray(0, buf.length - 20), Buffer.alloc(20, 7)]); r.writeHead(200); r.end(buf); };
      if (tur === 'rel') { if (a === 'arxivlar-' + msha.slice(0, 16) + '.txt') { if (S.soxta === 'royxat') { r.writeHead(200); return r.end(sxRoyxat); } return S.royxat ? ber(path.join(REL, 'arxivlar.txt')) : (r.writeHead(404), r.end('yoq')); }
        if (a === sxH.slice(0, 16) + '.' + sxNom) return ber(path.join(SOXTA, sxNom)); const x = royxat.find(([h, n]) => a === h.slice(0, 16) + '.' + n); return x ? ber(path.join(REL, x[1])) : (r.writeHead(404), r.end('yoq')); }
      if (tur === 'raw') { if (b === 'kontent.kalit') { if (a === 'main' && S.soxta === 'birqator') { r.writeHead(200); return r.end(kalit + '\n'); } return a === 'main' && S.kalit ? ber(path.join(ROOT, 'kontent.kalit')) : (r.writeHead(404), r.end('yoq')); } if (/^(darslar(-[0-9a-z-]+)?|rasmlar)\.tar\.gz$/.test(b)) return ber(path.join(ESKI, b)); }
      r.writeHead(404); r.end('yoq'); });
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); const P = srv.address().port;
    const fns = ['royxat_sha', 'royxat_tasdiq', 'royxat_holat', 'olish', 'tar_toza', 'arxiv_tayyorla', 'put_darslar', 'put_rasmlar'].map(fn).join('\n').replaceAll('--retry 3 --retry-delay 5', '--retry 0');
    // $1 = sayt papkasi, $2 = p (shox «chiqarish»: bu sinovda eski tartib) | t (shox «main»: yangi tartib)
    fs.writeFileSync(path.join(D, 'orn.sh'), `set -euo pipefail\nREPO=http://127.0.0.1:${P}/raw/chiqarish; REPO_T=http://127.0.0.1:${P}/raw/main; REL=http://127.0.0.1:${P}/rel; TS=1; MODE=update\nW=$(mktemp -d "${D}/ish.XXXXXX"); mkdir -p "$W/p/q" "$W/t/q"\n${fns}\nmkdir -p "$1/public"\narxiv_tayyorla "$2"\nput_darslar "$1/public" sinov "$1/.darslar.tgz" "$2"\nput_rasmlar "$1/public" sinov "$1/.rasmlar.tgz" "$2"\nrm -rf "$W"\n`);
    const orn = (sayt, tur, env) => new Promise((ha, yoq) => { S.log = []; execFile('bash', [path.join(D, 'orn.sh'), path.join(D, sayt), tur], { timeout: 300000, env: { ...process.env, YX_P: '', YX_T: '', ...env } }, (e, o, er) => e ? yoq(new Error(String(er || e.message).slice(-600))) : ha(String(o))); });
    const teng = (sayt) => { // saytdagi fayllar kontent/ bilan aynan bir xilmi
      const a = path.join(D, sayt, 'public', 'a'), d = path.join(D, sayt, 'public', 'darslar'), ka = path.join(ROOT, 'kontent', 'a'), kd = path.join(ROOT, 'kontent', 'darslar'), far = [];
      const sol = (bor, kerak, qoshimcha) => { const B = yur(bor).filter(f => !qoshimcha.includes(f)), K = yur(kerak); if (B.join('\n') !== K.join('\n')) far.push('ro‘yxat farq qiladi: ' + B.length + ' / ' + K.length); else for (const f of K) if (!fs.readFileSync(path.join(bor, f)).equals(fs.readFileSync(path.join(kerak, f)))) far.push(f); };
      if (!fs.existsSync(a) || !fs.existsSync(d)) return ['papka yo‘q']; sol(a, ka, []); sol(d, kd, ['qismlar.txt', '.bolak-ok']); return far; };

    console.log('2. Yangi tartib: arxivlar fayllardan yig‘ilgan, Releases dan olinadi');
    let o = await orn('yangi', 't'); let f = teng('yangi');
    ok(/Mavzu darslari o'rnatildi/.test(o) && /Rasmlar yangilandi/.test(o) && !f.length, 'o‘rnatildi: saytdagi ' + (yur(path.join(D, 'yangi/public/a')).length + yur(path.join(D, 'yangi/public/darslar')).length - 2) + ' fayl kontent/ bilan aynan bir xil' + (f.length ? ' — ' + f.slice(0, 3).join(', ') : ''));
    ok(!S.log.some(u => u.startsWith('/raw/') && /tar\.gz$/.test(u)) && S.log.filter(u => u.startsWith('/rel/')).length === royxat.length + 1, 'arxivlar ombor shoxidan so‘ralmadi: hammasi Releases dan (' + S.log.filter(u => u.startsWith('/rel/')).length + ' so‘rov)');
    const d61 = yur(path.join(D, 'yangi/public/darslar')).filter(x => /^[0-9][0-9A-Za-z]+\.html$/.test(x)).length;
    ok(d61 === 61 && fs.existsSync(path.join(D, 'yangi/public/a/k/ceo.html')) && fs.readdirSync(path.join(D, 'yangi/public/a/k/tk')).filter(x => x.endsWith('-qoliplar.html')).length === 61, '61 dars, 61 darsning qoliplari va kabinet sahifalari joyida');
    // O'rnatuvchi qo'ygan joy va server o'qiydigan joy BITTA bo'lishi shart (01.12.2026: server public/k dan qidirgan, o'rnatuvchi public/a/k ga
    // qo'ygan — haqiqiy saytda hech bir dars misollar bazasiga ulanmagan, avtomatik sinovlar esa fayllarni o'zi «to'g'ri» joyga qo'ygani uchun sezmagan).
    // Shuning uchun bu yerda server aynan o'rnatuvchi yaratgan papka ustida ishga tushiriladi.
    { const { execFileSync: efs } = require('child_process');
      const j = JSON.parse(efs(process.execPath, ['--no-warnings', '-e', `const m=require(${JSON.stringify(path.join(ROOT, 'src/server/18-mashq-test'))}),y=require(${JSON.stringify(path.join(ROOT, 'src/server/16-oquv-yoli'))}),fs=require('fs'),path=require('path');const d=fs.readdirSync(path.join(process.env.YX_ILDIZ,'public','darslar')).map(f=>(/^([0-9][0-9A-Za-z]{1,11})\\.html$/.exec(f)||[])[1]).filter(Boolean);process.stdout.write('\\n@@'+JSON.stringify({dars:d.length,uzilgan:d.filter(k=>!m.mqBor(k)),yol:[2,3,4].filter(g=>!y.yolMavzu(g))}));process.exit(0)`],
        { env: { ...process.env, YX_ILDIZ: path.join(D, 'yangi'), DATA_DIR: path.join(D, 'yangi-data'), NO_BOT: '1', YX_TEST: '1' }, timeout: 120000 }).toString().split('\n@@').pop());
      ok(j.dars === 61 && !j.uzilgan.length, 'o‘rnatilgan saytda server 61 darsning hammasini misollar bazasiga ulangan deb ko‘radi' + (j.uzilgan.length ? ' — ulanmagan: ' + j.uzilgan.slice(0, 8).join(', ') : ''));
      ok(!j.yol.length, 'o‘rnatilgan saytda server o‘quv yo‘li mavzularini topadi (2–4-sinf)' + (j.yol.length ? ' — topilmadi: ' + j.yol.join(', ') + '-sinf' : '')); }
    o = await orn('yangi', 't'); ok(!/o'rnatildi|yangilandi/.test(o), 'o‘zgarmagan bo‘lsa qayta o‘rnatilmaydi');

    console.log('3. Buzilgan yoki hali tayyor bo‘lmagan arxiv');
    const belgi = path.join(D, 'yangi/public/a/k/BELGI'); fs.writeFileSync(belgi, 'eski holat'); fs.rmSync(path.join(D, 'yangi/.rasmlar.tgz.tk')); S.buz = 'rasmlar-tk.tar.gz';
    o = await orn('yangi', 't'); ok(!/Rasmlar yangilandi/.test(o) && fs.existsSync(belgi), 'yig‘indisi mos kelmagan arxiv o‘rnatilmadi: sayt eski holida qoldi');
    S.buz = ''; o = await orn('yangi', 't'); ok(/Rasmlar yangilandi/.test(o) && !fs.existsSync(belgi) && !teng('yangi').length, 'arxiv to‘g‘ri kelgach o‘rnatildi');
    S.royxat = false; o = await orn('kutish', 't');
    ok(!fs.existsSync(path.join(D, 'kutish/public/a')) && !fs.existsSync(path.join(D, 'kutish/public/darslar')) && !S.log.some(u => /tar\.gz$/.test(u)), 'ro‘yxat hali tayyor emas: hech narsa o‘rnatilmadi, eski arxivga ham qaytilmadi');
    S.royxat = true;
    console.log('3b. Ro‘yxat commitga bog‘langan (salbiy sinovlar)');
    S.soxta = 'royxat'; o = await orn('soxta1', 't');
    ok(!fs.existsSync(path.join(D, 'soxta1/public/a')) && !fs.existsSync(path.join(D, 'soxta1/public/darslar')) && !S.log.some(u => /tar\.gz$/.test(u)), 'SALBIY: Releases dagi ro‘yxat almashtirilgan (ichki yig‘indilari o‘zaro mos): commitdagi sha256 ga mos emas — hech narsa o‘rnatilmadi, birorta arxiv yuklanmadi');
    S.buz = ''; fs.writeFileSync(path.join(D, 'yangi/public/a/k/BELGI'), 'eski holat'); fs.rmSync(path.join(D, 'yangi/.rasmlar.tgz'), { force: true }); o = await orn('yangi', 't');
    ok(fs.existsSync(path.join(D, 'yangi/public/a/k/BELGI')) && !/soxta/.test(fs.readFileSync(path.join(D, 'yangi/public/a/k/ceo.html'), 'utf8')), 'SALBIY: ishlab turgan saytga soxta ro‘yxat bilan soxta sahifa o‘rnatilmadi (sayt eski holida)');
    S.soxta = 'birqator'; o = await orn('soxta2', 't');
    ok(!fs.existsSync(path.join(D, 'soxta2/public/a')) && !S.log.some(u => /tar\.gz$/.test(u)), 'SALBIY: commitdagi kontent.kalit da ro‘yxat yig‘indisi yo‘q — ro‘yxat qabul qilinmaydi, eski tartibga ham qaytilmaydi');
    S.soxta = ''; o = await orn('yangi', 't'); ok(/Rasmlar yangilandi/.test(o) && !fs.existsSync(path.join(D, 'yangi/public/a/k/BELGI')) && !teng('yangi').length, 'haqiqiy ro‘yxat bilan yana o‘rnatiladi');
    { const YS = path.join(D, 'ys'); fs.mkdirSync(YS); fs.copyFileSync(path.join(ROOT, 'kontent.kalit'), path.join(YS, 'kontent.kalit')); fs.writeFileSync(path.join(YS, 'arxivlar.txt'), sxRoyxat); fs.copyFileSync(path.join(SOXTA, sxNom), path.join(YS, sxNom));
      o = await orn('soxta3', 't', { YX_T: YS }); ok(!fs.existsSync(path.join(D, 'soxta3/public/a')), 'SALBIY: yangilovchi papkasidagi ro‘yxat commitdagi qiymatga mos bo‘lmasa — o‘rnatilmaydi'); }
    const YT = path.join(D, 'yt'); fs.mkdirSync(YT); fs.copyFileSync(path.join(ROOT, 'kontent.kalit'), path.join(YT, 'kontent.kalit'));
    o = await orn('yt-sayt', 't', { YX_T: YT }); ok(!fs.existsSync(path.join(D, 'yt-sayt/public/a')), 'yangilovchi ro‘yxatni olmagan bo‘lsa (faqat belgi bor) — o‘rnatilmaydi');
    fs.copyFileSync(path.join(REL, 'arxivlar.txt'), path.join(YT, 'arxivlar.txt')); for (const n of ['darslar.tar.gz', 'rasmlar.tar.gz', 'rasmlar-tk.tar.gz']) fs.copyFileSync(path.join(REL, n), path.join(YT, n));
    o = await orn('yt-sayt', 't', { YX_T: YT }); ok(!teng('yt-sayt').length && S.log.filter(u => u.startsWith('/rel/')).length === royxat.length - 3, 'yangilovchi olib qo‘ygan arxivlar ishlatiladi; faqat dars bo‘laklari Releases dan olinadi');

    console.log('4. Eski tartib (arxiv shoxning o‘zida) ham ishlaydi');
    o = await orn('eski', 'p'); f = teng('eski');
    ok(/Mavzu darslari o'rnatildi/.test(o) && /Rasmlar yangilandi/.test(o) && !f.length && !S.log.some(u => u.startsWith('/rel/')), 'shoxda kontent.kalit yo‘q: arxivlar shoxdan olindi, natija kontent/ bilan aynan bir xil' + (f.length ? ' — ' + f.slice(0, 3).join(', ') : ''));
    o = await orn('eski', 'p'); ok(!/o'rnatildi|yangilandi/.test(o), 'eski tartibda ham o‘zgarmagan bo‘lsa qayta o‘rnatilmaydi');
    o = await orn('eski', 't'); ok(/Rasmlar yangilandi/.test(o) && !teng('eski').length && fs.existsSync(path.join(D, 'eski/.rasmlar.tgz.tk')), 'eski tartibdan yangisiga o‘tish: sayt fayllari o‘zgarmaydi');
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + (e && e.message || e)); }
  finally { try { srv && srv.close(); } catch { } fs.rmSync(D, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
