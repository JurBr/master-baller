/* The home screen of the career: the city your league plays in, with your own ground in it and the season as a road (Jur, Dec 2026).
   The cities are pictures (img/city/*.png, drawn by art/bake.py). Your ground, the road you have travelled, the matches and the bus are drawn here,
   so they always follow your career. game.html asks for the scene with MBCity.html(data) and starts it with MBCity.mount(element, data).
   data: lv (0 = Premier Oche, 12 = Q-School), ground (isoSpec), nodes [{k:'w'|'d'|'l'|'', t: title, s: text}], cur (index of the next league match, or the
   number of matches when all are played), cup (true when a cup match comes first), info (html about the next match), stadium, opp. */
(function(){
'use strict';
const CITIES=[
  {"id":"newyork","name":"New York","V":[[120,336],[152,347],[180,336],[181,294],[118,268],[26,246],[15,234],[18,221],[112,200],[120,187],[40,177],[34,167],[96,158]],"n":22,"r":5,"mat":{"w":"#8A5A6E","d":"#54304E","trim":"#FFE9A0","roof":"#4A4668","cap":"flat","lit":0.85,"night":1,"th":9},"sq":["#6E6A8A","#5E5A7A","#4A4668"],"top":104,"lights":[[100,110],[90,130],[145,120],[165,155],[30,165],[185,170],[130,195]]},
  {"id":"parijs","name":"Paris","V":[[120,336],[152,347],[180,336],[181,294],[118,270],[40,256],[28,250],[28,204],[40,195],[150,189],[170,182],[158,174],[108,168],[98,158]],"n":22,"r":5,"mat":{"w":"#E0CFB4","d":"#A8957E","trim":"#FFFFFF","roof":"#4A5A78","cap":"mans","lit":0.9,"night":1,"h":3.8,"th":8},"sq":["#8A86A0","#7A7692","#66627E"],"top":109,"lights":[[95,118],[101,138],[89,150],[107,153],[98,100],[145,188],[60,180]]},
  {"id":"tokio","name":"Tokyo","V":[[120,336],[152,347],[180,336],[181,294],[112,266],[18,237],[186,225],[92,196],[99,158]],"n":22,"r":7,"mat":{"w":"#7A78A8","d":"#444274","trim":"#F57AAE","roof":"#2F4A5E","cap":"pyr","lit":0.9,"night":1,"h":3.8,"th":8,"blossom":1},"sq":["#5E5C80","#525074","#3C3A58"],"top":109,"lights":[[20,120],[40,100],[59,130],[150,280],[10,180],[165,235],[30,195]],"live":"petals"},
  {"id":"londen","name":"London","V":[[120,336],[152,347],[180,336],[181,294],[118,268],[26,246],[15,234],[24,222],[112,207],[177,192],[178,181],[110,170],[98,158]],"n":22,"r":5,"mat":{"w":"#A8604A","d":"#743E36","trim":"#F4EFE4","roof":"#5A6272","lit":0.5,"h":3.8,"th":8},"sq":["#B4AEA8","#A6A09A","#7E7874"],"top":99},
  {"id":"barcelona","name":"Barcelona","V":[[120,336],[152,347],[180,336],[181,294],[118,268],[26,246],[15,234],[18,221],[112,200],[120,187],[40,177],[34,167],[96,158]],"n":22,"r":5.4,"mat":{"w":"#E8C08A","d":"#B9844E","trim":"#FFFFFF","roof":"#C97A54","cap":"dome","lit":0,"win":"#5E3B28","palm":1},"sq":["#E8D4B4","#D9C09A","#B9966A"],"top":109},
  {"id":"berlijn","name":"Berlin","V":[[120,336],[152,347],[180,336],[181,294],[118,268],[26,246],[15,234],[112,211],[178,196],[180,182],[104,168],[98,158]],"n":22,"r":5,"mat":{"w":"#C4C8D0","d":"#8086A0","trim":"#F4EFF7","roof":"#4A8A74","cap":"flat","lit":0.75,"win":"#4A5A78","night":1,"h":3.8,"th":8},"sq":["#8A88A0","#7C7A92","#5C5A74"],"top":119,"lights":[[10,115],[30,130],[190,125],[150,250]]},
  {"id":"denhaag","name":"Den Haag","V":[[120,336],[152,347],[180,336],[181,294],[118,268],[26,246],[15,234],[112,211],[178,196],[180,182],[104,168],[98,158]],"n":22,"r":5,"mat":{"w":"#B9704A","d":"#8A4A34","trim":"#F4E2C4","roof":"#4A5A6A","lit":0.6},"sq":["#D9BC82","#C9A86A","#A8864E"],"top":109,"lights":[[22,175],[15,150]]},
  {"id":"rome","name":"Rome","V":[[120,336],[152,347],[180,336],[181,294],[118,272],[26,253],[14,245],[26,236],[102,228],[118,217],[178,198],[186,189],[172,180],[118,171],[108,160]],"n":22,"r":5,"mat":{"w":"#EBC890","d":"#B98A54","trim":"#FFF3D0","roof":"#C9603E","cap":"flat","lit":0.2,"win":"#6E4230","h":4.2,"step":2.6,"th":7},"sq":["#D9B98A","#CCAA78","#A07E54"],"top":119},
  {"id":"manchester","name":"Manchester","V":[[120,336],[152,347],[180,336],[181,294],[118,268],[26,246],[15,234],[18,221],[112,200],[120,187],[40,177],[34,167],[96,158]],"n":22,"r":5,"mat":{"w":"#A8553C","d":"#6A2C2C","trim":"#D9C2A4","roof":"#4A5060","lit":0.7,"night":1,"h":3.6},"sq":["#7A7682","#6C6874","#4E4A58"],"top":98,"lights":[[120,150],[165,125],[20,125],[60,260]],"live":"rain"},
  {"id":"alkmaar","name":"Alkmaar","V":[[120,336],[152,347],[180,336],[181,294],[118,268],[26,246],[15,234],[112,211],[178,196],[180,182],[104,168],[98,158]],"n":22,"r":5,"mat":{"w":"#A8553C","d":"#7A3A2C","trim":"#F4E2C4","roof":"#D9604A","lit":0,"win":"#3C2A2A"},"sq":["#C9A08A","#BC917A","#A87A66"],"top":104},
  {"id":"texel","name":"Texel","V":[[120,336],[152,347],[180,336],[181,294],[118,268],[26,246],[15,234],[18,221],[112,200],[120,187],[40,177],[34,167],[96,158]],"n":22,"r":5,"mat":{"w":"#F4EFF7","d":"#CFD8E0","trim":"#2F7D52","roof":"#D9604A","lit":0,"win":"#3C5A78","h":2.6,"th":5.4},"sq":["#D9C9A0","#CDBB8E","#5E8A3A"],"top":99},
  {"id":"zaandam","name":"Zaandam","V":[[120,336],[152,347],[180,336],[181,294],[118,268],[26,246],[15,234],[24,222],[112,207],[177,192],[178,181],[110,170],[98,158]],"n":22,"r":5,"mat":{"w":"#2F8A5A","d":"#1B5140","trim":"#FFFFFF","roof":"#D9604A","lit":0.12,"win":"#FFFFFF","h":2.6,"th":6},"sq":["#C98A6E","#BC7C60","#8A5A42"],"top":104},
  {"id":"mariahoeve","name":"Mariahoeve","V":[[120,336],[152,347],[180,336],[181,294],[118,268],[26,246],[15,234],[20,221],[88,204]],"n":15,"r":5.4,"mat":{"w":"#C98A5A","d":"#8A5A42","trim":"#F4EFF7","roof":"#3E8A4E","lit":0,"win":"#6E4C3C","h":2,"fence":1},"sq":["#C9C2BA","#BDB5AD","#7A9A5A"],"top":165,"tram":1}
];
const E='#16131F',PK='#EC3C85',BL='#13ADEC',W=195,HH=422;
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const poly=(g,p,c,s,lw)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();if(c){g.fillStyle=c;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}};
const H=(a,b)=>{let x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
const disc=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
const seg=(g,a,b,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='butt';g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()};
const pick=(a,k)=>a[Math.floor(H(k,77)*a.length)%a.length],LIT=['#FFF3B0','#FFF3B0','#F2C623','#F7B05A'];
const man=(g,x,y,c,h)=>{R(g,x-.2,y-3.4,1.8,3.4,c);R(g,x,y-4.8,1.4,1.4,'#E8B48A');if(h)R(g,x-.5,y-5.4,2.4,1,h)};
function tree(g,x,y,s,night=1){R(g,x-1,y-s*.25,2,s*.35,'#4A3040');const c=night?['#12352F','#1B5140','#2F7D52']:['#1F5A2E','#2E7D3E','#4FA35A'];
  [[0,-s*.6,s*.48],[-s*.06,-s*.68,s*.36],[-s*.14,-s*.78,s*.16]].forEach((q,i)=>{g.fillStyle=c[i];g.beginPath();g.arc(x+q[0],y+q[1],q[2],0,7);g.fill()})}
const palm=(g,x,y,s)=>{seg(g,[x,y],[x+s*.12,y-s*.75],'#6E4C2C',1.6);for(let i=0;i<6;i++){const a=-Math.PI+i*Math.PI/5;g.strokeStyle=i%2?'#2F7D52':'#1B5140';g.lineWidth=1.7;g.beginPath();g.moveTo(x+s*.12,y-s*.75);g.quadraticCurveTo(x+s*.12+Math.cos(a)*s*.3,y-s*.95+Math.sin(a)*s*.12,x+s*.12+Math.cos(a)*s*.5,y-s*.72+Math.abs(Math.cos(a))*s*.16);g.stroke()}};
const sakura=(g,x,y,s)=>{seg(g,[x,y],[x,y-s*.5],'#4A3040',1.5);[[0,-.8,.36],[-.3,-.62,.28],[.3,-.6,.28],[0,-.5,.26]].forEach(q=>disc(g,x+q[0]*s,y+q[1]*s,q[2]*s+.7,E));[[0,-.8,.36,'#F9B4CE'],[-.3,-.62,.28,'#F57AAE'],[.3,-.6,.28,'#F9B4CE'],[0,-.5,.26,'#F57AAE'],[-.1,-.88,.14,'#FFE4EE']].forEach(q=>disc(g,x+q[0]*s,y+q[1]*s,q[2]*s,q[3]))};
let glows=[];
function glow(g,x,y,r,c,a){const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,'rgba('+c+','+a+')');l.addColorStop(1,'rgba('+c+',0)');g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2)}
/* ---------- your ground: a closed bowl with an outer wall in the building style of the city ---------- */
const dim=(lv,f)=>{let d=2.4+lv*.72,h=.7+lv*.95;if(f){d=Math.min(d,2.4+lv*.3);h=Math.min(h,.7+lv*.32)}return{d,h,t:lv>=8&&!f?2.6:0}};
function venue(g,o,m,sq){const X=.6,Y=248,w=125.6,h=97.9,big=1,k=Math.min(w/86.6,h/67.5),OX=X+42.5*.866*k+(w-86.6*k)/2,OY=Y+29*k+(h-67.5*k)/2,P=(x,y,z=0)=>[OX+(x-y)*.866*k,OY+(x+y)*.5*k-z*k],st=o.st,n=dim(st[1]),ww=dim(st[0]),e=dim(st[2],1),s=dim(st[3],1),pri=o.pri||PK,sec=o.sec||BL,lw=big?.8:.6;
  const x0=-1-ww.d,xb=x0-ww.t-1,yb=-1-n.d-n.t-1,y0=-1-n.d,xr=41+e.d+.5,yf=27+s.d+.5,hh=m.h||3.4,Q=(x1,y1,x2,y2)=>[P(x1,y1),P(x2,y1),P(x2,y2),P(x1,y2)],ex=11,kx=52.7,ky=37.6;
  /* pavement with a kerb, in the stone of the town */poly(g,Q(xb-3.4,yb-3.4,kx+3.8,ky+1.3),sq[2],E,lw);const q=Q(xb-2.6,yb-2.6,kx+3,ky+.5);poly(g,q,sq[0]);g.save();g.beginPath();q.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();for(let a=-24;a<62;a+=3)for(let b=-24;b<48;b+=3)if(((a+b)/3)%2)poly(g,Q(a,b,a+3,b+3),sq[1]);
  /* its shadow falls on the street */g.globalAlpha=.3;poly(g,[P(x0,yf),P(xr,yf),P(xr,y0),P(xr+4.4,y0+1.5),P(xr+4.4,yf+2.4),P(x0+3,yf+2.4)],E);g.globalAlpha=1;g.restore();
  const L=o.lights,lh=8+L*1.9,light=(x,y,z=0)=>{const b=P(x,y,z),t=P(x,y,z+lh),lx=k*(1.7+L*.3);seg(g,b,t,E,Math.max(1.8,k*1.1));seg(g,b,t,'#8D8A96',Math.max(.8,k*.5));R(g,t[0]-lx-.8,t[1]-k*1.4-.8,lx*2+1.6,k*1.6+1.6,E);R(g,t[0]-lx,t[1]-k*1.4,lx*2,k*1.6,L>3?'#E8F6FF':'#FFF3B0');if(m.night)glows.push([t[0],t[1]-k*.6,k*(5+L*1.6)])};
  if(L)light(-6.5,-6.5);
  window.__iso(g,X,Y,w,h,Object.assign({},o,{lights:0,bar:0,shop:0,snack:0,bowl:1}),1200,false);
  /* the corner of the bowl */const sc=(lv,r)=>lv===0?(r%2?'#5E9A4C':'#6FA85A'):lv<=1?(r%2?'#7A5532':'#8A6238'):lv<=4?(r%2?'#8D8A96':'#77737F'):r%2?pri:sec,c=(a,za,b,zb,f)=>poly(g,[P(-.4,-1-n.d*a,za[0]),P(-1-ww.d*a,-.4,za[1]),P(-1-ww.d*b,-.4,zb[1]),P(-.4,-1-n.d*b,zb[0])],f,E,big?.5:.4),rows=Math.max(2,Math.round(2+Math.min(st[0],st[1])*.75)),z=t=>[.35+(n.h-.35)*t,.35+(ww.h-.35)*t];
  for(let r=0;r<rows;r++){c(r/rows,z(r/rows),(r+1)/rows,z((r+1)/rows),sc(Math.min(st[0],st[1]),r));if(st[0]>1)for(let i=0;i<4;i++){const t=(i+.5)/4,a=P(-.4,-1-n.d*(r+.5)/rows,z((r+.7)/rows)[0]),b=P(-1-ww.d*(r+.5)/rows,-.4,z((r+.7)/rows)[1]);R(g,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,1,1,H(r,i)>.5?'#F4EFF7':E)}}
  if(n.t&&ww.t){const T=(a,b,f)=>poly(g,[P(-.4,-1-n.d-n.t*a,n.h+3.25*a),P(-1-ww.d-ww.t*a,-.4,ww.h+3.25*a),P(-1-ww.d-ww.t*b,-.4,ww.h+3.25*b),P(-.4,-1-n.d-n.t*b,n.h+3.25*b)],f,E,.5);T(0,.34,sec);T(.34,.67,pri);T(.67,1,sec)}
  const rf=l=>l===3||l===4||l>=6;if(rf(st[0])&&rf(st[1])){const N=n.d+n.t,V=ww.d+ww.t,hn=n.h+n.t*1.25+.9+(st[1]>=10?.8:0),hw=ww.h+ww.t*1.25+.9+(st[0]>=10?.8:0);poly(g,[P(-.4,-1-N*.3,hn),P(-1-V*.3,-.4,hw),P(-1.5-V,-.4,hw+.45),P(-.4,-1.5-N,hn+.45)],Math.min(st[0],st[1])>=6?'#3A3350':'#4A4656',E,lw)}
  /* outer wall: arches, windows, a coping, the club colours */const wall=(A,B,c1,seed)=>{const len=Math.hypot(B[0]-A[0],B[1]-A[1]),at=(t,zz)=>P(A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,zz);poly(g,[at(0,0),at(1,0),at(1,hh),at(0,hh)],c1,E,lw);const N=Math.round(len/(m.step||(big?3:4.4)));if(!m.fence)for(let i=0;i<N;i++){const t=(i+.5)/N,u=.27/N,lit=H(i,seed)<(m.lit==null?.3:m.lit);poly(g,[at(t-u,.2),at(t+u,.2),at(t+u,hh*.6),at(t,hh*.74),at(t-u,hh*.6)],lit?pick(LIT,i+seed):m.win||'#2A2440')}else for(let i=0;i<N*2;i++)seg(g,at(i/N/2,0),at(i/N/2,hh),m.win||E,.5);
    seg(g,at(0,hh),at(1,hh),m.trim||'#F4EFF7',big?1.4:1);if(big)for(let i=1;i<4;i++){const t=i/4,u=.016;poly(g,[at(t-u,hh*.95),at(t+u,hh*.95),at(t+u,hh*.12),at(t-u,hh*.12)],i%2?pri:sec,E,.4)}};
  wall([x0,yf],[xr,yf],m.w,3);wall([xr,yf],[xr,y0],m.d,8);
  const tur=(x,y,tw,th)=>{const p=P(x,y),a=tw*k,b=th*k;R(g,p[0]-a/2-.7,p[1]-b-.7,a+1.4,b+1.9,E);R(g,p[0]-a/2,p[1]-b,a,b+.6,m.w);R(g,p[0]+a*.1,p[1]-b,a*.4,b+.6,m.d);R(g,p[0]-a/2-.4,p[1]-b,a+.8,Math.max(.8,k*.5),m.trim||'#F4EFF7');R(g,p[0]-a*.18,p[1]-b*.66,a*.3,b*.3,m.lit===0?m.win||'#2A2440':'#FFF3B0');const t=p[1]-b,r=m.roof||'#4A5A6A';
    if(m.cap==='dome'){g.fillStyle=E;g.beginPath();g.ellipse(p[0],t,a*.56+.6,a*.62+.6,0,Math.PI,0);g.fill();g.fillStyle=r;g.beginPath();g.ellipse(p[0],t,a*.56,a*.62,0,Math.PI,0);g.fill()}else if(m.cap==='mans')poly(g,[[p[0]-a*.6,t],[p[0]-a*.36,t-a*.8],[p[0]+a*.36,t-a*.8],[p[0]+a*.6,t]],r,E,lw);else if(m.cap==='flat')R(g,p[0]-a*.66,t-k*.8,a*1.32,k*.9,E);else poly(g,[[p[0]-a*.64,t],[p[0],t-a*1.15],[p[0]+a*.64,t]],r,E,lw);
    if(big){const f=t-(m.cap==='flat'?0:a*(m.cap==='mans'?.8:m.cap==='dome'?.6:1.1));seg(g,[p[0],f],[p[0],f-5],E,.8);poly(g,[[p[0],f-5],[p[0]+4.4,f-3.8],[p[0],f-2.4]],(x+y)%2>1?sec:pri,E,.4)}};
  const tw=m.tw||4.2,th=m.th||7;if(!m.fence||m.th){tur(x0,yf,tw,th);tur(xr,y0,tw,th);if(L){light(x0,yf-3.5,2);light(xr-3.5,y0,2)}tur(xr,yf,tw*1.25,th*1.1)}else if(L){light(x0,yf);light(xr,y0)}
  if(big){/* the gate and the kiosks on the square */const box=(x,y,w,d,h,c,rf)=>{poly(g,[P(x,y+d),P(x+w,y+d),P(x+w,y+d,h),P(x,y+d,h)],c[0],E,.8);poly(g,[P(x+w,y),P(x+w,y+d),P(x+w,y+d,h),P(x+w,y,h)],c[1],E,.8);poly(g,[P(x,y,h),P(x+w,y,h),P(x+w,y+d,h),P(x,y+d,h)],rf,E,.8);poly(g,[P(x+.6,y+d,.3),P(x+w-.6,y+d,.3),P(x+w-.6,y+d,h*.6),P(x+.6,y+d,h*.6)],'#FFF3B0')};
    poly(g,[P(xr,16),P(xr,22),P(xr,22,hh*1.5),P(xr,19,hh*1.9),P(xr,16,hh*1.5)],pri,E,.8);poly(g,[P(xr,17.3),P(xr,20.7),P(xr,20.7,hh*.9),P(xr,19,hh*1.2),P(xr,17.3,hh*.9)],'#FFF3B0',E,.6);
    if(o.shop)box(xr+3.6,1,4+o.shop*.4,5,2.4+o.shop*.35,[m.w,m.d],pri);if(o.bar)box(xr+3.6,8.5,4+o.bar*.4,5,2.1+o.bar*.35,[m.w,m.d],sec);if(o.snack)box(8,yf+1.4,4+o.snack*.5,2.6,1.8+o.snack*.25,[m.w,m.d],'#F2C623');
    for(let i=0;i<Math.round(4+18*o.fill);i++){const a=H(i,81),p=i%3?P(xr+3+H(i,82)*6,16+a*14):P(6+a*30,yf+2+H(i,82)*2);man(g,p[0],p[1],pick([pri,sec,'#F4EFF7'],i))}
    [[-8,3.4],[4,3.4],[16,3.4],[28,3.4]].forEach(q=>{const p=P(q[0],yf+q[1]);if(m.palm)palm(g,p[0],p[1]+1,12);else if(m.blossom)sakura(g,p[0],p[1]+1.6,10);else tree(g,p[0],p[1]+1.6,8,0)});
}
  return P}
