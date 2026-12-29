/* ==========================================================================
   Master Baller online 1 vs 1
   --------------------------------------------------------------------------
   Two phones, two boards, one match. Each player throws at home.
   - A room has a four letter code. The host creates it with the match
     settings, the guest joins with the code. Player 0 is the host (home).
   - The whole match state lives on the phone whose player has to throw
     ("in control"). After every change that phone sends the state to the
     room; the other phone shows it and waits. When the next visit belongs to
     the other player, control moves over with the state.
   - The transport is Firebase Realtime Database (config below). Adding
     ?localtest to the address uses a stand in that works between two tabs of
     one browser, for testing without Firebase.
   ========================================================================== */
(function(){
'use strict';
if(window.MBNet)return;

/* Paste the firebaseConfig from the Firebase console here. */
var FIREBASE_CONFIG={
  apiKey:'AIzaSyCevJkdsAfW4K2Tg-JTH1Qm6oplmvSwouQ',
  authDomain:'master-baller.firebaseapp.com',
  databaseURL:'https://master-baller-default-rtdb.europe-west1.firebasedatabase.app',
  projectId:'master-baller',
  storageBucket:'master-baller.firebasestorage.app',
  messagingSenderId:'49066257457',
  appId:'1:49066257457:web:917d9ccda6883c80a67910'
};
var FIREBASE_SDK='https://www.gstatic.com/firebasejs/13.4.0/';

var LOCALTEST=/[?&]localtest\b/.test(location.search);
var CODE_CHARS='ABCDEFGHJKLMNPQRSTUVWXYZ';

/* ---------- transports: a tiny database interface ---------- */
function pathKey(p){return String(p).replace(/^\/+|\/+$/g,'');}
function getAt(obj,p){var parts=pathKey(p).split('/').filter(Boolean),o=obj;for(var i=0;i<parts.length;i++){if(o==null||typeof o!=='object')return null;o=o[parts[i]];}return o===undefined?null:o;}
function setAt(obj,p,v){var parts=pathKey(p).split('/').filter(Boolean),o=obj;for(var i=0;i<parts.length-1;i++){if(o[parts[i]]==null||typeof o[parts[i]]!=='object')o[parts[i]]={};o=o[parts[i]];}var k=parts[parts.length-1];if(v===null||v===undefined)delete o[k];else o[k]=JSON.parse(JSON.stringify(v));}

/* stand in for two tabs of one browser: each tab keeps a copy, changes go over a BroadcastChannel */
function LocalDB(){
  var KEY='mbnetLocalDb',listeners=[],bc=null,gone=[],mem;
  try{mem=JSON.parse(localStorage.getItem(KEY)||'{}');}catch(e){mem={};}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(mem));}catch(e){}}
  function fire(path){listeners.forEach(function(l){var a=pathKey(l.path),b=pathKey(path);if(a===b||b.indexOf(a+'/')===0||a.indexOf(b+'/')===0)l.cb(JSON.parse(JSON.stringify(getAt(mem,l.path))));});}
  function applyOps(ops){ops.forEach(function(o){setAt(mem,o.p,o.v);});}
  function write(ops,path){applyOps(ops);save();if(bc)bc.postMessage({ops:ops,path:path});setTimeout(function(){fire(path);},0);return Promise.resolve();}
  try{bc=new BroadcastChannel('mbnet');bc.onmessage=function(e){applyOps(e.data.ops);fire(e.data.path);};}catch(e){}
  window.addEventListener('pagehide',function(){if(gone.length)write(gone.map(function(g){return {p:g.path,v:g.val};}),gone[0].path);});
  return {
    uid:'local'+Math.random().toString(36).slice(2,8),
    ready:Promise.resolve(),
    set:function(p,v){return write([{p:p,v:v}],p);},
    update:function(p,o){return write(Object.keys(o).map(function(k){return {p:pathKey(p)+'/'+k,v:o[k]};}),p);},
    get:function(p){return Promise.resolve(JSON.parse(JSON.stringify(getAt(mem,p))));},
    on:function(p,cb){var l={path:p,cb:cb};listeners.push(l);setTimeout(function(){cb(JSON.parse(JSON.stringify(getAt(mem,p))));},0);return function(){listeners=listeners.filter(function(x){return x!==l;});};},
    onDisconnectSet:function(p,v){gone.push({path:p,val:v});}
  };
}

