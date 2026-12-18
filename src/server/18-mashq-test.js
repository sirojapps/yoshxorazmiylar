'use strict';
// MODUL: 18-mashq-test. Boshqa modullardan olinadiganlari quyida, beradiganlari fayl oxirida (module.exports).
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { DATA, KABINET, db } = require('./00-bosh');
const { SANOQ, all, now, runHk } = require('./01-baza-sxema');
const { HttpErr, bad, str } = require('./02-yordamchi');
const { A } = require('./05-maktab-sinf-oquvchi');
const { yolKids } = require('./16-oquv-yoli');
const { getSet, setSet } = require('./09-ota-ona-sozlama');
const { darsRuxsat } = require('./10-obuna');
// Keyinroq yuklanadigan modullardagi funksiyalar: chaqirilgan paytda olinadi (yuklanish tartibi o'zgarmaydi)
const kxPasport = (...a) => require('./19-konikma-pasport-reja').kxPasport(...a);
const kxTur = (...a) => require('./19-konikma-pasport-reja').kxTur(...a);
const kxOl = () => require('./19-konikma-pasport-reja').KX; // ko'nikmalar xaritasi keyingi modulda: kerak paytda olinadi
// ---------------- MASHQ VA TEST SERVERDAN (30.11.2026, Siroj: "mavjud darslarni misollar bazasi bilan birlashtir, javobni server tekshirsin").
// Dars fayllari O'ZGARMAYDI: tushuntirish, ovoz, rasm, animatsiya, pog'onalar, maqtov ovozlari va yakun oynalari o'z joyida qoladi.
// Har dars sahifasiga /darslar/mq.js ulanadi: mashqning 3–5-pog'onasi va testning hamma savoli misollar bazasidagi qoliplardan
// (public/a/k/tk/<dars>-qoliplar.html — CEO "Misollar bazasi"dagi aynan o'sha qoliplar; dars kodi = mavzu kodi) shu yerda, serverda tuziladi.
// Bolaga savol, rasm va javoblar boradi; qaysi javob to'g'riligi, xato izohlari va yechim shifrlangan belgida (tok) turadi — uni faqat server
// o'qiy oladi. Javobni server tekshiradi va javoblar daftariga (javoblar) o'zi yozadi: qaysi qolip, qaysi xato varianti tanlangani bilan
// (bilim diagnostikasi uchun). Test bahosini ham server hisoblaydi. Savol uchun bazaga hech narsa yozilmaydi — 100 000 bola mashq qilsa ham
// baza faqat javoblar bilan o'sadi. Qolip kodi vm ichida, DOM'siz ishlaydi (faqat matn yasaydi); har chaqiriq vaqt bilan cheklangan.
const MQ_DIR = path.join(KABINET, 'tk'), MQ_KESH = new Map(), MQ_MAX = +process.env.YX_MQ_KESH || 24, MQ_KUN = +process.env.YX_MQ_KUN || 3000, MQ_UMR = 24 * 3600e3;
const MQ_DARAJA = { 1: [2], 2: [2], 3: [2, 3], 4: [3, 4], 5: [4, 5] }; // mashq pog'onasi (1–5) -> bazadagi qolip darajasi (2 o'rtacha … 5 juda qiyin)
const MQ_TEST = [2, 2, 2, 3, 3, 3, 4, 4, 5, 5], MQ_TEST_P = [1, 2, 2, 3, 3, 4, 4, 5, 5, 5]; // test: 10 savolning bazadagi darajasi va darsdagi pog'onasi
const MQ_YOPIQ = new Set([]); // bazadan savol berilmaydigan darslar (masalan, biror darsda muammo chiqsa — shu yerga kodini yozing)
// Ishga tushganda tekshiruv: papka bo'sh yoki yo'q bo'lsa, darslar bazaga ulanmaydi (mashq va test eski holida qoladi) — jurnalda ochiq aytiladi.
try { if (!fs.readdirSync(MQ_DIR).some(f => f.endsWith('-qoliplar.html'))) throw 0; } catch { console.error('DIQQAT: misollar bazasi topilmadi (' + MQ_DIR + '). Darslarda mashq va test bazaga ulanmaydi.'); }
const mqBor = kod => !MQ_YOPIQ.has(kod) && fs.existsSync(path.join(MQ_DIR, kod + '-qoliplar.html'));
try { db.exec('ALTER TABLE javoblar ADD COLUMN qolip TEXT'); } catch { } // qaysi qolipdan (nomi) — faqat serverdan berilgan savollarda
try { db.exec('ALTER TABLE javoblar ADD COLUMN xato INTEGER'); } catch { }
try { db.exec('ALTER TABLE javoblar ADD COLUMN konikma TEXT'); } catch { } // (30.11) ko'nikma kodi (K-MAT-…) — faqat yangi javoblarga; eski javoblarga o'qishda xaritadan olinadi
try { db.exec('ALTER TABLE javoblar ADD COLUMN majburiy INTEGER'); } catch { } // (30.11) 1 — majburiy baholashga kiradi, 0 — mashq; eski javoblarda bo'sh // qolipdagi qaysi noto'g'ri variant tanlandi (har biri o'z xato turiga ega)
// (01.12.2026, mustaqil audit) QOLIPNING O'ZGARMAS ID SI, VERSIYASI VA BARQAROR XATO KALITI.
// Ilgari javobda qolip NOMI va xato javobning TARTIB RAQAMI saqlanardi. Ikkalasi ham ishonchsiz: nom o'zgarishi mumkin, tartib raqami esa
// tasodifiy sonlarga qarab boshqa ma'noli xato javobga to'g'ri kelib qoladi (masalan, 2A1 7-qolip: birlik raqami = o'nlik + 1 bo'lganda
// ikkinchi xato javob «bitta ortiq» emas, «bitta kam» bo'lib chiqadi). Endi yangi javobga uch narsa yoziladi:
//   qolip_id   — Q-<dars>-NN, reyestrdagi o'rni bo'yicha; qolip nomi yoki fayldagi o'rni o'zgarsa ham o'zgarmaydi;
//   qolip_ver  — qolip matni (nomi, darajasi, gen va make) o'zgargan sari 1, 2, 3…; reyestrda har versiyaning izi (xesh) turadi;
//   xato_kalit — xato javob QAYSI NOMZODDAN chiqqani: c0, c1… — qolipdagi nomzodlar ro'yxatidagi o'rni (dz, OP kabi yordamchilar orqali);
//                p1, p2… — nomzodlar ro'yxati yo'q qolipda javobning o'rni; z — to'ldiruvchi son (ma'nosi yo'q); «c0=c1» — son ikki
//                nomzodga teng kelib qolgan (ma'nosi noaniq, tashxisga kirmaydi).
// Eski javoblarda bu ustunlar bo'sh qoladi va taxmin qilib to'ldirilmaydi. Reyestrni asbob/qolip-reyestr.js yangilaydi; CI moslikni tekshiradi.
try { db.exec('ALTER TABLE javoblar ADD COLUMN qolip_id TEXT'); } catch { }
try { db.exec('ALTER TABLE javoblar ADD COLUMN qolip_ver INTEGER'); } catch { }
try { db.exec('ALTER TABLE javoblar ADD COLUMN xato_kalit TEXT'); } catch { }
// <QR>
const QR = {
"2A1":["49c1391c7fce","ea18141a6649","ddc84e630aa4","94a02ef294a5","63e8ec4124b4","c494cbed3ed3","f42815e1d3c2","ccba6cbe76ef","9fe5d9d0c2ea","24056d4aae3d","a2c15936ddd6","d4e69f47c76c","ce3a91cf205d","615753b799f6","aba655161f6b","53b05ee467f5","07e800567525","cf6f2346914a","8d2e7f880e83","32138ce7ba8d","451b4b1992b1","d6441d3e1483","6b992ff19827","510a7fed3d85","e1e1cc6854f0","95fe54189b26","905ce1409133","7a22915bd6c8,7dcdb5acc7e1","5a50d9b78556","19fac011d7a6","298110f6e9b4","c56b72dc486e","32f2837564b8","75a77de14514","cfd5528636ee","742ef5c00103","954bb09f77de","4c4eb59b7bd5","4ead7a29321b","f9bb04ff2ae0"],
"2A2":["7de8a0d86906","6a04f8549d8f","86a405e4503f","feec2c261331","46651c7984fe","bf771e4157f9","9cf8a2598e02","1f0264a555d7","84390e490868","ad8706c64d44","68cf1a31de3d","a8df67f1db00","697113f8bf55","bb3937053af7","bcd4cf568acd","a11619953d7e","41861416bcf5","4d7c761abf5c","6a97bf86cf43","0484dd447658","a9b22d83e3f1","08c476e1c1da","e2842f4edb53","b9b10ee0c305","798ee6a08863","420a02cd5934","1eb91003792b","ec1c2061c0b6","441890ba67ab","952b40d9067b","dc887829dc3b","2f011eb0c040","b2f423c6cc23","b4d14828098d","b8161ed8a673","33673d60e4e2","2657c4f9a2a4","285b78f074c0","be51ef2d2a87","ecc3d270f9e2"],
"2A3":["c5a275b0f393","616c6e765766","860f7934e87d","1c9b6cd3a047","ac92686522aa","0471c8bc8312","5eadf4c8de52","7ad9f7e8982d","750a4c2a45f5","ac1de45f2975","0af7fa337e45","6d4a2176ccce","614197ab4d3c","d7af3b664506","6725975c2b85","1896b6d6f6ac","08f8cc45f573","8a3320492d6b","319c3541e934","54d430f6a781","85b9bf8f9080","397ea99045f7","336f3cbb2da0","c289a8f28414","df007f95ff1e","ef98d676fa57","0e7a42bf35e7","6ffe22f6e7ae","02eac747cebb","164ff0036383","459959814ad1","afde2276ec1d","2e54f1379f27","eec7f7dceaea","e3d3b8449a96","940ce8a3a9cb","43a78f8c6d81","6d24dd3ccca6","b19ca3d71ac1","429d915f7619"],
"2A4":["8298f2060d31","570a1e05ff82","e6b668266eea","d2c38b924a76","136188e5dddb","e9b45821c467","4354e5f5e8a2","3db9ae5f1a5c","c6cb67c08f82","ea0b099b4e35","af6d2dc21238","0dcd0e94ffac","b5772215d4f8","fe666ce40485","a41cfaa4c211","7852c882ce7c","802923decc8f","fb39615c6e45","fb5d3f1fea24","aaae04b814dd","1f0faeff40b6","e5ce5ce3875e","a5bb099fcb05","2a1c0a743b24","9ce1f9e54c4c","aaffb86b7688","be2fb92e5434","1f2d0a2b98e9","c71ffd9e29cc","f275fbd1e809","8be17a4becbf","feea27ebc9eb","8c365f3fe3b2","ef4802618054","a8aec8261989","123ec0b01503","2b734444a965","b8e24c7d8939","18523e735a41","d2de725e0f4c"],
"2A5":["6e1504d61169","0d11bd3535c9","564e76c2191f","fd1ac75bdcb0","0a8e5165fb60","27f7672a598c","1bc4aca659f2","36774c030bac","18c9423e92f5","d9a6fcca4816","b680903e1718","41e917f9f722","ef171bbcae31","6bec9e304371","c4eee616dece","1126daf0c143","2f165d752450","120b3a32aa28","2b516a69fd14","c5fbf2a3ee96","0995032219d4","6a5acd15e032","3ce06323cc77","b15efba124b0","320fa56de119","265329536b23","4ed32997a4b4","696449b760be","c7ae5d6e0e69","46ef48a12cfa","be7e7649b5df","d7d031f66da6","e9ce7b254a49","9c01ee8db9d9","7afd94a1f6ad","2dfea4b3e5e9","6dd42f0964fb","14bed247b180","f649851e5aa6","bf0cd5565b82"],
"2A7":["ada28766e42d","b32a889c9d79","034d8c91994a","4d039e510638","7dc510bfdef4","9bce788b24ab","dbec0825a172","c72e60439112","2ebc812af243","fca3606a0ac2","f906d7d7f4ec","4b6ba32fb23c","9deda44f5f9e","a17aa5506e37","7ca383c2af8d","c9097782fc56","02e3efa901e1","92eccc22b212","ef23bf86aa05","bfe7bf5285cd","ffe69a7c11e9","3663a89fa3dc","be34756347e1","45116a1403fe","64ba0899e3d7","88b0352617bb","d205e18a6d96","248190676096","7b2a21dc2e5f","dd0558aa23d7","e795e20f6817","1a4c087797dd","bded51bc4e15","26d3b299d307","5a04511d9399","dab22bedb848","89723be471c5","e28605c5d9bb","71ca79be7f7e","9eee46228cb8"],
"2B1":["3eea10b96cbd","09b11b8ff123","e17fad7692ef","6e84394b818e","dceb410f6ecf","86176c640107","55cb048252f7","530b7c1d0caa","db9f609818c0","5ede8a8ef0ba","794463b25b7c","b0f46425a56d","db63e0b9a2c3","4b75527679d7","445452329e5c","087b4a35b049","247b1c8026f9","4635c2e38666","d417d0d8a660","8213e87154b3","90e808e969d0","c905abd95bef","cb074471a7c2","47c49087879e","4aba3cd09f16","15bf9c0d213f","1e8998cd1b90","cf591df51ac8","756e6e9f21d9","aa5e57c1a34b","c19f495f5e16","bd89a2443827","9efec098a3cb","4bf69f31e6ff","10b0720ca970","493cf4b2d22d","c9c1f05a4294","2b4b20cef9e6","0d6f4f7e2063","0493b7f82f0c"],
"2B10":["d547c75710da","d5782663df45","8bec86ac44d9","3428b95f68ad","e36640ccf4df","f9eb5f5e6034","3f7f32479f07","332753faf352","a60369a7a4de","59e8e6bec671","59f40416f760","63956748ad1e","feef773d849b","722e5f0747e6","f06ffe7f5ba2","5afd2f4b2e8c","29ba3e6038bc","9391860f5acb","9e99f270ec10","10e83011ba25","d27c687277b2","360780f48b9d","5329604052da","7d232b7311de","be9534b06dc4","2a5012f2732c","10ef0ce7d8ec","42246e91c821","3f51db4f0d7f","1c93c3ee2801","2f71e2c8a6fd","55a118f77fb1","774a249dbfcb","3819e68ea1e5","2082ebeb04ea","04ba72915bd7","3cb2d7608aa9","1ccaa36a56d6","761e02e2b28c","dc21bfa343f6"],
"2B11":["8ba923ff9372","9b15b67b16c2","8f03881d4636","c69e4d35e9e5","531a3d371251","0093c0ce7f1d","d0cc752db5a9","4bf957c2d2ea","58629e6400ce","24385b9fe92a","8e9d495ca3b7","93fbc79a9043","9d7395482417","dff33d3f30a4","6901bfdd1a78","6134d937b659","b2ae4c09a229","1a4c95a0afcc","670e6f4f76ba","56c23d56f5ac","75287302da3d","2426cefa8c55","23b2e5aa3490","675d15f74994","99b114ebd6ab","2e24ab57c208","71483d36da2a","f7f8da694b85","d6ac7cc5345f","cb8f3545426c","20520891bd61","ecc59426d919","566f0ea1b596","c4db5cf60f79","e7632f33fde9","9fabc2c346a2","1dd18159e22d","3db51a1791e1","3dbcd728b8dd","cf23fe5aeb12"],
"2B2":["c17392e8fd9a","7d513ce41bde","33f044b48759","df2adca9bd32","18945efdd061","eec96e17736a","f77d40ca6de3","7d3885931586","0e6fa47dd350","f86957427e67","52211d0b538d","aa1a25d93d15","e81a963062d7","ce7e8e71ece9","200e60f2fee7","588f2922f968","e683d1aa50dd","e4b58b71646a","8ee3dc91c586","f45c387ea4e0","9c04192f280d","f36bc4fc55de","a270d67242fd","56af703ad604","bfcb212ed889","c302650bea87","07da322ba501","486617a16415","0fa07643fb5d","a5f15a280c32","a77b4f51017f","dbce2ad2e16f","b0f684035c6c","1d31f011b7c7","66578054db14","2e35cc62cbe5","6aaa367218bf","bd95bc8691d3","f80bc5c0fb6b","39656c739dad"],
"2B3":["3136ef929370","16104075c5b5","f3ad602a431b","c5aeaa85cec4","5325b90868f0","1380fd635ccf","7c57f5c76e35","d9d5bc84210d","b53777fa83eb","b4771c4eb1a0","7bdeab977b07","1f468894c670","fdad7da23c9a","71ba72f47d83","146810a8afa6","22a0b38b3067","31f6f905a5c5","b652df06a4b0","999b769d4b0b","a2358422f930","e774736c333f","1f1f1b2592b7","e674e3b90e67","aac1e2a26237","077d8d313c3f","086fff2c3b61","1a8c9116a532","f0ec0b8df69d","06aeb7dc593c","e4c82bbf10e2","d453bc042089","f749be0cbc3b","e24480ed9041","0ad773e948a6","7ebaddac3eb7","018ad4df3ab5","8edbd1ae4952","252dd4f1a2ea","060e835161be","2f5d7859e632"],
"2B4":["f56a1a282af2","1bd7135647a5","a7c983878244","d3cd50038f35","bcdf3a7b778e","cb4c893b6b77","f02190e9eef8","6df24d6d2bb3","df41d3046227","a7f6d4ad542e","969f536d9d34","b09caa971a44","6cbeaf8df262","6d43ffb64a1f","acb9d058f191","93745034a8dc","dacac3c92922","fd17b95ccb2e","beabc9aaee58","814139d5b2f1","b66d09f28e90","b225bac876d6","21962d6b51f4","83976fa2aee9","8734f3536fdc","4cad8dbba465","22ccd9bb7c53","533098d79599","d8ac41c538ba","477039c61fce","f1f6f2838d4f","01337dc04cf8","2528f5ced38b","f579353e44f9","07ab926230f3","c0d3a71d4880","3a99b3f4b7c5","55baaa50b351","d6e6f5b22cb3","2caefa7fe74d"],
"2B5":["7107ef974b35","bfb78f7bd08d","13f2f3091b76","13eb43c2d5a8","2b9d357389e3","9f5d5ddceea3","8f1990bdd650","bd42e97f6cf2","35c99029e7a6","a27e57ff0827","2e83b73a3f3f","7d8e2d748661","ba2f57e97d77","17cc09d502b5","7a76be4fb194","467562a00946","4c7311b0618f","d88649d73340","65a765b125d0","44785d4fdddb","c7389e452840","b3115247cea7","60e1cc4bb3be","9bd6cb17002c","790a300a52c2","9998c0a61097","72ec14d220c5","ff9ee8604e71","d5f0b0297b60","1ab8a760c4de","8dff6ae99b04","634d945b3f58","50b8aa6a26fc","65e37369c631","615a77fb955c","22661fd2a09c","88d51ea1e4bb","d67de878f8a9","ed1562f9633b","d96ceb2ad089"],
"2B6":["4aa25017fc31","f60a8ed5a4fa","4de66c846d9f","e422ff119c7d","fd36831aca31","34f7c55428f0","bb22bcf24398","1f1300ca8af2","f187553e77d9","a7586f9369cd","e36d8cedb121","69864b759a1c","4e656e15856d","519a379d1759","b1288e0836ed","8cf955d1dc98","3e9647fff286","0ffa82856140","55f13113037d","c3e776efba9f","cabcb0b42283","3feb6d367b1f","87daf5597433","6947e7b6708f","50f2b9771f0d","77a6e0d644fc","a42fb5c0cb75","99b930302bbd","4c78b485eb21","632f23061ce3","146200961eff","f4095339d3af","d64ae6d33948","6e4cee0fefbd","4b72d2d03658","5f4a2c190062","0394a5c7eff6","93a7573a3e9f","91b765d3f676","966a3996ae24"],
"2B7":["d87cb6684940","f7dad81620ed","36483cd5e129","c722d72ecf95","516ceea0ec1f","f76aa26b3e20","d1e093344c5f","39d2463c7a5b","6de734bbc682","ceaaef88197b","9498117b5834","aaa80377230f","90bf5da23f24","22ec00cb4a64","d8f2a82996ac","ee4fa7788c30","dd86ce1535ef","3d8369783307","00a5284bf4ad","2a7804640e02","0f80043337e4","a2da643e80e8","b285b43b6e1d","5d9c8b91ff36","c76b41c9366e","1133784f24df","360f7adba45a","1dfbaf5a21c6","ea1655a89588","c90852d4c79f","bafcb58f6af4","71ae9d209238","24debb5c90b7","750628957628","12b6956ffee5","9a433ca849f5","ee01a5095739","74aa47c853b7","0cfc9458107d","a904fe500b3e"],
"2B8":["9911e26d3659","11419c44b127","06cad7e2130a","1f3635c49e24","c6acd1c3434b","8d8f73cfe441","b542352d1887","7e9521e6cd2c","2d713615fc91","74758e090e15","cf4d5c340e22","d29c39cea05b","d414d1340d99","661f356046e5","7071454d9dd7","669928091203","eb6416511e1f","dea36fdb4fdc","176f99ef9ee6","9654621cb03f","285ca6ef2b24","e06c3be2f372","5c9f5021b104","55e91df53ea6","d9dc0ba8e048","2c12e989c927","b316e2e48025","f6133e78a324","082535f10a56","3b21b6a3de3c","e168471275d0","779f41bc4e9d","6af36e538210","0f660a93e58e","804588c4720e","f079fa346352","c54fad317eb1","404a7958d424","b1c82d7f75bf","6cb547ba4dfd"],
"2B9":["5fc4d7835ecb","34da98f4738a","f9bd8d2f79cf","8fea978cae8f","fa68fa38b105","7d71ee56ae13","072bd4ef9511","3f1eded3e9dd","76c916f79af5","76b301e9a017","0fcf3f7223ac","84fb022142e8","04d6ad64dbe6","306115554d3a","5586a9b71013","21b9dc10851a","2f087af45557","4d8a26f1e41d","2770f5c144a4","ccc28df43cc5","a854c83a7c0c","0157e8318657","62c637f69efa","7c9278f37dc3","fc4e46f6f035","82cfe13c0eb9","443262466cdd","7b78e6d84b4f","480076a150b0","bc1fc36936c6","501402800924","ec35dffcd248","dc563c748fed","7f536f3f8a4b","cee92725a19f","4c04844aeeca","7f06046045d8","0bcfb7af89c7","81736a0376bd","8a6dec9ab122"],
"2D1":["9796ad8c3281","8e40d980cd63","6c45a183c781","0d0ac57fce40","574496fd1c8f","01aa7acc1b8a","bb98150d9972","d70af0b7ff8a","5057dbf4dc12","f17b9461985b","5a0d9d36d10f","2c74e1317941","acc69149effc","cfa24fdc48dc","6885149c4169","2027d29b9ed8","e912e43a242c","e63278cec09d","5a520d0d9b6a","77af19b89915","081498d00627","405f2b959c3c","e89cfcc0a07e","375d8c4f685b","ee913f5fd910","346419bfcb69","ee737bd2a869","4f55df4140a9","8c4824e47780","cb379c941a60","9a74234fa636","bd5583aab0fc","fd65cee41751","9dd42cbe67af","2e239cac2f6d","8a1a8fc9714c","7f1c6b8e8fd4","6516efc9bf98","d427dc53cfc5","f9a5297bb324"],
"2D2":["f714b2893b43","9ffba06a2635","84cac4404ce0","e7df84fe56e0","bd3032183b1f","1fcf4f411203","6aa94c86a6bb","9e4da77d339f","9a707613b293","a62c9eec9833","29fb514f5325","af88efee656f","bee2379ad5a6","1d821fa9cba1","37a8b1b65d2c","e064acc8fe94","0c4468bb1ce0","96ab1fc25d25","a508dce80056","446f7952b98d","135c259638c9","dcf04aaa326d","72a1fb6844e7","bb27a34c4fa9","3239f5531b23","497131637d77","fa1ae574b121","e68029ca6f40","e34c440964c4","b863b857be08","71296dff3fa9","967714c675a1","206df4c4badb","ec88c1d428f5","bd807dc9a34d","066f0aba51b1","699532d228c4","bc28c8cc0d50","5ee99ad03ce6","be3983ed1ac0"],
"3m1":["481e4d60605b","4fe48e38cd19","b0d2eba2913a","5c84d421e852","29c06594c2de","33994013e80e","8f3c8e908980","e61a30375e56","3489207a7a13","1397ee01542d","f6b784b8d1f0","1f460936b412","a95019254a90","3f1a8df375b6","8f1e96bafeb5","b1c0ef71ba8e","aae0ce429b2c","be750246261c","04ba77cdcc67","5a3f5817649f","b981f803f159","40981996192b","46e6679e3234","d21b81cc03c0","41ae091892eb","4b76d63cbc00","d3abcaeb3138","e3e33954ba1b","0db6f441555e","84bdef2142a3","cd9d4ec3bc79","c9805a43942f","036a8b287990","ab2cd27f2e16","315e34439da0","08a7bcf88de2","82548b428284","2180ac0954d7","4bca6b96b4f4","c03044dc50e5"],
"3m10":["de96c53a307a","223865af5d70","c29ecb68f8f9","caafa11f04a3","c43cc904fa9b","16c16d170996","82cd41d568e9","b478c9d3abd4","c528d62cb228","9d9c70623763","14b3f1e15e2e","eea032a66156","0f941251b2bd","f038101b5eda","0e5bfd0aad37","c617ecf27be5","972fd7ea8b99","1da44c5bee98","39437f95efbe","3ecef1b984aa","fdf6994521ca","3f479e895579","767ef2017563","f107740d34f1","8338852e3303","c5426dbaac99","3d17821420c0","6e455a73c7e2","1da530b4a1ae","1835b73bc2c5","126330965170","3c5a61bfc11d","93980bc1053f","081a047f9349","ee3229b381f0","dc1f6ccc0537","a1b6d0836521","daedfd708b26","a6e7cac16dd4","3bce0beec721"],
"3m10b":["ccee1e277c4c","0c990505e422","f2721e3e9a29","ef3726a98402","45b1bcb9ccb3","bd8e691f9cd0","536f083f9de6","cd73770220cf","79927945c6c1","6da6145e7375","0f837d462068","d2ae7adc0fe5","12772e1467f6","e7910b97f2a8","6b594e83d001","51861239bfba","3f7885d650f8","e50fbc160892","4080b09e9767","c60b1993cc8f","6f30fe457cb5","3cdef348ab6a","f6cbb63ca6dd","8c02b564d780","de6d6e32b14a","c4b034abb87f","94ac8795d931","15def9107779","38ddddbb84b6","a57df0b8e810","e642df19bdf2","a48e2cc0a314","d7dbe8b917c2","13ee33a54b69","c4d40f69066c","daaf69b0e1c6","fa02a29deb6d","24a4f9132de5","bd251504ffee","e292b49e8470"],
"3m11":["51bd5ed793f3","0b7fc706f1ac","8be38c867718","63148594caf8","be1b53b41138","cd2a9d22b2db","904254d478cb","036a8ca137a4","aae90c1126e0","277893f1fd36","205ea0c6badb","99de867722ab","39d2c53df86e","3f8f026c1b99","7a29591a77db","ae28ea1d5b4e","9e56468f5f04","8ed887a30238","9195b8874b80","f4d251624e62","6696796fe537","861a5b6c8ce9","5dba17c8c7f8","4ed3f6063c0e","177dbd164946","c4f10466f178","d2db79855150","4d6e0f92ec35","fd157d10a916","624b6352fbf7","8ead6efe4ee9","d003194f5ca6","0813f2d21090","e922f8989fd1","3252f4232f3e","b7bec7a79c46","feee709134a9","a0128c427050","872a15a4d082","cbdb603a75bc"],
"3m12":["1a2854f9335c","68a5ee53268c","7dcfb0814262","88c0162ea0a6","a22fc1337784","2d8a8daa0d47","b24f35b0ecb3","360a95b07348","71f82d5e03fa","bacedee2b6e6","3d1f300ef23a","701b6145d638","96aba372e8ae","1d7b4d71017d","325f432d6f15","e64db01e2f15","a8f03b14f90e","2f47f135c00e","d6e8d7f2f6a2","ed09f021e021","ec653fd8d9ec","e93a2a65ef8a","744073d8f44d","12add0aa28b7","dc192aa93987","4660fed13319","8108d964fbef","01dea462022b","162a3f0e40b3","1a849f08963c","3314de2db193","a929a3251a7f","ec5b399f0fc4","308043c1475f","4afc371196bb","ef9f1e84e337","03a8618b42dd","21d7e56f9e14","8496aa84b312","86212151dc7b"],
"3m13":["f76e553dd643","705225ebe332","866721325975","24a1e9c3c5c4","6897011d23be","616d41d9916a","0362c797da89","e474819659c1","f695d263a521","18182e36a9d2","8025eb90c13e","9efd5303eb9d","1246b606be81","962d278d9623","56284b6d73f5","acff1acf94bc","9882f544f469","7f91da5bb0c3","26602b33ef1a","fbf658efb4c3","bfe7bd8b1345","a37b20e2521e","0ca7d7222904","bd6b5432c9f7","9b53a8fbca79","aea4b44d842a","add1afe68aed","1fc825e1d1b4","8905aea09fca","d23b41818310","6b59bb297680","2b7836f1ef6d","9fb5af2168f2","39f0e9d06b46","028dda146c3c","99cb7bb3c1c0","1383792761a8","d7383f8aae0f","1b4684af6396","5b4bf50aab2f"],
"3m14":["66f7214515fb","f23e95f2a2a6","fa067484648d","9bb7851a82f6","4fedd1e884d2","10a9e1440635","2a89fc4ae547","cbfa01481fcc","140b33d8a3af","d0f26ae01b13","cc1154a8c66d","2ccb3fca51ed","3b4c76d02128","5dd8ca00d579","55528bdf59c0","0701a0ab100c","cf03ff423d08","e9deceec7920","8ef7bc15e01a","b4261231f670","c8d271478a13","bddc14bf9a80","2d0376585ac8","7f38769219ca","2795f626e15c","85c43a844003","4b7d257a691a","2aa2cff9de8c","bb8263123cf8","18e47169de51","be2c0f294605","12dffbad8282","e9573cc92de1","a7f81308ecaf","efc23714a74d","4936eebc6ba1","879ca06032a4","e5870761934e","2099d56f0a5b","7bf219ae7c66"],
"3m2":["4b0630d56d3f","5d02f287bf29","cd61dfab120b","55eb401e3b65","435e7e891d09","9773d4f6e995","e96908cdbee0","373d52ff4325","520afd0106df","b578b8676947","16cf568d5eb2","71d255981349","043550c7c9e4","a5edca1b3cbf","fab7b1d3e9c4","3c62431c67e6","4647fa226617","0a21d133c6ed","32a99672e482","46bdf96866ce","914a5c110b33","aa843511f0eb","db8a59ab0a00","e90423bb6261","ab3759661fd5","33e302accbe3","97953e076035","035a7faa98b8","52263720d997","378fce7ee41a","93f8e716f2a5","75228d455948","29d3395eff96","375775688e80","be356271d088","0d32655ae209","6f7a6cc82140","8dffa2b18f10","07e7c4379c67","d1a0dd86e3f0"],
"3m3":["61b995a52081","4be6c3e5750d","3d97172d7f4b","16d530386ef4","0436ead51ae1","1ddd90387bb4","747554a4d064","aee51a1911bd","03c8832f59a8","5e49545b50ba","34ab32c86416","a95e88076cbd","7d9c828c8198","a2619591cc7d","8dd4940ff607","d45b13f4354f","c91140b9a5dc","57605e61a9e6","2cbe6fe92793","6b1a776978df","69b9e3675ea5","f37257ff17f5","49e490a47a43","840f5010d2d4","749cb3635b47","a89808fe8b44","8204ef10e87b","6b4b91a71f39","e707abf9710b","ba2ed10a49e7","ba49343487a0","5d511fb5eb59","254ad669f6bd","fec4ffb21769","51247cc01171","4152d9cccfcc","b76138356860","776e8328eb01","543d6e187f7c","f5ab0a859a10"],
"3m4":["92f213584124","4688c4bf6741","03eb76c85c8f","377e7c81d1bc","d5e7955b098c","b2d01f0d5d14","2d1f9a517869","d540834019fd","ca65bd764de9","0b694c6da7fe","a33630b0e65f","09106c610f8e","1d42fc48ff94","cfc545184860","ae11d9c077fe","212eaf34d164","eb9d37e59e42","4eaa681c2eb8","50eca8eb9a7c","8b921b012e85","e748346da405","a72f117bffb3","855c4f6f0247","3fd642dae062","731be98dec43","9bf8f35a9c68","dde2daf3b318","27fab4e4426d","5e45f5adae1a","294fc825664f","2606cc8de263","969d2547d0e0","bcd9b6105342","e5e06cc43ce0","afed8eead563","136d474b914b","c28e86e3cadb","7f85a796c461","23c842f2df14","db6f487f2f98"],
"3m5":["7a0e985cc78c","e65e900142d5","58e8e1eabc93","1903574deaaa","5879274b1e03","47e34950d279","c42ca44782fb","1feb37602b76","bed30bcae6be","d8bc68eac9ed","f5f065b9eb63","4c574c6d2adb","2b2cf43e94ce","b56b67500a7a","0b12af105af9","1a9b3ad8506d","030f834083c8","ee4ab7bebb46","e7870feb176c","97fec42b318a","b3181af8564e","2e76be535c38","a7a76d3210f7","144716a48c00","b518306a0ee8","6f0146f6966e","76cf7637789e","9bc43b32c865","4486d2b827a5","199f7ae30de9","11b8e8f63dca","ea41d35c2a09","61b3e87e851d","68cfc2af9c08","f5d4180d8c2f","9f911950f741","40360ecf044e","eae3262612ad","bab2341e8415","116c1eca50e5"],
"3m5b":["abedb1b4a533","3b7b8167a319","298d2b048bde","cafb0775d082","b42aaae8ad36","a531ee80e08c","616f0fc423c6","02f92ce6f3a9","ea7f5acc872c","50803d4a9624","aa3eafac5645","3958cf2c7655","bf46d9449e35","6c044c065304","731d2e96649c","ac1b0f4c1499","26d0629b9d38","fbcb46d95469","930d5d43dcbd","b752b886a59e","3023cb417a48","aa823de9fffa","687abc30cff9","991e7d21351e","1a892b130f88","18079e669ee4","f2446cb4d170","fc4b34476121","751fa967700a","3234d38eb0b2","8b6028693d67","b82675c036ec","ba8b16720bd6","b37a75345608","5fef43a6655a","d784be00684f","9bef2008d9c6","3ffdc7389e57","ebbdb4028895","87b09731e2f1"],
"3m6":["c9fe9e00f5ba","591f06b444d9","58a0d7c306ea","414c91cc7b40","e74d55e28d28","c7b6b3729c00","0e08775acd67","59eac19b40a0","b1e4b64b7a9f","9ba6a7a03cf8","beed4aae1f25","f7578f1d9e1f","2f419206e6ea","4bd1d6350a46","4df3f4394e32","7fa0cc8979e7","f8eb787788a4","4ca4b0d37188","35217d4d4712","4d26df8652b7","8b7fc591ccef","74834ec8adcd","a4e8998d20f4","effaa2f9f780","5a0eccd16663","e6818dd28552","da4382dd9e34","a0024a61a820","d878a781e28f","40a68e6be2a8","1708a11b1439","d475fcd70b2e","45e73821a1e0","1846e3c7bd2a","d11f61e31ff1","954eb5378537","04fe68f1f3dc","6391da50245a","3371df3f7f99","f1016ecd13c9"],
"3m7":["8266c9f48110","dcd2bcb5da2c","1ffc4d040864","16f269591241","b1861030582f","394c395f9b9d","b80e312c7346","3fca527a900b","f19414d8b68d","cf437258c375","2eb9ec22eff0","7f7674d76dfd","23a95ecfaff9","5e5538e399ee","64bd98ae2f6b","bd9cbc6a3379","216bd8f3dae7","801804bdbcaa","5decdec758ac","5f8392a384b0","53ff2a7df984","8ab4006755ca","fd8a73c6f223","0a4c159a2b4f","d737b1ef24db","fd6fd79cd456","cca2031d99d3","ab82b7e7e6dd","d18346791c6a","c2a6bbdb9c1b","729e52648d36","4a7fa945ef1f","892debfb0a5b","baed784ce315","c38dc54e03e8","34dadb8351d7","66373f436b3f","e098aacca31d","2bcc50dfedfc","9b9accebfd47"],
"3m8":["6d74edb7a00b","7e38bc74a3f3","b2d7897bb60f","a81b4b4c9542","5c6e3918212d","c9821268bb61","2de08d4ef0ac","492157262954","562bf2d72555","afc0ccd52a2f","418334acef52","ffbea85392e7","f0b681fe2061","4faae9d43c29","4427fa8ede05","497f76a349bb","4f1a093bb1fd","6f632e848cfe","a3d35449e7dd","cbfd0c2a8558","feaa3282b878","d3990bb11683","bfc2503d61f1","dcaa344e401b","f2c39cfe6931","8da23b78df67","dad0483beadb","52059e3e51fe","1cc6a78e9c19","f57368e7a7bf","21f30757e6ed","527d1ef64fe8","7aced1227c6e","cfd032591190","ee7f3368d8f8","d48ab5c19933","a5f419c5465b","932fe09e6662","8a710c82c710","ecdd26ce5728"],
"3m8b":["b29aa0a8fb60","1d8e0a5e7c4d","bf393670b05e","f5b0bc252a0e","61949d26d5ef","0e9b28efa173","0adbf553706f","80e81b9ac75f","31911de9e1c3","b4a70a7c67e2","fbe310cabdc8","60549dd52792","f06c9115fc88","d68759220a63","68d981c6037a","9dacfb29ce53","9396e7a59d2b","5e36d345b6b8","823333ec2b32","737781cb157b","605af7e42e2e","0dcb19f1e061","43a3902127a8","ca6a35faff9b","2abfcb43a5e7","e564ab663ff6","5b17ef7e6dbe","b2805379785c","9f1aaa74294f","cb82458419b7","5ff204476d0d","c4d1c1c43c91","f6194c736766","3c1e4fcbba9d","b3ed3d19a205","4b37c5e5b750","281f7c67b91a","afdec8efe827","27e587848227","0b29d3d8bba6"],
"3m9":["0d8749e776a9","f29366ade81e","a946c9d143f3","c4a28861be2e","b77825f70012","dbb19873be0c","da2309afe4cd","b73f0e1a0187","c7d0603aa77c","af33d66a18e9","27cc1fa7ef2e","80ff7dbec9af","5f294eb2f900","9f26c5a4dbf2","e1cd59c8de8e","27e437c68dc7","7e5f36386c0d","cae10a2dd286","20be2561a953","14bbfbb3dd1c","9ca2c90e1606","b84d9027b53a","f8d769a7371b","524e6412e291","8fc4f99361d9","e1ec86c322d2","9b6326661f4f","cfc0dd924842","1090d6a10a36","e5e3754fef29","690d1d7c76f5","0e329cef6dbf","9224f4ed7bae","091d84bc27fe","c1838b786726","541c53bae6bf","b9e1691592a0","a8d1f595c269","49e1bce16dde","91e11e035ead"],
"3r1":["b23dd11e9d67","0f69a0c51a6d","cf87c19f5120","d890b64cfbfa","8eb0d47115d4","f181e47afffc","607f795cfd6d","a40a0b0ef497","7e8ce11214ba","5cc279af4735","71af97b8dd34","28189c1e5602","694d55a56ad5","ca396c334773","8153ac71ef9e","37bddb2103f0","c0056c6261fc","f78b48d8e95a","d237fe4a36b3","dd26abab5906","9f12061efd2d","115e286dd18c","f08c8d53067f","0f495f66bce6","9a4eb84edd1b","f00582018c7f","d479be3b83b6","63ce39c5f3ff","0c549a1bec7e","51b2256af638","7b51983dd51f","e0d339a809b8","f2fcefd76794","3fd423b8b938","25d5e67def54","40e6d428904f","88708c78ff77","c10e253f9ff8","0e43c9c8fe05","e8612e62c3b2"],
"3r2":["f78112428a84","b414ec70cd75","83531c704834","199b6cac03f6","ea2e748b0d36","f78c2117c28d","73dde16db8c0","2c895be2dcdb","50fdaa4165a4","c70fcad7bef1","2917bd4a7f16","edc92bc2ba41","2792b6a328ec","abc5821f7599","25ef17cf080f","bbeafecedbb0","968102afdc9a","d9d0047c3bad","8292be790fe0","634cb2b698bc","abe3451ff681","6fc61f34cac5","96de872130ae","547ed527c2de","7169ba542d09","cfb3b410c579","cbb8161578fc","343cbac23f5e","02a6bb9d096b","6d59f2d6d72a","9774d4acdcfa","84527a5e93cd","1d1039559e93","bc57a490d7ff","79e16544779a","e2efadc6369a","2dfe2651e447","3741e390818c","fb5a9cff6c25","67df519d4032"],
"3r3":["beeafadacfa7","e8e346a59c12","72efb47561cd","64f7d74b94f5","f2b8e15e48be","1ed15922ce20","66f27f58b0d4","8967e8549fa5","35d1ede19394","5a9eb345696c","48ea5f07907c","1b537b4c3607","b7cb3453034b","80fca179d9f1","dc8a757f370e","d293a2fafc35","9beca7e4b045","035573d42604","2c3fa7c96591","8887b9a9b78d","6e8dde7a9e35","92c6176e43f8","cae582ccf497","f26467218906","045ca4751c9e","3538437c156b","390d13fdff54","312240948230","7abcf17b4178","37587f4783b0","eedd687e2908","74ec2d220d1c","37ca07f85aa7","1059cfb547e3","30d738b345d5","76d7bf198099","fc16aacf588c","4df425563f5a","83eaea04484b","0d73e19af4cf"],
"3r4":["2e99697fad7a","851d8eb77f85","7e85cb3f98f5","dcb9f06e43dd","44934b80a17e","2aea1d1c1510","71f12ccbb8bb","0e7bcb8db190","a1662c3427ac","40c88128c300","2a40139403f3","9b2c8baf859a","c4552c5eabe9","49c823983ae1","9cdc0dab9087","da1ce0d260f8","00ac8a69d1cb","010654eb11dc","876c7da85c1b","a719d863eea5","78db7f39b871","5bea13655713","7b89640f5584","3b385e5331b2","b4fc845e4fa4","474266c85200","090281b42f1f","aa4a73846f53","942cdd273d98","624463c68b07","8f148a0c1c8f","81dbbb162f89","ec02adeae65c","2f0fe3e2cdcc","aa17bf00296b","bdd0e5c06519","6590669d53cb","151b8698f421","93d7769aaaab","9b4b6af71fec"],
"3r5":["4843b5c14ba3","4a8f8cf117c3","89c3275c9d7b","9fba585a0c8e","2cff61f31a53","9ad1b487ba47","80171a431096","3b8a430563fa","58e1af7a0926","ad751be75e29","c86e644bfb49","2cb9f488b571","428c59c83ff4","1002c2d01e0b","b1ce8c16910f","4304478b27c7","cb74d27381f0","1dc2c9691631","27195a32a045","85ff0a39060b","7a968f579527","68e7dee5ccea","b79fdba40147","340b2f17953b","a5e5e247c00b","74cb2e89d949","c83a1de97079","f1c6fc2593b2","c85cc82e0940","32bdc9c7f3ab","42fb1ca13060","331235fe24f3","69640b3c792b","a1914959fa08","0072001ce220","2c1912b8598d","4b8b009f7dfc","a2a81400947a","2886717ba0f1","ea37dabc9c5f"],
"3r6":["bb2291a09ee6","b59a287ba3e1","0e5822450b1e","94f33137c4e1","8075044c8963","58aaa6393157","3288cb89e9c3","c4efc05abbad","b86a28c15943","884acb2970b8","133f9619dced","48a99795164a","079f78ed609e","966e4cf14cc3","3db02a65ed7c","dbfa3ad0f6ff","d0d89b668c2a","d6002a99fec6","6c47e0ca60ee","af1a74386153","71e5db7497bf","52eba980d771","53e00cb872f8","63f200910435","2acbee6d6e77","9767175f95a1","4d1c40b01281","049ae9cdb272","c75a4a3a0e82","dfc2d0e67380","9e19d9e4d956","ce7a7574ba4e","7a7b241c1ae5","4fb873ca89e0","bb705de0e6ef","09269bfb70c9","1c87d2a977d8","e56804a80aad","3b3a3885dbe5","8493ce20c435"],
"3r7":["e856e2c6987e","97281d3901f9","adc11687ef68","773b1630caba","8e28f98a3b3b","18a08566a32b","7fa00e89a7b7","c8a1c97f10c0","219432273782","224f21b3412d","92be41937cf8","b5ce21e51002","630ecfdb30e9","7eec980c4754","4f79e20c1c11","7f8ffafa60ff","405e0fc82cfe","c2b6f92f1dea","ad49a02f998c","2aec58059472","7176173fece9","87acd78e33d4","de38f4a715c8","6e190e876a57","89e32db8bde6","09617b3a1c31","3431393d099e","96c1dd3d86f1","2619ce354470","2cf718c96ee4","e7bd25e04988","6efe5452a88a","44f99eb41d75","5972cc868521","e0224396107c","2330e7b1450a","fbf516b0a36d","da7ec9f67a8f","b30d55c1b0c4","c64ee73f61ed"],
"3r8":["e89677e99706","7042fde1fb2d","d0c2903f9ca4","db89ccafcb87","97ab01e9da44","57a0ca900ea0","900c25529cf9","42927d9a8350","b13863d022c2","4ae5afc3f0ae","07f305719db2","b9efbafc0af8","16796491ceac","e829c44bc5d8","80d6d822fe95","3147ec3e7e40","d7c6022611ed","588f4e398d10","5fba8d865a70","c8065c35ca0d","ae37aa7817f0","8d0d8794c791","2aa0d1e75111","1dd2aa18037a","50fd242ae06b","1d92b111dc40","b534fd8cc0e1","57212a636cb0","e057b690169f","e512ac139c5f","97c9eeaeb92f","034ed8d67180","c3ccbe49548b","ce2ff32153cd","732ecd6c4dbc","dde1da703d3e","a968134c5683","1dbe28cbe2af","27701b81cd11","b9ec091788bb"],
"3r9":["b1272908b7c4","26b93cf802e0","d24cdf4e03c8","4a1654956ac3","88c1b9d14934","1fc3d0943d89","511e73871000","28402ffecc74","d1cd4d0f8c23","0d48f0332b81","741d5c716a1a","f62edd652a80","436a157440ec","d93b345a1916","da822691e26b","ec4bac3830a6","e46a897ee2f0","fe428492dc3a","950b6aca0d4c","9f142f5d0faf","6f1c08348cca","3251d0e40a2e","5ce2061f4e5f","5c1dd60a17ff","ee62e87bc734","f559440046b7","c4cec922cd80","3b33831cd7ce","4116778ca125","1d0b95f595d4","a11d913761e7","9a00ed098d1a","bd2a0c63892d","f11f56a9bf40","e4f46ffab3eb","f99e2c38024f","259b795c1e78","159120af2382","7fe8946d245b","086e89167d23"],
"4m1":["a1097a151cff","18a33d139a0a","a4e3a6595ec1","9b70f8cdc591","738b478ae9fa","8bb3f6ad4e66","182ed1928947","9dd3a861b226","a13b240fe13f","817197f69f92","ab05259a469b","ec8261df2a65","a45ff4555caf","da1477da1d3f","e71fac86b9c2","fc15de2aea33","b51ce00f836a","360bc6bb4a1f","47ca235ee862","0d8da308a3ec","fba7d42988e9","1b43f90ff070","3321cc90e44e","c87382db1c5c","4b0cc46af0c6","babac7b8ce2f","0f31e8bafa8e","b3d1ad7ded9b","1d4e21ad6a0e","9f19be9a0609","d16b901a7812","25c185ba2e7b","407448f0caf6","3af14051ec63","b61122658b74","6206e41cb797","f0c160a926ae","7da10a133fa9","2adc3174c8a7","76d44114f590"],
"4m10":["2fecdf3822ee","17366740c9a4","37fb8f72b743","a077c1d95a78","5c9a4385a704","a4485fcccfd4","76d6a592b420","9b60fbfc0835","da07c610f4b1","e116ce63fa78","027f9b689c97","889af52be159","e9f1aa6e9d93","64a44ec80ed2","7e292e13e9c0","b2f8da2c1e6b","6c6b86105ed2","166d4a925834","46e14e1b55ff","ec772a958d5a","e996d1c37fa2","12594ca63c09","72ee46bd1386","3c51b2b3c691","427fdf7f0393","1e6ef61a90f7","7206520c8901","a8932a499898","c598c23f2538","af522cde6a22","9939e368742a","6e03f15a07cf","dc9c372fd8ec","6328f35a8d27","e499e6fb1094","2e1d77719dd7","06143dab6f2f","4fd7294b40a2","d7ac0ab94e13","7316333432fe"],
"4m11":["4b0630d56d3f","55eb401e3b65","435e7e891d09","52e9730dd761","d9ed718efbf4","075a3effc04d","9657f0a46c09","b578b8676947","16cf568d5eb2","043550c7c9e4","a2bb53180eb9","3c62431c67e6","4647fa226617","0a21d133c6ed","46bdf96866ce","d1addf1f3350","9addd2fb9420","3950353c4dd0","110693bc84d1","96a84d10bf53","2e9a68e63355","db8a59ab0a00","e90423bb6261","ab3759661fd5","c36d169bd0ea","378fce7ee41a","9e825256cb00","196df3947a35","6c60b1839b5b","56599b660d62","93f8e716f2a5","75228d455948","29d3395eff96","be356271d088","0d32655ae209","6f7a6cc82140","61698b244f70","df8a0bf47005","00277537bf03","654c8d76ac1e"],
"4m12":["5d02f287bf29","cd61dfab120b","fd271a648bfb","9be9b0f5ac33","3d97172d7f4b","51f87ec77fc7","71d255981349","fab7b1d3e9c4","32a99672e482","7a658aa0c138","7d417da5e771","acc74db3fbb5","5e49545b50ba","e85ace8a60bb","a2619591cc7d","c91140b9a5dc","078a895919f9","b1671298d54a","cf6d133c55af","2cbe6fe92793","914a5c110b33","33e302accbe3","97953e076035","035a7faa98b8","69b9e3675ea5","49e490a47a43","840f5010d2d4","6b4b91a71f39","5567483aea77","218f926610b2","375775688e80","8dffa2b18f10","d1a0dd86e3f0","ba49343487a0","254ad669f6bd","51247cc01171","b76138356860","543d6e187f7c","96ee80e69ed2","ee8a74cccde8"],
"4m13":["59eabe37cc21","01edd927696c","58e8e1eabc93","870d5ef5bf62","e4100c8564dc","47e34950d279","616f0fc423c6","1feb37602b76","02f92ce6f3a9","d8bc68eac9ed","ea7f5acc872c","50803d4a9624","e1197bbff8fe","5b19f15d4cd3","2b2cf43e94ce","77bd7973ef9d","422d92a00d2c","eb10530e652c","fbcb46d95469","930d5d43dcbd","b3181af8564e","aa823de9fffa","2e76be535c38","3023cb417a48","b518306a0ee8","1a892b130f88","6f0146f6966e","687abc30cff9","98676f91c97d","199f7ae30de9","11b8e8f63dca","c5bdbe874c09","ba8b16720bd6","f5d4180d8c2f","5fef43a6655a","9f911950f741","d784be00684f","eae3262612ad","1cf09c452f0d","642a45ea1588"],
"4m14":["f29366ade81e","5f1c3e132e2b","a946c9d143f3","400b1943c99a","b77825f70012","887a0e1703dc","fae310a9ad55","45575eac8133","0beeb3690f0d","85164fab1c43","5564f3e8be9b","6e0b28db0459","e975a86fdb47","da2309afe4cd","af33d66a18e9","e1cd59c8de8e","27e437c68dc7","20be2561a953","b80e312c7346","216bd8f3dae7","94e92f68a00d","1881c027b24d","8bda871c81d0","0a502dab1245","9ca2c90e1606","524e6412e291","e1ec86c322d2","53ff2a7df984","d18346791c6a","8fc4f99361d9","30eeef49c1d7","e898c4c68ce5","98dad290e443","d8b88929e394","0e329cef6dbf","9224f4ed7bae","541c53bae6bf","729e52648d36","892debfb0a5b","34dadb8351d7"],
"4m2":["ad41000079c0","133526773bc0","18f1e740ba4f","46210a603650","60556eb63bc4","132e12eb5245","0040573b19fd","8e32850b5116","3d78feadd4ac","46d22406b622","32a3bff65b50","92a1b33d3998","8f572e5ee6d3","78cb77ecd157","dd2fc0c1ef31","6970a9a90336","c506ca8b76a6","53439122202b","71290dbab971","c3d1309f4ba0","cb35bf4fb1ce","a56ddbd860c7","429418a0ad60","032ee841a27f","3e7b0edb7958","53ccdfb7f616","455469a47aea","401a26e3d529","09d8770d9e4d","91b086e50eff","70fe809d6bd8","332dd0e0e2f5","74cc843bcd30","0379245f0b81","56ac61ead8dd","05971acd6f99","d48abad69fe1","70120634e236","84bc2b70ecd7","2be06b6313e9"],
"4m3":["e2740d244234","c29ecb68f8f9","caafa11f04a3","ccee1e277c4c","0c990505e422","16c16d170996","82cd41d568e9","91d756ab43c5","9d9c70623763","cc2686dd892f","39a13b2ec706","39437f95efbe","d55a0457022f","9c7376f3e8da","9bf5f54f246e","536f083f9de6","79927945c6c1","0f837d462068","12772e1467f6","6b594e83d001","fdf6994521ca","f107740d34f1","1d19b3ee4d4f","1da530b4a1ae","6f30fe457cb5","3cdef348ab6a","7822797e6b28","de6d6e32b14a","3f75a1c319e5","15def9107779","126330965170","93980bc1053f","ee3229b381f0","dc1f6ccc0537","3c5a61bfc11d","e642df19bdf2","a48e2cc0a314","d7dbe8b917c2","e5402d34b329","e292b49e8470"],
"4m4":["373126d198f8","0b7fc706f1ac","8be38c867718","be1b53b41138","68a5ee53268c","ae93f61a97bc","cd2a9d22b2db","904254d478cb","036a8ca137a4","fb51cd1e377c","205ea0c6badb","39d2c53df86e","7a29591a77db","8ed887a30238","f4d251624e62","633146e05bf2","2d8a8daa0d47","360a95b07348","1d7b4d71017d","d6e8d7f2f6a2","6696796fe537","861a5b6c8ce9","0c4d0f6cdd79","177dbd164946","c4f10466f178","4d6e0f92ec35","fd157d10a916","dc192aa93987","4660fed13319","bcbd7c159fd9","8ead6efe4ee9","d003194f5ca6","0813f2d21090","3252f4232f3e","feee709134a9","5e4825299233","872a15a4d082","cbdb603a75bc","4afc371196bb","ef9f1e84e337"],
"4m5":["b8699405620b","232a980bf498","779c3a55ad48","2506aed37ae7","0ad551e532ea","d456a7eeaf59","ed9d52063927","ce3fd6334b35","d4a0dbcc5b44","d1ca133770ea","8a6ee9273a94","afb9643075cc","18cc3f5169e9","0a3542b74278","80af797c3faa","5542f0416c66","13fe4a986b54","510a6b832764","0391fd2cff31","d33ae4081d37","76fc0364e89d","146d15a783fe","dbb90fc47768","5aec5fbc7be0","c1dcc4adfe6b","15fdbd998ab3","e850192567ef","34e8a813c1d6","f7a0c6c90450","492e7f09854a","6f6de7d0c505","260bdcd432ff","0b7972522ed5","0970d13d1a7d","cb1744dddfbe","7c2e08ebdedd","50acbd6c6101","c8e0280ad14d","218bfa7aa206","22fac11ea8ba"],
"4m6":["d87a84631af4","fab253bd6ff3","add9dd384fa6","4ef3e80ae37e","2681738558d7","7d2b007e28a5","9e986b481a20","77214940e4ec","ea42892037d2","b235e9b999bc","ad7eef9ba390","5320ca2466ca","b32bafff234f","65f3163de589","220848ab502a","f7767c0c9239","89009d82043c","2013ab73dc16","cd6128480854","a8b3f6540587","34157ff28e97","922fbcf738ce","163caf5b2fcd","cb9fb27e93d9","6ca5509be563","2e66e92315f5","b5dae438e117","06600b64eb01","79b35eab795b","d0e6e02a5814","944bb7b95b20","9b52f8d485eb","2fc39a243e51","fdf877ea638e","591188b325fb","565108b86138","48b9e89d4ef3","33be7ab9f0af","c0ab33ef18c0","2dd2c0287cc5"],
"4m7":["c48f3b91f038","55550d0ed76c","9a5940c4d6ab","2681738558d7","b00022c9cd2f","5f4b944d3e3a","4cd13dfb99db","bbc822fdb8a8","fa704b2973c5","093120491e99","ad7eef9ba390","b9b6bffe9db4","fe42bdbf2752","220848ab502a","b402aaa93593","c869f4388fb6","2f5b01797691","a2f6a6877b44","b4bed5c0dda5","0b3bd36b4f9b","851479788053","66c5de548cf8","3032f610fb78","ed4863662a7b","fe02c74495ad","f554aeb83f80","85858ef0cfd1","06600b64eb01","79b35eab795b","582c7755cabd","944bb7b95b20","4e60975541ae","379e571454fc","0229dc15acb5","96094ce5637d","6de35ccb2e08","ee210db95d75","bb3d83a03799","6202affde51b","07db4c308c2e"],
"4m8":["a11edf8247cc","3a5147bdde15","5e54500bc42c","361dd4e4ff20","2681738558d7","ff4d78691381","fccf359ccecb","394e18cc91c6","239cfbdf066b","52e9e3ca8b51","ad7eef9ba390","2926d74dc05b","639bce7880a6","220848ab502a","c73164a925cc","0675ed44ccb0","aa0b55f0814d","e13859a82837","545416c56bbc","bcc2647d9bcd","f63ec4e70f52","7f44f49d023c","abd49a004d9f","cc727f8e7da5","29f208cb5632","c604faf93672","06600b64eb01","79b35eab795b","3bdb060fb8bd","2f03c9883620","944bb7b95b20","311baedb27bd","570f629bd8fb","4c037b4867b3","8e86a715a664","ec0b8375add1","6e4eea4c4aba","2b74ecabb39a","3bf5fdb4172f","610f3235db40"],
"4m9":["72101432732c","d2a38a26ee4b","1894976d701e","d31af4b6a635","a9bce830d722","d7cad1c336ba","8b9136abb64e","3d3e7b0feab7","d08856f0805c","c45bb5d4a2fd","9db33068f5af","77df82c8963e","8d2e9cd6664c","9bfb6d7e310f","5ea151df7f9b","158214992d1f","343a3490dc8a","b5675d811407","ef8733930e58","479d7bdb5aa7","1fd6fdd73e4e","5545525509df","90f745515133","10731a5faef1","8154c449fc04","b922eaf58120","5bc32345a71e","f6a49b060e2b","4ec8acc8f45e","f8e0edfb7624","516bdea329c5","c2f66b82b854","abe4cd2cac28","9fd220818faf","f24148c1a277","d7220659ac84","9e5f0560b463","878ab075a478","5d9835697777","b6c6513af6d7"],
"4m9b":["16ed31feb28f","ca11587188e6","1fb7842578a2","57019e097516","4ed6a1f5c78b","9ade132b2d4e","9cae83619ccb","bad5ddec4a1a","1565c01c2d25","b3182f49b470","7d3f1dd0f3a7","f015db33c7eb","c89f3ee41751","43c4f63efd9c","49693cea5fca","1c6afdd86690","bdc0154ec123","0676e3673e6b","bfe4b4245fc6","bb1871ee5a50","c66431ea4bfc","1db17e97d156","de8c4a8e27c1","dfdb13b4f73b","f4542ecfe863","1fa46f378c23","0ae185c01a1d","17de32a19daf","d3f36677f899","f5afc620331c","2a4bce8b8074","0c457da600bd","e82feb4bc043","b1b65c39f358","d3ec5d99fba1","11c90ae4617f","64a8235ab7ed","e92bc64915cf","1d97811f2ac7","3ad9954e0581"],
"4r1":["9fb2c1e1ab94","28a7da34a93b","7ef872437003","d885ed26c752","3dab350e7660","f776783c2970","39ec28665c7e","ba6a521b42d4","4d21a2f9de4a","9abac712b9e0","af7061d2c881","10263b89de7c","a1e2fd2dbda7","c263889447ca","21b99e7eb3a2","a1ebe38256d9","d8f1768cf776","06406e09f1f3","6c09daa80c56","56afe1767c23","3e42e6f5e7c1","973a0a2f7833","703dcab9d7df","e0f901eb9aa8","a52964d51747","1892a963a528","fa9834cc0112","b793b53a0814","14d56fbae1bf","110e70584bec","ed8b375ac74e","0ea2900a71d4","a10c514eec71","57507846b4b7","f4482f0fd59a","808dd4863974","bf547050d0cb","2b0f4722db6b","677909327517","6f21044e2543"]
};
// </QR>
const QR_IX = new Map(); for (const [d, L] of Object.entries(QR)) L.forEach((h, i) => String(h).split(',').forEach((x, v) => QR_IX.set(d + ' ' + x, [mqId(d, i), v + 1, i])));
function mqId(dars, i) { return 'Q-' + dars + '-' + String(i + 1).padStart(2, '0'); }
const mqIz = t => crypto.createHash('sha256').update([t.tn, t.lv, t.gen, t.make].map(String).join('\n@@\n')).digest('hex').slice(0, 12); // qolip versiyasining izi
// Javob variantlarini tuzadigan yordamchilar: (to'g'ri javob, [nomzodlar], …) → [to'g'ri, xato javoblar]. Nomzod band bo'lsa (to'g'ri javobga yoki
// oldingi nomzodga teng) tashlab ketiladi va o'rniga keyingisi yoki to'ldiruvchi son keladi — tartib raqami shu sabab barqaror emas.
const MQ_YORD = ['dz', 'dz3', 'dzz', 'dzm', 'dzb', 'dzt', 'dzn', 'OP', 'U3X'], MQ_YORD1 = ['CN2', 'DGS']; // ikkinchi guruhda nomzod bitta: (to'g'ri, nomzod)
const mqAsbob = code => code // + qolipning ASL make matni saqlab qolinadi: sahifa kodi keyin make ni umumiy o'ram bilan almashtiradi, undan versiya izi chiqmaydi
  .replace('const TPL=[];', 'const TPL=[];TPL.push=function(...a){for(const t of a)if(t&&typeof t.make=="function")t.__mk=String(t.make);return Array.prototype.push.apply(this,a)};')
  .replace(new RegExp('^const (' + MQ_YORD.join('|') + ')=\\(', 'gm'), (m, h) => `const ${h}=(...a)=>{const o=${h}__0(...a);__XK.push([a[0],Array.isArray(a[1])?[...a[1]]:[],[...o]]);return o};const ${h}__0=(`)
  .replace(new RegExp('^const (' + MQ_YORD1.join('|') + ')=\\(', 'gm'), (m, h) => `const ${h}=(...a)=>{const o=${h}__0(...a);__XK.push([a[0],[a[1]],[...o]]);return o};const ${h}__0=(`);
