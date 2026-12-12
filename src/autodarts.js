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
function takeLike(st){return st&&(lc(st.status).indexOf('takeout')>=0||lc(st.event).indexOf('takeout')>=0);}
function onState(st){
  A.state={status:st.status,event:st.event,running:st.running,connected:st.connected,
    darts:(Array.isArray(st.throws)?st.throws:[]).map(toDart).filter(Boolean),take:takeLike(st),t:Date.now()};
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
function pollOnce(){
  if(!A.want)return;
  var ctl='AbortController' in window?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort();},1500);
  fetch('http://'+host()+'/api/state',{cache:'no-store',signal:ctl?ctl.signal:undefined}).then(function(r){return r.text();}).then(function(t){
    clearTimeout(tm);A.pollOk=true;A.pollErr='';onRaw(t,'poll');
  }).catch(function(e){clearTimeout(tm);A.pollOk=false;A.pollErr=e&&e.name||'error';paint();});
}
/* polling runs while the websocket has not delivered a state for a while */
function connTick(){
  if(!A.want){closeAll();return;}
  if(!A.ws&&Date.now()-A.wsTried>4000)openWs();
  var wsFresh=A.via==='ws'&&Date.now()-A.lastMsg<4000;
  if(!wsFresh)pollOnce();
}
function closeAll(){
  if(A.ws){try{A.ws.close();}catch(e){}A.ws=null;}
  A.wsOk=false;A.pollOk=false;
}
function linked(){return A.wsOk||A.pollOk||Date.now()-A.lastMsg<3000;}
setInterval(connTick,350);

/* ---------- linking with the game ---------- */
var run={used:false,sig:'',proposed:false,autoT:null,auto:null,testOn:false,stuckSince:0,resetAt:0,resetFail:false};
function gameInfo(){try{return window.__match&&window.__match.camInfo?window.__match.camInfo():null;}catch(e){return null;}}
function cancelAuto(){clearTimeout(run.autoT);run.autoT=null;run.auto=null;}
function sigOf(ds){return ds.map(function(d){return d.n+'.'+d.m+(d.ring?d.ring[0]:'');}).join(',');}
function step(){
  var gi=gameInfo(),st=A.state;
  var wants=!!(gi&&gi.mode==='autodarts'&&gi.inMatch);
  A.want=wants||run.testOn;
  if(wants)A.idleSince=0;
  if(!wants){cancelAuto();run.proposed=false;paint();return;}
  var ds=st?st.darts:[];
  /* a new visit starts on the board once the darts are out */
  if(!ds.length){run.used=false;run.sig='';if(run.proposed&&!gi.proposal)run.proposed=false;}
  /* the player tapped Confirm or Correct himself: this visit on the board is done */
  if(run.proposed&&!gi.proposal){run.proposed=false;cancelAuto();if(ds.length)run.used=true;}
  if(gi.manual&&ds.length)run.used=true;
  if(gi.kind&&ds.length&&!run.used){
    var sig=sigOf(ds);
    if(sig!==run.sig||!gi.proposal){
      run.sig=sig;
      if(window.__match.proposeVisit(ds.slice(0,3)))run.proposed=true;
    }
    var done=ds.length>=3||st.take;
    if(done&&run.proposed&&!run.autoT){
      var ms=st.take?600:1600;
      run.auto={t0:Date.now(),ms:ms};
      run.autoT=setTimeout(function(){
        run.autoT=null;run.auto=null;
        var g=gameInfo();if(!g||!g.proposal||run.used)return;
        run.used=true;run.proposed=false;
        try{window.__match.confirmVisit();}catch(e){}
      },ms);
    }
  }
  /* the game waits for a new visit while Autodarts still holds the old darts: Autodarts missed the takeout */
  var waiting=gi.kind&&ds.length&&run.used;
  if(waiting){if(!run.stuckSince)run.stuckSince=Date.now();}else{run.stuckSince=0;if(!ds.length)run.resetFail=false;}
  paint();
}
/* ask Autodarts to clear the board, the same as its Reset button */
function resetBoard(){
  var base='http://'+host()+'/api/reset';
  run.resetAt=Date.now();run.resetFail=false;paint();
  try{fetch(base,{method:'POST',mode:'no-cors',cache:'no-store'}).catch(function(){});}catch(e){}
  try{fetch(base,{method:'PUT',cache:'no-store'}).catch(function(){});}catch(e){}
  setTimeout(function(){var st=A.state;if(st&&st.darts.length&&run.used)run.resetFail=true;run.resetAt=0;paint();},2500);
}
setInterval(step,200);
setInterval(function(){if(run.auto)paint();},120);

function label(d){if(!d||!d.m)return 'miss';if(d.n===25)return d.m===2?'Bull':'25';return (d.m===1?'':d.m===2?'D':'T')+d.n;}
function statusText(){
  var gi=gameInfo(),st=A.state;
  if(!linked())return 'Looking for Autodarts on this computer';
  if(st&&st.running===false)return 'Autodarts is stopped: press Start in Autodarts';
  if(gi&&gi.proposal)return run.auto?'Taking this visit':'Is this right?';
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
  if(el){
    var gi=gameInfo(),ds=gi&&gi.proposal?gi.proposal:(A.state&&!run.used?A.state.darts:[]),txt=statusText();
    var key=txt+'|'+ds.map(label).join(',')+'|'+(run.auto?1:0)+'|'+linked()+'|'+(run.used?1:0)+(run.resetFail?1:0)+(run.resetAt?1:0);
    if(el.dataset.k!==key||run.auto){
      el.dataset.k=key;
      var h='<div class="camhead"><span class="dot'+(linked()?'':' off')+'" aria-hidden="true"></span><b>'+txt+'</b><span class="tag">Autodarts</span></div><div class="slots">';
      for(var i=0;i<3;i++){var d=ds[i];h+='<span class="slot'+(d?(d.m?' on':' miss'):'')+'">'+(d?label(d):'')+'</span>';}
      h+='</div>';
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
    +'<div id="mbautotest">'+(run.testOn?testHtml():'')+'</div>';
}
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-mbauto]');if(!b)return;
  e.preventDefault();e.stopPropagation();
  if(b.dataset.mbauto==='reset'){resetBoard();return;}
  if(b.dataset.mbauto==='test'){
    var inp=document.getElementById('mbautohost');if(inp)setHost(inp.value);
    closeAll();A.state=null;A.lastMsg=0;A.wsTried=0;A.via='';
    run.testOn=Date.now();A.want=true;b.textContent='Testing the connection';paint();
    clearTimeout(run.testT);run.testT=setTimeout(function(){run.testOn=false;paint();},60000);
  }
},true);
document.addEventListener('change',function(e){if(e.target&&e.target.id==='mbautohost'){setHost(e.target.value);closeAll();A.wsTried=0;}},true);

window.MBAuto={paint:paint,settingsHtml:settingsHtml,linked:linked,
  _test:{A:A,run:run,onRaw:onRaw,toDart:toDart,step:step,setHost:setHost}};
})();
