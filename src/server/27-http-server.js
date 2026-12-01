'use strict';
// MODUL: 27-http-server. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { DATA, PUBLIC, db } = require('./00-bosh');
const { SANOQ, log, now, one, run, stateVer } = require('./01-baza-sxema');
const { HttpErr, KUZ_MSG, KUZ_READ, PIN_KEY, bad, can, ceoRow, isKuz, isTeam, need, passHash, passOk, passWeak, phone9, pinH, pinH1 } = require('./02-yordamchi');
const { state } = require('./04-holat');
const { A } = require('./05-maktab-sinf-oquvchi');
const { dmOchiq, mediaPut } = require('./06-misollar-bazasi');
const { TK_ACTS } = require('./07-tekshiruvchi');
const { getSet, kidsOfPhone, setSet, studentInfo } = require('./09-ota-ona-sozlama');
const { obMajburiy, obunaBor } = require('./10-obuna');
const { tgSend } = require('./11-telegram-bot');
const { tzChats, zipEnc } = require('./12-sozlama-zaxira');
const { verifyCert } = require('./13-sertifikat-xabar');
const { DEMO_BLOCK, DEMO_ROLES, demoIds } = require('./14-tuman-namuna-kabinet');
const { JV_JS, JV_TAG } = require('./17-javoblar-daftari');
const { MQ_DIR, mqBor, mqYukla } = require('./18-mashq-test');
const { TIL_JS, TIL_TAG } = require('./22-tarjima');
const { MQ_JS, MQ_TAG, SRV_MT } = require('./23-pasport-api-bolak');
const { CSP, CSP_FRAME, FONTS, SEC, TFA, failBlocked, failBump, isHttps, liveOpen, liveSend, readBody, send, sesT, sessiyaBer, siteVersion, tfaH, tfaKerak, userOf } = require('./25-kirish-sessiya');
const { pwa } = require('./26-pwa-ceo-korsatkich');
// ---- GOOGLE QOIDASI (19.11.2026, Siroj: "bunaqa kamchiliklarga boshqa yo'l qo'yma").
// Asosiy sayt: Google bosh sahifani ochib ko'ra olishi SHART. Bosh sahifa ochilganda /api/ver va /api/state chaqiriladi —
// ular robots.txt da yopiq bo'lsa, Google sahifani "Server bilan aloqa yo'q" xatosi bilan ko'radi va Search Console
// "robots.txt da bloklangan" deb xabar beradi. Shuning uchun shu ikkitasi ochiq, qolgan /api/ yopiq.
// Bosh sahifa yangi manzilni chaqiradigan bo'lsa — shu ro'yxatga qo'shiladi. Tekshiruv: tekshiruv/google.js (har yuklashda o'zi ishlaydi).
// Sinov sayti: butunlay yopiq. Kabinet, dars, sertifikat (/t/) sahifalari va /api/ qidiruvga chiqmaydi (X-Robots-Tag: noindex).
const BOT_OCHIQ_API = ['/api/ver', '/api/state'];
function robotsTxt() {
  if (process.env.YX_TEST === '1') return 'User-agent: *\nDisallow: /\n';
  return 'User-agent: *\nAllow: /\n' + BOT_OCHIQ_API.map(p => 'Allow: ' + p + '$\n').join('') + 'Disallow: /api/\n\nSitemap: https://yoshxorazmiylar.uz/sitemap.xml\n';
}
function noIndex(p) {
  if (process.env.YX_TEST === '1') return true;
  if (p === '/' || p === '/index.html' || /^\/google[0-9a-f]+\.html$/.test(p)) return false;
  return /^\/(api|t|ph|oq|darslar|a\/k)(\/|$)/.test(p) || /\.html?$/i.test(p);
}

