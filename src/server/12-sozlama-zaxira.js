'use strict';
// MODUL: 12-sozlama-zaxira. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');
const { BACKUPS, DATA, db } = require('./00-bosh');
const { MIG_KUT, all, log, migBajar, now, one, runHk } = require('./01-baza-sxema');
const { HttpErr, PIN_KEY, bad, ceoRow, need, oldinNom, passOk, phone9, pinH, pinH1 } = require('./02-yordamchi');
const { A } = require('./05-maktab-sinf-oquvchi');
const { DEFAULT_TEXTS, getSet, setSet, siteUrl } = require('./09-ota-ona-sozlama');
const { TG_API, chatsOfPhone, notifyUsers, sleep, tgLoop } = require('./11-telegram-bot');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const failBlocked = (...a) => require('./25-kirish-sessiya').failBlocked(...a);
const failBump = (...a) => require('./25-kirish-sessiya').failBump(...a);
const ovKalitSina = (...a) => require('./18-mashq-test').ovKalitSina(...a);
// ---------------------------------------------------------------- settings (CEO)
const SET_KEYS = ['bot_token', 'el_key', 'logo', 'imzo', 'muhr', 'signer', 'signer_role', 'tabrik_ota', 'tabrik_rahbar', 'tabrik_direktor', 'ceo_phone', 'site_url',
  'sch_name', 'sch_about', 'sch_address', 'sch_phone', 'sch_telegram', 'sch_instagram', 'sch_facebook', 'sch_youtube', 'sch_site',
  'cert_top', 'cert_title', 'cert_ribbon', 'cert_award', 'cert_body', 'cert_wish', 'cert_tuman',
  'ov_yasash', 'ov_kun', 'ov_oy']; // (18.12.2026) Ustoz ovozini yangidan yasash: yoqish (1/0) va kunlik, oylik belgi chegarasi (sukut: o'chiq, 0)
// sertifikat matnlari: bo'sh qoldirilsa, shu asl matnlar ishlatiladi
const CERT_DEF = {
  cert_top: 'KARAKUL INTERNATIONAL SCHOOL  ·  “YOSH XORAZMIYLAR” LOYIHASI',
  cert_title: 'SERTIFIKAT',
  cert_ribbon: '“YOSH XORAZMIY” UNVONI',
  cert_award: 'Ushbu sertifikat bilan taqdirlanadi',
  cert_body: '{tuman} {maktab}-maktab {sinf} sinf o‘quvchisi {sinovda} {natija}, {baho} va “Yosh Xorazmiy” unvoniga sazovor bo‘ldi.',
  cert_wish: 'Bilimingiz va mehnatsevarligingiz tahsinga loyiq! Ilm yo‘lida yangi zafarlar tilaymiz!',
  cert_tuman: 'Qorako‘l tumani',
};
// eski asl matn saqlab qo'yilgan bo'lsa, yangisiga o'tkaziladi
try { if (getSet('cert_body') === '{tuman} {maktab}-maktabning {sinf} sinf o‘quvchisi «{sinov}» matematika sinovida {natija}, iqtidorli o‘quvchilar qatoridan joy olgani uchun.') setSet('cert_body', ''); } catch (e) { }
const certTexts = () => Object.fromEntries(Object.keys(CERT_DEF).map(k => [k, getSet(k) || CERT_DEF[k]]));

