'use strict';
// MODUL: 17-javoblar-daftari. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const crypto = require('node:crypto');
const { db } = require('./00-bosh');
const { SANOQ, all, now, one, run, tx } = require('./01-baza-sxema');
const { bad, isTeam, need, phone9, str } = require('./02-yordamchi');
const { A, inList } = require('./05-maktab-sinf-oquvchi');
const { darsMavzu } = require('./06-misollar-bazasi');
const { kidsOfPhone } = require('./09-ota-ona-sozlama');
const { darsRuxsat } = require('./10-obuna');
const { yolKids } = require('./16-oquv-yoli');
// Keyinroq yuklanadigan modul: chaqirilgan paytda olinadi
const mqBor = (...a) => require('./18-mashq-test').mqBor(...a);
// ---------------- JAVOBLAR DAFTARI (29.11.2026, AUDIT.md Y1; MASTER_PLAN 5-bosqich, 1-bo'lak).
// Shu paytgacha server bolaning faqat YAKUNIY holatini (yol_prog — bitta JSON) bilardi: qaysi savolga nima javob bergani hech qayerda
// saqlanmasdi. Endi dars ichidagi HAR javob alohida qator bo'lib yoziladi: bola, dars, rejim, savol, javob, to'g'riligi, nechanchi urinish,
// pog'ona, o'ylagan vaqti. Bilim pasporti, zaif mavzularni topish va ota-ona/ustoz hisoboti shu jadval ustiga quriladi.
// Yozuvni dars sahifasiga ulanadigan /darslar/jv.js yuboradi (dars fayllari o'zgarmaydi). Takror so'rov ikki marta yozilmaydi (cid).
// Hozircha to'g'rilikni brauzer aytadi (savollar dars ichida tuziladi); savollar serverdan beriladigan bo'lgach server o'zi tekshiradi.
// rejim: d — dars ichidagi savol, s — «O'zimni sinayman», m — mashq, t — test.
db.exec(`CREATE TABLE IF NOT EXISTS javoblar(id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL, dars TEXT NOT NULL, rejim TEXT NOT NULL,
  savol TEXT DEFAULT '', javob TEXT DEFAULT '', togri INTEGER NOT NULL, urinish INTEGER DEFAULT 1, daraja INTEGER DEFAULT 0, vaqt_ms INTEGER,
  seans TEXT DEFAULT '', cid TEXT NOT NULL, qurilma_at TEXT, at TEXT NOT NULL, ochgan TEXT, UNIQUE(student_id,cid));
CREATE INDEX IF NOT EXISTS ix_javoblar_bola ON javoblar(student_id,dars);
CREATE INDEX IF NOT EXISTS ix_javoblar_at ON javoblar(student_id,at);`);
// JAVOB MANBASI (01.12.2026, mustaqil audit): server o'zi tekshirgan javobni (mq.javob) faqat server `manba='srv'` deb belgilaydi. Sahifa yuboradigan
// yozuvda (jv.yoz) bu ustunga yo'l yo'q, `mq-` bilan boshlanadigan kod ham qabul qilinmaydi. Baho, test natijasi, mashq dalili, bilim pasporti va
// individual reja faqat manba='srv' qatorlarni «server tekshirgan» deb hisoblaydi. Eski qatorlar: 28-migratsiyalar (faqat server yoza olgan `qolip` bo'yicha).
try { db.exec('ALTER TABLE javoblar ADD COLUMN manba TEXT'); } catch { }
const JV_KUN = 3000; // bir bolaga bir kunda ko'pi bilan (to'ldirib tashlashdan himoya)
const JV_REJ = new Set(['d', 's', 'm', 't']);
// DARS VA MASHQ TUGASHI SERVERDA (01.12.2026; MASTER_PLAN 5.2, uchinchi bo'lak). Ilgari "dars ko'rildi" va "mashq tugadi" ni faqat bola sahifasi aytardi
// (yol_prog ichidagi belgi). Endi dars sahifasining o'zi voqeani serverga yozadi: o — dars ochildi, k — dars oxirigacha ko'rildi, y — mashq yakunlandi.
// Server voqeani DALIL bilan solishtiradi (dvDalil): dars — ochilgandan tugaguncha kamida DV_DARS_MS o'tgan; mashq — tugashidan oldingi 2 soat ichida shu dars bo'yicha javoblar daftarida
// kamida DV_MASHQ_N ta mashq javobi va 5-pog'onada to'g'ri javob bor. Dalilsiz voqea ham saqlanadi, lekin "tasdiqlanmagan" bo'lib turadi.
// Mukofot (ball, yulduz) qoidasi o'zgarmaydi va hech kimdan olib qo'yilmaydi; tasdiq holati alohida ko'rsatiladi (natija.get).
db.exec(`CREATE TABLE IF NOT EXISTS dars_voqea(id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL, dars TEXT NOT NULL, tur TEXT NOT NULL, seans TEXT DEFAULT '',
  davom_ms INTEGER, n INTEGER DEFAULT 0, ok INTEGER DEFAULT 0, cid TEXT NOT NULL, qurilma_at TEXT, at TEXT NOT NULL, UNIQUE(student_id,cid));
CREATE INDEX IF NOT EXISTS ix_dars_voqea_bola ON dars_voqea(student_id,dars);`);
const DV_TUR = new Set(['o', 'k', 'y']), DV_DARS_MS = 60000, DV_MASHQ_N = 5, DV_MASHQ_OYNA = 2 * 3600e3;
// DARS VAQTI — SERVER SOATI BILAN (01.12.2026, mustaqil audit). Ilgari dars davomiyligi sahifa yuborgan davom_ms dan olinardi (sahifa istagan sonni yozishi mumkin edi).
// Endi: seansni server ochadi — «dars ochildi» ('o') voqeasi serverga yetib kelgan payt (server soati, `at`) seans boshi. «Dars tugadi» ('k') faqat SHU seansning
// boshidan server soati bo'yicha kamida DV_DARS_MS o'tgan bo'lsa tasdiqlanadi (tarmoq kechikishi uchun DV_TARMOQ chegirma). davom_ms va qurilma soati hisobga olinmaydi.
// Internet uzilsa: dars ochilganda 'o' yetib kelgan bo'lsa, 'k' keyin (ulanib) kelsa ham tasdiqlanadi — orada o'tgan vaqt server soatida ko'rinadi.
// Dars butunlay internetsiz o'tgan bo'lsa (ikkala voqea birga kelgan) server vaqtni tasdiqlay olmaydi: voqea saqlanadi, «tasdiqlanmagan» turadi, dars internet bilan ko'rilganda tasdiqlanadi.
const DV_TARMOQ = 5000;
const dvIns = db.prepare('INSERT OR IGNORE INTO dars_voqea(student_id,dars,tur,seans,davom_ms,n,ok,cid,qurilma_at,at) VALUES(?,?,?,?,?,?,?,?,?,?)');
const dvDalil = sid => { // dars -> { dars: {son, tasdiq, at}, mashq: {son, tasdiq, at, eng_yaxshi} } — faqat hisob
  const D = new Map(), g = d => D.get(d) || (D.set(d, { dars: d, ochilgan: 0, korilgan: { son: 0, tasdiq: 0, at: null }, mashq: { son: 0, tasdiq: 0, at: null } }), D.get(d));
  const M = all("SELECT dars,daraja,togri,urinish,at FROM javoblar WHERE student_id=? AND rejim='m' AND manba='srv' ORDER BY id", sid); // mashq javoblari: voqea bilan dars va vaqt bo'yicha solishtiriladi (seans kodi dars va misollar bazasida har xil)
  // faqat SERVER tekshirgan javoblar sanaladi (manba='srv'): sahifa yuborgan mashq javobi dalil emas
  // (18.12.2026) Pog'onalarni chetlab o'tib bo'lmaydi: serverdan 3, 4 va 5-pog'ona savollari kelgan bo'lishi va 5-pog'onada birinchi urinishda to'g'ri javob bo'lishi shart
  // (dars har pog'onada kamida 3 savol beradi, 3-pog'onadan har ikkinchisi serverdan — oddiy o'tgan bola uchun shart doim bajariladi).
  const mashqDalil = (dars, at) => { const t1 = Date.parse(at), t0 = t1 - DV_MASHQ_OYNA; let n = 0, b5 = false; const lv = new Set(); for (const m of M) { if (m.dars !== dars) continue; const t = Date.parse(m.at); if (t < t0 || t > t1) continue; n++; lv.add(m.daraja); if (m.togri === 1 && m.daraja >= 5 && m.urinish === 1) b5 = true; } return n >= DV_MASHQ_N && b5 && lv.has(3) && lv.has(4); };
  const bosh = new Map(), sanalgan = new Set(); // dars|seans -> seans boshi (server soati); bitta seans bir marta tasdiqlanadi
  for (const r of all('SELECT dars,tur,seans,davom_ms,at FROM dars_voqea WHERE student_id=? ORDER BY id', sid)) {
    const x = g(r.dars);
    const sk = r.dars + '|' + r.seans;
    if (r.tur === 'o') { x.ochilgan++; if (r.seans && !bosh.has(sk)) bosh.set(sk, Date.parse(r.at)); }
    else if (r.tur === 'k') { x.korilgan.son++; x.korilgan.at = r.at; if (r.seans && bosh.has(sk) && !sanalgan.has(sk) && Date.parse(r.at) - bosh.get(sk) >= DV_DARS_MS - DV_TARMOQ) { sanalgan.add(sk); x.korilgan.tasdiq++; } }
    else { x.mashq.son++; x.mashq.at = r.at; if (mashqDalil(r.dars, r.at)) x.mashq.tasdiq++; }
  }
  return D;
};
A['jv.yoz'] = (u, b) => {
  const kids = yolKids(u); const k = kids.find(x => x.id === +b.student_id) || (+b.student_id ? null : kids[0]); need(k);
  const rows = Array.isArray(b.rows) ? b.rows.slice(0, 50) : []; if (!rows.length) return { n: 0 };
  const t0 = new Date(Date.now() - 864e5).toISOString();
  if (one('SELECT count(*) n FROM javoblar WHERE student_id=? AND at>=?', k.id, t0).n + rows.length > JV_KUN) bad('Bugun juda ko‘p javob yozildi');
  let n = 0; const t = now(), ins = db.prepare('INSERT OR IGNORE INTO javoblar(student_id,dars,rejim,savol,javob,togri,urinish,daraja,vaqt_ms,seans,cid,qurilma_at,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)');
  const son = (v, a, z) => Math.max(a, Math.min(z, Math.floor(+v || 0)));
  const ruxKesh = new Map();
  tx(() => { for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    const dars = String(r.d || ''), cid = String(r.c || '');
    if (!/^[0-9][0-9A-Za-z]{1,11}$/.test(dars) || !/^[0-9a-z-]{6,40}$/.test(cid) || /^mq-/.test(cid) || !(JV_REJ.has(r.r) || DV_TUR.has(r.r))) continue; // `mq-` — server tekshirgan javoblar kodi: sahifa bu nom bilan yoza olmaydi
    if (!ruxKesh.has(dars)) ruxKesh.set(dars, darsRuxsat(u, dars) === true); if (!ruxKesh.get(dars)) continue; // (18.12) yopiq darsga yozilmaydi
    if (r.r === 't' && mqBor(dars)) continue; // (18.12) misollar bazasi ulangan darsda testni faqat server yozadi: sahifa yuborgan test javobi qabul qilinmaydi
    const qt = Number.isFinite(+r.t) && +r.t > 15e11 && +r.t < Date.now() + 864e5 ? new Date(+r.t).toISOString() : null;
    if (DV_TUR.has(r.r)) { const x = dvIns.run(k.id, dars, r.r, String(r.se || '').replace(/[^0-9a-z]/g, '').slice(0, 24), r.ms == null ? null : son(r.ms, 0, 36e5), son(r.vn, 0, 999), son(r.vk, 0, 999), cid, qt, t); const c = Number(x.changes) || 0; n += c; SANOQ.HK += c; SANOQ.WRITES += c; continue; }
    const x = ins.run(k.id, dars, r.r, str(r.q, 300), str(r.a, 120), r.ok ? 1 : 0, son(r.u, 1, 99), son(r.lv, 0, 9), r.ms == null ? null : son(r.ms, 0, 36e5), String(r.se || '').replace(/[^0-9a-z]/g, '').slice(0, 24), cid, qt, t);
    const c = Number(x.changes) || 0; n += c; SANOQ.HK += c; SANOQ.WRITES += c; // sahifa ma'lumoti versiyasiga ta'sir qilmaydi: minglab bola javob yozganda hammaning sahifasi qayta yuklanmasin
  } });
  return { n };
};
// Bolaning darslar bo'yicha xulosasi: nechta javob, nechtasi to'g'ri, nechtasi birinchi urinishda, oxirgi marta qachon.
// Ko'radi: o'z farzandini — ota-ona; o'z sinfini — sinf rahbari; o'z maktabini — direktor; hammani — jamoa.
const jvKora = (u, sid) => {
  if (u.role === 'ota') return kidsOfPhone(phone9(u.phone)).includes(sid);
  const s = one('SELECT s.class_id,c.school_id FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=? AND s.active=1', sid); if (!s) return false;
  return isTeam(u) || (u.role === 'rahbar' && u.class_id === s.class_id) || (u.role === 'direktor' && u.school_id === s.school_id);
};
A['jv.xulosa'] = (u, b) => {
  const sid = +b.student_id; need(sid > 0 && jvKora(u, sid));
  const darslar = all(`SELECT dars, rejim, count(*) n, sum(togri) ok, sum(CASE WHEN togri=1 AND urinish=1 THEN 1 ELSE 0 END) birinchi, max(at) oxirgi
    FROM javoblar WHERE student_id=? GROUP BY dars, rejim ORDER BY dars, rejim`, sid).map(r => ({ ...r, mavzu: darsMavzu(r.dars) })); // mavzu: yagona mavzu kodi (DARS_MAVZU)
  return { student_id: sid, jami: darslar.reduce((s, r) => s + r.n, 0), darslar };
};
// O'chirilgan bolaning javoblari savatdagi 30 kun davomida saqlanadi (student_id manfiy qilib yashiriladi), tiklansa qaytadi.
// QIYNALAYOTGAN MAVZULAR (ota-ona kabineti, "Yordamingiz kerak"). Siroj 29.11: xulosa ANIQ bo'lsin, 5–10 misol bilan chiqarilmaydi.
// Oxirgi 30 kunda har mavzudan oxirgi 20 ta misol (mashq, test, "O'zimni sinayman"; har misolning faqat BIRINCHI urinishi).
// Mavzu ro'yxatga tushishi uchun UCHALA shart: 1) 20 ta misol to'lgan; 2) ular kamida 2 xil kunda yechilgan (bir kunlik charchoq emas);
// 3) yarmidan kami to'g'ri VA eng oxirgi 10 tasida ham 7 tadan kam to'g'ri (bola allaqachon o'rganib olgan bo'lsa chiqmaydi).
// Eng ko'pi 3 ta mavzu, eng qiyini birinchi. Mavzu nomi bolaning o'quv yo'lidan olinadi.
const JV_QN = 20, JV_QKUN = 2;
function jvQiyin(sid, sm) {
  const nom = {}; for (const r of (sm && Array.isArray(sm.tl) ? sm.tl : [])) if (Array.isArray(r) && r[0] && r[1]) nom[String(r[0])] = String(r[1]).slice(0, 90);
  const g = {};
  for (const r of all("SELECT dars,togri,at FROM javoblar WHERE student_id=? AND urinish=1 AND rejim IN ('m','t','s') AND at>=? ORDER BY id DESC LIMIT 4000", sid, new Date(Date.now() - 30 * 86400e3).toISOString())) {
    const x = g[r.dars] || (g[r.dars] = { n: 0, ok: 0, ok10: 0, kun: new Set() }); if (x.n >= JV_QN) continue;
    x.n++; if (r.togri) { x.ok++; if (x.n <= 10) x.ok10++; } x.kun.add(new Date(Date.parse(r.at) + 5 * 3600e3).toISOString().slice(0, 10)); // Toshkent kuni
  }
  return Object.entries(g).filter(([d, x]) => nom[d] && x.n >= JV_QN && x.kun.size >= JV_QKUN && x.ok * 2 < x.n && x.ok10 < 7)
    .map(([d, x]) => ({ dars: d, nom: nom[d], n: x.n, ok: x.ok, kun: x.kun.size })).sort((a, b) => a.ok - b.ok).slice(0, 3);
}
const jvYashir = ids => { if (ids.length) run(`UPDATE javoblar SET student_id=-student_id, ochgan=? WHERE student_id IN (${inList(ids)})`, now(), ...ids); };
const jvQaytar = ids => { for (const id of ids) run('UPDATE OR IGNORE javoblar SET student_id=?, ochgan=NULL WHERE student_id=?', id, -id); };
setInterval(() => { try { run('DELETE FROM javoblar WHERE student_id<0 AND ochgan<?', new Date(Date.now() - 31 * 864e5).toISOString()); } catch (e) { } }, 6 * 36e5).unref();
const JV_JS = "// JAVOBLAR DAFTARI (29.11.2026): dars ichidagi har javob serverga yoziladi. Dars fayli o'zgarmaydi — server shu faylni dars oxiriga ulaydi.\n// Internet uzilsa javoblar qurilmada navbatda turadi va ulanib yuboriladi. Darsning ko'rinishi va ishlashiga ta'sir qilmaydi.\n(function(){'use strict';\ntry{\nvar m=/\\/darslar\\/([0-9][0-9A-Za-z]{1,11})\\.html/i.exec(location.pathname);if(!m)return;\nvar KOD=m[1],NK='yx-jv',TK='yx-jv-toxta',SE=Math.random().toString(36).slice(2,10)+Date.now().toString(36),n=0,band=false,tm=0;\ntry{if(sessionStorage.getItem(TK))return}catch(e){}\nvar sid=0;try{sid=+new URLSearchParams(parent.location.search).get('sid')||0}catch(e){}\nvar qis=function(el,mx){return el?String(el.textContent||'').replace(/\\s+/g,' ').trim().slice(0,mx):''};\nvar oqi=function(){try{var a=JSON.parse(localStorage.getItem(NK)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};\nvar yoz=function(a){try{localStorage.setItem(NK,JSON.stringify(a.slice(-400)))}catch(e){}};\nvar hol=null,savolT=Date.now(),xatoN=0,savolK='';\nvar tur=function(b){var qz=b.closest('#qz');if(qz){if(!b.closest('.qo')||b.dataset.i==null)return null;var rj=document.body.dataset.rj;return rj==='m'?'m':rj==='t'?'t':'s'}return b.closest('.opts')?'d':null};\n// 1-qadam (dars kodidan OLDIN): tugmaning bosilishdan oldingi holati\ndocument.addEventListener('click',function(e){hol=null;var b=e.target&&e.target.closest&&e.target.closest('button');if(!b)return;var r=tur(b);if(!r)return;\n if(b.disabled||b.classList.contains('ok')||b.classList.contains('no'))return;\n var k,sv;if(r==='d'){var all=[].slice.call(document.querySelectorAll('.opts')),o=b.closest('.opts');k='d'+all.indexOf(o);sv='Dars savoli '+(all.indexOf(o)+1)}\n else{var qv=document.querySelector('#qz .qv');sv=qis(qv,300);k=r+'|'+sv}\n if(k!==savolK){savolK=k;xatoN=0}\n var lv=document.querySelector('#qz .lv b');hol={b:b,r:r,sv:sv,lv:r==='m'&&lv?parseInt(lv.textContent,10)||0:0}},true);\n// 2-qadam (dars kodidan KEYIN): dars tugmani to'g'ri ('ok') yoki xato ('no') deb belgiladimi\ndocument.addEventListener('click',function(){var h=hol;hol=null;if(!h)return;var ok=h.b.classList.contains('ok'),no=h.b.classList.contains('no');if(!ok&&!no)return;\n var t=Date.now(),row={c:SE+'-'+(++n),d:KOD,r:h.r,q:h.sv,a:qis(h.b,120),ok:ok?1:0,u:xatoN+1,lv:h.lv,ms:Math.max(0,Math.min(3600000,t-savolT)),se:SE,t:t,s:sid};\n if(ok)xatoN=0;else xatoN++;var a=oqi();a.push(row);yoz(a);clearTimeout(tm);tm=setTimeout(yubor,1500)},false);\n// savol almashganda vaqt hisobi yangidan\ntry{var qz=document.getElementById('qz');if(qz)new MutationObserver(function(){savolT=Date.now()}).observe(qz,{childList:true})}catch(e){}\nfunction yubor(){if(band)return;var a=oqi();if(!a.length)return;band=true;var S=a[0].s||0,qism=a.filter(function(x){return(x.s||0)===S}).slice(0,50); // har bolaning javobi o'z nomiga\n fetch('/api/jv.yoz',{method:'POST',headers:{'Content-Type':'application/json','X-Yx-Bg':'1'},credentials:'same-origin',body:JSON.stringify({student_id:S,rows:qism})}).then(function(r){\n  if(r.ok||r.status===400){var s={};qism.forEach(function(x){s[x.c]=1});yoz(oqi().filter(function(x){return!s[x.c]}))} // 400 — yaroqsiz yozuv: qayta yuborilmaydi\n  else if(r.status===401||r.status===403){try{sessionStorage.setItem(TK,'1')}catch(e){}yoz([])} // bola kabineti emas (ustoz, CEO) — yozilmaydi\n  band=false;if(r.ok&&oqi().length)setTimeout(yubor,300)}).catch(function(){band=false;setTimeout(yubor,20000)})}\naddEventListener('online',yubor);\naddEventListener('pagehide',function(){var a=oqi();if(!a.length)return;try{var S=a[0].s||0;navigator.sendBeacon('/api/jv.yoz',new Blob([JSON.stringify({student_id:S,rows:a.filter(function(x){return(x.s||0)===S}).slice(0,50)})],{type:'application/json'}))}catch(e){}});\n// DARS VA MASHQ TUGASHI SERVERDA (01.12.2026): dars ochilgani ('o'), oxirigacha ko'rilgani ('k') va mashq yakunlangani ('y') ham shu navbat bilan yuboriladi.\n// Dars fayli tugaganini qurilma xotirasiga yozadi (yx-dars-/yx-jonli-/yx-mashq-<kod>) — o'sha yozuvni ushlaymiz, dars kodi o'zgarmaydi.\nvar T0=Date.now(),vq=function(r,x){try{var t=Date.now(),a=oqi();a.push({c:SE+'-'+r+(++n),d:KOD,r:r,q:'',a:'',ok:1,u:1,lv:0,ms:Math.max(0,Math.min(3600000,t-T0)),se:SE,t:t,s:sid,vn:x&&+x.n||0,vk:x&&+x.ok||0});yoz(a);clearTimeout(tm);tm=setTimeout(yubor,r==='o'?1500:0)}catch(e){}};\ntry{var si=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){si.apply(this,arguments);try{if(this===localStorage){var r=k==='yx-dars-'+KOD||k==='yx-jonli-'+KOD?'k':k==='yx-mashq-'+KOD?'y':'';if(r){var x=null;try{x=JSON.parse(v)}catch(e){}vq(r,x)}}}catch(e){}}}catch(e){}\nvq('o',null);\nsetTimeout(yubor,2500);\n}catch(e){}\n})();\n";
const JV_TAG = crypto.createHash('sha256').update(JV_JS).digest('hex').slice(0, 16);

module.exports = { JV_JS, JV_TAG, dvDalil, jvKora, jvQaytar, jvQiyin, jvYashir };
