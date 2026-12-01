// HAMMA DARS UCHUN UMUMIY KOD (29.11.2026). Dars fayli o'zgarmaydi: server shu faylni har dars oxiriga ulaydi.
(function(){'use strict';
const NS='http://www.w3.org/2000/svg',DU=window.DU={};
// --- 0. RANG: jigarrang, to'q sariq, xantal tusli yozuv va chiziqlar hamma darsda ko'k (Siroj, 29.11: xato qizil, qolgani ko'k va yashil). Och sariq tugma va yorliqlar qoladi.
try{const RM={'#b9772f':'#a9b6cf','#8a5a2b':'#5a6d92','#fff1d6':'#e6effd','#f5b301':'#f5b301'},RX=/#[0-9a-f]{6}\b/gi,
rang=m=>{m=m.toLowerCase();if(RM[m])return RM[m];const r=parseInt(m.slice(1,3),16)/255,g=parseInt(m.slice(3,5),16)/255,b=parseInt(m.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;if(d<.05||mx!==r)return m;const sa=d/(1-Math.abs(2*l-1)),h=60*(((g-b)/d+6)%6);
if(h<12||h>50||sa<.5||l<.15||l>.52)return m;return l<.25?'#1e3a8a':l<.42?'#1d4ed8':'#3b82f6'};
for(const e of document.querySelectorAll('style')){const t=e.textContent,n=t.replace(RX,rang);if(n!==t)e.textContent=n}}catch(e){}
// --- 1. STANDART YOZUV: past ekran uchun yozilgan qoidalardan yozuvni kichraytiradiganlari olib tashlanadi (yashirish qoidalari qoladi)
try{for(const sh of document.styleSheets){let R;try{R=sh.cssRules}catch(e){continue}for(const r of R){if(r.type!==4||!/max-height/.test(r.conditionText||r.media.mediaText))continue;for(const q of r.cssRules){if(!q.style||/(^|[\s,>+~])(\.sb|#sb|\.hello|\.hd|\.ct|\.qv|\.qo|\.qq|#qz|#jd|#st)(?![\w-])/.test(q.selectorText||''))continue; // Ustoz gapi, tugmalar, mashq va test oynasi — tegilmaydi
q.style.removeProperty('font-size');q.style.removeProperty('--k')}}}}catch(e){}
// --- 2. SIG'DIRISH: sahna faqat sig'masa pog'ona bilan kichrayadi (1 / .85 / .7 / .6); kattalashmaydi
const XUo=(typeof XU!=='undefined')?XU:null,FITK=[...document.querySelectorAll('#scs .sc>.xkb')];
const FZ=e=>{const k=e.closest&&e.closest('.xkb');return k&&k._z||1};
if(XUo&&XUo.joy){const j0=XUo.joy;XUo.joy=function(){j0();
  for(const [e] of XUo.F||[]){const z=FZ(e);if(z!==1)for(const v of ['--dx','--dy'])e.style.setProperty(v,parseFloat(e.style.getPropertyValue(v))/z+'px')}
  for(const [e] of XUo.M||[]){const z=FZ(e);if(z!==1)for(const v of ['--mx','--my'])e.style.setProperty(v,parseFloat(e.style.getPropertyValue(v))/z+'px')}}}
const ms=k=>{let h=0,w=0,n=0,g='';for(const c of k.children){const cs=getComputedStyle(c);if(cs.position=='absolute'||cs.display=='none')continue;const z=k._z||1,oh=c.offsetHeight!=null?c.offsetHeight:c.getBoundingClientRect().height/z,ow=c.offsetWidth!=null?c.offsetWidth:c.getBoundingClientRect().width/z;h+=oh+(parseFloat(cs.marginTop)||0)+(parseFloat(cs.marginBottom)||0);if(Math.abs(ow-k.clientWidth)>4)w=Math.max(w,ow);n++;g+=String(c.className.baseVal||c.className).replace(/ (on|zp|ub|hi|f)\b/g,'')+c.childElementCount+','}return {h:h+6*Math.max(0,n-1),w,g}};
// brauzerning o'zi aytadi: ichidagi narsa qutidan chiqyaptimi (pastga, yonga yoki tepaga)
const ovf=k=>{if(k.scrollHeight>k.clientHeight+3)return true;for(const c of k.children){if(c.offsetTop==null||getComputedStyle(c).position=='absolute')continue;return c.offsetTop<-3}return false};
const put=(k,z,H,W)=>{k._z=z;const s=k.style;if(z==1){s.flex=s.height=s.width=s.alignSelf=s.transformOrigin=s.transform=''}else{s.flex='0 0 auto';s.height=(H/z)+'px';s.width=(W/z)+'px';s.alignSelf='center';s.transformOrigin='50% 0';s.transform='scale('+z+')'}};
const fit=()=>{let ch=0;for(const k of FITK){const sc=k.parentNode,ss=getComputedStyle(sc),H=sc.clientHeight-parseFloat(ss.paddingTop)-parseFloat(ss.paddingBottom),W=sc.clientWidth-parseFloat(ss.paddingLeft)-parseFloat(ss.paddingRight);if(H<50)continue;  const sg=H+'|'+W+'|'+ms(k).g;const nw=Date.now();if(sg==k._sg&&nw-(k._ft||0)<1500)continue;k._sg=sg;k._ft=nw;if(k._hw!==H+'|'+W){k._hw=H+'|'+W;k._zm=0;k._xm=0} // sahna o'lchami o'zgarsa (ochilish paytida) eslab qolingan kichrayish bekor
  const z0=k._z||1;put(k,1,H,W);k.style.setProperty('--xs',1);if(sc.id!=='xDV')for(const r of k.querySelectorAll(':scope>.xe,:scope>.qsx,:scope>.nm.nx>b')){if(r._fw!==W){r.style.removeProperty('font-size');r._fw=W;r._fs=0}if(r._fs)continue;const pp=r.parentNode===k?0:(()=>{const s=getComputedStyle(r.parentNode);return parseFloat(s.paddingLeft)+parseFloat(s.paddingRight)+parseFloat(s.borderLeftWidth)+parseFloat(s.borderRightWidth)})(),nw=(()=>{if(r.classList.contains('xe')&&r.firstElementChild){let L=1e9,R=-1e9;for(const c of r.children){if(getComputedStyle(c).position=='absolute'||!c.offsetWidth)continue;L=Math.min(L,c.offsetLeft);R=Math.max(R,c.offsetLeft+c.offsetWidth)}return R>L?R-L:r.scrollWidth}return r.scrollWidth})(),hv=W-6-pp;if(nw>hv){const f=parseFloat(getComputedStyle(r).fontSize),v=Math.max(15,f*hv/nw);r.style.setProperty('font-size',r.classList.contains('xe')?'calc(var(--xs,1)*'+v+'px)':v+'px','important');r._fs=1}} // standart o'lchamdagi qator kenglikka sig'masa faqat o'sha qator kichrayadi (o'lchash z=1 da)
  let z=.6;let xs=1;for(const x of [1,.86,.74].filter(x=>1)){xs=x;k.style.setProperty('--xs',x);put(k,1,H,W);const q=ms(k);if(q.h<=H-2&&q.w<=W-2)break}k._xm=xs;
  for(const t of [1,.85,.7,.6]){z=t;put(k,t,H,W);const q=ms(k);if(!isFinite(q.h)||!isFinite(q.w)){z=1;put(k,1,H,W);break}if((q.h<=(H-2)/t||!ovf(k))&&q.w<=(W-2)/t)break}k._zm=z; // sahna ichida yozuv qayta kattalashib 'sakramaydi'
  if(z!=z0)ch=1}if(ch&&XUo&&XUo.joy)XUo.joy()};
if(FITK.length){setInterval(fit,300);for(const k of FITK)k.querySelectorAll('img').forEach(i=>i.addEventListener('load',()=>{k._sg=''})); // rasm yuklangach qayta o'lchanadi (yuklanmagan rasm sahnani noto'g'ri kichraytirmasin)
  let fz=0;addEventListener('resize',()=>{clearTimeout(fz);fz=setTimeout(()=>{for(const k of FITK){k._zm=0;k._xm=0;k._sg=''}fit()},60)})}
// --- 3. KO'RSATKICH ASBOBLARI (dars qo'shimchasi ishlatadi)
const off=(e,k)=>{let x=0,y=0,n=e;while(n&&n!==k){x+=n.offsetLeft;y+=n.offsetTop;n=n.offsetParent}return [x,y]};
const L=[];const mk=(k,c)=>{const v=document.createElementNS(NS,'svg'),p=document.createElementNS(NS,'path'),h=document.createElementNS(NS,'path');v.setAttribute('class','arw '+c);p.setAttribute('pathLength','1');p.setAttribute('class','ap');h.setAttribute('class','ah');v.appendChild(p);v.appendChild(h);k.appendChild(v);return {k,v,p,h}};
const head=(a,x,y)=>a.h.setAttribute('d','M'+(x-5)+' '+(y-6)+'L'+x+' '+y+'L'+(x+5)+' '+(y-6));
const lay=()=>{for(const a of L){const k=a.k;if(!a.f&&a.res){if(!a.t.offsetWidth)continue;const f=a.res();if(f===0)continue;a.f=f;a.res=null;if(!a.f){a.v.remove();continue}a.f.parentNode.classList.add('bdr')}if(!a.f||!a.f.offsetWidth||!a.t.offsetWidth)continue;const [fx,fy]=off(a.f,k),[tx,ty]=off(a.t,k);a.v.setAttribute('viewBox','0 0 '+k.offsetWidth+' '+k.offsetHeight);
  if(a.r){const [rx,ry]=off(a.r,k),x1=fx+a.f.offsetWidth/2+a.dx*a.f.offsetWidth*.22,y1=fy+a.f.offsetHeight+4,x2=tx+a.t.offsetWidth/2,y2=ty-5,ym=ry+a.r.offsetHeight/2,xw=a.dx<0?Math.min(x2,rx-16):Math.max(x2,rx+a.r.offsetWidth+16);a.p.setAttribute('d','M'+x1+' '+y1+'C'+x1+' '+(y1+(ym-y1)*.7)+' '+xw+' '+(y1+(ym-y1)*.2)+' '+xw+' '+ym+'S'+x2+' '+(y2-(y2-ym)*.45)+' '+x2+' '+y2);head(a,x2,y2)}
  else{const x1=fx+a.f.offsetWidth/2+a.dx*a.f.offsetWidth*.22,y1=fy+a.f.offsetHeight+1,x2=tx+a.t.offsetWidth/2,y2=ty-5,h=y2-y1;if(h<6)continue;a.p.setAttribute('d','M'+x1+' '+y1+'C'+x1+' '+(y1+h*.8)+' '+x2+' '+(y2-h*.8)+' '+x2+' '+y2);head(a,x2,y2)}}};
setInterval(lay,250);
// DU.arr(sahna, manba, nishon, vaqt, rang, dx[, tugash]) — manba sonidan pastdagi nishonga egri strelka (dx: -1 chap, 1 o'ng tomondan chiqadi)
DU.arr=(sc,f,t,on,c,dx,offT)=>{const a=mk(sc.querySelector('.xkb'),c);a.f=f;a.t=t;a.dx=dx||0;f.parentNode.classList.add('bdr');L.push(a);add(a.v,on,offT);return a.v};
// DU.har(sahna, manba, nishon, chetlab o'tiladigan qator, vaqt, tugash, rang, dx) — rasm qismidan ifodaga strelka, oradagi qatorni chetlab o'tadi
DU.har=(sc,f,t,r,on,offT,c,dx)=>{const a=mk(sc.querySelector('.xkb'),c);a.f=f;a.t=t;a.r=r;a.dx=dx;L.push(a);add(a.v,on,offT);return a.v};
DU.E=sc=>[...sc.querySelectorAll('.xe')].map(e=>[...e.children]);
DU.QBL='<svg viewBox="0 0 20 100" preserveAspectRatio="none"><path d="M17 3Q9 3 9 14V40Q9 50 2 50Q9 50 9 60V86Q9 97 17 97" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
// DU.nmx(namuna, 'matn [o|10] [b|2]', izoh) — namuna yozuvini rangli qilib qayta yozadi
DU.nmx=(nm,m,z)=>{const f=x=>x.replace(/ /g,' ').replace(/ = /g,' = ').replace(/\[([ob])\|([^\]]+)\]/g,'<i class="n$1">$2</i>');nm.querySelector('b').innerHTML=f(m);if(z!=null)nm.querySelector('span').innerHTML=z.replace(/\[([ob])\|([^\]]+)\]/g,'<i class="n$1">$2</i>')};
// DU.bol('sahna', [qator, son], [[qator, son], [qator, son]][, ['no'|'nb'...]]) — son bo'laklarga ajratilganda: sondan har bo'lakka strelka (bo'lak paydo bo'lganda);
// birinchi bo'lak yashil, ikkinchisi ko'k. Bo'lak keyingi qatorda bo'lmasa strelka oradagi qatorni chetlab o'tadi.
DU.bol=(id,f,P,K)=>{const s=document.getElementById(id);if(!s)return;const R=[...s.querySelectorAll('.xe')],g=q=>R[q[0]]&&R[q[0]].children[q[1]],fe=g(f);if(!fe)return;
 const T=P.map(g),cx=e=>{const r=e.getBoundingClientRect();return r.left+r.width/2},uz=P.map(q=>q[0]-f[0]>1),r1=R[f[0]+1];
 const ht=uz.findIndex(Boolean),hs=ht<0?0:(P.length>1?(cx(T[ht])<cx(r1)?-1:1):(cx(fe)<cx(r1)?-1:1)); // chetlab o'tadigan strelka qaysi tomondan (yolg'iz bo'lsa — manba tomonidan); qolganlari teskari tomondan chiqadi (kesishmasin)
 P.forEach((q,j)=>{const t=T[j];if(!t)return;let on=0;for(const c of C)if(c[0]===t&&c[1]==='on')on=Math.max(on,+c[2]);const cl=K?K[j]:j?'nb':'no';t.classList.add('du-'+cl);
  const dx=uz[j]?hs:ht>=0?-hs:P.length<2?0:j?1:-1;if(uz[j])DU.har(s,fe,t,r1,Math.max(0,on-.2),undefined,cl,dx);else DU.arr(s,fe,t,Math.max(0,on-.2),cl,dx)})};
// DU.rb('sahna', qator, [[rasm bo'lagi, son], ...]) — qator ustidagi rasmning bo'lagidan qatordagi songa strelka (son paydo bo'lganda); 1-si yashil, 2-si ko'k
DU.rb=(id,q,P,K)=>{const s=document.getElementById(id);if(!s)return;const r=s.querySelectorAll('.xe')[q],pic=r&&r.previousElementSibling;if(!pic||pic.classList.contains('xe'))return;
 P.forEach((x,j)=>{const f=pic.children[x[0]],t=r.children[x[1]];if(!f||!t)return;let on=0;for(const c of C)if(c[0]===t&&c[1]==='on')on=Math.max(on,+c[2]);const cl=K?K[j]:j?'nb':'no';t.classList.add('du-'+cl);DU.arr(s,f,t,Math.max(0,on-.2),cl,0)})};
// DU.gap('so‘z') — shu so'z bor Ustoz gapi boshlanadigan vaqt (TP bo'lmagan darslar uchun)
DU.rang=(sel,c,f)=>{document.querySelectorAll(sel).forEach(e=>{if(!f||f(e.textContent.trim()))e.classList.add('du-'+c)})};
DU.gap=w=>{for(const x of SUB)if(x[1].includes(w))return +x[0];return 0};
// --- 4. DARS QO'SHIMCHASI: faqat shu ro'yxatdagi darslarda /darslar/q/<kod>.js yuklanadi
const QOSH={'4m3':3,'2B2':2,'2B3':1,'2B6':1,'3m8':1,'3m10':1,'4m6':1,'4m8':1,'2A1':2,'2A5':1,'2B1':1,'3r7':2,'2A2':2,'2A3':1,'2A7':1,'2B11':2,'2B4':2,'2B5':1,'2B8':2,'2B9':1,'2D1':1,'2D2':2,'3m1':1,'3m2':1},kod=(location.pathname.match(/([0-9][0-9A-Za-z]{1,11})\.html$/)||[])[1];
// --- 4b. AVTO STRELKA (29.11, Siroj: "hamma joyga qo'ysa bo'ladi"): qatordagi amal hisoblanib, javobi pastki qatorga uchib tushsa (.uc),
// yuqoridagi amaldan (qavs ichi yoki "21 : 7") javobga strelka. Manba — javob uchib chiqqan joyga eng yaqin belgi (ochiq qavs emas).
const AVTO=()=>{for(const t of document.querySelectorAll('.xe > .uc')){if([...t.classList].some(c=>/^du-/.test(c)))continue;const sc=t.closest('.sc'),k=sc&&sc.querySelector('.xkb');if(!k)continue;
 let on=0;for(const c of C)if(c[0]===t&&c[1]==='on')on=Math.max(on,+c[2]);
 const a=mk(k,'nb');a.t=t;a.dx=0;a.f=null;a.res=()=>{const st=getComputedStyle(t),dx=parseFloat(st.getPropertyValue('--dx'))||0,dy=parseFloat(st.getPropertyValue('--dy'))||0;if(!t.classList.contains('on')||!st.getPropertyValue('--dy'))return 0;if(dy>-8)return null;
  const [tx,ty]=off(t,k),ox=tx+t.offsetWidth/2+dx,oy=ty+t.offsetHeight/2+dy;let best=null,bd=1e9;
  for(const r of k.querySelectorAll('.xe')){if(r===t.parentNode||!r.offsetWidth)continue;const [rx,ry]=off(r,k);if(ry>=ty)continue;const yd=Math.abs(ry+r.offsetHeight/2-oy);if(yd>r.offsetHeight)continue;
   for(const c of r.children){const x=c.textContent.trim();if(!x||x==='('||x===')'||!c.offsetWidth)continue;const [cx]=off(c,k),d=Math.abs(cx+c.offsetWidth/2-ox)+yd*2;if(d<bd){bd=d;best=c}}}
  return best};L.push(a);add(a.v,Math.max(0,on-.2))}};
if(kod&&QOSH[kod]){const s=document.createElement('script');s.src='q/'+kod+'.js?v='+QOSH[kod];s.onload=s.onerror=AVTO;document.body.appendChild(s)}else AVTO();
// --- 5. YENGIL DARS (29.11): ovoz va rasm alohida faylda (x/...). Rasmlar va qisqa ovozlar (javob, mashq, test) oldindan yuklab qo'yiladi,
// kerak bo'lganda kutilmaydi; asosiy ovoz avval yuklansin deb qisqa ovozlar 4 soniyadan keyin, ikkitadan.
setTimeout(()=>{try{const t=[...document.scripts].map(s=>s.textContent).join('\n'),au=document.getElementById('au'),m=au&&au.getAttribute('src'),
R=[...new Set(t.match(/x\/[0-9a-f]{20}\.(?:webp|png|jpg|svg|gif)/g)||[])],A=[...new Set(t.match(/x\/[0-9a-f]{20}\.mp3/g)||[])].filter(u=>u!==m);
R.forEach(u=>{const i=new Image();i.src=u});let k=0;const nx=()=>{if(k<A.length)fetch(A[k++]).then(r=>r.blob()).catch(()=>{}).finally(nx)};setTimeout(()=>{nx();nx()},4000)}catch(e){}},300);
})();
