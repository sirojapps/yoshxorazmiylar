'use strict';
// MODUL: 15-bildirishnoma. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const crypto = require('node:crypto');
const { all, log, now, one, run } = require('./01-baza-sxema');
const { bad, isTeam, need, perms, phone9, schoolOfClass, str } = require('./02-yordamchi');
const { announced } = require('./03-imtihon-bali');
const { A } = require('./05-maktab-sinf-oquvchi');
const { directorsOf, getSet, kidsOfPhone, parentsOf, rahbarsOf, setSet, siteUrl, studentInfo } = require('./09-ota-ona-sozlama');
const { mkNum, notifyUsers } = require('./11-telegram-bot');
const { PRIVATE_KINDS, recipients, threadAccess, threadTitle, visibleThreads } = require('./13-sertifikat-xabar');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const liveSend = (...a) => require('./25-kirish-sessiya').liveSend(...a);
// ======== Telefon bildirishnomalari (Web Push, tashqi kutubxonasiz) ========
const b64u = b => Buffer.from(b).toString('base64url');
function vapid() {
  let pub = getSet('vapid_pub'), prv = getSet('vapid_prv');
  if (!pub || !prv) { const e = crypto.createECDH('prime256v1'); e.generateKeys(); pub = b64u(e.getPublicKey()); prv = b64u(e.getPrivateKey()); setSet('vapid_pub', pub); setSet('vapid_prv', prv); }
  return { pub, prv };
}
function vapidAuth(endpoint) {
  const { pub, prv } = vapid(), P = Buffer.from(pub, 'base64url');
  const key = crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: prv, x: b64u(P.subarray(1, 33)), y: b64u(P.subarray(33, 65)) }, format: 'jwk' });
  const h = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' })), c = b64u(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://yoshxorazmiylar.uz' }));
  const sig = crypto.sign('sha256', Buffer.from(h + '.' + c), { key, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${h}.${c}.${b64u(sig)}, k=${pub}`;
}
function pushEncrypt(sub, text) { // RFC 8291, aes128gcm
  const ua = Buffer.from(sub.p256dh, 'base64url'), auth = Buffer.from(sub.auth, 'base64url');
  const e = crypto.createECDH('prime256v1'); e.generateKeys(); const as = e.getPublicKey(), shared = e.computeSecret(ua);
  const hmac = (k, d) => crypto.createHmac('sha256', k).update(d).digest();
  const ikm = hmac(hmac(auth, shared), Buffer.concat([Buffer.from('WebPush: info\0'), ua, as, Buffer.from([1])]));
  const salt = crypto.randomBytes(16), prk = hmac(salt, ikm);
  const cek = hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01', 'binary')).subarray(0, 16);
  const nonce = hmac(prk, Buffer.from('Content-Encoding: nonce\0\x01', 'binary')).subarray(0, 12);
  const ci = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const body = Buffer.concat([ci.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), ci.final(), ci.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([as.length]), as, body]);
}
async function pushOne(sub, data) {
  if (process.env.YX_TEST === '1') return; // sinov sayti: telefonlarga bildirishnoma yuborilmaydi
  try {
    const r = await fetch(sub.endpoint, { method: 'POST', headers: { TTL: '86400', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: vapidAuth(sub.endpoint) }, body: pushEncrypt(sub, JSON.stringify(data)), signal: AbortSignal.timeout(10000) });
    if (r.status === 404 || r.status === 410) run('DELETE FROM push_subs WHERE endpoint=?', sub.endpoint); // obuna eskirgan
  } catch (e) { }
}
function pushUsers(userIds, body, url = '/#xabar', tag = 'yx') {
  const ids = [...new Set(userIds)].filter(Boolean); if (!ids.length) return;
  const subs = all(`SELECT p.* FROM push_subs p JOIN users u ON u.id=p.user_id AND u.active=1 WHERE p.user_id IN (${ids.map(() => '?').join(',')})`, ...ids);
  for (const s of subs) pushOne(s, { title: 'Yosh Xorazmiylar', body, url, tag });
}
A['push.key'] = () => ({ key: vapid().pub });
A['push.sub'] = (u, b) => {
  const ep = String(b.endpoint || ''), k = b.keys || {};
  if (!/^https:\/\/[^\s]{10,900}$/.test(ep) || !/^[A-Za-z0-9_-]{80,100}$/.test(String(k.p256dh || '')) || !/^[A-Za-z0-9_-]{16,30}$/.test(String(k.auth || ''))) bad('Noto‘g‘ri obuna');
  run('INSERT INTO push_subs(endpoint,user_id,p256dh,auth,at) VALUES(?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth,at=excluded.at', ep, u.id, k.p256dh, k.auth, now());
  return { ok: true };
};
A['push.unsub'] = (u, b) => { run('DELETE FROM push_subs WHERE endpoint=? AND user_id=?', String(b.endpoint || ''), u.id); return {}; };
const PUSH_FROM = { ceo: 'CEO dan', jamoa: 'Jamoadan', direktor: 'Direktordan', rahbar: 'Sinf rahbaridan', ota: 'Ota-onadan' };
function cleanImage(v) { const s = String(v || ''); if (!s) return ''; if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/]+=*$/.test(s) || s.length > 1.5e6) bad('Rasm juda katta yoki noto‘g‘ri'); return s; }
function cleanAudio(v) { const s = String(v || ''); if (!s) return ''; if (!/^data:audio\/[a-z0-9.+-]+(;[a-z0-9=.,+ -]+)*;base64,[A-Za-z0-9+\/]+=*$/i.test(s) || s.length > 4.5e6) bad('Ovozli xabar juda uzun yoki noto‘g‘ri (eng ko‘pi 3 daqiqa)'); return s; }
function addMessage(u, t, txt, image, audio = '') {
  const at = now();
  run('INSERT INTO messages(thread_id,user_id,text,image,audio,at) VALUES(?,?,?,?,?,?)', t.id, u.id, txt, image, audio, at);
  run('UPDATE threads SET updated_at=? WHERE id=?', at, t.id);
  run('INSERT INTO reads(thread_id,user_id,at) VALUES(?,?,?) ON CONFLICT(thread_id,user_id) DO UPDATE SET at=excluded.at', t.id, u.id, at);
  if (t.status === 'hal' && (t.user_id === u.id || !(u.role === 'ceo' || perms(u).sardor))) run("UPDATE threads SET status='ochiq' WHERE id=?", t.id); // hal qilinganga yangi xabar kelsa — qayta ochiladi
  const who = u.role === 'ceo' ? 'CEO' : u.name;
  if (!u._demo) for (const id of new Set(recipients(t, u.id))) if (id !== u.id) liveSend(id); // xabar olganlarning ochiq sahifasi darrov yangilanadi
  if (!u._demo) pushUsers(recipients(t, u.id), t.kind === 'chat' ? 'Jamoa chatida yangi xabar' : `${PUSH_FROM[u.role] || ''} yangi xabar`.trim(), '/#xabar', 'th' + t.id);
  if (!u._demo) notifyUsers(recipients(t, u.id), `Yangi xabar (${who}):\n${txt.slice(0, 300)}${image ? '\n[rasm]' : ''}${audio ? '\n[ovozli xabar]' : ''}\n\nJavob berish: ${siteUrl()}`);
}
const TOPICS = ['xato', 'pin', 'savol', 'taklif'];
// suhbat toifasi (ko'ruvchiga nisbatan qarshi tomon): dir / oq / ota / jam, va qisqa izoh (kim, qaysi maktab)
function threadCat(t, u) {
  const who = one('SELECT role,school_id,class_id FROM users WHERE id=?', t.user_id) || {};
  const sch = id => { const x = id ? one('SELECT num FROM schools WHERE id=?', id) : null; return x ? mkNum(x.num) + '' : ''; };
  const cls = id => id ? one('SELECT c.name,s.num FROM classes c JOIN schools s ON s.id=c.school_id WHERE c.id=?', id) : null;
  const k = t.kind, r = u.role;
  const R = threadCat0(t, u, who, sch, cls); let sid = 0, cid = 0;
  if (k === 'jamoa') { if (who.role === 'direktor') sid = who.school_id; if (who.role === 'rahbar') cid = who.class_id; }
  else if (['ota', 'sinf', 'drh'].includes(k)) cid = t.class_id; else if (['dota', 'dotalar', 'drhs'].includes(k)) { sid = t.school_id; cid = t.class_id || 0; }
  if (cid && !sid) sid = schoolOfClass(cid);
  const S = sid ? one('SELECT num,viloyat,tuman FROM schools WHERE id=?', sid) : null; const C = cid ? one('SELECT name FROM classes WHERE id=?', cid) : null;
  if (S) Object.assign(R, { v: S.viloyat || 'Buxoro', tm: S.tuman || 'Qorako‘l', sc: mkNum(S.num) + '' }); if (C) R.cl = C.name;
  return R;
}
function threadCat0(t, u, who, sch, cls) {
  const k = t.kind, r = u.role;
  if (k === 'chat') return { cat: 'jam', sub: 'Guruh suhbati' };
  if (k === 'jamoa') {
    if (t.user_id === u.id && r !== 'jamoa') return { cat: 'jam', sub: 'Loyiha jamoasi' };
    if (who.role === 'direktor') return { cat: 'dir', sub: ['Direktor', sch(who.school_id)].filter(Boolean).join(' · ') };
    if (who.role === 'rahbar') { const c = cls(who.class_id); return { cat: 'oq', sub: 'Sinf rahbari' + (c ? ` · ${mkNum(c.num)}, ${c.name}` : '') }; }
    return { cat: 'jam', sub: 'Jamoa a’zosi' };
  }
  if (['ota', 'sinf'].includes(k)) { const c = cls(t.class_id); return r === 'ota' ? { cat: 'oq', sub: 'Sinf rahbari' + (c ? ` · ${c.name}` : '') } : { cat: 'ota', sub: (k === 'sinf' ? 'Butun sinf ota-onalari' : 'Ota-ona') + (c ? ` · ${mkNum(c.num)}, ${c.name}` : '') }; }
  if (['dota', 'dotalar'].includes(k)) return r === 'ota' ? { cat: 'dir', sub: 'Maktab direktori' } : { cat: 'ota', sub: k === 'dotalar' ? 'Ota-onalarga e’lon' : 'Ota-ona' };
  if (['drh', 'drhs'].includes(k)) return r === 'rahbar' ? { cat: 'dir', sub: 'Direktor' } : { cat: 'oq', sub: k === 'drhs' ? 'Barcha sinf rahbarlari' : 'Sinf rahbari' };
  return { cat: 'jam', sub: '' };
}
A['threads'] = u => ({ rows: visibleThreads(u).map(t => ({ ...t, ...threadCat(t, u), title: threadTitle(t, u), last: t.last ? { ...t.last, image: !!t.last.image } : null })) });
A['thread.get'] = (u, b) => { const t = one('SELECT * FROM threads WHERE id=?', b.id); if (!t) bad('Topilmadi'); const hid = new Set(all('SELECT msg_id FROM msg_hidden WHERE user_id=?', u.id).map(x => x.msg_id));
  const acc = threadAccess(u, t); need(acc.see);
  { // yangi xabarni birinchi marta o'qidi → yozgan odamning ochiq sahifasida «o'qildi» belgisi darrov chiqadi
    const pr = one('SELECT at FROM reads WHERE thread_id=? AND user_id=?', t.id, u.id), lm = one('SELECT max(at) a FROM messages WHERE thread_id=? AND user_id!=?', t.id, u.id);
    run('INSERT INTO reads(thread_id,user_id,at) VALUES(?,?,?) ON CONFLICT(thread_id,user_id) DO UPDATE SET at=excluded.at', t.id, u.id, now());
    if (lm && lm.a && (!pr || pr.at < lm.a) && !u._demo) for (const id of new Set(recipients(t, u.id))) if (id !== u.id) liveSend(id);
  }
  const all0 = all('SELECT * FROM messages WHERE thread_id=? ORDER BY id', t.id); const byId = {}; all0.forEach(m => byId[m.id] = m);
  const msgs = all0.filter(m => !hid.has(m.id)).map(m => ({ ...m, audio: m.audio ? 1 : 0, image: m.image, reply: m.reply_to && byId[m.reply_to] ? { id: m.reply_to, user_id: byId[m.reply_to].user_id, text: (byId[m.reply_to].text || '').slice(0, 120), image: !!byId[m.reply_to].image, audio: !!byId[m.reply_to].audio } : (m.reply_to ? { id: m.reply_to, gone: 1 } : null) }));
  const names = {}, avs = {}; for (const m of [...msgs, ...msgs.filter(x => x.reply && x.reply.user_id).map(x => ({ user_id: x.reply.user_id }))]) if (!(m.user_id in names)) { const x = one('SELECT name,role,avatar FROM users WHERE id=?', m.user_id); names[m.user_id] = x ? (x.role === 'ceo' ? 'CEO' : x.role === 'ota' ? 'Ota-ona' : x.name) : '—'; avs[m.user_id] = x?.avatar || ''; }
  const reads = all('SELECT user_id,at FROM reads WHERE thread_id=?', t.id).filter(r => r.user_id !== u.id);
  const s = t.student_id ? studentInfo(t.student_id) : null;
  let result = null;
  if (s && (isTeam(u) || (u.role === 'rahbar' && u.class_id === s.class_id))) { const r = one('SELECT r.score,r.qn,r.absent,t.name,r.test_id FROM results r JOIN tests t ON t.id=r.test_id WHERE r.student_id=? ORDER BY r.test_id DESC LIMIT 1', s.id); if (r && (isTeam(u) || announced(r.test_id, s.school_id))) result = r; }
  return { thread: { ...t, ...threadCat(t, u), title: threadTitle(t, u) }, reply: acc.reply, msgs, names, avs, readBy: reads, student: s, result };
};
A['thread.new'] = (u, b) => {
  const txt = str(b.text, 3000); const image = cleanImage(b.image); const audio = cleanAudio(b.audio);
  if (!txt && !image && !audio) bad('Xabar bo‘sh');
  let t;
  if (b.kind === 'jamoa') {
    need(['direktor', 'rahbar', 'jamoa'].includes(u.role), 'Bu xabar turi sizga mo‘ljallanmagan');
    const topic = TOPICS.includes(b.topic) ? b.topic : 'savol';
    let stId = +b.student_id || null;
    if (stId) { const si = studentInfo(stId); if (!si || (u.role === 'rahbar' && si.class_id !== u.class_id) || (u.role === 'direktor' && si.school_id !== u.school_id)) stId = null; }
    const r = run('INSERT INTO threads(kind,user_id,student_id,topic,created_at,updated_at) VALUES(?,?,?,?,?,?)', 'jamoa', u.id, stId, topic, now(), now());
    t = one('SELECT * FROM threads WHERE id=?', Number(r.lastInsertRowid));
  } else if (b.kind === 'ota') {
    const s = studentInfo(+b.student_id); if (!s) bad('O‘quvchini tanlang');
    let parentId;
    if (u.role === 'ota') { need(kidsOfPhone(phone9(u.phone)).includes(s.id)); parentId = u.id; }
    else if (u.role === 'rahbar') { need(u.class_id === s.class_id); const ps = parentsOf(s.id); if (!ps.length) bad('Bu bolaning ota-onasi hali saytga kirmagan (PIN yo‘q)'); parentId = ps[0].id; }
    else need(false);
    t = one("SELECT * FROM threads WHERE kind='ota' AND user_id=? AND student_id=?", parentId, s.id);
    if (!t) { const r = run('INSERT INTO threads(kind,user_id,class_id,student_id,created_at,updated_at) VALUES(?,?,?,?,?,?)', 'ota', parentId, s.class_id, s.id, now(), now()); t = one('SELECT * FROM threads WHERE id=?', Number(r.lastInsertRowid)); }
  } else if (b.kind === 'sinf') {
    need(u.role === 'rahbar');
    const r = run('INSERT INTO threads(kind,user_id,class_id,created_at,updated_at) VALUES(?,?,?,?,?)', 'sinf', u.id, u.class_id, now(), now());
    t = one('SELECT * FROM threads WHERE id=?', Number(r.lastInsertRowid));
  } else if (b.kind === 'drh') { // direktor ↔ sinf rahbari
    let dirId, cid;
    if (u.role === 'direktor') { cid = +b.class_id; need(one('SELECT school_id FROM classes WHERE id=?', cid)?.school_id === u.school_id, 'Faqat o‘z maktabingiz sinflari'); if (!rahbarsOf(cid).length) bad('Bu sinf rahbari hali saytga kirmagan (PIN yo‘q)'); dirId = u.id; }
    else if (u.role === 'rahbar') { cid = u.class_id; const sc = one('SELECT school_id FROM classes WHERE id=?', cid)?.school_id; const d = directorsOf(sc)[0]; if (!d) bad('Maktab direktori hali saytga kirmagan (PIN yo‘q)'); dirId = d.id; }
    else need(false);
    t = one("SELECT * FROM threads WHERE kind='drh' AND user_id=? AND class_id=?", dirId, cid);
    if (!t) { const r = run('INSERT INTO threads(kind,user_id,class_id,school_id,created_at,updated_at) VALUES(?,?,?,?,?,?)', 'drh', dirId, cid, one('SELECT school_id FROM classes WHERE id=?', cid).school_id, now(), now()); t = one('SELECT * FROM threads WHERE id=?', Number(r.lastInsertRowid)); }
  } else if (b.kind === 'drhs') { // direktor + hamma sinf rahbarlari guruhi
    need(u.role === 'direktor');
    t = one("SELECT * FROM threads WHERE kind='drhs' AND school_id=?", u.school_id);
    if (!t) { const r = run('INSERT INTO threads(kind,user_id,school_id,created_at,updated_at) VALUES(?,?,?,?,?)', 'drhs', u.id, u.school_id, now(), now()); t = one('SELECT * FROM threads WHERE id=?', Number(r.lastInsertRowid)); }
  } else if (b.kind === 'dota') { // direktor ↔ bitta ota-ona
    need(u.role === 'direktor');
    const s = studentInfo(+b.student_id); if (!s) bad('O‘quvchini tanlang');
    const sc = one('SELECT school_id FROM classes WHERE id=?', s.class_id)?.school_id; need(sc === u.school_id, 'Faqat o‘z maktabingiz o‘quvchilari');
    const ps = parentsOf(s.id); if (!ps.length) bad('Bu bolaning ota-onasi hali saytga kirmagan (PIN yo‘q)');
    t = one("SELECT * FROM threads WHERE kind='dota' AND user_id=? AND student_id=?", ps[0].id, s.id);
    if (!t) { const r = run('INSERT INTO threads(kind,user_id,class_id,student_id,school_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?)', 'dota', ps[0].id, s.class_id, s.id, sc, now(), now()); t = one('SELECT * FROM threads WHERE id=?', Number(r.lastInsertRowid)); }
  } else if (b.kind === 'dotalar') { // direktordan ota-onalarga e'lon
    need(u.role === 'direktor');
    const cid = +b.class_id || null; if (cid) need(one('SELECT school_id FROM classes WHERE id=?', cid)?.school_id === u.school_id);
    const r = run('INSERT INTO threads(kind,user_id,class_id,school_id,created_at,updated_at) VALUES(?,?,?,?,?,?)', 'dotalar', u.id, cid, u.school_id, now(), now());
    t = one('SELECT * FROM threads WHERE id=?', Number(r.lastInsertRowid));
  } else if (b.kind === 'chat') {
    need(isTeam(u));
    t = one("SELECT * FROM threads WHERE kind='chat'");
    if (!t) { const r = run("INSERT INTO threads(kind,user_id,created_at,updated_at) VALUES('chat',?,?,?)", u.id, now(), now()); t = one('SELECT * FROM threads WHERE id=?', Number(r.lastInsertRowid)); }
  } else bad('Noma‘lum xabar turi');
  addMessage(u, t, txt, image, audio);
  return { id: t.id };
};
A['thread.reply'] = (u, b) => {
  const t = one('SELECT * FROM threads WHERE id=?', b.id); if (!t) bad('Topilmadi');
  need(threadAccess(u, t).reply, 'Bu yozishmaga javob yoza olmaysiz');
  const txt = str(b.text, 3000); const image = cleanImage(b.image); const audio = cleanAudio(b.audio); if (!txt && !image && !audio) bad('Xabar bo‘sh');
  addMessage(u, t, txt, image, audio);
  const rt = +b.reply_to; if (rt && one('SELECT 1 FROM messages WHERE id=? AND thread_id=?', rt, t.id)) run('UPDATE messages SET reply_to=? WHERE id=(SELECT max(id) FROM messages WHERE thread_id=? AND user_id=?)', rt, t.id, u.id);
  return {};
};
// bir yoki bir nechta xabarni o'chirish: both=true — hamma uchun (o'z xabari yoki CEO), aks holda faqat o'zidan yashiriladi
A['msg.dels'] = (u, b) => {
  const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter(Boolean).slice(0, 200); let n = 0;
  for (const id of ids) { const m = one('SELECT * FROM messages WHERE id=?', id); if (!m) continue; const t = one('SELECT * FROM threads WHERE id=?', m.thread_id) || {};
    if (!threadAccess(u, t).see) continue;
    if (b.both && (m.user_id === u.id || u.role === 'ceo')) { A['msg.delete'](u, { id }); n++; }
    else { run('INSERT OR IGNORE INTO msg_hidden(msg_id,user_id) VALUES(?,?)', id, u.id); n++; } }
  return { n };
};
// ovozli xabar alohida yuklanadi (yozishma tez ochilishi uchun)
A['msg.audio'] = (u, b) => {
  const m = one('SELECT id,thread_id,audio FROM messages WHERE id=?', +b.id); if (!m || !m.audio) bad('Topilmadi');
  need(threadAccess(u, one('SELECT * FROM threads WHERE id=?', m.thread_id)).see); return { audio: m.audio };
};
A['msg.edit'] = (u, b) => { // faqat o'z xabarini tahrirlaydi
  const m = one('SELECT * FROM messages WHERE id=?', b.id); if (!m) bad('Xabar topilmadi');
  need(m.user_id === u.id, 'Faqat o‘z xabaringizni tahrirlay olasiz');
  const txt = str(b.text, 3000); if (!txt && !m.image) bad('Xabar bo‘sh');
  if (txt === m.text) return {};
  run('UPDATE messages SET text=?,edited=? WHERE id=?', txt, now(), m.id);
  const priv = PRIVATE_KINDS.includes(one('SELECT kind FROM threads WHERE id=?', m.thread_id)?.kind);
  log(u.id, 'xabar.tahrir', priv ? { id: m.id, thread_id: m.thread_id } : { id: m.id, old: m.text, new: txt }); return {};
};
A['msg.delete'] = (u, b) => { // o'z xabarini o'chiradi; CEO istalgan xabarni o'chira oladi
  const m = one('SELECT * FROM messages WHERE id=?', b.id); if (!m) return {};
  need(m.user_id === u.id || (u.role === 'ceo' && threadAccess(u, one('SELECT * FROM threads WHERE id=?', m.thread_id) || {}).see), 'Faqat o‘z xabaringizni o‘chira olasiz');
  run('DELETE FROM messages WHERE id=?', m.id);
  const priv = PRIVATE_KINDS.includes(one('SELECT kind FROM threads WHERE id=?', m.thread_id)?.kind);
  log(u.id, 'xabar.ochirish', priv ? { id: m.id, thread_id: m.thread_id, by: m.user_id } : { id: m.id, thread_id: m.thread_id, by: m.user_id, text: m.text, image: !!m.image }); return {};
};
A['thread.status'] = (u, b) => {
  const t = one('SELECT * FROM threads WHERE id=?', b.id); if (!t) bad('Topilmadi');
  need(u.role === 'ceo' || perms(u).sardor || (u.role === 'jamoa' && perms(u).xabar));
  run('UPDATE threads SET status=? WHERE id=?', b.status === 'hal' ? 'hal' : 'ochiq', t.id); return {};
};
A['thread.forward'] = (u, b) => {
  const t = one('SELECT * FROM threads WHERE id=?', b.id); if (!t) bad('Topilmadi');
  need(u.role === 'rahbar' && threadAccess(u, t).see);
  const last = one('SELECT text FROM messages WHERE thread_id=? AND user_id=? ORDER BY id DESC LIMIT 1', t.id, t.user_id);
  const r = run('INSERT INTO threads(kind,user_id,student_id,topic,created_at,updated_at) VALUES(?,?,?,?,?,?)', 'jamoa', u.id, t.student_id, 'savol', now(), now());
  const nt = one('SELECT * FROM threads WHERE id=?', Number(r.lastInsertRowid));
  addMessage(u, nt, `Ota-ona xabarini jamoaga yuboraman:\n“${last?.text || ''}”${b.note ? '\n\n' + str(b.note, 1000) : ''}`, '');
  return { id: nt.id };
};


module.exports = { cleanImage, pushUsers };
