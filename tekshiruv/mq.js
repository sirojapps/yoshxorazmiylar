// MASHQ VA TEST MISOLLAR BAZASIDAN — SINOV (30.11.2026).
// 1) Server: savolni faqat saytga kirgan odam oladi; javob (qaysi variant to'g'ri, izoh, yechim) bolaga yuborilmaydi — shifrlangan belgida turadi;
//    belgini o'zgartirib yoki boshqa odamning belgisi bilan javob berib bo'lmaydi; eskirgan belgi qabul qilinmaydi; pog'ona va test raqami ->
//    qolip darajasi to'g'ri; xato izohi xato variantga bog'langan; "Ustoz yechadi" qadamlari aynan o'sha savol uchun qayta tuziladi va bolaga
//    faqat ikki marta xato qilgach ochiladi; bola javobi daftarga server hisobi bilan yoziladi (qolip nomi va xato varianti bilan);
//    testda bir savolga ikki marta baho berilmaydi; test bahosini server hisoblaydi; ishlamay qolgan qolip savolni to'xtatib qo'ymaydi;
//    kunlik chegara; javob yozilishi boshqalarning sahifa versiyasini o'zgartirmaydi; bazasi yo'q darsga hech narsa ulanmaydi.
// 2) Brauzer (playwright bo'lsa): haqiqiy 2A1 darsi — 1–2-pog'ona darsning o'z ovozli savollari, 3-pog'onada darsning o'z savoli va bazadagi
//    misol navbatma-navbat; xato javobga qolip izohi, ikkinchi xatoga "Ustoz yechadi" (qadamlar), keyin bola to'g'ri javobni bosadi;
//    to'g'ri javobga darsning o'z yo'li (yulduzcha, maqtov); test 10 savol bazadan, baho serverdan; 2A7 darsida (toldir() o'z rasmiga
//    bog'langan dars) ham to'g'ri javobdan keyin dars to'xtamaydi; server javob bermasa dars o'z savollari bilan ishlaydi; sahifada xato yo'q.
//   node tekshiruv/mq.js
'use strict';
const { spawn, execFileSync } = require('node:child_process'); const KT = require('./kontent');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto'), vm = require('node:vm');
const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-mq-'));
const PORT = 6300 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (shart, nima) => { if (shart) console.log('  ✓ ' + nima); else { xato++; console.log('  XATO: ' + nima); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const mk = () => { let ck = ''; const f = async (a, b) => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) });
  const sc = r.headers.get('set-cookie'); if (sc && /^yx=/.test(sc)) ck = sc.split(';')[0]; let j = null; try { j = await r.json(); } catch { } return { s: r.status, j: j || {} }; }; f.ck = () => ck; return f; };