/* Firebase Realtime Database, loaded only when someone plays online */
function FirebaseDB(cfg){
  var api={uid:null},mods=null;
  api.ready=Promise.all([import(FIREBASE_SDK+'firebase-app.js'),import(FIREBASE_SDK+'firebase-auth.js'),import(FIREBASE_SDK+'firebase-database.js')]).then(function(m){
    mods={app:m[0],auth:m[1],db:m[2]};
    var app=mods.app.initializeApp(cfg,'masterballer'),auth=mods.auth.getAuth(app);
    api.d=mods.db.getDatabase(app);
    return mods.auth.signInAnonymously(auth).then(function(c){api.uid=c.user.uid;});
  });
  function r(p){return mods.db.ref(api.d,pathKey(p));}
  api.set=function(p,v){return mods.db.set(r(p),v===undefined?null:v);};
  api.update=function(p,o){return mods.db.update(r(p),o);};
  api.get=function(p){return mods.db.get(r(p)).then(function(s){return s.exists()?s.val():null;});};
  api.on=function(p,cb){return mods.db.onValue(r(p),function(s){cb(s.exists()?s.val():null);});};
  api.onDisconnectSet=function(p,v){try{mods.db.onDisconnect(r(p)).set(v);}catch(e){}};
  return api;
}
var db=null;
function getDb(){
  if(db)return db;
  if(LOCALTEST)db=LocalDB();
  else if(FIREBASE_CONFIG)db=FirebaseDB(FIREBASE_CONFIG);
  return db;
}
var WEB_URL='https://jurbr.github.io/master-baller/';
function inClaude(){return /claudeusercontent\.com$|claude\.ai$/.test(location.hostname);}
function available(){return LOCALTEST||(!!FIREBASE_CONFIG&&!inClaude());}

/* ---------- session ---------- */
var S={on:false,code:null,me:null,owner:0,seq:0,lastSeq:0,input:'manual',room:null,unsubs:[],sendT:null,started:false,oppOnline:false,lastSent:''};
var SKEY='mbnetSession';
function saveSession(){try{localStorage.setItem(SKEY,JSON.stringify({code:S.code,me:S.me,input:S.input,t:Date.now()}));}catch(e){}}
function clearSession(){try{localStorage.removeItem('dsMatch_net');}catch(e){}try{localStorage.removeItem(SKEY);}catch(e){}}
function loadSession(){try{var s=JSON.parse(localStorage.getItem(SKEY)||'null');if(s&&s.code&&Date.now()-s.t<6*3600e3)return s;}catch(e){}return null;}

function VS(){return window.__vs;}
function inControl(){
  if(!S.on||!S.started)return true;
  var a=VS()&&VS().actor();
  return (a!==null&&a!==undefined)?a===S.me:S.owner===S.me;
}
function teamName(c){var t=VS()&&VS().teams[c];return t?t.name:c;}

/* after every render on the phone in control: send the state */
function afterRender(){
  if(!S.on||!S.started)return;
  paintBar();
  if(!S.inCtl)return;
  var a=VS().actor();if(a!==null&&a!==undefined)S.owner=a;
  var st=VS().get();
  if(st&&st.phase==='anim'){sendState();} /* the waiting phone needs this before the animation frames */
  else{clearTimeout(S.sendT);S.sendT=setTimeout(sendState,120);}
  if(S.owner!==S.me){S.inCtl=false;sendState();veil();}
}
/* during an animation: send where the ball and players are, about 15 times a second */
function frame(force){
  if(!S.on||!S.started||!S.inCtl)return;
  var now=Date.now();if(!force&&now-(S.frameT||0)<66)return;S.frameT=now;
  var st=VS().get();if(!st)return;
  getDb().set('rooms/'+S.code+'/frame',{seq:S.seq,from:S.me,b:st.ball||null,a:st.anim||null,s:st.shotAnim==null?null:st.shotAnim,t:now});
}
function onFrame(f){
  if(!f||f.from===S.me||S.inCtl||f.seq!==S.lastSeq)return;
  VS().applyFrame(f);
}
function sendState(){
  clearTimeout(S.sendT);
  var st=VS().get();if(!st||!st.vs)return;
  var json=JSON.stringify(st);
  if(json===S.lastSent&&S.owner===S.lastOwner)return;
  S.lastSent=json;S.lastOwner=S.owner;S.seq=Math.max(S.seq,S.lastSeq)+1;
  getDb().set('rooms/'+S.code+'/state',{seq:S.seq,owner:S.owner,from:S.me,json:json,at:Date.now()});
}
function onRemoteState(m){
  if(!m||!m.json)return;
  if(m.seq<=S.lastSeq&&m.from!==S.me)return;
  S.lastSeq=Math.max(S.lastSeq,m.seq);
  if(m.from===S.me){S.owner=m.owner;S.inCtl=inControl();return;} /* our own echo, or our state after a reload */
  S.owner=m.owner;
  var first=!S.gotState;S.gotState=true;
  if(first)close();
  VS().apply(m.json,S.me,first);
  S.inCtl=inControl();
  veil();paintBar();
}

