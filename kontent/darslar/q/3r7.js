// 3r7 — bo'laklarga ajratishni strelka va rang bilan ko'rsatish (29.11)
DU.bol('xB',[0,0],[[1,0],[2,0]]);DU.bol('xC',[0,0],[[1,0],[1,4]]);DU.bol('xD',[0,2],[[1,2],[1,6]]);DU.bol('xE',[0,0],[[1,0],[1,4]]);
{const $=s=>document.querySelector(s);DU.nmx($('#xC .nm.nx'),'[o|2][b|8] · 8 = [o|20] · 8 + [b|8] · 8 = [o|160] + [b|64] = 224');DU.nmx($('#xE .nm.nx'),'8 · [o|6][b|3] = 8 · [o|60] + 8 · [b|3] = [o|480] + [b|24] = 504');}
// vagonetkalar: o'ntalik qism va to'rttalik qismdan 10 va 4 ga strelka (14 · 3 qatorini chetlab), son bo'laklari o'rniga
{const s=document.getElementById('xA'),v=s.querySelector('.r7v'),w=v&&v.children[2],E=DU.E(s);if(w){E[1][0].classList.add('du-no');E[1][4].classList.add('du-nb'); // Ustoz "avval o'nliklarni", "keyin birliklarni" deganda (dars o'zi shu qismlarni yoritadi)
 DU.har(s,w.querySelector('.a'),E[1][0],E[0][0].parentNode,DU.gap('Avval o‘nliklarni')+.3,undefined,'no',-1);DU.har(s,w.querySelector('.b'),E[1][4],E[0][0].parentNode,DU.gap('Keyin birliklarni')+.3,undefined,'nb',1)}}
