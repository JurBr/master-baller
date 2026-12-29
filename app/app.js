/* Master Baller in the Android app (Capacitor). build.py --app puts this file and vendor/capacitor.js in front of the game.
   The web version never loads it. Everything here is about the phone itself: sharing, saving a file, signing in with
   Google through Android, and the back button. The game asks for window.MBApp and works the same when it is missing. */
(function(){
'use strict';
var X=window.capacitorExports,Cap=X&&X.Capacitor;
var native=!!(Cap&&Cap.isNativePlatform&&Cap.isNativePlatform());
if(!native)return;
document.documentElement.classList.add('inapp');
var App=X.registerPlugin('App'),Share=X.registerPlugin('Share'),Files=X.registerPlugin('Filesystem'),Social=X.registerPlugin('SocialLogin'),Info=X.registerPlugin('MBInfo');
var WEB_CLIENT='49066257457-pf12bcoboegfj7m8dmep7ip80348ekfq.apps.googleusercontent.com';

/* ---------- sharing: the Android WebView has no navigator.share, so the share sheet comes from the plugin ---------- */
if(!navigator.share){
  try{navigator.share=function(d){d=d||{};return Share.share({title:d.title||'Master Baller',text:d.text||'',url:d.url||undefined,dialogTitle:d.title||'Share'});};}catch(e){}
}

/* ---------- saving a file (the training photos zip): write it to the app's cache and open the share sheet ---------- */
function blobToBase64(blob){
  return new Promise(function(res,rej){var r=new FileReader();r.onload=function(){var s=String(r.result||'');res(s.slice(s.indexOf(',')+1));};r.onerror=rej;r.readAsDataURL(blob);});
}
function saveFile(blob,name){
  return blobToBase64(blob).then(function(b64){return Files.writeFile({path:name,data:b64,directory:'CACHE'});})
    .then(function(w){return Share.share({title:name,files:[w.uri],dialogTitle:'Save or send '+name});});
}

/* ---------- Google sign in through Android (Credential Manager). Google does not allow its sign in page inside an app's
   web view, so the game asks this for an ID token and hands it to Firebase. Needs an Android OAuth client in Google Cloud
   for com.masterballer.myapp with the SHA-1 of every key that signs the app. ---------- */
var socialReady=null;
function googleIdToken(){
  if(!socialReady)socialReady=Social.initialize({google:{webClientId:WEB_CLIENT,skipAuthOnlyAuthorizationAfterSignIn:true}}).catch(function(e){socialReady=null;throw e;});
  return socialReady.then(function(){return Social.login({provider:'google',options:{}});}).then(function(r){
    var t=r&&r.result&&r.result.idToken;if(!t)throw new Error('no ID token');return t;});
}
function googleSignOut(){
  if(!socialReady)return Promise.resolve();
  return socialReady.then(function(){return Social.logout({provider:'google'});}).catch(function(){});
}

/* ---------- the back button: close what is open, step back a screen, and never throw a match away.
   On the main menu and during a match the app goes to the background; nothing is lost. ---------- */
function shown(el){return !!(el&&!el.hidden&&el.offsetParent!==null&&getComputedStyle(el).visibility!=='hidden');}
function firstShown(sel){var l=document.querySelectorAll(sel);for(var i=l.length-1;i>=0;i--)if(shown(l[i]))return l[i];return null;}
function frameBack(id){
  var o=document.getElementById(id);if(!o||o.hidden)return false;
  var f=o.querySelector('iframe');
  try{var w=f.contentWindow,d=w.document,lv=d.getElementById('leave');
    if(lv&&!lv.hidden){lv.click();return true;}
    w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return true;}catch(e){}
  return true;
}
/* the game's own back buttons, innermost first; the match's "Back" (one dart back) is never pressed this way */
var BACK_BUTTONS=['[data-mbauto="fxclose"]','[data-c="sheetx"]','[data-c="closemodal"]','[data-w="back"]','[data-pa="xback"]','[data-c="tback"]',
  '[data-c="backchoose"]','[data-c="backsetup"]','[data-v="step1"]','[data-nv="home"]',
  '[data-nv="menu"]','[data-v="menu"]','[data-m="menu"]'];
function onBack(){
  if(window.MBMenu&&MBMenu.open()){MBMenu.close();return;}
  if(frameBack('poolov')||frameBack('globeov'))return;
  for(var i=0;i<BACK_BUTTONS.length;i++){var b=firstShown(BACK_BUTTONS[i]);if(b){b.click();return;}}
  var menu=document.getElementById('menu');
  if(shown(menu)){App.minimizeApp();return;}
  /* career screens: the career has its own way back to the main menu, and it saves first */
  var car=document.getElementById('career');
  if(shown(car)){var m=firstShown('#career [data-c="menu"]');if(m){m.click();return;}}
  App.minimizeApp();
}
try{App.addListener('backButton',onBack);}catch(e){}

/* package name and SHA-1 of this copy of the app, shown when Google sign in fails (Jur, 29 Dec) */
function signing(){return Info.signing().catch(function(){return null;});}
window.MBApp={native:true,saveFile:saveFile,googleIdToken:googleIdToken,googleSignOut:googleSignOut,signing:signing,
  open:function(url){try{window.open(url,'_blank');}catch(e){location.href=url;}}};
})();
