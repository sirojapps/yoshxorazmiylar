// Yosh Xorazmiylar — server. Faqat Node.js 22+ (qo'shimcha paket kerak emas).
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { DatabaseSync } = require('node:sqlite');

const PORT = +process.env.PORT || 3000;
const ILDIZ = process.env.YX_ILDIZ || __dirname; // yig'ilgan server.js turgan papka; modullar alohida yuklanganda (sinov) YX_ILDIZ bilan beriladi
const DATA = process.env.DATA_DIR || path.join(ILDIZ, 'data');
const PUBLIC = path.join(ILDIZ, 'public');
fs.mkdirSync(DATA, { recursive: true });
const BACKUPS = process.env.BACKUP_DIR || path.join(DATA, '..', 'backups');
// Zaxiradan tiklash: CEO tanlagan nusxa restore.db ga qo'yilgan bo'lsa, ishga tushishda bazaning o'rniga o'tadi
(() => {
  const r = path.join(DATA, 'restore.db'); if (!fs.existsSync(r)) return;
  for (const x of ['yx.db-wal', 'yx.db-shm']) try { fs.unlinkSync(path.join(DATA, x)); } catch { }
  fs.renameSync(r, path.join(DATA, 'yx.db'));
  console.log('Baza zaxira nusxadan tiklandi');
})();
const db = new DatabaseSync(path.join(DATA, 'yx.db'));
db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');


module.exports = { BACKUPS, DATA, PORT, PUBLIC, db };
