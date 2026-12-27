(()=>{
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const poly=(g,p,c,s,lw)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();if(c){g.fillStyle=c;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw||1;g.stroke()}};
const H=(a,b)=>{let x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
const E='#16131F',PK='#EC3C85',BL='#13ADEC';
const spec=(o)=>Object.assign({st:[8,7,6,5],lights:5,bar:3,shop:3,snack:3,boxes:0,pri:PK,sec:BL,fan:{flags:1,banner:1},fill:.95,name:''},o||{});
const stad=(g,x,y,w,h,o)=>X.drawIsoStadium(g,x,y,w,h,spec(o),1200,false);
/* sky with sunset bands, stars, moon */
function sky(g,W,h,o={}){
  const cols=o.cols||['#16131F','#1B1630','#241A40','#33204F','#4A2560','#6E2A6C','#A03079','#EC3C85'];
  const n=cols.length;for(let i=0;i<n;i++){const y0=Math.round(h*Math.pow(i/n,.8)),y1=Math.round(h*Math.pow((i+1)/n,.8));R(g,0,y0,W,y1-y0+1,cols[i]);
    if(i)for(let x=0;x<W;x+=2)R(g,x+(i%2),y0-1,1,1,cols[i])}
  for(let i=0;i<W*h/260;i++){const x=Math.floor(H(i,1)*W),y=Math.floor(H(i,2)*h*.62);R(g,x,y,1,1,H(i,3)>.6?'#F4EFF7':H(i,3)>.3?'#62CDF5':'#F57AAE');if(H(i,4)>.93){R(g,x-1,y,3,1,'#F4EFF7');R(g,x,y-1,1,3,'#F4EFF7')}}
}
function skyline(g,W,base,o={}){let x=0,i=o.seed||0;while(x<W){const w=8+Math.floor(H(i,5)*12),h=(o.h||18)+Math.floor(H(i,6)*(o.v||26));R(g,x,base-h,w,h,o.c||'#1E1833');if(H(i,9)>.7)R(g,x+Math.floor(w/2),base-h-5,1,5,o.c||'#1E1833');
  for(let yy=base-h+3;yy<base-3;yy+=4)for(let xx=x+2;xx<x+w-2;xx+=3)if(H(xx,yy)>.62)R(g,xx,yy,1,2,H(xx,yy+1)>.7?'#F57AAE':H(xx,yy+1)>.4?'#FFF3B0':'#127AA5');x+=w+(H(i,7)>.6?2:0);i++}}
function tree(g,x,y,s,night=1){R(g,x-1,y-s*.25,2,s*.35,'#4A3040');const c=night?['#12352F','#1B5140','#2F7D52']:['#1F5A2E','#2E7D3E','#4FA35A'];
  [[0,-s*.6,s*.48],[-s*.06,-s*.68,s*.36],[-s*.14,-s*.78,s*.16]].forEach((q,i)=>{g.fillStyle=c[i];g.beginPath();g.arc(x+q[0],y+q[1],q[2],0,7);g.fill()})}
/* the players' bus, side view, faces right; dartboards for wheels, a dart on the roof. 92 x 46 */
function bus(g,ph=0){
  R(g,2,8,88,30,E);R(g,3,9,86,28,PK);R(g,3,9,86,2,'#F57AAE');R(g,3,28,86,4,BL);R(g,3,32,86,1,'#62CDF5');R(g,3,33,86,4,'#B6205F');
  /* roof box and dart */
  R(g,12,5,30,4,E);R(g,13,6,28,3,'#B6205F');
  R(g,46,4,26,3,E);R(g,48,5,20,1,'#D7DCE2');R(g,72,5,4,1,'#D7DCE2');poly(g,[[47,5],[41,0],[45,0],[51,4]],BL,E,.8);poly(g,[[47,6],[41,9],[46,9],[51,6]],PK,E,.8);
  /* windows with players */
  for(let i=0;i<5;i++){const x=6+i*13;R(g,x,12,12,13,E);R(g,x+1,13,10,11,'#1E3A5C');R(g,x+1,13,10,2,'#62CDF5');
    const sk=['#E8B48A','#8A5A3C','#F1C9A5','#C98A5E','#5E3B28'][i],hr=['#3A2418','#16131F','#F2C623','#16131F','#16131F'][i];
    R(g,x+4,17,5,5,sk);R(g,x+4,16,5,2,hr);R(g,x+7,19,1,1,E);R(g,x+3,22,7,2,PK);R(g,x+5,22,2,2,'#F4EFF7')}
  R(g,71,12,17,15,E);R(g,72,13,16,13,'#62CDF5');R(g,73,14,3,11,'#CDEFFC');R(g,80,17,5,5,'#E8B48A');R(g,79,15,7,2,E);R(g,79,22,7,4,'#3A3350');
  R(g,86,31,3,3,'#FFF3B0');R(g,2,31,2,3,'#E5484D');R(g,80,27,1,9,E);
  /* wheels */
  [[20,38],[72,38]].forEach(q=>{g.fillStyle=E;g.beginPath();g.arc(q[0],q[1],8,0,7);g.fill();X.drawMiniBoard(g,q[0],q[1],7.2,ph)});
}
/* small bus for maps, 34 x 20 */
function miniBus(g){R(g,1,3,32,13,E);R(g,2,4,30,11,PK);R(g,2,4,30,1,'#F57AAE');R(g,2,11,30,2,BL);for(let i=0;i<4;i++){R(g,4+i*6,6,5,4,E);R(g,5+i*6,6,4,3,'#62CDF5')}R(g,28,6,4,5,'#CDEFFC');R(g,31,12,1,2,'#FFF3B0');
  R(g,8,1,12,2,E);R(g,9,1,10,1,'#D7DCE2');R(g,6,0,3,2,BL);
  [[9,16],[25,16]].forEach(q=>{g.fillStyle=E;g.beginPath();g.arc(q[0],q[1],3.5,0,7);g.fill();g.fillStyle='#F4EFF7';g.beginPath();g.arc(q[0],q[1],2,0,7);g.fill();R(g,q[0]-.5,q[1]-.5,1,1,PK)})}
/* a glowing isometric pad */
function pad(g,cx,cy,w,c,c2){const h=w/2,t=5;poly(g,[[cx-w/2,cy],[cx,cy+h/2],[cx,cy+h/2+t],[cx-w/2,cy+t]],'#2A2440',E,1);poly(g,[[cx+w/2,cy],[cx,cy+h/2],[cx,cy+h/2+t],[cx+w/2,cy+t]],'#1D1830',E,1);
  poly(g,[[cx-w/2,cy],[cx,cy-h/2],[cx+w/2,cy],[cx,cy+h/2]],c,E,1);const k=.8;poly(g,[[cx-w/2*k,cy],[cx,cy-h/2*k],[cx+w/2*k,cy],[cx,cy+h/2*k]],'#231E33',c2,1);}
const S={};
/* A: the club grounds at dusk, 195 x 422 */
S.grounds=g=>{const W=195,HH=422;sky(g,W,92);skyline(g,W,92,{h:12,v:26});
  R(g,0,90,W,HH-90,'#235F49');
  /* isometric lawn tiles */
  for(let a=-30;a<60;a++)for(let b=-30;b<60;b++){if((a+b)%2)continue;const x=97+(a-b)*10,y=90+(a+b)*5;if(y<88||x<-12||x>W+12||y>HH+8)continue;poly(g,[[x,Math.max(90,y-5)],[x+10,Math.max(90,y)],[x,y+5],[x-10,Math.max(90,y)]],'#276A50')}
  R(g,0,90,W,2,E);for(let i=0;i<16;i++)tree(g,i*13+2,99+(i%3)*2,15);
  const P=(x,y)=>[97+(x-y)*1,252+(x+y)*.5];
  const road=(x0,y0,x1,y1,c='#8E7FA8',e='#4A4262')=>{const q=[P(x0,y0),P(x1,y0),P(x1,y1),P(x0,y1)];poly(g,q.map(z=>[z[0],z[1]+2]),e);poly(g,q,c)};
  /* paths */
  road(-130,-8,130,8);road(-8,-130,8,130);
  stad(g,-34,66,268,176);
  /* pads */
  const pads=[[45,238,PK,'#F57AAE'],[150,238,BL,'#62CDF5'],[45,300,'#F2C623','#FFF3B0'],[150,300,BL,'#62CDF5'],[97,268,PK,'#F57AAE']];
  pads.forEach(p=>pad(g,p[0],p[1],62,p[2],p[3]));
  /* the parking lot */
  R(g,0,336,W,86,E);R(g,0,338,W,84,'#3A3350');for(let i=0;i<W;i+=1)if(H(i,3)>.8)R(g,i,342+Math.floor(H(i,8)*70),2,1,'#4A4262');
  R(g,0,336,W,2,'#8D8A96');R(g,0,340,W,2,'#231E33');
  for(let i=0;i<9;i++)R(g,i*24+4,384,14,2,'#F2C623');
  [[8,330],[187,330],[8,212],[187,212]].forEach(q=>{R(g,q[0]-1,q[1]-26,2,32,E);R(g,q[0]-4,q[1]-30,8,5,E);R(g,q[0]-3,q[1]-29,6,3,'#FFF3B0');const l=g.createRadialGradient(q[0],q[1]-27,1,q[0],q[1]-27,20);l.addColorStop(0,'rgba(255,243,176,.35)');l.addColorStop(1,'rgba(255,243,176,0)');g.fillStyle=l;g.fillRect(q[0]-20,q[1]-47,40,40)});
  [[8,262,15],[187,266,16],[5,284,14],[190,290,14],[20,326,15],[175,328,15],[97,330,13],[74,328,11],[121,329,11]].forEach(q=>tree(g,...q));
};
/* B: the high street, 640 wide */
S.street=g=>{const W=640,B=318;sky(g,W,210);
  g.fillStyle='#F4EFF7';g.beginPath();g.arc(118,70,17,0,7);g.fill();X.drawMiniBoard(g,118,70,15.5,.2);
  skyline(g,W,232,{h:44,v:70,c:'#221A3C'});skyline(g,W,250,{h:22,v:40,c:'#1A1530',seed:40});R(g,0,248,W,80,'#1A1530');
  /* the stadium looms in the middle */
  stad(g,166,54,318,214);
  R(g,0,246,W,80,'#1E1833');for(let i=0;i<60;i++)tree(g,i*11,258,16);
  /* pavement and road */
  R(g,0,B,W,16,'#6E628C');R(g,0,B,W,2,'#B7AECB');for(let i=0;i<W;i+=16)R(g,i,B+2,1,14,'#584D75');R(g,0,B+16,W,3,E);
  R(g,0,B+19,W,100,'#2A2440');for(let i=0;i<W;i+=30)R(g,i,B+47,17,3,'#F2C623');
  function brick(x,y,w,h,c,c2){R(g,x-1,y-1,w+2,h+1,E);R(g,x,y,w,h,c);for(let yy=0;yy<h;yy+=5)for(let xx=(yy/5%2)*5;xx<w;xx+=10){R(g,x+xx,y+yy,1,5,c2)}for(let yy=4;yy<h;yy+=5)R(g,x,y+yy,w,1,c2)}
  function win(x,y,w,h,c){R(g,x-1,y-1,w+2,h+2,E);R(g,x,y,w,h,c);R(g,x+Math.floor(w/2),y,1,h,E);R(g,x,y,w,1,'#F4EFF7')}
  function awn(x,y,w,a,b){for(let i=0;i<w;i+=6)R(g,x+i,y,6,8,(i/6)%2?a:b);R(g,x,y+8,w,1,E);R(g,x,y-1,w,1,E)}
  function door(x,w,c){R(g,x-1,B-27,w+2,27,E);R(g,x,B-26,w,26,c);R(g,x+2,B-23,w-4,9,'#FFF3B0');R(g,x+w-3,B-12,1,2,E)}
  function glow(x,c){const l=g.createRadialGradient(x,B+22,2,x,B+22,38);l.addColorStop(0,c);l.addColorStop(1,'rgba(0,0,0,0)');g.save();g.globalAlpha=.4;g.fillStyle=l;g.fillRect(x-40,B+19,80,40);g.restore()}
  /* museum: classical front */
  R(g,9,206,92,B-206,E);R(g,10,232,90,B-232,'#B7AECB');poly(g,[[6,232],[55,204],[104,232]],'#F4EFF7',E,1);poly(g,[[18,229],[55,209],[92,229]],'#8D8A96');for(let i=0;i<5;i++){const x=16+i*18;R(g,x-1,240,8,B-240,E);R(g,x,240,6,B-240,'#F4EFF7');R(g,x+4,240,2,B-240,'#B7AECB')}R(g,8,B-6,94,6,'#8D8A96');glow(55,'#F2C623');
  /* gym */
  brick(114,222,90,B-222,'#7A2B57','#5E1F43');win(121,268,30,26,'#FFF3B0');win(168,268,30,26,'#FFF3B0');R(g,128,283,3,11,E);R(g,125,281,9,4,E);R(g,178,280,3,14,E);door(153,13,BL);awn(114,254,90,PK,'#F4EFF7');glow(160,PK);
  /* bus stop with shelter, in front of the ground */
  R(g,228,262,3,B-262,E);R(g,224,252,12,12,E);R(g,225,253,10,10,PK);X.drawMiniBoard(g,230,258,4.4,0);
  R(g,250,270,74,3,E);R(g,250,267,74,4,BL);R(g,254,272,2,B-272,E);R(g,318,272,2,B-272,E);R(g,257,275,60,34,'rgba(98,205,245,.28)');R(g,260,B-11,54,3,'#8A6238');R(g,264,B-8,2,8,E);R(g,308,B-8,2,8,E);
  /* casino */
  brick(382,196,100,B-196,'#3A2468','#2A1A4E');for(let i=0;i<4;i++)win(390+i*23,206,14,14,i%2?PK:BL);R(g,381,288,102,3,'#F2C623');door(414,36,PK);win(388,293,18,20,BL);win(458,293,18,20,BL);for(let i=0;i<17;i++){R(g,383+i*6,284,3,3,i%2?'#FFF3B0':PK)}glow(432,PK);glow(400,BL);
  /* sponsor tower */
  R(g,495,150,60,B-150,E);R(g,496,151,58,B-151,'#127AA5');for(let y=158;y<B-32;y+=9)for(let x=500;x<550;x+=9)R(g,x,y,7,6,H(x,y)>.45?'#FFF3B0':H(x,y)>.25?'#62CDF5':'#1E3A5C');door(517,16,'#F2C623');glow(525,BL);
  /* globe travel agency: dome */
  brick(568,248,66,B-248,'#1E5C7A','#154760');win(574,284,18,22,'#CDEFFC');win(610,284,18,22,'#CDEFFC');door(595,12,PK);awn(568,270,66,BL,'#F4EFF7');glow(601,BL);
  [212,366,488,561].forEach(x=>{R(g,x,250,2,B-250,E);R(g,x-4,245,10,6,E);R(g,x-3,246,8,4,'#FFF3B0');const l=g.createRadialGradient(x+1,249,1,x+1,249,26);l.addColorStop(0,'rgba(255,243,176,.45)');l.addColorStop(1,'rgba(255,243,176,0)');g.fillStyle=l;g.fillRect(x-26,222,54,54)});
};
/* D: dartboard island */
S.island=g=>{const W=195,HH=422;sky(g,W,HH,{cols:['#16131F','#191528','#1D1735','#231A42','#2C1D50','#37205C','#452363','#5A2769']});
  [[22,92,16],[172,120,12],[20,352,18],[176,340,14],[96,376,12]].forEach(q=>{g.fillStyle='#4A3370';for(let k=0;k<4;k++){g.beginPath();g.arc(q[0]+(k-1.5)*q[2]*.7,q[1]+(k%2)*2,q[2]*(.35+.12*(k%3)),0,7);g.fill()}R(g,q[0]-q[2]*1.4,q[1]+4,q[2]*2.8,3,'#5C4288')});
  const cx=97.5,cy=208,rx=95,ry=88,N=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
  const el=(r,dy,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(cx,cy+dy,rx*r,ry*r,0,0,7);g.fill()};
  /* the underside: rock, tapering */
  for(let i=60;i>=0;i--){const t=i/60,r=1-Math.pow(t,1.5)*.62+(i>10?((i*7)%5-2)*.008:0);g.fillStyle=i<5?'#B6205F':i<14?'#1D1B1A':i%9<4?'#4A2F4E':'#3B2643';g.beginPath();g.ellipse(cx,cy+i*1.75,rx*r,ry*(1-.62*t),0,0,7);g.fill()}
  el(1,0,E);el(.985,0,'#231E33');
  const seg=(r0,r1,i,c)=>{const a0=-Math.PI/2+(i-.5)*Math.PI/10,a1=a0+Math.PI/10;g.fillStyle=c;g.beginPath();for(let k=0;k<=6;k++){const a=a0+(a1-a0)*k/6;g.lineTo(cx+Math.cos(a)*rx*r1,cy+Math.sin(a)*ry*r1)}for(let k=6;k>=0;k--){const a=a0+(a1-a0)*k/6;g.lineTo(cx+Math.cos(a)*rx*r0,cy+Math.sin(a)*ry*r0)}g.closePath();g.fill()};
  for(let i=0;i<20;i++){seg(.84,.89,i,i%2?BL:PK);seg(.1,.84,i,i%2?'#33965A':'#267048');}
  /* the treble ring is the road */
  g.lineWidth=1;
  const ring=(r0,r1,c)=>{for(let i=0;i<20;i++)seg(r0,r1,i,c)};
  for(let i=0;i<20;i++)seg(.1,.5,i,i%2?'#33965A':'#267048');
  ring(.6,.71,'#3A3350');for(let i=0;i<40;i+=2){const a=i/40*Math.PI*2;R(g,cx+Math.cos(a)*rx*.655-2,cy+Math.sin(a)*ry*.655-.5,4,1,'#F2C623')}
  g.strokeStyle='#D7DCE2';[.6,.71,.84,.89].forEach(r=>{g.beginPath();g.ellipse(cx,cy,rx*r,ry*r,0,0,7);g.stroke()});
  for(let i=0;i<20;i++){const a=-Math.PI/2+(i-.5)*Math.PI/10;g.strokeStyle='rgba(215,220,226,.55)';g.beginPath();g.moveTo(cx+Math.cos(a)*rx*.71,cy+Math.sin(a)*ry*.71);g.lineTo(cx+Math.cos(a)*rx*.89,cy+Math.sin(a)*ry*.89);g.stroke();}
  g.font='8px "Press Start 2P"';g.textAlign='center';g.textBaseline='middle';
  N.forEach((n,i)=>{const a=-Math.PI/2+i*Math.PI/10,x=Math.round(cx+Math.cos(a)*rx*.945),y=Math.round(cy+Math.sin(a)*ry*.94);g.save();g.translate(x,y);if(n>9)g.scale(.78,1);g.fillStyle='#F4EFF7';g.fillText(n,.5,.5);g.restore()});
  stad(g,37,143,121,112,{bar:0,shop:0,snack:0,lights:4});
  for(let i=0;i<20;i++){if([0,1,3,4,7,8,10,12,13,16,17,19].includes(i))continue;const a=-Math.PI/2+i*Math.PI/10;tree(g,cx+Math.cos(a)*rx*.78,cy+Math.sin(a)*ry*.78+4,10)}
};
/* E: the season road, 195 x 760. node positions are returned */
S.nodes=[];
S.road=g=>{const W=195,HH=760;
  const f=t=>[97+Math.sin(t*Math.PI*2*2.75+Math.PI/2)*62,700-t*610];
  /* zones from top: palace night, mountains, city, seaside, home */
  sky(g,W,150);skyline(g,W,120,{h:10,v:22});
  const mix=[['#4A2560',100,190],['#3A2A5E',190,300],['#2A4F63',300,440],['#2B6E5C',440,600],['#267048',600,760]];mix.forEach((m,i)=>{R(g,0,m[1],W,m[2]-m[1],m[0]);if(i)for(let x=0;x<W;x+=4)R(g,x,m[1]-2-(H(x,i)*4|0),4,6,m[0])});
  for(let i=0;i<9;i++){const x=i*25-4,y=214+(i%3)*8,h=26+(i*13%17);if(i>4&&i<8)continue;poly(g,[[x,y],[x+16,y-h],[x+32,y]],'#2A1F48',E,1);poly(g,[[x+11,y-h+10],[x+16,y-h],[x+21,y-h+10],[x+17,y-h+7]],'#F4EFF7')}
  g.fillStyle='#127AA5';g.beginPath();g.ellipse(190,470,40,36,0,0,7);g.fill();for(let i=0;i<12;i++)R(g,162+H(i,1)*26,446+i*4,6,1,'#62CDF5');
  for(let i=0;i<46;i++){const x=H(i,11)*W,y=250+H(i,12)*490,t=Math.min(1,Math.max(0,(700-y)/610));let ok=true;for(let k=-20;k<=20;k++){const q=f(t+k*.004);if(Math.hypot(q[0]-x,q[1]-y+4)<21)ok=false}if(x>140&&y>428&&y<525)ok=false;if(ok)tree(g,x,y,11+H(i,13)*5)}
  R(g,0,92,W,14,'#4A2560');
  const line=(w,c,t0=0,t1=1)=>{g.strokeStyle=c;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.beginPath();for(let k=0;k<=400;k++){const t=t0+(t1-t0)*k/400,q=f(t);k?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}g.stroke()};
  line(19,E);line(17,'#8D8A96');line(14,'#3A3350');line(14,'#B6205F',0,4/21);
  g.setLineDash([4,5]);line(1.5,'#F2C623');g.setLineDash([]);
  S.nodes=[];for(let i=0;i<22;i++)S.nodes.push(f(i/21).map(v=>Math.round(v)));
  /* darts palace at the end */
  R(g,52,52,90,44,E);R(g,54,54,86,42,'#B6205F');for(let i=0;i<7;i++){R(g,58+i*12,62,6,34,'#F57AAE');R(g,61+i*12,62,3,34,PK)}poly(g,[[48,54],[97,24],[146,54]],'#F2C623',E,1.5);X.drawMiniBoard(g,97,44,9,0);R(g,86,76,22,20,E);R(g,88,78,18,18,'#FFF3B0');
};
S.home=g=>{stad(g,0,0,110,80)};
S.away=g=>{stad(g,0,0,110,80,{st:[6,6,5,4],pri:'#1E8A4A',sec:'#16131F',bar:0,shop:0,snack:0,lights:3})};
S.bus=g=>bus(g);S.minibus=g=>miniBus(g);
S.cup=(g)=>{};
S.sprite=(g,k,ts,T)=>{window.NOSIGN=1;const o={gym:[2.1,8.85],back:[10.1,8.5],museum:[1.7,12.7],sponsor:[9.4,11.75],globe:[6,16.98]}[k];g.save();g.translate(-o[0]*T,-o[1]*T);
 ({gym:X.drawGymSpot,back:X.drawBackstageSpot,museum:X.drawTrophySpot,sponsor:X.drawSponsorSpot}[k]||((g,T,ts)=>X.drawGlobeLogo(g,7.5*T,18.5*T,1.32*T,ts)))(g,T,ts,false);g.restore()};
/* C: cabinet screens (channel art) 148 x 150 */
S.chmatch=g=>{sky(g,148,60);skyline(g,148,60,{h:8,v:18});R(g,0,58,148,100,'#235F49');stad(g,-22,20,196,130);};

/* cabinet 195 x 422; screen hole 26,76 143 x 150 */
S.cabinet=g=>{const W=195;R(g,0,0,W,422,'#1B1630');
  for(let i=0;i<14;i++){const y=i*34-20;poly(g,[[0,y],[12,y-8],[12,y+4],[0,y+12]],i%2?PK:BL);poly(g,[[W,y],[W-12,y-8],[W-12,y+4],[W,y+12]],i%2?BL:PK)}
  R(g,8,0,W-16,422,E);R(g,10,0,W-20,422,'#2A2440');
  /* marquee */
  R(g,12,20,W-24,44,E);R(g,14,22,W-28,40,'#241A40');for(let i=0;i<11;i++){g.save();g.beginPath();g.rect(14,22,W-28,40);g.clip();poly(g,[[97,42],[97+Math.cos(i/11*6.283)*150,42+Math.sin(i/11*6.283)*150],[97+Math.cos((i+.5)/11*6.283)*150,42+Math.sin((i+.5)/11*6.283)*150]],'#4A2560');g.restore()}
  g.textAlign='center';g.textBaseline='middle';g.font='16px "Press Start 2P"';
  [['MASTER',34,PK,BL],['BALLER',51,BL,PK]].forEach(q=>{g.fillStyle=E;for(let a=-2;a<=2;a++)for(let b=-2;b<=3;b++)g.fillText(q[0],97+a,q[1]+b);g.fillStyle=q[3];g.fillText(q[0],98,q[1]+1);g.fillStyle=q[2];g.fillText(q[0],97,q[1])});
  X.drawMiniBoard(g,32,42,13,0);X.drawMiniBoard(g,163,42,13,0);
  /* bezel */
  poly(g,[[12,66],[W-12,66],[172,74],[23,74]],'#3A3350');poly(g,[[12,66],[23,74],[23,228],[12,238]],'#231E33');poly(g,[[W-12,66],[172,74],[172,228],[W-12,238]],'#231E33');poly(g,[[12,238],[23,228],[172,228],[W-12,238]],'#4A4262');
  R(g,23,73,149,156,E);
  /* deck */
  poly(g,[[12,238],[W-12,238],[W-3,322],[3,322]],'#4A2560',E,1);poly(g,[[14,241],[W-14,241],[W-6,319],[6,319]],'#5A2769');
  for(let i=0;i<26;i++){const x=12+H(i,31)*170,y=244+H(i,32)*70;R(g,x,y,4,1,i%2?PK:BL);R(g,x+1,y-1,2,3,i%2?PK:BL)}
  R(g,2,322,W-4,9,E);R(g,3,323,W-6,7,PK);R(g,3,323,W-6,2,'#F57AAE');R(g,3,328,W-6,2,'#B6205F');
  R(g,10,331,W-20,91,'#1D1830');R(g,10,331,W-20,4,E);
  g.fillStyle=E;g.beginPath();g.ellipse(46,288,19,11,0,0,7);g.fill();g.fillStyle='#3A3350';g.beginPath();g.ellipse(46,287,16,9,0,0,7);g.fill();g.fillStyle=E;g.beginPath();g.ellipse(46,287,7,4,0,0,7);g.fill();
};
S.stick=g=>{R(g,14,14,6,30,E);R(g,15,14,4,29,'#8D8A96');R(g,15,14,1,29,'#F4EFF7');g.fillStyle=E;g.beginPath();g.arc(17,14,13,0,7);g.fill();X.drawMiniBoard(g,17,14,12,0);g.fillStyle='rgba(255,255,255,.4)';g.beginPath();g.arc(13,9,3,0,7);g.fill()};
const ic={
 season:g=>{R(g,1,3,18,16,E);R(g,2,4,16,14,'#F4EFF7');R(g,2,4,16,4,PK);R(g,5,1,2,5,E);R(g,13,1,2,5,E);for(let y=0;y<3;y++)for(let x=0;x<4;x++)R(g,4+x*3+(x>1?1:0),10+y*3,2,2,y*4+x<4?'#3DDC84':y*4+x===4?PK:'#B7AECB')},
 cup:g=>{R(g,3,1,14,10,E);R(g,0,3,20,6,E);R(g,2,5,16,2,'#F2C623');R(g,4,2,12,8,'#F2C623');R(g,6,10,8,3,E);R(g,7,9,6,3,'#F2C623');R(g,8,11,4,5,E);R(g,9,12,2,4,'#F2C623');R(g,4,15,12,4,E);R(g,5,16,10,2,'#F2C623');R(g,6,3,2,5,'#FFF3B0')},
 gear:g=>{g.fillStyle=E;for(let i=0;i<8;i++){g.save();g.translate(10,10);g.rotate(i*Math.PI/4);g.fillRect(-3,-10,6,6);g.restore()}g.beginPath();g.arc(10,10,8,0,7);g.fill();g.fillStyle='#B7AECB';for(let i=0;i<8;i++){g.save();g.translate(10,10);g.rotate(i*Math.PI/4);g.fillRect(-2,-9,4,5);g.restore()}g.beginPath();g.arc(10,10,7,0,7);g.fill();g.fillStyle=E;g.beginPath();g.arc(10,10,3.4,0,7);g.fill()},
 duel:g=>{const d=(m)=>{g.save();if(m){g.translate(20,0);g.scale(-1,1)}g.translate(10,10);g.rotate(Math.PI/4);R(g,-2,-10,4,20,E);R(g,-1,-4,2,8,'#D7DCE2');R(g,-1,4,2,5,'#8D8A96');R(g,-4,-11,8,6,E);R(g,-3,-10,3,4,m?BL:PK);R(g,0,-10,3,4,m?'#62CDF5':'#F57AAE');g.restore()};d(0);d(1)},
 coin:g=>{g.fillStyle=E;g.beginPath();g.arc(10,10,9.5,0,7);g.fill();g.fillStyle='#F2C623';g.beginPath();g.arc(10,10,8,0,7);g.fill();g.strokeStyle='#8A6238';g.lineWidth=1;g.beginPath();g.arc(10,10,6,0,7);g.stroke();R(g,9,6,2,8,'#8A6238');R(g,5,5,2,2,'#FFF3B0')},
 fans:g=>{[[3,8,BL],[17,8,BL],[10,6,PK]].forEach(q=>{R(g,q[0]-4,q[1]+3,8,10,E);R(g,q[0]-3,q[1]+4,6,8,q[2]);R(g,q[0]-3,q[1]-3,6,7,E);R(g,q[0]-2,q[1]-2,4,5,'#E8B48A')})},
 crest:g=>{poly(g,[[1,1],[19,1],[19,12],[10,20],[1,12]],E);poly(g,[[2.5,2.5],[17.5,2.5],[2.5,14]],PK);poly(g,[[17.5,2.5],[17.5,11.5],[10,18],[2.5,11.5],[2.5,14]],BL);X.drawMiniBoard(g,10,8.5,4.6,0)},
 crestb:g=>{poly(g,[[1,1],[19,1],[19,12],[10,20],[1,12]],E);poly(g,[[2.5,2.5],[17.5,2.5],[17.5,11.5],[10,18],[2.5,11.5]],'#1E8A4A');R(g,2.5,8,15,3,E);R(g,8,5,4,9,'#F4EFF7')},
 stadium:g=>{g.fillStyle=E;g.beginPath();g.ellipse(10,11,10,7.5,0,0,7);g.fill();g.fillStyle=PK;g.beginPath();g.ellipse(10,11,8.8,6.3,0,0,7);g.fill();g.fillStyle=BL;g.beginPath();g.ellipse(10,11,7,4.8,0,0,7);g.fill();g.fillStyle='#33964F';g.beginPath();g.ellipse(10,11,5,3,0,0,7);g.fill();R(g,9.5,8,1,6,'#F4EFF7');[[1,4],[18,4]].forEach(q=>{R(g,q[0],q[1],1,6,E);R(g,q[0]-1,q[1]-2,3,3,'#FFF3B0')})}};
S.icons=g=>{Object.keys(ic).forEach((k,i)=>{g.save();g.translate(i*22+1,1);ic[k](g);g.restore()})};
S.ic=ic;S.h={R,poly,H,sky,skyline,tree,stad,miniBus};window.ART=S;
})();
