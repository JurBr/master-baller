/* ==========================================================================
   Master Baller camera scoring (one phone, one camera)
   --------------------------------------------------------------------------
   How it works
   1. Setup wizard (once per phone and board): camera, placement, four
      calibration points on the outer double wire, a light check and test throws.
      The result is saved in this browser as a camera profile.
   2. In a match the camera watches the board. A new dart shows up as a small
      change against the last still picture. Its tip is the end of that change
      that lies closest to the board surface (worked out from the camera angle).
      The tip is mapped onto the board with the calibration, which gives the score.
   3. After three darts, or when the darts are pulled out, the visit goes to the
      game through window.__match.proposeVisit. With auto confirm on, the game
      takes it after a short countdown unless the player taps Correct.
   4. Correct shows the photo of the board. Drag a marker onto the tip of a dart
      and its score updates. Every corrected visit is saved as a training photo
      (photo, calibration and the tip of each dart), ready for a learned model.
   No libraries, no server: everything runs on the phone.
   ========================================================================== */
(function(){
'use strict';
if(window.MBCam)return;

/* ---------- board geometry (mm, x to the right, y down, angles clockwise from the top) ---------- */
var ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
var R_BULL=6.35,R_OBULL=15.9,R_TIN=99,R_TOUT=107,R_DIN=162,R_DOUT=170;
var CAL=[{name:'20 and 1',a:9},{name:'6 and 10',a:99},{name:'3 and 19',a:189},{name:'11 and 14',a:279}];
function polar(r,deg){var t=deg*Math.PI/180;return [r*Math.sin(t),-r*Math.cos(t)];}
function scoreAt(x,y){
  var r=Math.hypot(x,y);
  if(r<=R_BULL)return {n:25,m:2};
  if(r<=R_OBULL)return {n:25,m:1};
  if(r>R_DOUT)return {n:0,m:0};
  var a=(Math.atan2(x,-y)*180/Math.PI+360)%360,n=ORDER[Math.floor(((a+9)%360)/18)];
  if(r>=R_TIN&&r<=R_TOUT)return {n:n,m:3};
  if(r>=R_DIN)return {n:n,m:2};
  return {n:n,m:1,ring:r<R_TIN?'inner':'outer'};
}
function label(d){if(!d||!d.m)return 'miss';if(d.n===25)return d.m===2?'Bull':'25';return (d.m===1?'':d.m===2?'D':'T')+d.n;}
function val(d){return d&&d.m?d.n*d.m:0;}

/* ---------- small linear algebra ---------- */
function solve(A,b){ /* Gaussian elimination, A n x n */
  var n=b.length,i,j,k,M=A.map(function(r,i){return r.concat([b[i]]);});
  for(i=0;i<n;i++){
    var p=i;for(j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;
    var t=M[i];M[i]=M[p];M[p]=t;if(Math.abs(M[i][i])<1e-12)return null;
    for(j=i+1;j<n;j++){var f=M[j][i]/M[i][i];for(k=i;k<=n;k++)M[j][k]-=f*M[i][k];}
  }
  var x=new Array(n);for(i=n-1;i>=0;i--){var s=M[i][n];for(j=i+1;j<n;j++)s-=M[i][j]*x[j];x[i]=s/M[i][i];}
  return x;
}
function homography(src,dst){ /* src board mm -> dst image px, 4 pairs */
  var A=[],b=[];
  for(var i=0;i<4;i++){var X=src[i][0],Y=src[i][1],u=dst[i][0],v=dst[i][1];
    A.push([X,Y,1,0,0,0,-u*X,-u*Y]);b.push(u);A.push([0,0,0,X,Y,1,-v*X,-v*Y]);b.push(v);}
  var h=solve(A,b);if(!h)return null;
  return [[h[0],h[1],h[2]],[h[3],h[4],h[5]],[h[6],h[7],1]];
}
function inv3(m){
  var a=m[0][0],b=m[0][1],c=m[0][2],d=m[1][0],e=m[1][1],f=m[1][2],g=m[2][0],h=m[2][1],k=m[2][2];
  var A=e*k-f*h,B=-(d*k-f*g),C=d*h-e*g,det=a*A+b*B+c*C;if(Math.abs(det)<1e-12)return null;
  return [[A/det,-(b*k-c*h)/det,(b*f-c*e)/det],[B/det,(a*k-c*g)/det,-(a*f-c*d)/det],[C/det,-(a*h-b*g)/det,(a*e-b*d)/det]];
}
function apply(H,x,y){var w=H[2][0]*x+H[2][1]*y+H[2][2];return [(H[0][0]*x+H[0][1]*y+H[0][2])/w,(H[1][0]*x+H[1][1]*y+H[1][2])/w];}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function norm(a){return Math.hypot(a[0],a[1],a[2]);}

/* camera pose from the board homography: focal length from the two orthogonality constraints */
function poseFrom(H,W,Hh){
  var cx=W/2,cy=Hh/2;
  var Hs=[[H[0][0]-cx*H[2][0],H[0][1]-cx*H[2][1],H[0][2]-cx*H[2][2]],[H[1][0]-cy*H[2][0],H[1][1]-cy*H[2][1],H[1][2]-cy*H[2][2]],[H[2][0],H[2][1],H[2][2]]];
  var a1=Hs[0][0],b1=Hs[1][0],c1=Hs[2][0],a2=Hs[0][1],b2=Hs[1][1],c2=Hs[2][1],est=[];
  if(Math.abs(c1*c2)>1e-12){var f1=-(a1*a2+b1*b2)/(c1*c2);if(f1>0)est.push(Math.sqrt(f1));}
  if(Math.abs(c1*c1-c2*c2)>1e-12){var f2=-(a1*a1+b1*b1-a2*a2-b2*b2)/(c1*c1-c2*c2);if(f2>0)est.push(Math.sqrt(f2));}
  var big=Math.max(W,Hh),f=null;
  est=est.filter(function(x){return x>.45*big&&x<2.6*big;});
  if(est.length)f=est.reduce(function(s,x){return s+x;},0)/est.length;
  var guessed=!f;if(!f)f=.78*big;
  var m0=[Hs[0][0]/f,Hs[1][0]/f,Hs[2][0]],m1=[Hs[0][1]/f,Hs[1][1]/f,Hs[2][1]],m2=[Hs[0][2]/f,Hs[1][2]/f,Hs[2][2]];
  var lam=(norm(m0)+norm(m1))/2;
  var r1=m0.map(function(x){return x/lam;}),r2=m1.map(function(x){return x/lam;}),t=m2.map(function(x){return x/lam;});
  if(t[2]<0){r1=r1.map(function(x){return -x;});r2=r2.map(function(x){return -x;});t=t.map(function(x){return -x;});}
  var r3=cross(r1,r2);r3=r3.map(function(x){return x/norm(r3);});
  /* camera centre in board coordinates: C = -R^T t */
  var C=[-(r1[0]*t[0]+r1[1]*t[1]+r1[2]*t[2]),-(r2[0]*t[0]+r2[1]*t[1]+r2[2]*t[2]),-(r3[0]*t[0]+r3[1]*t[1]+r3[2]*t[2])];
  var side=C[2]>=0?1:-1; /* darts stick out towards the camera side */
  var dist=norm(C),tilt=Math.acos(Math.min(1,Math.abs(C[2])/dist))*180/Math.PI;
  function project(X,Y,Z){var p=[X*r1[0]+Y*r2[0]+Z*r3[0]+t[0],X*r1[1]+Y*r2[1]+Z*r3[1]+t[1],X*r1[2]+Y*r2[2]+Z*r3[2]+t[2]];return [f*p[0]/p[2]+cx,f*p[1]/p[2]+cy];}
  return {f:f,guessed:guessed,side:side,dist:dist,tilt:tilt,C:C,project:project};
}

/* ---------- profile: one per browser, the camera, its calibration and thresholds ---------- */
var PKEY='mbCamProfile';
function loadProfile(){try{var p=JSON.parse(localStorage.getItem(PKEY)||'null');if(p&&p.v===1&&p.pts&&p.pts.length===4)return p;}catch(e){}return null;}
function saveProfile(p){p.v=1;p.saved=Date.now();try{localStorage.setItem(PKEY,JSON.stringify(p));}catch(e){}}
var profile=loadProfile();

/* ---------- training photos in IndexedDB ---------- */
var DBN='mbcam',db=null;
function openDb(){
  return new Promise(function(res){
    if(db)return res(db);
    try{var rq=indexedDB.open(DBN,1);
      rq.onupgradeneeded=function(){rq.result.createObjectStore('shots',{keyPath:'id'});};
      rq.onsuccess=function(){db=rq.result;res(db);};rq.onerror=function(){res(null);};
    }catch(e){res(null);}
  });
}
function putShot(shot){return openDb().then(function(d){if(!d)return;return new Promise(function(res){try{var tx=d.transaction('shots','readwrite');tx.objectStore('shots').put(shot);tx.oncomplete=res;tx.onerror=res;}catch(e){res();}});});}
function allShots(){return openDb().then(function(d){if(!d)return [];return new Promise(function(res){try{var rq=d.transaction('shots').objectStore('shots').getAll();rq.onsuccess=function(){res(rq.result||[]);};rq.onerror=function(){res([]);};}catch(e){res([]);}});});}
function clearShots(){return openDb().then(function(d){if(!d)return;return new Promise(function(res){try{var tx=d.transaction('shots','readwrite');tx.objectStore('shots').clear();tx.oncomplete=res;}catch(e){res();}});});}
var shotCount=0;function refreshCount(){return allShots().then(function(a){shotCount=a.length;return shotCount;});}
refreshCount();

/* ---------- camera stream ---------- */
var video=document.createElement('video');video.setAttribute('playsinline','');video.muted=true;video.autoplay=true;
var stream=null,wake=null;
function supported(){
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)||window.isSecureContext===false)return false;
  try{var pp=document.permissionsPolicy||document.featurePolicy;if(pp&&pp.allowsFeature&&!pp.allowsFeature('camera'))return false;}catch(e){}
  return true;
}
function startStream(deviceId){
  stopStream();
  var c={audio:false,video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}};
  if(deviceId)c.video.deviceId={exact:deviceId};else c.video.facingMode={ideal:'environment'};
  return navigator.mediaDevices.getUserMedia(c).then(function(s){
    stream=s;video.srcObject=s;
    var tr=s.getVideoTracks()[0];
    try{var caps=tr.getCapabilities?tr.getCapabilities():{};
      /* keep the picture steady: fixed focus and exposure where the phone allows it */
      var adv=[];if(caps.focusMode&&caps.focusMode.indexOf('continuous')>=0)adv.push({focusMode:'continuous'});
      if(adv.length)tr.applyConstraints({advanced:adv}).catch(function(){});
    }catch(e){}
    try{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(function(w){wake=w;}).catch(function(){});}catch(e){}
    return video.play().catch(function(){}).then(function(){
      return new Promise(function(res){var n=0;(function wait(){if(video.videoWidth||n++>50)return res();setTimeout(wait,60);})();});
    }).then(function(){return {track:tr,w:video.videoWidth,h:video.videoHeight,label:tr.label||'Camera',settings:tr.getSettings?tr.getSettings():{}};});
  });
}
function stopStream(){if(stream){stream.getTracks().forEach(function(t){t.stop();});stream=null;}video.srcObject=null;if(wake){try{wake.release();}catch(e){}wake=null;}}
function listCameras(){if(!navigator.mediaDevices||!navigator.mediaDevices.enumerateDevices)return Promise.resolve([]);return navigator.mediaDevices.enumerateDevices().then(function(l){return l.filter(function(d){return d.kind==='videoinput';});}).catch(function(){return [];});}

