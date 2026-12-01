// 4m3 "Ko‘p xonali sonni ikki xonali songa ko‘paytirish" — shu darsning o'ziga xos qo'shimchalari
(function(){const $=s=>document.querySelector(s),sc=id=>document.getElementById(id);
// nom: Ustoz aytganidek
{const y=$('#xA .xy');if(y)y.textContent='Ko‘p xonali sonni ikki xonali songa ko‘paytirish';const h=$('#hd span');if(h)h.textContent='4-sinf · Ko‘paytirish';}
const st=document.createElement('style');st.textContent='#xB .c3z{padding-left:74px}#xB .c3z .la{left:74px}#xB .c3z .na{left:74px;width:calc(100% - 130px)}.c3z .lqb{left:58px;top:16px;bottom:2px;width:12px;color:var(--sub)}#xB .xe:first-of-type{margin-top:1.1em}.c3q i{background:#22a35f}.c3q i.cb{background:#3b82f6}.c3z.pb .cb{filter:none}.c3z .la{color:var(--ok)}.c3z .na{color:var(--ok)}.c3z .nb{color:var(--blue);background:var(--blue2)}u.c3q.c3qo{border-color:#3b82f6}';document.head.appendChild(st);
// zal: "23 qator" yonida jami qavsi; zal qismlaridan ifodaga strelka
{const s=sc('xB'),lq=s.querySelector('.lq'),b=document.createElement('em');b.className='lqb dqb';b.innerHTML=DU.QBL;lq.after(b);add(b,TP(2,'qator bor')-.2);
 const E=DU.E(s),R=s.querySelectorAll('.c3q'),Lr=R[22].children,r0=E[0][0].parentNode;
 DU.har(s,Lr[1],E[1][0],r0,TP(3,'katta')-.1,TT(5,0)+.2,'no',-1);DU.har(s,Lr[11],E[1][2],r0,TP(3,'kichik')-.1,TT(5,0)+.2,'nb',1);}
// namunalar: bo'laklangan son rangli
const N1='23 · [o|1][b|2] = 23 · [o|10] + 23 · [b|2] = 276';
for(const id of ['xB2','xC','xD2'])DU.nmx($('#'+id+' .nm.nx'),N1);
DU.nmx($('#xD .nm.nx'),'45 · [o|6][b|7] = 45 · [o|60] + 45 · [b|7]','[o|2 700] + [b|315] = 3 015');
DU.nmx($('#xE .nm.nx'),'45 · [o|6][b|7] = 45 · [o|60] + 45 · [b|7] = 3 015');
DU.nmx($('#xH .nm.nx'),'132 · [o|2][b|3] = [b|396] + [o|2 640] = 3 036');
// ikkinchi ko'paytuvchidan bo'laklariga strelka
{let s=sc('xB2'),E=DU.E(s);DU.arr(s,E[0][2],E[1][2],TP(6,'o‘nliklar')-.35,'no',-1);DU.arr(s,E[0][2],E[1][6],TP(6,'birliklarga')-.35,'nb',1);
 s=sc('xC');E=DU.E(s);DU.arr(s,E[0][2],E[1][2],TP(7,'bu')-.35,'no',-1);DU.arr(s,E[0][2],E[1][6],TP(7,'qo‘shuv yetti.')-.35,'nb',1);
 s=sc('xD');E=DU.E(s);DU.arr(s,E[0][2],E[1][2],TT(10,0)+.1,'no',-1);DU.arr(s,E[0][2],E[1][6],TP(10,'o‘ttiz olti ko‘paytiruv ikki')-.35,'nb',1);}
})();
