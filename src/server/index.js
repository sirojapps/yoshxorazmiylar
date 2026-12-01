'use strict';
// YIG'ILGAN (asbob/yig.js): modullarni alohida fayllar holida, server.js dagi bilan bir xil tartibda yuklaydi.
// Ishga tushirish: YX_ILDIZ=<public va data turgan papka> node src/server/index.js
for (const m of ["00-bosh","01-baza-sxema","02-yordamchi","03-imtihon-bali","04-holat","05-maktab-sinf-oquvchi","06-misollar-bazasi","07-tekshiruvchi","08-imtihon-pin-jamoa-tarix","09-ota-ona-sozlama","10-obuna","11-telegram-bot","12-sozlama-zaxira","13-sertifikat-xabar","14-tuman-namuna-kabinet","15-bildirishnoma","16-oquv-yoli","17-javoblar-daftari","18-mashq-test","19-konikma-pasport-reja","20-xato-katalogi","21-konspekt","22-tarjima","23-pasport-api-bolak","24-kabinet-api","25-kirish-sessiya","26-pwa-ceo-korsatkich","27-http-server","28-migratsiyalar"]) require('./' + m);