/* ---------- the detector ---------- */
var PROC_W=640;
var D={ /* detector state */
  on:false,W:0,H:0,cv:null,cx:null,gray:null,prev:null,ref:null,empty:null,mask:null,roi:null,roiBox:null,
  H2I:null,I2H:null,pose:null,rpx:150,thr:20,noise:2,moving:false,still:0,phase:'watching',darts:[],queue:[],
  timer:null,lastTick:0,snap:null,frames:0,fpsT:0,fps:0,listeners:[],events:[]
};
function emit(type,data){D.events.push({t:Date.now(),type:type,data:data});if(D.events.length>60)D.events.shift();D.listeners.forEach(function(f){try{f(type,data);}catch(e){}});}
function onEvent(f){D.listeners.push(f);return function(){D.listeners=D.listeners.filter(function(g){return g!==f;});};}

function setupGeometry(p){
  var vw=video.videoWidth||1280,vh=video.videoHeight||720,PW=Math.min(p.proc||800,Math.max(vw,vh)),W=PW,H=Math.round(PW*vh/vw);
  if(vh>vw){H=PW;W=Math.round(PW*vw/vh);} /* portrait video: keep the long side at PROC_W */
  D.W=W;D.H=H;
  if(!D.cv){D.cv=document.createElement('canvas');}
  D.cv.width=W;D.cv.height=H;D.cx=D.cv.getContext('2d',{willReadFrequently:true});
  D.gray=new Uint8Array(W*H);D.prev=new Uint8Array(W*H);D.ref=null;D.empty=null;D.mask=new Uint8Array(W*H);
  var src=CAL.map(function(c){return polar(R_DOUT,c.a);}),dst=p.pts.map(function(q){return [q[0]*W,q[1]*H];});
  D.H2I=homography(src,dst);D.I2H=D.H2I&&inv3(D.H2I);
  if(!D.H2I){D.pose=null;return false;}
  D.pose=poseFrom(D.H2I,W,H);
  var c0=apply(D.H2I,0,0);D.rpx=dst.reduce(function(s,q){return s+Math.hypot(q[0]-c0[0],q[1]-c0[1]);},0)/4;
  /* region of interest: everything that maps inside 240 mm, plus a margin for dart flights */
  D.roi=new Uint8Array(W*H);var x0=W,y0=H,x1=0,y1=0,n=0;
  for(var y=0;y<H;y++)for(var x=0;x<W;x++){
    var b=apply(D.I2H,x,y),r=Math.hypot(b[0],b[1]),inside=r<240&&isFinite(r);
    if(inside){var w=D.I2H[2][0]*x+D.I2H[2][1]*y+D.I2H[2][2];if(w<=0)inside=false;}
    if(inside){D.roi[y*W+x]=1;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  }
  D.roiBox=[x0,y0,x1,y1];D.roiN=n;
  var s=(D.rpx/150)*(D.rpx/150);
  D.minPx=Math.max(14,Math.round(22*s));D.maxPx=Math.round(5200*s);D.bigPx=Math.round(Math.max(9000*s,n*.09));D.movePx=Math.max(10,Math.round(14*s));
  D.thr=p.thr||20;
  return true;
}
function grab(){
  D.cx.drawImage(video,0,0,D.W,D.H);
  var im=D.cx.getImageData(0,0,D.W,D.H).data,g=D.gray,n=D.W*D.H;
  for(var i=0,j=0;i<n;i++,j+=4)g[i]=(im[j]*77+im[j+1]*150+im[j+2]*29)>>8;
}
function diffCount(a,b,thr,box,roi,out){
  var W=D.W,c=0,x,y,i;
  for(y=box[1];y<=box[3];y++)for(x=box[0],i=y*W+x;x<=box[2];x++,i++){
    if(!roi[i]){if(out)out[i]=0;continue;}
    var d=a[i]-b[i];if(d<0)d=-d;
    if(d>thr){c++;if(out)out[i]=1;}else if(out)out[i]=0;
  }
  return c;
}
function revertShare(){ /* of the changed pixels, how many went back to the empty board: tells a takeout from a new dart */
  if(!D.empty)return 0;var W=D.W,box=D.roiBox,m=D.mask,c=0,r=0;
  for(var y=box[1];y<=box[3];y++)for(var x=box[0],i=y*W+x;x<=box[2];x++,i++){if(!m[i])continue;c++;var d=D.gray[i]-D.empty[i];if(d<0)d=-d;if(d<=D.thr)r++;}
  return c?r/c:0;
}
function dilate(src,W,H,box,rad){
  var tmp=new Uint8Array(W*H),out=new Uint8Array(W*H),x,y,k;
  for(y=box[1];y<=box[3];y++)for(x=box[0];x<=box[2];x++){var v=0;for(k=-rad;k<=rad&&!v;k++){var xx=x+k;if(xx>=0&&xx<W&&src[y*W+xx])v=1;}tmp[y*W+x]=v;}
  for(y=box[1];y<=box[3];y++)for(x=box[0];x<=box[2];x++){var w=0;for(k=-rad;k<=rad&&!w;k++){var yy=y+k;if(yy>=0&&yy<H&&tmp[yy*W+x])w=1;}out[y*W+x]=w;}
  return out;
}
function blobs(){ /* connected changes after joining nearby bits; biggest first */
  var W=D.W,H=D.H,box=D.roiBox,dm=dilate(D.mask,W,H,box,2),lab=new Int32Array(W*H),q=new Int32Array(W*H),out=[],id=0;
  for(var y=box[1];y<=box[3];y++)for(var x=box[0];x<=box[2];x++){
    var s=y*W+x;if(!dm[s]||lab[s])continue;id++;var h=0,t=0,px=[];q[t++]=s;lab[s]=id;
    while(h<t){var p=q[h++];if(D.mask[p])px.push(p);var px_=p%W,py=(p/W)|0;
      if(px_>0&&dm[p-1]&&!lab[p-1]){lab[p-1]=id;q[t++]=p-1;}if(px_<W-1&&dm[p+1]&&!lab[p+1]){lab[p+1]=id;q[t++]=p+1;}
      if(py>0&&dm[p-W]&&!lab[p-W]){lab[p-W]=id;q[t++]=p-W;}if(py<H-1&&dm[p+W]&&!lab[p+W]){lab[p+W]=id;q[t++]=p+W;}}
    if(px.length>=3)out.push(px);
  }
  out.sort(function(a,b){return b.length-a.length;});
  return out;
}
function centroid(px){var W=D.W,sx=0,sy=0;for(var i=0;i<px.length;i++){sx+=px[i]%W;sy+=(px[i]/W)|0;}return [sx/px.length,sy/px.length];}
function normalDir(c){ /* image direction in which a dart at this spot sticks out of the board */
  if(!D.pose)return [0,-1];
  var b=apply(D.I2H,c[0],c[1]),p0=D.pose.project(b[0],b[1],0),p1=D.pose.project(b[0],b[1],40*D.pose.side);
  var dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy);return l>1e-6?[dx/l,dy/l]:[0,-1];
}
function largestBlob(){var b=blobs();return b[0]||[];}
function tipOf(main,all){
  if(!main||!main.length)return null;
  var W=D.W,c=centroid(main),dir=normalDir(c),pts=main.slice(),i;
  /* a dart often shows up in pieces (flight, shaft, barrel): add the pieces that lie along its axis */
  (all||[]).forEach(function(px){
    if(px===main)return;var q=centroid(px),dx=q[0]-c[0],dy=q[1]-c[1],al=dx*dir[0]+dy*dir[1],pp=Math.abs(dx*dir[1]-dy*dir[0]);
    if(pp<=4+.3*Math.abs(al)&&Math.abs(al)<D.rpx*.9)pts=pts.concat(px);
  });
  c=centroid(pts);
  /* the dart's own axis from the shape of the change, pointed the same way as the board normal */
  var sxx=0,syy=0,sxy=0;for(i=0;i<pts.length;i++){var x=pts[i]%W-c[0],y=((pts[i]/W)|0)-c[1];sxx+=x*x;syy+=y*y;sxy+=x*y;}
  var tr=sxx+syy,det=sxx*syy-sxy*sxy,l1=tr/2+Math.sqrt(Math.max(0,tr*tr/4-det)),l2=tr/2-Math.sqrt(Math.max(0,tr*tr/4-det));
  var ax=dir;
  if(l2>0&&l1/l2>6){var vx=sxy,vy=l1-sxx;if(Math.abs(vx)+Math.abs(vy)<1e-9){vx=l1-syy;vy=sxy;}var vl=Math.hypot(vx,vy);vx/=vl;vy/=vl;if(vx*dir[0]+vy*dir[1]<0){vx=-vx;vy=-vy;}
    if(vx*dir[0]+vy*dir[1]>Math.cos(35*Math.PI/180))ax=[vx,vy];}
  /* the tip is the end that lies furthest against the direction the dart sticks out */
  var arr=pts.map(function(p){var x=p%W,y=(p/W)|0;return [x,y,(x-c[0])*ax[0]+(y-c[1])*ax[1]];});
  arr.sort(function(a,b){return a[2]-b[2];});
  var k=Math.max(2,Math.round(arr.length*.02)),tx=0,ty=0,m=Math.min(k,arr.length);for(i=0;i<m;i++){tx+=arr[i][0];ty+=arr[i][1];}
  var tip=[tx/m,ty/m];
  /* follow the thin point further with a softer threshold */
  var lo=Math.max(8,D.thr*.45),gap=0,maxS=Math.round(D.rpx*.16),g=D.gray,r=D.ref,best=tip.slice();
  for(var st=1;st<=maxS;st++){
    var px2=tip[0]-ax[0]*st*.7,py2=tip[1]-ax[1]*st*.7,hit=false;
    for(var o=-1;o<=1&&!hit;o++){var xx=Math.round(px2+ax[1]*o),yy=Math.round(py2-ax[0]*o);if(xx<0||yy<0||xx>=W||yy>=D.H)continue;var j=yy*W+xx,d=g[j]-r[j];if(d<0)d=-d;if(d>lo)hit=true;}
    if(hit){best=[px2,py2];gap=0;}else if(++gap>3)break;
  }
  tip=best;
  var bp=apply(D.I2H,tip[0],tip[1]);
  return {tip:[tip[0]/D.W,tip[1]/D.H],board:bp,score:scoreAt(bp[0],bp[1]),area:pts.length,dir:ax};
}
function snapshot(){ /* a sharper copy for the correction screen and training photos */
  var vw=video.videoWidth,vh=video.videoHeight,s=Math.min(1,1280/Math.max(vw,vh)),c=document.createElement('canvas');
  c.width=Math.round(vw*s);c.height=Math.round(vh*s);c.getContext('2d').drawImage(video,0,0,c.width,c.height);return c;
}
function setPhase(ph){if(D.phase!==ph){D.phase=ph;emit('phase',ph);}}
function finishVisit(reason){
  if(!D.darts.length&&reason==='takeout'){setPhase('watching');return;}
  var darts=D.darts.slice(0,3);while(darts.length<3)darts.push({score:{n:0,m:0},tip:null,board:null,filled:true});
  var visit={darts:darts,snap:D.snap,reason:reason,t:Date.now(),W:D.W,H:D.H};
  D.queue.push(visit);D.darts=[];D.snap=null;emit('visit',visit);
}
function onSettled(){
  var g=D.gray;
  if(!D.ref){D.ref=g.slice();D.empty=g.slice();setPhase('watching');return;}
  /* back to the empty board: the darts have been pulled out */
  if(D.empty&&(D.darts.length||D.phase==='full'||D.phase==='takeout')){
    var ce=diffCount(g,D.empty,D.thr,D.roiBox,D.roi,null);
    if(ce<D.minPx*2){
      if(D.darts.length)finishVisit('takeout');
      D.ref=g.slice();D.empty=g.slice();setPhase('watching');emit('takeout',{});return;
    }
  }
  var c=diffCount(g,D.ref,D.thr,D.roiBox,D.roi,D.mask);
  if(c<D.minPx){ /* nothing that matters: follow slow light changes */
    D.ref=g.slice();if(!D.darts.length&&D.phase==='watching')D.empty=g.slice();return;
  }
  if(c>D.bigPx){ /* a hand, a person or a big light change */
    if(D.darts.length||D.phase==='full'){setPhase('takeout');return;}
    D.ref=g.slice();D.empty=g.slice();emit('reset',{c:c});return;
  }
  if(D.phase==='takeout'||revertShare()>.6){ /* part of the darts pulled out */
    setPhase('takeout');D.ref=g.slice();return;
  }
  if(D.phase==='full'){D.ref=g.slice();return;} /* a fourth dart before the takeout: ignore */
  var bl=blobs(),px=bl[0]||[],t=px.length>=D.minPx?tipOf(px,bl):null;
  D.ref=g.slice();
  if(!t)return;
  D.darts.push(t);D.snap=snapshot();emit('dart',t);
  if(D.darts.length>=3){finishVisit('three');setPhase('full');}else setPhase('dart');
}
function tick(){
  if(!D.on)return;
  if(video.readyState>=2&&video.videoWidth){
    grab();
    var moved=diffCount(D.gray,D.prev,D.thr,D.roiBox,D.roi,null);
    var t=D.prev;D.prev=D.gray;D.gray=t;D.gray.set(D.prev); /* keep prev = this frame, gray = working copy */
    D.frames++;var now=Date.now();if(now-D.fpsT>2000){D.fps=D.frames*1000/(now-D.fpsT);D.frames=0;D.fpsT=now;}
    if(moved>D.movePx){D.moving=true;D.still=0;}
    else{D.still++;if((D.moving&&D.still>=3)||!D.ref){D.moving=false;onSettled();}}
  }
  D.timer=setTimeout(tick,90);
}
function startDetector(p){
  if(!setupGeometry(p))return false;
  D.on=true;D.phase='watching';D.darts=[];D.queue=[];D.ref=null;D.moving=false;D.still=0;D.fpsT=Date.now();D.frames=0;
  clearTimeout(D.timer);tick();return true;
}
function stopDetector(){D.on=false;clearTimeout(D.timer);}