/* ---------- blocking input on the phone that waits ---------- */
document.addEventListener('click',function(e){
  if(!S.on||!S.started||S.inCtl)return;
  var t=e.target;
  if(!t.closest('#panel,#overlay,#cv'))return;
  if(t.closest('[data-act="help"],[data-act="closehelp"]'))return;
  e.preventDefault();e.stopPropagation();
},true);
['pointerdown','touchstart'].forEach(function(ev){document.addEventListener(ev,function(e){if(S.on&&S.started&&!S.inCtl&&e.target.closest('#cv')){e.stopPropagation();}},true);});
/* leaving from the end of match screen */
document.addEventListener('click',function(e){
  if(!S.on)return;var b=e.target.closest('[data-act="vsnew"],[data-act="vsquit"]');if(!b)return;
  leave(true);
},true);

function veil(){
  var app=document.getElementById('app');if(!app)return;
  var wait=S.on&&S.started&&!S.inCtl;app.classList.toggle('netwait',wait);
  var v=document.getElementById('netveil');
  if(!v){v=document.createElement('div');v.id='netveil';var p=document.getElementById('panel');if(p&&p.parentNode)p.parentNode.insertBefore(v,p.nextSibling);}
  if(!wait){v.hidden=true;return;}
  var st=VS().get(),opp=st&&st.vs?st.vs.t[1-S.me]:null;
  v.hidden=false;v.innerHTML='<span class="dot" aria-hidden="true"></span><b>'+(opp?teamName(opp):'Your opponent')+' is throwing</b><span>'+(S.oppOnline?'Watch the pitch. Your turn comes up by itself.':'Your opponent lost the connection. Waiting for them to come back.')+'</span>';
}
function paintBar(){
  var b=document.getElementById('netbar'),app=document.getElementById('app');if(!app)return;
  if(!S.on||!S.started){if(b)b.hidden=true;return;}
  if(!b){b=document.createElement('div');b.id='netbar';app.insertBefore(b,app.firstChild);b.addEventListener('click',function(e){if(e.target.closest('[data-net="leave"]')){if(S.confirmLeave){leave(true);}else{S.confirmLeave=true;paintBar();setTimeout(function(){S.confirmLeave=false;paintBar();},3000);}}});}
  b.hidden=false;
  b.innerHTML='<span class="ndot'+(S.oppOnline?'':' off')+'"></span><span>Online · '+S.code+(S.oppOnline?'':' · opponent away')+'</span><button type="button" data-net="leave">'+(S.confirmLeave?'Tap again to leave':'Leave')+'</button>';
}

