'use strict';
// MODUL: 01-baza-sxema. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const crypto = require('node:crypto');
const { db } = require('./00-bosh');
// ---------------------------------------------------------------- schema
db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, role TEXT NOT NULL, name TEXT DEFAULT '', phone TEXT DEFAULT '',
  pin TEXT UNIQUE, pin_at TEXT, school_id INTEGER, class_id INTEGER, perms TEXT DEFAULT '{}',
  active INTEGER DEFAULT 1, created_at TEXT, last_login TEXT, consent_at TEXT);
CREATE TABLE IF NOT EXISTS schools(
  id INTEGER PRIMARY KEY, num INTEGER UNIQUE, name TEXT DEFAULT '', director_name TEXT DEFAULT '',
  director_phone TEXT DEFAULT '', created_at TEXT);
CREATE TABLE IF NOT EXISTS classes(
  id INTEGER PRIMARY KEY, school_id INTEGER NOT NULL REFERENCES schools(id), name TEXT NOT NULL,
  grade INTEGER NOT NULL, teacher_name TEXT DEFAULT '', teacher_phone TEXT DEFAULT '', UNIQUE(school_id,name));
CREATE TABLE IF NOT EXISTS students(
  id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL REFERENCES classes(id), name TEXT NOT NULL,
  phone TEXT DEFAULT '', birth_year INTEGER, address TEXT DEFAULT '', active INTEGER DEFAULT 1, created_at TEXT);
CREATE TABLE IF NOT EXISTS tests(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, date TEXT DEFAULT '', status TEXT DEFAULT 'tayyor',
  gifted_top INTEGER DEFAULT 10, gifted_min INTEGER DEFAULT 70, created_at TEXT);
CREATE TABLE IF NOT EXISTS keys(
  test_id INTEGER NOT NULL REFERENCES tests(id), grade INTEGER NOT NULL, key TEXT NOT NULL, PRIMARY KEY(test_id,grade));
CREATE TABLE IF NOT EXISTS results(
  id INTEGER PRIMARY KEY, test_id INTEGER NOT NULL REFERENCES tests(id), student_id INTEGER NOT NULL REFERENCES students(id),
  absent INTEGER DEFAULT 0, mode TEXT DEFAULT 'belgi', answers TEXT DEFAULT '', bits TEXT DEFAULT '', score INTEGER,
  qn INTEGER DEFAULT 20, entered_by INTEGER, at TEXT, UNIQUE(test_id,student_id));
CREATE TABLE IF NOT EXISTS approvals(
  test_id INTEGER NOT NULL, school_id INTEGER NOT NULL, user_id INTEGER NOT NULL, at TEXT,
  PRIMARY KEY(test_id,school_id,user_id));
CREATE TABLE IF NOT EXISTS announcements(test_id INTEGER NOT NULL, school_id INTEGER NOT NULL, at TEXT, PRIMARY KEY(test_id,school_id));
CREATE TABLE IF NOT EXISTS notes(
  id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL, user_id INTEGER NOT NULL, text TEXT NOT NULL,
  summary INTEGER DEFAULT 0, at TEXT);
CREATE TABLE IF NOT EXISTS audit(
  id INTEGER PRIMARY KEY, at TEXT, user_id INTEGER, action TEXT, detail TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires TEXT);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS student_phones(student_id INTEGER NOT NULL, phone TEXT NOT NULL, PRIMARY KEY(student_id,phone));
CREATE TABLE IF NOT EXISTS phone_hints(student_id INTEGER PRIMARY KEY, phone TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS threads(id INTEGER PRIMARY KEY, kind TEXT NOT NULL, user_id INTEGER, class_id INTEGER, student_id INTEGER,
  topic TEXT DEFAULT '', status TEXT DEFAULT 'ochiq', created_at TEXT, updated_at TEXT);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, thread_id INTEGER NOT NULL, user_id INTEGER NOT NULL, text TEXT DEFAULT '', image TEXT DEFAULT '', at TEXT);
