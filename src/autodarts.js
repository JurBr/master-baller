/* Master Baller: Autodarts as score input.
   Autodarts (the Board Manager or Winmau Autodarts desktop app) runs on the same computer as the game.
   This module reads its local API and hands every visit to the game through window.__match.proposeVisit.
     ws://localhost:3180/api/events   pushed updates (tried first)
     http://localhost:3180/api/state  polled when the websocket gives nothing
   A state looks like {connected, event:'throwDetected', running, status:'throw', throws:[{segmentNumber, multiplier, bed, ...}]}.
   Older versions nest the field as throws[i].segment.{number, multiplier, bed}; both shapes are read.
   The throws list holds the darts of the visit on the board; it empties after the takeout. */
(function(){
'use strict';
var HKEY='mbAutoHost';
function host(){try{return (localStorage.getItem(HKEY)||'localhost:3180').trim().replace(/^https?:\/\//,'').replace(/\/+$/,'');}catch(e){return 'localhost:3180';}}
function setHost(h){try{localStorage.setItem(HKEY,String(h||'').trim());}catch(e){}}

/* ---------- a short log to find problems ---------- */
var LOG=[];
function log(t){var d=new Date();LOG.push(('0'+d.getMinutes()).slice(-2)+':'+('0'+d.getSeconds()).slice(-2)+'.'+String(d.getMilliseconds()).padStart(3,'0').slice(0,1)+' '+t);if(LOG.length>150)LOG.shift();}
var lastG='';
function logGame(gi){if(!gi)return;var k='game kind='+gi.kind+' prop='+(gi.proposal?gi.proposal.map(label).join(','):'-')+' manual='+gi.manual+' used='+run.used+' proposed='+run.proposed;if(k!==lastG){lastG=k;log(k);}}

/* ---------- reading Autodarts ---------- */
var A={ws:null,wsOk:false,wsTried:0,poll:null,pollOk:false,pollErr:'',lastMsg:0,state:null,want:false,idleSince:0,raw:'',via:''};
function lc(s){return String(s==null?'':s).toLowerCase();}
function findState(o,depth){
  if(!o||typeof o!=='object'||(depth||0)>3)return null;
  if(Array.isArray(o.throws)||'status' in o&&('event' in o||'running' in o))return o;
  var keys=['data','state','payload','body','message'];
  for(var i=0;i<keys.length;i++){var r=findState(o[keys[i]],(depth||0)+1);if(r)return r;}
  return null;
}
function toDart(t){
  if(!t||typeof t!=='object')return null;
  var s=t.segment&&typeof t.segment==='object'?t.segment:t;
  var n=+(s.number!=null?s.number:s.segmentNumber!=null?s.segmentNumber:0)||0;
  var m=+(s.multiplier!=null?s.multiplier:t.multiplier!=null?t.multiplier:0)||0;
  var bed=lc(s.bed||t.bed),name=lc(s.name||t.segmentName);
  if(!m||!n||bed.indexOf('outside')>=0||name==='outside'||name==='miss'||name==='m0')return {n:0,m:0};
  if(name.indexOf('bull')>=0&&name!=='25')n=25;
  if(n===25)return {n:25,m:m>=2?2:1};
  if(n<1||n>20)return {n:0,m:0};
  m=Math.max(1,Math.min(3,m));
  var d={n:n,m:m};
  if(m===1)d.ring=bed.indexOf('outer')>=0?'outer':'inner';
  return d;
}
/* the exact spot of a dart, for Dart Pool: x to the right and y down, in millimetres from the bull.
   Autodarts sends coordsX to the right and coordsY up, with 1 on the outside of the double ring (170 mm). That was seen in public
   captures of version 2.1, not on every version, so it is checked against the field that Autodarts names: when it does not fit,
   the other ways to read it are tried, and if none fits the middle of the field is used. */
var RING=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],SCALES=[[170,-1],[170,1],[1,-1],[1,1]],scaleNow=0;
function bedR(d){return d.n===25?(d.m===2?[0,6.4,0]:[6.4,15.9,11]):d.m===2?[162,170,166]:d.m===3?[99,107,103]:d.ring==='outer'?[107,162,134]:[15.9,99,57];}
function spot(t,d){
  var c=t.coords||{},x=t.coordsX!=null?t.coordsX:c.x,y=t.coordsY!=null?t.coordsY:c.y;
  x=x==null?NaN:+x;y=y==null?NaN:+y;var ok=isFinite(x)&&isFinite(y);
  if(!d.m){if(ok&&(x||y)){d.x=x*SCALES[scaleNow][0];d.y=y*SCALES[scaleNow][0]*SCALES[scaleNow][1];}return d;}
  var b=bedR(d),a=RING.indexOf(d.n)*18*Math.PI/180;
  if(ok)for(var k=0;k<4;k++){
    var i=(scaleNow+k)%4,X=x*SCALES[i][0],Y=y*SCALES[i][0]*SCALES[i][1],r=Math.sqrt(X*X+Y*Y),o=Math.atan2(X,-Y)-a;o=Math.abs(Math.atan2(Math.sin(o),Math.cos(o)))*r;
    if(r>b[0]-6&&r<b[1]+6&&(d.n===25||o<r*.158+6)){if(i!==scaleNow){scaleNow=i;log('coordinates read as scale '+SCALES[i].join(' '));}d.x=X;d.y=Y;return d;}
  }
  log('no usable spot for '+label(d)+': '+x+' '+y);
  d.x=d.n===25?0:Math.sin(a)*b[2];d.y=d.n===25?-b[2]:-Math.cos(a)*b[2];return d;
}
/* 'takeout' alone is the status right after the third dart; the takeout itself shows as takeout started / in progress / finished */
function takeLike(st){if(!st)return false;var s=lc(st.status).replace(/[^a-z]/g,''),e=lc(st.event).replace(/[^a-z]/g,'');return (s.indexOf('takeout')>=0&&s!=='takeout')||e.indexOf('takeout')>=0;}
function onState(st){
  var prev=A.state,has=Array.isArray(st.throws);
  A.state={status:st.status!=null?st.status:prev&&prev.status,event:st.event!=null?st.event:prev&&prev.event,running:st.running!=null?st.running:prev&&prev.running,connected:st.connected,
    darts:has?st.throws.map(function(t){var d=toDart(t);return d&&spot(t,d);}).filter(Boolean):(prev?prev.darts:[]),take:takeLike(st),t:Date.now()};
  var k=lc(A.state.status)+'|'+lc(A.state.event)+'|'+A.state.darts.map(label).join(',')+(has?'':' (no throws field)');
  if(k!==A.lastK){A.lastK=k;log('AD '+A.via+' '+k);}
  A.lastMsg=Date.now();
  step();
}
function onRaw(txt,via){
  A.raw=String(txt).slice(0,400);
  var o;try{o=JSON.parse(txt);}catch(e){return;}
  var st=findState(o);
  if(st){A.via=via;onState(st);}
}
function openWs(){
  if(A.ws||!('WebSocket' in window))return;
  A.wsTried=Date.now();
  var ws;try{ws=new WebSocket('ws://'+host()+'/api/events');}catch(e){A.ws=null;return;}
  A.ws=ws;
  ws.onopen=function(){A.wsOk=true;paint();};
  ws.onmessage=function(e){A.wsOk=true;if(typeof e.data==='string')onRaw(e.data,'ws');};
  ws.onerror=function(){};
  ws.onclose=function(){if(A.ws===ws){A.ws=null;A.wsOk=false;paint();}};
}
/* one request at a time: Firefox and Chrome ask permission for localhost per request, and a new or aborted
   request makes that question disappear and come back before you can press Allow. So until the first answer
   from Autodarts the time limit is long. */
function pollOnce(){
  if(!A.want||A.polling)return;
  A.polling=true;
  var ctl='AbortController' in window?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort();},A.lastMsg?1500:120000);
  fetch('http://'+host()+'/api/state',{cache:'no-store',signal:ctl?ctl.signal:undefined}).then(function(r){return r.text();}).then(function(t){
    clearTimeout(tm);A.polling=false;A.pollOk=true;A.pollErr='';onRaw(t,'poll');
  }).catch(function(e){clearTimeout(tm);A.polling=false;A.pollOk=false;A.pollErr=e&&e.name||'error';paint();});
}
/* polling runs while the websocket has not delivered a state for a while */
function connTick(){
  if(!A.want){closeAll();return;}
  if(!A.ws&&!A.polling&&Date.now()-A.wsTried>4000)openWs();
  var wsFresh=A.via==='ws'&&Date.now()-A.lastMsg<4000;
  var wsAsking=A.ws&&A.ws.readyState===0&&!A.lastMsg;
  if(!wsFresh&&!wsAsking)pollOnce();
}
function closeAll(){
  if(A.ws){try{A.ws.close();}catch(e){}A.ws=null;}
  A.wsOk=false;A.pollOk=false;
}
function linked(){return A.wsOk||A.pollOk||Date.now()-A.lastMsg<3000;}
setInterval(connTick,350);

/* ---------- linking with the game ---------- */
var FINISH_MS=5000,VISIT_MS=2000,TAKE_MS=800; /* time to correct before a visit counts: finishes and visits with an unseen dart 5 s (Jur, 27 Dec) */
var run={slots:[],frozen:false,lastDs:[],last:null,edit:false,sel:-1,pickN:null,lastLen:0,used:false,sig:'',proposed:false,autoT:null,auto:null,testOn:false,stuckSince:0,resetAt:0,resetFail:false};
function gameInfo(){try{return window.__match&&window.__match.camInfo?window.__match.camInfo():null;}catch(e){return null;}}
function cancelAuto(){clearTimeout(run.autoT);run.autoT=null;run.auto=null;}
function sigOf(ds){return ds.map(function(d){return d.n+'.'+d.m+(d.ring?d.ring[0]:'');}).join(',');}
/* the visit is a list of slots: {src: which dart of Autodarts, or -1 when the player added it, fix: the correction or null}.
   An added dart keeps its own place, so a dart thrown after it comes behind it. Once the darts are out of the board the
   list is frozen: it no longer looks at the board, so a late correction can't end up in the next visit. */
function sync(ds){
  if(run.frozen)return;
  run.slots=run.slots.filter(function(s){return s.fix||s.src<ds.length;});
  for(var k=0;k<ds.length;k++)if(!run.slots.some(function(s){return s.src===k;}))run.slots.push({src:k,fix:null});
  if(ds.length)run.lastDs=ds;
}
function slotDarts(){return run.slots.map(function(s){return s.fix||run.lastDs[s.src];}).filter(Boolean).slice(0,3);}
function freeze(){run.slots=slotDarts().map(function(d){return {src:-1,fix:d};});run.frozen=true;log('board empty, visit kept: '+slotDarts().map(label).join(','));}
function clearFix(){run.slots=[];run.frozen=false;run.lastDs=[];run.edit=false;run.sel=-1;run.pickN=null;}
/* the visit counts: remember it for Back, and ignore its darts while they are still in the board */
function closeVisit(ds){
  run.last={slots:run.slots.slice(),ds:run.lastDs,frozen:run.frozen};
  run.used=!run.frozen&&ds.length>0;run.proposed=false;run.sig='';cancelAuto();clearFix();
}
function confirmNow(){
  var g=gameInfo();if(!g||!g.proposal||run.used||run.edit)return;
  closeVisit(A.state?A.state.darts:[]);
  log('auto confirm');try{window.__match.confirmVisit(true);}catch(e){log('confirm error '+e);}
}
function step(){
  var gi=gameInfo(),st=A.state;
  var wants=!!(gi&&gi.mode==='autodarts'&&gi.inMatch);
  A.want=wants||run.testOn;
  if(wants)A.idleSince=0;
  if(!wants){run.wasWant=false;cancelAuto();run.proposed=false;if(playStep(st))return;pl.on=false;paint();return;}
  logGame(gi);
  var ds=st?st.darts:[];
  /* darts still in the board when a match starts are from before: wait for the takeout */
  if(!run.wasWant){run.wasWant=true;run.sig='';run.proposed=false;clearFix();run.startAt=Date.now();log('match starts');}
  if(run.startAt){
    /* wait for a fresh report from Autodarts before trusting what is on the board */
    if(!(st&&st.t>=run.startAt)&&Date.now()-run.startAt<5000){paint();return;}
    run.startAt=0;run.used=ds.length>0;run.lastLen=ds.length;log('darts already on the board at the start: '+ds.length);
  }
  /* a new visit starts on the board once the darts are out */
  if(!ds.length&&run.lastLen){
    if(run.used||!run.slots.length||!gi.kind){run.used=false;run.sig='';clearFix();if(run.last&&!run.last.frozen){run.last={slots:run.last.slots.map(function(s){return {src:-1,fix:s.fix||run.last.ds[s.src]};}),ds:[],frozen:true};}}
    else if(!run.frozen&&!run.edit&&/reset/.test(lc(st.event))){log('reset in Autodarts: visit dropped');cancelAuto();clearFix();run.sig='';run.proposed=false;window.__match.dropVisit();gi=gameInfo();}
    else if(!run.frozen)freeze();
  }
  if(!ds.length&&run.used){run.used=false;run.sig='';}
  /* the first dart of the next visit is in while the last one still counts down: that one counts now */
  if(run.frozen&&ds.length&&!run.edit&&gi.proposal){confirmNow();gi=gameInfo();}
  run.lastLen=ds.length;
  /* the player tapped Confirm or Type by hand himself: this visit on the board is done */
  if(run.proposed&&!gi.proposal){closeVisit(ds);log('visit closed in the game');}
  if(gi.manual&&ds.length&&!run.used){run.used=true;clearFix();log('typed by hand');}
  if(!run.used&&gi.kind)sync(ds);
  var vd=run.used?[]:slotDarts();
  if(gi.kind&&vd.length&&!run.used){
    var sig=sigOf(vd);
    if(sig!==run.sig||!gi.proposal){
      run.sig=sig;cancelAuto();
      if(window.__match.proposeVisit(vd)){run.proposed=true;log('propose '+vd.map(label).join(','));}
    }
    gi=gameInfo();
    var whole=vd.length>=3||!!gi.decided,out=run.frozen||!!(st&&st.take);
    if((whole||out)&&run.proposed&&!run.autoT&&!run.edit){
      var ms=gi.kind==='checkout'||!whole?FINISH_MS:out?TAKE_MS:VISIT_MS;
      run.auto={t0:Date.now(),ms:ms};
      run.autoT=setTimeout(function(){run.autoT=null;run.auto=null;confirmNow();step();},ms);
    }
  }
  if(run.edit&&(!gi.kind||run.used))clearFix();
  /* the game waits for a new visit while Autodarts still holds the old darts: Autodarts missed the takeout */
  var waiting=gi.kind&&ds.length&&run.used;
  if(waiting){if(!run.stuckSince)run.stuckSince=Date.now();}else{run.stuckSince=0;if(!ds.length)run.resetFail=false;}
  paint();
}
/* ---------- drills and The Back Stage: every dart goes straight in ---------- */
var pl={on:false,idx:0,skip:false,lastLen:0,stuckSince:0,v:null};
/* pl.v is the visit being thrown: slots {src, fix, d, dead}. A correction puts the game back to the start of the visit and
   plays the corrected darts again (Jur, 28 Dec), so it works the same in every game and Autodarts simply reads on.
   The visit stays correctable until the first dart of the next one. dead: thrown before the player tapped something himself. */
function plVal(s){return s.fix||s.d;}
function plLive(){return pl.v?pl.v.slots.filter(function(s){return !s.dead;}):[];}
function plFix(){return !!(pl.v&&plLive().length&&window.__play&&window.__play.canFix());}
function plReplay(){
  if(!window.__play.restore())return;
  pl.skip=false;
  plLive().some(function(s,i){var r;try{r=window.__play.dart(plVal(s),pl.v.seed+i);}catch(e){log('replay error '+e);}if(r==='end')pl.skip=true;return r==='end';});
  if(pl.v.closed){pl.skip=false;try{window.__play.visitEnd(true);}catch(e){}}
  log('visit played again: '+plLive().map(function(s){return label(plVal(s));}).join(','));
}
function plDrop(){pl.v=null;sheetClose(true);}
function playInfo(){try{return window.__play?window.__play.info():null;}catch(e){return null;}}
function playStep(st){
  var pi=playInfo();
  if(!pi||!pi.active){return false;}
  A.want=true;
  var ds=st?st.darts:[];
  if(!pl.on){pl.on=true;pl.v=null;pl.startAt=Date.now();log('play '+pi.kind+' starts');}
  if(pl.startAt){
    if(!(st&&st.t>=pl.startAt)&&Date.now()-pl.startAt<5000){paint();return true;}
    pl.startAt=0;pl.idx=ds.length;pl.skip=ds.length>0;pl.lastLen=ds.length;log('darts already on the board at the start: '+ds.length);
  }
  if(!ds.length){if(pl.lastLen>0){log('takeout');if(pl.v)pl.v.closed=true;try{window.__play.visitEnd(!!pl.v&&!pl.skip);}catch(e){}}pl.idx=0;pl.skip=false;}
  if(ds.length<pl.idx)pl.idx=ds.length;
  pl.lastLen=ds.length;
  while(pl.idx<ds.length){
    if(pl.v&&pl.v.closed){if(sheet)break;window.__play.flush();pl.v=null;}
    if(pl.skip){if(pl.v)pl.v.slots.push({d:ds[pl.idx]});pl.idx++;continue;}
    if(!pl.v){
      if(playInfo().wait)break;
      pl.v={slots:[],seed:Math.floor(Math.random()*1e9)};for(var q=0;q<pl.idx;q++)pl.v.slots.push({d:ds[q],dead:true});
      window.__play.begin();
    }
    var dd=ds[pl.idx],r;pl.v.slots.push({d:dd});
    try{r=window.__play.dart(dd,pl.v.seed+plLive().length-1);}catch(e){r='skip';log('play error '+e);}
    log('play '+label(dd)+(dd.x!=null?' at '+Math.round(dd.x)+','+Math.round(dd.y)+' mm':'')+' -> '+r);
    pl.idx++;
    if(r==='end')pl.skip=true;
  }
  var waiting=ds.length&&(pl.skip||pl.idx>=3);
  if(waiting){if(!pl.stuckSince)pl.stuckSince=Date.now();}else{pl.stuckSince=0;if(!ds.length)run.resetFail=false;}
  paint();
  return true;
}
var HOLDTXT={done:'Checked out! Wrong? Tap the dart',bust:'Bust. Wrong? Tap the dart',third:'Taking this visit',fill:'Dart not seen: counts as a miss'};
function paintPlay(){
  var el=document.getElementById('mbautoplay'),mirror=window.__play&&window.__play.mirror;if(!el&&!mirror)return;
  var mini=el?el.classList.contains('mini'):true;
  var pi=playInfo()||{},st=A.state,ds=st&&!pl.startAt?st.darts:[],ok=linked(),fix=plFix(),old=!!(pl.v&&pl.v.closed);
  var show=pl.v?pl.v.slots.map(function(s){return {d:plVal(s),dead:s.dead};}):ds.map(function(d){return {d:d,dead:true};});
  var late=pl.stuckSince&&Date.now()-pl.stuckSince>5000,txt,hold=pi.hold;
  if(!ok)txt='Looking for Autodarts on this computer';
  else if(st&&st.running===false)txt='Autodarts is stopped: press Start in Autodarts';
  else if(run.resetAt)txt='Resetting Autodarts';
  else if(pl.startAt)txt='Connecting to Autodarts';
  else if(hold)txt=HOLDTXT[hold.kind]||'';
  else if(ds.length&&run.resetFail)txt='Press Reset in Autodarts';
  else if(ds.length&&(pl.skip||pl.idx>=3))txt=late?(mini?'Takeout not seen':'Autodarts did not see the takeout'):'Pull your darts out';
  else if(pi.done)txt=fix?'Wrong dart? Tap it':'';
  else txt=pi.target?'Throw at '+pi.target:'Throw your darts';
  var showNext=ok&&ds.length&&(pl.skip||pl.idx>=3)&&!run.resetAt&&!hold&&(late||run.resetFail);
  /* a game in a frame (Around the Globe, Dart Pool) draws its own strip from this */
  if(mirror)try{mirror({txt:txt,ok:ok,darts:show.map(function(x){return label(x.d);}),fix:fix,old:old,next:!!showNext});}catch(e){}
  if(!el)return;
  var key=txt+'|'+show.map(function(x){return label(x.d)+(x.dead?'-':'');}).join(',')+'|'+ok+fix+old+'|'+(late?1:0)+(run.resetFail?1:0)+(showNext?1:0)+'|'+(hold?hold.t0:'');
  if(el.dataset.k===key)return;el.dataset.k=key;
  function slot(j){
    var x=show[j],cls='slot'+(x?(x.d.m?' on':' miss'):'')+(x&&old?' old':'');
    if(x&&fix&&!x.dead)return '<button type="button" class="'+cls+'" data-mbauto="pfix" data-i="'+j+'" aria-label="Correct dart '+(j+1)+', '+label(x.d)+'">'+label(x.d)+'</button>';
    return '<span class="'+cls+'">'+(x?label(x.d):'')+'</span>';
  }
  var bar=hold?'<div class="bar adbar"><i style="animation:mbadbar '+hold.ms+'ms linear '+(hold.t0-Date.now())+'ms both"></i></div>':'';
  var sl=slot(0)+slot(1)+slot(2);
  if(mini){
    el.innerHTML='<span class="dot'+(ok?'':' off')+'" aria-hidden="true"></span><b>'+txt+'</b><span class="mslots">'+sl+'</span>'+(showNext?'<button type="button" class="btn primary" data-mbauto="reset">Next visit</button>':'')+bar;return;
  }
  var h='<div class="camhead"><span class="dot'+(ok?'':' off')+'" aria-hidden="true"></span><b>'+txt+'</b><span class="tag">Autodarts</span></div><div class="slots">'+sl+'</div>'+bar;
  if(showNext){
    h+='<p class="camnote">'+(run.resetFail?'Master Baller could not reset Autodarts. Press Reset in the Autodarts app, then throw.':'Darts out? Tap Next visit to reset Autodarts.')+'</p><div class="actions"><button type="button" class="btn primary" data-mbauto="reset">Next visit</button></div>';
  }
  h+='<p class="camnote">A dart read wrong? Tap it above and pick what it hit.</p>';
  el.innerHTML=h;
}
/* the sheet to correct a dart in the drills, The Back Stage and Around the Globe */
var sheet=null;
function sheetOpen(i){
  if(!plFix())return false;
  var dead=pl.v.slots.length-plLive().length;
  sheet={i:Math.max(dead,i),mult:1,dead:dead};window.__play.pause(true);sheetPaint();log('correct dart '+(i+1));return true;
}
function sheetClose(quiet){
  if(!sheet)return;sheet=null;var e=document.getElementById('mbfix');if(e)e.remove();if(!quiet)window.__play.pause(false);
}
function sheetPaint(){
  var e=document.getElementById('mbfix');if(!e){e=document.createElement('div');e.id='mbfix';e.setAttribute('role','dialog');e.setAttribute('aria-label','Correct a dart');document.body.appendChild(e);}
  var sl=pl.v.slots,h='<div class="fx"><b class="fxh">Dart '+(sheet.i+1)+': what did it hit?</b><div class="fxr three">';
  for(var j=0;j<3;j++){var x=sl[j],can=x?!x.dead:j===sl.length;h+='<button type="button" class="fxs'+(j===sheet.i?' sel':'')+'" data-mbauto="fxslot" data-i="'+j+'"'+(can?'':' disabled')+'>'+(x?label(plVal(x)):can?'+':'')+'</button>';}
  h+='</div><div class="fxr three">'+['Single','Double','Treble'].map(function(t,k){return '<button type="button" data-mbauto="fxmul" data-m="'+(k+1)+'" aria-pressed="'+(sheet.mult===k+1)+'">'+t+'</button>';}).join('')+'</div><div class="fxr nums">'
    +ORDERN.map(function(n){return '<button type="button" data-mbauto="fxnum" data-n="'+n+'">'+n+'</button>';}).join('')+'</div><div class="fxr three"><button type="button" data-mbauto="fxnum" data-n="25" data-m="1">25</button><button type="button" data-mbauto="fxnum" data-n="25" data-m="2">Bull</button><button type="button" data-mbauto="fxnum" data-n="0" data-m="0">Miss</button></div>'
    +'<button type="button" class="fxc" data-mbauto="fxclose">Cancel</button></div>';
  e.innerHTML=h;
}
function sheetClick(a,b){
  if(a==='pfix'){sheetOpen(+b.dataset.i);return;}
  if(!sheet)return;
  if(a==='fxclose')return sheetClose();
  if(a==='fxslot'){sheet.i=+b.dataset.i;return sheetPaint();}
  if(a==='fxmul'){sheet.mult=+b.dataset.m;return sheetPaint();}
  var d={n:+b.dataset.n,m:b.dataset.m!=null?+b.dataset.m:sheet.mult};if(d.m===1)d.ring='outer';
  var s=pl.v.slots[sheet.i];if(s)s.fix=d;else pl.v.slots.push({fix:d});
  log('fix dart '+(sheet.i+1)+' = '+label(d));
  sheetClose(true);plReplay();step();paint();
}
/* Undo in a drill or a game: open the last dart of this visit; false when there is none, then the game undoes by itself */
function playBack(){return plFix()&&sheetOpen(pl.v.slots.length-1);}
function resetBoard(){
  var base='http://'+host()+'/api/reset';
  run.resetAt=Date.now();run.resetFail=false;log('Next visit: reset sent');paint();
  try{fetch(base,{method:'POST',mode:'no-cors',cache:'no-store'}).catch(function(){});}catch(e){}
  try{fetch(base,{method:'PUT',cache:'no-store'}).catch(function(){});}catch(e){}
  setTimeout(function(){var st=A.state;if(st&&st.darts.length)run.resetFail=true;run.resetAt=0;paint();},2500);
}
setInterval(step,200);
setInterval(function(){if(run.auto)paint();},120);

function label(d){if(!d||!d.m)return 'miss';if(d.n===25)return d.m===2?'Bull':'25';return (d.m===1?'':d.m===2?'D':'T')+d.n;}
function statusText(){
  var gi=gameInfo(),st=A.state;
  if(!linked())return 'Looking for Autodarts on this computer';
  if(run.startAt)return 'Connecting to Autodarts';
  if(st&&st.running===false)return 'Autodarts is stopped: press Start in Autodarts';
  if(gi&&gi.proposal){
    var n=gi.proposal.length;
    if(gi.decided==='done')return 'Checked out! Wrong? Tap Correct';
    if(gi.decided==='bust')return 'Bust. Wrong? Tap Correct';
    if(run.auto)return n<3&&!gi.decided?(3-n)+(n===2?' dart':' darts')+' not seen: a miss':'Taking this visit';
    return n<3?'Dart '+n+' seen':'Is this right?';
  }
  if(run.resetAt)return 'Resetting Autodarts';
  if(st&&st.darts.length&&run.used&&run.resetFail)return 'Press Reset in Autodarts';
  if(st&&st.darts.length&&run.used&&run.stuckSince&&Date.now()-run.stuckSince>5000)return 'Autodarts did not see the takeout';
  if(st&&st.take)return 'Pull your darts out';
  if(st&&st.darts.length&&run.used)return 'Pull your darts out for the next visit';
  if(st&&st.darts.length&&gi&&!gi.kind)return 'Visit read, waiting for the game';
  return st&&st.darts.length?'Dart '+st.darts.length+' seen':'Throw your darts';
}
function paint(){
  var el=document.getElementById('mbautolive');
  if(el&&el.parentNode)el.parentNode.classList.toggle('adedit',!!run.edit);
  if(el&&run.edit){var ek=editHtml();if(el.dataset.k!==ek){el.dataset.k=ek;el.innerHTML=ek;}}
  else if(el){
    var gi=gameInfo(),ds=gi&&gi.proposal?gi.proposal:(A.state&&!run.used&&!run.startAt?A.state.darts:[]),txt=statusText();
    var key=txt+'|'+ds.map(label).join(',')+'|'+(run.auto?1:0)+'|'+linked()+'|'+(run.used?1:0)+(run.resetFail?1:0)+(run.resetAt?1:0);
    if(el.dataset.k!==key||run.auto){
      el.dataset.k=key;
      var h='<div class="camhead"><span class="dot'+(linked()?'':' off')+'" aria-hidden="true"></span><b>'+txt+'</b><span class="tag">Autodarts</span></div><div class="slots">';
      for(var i=0;i<3;i++){var d=ds[i];h+='<span class="slot'+(d?(d.m?' on':' miss'):'')+'">'+(d?label(d):'')+'</span>';}
      h+='</div>';
      if(gi&&gi.kind==='doubles')h+='<p class="camnote">Only the three doubles count here. A single is a miss, so keep aiming at the same doubles.</p>';
      if(gi&&gi.kind==='defend'&&ds.length)h+='<div class="camtotal">'+ds.reduce(function(a,d){return a+(d.m?d.n*d.m:0);},0)+'</div>';
      if(run.auto){var p=Math.min(1,(Date.now()-run.auto.t0)/run.auto.ms);h+='<div class="bar"><i style="width:'+Math.round(p*100)+'%;animation:none"></i></div>';}
      if(linked()&&gi&&gi.kind&&run.used&&A.state&&A.state.darts.length&&!run.resetAt){
        var late=run.stuckSince&&Date.now()-run.stuckSince>5000;
        if(late||run.resetFail)h+='<p class="camnote">'+(run.resetFail?'Master Baller could not reset Autodarts. Press Reset in the Autodarts app (the eject icon), then throw.':'Darts out? Tap Next visit to reset Autodarts.')+'</p>';
        h+='<div class="actions"><button type="button" class="btn'+(late?' primary':' ghost')+'" data-mbauto="reset">Next visit</button></div>';
      }
      if(!linked())h+='<p class="camnote">Start Autodarts on this computer and play Master Baller in Chrome or Edge on the same computer. Tap Correct to type your darts.</p>';
      el.innerHTML=h;
    }
  }
  var t=document.getElementById('mbautotest');if(t)t.innerHTML=testHtml();
  paintPlay();
}

/* ---------- correcting single darts ---------- */
var ORDERN=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20];
function editHtml(){
  var vd=slotDarts();
  var h='<div class="camhead"><span class="dot" aria-hidden="true"></span><b>'+(run.sel<0?'Tap the dart to fix':'Dart '+(run.sel+1)+': what did it hit?')+'</b><span class="tag">Autodarts</span></div><div class="slots">';
  for(var i=0;i<3;i++){
    var d=vd[i],can=i<=vd.length;
    h+='<button type="button" class="slot'+(d?(d.m?' on':' miss'):'')+(run.sel===i?' sel':'')+'" data-mbauto="slot" data-i="'+i+'"'+(can?'':' disabled')+'>'+(d?label(d):can?'+':'')+'</button>';
  }
  h+='</div>';
  if(run.sel>=0&&run.pickN==null){
    h+='<div class="seg adnums">'+ORDERN.map(function(n){return '<button type="button" data-mbauto="num" data-n="'+n+'">'+n+'</button>';}).join('')
      +'<button type="button" data-mbauto="num" data-n="25">25</button><button type="button" data-mbauto="miss">Miss</button></div>';
  }else if(run.sel>=0){
    var n=run.pickN,opts=n===25?[['1','25'],['2','Bull']]:[['1i','Single inner'],['1o','Single outer'],['2','Double '+n],['3','Treble '+n]];
    h+='<div class="seg '+(opts.length===2?'two':'four')+'">'+opts.map(function(o){return '<button type="button" data-mbauto="mul" data-m="'+o[0]+'">'+o[1]+'</button>';}).join('')+'</div>'
      +'<div class="actions"><button type="button" class="btn ghost" data-mbauto="num" data-n="-1">Other number</button></div>';
  }
  h+='<div class="actions"><button type="button" class="btn ghost" data-cam="hand">Type the whole visit</button><button type="button" class="btn primary" data-mbauto="done">Done</button></div>';
  return h;
}
function editClick(a,b){
  if(a==='correct'){if(run.used)return;if(run.edit){run.edit=false;run.sel=-1;run.pickN=null;log('correct closed');}else{run.edit=true;run.sel=-1;run.pickN=null;cancelAuto();log('correct opened');}}
  else if(a==='slot'){run.sel=+b.dataset.i;run.pickN=null;}
  else if(a==='num'){var n=+b.dataset.n;run.pickN=n<0?null:n;}
  else if(a==='miss'||a==='mul'){
    var d;
    if(a==='miss')d={n:0,m:0};
    else{var m=b.dataset.m,n2=run.pickN;d=n2===25?{n:25,m:+m}:m==='1i'?{n:n2,m:1,ring:'inner'}:m==='1o'?{n:n2,m:1,ring:'outer'}:{n:n2,m:+m};}
    if(run.slots[run.sel])run.slots[run.sel].fix=d;else run.slots.push({src:-1,fix:d});log('fix dart '+(run.sel+1)+' = '+label(d));
    run.sel=-1;run.pickN=null;
  }
  else if(a==='done'){run.edit=false;run.sel=-1;run.pickN=null;run.sig='';log('correct done');}
  step();
}

/* ---------- settings: address and a connection test ---------- */
function testHtml(){
  var st=A.state,ok=linked();
  var h='<p class="cmuted"><b>'+(ok?'Connected to Autodarts':'Not connected yet')+'</b>'+(ok&&A.via?' ('+(A.via==='ws'?'live link':'checking every moment')+')':'')+'</p>';
  if(ok&&st)h+='<p class="cmuted">Status: '+String(st.status||'?').replace(/[<>&]/g,'')+(st.darts.length?' · darts on the board: '+st.darts.map(label).join(', '):' · no darts on the board')+'</p>';
  if(!ok&&run.testOn&&Date.now()-run.testOn>3000)h+='<p class="cmuted">Is Autodarts running on this computer, and did you open Master Baller on that same computer? If Chrome asks whether this site may look for devices on your local network, choose Allow.'+(A.pollErr?' ('+A.pollErr+')':'')+'</p>';
  return h;
}
function settingsHtml(){
  return '<p class="cmuted">Autodarts must run on the computer you play on. Open Master Baller there, in Chrome or Edge. Darts you throw appear here by themselves; tap Correct if one is wrong.</p>'
    +'<label class="flabel" for="mbautohost">Autodarts address</label><input id="mbautohost" class="finput" autocomplete="off" spellcheck="false" value="'+host().replace(/"/g,'')+'">'
    +'<button type="button" class="btn ghost wide" data-mbauto="test">'+(run.testOn?'Testing the connection':'Test the connection')+'</button>'
    +'<div id="mbautotest">'+(run.testOn?testHtml():'')+'</div>'
    +'<button type="button" class="btn ghost wide" data-mbauto="log">Copy the Autodarts log</button>';
}
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-mbauto]');if(!b)return;
  e.preventDefault();e.stopPropagation();
  if(b.dataset.mbauto==='reset'){resetBoard();return;}
  if(/^(pfix|fx)/.test(b.dataset.mbauto)){sheetClick(b.dataset.mbauto,b);return;}
  if(['correct','slot','num','miss','mul','done'].indexOf(b.dataset.mbauto)>=0){editClick(b.dataset.mbauto,b);return;}
  if(b.dataset.mbauto==='log'){
    var txt='Master Baller Autodarts log\n'+navigator.userAgent+'\n'+LOG.join('\n');
    var done=function(){b.textContent='Log copied: paste it in the chat';};
    try{navigator.clipboard.writeText(txt).then(done,function(){showLog(b,txt);});}catch(e){showLog(b,txt);}
    return;
  }
  if(b.dataset.mbauto==='test'){
    var inp=document.getElementById('mbautohost');if(inp)setHost(inp.value);
    closeAll();A.state=null;A.lastMsg=0;A.wsTried=0;A.via='';
    run.testOn=Date.now();A.want=true;b.textContent='Testing the connection';paint();
    clearTimeout(run.testT);run.testT=setTimeout(function(){run.testOn=false;paint();},60000);
  }
},true);
document.addEventListener('click',function(e){var b=e.target.closest('[data-cam],[data-act="back"]');if(b&&document.getElementById('mbautolive'))log('tap '+(b.dataset.cam||'back'));},true);
function showLog(b,txt){var t=document.createElement('textarea');t.className='finput';t.style.height='180px';t.value=txt;b.parentNode.insertBefore(t,b.nextSibling);t.select();b.textContent='Select the text below and copy it';}
document.addEventListener('change',function(e){if(e.target&&e.target.id==='mbautohost'){setHost(e.target.value);closeAll();A.wsTried=0;}},true);

