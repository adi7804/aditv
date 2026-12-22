'use strict';
/* Starter gier: uruchamia najnowsza dobra wersje i pobiera nowe z GitHuba.
   Jest tylko w pliku .wgt. Zmiana tutaj wymaga ponownej instalacji. */
(function(){
var W=window.WGT,SHELL=1,K='up.';
function ls(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(K+k));if(v===null)localStorage.removeItem(K+k);else localStorage.setItem(K+k,JSON.stringify(v));return true}catch(e){return null}}
function newer(a,b){a=String(a).split('.');b=String(b).split('.');for(var i=0;i<3;i++){var d=(+a[i]||0)-(+b[i]||0);if(d)return d>0}return false}
function good(p){return !!p&&p.app===W.app&&/^\d+\.\d+\.\d+$/.test(p.v)&&typeof p.css==='string'&&p.css.length>500&&typeof p.body==='string'&&p.body.indexOf('id="app"')>0&&Array.isArray(p.js)&&p.js.join('').length>10000}
function isBad(v){return (ls('bad')||[]).indexOf(v)>=0}
function reject(p){var b=ls('bad')||[];b.push(p.v);ls('bad',b.slice(-10));ls('try',null);var o=ls('prev');ls('prev',null);ls('cur',good(o)&&!isBad(o.v)?o:null)}
/* napis w rogu, nie przeszkadza w dotyku */
function note(t){var e=document.createElement('div');e.textContent=t;e.style.cssText='position:fixed;right:24px;bottom:20px;z-index:99999;background:rgba(30,20,60,.8);color:#fff;font:600 22px sans-serif;padding:10px 20px;border-radius:24px;pointer-events:none';document.body.appendChild(e);setTimeout(function(){e.remove()},6000)}
var cur=ls('cur'),t=ls('try'),done=false,touched=false;
if(cur&&(!good(cur)||isBad(cur.v)||!newer(cur.v,W.v))){ls('cur',null);ls('prev',null);cur=null}
if(cur&&t&&t.v===cur.v&&t.n>=3){reject(cur);cur=ls('cur');if(cur&&!newer(cur.v,W.v))cur=null}
var run=cur||W;
function fail(){if(done||!cur)return;done=true;reject(cur);location.reload()}
if(cur){ls('try',{v:cur.v,n:(t&&t.v===cur.v?t.n:0)+1});window.addEventListener('error',fail);window.addEventListener('unhandledrejection',fail)}
['pointerdown','keydown'].forEach(function(n){document.addEventListener(n,function(){touched=true},true)});
var st=document.createElement('style');st.textContent=run.css;document.head.appendChild(st);
document.body.innerHTML=run.body;
run.js.forEach(function(s){if(done)return;var e=document.createElement('script');e.text=s;document.body.appendChild(e)});
if(done)return;
setTimeout(function(){if(done)return;var a=document.getElementById('app');if(!a||!a.querySelector('button'))return fail();
 done=true;window.removeEventListener('error',fail);window.removeEventListener('unhandledrejection',fail);ls('try',null);
 var l=ls('last');ls('last',run.v);note(l&&newer(run.v,l)?'Zaktualizowano do wersji '+run.v:'Wersja '+run.v);check()},3000);
function check(){var x=new XMLHttpRequest();x.open('GET',W.url+'?t='+Date.now());x.timeout=30000;
 x.onload=function(){var p=null;try{p=x.status===200&&JSON.parse(x.responseText)}catch(e){}
  if(!good(p)||!newer(p.v,run.v)||isBad(p.v))return;if((p.shell||1)>SHELL)return note('Wersja '+p.v+' wymaga instalacji');
  if(cur)ls('prev',cur);if(!ls('cur',p))return;
  /* w trakcie zabawy nie przerywamy: nowa wersja wlaczy sie nastepnym razem */
  if(!touched)location.reload()};
 x.send()}
})();
