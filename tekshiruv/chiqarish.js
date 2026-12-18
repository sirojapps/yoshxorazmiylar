// ASOSIY SAYTGA CHIQISH QULFLARI. 18.12.2026 Siroj qarori: main faqat sinov saytini yangilaydi; asosiy saytga — faqat qo'lda (Run workflow) va Siroj tasdig'i bilan.
// Sinov shuni tekshiradi: chiqarish faqat main dan, faqat tekshiruvdan keyin, faqat oldinga, bitta ish orqali; boshqa hech bir yo'l yo'q.
// Bu sinov hech narsani chiqarmaydi — faqat ombordagi sozlama fayllarini o'qiydi va qulflar joyidaligini tekshiradi:
//  1) `chiqarish` branchiga yozadigan ish faqat main dan, faqat qo'lda («Run workflow») va faqat tekshiruv o'tgach boshlanadi; main ga yuklash uni boshlamaydi;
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
    // arxiv.yml → yig: «Releases» ga arxiv qo'yadi (shuning uchun contents: write), lekin birorta shoxga yozmaydi — pastda alohida tekshiriladi
    if (yozadi && !(f === 'arxiv.yml' && nom === 'yig')) yozuvchi.push({ f, nom, t });
    if (/schedule:/.test(bosh(s))) ok(!yozadi, `${f} → ${nom}: jadval bo‘yicha ishlaydigan ish omborga yozmaydi`);
  }
}
ok(yozuvchi.length === 1 && yozuvchi[0].f === 'chiqarish.yml' && yozuvchi[0].nom === 'chiqar', 'shoxlarga yoza oladigan ish — faqat bitta (chiqarish.yml → chiqar)' + (yozuvchi.length !== 1 ? ': ' + yozuvchi.map(y => y.f + '→' + y.nom).join(', ') : ''));
{ // arxivlarni yig'ish ishi: faqat Releases ga fayl qo'shadi; shoxlarga, `chiqarish` ga va serverga tegmaydi; hech narsani o'chirmaydi
  const A = izohsiz(fs.readFileSync(path.join(WF, 'arxiv.yml'), 'utf8')), Y = ishlar(A).yig || '';
  ok(Object.keys(ishlar(A)).join() === 'yig' && !/\bgit\s+(push|tag|commit)|refs\/heads\/(?!main')|chiqarish|secrets\.|ssh |scp |rsync |curl /.test(A), 'arxiv.yml: shoxlarga yozmaydi, `chiqarish` ni tilga olmaydi, sir ishlatmaydi, serverga ulanmaydi');
  const gh = [...Y.matchAll(/\bgh\s+([a-z]+)\s+([a-z-]+)/g)].map(m => m[1] + ' ' + m[2]);
  ok(gh.length >= 4 && gh.every(x => ['release view', 'release create', 'release upload'].includes(x)) && !/--clobber|release\s+delete|delete-asset/.test(Y), 'arxiv.yml: faqat Releases ni ko‘radi va unga yangi fayl qo‘shadi (o‘chirish va ustidan yozish yo‘q)');
  ok(/^\s*if:\s*github\.ref == 'refs\/heads\/main'\s*$/m.test(Y) && /node asbob\/arxiv\.js yig /.test(Y), 'arxiv.yml: faqat main dan, arxivni asbob/arxiv.js yig‘adi');
}
const S = izohsiz(fs.readFileSync(path.join(WF, 'chiqarish.yml'), 'utf8')), I = ishlar(S), C = I.chiqar || '', T = I.tekshir || '';
ok(/\n\s+push:\s*\n\s+branches:\s*\[main\]/.test(bosh(S)) && /workflow_dispatch:/.test(bosh(S)) && !/schedule:/.test(bosh(S)), 'turtkilar: faqat main ga yuklash va qo‘lda boshlash; jadval yo‘q');
ok(/^\s*if:\s*github\.ref == 'refs\/heads\/main' && github\.event_name == 'workflow_dispatch'\s*$/m.test(C) && !/event_name == 'push'/.test(C), 'chiqarish ishi faqat main dan va faqat qo‘lda (Run workflow); main ga yuklash asosiy saytga chiqarmaydi (if sharti)');
ok(/^\s*needs:\s*tekshir\s*$/m.test(C), 'chiqarishdan oldin tekshiruv o‘tishi shart (needs: tekshir)');
ok(/^\s*environment:\s*asosiy\s*$/m.test(C), 'chiqarish «asosiy» muhitida (GitHub da qo‘shimcha tasdiq qo‘yish mumkin)');
ok(/if \[ "\$GITHUB_EVENT_NAME" != workflow_dispatch \]; then[^\n]*exit 1/.test(C) && !/"\$GITHUB_EVENT_NAME" != push/.test(C) && /"\$GITHUB_REF" != refs\/heads\/main[^\n]*exit 1/.test(C), 'buyruqning ichida ham ikkinchi qulf: qo‘lda boshlanmagan yoki main emas bo‘lsa to‘xtaydi');
ok(/if \[ -z "\$CHIQARISH_KALITI" \]; then[^\n]*exit 1/.test(C), 'kalitsiz chiqarish yo‘q: CHIQARISH_KALITI bo‘lmasa ish to‘xtaydi (ishning o‘z huquqi bilan yozilmaydi)');
ok(/^\s{4}concurrency:\s*\n\s+group:\s*chiqarish/m.test(C) && !/^concurrency:/m.test(bosh(S)), 'navbat qulfi faqat chiqarish ishida: tasdiq kutilganda keyingi yuklashlar tekshiruvi to‘xtab qolmaydi');
ok(/merge-base --is-ancestor "\$GITHUB_SHA" origin\/main/.test(C) && /merge-base --is-ancestor origin\/chiqarish "\$GITHUB_SHA"/.test(C), 'faqat main dagi commit, faqat oldinga (orqaga qaytarib yozilmaydi)');
const push = [...C.matchAll(/git\s+push[^\n]*/g)].map(m => m[0]);
ok(push.length === 1 && /git push "\$QAYERGA" "\$GITHUB_SHA:refs\/heads\/chiqarish"\s*$/.test(push[0]) && !/--force|-f\b|\+/.test(push[0]), 'bitta yozish buyrug‘i: tekshirilgan commit → chiqarish (majburlashsiz)');
// himoyalangan shox uchun alohida kalit (ixtiyoriy): bor bo'lsa faqat shu ishda, faqat GitHub ning o'ziga yozish uchun ishlatiladi
const qay = [...C.matchAll(/QAYERGA=([^\n;]+)/g)].map(m => m[1].trim());
ok(qay.length === 2 && qay.includes('origin') && qay.includes('"git@github.com:$GITHUB_REPOSITORY.git"'), 'yozish manzili faqat shu omborning o‘zi (odatiy yo‘l yoki alohida kalit bilan)');
const sir = [...S.matchAll(/secrets\.([A-Za-z0-9_]+)/g)].map(m => m[1]);
ok(sir.length === 1 && sir[0] === 'CHIQARISH_KALITI' && /secrets\.CHIQARISH_KALITI/.test(C) && /StrictHostKeyChecking=yes/.test(C) && /ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl/.test(C), 'yagona sir — chiqarish kaliti, faqat chiqarish ishida; GitHub manzili oldindan ma’lum kalit bilan tekshiriladi');
ok(!/contents:\s*write/.test(T) && !/git\s+push/.test(T) && !/secrets\./.test(T), 'tekshiruv ishi hech narsa yozmaydi va sir ishlatmaydi');
ok(!/scp |rsync |\bssh\s+[^-\s]|188\.130\.|yoshxorazmiylar\.uz:/.test(S) && [...S.matchAll(/git@([^:\s"]+)/g)].every(m => m[1] === 'github.com'), 'GitHub serverga o‘zi ulanmaydi (ssh, scp yo‘q) — server o‘zi olib ketadi');
// server tomoni
const N = fs.readFileSync(path.join(ROOT, 'install.sh'), 'utf8');
ok(/^REPO="\$REPO_BASE\/chiqarish"/m.test(N) && /^REPO_T="\$REPO_BASE\/main"/m.test(N), 'o‘rnatuvchi: asosiy sayt — chiqarish, sinov sayti — main');
ok(/^SP=\$\(sha chiqarish\); ST=\$\(sha main\)/m.test(N) && /else RP=chiqarish; RT=main; fi/.test(N), 'yangilovchi: asosiy sayt commit raqami chiqarish dan, sinov sayti main dan');
const g = [...N.matchAll(/\bg \$(R[PT]) ([A-Za-z0-9_.-]+) ([pti])/g)].map(m => m.slice(1)), ar = [...N.matchAll(/\bar \$(R[PT]) ([pt]) ([\w\/-]+)/g)].map(m => m.slice(1));
ok(g.length >= 5 && g.every(([r, , q]) => (q === 't') === (r === 'RT')) && ar.length === 2 && ar.every(([r, q, d]) => (q === 't') === (r === 'RT') && d === (q === 't' ? '/opt/yx-test' : '/opt/yx')), 'yangilovchi: asosiy sayt papkasiga main dan birorta fayl olinmaydi (' + (g.length + ar.length) + ' ta yuklash tekshirildi)');
ok(g.filter(([, , q]) => q === 'p').map(x => x[1]).sort().join() === 'index.html,server.js' && ar.some(([r, q]) => r === 'RP' && q === 'p'), 'asosiy sayt fayllari: server.js, index.html, darslar va rasmlar arxivi — hammasi chiqarish dan');
// arxivlar Releases dan olinsa ham, QAYSI arxiv olinishini shoxdagi kontent.kalit hal qiladi: asosiy sayt uchun — faqat chiqarish dagi
const arF = N.slice(N.indexOf('\nar(){'), N.indexOf('\nar $RP p'));
ok(/\$1\/kontent\.kalit/.test(arF) && !/\bmain\b/.test(arF) && /sha256sum/.test(arF), 'arxiv tanlovi: o‘sha shoxdagi kontent.kalit bo‘yicha, yig‘indisi tekshirib olinadi');
ok(!/git\s+(pull|clone|fetch)/.test(N.split('\n').filter(l => !/^\s*#/.test(l)).join('\n')), 'serverda git ishlatilmaydi (branchni almashtirib yuborish yo‘li yo‘q)');
// ombordagi boshqa joylar: main dan chiqarish ga yozadigan skript yo'q
const skr = ['asbob', 'tekshiruv'].flatMap(d => fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d)).filter(f => /\.(js|sh|py)$/.test(f)).map(f => path.join(d, f)) : []);
const yomon = skr.filter(f => f !== path.join('tekshiruv', 'chiqarish.js') && /git\s+push|refs\/heads\/chiqarish/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
ok(yomon.length === 0, 'ombordagi yordamchi skriptlarning birortasi chiqarish ga yozmaydi' + (yomon.length ? ': ' + yomon.join(', ') : ''));
console.log(xato ? `NATIJA: ${xato} ta xato` : 'NATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
