'use strict';
/* Starter: uruchamia najnowsza dobra wersje aplikacji i pobiera nowe z GitHuba.
   Ten plik jest tylko w AdiTV.wgt. Zmiana tutaj wymaga ponownej instalacji (i podniesienia SHELL). */
(function(){
var URL_='https://raw.githubusercontent.com/adi7804/aditv/main/tv/aktualizacja.json',SHELL=1,B=window.ADITV_WGT||'0.0.0';
function ls(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem('aditv.up.'+k));if(v===null)localStorage.removeItem('aditv.up.'+k);else localStorage.setItem('aditv.up.'+k,JSON.stringify(v));return true}catch(e){return null}}
function newer(a,b){a=String(a).split('.');b=String(b).split('.');for(var i=0;i<3;i++){var d=(+a[i]||0)-(+b[i]||0);if(d)return d>0}return false}
function good(p){return !!p&&/^\d+\.\d+\.\d+$/.test(p.v)&&typeof p.css==='string'&&p.css.length>1000&&typeof p.js==='string'&&p.js.length>10000&&typeof p.body==='string'&&p.body.indexOf('id="view"')>0}
function isBad(v){return (ls('bad')||[]).indexOf(v)>=0}
var cur=ls('cur'),run=null,done=false,timer=0;
/* wersja nie wstala: zapamietaj ja jako zla i wroc do poprzedniej */
function reject(p){var b=(ls('bad')||[]).filter(function(x){return x!==p.v});b.push(p.v);ls('bad',b.slice(-10));ls('try',null);var o=ls('prev');ls('prev',null);if(good(o)&&!isBad(o.v))ls('cur',o);else ls('cur',null);ls('note','Wersja '+p.v+' nie zadziałała. Wróciłem do poprzedniej.')}
function fail(){if(done)return;done=true;clearTimeout(timer);reject(run);location.reload()}
if(cur&&(!good(cur)||isBad(cur.v)||!newer(cur.v,B))){ls('cur',null);ls('prev',null);cur=null}
var t=ls('try');
if(cur&&t&&t.v===cur.v&&t.n>=2){reject(cur);cur=ls('cur');if(cur&&!newer(cur.v,B))cur=null}
var V=cur?cur.v:B,busy=null;
window.ADITV={v:V,
 /* aplikacja wola to po pierwszym narysowaniu ekranu */
 ok:function(){if(done)return'';done=true;clearTimeout(timer);window.removeEventListener('error',fail);window.removeEventListener('unhandledrejection',fail);ls('try',null);
  var n=ls('note'),l=ls('last');ls('note',null);ls('last',V);return n||(l&&newer(V,l)?'Adi TV zaktualizowana do wersji '+V:'')},
 /* zwraca: {s:'new',v} pobrana, {s:'same'} brak nowej, {s:'shell',v} potrzebna reinstalacja, {s:'err'} */
 check:function(){if(busy)return busy;busy=new Promise(function(res){var x=new XMLHttpRequest();x.open('GET',URL_+'?t='+Date.now());x.timeout=30000;
   x.onload=function(){var p=null;try{p=x.status===200&&JSON.parse(x.responseText)}catch(e){}
    if(!good(p))return res({s:'err'});if(!newer(p.v,V)||isBad(p.v))return res({s:'same'});if((p.shell||1)>SHELL)return res({s:'shell',v:p.v});
    var c=ls('cur');if(c&&c.v===p.v)return res({s:'new',v:p.v});if(c&&c.v===V)ls('prev',c);res(ls('cur',p)?{s:'new',v:p.v}:{s:'err'})};
   x.onerror=x.ontimeout=function(){res({s:'err'})};x.send()}).then(function(r){busy=null;return r});return busy}};
function inline(s){var e=document.createElement('script');e.text=s;document.body.appendChild(e)}
function file(f){var e=document.createElement('script');e.src=f;e.async=false;document.body.appendChild(e)}
if(cur){run=cur;ls('try',{v:cur.v,n:(t&&t.v===cur.v?t.n:0)+1});
 window.addEventListener('error',fail);window.addEventListener('unhandledrejection',fail);timer=setTimeout(fail,60000);
 var st=document.createElement('style');st.textContent=cur.css;document.head.appendChild(st);var ln=document.querySelector('link[rel=stylesheet]');if(ln)ln.parentNode.removeChild(ln);
 document.body.innerHTML=cur.body;file('demo-art.js');inline('window.ADITV_RAN=1');
 if(!window.ADITV_RAN)fail();else inline(cur.js)}
else['demo-art.js','demo.js','app.js'].forEach(file);
})();
