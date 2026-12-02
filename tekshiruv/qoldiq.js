// Butunlay o'chirish va qoldiqlar (02.12.2026): savatdan butunlay chiqqan bola/maktabdan kirish, Telegram bog'lanishi, botdagi ro'yxat qolmaydi; savatdagi narsa va yangi arizaga tegilmaydi.
const { spawn } = require('node:child_process');const fs=require('fs'),path=require('path'),os=require('os');const {DatabaseSync}=require('node:sqlite');
const ROOT=path.join(__dirname,'..'),DIR=fs.mkdtempSync(path.join(os.tmpdir(),'yx-qt-')),PORT=6700+Math.floor(Math.random()*90),B='http://127.0.0.1:'+PORT;
const wait=ms=>new Promise(r=>setTimeout(r,ms));let xato=0;const ok=(s,n)=>{if(!s)xato++;console.log((s?'  ✓ ':'  XATO: ')+n)};
const mk=()=>{let ck='';const f=async(a,b)=>{const r=await fetch(B+'/api/'+a,{method:'POST',headers:{'Content-Type':'application/json',Cookie:ck},body:JSON.stringify(b||{})});const sc=r.headers.get('set-cookie');if(sc&&/^yx=/.test(sc))ck=sc.split(';')[0];let j=null;try{j=await r.json()}catch{}return{s:r.status,j:j||{}}};return f};
(async()=>{let P;try{fs.mkdirSync(path.join(DIR,'public'));fs.copyFileSync(path.join(ROOT,'server.js'),path.join(DIR,'server.js'));fs.writeFileSync(path.join(DIR,'public','index.html'),'<!doctype html><title>YX</title>');
P=spawn(process.execPath,['--no-warnings',path.join(DIR,'server.js')],{env:{...process.env,DATA_DIR:path.join(DIR,'data'),BACKUP_DIR:path.join(DIR,'backups'),PORT:String(PORT),NO_BOT:'1',YX_TEST:''}});
let log='';P.stdout.on('data',d=>log+=d);P.stderr.on('data',d=>log+=d);for(let i=0;i<80&&!/http:\/\/127/.test(log);i++)await wait(250);
const db=()=>new DatabaseSync(path.join(DIR,'data','yx.db'));const q=(s,...a)=>{const d=db();const r=d.prepare(s).all(...a);d.close();return r};const x=(s,...a)=>{const d=db();d.prepare(s).run(...a);d.close()};
const ceo=mk();await ceo('login',{phone:'909999999',pin:fs.readFileSync(path.join(DIR,'data','ceo-pin.txt'),'utf8').trim()});
const sA=(await ceo('school.save',{num:777,name:'',director_name:'Dir Bir',director_phone:'901000001'})).j.id;
const cA=(await ceo('class.save',{school_id:sA,name:'2-A',teacher_name:'Ustoz Bir',teacher_phone:'901000002'})).j.id;
const k1=(await ceo('student.save',{class_id:cA,name:'Aliyev Bir',phone:'901000003'})).j.id;
const k2=(await ceo('student.save',{class_id:cA,name:'Aliyev Ikki',phone:'901000003'})).j.id; // aka-uka: bitta raqam
const k3=(await ceo('student.save',{class_id:cA,name:'Valiyev Uch',phone:'901000004'})).j.id;
for(const p of ['901000003','901000004']){const o=mk();const pin=(await ceo('pin.issue',{kind:'ota',ref:p})).j.pin;ok((await o('login',{phone:p,pin})).s===200,'ota-ona '+p+' kirdi')}
x("INSERT INTO tg_users(chat_id,phone,at) VALUES('c3','901000003','2026-01-01'),('c4','901000004','2026-01-01'),('c9','901999999','2026-01-01')");
x("INSERT INTO royxat(chat_id,phone,viloyat,tuman,maktab_num,rol,fam,ism,status,at) VALUES('c4','901000004','Buxoro','Romitan',777,'oquvchi','Valiyev','Uch','ochildi','2026-01-01'),('c8','901888888','Buxoro','Romitan',777,'oquvchi','Yangi','Ariza','yangi','2026-01-01')");
const cnt=()=>({u:q("SELECT count(*) n FROM users WHERE role='ota'")[0].n,tg:q('SELECT count(*) n FROM tg_users')[0].n,rx:q('SELECT count(*) n FROM royxat')[0].n,st:q('SELECT count(*) n FROM students')[0].n});
console.log('boshida',cnt());
let ql=(await ceo('qoldiq.list')).j.rows;ok(ql.length===1&&ql[0].t==='t'&&ql[0].tel==='901999999','boshida qoldiq: faqat egasiz Telegram bog‘lanishi ('+JSON.stringify(ql.map(r=>r.t+':'+r.tel))+')');
// 1) bitta bolani o'chirish → savat → butunlay
await ceo('student.delete',{id:k3});ok(cnt().u===2&&cnt().tg===3,'savatda turganda hech narsa o‘chmaydi (qaytarish mumkin)');
ok(!(await ceo('qoldiq.list')).j.rows.some(r=>r.tel==='901000004'),'savatdagi bolaning ota-onasi qoldiq hisoblanmaydi');
let tl=(await ceo('trash.list')).j.rows;await ceo('trash.purge',{id:tl[0].id});
let c=cnt();ok(c.st===2&&c.u===1&&c.tg===2&&q("SELECT count(*) n FROM royxat WHERE phone='901000004'")[0].n===0,'butunlay o‘chirilganda: bola, ota-ona kirishi, Telegram bog‘lanishi, botdagi ro‘yxati ketdi '+JSON.stringify(c));
ok(q("SELECT count(*) n FROM royxat WHERE status='yangi'")[0].n===1,'kutilayotgan yangi ariza joyida');
// 2) aka-ukadan biri o'chsa ota-ona qoladi
await ceo('student.delete',{id:k1});tl=(await ceo('trash.list')).j.rows;await ceo('trash.purge',{id:tl[0].id});c=cnt();
ok(c.st===1&&c.u===1&&q("SELECT count(*) n FROM tg_users WHERE phone='901000003'")[0].n===1,'aka-ukadan biri o‘chsa: ota-ona kirishi va Telegrami qoladi');
// 3) maktabni o'chirish → savat → butunlay
await ceo('school.delete',{id:sA,confirm:'777'});tl=(await ceo('trash.list')).j.rows;ok(tl.length===1&&tl[0].kind==='school','maktab savatda');
ok((await ceo('qoldiq.list')).j.rows.every(r=>r.tel==='901999999'),'savatdagi maktab odamlari qoldiq emas (qaytarsa tiklanadi)');
await ceo('trash.purge',{id:tl[0].id});c=cnt();
ok(c.u===0&&q("SELECT count(*) n FROM users WHERE role IN ('direktor','rahbar')")[0].n===0&&q("SELECT count(*) n FROM tg_users WHERE phone='901000003'")[0].n===0,'maktab butunlay o‘chganda: ota-ona, direktor, rahbar kirishlari va Telegram ketdi '+JSON.stringify(c));
// 4) qoldiqlar tozalash
x("INSERT INTO users(role,name,phone,active,created_at) VALUES('ota','Eski Ota','901777777',1,'2026-01-01')");x("INSERT INTO royxat(chat_id,phone,viloyat,tuman,maktab_num,rol,fam,ism,status,at) VALUES('c7','901777777','Buxoro','Romitan',777,'oquvchi','Eski','Bola','ochildi','2026-01-01')");
const cB=(await ceo('class.save',{school_id:(await ceo('school.save',{num:15,name:'',director_name:'Dir Ikki',director_phone:'901000011'})).j.id,name:'3-A',teacher_name:'Ustoz Ikki',teacher_phone:'901000012'})).j.id;
const kY=(await ceo('student.save',{class_id:cB,name:'Yashirin Bola',phone:'901666666'})).j.id;x('UPDATE students SET active=0 WHERE id=?',kY);x("INSERT INTO users(role,name,phone,active,created_at) VALUES('ota','Yashirin Ota','901666666',0,'2026-01-01')");
ql=(await ceo('qoldiq.list')).j.rows;ok(ql.some(r=>r.t==='s'&&r.id===kY)&&!ql.some(r=>r.tel==='901666666'),'savatda yo‘q yashirin o‘quvchi yozuvi qoldiq; ota-onasi hali emas');ql=ql.filter(r=>r.t!=='s');
ok(ql.length===3,'qoldiqlar: egasiz ota-ona, uning botdagi ro‘yxati, egasiz Telegram ('+ql.map(r=>r.t).join(',')+')');
const r=(await ceo('qoldiq.tozala')).j;ok(r.n===4&&q('SELECT count(*) n FROM students WHERE active=0')[0].n===0&&q("SELECT count(*) n FROM users WHERE phone='901666666'")[0].n===0&&q('SELECT count(*) n FROM students WHERE active=1')[0].n===0&&q('SELECT count(*) n FROM classes')[0].n===1&&(await ceo('qoldiq.list')).j.rows.length===0,'tozalashdan keyin qoldiq yo‘q');
ok(q("SELECT count(*) n FROM royxat WHERE status='yangi'")[0].n===1&&q("SELECT count(*) n FROM users WHERE role='ceo'")[0].n===1,'yangi ariza va CEO joyida');
const o2=mk();ok((await o2('qoldiq.list')).s!==200,'kirmagan odam qoldiqlarni ko‘ra olmaydi');
console.log(xato?'NATIJA: '+xato+' xato':'NATIJA: hammasi to‘g‘ri')}catch(e){console.log('ERR',e.stack)}finally{P&&P.kill()}process.exit(xato?1:0)})();