// ---- Zaxira nusxalar: ro'yxat, tekshirish (haqiqatan tiklasa bo'ladimi), tiklash ----
async function zipEnc(out, files, pw, extra = []) { // 7-Zip: AES-256 parolli ZIP (telefonda ZArchiver, RAR, 7-Zip ochadi)
  const { execFile } = require('node:child_process');
  for (const bin of ['7z', '7zz', '7za']) {
    const e = await new Promise(ok => execFile(bin, ['a', '-tzip', '-mem=AES256', '-mx=5', '-p' + pw, '-bso0', '-bsp0', ...extra, out, ...[].concat(files)], { timeout: 300e3 }, ok));
    if (!e) return; if (e.code !== 'ENOENT') throw new HttpErr(500, 'Arxivlashda xato. Birozdan keyin qayta urinib ko‘ring');
  }
  throw new HttpErr(500, 'Serverda 7-Zip o‘rnatilmagan — parolli nusxa tayyorlab bo‘lmadi');
}
const BK_RE = /^(yx-\d{4}-\d{2}-\d{2}|oldin-[0-9T-]+)\.db$/;
function bkFiles() {
  try { return fs.readdirSync(BACKUPS).filter(f => BK_RE.test(f)).map(f => { const s = fs.statSync(path.join(BACKUPS, f)); return { f, size: s.size, at: s.mtime.toISOString(), safety: f.startsWith('oldin-') }; }).sort((a, b) => b.at.localeCompare(a.at)); }
  catch { return []; }
}
const COUNT_T = ['schools', 'classes', 'students', 'results', 'users'];
const countsOf = d => Object.fromEntries(COUNT_T.map(t => { try { return [t, d.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n]; } catch { return [t, null]; } }));
function bkCheck(f) {
  let d; try {
    d = new DatabaseSync(path.join(BACKUPS, f), { readOnly: true });
    const r = d.prepare('PRAGMA integrity_check').get(), ok = Object.values(r || {})[0] === 'ok';
    return { ok, ...countsOf(d) };
  } catch (e) { return { ok: false }; } finally { try { d && d.close(); } catch { } }
}
const bkFind = f => bkFiles().find(x => x.f === f) || bad('Nusxa topilmadi');
// ---- TASHQI ZAXIRA (29.11.2026, AUDIT.md C1): kunlik nusxa shu serverning o'zida turadi — server yo'qolsa u ham yo'qoladi.
// Shuning uchun har kecha (Toshkent 02:00–06:00) butun baza + PIN kaliti parolli (AES-256) ZIP qilinib, CEO'ning Telegramiga yuboriladi.
// Parolni CEO "Zaxira nusxa" sahifasida bir marta o'rnatadi. U bazada EMAS, alohida faylda (data/zaxira-parol, faqat sayt o'qiydi):
// baza nusxalariga va sinov saytiga tushmaydi. Parolsiz arxivni hech kim (Telegram ham) ocha olmaydi.
// Telegram bot orqali bitta fayl 50 MB gacha — arxiv kattaroq bo'lsa 45 MB li qismlarga bo'linadi (.zip.001, .zip.002 …).
// Sinov saytida ishlamaydi. Yuborishdan oldin nusxa ochib tekshiriladi (integrity_check) — buzuq nusxa yuborilmaydi.
const TZ_FILE = path.join(DATA, 'zaxira-parol');
const tzParol = () => { try { return fs.readFileSync(TZ_FILE, 'utf8').replace(/\r?\n$/, ''); } catch { return ''; } };
const tzHolat = () => { let h = {}; try { h = JSON.parse(getSet('zaxira_tashqi') || '{}') || {}; } catch { } return h; };
const tzChats = () => chatsOfPhone(phone9(getSet('ceo_phone')) || phone9(ceoRow()?.phone));
const tzInfo = () => { const h = tzHolat(); return { yoqilgan: !!tzParol(), bot: !!getSet('bot_token'), chat: tzChats().length > 0, ok_at: h.ok_at || '', hajm: h.hajm || 0, qism: h.qism || 0, xato: h.xato || '', xato_at: h.xato_at || '' }; };
async function tzYubor(chat, file, caption) { // bitta faylni Telegramga; 3 martagacha urinadi
  const token = getSet('bot_token'); let oxirgi = 'Telegram javob bermadi';
  for (let i = 0; i < 3; i++) {
    try {
      const fd = new FormData(); fd.append('chat_id', String(chat)); fd.append('caption', caption); fd.append('disable_content_type_detection', 'true');
      fd.append('document', new Blob([fs.readFileSync(file)], { type: 'application/octet-stream' }), path.basename(file));
      const r = await fetch(`${TG_API}/bot${token}/sendDocument`, { method: 'POST', body: fd, signal: AbortSignal.timeout(300e3) }); const j = await r.json().catch(() => null);
      if (j && j.ok) return; oxirgi = 'Telegram qabul qilmadi' + (j && j.description ? ' (' + j.description + ')' : ' (' + r.status + ')');
    } catch (e) { oxirgi = 'Telegram bilan aloqa yo‘q'; }
    await sleep(5000 * (i + 1));
  }
  throw new Error(oxirgi);
}
let tzBand = false;
async function tashqiZaxira() {
  if (process.env.YX_TEST === '1') return { ok: false, xato: 'Sinov saytida tashqi zaxira ishlamaydi' };
  if (tzBand) return { ok: false, xato: 'Nusxa hozir tayyorlanmoqda' };
  tzBand = true; let dir = '';
  const yoz = o => { const h = { ...tzHolat(), ...o }; setSet('zaxira_tashqi', JSON.stringify(h)); return h; };
  try {
    const pw = tzParol(); if (!pw) throw new Error('Zaxira paroli o‘rnatilmagan');
    if (!getSet('bot_token')) throw new Error('Telegram bot ulanmagan');
    const chats = tzChats(); if (!chats.length) throw new Error('CEO Telegram botga ulanmagan (botga kirib, raqamingizni yuboring)');
    const name = `yx-zaxira-${new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10)}`; dir = fs.mkdtempSync(path.join(DATA, 'tz-'));
    const f = path.join(dir, name + '.db'), z = path.join(dir, name + '.zip');
    db.exec(`VACUUM INTO '${f.replace(/'/g, "''")}'`);
    let c; { const d = new DatabaseSync(f); try { d.exec('DELETE FROM sessions; VACUUM;'); // kirish belgilari nusxaga kirmaydi
      const r = d.prepare('PRAGMA integrity_check').get(); if (Object.values(r || {})[0] !== 'ok') throw new Error('Nusxa buzuq chiqdi (integrity_check) — yuborilmadi'); c = countsOf(d); } finally { d.close(); } }
    const kf = path.join(dir, 'pin-kalit'), rf = path.join(dir, 'oqing.txt');
    fs.writeFileSync(kf, PIN_KEY.toString('hex') + '\n', { mode: 0o600 });
    fs.writeFileSync(rf, `Yosh Xorazmiylar — avtomatik zaxira nusxa (${name}).\r\n\r\n${name}.db — butun baza.\r\npin-kalit — PIN kodlar kaliti. Bazani yangi serverga tiklaganda bu faylni ham data/pin-kalit qilib qo'ying,\r\naks holda hech kimning PIN'i ishlamaydi. Bu faylni hech kimga bermang.\r\nArxiv bir necha qism bo'lsa (.zip.001, .zip.002 …) — hammasini bitta papkaga yuklab, .001 ni oching.\r\n`);
    await zipEnc(z, [f, kf, rf], pw, ['-v' + (process.env.YX_TZ_QISM || '45m')]); // YX_TZ_QISM — faqat sinov uchun (kichik qismlar)
    let parts = fs.readdirSync(dir).filter(x => x.startsWith(name + '.zip')).sort();
    if (parts.length === 1 && parts[0] !== name + '.zip') { fs.renameSync(path.join(dir, parts[0]), z); parts = [name + '.zip']; }
    if (!parts.length) throw new Error('Arxiv tayyorlanmadi');
    const hajm = parts.reduce((s, x) => s + fs.statSync(path.join(dir, x)).size, 0);
    const izoh = `Zaxira nusxa · ${name.slice(-10)}\n${c.schools} maktab · ${c.students} o‘quvchi · ${c.results} natija\nNusxa tekshirildi: butun. Zaxira parolingiz bilan ochiladi.`;
    for (const chat of chats) for (let i = 0; i < parts.length; i++) await tzYubor(chat, path.join(dir, parts[i]), parts.length > 1 ? `${izoh}\n${i + 1}-qism (${parts.length} tadan)` : izoh);
    yoz({ ok_at: now(), hajm, qism: parts.length, xato: '', xato_at: '', urinish: now() });
    return { ok: true, hajm, qism: parts.length };
  } catch (e) {
    const xato = e instanceof HttpErr || e instanceof Error ? String(e.message).slice(0, 200) : 'Noma’lum xato';
    console.error('tashqi zaxira:', xato); yoz({ xato, xato_at: now(), urinish: now() });
    return { ok: false, xato };
  } finally { tzBand = false; if (dir) fs.rmSync(dir, { recursive: true, force: true }); }
}
// Har 10 daqiqada: Toshkent vaqti bilan 02:00–06:00 oralig'ida va oxirgi muvaffaqiyatli nusxa 20 soatdan eski bo'lsa — yuboriladi.
// Xato bo'lsa bir soatdan keyin qayta urinadi (bir kechada ko'pi bilan 4 marta); hammasi o'tmasa CEO'ga Telegram xabari boradi (kuniga bir marta).
// Server kechasi o'chiq bo'lgan bo'lsa (oxirgi nusxa 48 soatdan eski) — kunduzi ham yuboradi.
function tzTek() {
  if (process.env.YX_TEST === '1' || process.env.NO_BOT === '1' || !tzParol()) return;
  const h = tzHolat(), t = Date.now(), soat = new Date(t + 5 * 3600e3).getUTCHours();
  const okYosh = h.ok_at ? t - Date.parse(h.ok_at) : Infinity, urYosh = h.urinish ? t - Date.parse(h.urinish) : Infinity;
  if (okYosh < 20 * 3600e3 || urYosh < 3600e3) return;
  if (!(soat >= 2 && soat < 6) && okYosh < 48 * 3600e3) return;
  tashqiZaxira().then(r => {
    if (r.ok) return;
    const e = getSet('zaxira_tashqi_eslatma'); if (e && Date.now() - Date.parse(e) < 20 * 3600e3) return;
    const c = ceoRow(); if (!c) return; setSet('zaxira_tashqi_eslatma', now());
    notifyUsers([c.id], `Diqqat: bugungi zaxira nusxa Telegramga yuborilmadi. Sabab: ${r.xato}. ${siteUrl()} → Zaxira nusxa sahifasini oching.`);
  }).catch(e => console.error('tashqi zaxira', e));
}
setInterval(() => { try { tzTek(); } catch (e) { console.error('tashqi zaxira', e.message); } }, 10 * 60e3).unref();
// YANGILANISH XATOSI (29.11.2026, AUDIT Y5): serverdagi yangilovchi (yx-update, root) o'rnatish xato bo'lsa data/yangilanish-xato fayliga yozadi.
// Sayt uni o'qib, CEO'ga Telegram orqali bir marta yuboradi va faylni o'chiradi. Ilgari xato faqat jurnalda qolardi — hech kim bilmasdi.
const YX_XATO = path.join(DATA, 'yangilanish-xato');
function yangilanishXato() {
  if (process.env.YX_TEST === '1' || process.env.NO_BOT === '1') return;
  let t = ''; try { t = fs.readFileSync(YX_XATO, 'utf8').slice(0, 1500).trim(); } catch { return; }
  const c = ceoRow(); if (!c || !t) return;
  notifyUsers([c.id], `Diqqat: saytning yangi versiyasi o'rnatilmadi, eski versiya ishlab turibdi (sayt ishlayapti).\n\n${t}\n\nBu xabarni dasturchiga (Claude'ga) yuboring.`);
  try { fs.unlinkSync(YX_XATO); } catch { }
}
setInterval(() => { try { yangilanishXato(); } catch (e) { console.error('yangilanish xatosi', e.message); } }, 60e3).unref();
// KUZATUV (29.11.2026, AUDIT O9 / 2.8): disk to'lib qolsa yoki kunlik zaxira olinmasa — CEO'ga Telegram xabari (bir xil xabar 20 soatda bir marta).
// "Sayt to'xtadi" xabarini sayt o'zi yubora olmaydi — uni serverdagi alohida qorovul (yx-kuzat, install.sh) yuboradi.
const KZ_DISK = +process.env.YX_DISK_FOIZ || 85;
function kuzatXabar(kalit, matn) {
  const k = 'kuzat_' + kalit, e = getSet(k); if (e && Date.now() - Date.parse(e) < 20 * 3600e3) return false;
  const c = ceoRow(); if (!c) return false; setSet(k, now()); notifyUsers([c.id], matn); return true;
}
function kuzatTek() {
  if (process.env.YX_TEST === '1' || process.env.NO_BOT === '1') return;
  try { const st = fs.statfsSync(DATA), ish = st.blocks - st.bfree, foiz = Math.round(ish / Math.max(1, ish + st.bavail) * 100), bosh = st.bavail * st.bsize / 1073741824;
    if (foiz >= KZ_DISK) kuzatXabar('disk', `Diqqat: server diski ${foiz}% to'ldi (bo'sh joy ${bosh.toFixed(1)} GB). To'lib qolsa sayt ishlamay qoladi. Bu xabarni dasturchiga (Claude'ga) yuboring.`); } catch { }
  try { const f = fs.readdirSync(BACKUPS).filter(x => /^yx-\d{4}-\d{2}-\d{2}\.db$/.test(x)).map(x => fs.statSync(path.join(BACKUPS, x)).mtimeMs);
    if (f.length) { const soat = (Date.now() - Math.max(...f)) / 3600e3;
      if (soat > 26) kuzatXabar('zaxira', `Diqqat: serverdagi kunlik zaxira nusxa ${Math.floor(soat)} soatdan beri olinmagan (odatda har kecha 02:30 da). Bu xabarni dasturchiga (Claude'ga) yuboring.`); } } catch { }
  try { zaxiraSinov(); } catch (e) { console.error('zaxira sinovi', e.message); }
}
// 30.11.2026: HAFTALIK TIKLASH SINOVI. Eng oxirgi kunlik nusxa alohida jarayonda (sayt sekinlashmaydi) ochiladi: butunligi (integrity_check),
// jadvallari va o'quvchi/natija soni jonli baza bilan solishtiriladi. Nusxa buzuq yoki keskin kam bo'lsa — CEO'ga Telegram xabari.
// Natija settings.zaxira_sinov da ({at, ok, ...}) — CEO Zaxira sahifasida ko'rsa bo'ladi.
function zaxiraSinov(majburiy) {
  let h = {}; try { h = JSON.parse(getSet('zaxira_sinov') || '{}') || {}; } catch { }
  if (!majburiy && h.at && Date.now() - Date.parse(h.at) < 7 * 864e5) return;
  const f = fs.readdirSync(BACKUPS).filter(x => /^yx-\d{4}-\d{2}-\d{2}\.db$/.test(x)).sort().pop(); if (!f) return;
  const jonli = { o: one('SELECT count(*) n FROM students WHERE active=1').n, n: one('SELECT count(*) n FROM results').n };
  const kod = "const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(process.argv[1],{readOnly:true});const ic=d.prepare('PRAGMA integrity_check').all().map(r=>Object.values(r)[0]).join(';');" +
    "const t=d.prepare(\"SELECT count(*) n FROM sqlite_master WHERE type='table'\").get().n;const o=d.prepare('SELECT count(*) n FROM students WHERE active=1').get().n;const n=d.prepare('SELECT count(*) n FROM results').get().n;console.log(JSON.stringify({ic,t,o,n}))";
  require('node:child_process').execFile(process.execPath, ['--no-warnings', '-e', kod, path.join(BACKUPS, f)], { timeout: 10 * 60e3 }, (e, out) => {
    let r = null; try { r = JSON.parse(String(out).trim()); } catch { }
    const ok = !e && r && r.ic === 'ok' && r.t >= 20 && r.o >= jonli.o * 0.5 && r.n >= jonli.n * 0.5;
    const yoz = { at: now(), fayl: f, ok: !!ok, ...(r || {}), jonli };
    try { runHk("INSERT INTO settings(key,value) VALUES('zaxira_sinov',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", JSON.stringify(yoz)); } catch { }
    if (!ok) kuzatXabar('zaxira_buzuq', `Diqqat: haftalik tekshiruvda oxirgi zaxira nusxa (${f}) ${r && r.ic !== 'ok' ? 'buzuq chiqdi' : !r ? 'ochilmadi' : 'jonli bazadan keskin kam (o‘quvchi ' + r.o + ' / ' + jonli.o + ', natija ' + r.n + ' / ' + jonli.n + ')'}. Bu xabarni dasturchiga (Claude'ga) yuboring.`);
  });
}
setTimeout(() => { try { kuzatTek(); } catch { } }, +process.env.YX_KUZAT_MS || 5 * 60e3).unref(); // ishga tushgandan 5 daqiqa keyin, so'ng har 30 daqiqada
setInterval(() => { try { kuzatTek(); } catch (e) { console.error('kuzatuv', e.message); } }, 30 * 60e3).unref();
A['backup.tashqi'] = async (u, b) => {
  need(u.role === 'ceo', 'Zaxira nusxani faqat CEO boshqaradi');
  if (process.env.YX_TEST === '1') bad('Sinov saytida tashqi zaxira ishlamaydi');
  if (b.pw != null) { // parolni o'rnatish yoki almashtirish
    const pw = String(b.pw); if (pw.length < 8 || pw.length > 128) bad('Parol kamida 8 belgidan iborat bo‘lsin'); if (/[\r\n]/.test(pw)) bad('Parolda bunday belgi bo‘lmasin');
    fs.writeFileSync(TZ_FILE, pw + '\n', { mode: 0o600 }); fs.chmodSync(TZ_FILE, 0o600);
    log(u.id, 'zaxira.tashqi_parol', {});
  } else if (b.ochir) { try { fs.unlinkSync(TZ_FILE); } catch { } log(u.id, 'zaxira.tashqi_ochirish', {}); }
  if (b.hozir) { const r = await tashqiZaxira(); if (!r.ok) bad(r.xato); log(u.id, 'zaxira.tashqi_yuborish', { hajm: r.hajm, qism: r.qism }); }
  return { tashqi: tzInfo() };
};
A['backup.list'] = u => {
  need(u.role === 'ceo', 'Zaxira nusxalarni faqat CEO ko‘radi');
  const tk = new Set(all("SELECT detail FROM audit WHERE action IN ('zaxira.tiklash','zaxira.tiklandi')").map(r => { try { return JSON.parse(r.detail).safety; } catch { return ''; } }));
  const l = bkFiles().map(x => x.safety ? { ...x, tiklash: tk.has(x.f) } : x), last = l.find(x => !x.safety);
  return { list: l, last: last ? { ...last, ...bkCheck(last.f) } : null, live: countsOf(db), restored: getSet('restored'), yuklab: getSet('zaxira_yuklab'), tashqi: tzInfo() };
};
// 01.12.2026: BAZA HOLATI TEKSHIRUVI (faqat o'qiydi, hech narsani o'zgartirmaydi; javobda faqat sonlar — ism, telefon yo'q).
// SQLite jadvallarining ko'pi bir-biriga «mantiqan» bog'langan (masalan results.student_id → students.id), lekin bazaning o'zida bu qoida
// faqat 4 joyda e'lon qilingan. Shuning uchun bog'lanishlar shu ro'yxatda yozib qo'yilgan va «egasiz» qolgan yozuvlar sanab beriladi.
// Haqiqiy bazaga FOREIGN KEY qo'shish jadvalni qayta qurishni talab qiladi — bu alohida qaror (MIGRATION.md), bu yerda qilinmaydi.
const BAZA_BOG = [ // [bola jadval, ustun, ota jadval, ota ustuni]
  ['classes', 'school_id', 'schools', 'id'], ['students', 'class_id', 'classes', 'id'],
  ['results', 'test_id', 'tests', 'id'], ['results', 'student_id', 'students', 'id'], ['keys', 'test_id', 'tests', 'id'], ['vkeys', 'test_id', 'tests', 'id'], ['wts', 'test_id', 'tests', 'id'], ['tlinks', 'test_id', 'tests', 'id'],
  ['certificates', 'test_id', 'tests', 'id'], ['certificates', 'student_id', 'students', 'id'], ['announcements', 'test_id', 'tests', 'id'], ['announcements', 'school_id', 'schools', 'id'],
  ['approvals', 'test_id', 'tests', 'id'], ['approvals', 'user_id', 'users', 'id'],
  ['users', 'school_id', 'schools', 'id'], ['users', 'class_id', 'classes', 'id'], ['sessions', 'user_id', 'users', 'id'], ['user_til', 'user_id', 'users', 'id'], ['push_subs', 'user_id', 'users', 'id'],
  ['threads', 'user_id', 'users', 'id'], ['threads', 'class_id', 'classes', 'id'], ['threads', 'student_id', 'students', 'id'], ['messages', 'thread_id', 'threads', 'id'], ['reads', 'thread_id', 'threads', 'id'], ['msg_hidden', 'msg_id', 'messages', 'id'],
  ['student_phones', 'student_id', 'students', 'id'], ['phone_hints', 'student_id', 'students', 'id'], ['notes', 'student_id', 'students', 'id'], ['rnotes', 'student_id', 'students', 'id'],
  ['yol_prog', 'student_id', 'students', 'id'], ['kj_prog', 'student_id', 'students', 'id'], ['javoblar', 'student_id', 'students', 'id'], ['dars_voqea', 'student_id', 'students', 'id'],
  ['obunalar', 'student_id', 'students', 'id'], ['obuna_sorov', 'student_id', 'students', 'id'], ['tg_requests', 'student_id', 'students', 'id'], ['tg_requests', 'class_id', 'classes', 'id'],
  ['itests', 'school_id', 'schools', 'id'], ['itests', 'class_id', 'classes', 'id'], ['iresults', 'itest_id', 'itests', 'id'], ['iresults', 'student_id', 'students', 'id'],
  ['utests', 'class_id', 'classes', 'id'], ['uholat', 'class_id', 'classes', 'id'], ['exercises', 'user_id', 'users', 'id'], ['ex_answers', 'exercise_id', 'exercises', 'id'], ['ex_answers', 'student_id', 'students', 'id'],
];
// BOG'LANISH QOIDALARI BAZANING O'ZIDA (01.12.2026, Siroj qarori). Yuqoridagi har bog'lanish uchun bazaga ikki qoida (trigger) qo'yiladi:
// bola jadvalga yozuv qo'shilganda yoki bog'lovchi ustuni o'zgarganda ota yozuv mavjud bo'lmasa — yozuv RAD etiladi (egasiz yozuv paydo bo'lmaydi).
// Bo'sh, 0, NULL va manfiy qiymat «bog'lanmagan» degani — ularga tegilmaydi (kod shunday ishlatadi: masalan savatdagi o'quvchining javoblari manfiy raqam bilan turadi). Jadval qayta qurilmaydi, mavjud yozuvlar o'zgarmaydi.
// Hozircha faqat SINOV muhitida yoqilgan (YX_TEST=1) va avtomatik sinovlarda (YX_BOG=1). Asosiy saytda yoqish — Siroj qarori bilan (MIGRATION.md):
// avval `baza.tekshir` haqiqiy bazadagi egasiz yozuvlar sonini ko'rsatishi kerak. O'chirilgan holatda qoidalar bazadan olib tashlanadi.
const BOG_QATTIQ = process.env.YX_TEST === '1' || process.env.YX_BOG === '1';
function bogOrnat() {
  const jad = new Set(all("SELECT name FROM sqlite_master WHERE type='table'").map(r => r.name)); let n = 0;
  for (const [b, c, o, oc] of BAZA_BOG) {
    const nom = `bog_${b}_${c}`;
    if (!BOG_QATTIQ || !jad.has(b) || !jad.has(o)) { db.exec(`DROP TRIGGER IF EXISTS ${nom}_i; DROP TRIGGER IF EXISTS ${nom}_u;`); continue; }
    const shart = `NEW.${c} IS NOT NULL AND NEW.${c}<>'' AND NEW.${c}>0 AND NOT EXISTS(SELECT 1 FROM ${o} WHERE ${oc}=NEW.${c})`, xabar = `bog‘lanish buzildi: ${b}.${c} → ${o}.${oc}`;
    db.exec(`CREATE TRIGGER IF NOT EXISTS ${nom}_i BEFORE INSERT ON ${b} WHEN ${shart} BEGIN SELECT RAISE(ABORT, '${xabar}'); END;
      CREATE TRIGGER IF NOT EXISTS ${nom}_u BEFORE UPDATE OF ${c} ON ${b} WHEN ${shart} BEGIN SELECT RAISE(ABORT, '${xabar}'); END;`); n++;
  }
  return n;
}
function bazaHolat() {
  const jad = new Set(all("SELECT name FROM sqlite_master WHERE type='table'").map(r => r.name)), ust = t => new Set(all(`PRAGMA table_info(${t})`).map(c => c.name));
  const ixBosh = t => all(`PRAGMA index_list(${t})`).map(i => (all(`PRAGMA index_info(${i.name})`)[0] || {}).name); // har indeksning birinchi ustuni
  const pkBosh = t => { const p = all(`PRAGMA table_info(${t})`).filter(c => c.pk).sort((x, y) => x.pk - y.pk); return p.length ? p[0].name : ''; };
  const egasiz = [], indekssiz = [];
  for (const [b, c, o, oc] of BAZA_BOG) {
    if (!jad.has(b) || !jad.has(o) || !ust(b).has(c)) continue;
    const n = one(`SELECT count(*) n FROM ${b} x WHERE x.${c} IS NOT NULL AND x.${c}<>'' AND x.${c}>0 AND NOT EXISTS(SELECT 1 FROM ${o} y WHERE y.${oc}=x.${c})`).n;
    if (n) egasiz.push({ jadval: b, ustun: c, ota: o, son: n });
    if (pkBosh(b) !== c && !ixBosh(b).includes(c)) indekssiz.push(b + '(' + c + ')');
  }
  const ic = all('PRAGMA integrity_check').map(r => Object.values(r)[0]), fk = all('PRAGMA foreign_key_check');
  return { butun: ic.length === 1 && ic[0] === 'ok', butun_xabar: ic.slice(0, 5), fk_yoqilgan: one('PRAGMA foreign_keys').foreign_keys === 1, fk_buzilgan: fk.length,
    bog_qattiq: BOG_QATTIQ, bog_qoida: one("SELECT count(*) n FROM sqlite_master WHERE type='trigger' AND name LIKE 'bog\\_%' ESCAPE '\\'").n, kutmoqda: [...MIG_KUT].map(([id, x]) => ({ id, izoh: x.izoh })),
    jadvallar: jad.size, indekslar: one("SELECT count(*) n FROM sqlite_master WHERE type='index'").n, bog: BAZA_BOG.length, egasiz, indekssiz,
    migratsiyalar: all('SELECT id,at FROM migrations ORDER BY id'), jurnal: one('PRAGMA journal_mode').journal_mode, hajm_mb: Math.round((one('PRAGMA page_count').page_count * one('PRAGMA page_size').page_size) / 1048576 * 10) / 10 };
}
A['baza.tekshir'] = u => { need(u.role === 'ceo', 'Baza holatini faqat CEO ko‘radi'); return bazaHolat(); };
A['backup.check'] = (u, b) => { need(u.role === 'ceo'); return { ...bkFind(b.f), ...bkCheck(b.f) }; };
// Xavfli amal oldidan CEO parolini (parol o'rnatilmagan bo'lsa PIN kodini) QAYTA so'rash. 5 ta xato urinish — 15 daqiqa to'xtam; rad etilgani tarixga yoziladi.
function sirQayta(u, sir0, ish, radAmal) {
  const rk = 'pw:' + u.id; if (failBlocked(rk)) bad('Ko‘p marta xato kiritildi. 15 daqiqadan keyin urinib ko‘ring');
  const me = one('SELECT pin,pass FROM users WHERE id=?', u.id), sir = String(sir0 == null ? '' : sir0).slice(0, 128);
  const togri = !!sir && (me.pass ? passOk(sir, me.pass) : /^\d{6}$/.test(sir) && !!me.pin && (me.pin === pinH(sir) || me.pin === pinH1(sir)));
  if (!togri) { if (sir) { failBump(rk, 5); log(u.id, radAmal, {}); } bad(me.pass ? ish + ' uchun parolingizni qayta kiriting' + (sir ? ': parol noto‘g‘ri' : '') : ish + ' uchun PIN kodingizni qayta kiriting' + (sir ? ': PIN noto‘g‘ri' : '')); }
}
// RUXSAT KUTAYOTGAN MIGRATSIYA (01.12.2026): asosiy saytda ma'lumotni o'zgartiradigan migratsiya faqat shu amal bilan, bittalab bajariladi.
// Shartlar: faqat CEO; migratsiyaning aniq nomi; parol yoki PIN qayta; oldin hozirgi bazaning nusxasi olinadi («Zaxira nusxa» ro'yxatida ko'rinadi).
A['migratsiya.ruxsat'] = (u, b) => {
  need(u.role === 'ceo', 'Migratsiyaga faqat CEO ruxsat beradi'); need(!u._demo, 'Namuna kabinetda migratsiya bajarilmaydi');
  const id = String(b.id || ''), m = MIG_KUT.get(id); if (!m) bad('Bunday ruxsat kutayotgan migratsiya yo‘q');
  if (b.confirm !== id) bad('Tasdiqlash uchun migratsiya nomini aynan yozing');
  sirQayta(u, b.sir, 'Migratsiya', 'migratsiya.rad');
  const safe = oldinNom(); fs.mkdirSync(BACKUPS, { recursive: true }); db.exec(`VACUUM INTO '${safe.replace(/'/g, "''")}'`); try { fs.chmodSync(safe, 0o600); } catch { }
  if (!migBajar(id, m.fn)) bad('Migratsiya bajarilmadi: baza o‘zgarmadi. Sababi server jurnalida');
  MIG_KUT.delete(id); log(u.id, 'migratsiya.ruxsat', { id, nusxa: path.basename(safe) });
  return { ok: true, nusxa: path.basename(safe), info: one('SELECT info FROM migrations WHERE id=?', id).info };
};
A['backup.restore'] = (u, b) => {
  need(u.role === 'ceo', 'Bazani faqat CEO tiklaydi');
  if (b.confirm !== 'TIKLASH') bad('Tasdiqlash uchun TIKLASH deb yozing');
  // QO'SHIMCHA TASDIQ (01.12.2026, AUDIT Y4 ning qolgan qismi): ochiq qolgan kabinetdan yoki o'g'irlangan kirish belgisi bilan bazani
  // almashtirib bo'lmasin — CEO parolini (parol o'rnatilmagan bo'lsa PIN kodini) QAYTA kiritadi. 5 ta xato urinish — 15 daqiqa to'xtam.
  need(!u._demo, 'Namuna kabinetda bazani tiklab bo‘lmaydi');
  sirQayta(u, b.sir, 'Tiklash', 'zaxira.tiklash.rad');
  const x = bkFind(b.f), c = bkCheck(x.f); if (!c.ok) bad('Bu nusxa buzilgan — undan tiklab bo‘lmaydi. Boshqa kunni tanlang');
  // hozirgi baza yo'qolmasin: avval uning o'zi alohida nusxaga olinadi
  const safe = oldinNom();
  db.exec(`VACUUM INTO '${safe.replace(/'/g, "''")}'`);
  const tmp = path.join(DATA, 'restore.tmp'); fs.copyFileSync(path.join(BACKUPS, x.f), tmp);
  log(u.id, 'zaxira.tiklash', { from: x.f, safety: path.basename(safe) });
  fs.writeFileSync(path.join(DATA, 'restored.json'), JSON.stringify({ by: u.id, from: x.f, safety: path.basename(safe), at: now() }));
  fs.renameSync(tmp, path.join(DATA, 'restore.db'));
  setTimeout(() => { try { db.close(); } catch { } process.exit(0); }, 500); // server o'zi qayta ishga tushadi va nusxani oladi
  return { ok: true, safety: path.basename(safe) };
};
A['settings.get'] = u => {
  need(u.role === 'ceo');
  const o = {}; for (const k of SET_KEYS) o[k] = k === 'bot_token' || k === 'el_key' ? (getSet(k) ? '••••••' + getSet(k).slice(-4) : '') : getSet(k);
  o.el_ok = !!getSet('el_key');
  o.sch_name ||= 'KARAKUL INTERNATIONAL SCHOOL'; o.sch_address ||= 'Qorako‘l tumani, Buxoro viloyati';
  o.signer ||= 'Abdurashidov G‘ulom O‘ktamovich'; o.signer_role ||= 'Loyiha rahbari';
  for (const k in DEFAULT_TEXTS) o[k] ||= DEFAULT_TEXTS[k];
  for (const k in CERT_DEF) o[k] ||= CERT_DEF[k];
  o.cert_def = CERT_DEF;
  o.bot_username = getSet('bot_username'); o.bot_error = getSet('bot_error');
  o.tg_users = one('SELECT count(*) n FROM tg_users').n;
  return o;
};
A['settings.save'] = async (u, b) => {
  need(u.role === 'ceo');
  if (!SET_KEYS.includes(b.key)) bad('Noma‘lum sozlama');
  let v = String(b.value ?? '');
  if (['logo', 'imzo', 'muhr'].includes(b.key) && v && !/^data:image\/(png|jpeg|webp);base64,/.test(v)) bad('Rasm PNG yoki JPG bo‘lishi kerak');
  if (b.key === 'bot_token' && v) {
    v = v.trim();
    let me = null; try { me = await (await fetch(`${TG_API}/bot${v}/getMe`, { signal: AbortSignal.timeout(15000) })).json(); } catch (e) {}
    if (!me) bad('Telegram‘ga ulanib bo‘lmadi. Server internetini tekshiring.');
    if (!me.ok) bad('Kalit noto‘g‘ri. BotFather bergan kalitni to‘liq nusxalang.');
    setSet('bot_username', me.result.username); setSet('bot_error', '');
  }
  if (b.key === 'el_key' && v) { v = v.trim(); await ovKalitSina(v); } // (02.12.2026) Ustoz ovozi: kalit ishlashini tekshiramiz
  if (b.key === 'ceo_phone') v = phone9(v);
  if (b.key === 'ov_yasash') v = v === '1' ? '1' : '0';
  if (b.key === 'ov_kun' || b.key === 'ov_oy') { v = String(Math.max(0, Math.min(1e8, Math.floor(+v) || 0))); }
  setSet(b.key, v);
  if (b.key === 'bot_token' && process.env.YX_TEST !== '1') tgLoop();
  log(u.id, 'sozlama', { key: b.key });
  return { ok: true, bot_username: getSet('bot_username') };
};
A['cert.assets'] = () => ({ logo: getSet('logo'), imzo: getSet('imzo'), muhr: getSet('muhr'), signer: getSet('signer') || 'Abdurashidov G‘ulom O‘ktamovich', signer_role: getSet('signer_role') || 'Loyiha rahbari', site: siteUrl(), ...certTexts() });


module.exports = { bogOrnat, tzChats, zipEnc };