/* ---------- lobby screen ---------- */
var L={screen:'home',t:'NED',avg:50,len:'normal',bo:1,et:'on',input:'manual',code:'',err:'',room:null};
function root(){var r=document.getElementById('net');if(!r){r=document.createElement('div');r.id='net';r.hidden=true;document.body.appendChild(r);bindRoot(r);}return r;}
function open(){
  var M=VS();if(!M)return;
  M.hideAll();
  var r=root();r.hidden=false;
  try{var s=window.__settings&&window.__settings.get();if(s&&s.input)L.input=s.input;}catch(e){}
  var hash=/#join-([A-Z]{4})/i.exec(location.hash);
  if(hash){L.screen='join';L.code=hash[1].toUpperCase();}
  else if(!S.on)L.screen='home';
  var sess=loadSession();
  if(sess&&!S.on&&L.screen==='home'){L.resume=sess;}
  render();
}
function close(){root().hidden=true;}
function flagBtn(c,sel){var M=VS();return '<button type="button" class="cbtn" data-nt="'+c+'" aria-pressed="'+(sel===c)+'">'+M.flag(c)+'<span>'+teamName(c)+'</span></button>';}
function seg(name,opts,val){return '<div class="seg '+(['','','two','three','four','five'][opts.length]||'')+'">'+opts.map(function(o){var k=Array.isArray(o)?o[0]:o,l=Array.isArray(o)?o[1]:o;return '<button type="button" data-n'+name+'="'+k+'" aria-pressed="'+(String(val)===String(k))+'">'+l+'</button>';}).join('')+'</div>';}
function avgRow(){return '<div class="avgrow"><b>Your 501 average</b><div class="stepper"><button type="button" class="btn" data-navg="-1" aria-label="Lower">−</button><input id="netavg" class="finput" type="number" inputmode="decimal" min="10" max="120" value="'+L.avg+'" aria-label="Your 501 average"><button type="button" class="btn" data-navg="1" aria-label="Higher">+</button></div></div>';}
function inputSeg(){return '<span class="flabel">Score input on this phone</span>'+seg('in',[['manual','Tap to enter'],['camera','Camera'],['autodarts','Autodarts']],L.input);}
function render(){
  var M=VS(),h='<div class="cpad">',r=L.room;
  if(!available()){
    h+='<span class="label">Online</span><h1 class="ctitle">Play <em>online</em></h1><p class="cmuted">'+(inClaude()?'Online play works in the web version of Master Baller. Open it on your phone: <a href="'+WEB_URL+'" target="_blank" rel="noopener">'+WEB_URL.replace('https://','')+'</a>':'Online play isn’t switched on in this version yet. Play a friend on the same board with 1 vs 1 in the meantime.')+'</p><button type="button" class="btn ghost wide" data-nv="menu">Main menu</button>';
  }else if(L.screen==='home'){
    h+='<span class="label">Online 1 vs 1</span><h1 class="ctitle">Play <em>online</em></h1><p class="cmuted">Each of you throws at your own board at home. One of you creates the match and sends the code, the other joins.</p>';
    if(L.resume)h+='<button type="button" class="choice blue" data-nv="resume"><b>Back to match '+L.resume.code+'</b><span>You were in this match on this phone. Pick up where you left off.</span></button>';
    h+='<button type="button" class="choice pink" data-nv="create"><b>Create a match</b><span>Pick your country and the settings, then send the code to your opponent.</span></button>'
     +'<button type="button" class="choice blue" data-nv="join"><b>Join with a code</b><span>Your opponent sent you four letters.</span></button>'
     +'<button type="button" class="btn ghost wide" data-nv="menu">Main menu</button>';
  }else if(L.screen==='create'){
    h+='<span class="label">Create a match</span><h1 class="ctitle">Your <em>country</em></h1><div class="ctry">'+M.order.map(function(c){return flagBtn(c,L.t);}).join('')+'</div>'
     +'<span class="flabel">Game length</span>'+seg('len',M.lens,L.len)
     +'<span class="flabel">Best of</span>'+seg('bo',M.bos,L.bo)
     +'<span class="flabel">Extra time</span>'+seg('et',M.ets,L.et)
     +avgRow()+inputSeg()
     +(L.err?'<p class="mbc-err">'+L.err+'</p>':'')
     +'<button type="button" class="btn primary wide" data-nv="make"'+(L.busy?' disabled':'')+'>'+(L.busy?'Creating the match':'Create the match')+'</button><button type="button" class="btn ghost wide" data-nv="home">Back</button>';
  }else if(L.screen==='hostwait'){
    var g=r&&r.guest,link=location.origin+location.pathname+'#join-'+S.code;
    h+='<span class="label">Your match</span><h1 class="ctitle">Code <em>'+S.code+'</em></h1><p class="cmuted">Send this code to your opponent. They open Master Baller, tap Play online, Join with a code.</p>'
     +'<div class="netcode">'+S.code.split('').map(function(c){return '<b>'+c+'</b>';}).join('')+'</div>'
     +'<button type="button" class="btn ghost wide" data-nv="share" data-link="'+link+'">Share the code</button>';
    if(g)h+='<div class="ccard"><span class="label">Opponent</span><div class="opp">'+M.flag(g.t,'hfl')+' '+teamName(g.t)+'<span class="cmuted small">average '+g.avg+'</span></div></div><button type="button" class="btn primary wide" data-nv="start">Start the match</button>';
    else h+='<p class="cmuted"><span class="dot" style="display:inline-block;margin-right:8px"></span>Waiting for your opponent to join</p>';
    h+='<button type="button" class="btn ghost wide" data-nv="cancel">Cancel the match</button>';
  }else if(L.screen==='join'){
    h+='<span class="label">Join a match</span><h1 class="ctitle">Enter the <em>code</em></h1><input id="netcode" class="finput netin" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD" value="'+L.code+'">'
     +(L.err?'<p class="mbc-err">'+L.err+'</p>':'')
     +'<button type="button" class="btn primary wide" data-nv="find"'+(L.busy?' disabled':'')+'>'+(L.busy?'Looking for the match':'Find the match')+'</button><button type="button" class="btn ghost wide" data-nv="home">Back</button>';
  }else if(L.screen==='joinpick'){
    var hh=r.host;
    h+='<span class="label">Match '+S.code+'</span><h1 class="ctitle">Against <em>'+teamName(hh.t)+'</em></h1>'
     +'<p class="cmuted">'+lenName(hh.len)+' game'+(hh.bo>1?', best of '+hh.bo:'')+', extra time '+etName(hh.et)+'. Your opponent is at home and kicks off.</p>'
     +'<span class="flabel">Your country</span><div class="ctry">'+M.order.map(function(c){return flagBtn(c,L.t);}).join('')+'</div>'
     +avgRow()+inputSeg()
     +'<button type="button" class="btn primary wide" data-nv="joinnow">Join the match</button><button type="button" class="btn ghost wide" data-nv="home">Back</button>';
  }else if(L.screen==='starting'){
    h+='<span class="label">Match '+S.code+'</span><h1 class="ctitle">Kick <em>off</em></h1><p class="cmuted"><span class="dot" style="display:inline-block;margin-right:8px"></span>The match is starting.</p>';
  }else if(L.screen==='guestwait'){
    h+='<span class="label">Match '+S.code+'</span><h1 class="ctitle">You’re <em>in</em></h1><p class="cmuted"><span class="dot" style="display:inline-block;margin-right:8px"></span>Waiting for your opponent to start the match.</p><button type="button" class="btn ghost wide" data-nv="cancel">Leave</button>';
  }
  root().innerHTML=h+'</div>';
}
function lenName(k){var M=VS(),o=M.lens.filter(function(x){return x[0]===k;})[0];return o?o[1]:k;}
function etName(k){var M=VS(),o=M.ets.filter(function(x){return x[0]===k;})[0];return o?o[1].toLowerCase():k;}
function newCode(){var s='';for(var i=0;i<4;i++)s+=CODE_CHARS[Math.floor(Math.random()*CODE_CHARS.length)];return s;}

