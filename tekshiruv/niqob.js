// SINOV SAYTI NIQOBI SINOVI (29.11.2026, AUDIT 2.6). install.sh ichidagi niqob.js ni oladi va tekshiradi:
//  1) server.js yaratadigan HAR jadval niqob ro'yxatida bor (yangi jadval qo'shib, ro'yxatga yozishni unutsa — shu sinov yiqiladi);
//  2) haqiqiy ism, raqam, yozishma mavzusi, izoh, eski kirill ism, imzo/muhr, maxfiy kalitlar baza FAYLIDA ham qolmaydi;
//  3) ro'yxatda yo'q jadval bo'lsa niqoblash to'xtaydi (sinov sayti ishga tushmaydi).
//   node tekshiruv/niqob.js
'use strict';
const { spawn, spawnSync } = require('node:child_process'); const fs = require('node:fs'), path = require('node:path'), os = require('node:os'); const { DatabaseSync } = require('node:sqlite');
const ROOT = path.join(__dirname, '..'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'yx-niqob-'));
let xato = 0; const ok = (s, n) => { if (s) console.log('  ✓ ' + n); else { xato++; console.log('  XATO: ' + n); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  try {
    // 1) toza baza: server.js o'zi yaratadi
    const S = path.join(D, 'sayt'); fs.mkdirSync(path.join(S, 'public'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'server.js'), path.join(S, 'server.js')); fs.writeFileSync(path.join(S, 'public', 'index.html'), '<title>x</title>');
    const P = spawn(process.execPath, ['--no-warnings', path.join(S, 'server.js')], { env: { ...process.env, DATA_DIR: path.join(S, 'data'), PORT: String(6300 + Math.floor(Math.random() * 90)), NO_BOT: '1' } });
    let l = ''; P.stdout.on('data', d => l += d); P.stderr.on('data', d => l += d); for (let i = 0; i < 80 && !/http:\/\/127/.test(l); i++) await wait(250); await wait(1500); P.kill(); await wait(600);
    const ins = fs.readFileSync(path.join(ROOT, 'install.sh'), 'utf8'); const m = /cat > "\$W\/niqob\.js" <<'JS'\n([\s\S]*?)\nJS\n/.exec(ins); if (!m) throw new Error('niqob.js install.sh ichida topilmadi');
    const V = /\nNIQOB_V=(\d+)\n/.exec(ins)[1];
    const T = path.join(D, 'sinov'); fs.mkdirSync(path.join(T, 'data'), { recursive: true }); const NJ = path.join(D, 'niqob.js'); fs.writeFileSync(NJ, m[1]);
    const F = path.join(T, 'data', 'yx.db'), TOZA = path.join(D, 'toza.db'); { const d = new DatabaseSync(path.join(S, 'data', 'yx.db')); d.exec(`VACUUM INTO '${TOZA}'`); d.close(); } fs.copyFileSync(TOZA, F);
    const niqob = () => spawnSync(process.execPath, ['--no-warnings', NJ, F, T, V, path.join(T, 'pinlar.txt')], { encoding: 'utf8' });
    { const d = new DatabaseSync(F); const jad = d.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(r => r.name); d.close();
      const ro = /const JADVAL = \{([\s\S]*?)\};/.exec(m[1])[1]; const bor = new Set(ro.match(/'([^']*)'/g).join(' ').replace(/'/g, '').split(/\s+/).filter(Boolean));
      const yoq = jad.filter(t => !bor.has(t)); ok(!yoq.length, `server.js dagi ${jad.length} jadvalning hammasi niqob ro'yxatida` + (yoq.length ? ' — YO‘Q: ' + yoq.join(', ') : '')); }
    // 2) haqiqiy ma'lumotga o'xshash yozuvlar
    { const d = new DatabaseSync(F); d.exec('PRAGMA foreign_keys=OFF'); const r = (q, ...a) => d.prepare(q).run(...a);
      r("INSERT INTO schools(id,num,name,director_name,director_phone) VALUES(901,901,'Maktab','MAXFIY_DIREKTOR','+998901110001')");
      r("INSERT INTO classes(id,school_id,name,grade,teacher_name,teacher_phone) VALUES(901,901,'2-A',2,'MAXFIY_USTOZ','+998901110002')");
      r("INSERT INTO students(id,class_id,name,phone,ext_id,patronymic) VALUES(901,901,'MAXFIY_BOLA','+998901110003','MAXFIY_EXT','MAXFIY_OTA')");
      r("INSERT INTO users(id,role,name,phone,pin) VALUES(901,'ota','MAXFIY_OTAONA','+998901110003','h1$abc')");
      r("INSERT INTO threads(id,kind,user_id,student_id,topic) VALUES(901,'ota',901,901,'MAXFIY_MAVZU')");
      r("INSERT INTO messages(thread_id,user_id,text) VALUES(901,901,'MAXFIY_XABAR')");
      r("INSERT INTO tk_izoh(user_id,ref,matn,javob) VALUES(901,'x','MAXFIY_IZOH','MAXFIY_JAVOB')");
      r("INSERT INTO kirill_eski(tbl,id,col,old,at) VALUES('students',901,'name','МАXFIY_KIRILL','x')");
      r("INSERT INTO mcerts(code,name,body,wish) VALUES('c1','MAXFIY_SERT','MAXFIY_MATN','MAXFIY_TILAK')");
      for (const [k, v] of [['imzo', 'data:image/png;base64,MAXFIY_IMZO'], ['muhr', 'data:image/png;base64,MAXFIY_MUHR'], ['varaq_sir', 'MAXFIY_SIR'], ['vapid_prv', 'MAXFIY_VAPID'], ['bot_token', 'MAXFIY_BOT']]) r('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)', k, v);
      r("INSERT INTO ishonchli(h,user_id,exp) VALUES('MAXFIY_ISHONCH',901,'x')"); d.close(); }
    const r1 = niqob(); ok(r1.status === 0, 'niqoblash muvaffaqiyatli tugadi' + (r1.status ? ' — ' + r1.stderr : ''));
    const bayt = fs.readFileSync(F).toString('latin1') + (fs.existsSync(F + '-wal') ? fs.readFileSync(F + '-wal').toString('latin1') : '');
    const qolgan = (bayt.match(/MAXFIY_[A-Z]+/g) || []); ok(!qolgan.length && !bayt.includes('110003'), 'baza faylida haqiqiy ma’lumot qolmadi' + (qolgan.length ? ' — qoldi: ' + [...new Set(qolgan)].join(', ') : ''));
    { const d = new DatabaseSync(F); ok(d.prepare("SELECT value FROM settings WHERE key='niqob'").get()?.value === V, 'niqob versiyasi yozildi (' + V + ')'); ok(d.prepare("SELECT topic FROM threads WHERE id=901").get()?.topic === 'Sinov mavzusi', 'suhbat mavzusi almashtirildi'); d.close(); }
    // 2b) sinov saytida CEO uchun o'zgarmas kod (install.sh: sinov_ceo_pin)
    { const m2 = /cat > "\$W\/ceopin\.js" <<'JS'\n([\s\S]*?)\nJS\n/.exec(ins); if (!m2) throw new Error('ceopin.js install.sh ichida topilmadi');
      const CJ = path.join(D, 'ceopin.js'), PF = path.join(D, 'ceo-kod.txt'); fs.writeFileSync(CJ, m2[1]);
      const crypto = require('node:crypto'), KEY = Buffer.from(fs.readFileSync(path.join(T, 'data', 'pin-kalit'), 'utf8').trim(), 'hex'), EK = crypto.createHmac('sha256', KEY).update('pin-shifr').digest(), IK = crypto.createHmac('sha256', KEY).update('pin-iv').digest();
      const pinH = v => { const t = String(v), iv = crypto.createHmac('sha256', IK).update(t).digest().subarray(0, 12); const c = crypto.createCipheriv('aes-256-gcm', EK, iv), x = Buffer.concat([c.update(t, 'utf8'), c.final()]); return 'h2$' + iv.toString('hex') + x.toString('hex') + c.getAuthTag().toString('hex'); };
      const ceoPin = () => { const d = new DatabaseSync(F); const v = d.prepare("SELECT pin FROM users WHERE role='ceo' ORDER BY id LIMIT 1").get().pin; d.close(); return v; };
      const qoy = k => { fs.writeFileSync(PF, k + '\n'); return spawnSync(process.execPath, ['--no-warnings', CJ, F, T, PF], { encoding: 'utf8' }); };
      const eski = ceoPin();
      for (const k of ['111111', '123456', '654321', '12345', 'abcdef']) qoy(k); ok(ceoPin() === eski, 'sinov CEO kodi: juda oddiy yoki noto‘g‘ri kod qabul qilinmaydi');
      const r = qoy('482917'); ok(r.status === 0 && ceoPin() === pinH('482917') && ceoPin() !== eski, 'sinov CEO kodi: yozilgan kod sinov saytining o‘z kaliti bilan qo‘yildi');
      qoy('482917'); ok(ceoPin() === pinH('482917'), 'sinov CEO kodi: qayta yuritilsa o‘zgarmaydi');
      ok(spawnSync(process.execPath, ['--no-warnings', CJ, path.join(S, 'data', 'yx.db'), S, PF], { encoding: 'utf8' }).status === 2, 'sinov CEO kodi: asosiy sayt bazasiga tegmaydi'); }
    // 3) ro'yxatda yo'q jadval
    fs.copyFileSync(TOZA, F); for (const x of ['-wal', '-shm']) fs.rmSync(F + x, { force: true });
    { const d = new DatabaseSync(F); d.exec("PRAGMA foreign_keys=OFF; CREATE TABLE yangi_jadval(ism TEXT)"); d.prepare("INSERT INTO students(id,class_id,name) VALUES(902,0,'MAXFIY_IKKI')").run(); d.close(); }
    const r2 = niqob(); ok(r2.status === 4 && /yangi_jadval/.test(r2.stderr), 'ro‘yxatda yo‘q jadval — niqoblash to‘xtadi (sinov sayti ishga tushmaydi)');
  } catch (e) { xato++; console.log('  XATO: sinov to‘xtadi — ' + e.message); }
  finally { fs.rmSync(D, { recursive: true, force: true }); }
  console.log(xato ? `\nNATIJA: ${xato} ta xato` : '\nNATIJA: hammasi to‘g‘ri'); process.exit(xato ? 1 : 0);
})();
