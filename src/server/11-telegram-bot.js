'use strict';
// MODUL: 11-telegram-bot. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const crypto = require('node:crypto');
const { db } = require('./00-bosh');
const { all, log, migrate, now, one, run, tx } = require('./01-baza-sxema');
const { bad, can, clsHarf, clsName, fixName, gradeOf, isTeam, need, phone9, str } = require('./02-yordamchi');
const { announced, sardorIds } = require('./03-imtihon-bali');
const { A, nameKey } = require('./05-maktab-sinf-oquvchi');
const { PB_TOPIC } = require('./06-misollar-bazasi');
const { ensurePin, pinTarget, pinTargetsOfPhone } = require('./08-imtihon-pin-jamoa-tarix');
const { MAX_KIDS, ceoId, checkPhone, extraPhones, getSet, kidsOfPhone, rahbarsOf, setSet, siteUrl, studentInfo, today } = require('./09-ota-ona-sozlama');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const demoIds = (...a) => require('./14-tuman-namuna-kabinet').demoIds(...a);
const pushUsers = (...a) => require('./15-bildirishnoma').pushUsers(...a);
// ---------------------------------------------------------------- telegram
const TG_API = process.env.TG_API || 'https://api.telegram.org';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function tg(method, body) {
  if (process.env.YX_TEST === '1') return null; // sinov sayti: haqiqiy odamlarga Telegram orqali hech narsa yuborilmaydi
  const token = getSet('bot_token'); if (!token) return null;
  try {
    const r = await fetch(`${TG_API}/bot${token}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    return await r.json();
  } catch (e) { return null; }
}
// «Masalan: …» qatori qalin chiqadi (suratdagidek)
const tgHtml = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/^(Masalan: .*)$/gm, '<b>$1</b>');
const tgSend = (chat_id, text, extra = {}) => tg('sendMessage', /^Masalan: /m.test(text) ? { chat_id, text: tgHtml(text), parse_mode: 'HTML', disable_web_page_preview: true, ...extra } : { chat_id, text, disable_web_page_preview: true, ...extra });
const chatsOfPhone = p => p ? all('SELECT chat_id FROM tg_users WHERE phone=?', p).map(r => r.chat_id) : [];
function notifyUsers(userIds, msg) {
  const seen = new Set();
  for (const id of userIds) {
    const x = one('SELECT role,phone FROM users WHERE id=? AND active=1', id); if (!x) continue;
    const p = x.role === 'ceo' ? phone9(getSet('ceo_phone')) : phone9(x.phone);
    for (const c of chatsOfPhone(p)) if (!seen.has(c)) { seen.add(c); tgSend(c, msg); }
  }
}
function notifyAnnounce(testId, schoolId) {
  const t = one('SELECT name FROM tests WHERE id=?', testId);
  const kids = all('SELECT s.id,s.name,s.phone FROM students s JOIN classes c ON c.id=s.class_id WHERE c.school_id=? AND s.active=1', schoolId);
  const byChat = {};
  for (const k of kids) {
    const phones = new Set([phone9(k.phone), ...all('SELECT phone FROM student_phones WHERE student_id=?', k.id).map(r => r.phone)].filter(Boolean));
    for (const p of phones) for (const c of chatsOfPhone(p)) (byChat[c] ||= []).push(k.name);
  }
  for (const [c, names] of Object.entries(byChat))
    tgSend(c, `Assalomu alaykum! "${t.name}" sinovi natijalari e‘lon qilindi.\n${names.join(', ')} natijasini ko‘rish: ${siteUrl()}`);
  const staff = all("SELECT id FROM users WHERE active=1 AND ((role='direktor' AND school_id=?) OR (role='rahbar' AND class_id IN (SELECT id FROM classes WHERE school_id=?)))", schoolId, schoolId).map(r => r.id);
  notifyUsers(staff, `"${t.name}" sinovi natijalari e‘lon qilindi. Ko‘rish: ${siteUrl()}`);
}
// Telegram orqali tasdiqlangan raqam egasiga PIN: yangi kabinet — yangi PIN; PIN'i bor bo'lsa — faqat /pin buyrug'ida (yangi) beriladi,
// chunki eski PIN bazada xesh ko'rinishida (ko'rsatib bo'lmaydi). renew=true: eski PIN o'rniga yangisi (eskisi ishlamay qoladi).
function grantByPhone(p, renew = false) {
  if (!p) return [];
  const got = [];
  for (const t of pinTargetsOfPhone(p)) {
    if (t.kind === 'jamoa' || t.kind === 'tekshiruvchi') { if (t.user?.pin) got.push(renew ? ensurePin(t, null, true) : { bor: true, name: t.name, kind: 'jamoa' }); continue; }
    if (t.user && t.user.pin && phone9(t.user.phone) && phone9(t.user.phone) !== p) continue; // PIN egasining raqami boshqa — bermaymiz
    got.push(ensurePin(t, null, renew));
  }
  return got;
}
const ROLE_UZ = { ota: 'Ota-ona', rahbar: 'Sinf rahbari', direktor: 'Direktor', jamoa: 'Jamoa a‘zosi', tekshiruvchi: 'Tekshiruvchi' };
// PIN xabari (03.12.2026, Siroj): ota-ona PIN'i yonida farzandlar ismi yoziladi — bitta raqamdagi hamma farzand uchun PIN bitta ekani ko'rinsin.
// ask=true (/pin): PIN'i bor kabinetlar uchun darhol yangi PIN berilmaydi — avval "Yangi PIN olasizmi?" deb so'raladi (PIN_KB).
const pinNom = g => g.kind === 'ota' && g.kids && g.kids.length ? `Ota-ona — ${g.kids.length > 1 ? 'farzandlaringiz' : 'farzandingiz'}: ${g.kids.join(', ')}` : `${ROLE_UZ[g.kind] || ''} — ${g.name}`;
const pinBir = g => g.kind === 'ota' && g.kids && g.kids.length > 1 ? `\n(${g.kids.length} farzandingiz uchun bitta PIN)` : '';
const PIN_KB = { reply_markup: { inline_keyboard: [[{ text: 'Ha, yangi PIN', callback_data: 'pn:1' }, { text: 'Yo‘q, eskisi qolsin', callback_data: 'pn:0' }]] } };
function pinMessage(got, ask) {
  const yangi = got.filter(g => g.pin), bor = got.filter(g => !g.pin);
  let m = '';
  if (yangi.length) m += 'Sizning PIN kodingiz:\n\n' + yangi.map(g => `${pinNom(g)}\nPIN: ${g.pin}${pinBir(g)}`).join('\n\n');
  if (bor.length) m += (m ? '\n\n' : '') + 'Sizda PIN kod bor:\n' + bor.map(pinNom).join('\n') +
    (ask ? '\n\nYangi PIN olasizmi? Yangisi kelgach, eski PIN ishlamay qoladi.' : '\n\nPIN kodni unutgan bo‘lsangiz, /pin deb yozing — yangi PIN keladi (eskisi ishlamay qoladi).');
  return m + `\n\nSaytga kirish: ${siteUrl()}\nPIN kodni hech kimga bermang.`;
}
// ================= Natija varaqalari: imtihondan platformaga ko'prik (QR -> bot -> ota-ona PIN kodi)
// Varaqadagi kod maxfiy kalit bilan imzolanadi: faqat qog'oz varaqani olgan odam bolaga ulana oladi.
const varaqSir = () => { let s = getSet('varaq_sir'); if (!s) { s = crypto.randomBytes(24).toString('hex'); setSet('varaq_sir', s); } return s; };
const varaqKod = id => 'v' + id + '_' + crypto.createHmac('sha256', varaqSir()).update('varaq:' + id).digest('hex').slice(0, 12);
const varaqSid = k => { const m = /^v(\d+)_([0-9a-f]{12})$/.exec(String(k || '')); return m && varaqKod(+m[1]) === m[0] ? +m[1] : 0; };
function varaqBogla(sid, p) {
  const s = one('SELECT id,name,phone,manba,ozi FROM students WHERE id=? AND active=1', sid);
  if (!s || !p) return 'Bu varaqadagi o‘quvchi topilmadi. Sinf rahbariga murojaat qiling.';
  const bor = new Set([phone9(s.phone), ...extraPhones(sid)].filter(Boolean));
  if (!bor.has(p)) {
    if (bor.size >= 3) return 'Bu o‘quvchiga allaqachon 3 ta raqam ulangan. Yana ulash uchun sinf rahbariga murojaat qiling.';
    if (kidsOfPhone(p).length >= MAX_KIDS) return `Raqamingizga allaqachon ${MAX_KIDS} nafar o‘quvchi ulangan. Sinf rahbariga murojaat qiling.`;
    run('INSERT OR IGNORE INTO student_phones(student_id,phone) VALUES(?,?)', sid, p);
    if (!s.manba && !(s.ozi > 0)) run("UPDATE students SET manba='imtihon' WHERE id=?", sid);
    log(null, 'varaq.ulash', { student_id: sid, name: s.name, phone: p });
  }
  const got = grantByPhone(p);
  return got.length ? pinMessage(got) : 'Raqamingiz ulandi. PIN kodni olish uchun /pin deb yozing.';
}
function varaqRows(t, sc, classId) {
  const bk = {}, tp = {};
  const bankOf = g => { if (!(g in bk)) { const l = one('SELECT b.data FROM tlinks l JOIN tbank b ON b.id=l.bank_id WHERE l.test_id=? AND l.grade=?', t.id, g); try { bk[g] = l ? JSON.parse(l.data) : null; } catch { bk[g] = null; } } return bk[g]; };
  const topicOf = pid => { if (!(pid in tp)) { const p = one('SELECT topic FROM probs WHERE id=?', pid); tp[pid] = p ? (PB_TOPIC[p.topic]?.name || '') : ''; } return tp[pid]; };
  const rows = all(`SELECT s.id,s.name,s.phone,c.id cid,c.name cls,c.grade,r.absent,r.score,r.qn,r.ok,r.nq,r.bits,r.variant FROM results r
    JOIN students s ON s.id=r.student_id JOIN classes c ON c.id=s.class_id WHERE r.test_id=? AND c.school_id=? AND s.active=1 ORDER BY c.grade,c.name,s.name`, t.id, sc.id)
    .filter(r => !classId || r.cid === classId);
  return rows.map(r => {
    const bits = String(r.bits || ''), qs = (bankOf(r.grade)?.[r.variant || 'A'] || bankOf(r.grade)?.A)?.qs || [];
    const xato = [], mavzu = [];
    [...bits].forEach((c, i) => { if (c !== '0') return; xato.push(i + 1); const m = qs[i]?.pid ? topicOf(qs[i].pid) : ''; if (m && !mavzu.includes(m)) mavzu.push(m); });
    const chats = new Set(); for (const p of new Set([phone9(r.phone), ...extraPhones(r.id)].filter(Boolean))) for (const c of chatsOfPhone(p)) chats.add(c);
    return { id: r.id, name: r.name, cid: r.cid, cls: r.cls, grade: r.grade, absent: r.absent ? 1 : 0, score: r.score, qn: r.qn, ok: r.ok, nq: r.nq, bits: bits ? 1 : 0, xato, mavzu, chats: [...chats] };
  });
}
const varaqMumkin = u => u.role === 'ceo' || (isTeam(u) && can(u, 'pin_korish'));
const varaqTS = b => {
  const t = one('SELECT id,name,date FROM tests WHERE id=?', +b?.test_id), sc = one('SELECT * FROM schools WHERE id=?', +b?.school_id);
  if (!t || !sc) bad('Imtihon yoki maktab topilmadi'); if (!announced(t.id, sc.id)) bad('Avval bu maktab natijasi e‘lon qilinsin');
  return [t, sc];
};
A['varaq.list'] = (u, b) => {
  need(varaqMumkin(u)); const [t, sc] = varaqTS(b);
  const rows = varaqRows(t, sc, +b.class_id || 0).map(r => ({ ...r, ul: r.chats.length ? 1 : 0, chats: undefined, kod: r.absent ? '' : varaqKod(r.id) }));
  return { test: t.name, date: t.date, school: mkNum(sc.num), bot: getSet('bot_username'), rows, tg: getSet(`varaq_tg:${t.id}:${sc.id}`) };
};
// natijani botga allaqachon ulangan ota-onalarga Telegram orqali yuborish (bir maktabga bir marta; qayta yuborish alohida so'raladi)
A['varaq.tg'] = (u, b) => {
  need(varaqMumkin(u)); const [t, sc] = varaqTS(b); const k = `varaq_tg:${t.id}:${sc.id}`;
  if (getSet(k) && !b.yana) bad('Bu maktab natijalari avval yuborilgan');
  const byChat = {};
  for (const r of varaqRows(t, sc, 0)) {
    if (r.absent || r.score == null || !r.chats.length) continue;
    const l = [`${r.name} (${r.cls} sinf): ${r.qn === 100 ? `100 balldan ${r.score} ball` : `${r.qn} tadan ${r.score} tasi to‘g‘ri`}`];
    if (r.mavzu.length) l.push('Takrorlash kerak bo‘lgan mavzular: ' + r.mavzu.slice(0, 6).join('; '));
    else if (r.bits && !r.xato.length) l.push('Hamma savolga to‘g‘ri javob berdi.');
    for (const c of r.chats) (byChat[c] ||= []).push(l.join('\n'));
  }
  const n = Object.keys(byChat).length;
  for (const [c, l] of Object.entries(byChat)) tgSend(c, `Assalomu alaykum! "${t.name}" imtihoni natijasi:\n\n${l.join('\n\n')}\n\nBatafsil: ${siteUrl()}`);
  setSet(k, now()); log(u.id, 'varaq.telegram', { test: t.name, maktab: mkNum(sc.num), soni: n });
  return { n };
};
// ================= Ketma-ket kunlar (olov) va haftalik hisobot
// Bola misol yechgan har kun o'quv yo'li xulosasidagi `days` ro'yxatiga tushadi. Ketma-ket kunlar soni shu ro'yxatdan SERVERDA sanaladi.
const kunOldin = n => new Date(Date.parse(today()) - n * 864e5).toISOString().slice(0, 10);
function olovOf(sm) {
  if (!sm || typeof sm !== 'object') return { cur: 0, best: 0, bugun: false };
  const D = sm.days && typeof sm.days === 'object' && !Array.isArray(sm.days) ? sm.days : null, td = today();
  let cur = 0, uzun = 0;
  if (D) {
    const bor = d => Object.prototype.hasOwnProperty.call(D, d);
    let i = bor(td) ? 0 : 1; while (i < 400 && bor(kunOldin(i))) { cur++; i++; }
    let run = 0, old = ''; for (const d of Object.keys(D).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort()) { run = old && Date.parse(d) - Date.parse(old) === 864e5 ? run + 1 : 1; old = d; if (run > uzun) uzun = run; }
  } else if (sm.last === td || sm.last === kunOldin(1)) cur = Math.max(0, Math.floor(+sm.streak || 0));
  const best = Math.min(3660, Math.max(cur, uzun, Math.floor(+sm.best || 0) || 0));
  return { cur, best, bugun: D ? Object.prototype.hasOwnProperty.call(D, td) : sm.last === td };
}
const yolSum = sid => { try { return (JSON.parse(one('SELECT data FROM yol_prog WHERE student_id=?', sid)?.data || 'null') || {}).sum || null; } catch { return null; } };
// Haftalik hisobot: yakshanba kechqurun (Toshkent 19:00 dan keyin) botga ulangan ota-onaga. Shu hafta yoki o'tgan hafta shug'ullangan bola bo'lsagina yuboriladi.
const hhOff = chat => !!getSet('hh_off:' + chat);
function hhMatn(k, sm) {
  const D = sm && sm.days && typeof sm.days === 'object' ? sm.days : {}; let kun = 0, misol = 0, oldin = 0;
  for (let i = 0; i < 14; i++) { const d = kunOldin(i); if (!Object.prototype.hasOwnProperty.call(D, d)) continue; if (i < 7) { kun++; misol += Math.max(0, Math.round(+D[d] || 0)); } else oldin++; }
  if (!kun && !oldin) return '';
  const o = olovOf(sm), l = [`${k.name}, ${k.cls} sinf`];
  if (!kun) l.push('Shu hafta shug‘ullanmadi. O‘tgan hafta shug‘ullangan edi, eslatib qo‘ying.');
  else { l.push(`Shu hafta 7 kundan ${kun} kun shug‘ullandi`); if (misol) l.push(`${misol} ta misol yechdi`); if (o.cur > 1) l.push(`${o.cur} kun ketma-ket shug‘ullanmoqda`); }
  if (+sm.total > 0) l.push(`Tugatgan mavzulari: ${Math.max(0, +sm.total)} tadan ${Math.max(0, +sm.done || 0)} tasi`);
  if (sm.cur && sm.cur.name) l.push('Hozirgi mavzusi: ' + String(sm.cur.name).slice(0, 90));
  return l.join('\n');
}
const HH_KB = on => ({ reply_markup: { inline_keyboard: [[{ text: on ? 'Haftalik hisobotni o‘chirish' : 'Haftalik hisobotni yoqish', callback_data: 'hh:' + (on ? 0 : 1) }]] } });
function hhYubor() {
  let n = 0;
  for (const t of all('SELECT chat_id,phone FROM tg_users')) {
    if (!t.phone || hhOff(t.chat_id)) continue;
    const l = kidsOfPhone(t.phone).map(id => { const k = studentInfo(id); return k ? hhMatn(k, yolSum(id)) : ''; }).filter(Boolean);
    if (!l.length) continue;
    tgSend(t.chat_id, 'Haftalik hisobot\n\n' + l.join('\n\n') + `\n\nBatafsil: ${siteUrl()}`, HH_KB(true)); n++;
  }
  return n;
}
function hhTek() { // har 10 daqiqada: yakshanba, Toshkent vaqti bilan 19:00 dan keyin, haftasiga bir marta
  try {
    const t = new Date(Date.now() + 5 * 3600e3); if (t.getUTCDay() !== 0 || t.getUTCHours() < 19) return;
    const td = today(); if (getSet('hh_last') === td) return; setSet('hh_last', td);
    const n = hhYubor(); if (n) log(null, 'hisobot.haftalik', { soni: n });
  } catch (e) { console.error('haftalik hisobot', e); }
}
if (process.env.NO_BOT !== '1' && process.env.YX_TEST !== '1') setInterval(hhTek, 10 * 60e3).unref();
const CONTACT_KB = { reply_markup: { keyboard: [[{ text: '📱 Telefon raqamni yuborish', request_contact: true }]], resize_keyboard: true, one_time_keyboard: true } };
const NO_KB = { reply_markup: { remove_keyboard: true } };
const tgState = new Map();

// ---------------------------------------------------------------- Telegram botda ro'yxatdan o'tish (1-bo'lak: savollar va saqlash)
// Viloyat va tumanlar: /mnt/project-files/hududlar/hududlar.json dan (14 hudud, 208 tuman va shahar)
const HUDUD = [{"v":"Qoraqalpog‘iston Respublikasi","t":["Amudaryo tumani","Beruniy tumani","Bo‘zatov tumani","Chimboy tumani","Ellikqal‘a tumani","Kegeyli tumani","Mo‘ynoq tumani","Nukus shahri","Nukus tumani","Qo‘ng‘irot tumani","Qonliko‘l tumani","Qorao‘zak tumani","Shumanay tumani","Taxiatosh tumani","Taxtako‘pir tumani","To‘rtko‘l tumani","Xo‘jayli tumani"]},{"v":"Andijon viloyati","t":["Andijon shahri","Andijon tumani","Asaka tumani","Baliqchi tumani","Bo‘ston tumani","Buloqboshi tumani","Izboskan tumani","Jalaquduq tumani","Marhamat tumani","Oltinko‘l tumani","Paxtaobod tumani","Qo‘rg‘ontepa tumani","Shahrixon tumani","Ulug‘nor tumani","Xo‘jaobod tumani","Xonobod shahri"]},{"v":"Buxoro viloyati","t":["Buxoro shahri","Buxoro tumani","G‘ijduvon tumani","Jondor tumani","Kogon shahri","Kogon tumani","Olot tumani","Peshku tumani","Qorako‘l tumani","Qorovulbozor tumani","Romitan tumani","Shofirkon tumani","Vobkent tumani"]},{"v":"Jizzax viloyati","t":["Arnasoy tumani","Baxmal tumani","Do‘stlik tumani","Forish tumani","G‘allaorol tumani","Jizzax shahri","Mirzacho‘l tumani","Paxtakor tumani","Sharof Rashidov tumani","Yangiobod tumani","Zafarobod tumani","Zarbdor tumani","Zomin tumani"]},{"v":"Qashqadaryo viloyati","t":["Chiroqchi tumani","Dehqonobod tumani","G‘uzor tumani","Kasbi tumani","Kitob tumani","Ko‘kdala tumani","Koson tumani","Mirishkor tumani","Muborak tumani","Nishon tumani","Qamashi tumani","Qarshi shahri","Qarshi tumani","Shahrisabz shahri","Shahrisabz tumani","Yakkabog‘ tumani"]},{"v":"Navoiy viloyati","t":["G‘ozg‘on shahri","Karmana tumani","Konimex tumani","Navbahor tumani","Navoiy shahri","Nurota tumani","Qiziltepa tumani","Tomdi tumani","Uchquduq tumani","Xatirchi tumani","Zarafshon shahri"]},{"v":"Namangan viloyati","t":["Chortoq tumani","Chust tumani","Davlatobod tumani","Kosonsoy tumani","Mingbuloq tumani","Namangan shahri","Namangan tumani","Norin tumani","Pop tumani","To‘raqo‘rg‘on tumani","Uchqo‘rg‘on tumani","Uychi tumani","Yangiqo‘rg‘on tumani"]},{"v":"Samarqand viloyati","t":["Bulung‘ur tumani","Ishtixon tumani","Jomboy tumani","Kattaqo‘rg‘on shahri","Kattaqo‘rg‘on tumani","Narpay tumani","Nurobod tumani","Oqdaryo tumani","Pastdarg‘om tumani","Paxtachi tumani","Payariq tumani","Qo‘shrabot tumani","Samarqand shahri","Samarqand tumani","Toyloq tumani","Urgut tumani"]},{"v":"Surxondaryo viloyati","t":["Angor tumani","Bandixon tumani","Boysun tumani","Denov tumani","Jarqo‘rg‘on tumani","Muzrabot tumani","Oltinsoy tumani","Qiziriq tumani","Qumqo‘rg‘on tumani","Sariosiyo tumani","Sherobod tumani","Sho‘rchi tumani","Termiz shahri","Termiz tumani","Uzun tumani"]},{"v":"Sirdaryo viloyati","t":["Boyovut tumani","Guliston shahri","Guliston tumani","Mirzaobod tumani","Oqoltin tumani","Sardoba tumani","Sayxunobod tumani","Shirin shahri","Sirdaryo tumani","Xovos tumani","Yangiyer shahri"]},{"v":"Toshkent viloyati","t":["Angren shahri","Bekobod shahri","Bekobod tumani","Bo‘ka tumani","Bo‘stonliq tumani","Chinoz tumani","Chirchiq shahri","Nurafshon shahri","Ohangaron shahri","Ohangaron tumani","Olmaliq shahri","Oqqo‘rg‘on tumani","O‘rtachirchiq tumani","Parkent tumani","Piskent tumani","Qibray tumani","Quyichirchiq tumani","Toshkent tumani","Yangiyo‘l shahri","Yangiyo‘l tumani","Yuqorichirchiq tumani","Zangiota tumani"]},{"v":"Farg‘ona viloyati","t":["Bag‘dod tumani","Beshariq tumani","Buvayda tumani","Dang‘ara tumani","Farg‘ona shahri","Farg‘ona tumani","Furqat tumani","Marg‘ilon shahri","Oltiariq tumani","O‘zbekiston tumani","Qo‘qon shahri","Qo‘shtepa tumani","Quva tumani","Quvasoy shahri","Rishton tumani","So‘x tumani","Toshloq tumani","Uchko‘prik tumani","Yozyovon tumani"]},{"v":"Xorazm viloyati","t":["Bog‘ot tumani","Do‘stlik shahri","Gurlan tumani","Hazorasp tumani","Qo‘shko‘pir tumani","Shovot tumani","Tuproqqal‘a tumani","Urganch shahri","Urganch tumani","Xiva shahri","Xiva tumani","Xonqa tumani","Yangiariq tumani","Yangibozor tumani"]},{"v":"Toshkent shahri","t":["Bektemir tumani","Chilonzor tumani","Mirobod tumani","Mirzo Ulug‘bek tumani","Olmazor tumani","Shayxontohur tumani","Sirg‘ali tumani","Uchtepa tumani","Yakkasaroy tumani","Yangihayot tumani","Yashnobod tumani","Yunusobod tumani"]}];
db.exec("CREATE TABLE IF NOT EXISTS royxat(id INTEGER PRIMARY KEY, chat_id TEXT, phone TEXT, viloyat TEXT, tuman TEXT, maktab_num INTEGER, maktab_nom TEXT DEFAULT '', rol TEXT, jins TEXT, fam TEXT, ism TEXT, pat TEXT, sinf TEXT DEFAULT '', status TEXT DEFAULT 'yangi', by INTEGER, at TEXT)");
// "Shu sizmi?" (25.11.2026): bola botda ro'yxatdagi (imtihon uchun kiritilgan) yozuvini tanlasa — o'sha o'quvchining id'si; 0 = "boshqa bola"; NULL = so'ralmagan
migrate('2026-11-25-02-royxat-boglash', () => { db.exec('ALTER TABLE royxat ADD COLUMN boglash INTEGER'); return {}; });
const RX_ROL = { d: 'Direktor', u: 'O‘qituvchi', o: 'O‘quvchi' };
const rxKb = (items, pre, cols = 2) => { const rows = []; for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols).map(x => ({ text: x[1], callback_data: pre + ':' + x[0] }))); return { reply_markup: { inline_keyboard: rows } }; };
const rxQisqa = s => String(s).replace(/ (viloyati|tumani)$/, '');
// Familiya va ism: bitta so'z, faqat harf; bosh harf to'g'rilanadi. Xato bo'lsa null.
// Botda kirill QABUL QILINMAYDI (Siroj 27.11: o'zi qabul qilmasa muammo bo'lmasdi) — lotinda qayta so'raladi.
const KIR = /[\u0400-\u04FF]/, KIRM = 'Iltimos, lotin harflarida yozing.\nMasalan: ';
function rxSoz(v) {
  const x = fixName(v, 40).trim();
  if (x.length < 2 || !/^[A-Za-z‘’\-]+$/.test(x)) return null;
  return x[0].toUpperCase() + x.slice(1);
}
// Otasining ismi: yozilganicha qoladi. Faqat tanlangan jinsga zid bo'lsa to'g'rilanadi (ayol + "o'g'li" → "qizi", "-ovich" → "-ovna" va teskarisi).
function rxPat(v, jins) {
  let x = fixName(v, 60).replace(/\s+/g, ' ').trim();
  if (jins === 'a') x = x.replace(/(^|\s)o[‘’]?g[‘’]?li$/i, '$1qizi').replace(/([oe])vich$/i, '$1vna');
  else x = x.replace(/(^|\s)qizi$/i, '$1o‘g‘li').replace(/([oe])vna$/i, '$1vich');
  return x;
}
// Sinf: "2-B" shaklida. Xato bo'lsa null.
function rxSinf(v) {
  const m = /^\s*(\d{1,2})\s*-\s*([A-Za-zА-Яа-яЁё])\s*$/.exec(String(v || '')); if (!m) return null;
  const g = +m[1]; if (g < 1 || g > 11) return null;
  return g + '-' + clsHarf(m[2].toUpperCase());
}
const rxMaktab = st => st.mnum ? st.mnum + '-maktab' : st.mnom;
const rxJins = st => st.rol === 'o' ? (st.jins === 'a' ? 'qiz bola' : 'o‘g‘il bola') : (st.jins === 'a' ? 'ayol' : 'erkak');
function rxXulosa(st) {
  return 'Tekshiring:\n\n' + st.vil + ', ' + st.tum + '\n' + rxMaktab(st) + '\n' + RX_ROL[st.rol] + ' (' + rxJins(st) + ')' + (st.sinf ? ', ' + st.sinf + (st.rol === 'u' ? ' sinf rahbari' : ' sinf') : '') +
    '\n' + st.fam + ' ' + st.ism + ' ' + st.pat + '\n\nHammasi to‘g‘rimi?';
}
function rxAsk(chat, st) {
  const kim = st.rol === 'o' ? 'O‘quvchining' : '';
  switch (st.step) {
    case 'r_vil': return tgSend(chat, 'Viloyatingizni tanlang:', rxKb(HUDUD.map((h, i) => [i, rxQisqa(h.v)]), 'rv'));
    case 'r_tum': return tgSend(chat, 'Tumaningizni tanlang:', rxKb([...HUDUD[st.vi].t.map((t, i) => [i, rxQisqa(t)]), ['x', 'Boshqa']], 'rt'));
    case 'r_tumtxt': return tgSend(chat, 'Tumaningiz nomini yozing.\nMasalan: Qorako‘l tumani');
    case 'r_mak': return tgSend(chat, 'Maktabingiz raqamini yozing.\nMasalan: 12', rxKb([['n', 'Nomi bor maktab (raqamsiz)']], 'rm', 1));
    case 'r_maknom': return tgSend(chat, 'Maktabingiz nomini to‘liq yozing.\nMasalan: Karakul International School');
    case 'r_rol': return tgSend(chat, 'Siz kimsiz?', rxKb([['d', 'Direktor'], ['u', 'O‘qituvchi'], ['o', 'O‘quvchi']], 'rr', 3));
    case 'r_jins': return st.rol === 'o' ? tgSend(chat, 'O‘quvchi o‘g‘il bolami yoki qiz bola?\nBirini tanlamaguncha davom etmaydi.', rxKb([['e', 'O‘g‘il bola'], ['a', 'Qiz bola']], 'rj'))
      : tgSend(chat, (st.rol === 'd' ? 'Ayol direktormisiz yoki erkak direktor?' : 'Ayol ustozmisiz yoki erkak ustoz?') + '\nBirini tanlamaguncha davom etmaydi.', rxKb([['a', 'Ayol'], ['e', 'Erkak']], 'rj'));
    case 'r_fam': return tgSend(chat, (kim ? kim + ' familiyasini' : 'Familiyangizni') + ' yozing.\nMasalan: ' + (st.jins === 'a' ? 'Karimova' : 'Karimov'));
    case 'r_ism': return tgSend(chat, (kim ? kim + ' ismini' : 'Ismingizni') + ' yozing.\nMasalan: ' + (st.jins === 'a' ? 'Dilfuza' : 'Aziz'));
    case 'r_pat': return tgSend(chat, (kim ? kim + ' otasining ismini' : 'Otangizning ismini') + ' yozing.\nMasalan: ' + (st.jins === 'a' ? 'Anvar qizi' : 'Anvar o‘g‘li'));
    case 'r_sinf': return tgSend(chat, (st.rol === 'u' ? 'Qaysi sinf rahbarisiz?' : 'O‘quvchi nechanchi sinfda o‘qiydi?') + '\nMasalan: 2-B');
    case 'r_ok': return tgSend(chat, rxXulosa(st), rxKb([['y', 'Ha, to‘g‘ri'], ['n', 'Tuzataman']], 'ro'));
  }
}
// ---- "Shu sizmi?": botda yozilgan ism ro'yxatdagi (masalan, imtihon uchun kiritilgan) o'quvchiga o'xshasa, bola o'zi tanlaydi.
// Shunda ikkinchi yozuv ochilmaydi va imtihon natijalari kabinetda ko'rinadi.
const rxSz = w => nameKey(w).replace(/['`]/g, '').replace(/ʻ|ʼ/g, '');
function rxLev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return p[b.length];
}
// ikki so'z bir xil yoki biroz farqli: Aziz ~ Azizbek, Karimov ~ Qarimov, Abdulla ~ Abdullo
const rxSozOx = (a, b) => a === b || (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a)) && Math.abs(a.length - b.length) <= 4) || rxLev(a, b) <= (Math.max(a.length, b.length) >= 6 ? 2 : 1);
function rxIsmOx(full, name) {
  const [f1, i1] = full.split(' ').map(rxSz), w = name.split(' ').map(rxSz); const [f2, i2] = w; if (!f2 || !i2) return false;
  return (rxSozOx(f1, f2) && rxSozOx(i1, i2)) || (rxSozOx(f1, i2) && rxSozOx(i1, f2)); // familiya va ism almashib yozilgan bo'lsa ham
}
// Shu maktabning shu sinf bosqichidagi o'xshash o'quvchilar (ko'pi bilan 3 ta): avval o'z sinfi, keyin aynan bir xil ism.
function rxOxshash(st) {
  const r = { viloyat: st.vil, tuman: st.tum, maktab_num: st.mnum || null, maktab_nom: st.mnom || '' };
  const sc = rxSchool(r, false), g = gradeOf(clsName(st.sinf)); if (!sc || !g) return [];
  const full = st.fam + ' ' + st.ism, p = phone9(st.phone);
  const rows = all('SELECT s.id,s.name,s.phone,c.name cls FROM students s JOIN classes c ON c.id=s.class_id WHERE c.school_id=? AND c.grade=? AND s.active=1', sc.id, g)
    .filter(x => rxIsmOx(full, x.name) && !kidsOfPhone(p).includes(x.id));
  const ok = x => (rxSk(x.cls) === rxSk(st.sinf) ? 0 : 2) + (nameKey(x.name) === nameKey(full) ? 0 : 1);
  return rows.sort((a, b) => ok(a) - ok(b)).slice(0, 3).map(x => ({ ...x, mk: mkNumQ(sc.num) }));
}
function rxSorash(chat, c) {
  if (c.length === 1) return tgSend(chat, 'Bu maktab ro‘yxatida shunga o‘xshash o‘quvchi bor:\n\n' + c[0].name + '\n' + c[0].mk + ' · ' + c[0].cls + ' sinf\n\nShu sizmi?',
    rxKb([[c[0].id, 'Ha, shu men'], ['0', 'Yo‘q, boshqa bola']], 'rb'));
  return tgSend(chat, 'Bu maktab ro‘yxatida shunga o‘xshash o‘quvchilar bor. Qaysi biri sizsiz?',
    rxKb([...c.map(x => [x.id, x.name + ' · ' + x.cls]), ['0', 'Hech biri emas, men boshqa bolaman']], 'rb', 1));
}
function rxSave(chat, st) {
  const old = one("SELECT id FROM royxat WHERE phone=? AND rol=? AND fam=? AND ism=? AND status='yangi'", st.phone, st.rol, st.fam, st.ism);
  if (old) run('UPDATE royxat SET chat_id=?,viloyat=?,tuman=?,maktab_num=?,maktab_nom=?,jins=?,pat=?,sinf=?,boglash=?,at=? WHERE id=?', chat, st.vil, st.tum, st.mnum || null, st.mnom || '', st.jins, st.pat, st.sinf || '', st.bog ?? null, now(), old.id);
  else run('INSERT INTO royxat(chat_id,phone,viloyat,tuman,maktab_num,maktab_nom,rol,jins,fam,ism,pat,sinf,boglash,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)', chat, st.phone, st.vil, st.tum, st.mnum || null, st.mnom || '', st.rol, st.jins, st.fam, st.ism, st.pat, st.sinf || '', st.bog ?? null, now());
  return old ? old.id : one('SELECT max(id) m FROM royxat WHERE chat_id=?', chat).m;
}
// Tugma bosilganda. true qaytarsa — shu yerda hal bo'ldi.
function rxCallback(chat, st, k, v) {
  if (!/^r[vtmrjob]$/.test(k) || !String(st.step || '').startsWith('r_')) return false;
  if (k === 'rv' && HUDUD[+v]) { st.vi = +v; st.vil = HUDUD[+v].v; st.step = 'r_tum'; }
  else if (k === 'rt' && st.vi != null) { if (v === 'x') st.step = 'r_tumtxt'; else if (HUDUD[st.vi].t[+v]) { st.tum = HUDUD[st.vi].t[+v]; st.step = 'r_mak'; } }
  else if (k === 'rm' && st.step === 'r_mak') st.step = 'r_maknom';
  else if (k === 'rr' && RX_ROL[v] && st.tum && (st.mnum || st.mnom)) { st.rol = v; st.step = 'r_jins'; }
  else if (k === 'rj' && (v === 'a' || v === 'e') && st.rol) { st.jins = v; st.step = 'r_fam'; }
  else if (k === 'ro' && st.step === 'r_ok') {
    if (v === 'n') { const p = st.phone; tgState.set(chat, { step: 'r_vil', phone: p }); tgSend(chat, 'Yaxshi, qaytadan to‘ldiramiz.'); rxAsk(chat, tgState.get(chat)); return true; }
    const c = st.rol === 'o' ? rxOxshash(st) : [];
    if (c.length) { st.cands = c.map(x => x.id); st.step = 'r_bog'; rxSorash(chat, c); return true; }
    const rid = rxSave(chat, st); tgState.delete(chat); rxProcess(rid); return true;
  }
  else if (k === 'rb' && st.step === 'r_bog') {
    if (v !== '0' && !(st.cands || []).includes(+v)) return true;
    st.bog = +v; const rid = rxSave(chat, st); tgState.delete(chat); rxProcess(rid); return true;
  }
  rxAsk(chat, st); return true;
}
// Matn yozilganda. true qaytarsa — shu yerda hal bo'ldi.
function rxText(chat, st, txt) {
  if (!st || !String(st.step || '').startsWith('r_') || !txt || txt.startsWith('/')) return false;
  const yana = m => { tgSend(chat, m); return true; };
  switch (st.step) {
    case 'r_tumtxt': { if (KIR.test(txt)) return yana(KIRM + 'Qorako‘l tumani'); const t = fixName(txt, 60).trim(); if (t.length < 3) return yana('Tuman nomini to‘liq yozing.\nMasalan: Qorako‘l tumani'); st.tum = t; st.step = 'r_mak'; break; }
    case 'r_mak': { if (!/^\d{1,4}$/.test(txt) || +txt < 1) return yana('Faqat maktab raqamini yozing.\nMasalan: 12\n\nMaktabingizning raqami bo‘lmasa, yuqoridagi «Nomi bor maktab» tugmasini bosing.'); st.mnum = +txt; st.mnom = ''; st.step = 'r_rol'; break; }
    case 'r_maknom': { if (KIR.test(txt)) return yana(KIRM + 'Karakul International School'); const t = fixName(txt, 80).replace(/\s+/g, ' ').trim(); if (t.length < 4) return yana('Maktab nomini to‘liq yozing.\nMasalan: Karakul International School'); st.mnom = t; st.mnum = 0; st.step = 'r_rol'; break; }
    case 'r_fam': { if (KIR.test(txt)) return yana(KIRM + (st.jins === 'a' ? 'Karimova' : 'Karimov')); const t = rxSoz(txt); if (!t) return yana('Familiya bitta so‘z bo‘lsin, faqat harflar bilan.\nMasalan: ' + (st.jins === 'a' ? 'Karimova' : 'Karimov')); st.fam = t; st.step = 'r_ism'; break; }
    case 'r_ism': { if (KIR.test(txt)) return yana(KIRM + (st.jins === 'a' ? 'Dilfuza' : 'Aziz')); const t = rxSoz(txt); if (!t) return yana('Ism bitta so‘z bo‘lsin, faqat harflar bilan.\nMasalan: ' + (st.jins === 'a' ? 'Dilfuza' : 'Aziz')); st.ism = t; st.step = 'r_pat'; break; }
    case 'r_pat': { if (KIR.test(txt)) return yana(KIRM + (st.jins === 'a' ? 'Anvar qizi' : 'Anvar o‘g‘li')); const t = rxPat(txt, st.jins); if (t.length < 2) return yana('Otasining ismini yozing.\nMasalan: ' + (st.jins === 'a' ? 'Anvar qizi' : 'Anvar o‘g‘li')); st.pat = t; st.step = st.rol === 'd' ? 'r_ok' : 'r_sinf'; break; }
    case 'r_sinf': { if (KIR.test(txt)) return yana('Iltimos, sinfni lotin harfida yozing.\nMasalan: 2-B'); const t = rxSinf(txt); if (!t) return yana('Bunday yozilmaydi. Sinf raqami, chiziqcha va harf bo‘lsin.\nMasalan: 2-B'); st.sinf = t; st.step = 'r_ok'; break; }
    default: return yana('Iltimos, yuqoridagi tugmalardan birini bosing.');
  }
  rxAsk(chat, st); return true;
}
async function onUpdate(up) {
  const cb = up.callback_query;
  if (cb) {
    const chat = String(cb.message.chat.id); tg('answerCallbackQuery', { callback_query_id: cb.id });
    if (/^hh:[01]$/.test(String(cb.data))) { const on = String(cb.data) === 'hh:1'; if (on) run('DELETE FROM settings WHERE key=?', 'hh_off:' + chat); else setSet('hh_off:' + chat, now());
      return tgSend(chat, on ? 'Haftalik hisobot yoqildi. Har yakshanba kechqurun yuboraman.' : 'Haftalik hisobot o‘chirildi. Endi yakshanba kuni xabar kelmaydi. Xohlasangiz, qayta yoqishingiz mumkin.', HH_KB(on)); }
    if (/^pn:[01]$/.test(String(cb.data))) { // /pin dan keyingi javob: yangi PIN kerakmi
      const lk = one('SELECT phone FROM tg_users WHERE chat_id=?', chat); if (!lk || !lk.phone) return;
      if (String(cb.data) === 'pn:0') return tgSend(chat, `Yaxshi, eski PIN kodingiz o‘z kuchida.\n\nSaytga kirish: ${siteUrl()}`);
      const got = grantByPhone(lk.phone, true); return tgSend(chat, got.length ? pinMessage(got) : 'Bu raqamga ochilgan kabinet topilmadi.');
    }
    const st = tgState.get(chat); if (!st) return;
    const [k, v] = String(cb.data).split(':');
    if (rxCallback(chat, st, k, v)) return;
    if (k === 'sc') {
      const cls = all('SELECT id,name FROM classes WHERE school_id=? ORDER BY grade,name', +v);
      const rows = []; for (let i = 0; i < cls.length; i += 4) rows.push(cls.slice(i, i + 4).map(c => ({ text: c.name, callback_data: 'cl:' + c.id })));
      return tgSend(chat, 'Sinfni tanlang:', { reply_markup: { inline_keyboard: rows } });
    }
    if (k === 'cl') { st.class_id = +v; st.step = 'child'; return tgSend(chat, 'Farzandingizning familiyasi va ismini yozing (masalan: Karimov Jasur):'); }
    return;
  }
  const m = up.message; if (!m || m.chat.type !== 'private') return;
  const chat = String(m.chat.id);
  if (m.contact) {
    if (m.contact.user_id !== m.from.id) return tgSend(chat, 'Iltimos, o‘zingizning raqamingizni pastdagi tugma orqali yuboring.', CONTACT_KB);
    const p = phone9(m.contact.phone_number);
    run('INSERT INTO tg_users(chat_id,phone,at) VALUES(?,?,?) ON CONFLICT(chat_id) DO UPDATE SET phone=excluded.phone,at=excluded.at', chat, p, now());
    const vq = tgState.get(chat);
    if (vq && vq.step === 'vq') { tgState.delete(chat); return tgSend(chat, varaqBogla(vq.sid, p), NO_KB); }
    const got = grantByPhone(p);
    if (got.length) return tgSend(chat, pinMessage(got), NO_KB);
    tgState.set(chat, { step: 'r_vil', phone: p });
    await tgSend(chat, 'Raqamingiz qabul qilindi. Endi bir necha savolga javob bering.', NO_KB);
    return rxAsk(chat, tgState.get(chat));
  }
  const txt = String(m.text || '').trim();
  const vm = /^\/start\s+(v\d+_[0-9a-f]{12})$/.exec(txt);
  if (vm) { // natija varaqasidagi QR kod
    const sid = varaqSid(vm[1]); if (!sid) return tgSend(chat, 'Bu QR kod noto‘g‘ri yoki eskirgan. Sinf rahbaridan yangi natija varaqasini so‘rang.');
    const lk = one('SELECT phone FROM tg_users WHERE chat_id=?', chat);
    if (lk && lk.phone) { tgState.delete(chat); return tgSend(chat, varaqBogla(sid, lk.phone), NO_KB); }
    tgState.set(chat, { step: 'vq', sid });
    return tgSend(chat, 'Assalomu alaykum! Farzandingiz kabinetining PIN kodini olish uchun pastdagi tugma bilan telefon raqamingizni yuboring.', CONTACT_KB);
  }
  if (txt === '/hisobot') { const on = !hhOff(chat); return tgSend(chat, on ? 'Haftalik hisobot yoqilgan: har yakshanba kechqurun farzandingiz shu hafta necha kun shug‘ullangani va nechta misol yechgani haqida xabar keladi.' : 'Haftalik hisobot o‘chirilgan.', HH_KB(on)); }
  const st = tgState.get(chat);
  if (rxText(chat, st, txt)) return;
  if (st?.step === 'child' && txt && !txt.startsWith('/')) {
    tgState.delete(chat);
    run('INSERT INTO tg_requests(chat_id,phone,class_id,child,at) VALUES(?,?,?,?,?)', chat, st.phone, st.class_id, str(txt, 100), now());
    const c = one('SELECT c.name,s.num FROM classes c JOIN schools s ON s.id=c.school_id WHERE c.id=?', st.class_id);
    pushUsers([ceoId(), ...sardorIds()], 'Yangi PIN so‘rovi (Telegram)', '/#xabar', 'tgreq');
    notifyUsers(rahbarsOf(st.class_id).map(r => r.id), `Yangi so‘rov: ${str(txt, 100)} (${mkNum(c.num)}, ${c.name}) ota-onasi PIN so‘ramoqda. Tasdiqlash: ${siteUrl()}`);
    return tgSend(chat, `So‘rovingiz ${mkNum(c.num)} ${c.name} sinf rahbariga yuborildi. Tasdiqlangach, PIN kodingiz shu yerga keladi.`);
  }
  const linked = one('SELECT phone FROM tg_users WHERE chat_id=?', chat);
  if (linked && (txt === '/pin' || txt.startsWith('/start'))) {
    const got = grantByPhone(linked.phone); // PIN'i yo'q kabinetga — yangi PIN; bori uchun /pin da avval so'raymiz
    if (got.length) return tgSend(chat, pinMessage(got, txt === '/pin'), txt === '/pin' && got.some(g => !g.pin) ? PIN_KB : NO_KB);
  }
  return tgSend(chat, 'Assalomu alaykum! Ro‘yxatdan o‘tish uchun pastdagi tugma bilan telefon raqamingizni yuboring.', CONTACT_KB);
}
let tgGen = 0;
async function tgLoop() {
  const gen = ++tgGen; let offset = 0;
  while (gen === tgGen) {
    let token = '';
    try {
      token = getSet('bot_token');
      if (!token) { await sleep(5000); continue; }
      const r = await fetch(`${TG_API}/bot${token}/getUpdates?timeout=50&offset=${offset}`, { signal: AbortSignal.timeout(65000) });
      const d = await r.json();
      if (!d.ok) { setSet('bot_error', d.description || 'xato'); await sleep(15000); continue; }
      if (getSet('bot_error')) setSet('bot_error', '');
      for (const up of d.result) { offset = up.update_id + 1; try { await onUpdate(up); } catch (e) { console.error('bot', e); } }
    } catch (e) { await sleep(5000); }
  }
}
if (process.env.NO_BOT !== '1' && process.env.YX_TEST !== '1') tgLoop().catch(e => console.error('bot loop', e));
process.on('unhandledRejection', e => console.error('unhandledRejection', e));