/* ---------- link with the game ---------- */
var run={active:false,starting:false,err:null,auto:null,autoT:null,pending:null};
function gameInfo(){try{return window.__match&&window.__match.camInfo?window.__match.camInfo():null;}catch(e){return null;}}
function autoOn(){return !profile||profile.auto!==false;}
function startRun(){
  if(run.active||run.starting||!profile||!supported())return;
  run.starting=true;run.err=null;
  startStream(profile.deviceId).then(function(){
    run.starting=false;
    if(!startDetector(profile)){run.err='calibration';return;}
    run.active=true;window.__cameraSource=api;
    document.getElementById('app')&&document.getElementById('app').classList.add('camfull');
    redrawGame();
  }).catch(function(e){run.starting=false;run.err=e&&e.name||'error';redrawGame();});
}
function stopRun(){
  if(!run.active&&!run.starting)return;
  stopDetector();stopStream();run.active=false;window.__cameraSource=null;cancelAuto();
  var a=document.getElementById('app');if(a)a.classList.remove('camfull');redrawGame();
}
function redrawGame(){try{if(window.__match&&window.__match.refresh)window.__match.refresh();}catch(e){}}
function cancelAuto(){clearTimeout(run.autoT);run.autoT=null;run.auto=null;}
/* hand a finished visit to the game when the game is ready for it */
function pump(){
  var gi=gameInfo();
  if(!gi)return;
  var wants=gi.mode==='camera'&&gi.inMatch&&profile&&supported();
  if(wants&&!run.active&&!run.starting&&!run.err)startRun();
  if(!wants&&run.active){if(!run.idleSince)run.idleSince=Date.now();else if(Date.now()-run.idleSince>20000)stopRun();}else run.idleSince=0;
  if(!run.active)return;
  if(gi.kind&&!gi.proposal&&D.queue.length&&!run.pending&&!sheet.open){
    var v=D.queue.shift();run.pending=v;
    window.__match.proposeVisit(v.darts.map(function(d){return d.score;}));
    if(autoOn()){run.auto={t0:Date.now(),ms:2200};run.autoT=setTimeout(function(){run.autoT=null;run.auto=null;commitPending('auto');},2200);}
  }
  if(run.pending&&!gameInfo().proposal&&!run.autoT&&!sheet.open){run.pending=null;}
  paintLive();
}
function commitPending(source){
  var v=run.pending;run.pending=null;
  try{window.__match.confirmVisit();}catch(e){}
  if(v&&profile&&profile.collect!==false)saveTraining(v,source);
}
function saveTraining(v,source){
  if(!v.snap)return;
  v.snap.toBlob(function(b){
    if(!b)return;
    var shot={id:'s'+v.t+'_'+Math.random().toString(36).slice(2,7),t:v.t,source:source,w:v.snap.width,h:v.snap.height,
      cal:profile.pts,calNames:CAL.map(function(c){return c.name;}),
      darts:v.darts.map(function(d){return {tip:d.tip,miss:!d.score.m,score:d.score,label:label(d.score),moved:!!d.moved};}),jpeg:b};
    putShot(shot).then(refreshCount);
  },'image/jpeg',.88);
}
setInterval(pump,250);

