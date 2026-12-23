'use strict';
/* Adi TV na iPhonie i iPadzie, ladowane przed app/app.js (wspolnym z telewizorem).
   1) listy ida przez posrednika (telefon/posrednik.js), bo serwer nie wpuszcza stron,
   2) czego Safari nie odtwarza (MKV), otwiera VLC,
   3) drobne roznice ekranu logowania i odtwarzacza. */
(function(){
/* DOM: domyslny posrednik, ten sam co POSR w app/app.js */
var K='aditv.posrednik',DOM='https://aditv.adi7804.workers.dev',$=function(s,r){return (r||document).querySelector(s)},V=window.ADITV_WGT||'';
document.documentElement.classList.add('ip');
function get(){try{return JSON.parse(localStorage.getItem(K))||DOM}catch(e){return DOM}}
try{localStorage.setItem('aditv.tipb','1')}catch(e){}
/* zamiast startera z telewizora: porownuje znaczniki plikow w index.html na serwerze z tymi, ktore dzialaja.
   Naglowek no-cache odswieza tez pamiec Safari, wiec zwykle przeladowanie wlacza nowa wersje.
   Ta sama wersja najwyzej raz na minute, zeby strona nie przeladowywala sie w kolko. */
var U=location.href.replace(/[?#].*$/,''),T0=Date.now();
function znaki(h){return (h.match(/(src|href)="[^"]+\?[0-9a-f]{8}"/g)||[]).join()}
function check(){T0=Date.now();return new Promise(function(ok){var x=new XMLHttpRequest();xo.call(x,'GET',U,true);x.setRequestHeader('Cache-Control','no-cache');x.timeout=15000;x.onerror=x.ontimeout=function(){ok({s:'err'})};
 x.onload=function(){var n=znaki(x.responseText),m=x.responseText.match(/data-w="([^"]+)"/),k='aditv.nowa',l=[];if(x.status!==200||!n||!m||n===znaki(document.documentElement.outerHTML))return ok({s:'same'});
  try{l=JSON.parse(sessionStorage.getItem(k))||[]}catch(e){}if(l[0]===n&&Date.now()-l[1]<6e4)return ok({s:'same'});try{sessionStorage.setItem(k,JSON.stringify([n,Date.now()]))}catch(e){}ok({s:'new',v:m[1]})};xs.call(x)})}
window.ADITV={v:V,ok:function(){return ''},check:check};
/* powrot do aplikacji po dluzszej przerwie, gdy nic nie jest otwarte */
document.addEventListener('visibilitychange',function(){function wolne(){return !document.hidden&&!$('#player').children.length&&!$('#layers').children.length}
 if(wolne()&&Date.now()-T0>18e5)check().then(function(r){if(r.s==='new'&&wolne())location.reload()})});
/* ---------- listy przez posrednika ---------- */
var X=XMLHttpRequest.prototype,xo=X.open,xs=X.send;
X.open=function(m,u){var q=String(u).match(/\/player_api\.php\?(.*)$/);this._q=q?q[1]:null;return q?xo.call(this,'POST',get()||'brak-posrednika',true):xo.call(this,m,u,true)};
X.send=function(b){return xs.call(this,this._q!=null?this._q:b)};
/* fetch sluzy w app.js tylko do czytania naglowkow MKV, a serwer na to stronie nie pozwala */
window.fetch=function(){return Promise.reject(new TypeError('niedostepne'))};
/* ---------- odtwarzanie ---------- */
var src=Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype,'src'),now='';
Object.defineProperty(HTMLMediaElement.prototype,'src',{configurable:true,enumerable:true,get:src.get,set:function(u){
 if(this.id!=='vid')return src.set.call(this,u);
 u=String(u).replace(/^http:/i,'https:');now=u;extra();
 if(/\/(movie|series)\//.test(u)&&!/\.(mp4|m4v|mov|m3u8)$/i.test(u))return vlc(this,true);
 src.set.call(this,u)}});
function link(){return 'vlc-x-callback://x-callback-url/stream?url='+encodeURIComponent(now.replace(/(\/live\/.*)\.m3u8$/,'$1.ts'))}
function go(){location.href=link()}
/* konto moze miec jedno polaczenie, dlatego najpierw zwalniamy swoje */
function vlc(v,auto){if($('#vlc'))$('#vlc').remove();var on=v.onerror;v.onerror=null;v.pause();v.removeAttribute('src');v.load();setTimeout(function(){v.onerror=on},0);
 var ep=/\/series\//.test(now),film=ep||/\/movie\//.test(now),nx=!!$('#pl [data-p=next]')&&ep,h=$('#pl h2'),s=$('#pl .epg'),e=document.createElement('div');e.id='vlc';
 e.innerHTML='<div><h2></h2><p class="ds"></p><p>'+(ep?'Ten odcinek':'Ten film')+' gra w aplikacji VLC. Dźwięk i napisy wybierzesz w VLC.</p><button class="btn p" data-tel="go">Otwórz w VLC</button>'+(film?'<button class="btn" data-tel="seen">'+(nx?'Obejrzane, następny odcinek':'Oznacz jako obejrzane')+'</button>':'')+'<button class="btn" data-tel="x">Wróć</button><p class="vl">Nie masz VLC? <a href="https://apps.apple.com/app/id650377962" target="_blank" rel="noopener">Pobierz za darmo z App Store</a></p></div>';
 if(!film)$('p:not(.ds)',e).textContent='Obraz przejmuje aplikacja VLC.';
 /* tytul odtwarzacz wpisuje przed uruchomieniem obrazu */
 $('h2',e).textContent=h?h.textContent:'';$('.ds',e).textContent=ep&&s?s.textContent:'';$('#player').appendChild(e);
 if(auto&&navigator.userActivation&&navigator.userActivation.isActive)go()}
/* app.js sam zapisze obejrzane i przejdzie dalej, gdy film "dobiegnie konca" */
function done(){var v=$('#vid');if(!v)return;$('#vlc').remove();Object.defineProperty(v,'duration',{configurable:true,value:100});if(v.onloadedmetadata)v.onloadedmetadata();if(v.onended)v.onended()}
function close(){var b=$('#pl [data-p=close]');if($('#vlc'))$('#vlc').remove();$('#pl').classList.remove('off');if(b)b.click()}
function extra(){var a=$('#pl .act');if(!a||$('[data-tel]',a))return;var t=a.children[0];
 [['full','Pełny ekran'],['vlc','VLC']].forEach(function(x){if(x[0]==='full'&&!HTMLVideoElement.prototype.webkitEnterFullscreen)return;var b=document.createElement('button');b.className='btn f';b.dataset.tel=x[0];b.textContent=x[1];t.after(b);t=b})}
window.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-tel]'),in_=e.target.closest&&e.target.closest('#vlc');if(!b&&!in_)return;
 if(!b){if(!e.target.closest('a'))e.preventDefault();return e.stopPropagation()}
 if(!in_&&$('#pl').classList.contains('off'))return;/* pierwsze dotkniecie tylko pokazuje pasek */
 e.stopPropagation();e.preventDefault();var k=b.dataset.tel,v=$('#vid');
 if(k==='go')go();else if(k==='x')close();else if(k==='seen')done();else if(k==='vlc'){vlc(v);go()}else if(k==='full')try{v.webkitEnterFullscreen()}catch(x){}},true);
/* ---------- logowanie ---------- */
function addr(v){v=v.trim();var u=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);if(!/\./.test(u.hostname)&&u.hostname!=='localhost')throw 0;return u.origin.replace(/^http:/,'https:')}
function login(f){f.dataset.ip='1';var l=document.createElement('label');l.innerHTML='Adres pośrednika<input name="pos" inputmode="url" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="https://aditv.nazwa.workers.dev">';$('input',l).value=get();f.insertBefore(l,$('label',f));
 [].forEach.call(f.querySelectorAll('input'),function(i){i.setAttribute('autocorrect','off');i.spellcheck=false})}
document.addEventListener('submit',function(e){var f=e.target;if(!f.pos)return;function bad(t){e.preventDefault();e.stopImmediatePropagation();$('.err',f).textContent=t}
 var p;try{p=addr(f.pos.value)}catch(x){return bad('Wpisz adres pośrednika z Cloudflare (kończy się na workers.dev).')}
 try{if(f.url.value.trim())f.url.value=addr(f.url.value)}catch(x){return bad('Adres serwera jest niepoprawny.')}
 f.pos.value=p;try{localStorage.setItem(K,JSON.stringify(p))}catch(x){}},true);
function texts(r){[].forEach.call(r.querySelectorAll('form p,.dlg h2,.dlg p'),function(p){var t=p.textContent;if(p.children.length||!/telewizor/.test(t))return;p.textContent=t.replace('na tym telewizorze','na tym urządzeniu').replace('z telewizora','z tego urządzenia')})}
/* ten plik jest za #layers w index.html, a przed app.js */
new MutationObserver(function(){var l=$('#layers');[].forEach.call(l.querySelectorAll('form'),function(f){if(f.url&&f.pass&&!f.dataset.ip)login(f)});texts(l)}).observe($('#layers'),{childList:true});
})();
