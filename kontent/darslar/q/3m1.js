// 3m1 — sinflar jadvalidan sondagi bo'lagiga strelka (29.11): minglar sinfidan va birlar sinfidan
for(const id of ['xB','xI']){const s=document.getElementById(id),d=s&&s.querySelector('.m1t .d'),r=s&&s.querySelector('.xe');if(!d||!r||d.children.length!==6)continue;
 [[1,0,'nb'],[4,2,'no']].forEach(([a,b,c])=>{const t=r.children[b];let on=0;for(const x of C)if(x[0]===t&&x[1]==='on')on=+x[2];t.classList.add('du-'+c);DU.arr(s,d.children[a],t,Math.max(0,on-.2),c,0)})}