/* live strip inside the game's camera panel */
function paintLive(){
  var el=document.getElementById('mbcamlive');if(!el)return;
  var txt,ds=D.darts.map(function(d){return d.score;}),gi=gameInfo(),prop=gi&&gi.proposal;
  if(run.err)txt=(run.err==='NotAllowedError'?'Camera blocked: allow it in your browser':'Camera did not start')+'. Tap Correct to type your darts';
  else if(run.starting)txt='Starting the camera';
  else if(!run.active)txt=profile?'Camera off':'Set up the camera first';
  else if(prop)txt=run.auto?'Taking this visit':'Is this right?';
  else if(D.phase==='full'||D.phase==='takeout')txt='Pull your darts out';
  else if(D.queue.length)txt='Visit read, waiting for the game';
  else txt=D.darts.length?'Dart '+D.darts.length+' seen':'Watching the board';
  try{if(gi&&gi.mode==='camera'&&window.__match.peek)window.__match.peek(D.phase==='full'||D.phase==='takeout'?[]:ds);}catch(e){}
  if(prop)ds=prop.map(function(d){return d;});
  var key=txt+'|'+ds.map(label).join(',')+'|'+(run.auto?1:0);
  if(el.dataset.k===key&&!run.auto)return;el.dataset.k=key;
  var h='<div class="camhead"><span class="dot'+(run.active?'':' off')+'" aria-hidden="true"></span><b>'+txt+'</b></div><div class="slots">';
  for(var i=0;i<3;i++){var d=ds[i];h+='<span class="slot'+(d?(d.m?' on':' miss'):'')+'">'+(d?label(d):'')+'</span>';}
  h+='</div>';
  if(run.auto){var p=Math.min(1,(Date.now()-run.auto.t0)/run.auto.ms);h+='<div class="bar"><i style="width:'+Math.round(p*100)+'%;animation:none"></i></div>';}
  el.innerHTML=h;
}
setInterval(function(){if(run.auto)paintLive();},120);

/* ---------- correction sheet: drag a marker onto each dart tip ---------- */
var sheet={open:false};
function openSheet(){
  var v=run.pending;
  if(!v){ /* nothing proposed yet: correct the darts seen so far */
    if(!D.darts.length&&!D.snap){try{window.__match.manual();}catch(e){}return;}
    v={darts:D.darts.slice(),snap:D.snap||snapshot(),t:Date.now(),partial:true};
    while(v.darts.length<3)v.darts.push({score:{n:0,m:0},tip:null,board:null,filled:true});
  }
  cancelAuto();
  sheet.open=true;sheet.v=v;sheet.sel=0;
  sheet.darts=v.darts.map(function(d){return {tip:d.tip?d.tip.slice():null,score:d.score,moved:false};});
  var o=layer();o.hidden=false;o.innerHTML='<div class="mbc-sheet"><div class="mbc-top"><b>Correct the darts</b><span>Drag a marker onto the tip of its dart. Tap a dart number first to place it.</span></div><div class="mbc-imgwrap"><canvas class="mbc-img"></canvas><canvas class="mbc-loupe" hidden></canvas></div><div class="mbc-darts"></div><div class="mbc-row"><button type="button" class="btn ghost" data-k="pad">Use the keypad</button><button type="button" class="btn primary" data-k="done">Done</button></div></div>';
  drawSheet();
}
function drawSheet(){
  var o=layer(),cv=o.querySelector('.mbc-img');if(!cv)return;
  var snap=sheet.v.snap,wrap=o.querySelector('.mbc-imgwrap'),maxW=wrap.clientWidth||360,maxH=Math.max(200,window.innerHeight-260);
  var s=Math.min(maxW/snap.width,maxH/snap.height),w=Math.round(snap.width*s),h=Math.round(snap.height*s),dpr=window.devicePixelRatio||1;
  cv.style.width=w+'px';cv.style.height=h+'px';cv.width=w*dpr;cv.height=h*dpr;
  var c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.drawImage(snap,0,0,w,h);
  sheet.darts.forEach(function(d,i){
    if(!d.tip)return;var x=d.tip[0]*w,y=d.tip[1]*h,on=i===sheet.sel;
    c.lineWidth=3;c.strokeStyle='#1D1B1A';c.beginPath();c.arc(x,y,on?13:11,0,7);c.stroke();
    c.lineWidth=2;c.strokeStyle=on?'#EC3C85':'#13ADEC';c.beginPath();c.arc(x,y,on?12:10,0,7);c.stroke();
    c.beginPath();c.moveTo(x-4,y);c.lineTo(x+4,y);c.moveTo(x,y-4);c.lineTo(x,y+4);c.stroke();
    c.font='700 12px Inter,system-ui,sans-serif';c.fillStyle='#F4EFF7';c.strokeStyle='#1D1B1A';c.lineWidth=3;c.strokeText(String(i+1),x+12,y-10);c.fillText(String(i+1),x+12,y-10);
  });
  var list=o.querySelector('.mbc-darts');
  list.innerHTML=sheet.darts.map(function(d,i){return '<button type="button" class="mbc-dart'+(i===sheet.sel?' on':'')+'" data-d="'+i+'"><small>Dart '+(i+1)+'</small><b>'+label(d.score)+'</b></button>';}).join('')
    +'<button type="button" class="mbc-dart miss" data-k="miss"><small>Set dart '+(sheet.sel+1)+' to</small><b>Miss</b></button>';
  sheet.geo={w:w,h:h};
}
function sheetPoint(e){var cv=layer().querySelector('.mbc-img'),r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];}
function setDartAt(i,nx,ny){
  var d=sheet.darts[i];d.tip=[Math.max(0,Math.min(1,nx)),Math.max(0,Math.min(1,ny))];d.moved=true;
  if(D.I2H){var b=apply(D.I2H,d.tip[0]*D.W,d.tip[1]*D.H);d.score=scoreAt(b[0],b[1]);}
}
function loupe(nx,ny,cx,cy){
  var o=layer(),l=o.querySelector('.mbc-loupe'),snap=sheet.v.snap;if(!l)return;
  var S=120,dpr=window.devicePixelRatio||1;l.hidden=false;l.width=S*dpr;l.height=S*dpr;l.style.width=S+'px';l.style.height=S+'px';
  var wrap=o.querySelector('.mbc-imgwrap').getBoundingClientRect();
  l.style.left=Math.max(0,Math.min(wrap.width-S,cx-wrap.left-S/2))+'px';l.style.top=Math.max(0,cy-wrap.top-S-30)+'px';
  var c=l.getContext('2d'),z=40;c.setTransform(dpr,0,0,dpr,0,0);
  c.drawImage(snap,nx*snap.width-z,ny*snap.height-z,z*2,z*2,0,0,S,S);
  c.strokeStyle='#EC3C85';c.lineWidth=1.5;c.beginPath();c.moveTo(S/2-10,S/2);c.lineTo(S/2+10,S/2);c.moveTo(S/2,S/2-10);c.lineTo(S/2,S/2+10);c.stroke();
}
function closeSheet(){sheet.open=false;var o=layer();o.hidden=true;o.innerHTML='';}
function sheetDone(){
  var v=sheet.v;
  v.darts=sheet.darts.map(function(d){return {tip:d.tip,score:d.score,moved:d.moved,board:null};});
  closeSheet();
  if(v.partial){ /* darts still coming: use what we have as the visit */
    D.darts=[];D.queue.unshift(v);setPhase('full');run.pending=null;
    var gi=gameInfo();if(gi&&gi.proposal){try{window.__match.manual();}catch(e){}}
    setTimeout(pump,30);return;
  }
  try{window.__match.proposeVisit(v.darts.map(function(d){return d.score;}));}catch(e){}
  run.pending=v;commitPending('corrected');
}