CREATE TABLE IF NOT EXISTS reads(thread_id INTEGER NOT NULL, user_id INTEGER NOT NULL, at TEXT, PRIMARY KEY(thread_id,user_id));
CREATE TABLE IF NOT EXISTS exercises(id INTEGER PRIMARY KEY, grade INTEGER NOT NULL, day TEXT NOT NULL, text TEXT NOT NULL, image TEXT DEFAULT '',
  options TEXT NOT NULL, answer TEXT NOT NULL, explain TEXT DEFAULT '', user_id INTEGER, at TEXT);
CREATE TABLE IF NOT EXISTS ex_answers(exercise_id INTEGER NOT NULL, student_id INTEGER NOT NULL, choice TEXT, correct INTEGER, at TEXT, PRIMARY KEY(exercise_id,student_id));
CREATE TABLE IF NOT EXISTS certificates(id INTEGER PRIMARY KEY, code TEXT UNIQUE, test_id INTEGER NOT NULL, student_id INTEGER NOT NULL, at TEXT, UNIQUE(test_id,student_id));
CREATE TABLE IF NOT EXISTS tg_users(chat_id TEXT PRIMARY KEY, phone TEXT, at TEXT);
CREATE TABLE IF NOT EXISTS push_subs(endpoint TEXT PRIMARY KEY, user_id INTEGER, p256dh TEXT, auth TEXT, at TEXT);
CREATE TABLE IF NOT EXISTS tg_requests(id INTEGER PRIMARY KEY, chat_id TEXT, phone TEXT, class_id INTEGER, child TEXT, status TEXT DEFAULT 'kutilmoqda',
  student_id INTEGER, by INTEGER, at TEXT);
CREATE TABLE IF NOT EXISTS itests(id INTEGER PRIMARY KEY, school_id INTEGER NOT NULL, name TEXT NOT NULL, day TEXT, qn INTEGER DEFAULT 20, grade INTEGER DEFAULT 0,
  subject TEXT DEFAULT '', by INTEGER, at TEXT);
CREATE TABLE IF NOT EXISTS iresults(itest_id INTEGER NOT NULL, student_id INTEGER NOT NULL, score INTEGER, absent INTEGER DEFAULT 0, by INTEGER, at TEXT,
  PRIMARY KEY(itest_id,student_id));