var css=document.createElement('style');css.textContent='@keyframes mbadbar{from{width:0}to{width:100%}}#mbautoplay button.slot{cursor:pointer;font:inherit;font-family:var(--display);padding:0}#mbautoplay .slot.old{opacity:.6}#mbautoplay .adbar{height:6px;border-radius:3px;background:#2A2440;overflow:hidden;flex:1 0 100%;margin:0}#mbautoplay .adbar i{display:block;height:100%;background:var(--pink,#EC3C85)}#mbautoplay.mini{flex-wrap:wrap}#mbautoplay.mini .slot{width:48px;min-width:48px;height:32px;min-height:32px;font-size:11px;letter-spacing:0;padding:0;box-sizing:border-box}@media(min-width:900px){#mbautoplay.mini .slot{width:64px;height:38px;font-size:14px}}'
  +'#mbfix{position:fixed;inset:0;z-index:99999;background:rgba(10,8,16,.72);display:flex;align-items:flex-end;justify-content:center;padding:12px;box-sizing:border-box}#mbfix .fx{width:100%;max-width:560px;max-height:100%;overflow:auto;background:#16131F;border:3px solid #3A3350;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px;box-sizing:border-box}#mbfix .fxh{color:#F4EFF7;font:700 18px Inter,system-ui,sans-serif}#mbfix .fxr{display:grid;gap:8px}#mbfix .three{grid-template-columns:repeat(3,1fr)}#mbfix .nums{grid-template-columns:repeat(5,1fr)}#mbfix button{min-height:46px;border-radius:10px;border:2px solid #3A3350;background:#2A2440;color:#F4EFF7;font:700 17px Inter,system-ui,sans-serif;cursor:pointer}#mbfix button[aria-pressed=true],#mbfix .fxs.sel{background:#13ADEC;color:#16131F;border-color:#13ADEC}#mbfix button:disabled{opacity:.35}#mbfix button:focus-visible{outline:3px solid #EC3C85;outline-offset:2px}@media(min-height:700px) and (min-width:700px){#mbfix{align-items:center}#mbfix button{min-height:54px}}'
  +'#mbautolive button.slot{cursor:pointer;font:inherit;font-family:var(--display);color:var(--chalk);background:#2A2440;border:2px solid var(--edge)}#mbautolive button.slot.on{background:var(--pink);color:var(--soot)}#mbautolive button.slot.sel{outline:3px solid var(--bluel);outline-offset:2px}#mbautolive .adnums{grid-template-columns:repeat(7,1fr);margin-top:8px}#mbautolive .seg{margin-top:8px}#mbautolive .seg.four{grid-template-columns:1fr 1fr}#mbautolive .seg button{min-height:44px}.adstrip{background:var(--slate);border:2px solid var(--line);border-radius:14px;padding:10px 12px;margin-bottom:10px;display:flex;flex-direction:column;gap:8px}.adstrip .slots{display:flex;gap:6px;justify-content:center}.adstrip .slot{flex:0 0 76px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:8px;border:2px dashed var(--edge);font-family:var(--display);font-size:13px}.adstrip .slot.on{background:var(--pink);color:var(--soot);border-style:solid}.adstrip .slot.miss{border-style:solid;color:var(--bluel)}.adstrip .camhead{display:flex;align-items:center;gap:8px}.adstrip .camhead .tag{margin-left:auto}.adstrip .camnote{margin:0;font-size:12px;color:var(--muted)}.adstrip.mini{flex:0 0 auto;flex-direction:row;align-items:center;gap:6px;padding:4px 8px;margin:0;border-radius:10px;min-height:34px}.adstrip.mini b{font-size:12px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.adstrip.mini .mslots{display:flex;gap:3px}.adstrip.mini .slot{flex:0 0 38px;width:38px;height:24px;font-size:9px;border-radius:6px}.adstrip.mini .btn{min-height:28px;padding:0 8px;font-size:12px;box-shadow:none}.adedit>.actions{display:none}';document.head.appendChild(css);