/* ---------- shared overlay layer ---------- */
function layer(){
  var o=document.getElementById('mbcam');
  if(!o){o=document.createElement('div');o.id='mbcam';o.hidden=true;document.body.appendChild(o);bindLayer(o);}
  return o;
}
var drag=null;
function bindLayer(o){
  o.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b||b.disabled)return;
    if(sheet.open){
      if(b.dataset.d!==undefined){sheet.sel=+b.dataset.d;drawSheet();return;}
      if(b.dataset.k==='miss'){var d=sheet.darts[sheet.sel];d.score={n:0,m:0};d.tip=null;d.moved=true;drawSheet();return;}
      if(b.dataset.k==='pad'){closeSheet();run.pending=null;try{window.__match.manual();}catch(err){}return;}
      if(b.dataset.k==='done'){sheetDone();return;}
    }
    if(wiz.open)wizClick(b);
  });
  o.addEventListener('pointerdown',function(e){
    if(sheet.open&&e.target.classList.contains('mbc-img')){
      var p=sheetPoint(e),best=-1,bd=1e9;
      sheet.darts.forEach(function(d,i){if(!d.tip)return;var dd=Math.hypot((d.tip[0]-p[0])*sheet.geo.w,(d.tip[1]-p[1])*sheet.geo.h);if(dd<bd){bd=dd;best=i;}});
      var i=bd<28?best:sheet.sel;sheet.sel=i;setDartAt(i,p[0],p[1]);drag={kind:'sheet',i:i};
      try{e.target.setPointerCapture(e.pointerId);}catch(err){}loupe(p[0],p[1],e.clientX,e.clientY);drawSheet();e.preventDefault();
    }
    if(wiz.open&&e.target.classList.contains('mbc-view'))wizDown(e);
  });
  o.addEventListener('pointermove',function(e){
    if(!drag)return;
    if(drag.kind==='sheet'){var p=sheetPoint(e);setDartAt(drag.i,p[0],p[1]);loupe(p[0],p[1],e.clientX,e.clientY);drawSheet();}
    else wizMove(e);
  });
  ['pointerup','pointercancel'].forEach(function(t){o.addEventListener(t,function(){if(!drag)return;var k=drag.kind;drag=null;var l=o.querySelector('.mbc-loupe');if(l)l.hidden=true;if(k==='sheet')drawSheet();else wizUp();});});
  window.addEventListener('resize',function(){if(sheet.open)drawSheet();});
}