function darsRuxsat(u, kod) {
  if (!u) return 401;
  if (isTeam(u) || u.role === 'direktor' || u.role === 'rahbar' || u.role === 'tekshiruvchi') return true;
  if (u.role !== 'ota') return 403;
  if (!dmOchiq().includes(kod)) return 'yopiq';
  if (!obMajburiy()) return true;
  const g = +String(kod)[0], kids = kidsOfPhone(phone9(u.phone)).filter(id => studentInfo(id)?.grade === g);
  if (!kids.length) return 'sinf';
  return kids.some(id => obunaBor(id)) ? true : 'obuna';
}
function darsYopiq(g) {
  const m = g === 401 ? ['Darsni ko‘rish uchun saytga kiring', 'Telefon raqamingiz va PIN kodingiz bilan kiring, keyin darsni kabinetingizdan oching.']
    : g === 'obuna' ? ['Bu dars obuna bilan ochiladi', 'Obunani ota-ona kabinetidagi «Obuna» bo‘limida yoqasiz.']
    : g === 'yopiq' ? ['Bu dars hali ochilmagan', 'Dars tayyor bo‘lgach, kabinetingizda o‘zi chiqadi.']
    : g === 'sinf' ? ['Bu dars boshqa sinf uchun', 'Farzandingiz sinfining darslari kabinetingizda.'] : ['Bu sahifa siz uchun emas', ''];
  return `<!doctype html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${m[0]}</title>
<body style="margin:0;min-height:100dvh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:linear-gradient(160deg,#6db5f0,#c2e8ff 52%,#eef9ff);color:#09256c">
<div style="max-width:420px;margin:20px;padding:28px 24px;background:#fff;border-radius:22px;box-shadow:0 8px 30px #00346c33;text-align:center">
<div style="font-size:21px;font-weight:800;margin-bottom:10px">${m[0]}</div><div style="font-size:16px;line-height:1.5;margin-bottom:18px">${m[1]}</div>
<a href="/" target="_top" style="display:inline-block;padding:12px 22px;border-radius:14px;background:linear-gradient(180deg,#2f7bff,#1d4ed8);color:#fff;font-weight:700;text-decoration:none">Bosh sahifa</a></div></body></html>`;
}
const API_N = new Map(), API_MAX = +process.env.YX_API_CHEGARA || 3000; let apiDaq = 0;
function apiKop(req, ip) {
  if (!req.headers['x-real-ip']) return false; // nginx orqali kelmagan (shu kompyuterning o'zi: sinov va xizmat dasturlari)
  const d = Math.floor(Date.now() / 60e3); if (d !== apiDaq) { apiDaq = d; API_N.clear(); }
  const n = (API_N.get(ip) || 0) + 1; API_N.set(ip, n); return n > API_MAX;
}
function begonaSayt(req) {
  const o = req.headers.origin, host = String(req.headers.host || '').toLowerCase();
  if (o) { if (o === 'null') return true; try { return new URL(o).host.toLowerCase() !== host; } catch { return true; } }
  const sf = req.headers['sec-fetch-site']; return sf === 'cross-site' || sf === 'same-site'; // Origin yo'q (eski brauzer) — Sec-Fetch-Site bo'yicha
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const ip = String(req.headers['x-real-ip'] || req.socket.remoteAddress);
    res.setHeader('Content-Security-Policy', CSP); // har javobga; kabinet va dars sahifalarida pastda CSP_FRAME bilan almashtiriladi
    if (noIndex(url.pathname)) res.setHeader('X-Robots-Tag', 'noindex'); // Google qidiruviga faqat bosh sahifa chiqadi (GOOGLE QOIDASI — pastda)
    if (isHttps(req)) res.setHeader('Strict-Transport-Security', 'max-age=15552000'); // brauzer 180 kun faqat https bilan ochadi
    // 2.5 (30.11.2026): o'zgartiradigan so'rov (POST) faqat shu saytning o'z sahifasidan qabul qilinadi. Boshqa sayt (sinov sayti ham)
    // foydalanuvchi brauzeri orqali uning nomidan amal bajara olmaydi. Brauzer Origin / Sec-Fetch-Site sarlavhasini o'zi qo'yadi, sayt soxtalay olmaydi.
    // 30.11.2026: umumiy so'rov chegarasi — bitta manzildan (IP) daqiqasiga YX_API_CHEGARA (3000) dan ortiq /api/ so'rovi bo'lsa, qolgani 429.
    // Butun maktab bitta IP orqali chiqsa ham (30–40 bola) bemalol yetadi; faqat sayt ustidan "so'rov bo'roni"ni to'xtatadi.
    if (url.pathname.startsWith('/api/') && apiKop(req, ip)) return send(res, 429, { error: 'Juda ko‘p so‘rov. Bir daqiqadan keyin urinib ko‘ring.' });
    if (url.pathname.startsWith('/api/') && req.method !== 'GET' && req.method !== 'HEAD' && begonaSayt(req)) return send(res, 403, { error: 'Bu so‘rov boshqa saytdan yuborilgan — bajarilmadi' });
    if (url.pathname === '/api/login' && req.method === 'POST') {
      if (failBlocked(ip)) return send(res, 429, { error: 'Ko‘p marta xato kiritildi. 15 daqiqadan keyin urinib ko‘ring.' });
      let lb = {}; try { lb = JSON.parse(await readBody(req) || '{}') || {}; } catch { } const { pin, phone } = typeof lb === 'object' ? lb : {};
      const p9 = phone9(phone);
      if (!p9) return send(res, 400, { error: 'Telefon raqamingizni kiriting.' });
      if (lb.t != null) { // ikkinchi qadam: Telegram'ga kelgan kod
        const o = TFA.get(String(lb.t).slice(0, 80));
        if (!o || o.exp < Date.now()) return send(res, 401, { error: 'Kodning muddati tugadi. Qaytadan kiring.', kodTugadi: 1 });
        if (tfaH(String(lb.kod || '').replace(/\D/g, '')) !== o.kodH) {
          failBump(ip, 20); if (++o.n >= 5) { TFA.delete(String(lb.t)); return send(res, 401, { error: 'Kod 5 marta noto‘g‘ri kiritildi. Qaytadan kiring.', kodTugadi: 1 }); }
          return send(res, 401, { error: 'Kod noto‘g‘ri. Telegram’dagi oxirgi kodni kiriting.' });
        }
        TFA.delete(String(lb.t)); const u2 = one('SELECT * FROM users WHERE id=? AND active=1', o.uid); if (!u2) return send(res, 401, { error: 'Qaytadan kiring.', kodTugadi: 1 });
        const q = crypto.randomBytes(32).toString('hex'); run('INSERT INTO ishonchli(h,user_id,exp,at) VALUES(?,?,?,?)', tfaH(q), u2.id, new Date(Date.now() + 30 * 864e5).toISOString(), now());
        log(u2.id, 'kirish.kod', {});
        return sessiyaBer(req, res, u2, `yxq=${q}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30 * 86400}`);
      }
      // bitta raqamga ham ko'p qurilmadan urinishni to'xtatish
      const pk = 'tel:' + p9; if (failBlocked(pk)) return send(res, 429, { error: 'Bu raqam bilan ko‘p marta xato kiritildi. 15 daqiqadan keyin urinib ko‘ring.' });
      let u = null;
      if (lb.password != null) { // CEO paroli bilan kirish
        const c = ceoRow(); const own = c && (phone9(getSet('ceo_phone')) || phone9(c.phone));
        if (c && c.active && c.pass && own === p9 && passOk(String(lb.password).slice(0, 128), c.pass)) u = c;
      } else {
        u = /^\d{6}$/.test(String(pin)) ? one('SELECT * FROM users WHERE pin=? AND active=1', pinH(String(pin))) : null;
        // eski ko'rinishlar: 'h1$' (qaytarib o'qib bo'lmaydigan xesh) yoki zaxiradan tiklangan ochiq PIN — telefon tekshirilgach yangisiga o'tkaziladi
        if (!u && /^\d{6}$/.test(String(pin))) { u = one('SELECT * FROM users WHERE pin IN (?,?) AND active=1', pinH1(String(pin)), String(pin)) || null; if (u) u._eskiPin = 1; }
        if (u && u.role === 'ceo' && u.pass) u = null; // parol o'rnatilgan bo'lsa CEO PIN bilan kira olmaydi
      }
      if (u && lb.password == null) { // PIN faqat o'z egasining telefon raqami bilan ochiladi
        const own = u.role === 'ceo' ? (phone9(getSet('ceo_phone')) || phone9(u.phone)) : phone9(u.phone);
        if (own && own !== p9) u = null;
        else if (!own) { // raqami yozilmagan hisob (kod auditi, 3-band): begona odam PIN bilan o'z raqamini biriktirib ololmaydi.
          // Yagona istisno — CEO'ning ENG BIRINCHI kirishi (yangi o'rnatilgan sayt, PIN faqat serverdagi ceo-pin.txt faylida, parol hali yo'q).
          if (u.role === 'ceo' && !u.pass) { run('UPDATE users SET phone=? WHERE id=?', p9, u.id); setSet('ceo_phone', p9); log(u.id, 'telefon.biriktirish', { phone: p9 }); }
          else u = null;
        }
      }
      if (u && u._eskiPin) run('UPDATE users SET pin=? WHERE id=?', pinH(String(pin)), u.id);
      if (!u) {
        const n = Math.max(failBump(ip, 20), failBump(pk, 5)); // bitta raqamga 5 ta, bitta qurilmadan jami 20 ta urinish
        return send(res, 401, { error: failBlocked(pk) || failBlocked(ip) ? 'Ko‘p marta xato kiritildi. 15 daqiqadan keyin urinib ko‘ring.' : (lb.password != null ? 'Telefon raqami yoki parol noto‘g‘ri. Qaytadan kiriting.' : 'Telefon raqami yoki PIN noto‘g‘ri. Qaytadan kiriting.') });
      }
      if (tfaKerak(u, req)) { // yangi qurilmadan CEO: avval Telegram'ga kod
        const t = crypto.randomBytes(24).toString('hex'), kod = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
        TFA.set(t, { uid: u.id, kodH: tfaH(kod), exp: Date.now() + 5 * 60e3, n: 0 });
        for (const c of tzChats()) tgSend(c, `Yosh Xorazmiylar — CEO kabinetiga kirish kodi: ${kod}\n\nKod 5 daqiqa amal qiladi. Agar hozir siz kirmayotgan bo'lsangiz, kodni hech kimga bermang va PIN/parolingizni almashtiring.`);
        return send(res, 200, { kod: 1, t });
      }
      return sessiyaBer(req, res, u);
    }
    if (url.pathname === '/api/login-kind' && req.method === 'POST') { // raqam bo'yicha: PIN yoki parol so'ralsinmi
      if (failBlocked('lk:' + ip)) return send(res, 429, { error: 'Juda ko‘p so‘rov. Keyinroq urinib ko‘ring.' }); failBump('lk:' + ip, 60);
      let lb = {}; try { lb = JSON.parse(await readBody(req) || '{}') || {}; } catch { }
      const p9 = phone9(lb && lb.phone); const c = ceoRow();
      const isCeo = !!(p9 && c && c.pass && (phone9(getSet('ceo_phone')) || phone9(c.phone)) === p9);
      return send(res, 200, { kind: isCeo ? 'parol' : 'pin' });
    }
    if (url.pathname === '/robots.txt') { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', ...SEC }); return res.end(robotsTxt()); }
    if (url.pathname === '/sitemap.xml') { res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', ...SEC }); return res.end('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://yoshxorazmiylar.uz/</loc></url></urlset>\n'); }
    if (url.pathname === '/googlea6059590c58b5b1a.html') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...SEC }); return res.end('google-site-verification: googlea6059590c58b5b1a.html'); }
    if (url.pathname === '/api/logout') { run('DELETE FROM sessions WHERE token=?', sesT(req)); return send(res, 200, { ok: true }, { 'Set-Cookie': 'yx=; Path=/; Max-Age=0' }); }
    if (url.pathname === '/api/verify') { if (failBlocked('vf:' + ip)) return send(res, 429, { error: 'Juda ko‘p so‘rov. Keyinroq urinib ko‘ring.' }); failBump('vf:' + ip, 60); return send(res, 200, verifyCert(url.searchParams.get('c'))); }
    if (url.pathname === '/api/ver') return send(res, 200, { v: siteVersion() }); // sahifa yangilanganini bilish uchun
    const phm = url.pathname.match(/^\/ph\/s\/(\d+)$/);
    if (phm) { // o'quvchi surati: faqat uni ko'rishga haqli bo'lganlarga
      const u = userOf(req); const s = u && one('SELECT s.id,s.class_id,s.avatar,c.school_id FROM students s JOIN classes c ON c.id=s.class_id WHERE s.id=?', +phm[1]);
      const ok = s && s.avatar && s.avatar.startsWith('data:') && (isTeam(u) || (u.role === 'direktor' && u.school_id === s.school_id) || (u.role === 'rahbar' && u.class_id === s.class_id) || (u.role === 'ota' && kidsOfPhone(phone9(u.phone)).includes(s.id)));
      if (!ok) { res.writeHead(404, SEC); return res.end(); }
      const m = s.avatar.match(/^data:([^;]+);base64,(.*)$/); res.writeHead(200, { 'Content-Type': m[1], 'Cache-Control': 'private, max-age=86400', ...SEC }); return res.end(Buffer.from(m[2], 'base64'));
    }
    if (url.pathname.startsWith('/api/')) {
      const u = userOf(req); if (!u) return send(res, 401, { error: 'Qaytadan kiring' });
      if (url.pathname === '/api/ping') return send(res, 200, { ok: true }); // odam sahifada nimadir bosdi — "oxirgi harakat" yangilanadi
      if (url.pathname === '/api/demo.exit' && req.method === 'POST') { run('UPDATE sessions SET as_user=NULL WHERE token=?', sesT(req)); return send(res, 200, { ok: true }); }
      if (url.pathname === '/api/state') {
        let sb = {}; try { sb = JSON.parse(await readBody(req) || '{}') || {}; } catch { }
        const v = stateVer(u);
        if (sb && sb.v === v) return send(res, 200, { same: 1, _v: v }); // o'zgarmagan — sahifa avvalgisini ishlatadi
        const st = state(u, sb); if (u._demo) st.me.demo = DEMO_ROLES[Object.keys(demoIds().users).find(k => demoIds().users[k] === u.id)] || 'Namuna';
        st._v = v; return send(res, 200, st);
      }
      if (url.pathname === '/api/parol' && req.method === 'POST') { // CEO parolini o'rnatish / almashtirish
        need(u.role === 'ceo');
        if (failBlocked('pw:' + u.id)) return send(res, 429, { error: 'Ko‘p marta xato kiritildi. 15 daqiqadan keyin urinib ko‘ring.' });
        let b = {}; try { b = JSON.parse(await readBody(req) || '{}') || {}; } catch { }
        if (u.pass && !passOk(String(b.old || '').slice(0, 128), u.pass)) { failBump('pw:' + u.id, 5); bad('Hozirgi parol noto‘g‘ri'); }
        const w = passWeak(b.yangi); if (w) bad(w);
        run('UPDATE users SET pass=? WHERE id=?', passHash(String(b.yangi)), u.id);
        run('DELETE FROM sessions WHERE user_id=? AND token<>?', u.id, sesT(req)); // boshqa qurilmalardagi kirishlar yopiladi
        log(u.id, u.pass ? 'parol.almashtirish' : 'parol.ornatish', {});
        return send(res, 200, { ok: true });
      }
      if (url.pathname === '/api/backup') { // butun baza — faqat parolli (AES-256) ZIP ichida, ochiq holda hech qachon berilmaydi
        need(u.role === 'ceo');
        if (req.method !== 'POST') bad('Zaxira nusxa faqat parol bilan yuklab olinadi');
        const pw = String(JSON.parse(await readBody(req) || '{}').pw || '');
        if (pw.length < 8) bad('Parol kamida 8 belgidan iborat bo‘lsin');
        const name = `yoshxorazmiylar-${new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 16).replace('T', '_').replace(':', '-')}`, dir = fs.mkdtempSync(path.join(DATA, 'dl-'));
        try {
          const f = path.join(dir, name + '.db'), z = path.join(dir, name + '.zip');
          db.exec(`VACUUM INTO '${f.replace(/'/g, "''")}'`);
          { const c = new DatabaseSync(f); c.exec('DELETE FROM sessions; VACUUM;'); c.close(); } // kirish tokenlari nusxaga kirmaydi
          // PIN kaliti ham shu parolli ZIP ichida: server butunlay yo'qolsa ham, nusxa + kalit bilan hamma PIN'lar ishlaydi
          const kf = path.join(dir, 'pin-kalit'), rf = path.join(dir, 'oqing.txt');
          fs.writeFileSync(kf, PIN_KEY.toString('hex') + '\n', { mode: 0o600 });
          fs.writeFileSync(rf, `Yosh Xorazmiylar — zaxira nusxa (${name}).\r\n\r\n${name}.db — butun baza.\r\npin-kalit — PIN kodlar kaliti. Bazani yangi serverga tiklaganda bu faylni ham data/pin-kalit qilib qo'ying,\r\naks holda hech kimning PIN'i ishlamaydi. Bu faylni hech kimga bermang.\r\n`);
          await zipEnc(z, [f, kf, rf], pw);
          log(u.id, 'zaxira.yuklab_olish', {}); setSet('zaxira_yuklab', now());
          return send(res, 200, fs.readFileSync(z), { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${name}.zip"` });
        } finally { fs.rmSync(dir, { recursive: true, force: true }); }
      }
      if (url.pathname === '/api/media' && req.method === 'POST') return send(res, 200, await mediaPut(u, req));
      if (url.pathname === '/api/live') return liveOpen(req, res, u);
      const mm = url.pathname.match(/^\/api\/m\/([0-9a-f]{24})$/);
      if (mm) { // misollar rasmlari va PDF testlar: faqat jamoa ko'radi
        const okm = isTeam(u) || u.role === 'tekshiruvchi' || !!one("SELECT 1 FROM probs WHERE active=1 AND (img=? OR o LIKE ?) LIMIT 1", mm[1], '%"' + mm[1] + '"%'); // misol rasmlarini sinf rahbari ham ko'radi
        const m = okm && one('SELECT type,data FROM media WHERE id=?', mm[1]);
        if (!m) { res.writeHead(404, SEC); return res.end(); }
        res.writeHead(200, { 'Content-Type': m.type, 'Cache-Control': 'private, max-age=2592000, immutable', ...SEC }); return res.end(Buffer.from(m.data));
      }
      const act = url.pathname.slice(5); const fn = Object.hasOwn(A, act) ? A[act] : null;
      if (!fn || req.method !== 'POST') return send(res, 404, { error: 'Topilmadi' });
      if (u.role === 'tekshiruvchi' && !TK_ACTS.has(act)) return send(res, 403, { error: 'Tekshiruvchi faqat misollar va darslarni ko‘radi' });
      if (isKuz(u) && !KUZ_READ.has(act) && !(KUZ_MSG.has(act) && can(u, 'xabar'))) return send(res, 403, { error: 'Kuzatuvchi faqat ko‘radi — o‘zgartira olmaydi' });
      if (u._demo && (DEMO_BLOCK.has(act) || (isTeam(u) && !KUZ_READ.has(act)))) return send(res, 403, { error: 'Namuna kabinet: bu amal bu yerda bloklangan (faqat ko‘rish uchun)' });
      let b; try { b = JSON.parse(await readBody(req) || '{}'); } catch { bad('Noto‘g‘ri so‘rov'); }
      if (!b || typeof b !== 'object' || Array.isArray(b)) b = {};
      const w0 = SANOQ.WRITES, out = (await fn(u, b, req)) || {};
      if (SANOQ.WRITES !== w0 && !req.headers['x-yx-bg']) liveSend(u._real || u.id, sesT(req)); // amal nimadir o'zgartirdi → shu odamning boshqa qurilmalari yangilanadi (fon so'rovlari hisobga kirmaydi)
      return send(res, 200, out);
    }
    if (url.pathname === '/darslar/mq.js') { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': url.searchParams.get('v') === MQ_TAG ? 'public, max-age=2592000, immutable' : 'no-cache', ...SEC }); return res.end(MQ_JS); } // mashq va test serverdan (dars sahifasiga ulanadi)
    if (url.pathname === '/darslar/mq.css') { // misollar rasmining uslubi, faqat .mqx ichida (faqat saytga kirgan odamga)
      if (!userOf(req)) { res.writeHead(401, { 'Cache-Control': 'no-store', ...SEC }); return res.end(); }
      let c = ''; try { c = mqYukla(String(url.searchParams.get('k') || '')).css + '\n:host{display:block;background:none!important;margin:0!important;padding:0!important;min-height:0!important;font-family:inherit;font-size:15px;line-height:normal;color:var(--ink)}\n.vis{margin:0}'; } catch { }
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'private, max-age=3600', ...SEC }); return res.end(c);
    }
    if (url.pathname === '/til.js') { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': url.searchParams.get('v') === TIL_TAG ? 'public, max-age=2592000, immutable' : 'no-cache', ...SEC }); return res.end(TIL_JS); } // tarjima yordamchisi (22-tarjima.js)
    if (url.pathname === '/darslar/jv.js') { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': url.searchParams.get('v') === JV_TAG ? 'public, max-age=2592000, immutable' : 'no-cache', ...SEC }); return res.end(JV_JS); } // javoblar daftari (dars sahifasiga ulanadi)
    if (pwa(url, res)) return;
    if (FONTS[url.pathname]) { res.writeHead(200, { 'Content-Type': 'font/ttf', 'Cache-Control': 'public, max-age=2592000', ...SEC }); return res.end(FONTS[url.pathname]); }
    // static
    if (url.pathname === '/darslar') { res.writeHead(301, { Location: '/darslar/', ...SEC }); return res.end(); }
    let p; try { p = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname); } catch { res.writeHead(400, SEC); return res.end(); }
    if (p.endsWith('/')) p += 'index.html'; // mavzu darslari: /darslar/
    // DARS FAYLLARI (kod auditi 7-band): /darslar/<kod>.html faqat saytga kirgan odamga beriladi.
    // Jamoa, direktor, sinf rahbari — hamma darslar (o'qituvchi bepul, CEO tayyor darsni oldindan ko'radi).
    // Ota-ona (bola kabineti) — faqat CEO "Bolalarga ochish" bosgan darslar; obuna majburiy qilinsa — obunasi bor bolaning sinfi darslari.
    { const dm = /^\/darslar\/([0-9][0-9A-Za-z]{1,11})\.html$/i.exec(path.posix.normalize(p));
      if (dm) { const g = darsRuxsat(userOf(req), dm[1]); if (g !== true) { res.writeHead(g === 401 ? 401 : 403, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...SEC, 'X-Frame-Options': 'SAMEORIGIN', 'Content-Security-Policy': CSP_FRAME }); return res.end(darsYopiq(g)); } } }
    // Tugallanmagan kabinet sahifalari (/a/k/) faqat sinov saytida beriladi. Asosiy saytda bu yo'l yopiq: fayl diskda bo'lsa ham berilmaydi.
    if (process.env.YX_TEST !== '1' && /^\/a\/k\/bola\.html$/i.test(path.posix.normalize(p))) { res.writeHead(404, SEC); return res.end(); } // eski namuna sahifa asosiy saytda ko'rsatilmaydi
    if (/^\/a\/k\/tk\//i.test(path.posix.normalize(p))) { const uu = userOf(req); if (!uu || !(uu.role === 'ceo' || uu.role === 'tekshiruvchi')) { res.writeHead(uu ? 403 : 401, SEC); return res.end(); } } // tekshiruv uchun misollar qoralamasi: faqat CEO va tekshiruvchi
    // DARS OVOZI VA RASMLARI (29.11.2026): dars yengil ochilsin deb ovoz va rasm dars ichida emas, alohida faylda (/darslar/x/<xesh>.mp3|webp).
    // Nomi mazmunining xeshi — fayl o'zgarmaydi, brauzerda bir marta saqlanadi. Faqat saytga kirgan odamga; ovoz bo'lib-bo'lib (Range) beriladi.
    const xm = /^\/darslar\/x\/[0-9a-f]{20}\.(mp3|webp|png|jpg|svg|gif)$/.test(path.posix.normalize(p));
    if (xm && !userOf(req)) { res.writeHead(401, { 'Cache-Control': 'no-store', ...SEC }); return res.end(); }
    const file = path.join(PUBLIC, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
    if (file.startsWith(PUBLIC) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      const ext = path.extname(file); const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' }[ext] || 'application/octet-stream';
      // Tezlik: (1) o'zgarmagan fayl qayta yuborilmaydi (304); (2) versiyali kabinet sahifasi (/a/k/...html?v=N) brauzerda saqlanadi — har kirganda 3 MB qayta yuklanmaydi
      // UMUMIY DARS FAYLI (29.11.2026): har dars sahifasi oxiriga /darslar/umumiy.css va umumiy.js ulanadi — rang, yozuv o'lchami,
      // ko'rsatkich kabi umumiy narsalar bitta joyda turadi, dars fayllarining o'zi o'zgarmaydi. Fayl yo'q bo'lsa hech narsa ulanmaydi.
      // Sana ikkalasining kattasi: umumiy fayl paydo bo'lganda brauzerdagi eski (ulanmagan) nusxa ishlatilmaydi.
      const umF = path.join(PUBLIC, 'darslar', 'umumiy.js'), dk = /^\/darslar\/([0-9][0-9A-Za-z]{1,11})\.html$/i.exec(path.posix.normalize(p)), um = !!dk && fs.existsSync(umF);
      const mqF = um && mqBor(dk[1]) ? path.join(MQ_DIR, dk[1] + '-qoliplar.html') : ''; // misollar bazasi bor dars: mashq va test bazadan (mq.js)
      const lm = new Date(Math.floor(Math.max(fs.statSync(file).mtimeMs, um ? fs.statSync(umF).mtimeMs : 0, um ? SRV_MT : 0, mqF ? fs.statSync(mqF).mtimeMs : 0) / 1000) * 1000).toUTCString(), ver = ext === '.html' && p.startsWith('/a/k/') && url.searchParams.has('v');
      const hd = { 'Content-Type': type, 'Last-Modified': lm, 'Cache-Control': xm ? 'private, max-age=31536000, immutable' : ver ? 'private, max-age=2592000, immutable' : p.startsWith('/darslar/') ? 'private, no-cache' : ext === '.html' ? 'no-cache' : p.startsWith('/a/') ? 'public, max-age=2592000' : 'max-age=86400', ...SEC, ...(p.startsWith('/darslar/') || p.startsWith('/a/k/') ? { 'X-Frame-Options': 'SAMEORIGIN', 'Content-Security-Policy': CSP_FRAME } : {}) };
      if (req.headers['if-modified-since'] === lm) { res.writeHead(304, hd); return res.end(); }
      if (um) {
        res.writeHead(200, hd); const rs = fs.createReadStream(file); rs.on('error', () => res.end());
        rs.on('end', () => res.end('\n<link rel="stylesheet" href="umumiy.css"><script src="umumiy.js"></script><script src="jv.js?v=' + JV_TAG + '"></script>' + (mqF ? '<script src="mq.js?v=' + MQ_TAG + '"></script>' : ''))); return rs.pipe(res, { end: false });
      }
      if (xm) { // ovozni oldinga/orqaga o'tkazish va iPhone uchun: so'ralgan bo'lakni berish (206)
        const sz = fs.statSync(file).size, rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); hd['Accept-Ranges'] = 'bytes';
        if (rg && (rg[1] || rg[2])) {
          const a = rg[1] ? +rg[1] : Math.max(0, sz - +rg[2]), b = rg[1] && rg[2] ? Math.min(+rg[2], sz - 1) : sz - 1;
          if (a > b || a >= sz) { res.writeHead(416, { ...hd, 'Content-Range': 'bytes */' + sz }); return res.end(); }
          res.writeHead(206, { ...hd, 'Content-Range': `bytes ${a}-${b}/${sz}`, 'Content-Length': b - a + 1 }); return fs.createReadStream(file, { start: a, end: b }).pipe(res);
        }
        hd['Content-Length'] = sz;
      }
      res.writeHead(200, hd); return fs.createReadStream(file).pipe(res);
    }
    if (url.pathname.startsWith('/t/')) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', ...SEC }); return fs.createReadStream(path.join(PUBLIC, 'index.html')).pipe(res); }
    res.writeHead(302, { Location: '/' }); res.end();
  } catch (e) {
    if (e instanceof HttpErr) return send(res, e.code, { error: e.message });
    if (e instanceof SyntaxError) return send(res, 400, { error: 'Noto‘g‘ri so‘rov' });
    if (e instanceof TypeError && /cannot be bound to SQLite parameter/.test(e.message)) return send(res, 400, { error: 'Noto‘g‘ri so‘rov' });
    console.error(e); send(res, 500, { error: 'Serverda xatolik. Qaytadan urinib ko‘ring.' });
  }
});

module.exports = { server };