const mqSof = x => String(x).replace(/<[^>]*>/g, '').replace(/&nbsp;|[\s  ]/g, '');
const mqKalitlar = (jurnal, o, r) => { // har javob varianti uchun barqaror kalit (to'g'ri javobda null)
  const S = o.map(mqSof); let E = null;
  if (r === 0) for (let i = jurnal.length - 1; i >= 0 && !E; i--) { const [x, , eo] = jurnal[i]; if (eo.length === o.length && eo[0] === x && eo.every((v, j) => S[j].includes(String(v)))) E = jurnal[i]; }
  // javoblar ko'rinishi o'zgartirilgan bo'lsa (masalan, 575 → «9:35» yoki «5 sm 7 mm») son matndan topilmaydi; yordamchi BIR marta chaqirilgan bo'lsa — o'sha
  if (!E && r === 0 && jurnal.length === 1 && jurnal[0][2].length === o.length && jurnal[0][2][0] === jurnal[0][0]) E = jurnal[0];
  return o.map((_, j) => { if (j === r) return null; if (!E) return 'p' + j;
    const ks = []; E[1].forEach((v, k) => { if (v === E[2][j]) ks.push('c' + k); }); return ks.length ? ks.join('=') : 'z'; });
};
const MQ_KALIT = (() => { // belgini shifrlash kaliti: bazada emas, data/mq-kalit faylida (sinov saytining o'z kaliti bo'ladi)
  const f = path.join(DATA, 'mq-kalit');
  try { const k = Buffer.from(fs.readFileSync(f, 'utf8').trim(), 'hex'); if (k.length === 32) return k; } catch { }
  const k = crypto.randomBytes(32); try { fs.writeFileSync(f, k.toString('hex'), { mode: 0o600 }); } catch { } return k;
})();
const mqYop = o => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', MQ_KALIT, iv), d = Buffer.concat([c.update(JSON.stringify(o), 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url'); };
const mqOch = t => { try { const b = Buffer.from(String(t || ''), 'base64url'); if (b.length < 29 || b.length > 60000) return null; const d = crypto.createDecipheriv('aes-256-gcm', MQ_KALIT, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')); } catch { return null; } };
const mqStub = () => {
  const P = () => new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : P(), apply: () => P(), construct: () => P(), set: () => true });
  const D = P();
  return { NodeFilter: {}, console: { log() { }, error() { }, warn() { } }, document: new Proxy({}, { get: (t, k) => k === 'createTreeWalker' ? () => ({ nextNode: () => null }) : D[k] }),
    window: P(), location: P(), localStorage: P(), addEventListener() { }, setTimeout() { }, requestAnimationFrame() { }, getComputedStyle: P(), navigator: P(), parent: P(), history: P(),
    fetch: () => new Promise(() => { }), Image: P(), MutationObserver: P(), ResizeObserver: P(), matchMedia: P() };
};
// qolip sahifasining uslubi rasmning o'z "soyali" qutisi (shadow DOM) ichida ishlaydi: darsning uslubi rasmga, rasmniki darsga o'tmaydi
const mqCss = css => {
  const out = []; let i = 0; css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const pref = sel => sel.split(',').map(s => { s = s.trim(); if (!s) return s; if (/^(:root|html|body)$/.test(s)) return ':host'; return s.replace(/^(html|body)\s+/, ''); }).join(',');
  while (i < css.length) {
    const o = css.indexOf('{', i); if (o < 0) break; const head = css.slice(i, o).trim();
    let d = 1, j = o + 1; while (j < css.length && d) { if (css[j] === '{') d++; else if (css[j] === '}') d--; j++; }
    const body = css.slice(o + 1, j - 1);
    if (/^@media/.test(head)) out.push(head + '{' + mqCss(body) + '}'); else if (/^@(-webkit-)?keyframes|^@font-face/.test(head)) out.push(head + '{' + body + '}'); else if (!/^@/.test(head) && head) out.push(pref(head) + '{' + body + '}');
    i = j;
  }
  return out.join('\n');
};
const mqYukla = kod => {
  if (!/^[0-9][0-9A-Za-z]{1,11}$/.test(kod)) bad('Dars topilmadi');
  const f = path.join(MQ_DIR, kod + '-qoliplar.html'); let st; try { st = fs.statSync(f); } catch { throw new HttpErr(404, 'Bu darsga misollar bazasi ulanmagan'); }
  const k = MQ_KESH.get(kod); if (k && k.mt === st.mtimeMs) { MQ_KESH.delete(kod); MQ_KESH.set(kod, k); return k; }
  const s = fs.readFileSync(f, 'utf8'), code = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(x => x.includes('const TPL=[]'));
  if (!code) throw new HttpErr(404, 'Qoliplar topilmadi');
  const ctx = vm.createContext(mqStub());
  ctx.__XK = []; vm.runInContext(mqAsbob(code).replace(/\n\s*render\(\);\s*$/, '\n') + '\n;globalThis.__T=TPL;', ctx, { timeout: 20000 });
  const T = ctx.__T; if (!Array.isArray(T) || !T.length) throw new HttpErr(404, 'Qoliplar topilmadi');
  const css = mqCss([...s.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n'));
  const iz = JSON.parse(vm.runInContext('JSON.stringify(__T.map(t=>[String(t.tn),String(t.lv),String(t.gen),String(t.__mk||t.make)]))', ctx, { timeout: 5000 })).map(a => mqIz({ tn: a[0], lv: a[1], gen: a[2], make: a[3] }));
  const qid = iz.map(h => QR_IX.get(kod + ' ' + h) || null); // reyestrda yo'q qolip (matni o'zgargan, reyestr yangilanmagan) — ID berilmaydi, taxmin qilinmaydi
  if (qid.some(x => !x) && Object.keys(QR).length) console.error('DIQQAT: ' + kod + ' darsida reyestrda yo‘q qolip bor (' + qid.filter(x => !x).length + ' ta). asbob/qolip-reyestr.js ni ishga tushiring.');
  const v = { mt: st.mtimeMs, ctx, n: T.length, lv: T.map(t => +t.lv || 0), tn: T.map(t => String(t.tn || '')), css, yomon: new Map(), iz, qid };
  v.tuz = (qi, sd) => mqTuz(v, qi, sd); // tahlil asbobi va sinovlar uchun (asbob/xato-barqaror.js, tekshiruv/qolip-id.js)
  MQ_KESH.set(kod, v); while (MQ_KESH.size > MQ_MAX) MQ_KESH.delete(MQ_KESH.keys().next().value);
  return v;
};
// Qolip tasodifiy sonlarni Math.random dan oladi. Har savolga o'z "urug'i" (sd) beriladi: shu urug' bilan qolip AYNAN o'sha savolni qayta
// tuzadi (61 mavzu, 2 440 qolip tekshirilgan). Shuning uchun belgida faqat urug' turadi; "Ustoz yechimi" rasmlari kerak bo'lganda qayta yasaladi.
const mqTasodif = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const mqQadam = 'const qd=(Array.isArray(m.sol)?m.sol:[m.sol]).map(x=>Array.isArray(x)?x:[x,null]);';
const mqTuz = (Q, qi, sd) => { // bitta savol; javoblar serverda aralashtiriladi
  Q.ctx.__i = qi; Q.ctx.__R = mqTasodif(sd); Q.ctx.__XK.length = 0;
  const x = JSON.parse(vm.runInContext(`(()=>{Math.random=__R;const t=__T[__i];const m=t.make(t.gen());const v=typeof m.v=='function'?m.v():m.v;${mqQadam}
    return JSON.stringify({q:String(m.q),v:String(v==null?'':v),o:m.o.map(x=>x&&typeof x.p=='function'?String(x.p()):String(x)),r:+m.r,fb:m.fb||{},z:qd.length?String(qd[qd.length-1][0]??''):''})})()`, Q.ctx, { timeout: 1500 }));
  x.xk = mqKalitlar(JSON.parse(vm.runInContext('JSON.stringify(__XK)', Q.ctx, { timeout: 500 })), x.o, x.r);
  if (!Array.isArray(x.o) || x.o.length < 2 || x.o.length > 6 || !(x.r >= 0 && x.r < x.o.length)) throw new Error('qolip javoblari noto‘g‘ri');
  const ord = x.o.map((_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [ord[i], ord[j]] = [ord[j], ord[i]]; }
  return { ...x, ord };
};
const mqYechimTuz = (Q, qi, sd) => { // "Ustoz yechadi": qadamlar matni va har qadamdagi rasm (qolipning o'zi chizadi)
  Q.ctx.__i = qi; Q.ctx.__R = mqTasodif(sd);
  return JSON.parse(vm.runInContext(`(()=>{Math.random=__R;const t=__T[__i];const m=t.make(t.gen());${mqQadam}
    return JSON.stringify(qd.map(x=>({t:String(x[0]??''),v:typeof x[1]=='function'?String(x[1]()??''):''})))})()`, Q.ctx, { timeout: 1500 }));
};
const mqBola = (u, sid) => { sid = +sid || 0; return sid && u.role === 'ota' && yolKids(u).some(x => x.id === sid) ? sid : 0; }; // ustoz/CEO ko'rib chiqsa daftarga yozilmaydi
const MQ_SON = new Map(); let mqKun = ''; // kunlik chegara (bir odamga MQ_KUN savol): faqat xotirada, bazaga yozilmaydi
// ---------------- USTOZ OVOZI BAZADAGI SAVOLDA (02.12.2026, Siroj: "bazadan kelsa ham ovozlashtir").
// Bazadagi savol har safar yangi sonlar bilan tuziladi, shuning uchun ovozni oldindan yozib bo'lmaydi. Savol tuzilganda uning matni
// (sonlar so'z bilan) xeshlanadi; bola sahifasi mq.ovoz bilan shu xeshni so'raydi. Ovoz diskda bo'lsa darhol beriladi, bo'lmasa
// ElevenLabs (darslardagi Firdavs ovozi) bir marta yasaydi va diskka saqlaydi — keyingi safar pul ketmaydi.
// Kalit CEO kabinetida (Tizim sozlamalari → Ustoz ovozi) saqlanadi; kalit bo'lmasa savol avvalgidek ovozsiz chiqadi.
// Faqat server o'zi tuzgan matn ovozlanadi: sahifa xesh yuboradi, matn yubora olmaydi.
const OV_DIR = path.join(DATA, 'ovoz-kesh'), OV_VOICE = 'tsHbvXAh0M61xzsgDqlk', OV_MATN = new Map(), OV_ISH = new Map();
const SON1 = ['', 'bir', 'ikki', 'uch', 'to‘rt', 'besh', 'olti', 'yetti', 'sakkiz', 'to‘qqiz'];
const SON10 = ['', 'o‘n', 'yigirma', 'o‘ttiz', 'qirq', 'ellik', 'oltmish', 'yetmish', 'sakson', 'to‘qson'];
const son3 = n => { const y = Math.floor(n / 100), o = Math.floor(n % 100 / 10), b = n % 10; return [y ? (y > 1 ? SON1[y] + ' ' : '') + 'yuz' : '', SON10[o], SON1[b]].filter(Boolean).join(' '); };
const sonSoz = n => { // 0 … 999 999 999 — o'zbekcha so'z bilan (73 -> yetmish uch, 30 000 -> o'ttiz ming)
  n = Math.floor(n); if (!(n >= 0) || n > 999999999) return String(n); if (n === 0) return 'nol';
  const mln = Math.floor(n / 1e6), ming = Math.floor(n % 1e6 / 1000), q = n % 1000;
  return [mln ? son3(mln) + ' million' : '', ming ? (ming > 1 ? son3(ming) + ' ' : '') + 'ming' : '', q ? son3(q) : ''].filter(Boolean).join(' ');
};
const tartibSoz = n => { const w = sonSoz(n); return w + (/[aeiouoʻ‘]$/.test(w) ? 'nchi' : 'inchi'); }; // 3- -> uchinchi, 2- -> ikkinchi
const ovozMatn = h => { // savol HTML -> o'qiladigan matn
  let t = String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ');
  t = t.replace(/(\d)[  ](?=\d{3}(?!\d))/g, '$1'); // 30 000 -> 30000
  t = t.replace(/\s*[□▢◻]\s*/g, ' noma’lum son ');
  t = t.replace(/(\d)\s*·\s*(?=\d)/g, '$1 ko‘paytiruv ').replace(/(\d)\s*\+\s*(?=\d)/g, '$1 qo‘shuv ').replace(/(\d)\s*[−–]\s*(?=\d)/g, '$1 ayiruv ').replace(/(\d) - (?=\d)/g, '$1 ayiruv ')
    .replace(/(\d) : (?=\d)/g, '$1 bo‘linadi ').replace(/\s*=\s*/g, ' teng ').replace(/(\d)\s*>\s*(?=\d)/g, '$1 katta ').replace(/(\d)\s*<\s*(?=\d)/g, '$1 kichik ')
    .replace(/\+/g, ' qo‘shuv ').replace(/−/g, ' ayiruv ').replace(/·/g, ' ko‘paytiruv ');
  const BIR = { sm: 'santimetr', mm: 'millimetr', dm: 'detsimetr', km: 'kilometr', kg: 'kilogramm', m: 'metr', g: 'gramm', l: 'litr', min: 'minut', s: 'sekund' };
  t = t.replace(/(\d)\s*(sm|mm|dm|km|kg|min|m|g|l|s)(?![\p{L}‘’ʻ])/gu, (_, d, b) => d + ' ' + BIR[b]);
  t = t.replace(/(\d+)-(?=[\p{L}])/gu, (_, d) => tartibSoz(+d) + ' ').replace(/\d+/g, d => sonSoz(+d));
  t = t.replace(/[—–]/g, ', ').replace(/[“”«»"]/g, '').replace(/\s+([,.!?;:])/g, '$1').replace(/\s+/g, ' ').trim();
  return t.length >= 3 && t.length <= 600 ? t : '';
};
const ovKalit = () => String(getSet('el_key') || '').trim();
const ovXesh = t => crypto.createHash('sha256').update(OV_VOICE + '|eleven_v4|' + t).digest('hex').slice(0, 32);
const ovYasa = async (kalit, t, f) => {
  const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + OV_VOICE + '?output_format=mp3_44100_64', { method: 'POST', headers: { 'Content-Type': 'application/json', 'xi-api-key': kalit },
    body: JSON.stringify({ text: t, model_id: 'eleven_v4', language_code: 'uz' }), signal: AbortSignal.timeout(30000) });
  if (!r.ok) { const e = new Error('ElevenLabs ' + r.status); e.st = r.status; throw e; }
  const buf = Buffer.from(await r.arrayBuffer()); if (buf.length < 500) throw new Error('ovoz bo‘sh keldi');
  fs.mkdirSync(OV_DIR, { recursive: true }); const tmp = f + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, buf); fs.renameSync(tmp, f); return buf;
};
const ovKalitSina = async v => { // CEO kalitni saqlaganda: bitta qisqa so'z bilan sinab ko'riladi
  let r = null; try { r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + OV_VOICE + '?output_format=mp3_22050_32', { method: 'POST', headers: { 'Content-Type': 'application/json', 'xi-api-key': v }, body: JSON.stringify({ text: 'Salom.', model_id: 'eleven_v4', language_code: 'uz' }), signal: AbortSignal.timeout(20000) }); } catch (e) { }
  if (!r) bad('ElevenLabs‘ga ulanib bo‘lmadi. Server internetini tekshiring.');
  if (r.status === 401 || r.status === 403) bad('Kalit ishlamadi. ElevenLabs‘da kalitga “Text to Speech” ruxsati yoqilganini tekshiring va to‘liq nusxalang.');
  if (!r.ok) bad('ElevenLabs xato qaytardi (' + r.status + '). Hisobda kredit qolganini tekshiring.');
};
// (18.12.2026, Siroj: «ElevenLabs — dars ishlab chiqarish vositasi; tasodifiy mashq avtomatik pullik audio yaratmasin»).
// Endi ovoz IKKI yo'l bilan keladi: 1) diskdagi tayyor fayl (ovoz-kesh/<xesh>.mp3) — oldindan tayyorlangan yoki ilgari yasalgan; bepul, doim beriladi;
// 2) yangi ovoz yasash — faqat CEO alohida yoqqanda (ov_yasash = 1) VA kunlik hamda oylik belgi chegarasi (ov_kun, ov_oy; 0 — yasalmaydi) ichida.
// Sukut bo'yicha yasash O'CHIQ: kalit qo'yilgan bo'lsa ham hech qanday pullik so'rov ketmaydi. Sarf (belgilar soni) ov_sarf da sanaladi.
const ovSon = k => Math.max(0, Math.floor(+getSet(k) || 0));
const ovSarf = () => { let o = {}; try { o = JSON.parse(getSet('ov_sarf') || '{}') || {}; } catch { } const kun = now().slice(0, 10), oy = kun.slice(0, 7);
  return { kun, oy, k: o.kun === kun ? +o.k || 0 : 0, o: o.oy === oy ? +o.o || 0 : 0, jami: +o.jami || 0, son: +o.son || 0 }; };
const ovRuxsat = n => getSet('ov_yasash') === '1' && !!ovKalit() && (() => { const x = ovSarf(); return x.k + n <= ovSon('ov_kun') && x.o + n <= ovSon('ov_oy'); })();
const ovYozSarf = n => { const x = ovSarf(); runHk('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', 'ov_sarf', JSON.stringify({ kun: x.kun, k: x.k + n, oy: x.oy, o: x.o + n, jami: x.jami + n, son: x.son + 1 })); };
const ovBor = h => { try { return fs.statSync(path.join(OV_DIR, h + '.mp3')).size > 500; } catch { return false; } };
const ovHolat = () => { let n = 0, b = 0; try { for (const f of fs.readdirSync(OV_DIR)) if (f.endsWith('.mp3')) { n++; b += fs.statSync(path.join(OV_DIR, f)).size; } } catch { }
  return { yasash: getSet('ov_yasash') === '1', kalit: !!ovKalit(), chegara: { kun: ovSon('ov_kun'), oy: ovSon('ov_oy') }, sarf: ovSarf(), kesh: { fayl: n, mb: Math.round(b / 1048576 * 10) / 10 } }; };
const ovozBelgi = q => { // mq.savol javobiga: ovoz xeshi — tayyor fayl bo'lsa yoki yasashga ruxsat bo'lsa; aks holda null (savol ovozsiz)
  const t = ovozMatn(q); if (!t) return null; const h = ovXesh(t); if (ovBor(h)) return h; if (!ovRuxsat(t.length)) return null;
  OV_MATN.delete(h); OV_MATN.set(h, t); while (OV_MATN.size > 20000) OV_MATN.delete(OV_MATN.keys().next().value); return h;
};
A['mq.ovoz'] = async (u, b) => {
  const h = String(b.h || ''); if (!/^[0-9a-f]{32}$/.test(h)) bad('Ovoz topilmadi');
  const f = path.join(OV_DIR, h + '.mp3'); try { return { a: fs.readFileSync(f).toString('base64') }; } catch { }
  const t = OV_MATN.get(h), kalit = ovKalit(); if (!t || !kalit) throw new HttpErr(404, 'Ovoz topilmadi');
  let p = OV_ISH.get(h); if (!p) { if (!ovRuxsat(t.length)) throw new HttpErr(404, 'Ovoz topilmadi'); // yasash o'chiq yoki chegara tugagan: pullik so'rov yuborilmaydi
    p = ovYasa(kalit, t, f).then(buf => { ovYozSarf(t.length); return buf; }).finally(() => OV_ISH.delete(h)); OV_ISH.set(h, p); }
  try { return { a: (await p).toString('base64') }; } catch (e) { console.error('Ustoz ovozi yasalmadi:', e.message); throw new HttpErr(503, 'Ovoz hozir yasalmadi'); }
};
A['ov.holat'] = u => { if (u.role !== 'ceo') throw new HttpErr(403, 'Faqat CEO'); return ovHolat(); };
const yalang = (h, n) => str(String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'), n);
const mqRux = (u, dars) => { const g = darsRuxsat(u, dars); if (g !== true) throw new HttpErr(g === 401 ? 401 : 403, 'Bu dars siz uchun ochilmagan'); };
// Test seansi: bola + seans -> { d: dars, q: [ [belgi, qolip, urug', javoblar tartibi, qoliplar versiyasi] … ] } (xotirada; 24 soat).
const MQ_TS = new Map();
const mqTs = (sid, seans, dars, faqatBor) => { const k = sid + '|' + seans; let e = MQ_TS.get(k);
  if (e && e.d !== dars) e = null; if (e || faqatBor) return e;
  const t = Date.now(); if (MQ_TS.size > 50000) for (const [kk, x] of MQ_TS) if (t - x.a > MQ_UMR || MQ_TS.size > 40000) MQ_TS.delete(kk);
  e = { d: dars, a: t, q: [] }; MQ_TS.set(k, e); return e; };
const mqTestJavob = (sid, seans, dars) => { // shu seansda nechta test savoliga javob berilgan (bazadan) va seans boshqa darsniki emasmi
  const r = all("SELECT dars FROM javoblar WHERE student_id=? AND seans=? AND rejim='t' AND urinish=1 AND manba='srv'", sid, seans);
  return { n: r.filter(x => x.dars === dars).length, boshqa: r.some(x => x.dars !== dars) }; };
A['mq.savol'] = (u, b) => {
  const dars = String(b.dars || ''), rejim = b.rejim === 't' ? 't' : 'm', seans = String(b.seans || '').replace(/[^0-9a-z]/g, '').slice(0, 24);
  if (seans.length < 6) bad('Seans yo‘q');
  if (MQ_YOPIQ.has(dars)) throw new HttpErr(404, 'Bu darsga misollar bazasi ulanmagan');
  mqRux(u, dars); // dars sahifasi yopiq bo'lsa, uning savoli ham berilmaydi (sahifa bilan bir xil qoida)
  let lv, xohish; // lv — darsdagi pog'ona (javoblar daftariga), xohish — bazadagi qolip darajalari
  if (rejim === 't') { const n = Math.floor(+b.n); if (!(n >= 0 && n < MQ_TEST.length)) bad('Savol raqami noto‘g‘ri'); lv = MQ_TEST_P[n]; xohish = [MQ_TEST[n]]; }
  else { lv = Math.max(1, Math.min(5, Math.floor(+b.daraja || 1))); xohish = MQ_DARAJA[lv]; }
  const kun = now().slice(0, 10); if (kun !== mqKun) { mqKun = kun; MQ_SON.clear(); }
  const sn = (MQ_SON.get(u.id) || 0) + 1; MQ_SON.set(u.id, sn); if (sn > MQ_KUN) bad('Bugun juda ko‘p savol olindi');
  const Q = mqYukla(dars), t0 = Date.now();
  for (const [i, t] of Q.yomon) if (t0 - t > 600e3) Q.yomon.delete(i); // ishlamay qolgan qolip 10 daqiqa chetda turadi
  let ishlar = Q.lv.map((l, i) => [l, i]).filter(([, i]) => !Q.yomon.has(i));
  // (30.11) Xarita bo'yicha: ruxsat etilgan qoliplar (H; shartlisi — bola shu ko'nikmani egallagani pasportda ko'rinsa).
  const kx = kxOl().d[dars] && kxOl().d[dars][3].length === Q.n ? kxOl().d[dars] : null, bola = mqBola(u, b.student_id), tur = kx ? kxTur(dars) : 'mashq';
  const eg = kx && bola && kx[3].includes('S') ? kxPasport(bola).H : null;
  const rux = i => !!kx && (kx[3][i] === 'H' || (kx[3][i] === 'S' && !!eg && eg.get(kx[2][i]) === 'egallagan'));
  // (18.12.2026) TEST SEANSINI SERVER BOSHQARADI: bolaga savollar faqat tartib bilan (0, 1, … 9) beriladi, keyingisi oldingisiga javob
  // berilgach; 10 tadan ortiq savol yo'q; javob berilmagan savol qayta so'ralsa AYNAN o'sha savol qaytadi (savol «tanlab» bo'lmaydi).
  // Javob berilgan savollar soni bazadan (javoblar) sanaladi — server qayta ishga tushsa ham tartib buzilmaydi.
  let ts = null;
  if (rejim === 't' && bola) {
    const n = Math.floor(+b.n), ber = mqTestJavob(bola, seans, dars);
    if (ber.boshqa) bad('Bu test seansi boshqa darsga tegishli');
    if (ber.n >= MQ_TEST.length) bad('Bu test tugagan');
    if (n !== ber.n) throw new HttpErr(409, 'Test savollari tartib bilan beriladi');
    ts = mqTs(bola, seans, dars);
    const e = ts.q[n];
    if (e && e[4] === Q.mt) { try { const s = mqTuz(Q, e[1], e[2]); s.ord = e[3]; return mqBer(u, Q, dars, rejim, lv, e[1], e[2], s, seans, bola, kx, rux, tur, e[0], n); } catch (er) { console.error('Test savoli qayta tuzilmadi:', dars, e[1], er.message); } }
  }
  const borT = new Set((Array.isArray(b.bor) ? b.bor : []).slice(0, 200).map(x => +x).concat(ts ? ts.q.filter(Boolean).map(e => e[1]) : []));
  if (rejim === 't' && tur === 'majburiy') { const r = ishlar.filter(([, i]) => rux(i)); if (r.length) ishlar = r; } // majburiy test: faqat ruxsatli (hech biri ishlamasa — sug'urta: hammasidan)
  else if (rejim === 't' && tur === 'aralash') { const r = ishlar.filter(([l, i]) => rux(i) && xohish.includes(l) && !borT.has(i)); if (r.length) ishlar = r; } // aralash: avval ruxsatlisi, yetmasa darsning boshqa misoli
  // (01.12.2026) ZAIF KO'NIKMAGA MOS MASHQ: `konikma` berilsa — faqat SHU ko'nikmaning ruxsat etilgan misollari (shaxsiy reja shuni so'raydi).
  // Daraja avvalgidek pog'onadan olinadi (o'sha darajada misol bo'lmasa — eng yaqin darajadan); besh pog'onali tartib o'zgarmaydi.
  if (b.konikma != null && b.konikma !== '') { const ki = kx ? kxOl().s.findIndex(x => x[0] === String(b.konikma)) : -1, r = rejim === 'm' && ki >= 0 ? ishlar.filter(([, i]) => kx[2][i] === ki && rux(i)) : [];
    if (!r.length) throw new HttpErr(404, 'Bu ko‘nikmaga misol topilmadi'); ishlar = r; }
  let mos = ishlar.filter(([l]) => xohish.includes(l)).map(([, i]) => i);
  if (!mos.length && ishlar.length) { // bu darajada qolip yo'q (masalan, ba'zi mavzuda 2-daraja yo'q) — eng yaqin darajadan
    const ora = l => Math.min(...xohish.map(x => Math.abs(l - x))), yaqin = Math.min(...ishlar.map(([l]) => ora(l)));
    mos = ishlar.filter(([l]) => ora(l) === yaqin).map(([, i]) => i);
  }
  if (!mos.length) throw new HttpErr(404, 'Bu darsga misol topilmadi');
  const bor = new Set([...borT]); // shu seansda chiqqan qoliplar takrorlanmaydi (iloji boricha); testda — server o'zi bilgan ro'yxat ham
  let tanlov = mos.filter(i => !bor.has(i)); if (!tanlov.length) tanlov = mos;
  let s = null, qi = -1, sd = 0;
  for (let urin = 0; urin < 3 && !s && tanlov.length; urin++) {
    qi = tanlov[crypto.randomInt(tanlov.length)];
    sd = crypto.randomInt(2 ** 31); try { s = mqTuz(Q, qi, sd); } catch (e) { Q.yomon.set(qi, Date.now()); console.error('Qolip ishlamadi:', dars, qi, Q.tn[qi], e.message); tanlov = tanlov.filter(i => i !== qi); }
  }
  if (!s) throw new HttpErr(503, 'Savol tuzilmadi, qayta urinib ko‘ring');
  const tn = ts ? Math.floor(+b.n) : null, ti = crypto.randomBytes(6).toString('hex');
  if (ts) ts.q[tn] = [ti, qi, sd, s.ord, Q.mt];
  return mqBer(u, Q, dars, rejim, lv, qi, sd, s, seans, bola, kx, rux, tur, ti, tn);
};
const mqBer = (u, Q, dars, rejim, lv, qi, sd, s, seans, bola, kx, rux, tur, ti, tn) => { // savolni shifrlangan belgi bilan beradi
  const o = s.ord.map(i => s.o[i]), c = s.ord.indexOf(s.r);
  const tok = mqYop({ u: u.id, s: bola, d: dars, m: rux(qi) && !(rejim === 't' && tur === 'mashq') ? 1 : 0, ki: kx ? kx[2][qi] : -1, r: rejim, l: lv, k: qi, n: Q.tn[qi].slice(0, 120), id: Q.qid[qi] ? Q.qid[qi][0] : null, vr: Q.qid[qi] ? Q.qid[qi][1] : null, xk: s.ord.map(i => s.xk[i]), c, ord: s.ord,
    f: s.ord.map(i => i === s.r ? '' : String(s.fb[i] ?? '').slice(0, 1500)), z: String(s.z).slice(0, 3000), sd, mt: Q.mt, q: yalang(s.q, 300), o: o.map(x => yalang(x, 120)), se: seans, a: Date.now(), i: ti, ...(tn != null ? { tn } : {}) });
  let oh = null; try { oh = ovozBelgi(s.q); } catch (e) { }
  return { tok, k: qi, q: s.q, v: s.v, o, ...(oh ? { oh } : {}) };
};
A['mq.javob'] = (u, b) => {
  const t = mqOch(b.tok); if (!t || t.u !== u.id) bad('Savol topilmadi, yangisini oling');
  if (!(Date.now() - t.a < MQ_UMR)) bad('Savol eskirgan, yangisini oling');
  mqRux(u, t.d);
  const i = Math.floor(+b.i); if (!(i >= 0 && i < t.o.length)) bad('Javob noto‘g‘ri');
  const ok = i === t.c;
  // nechanchi urinish: bola uchun daftardan (server biladi), ko'rib chiqayotgan kattalar uchun sahifa aytadi
  let ur = Math.max(1, Math.min(9, Math.floor(+b.urinish || 1)));
  if (t.s) {
    const cids = Array.from({ length: 9 }, (_, k) => 'mq-' + t.i + '-' + (k + 1)), rows = all(`SELECT cid,togri FROM javoblar WHERE student_id=? AND manba='srv' AND cid IN (${cids.map(() => '?').join(',')}) ORDER BY id`, t.s, ...cids);
    const oldin = rows.find(r => r.togri === 1) || (t.r === 't' && rows.length ? rows[0] : null);
    if (oldin) return oldin.togri === 1 ? { ok: true, r: t.c } : { ok: false, r: t.c }; // bir savolga ikki marta baho berilmaydi (testda faqat birinchi javob)
    ur = rows.length + 1;
    if (t.r === 't') { // testda: faqat navbatdagi savolga va faqat shu savol uchun berilgan belgi bilan; 10 tadan ortiq javob yozilmaydi
      const ber = mqTestJavob(t.s, t.se, t.d), e = mqTs(t.s, t.se, t.d, true);
      if (ber.boshqa || ber.n >= MQ_TEST.length || (t.tn != null && (t.tn !== ber.n || (e && e.q[t.tn] && e.q[t.tn][0] !== t.i)))) bad('Bu test savoli endi qabul qilinmaydi'); // tn yo'q — yangilanishdan oldin berilgan belgi (24 soat ichida tugaydi)
    }
    if (ur <= 9) {
      const x = db.prepare('INSERT OR IGNORE INTO javoblar(student_id,dars,rejim,savol,javob,togri,urinish,daraja,vaqt_ms,seans,cid,at,qolip,xato,konikma,majburiy,manba,qolip_id,qolip_ver,xato_kalit) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(t.s, t.d, t.r, t.q, t.o[i], ok ? 1 : 0, ur, t.l, Math.max(0, Math.min(36e5, Date.now() - t.a)), t.se, 'mq-' + t.i + '-' + ur, now(), t.n, ok ? null : t.ord[i], t.ki >= 0 && kxOl().s[t.ki] ? kxOl().s[t.ki][0] : null, t.m ? 1 : 0, 'srv', t.id || null, t.id ? t.vr : null, ok || !t.id || !Array.isArray(t.xk) ? null : t.xk[i] || null); // manba='srv' ni faqat shu yer yozadi
      SANOQ.HK += Number(x.changes) || 0; // javoblar daftari sahifa ma'lumoti versiyasiga ta'sir qilmaydi (jv.yoz kabi)
    }
  }
  if (ok) return { ok: true, r: t.c };
  if (t.r === 't') return { ok: false, r: t.c }; // test yordamsiz: izoh berilmaydi, to'g'ri javob yashil bilan ko'rsatiladi
  return ur >= 2 ? { ok: false, r: t.c, fb: t.f[i] || '', yechim: 1 } : { ok: false, fb: t.f[i] || '' };
};
A['mq.yechim'] = (u, b) => { // "Ustoz yechadi" — mashqda ikkinchi xatodan keyin (yoki to'g'ri topilgach), testda javob berilgach
  const t = mqOch(b.tok); if (!t || t.u !== u.id) bad('Savol topilmadi, yangisini oling');
  if (!(Date.now() - t.a < MQ_UMR)) bad('Savol eskirgan, yangisini oling');
  mqRux(u, t.d);
  if (t.s) { // bola: yechim faqat javobdan keyin ochiladi (server daftarga qarab biladi)
    const cids = Array.from({ length: 9 }, (_, k) => 'mq-' + t.i + '-' + (k + 1)), rows = all(`SELECT togri FROM javoblar WHERE student_id=? AND manba='srv' AND cid IN (${cids.map(() => '?').join(',')})`, t.s, ...cids);
    const mumkin = rows.some(r => r.togri === 1) || (t.r === 't' ? rows.length > 0 : rows.filter(r => r.togri === 0).length >= 2);
    if (!mumkin) throw new HttpErr(403, 'Avval o‘zingiz yechib ko‘ring');
  }
  let Q = null; try { Q = mqYukla(t.d); } catch { }
  if (Q && Q.mt === t.mt && t.k >= 0 && t.k < Q.n) { try { return { qadam: mqYechimTuz(Q, t.k, t.sd) }; } catch (e) { console.error('Yechim tuzilmadi:', t.d, t.k, e.message); } }
  return { qadam: [{ t: t.z || '', v: '' }] }; // qoliplar fayli yangilangan bo'lsa — faqat yakuniy javob matni
};
A['mq.natija'] = (u, b) => { // test bahosi serverda: shu seansdagi serverdan berilgan test savollariga birinchi javoblar
  const sid = mqBola(u, b.student_id), seans = String(b.seans || '').replace(/[^0-9a-z]/g, '').slice(0, 24), dars = String(b.dars || '');
  if (!sid || seans.length < 6) return { r: null };
  const q = all("SELECT togri,majburiy FROM javoblar WHERE student_id=? AND seans=? AND dars=? AND rejim='t' AND urinish=1 AND manba='srv' ORDER BY id LIMIT ?", sid, seans, dars, MQ_TEST.length), r = q.map(x => x.togri === 1), mj = q.filter(x => x.majburiy === 1); // 10 tadan ortig'i hech qachon sanalmaydi
  // bola 10 savolning natijasini avvalgidek ko'radi (r); majburiy baholashga faqat ruxsat etilgan misollar kiradi (majburiy). Mashq testida majburiy.jami = 0.
  return { r, togri: r.filter(Boolean).length, jami: r.length, tur: kxTur(dars), majburiy: { togri: mj.filter(x => x.togri === 1).length, jami: mj.length } };
};

module.exports = { MQ_DIR, MQ_TEST, QR, mqBor, mqId, mqYukla, ovKalitSina };
