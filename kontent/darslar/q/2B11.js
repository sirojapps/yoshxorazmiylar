// 2B11 — rasmdagi narsadan songa strelka (29.11); sonlar narsa rangida: tilla baliq to'q sariq, ko'k baliq ko'k, qizil mashina qizil, sariq mashina va sariq lenta sariq
DU.rang('#sA .k5e b.y,#sN .k5e b.y','nt');DU.rang('#xA .xlr .s','ly');DU.rang('#xA .xe b.y','ny');
DU.rb('xA',1,[[0,0],[2,2]],['nq','ny']);
document.querySelectorAll('#xA .xe').forEach(r=>{const t=r.textContent;if(/6/.test(t)&&/9/.test(t))r.querySelectorAll('b').forEach(b=>{const x=b.textContent.trim();if(x==='6')b.classList.add('du-nq');if(x==='9')b.classList.add('du-ny')})});