/* small canvases that become pictures */
const sheet={};
function pic(key,w,h,f,s){s=s||4;const id=key+w+'x'+h;if(!sheet[id]){const c=document.createElement('canvas');c.width=w*s;c.height=h*s;const g=c.getContext('2d');g.scale(s,s);f(g);sheet[id]=c.toDataURL()}return sheet[id]}
const isLight=c=>{const m=/^#(..)(..)(..)$/.exec(c)||[0,'80','80','80'];return .3*parseInt(m[1],16)+.59*parseInt(m[2],16)+.11*parseInt(m[3],16)>150};
function busPic(c){return pic('bus'+c,35,20,g=>{R(g,1,3,32,13,E);R(g,2,4,30,11,c[0]);R(g,2,4,30,1,'rgba(255,255,255,.35)');R(g,2,11,30,2,c[1]);for(let i=0;i<4;i++){R(g,4+i*6,6,5,4,E);R(g,5+i*6,6,4,3,'#62CDF5')}R(g,28,6,4,5,'#CDEFFC');R(g,31,12,1,2,'#FFF3B0');R(g,8,1,12,2,E);R(g,9,1,10,1,'#D7DCE2');R(g,6,0,3,2,c[1]);[[9,16],[25,16]].forEach(q=>{disc(g,q[0],q[1],3.5,E);disc(g,q[0],q[1],2,'#F4EFF7');R(g,q[0]-.5,q[1]-.5,1,1,PK)})})}
function tramPic(){return pic('tram',35,20,g=>{const y=5;R(g,0,y,35,12,E);R(g,1,y+1,33,5,'#F2C623');R(g,1,y+6,33,4,'#D9302E');R(g,1,y+9,33,1,'#A8242A');R(g,17,y,1,12,E);[2,6,13,19,27,31].forEach((x,i)=>R(g,x,y+2,3,3,i===5?'#CDEFFC':'#2F4A6A'));[10,23].forEach(x=>{R(g,x,y+2,2,8,'#F4EFF7');R(g,x,y+3,2,3,'#2F4A6A')});R(g,28,y-3,6,4,E);R(g,29,y-2,4,2,'#F4EFF7');[4,12,21,29].forEach(x=>{R(g,x,y+12,3,2,E);R(g,x+1,y+12,1,1,'#8D8A96')});seg(g,[8,y],[11,y-4],E,1);seg(g,[11,y-4],[14,y],E,1);R(g,33,y+7,1,1,'#FFF3B0')})}
const ride=(lv,c)=>CITIES[lv].tram?tramPic():busPic(c);
function badgePic(c){return pic('badge'+c,34,40,g=>{const sh=k=>[[2+k,2+k],[32-k,2+k],[32-k,22],[28-k*.7,31-k*.5],[17,38-k*1.2],[6+k*.7,31-k*.5],[2+k,22]];poly(g,sh(0),E,E,2.5);poly(g,sh(1),'#F4EFF7');g.save();g.beginPath();sh(2.6).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.clip();R(g,0,0,17,40,c[0]);R(g,17,0,17,40,c[1]);R(g,0,0,34,9,E);g.restore();  [9,17,25].forEach(x=>poly(g,[0,1,2,3,4,5,6,7,8,9].map(i=>{const r=i%2?1:2.6,a=i*.628-1.57;return [x+Math.cos(a)*r,6.6+Math.sin(a)*r]}),'#F2C623'));
  disc(g,17,21,9,E);disc(g,17,21,8,'#F4EFF7');const pn=(x,y,r)=>poly(g,[0,1,2,3,4].map(i=>[x+Math.cos(i*1.2566-1.57)*r,y+Math.sin(i*1.2566-1.57)*r]),E);pn(17,21,3.2);[0,1,2,3,4].forEach(i=>{const a=i*1.2566-1.57;poly(g,[[17+Math.cos(a-.3)*8,21+Math.sin(a-.3)*8],[17+Math.cos(a)*5.8,21+Math.sin(a)*5.8],[17+Math.cos(a+.3)*8,21+Math.sin(a+.3)*8]],E)})})}
function icon(k,c){return pic('ic'+k+c,21,21,g=>{
  if(k==='season'){R(g,1,3,18,16,E);R(g,2,4,16,14,'#F4EFF7');R(g,2,4,16,4,PK);R(g,5,1,2,5,E);R(g,13,1,2,5,E);for(let y=0;y<3;y++)for(let x=0;x<4;x++)R(g,4+x*3+(x>1?1:0),10+y*3,2,2,y*4+x<4?'#3DDC84':y*4+x===4?PK:'#B7AECB')}
  else if(k==='gear'){g.fillStyle=E;for(let i=0;i<8;i++){g.save();g.translate(10,10);g.rotate(i*Math.PI/4);g.fillRect(-3,-10,6,6);g.restore()}g.beginPath();g.arc(10,10,8,0,7);g.fill();g.fillStyle='#B7AECB';for(let i=0;i<8;i++){g.save();g.translate(10,10);g.rotate(i*Math.PI/4);g.fillRect(-2,-9,4,5);g.restore()}g.beginPath();g.arc(10,10,7,0,7);g.fill();g.fillStyle=E;g.beginPath();g.arc(10,10,3.4,0,7);g.fill()}
  else if(k==='coin'){g.fillStyle=E;g.beginPath();g.arc(10,10,9.5,0,7);g.fill();g.fillStyle='#F2C623';g.beginPath();g.arc(10,10,8,0,7);g.fill();g.strokeStyle='#8A6238';g.lineWidth=1;g.beginPath();g.arc(10,10,6,0,7);g.stroke();R(g,9,6,2,8,'#8A6238');R(g,5,5,2,2,'#FFF3B0')}
  else if(k==='complex'){g.fillStyle=E;g.beginPath();g.ellipse(10,11,10,7.5,0,0,7);g.fill();g.fillStyle=c[0];g.beginPath();g.ellipse(10,11,8.8,6.3,0,0,7);g.fill();g.fillStyle=c[1];g.beginPath();g.ellipse(10,11,7,4.8,0,0,7);g.fill();g.fillStyle='#33964F';g.beginPath();g.ellipse(10,11,5,3,0,0,7);g.fill();R(g,9.5,8,1,6,'#F4EFF7');[[1,4],[18,4]].forEach(q=>{R(g,q[0],q[1],1,6,E);R(g,q[0]-1,q[1]-2,3,3,'#FFF3B0')})}
  else if(k==='city'){R(g,1,9,6,11,E);R(g,2,10,4,10,c[1]);R(g,6,3,8,17,E);R(g,7,4,6,16,c[0]);R(g,13,7,7,13,E);R(g,14,8,5,12,'#F4EFF7');[[3,12],[3,15],[8,6],[11,6],[8,9],[11,9],[8,12],[11,12],[15,10],[17,13],[15,16]].forEach(q=>R(g,q[0],q[1],1.6,1.6,'#16131F'));R(g,0,19,21,2,E)}
})}
/* the club colours across the top, in facets */
function facets(c){return pic('fac'+c,195,31,g=>{const mix=(h,t,a)=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return 'rgb('+v.map(x=>Math.round(x+(t-x)*a)).join(',')+')'};for(let i=0;i<16;i++){const x=i*13-4,b=c[i%2],h=24+H(i,3)*5;poly(g,[[x,0],[x+13,0],[x+13,h],[x,24+H(i-1,3)*5]],b);poly(g,[[x,0],[x+13,0],[x+(i%3)*5,14]],mix(b,255,.28));poly(g,[[x+13,8+i%4*3],[x+13,h],[x,24+H(i-1,3)*5]],mix(b,0,.28))}g.strokeStyle=E;g.lineWidth=2;g.beginPath();for(let i=0;i<17;i++)g.lineTo(i*13-4,24+H(i-1,3)*5);g.stroke()})}

