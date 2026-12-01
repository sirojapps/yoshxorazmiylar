// ASOSIY SAYTGA AVTOMATIK CHIQISH YO'QLIGI (01.12.2026, Siroj: «asosiy saytga avtomatik chiqish imkoni yo'qligini tekshir»).
// Bu sinov hech narsani chiqarmaydi — faqat ombordagi sozlama fayllarini o'qiydi va qulflar joyidaligini tekshiradi:
//  1) main ga yuklash faqat tekshiruvni ishga tushiradi; `chiqarish` branchiga yozadigan ish faqat qo'lda («Run workflow») boshlanadi;
//  2) yozish huquqi faqat o'sha bitta ishda; boshqa hech bir avtomatik ish omborga yoza olmaydi;
//  3) jadval bo'yicha (schedule) ishlaydigan birorta ish chiqarmaydi;
//  4) serverdagi yangilovchi asosiy saytni FAQAT `chiqarish` dan, sinov saytini FAQAT `main` dan oladi; ikkalasi bir-biriga aralashmaydi.
//   node tekshiruv/chiqarish.js
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), WF = path.join(ROOT, '.github', 'workflows');
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const izohsiz = s => s.split('\n').map(l => l.replace(/(^|\s)#.*$/, '')).join('\n');
const fayllar = fs.readdirSync(WF).filter(f => /\.ya?ml$/.test(f));
// ishlarni ajratish: "jobs:" dan keyin 2 bo'shliq bilan boshlanadigan nomlar
const ishlar = s => { const j = s.slice(s.indexOf('\njobs:') + 6), o = {}; let nom = null; for (const l of j.split('\n')) { const m = /^ {2}([A-Za-z0-9_-]+):\s*$/.exec(l); if (m) { nom = m[1]; o[nom] = ''; } else if (nom) o[nom] += l + '\n'; } return o; };
const bosh = s => s.slice(0, s.indexOf('\njobs:'));
let yozuvchi = [];
for (const f of fayllar) {
  const s = izohsiz(fs.readFileSync(path.join(WF, f), 'utf8')), I = ishlar(s);
  ok(/permissions:\s*\n\s+contents:\s*read\b/.test(bosh(s)), `${f}: umumiy huquq — faqat o‘qish`);
  ok(!/pull_request_target|workflow_run|repository_dispatch/.test(bosh(s)), `${f}: tashqaridan boshlanadigan xavfli turtki yo‘q`);
  for (const [nom, t] of Object.entries(I)) {
    const yozadi = /contents:\s*write/.test(t) || /git\s+push/.test(t) || /refs\/heads\/chiqarish/.test(t);
    if (yozadi) yozuvchi.push({ f, nom, t });
    if (/schedule:/.test(bosh(s))) ok(!yozadi, `${f} → ${nom}: jadval bo‘yicha ishlaydigan ish omborga yozmaydi`);
  }
}
ok(yozuvchi.length === 1 && yozuvchi[0].f === 'chiqarish.yml' && yozuvchi[0].nom === 'chiqar', 'omborga yoza oladigan ish — faqat bitta (chiqarish.yml → chiqar)' + (yozuvchi.length !== 1 ? ': ' + yozuvchi.map(y => y.f + '→' + y.nom).join(', ') : ''));
const S = izohsiz(fs.readFileSync(path.join(WF, 'chiqarish.yml'), 'utf8')), I = ishlar(S), C = I.chiqar || '', T = I.tekshir || '';
ok(/\n\s+push:\s*\n\s+branches:\s*\[main\]/.test(bosh(S)) && /workflow_dispatch:/.test(bosh(S)) && !/schedule:/.test(bosh(S)), 'turtkilar: main ga yuklash (faqat tekshiruv) va qo‘lda boshlash; jadval yo‘q');
ok(/^\s*if:\s*github\.event_name == 'workflow_dispatch' && github\.ref == 'refs\/heads\/main'\s*$/m.test(C), 'chiqarish ishi faqat qo‘lda va faqat main dan boshlanadi (if sharti)');
ok(/^\s*needs:\s*tekshir\s*$/m.test(C), 'chiqarishdan oldin tekshiruv o‘tishi shart (needs: tekshir)');
ok(/^\s*environment:\s*asosiy\s*$/m.test(C), 'chiqarish «asosiy» muhitida (GitHub da qo‘shimcha tasdiq qo‘yish mumkin)');
ok(/"\$GITHUB_EVENT_NAME" != workflow_dispatch[^\n]*exit 1/.test(C) && /"\$GITHUB_REF" != refs\/heads\/main[^\n]*exit 1/.test(C), 'buyruqning ichida ham ikkinchi qulf: qo‘lda emas yoki main emas bo‘lsa to‘xtaydi');
ok(/merge-base --is-ancestor "\$GITHUB_SHA" origin\/main/.test(C) && /merge-base --is-ancestor origin\/chiqarish "\$GITHUB_SHA"/.test(C), 'faqat main dagi commit, faqat oldinga (orqaga qaytarib yozilmaydi)');
const push = [...C.matchAll(/git\s+push[^\n]*/g)].map(m => m[0]);
ok(push.length === 1 && /git push origin "\$GITHUB_SHA:refs\/heads\/chiqarish"\s*$/.test(push[0]) && !/--force|-f\b|\+/.test(push[0]), 'bitta yozish buyrug‘i: tekshirilgan commit → chiqarish (majburlashsiz)');
ok(!/contents:\s*write/.test(T) && !/git\s+push/.test(T) && !/secrets\./.test(T), 'tekshiruv ishi hech narsa yozmaydi va sir ishlatmaydi');
ok(!/secrets\.|ssh |scp |rsync /.test(S), 'GitHub serverga o‘zi ulanmaydi (kalit ham, ssh ham yo‘q) — server o‘zi olib ketadi');
// server tomoni
const N = fs.readFileSync(path.join(ROOT, 'install.sh'), 'utf8');
ok(/^REPO="\$REPO_BASE\/chiqarish"/m.test(N) && /^REPO_T="\$REPO_BASE\/main"/m.test(N), 'o‘rnatuvchi: asosiy sayt — chiqarish, sinov sayti — main');
ok(/^SP=\$\(sha chiqarish\); ST=\$\(sha main\)/m.test(N) && /else RP=chiqarish; RT=main; fi/.test(N), 'yangilovchi: asosiy sayt commit raqami chiqarish dan, sinov sayti main dan');
const g = [...N.matchAll(/\bg \$(R[PT]) ([A-Za-z0-9_.-]+) ([pti])/g)].map(m => m.slice(1));
ok(g.length >= 8 && g.every(([r, , q]) => (q === 't') === (r === 'RT')), 'yangilovchi: asosiy sayt papkasiga main dan birorta fayl olinmaydi (' + g.length + ' ta yuklash tekshirildi)');
ok(g.filter(([, , q]) => q === 'p').map(x => x[1]).sort().join() === 'darslar.tar.gz,index.html,rasmlar.tar.gz,server.js', 'asosiy sayt fayllari: server.js, index.html, darslar va rasmlar arxivi — hammasi chiqarish dan');
ok(!/git\s+(pull|clone|fetch)/.test(N.split('\n').filter(l => !/^\s*#/.test(l)).join('\n')), 'serverda git ishlatilmaydi (branchni almashtirib yuborish yo‘li yo‘q)');
// ombordagi boshqa joylar: main dan chiqarish ga yozadigan skript yo'q
const skr = ['asbob', 'tekshiruv'].flatMap(d => fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter(f => /\.(js|sh|py)$/.test(f)).map(f => path.join(d, f)) : []);
const yomon = skr.filter(f => f !== path.join('tekshiruv', 'chiqarish.js') && /git\s+push|refs\/heads\/chiqarish/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
ok(yomon.length === 0, 'ombordagi yordamchi skriptlarning birortasi chiqarish ga yozmaydi' + (yomon.length ? ': ' + yomon.join(', ') : ''));
console.log(xato ? `NATIJA: ${xato} ta xato` : 'NATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