/* ---------- setup wizard ---------- */
var wiz={open:false,step:0};
var STEPS=['Camera','Placement','Calibrate','Light','Test'];
function openWizard(){
  stopRun();
  var o=layer();o.hidden=false;wiz.open=true;wiz.step=0;wiz.p=profile?JSON.parse(JSON.stringify(profile)):{auto:true,collect:true};
  wiz.info=null;wiz.err=null;wiz.cams=[];wiz.tests=[];
  renderWiz();
}
function closeWizard(){
  wiz.open=false;cancelAnimationFrame(wiz.raf);stopDetector();stopStream();var o=layer();o.hidden=true;o.innerHTML='';
  if(wiz.unsub){wiz.unsub();wiz.unsub=null;}
  run.err=null;redrawGame();
}
function stepsBar(){return '<div class="mbc-steps">'+STEPS.map(function(s,i){return '<span class="'+(i===wiz.step?'on':i<wiz.step?'done':'')+'">'+(i+1)+' '+s+'</span>';}).join('')+'</div>';}
function renderWiz(){
  var o=layer(),p=wiz.p,h='<div class="mbc-wiz"><div class="mbc-head"><b>Camera setup</b><button type="button" class="ico" data-w="close" aria-label="Close">✕</button></div>'+stepsBar();
  var s=wiz.step;
  if(!supported()){
    h+='<div class="mbc-card"><h2>No camera here</h2><p>This page can’t use a camera. Open the Master Baller web version on your phone (it needs an https address), or use the Android app.</p><p class="cmuted">Until then, Tap to enter works as before.</p></div><div class="mbc-row"><button type="button" class="btn primary" data-w="close">OK</button></div></div>';
    o.innerHTML=h;return;
  }
  if(s===0){
    h+='<div class="mbc-card"><h2>Your camera</h2><p>Use the back camera of a phone or tablet, or a webcam. One camera is enough. The phone stays near the board and shows the pitch while you play.</p>';
    if(wiz.info){var i=wiz.info,good=Math.min(i.w,i.h)>=700,ok=Math.min(i.w,i.h)>=470;
      h+='<ul class="mbc-checks"><li class="'+(good?'g':ok?'a':'r')+'">Picture '+i.w+' x '+i.h+(good?' (good)':ok?' (works, more is better)':' (too low)')+'</li>'
        +'<li class="'+(wiz.speed==null?'a':wiz.speed<45?'g':wiz.speed<110?'a':'r')+'">'+(wiz.speed==null?'Checking the phone’s speed':'Phone speed '+Math.round(wiz.speed)+' ms per look'+(wiz.speed<45?' (fast)':wiz.speed<110?' (fine)':' (slow, close other apps)'))+'</li></ul>';
      if(wiz.cams.length>1)h+='<label class="flabel" for="mbc-cam">Camera</label><select id="mbc-cam" class="finput">'+wiz.cams.map(function(c,k){return '<option value="'+c.deviceId+'"'+(c.deviceId===p.deviceId?' selected':'')+'>'+(c.label||('Camera '+(k+1)))+'</option>';}).join('')+'</select>';
      h+='<div class="mbc-viewwrap"><canvas class="mbc-view"></canvas></div>';
    }
    if(wiz.err)h+='<p class="mbc-err">'+wiz.err+'</p>';
    h+='</div><div class="mbc-row">'+(wiz.info?'<button type="button" class="btn primary" data-w="next">Next</button>':'<button type="button" class="btn primary" data-w="start">Start the camera</button>')+'</div>';
  }
  if(s===1){
    h+='<div class="mbc-card"><h2>Place the phone</h2><ul class="mbc-tips"><li>40 to 80 cm from the board, below or to the side of it, out of the throwing line.</li><li>As straight on as you can: the board should look round, not like a thin oval.</li><li>The whole board must be in the picture, numbers included. Fill as much of the picture as you can.</li><li>Fix the phone so it can’t move. If it moves, calibrate again.</li></ul><div class="mbc-viewwrap"><canvas class="mbc-view"></canvas></div></div><div class="mbc-row"><button type="button" class="btn ghost" data-w="back">Back</button><button type="button" class="btn primary" data-w="next">The board is in view</button></div>';
  }
  if(s===2){
    var n=wiz.calIdx||0,done=p.pts&&p.pts.length===4&&n>=4;
    h+='<div class="mbc-card"><h2>Calibrate</h2>'+(done?'<p>Check that the drawn rings sit on the wires of your board. Drag a point to fine tune it.</p>'+qualityHtml():'<p>Tap where the <b>outer double wire</b> meets the wire between <b>'+CAL[n].name+'</b>. Point '+(n+1)+' of 4.</p>')
      +'<div class="mbc-calrow">'+miniBoard(n)+'<div class="mbc-viewwrap"><canvas class="mbc-view"></canvas><canvas class="mbc-loupe" hidden></canvas></div></div></div>'
      +'<div class="mbc-row"><button type="button" class="btn ghost" data-w="recal">Start over</button><button type="button" class="btn primary" data-w="next"'+(done?'':' disabled')+'>Rings look right</button></div>';
  }
  if(s===3){
    var L=wiz.light;
    h+='<div class="mbc-card"><h2>Light</h2><p>Turn on the light you play with. A ring light around the board works best: no shadows of the darts.</p>';
    if(!L)h+='<p class="cmuted">Measuring for three seconds, keep the board clear.</p>';
    else h+='<ul class="mbc-checks"><li class="'+L.bc+'">'+L.bt+'</li><li class="'+L.cc+'">'+L.ct+'</li><li class="'+L.nc+'">'+L.nt+'</li><li class="'+L.fc+'">'+L.ft+'</li></ul>';
    h+='<div class="mbc-viewwrap"><canvas class="mbc-view"></canvas></div></div><div class="mbc-row"><button type="button" class="btn ghost" data-w="back">Back</button><button type="button" class="btn ghost" data-w="relight">Measure again</button><button type="button" class="btn primary" data-w="next"'+(L?'':' disabled')+'>Next</button></div>';
  }
  if(s===4){
    var T=wiz.tests,last=T[T.length-1];
    h+='<div class="mbc-card"><h2>Test throws</h2><p>Throw one dart at a time. Check the score, then pull the dart out before the next one.</p>'
      +'<div class="mbc-test"><b>'+(wiz.testMsg||'Throw a dart')+'</b>'+(last&&last.pending?'<div class="mbc-big">'+label(last.score)+'</div><div class="mbc-row"><button type="button" class="btn ghost" data-w="wrong">Wrong</button><button type="button" class="btn primary" data-w="right">Right</button></div>':'')+'</div>'
      +'<p class="cmuted">'+T.filter(function(t){return t.ok!=null;}).length+' tested, '+T.filter(function(t){return t.ok;}).length+' right.'+(T.some(function(t){return t.ok===false;})?' If many are wrong: check the calibration, move the phone more in front of the board, or improve the light.':'')+'</p>'
      +'<div class="mbc-viewwrap"><canvas class="mbc-view"></canvas></div>'
      +'<label class="mbc-switch"><input type="checkbox" data-w="auto"'+(p.auto!==false?' checked':'')+'> Take each visit automatically after two seconds (tap Correct to stop it)</label>'
      +'<label class="mbc-switch"><input type="checkbox" data-w="collect"'+(p.collect!==false?' checked':'')+'> Save photos of my visits to train a smarter camera ('+shotCount+' saved)</label>'
      +'</div><div class="mbc-row"><button type="button" class="btn ghost" data-w="back">Back</button><button type="button" class="btn primary" data-w="finish">Save and finish</button></div>';
  }
  h+='</div>';o.innerHTML=h;
  var sel=o.querySelector('#mbc-cam');if(sel)sel.addEventListener('change',function(){p.deviceId=sel.value;wiz.info=null;startWizCamera();});
  o.querySelectorAll('input[data-w]').forEach(function(inp){inp.addEventListener('change',function(){p[inp.dataset.w]=inp.checked;});});
  loopView();
}
function miniBoard(n){
  var s='<svg class="mbc-mini" viewBox="-60 -60 120 120" aria-hidden="true"><circle r="56" fill="#1C1829" stroke="#3A3350"/>';
  for(var i=0;i<20;i++){var a=(i*18-9)*Math.PI/180,b=((i+1)*18-9)*Math.PI/180;s+='<path d="M0 0 L'+(50*Math.sin(a)).toFixed(1)+' '+(-50*Math.cos(a)).toFixed(1)+' A50 50 0 0 1 '+(50*Math.sin(b)).toFixed(1)+' '+(-50*Math.cos(b)).toFixed(1)+'Z" fill="'+(i%2?'#E9E1C8':'#2A2440')+'" stroke="#3A3350" stroke-width=".4"/>';}
  CAL.forEach(function(c,k){var q=polar(50,c.a);s+='<circle cx="'+q[0].toFixed(1)+'" cy="'+q[1].toFixed(1)+'" r="'+(k===n?5:3)+'" fill="'+(k<n?'#13ADEC':k===n?'#EC3C85':'#8D8A96')+'" stroke="#1D1B1A"/>';});
  var t=polar(57,0);s+='<text x="'+t[0]+'" y="'+(t[1]+1)+'" font-size="8" text-anchor="middle" fill="#F4EFF7" font-family="Inter,sans-serif" font-weight="700">20</text>';
  return s+'</svg>';
}
function qualityHtml(){
  var q=wiz.quality;if(!q)return '';
  var items=[];
  items.push('<li class="'+(q.size>=0.55?'g':q.size>=0.35?'a':'r')+'">'+(q.size>=0.55?'The board fills the picture well':q.size>=0.35?'The board is a bit small: move the phone closer if you can':'The board is too small: move the phone closer')+'</li>');
  items.push('<li class="'+(q.tilt<=40?'g':q.tilt<=60?'a':'r')+'">'+(q.tilt<=40?'Good angle':q.tilt<=60?'Steep angle: works, a more frontal view is better':'Too steep: move the phone more in front of the board')+' ('+Math.round(q.tilt)+'°)</li>');
  return '<ul class="mbc-checks">'+items.join('')+'</ul>';
}
function startWizCamera(){
  wiz.err=null;
  return startStream(wiz.p.deviceId).then(function(info){
    wiz.info=info;wiz.p.deviceId=info.settings&&info.settings.deviceId||wiz.p.deviceId;wiz.p.label=info.label;
    return listCameras().then(function(l){wiz.cams=l;});
  }).then(function(){
    /* speed: how long one look at the board takes on this phone */
    var c=document.createElement('canvas'),W=PROC_W,H=Math.round(PROC_W*video.videoHeight/Math.max(1,video.videoWidth));c.width=W;c.height=H;var x=c.getContext('2d',{willReadFrequently:true}),t0=performance.now();
    for(var i=0;i<5;i++){x.drawImage(video,0,0,W,H);var d=x.getImageData(0,0,W,H).data,s=0;for(var j=0;j<d.length;j+=16)s+=d[j];}
    wiz.speed=(performance.now()-t0)/5*1.6;
    wiz.p.proc=wiz.speed<30?960:wiz.speed<70?800:640;
    renderWiz();
  }).catch(function(e){
    wiz.err=e&&e.name==='NotAllowedError'?'The camera is blocked. Allow the camera for this page in your browser settings and try again.':e&&e.name==='NotFoundError'?'No camera found.':'The camera did not start ('+(e&&e.name||'error')+').';
    renderWiz();
  });
}
/* live view with the calibration overlay */
function viewGeo(){
  var cv=layer().querySelector('.mbc-view');if(!cv||!video.videoWidth)return null;
  var wrap=cv.parentNode,maxW=wrap.clientWidth||340,maxH=Math.max(180,Math.min(window.innerHeight*.5,520)),vw=video.videoWidth,vh=video.videoHeight;
  var s=Math.min(maxW/vw,maxH/vh);return {cv:cv,w:Math.round(vw*s),h:Math.round(vh*s)};
}
function loopView(){
  cancelAnimationFrame(wiz.raf);
  (function frame(){
    if(!wiz.open)return;
    var g=viewGeo();
    if(g){
      var dpr=window.devicePixelRatio||1,cv=g.cv;
      if(cv.width!==g.w*dpr){cv.width=g.w*dpr;cv.height=g.h*dpr;cv.style.width=g.w+'px';cv.style.height=g.h+'px';}
      var c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.drawImage(video,0,0,g.w,g.h);
      drawOverlay(c,g.w,g.h);
    }
    wiz.raf=requestAnimationFrame(frame);
  })();
}
function drawOverlay(c,w,h){
  var p=wiz.p,s=wiz.step;
  if(s===1){c.strokeStyle='rgba(244,239,247,.35)';c.lineWidth=1;c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,h);c.moveTo(0,h/2);c.lineTo(w,h/2);c.stroke();}
  if(s>=2&&p.pts){
    var pts=p.pts.map(function(q){return [q[0]*w,q[1]*h];});
    if(pts.length===4&&(wiz.calIdx||0)>=4){
      var H=homography(CAL.map(function(cc){return polar(R_DOUT,cc.a);}),pts);
      if(H){
        c.lineWidth=1.5;c.strokeStyle=s===2?'rgba(236,60,133,.9)':'rgba(236,60,133,.5)';
        [R_BULL,R_OBULL,R_TIN,R_TOUT,R_DIN,R_DOUT].forEach(function(r){c.beginPath();for(var k=0;k<=72;k++){var b=polar(r,k*5),q=apply(H,b[0],b[1]);if(k)c.lineTo(q[0],q[1]);else c.moveTo(q[0],q[1]);}c.stroke();});
        for(var k=0;k<20;k++){var a=k*18+9,b1=polar(R_OBULL,a),b2=polar(R_DOUT,a),q1=apply(H,b1[0],b1[1]),q2=apply(H,b2[0],b2[1]);c.beginPath();c.moveTo(q1[0],q1[1]);c.lineTo(q2[0],q2[1]);c.stroke();}
        c.font='700 11px Inter,sans-serif';c.fillStyle='#F4EFF7';c.textAlign='center';c.textBaseline='middle';
        for(k=0;k<20;k++){var b3=polar(190,k*18),q3=apply(H,b3[0],b3[1]);c.strokeStyle='#1D1B1A';c.lineWidth=3;c.strokeText(String(ORDER[k]),q3[0],q3[1]);c.fillText(String(ORDER[k]),q3[0],q3[1]);}
      }
    }
    if(s===2)pts.forEach(function(q,i){c.lineWidth=3;c.strokeStyle='#1D1B1A';c.beginPath();c.arc(q[0],q[1],9,0,7);c.stroke();c.lineWidth=2;c.strokeStyle=i===wiz.dragI?'#EC3C85':'#13ADEC';c.beginPath();c.arc(q[0],q[1],8,0,7);c.stroke();c.beginPath();c.moveTo(q[0]-3,q[1]);c.lineTo(q[0]+3,q[1]);c.moveTo(q[0],q[1]-3);c.lineTo(q[0],q[1]+3);c.stroke();});
  }
  if(s===4){
    D.darts.forEach(function(d){if(!d.tip)return;var x=d.tip[0]*w,y=d.tip[1]*h;c.lineWidth=2;c.strokeStyle='#EC3C85';c.beginPath();c.arc(x,y,9,0,7);c.stroke();});
    var t=wiz.tests[wiz.tests.length-1];if(t&&t.fix){c.strokeStyle='#13ADEC';c.beginPath();c.arc(t.fix[0]*w,t.fix[1]*h,9,0,7);c.stroke();}
  }
}
function viewPoint(e){var cv=layer().querySelector('.mbc-view'),r=cv.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];}
function wizLoupe(np,e){
  var o=layer(),l=o.querySelector('.mbc-loupe');if(!l||!video.videoWidth)return;
  var S=120,dpr=window.devicePixelRatio||1,wrap=o.querySelector('.mbc-viewwrap').getBoundingClientRect();l.hidden=false;l.width=S*dpr;l.height=S*dpr;l.style.width=S+'px';l.style.height=S+'px';
  l.style.left=Math.max(0,Math.min(wrap.width-S,e.clientX-wrap.left-S/2))+'px';l.style.top=Math.max(0,e.clientY-wrap.top-S-34)+'px';
  var c=l.getContext('2d'),z=video.videoWidth*.035;c.setTransform(dpr,0,0,dpr,0,0);
  c.drawImage(video,np[0]*video.videoWidth-z,np[1]*video.videoHeight-z,z*2,z*2,0,0,S,S);
  c.strokeStyle='#EC3C85';c.lineWidth=1.5;c.beginPath();c.moveTo(S/2-12,S/2);c.lineTo(S/2+12,S/2);c.moveTo(S/2,S/2-12);c.lineTo(S/2,S/2+12);c.stroke();
}
function wizDown(e){
  var np=viewPoint(e),p=wiz.p;
  if(wiz.step===2){
    p.pts=p.pts||[];var n=wiz.calIdx||0;
    if(n<4){p.pts[n]=np;wiz.dragI=n;drag={kind:'wiz'};}
    else{var g=viewGeo(),best=-1,bd=1e9;p.pts.forEach(function(q,i){var d=Math.hypot((q[0]-np[0])*g.w,(q[1]-np[1])*g.h);if(d<bd){bd=d;best=i;}});if(bd<40){wiz.dragI=best;p.pts[best]=np;drag={kind:'wiz'};}}
    if(drag){try{e.target.setPointerCapture(e.pointerId);}catch(err){}wizLoupe(np,e);}
    e.preventDefault();
  }
  if(wiz.step===4){var t=wiz.tests[wiz.tests.length-1];if(t&&t.wrong){t.fix=np;fixTest(t);}}
}
function wizMove(e){if(wiz.step===2&&wiz.dragI!=null){var np=viewPoint(e);wiz.p.pts[wiz.dragI]=np;wizLoupe(np,e);}}
function wizUp(){
  if(wiz.step===2&&wiz.dragI!=null){
    var n=wiz.calIdx||0;wiz.dragI=null;
    if(n<4){wiz.calIdx=n+1;}
    if(wiz.calIdx>=4)computeQuality();
    renderWiz();
  }
}
function computeQuality(){
  var p=wiz.p,vw=video.videoWidth,vh=video.videoHeight;
  var pts=p.pts.map(function(q){return [q[0]*vw,q[1]*vh];}),H=homography(CAL.map(function(c){return polar(R_DOUT,c.a);}),pts);
  if(!H){wiz.quality=null;return;}
  var pose=poseFrom(H,vw,vh),xs=pts.map(function(q){return q[0];}),ys=pts.map(function(q){return q[1];});
  var span=Math.max(Math.max.apply(null,xs)-Math.min.apply(null,xs),Math.max.apply(null,ys)-Math.min.apply(null,ys));
  wiz.quality={size:span/Math.min(vw,vh),tilt:pose.tilt,f:pose.f};
}
function measureLight(){
  wiz.light=null;renderWiz();
  setupGeometry(wiz.p);
  var samples=[],diffs=[],prev=null,n=0;
  (function step(){
    if(!wiz.open||wiz.step!==3)return;
    grab();var g=D.gray,box=D.roiBox,s=0,ss=0,cnt=0,hi=0,dsum=0,dcnt=0;
    for(var y=box[1];y<=box[3];y+=2)for(var x=box[0],i=y*D.W+x;x<=box[2];x+=2,i+=2){if(!D.roi[i])continue;var v=g[i];s+=v;ss+=v*v;cnt++;if(v>=250)hi++;if(prev){var d=v-prev[i];dsum+=d<0?-d:d;dcnt++;}}
    var mean=s/cnt,sd=Math.sqrt(Math.max(0,ss/cnt-mean*mean));samples.push({mean:mean,sd:sd,hi:hi/cnt});if(dcnt)diffs.push(dsum/dcnt);
    prev=g.slice();
    if(++n<30){setTimeout(step,100);return;}
    var m=samples.reduce(function(a,b){return a+b.mean;},0)/samples.length,sd2=samples.reduce(function(a,b){return a+b.sd;},0)/samples.length,hi2=samples.reduce(function(a,b){return a+b.hi;},0)/samples.length;
    var means=samples.map(function(x){return x.mean;}),mm=Math.max.apply(null,means)-Math.min.apply(null,means);
    var noise=diffs.length?diffs.reduce(function(a,b){return a+b;},0)/diffs.length:2;
    wiz.p.noise=noise;wiz.p.thr=Math.round(Math.max(14,Math.min(42,noise*6+10)));
    wiz.light={
      bc:m<55?'r':m<85?'a':m>210?'a':'g',bt:m<55?'Too dark: turn on more light':m<85?'A bit dark: more light helps':m>210?'Very bright: check for glare':'Brightness is good',
      cc:sd2<22?'a':hi2>.04?'a':'g',ct:sd2<22?'Low contrast: the board looks flat':hi2>.04?'Some glare on the board: light from a different angle':'Contrast is good',
      nc:noise<3.5?'g':noise<7?'a':'r',nt:noise<3.5?'The picture is calm':noise<7?'Some picture noise: more light makes it calmer':'Lots of picture noise: add light',
      fc:mm<3?'g':mm<8?'a':'r',ft:mm<3?'No flicker':mm<8?'Slight flicker in the light':'The light flickers: try another lamp'
    };
    renderWiz();
  })();
}
function startTest(){
  wiz.tests=[];wiz.testMsg='Throw a dart';
  if(!startDetector(wiz.p)){wiz.testMsg='Calibration failed, go back one step';renderWiz();return;}
  if(wiz.unsub)wiz.unsub();
  wiz.unsub=onEvent(function(type,data){
    if(!wiz.open||wiz.step!==4)return;
    if(type==='dart'){wiz.tests.push({score:data.score,tip:data.tip,pending:true});wiz.testMsg='Dart seen';D.queue=[];renderWiz();}
    if(type==='visit')D.queue=[];
    if(type==='takeout'){wiz.testMsg='Throw a dart';D.darts=[];D.queue=[];renderWiz();}
  });
}
function fixTest(t){
  if(!D.I2H)return;var b=apply(D.I2H,t.fix[0]*D.W,t.fix[1]*D.H);t.fixScore=scoreAt(b[0],b[1]);
  var e=Math.hypot((t.fix[0]-t.tip[0])*D.W,(t.fix[1]-t.tip[1])*D.H);t.errPx=e;
  wiz.testMsg='You marked '+label(t.fixScore)+'. Pull the dart out and throw the next one.';t.wrong=false;renderWiz();
}
function wizClick(b){
  var a=b.dataset.w,p=wiz.p;
  if(a==='close'){closeWizard();return;}
  if(a==='start'){startWizCamera();return;}
  if(a==='back'){if(wiz.step===4)stopDetector();wiz.step=Math.max(0,wiz.step-1);renderWiz();return;}
  if(a==='recal'){p.pts=[];wiz.calIdx=0;wiz.quality=null;renderWiz();return;}
  if(a==='relight'){measureLight();return;}
  if(a==='next'){
    wiz.step++;
    if(wiz.step===2){wiz.calIdx=p.pts&&p.pts.length===4?4:0;if(wiz.calIdx===4)computeQuality();}
    renderWiz();
    if(wiz.step===3)measureLight();
    if(wiz.step===4)startTest();
    return;
  }
  if(a==='right'||a==='wrong'){
    var t=wiz.tests[wiz.tests.length-1];if(!t)return;t.pending=false;t.ok=a==='right';
    if(a==='wrong'){t.wrong=true;wiz.testMsg='Tap the tip of the dart in the picture below';}else wiz.testMsg='Pull the dart out and throw the next one';
    renderWiz();return;
  }
  if(a==='finish'){
    p.w=video.videoWidth;p.h=video.videoHeight;
    var errs=wiz.tests.filter(function(t){return t.errPx;}).map(function(t){return t.errPx;});
    p.tests={n:wiz.tests.filter(function(t){return t.ok!=null;}).length,right:wiz.tests.filter(function(t){return t.ok;}).length};
    profile=p;saveProfile(p);
    /* finishing the setup no longer switches the default input: Tap to enter stays the default until the player picks Camera (Jur, 17 Dec) */
    closeWizard();return;
  }
}

