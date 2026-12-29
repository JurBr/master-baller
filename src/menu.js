/* The menu button, top left on every screen (Jur, 29 Dec 2026): from anywhere in the game one tap opens a menu with the way back to
   your city, the other parts of the career and the start screen. It lies on top of everything, also on the frames of Around the Globe
   and Dart Pool. build.py puts this file in the page; the styles are at the bottom, with the room every screen keeps free for it.
   Leaving a match keeps it (closeKept in game.html). A drill, a game in The Back Stage, a goal or an online match stops, so that asks first.
   It hides on the start screen itself and behind the camera setup, which has its own close button. */
(function(){
'use strict';
var ask=null,box=document.createElement('div');box.id='mbm';
box.innerHTML='<button type="button" id="mbmb" aria-haspopup="true" aria-expanded="false" aria-label="Menu"><i></i><span>MENU</span></button><div id="mbmp" hidden></div>';
document.body.appendChild(box);
var btn=box.querySelector('#mbmb'),pan=box.querySelector('#mbmp');
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function online(){return !!(window.MBNet&&MBNet._S&&MBNet._S.on);}
/* what would be lost: a line about it, or an empty string */
function risk(to){
  if(online())return 'You leave the online match, and you can’t go back into it.';
  var r=window.__careerRisk&&__careerRisk(to!=='start');
  return r?r.line+'. If you leave now, this game stops.'+(r.cash?' The coins in your bag are paid out.':''):'';
}
function paint(){
  var K=window.__career&&__career.C,M=window.MBCity,h='<div class="mbm-x" data-mm="close"></div><div class="mbm-c" role="dialog" aria-label="Menu">';
  if(ask){
    h+='<p>'+esc(ask.txt)+'</p><button type="button" class="btn primary wide" data-mm="yes">Leave</button><button type="button" class="btn ghost wide" data-mm="no">Keep playing</button>';
  }else{
    var on=K?__careerWhere():'',c=K&&K.you.colours;
    var it=function(to,ic,l,s){return '<button type="button" class="mbm-i'+(to==='home'?' big':'')+'" data-mm="go" data-to="'+to+'"'+(on===to?' aria-current="page"':'')+'>'+(M&&ic?'<img alt="" src="'+(ic==='badge'?M.badge(c):M.icon(ic,c))+'">':'')+'<b>'+l+(s?'<small>'+esc(s)+'</small>':'')+'</b></button>';};
    if(K)h+=it('home','city',on==='home'?'City':'Back to the city',M?M.cities[__careerLevel()].name:'')+'<div class="mbm-g">'+it('town','complex','Complex')+it('season','season','Season')+it('club','badge','Club')+it('settings','gear','Settings')+'</div>';
    h+=it('start','','Start screen','Career, 1 vs 1 and online');
    if(!online()&&window.__matchOpen&&__matchOpen())h+='<p class="mbm-n">Your match is saved when you leave. You can carry on later.</p>';
    h+='<button type="button" class="btn ghost wide" data-mm="close">Close</button>';
  }
  pan.innerHTML=h+'</div>';
}
function show(){ask=null;paint();pan.hidden=false;btn.setAttribute('aria-expanded','true');var f=pan.querySelector('button');if(f)f.focus({preventScroll:true});}
function hide(){pan.hidden=true;pan.innerHTML='';ask=null;btn.setAttribute('aria-expanded','false');}
function go(to){
  hide();
  if(window.MBNet&&MBNet.away)MBNet.away();
  if(to==='start'){if(__careerRisk(false))__careerSettle('home');window.__showMenu();return;}
  __matchAway();__careerSettle(to);
}
btn.addEventListener('click',function(){if(pan.hidden)show();else hide();});
pan.addEventListener('click',function(e){
  var b=e.target.closest('[data-mm]');if(!b)return;var a=b.dataset.mm;
  if(a==='close')return hide();
  if(a==='no')return hide();
  if(a==='yes')return go(ask.to);
  var t=risk(b.dataset.to);if(t){ask={to:b.dataset.to,txt:t};paint();pan.querySelector('[data-mm="no"]').focus({preventScroll:true});return;}
  go(b.dataset.to);
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!pan.hidden){e.stopPropagation();hide();btn.focus();}},true);
window.MBMenu={open:function(){return !pan.hidden;},close:hide};

var css=document.createElement('style');css.textContent=[
'#mbm{position:relative;z-index:10000;font-family:var(--display)}',
'#mbmb{position:fixed;left:calc(6px + env(safe-area-inset-left));top:calc(5px + env(safe-area-inset-top));width:40px;height:36px;padding:0;border:0;border-radius:0;background:#16131F;color:#F4EFF7;display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:inset 0 0 0 2px #F4EFF7,0 0 0 2px #16131F;cursor:pointer}',
'#mbmb::after{content:"";position:absolute;inset:-6px}#mbmb:active{background:#3A3350}',
'#mbmb i{width:18px;height:3px;background:var(--pink);box-shadow:0 -6px 0 #F4EFF7,0 6px 0 var(--blue)}#mbmb span{display:none;font:400 11px/1 var(--display);padding-top:2px}',
'body:has(>#menu:not([hidden])) #mbmb,body:has(>#mbcam:not([hidden])) #mbmb{display:none}',
'#mbmp[hidden]{display:none}.mbm-x{position:fixed;inset:0;background:rgba(10,8,18,.72)}',
'.mbm-c{position:fixed;left:calc(8px + env(safe-area-inset-left));top:calc(50px + env(safe-area-inset-top));width:min(340px,calc(100vw - 16px));max-height:calc(100vh - 62px);overflow:auto;box-sizing:border-box;padding:14px;display:flex;flex-direction:column;gap:10px;background:#1B1729;box-shadow:inset 0 0 0 3px var(--blue);color:#F4EFF7}',
'.mbm-c p{margin:0;font:500 15px/1.45 var(--body)}.mbm-c p.mbm-n{font-size:13px;color:var(--muted)}',
'.mbm-i{min-height:56px;display:flex;align-items:center;gap:12px;padding:8px 12px;border:0;border-radius:0;background:#2A2440;color:#F4EFF7;text-align:left;box-shadow:0 4px 0 #0E0C15;cursor:pointer}.mbm-i:active{transform:translateY(3px);box-shadow:0 1px 0 #0E0C15}',
'.mbm-i img{width:32px;height:32px;object-fit:contain;image-rendering:pixelated;flex:none}.mbm-i b{font:400 10px/1.5 var(--display)}.mbm-i small{display:block;font:500 13px/1.3 var(--body);color:var(--muted);margin-top:3px}',
'.mbm-i.big{min-height:68px;background:var(--pink);color:#16131F;box-shadow:0 4px 0 var(--blued)}.mbm-i.big b{font-size:12px}.mbm-i.big small{color:#16131F}',
'.mbm-i[aria-current]:not(.big){box-shadow:inset 0 0 0 2px var(--pinkl),0 4px 0 #0E0C15}',
'.mbm-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mbm-g .mbm-i{flex-direction:column;justify-content:center;gap:6px;text-align:center;padding:10px 4px 8px}',
/* the room it needs on every screen: a phone first */
'#overlay,.cmodal{padding-top:calc(52px + env(safe-area-inset-top))}',
'#app>header{padding-left:54px!important;min-height:46px!important}#netbar{padding-left:54px!important;min-height:44px}#app:has(>#netbar:not([hidden]))>header{padding-left:12px!important;min-height:0!important}',
'.cy-flag{padding-left:54px}.gfull>:first-child{margin-left:44px;min-height:38px}',
'@media not all and (min-width:700px) and (min-height:520px){#career:not(.shell):not(.isfull)>.cpad:first-child,#vs>.cpad:first-child,#net>*:first-child{padding-top:56px}}',
/* laptop and tablet */
'@media (min-width:700px) and (min-height:520px){#mbmb{left:14px;top:12px;width:112px;height:40px}#mbmb span{display:block}.mbm-c{left:14px;top:62px}',
'#overlay,.cmodal{padding-top:64px}#app>header{padding-left:142px!important;min-height:62px!important}#netbar{padding-left:142px!important;min-height:62px}#app:has(>#netbar:not([hidden]))>header{padding-left:18px!important}',
'#career.shell>.ch{padding-left:142px}.gfull>:first-child{margin-left:122px;min-height:44px}}',
'@media (min-width:700px) and (min-height:520px) and (min-aspect-ratio:11/10){#career.shell>.ch{padding-left:18px;padding-top:70px}}'
].join('\n');document.head.appendChild(css);
})();