function bindRoot(r){
  r.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b||b.disabled)return;var d=b.dataset;
    if(d.nt){L.t=d.nt;return render();}
    if(d.nlen){L.len=d.nlen;return render();}
    if(d.nbo){L.bo=+d.nbo;return render();}
    if(d.net){L.et=d.net;return render();}
    if(d.nin){L.input=d.nin;return render();}
    if(d.navg){L.avg=Math.max(10,Math.min(120,Math.round(L.avg+(+d.navg))));return render();}
    var a=d.nv;
    if(a==='menu'){close();VS().menu();return;}
    if(a==='home'){L.err='';L.screen='home';return render();}
    if(a==='create'){L.err='';L.screen='create';return render();}
    if(a==='join'){L.err='';L.screen='join';return render();}
    if(a==='make')return createRoom();
    if(a==='find')return findRoom();
    if(a==='joinnow')return joinRoom();
    if(a==='start')return startMatch();
    if(a==='cancel')return leave(false);
    if(a==='resume')return resume(L.resume);
    if(a==='share'){var link=d.link,txt='Play Master Baller with me online. Code: '+S.code;
      if(navigator.share)navigator.share({title:'Master Baller',text:txt,url:link}).catch(function(){});
      else if(navigator.clipboard)navigator.clipboard.writeText(txt+' '+link).then(function(){b.textContent='Copied';}).catch(function(){});
      return;}
  });
  r.addEventListener('input',function(e){
    if(e.target.id==='netavg'){var v=parseFloat(e.target.value);if(!isNaN(v))L.avg=Math.max(10,Math.min(120,Math.round(v)));}
    if(e.target.id==='netcode'){e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);L.code=e.target.value;}
  });
}