/* ---------- export training photos as one zip ---------- */
function loadJsZip(){
  if(window.JSZip)return Promise.resolve(window.JSZip);
  return new Promise(function(res,rej){var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';s.onload=function(){res(window.JSZip);};s.onerror=rej;document.head.appendChild(s);});
}
function exportShots(){
  return Promise.all([allShots(),loadJsZip()]).then(function(r){
    var shots=r[0],Z=new r[1](),meta=[];
    shots.forEach(function(s){Z.file('images/'+s.id+'.jpg',s.jpeg);var m=Object.assign({},s);delete m.jpeg;m.image='images/'+s.id+'.jpg';meta.push(m);});
    Z.file('labels.json',JSON.stringify({format:'master-baller-darts-v1',board:{bull:R_BULL,outerBull:R_OBULL,trebleIn:R_TIN,trebleOut:R_TOUT,doubleIn:R_DIN,doubleOut:R_DOUT,calibrationAngles:CAL.map(function(c){return c.a;})},note:'tip and cal are fractions of image width and height; cal are the 4 points where the outer double wire meets the wires between 20|1, 6|10, 3|19 and 11|14',shots:meta},null,1));
    return Z.generateAsync({type:'blob'});
  }).then(function(blob){
    var name='master-baller-training-'+new Date().toISOString().slice(0,10)+'.zip';
    if(window.MBApp&&MBApp.saveFile)return MBApp.saveFile(blob,name); /* the Android app: the share sheet, where you can save it or send it */
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='master-baller-training-'+new Date().toISOString().slice(0,10)+'.zip';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},4000);
  });
}

