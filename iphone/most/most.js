'use strict';
/* Most miedzy Adi TV a iPhone'em. Dziala przed kodem aplikacji:
   1) polaczenia z serwerem ida przez aplikacje (Safari blokuje http i obce adresy),
   2) webapis.avplay (odtwarzacz Samsunga) udaje VLC, dlatego app.js jest wspolny z telewizorem. */
(function(){
function send(o){try{webkit.messageHandlers.adi.postMessage(o)}catch(e){}}
document.documentElement.classList.add('ip');
try{localStorage.setItem('aditv.tipb','1')}catch(e){}
/* ---------- siec ---------- */
function net(u){u=String(u);return /^https?:/i.test(u)?'/__net?u='+encodeURIComponent(u):u}
var xo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){return xo.call(this,m,net(u),true)};
var fe=window.fetch;window.fetch=function(u,o){return fe.call(window,typeof u==='string'?net(u):u,o)};
/* ---------- odtwarzacz ---------- */
var sid=0,cur=null;
function call(n){var f=cur&&cur.l&&cur.l[n];if(f)try{f.apply(null,[].slice.call(arguments,1))}catch(e){setTimeout(function(){throw e})}}
function need(){if(!cur)throw new Error('InvalidStateError');return cur}
function buf(c,on){if(c.buf===on)return;c.buf=on;call(on?'onbufferingstart':'onbufferingcomplete')}
function drop(c){clearTimeout(c.pt);clearInterval(c.iv);if(c.sk)clearTimeout(c.sk.tm)}
function seekEnd(c){var s=c.sk;if(!s)return;clearTimeout(s.tm);c.sk=null;if(s.ok)s.ok()}
function err(c){if(cur!==c||c.bad)return;c.bad=true;drop(c);if(c.ready)call('onerror','PLAYER_ERROR');else if(c.no)c.no()}
/* kanal na zywo po zerwaniu albo po powrocie z tla laczymy od nowa */
function again(c){c.last=Date.now();buf(c,true);send({c:'open',id:c.id=++sid,u:c.u})}
var A={
 open:function(u){A.close();cur={id:++sid,u:String(u),live:/\/live\//.test(u),on:false,ready:false,dur:0,tr:[],st:[],n:0}},
 close:function(){if(!cur)return;drop(cur);cur=null;send({c:'stop'})},
 stop:function(){A.close()},
 setListener:function(l){need().l=l},
 setDisplayRect:function(){},setDisplayMethod:function(){},
 prepareAsync:function(ok,no){var c=need();c.ok=ok;c.no=no;c.pt=setTimeout(function(){err(c)},30000);send({c:'open',id:c.id,u:c.u});look()},
 getDuration:function(){return need().dur},
 getTotalTrackInfo:function(){return need().tr},
 getCurrentStreamInfo:function(){return need().st},
 play:function(){var c=need();c.on=true;c.last=Date.now();send({c:'play'})},
 pause:function(){var c=need();c.on=false;send({c:'pause'})},
 suspend:function(){if(cur)send({c:'pause'})},
 restore:function(){var c=cur;if(!c||!c.on)return;if(c.live&&c.ready)again(c);else{c.last=Date.now();send({c:'play'})}},
 seekTo:function(ms,ok){var c=need();if(c.sk)clearTimeout(c.sk.tm);c.sk={to:ms,ok:ok,tm:setTimeout(function(){seekEnd(c)},6000)};send({c:'seek',t:ms})},
 setSelectTrack:function(t,x){need();send({c:t==='AUDIO'?'audio':'sub',x:x})},
 setSilentSubtitle:function(b){need();if(b)send({c:'sub',x:-1})},
 setSubtitlePosition:function(ms){need();send({c:'delay',t:ms})}
};
window.webapis={avplay:A};
function ready(c){if(c.ready||cur!==c)return;c.ready=true;clearTimeout(c.pt);c.last=Date.now();c.buf=false;
 c.iv=setInterval(function(){if(cur!==c||!c.on||!c.ready||document.hidden)return;if(Date.now()-c.last>2000)buf(c,true)},1000);if(c.ok)c.ok()}
/* zdarzenia z aplikacji */
window.__adi=function(id,k,a,b){var c=cur;if(!c||c.id!==id)return;
 if(k==='time'){c.last=Date.now();if(b>0)c.dur=b;
  /* dlugosc filmu bywa znana chwile po starcie obrazu */
  if(!c.ready){if(!c.first)c.first=Date.now();if(c.live||c.dur>0||Date.now()-c.first>2500)ready(c);return}
  c.n=0;buf(c,false);if(c.sk){if(Math.abs(a-c.sk.to)<6000)seekEnd(c);else return}call('oncurrentplaytime',a)}
 else if(k==='tracks'){c.tr=a.all;c.st=a.cur}
 else if(k==='end'){if(!c.ready)return err(c);if(c.live){if(++c.n>3)return err(c);return setTimeout(function(){if(cur===c)again(c)},1000)}call('onstreamcompleted')}
 else if(k==='error'){if(c.ready&&c.live&&++c.n<=3)return setTimeout(function(){if(cur===c)again(c)},1500);err(c)}};
/* ---------- wyglad napisow, obrot ekranu ---------- */
function look(){var s={z:1,c:0,b:0};try{s=JSON.parse(localStorage.getItem('aditv.sst'))||s}catch(e){}send({c:'look',z:s.z|0,y:s.c?1:0,b:s.b?1:0})}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-ss]'))setTimeout(look,50)},true);
document.addEventListener('DOMContentLoaded',function(){var on=false;
 new MutationObserver(function(){var p=document.body.classList.contains('play');if(p!==on){on=p;send({c:'screen',on:p})}
  [].forEach.call(document.querySelectorAll('form p,.flt p'),function(p){if(/na tym telewizorze/.test(p.textContent))p.textContent=p.textContent.replace('na tym telewizorze','na tym telefonie')})
 }).observe(document.body,{attributes:true,attributeFilter:['class'],childList:true,subtree:true})});
})();
