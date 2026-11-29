// BO'LAKLAB YUKLASH SINOVI (30.11.2026, miqyos). CEO/jamoa sahifasi o'quvchilarni maktab-maktab, natijalarni imtihon-imtihon oladi.
// Tekshiriladi: bo'laklardan yig'ilgan ro'yxat eski (bitta javobli) ro'yxat bilan AYNAN bir xil; bitta o'quvchi o'zgarsa faqat
// o'sha maktabning versiyasi o'zgaradi; kalit huquqi yo'q jamoa a'zosiga javoblar yashirin; ota-ona va ustoz bo'lak ola olmaydi.
//   node tekshiruv/bolak.js
'use strict';
const { spawn } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'); const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-bk-')), PORT = 6600 + Math.floor(Math.random() * 90), B = 'http://127.0.0.1:' + PORT;
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const post = async (a, b, ck = '') => { const r = await fetch(B + '/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: ck }, body: JSON.stringify(b || {}) }); let j = {}; try { j = await r.json(); } catch { }
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; return { s: r.status, j, yx: (sc.find(x => /^yx=/.test(x)) || '').split(';')[0] }; };
let P = null;
const yig = async (ck, st) => { // index.html dagi bolakYig bilan bir xil
  const s = [], r = [];
  for (const k in st.bolak.st) { const x = (await post('bolak.st', { school_id: +k }, ck)).j; if (x.v !== st.bolak.st[k]) throw new Error('versiya mos emas'); s.push(...x.rows); }
  for (const k in st.bolak.res) { const x = (await post('bolak.res', { test_id: +k }, ck)).j; r.push(...x.rows); }
  s.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : a.id - b.id); return { students: s, results: r };
};
const tartib = a => JSON.stringify([...a].sort((x, y) => x.id - y.id));
(async () => {
  try {
    fs.mkdirSync(path.join(DIR, 'public'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(DIR, 'server.js')); fs.writeFileSync(path.join(DIR, 'public', 'index.html'), '<title>x</title>');
    const env = { ...process.env, DATA_DIR: path.join(DIR, 'data'), PORT: String(PORT), NO_BOT: '1' };
    const start = async () => { P = spawn(process.execPath, ['--no-warnings', path.join(DIR, 'server.js')], { env }); let l = ''; P.stdout.on('data', d => l += d); P.stderr.on('data', d => l += d); let dead = null; P.on('exit', c => dead = c); for (let i = 0; i < 120 && dead === null && !/http:\/\/127/.test(l); i++) await wait(250); if (!/http:\/\/127/.test(l)) throw new Error('server ishga tushmadi: ' + l.slice(-800)); };
    const stop = async () => { if (!P || P.exitCode !== null) return; const e = new Promise(r => P.once('exit', r)); P.kill(); await Promise.race([e, wait(10000)]); };
    await start(); await stop();
    { const d = new DatabaseSync(path.join(DIR, 'data', 'yx.db')); d.exec('PRAGMA foreign_keys=OFF; BEGIN');
      const now = new Date().toISOString(); let sid = 0;
      for (let m = 1; m <= 6; m++) { d.prepare('INSERT INTO schools(id,num,name) VALUES(?,?,?)').run(m, 100 + m, 'Maktab ' + m);
        for (let c = 1; c <= 3; c++) { const cid = m * 10 + c; d.prepare('INSERT INTO classes(id,school_id,name,grade) VALUES(?,?,?,?)').run(cid, m, c + '-A', 2 + (c % 3));
          for (let k = 0; k < 20; k++) { sid++; const nm = ['Aliyev', 'Bobur', 'G‘ani', 'Ohanjon', 'Zufar', 'aziz', 'Ўткир'][sid % 7] + ' ' + (sid % 5);
            d.prepare("INSERT INTO students(id,class_id,name,phone,avatar,patronymic,flag,active,created_at) VALUES(?,?,?,?,?,?,?,?,?)").run(sid, cid, nm, '90' + String(1000000 + sid), sid % 9 === 0 ? 'data:image/png;base64,QUJD' : '', sid % 4 ? 'X o‘g‘li' : '', sid % 11 === 0 ? 'f' : '', sid % 13 === 0 ? 0 : 1, now); } } }
      for (const t of [1, 2, 3]) { d.prepare('INSERT INTO tests(id,name,status) VALUES(?,?,?)').run(t, 'Imtihon ' + t, 'tekshiruv');
        for (let s = 1; s <= sid; s += t) d.prepare('INSERT INTO results(test_id,student_id,absent,mode,answers,bits,score,qn,at) VALUES(?,?,?,?,?,?,?,?,?)').run(t, s, s % 17 === 0 ? 1 : 0, 'harf', 'ABCDA', '10101', s % 20, 20, now); }
      d.exec('COMMIT'); d.close(); }
    await start();
    const PIN = fs.readFileSync(path.join(DIR, 'data', 'ceo-pin.txt'), 'utf8').trim(); const ceo = (await post('login', { phone: '909999999', pin: PIN })).yx;
    const eski = (await post('state', {}, ceo)).j, yangi = (await post('state', { bolak: 1 }, ceo)).j;
    ok(!yangi.students && !yangi.results && yangi.bolak && Object.keys(yangi.bolak.st).length === 6 && Object.keys(yangi.bolak.res).length === 3, 'yangi state: o‘quvchi va natija o‘rniga 6 maktab, 3 imtihon versiyasi');
    const y = await yig(ceo, yangi);
    ok(JSON.stringify(y.students) === JSON.stringify(eski.students), `o‘quvchilar ro‘yxati eski bilan aynan bir xil, tartibi ham (${eski.students.length} ta)`);
    ok(tartib(y.results) === tartib(eski.results), `natijalar eski bilan aynan bir xil (${eski.results.length} ta)`);
    const y2 = (await post('state', { bolak: 1 }, ceo)).j; ok(JSON.stringify(y2.bolak) === JSON.stringify(yangi.bolak), 'hech narsa o‘zgarmasa versiyalar o‘zgarmaydi');
    const st5 = eski.students.find(s => s.class_id === 31); await post('student.save', { id: st5.id, class_id: 31, name: st5.name + 'x' }, ceo);
    const y3 = (await post('state', { bolak: 1 }, ceo)).j; const ozg = Object.keys(y3.bolak.st).filter(k => y3.bolak.st[k] !== yangi.bolak.st[k]);
    ok(ozg.length === 1 && ozg[0] === '3' && JSON.stringify(y3.bolak.res) === JSON.stringify(yangi.bolak.res), 'bitta o‘quvchi ismi o‘zgardi — faqat o‘sha maktab versiyasi o‘zgardi');
    await post('result.save', { test_id: 2, student_id: 2, mode: 'ball', score: 7 }, ceo);
    const y4 = (await post('state', { bolak: 1 }, ceo)).j; ok(Object.keys(y4.bolak.res).filter(k => y4.bolak.res[k] !== y3.bolak.res[k]).join() === '2', 'bitta natija o‘zgardi — faqat o‘sha imtihon versiyasi o‘zgardi');
    const e2 = (await post('state', {}, ceo)).j, y5 = await yig(ceo, y4); ok(JSON.stringify(y5.students) === JSON.stringify(e2.students) && tartib(y5.results) === tartib(e2.results), 'o‘zgarishdan keyin ham eski bilan bir xil');
    // jamoa a'zosi (kalit huquqisiz) va boshqa rollar
    await post('team.save', { name: 'Jamoa Bir', phone: '905550001', perms: { maktab: true } }, ceo);
    const jp = (await post('pin.issue', { kind: 'jamoa', ref: (await post('state', {}, ceo)).j.team.find(t => t.name === 'Jamoa Bir').id }, ceo)).j.pin; const jm = (await post('login', { phone: '905550001', pin: jp })).yx;
    const je = (await post('state', {}, jm)).j, jy = (await post('state', { bolak: 1 }, jm)).j, jr = await yig(jm, jy);
    ok(jm && tartib(jr.results) === tartib(je.results) && jr.results.every(r => !/[A-E]/.test(r.answers || '')), 'kalit huquqisiz jamoa a‘zosi: javoblar yashirin, eski bilan bir xil');
    ok(jy.bolak.res['1'] !== y4.bolak.res['1'], 'yashirin va ochiq nusxaning versiyasi farq qiladi (aralashib ketmaydi)');
    await post('class.save', { id: 11, school_id: 1, name: '1-A', grade: 2, teacher_name: 'U', teacher_phone: '907770001' }, ceo);
    const rp = (await post('pin.issue', { kind: 'rahbar', ref: 11 }, ceo)).j.pin, rah = (await post('login', { phone: '907770001', pin: rp })).yx;
    ok(rah && (await post('bolak.st', { school_id: 1 }, rah)).s === 403 && (await post('bolak.res', { test_id: 1 }, rah)).s === 403, 'sinf rahbari bo‘lak ola olmaydi (403)');
    const rs = (await post('state', { bolak: 1 }, rah)).j; ok(Array.isArray(rs.students) && !rs.bolak, 'sinf rahbarining sahifasi avvalgidek (bo‘laksiz)');
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + e.stack); }
  finally { if (P) P.kill(); await wait(300); fs.rmSync(DIR, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