/* ---------- clicks from the game's own screens ---------- */
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-mbcam]');if(!b)return;
  var a=b.dataset.mbcam;e.preventDefault();e.stopPropagation();
  if(a==='setup')openWizard();
  if(a==='correct')openSheet();
  if(a==='export')exportShots().catch(function(){alertBox('Export did not work here. Try the web version on your phone.');});
},true);
function alertBox(msg){var o=layer();o.hidden=false;o.innerHTML='<div class="mbc-wiz"><div class="mbc-card"><p>'+msg+'</p></div><div class="mbc-row"><button type="button" class="btn primary" data-w="close">OK</button></div></div>';wiz.open=true;}

/* ---------- styles ---------- */
var css=document.createElement('style');css.textContent=[
'#mbcam{position:fixed;inset:0;z-index:70;background:#16131F;overflow:auto;-webkit-overflow-scrolling:touch}',
'#mbcam[hidden]{display:none}',
'.mbc-wiz,.mbc-sheet{max-width:560px;margin:0 auto;padding:12px 14px 24px;display:flex;flex-direction:column;gap:10px}',
'.mbc-head{display:flex;align-items:center;justify-content:space-between}.mbc-head b{font-family:var(--display);font-weight:400;font-size:13px;color:var(--pink)}',
'.mbc-steps{display:flex;gap:4px;flex-wrap:wrap}.mbc-steps span{font-size:11px;font-weight:700;padding:4px 8px;border-radius:10px;background:#231E33;color:var(--muted)}.mbc-steps span.on{background:var(--pink);color:var(--soot)}.mbc-steps span.done{color:var(--bluel)}',
'.mbc-card{background:var(--slate);border:2px solid var(--line);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:9px}',
'.mbc-card h2{margin:0;font-family:var(--display);font-weight:400;font-size:14px;line-height:1.4}.mbc-card p{margin:0;font-size:14px}',
'.mbc-tips{margin:0;padding-left:18px;font-size:14px;display:flex;flex-direction:column;gap:4px}',
'.mbc-checks{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px;font-size:14px;font-weight:600}.mbc-checks li::before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px;vertical-align:0}.mbc-checks li.g::before{background:var(--green)}.mbc-checks li.a::before{background:#F5C542}.mbc-checks li.r::before{background:#FF5A5A}',
'.mbc-viewwrap{position:relative;display:flex;justify-content:center;width:100%}.mbc-view{display:block;border-radius:10px;border:2px solid var(--edge);touch-action:none;aspect-ratio:auto}',
'.mbc-loupe{position:absolute;border-radius:50%;border:3px solid var(--pink);box-shadow:0 4px 14px rgba(0,0,0,.6);pointer-events:none;background:#000;aspect-ratio:auto}',
'.mbc-calrow{display:grid;grid-template-columns:64px 1fr;gap:8px;align-items:start}.mbc-mini{width:64px;height:64px}',
'.mbc-row{display:flex;gap:8px}.mbc-row .btn{flex:1;min-height:48px}',
'.mbc-err{color:#FF7A9A;font-weight:700}',
'.mbc-test{display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center;background:#1C1829;border-radius:12px;padding:10px}.mbc-big{font-family:var(--display);font-size:28px;color:var(--pink)}.mbc-test .mbc-row{width:100%}',
'.mbc-switch{display:flex;gap:10px;align-items:flex-start;font-size:14px}.mbc-switch input{width:22px;height:22px;flex:0 0 auto;accent-color:#EC3C85}',
'.mbc-top{display:flex;flex-direction:column;gap:3px}.mbc-top b{font-family:var(--display);font-weight:400;font-size:13px;color:var(--pink)}.mbc-top span{font-size:13px;color:var(--muted)}',
'.mbc-imgwrap{position:relative;display:flex;justify-content:center}.mbc-img{display:block;border-radius:10px;border:2px solid var(--edge);touch-action:none;aspect-ratio:auto}',
'.mbc-darts{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.mbc-dart{min-height:58px;border:2px solid var(--edge);background:#2A2440;border-radius:10px;box-shadow:0 3px 0 var(--well);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:var(--chalk)}.mbc-dart small{font-size:11px;color:var(--muted);font-weight:700}.mbc-dart b{font-family:var(--display);font-weight:400;font-size:13px}.mbc-dart.on{background:var(--pink);color:var(--soot)}.mbc-dart.on small{color:var(--soot)}.mbc-dart.miss b{color:var(--bluel)}',
'.dot.off{background:#8D8A96;box-shadow:none;animation:none}',
'.camreal .slots{justify-content:center}.camreal .slot{flex:0 0 76px;height:44px;font-size:14px}',
'#app.camfull{max-width:none}#app.camfull .stage canvas{max-height:calc(100dvh - 150px);width:auto;max-width:100%;margin:0 auto}',
'#app.camfull #panel{max-width:560px;width:100%;margin:0 auto}'
].join('\n');
document.head.appendChild(css);

/* ---------- public api ---------- */
var api={
  status:function(){return {active:run.active,phase:D.phase,darts:D.darts.map(function(d){return d.score;}),queue:D.queue.length,err:run.err};},
  profile:function(){return profile;},
  hasProfile:function(){return !!profile;},
  supported:supported,
  shots:function(){return shotCount;}
};
window.MBCam={paint:paintLive,open:openWizard,correct:openSheet,exportShots:exportShots,clearShots:function(){return clearShots().then(refreshCount);},api:api,
  _test:{D:D,run:run,scoreAt:scoreAt,homography:homography,poseFrom:poseFrom,apply:apply,inv3:inv3,setProfile:function(p){profile=p;saveProfile(p);},startRun:startRun,stopRun:stopRun,polar:polar,CAL:CAL}};
})();