`);

// yangi ustunlar (eski bazaga ham qo'shiladi)
try { db.exec("ALTER TABLE messages ADD COLUMN edited TEXT DEFAULT ''"); } catch (e) { }
try { db.exec("ALTER TABLE threads ADD COLUMN school_id INTEGER"); } catch (e) { }
try { db.exec("ALTER TABLE itests ADD COLUMN class_id INTEGER"); } catch (e) { }
db.exec("CREATE TABLE IF NOT EXISTS trash(id INTEGER PRIMARY KEY, kind TEXT NOT NULL, ref_id INTEGER, label TEXT DEFAULT '', info TEXT DEFAULT '', school_id INTEGER, by INTEGER, at TEXT, data TEXT DEFAULT '{}')");
try { db.exec("ALTER TABLE users ADD COLUMN avatar TEXT DEFAULT ''"); } catch (e) { }
try { db.exec("ALTER TABLE users ADD COLUMN pass TEXT DEFAULT ''"); } catch (e) { } // CEO kirish paroli (scrypt xeshi)
for (const q of ['students(class_id)', 'results(student_id)', 'results(test_id)', 'users(class_id)', 'users(school_id)', 'users(phone)', 'users(role)', 'classes(school_id)', 'audit(at)', 'audit(user_id)', 'messages(thread_id)', 'sessions(user_id)'])
  try { db.exec(`CREATE INDEX IF NOT EXISTS ix_${q.replace(/\W+/g, '_')} ON ${q}`); } catch (e) { } // tezlik uchun indekslar
db.exec('CREATE TABLE IF NOT EXISTS visits(day TEXT NOT NULL, user_id INTEGER NOT NULL, PRIMARY KEY(day,user_id)) WITHOUT ROWID'); // kunlik faollik
try { db.exec("ALTER TABLE certificates ADD COLUMN issued TEXT DEFAULT ''"); } catch (e) { }
// sinov uchun ochilgan maktab (saytni tekshirish uchun): uning bolalariga sertifikat berilmaydi, reytingga ta'sir qilmaydi deb belgilanadi
try { db.exec("ALTER TABLE schools ADD COLUMN test INTEGER DEFAULT 0"); } catch (e) { }
try { db.exec("ALTER TABLE sessions ADD COLUMN as_user INTEGER"); } catch (e) { } // namuna kabinet: CEO kimning ko'zi bilan ko'ryapti
try { db.exec("ALTER TABLE sessions ADD COLUMN seen TEXT"); } catch (e) { }
try { db.exec("ALTER TABLE users ADD COLUMN chiqdi TEXT"); } catch (e) { } // saytdan oxirgi marta chiqqan vaqti (oxirgi ochiq sahifasi yopilganda) // oxirgi harakat vaqti: 30 daqiqa hech narsa bosilmasa, kirish yopiladi
// qo'lda tayyorlanadigan sertifikatlar: andoza (ramka, logotip, imzo, muhr) o'sha, ism va matnni CEO o'zi yozadi
db.exec("CREATE TABLE IF NOT EXISTS mcerts(id INTEGER PRIMARY KEY, code TEXT UNIQUE, name TEXT NOT NULL, award TEXT DEFAULT '', ribbon TEXT DEFAULT '', body TEXT DEFAULT '', wish TEXT DEFAULT '', issued TEXT DEFAULT '', by INTEGER, at TEXT)");
try { db.exec("ALTER TABLE students ADD COLUMN avatar TEXT DEFAULT ''"); } catch (e) { }
try { db.exec("ALTER TABLE messages ADD COLUMN audio TEXT DEFAULT ''"); } catch (e) { }
// chat: javob (reply), "faqat o'zimdan o'chirish", maktab hududi (viloyat/tuman)
try { db.exec("ALTER TABLE messages ADD COLUMN reply_to INTEGER"); } catch (e) { }
try { db.exec("ALTER TABLE schools ADD COLUMN viloyat TEXT DEFAULT 'Buxoro'"); } catch (e) { }
try { db.exec("ALTER TABLE schools ADD COLUMN tuman TEXT DEFAULT 'Qorako‘l'"); } catch (e) { }
db.exec('CREATE TABLE IF NOT EXISTS msg_hidden(msg_id INTEGER NOT NULL, user_id INTEGER NOT NULL, PRIMARY KEY(msg_id,user_id))');
// ---- Migratsiya jurnali (17.11.2026): bazadagi MA'LUMOTNI o'zgartiradigan yoki o'chiradigan har bir ish shu yerda nomi bilan
// qayd etiladi va faqat BIR MARTA bajariladi (har ishga tushishda emas). Yangi ish kerak bo'lsa — yangi nom bilan pastga qo'shiladi;
// bajarilgan ishning nomi va mazmuni keyin o'zgartirilmaydi. Jurnal bazaning o'zida turadi: eski zaxira nusxa tiklansa,
// unda bajarilmagan ishlar qaytadan bajariladi. Ko'rish: sqlite3 yx.db "SELECT * FROM migrations"
db.exec("CREATE TABLE IF NOT EXISTS migrations(id TEXT PRIMARY KEY, at TEXT, info TEXT DEFAULT '')");
// XAVFSIZ MIGRATSIYA (01.12.2026, MASTER_PLAN 9-bo'lim, 3-qadam). Mavjud ma'lumotni o'zgartiradigan yangi migratsiya { ruxsat: true } bilan yoziladi.
// Sinov saytida (YX_TEST=1) u o'zi bajariladi — niqoblangan nusxada sinab ko'riladi. Asosiy saytda u BAJARILMAYDI: ro'yxatda «ruxsat kutmoqda»
// bo'lib turadi va faqat CEO shu migratsiyaning nomini ko'rsatib, parolini qayta kiritib ruxsat berganda ishlaydi (migratsiya.ruxsat; oldin nusxa olinadi).
// Yangi jadval, ustun va indeks (qo'shimcha, mavjud ma'lumotga tegmaydi) ruxsatsiz, odatdagidek qo'shiladi.
const MIG_KUT = new Map(), MIG_OZI = process.env.YX_TEST === '1'; // id -> { fn, izoh }
function migrate(id, fn, opt) {
  if (db.prepare('SELECT 1 FROM migrations WHERE id=?').get(id)) return false;
  if (opt && opt.ruxsat && !MIG_OZI) { MIG_KUT.set(id, { fn, izoh: String(opt.izoh || '').slice(0, 300) }); console.log('Migratsiya ruxsat kutmoqda (asosiy saytda CEO ruxsati bilan bajariladi):', id); return false; }
  return migBajar(id, fn);
}
function migBajar(id, fn) {
  db.exec('BEGIN');
  try {
    const info = JSON.stringify(fn() ?? {});
    db.prepare('INSERT INTO migrations(id,at,info) VALUES(?,?,?)').run(id, new Date().toISOString(), info);
    db.exec('COMMIT'); console.log('Migratsiya bajarildi:', id, info); return true;
  } catch (e) { db.exec('ROLLBACK'); console.error('Migratsiya bajarilmadi (keyingi ishga tushishda qayta urinadi):', id, e.message); return false; }
}
const chg = sql => Number(db.prepare(sql).run().changes);
// 30.11.2026: bazadagi eski kirish belgilari xeshga o'tkaziladi (odamlar tizimdan chiqib ketmaydi — brauzerdagi belgi o'sha)
migrate('2026-11-30-01-sessiya-xesh', () => { let n = 0; const h = t => 'h$' + crypto.createHash('sha256').update(String(t)).digest('hex');
  for (const r of db.prepare("SELECT token FROM sessions WHERE token NOT LIKE 'h$%'").all()) { db.prepare('UPDATE OR IGNORE sessions SET token=? WHERE token=?').run(h(r.token), r.token); n++; }
  db.prepare("DELETE FROM sessions WHERE token NOT LIKE 'h$%'").run(); return { sessiya: n }; });
// tug'ilgan yil va manzil endi yig'ilmaydi — avval kiritilganlari ham o'chirilgan (hozir hech qaysi amal ularni yozmaydi)
migrate('2026-11-17-01-tugilgan-yil-va-manzil', () => ({
  oquvchi: chg("UPDATE students SET birth_year=NULL, address='' WHERE birth_year IS NOT NULL OR address<>''"),
  tarix: chg("DELETE FROM audit WHERE action='oquvchi.malumot'") }));
// test olish: variantlar (B, C, D kalitlari; A kaliti keys jadvalida), yuklangan test savollari, natijadagi variant
db.exec(`CREATE TABLE IF NOT EXISTS vkeys(test_id INTEGER NOT NULL, grade INTEGER NOT NULL, variant TEXT NOT NULL, key TEXT NOT NULL, PRIMARY KEY(test_id,grade,variant));
CREATE TABLE IF NOT EXISTS tbank(id INTEGER PRIMARY KEY, name TEXT NOT NULL, grade INTEGER NOT NULL, qn INTEGER NOT NULL, nopt INTEGER DEFAULT 4, data TEXT NOT NULL, keys TEXT NOT NULL, by INTEGER, at TEXT);
CREATE TABLE IF NOT EXISTS tlinks(test_id INTEGER NOT NULL, grade INTEGER NOT NULL, bank_id INTEGER NOT NULL, by INTEGER, at TEXT, PRIMARY KEY(test_id,grade));`);
try { db.exec("ALTER TABLE tests ADD COLUMN scope TEXT DEFAULT ''"); } catch (e) { }
try { db.exec("ALTER TABLE results ADD COLUMN variant TEXT DEFAULT ''"); } catch (e) { }
// 100 ballik tizim: score — ball (100 dan), qn — 100; ok — to'g'ri javoblar soni, nq — savollar soni
try { db.exec("ALTER TABLE results ADD COLUMN ok INTEGER"); } catch (e) { }
try { db.exec("ALTER TABLE results ADD COLUMN nq INTEGER"); } catch (e) { }
try { db.exec("ALTER TABLE tbank ADD COLUMN w TEXT DEFAULT ''"); } catch (e) { }
db.exec('CREATE TABLE IF NOT EXISTS wts(test_id INTEGER NOT NULL, grade INTEGER NOT NULL, w TEXT NOT NULL, PRIMARY KEY(test_id,grade))');
// har imtihonning o'z ball tizimi: '100' — 100 ballik (savol og'irligi bo'yicha), boshqasi — eski (to'g'ri javoblar soni)
try { db.exec("ALTER TABLE tests ADD COLUMN scoring TEXT DEFAULT ''"); } catch (e) { }

const now = () => new Date().toISOString();
const one = (sql, ...a) => db.prepare(sql).get(...a);
const all = (sql, ...a) => db.prepare(sql).all(...a);
const SANOQ = { WRITES: 0, BK_ST_N: 0, BK_RES_N: 0, BK_CERT_N: 0, HK: 0 }; // modullar orasida umumiy sanoqlar (bitta obyekt: har modul shu obyektning o'zini ko'radi)
// WRITES: // har yozuv sanaladi: amal bazani o'zgartirgan bo'lsa, o'sha odamning boshqa ochiq qurilmalariga "yangilan" deyiladi (liveSend)
// BK_*_N: // o'quvchi/sinf va natija jadvaliga yozuvlar soni (bo'laklab yuklash versiyasini qachon qayta hisoblash kerakligi uchun)
const run = (sql, ...a) => { SANOQ.WRITES++; if (/\b(students|classes)\b/.test(sql)) SANOQ.BK_ST_N++; if (/\bresults\b/.test(sql)) SANOQ.BK_RES_N++; if (/\b(certificates|cert_log)\b/.test(sql)) SANOQ.BK_CERT_N++; return db.prepare(sql).run(...a); };
// Har so'rovdagi xizmat yozuvlari (sessiya "oxirgi harakat", "oxirgi kirish", kunlik tashrif): ular sahifa ma'lumotini o'zgartirmaydi,
// shuning uchun "ma'lumot o'zgardimi" hisobiga (stateVer) kirmaydi. 100 000 odam onlayn bo'lsa ham bo'sh yangilanish arzon bo'lsin.
// HK: sahifa versiyasiga ta'sir qilmaydigan yozuvlar soni
const runHk = (sql, ...a) => { SANOQ.WRITES++; const r = db.prepare(sql).run(...a); SANOQ.HK += Number(r.changes) || 0; return r; };
// Sahifa ma'lumoti versiyasi: bazadagi haqiqiy o'zgarishlar soni + odam + 5 daqiqalik oraliq (vaqtga bog'liq ko'rsatkichlar uchun).
// Fon yangilanishida versiya o'zgarmagan bo'lsa server butun ma'lumotni qayta tuzmaydi va yubormaydi.
const stateVer = u => `${Number(one('SELECT total_changes() n').n) - SANOQ.HK}.${u.id}.${u._demo ? 'd' : ''}${Math.floor(Date.now() / 300e3)}`;
const tx = fn => { db.exec('BEGIN'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };
// O'zgarishlar tarixi: faqat muhim ishlar yoziladi. Mayda ishlar (kirishda telefon biriktirish, rozilik, sozlama, yuklab olish,
// telefon raqami, xabar tahriri, sertifikat sanasi) yozilmaydi — tarix o'qib bo'lmaydigan darajada to'lib ketmasin
const MINOR_ACTS = ['telefon.biriktirish', 'rozilik', 'sozlama', 'misol.yuklab_olish', 'oquvchi.telefon', 'xabar.tahrir', 'sertifikat.sana', 'test.ballar', 'test.variant'];
const log = (uid, action, detail) => { if (MINOR_ACTS.includes(action)) return; run('INSERT INTO audit(at,user_id,action,detail) VALUES(?,?,?,?)', now(), uid, action, JSON.stringify(detail ?? {})); };


module.exports = { MIG_KUT, MINOR_ACTS, SANOQ, all, chg, log, migBajar, migrate, now, one, run, runHk, stateVer, tx };