/* Back while a visit is on: open the last dart, press again for the one before it */
function backDart(){
  if(run.used||!run.slots.length)return false;
  if(!run.edit){run.edit=true;run.sel=slotDarts().length-1;}
  else if(run.sel>0)run.sel--;
  else if(run.sel<0)run.sel=slotDarts().length-1;
  else return false;
  run.pickN=null;cancelAuto();log('back to dart '+(run.sel+1));paint();return true;
}
function canReopen(){return !!run.last;}
/* the game went back to before the visit that just counted: put its darts back and open the last one */
function reopen(){
  var l=run.last;run.last=null;if(!l)return;
  cancelAuto();run.slots=l.slots;run.lastDs=l.ds;run.frozen=l.frozen;run.used=false;run.proposed=false;run.sig='';
  run.edit=true;run.sel=slotDarts().length-1;run.pickN=null;log('visit opened again');step();
}
/* the game goes back further than this visit: what is on the board no longer counts */
function leave(){cancelAuto();clearFix();run.proposed=false;run.sig='';run.last=null;run.used=!!(A.state&&A.state.darts.length);}
window.MBAuto={playBack:playBack,playDrop:plDrop,playFix:plFix,playEdit:function(i){sheetOpen(i);},backDart:backDart,canReopen:canReopen,reopen:reopen,leave:leave,paint:paint,settingsHtml:settingsHtml,linked:linked,reset:resetBoard,
  _test:{LOG:LOG,A:A,run:run,pl:pl,onRaw:onRaw,toDart:toDart,step:step,setHost:setHost}};
})();