/* ---------- the road ---------- */
const S0=26.4; /* the first five matches lie at the same place in every city, the rest is spread evenly */
function track(V){const d=[0];for(let i=1;i<V.length;i++)d.push(d[i-1]+Math.hypot(V[i][0]-V[i-1][0],V[i][1]-V[i-1][1]));const L=d[d.length-1];
  return {L:L,at:l=>{l=Math.max(0,Math.min(L,l));let i=1;while(i<d.length-1&&d[i]<l)i++;const u=(l-d[i-1])/(d[i]-d[i-1]||1);return [V[i-1][0]+(V[i][0]-V[i-1][0])*u,V[i-1][1]+(V[i][1]-V[i-1][1])*u]},corners:d}}
function where(T,n,i){return i<5?i*S0:S0*4+(i-4)*(T.L-S0*4)/(n-5)}

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function html(o){
  const C=CITIES[o.lv],T=track(C.V),n=o.nodes.length||C.n;let h='';
  const put=p=>'left:calc(var(--cs)*'+p[0].toFixed(1)+'px);top:calc(var(--cs)*'+p[1].toFixed(1)+'px)';
  for(let i=o.nodes.length-1;i>=0;i--){const q=o.nodes[i],now=i===o.cur&&!o.cup;
    h+='<button type="button" class="cy-n'+(q.k?' '+q.k:'')+(now?' now':'')+'" data-cyn="'+i+'" aria-label="'+esc(q.t)+(now?', next match':'')+'" style="'+put(T.at(where(T,n,i)))+'">'+(q.k?q.k.toUpperCase():i+1)+'</button>'}
  if(o.cup)h+='<button type="button" class="cy-n now cup" data-cyn="next" aria-label="Next: cup match" style="'+put(T.at(stop(T,n,o)))+'">CUP</button>';
  h+=(C.lights||[]).map((p,i)=>'<i class="cy-l" aria-hidden="true" style="'+put(p)+';animation-delay:'+(i*.43).toFixed(2)+'s'+(i%3?'':';background:#F57AAE')+'"></i>').join('');
  return '<div class="cy" data-lv="'+o.lv+'"><canvas class="cy-cv" role="img" aria-label="'+esc(C.name)+', the city of the '+esc(o.league)+'. Your ground stands at the bottom left."></canvas><div class="cy-in">'
    +(o.peek?'':'<button type="button" class="cy-st" data-tab="town" aria-label="Your ground, go to the club complex"></button>'+h+'<img class="cy-bus" alt="" src="'+ride(o.lv,o.ground.cols)+'">')+'</div>'
    +(o.peek?'':'<span class="cy-tag you">'+esc(o.stadium)+'</span>'+(o.opp?'<button type="button" class="cy-tag opp" data-cyn="next">'+(o.cup?'<em>CUP</em> ':'<em>'+(o.cur<n?o.cur+1:'+')+'</em> ')+(o.opp.length>13&&/ /.test(o.opp)?'<span class="fn">'+esc(o.opp.replace(/ .*/,''))+' </span>'+esc(o.opp.replace(/^\S+ /,'')):esc(o.opp))+'</button>':''))
    +'<div class="cy-pop" role="status" hidden></div></div>';
}
/* where the bus waits: at the next match, or for a cup match halfway to it */
function stop(T,n,o){const a=o.cur>0?where(T,n,o.cur-1):-8,b=o.cur<n?where(T,n,o.cur):T.L;return o.cup?(o.cur>0?(a+b)/2:S0*.5):b}

