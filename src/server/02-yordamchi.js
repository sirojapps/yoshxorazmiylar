'use strict';
// MODUL: 02-yordamchi. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { BACKUPS, DATA, db } = require('./00-bosh');
const { now, one, run } = require('./01-baza-sxema');
// ---------------------------------------------------------------- helpers
const PERMS = ['kiritish', 'maktab', 'tuzatish', 'kalit', 'reyting', 'pinlar', 'pin_korish', 'tarix', 'xabar', 'mashq', 'yuklash', 'sertifikat'];
// kuzatuvchi: hamma narsani ko'radi, hech narsani o'zgartirmaydi (faqat CEO beradi)
const KUZ_OFF = ['kiritish', 'maktab', 'tuzatish', 'kalit', 'pinlar', 'pin_korish', 'mashq', 'sardor', 'sertifikat'];
const KUZ_READ = new Set(['state', 'bolak.st', 'bolak.res', 'bolak.cert', 'til.get', 'til.tanla', 'tarjima.get', 'tarjima.royxat', 'tarjima.holat', 'tarjima.tarix', 'jv.xulosa', 'pasport.get', 'natija.get', 'holat.get', 'reja.get', 'reja.natija', 'xk.get', 'xk.royxat', 'konspekt.get', 'konspekt.royxat', 'konspekt.tarix', 'pasport.sinf', 'mq.savol', 'mq.javob', 'mq.natija', 'mq.yechim', 'mq.ovoz', 'ceo.stats', 'kj.list', 'threads', 'thread.get', 'audit', 'ex.list', 'dm.get', 'settings.get', 'cert.assets', 'trash.list', 'consent', 'me.avatar', 'push.key', 'push.sub', 'push.unsub']);
const KUZ_MSG = new Set(['thread.new', 'thread.reply', 'msg.audio', 'msg.edit', 'msg.delete', 'thread.status']);
function phone9(p) { const d = String(p || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : ''; }
// PIN kodlar bazada OCHIQ saqlanmaydi (kod auditi, 24.11.2026). 24.11 Siroj: CEO PIN'larni ko'ra olsin — shuning uchun PIN
// maxfiy kalit bilan SHIFRLANADI (AES-256-GCM): 'h2$' + iv + shifr + belgi. Kalit bo'lmasa — o'qib ham, sinab ham bo'lmaydi;
// kalit bilan esa sayt PIN'ni qaytarib o'qiy oladi (faqat 'pin_korish' huquqi borga ko'rsatiladi). Shifr har PIN uchun bir xil
// chiqadi (iv PIN'dan kalit bilan hisoblanadi), shuning uchun kirishda "pin=?" bilan qidirish o'z joyida.
// Eski ko'rinish 'h1$' (HMAC-SHA256) — qaytarib o'qib bo'lmaydi: egasi bir marta kirganda yangi ko'rinishga o'tadi.
// Kalit bazada emas, alohida faylda (DATA/pin-kalit, faqat sayt o'qiydi; kunlik zaxiralarga kirmaydi, faqat CEO yuklab oladigan parolli ZIP ichida bor) — baza yoki zaxira begona qo'lga
// tushsa ham PIN'larni tiklab bo'lmaydi. PIN 6 raqam bo'lgani uchun oddiy xesh yetmaydi (million variantni bir necha daqiqada sinab chiqish mumkin).
// Kalit yo'qolsa hamma PIN ishlamay qoladi: CEO paroli bilan kirib, PIN'larni qayta berish kerak bo'ladi (kalitning nusxasini saqlang).
// Bazadagi 'pin' ustuni ma'nosi o'zgarmadi: NULL — PIN yo'q, boshqa qiymat — PIN bor ("pin IS NOT NULL" tekshiruvlari o'z joyida).
const PIN_KEY = (() => {
  const f = path.join(DATA, 'pin-kalit');
  let t = null;
  try { t = fs.readFileSync(f, 'utf8'); } catch (e) {
    // fayl bor, lekin o'qib bo'lmadi (huquq va h.k.): yangisini yozish hamma PIN'ni buzadi — sayt ishga tushmaydi, sababi jurnalda
    if (e.code !== 'ENOENT') { console.error(`DIQQAT: ${f} o'qilmadi (${e.code}). Fayl huquqini tuzating — yangi kalit yozilmadi.`); throw e; }
  }
  if (t != null) {
    const k = t.trim(); if (/^[0-9a-f]{64}$/.test(k)) return Buffer.from(k, 'hex');
    const b = f + '.buzuq-' + Date.now(); fs.renameSync(f, b); // buzuq fayl o'chirilmaydi — tiklash uchun saqlanadi
    console.error(`DIQQAT: ${f} buzuq — ${path.basename(b)} nomi bilan saqlandi, yangi kalit yozildi. Eski PIN'lar ishlamaydi: kalitni tiklang yoki PIN'larni qayta bering.`);
  } else {
    let n = 0; try { n = db.prepare("SELECT count(*) n FROM users WHERE pin LIKE 'h_$%'").get().n; } catch (e) { }
    if (n) console.error(`DIQQAT: ${f} yo'q, bazada esa ${n} ta PIN bor — yangi kalit yozildi, ular ishlamaydi. Kalit nusxasini joyiga qo'ying va saytni qayta ishga tushiring.`);
  }
  const k = crypto.randomBytes(32); fs.writeFileSync(f, k.toString('hex') + '\n', { mode: 0o600, flag: 'wx' }); return k;
})();
const pinH1 = p => 'h1$' + crypto.createHmac('sha256', PIN_KEY).update('pin:' + String(p)).digest('hex'); // eski ko'rinish (faqat kirishda tanish uchun)
const PIN_EK = crypto.createHmac('sha256', PIN_KEY).update('pin-shifr').digest(), PIN_IK = crypto.createHmac('sha256', PIN_KEY).update('pin-iv').digest();
const pinH = p => {
  const t = String(p), iv = crypto.createHmac('sha256', PIN_IK).update(t).digest().subarray(0, 12);
  const c = crypto.createCipheriv('aes-256-gcm', PIN_EK, iv), x = Buffer.concat([c.update(t, 'utf8'), c.final()]);
  return 'h2$' + iv.toString('hex') + x.toString('hex') + c.getAuthTag().toString('hex');
};
const pinOchir = v => { // bazadagi qiymatdan PIN'ning o'zi; o'qib bo'lmasa (eski 'h1$', boshqa kalit) — null
  const h = String(v || ''); if (!h.startsWith('h2$') || h.length < 3 + 24 + 2 + 32) return null;
  try { const d = crypto.createDecipheriv('aes-256-gcm', PIN_EK, Buffer.from(h.slice(3, 27), 'hex')); d.setAuthTag(Buffer.from(h.slice(-32), 'hex'));
    const r = Buffer.concat([d.update(Buffer.from(h.slice(27, -32), 'hex')), d.final()]).toString('utf8'); return /^\d{6}$/.test(r) ? r : null; } catch { return null; }
};
const pinOchiq = v => /^\d{6}$/.test(String(v ?? '')); // eski (xeshlanmagan) yozuv
function newPin() {
  for (;;) { const p = String(crypto.randomInt(100000, 1000000)); if (!one('SELECT 1 FROM users WHERE pin IN (?,?,?)', pinH(p), pinH1(p), p)) return p; }
}
function perms(u) {
  if (u.role === 'ceo') return Object.fromEntries(PERMS.map(k => [k, true]).concat([['sardor', true], ['ceo', true]]));
  if (u.role !== 'jamoa') return {};
  let p; try { p = JSON.parse(u.perms || '{}'); } catch { p = {}; }
  if (p.kuzatuvchi) for (const k of KUZ_OFF) p[k] = false;
  return p;
}
const isKuz = u => u.role === 'jamoa' && !!perms(u).kuzatuvchi;
const isTeam = u => u.role === 'ceo' || u.role === 'jamoa';
function can(u, k) { return !!perms(u)[k]; }
// direktor o'z maktabini boshqaradi (sinf rahbarlari, o'quvchilar, telefonlar, maktab ma'lumotlari)
const schoolOfClass = cid => one('SELECT school_id FROM classes WHERE id=?', +cid)?.school_id || 0;
const schoolOfStudent = sid => one('SELECT c.school_id FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=?', +sid)?.school_id || 0;
const ownsSchool = (u, schoolId) => can(u, 'maktab') || (u.role === 'direktor' && !!schoolId && u.school_id === schoolId);
class HttpErr extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const need = (cond, msg = 'Bu amal uchun huquqingiz yo‘q') => { if (!cond) throw new HttpErr(403, msg); };
const bad = msg => { throw new HttpErr(400, msg); };
const str = (v, max = 200) => String(v ?? '').trim().replace(/\s+/g, ' ').slice(0, max);
// ism-familiyalarda bir xil yozuv: o‘ g‘ (‘ belgisi), qolgan joyda tutuq belgisi ’ (A’zamjon, Ma’ruf)
// Ismda < > " belgilari bo'lmaydi: ular olib tashlanadi (ism sahifaga chiqqanda HTML bo'lib ishlab ketmasligi uchun qo'shimcha himoya)
// Kirill → lotin (27.11.2026, Siroj: "kirilcha degan narsa yo'q"). Ism yoziladigan HAMMA joy fixName orqali o'tadi, fixName esa shu
// o'giruvchidan. Alifbo o'zgarsa — faqat shu jadval o'zgaradi va yangi nomli migratsiya bilan bazadagi ismlar qayta o'tkaziladi.
const KL = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '’', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o‘', қ: 'q', ғ: 'g‘', ҳ: 'h', ә: 'a', ө: 'o', ү: 'u', ң: 'ng', і: 'i' };
const KUN = /[аеёиоуэюяўәөүыі]/i;
function lotin(v) {
  const s = String(v ?? ''); if (!/[Ѐ-ӿ]/.test(s)) return s;
  let o = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i], lc = c.toLowerCase(), up = c !== lc;
    let t;
    if (lc === 'е') { const p = s[i - 1]; t = !p || !/[Ѐ-ӿA-Za-z]/.test(p) || KUN.test(p) || /[ъь]/i.test(p) ? 'ye' : 'e'; }
    else if (lc in KL) t = KL[lc]; else { o += c; continue; }
    if (up && t) { const n = s[i + 1]; t = n && n !== n.toLowerCase() ? t.toUpperCase() : t[0].toUpperCase() + t.slice(1); }
    o += t;
  }
  return o;
}
const fixName = (v, max = 200) => str(lotin(String(v ?? '')).replace(/\u00a0/g, ' ').replace(/[<>"]/g, ''), max).replace(/([oOgG])?[`'‘’ʻʼ´]/g, (m, l) => l ? l + '‘' : '’');
function gradeOf(name) { const g = parseInt(name, 10); return g >= 1 && g <= 11 ? g : 0; }
function clsName(n) { const m = String(n).toUpperCase().replace(/\s| /g, '').match(/^(\d{1,2})-?([A-ZА-ЯЁЎҚҒҲ]+)?$/); return m ? m[1] + (m[2] ? '-' + clsHarf(m[2]) : '') : ''; }
// Sinf harfi kirillda yozilsa lotinga. Lotin harfiga O'XSHASH kirill harfi KO'RINISHI bo'yicha o'giriladi (Siroj 27.11: ota-ona "2-B" ni
// kirill "В" bilan yozgan — bu "V" emas, "B"): В→B, А→A, Е→E, С→C, Н→H, Р→P ... Qolganlari o'qilishi bo'yicha: Б→B, Г→G, Д→D.
const KHO = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X' };
const clsHarf = h => /[\u0400-\u04FF]/.test(h) ? [...String(h).toUpperCase()].map(c => KHO[c] || (/[ЁЕ]/.test(c) ? 'E' : lotin(c).toUpperCase())).join('') : h;

// first run: create CEO
if (!one("SELECT 1 FROM users WHERE role='ceo'")) {
  const pin = newPin();
  run("INSERT INTO users(role,name,pin,pin_at,created_at) VALUES('ceo','CEO',?,?,?)", pinH(pin), now(), now());
  fs.writeFileSync(path.join(DATA, 'ceo-pin.txt'), pin + '\n', { mode: 0o600 });
  console.log('CEO PIN yaratildi: data/ceo-pin.txt faylida (jurnalga yozilmaydi)'); // 4-band: maxfiy ma'lumot jurnalga yozilmaydi
}
// ---- CEO paroli: faqat CEO uchun. Parol o'rnatilgach CEO PIN bilan kira olmaydi.
function passHash(pw) { const salt = crypto.randomBytes(16); const h = crypto.scryptSync(String(pw), salt, 64, { N: 16384, r: 8, p: 1 }); return 's1$' + salt.toString('hex') + '$' + h.toString('hex'); }
function passOk(pw, stored) {
  const m = String(stored || '').match(/^s1\$([0-9a-f]{32})\$([0-9a-f]{128})$/); if (!m) return false;
  const h = crypto.scryptSync(String(pw), Buffer.from(m[1], 'hex'), 64, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(h, Buffer.from(m[2], 'hex'));
}
function passWeak(pw) {
  pw = String(pw || '');
  if (pw.length < 12) return 'Parol kamida 12 belgidan iborat bo‘lsin';
  if (pw.length > 128) return 'Parol juda uzun';
  if (!/\p{L}/u.test(pw) || !/\d/.test(pw)) return 'Parolda harflar ham, raqamlar ham bo‘lsin';
  return '';
}
const ceoRow = () => one("SELECT * FROM users WHERE role='ceo' ORDER BY id LIMIT 1");
// Parol unutilsa: server panelidagi Konsolda data papkasida "ceo-parol-reset" fayli yaratilib, sayt qayta ishga tushiriladi
(() => {
  const f = path.join(DATA, 'ceo-parol-reset'); if (!fs.existsSync(f)) return;
  run("UPDATE users SET pass='' WHERE role='ceo'");
  const c = ceoRow(); if (c) run('DELETE FROM sessions WHERE user_id=?', c.id);
  try { fs.unlinkSync(f); } catch (e) { }
  // PIN bazada faqat xesh ko'rinishida — eskisini ko'rsatib bo'lmaydi, shuning uchun yangi CEO PIN beriladi
  if (c) { const pin = newPin(); run('UPDATE users SET pin=?,pin_at=? WHERE id=?', pinH(pin), now(), c.id); fs.writeFileSync(path.join(DATA, 'ceo-pin.txt'), pin + '\n', { mode: 0o600 }); }
  console.log('CEO paroli o‘chirildi — endi CEO PIN bilan kiradi. Yangi PIN data/ceo-pin.txt faylida (jurnalga yozilmaydi).');
})();
// O'zgarishdan oldingi baza nusxasi uchun nom: shu soniyada boshqa nusxa olingan bo'lsa ham to'qnashmaydi (01.12.2026: bir soniyada ikkinchi nusxa «fayl bor» deb yiqilardi)
function oldinNom() { const b = 'oldin-' + new Date().toISOString().slice(0, 19).replace(/:/g, '-'); let f = b + '.db'; for (let i = 2; fs.existsSync(path.join(BACKUPS, f)); i++) f = `${b}-${i}.db`; return path.join(BACKUPS, f); }

module.exports = { HttpErr, KUZ_MSG, KUZ_OFF, KUZ_READ, PERMS, PIN_KEY, bad, can, ceoRow, clsHarf, clsName, fixName, gradeOf, isKuz, isTeam, need, newPin, oldinNom, ownsSchool, passHash, passOk, passWeak, perms, phone9, pinH, pinH1, pinOchiq, pinOchir, schoolOfClass, schoolOfStudent, str };