const bazaga = (sql, ...a) => { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db'), { readOnly: true }); try { return d.prepare(sql).all(...a); } finally { d.close(); } };
// sinovchi belgini serverning o'z kaliti bilan ochadi (faqat sinovda: kalit data/mq-kalit faylida)
const kalit = () => Buffer.from(fs.readFileSync(path.join(DIR, 'data', 'mq-kalit'), 'utf8').trim(), 'hex');
const och = t => { const b = Buffer.from(t, 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', kalit(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')); };
const yop = o => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', kalit(), iv), d = Buffer.concat([c.update(JSON.stringify(o), 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url'); };
// qolip darajalari (sinov o'zi o'qiydi, server bilan solishtirish uchun)
const kut = async (pg, fn, arg, ms = 20000) => { const t0 = Date.now(); for (; ;) { if (await pg.evaluate(fn, arg).catch(e => { if (/context was destroyed|navigat/i.test(e.message)) return false; throw e; })) return; if (Date.now() - t0 > ms) throw new Error('kutish tugadi (' + ms + ' ms)'); await wait(100); } };
// page.waitForFunction ishlatilmaydi: CI'dagi Playwright 1.48 uni sahifa ichida eval bilan bajaradi, saytning CSP'si esa eval'ni taqiqlaydi
const darajalar = f => { const s = fs.readFileSync(f, 'utf8'), m = s.match(/\{tn:"[^"]*",lv:(\d)/g) || []; return m.map(x => +x.match(/lv:(\d)/)[1]); };

(async () => {
  let P;
  try {
    const PUB = path.join(DIR, 'public'); fs.mkdirSync(path.join(PUB, 'darslar'), { recursive: true }); fs.mkdirSync(path.join(PUB, 'a', 'k', 'tk'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js'));
    fs.writeFileSync(path.join(PUB, 'index.html'), '<!doctype html><title>YOSH XORAZMIYLAR</title>');
    KT.joyla('a', path.join(PUB, 'a'), f => ['k/tk/2A1-qoliplar.html', 'k/tk/2A7-qoliplar.html', 'k/tk/3m10-qoliplar.html'].includes(f));
    // ataylab buzilgan qoliplar fayli: 3-darajada biri cheksiz aylanadi, biri ishlaydi
    fs.writeFileSync(path.join(PUB, 'a', 'k', 'tk', '9Z1-qoliplar.html'), '<style>.x{color:red}</style><script>const TPL=[];\n' +
      'TPL.push({tn:"Osiladi",lv:3,gen(){for(;;){}},make(g){return {q:"?",v:()=>"",o:["1","2","3","4"],r:0,fb:{},sol:""}}});\n' +
      'TPL.push({tn:"Ishlaydi",lv:3,gen(){return {a:2}},make(g){return {q:"1 + 1 = ?",v:()=>"<b>rasm</b>",o:["2","3","4","5"],r:0,fb:{1:"bitta ortiq",2:"ikkita ortiq",3:"uchta ortiq"},sol:[["Bittaga bitta qo‘shamiz",()=>"<i>1+1</i>"],["1 + 1 = 2",()=>"<b>2</b>"]]}}});\n' +
      'render();</script>');
    KT.joyla('darslar', path.join(PUB, 'darslar'));
    P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(DIR, 'data'), BACKUP_DIR: path.join(DIR, 'backups'), PORT: String(PORT), NO_BOT: '1', YX_TEST: '', YX_MQ_KUN: '400' } });
    let log = ''; P.stdout.on('data', d => log += d); P.stderr.on('data', d => log += d);
    for (let i = 0; i < 80 && !/http:\/\/127/.test(log); i++) await wait(250); if (!/http:\/\/127/.test(log)) { console.log(log); throw new Error('server ishga tushmadi'); }
    const ceo = mk(); await ceo('login', { phone: '909999999', pin: fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim() });
    const sA = (await ceo('school.save', { num: 101, name: 'Alfa maktab', director_name: 'Aliyev Direktor', director_phone: '901000001' })).j.id;
    const cA = (await ceo('class.save', { school_id: sA, name: '2-A', teacher_name: 'Aliyeva Ustoz', teacher_phone: '901000002' })).j.id;
    const kA = (await ceo('student.save', { class_id: cA, name: 'Aliyev Bola', phone: '901000003' })).j.id;
    const kB = (await ceo('student.save', { class_id: cA, name: 'Boboyev Bola', phone: '902000003' })).j.id;
    const pin = async (kind, ref) => (await ceo('pin.issue', { kind, ref })).j.pin;
    const kir = async (tel, kind, ref) => { const f = mk(); const r = await f('login', { phone: tel, pin: await pin(kind, ref) }); if (r.s !== 200) throw new Error(kind + ' kira olmadi'); return f; };
    const otaA = await kir('901000003', 'ota', '901000003'), otaB = await kir('902000003', 'ota', '902000003'), rah = await kir('901000002', 'rahbar', cA);
    const LV = darajalar(path.join(PUB, 'a', 'k', 'tk', '2A1-qoliplar.html'));
    const se = () => crypto.randomBytes(6).toString('hex');
    const MT_OK = ['Barakalla, bu misolni to‘g‘ri yechdingiz.', 'Juda yaxshi, javobingiz to‘g‘ri chiqdi.', 'Ofarin, siz buni to‘g‘ri topdingiz.']; // darsning maqtov gaplari (hamma darsda bir xil)

    console.log('0) Yopiq dars: sahifa bilan bir xil qoida (18.12.2026)');
    { const r = await otaA('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: se(), student_id: kA });
      ok(r.s === 403, 'ota-onaga yopiq darsning mashqi server orqali ham berilmaydi (403): ' + r.s);
      ok((await otaA('mq.savol', { dars: '2A1', rejim: 't', n: 0, seans: se(), student_id: kA })).s === 403, 'yopiq darsning testi ham berilmaydi');
      ok((await rah('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: se() })).s === 200, 'ustoz yopiq darsni ham ko‘rib chiqa oladi (sahifadagi qoida bilan bir xil)');
      await ceo('dm.set', { id: '2A1', och: 1 }); const r2 = await otaA('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: se(), student_id: kA });
      ok(r2.s === 200, 'dars ochilgach ota-ona savol oladi');
      await ceo('dm.set', { id: '2A1', och: 0 });
      ok((await otaA('mq.javob', { tok: r2.j.tok, i: 0 })).s === 403 && (await otaA('mq.yechim', { tok: r2.j.tok })).s === 403, 'dars yopilsa, oldin olingan belgi bilan ham javob va yechim berilmaydi');
      ok((await otaA('jv.yoz', { student_id: kA, rows: [{ d: '2A1', c: 'yopiq-sinov-1', r: 'm', q: 'x', a: '1', ok: 1, u: 1 }] })).j.n === 0, 'yopiq darsga javoblar daftari yozilmaydi');
      await ceo('dm.set', { id: '2A1', och: 1 }); }

    console.log('1) Savol berish');
    ok((await mk()('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: se() })).s === 401, 'kirmagan odam savol ola olmaydi');
    { const r = await ceo('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: se() });
      ok(r.s === 200 && typeof r.j.tok === 'string' && r.j.q && r.j.v && Array.isArray(r.j.o) && r.j.o.length === 4, 'savol, rasm va 4 javob keldi');
      ok(JSON.stringify(Object.keys(r.j).filter(k => k !== 'oh').sort()) === JSON.stringify(['k', 'o', 'q', 'tok', 'v']), 'javobda to‘g‘ri variant, izoh yoki yechim yo‘q (faqat savol; oh — savol ovozining xeshi)');
      ok(!r.j.oh, 'Ustoz ovozi kaliti qo‘yilmagan: savol ovozsiz, ElevenLabs‘ga hech narsa yuborilmaydi');
      ok((await otaA('mq.ovoz', { h: 'a'.repeat(32) })).s === 404 && (await otaA('mq.ovoz', { h: '../x' })).s === 400, 'mq.ovoz: server o‘zi tuzmagan matnga ovoz yasalmaydi (404/400)');
      const t = och(r.j.tok), ochiq = JSON.stringify(r.j); ok(t.f.filter(Boolean).length === 3 && t.f.every(x => !x || !ochiq.includes(x)) && t.z.length > 5 && !ochiq.includes(t.z), 'izohlar va yechim faqat shifrlangan belgida (ochiq javobda yo‘q)');
      ok(t.f[t.c] === '' && t.f.filter((x, i) => i !== t.c).every(x => x.length > 0), 'xato izohlari faqat xato variantlarga bog‘langan, to‘g‘ri javobda izoh yo‘q'); }
    { // (18.12.2026) USTOZ OVOZI: pullik yasash sukut bo'yicha o'chiq; tayyor fayl bepul qayta ishlatiladi; chegara ichida yasaladi
      const sozla = (k, v) => { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); try { d.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, v); } finally { d.close(); } };
      const ohli = async () => { for (let k = 0; k < 6; k++) { const r = await ceo('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: se() }); if (r.j.oh) return r.j.oh; } return null; };
      sozla('el_key', 'sk_sinov_soxta_kalit');
      ok(!(await ohli()), 'kalit bor, lekin yasash yoqilmagan: savol ovozsiz, pullik so‘rov yo‘q');
      sozla('ov_yasash', '1'); sozla('ov_kun', '5'); sozla('ov_oy', '100000');
      ok(!(await ohli()), 'yasash yoqilgan, lekin kunlik chegara (5 belgi) yetmaydi: ovozsiz');
      sozla('ov_kun', '100000'); const h = await ohli(); ok(!!h, 'chegara ichida: savolga ovoz belgisi beriladi');
      sozla('ov_yasash', '0'); fs.mkdirSync(path.join(DIR, 'data', 'ovoz-kesh'), { recursive: true }); fs.writeFileSync(path.join(DIR, 'data', 'ovoz-kesh', h + '.mp3'), Buffer.alloc(800, 7));
      const k1 = await otaA('mq.ovoz', { h }); ok(k1.s === 200 && Buffer.from(k1.j.a || '', 'base64').length === 800, 'tayyor ovoz fayli yasash o‘chiq bo‘lsa ham bepul beriladi (qayta ishlatiladi)');
      const h2 = await (async () => { sozla('ov_yasash', '1'); const x = await ohli(); sozla('ov_yasash', '0'); return x; })();
      ok(h2 && h2 !== h && (await otaA('mq.ovoz', { h: h2 })).s === 404, 'yasash o‘chiq: yangi ovoz so‘ralsa 404, ElevenLabs‘ga so‘rov ketmaydi');
      const H = (await ceo('ov.holat', {})).j; ok(H.yasash === false && H.kalit === true && H.sarf.jami === 0 && H.kesh.fayl === 1, 'CEO ovoz holatini ko‘radi: yasash, chegara, sarf (0), keshdagi fayllar');
      ok((await otaA('ov.holat', {})).s === 403 && (await rah('ov.holat', {})).s === 403, 'ovoz holati faqat CEO ga');
      sozla('el_key', ''); sozla('ov_kun', '0'); sozla('ov_oy', '0'); }
    { let yaxshi = true; for (let lv = 1; lv <= 5; lv++) for (let n = 0; n < 12; n++) { const r = await ceo('mq.savol', { dars: '2A1', rejim: 'm', daraja: lv, seans: se() }); const want = { 1: [2], 2: [2], 3: [2, 3], 4: [3, 4], 5: [4, 5] }[lv]; if (r.s !== 200 || !want.includes(LV[r.j.k]) || och(r.j.tok).l !== lv) yaxshi = false; }
      ok(yaxshi && LV.length === 40, 'mashq pog‘onasi -> qolip darajasi: 3→2–3, 4→3–4, 5→4–5 (60 savol)'); }
    { let yaxshi = true; const T = [2, 2, 2, 3, 3, 3, 4, 4, 5, 5], TP = [1, 2, 2, 3, 3, 4, 4, 5, 5, 5]; for (let k = 0; k < 3; k++) for (let n = 0; n < 10; n++) { const r = await ceo('mq.savol', { dars: '2A1', rejim: 't', n, seans: se() }); if (r.s !== 200 || LV[r.j.k] !== T[n] || och(r.j.tok).l !== TP[n]) yaxshi = false; }
      ok(yaxshi, 'test: 10 savolning darajasi 2,2,2,3,3,3,4,4,5,5 (javoblar daftariga darsdagi pog‘ona yoziladi)');
      ok((await ceo('mq.savol', { dars: '2A1', rejim: 't', n: 10, seans: se() })).s === 400 && (await ceo('mq.savol', { dars: '2A1', rejim: 't', seans: se() })).s === 400, 'test savoli raqami 0–9 dan boshqa — 400'); }
    { const s = se(), bor = []; let takror = false; for (let n = 0; n < 8; n++) { const r = await ceo('mq.savol', { dars: '2A1', rejim: 'm', daraja: 5, seans: s, bor }); if (bor.includes(r.j.k)) takror = true; bor.push(r.j.k); }
      ok(!takror, 'bir seansda qoliplar takrorlanmaydi (5-pog‘onada 8 ta savol)'); }
    ok((await ceo('mq.savol', { dars: '9Z9', rejim: 'm', daraja: 3, seans: se() })).s === 404, 'misollar bazasi yo‘q dars — 404 (dars o‘z savollari bilan ishlaydi)');
    ok((await ceo('mq.savol', { dars: '../x', rejim: 'm', daraja: 3, seans: se() })).s === 400, 'yaroqsiz dars kodi — 400');
    ok((await ceo('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: 'a' })).s === 400, 'seanssiz — 400');
    { const t0 = Date.now(); const s = []; for (let n = 0; n < 5; n++) s.push((await ceo('mq.savol', { dars: '9Z1', rejim: 'm', daraja: 3, seans: se() })).s); const dt = Date.now() - t0;
      ok(s.every(x => x === 200) && dt < 6000, 'osilib qoladigan qolip chetga olinadi, savol baribir chiqadi (' + dt + ' ms)'); }

    console.log('2) Javobni server tekshiradi');
    { const r = await ceo('mq.savol', { dars: '2A1', rejim: 'm', daraja: 4, seans: se() }), t = och(r.j.tok); const res = [];
      for (let i = 0; i < 4; i++) res.push((await ceo('mq.javob', { tok: r.j.tok, i, urinish: 1 })).j);
      ok(res.filter(x => x.ok === true).length === 1 && res[t.c].ok === true, 'to‘rt variantdan faqat bittasi to‘g‘ri — belgidagi to‘g‘ri variant');
      const w = res.find(x => x.ok === false); ok(w && typeof w.fb === 'string' && w.r === undefined && w.sol === undefined, 'birinchi xato: faqat izoh (to‘g‘ri javob va yechim aytilmaydi)');
      const xi = [0, 1, 2, 3].find(i => i !== t.c), w2 = (await ceo('mq.javob', { tok: r.j.tok, i: xi, urinish: 2 })).j; ok(w2.ok === false && w2.r === t.c && w2.yechim === 1 && w2.sol === undefined, 'ikkinchi xato: to‘g‘ri javob va "Ustoz yechadi" ochiladi');
      const y1 = (await ceo('mq.yechim', { tok: r.j.tok })).j, y2 = (await ceo('mq.yechim', { tok: r.j.tok })).j;
      ok(Array.isArray(y1.qadam) && y1.qadam.length >= 1 && y1.qadam.every(q => typeof q.t === 'string' && q.t.length > 3 && typeof q.v === 'string') && y1.qadam.some(q => q.v.length > 50), 'Ustoz yechimi: qadamlar matni va har qadam rasmi (' + (y1.qadam || []).length + ' qadam)');
      ok(JSON.stringify(y1) === JSON.stringify(y2) && y1.qadam[y1.qadam.length - 1].t === t.z, 'yechim aynan o‘sha savol uchun qayta tuziladi (urug‘ bilan; oxirgi qadam belgidagi yechim bilan bir xil)'); }
    { const r = await ceo('mq.savol', { dars: '9Z1', rejim: 'm', daraja: 3, seans: se() }); await ceo('mq.javob', { tok: r.j.tok, i: (och(r.j.tok).c + 1) % 4 }); const y = (await ceo('mq.yechim', { tok: r.j.tok })).j;
      ok(y.qadam && y.qadam.length === 2 && y.qadam[0].v === '<i>1+1</i>' && y.qadam[1].t === '1 + 1 = 2', 'yechim qadamlari qolipdagi tartibda, rasmi bilan'); }
    { const r = await ceo('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: se() });
      const buz = r.j.tok.slice(0, -3) + (r.j.tok.slice(-3, -2) === 'A' ? 'B' : 'A') + r.j.tok.slice(-2);
      ok((await ceo('mq.javob', { tok: buz, i: 0 })).s === 400, 'o‘zgartirilgan belgi qabul qilinmaydi');
      ok((await otaA('mq.javob', { tok: r.j.tok, i: 0 })).s === 400, 'boshqa odamning belgisi bilan javob berib bo‘lmaydi');
      const t = och(r.j.tok); t.a = Date.now() - 25 * 3600e3; ok((await ceo('mq.javob', { tok: yop(t), i: 0 })).s === 400, 'eskirgan belgi (24 soatdan eski) qabul qilinmaydi');
      ok((await ceo('mq.javob', { tok: r.j.tok, i: 7 })).s === 400, 'yo‘q variant — 400'); }

    console.log('3) Bola javobi daftarga');
    { const s = se(), r = await otaA('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: s, student_id: kA }), t = och(r.j.tok), xi = (t.c + 1) % 4;
      const a1 = (await otaA('mq.javob', { tok: r.j.tok, i: xi, urinish: 5 })).j, a2 = (await otaA('mq.javob', { tok: r.j.tok, i: t.c })).j, a3 = (await otaA('mq.javob', { tok: r.j.tok, i: xi })).j;
      const rows = bazaga("SELECT * FROM javoblar WHERE student_id=? AND seans=? ORDER BY id", kA, s);
      ok(a1.ok === false && a1.sol === undefined && a2.ok === true && a3.ok === true, 'xato, keyin to‘g‘ri; to‘g‘ridan keyin qayta bosish bahoni o‘zgartirmaydi');
      ok(rows.length === 2 && rows[0].togri === 0 && rows[1].togri === 1 && rows[0].urinish === 1 && rows[1].urinish === 2, 'daftarda ikki qator: urinish raqamini server sanadi (sahifa "5" desa ham)');
      ok(rows[0].rejim === 'm' && rows[0].dars === '2A1' && rows[0].daraja === 3 && rows[0].qolip === t.n && rows[0].qolip.length > 0 && rows[0].xato === t.ord[xi] && rows[1].xato === null && rows[0].savol.length > 0 && !/[<>]/.test(rows[0].savol) && rows[0].javob.length > 0, 'qolip nomi, tanlangan xato varianti, savol va javob matni yozildi');
      ok(/^mq-/.test(rows[0].cid), 'yozuv serverdan berilgan savol ekani belgilangan'); }
    { const s = se(), r = await otaA('mq.savol', { dars: '2A1', rejim: 'm', daraja: 4, seans: s, student_id: kA }), t = och(r.j.tok), xs = [0, 1, 2, 3].filter(i => i !== t.c);
      const y0 = (await otaA('mq.yechim', { tok: r.j.tok })).s; await otaA('mq.javob', { tok: r.j.tok, i: xs[0] }); const y1 = (await otaA('mq.yechim', { tok: r.j.tok })).s;
      await otaA('mq.javob', { tok: r.j.tok, i: xs[1] }); const y2 = await otaA('mq.yechim', { tok: r.j.tok });
      ok(y0 === 403 && y1 === 403 && y2.s === 200 && y2.j.qadam.length >= 1, 'bola yechimni faqat ikki marta xato qilgach ko‘radi (oldin: ' + y0 + ', ' + y1 + ')');
      ok((await otaB('mq.yechim', { tok: r.j.tok })).s === 400, 'boshqa odamning belgisi bilan yechim olib bo‘lmaydi'); }
    { const s = se(), r = await otaB('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: s, student_id: kA }), t = och(r.j.tok);
      await otaB('mq.javob', { tok: r.j.tok, i: t.c }); ok(t.s === 0 && bazaga('SELECT count(*) n FROM javoblar WHERE seans=?', s)[0].n === 0, 'begona ota-ona boshqa bolaga yoza olmaydi'); }
    { const s = se(), r = await rah('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: s, student_id: kA }), t = och(r.j.tok);
      ok(r.s === 200 && (await rah('mq.javob', { tok: r.j.tok, i: t.c })).j.ok === true && bazaga('SELECT count(*) n FROM javoblar WHERE seans=?', s)[0].n === 0, 'ustoz darsni ko‘rib chiqsa savol oladi, lekin yozilmaydi'); }
    { const v1 = (await rah('state', {})).j._v; const s = se(), r = await otaA('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: s, student_id: kA }); await otaA('mq.javob', { tok: r.j.tok, i: 0 });
      ok((await rah('state', { v: v1 })).j.same === 1, 'savol va javob boshqalarning sahifasini qayta yuklatmaydi'); }

    console.log('4) Test bahosi serverda');
    { const s = se(), toklar = [], javob = [];
      for (let n = 0; n < 10; n++) { const r = await otaA('mq.savol', { dars: '2A1', rejim: 't', n, seans: s, student_id: kA }); toklar.push(r.j.tok); const t = och(r.j.tok), togri = n < 7; javob.push((await otaA('mq.javob', { tok: r.j.tok, i: togri ? t.c : (t.c + 1) % 4 })).j); }
      ok(javob.every((x, n) => x.ok === (n < 7) && x.r !== undefined && x.fb === undefined && x.yechim === undefined), 'test: izoh berilmaydi, to‘g‘ri javob ko‘rsatiladi');
      const t9 = och(toklar[9]), qayta = (await otaA('mq.javob', { tok: toklar[9], i: t9.c })).j; ok(qayta.ok === false, 'testda xato javobni keyin to‘g‘rilab bo‘lmaydi');
      const n = (await otaA('mq.natija', { seans: s, dars: '2A1', student_id: kA })).j; ok(n.jami === 10 && n.togri === 7 && n.r.length === 10, 'test bahosini server hisobladi: 10 tadan 7');
      ok(bazaga("SELECT count(*) n FROM javoblar WHERE seans=? AND rejim='t'", s)[0].n === 10, 'har test savoliga bitta qator');
      ok((await otaB('mq.natija', { seans: s, dars: '2A1', student_id: kA })).j.r === null, 'begona ota-ona natijani ko‘ra olmaydi');
      // REGRESSIYA (18.12.2026, mustaqil sinov: 10 savollik testga 11 javob qabul qilinib, 11/11 chiqqan)
      const r11 = await otaA('mq.savol', { dars: '2A1', rejim: 't', n: 9, seans: s, student_id: kA }), r10 = await otaA('mq.savol', { dars: '2A1', rejim: 't', n: 0, seans: s, student_id: kA });
      ok(r11.s === 400 && r10.s === 400, '10 ta javobdan keyin shu seansda yangi test savoli berilmaydi (' + r11.s + ', ' + r10.s + ')');
      const eski = och(toklar[3]); eski.i = crypto.randomBytes(6).toString('hex'); eski.a = Date.now();
      ok((await otaA('mq.javob', { tok: yop(eski), i: eski.c })).s === 400 && bazaga("SELECT count(*) n FROM javoblar WHERE seans=? AND rejim='t'", s)[0].n === 10, '11-javob (soxta belgi bilan ham) yozilmaydi: seansda 10 ta qator');
      ok((await otaA('mq.natija', { seans: s, dars: '2A1', student_id: kA })).j.jami === 10, 'natija 10 tadan oshmaydi'); }
    { const s = se(); // tartib va takror
      ok((await otaA('mq.savol', { dars: '2A1', rejim: 't', n: 1, seans: s, student_id: kA })).s === 409, 'test savoli tartibsiz so‘ralsa (0 dan oldin 1) — berilmaydi (409)');
      const a = await otaA('mq.savol', { dars: '2A1', rejim: 't', n: 0, seans: s, student_id: kA }), b2 = await otaA('mq.savol', { dars: '2A1', rejim: 't', n: 0, seans: s, student_id: kA });
      const ta = och(a.j.tok), tb = och(b2.j.tok);
      ok(a.s === 200 && b2.s === 200 && ta.i === tb.i && a.j.q === b2.j.q && JSON.stringify(a.j.o) === JSON.stringify(b2.j.o) && ta.c === tb.c, 'javob berilmagan savol qayta so‘ralsa — aynan o‘sha savol (osonini tanlab bo‘lmaydi)');
      ok((await otaA('mq.savol', { dars: '2A1', rejim: 't', n: 1, seans: s, student_id: kA })).s === 409, 'oldingisiga javob berilmay keyingi savol berilmaydi');
      const soxta = { ...ta, tn: 1, i: crypto.randomBytes(6).toString('hex') }; ok((await otaA('mq.javob', { tok: yop(soxta), i: ta.c })).s === 400, 'navbatdagi bo‘lmagan savol raqami bilan javob yozilmaydi');
      const boshqa = { ...ta, i: crypto.randomBytes(6).toString('hex') }; ok((await otaA('mq.javob', { tok: yop(boshqa), i: ta.c })).s === 400, 'shu savol uchun berilmagan belgi bilan javob yozilmaydi');
      await otaA('mq.javob', { tok: a.j.tok, i: ta.c }); const k1 = await otaA('mq.savol', { dars: '2A1', rejim: 't', n: 1, seans: s, student_id: kA });
      ok(k1.s === 200 && och(k1.j.tok).k !== ta.k, 'javobdan keyin keyingi savol beriladi, qolip takrorlanmaydi'); }
    { const sid = kA; // pasport va o'quv yo'li: 10 dan ortiq javobli eski seans natija sifatida sanalmaydi
      const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); const s = 'eski' + se(), ins = d.prepare("INSERT INTO javoblar(student_id,dars,rejim,savol,javob,togri,urinish,daraja,seans,cid,at,manba) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)");
      for (let k = 0; k < 11; k++) ins.run(sid, '2A1', 't', 'q', 'a', 1, 1, 3, s, 'mq-eski' + k + '-1', new Date().toISOString(), 'srv'); d.close();
      const N = (await otaA('natija.get', { student_id: sid })).j, D = (N.darslar || []).find(x => x.dars === '2A1');
      ok(D && D.eng_yaxshi === 7, 'bilim natijasi: 11 javobli seans hisobga olinmaydi (eng yaxshisi 7 qoladi): ' + (D && D.eng_yaxshi));
      ok((await otaA('mq.natija', { seans: s, dars: '2A1', student_id: sid })).j.jami === 10, 'eski 11 javobli seansda ham natija 10 tadan oshmaydi'); }

    console.log('5) Chegara, uslub, ulanish');
    { const f = await kir('901000001', 'direktor', sA); let st = 200, n = 0; while (st === 200 && n < 450) { st = (await f('mq.savol', { dars: '2A1', rejim: 'm', daraja: 3, seans: se() })).s; if (st === 200) n++; }
      ok(n === 400 && st === 400, 'kunlik chegara ishlaydi (sinovda 400): ' + n); }
    { const r0 = await fetch(B + '/darslar/mq.css?k=2A1'); ok(r0.status === 401, 'uslub fayli faqat saytga kirganga');
      const css = await (await fetch(B + '/darslar/mq.css?k=2A1', { headers: { Cookie: ceo.ck() } })).text();
      const sel = []; css.replace(/(^|\})\s*([^{}@]+)\{/g, (m, a, s) => { sel.push(...s.split(',').map(x => x.trim())); return m; });
      ok(css.length > 1000 && sel.length > 50 && sel.includes(':host') && !sel.some(x => /^(:root|html|body)\b/.test(x)), 'qolip uslubi rasmning o‘z qutisi uchun (:host, ' + sel.length + ' ta qoida)'); }
    { const h = async k => (await fetch(B + '/darslar/' + k + '.html', { headers: { Cookie: ceo.ck() } })).text();
      const yoq = fs.readdirSync(path.join(PUB, 'darslar')).map(f => (f.match(/^([0-9][0-9A-Za-z]{1,11})\.html$/) || [])[1]).find(k => k && !fs.existsSync(path.join(PUB, 'a', 'k', 'tk', k + '-qoliplar.html')));
      if (!yoq || !fs.existsSync(path.join(PUB, 'darslar', 'umumiy.js'))) ok(false, 'sinov uchun bazasi yo‘q dars yoki umumiy.js topilmadi');
      else { await ceo('dm.set', { id: yoq, och: 1 }); await ceo('dm.set', { id: '2A1', och: 1 });
        const a = await h('2A1'), b = await h(yoq); ok(a.includes('mq.js?v=') && !b.includes('mq.js') && b.includes('jv.js?v='), 'mq.js faqat misollar bazasi bor darsga ulanadi (' + yoq + ' — bazasiz)'); } }
    ok((await (await fetch(B + '/darslar/mq.js')).text()).includes("api('mq.savol'"), '/darslar/mq.js beriladi');
    { const t = []; for (let n = 0; n < 200; n++) { const t0 = performance.now(); await ceo('mq.savol', { dars: n % 2 ? '2A1' : '3m10', rejim: 'm', daraja: 3 + n % 3, seans: se() }); t.push(performance.now() - t0); }
      t.sort((a, b) => a - b); ok(t[189] < 60, 'tezlik: 200 savol, p95 ' + t[189].toFixed(1) + ' ms'); }

    console.log('6) Brauzerda haqiqiy dars');
    let chromium = null; try { chromium = require('playwright').chromium; } catch { }
    if (!chromium || !fs.existsSync(path.join(PUB, 'darslar', '2A1.html'))) { console.log('  (playwright yoki dars fayli yo‘q — brauzer sinovi o‘tkazib yuborildi)'); if (process.env.CI) { xato++; console.log('  XATO: CI da brauzer bo‘lishi shart'); } }
    else {
      await ceo('dm.set', { id: '2A1', och: 1 });
      const br = await chromium.launch(); const cx = await br.newContext({ viewport: { width: 390, height: 800 } });
      await cx.addCookies([{ name: 'yx', value: otaA.ck().split('=')[1], domain: '127.0.0.1', path: '/' }]);
      const pg = await cx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
      const res = await pg.goto(B + '/darslar/2A1.html?sid=' + kA);
      if (res.status() !== 200) ok(false, 'dars ochilmadi: ' + res.status());
      else {
        ok((await pg.content()).includes('mq.js?v='), 'dars sahifasiga mq.js ulangan');
        await pg.evaluate(() => document.querySelector('#mb').click());
        await pg.waitForSelector('#qz .qo button', { timeout: 20000 });
        ok(await pg.evaluate(() => !!document.querySelector('#qz .qo button[data-i]') && !document.querySelector('.mqo')), '1-pog‘ona: darsning o‘z ovozli savoli');
        // 3-pog'onaga o'tkazamiz (bola 1–2-pog'onani o'tgandek): avval darsning o'z savoli, keyin bazadagi misol
        await pg.evaluate(() => { ms.lv = 3; ms.str = 0; mnext(); }); await wait(400);
        ok(await pg.evaluate(() => !!document.querySelector('#qz .qo button[data-i]') && !document.querySelector('.mqo') && /3/.test(document.querySelector('#qz .lv b').textContent)), '3-pog‘ona, 1-savol: darsning o‘z ovozli savoli');
        await pg.evaluate(() => mnext()); await kut(pg, () => document.querySelectorAll('#qz .mqo button').length === 4 && !!document.querySelector('#qz .mqv').shadowRoot);
        const sv = await pg.evaluate(() => { const h = document.querySelector('#qz .mqv'); return { q: document.querySelector('#qz .qh').textContent, v: h.shadowRoot.innerHTML.length, css: !!h.shadowRoot.querySelector('style') && h.shadowRoot.querySelector('style').textContent.length > 1000, tok: ms.Q.tok, lv: document.querySelector('#qz .lv b').textContent, w: h.getBoundingClientRect().width, qw: document.querySelector('#qz .qv').clientWidth }; });
        ok(sv.q.length > 10 && sv.v > 50 && sv.css && /3/.test(sv.lv), '3-pog‘ona, 2-savol: bazadagi misol — savol, rasm (o‘z uslubi bilan, darsdan ajratilgan) va 4 javob');
        ok(sv.w > 0 && sv.w <= sv.qw + 1, 'rasm ekranga sig‘di (' + Math.round(sv.w) + ' / ' + sv.qw + ' px)');
        await pg.screenshot({ path: path.join(os.tmpdir(), 'mq-2A1-telefon.png') });
        // juda past ekran (masalan, telefonda brauzer paneli katta): rasm sig'masa butun savol qutisi suriladi, javoblar pastda doim ko'rinadi
        await pg.setViewportSize({ width: 390, height: 430 }); await wait(400);
        const kh = await pg.evaluate(() => { const bx = document.querySelector('#qz .mqbox'), c = document.querySelector('#qz .mqcue'), bs = [...document.querySelectorAll('#qz .mqo button')].map(b => b.getBoundingClientRect());
          return { sc: bx.classList.contains('mqscroll'), cue: !c.hidden, jav: bs.every(r => r.top >= 0 && r.bottom <= innerHeight + 1), z: +(document.querySelector('#qz .mqv').style.zoom || 1) }; });
        ok(kh.jav && (kh.sc ? kh.cue && kh.z >= .6 : kh.z >= .75), 'past ekran: javoblar ekranda; rasm sig‘masa quti suriladi va "Davomi pastda" belgisi chiqadi (' + JSON.stringify(kh) + ')');
        if (kh.sc) { await pg.evaluate(() => { const bx = document.querySelector('#qz .mqbox'); bx.scrollTop = bx.scrollHeight; }); await wait(250);
          ok(await pg.evaluate(() => document.querySelector('#qz .mqcue').hidden), 'rasm oxirigacha surilganda "Davomi pastda" belgisi yo‘qoladi');
          ok(await pg.evaluate(() => { const bx = document.querySelector('#qz .mqbox'), i = bx.querySelector('.mqust i'), r = i.getBoundingClientRect(), br = bx.getBoundingClientRect();
            return bx.classList.contains('mqtepa') && getComputedStyle(i).opacity !== '0' && Math.abs(r.top - br.top) < 2; }), 'surilganda savol qutisining tepasi mayin soya bilan yopiladi');
          await pg.evaluate(() => { document.querySelector('#qz .mqbox').scrollTop = 0; }); await wait(250);
          ok(await pg.evaluate(() => !document.querySelector('#qz .mqbox').classList.contains('mqtepa') && !document.querySelector('#qz .mqcue').hidden), 'yuqoriga qaytganda soya yo‘qoladi, "Davomi pastda" yana chiqadi'); }
        await pg.setViewportSize({ width: 390, height: 800 }); await wait(400);
        ok(await pg.evaluate(() => !document.querySelector('#qz .mqbox').classList.contains('mqscroll') || document.querySelector('#qz .mqv').getBoundingClientRect().height > 300), 'ekran kattalashganda rasm yana sig‘diriladi');
        const t = och(sv.tok), xs = [0, 1, 2, 3].filter(i => i !== t.c);
        await pg.evaluate(i => document.querySelector('#qz .mqo button[data-s="' + i + '"]').click(), xs[0]);
        await kut(pg, i => document.querySelector('#qz .mqo button[data-s="' + i + '"]').classList.contains('no'), xs[0], 3000);
        const x1 = await pg.evaluate(() => document.getElementById('sb').textContent);
        ok(x1 === t.f[xs[0]] && t.f[xs[0]].length > 5, 'birinchi xato: tugma qizardi, pastda qolipning aynan shu xato uchun izohi');
        await wait(700); await pg.evaluate(i => document.querySelector('#qz .mqo button[data-s="' + i + '"]').click(), xs[1]);
        await kut(pg, () => { const u = document.querySelector('#qz .mqu'); return u && !u.hidden && u.querySelector('.mqn'); });
        const u1 = await pg.evaluate(() => { const u = document.querySelector('#qz .mqu'), b = u.querySelector('.mqn').getBoundingClientRect(); return { h: u.querySelector('h5').textContent, t: (u.querySelector('.mqt') || {}).textContent || '', oy: document.querySelector('#qz .mqo').hidden, sb: document.getElementById('sb').textContent, tug: b.height > 30 && b.top >= 0 && b.bottom <= innerHeight }; });
        ok(/Ustoz yechadi · \d+ tadan 1-qadam/.test(u1.h) && u1.t.length > 3 && u1.oy && u1.sb === 'Mana qarang, to‘g‘ri javobni birga ko‘rib chiqamiz.' && u1.tug, 'ikkinchi xato: "Ustoz yechadi" — 1-qadam matni, tugmasi ekranda; javoblar vaqtincha yashirin, Ustoz ovozi');
        for (let k = 0; k < 6 && !(await pg.evaluate(() => document.querySelector('#qz .mqu .mqn').classList.contains('g'))); k++) { await pg.evaluate(() => document.querySelector('#qz .mqu .mqn').click()); await wait(200); }
        await pg.evaluate(() => document.querySelector('#qz .mqu .mqn').click()); await wait(300);
        const u2 = await pg.evaluate(() => ({ ust: document.querySelector('#qz .mqu').hidden, b: [...document.querySelectorAll('#qz .mqo button')].map(b => (b.disabled ? 'd' : 'a') + (b.classList.contains('mqtogri') ? 't' : '')) }));
        ok(u2.ust && u2.b.filter(x => x === 'at').length === 1 && u2.b.filter(x => x === 'd').length === 3 && u2.b[t.c] === 'at', '"Tushundim": to‘g‘ri javob ajratib ko‘rsatildi, qolganlari o‘chirildi — bola o‘zi bosadi');
        await pg.evaluate(i => document.querySelector('#qz .mqo button[data-s="' + i + '"]').click(), t.c); await wait(700);
        const x2 = await pg.evaluate(() => ({ sb: document.getElementById('sb').textContent, str: ms.str, n: ms.n }));
        ok(x2.sb === 'Ana endi to‘g‘ri bo‘ldi, shunday diqqat bilan davom eting.' && x2.str === 0, 'to‘g‘ri javob: darsning o‘z yo‘li (maqtov, yulduzcha hisobi) bilan davom etdi');
        const rows = bazaga("SELECT togri,urinish,qolip,xato FROM javoblar WHERE student_id=? AND seans=(SELECT seans FROM javoblar WHERE cid=?) AND cid LIKE 'mq-%' ORDER BY id", kA, 'mq-' + t.i + '-1');
        ok(rows.length === 3 && rows[0].togri === 0 && rows[1].togri === 0 && rows[2].togri === 1 && rows[2].urinish === 3 && rows[0].qolip === t.n && rows[0].xato === t.ord[xs[0]] && rows[1].xato === t.ord[xs[1]], 'brauzerdagi uch javob daftarga server hisobi bilan yozildi (har xato varianti bilan)');
        // test: 10 savol serverdan, 8 tasiga to'g'ri
        await pg.evaluate(() => test());
        for (let n = 0; n < 10; n++) {
          await kut(pg, k => ms && ms.k === 't' && ms.i === k && ms.Q && ms.Q.srv && !ms.lock && document.querySelectorAll('#qz .mqo button:not([disabled])').length === 4, n);
          const tk = och(await pg.evaluate(() => ms.Q.tok)); await pg.evaluate(i => document.querySelector('#qz .mqo button[data-s="' + i + '"]').click(), n < 8 ? tk.c : (tk.c + 1) % 4);
        }
        await kut(pg, () => /10 tadan/.test((document.querySelector('#qz .res') || {}).textContent || ''), null, 30000);
        const yak = await pg.evaluate(() => ({ t: document.querySelector('#qz .res').textContent, ls: JSON.parse(localStorage.getItem('yx-test-2A1') || 'null') }));
        ok(/10 tadan 8 tasi/.test(yak.t) && /o‘zlashtirildi/.test(yak.t) && yak.ls && yak.ls.n === 8 && yak.ls.ok === true, 'test yakuni: 10 tadan 8 tasi (server bahosi), o‘quv yo‘liga yoziladi');
        await pg.setViewportSize({ width: 360, height: 640 }); await wait(300);
        ok(!errs.length, 'dars sahifasida xato yo‘q (ekran o‘lchami o‘zgarganda ham)' + (errs.length ? ': ' + errs[0] : ''));
      }
      // 2A7: darsning toldir() funksiyasi o'z savoliga bog'langan (Q.o) — bazadagi misolga to'g'ri javobdan keyin ham dars to'xtamasligi kerak
      if (fs.existsSync(path.join(PUB, 'darslar', '2A7.html'))) {
        await ceo('dm.set', { id: '2A7', och: 1 }); const p3 = await cx.newPage(); const e3 = []; p3.on('pageerror', e => e3.push(e.message));
        if ((await p3.goto(B + '/darslar/2A7.html?sid=' + kA)).status() === 200) {
          await p3.evaluate(() => document.querySelector('#mb').click()); await p3.waitForSelector('#qz .qo button', { timeout: 20000 });
          await p3.evaluate(() => { ms.lv = 4; ms.str = 0; ms.mql = 4; ms.mqn = 1; mnext(); }); await kut(p3, () => document.querySelectorAll('#qz .mqo button').length === 4);
          const tk = och(await p3.evaluate(() => ms.Q.tok)); await p3.evaluate(i => document.querySelector('#qz .mqo button[data-s="' + i + '"]').click(), tk.c); await wait(800);
          const r3 = await p3.evaluate(() => ({ sb: document.getElementById('sb').textContent, str: ms.str, ok: !!document.querySelector('#qz .mqo button.ok, #qz .qo button[data-i]') }));
          ok(r3.str === 1 && r3.ok && MT_OK.includes(r3.sb) && !e3.length, '2A7: to‘g‘ri javobdan keyin maqtov va keyingi savol (darsning toldir() rasmi chetlab o‘tildi)' + (e3.length ? ': ' + e3[0] : ''));
        }
      }
      // internet yo'q yoki server javob bermasa — dars o'z savollari bilan davom etadi
      const cx2 = await br.newContext({ viewport: { width: 390, height: 800 } }); await cx2.addCookies([{ name: 'yx', value: otaA.ck().split('=')[1], domain: '127.0.0.1', path: '/' }]);
      const p2 = await cx2.newPage(); const errs2 = []; p2.on('pageerror', e => errs2.push(e.message));
      await p2.route('**/api/mq.savol', r => r.fulfill({ status: 503, body: '{}' }));
      if ((await p2.goto(B + '/darslar/2A1.html?sid=' + kA)).status() === 200) {
        await p2.evaluate(() => document.querySelector('#mb').click()); await p2.waitForSelector('#qz .qo button', { timeout: 20000 });
        await p2.evaluate(() => { ms.lv = 3; ms.mql = 3; ms.mqn = 1; mnext(); }); await wait(1500);
        ok(await p2.evaluate(() => !!document.querySelector('#qz .qo button[data-i]') && !document.querySelector('.mqo')), 'server javob bermasa: darsning o‘z savoli chiqadi (dars to‘xtamaydi)');
        ok(!errs2.length, 'xato yo‘q' + (errs2.length ? ': ' + errs2[0] : ''));
      }
      await br.close();
    }
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + (e && e.stack || e)); }
  finally { if (P) { const e = new Promise(r => P.once('exit', r)); P.kill(); await Promise.race([e, wait(5000)]); } fs.rmSync(DIR, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