let live=null;
function mount(el,o){
  if(live)live.end();if(!el)return;
  const C=CITIES[o.lv],cv=el.querySelector('.cy-cv'),inn=el.querySelector('.cy-in'),bus=el.querySelector('.cy-bus'),pop=el.querySelector('.cy-pop'),T=track(C.V),n=o.nodes.length||C.n;
  const img=new Image(),me={on:true};live=me;let raf=0,cs=2,y0=80,ox=0,base=null,anim=null,wide=0;
  me.end=()=>{me.on=false;cancelAnimationFrame(raf);if(anim)anim.cancel();if(ro)ro.disconnect();if(live===me)live=null};
  const calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paintBase(){
    /* city, travelled road, your ground, the houses in front */
    const c=document.createElement('canvas');c.width=W;c.height=HH;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
    if(img.complete&&img.naturalWidth)g.drawImage(img,0,0,W,HH,0,0,W,HH);else{R(g,0,0,W,HH,'#2A2440')}
    if(!o.peek){
      const w=document.createElement('canvas');w.width=W;w.height=HH;const q=w.getContext('2d'),to=stop(T,n,o);q.fillStyle=PK;if(o.cur>0||o.cup)for(let l=0;l<=to;l+=.8){const p=T.at(l);q.beginPath();q.ellipse(p[0],p[1],C.r,C.r*.74,0,0,7);q.fill()}
      g.globalAlpha=.5;g.drawImage(w,0,0);g.globalAlpha=1;
      const G=ground(o,C);g.drawImage(G.c,0,G.y);G.glows.forEach(z=>glow(g,z[0],z[1],z[2],'255,250,215',.42));
      if(img.complete&&img.naturalWidth)g.drawImage(img,0,HH,W,HH,0,0,W,HH);
    }
    base=c;
  }
  function fit(){
    const b=el.getBoundingClientRect(),w=Math.max(60,b.width),h=Math.max(60,b.height),d=Math.min(3,window.devicePixelRatio||1),sm=w<600&&h/w<1.56,rows=290; /* a short screen shows the whole height, with slim signs under the road */
    cs=Math.min(w/W,h/rows);const seen=Math.min(HH,h/cs),low=Math.min(386,374+Math.max(0,seen-rows)*.5);y0=Math.max(0,Math.min(HH-seen,low-seen));ox=(w-W*cs)/2;wide=w;el.classList.toggle('sm',sm);
    cv.width=Math.round(w*d);cv.height=Math.round(h*d);cv.style.width=w+'px';cv.style.height=h+'px';
    inn.style.setProperty('--cs',cs);inn.style.transform='translate('+ox+'px,'+(-y0*cs)+'px)';el.style.setProperty('--ox',Math.max(0,ox)+'px');
    draw(0);drive();
  }
  function draw(ts){
    const g=cv.getContext('2d'),d=cv.width/wide,h=cv.height/d;if(!base)return;g.setTransform(d,0,0,d,0,0);g.imageSmoothingEnabled=false;
    if(ox>1){/* wider than the city: the same city, dark, fills the sides */const k=wide/W;g.drawImage(base,0,y0+(h/cs-h/k)*.35,W,h/k,0,0,wide,h);g.fillStyle='rgba(16,13,26,.72)';g.fillRect(0,0,wide,h);g.fillStyle=E;g.fillRect(ox-3,0,W*cs+6,h)}
    g.drawImage(base,0,y0,W,h/cs,ox,0,W*cs,h);
    if(C.live){g.save();g.beginPath();g.rect(ox,0,W*cs,h);g.clip();g.translate(ox,-y0*cs);g.scale(cs,cs);const t=ts/1000;
      if(C.live==='rain')for(let i=0;i<120;i++){const L=4+H(i,93)*3,v=150+H(i,94)*70,y=70+(H(i,92)*310+t*v)%310,x=(H(i,91)*230-t*v*.34+4000)%230-10;seg(g,[x,y],[x-L*.34,y+L],'rgba(201,214,232,.5)',.7)}
      else for(let i=0;i<34;i++){const y=85+(H(i,72)*285+t*(7+H(i,73)*6))%285,x=(H(i,71)*210+t*(4+H(i,74)*5)+Math.sin(t+i)*4)%210-6;R(g,x,y,1.4,1,i%2?'#F9B4CE':'#FFE4EE')}
      g.restore()}
  }
  let last=0;function tick(ts){if(!me.on||!el.isConnected){me.end();return}if(ts-last>66){last=ts;draw(ts)}raf=requestAnimationFrame(tick)}
  /* the bus drives the last stretch of your season, waits at the next match and starts again */
  function frames(from,to){const L=[];for(let l=from;l<to;l+=6)L.push(l);T.corners.forEach(c=>{if(c>from&&c<to)L.push(c)});L.push(to);L.sort((a,b)=>a-b);return L.map((l,i)=>{const p=T.at(l),q=T.at(Math.min(to,l+4)),z=T.at(Math.max(from,l-4)),f=(q[0]-z[0])<-.6?-1:1;return {l:l,p:p,f:f}})}
  function css(p,f){return 'translate('+((p[0]-14)*cs)+'px,'+((p[1]-21)*cs)+'px) scaleX('+f+')'}
  function drive(){
    if(!bus)return;if(anim){anim.cancel();anim=null}
    const to=Math.max(0,stop(T,n,o)-(o.cur<n||o.cup?17:0)),from=Math.max(0,to-170),F=frames(from,Math.max(from+.1,to)),end=F[F.length-1];
    bus.style.transform=css(end.p,1);if(calm||!bus.animate||to-from<8)return;
    const run=(to-from)/42*1000,tot=run+5200,k=[];F.forEach((q,i)=>{const at=(q.l-from)/(to-from)*run/tot;if(i&&F[i-1].f!==q.f)k.push({offset:Math.max(0,at-.0005),transform:css(q.p,F[i-1].f)});k.push({offset:Math.min(1,at),transform:css(q.p,q.f)})});k.push({offset:1,transform:css(end.p,end.f)});
    try{anim=bus.animate(k,{duration:tot,iterations:Infinity})}catch(e){}
  }
  /* tap a match for its details */
  me.tell=i=>{const x=i==='next'?{h:o.info}:o.nodes[+i];if(!x||pop.dataset.i===String(i)&&!pop.hidden){pop.hidden=true;return}pop.dataset.i=i;pop.innerHTML=+i===o.cur&&!o.cup?o.info:x.h||'<b>'+esc(x.t)+'</b><span>'+(x.s||'')+'</span>';pop.hidden=false};
  el.addEventListener('click',e=>{const b=e.target.closest('[data-cyn]');if(b){me.tell(b.dataset.cyn);return}if(!e.target.closest('.cy-pop'))pop.hidden=true});
  /* off to the match: the bus drives up to the ground */
  me.leave=done=>{if(!bus||calm||!bus.animate||o.peek||o.cur>=n&&!o.cup){done();return}if(anim)anim.cancel();const to=stop(T,n,o),a=T.at(Math.max(0,to-17)),b=T.at(to);let ok=false;const go=()=>{if(!ok){ok=true;done()}};bus.animate([{transform:css(a,1)},{transform:css(b,1)+' scale(.5)'}],{duration:480,fill:'forwards',easing:'ease-in'});setTimeout(go,460)};
  me.repaint=()=>{paintBase();draw(0)};
  const ro=window.ResizeObserver?new ResizeObserver(()=>{if(me.on)fit()}):null;
  img.onload=()=>{if(me.on){paintBase();draw(0)}};img.src='img/city/'+C.id+'.png';
  paintBase();fit();if(ro)ro.observe(el);if(C.live&&!calm)raf=requestAnimationFrame(tick);
}
/* your ground in the size of the picture, as pixels */
let kept={};
function ground(o,C){
  const key=JSON.stringify([o.lv,o.ground]);if(kept.key===key)return kept;
  const S=4,Y=205,h=170,c=document.createElement('canvas');c.width=W*S;c.height=h*S;const g=c.getContext('2d',{willReadFrequently:true});g.scale(S,S);g.translate(0,-Y);glows=[];
  venue(g,o.ground,C.mat,C.sq);
  const a=g.getImageData(0,0,W*S,h*S).data,out=document.createElement('canvas');out.width=W;out.height=h;const q=out.getContext('2d'),d=q.createImageData(W,h);
  for(let y=0;y<h;y++)for(let x=0;x<W;x++){let r=0,v=0,b=0,z=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const k=((y*S+j)*W*S+x*S+i)*4,t=a[k+3];r+=a[k]*t;v+=a[k+1]*t;b+=a[k+2]*t;z+=t}const k=(y*W+x)*4;if(z>S*S*110){d.data[k]=Math.round(r/z/6)*6;d.data[k+1]=Math.round(v/z/6)*6;d.data[k+2]=Math.round(b/z/6)*6;d.data[k+3]=255}}
  q.putImageData(d,0,0);kept={key:key,c:out,y:Y,glows:glows};return kept;
}
window.MBCity={cities:CITIES,html:html,mount:mount,leave:done=>live?live.leave(done):done(),badge:badgePic,icon:icon,ride:ride,facets:facets,light:isLight,strip:lv=>({src:'img/city/'+CITIES[lv].id+'.png',top:CITIES[lv].top,name:CITIES[lv].name})};
if(window.__careerRedraw)window.__careerRedraw();
})();