/* ---------- room flow ---------- */
function watchRoom(){
  S.unsubs.forEach(function(u){try{u();}catch(e){}});S.unsubs=[];
  var D=getDb(),base='rooms/'+S.code+'/',room={},seen=false;
  function changed(){
    L.room=room;
    if(!room.host){if(seen&&S.on&&!S.leaving){S.on=false;S.started=false;clearSession();if(!root().hidden){L.screen='home';L.err='The match is gone.';render();}}return;}
    seen=true;
    var p=room.presence||{};S.oppOnline=!!(p[1-S.me]&&p[1-S.me].on);
    if(!S.started&&room.started&&room.host&&room.guest){beginLocal(room);}
    if(!S.started&&!root().hidden&&(L.screen==='hostwait'||L.screen==='guestwait'))render();
    if(S.started){veil();paintBar();}
  }
  ['host','guest','started','presence'].forEach(function(k){S.unsubs.push(D.on(base+k,function(v){room[k]=v;changed();}));});
  S.unsubs.push(D.on(base+'state',function(v){room.state=v;if(S.started&&v)onRemoteState(v);if(S.started){veil();paintBar();}}));
  S.unsubs.push(D.on(base+'frame',function(f){if(S.started)onFrame(f);}));
  D.set(base+'presence/'+S.me,{on:true,at:Date.now()});
  D.onDisconnectSet(base+'presence/'+S.me,{on:false,at:Date.now()});
}
function createRoom(){
  var D=getDb();if(!D)return;L.busy=true;L.err='';render();
  D.ready.then(function(){
    var tries=0;
    function attempt(){
      var code=newCode();
      return D.get('rooms/'+code).then(function(ex){
        if(ex&&tries++<5)return attempt();
        return D.set('rooms/'+code,{host:{t:L.t,avg:L.avg,len:L.len,bo:L.bo,et:L.et,uid:D.uid},created:Date.now()}).then(function(){return code;});
      });
    }
    return attempt();
  }).then(function(code){
    L.busy=false;S.on=true;S.code=code;S.me=0;S.input=L.input;S.started=false;S.lastSeq=0;S.seq=0;S.gotState=false;saveSession();
    L.screen='hostwait';watchRoom();render();
  }).catch(function(e){L.busy=false;L.err='Could not create the match. Check your internet connection.';render();});
}
function findRoom(){
  var D=getDb(),code=(L.code||'').toUpperCase();
  if(!/^[A-Z]{4}$/.test(code)){L.err='The code has four letters.';return render();}
  L.busy=true;L.err='';render();
  D.ready.then(function(){return D.get('rooms/'+code);}).then(function(room){
    L.busy=false;
    if(!room||!room.host){L.err='No match with code '+code+'. Check the letters.';return render();}
    if(room.guest&&room.started){L.err='This match has already started.';return render();}
    S.code=code;L.room=room;if(L.t===room.host.t)L.t=room.host.t==='NED'?'ENG':'NED';
    L.screen='joinpick';render();
  }).catch(function(){L.busy=false;L.err='Could not reach the match. Check your internet connection.';render();});
}
function joinRoom(){
  var D=getDb();
  D.set('rooms/'+S.code+'/guest',{t:L.t,avg:L.avg,uid:D.uid}).then(function(){
    S.on=true;S.me=1;S.input=L.input;S.started=false;S.lastSeq=0;S.seq=0;S.gotState=false;saveSession();
    L.screen='guestwait';watchRoom();render();
  });
}
function setupFrom(room){var h=room.host,g=room.guest;return {step:2,t:[h.t,g.t],avg:[h.avg,g.avg],len:h.len,bo:h.bo,et:h.et,input:S.input};}
function startMatch(){
  var room=L.room;if(!room||!room.guest)return;
  getDb().update('rooms/'+S.code,{started:Date.now()});
}
function beginLocal(room){
  S.started=true;S.owner=0;S.inCtl=S.me===0;
  var u=setupFrom(room);VS().setup(u);
  if(S.me===0&&!room.state){close();VS().start(u);} /* the host builds the first state and sends it */
  else if(room.state){close();onRemoteState(room.state);}
  else{L.screen='starting';render();}
  veil();paintBar();
}
function resume(sess){
  var D=getDb();if(!D)return;
  D.ready.then(function(){return D.get('rooms/'+sess.code);}).then(function(room){
    if(!room||!room.host){clearSession();L.resume=null;L.err='That match has ended.';return render();}
    S.on=true;S.code=sess.code;S.me=sess.me;S.input=sess.input||'manual';S.started=false;S.lastSeq=0;S.gotState=false;
    S.seq=0;S.owner=0;S.inCtl=false;S.lastSent='';
    if(room.started&&room.guest&&room.state&&room.state.json){backInto(room);watchRoom();return;}
    watchRoom();
    if(!room.started){L.screen=S.me===0?'hostwait':'guestwait';L.room=room;render();}
  });
}
/* after a reload: straight back into the running match. If this phone was throwing, its own last step counts, because
   the state in the room can be halfway through an animation that nobody would finish any more. */