// ---------------------------------------------------------------- Ro'yxatdan o'tish (2-bo'lak): kabinet o'zi ochiladi
// Maktab raqami (num) butun bazada yagona ICHKI kod bo'lib qoladi. Boshqa tumanlar maktabi uchun kod 100001 dan beriladi,
// odam ko'radigan haqiqiy raqam — raqam ustunida (tuman ichida yagona). Shuning uchun hozirgi maktablarga tegilmaydi.
try { db.exec('ALTER TABLE schools ADD COLUMN raqam INTEGER'); } catch (e) { }
try { db.exec("ALTER TABLE students ADD COLUMN jins TEXT DEFAULT ''"); } catch (e) { }
try { db.exec('ALTER TABLE students ADD COLUMN ozi INTEGER DEFAULT 0'); } catch (e) { }
try { db.exec("ALTER TABLE students ADD COLUMN manba TEXT DEFAULT ''"); } catch (e) { }
// QAYERDAN KELDI (Siroj, 17.11.2026): har bola bazada bir marta, manbasi bilan. 'r' = sinf rahbari qo'shgan, 'o' = botda o'zi ro'yxatdan o'tgan, 'i' = imtihon orqali (imtihon ro'yxati yoki natija varaqasidagi QR)
const manbaOf = s => s.manba === 'rahbar' ? 'r' : s.manba === 'imtihon' ? 'i' : s.manba === 'bot' || s.ozi > 0 ? 'o' : 'i'; // 1 = botda o'zi ro'yxatdan o'tgan
// 'bot' (28.11.2026, Siroj): ro'yxatdagi (imtihon) yozuviga ota-ona botda O'ZI kelib ulangan bola — Platforma bo'limida "o'zi kelgan" deb sanaladi
const botManba = id => run("UPDATE students SET manba='bot' WHERE id=? AND coalesce(manba,'')='' AND coalesce(ozi,0)=0", id);
const rxFixRaqam = () => run("UPDATE schools SET raqam=num WHERE raqam IS NULL AND num<100000 AND NOT (num>=101 AND name<>'')");
rxFixRaqam();
function mkNum(num) {
  const s = one('SELECT num,name,raqam,tuman FROM schools WHERE num=?', num); if (!s) return num + '-maktab';
  if (s.num >= 100000) return s.raqam ? s.raqam + '-maktab' : (s.name || s.num + '-maktab'); // tuman qavsda yozilmaydi
  return s.num >= 101 && s.name ? s.name : s.num + '-maktab';
}
// Kabinetlarda maktab nomi qisqa: '777-maktab' (tuman qavsda yozilmaydi)
const mkNumQ = num => mkNum(num).replace(/ \([^)]*\)$/, '');
const rxSk = x => String(x || '').toLowerCase().replace(/sinf|синф/g, '').toUpperCase().replace(/[\u0400-\u04FF]/g, c => clsHarf(c)).toLowerCase().replace(/[^0-9a-z]/g, ''); // "2-Б", "2-В" (kirill) va "2-B" bitta sinf
function rxSchool(r, create) {
  rxFixRaqam(); const v = rxQisqa(r.viloyat), t = rxQisqa(r.tuman);
  const DS = demoIds().school || 0; // namuna maktabga hech kim ro'yxatdan o'ta olmaydi
  const s = r.maktab_num ? one('SELECT * FROM schools WHERE viloyat=? AND tuman=? AND raqam=? AND id<>?', v, t, r.maktab_num, DS)
    : all('SELECT * FROM schools WHERE viloyat=? AND tuman=? AND id<>?', v, t, DS).find(x => x.name && nameKey(x.name) === nameKey(r.maktab_nom));
  if (s || !create) return s || null;
  const num = Math.max(100001, (one('SELECT max(num) m FROM schools').m || 0) + 1);
  const id = Number(run('INSERT INTO schools(num,name,viloyat,tuman,raqam,created_at) VALUES(?,?,?,?,?,?)', num, r.maktab_num ? '' : r.maktab_nom, v, t, r.maktab_num || null, now()).lastInsertRowid);
  log(null, 'maktab.qoshish', { num, royxat: r.id, viloyat: v, tuman: t }); return one('SELECT * FROM schools WHERE id=?', id);
}
function rxClass(sc, sinf, create) {
  const c = all('SELECT * FROM classes WHERE school_id=?', sc.id).find(c => rxSk(c.name) === rxSk(sinf)); if (c || !create) return c || null;
  const name = clsName(sinf); if (!name) return null;
  const id = Number(run('INSERT INTO classes(school_id,name,grade) VALUES(?,?,?)', sc.id, name, gradeOf(name)).lastInsertRowid);
  return one('SELECT * FROM classes WHERE id=?', id);
}
const rxPinMsg = pin => 'Ro‘yxatdan o‘tdingiz. Kabinetingiz ochildi.\n\nPIN kodingiz:\n' + pin + '\n\nSaytga kirish: ' + siteUrl() + '\nPIN kodni hech kimga bermang.';
const RX_KUT = 'Rahmat! Ma’lumotlaringiz qabul qilindi.\n\n';
// Sinf rahbarini sinfga yozish va PIN berish (majbur = oldingi rahbar o'rniga)
function rxTeacher(r, cl, by) {
  const p = phone9(r.phone);
  run('UPDATE classes SET teacher_name=?,teacher_phone=? WHERE id=?', r.fam + ' ' + r.ism, p, cl.id);
  const t = pinTarget('rahbar', cl.id); const g = ensurePin(t, by, true);
  run("UPDATE users SET jins=? WHERE role='rahbar' AND class_id=? AND active=1", r.jins, cl.id); return g.pin;
}
// Arizani ko'rib, kabinetni ochadi yoki tasdiqqa qoldiradi. Qaytaradi: { status, msg }
function rxOpen(r) {
  const p = phone9(r.phone), full = r.fam + ' ' + r.ism;
  if (r.rol === 'd') return { status: 'kutilmoqda', msg: RX_KUT + 'Jamoamiz maktabingiz bilan bog‘lanib tekshiradi. Tasdiqlangach, PIN kodingiz shu yerga keladi.' };
  if (!clsName(r.sinf)) return { status: 'kutilmoqda', msg: RX_KUT + 'Tekshirilgach, PIN kodingiz shu yerga keladi.' };
  const sc = rxSchool(r, true); let cl = rxClass(sc, r.sinf, false);
  if (r.rol === 'u') {
    if (cl) {
      const rb = one("SELECT pin FROM users WHERE role='rahbar' AND class_id=? AND active=1", cl.id);
      const kids = one('SELECT count(*) n FROM students WHERE class_id=? AND active=1', cl.id).n;
      if (phone9(cl.teacher_phone) !== p && ((rb && rb.pin) || phone9(cl.teacher_phone) || kids))
        return { status: 'kutilmoqda', msg: RX_KUT + mkNum(sc.num) + ' ' + cl.name + ' sinfi saytda allaqachon bor, shuning uchun avval tekshiriladi. Tasdiqlangach, PIN kodingiz shu yerga keladi.' };
    } else cl = rxClass(sc, r.sinf, true);
    return { status: 'ochildi', msg: rxPinMsg(rxTeacher(r, cl, null)) };
  }
  if (r.boglash > 0) { // "Shu sizmi?" — bola ro'yxatdagi yozuvini tanladi
    const s = one('SELECT s.*,c.school_id,c.name cls FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=? AND s.active=1', r.boglash);
    if (s && s.school_id === sc.id) {
      const bor = [phone9(s.phone), ...extraPhones(s.id)].filter(Boolean);
      if (bor.length && !bor.includes(p)) { // bu bolaga boshqa raqam ulangan: sinf rahbari (yoki jamoa) tasdiqlaydi
        run('INSERT INTO tg_requests(chat_id,phone,class_id,child,at) VALUES(?,?,?,?,?)', r.chat_id, p, s.class_id, s.name, now());
        notifyUsers(rahbarsOf(s.class_id).map(x => x.id), `Yangi so‘rov: ${s.name} (${mkNum(sc.num)}, ${s.cls}) ota-onasi PIN so‘ramoqda. Tasdiqlash: ${siteUrl()}`);
        return { status: 'sorov', msg: `Rahmat! So‘rovingiz ${mkNum(sc.num)} ${s.cls} sinf rahbariga yuborildi. Tasdiqlangach, PIN kodingiz shu yerga keladi.` };
      }
      if (!bor.length) {
        if (kidsOfPhone(p).length >= MAX_KIDS) return { status: 'kutilmoqda', msg: RX_KUT + 'Bu raqamga juda ko‘p o‘quvchi yozilgan, shuning uchun avval tekshiriladi.' };
        run("UPDATE students SET phone=?, patronymic=CASE WHEN coalesce(patronymic,'')='' THEN ? ELSE patronymic END, jins=CASE WHEN coalesce(jins,'')='' THEN ? ELSE jins END WHERE id=?", p, r.pat, r.jins, s.id);
        botManba(s.id); log(null, 'bot.boglash', { student_id: s.id, name: s.name, yozgani: full, phone: p });
        notifyUsers(rahbarsOf(s.class_id).map(x => x.id), `${s.name} (${s.cls}) botda ro‘yxatdan o‘tdi va ro‘yxatdagi yozuviga ulandi. Ko‘rish: ${siteUrl()}`);
      }
      const t = pinTarget('ota', p); if (!t) return { status: 'kutilmoqda', msg: RX_KUT + 'Tekshirilgach, PIN kodingiz shu yerga keladi.' };
      const g = ensurePin(t, null, false);
      return { status: 'ochildi', msg: 'Rahmat! Sizni ro‘yxatdagi yozuvingizga uladim.\n\nImtihon natijalaringiz kabinetingizda turibdi.\n\n' +
        (g.pin ? 'PIN kodingiz:\n' + g.pin + '\n\nSaytga kirish: ' + siteUrl() + '\nPIN kodni hech kimga bermang.' : 'Sizda PIN kod bor — saytga o‘sha PIN bilan kiring.\nUnutgan bo‘lsangiz, /pin deb yozing — yangi PIN keladi.\n\nSaytga kirish: ' + siteUrl()) };
    }
  }
  if (!cl) cl = rxClass(sc, r.sinf, true);
  const twin = all('SELECT id,name,phone FROM students WHERE class_id=? AND active=1', cl.id).find(x => nameKey(x.name) === nameKey(full));
  if (twin && phone9(twin.phone) !== p && r.boglash !== 0) { // ro'yxatda shu ismli bola bor: avvalgidek sinf rahbari (yoki jamoa) tasdiqlaydi
    run('INSERT INTO tg_requests(chat_id,phone,class_id,child,at) VALUES(?,?,?,?,?)', r.chat_id, p, cl.id, full, now());
    notifyUsers(rahbarsOf(cl.id).map(x => x.id), `Yangi so‘rov: ${full} (${mkNum(sc.num)}, ${cl.name}) ota-onasi PIN so‘ramoqda. Tasdiqlash: ${siteUrl()}`);
    return { status: 'sorov', msg: `Rahmat! So‘rovingiz ${mkNum(sc.num)} ${cl.name} sinf rahbariga yuborildi. Tasdiqlangach, PIN kodingiz shu yerga keladi.` };
  }
  if (!twin || (r.boglash === 0 && phone9(twin.phone) !== p)) {
    if (kidsOfPhone(p).length >= MAX_KIDS) return { status: 'kutilmoqda', msg: RX_KUT + 'Bu raqamga juda ko‘p o‘quvchi yozilgan, shuning uchun avval tekshiriladi.' };
    run('INSERT INTO students(class_id,name,patronymic,phone,jins,ozi,created_at) VALUES(?,?,?,?,?,1,?)', cl.id, full, r.pat, p, r.jins, now());
    notifyUsers(rahbarsOf(cl.id).map(x => x.id), `Sinfingizga yangi o‘quvchi ro‘yxatdan o‘tdi: ${full} (${cl.name}). Ko‘rish: ${siteUrl()}`);
  }
  const t = pinTarget('ota', p); if (!t) return { status: 'kutilmoqda', msg: RX_KUT + 'Tekshirilgach, PIN kodingiz shu yerga keladi.' };
  const g = ensurePin(t, null, false);
  return { status: 'ochildi', msg: g.pin ? rxPinMsg(g.pin) : 'Ro‘yxatdan o‘tdingiz. Sizda PIN kod bor — saytga o‘sha PIN bilan kiring.\nUnutgan bo‘lsangiz, /pin deb yozing — yangi PIN keladi.\n\nSaytga kirish: ' + siteUrl() };
}
function rxProcess(id) {
  const r = one('SELECT * FROM royxat WHERE id=?', id); if (!r || r.status !== 'yangi') return null;
  let o; try { o = tx(() => rxOpen(r)); } catch (e) { console.error('royxat', e); o = { status: 'kutilmoqda', msg: RX_KUT + 'Tekshirilgach, PIN kodingiz shu yerga keladi.' }; }
  run('UPDATE royxat SET status=? WHERE id=?', o.status, r.id);
  if (o.status === 'kutilmoqda') pushUsers([ceoId(), ...sardorIds()], 'Ro‘yxatdan o‘tish: tasdiq kutilmoqda', '/#xabar', 'royxat');
  if (r.chat_id) tgSend(r.chat_id, o.msg); return o;
}
// 1-bo'lakda saqlangan arizalar: sayt ishga tushgach kabinetlari ochiladi
if (process.env.YX_TEST !== '1') setTimeout(() => { try { for (const r of all("SELECT id FROM royxat WHERE status='yangi'")) rxProcess(r.id); } catch (e) { console.error('royxat boot', e); } }, 8000);
// Jamoa tasdig'i: direktor yoki band sinfga yozilgan o'qituvchi
A['royxat.act'] = async (u, b) => {
  need(u.role === 'ceo' || (isTeam(u) && can(u, 'pinlar')), 'Ro‘yxatdan o‘tganlarni jamoa tasdiqlaydi');
  const r = one('SELECT * FROM royxat WHERE id=?', +b.id); if (!r) bad('Topilmadi'); if (r.status !== 'kutilmoqda') bad('Bu ariza allaqachon ko‘rib chiqilgan');
  if (b.rad) {
    run("UPDATE royxat SET status='rad',by=? WHERE id=?", u.id, r.id); log(u.id, 'royxat.rad', { id: r.id, name: r.fam + ' ' + r.ism });
    if (r.chat_id) tgSend(r.chat_id, 'Ma’lumotlaringiz tasdiqlanmadi.\nRad etdi: Yosh Xorazmiylar jamoasi.\n\nMa’lumotlaringizni qayta ko‘rib chiqing va /start yozib, qaytadan to‘ldiring.');
    return {};
  }
  const pin = tx(() => {
    const sc = rxSchool(r, true), p = phone9(r.phone);
    if (r.rol === 'd') {
      run('UPDATE schools SET director_name=?,director_phone=? WHERE id=?', r.fam + ' ' + r.ism, p, sc.id);
      const t = pinTarget('direktor', sc.id); const g = ensurePin(t, u.id, true);
      run("UPDATE users SET jins=? WHERE role='direktor' AND school_id=? AND active=1", r.jins, sc.id); return g.pin;
    }
    if (r.rol === 'u') { const cl = rxClass(sc, r.sinf, true); if (!cl) bad('Sinf nomi noto‘g‘ri'); return rxTeacher(r, cl, u.id); }
    bad('Bu arizani sinf rahbari tasdiqlaydi');
  });
  run("UPDATE royxat SET status='ochildi',by=? WHERE id=?", u.id, r.id); log(u.id, 'royxat.tasdiq', { id: r.id, name: r.fam + ' ' + r.ism, rol: r.rol });
  if (r.chat_id) await tgSend(r.chat_id, rxPinMsg(pin));
  return { ok: true };
};
// Ariza holati ariza paytida yozilgan; maktab/odam keyin o'chirilsa kirish yopiladi — ro'yxatda HAQIQIY holat ko'rsatilsin (Siroj 27.11).
function rxOchiqmi(r) { // AYNAN shu arizadagi maktab/sinf bo'yicha (bitta raqam boshqa maktabda ham yozilgan bo'lishi mumkin)
  const p = phone9(r.phone); if (!p) return false;
  let sc = null; try { sc = rxSchool(r, false); } catch (e) { } if (!sc) return false;
  if (r.rol === 'd') return !!one("SELECT 1 FROM users WHERE role='direktor' AND active=1 AND school_id=?", sc.id) && phone9(sc.director_phone) === p;
  const cl = r.sinf ? rxClass(sc, r.sinf, false) : null;
  if (r.rol === 'u') return !!cl && phone9(cl.teacher_phone) === p && !!one("SELECT 1 FROM users WHERE role='rahbar' AND active=1 AND class_id=?", cl.id);
  if (r.rol === 'o') { const ids = kidsOfPhone(p); return !!ids.length && !!one(`SELECT 1 FROM students s JOIN classes c ON c.id=s.class_id WHERE s.active=1 AND c.school_id=? AND s.id IN (${ids.map(() => '?').join(',')})`, sc.id, ...ids); }
  return true;
}
A['royxat.list'] = u => { need(can(u, 'pinlar')); return { rows: all('SELECT id,phone,viloyat,tuman,maktab_num,maktab_nom,rol,jins,fam,ism,pat,sinf,status,at FROM royxat ORDER BY id DESC LIMIT 500').map(r => r.status === 'ochildi' && !rxOchiqmi(r) ? { ...r, yopiq: 1 } : r) }; };
A['tg.requests'] = u => {
  need(u.role === 'rahbar' || can(u, 'pinlar'));
  const rows = u.role === 'rahbar' ? all("SELECT * FROM tg_requests WHERE class_id=? ORDER BY id DESC LIMIT 100", u.class_id) : all('SELECT * FROM tg_requests ORDER BY id DESC LIMIT 200');
  return { rows: rows.map(r => ({ ...r, cls: one('SELECT c.name,s.num FROM classes c JOIN schools s ON s.id=c.school_id WHERE c.id=?', r.class_id), phone: r.phone, student: r.student_id ? one('SELECT name FROM students WHERE id=?', r.student_id)?.name : '' })) };
};
A['tg.approve'] = async (u, b) => {
  const r = one('SELECT * FROM tg_requests WHERE id=?', b.id); if (!r) bad('Topilmadi');
  need(can(u, 'pinlar') || (u.role === 'rahbar' && u.class_id === r.class_id));
  if (b.reject) {
    run("UPDATE tg_requests SET status='rad',by=? WHERE id=?", u.id, r.id);
    tgSend(r.chat_id, 'So‘rovingiz tasdiqlanmadi. Iltimos, farzandingizning sinf rahbariga murojaat qiling.');
    log(u.id, 'bot.rad', { child: r.child }); return {};
  }
  const s = one('SELECT * FROM students WHERE id=? AND active=1', b.student_id); if (!s) bad('O‘quvchini tanlang');
  if (u.role === 'rahbar') need(s.class_id === u.class_id, 'Faqat o‘z sinfingiz o‘quvchisi');
  checkPhone(r.phone, s.id);
  if (!phone9(s.phone)) run('UPDATE students SET phone=? WHERE id=?', r.phone, s.id);
  else if (phone9(s.phone) !== r.phone) run('INSERT OR IGNORE INTO student_phones(student_id,phone) VALUES(?,?)', s.id, r.phone);
  run("UPDATE tg_requests SET status='tasdiqlandi',student_id=?,by=? WHERE id=?", s.id, u.id, r.id); botManba(s.id);
  const got = grantByPhone(r.phone);
  if (got.length) await tgSend(r.chat_id, pinMessage(got), NO_KB);
  log(u.id, 'bot.tasdiq', { student_id: s.id, child: r.child }); return { sent: got.length };
};


module.exports = { TG_API, botManba, chatsOfPhone, kunOldin, manbaOf, mkNum, mkNumQ, notifyAnnounce, notifyUsers, olovOf, rxClass, rxFixRaqam, rxSchool, sleep, tgLoop, tgSend };