function backInto(room){
  var m=room.state,json=m.json,own=m.from===S.me&&m.owner===S.me?VS().keptNet(S.code):null;
  S.started=true;S.owner=m.owner;S.gotState=true;S.lastSeq=S.seq=m.seq;
  VS().setup(setupFrom(room));close();
  VS().apply(own?JSON.stringify(own):json,S.me,true);
  S.inCtl=inControl();if(S.inCtl)sendState();
  veil();paintBar();
}
function leave(toMenu){
  var D=getDb(),code=S.code,me=S.me;S.leaving=true;
  S.unsubs.forEach(function(u){try{u();}catch(e){}});S.unsubs=[];
  if(D&&code){
    D.set('rooms/'+code+'/presence/'+me,{on:false,left:true,at:Date.now()});
    if(me===0&&!S.started)D.set('rooms/'+code,null);
  }
  S.on=false;S.started=false;S.code=null;S.leaving=false;clearSession();
  var app=document.getElementById('app');if(app)app.classList.remove('netwait');
  var b=document.getElementById('netbar');if(b)b.hidden=true;var v=document.getElementById('netveil');if(v)v.hidden=true;
  if(!toMenu){L.screen='home';L.resume=null;render();}
  else{close();}
}

/* ---------- styles ---------- */
var css=document.createElement('style');css.textContent=[
'#net{position:fixed;inset:0;z-index:46;background:var(--soot);overflow:auto;-webkit-overflow-scrolling:touch}#net[hidden]{display:none}#net>*{max-width:480px;margin-left:auto;margin-right:auto}',
'.netcode{display:flex;gap:10px;justify-content:center;margin:6px 0}.netcode b{display:grid;place-items:center;width:58px;height:70px;border:3px solid var(--edge);border-radius:12px;background:var(--pink);color:var(--soot);font-family:var(--display);font-weight:400;font-size:26px;box-shadow:0 5px 0 var(--blued)}',
'.netin{font-family:var(--display);font-size:26px;letter-spacing:12px;text-align:center;text-transform:uppercase;min-height:64px}',
'#netbar{display:flex;align-items:center;gap:8px;padding:4px 12px;font-size:12px;font-weight:700;color:var(--muted);background:#0F0D16;border-bottom:1px solid var(--line)}#netbar[hidden]{display:none}#netbar span:nth-child(2){flex:1}#netbar button{border:1px solid var(--line);background:transparent;color:var(--chalk);border-radius:8px;padding:3px 10px;font-size:12px;font-weight:700}',
'.ndot{width:8px;height:8px;border-radius:50%;background:var(--green)}.ndot.off{background:#FF5A5A}',
'#netveil{margin:0 12px 10px;padding:10px 12px;border-radius:12px;border:2px solid var(--line);background:#1C1829;display:flex;flex-direction:column;gap:3px;align-items:center;text-align:center}#netveil[hidden]{display:none}#netveil b{font-size:15px}#netveil span:last-child{font-size:13px;color:var(--muted)}',
'#app.netwait #panel{opacity:.45;pointer-events:none;filter:saturate(.6)}'
].join('\n');document.head.appendChild(css);

/* the page was reloaded during an online match: offer the way back at once */
(function(){
  var s=loadSession(),k=s&&VS()&&VS().keptNet&&VS().keptNet(s.code);
  if(!k||!available()||/#join-/i.test(location.hash)||/access_token=/.test(location.hash))return;
  L.resume=s;VS().welcomeBack('Online match '+s.code,'data-m="netresume"');
})();
window.MBNet={open:open,away:function(){if(S.on)leave(true);else close();}, /* the menu button */
  code:function(){return S.code;},resume:function(){open();if(L.resume)resume(L.resume);},afterRender:afterRender,frame:frame,available:available,
  on:function(){return S.on&&S.started;},mine:function(){return !S.on||!S.started||S.inCtl;},input:function(){return S.input;},me:function(){return S.me;},
  _S:S,_L:L};
})();
